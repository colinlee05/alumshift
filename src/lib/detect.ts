import type { CueType, FoundAccount, HeaderRecord, Service } from '../types';

const FREEMAIL = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com',
  'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'zoho.com', 'yandex.com',
]);
const TWO_PART_TLDS = new Set(['co.uk', 'ac.uk', 'org.uk', 'com.au', 'co.jp', 'co.in', 'com.br', 'com.mx', 'co.nz', 'co.za']);

export function registrableDomain(domain: string): string {
  const labels = domain.toLowerCase().split('.').filter(Boolean);
  if (labels.length <= 2) return labels.join('.');
  const last2 = labels.slice(-2).join('.');
  return TWO_PART_TLDS.has(last2) ? labels.slice(-3).join('.') : last2;
}

export function classifySubject(subject: string, cues: Record<CueType, string[]>): CueType[] {
  const s = subject.toLowerCase().replace(/[’]/g, "'");
  const out: CueType[] = [];
  for (const k of Object.keys(cues) as CueType[]) {
    if (cues[k].some((c) => s.includes(c.replace(/[’]/g, "'")))) out.push(k);
  }
  return out;
}

export interface DetectorOptions {
  services: Service[];
  cues: Record<CueType, string[]>;
  ignoreDomains?: string[]; // school domains etc.
  maxSamples?: number;
}

export class Detector {
  messages = 0;
  private readonly bySuffix = new Map<string, Service>();
  private readonly found = new Map<string, FoundAccount>();
  private readonly cueSets = new Map<string, Set<CueType>>();
  private readonly opts: DetectorOptions;

  constructor(opts: DetectorOptions) {
    this.opts = opts;
    for (const s of opts.services) for (const d of s.domains) this.bySuffix.set(d.toLowerCase(), s);
  }

  matchService(domain: string): Service | null {
    const labels = domain.toLowerCase().split('.');
    for (let i = 0; i < labels.length - 1; i++) {
      const hit = this.bySuffix.get(labels.slice(i).join('.'));
      if (hit) return hit;
    }
    return null;
  }

  private ignored(domain: string): boolean {
    const reg = registrableDomain(domain);
    if (FREEMAIL.has(reg)) return true;
    if (reg.endsWith('.edu') || domain.endsWith('.edu')) return true;
    return (this.opts.ignoreDomains ?? []).some((d) => domain === d || domain.endsWith('.' + d));
  }

  add(r: HeaderRecord): void {
    this.messages++;
    const at = r.fromAddr.lastIndexOf('@');
    if (at < 0) return;
    const domain = r.fromAddr.slice(at + 1).replace(/[>\s]/g, '');
    if (!domain.includes('.')) return;
    const svc = this.matchService(domain);
    const cueList = classifySubject(r.subject, this.opts.cues);
    let key: string;
    let display: string;
    if (svc) {
      key = svc.id;
      display = svc.name;
    } else {
      if (this.ignored(domain)) return;
      if (!cueList.some((c) => c === 'signup' || c === 'verify' || c === 'password')) {
        // Only count further mail from an unknown domain once we've already seen a signup/verify email from it.
        const existing = this.found.get('unknown:' + registrableDomain(domain));
        if (!existing) return;
      }
      const reg = registrableDomain(domain);
      key = 'unknown:' + reg;
      display = r.fromName && r.fromName.length < 40 && !r.fromName.includes('@') ? r.fromName : reg;
    }
    let acc = this.found.get(key);
    if (!acc) {
      acc = {
        key,
        serviceId: svc ? svc.id : null,
        domain: svc ? domain : registrableDomain(domain),
        displayName: display,
        count: 0,
        firstSeen: null,
        lastSeen: null,
        cues: [],
        samples: [],
      };
      this.found.set(key, acc);
      this.cueSets.set(key, new Set());
    }
    acc.count++;
    if (r.date != null) {
      if (acc.firstSeen == null || r.date < acc.firstSeen) acc.firstSeen = r.date;
      if (acc.lastSeen == null || r.date > acc.lastSeen) acc.lastSeen = r.date;
    }
    const set = this.cueSets.get(key)!;
    cueList.forEach((c) => set.add(c));
    const max = this.opts.maxSamples ?? 3;
    if (r.subject && acc.samples.length < max && (cueList.length || acc.samples.length < 1) && !acc.samples.includes(r.subject)) {
      acc.samples.push(r.subject.slice(0, 140));
    }
  }

  results(): { accounts: FoundAccount[]; unknown: FoundAccount[] } {
    const all = [...this.found.values()].map((a) => ({ ...a, cues: [...(this.cueSets.get(a.key) ?? [])] }));
    const byLast = (a: FoundAccount, b: FoundAccount) => (b.lastSeen ?? 0) - (a.lastSeen ?? 0);
    return {
      accounts: all.filter((a) => a.serviceId).sort(byLast),
      unknown: all.filter((a) => !a.serviceId).sort(byLast),
    };
  }
}
