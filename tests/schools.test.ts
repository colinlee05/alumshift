import { describe, expect, it } from 'vitest';
import schoolsJson from '../data/schools.json';
import { getSchool, schools, searchSchools } from '../src/lib/data';
import { buildTimeline, computeItem, fmtDate, type GradInput } from '../src/lib/dates';
import type { Policy, PolicyRule, School } from '../src/types';

const base = getSchool('other-microsoft')!; // termEnds 05-15 / 08-08 / 12-15 style generic
const fake = (rule: PolicyRule, extra: Partial<Policy> = {}): Policy => ({
  id: 'x', title: 't', rule, detail: '', action: '', confidence: 'stated', severity: 'high', sourceTitle: 's', sourceUrl: 'https://x.edu', ...extra,
});
const school: School = { ...base, termEnds: { spring: '05-15', summer: '08-08', fall: '12-15' } };
const g: GradInput = { season: 'spring', year: 2026 };
const at = (rule: PolicyRule, gi: GradInput = g) => computeItem(school, gi, fake(rule));

describe('date rules', () => {
  it('after: years, months, days from grad date', () => {
    expect(fmtDate(at({ type: 'after', from: 'graduation', years: 1 }).date)).toBe('May 15, 2027');
    expect(fmtDate(at({ type: 'after', from: 'last-enrolled-term', months: 6, days: 30 }).date)).toBe('Dec 15, 2026');
    expect(at({ type: 'after', from: 'graduation', days: 90 }).dateBasis).toBe('computed');
  });
  it('after: uses an exact published date for the matching class only', () => {
    const r: PolicyRule = { type: 'after', from: 'graduation', days: 30, exact: { '2026-spring': '2026-06-20' } };
    const hit = at(r);
    expect(fmtDate(hit.date)).toBe('Jun 20, 2026');
    expect(hit.dateBasis).toBe('published');
    const miss = at(r, { season: 'fall', year: 2026 });
    expect(fmtDate(miss.date)).toBe('Jan 14, 2027');
    expect(miss.dateBasis).toBe('computed');
  });
  it('byTerm uses the season row and year offset', () => {
    const r: PolicyRule = { type: 'byTerm', from: 'graduation', terms: { spring: [9, 10, 0], fall: [2, 1, 1] } };
    expect(fmtDate(at(r).date)).toBe('Sep 10, 2026');
    expect(fmtDate(at(r, { season: 'fall', year: 2026 }).date)).toBe('Feb 1, 2027');
    expect(at(r, { season: 'summer', year: 2026 }).date).toBeNull();
  });
  it('annualMonth picks the next such month after graduation', () => {
    expect(fmtDate(at({ type: 'annualMonth', from: 'graduation', month: 1 }).date)).toBe('Jan 1, 2027');
    expect(fmtDate(at({ type: 'annualMonth', from: 'graduation', month: 9 }).date)).toBe('Sep 1, 2026');
  });
  it('until, atGraduation, noDeadline, unknown', () => {
    expect(fmtDate(at({ type: 'until', date: '2029-12-31' }).date)).toBe('Dec 31, 2029');
    expect(fmtDate(at({ type: 'atGraduation', from: 'graduation' }).date)).toBe('May 15, 2026');
    expect(at({ type: 'noDeadline' }).date).toBeNull();
    expect(at({ type: 'unknown' }).date).toBeNull();
  });
  it('an exact last day overrides the term estimate', () => {
    expect(fmtDate(at({ type: 'after', from: 'graduation', months: 1 }, { ...g, exactDate: '2026-05-02' }).date)).toBe('Jun 2, 2026');
  });
  it('conflicting rules collapse to the earliest, keeping the other as an alternate', () => {
    const s: School = {
      ...school,
      policies: [
        fake({ type: 'after', from: 'graduation', years: 1 }, { id: 'a', conflictGroup: 'email' }),
        fake({ type: 'after', from: 'graduation', months: 6 }, { id: 'b', conflictGroup: 'email' }),
      ],
    };
    const t = buildTimeline(s, g);
    expect(t).toHaveLength(1);
    expect(t[0].policy.id).toBe('b');
    expect(t[0].alternates.map((a) => a.policy.id)).toEqual(['a']);
  });
  it('every school builds a timeline without throwing', () => {
    for (const s of schools) for (const season of ['spring', 'summer', 'fall'] as const) expect(() => buildTimeline(s, { season, year: 2026 })).not.toThrow();
  });
});

