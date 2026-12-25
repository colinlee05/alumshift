import { BRAND, CORRECTIONS_EMAIL } from '../config';
import { fmtDate } from '../lib/dates';
import { ranking, schoolStats, schoolsReviewed, schools, termDefaults } from '../lib/data';
import { Callout, Ext } from './ui';

const md = (s: string) => {
  const [m, d] = s.split('-').map(Number);
  return new Date(2000, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
};


const TERM_ORDER = ['2026-fall', '2027-winter', '2027-spring', '2027-summer', '2027-fall'];
const TERM_NAME: Record<string, string> = {
  '2026-fall': 'Fall 2026', '2027-winter': 'Winter 2027', '2027-spring': 'Spring 2027', '2027-summer': 'Summer 2027', '2027-fall': 'Fall 2027',
};
const termName = (k: string, fallLabel?: string) => (TERM_NAME[k] ?? k).replace('Fall', fallLabel ?? 'Fall');
const joinList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]);
const wanted = (quarter: boolean) => TERM_ORDER.filter((k) => quarter || k !== '2027-winter');

function CalendarCoverage() {
  const named = schools.filter((s) => s.kind !== 'generic');
  const withOfficial = named.filter((s) => Object.keys(s.calendarTerms ?? {}).length > 0);
  const full = withOfficial.filter((s) => wanted(s.calendarSystem === 'quarter').every((k) => s.calendarTerms![k]));
  const partial = withOfficial.filter((s) => !full.includes(s));
  const estimated = named.filter((s) => !withOfficial.includes(s));
  return (
    <>
      <li>
        Official calendar dates: {withOfficial.length} of {named.length} schools use dates from their own academic calendar for at least one
        term from Fall 2026 through Fall 2027 (quarter schools also include Winter 2027). We don't carry a date over from another year: if
        your term isn't listed, the generic estimate is used.
      </li>
      <li>
        All of those terms are official for {full.length} schools: {joinList(full.map((s) => s.name))}.
      </li>
      <li>
        Some terms are official for {partial.length} schools. The rest of their terms are estimated because the school hadn't published that
        term, or we couldn't confirm a date on its calendar:
        <ul>
          {partial.map((s) => {
            const q = s.calendarSystem === 'quarter';
            const have = wanted(q).filter((k) => s.calendarTerms![k]);
            const miss = wanted(q).filter((k) => !s.calendarTerms![k]);
            return (
              <li key={s.id}>
                {s.name}: official for {joinList(have.map((k) => termName(k, s.fallLabel)))}; estimated for{' '}
                {joinList(miss.map((k) => termName(k, s.fallLabel)))}.
              </li>
            );
          })}
        </ul>
      </li>
      <li>
        Still estimated for every term ({estimated.length} schools): {joinList(estimated.map((s) => s.name))}. We couldn't confirm
        official dates on these schools' own calendar pages, so they keep the generic estimates.
      </li>
    </>
  );
}

export function SourcesPage() {
  const st = schoolStats;
  return (
    <section className="prose">
      <h1>How we get our dates</h1>
      <p className="lead">
        Every date in {BRAND.name} comes from a rule written on a school's own web pages. We quote the rule word for word, link the page,
        and say when we last checked it. If a school doesn't say, we say “not found” instead of guessing.
      </p>

      <h2>Which schools are covered</h2>
      <p>
        {st.schools} schools: the top 100 of the <Ext href={ranking.url}>{ranking.edition}</Ext> ranking (released{' '}
        {fmtDate(new Date(ranking.released + 'T12:00'))}), plus all {st.secSchools} Southeastern Conference schools, plus Southern
        University. Ties are kept, so the top 100 has {st.top100Entries} schools. {st.secOutsideTop100} SEC schools aren't in the top 100 and
        were added on their own.
      </p>
      <p className="muted small">{ranking.note}</p>

      <h2>What counts as a source</h2>
      <ul>
        <li>Only the school's own pages: IT, help desk, knowledge base, registrar, or alumni association. No forums, news sites, or other schools.</li>
        <li>Each fact stores the page link, a short exact quote, the date we checked it, and a confidence level.</li>
        <li>We re-checked every quote against a saved copy of its page. Pages we couldn't open are logged and not used.</li>
      </ul>

      <h2>Confidence levels</h2>
      <dl className="facts">
        <div className="fact">
          <dt>Stated by school</dt>
          <dd>The school's page says it in the quoted words.</dd>
        </div>
        <div className="fact">
          <dt>Inferred</dt>
          <dd>
            Not written as a rule, but follows from something the school says, or (for the email system only) from public DNS mail
            records. Confirm these.
          </dd>
        </div>
        <div className="fact">
          <dt>Not found</dt>
          <dd>We couldn't find it on the school's public pages. We never fill in a date.</dd>
        </div>
      </dl>

      <h2>How a date is worked out</h2>
      <ul>
        <li>
          Schools measure from different points: your graduation date, your degree conferral, or your last enrolled term. We start from
          your graduation term and show what the school measures from next to each rule.
        </li>
        <li>
          <strong>Estimated</strong> means we added the school's stated time to your graduation date. <strong>Date stated by school</strong>{' '}
          means the school printed that exact date.
        </li>
        <li>
          Unless you type your exact last day, we count from the end of your graduation term. Where we have the school's own academic
          calendar for that exact term, we use its official commencement or end-of-term date and show the source and quote on your
          timeline; that date is labeled <em>official</em>. For every other school and term, we assume terms end on {md(termDefaults.spring)}{' '}
          (spring), {md(termDefaults.summer)} (summer), and {md(termDefaults.fall)} (fall). These are estimates, not any school's calendar,
          and are labeled <em>estimated</em>.
        </li>
        <CalendarCoverage />
        <li>When a school's pages disagree, we keep both rules and show the earlier date.</li>
        <li>“Next January 1 after graduation” style rules use the first day of that month. For example, WPI keeps new graduates' email until February 1 of the year after they graduate.</li>
      </ul>

      <h2>What we found</h2>
      <ul>
        <li>
          Email after graduation: stated for {st.emailRetention.stated} schools, inferred for {st.emailRetention.inferred}, not found for{' '}
          {st.emailRetention['not-found']}. {st.emailIndefinite} say graduates keep an email account with no set end date.
        </li>
        <li>
          Email systems: Microsoft 365 at {st.provider.microsoft}, Google Workspace at {st.provider.google}, not confirmed at{' '}
          {st.provider.unknown}. {st.providerConfidence.stated} of these are stated by the school; {st.providerConfidence.inferred} are
          inferred from DNS.
        </li>
        <li>{st.keepActiveRule} schools say you must keep signing in, or the account is closed.</li>
      </ul>
      <p className="muted small">Data last reviewed {fmtDate(new Date(schoolsReviewed + 'T12:00'))}. Everything is bundled into this page; nothing is downloaded while you use it.</p>

      <h2 id="corrections">Report a correction</h2>
      <p>
        If a date or quote is wrong, email{' '}
        <a href={`mailto:${CORRECTIONS_EMAIL}`}>{CORRECTIONS_EMAIL}</a> with the school, the page link, and what changed.
      </p>

      <Callout tone="info" title="Verify with your school">
        {BRAND.name} is independent and not affiliated with any school or the ranking publisher. Policies change without notice. Check with
        your school's IT help desk before you rely on a date.
      </Callout>
    </section>
  );
}
