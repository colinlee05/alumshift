/// <reference lib="webworker" />
import { cues, services } from '../lib/data';
import { ScanCancelled, scanInputs } from '../lib/scan';

// This worker only reads the File objects it is handed. It never opens a network connection.
let cancelled = false;

self.onmessage = async (ev: MessageEvent) => {
  const msg = ev.data as { type: 'scan'; files: File[]; ignoreDomains: string[] } | { type: 'cancel' };
  if (msg.type === 'cancel') {
    cancelled = true;
    return;
  }
  cancelled = false;
  try {
    const result = await scanInputs(msg.files, {
      services,
      cues,
      ignoreDomains: msg.ignoreDomains,
      isCancelled: () => cancelled,
      onProgress: (p) => postMessage({ type: 'progress', ...p }),
    });
    postMessage({ type: 'done', result });
  } catch (e) {
    if (e instanceof ScanCancelled) postMessage({ type: 'cancelled' });
    else postMessage({ type: 'error', message: (e as Error).message });
  }
};
