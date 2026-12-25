export type Provider = 'microsoft' | 'google';
export type MailProvider = Provider | 'other' | 'unknown';
export type Season = 'spring' | 'summer' | 'fall' | 'winter';
/** What a school's rule counts from. We only know your graduation term, so all of these start from that date. */
export type FromKind = 'graduation' | 'degree-conferral' | 'last-enrolled-term' | 'account-closure';
export type Confidence = 'stated' | 'inferred' | 'not-found';

export type PolicyRule =
  | { type: 'atGraduation'; from?: FromKind }
  | { type: 'monthsAfter'; months: number; plusDays?: number }
  | { type: 'majorSemestersAfter'; n: number; earliestN?: number }
  | { type: 'after'; from: FromKind; years?: number; months?: number; days?: number; exact?: Record<string, string> }
  | { type: 'byTerm'; from: FromKind; terms: Partial<Record<Season, [number, number, number]>> }
  | { type: 'annualMonth'; from: FromKind; month: number }
  | { type: 'until'; date: string }
  | { type: 'noDeadline' }
  | { type: 'unknown' };

export type PolicyKind = 'email' | 'storage' | 'office' | 'adobe' | 'account' | 'forwarding' | 'other';

export interface SourceRef {
  title: string;
  url: string;
  quote?: string | null;
}

export interface Policy {
  id: string;
  kind?: PolicyKind;
  title: string;
  rule: PolicyRule;
  detail: string;
  action: string;
  confidence: Confidence | 'conflicting';
  severity: 'critical' | 'high' | 'medium' | 'low';
  sourceTitle: string;
  sourceUrl: string;
  quote?: string | null;
  checked?: string;
  conflictGroup?: string;
  extraSources?: SourceRef[];
}

/** One researched fact: the value, the school's own words, where they are, and when we checked. */
export interface Fact<T = string> {
  value: T;
  quote: string | null;
  sourceUrl: string | null;
  checked: string;
  confidence: Confidence;
  note?: string;
  address?: string | null;
}

export type CalendarSystem = 'semester' | 'quarter';
/** What the official date is: a commencement ceremony, a degree conferral date, or the end of the term. */
export type TermDateBasis = 'commencement' | 'degree-conferral' | 'term-end';

export interface CalendarTerm {
  /** YYYY-MM-DD */
  date: string;
  /** Last day, when the school gives a range (e.g. a two-day commencement). */
  endDate?: string;
  basis: TermDateBasis;
  quote: string;
  sourceUrl: string;
  sourceTitle: string;
  checked: string;
  /** The school marks the date tentative. */
  tentative?: boolean;
  note?: string;
}

export interface School {
  id: string;
  name: string;
  shortName: string;
  kind: 'school' | 'generic';
  provider: MailProvider;
  emailDomains: string[];
  providerSource: string;
  termEnds: Partial<Record<Season, string>>;
  termEndsNote: string;
  termEndsEstimated?: boolean;
  /** 'quarter' schools run fall/autumn, winter, spring, and summer quarters. Default: semester. */
  calendarSystem?: CalendarSystem;
  /** What the school calls its fall term (Stanford and UChicago say "Autumn"). */
  fallLabel?: string;
  /** Official per-term dates from the school's academic calendar, keyed like "2026-fall". */
  calendarTerms?: Record<string, CalendarTerm>;
  intro: string;
  policies: Policy[];
  notes: string[];
  nicknames?: string[];
  website?: string | null;
  state?: string | null;
  sec?: boolean;
  ranking?: { rank: number; tie: boolean } | null;
  facts?: { provider: Fact; alumniEmail: Fact; keepActive: Fact } | null;
  emailRetention?: { status: Confidence; indefinite: boolean } | null;
}

export interface Service {
  id: string;
  name: string;
  category: string;
  priority: 'money' | 'student' | 'normal';
  domains: string[];
  changeEmailUrl: string;
  howTo: string;
  linkCheck: string;
}

export type CueType = 'signup' | 'verify' | 'password' | 'receipt' | 'student';

export interface HeaderRecord {
  fromAddr: string;
  fromName: string;
  subject: string;
  date: number | null;
}

export interface FoundAccount {
  key: string; // service id or "unknown:<domain>"
  serviceId: string | null;
  domain: string;
  displayName: string;
  count: number;
  firstSeen: number | null;
  lastSeen: number | null;
  cues: CueType[];
  samples: string[]; // subjects, kept in memory only
}

export interface ScanResult {
  messages: number;
  files: number;
  accounts: FoundAccount[];
  unknown: FoundAccount[];
  durationMs: number;
  warnings: string[];
}

export interface Discount {
  id: string;
  name: string;
  whatHappens: string;
  whenLabel: string;
  reminderOffsetDays: number;
  reminderTitle: string;
  decide: string;
  sourceUrl: string;
  extraSourceUrl?: string;
}
