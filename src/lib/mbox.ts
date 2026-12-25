/**
 * Streaming mbox splitter. Feed raw bytes with push(); it calls onHeaders(headerText)
 * once per message with only the header block (bodies are skipped without decoding).
 * A message starts at a line beginning "From " that follows a blank line (or starts the file).
 * Body lines that begin with "From " are escaped as ">From " by mbox writers.
 */
const F = 0x46, R = 0x72, O = 0x6f, M = 0x6d, SP = 0x20, LF = 0x0a, CR = 0x0d;
const MAX_HEADER_BYTES = 256 * 1024;
const utf8 = new TextDecoder('utf-8', { fatal: false });

export class MboxParser {
  private carry: Uint8Array | null = null;
  private inHeaders = false;
  private headerParts: string[] = [];
  private headerBytes = 0;
  private prevBlank = true;
  private started = false;
  messages = 0;
  private readonly onHeaders: (headerText: string) => void;

  constructor(onHeaders: (headerText: string) => void) {
    this.onHeaders = onHeaders;
  }

  push(chunk: Uint8Array): void {
    let buf = chunk;
    if (this.carry) {
      const merged = new Uint8Array(this.carry.length + chunk.length);
      merged.set(this.carry, 0);
      merged.set(chunk, this.carry.length);
      buf = merged;
      this.carry = null;
    }
    let start = 0;
    for (;;) {
      const nl = buf.indexOf(LF, start);
      if (nl === -1) break;
      let end = nl;
      if (end > start && buf[end - 1] === CR) end--;
      this.line(buf, start, end);
      start = nl + 1;
    }
    if (start < buf.length) {
      const rest = buf.subarray(start);
      // A very long line without newline (e.g. huge base64 body with no breaks): don't keep growing memory in body mode.
      if (!this.inHeaders && rest.length > 1 << 20) {
        this.carry = rest.slice(rest.length - 8);
        this.prevBlank = false;
      } else {
        this.carry = rest.slice();
      }
    }
  }

  end(): void {
    if (this.carry && this.carry.length) {
      const c = this.carry;
      this.carry = null;
      this.line(c, 0, c.length);
    }
    this.flushHeaders();
  }

  private line(buf: Uint8Array, s: number, e: number): void {
    const len = e - s;
    const isFrom =
      len >= 5 && buf[s] === F && buf[s + 1] === R && buf[s + 2] === O && buf[s + 3] === M && buf[s + 4] === SP;
    if (isFrom && (this.prevBlank || !this.started)) {
      this.flushHeaders();
      this.started = true;
      this.inHeaders = true;
      this.headerParts = [];
      this.headerBytes = 0;
      this.prevBlank = false;
      return;
    }
    if (this.inHeaders) {
      if (len === 0) {
        this.flushHeaders();
      } else if (this.headerBytes < MAX_HEADER_BYTES) {
        this.headerParts.push(utf8.decode(buf.subarray(s, e)));
        this.headerBytes += len;
      }
    }
    this.prevBlank = len === 0;
  }

  private flushHeaders(): void {
    if (this.inHeaders && this.headerParts.length) {
      this.messages++;
      this.onHeaders(this.headerParts.join('\n'));
    }
    this.inHeaders = false;
    this.headerParts = [];
    this.headerBytes = 0;
  }
}
