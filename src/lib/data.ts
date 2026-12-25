import schoolsJson from '../../data/schools.json';
import servicesJson from '../../data/services.json';
import discountsJson from '../../data/discounts.json';
import type { CueType, Discount, School, Service } from '../types';

export const schools = schoolsJson.schools as unknown as School[];
export const schoolsReviewed = schoolsJson.lastReviewed;
export const ranking = schoolsJson.ranking;
export const schoolStats = schoolsJson.stats;
export const termDefaults = schoolsJson.termDefaults;
export const services = servicesJson.services as Service[];
export const cues = servicesJson.cues as Record<CueType, string[]>;
export const discounts = discountsJson.items as Discount[];
export const serviceById = new Map(services.map((s) => [s.id, s]));
export const getSchool = (id: string | null | undefined) => schools.find((s) => s.id === id) ?? null;

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9@.&]+/g, ' ')
    .trim();

/**
 * Search named schools by name, nickname, or email domain. Typing an address ("me@crimson.ua.edu") or a bare
 * domain matches the school that owns it. Runs entirely in memory.
 */
export function searchSchools(query: string, list: School[] = schools): School[] {
  const named = list.filter((s) => s.kind === 'school');
  const q = fold(query);
  if (!q) return [];
  const at = q.includes('@') ? q.slice(q.lastIndexOf('@') + 1) : null;
  const scored: { s: School; score: number }[] = [];
  for (const s of named) {
    let score = 0;
    const name = fold(s.name);
    const nicks = (s.nicknames ?? []).map(fold).concat(fold(s.shortName));
    const doms = s.emailDomains.map((d) => d.toLowerCase());
    if (at) {
      if (doms.some((d) => at === d || at.endsWith('.' + d))) score = 100;
    } else {
      if (doms.some((d) => d === q || q.endsWith('.' + d))) score = 95;
      else if (doms.some((d) => d.startsWith(q))) score = 60;
      if (nicks.some((n) => n === q)) score = Math.max(score, 90);
      if (name === q) score = Math.max(score, 85);
      else if (name.startsWith(q)) score = Math.max(score, 70);
      else if (name.split(' ').some((w) => w.startsWith(q))) score = Math.max(score, q.length >= 3 ? 50 : 0);
      if (q.length >= 3 && name.includes(q)) score = Math.max(score, 40);
      if (nicks.some((n) => n.startsWith(q))) score = Math.max(score, 65);
      const words = q.split(' ').filter(Boolean);
      if (words.length > 1 && words.every((w) => name.includes(w) || nicks.some((n) => n.includes(w)))) score = Math.max(score, 45);
    }
    if (score > 0) scored.push({ s, score });
  }
  return scored.sort((a, b) => b.score - a.score || a.s.name.localeCompare(b.s.name)).map((x) => x.s);
}
