import type { HeaderRecord } from '../types';

function bytesToString(bytes: Uint8Array, charset: string): string {
  try {
    return new TextDecoder(charset.toLowerCase(), { fatal: false }).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

function b64ToBytes(s: string): Uint8Array {
  const clean = s.replace(/[^A-Za-z0-9+/]/g, '');
  const bin = atob(clean + '==='.slice((clean.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function qToBytes(s: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '_') out.push(0x20);
    else if (c === '=' && /^[0-9A-Fa-f]{2}$/.test(s.slice(i + 1, i + 3))) {
      out.push(parseInt(s.slice(i + 1, i + 3), 16));
      i += 2;
    } else out.push(c.charCodeAt(0) & 0xff);
  }
  return new Uint8Array(out);
}

/** Decode RFC 2047 encoded-words (=?charset?B|Q?text?=). Whitespace between adjacent encoded words is dropped. */
export function decodeRfc2047(input: string): string {
  const re = /=\?([^?\s]+)\?([BbQq])\?([^?]*)\?=/g;
  let out = '';
  let last = 0;
  let prevWasWord = false;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input))) {
    const between = input.slice(last, m.index);
    if (!(prevWasWord && /^\s*$/.test(between))) out += between;
    const charset = m[1].split('*')[0];
    try {
      const bytes = m[2].toUpperCase() === 'B' ? b64ToBytes(m[3]) : qToBytes(m[3]);
      out += bytesToString(bytes, charset);
    } catch {
      out += m[0];
    }
    last = re.lastIndex;
    prevWasWord = true;
  }
  out += input.slice(last);
  return out;
}

export function parseFrom(raw: string): { addr: string; name: string } {
  const v = decodeRfc2047(raw).trim();
  const angle = v.match(/<\s*([^<>\s]+@[^<>\s]+)\s*>/);
  if (angle) {
    const name = v.slice(0, v.indexOf('<')).trim().replace(/^"|"$/g, '');
    return { addr: angle[1].toLowerCase(), name };
  }
  const bare = v.match(/([A-Za-z0-9._%+='-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/);
  if (bare) {
    const name = (v.match(/\(([^)]*)\)/)?.[1] ?? '').trim();
    return { addr: bare[1].toLowerCase(), name };
  }
  return { addr: '', name: v };
}

export function parseDate(raw: string): number | null {
  const cleaned = raw.replace(/\([^)]*\)/g, '').trim();
  const t = Date.parse(cleaned);
  return Number.isFinite(t) ? t : null;
}

/** Parse a raw header block (lines joined with \n). Only From, Subject and Date are kept. */
export function parseHeaderBlock(block: string): HeaderRecord {
  const unfolded = block.replace(/\r?\n[ \t]+/g, ' ');
  let from = '';
  let subject = '';
  let date = '';
  for (const line of unfolded.split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx <= 0) continue;
    const name = line.slice(0, idx).toLowerCase();
    if (name === 'from' && !from) from = line.slice(idx + 1);
    else if (name === 'subject' && !subject) subject = line.slice(idx + 1);
    else if (name === 'date' && !date) date = line.slice(idx + 1);
  }
  const f = parseFrom(from);
  return {
    fromAddr: f.addr,
    fromName: f.name,
    subject: decodeRfc2047(subject).trim(),
    date: date ? parseDate(date) : null,
  };
}