describe('school picker search', () => {
  const ids = (q: string) => searchSchools(q).map((s) => s.id);
  it('finds by name, nickname, and domain', () => {
    expect(ids('Louisiana State')[0]).toBe('lsu');
    expect(ids('bama')).toContain('alabama');
    expect(ids('crimson.ua.edu')[0]).toBe('alabama');
    expect(ids('someone@crimson.ua.edu')[0]).toBe('alabama');
    expect(ids('@lsu.edu')[0]).toBe('lsu');
    expect(ids('mit')[0]).toBe('mit');
  });
  it('ignores case and returns nothing for empty or unknown input', () => {
    expect(ids('TEXAS').length).toBeGreaterThan(1);
    expect(ids('')).toEqual([]);
    expect(ids('zzzz-not-a-school')).toEqual([]);
  });
  it('never returns the generic provider fallbacks', () => {
    expect(searchSchools('microsoft').every((s) => s.kind === 'school')).toBe(true);
    expect(schools.filter((s) => s.kind === 'generic').map((s) => s.provider).sort()).toEqual(['google', 'microsoft']);
  });
});

describe('school data integrity', () => {
  const named = schools.filter((s) => s.kind === 'school');
  it('has ranking metadata, ties, and all 16 SEC schools', () => {
    expect(schoolsJson.ranking.url).toMatch(/^https:\/\/www\.usnews\.com\//);
    expect(schoolsJson.ranking.edition).toMatch(/U\.S\. News/);
    expect(named.filter((s) => s.ranking).length).toBeGreaterThanOrEqual(100);
    expect(named.filter((s) => s.sec).map((s) => s.id).sort()).toHaveLength(16);
    for (const id of ['utexas', 'oklahoma', 'lsu', 'subr']) expect(getSchool(id)).not.toBeNull();
  });
  it('every stated or conflicting rule has a quote, https source, and check date; no unknown rule has a date', () => {
    for (const s of named)
      for (const p of s.policies) {
        if (p.confidence === 'stated' || p.confidence === 'conflicting') {
          expect(p.quote, `${s.id}/${p.id}`).toBeTruthy();
          expect(p.sourceUrl, `${s.id}/${p.id}`).toMatch(/^https?:\/\//);
          expect(p.checked, `${s.id}/${p.id}`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        }
        if (p.confidence === 'not-found') expect(['unknown', 'noDeadline']).toContain(p.rule.type);
      }
  });
  it('stated facts carry a quote and source; ids and domains are unique', () => {
    for (const s of named) {
      for (const f of Object.values(s.facts ?? {})) if (f.confidence === 'stated') expect(f.quote && f.sourceUrl, s.id).toBeTruthy();
    }
    expect(new Set(schools.map((s) => s.id)).size).toBe(schools.length);
    // Rutgers' three ranked campuses share one email system; no other school shares a domain.
    const doms = named.filter((s) => !s.id.startsWith('rutgers')).flatMap((s) => s.emailDomains);
    expect(new Set(doms).size).toBe(doms.length);
  });
});

describe('account-closure chaining', () => {
  it('counts "after your account closes" from the school\'s own closing date', () => {
    const s: School = {
      ...school,
      policies: [
        fake({ type: 'after', from: 'graduation', days: 120 }, { id: 'e', kind: 'email' }),
        fake({ type: 'after', from: 'account-closure', years: 2 }, { id: 'f', kind: 'forwarding' }),
      ],
    };
    const t = buildTimeline(s, g);
    expect(fmtDate(t.find((i) => i.policy.id === 'f')!.date)).toBe('Sep 12, 2028');
  });
});
