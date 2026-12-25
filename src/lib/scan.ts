import { Unzip, UnzipInflate } from 'fflate';
import type { CueType, ScanResult, Service } from '../types';
import { Detector } from './detect';
import { parseHeaderBlock } from './headers';
import { MboxParser } from './mbox';
import { isOlmMessagePath, parseOlmMessageXml } from './olm';

export interface ScanInput {
  name: string;
  size: number;
  stream(): ReadableStream<Uint8Array>;
}

export interface ScanOptions {
  services: Service[];
  cues: Record<CueType, string[]>;
  ignoreDomains?: string[];
  onProgress?: (p: { bytesDone: number; bytesTotal: number; messages: number; file: string }) => void;
  isCancelled?: () => boolean;
}

const MAX_OLM_ENTRY = 32 * 1024 * 1024;
const utf8 = new TextDecoder('utf-8', { fatal: false });

export class ScanCancelled extends Error {}

export function looksLikeMbox(name: string): boolean {
  const base = name.split('/').pop() ?? name;
  return base === 'mbox' || /\.mbox$/i.test(base) || /\.mbx$/i.test(base);
}

export async function scanInputs(inputs: ScanInput[], opts: ScanOptions): Promise<ScanResult> {
  const t0 = Date.now();
  const det = new Detector({ services: opts.services, cues: opts.cues, ignoreDomains: opts.ignoreDomains });
  const warnings: string[] = [];
  const bytesTotal = inputs.reduce((n, f) => n + f.size, 0);
  let bytesBefore = 0;
  let lastReport = 0;

  for (const input of inputs) {
    const reader = input.stream().getReader();
    let mode: 'unknown' | 'mbox' | 'zip' = 'unknown';
    let parser: MboxParser | null = null;
    let unzip: Unzip | null = null;
    let done = 0;
    let zipMatched = 0;

    const setupZip = () => {
      unzip = new Unzip();
      unzip.register(UnzipInflate);
      unzip.onfile = (f) => {
        if (looksLikeMbox(f.name)) {
          zipMatched++;
          const p = new MboxParser((h) => det.add(parseHeaderBlock(h)));
          f.ondata = (err, data, final) => {
            if (err) {
              warnings.push(`${f.name}: ${err.message}`);
              return;
            }
            p.push(data);
            if (final) p.end();
          };
          f.start();
        } else if (isOlmMessagePath(f.name)) {
          zipMatched++;
          const chunks: Uint8Array[] = [];
          let size = 0;
          f.ondata = (err, data, final) => {
            if (err) {
              warnings.push(`${f.name}: ${err.message}`);
              return;
            }
            if (size < MAX_OLM_ENTRY) {
              chunks.push(data);
              size += data.length;
            }
            if (final) {
              const all = new Uint8Array(size);
              let o = 0;
              for (const c of chunks) {
                all.set(c, o);
                o += c.length;
              }
              for (const r of parseOlmMessageXml(utf8.decode(all))) det.add(r);
            }
          };
          f.start();
        }
      };
    };

    try {
      for (;;) {
        if (opts.isCancelled?.()) {
          await reader.cancel();
          throw new ScanCancelled('cancelled');
        }
        const { value, done: finished } = await reader.read();
        if (finished) break;
        if (!value || !value.length) continue;
        if (mode === 'unknown') {
          const isZip = value.length >= 4 && value[0] === 0x50 && value[1] === 0x4b && value[2] === 0x03 && value[3] === 0x04;
          const isGz = value[0] === 0x1f && value[1] === 0x8b;
          if (isGz) {
            warnings.push(`${input.name}: .tgz archives aren't supported. Unpack it first, or choose .zip in Google Takeout.`);
            await reader.cancel();
            break;
          }
          mode = isZip ? 'zip' : 'mbox';
          if (mode === 'zip') setupZip();
          else parser = new MboxParser((h) => det.add(parseHeaderBlock(h)));
        }
        if (mode === 'zip') (unzip as unknown as Unzip).push(value, false);
        else parser!.push(value);
        done += value.length;
        const now = Date.now();
        if (opts.onProgress && now - lastReport > 100) {
          lastReport = now;
          opts.onProgress({ bytesDone: bytesBefore + done, bytesTotal, messages: det.messages, file: input.name });
        }
      }
      if (mode === 'zip') {
        (unzip as unknown as Unzip).push(new Uint8Array(0), true);
        if (!zipMatched) warnings.push(`${input.name}: no .mbox files or Outlook messages found inside this archive.`);
      } else if (parser) {
        parser.end();
        if (parser.messages === 0) warnings.push(`${input.name}: no email messages found. Is this an .mbox file?`);
      }
    } catch (e) {
      if (e instanceof ScanCancelled) throw e;
      warnings.push(`${input.name}: ${(e as Error).message}`);
    }
    bytesBefore += input.size;
  }
  opts.onProgress?.({ bytesDone: bytesTotal, bytesTotal, messages: det.messages, file: '' });
  const { accounts, unknown } = det.results();
  return { messages: det.messages, files: inputs.length, accounts, unknown, durationMs: Date.now() - t0, warnings };
}
