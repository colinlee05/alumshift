import type { HeaderRecord } from '../types';

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export function decodeXml(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try {
        return String.fromCodePoint(code);
      } catch {
        return '';
      }
    }
    return ENT[e] ?? '';
  });
}

function tag(xml: string, name: string): string | null {
  const m = xml.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`));
  if (!m) return null;
  return decodeXml(m[1].replace(/^<!\[CDATA\[|\]\]>$/g, '')).trim();
}

function attr(s: string, name: string): string | null {
  const m = s.match(new RegExp(`${name}="([^"]*)"`));
  return m ? decodeXml(m[1]) : null;
}

function olmDate(v: string | null): number | null {
  if (!v) return null;
  // OLM times look like 2024-05-03T14:22:10 and are UTC without a zone marker.
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(v) ? v : `${v}Z`;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : null;
}

/** Parse one Outlook for Mac .olm message XML (message_00001.xml). Returns one record per <email>. */
export function parseOlmMessageXml(xml: string): HeaderRecord[] {
  const parts = xml.includes('</email>') ? xml.split('</email>').filter((p) => p.includes('OPFMessageCopy')) : [xml];
  const out: HeaderRecord[] = [];
  for (const p of parts) {
    const subject = tag(p, 'OPFMessageCopySubject') ?? '';
    let addr = '';
    let name = '';
    const fromBlock = p.match(/<OPFMessageCopyFromAddresses\b[^>]*>([\s\S]*?)<\/OPFMessageCopyFromAddresses>/)?.[1];
    if (fromBlock) {
      const ea = fromBlock.match(/<emailAddress\b[^>]*>/)?.[0];
      if (ea) {
        addr = attr(ea, 'OPFContactEmailAddressAddress') ?? '';
        name = attr(ea, 'OPFContactEmailAddressName') ?? '';
      }
    }
    if (!addr) {
      const sender = p.match(/<OPFMessageCopySenderAddress\b[^>]*>([\s\S]*?)<\/OPFMessageCopySenderAddress>/)?.[1];
      const ea = sender?.match(/<emailAddress\b[^>]*>/)?.[0];
      if (ea) {
        addr = attr(ea, 'OPFContactEmailAddressAddress') ?? '';
        name = name || (attr(ea, 'OPFContactEmailAddressName') ?? '');
      } else if (sender) addr = decodeXml(sender).trim();
    }
    if (!addr && !subject) continue;
    out.push({
      fromAddr: addr.toLowerCase(),
      fromName: name,
      subject,
      date: olmDate(tag(p, 'OPFMessageCopySentTime') ?? tag(p, 'OPFMessageCopyReceivedTime')),
    });
  }
  return out;
}

export const isOlmMessagePath = (path: string) => /(^|\/)message_\d+\.xml$/i.test(path);
