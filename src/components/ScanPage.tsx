import { useRef, useState, type DragEvent } from 'react';
import { getSchool } from '../lib/data';
import { looksLikeMbox } from '../lib/scan';
import type { AppState } from '../lib/store';
import type { Provider, ScanResult } from '../types';
import { ExportSteps } from './ExportSteps';
import { PrivacyCard } from './PrivacyCard';
import { Callout } from './ui';

type Progress = { bytesDone: number; bytesTotal: number; messages: number; file: string };

const accepted = (path: string) => looksLikeMbox(path) || /\.(olm|zip)$/i.test(path);

function fmtBytes(n: number): string {
  if (n > 1e9) return `${(n / 1e9).toFixed(2)} GB`;
  if (n > 1e6) return `${(n / 1e6).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(n / 1e3))} KB`;
}

type Picked = { file: File; path: string };
const fromList = (list: FileList): Picked[] =>
  [...list].map((f) => ({ file: f, path: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name }));

async function filesFromDrop(e: DragEvent): Promise<Picked[]> {
  const items = [...e.dataTransfer.items];
  const entries = items.map((i) => i.webkitGetAsEntry?.()).filter(Boolean) as FileSystemEntry[];
  if (!entries.length) return fromList(e.dataTransfer.files);
  const out: Picked[] = [];
  const walk = async (entry: FileSystemEntry, path: string): Promise<void> => {
    if (entry.isFile) {
      const f = await new Promise<File>((res, rej) => (entry as FileSystemFileEntry).file(res, rej));
      out.push({ file: f, path: path + f.name });
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      for (;;) {
        const batch = await new Promise<FileSystemEntry[]>((res, rej) => reader.readEntries(res, rej));
        if (!batch.length) break;
        for (const child of batch) await walk(child, `${path}${entry.name}/`);
      }
    }
  };
  for (const en of entries) await walk(en, '');
  return out;
}

export function ScanPage({
  state,
  onResult,
}: {
  state: AppState;
  onResult: (r: ScanResult) => void;
}) {
  const school = getSchool(state.schoolId);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const provider: Provider = school?.provider === 'google' ? 'google' : 'microsoft';
  const domain = school?.emailDomains[0] ?? 'school.edu';

  const start = (all: Picked[]) => {
    setError(null);
    setWarnings([]);
    let files = all.filter((p) => accepted(p.path)).map((p) => p.file);
    if (!files.length && all.length === 1) files = [all[0].file]; // unknown extension: try it as mbox anyway (e.g. Thunderbird "Inbox")
    if (!files.length) {
      setError('No .mbox, .olm, or .zip found there. If you picked an Apple Mail export folder, it should end in .mbox and contain a file named “mbox”.');
      return;
    }
    workerRef.current?.terminate();
    const w = new Worker(new URL('../worker/scan.worker.ts', import.meta.url), { type: 'module' });
    workerRef.current = w;
    const total = files.reduce((n, f) => n + f.size, 0);
    setProgress({ bytesDone: 0, bytesTotal: total, messages: 0, file: files[0].name });
    w.onmessage = (ev: MessageEvent) => {
      const d = ev.data;
      if (d.type === 'progress') setProgress(d);
      else if (d.type === 'done') {
        const r = d.result as ScanResult;
        w.terminate();
        workerRef.current = null;
        setProgress(null);
        if (r.messages === 0) {
          setWarnings(r.warnings);
          setError('No emails were found in that file.');
          return;
        }
        onResult(r);
      } else if (d.type === 'cancelled') {
        w.terminate();
        setProgress(null);
      } else if (d.type === 'error') {
        w.terminate();
        setProgress(null);
        setError(d.message);
      }
    };
    w.postMessage({ type: 'scan', files, ignoreDomains: school?.emailDomains ?? [] });
  };

  const cancel = () => {
    workerRef.current?.postMessage({ type: 'cancel' });
    setTimeout(() => {
      workerRef.current?.terminate();
      workerRef.current = null;
      setProgress(null);
    }, 300);
  };

  const pct = progress && progress.bytesTotal ? Math.min(100, Math.round((progress.bytesDone / progress.bytesTotal) * 100)) : 0;

  return (
    <section>
      <h1>Find accounts that use your school email</h1>
      <p className="lead">
        Most apps send a welcome, verify, or receipt email when you sign up. {''}
        We look for those emails in an export of your inbox to list the accounts you'll need to move.
      </p>
      <PrivacyCard />
      <ExportSteps key={provider} provider={provider} schoolDomain={domain} />

      <div className="card">
        <h2>Step 2 · Scan it here</h2>
        <div
          className={`dropzone ${dragging ? 'drag' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setDragging(false);
            start(await filesFromDrop(e));
          }}
        >
          {progress ? (
            <div className="progress-wrap" aria-live="polite">
              <div className="progress"><div style={{ width: `${pct}%` }} /></div>
              <p>
                Scanning on this device… {pct}% · {progress.messages.toLocaleString()} emails · {fmtBytes(progress.bytesDone)} of {fmtBytes(progress.bytesTotal)}
              </p>
              <button className="btn" onClick={cancel}>Cancel</button>
            </div>
          ) : (
            <>
              <p className="drop-title">Drop your .mbox, .olm, or Takeout .zip here</p>
              <div className="btn-row center">
                <label className="btn btn-primary">
                  Choose file
                  <input type="file" multiple hidden data-testid="file-input" onChange={(e) => e.target.files && start(fromList(e.target.files))} />
                </label>
                <label className="btn">
                  Choose Apple Mail export folder
                  <input
                    type="file"
                    hidden
                    data-testid="folder-input"
                    // @ts-expect-error non-standard but widely supported
                    webkitdirectory=""
                    onChange={(e) => e.target.files && start(fromList(e.target.files))}
                  />
                </label>
              </div>
              <p className="muted small">Multi-GB files are fine. They're read in small pieces and never fully loaded into memory.</p>
            </>
          )}
        </div>
        {error && <Callout tone="warn" title="Couldn't scan that">{error}</Callout>}
        {warnings.length > 0 && (
          <ul className="muted small">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}
      </div>
      <p className="muted small">
        No export handy? You can still <a href="#/results">build your list by hand</a> from our catalog.
      </p>
    </section>
  );
}
