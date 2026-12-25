import type { CalendarTerm, FromKind, Policy, School, Season } from '../types';

export interface GradInput {
  season: Season;
  year: number;
  exactDate?: string; // YYYY-MM-DD, optional override
}

export interface TimelineItem {
  policy: Policy;
  date: Date | null;
  earliest: Date | null;
  label: string;
  /** 'published': the school printed this exact date. 'computed': worked out from your graduation date. */
  dateBasis: 'published' | 'computed' | null;
  /** Other rules from the school's pages that disagree with this one (later dates). */
  alternates: TimelineItem[];
}

export const FROM_LABEL: Record<FromKind, string> = {
  graduation: 'after graduation',
  'degree-conferral': 'after your degree is conferred',
  'last-enrolled-term': 'after your last enrolled term',
  'account-closure': 'after your student account closes',
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function plural(n: number, w: string) {
  return `${n} ${w}${n === 1 ? '' : 's'}`;
}

const MAJOR: Season[] = ['spring', 'fall'];

export function parseYMD(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export interface TermEndInfo {
  date: Date;
  /** 'official': from the school's own academic calendar for this exact term. 'estimated': generic fallback. */
  basis: 'official' | 'estimated';
  term: CalendarTerm | null;
}

export function termKey(season: Season, year: number): string {
  return `${year}-${season}`;
}

const GENERIC_WINTER = '03-15';

export function termEndInfo(school: School, season: Season, year: number): TermEndInfo {
  const terms = school.calendarTerms ?? {};
  const exact = terms[termKey(season, year)];
  if (exact) return { date: parseYMD(exact.date), basis: 'official', term: exact };
  const md = school.termEnds[season] ?? (season === 'winter' ? GENERIC_WINTER : '05-15');
  return { date: parseYMD(`${year}-${md}`), basis: 'estimated', term: null };
}

export function termEnd(school: School, season: Season, year: number): Date {
  return termEndInfo(school, season, year).date;
}

export function gradDate(school: School, g: GradInput): Date {
  if (g.exactDate && /^\d{4}-\d{2}-\d{2}$/.test(g.exactDate)) return parseYMD(g.exactDate);
  return termEnd(school, g.season, g.year);
}

/** The nth major (fall/spring) semester that starts after the graduation term; returns its end date. */
export function nthMajorSemesterEnd(school: School, g: GradInput, n: number): Date {
  let season: Season = g.season;
  let year = g.year;
  let count = 0;
  // A winter-quarter graduation sits between fall and spring; count the next major terms from there.
  if (season === 'winter') season = 'fall';
  for (;;) {
    if (season === 'spring') season = 'summer';
    else if (season === 'summer') season = 'fall';
    else {
      season = 'spring';
      year += 1;
    }
    if (MAJOR.includes(season)) {
      count += 1;
      if (count === n) return termEnd(school, season, year);
    }
  }
}

/** Add months, clamping to the month's last day (Jan 31 + 1 month = Feb 28), then add extra days. */
export function addMonths(d: Date, months: number, plusDays = 0): Date {
  const r = new Date(d.getFullYear(), d.getMonth() + months, d.getDate(), 12);
  if (r.getDate() !== d.getDate()) r.setDate(0);
  r.setDate(r.getDate() + plusDays);
  return r;
}

export function addDays(d: Date, days: number): Date {
  const r = new Date(d.getTime());
  r.setDate(r.getDate() + days);
  return r;
}

/** `closure` is the school's own account/email closing date when we have one; rules counted "from account closure" chain off it. */
export function computeItem(school: School, g: GradInput, policy: Policy, closure?: Date | null): TimelineItem {
  const gd = gradDate(school, g);
  const r = policy.rule;
  const base = { policy, earliest: null, alternates: [] as TimelineItem[] };
  switch (r.type) {
    case 'atGraduation':
      return { ...base, date: gd, label: r.from && r.from !== 'graduation' ? `Right away, ${FROM_LABEL[r.from].replace('after ', 'when ')}` : 'On graduation', dateBasis: 'computed' };
    case 'monthsAfter':
      return {
        ...base,
        date: addMonths(gd, r.months, r.plusDays ?? 0),
        label: `${r.months} months${r.plusDays ? ` + ${r.plusDays} days` : ''} after your last term`,
        dateBasis: 'computed',
      };
    case 'after': {
      const key = `${g.year}-${g.season}`;
      if (r.exact && r.exact[key] && !g.exactDate) {
        return { ...base, date: parseYMD(r.exact[key]), label: `Date published for the ${g.season} ${g.year} class`, dateBasis: 'published' };
      }
      const parts = [r.years && plural(r.years, 'year'), r.months && plural(r.months, 'month'), r.days && plural(r.days, 'day')].filter(Boolean);
      const chain = r.from === 'account-closure' && closure;
      const start = chain ? closure : gd;
      const d = addDays(addMonths(start, (r.years ?? 0) * 12 + (r.months ?? 0)), r.days ?? 0);
      const extra = r.exact
        ? ' (same gap as the date the school published for another class)'
        : r.from === 'account-closure' && !chain
          ? ' (no closing date published, so counted from graduation)'
          : '';
      return { ...base, date: d, label: `${parts.join(' + ')} ${FROM_LABEL[r.from]}${extra}`, dateBasis: 'computed' };
    }
    case 'byTerm': {
      const t = r.terms[g.season];
      if (!t) return { ...base, date: null, label: `The school gives no rule for ${g.season} graduates`, dateBasis: null };
      const [m, day, off] = t;
      return { ...base, date: new Date(g.year + off, m - 1, day, 12), label: `Set by the school's term calendar for ${g.season} graduates`, dateBasis: 'computed' };
    }
    case 'annualMonth': {
      const y = gd.getMonth() + 1 >= r.month ? gd.getFullYear() + 1 : gd.getFullYear();
      return { ...base, date: new Date(y, r.month - 1, 1, 12), label: `Next ${MONTHS[r.month - 1]} 1 ${FROM_LABEL[r.from]}`, dateBasis: 'computed' };
    }
    case 'until':
      return { ...base, date: parseYMD(r.date), label: 'Date published by the school', dateBasis: 'published' };
    case 'majorSemestersAfter':
      return {
        ...base,
        date: nthMajorSemesterEnd(school, g, r.n),
        earliest: r.earliestN ? nthMajorSemesterEnd(school, g, r.earliestN) : null,
        label: `End of the ${ordinal(r.n)} fall/spring semester after you graduate`,
        dateBasis: 'computed',
      };
    case 'noDeadline':
      return { ...base, date: null, label: 'No end date stated', dateBasis: null };
    default:
      return { ...base, date: null, label: 'Not published, ask your school', dateBasis: null };
  }
}

export function buildTimeline(school: School, g: GradInput): TimelineItem[] {
  const fromClosure = (p: Policy) => 'from' in p.rule && p.rule.from === 'account-closure';
  const closures = school.policies
    .filter((p) => (p.kind === 'email' || p.kind === 'account') && !fromClosure(p))
    .map((p) => computeItem(school, g, p).date)
    .filter((d): d is Date => !!d)
    .sort((a, b) => a.getTime() - b.getTime());
  const all = school.policies.map((p) => computeItem(school, g, p, fromClosure(p) ? (closures[0] ?? null) : null));
  // Where a school's pages disagree, show the earliest (most conservative) date and keep the others attached.
  const groups = new Map<string, TimelineItem[]>();
  const items: TimelineItem[] = [];
  for (const i of all) {
    const k = i.policy.conflictGroup;
    if (!k) items.push(i);
    else groups.set(k, [...(groups.get(k) ?? []), i]);
  }
  for (const list of groups.values()) {
    const sorted = [...list].sort((a, b) => sortKey(a) - sortKey(b));
    items.push({ ...sorted[0], alternates: sorted.slice(1) });
  }
  return items.sort((a, b) => sortKey(a) - sortKey(b));
}

function sortKey(i: TimelineItem): number {
  const d = i.earliest ?? i.date;
  if (d) return d.getTime();
  return i.policy.rule.type === 'unknown' ? 1e15 : 2e15;
}

export function ordinal(n: number): string {
  return ['zeroth', 'first', 'second', 'third', 'fourth', 'fifth'][n] ?? `${n}th`;
}

export function fmtDate(d: Date | number | null | undefined): string {
  if (d == null) return '—';
  const x = typeof d === 'number' ? new Date(d) : d;
  return x.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function daysFromNow(d: Date, now = new Date()): number {
  return Math.round((d.getTime() - now.getTime()) / 86400000);
}

export function relative(d: Date, now = new Date()): string {
  const days = daysFromNow(d, now);
  if (days < -1) return `${-days} days ago`;
  if (days < 1) return 'today';
  if (days < 60) return `in ${days} days`;
  const months = Math.round(days / 30.4);
  return `in about ${months} months`;
}
