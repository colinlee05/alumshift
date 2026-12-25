import { useMemo, type ReactNode } from 'react';
import { BRAND } from '../config';
import { getSchool, ranking, schoolsReviewed } from '../lib/data';
import { addDays, buildTimeline, fmtDate, gradDate, relative, termEndInfo, type TimelineItem } from '../lib/dates';
import { buildIcs, downloadText } from '../lib/ics';
import type { AppState } from '../lib/store';
import type { Fact, School, Season } from '../types';
import { providerLabel } from './SchoolPage';
import { Badge, Callout, Ext, NextLink } from './ui';

const confidenceBadge = {
  stated: <Badge tone="green">Stated by school</Badge>,
  inferred: <Badge tone="amber">Inferred, confirm it</Badge>,
  conflicting: <Badge tone="amber">School pages disagree</Badge>,
  'not-found': <Badge tone="neutral">Not found on school pages</Badge>,
};
const BASIS_LABEL = { commencement: 'commencement', 'degree-conferral': 'degree conferral', 'term-end': 'end-of-term' } as const;
const checkedLabel = (d?: string) => (d ? `checked ${fmtDate(new Date(d + 'T12:00'))}` : '');
const severityTone = { critical: 'red', high: 'amber', medium: 'blue', low: 'neutral' } as const;

export function TimelinePage({ state, update }: { state: AppState; update: (p: Partial<AppState>) => void }) {
  const school = getSchool(state.schoolId);
  const now = new Date();
  const years = Array.from({ length: 7 }, (_, i) => now.getFullYear() - 2 + i);
  const items = useMemo(
    () => (school ? buildTimeline(school, { season: state.season, year: state.year, exactDate: state.exactDate }) : []),
    [school, state.season, state.year, state.exactDate],
  );
  if (!school) {
    return (
      <Callout title="Pick your school first">
        <a href="#/">Choose your school</a> to see your deadlines.
      </Callout>
    );
  }
  const g = { season: state.season, year: state.year, exactDate: state.exactDate };
  const gd = gradDate(school, g);
  const termInfo = termEndInfo(school, state.season, state.year);

  const downloadAll = () => {
    const events = items
      .filter((i) => i.date)
      .flatMap((i) => {
        const d = (i.earliest ?? i.date)!;
        const pre = addDays(d, -30);
        const quote = i.policy.quote ? `\n\nSchool's words: "${i.policy.quote}"` : '';
        const basis = i.dateBasis === 'published' ? 'Date stated by school.' : 'Estimated date.';
        const base = `${i.label}. ${basis}${i.policy.detail ? `\n\n${i.policy.detail}` : ''}\n\nTo do: ${i.policy.action}${quote}\n\nSource: ${i.policy.sourceUrl} (${checkedLabel(i.policy.checked)})\nVerify with ${school.shortName}. Computed by ${BRAND.name}.`;
        return [
          ...(pre > now ? [{ title: `30 days left: ${i.policy.title}`, date: pre, description: base, url: i.policy.sourceUrl }] : []),
          { title: `${i.earliest ? 'Possible deadline' : 'Deadline'}: ${i.policy.title}`, date: d, description: base, url: i.policy.sourceUrl },
        ];
      });
    downloadText(`${BRAND.name.toLowerCase()}-deadlines.ics`, buildIcs(events, `${BRAND.name}: ${school.shortName} deadlines`), 'text/calendar');
  };

  return (
    <section>
      <p className="eyebrow">{school.name}</p>
      <h1>Your deadlines</h1>
      {(school.ranking || school.sec) && (
        <p className="muted small">
          {school.ranking && (
            <>
              #{school.ranking.rank}
              {school.ranking.tie ? ' (tie)' : ''} in <Ext href={ranking.url}>{ranking.edition}</Ext>
            </>
          )}
          {school.ranking && school.sec && ' · '}
          {school.sec && 'Southeastern Conference (SEC) member'}
        </p>
      )}
      <p className="lead">{school.intro}</p>
      {school.facts && <FactsCard school={school} />}

      <div className="card form-row">
        <label>
          Graduating term
          <select value={state.season} onChange={(e) => update({ season: e.target.value as Season })}>
            <option value="spring">Spring</option>
            <option value="summer">Summer</option>
            <option value="fall">{school.fallLabel ?? 'Fall'}</option>
            {(school.calendarSystem === 'quarter' || state.season === 'winter') && <option value="winter">Winter</option>}
          </select>
        </label>
        <label>
          Year
          <select value={state.year} onChange={(e) => update({ year: Number(e.target.value) })}>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </label>
        <label>
          Exact last day (optional)
          <input type="date" value={state.exactDate} onChange={(e) => update({ exactDate: e.target.value })} />
        </label>
        <p className="muted small full">
          Counting from <strong>{fmtDate(gd)}</strong>
          {state.exactDate
            ? ' (the date you entered)'
            : termInfo.basis === 'official'
              ? ` (official ${BASIS_LABEL[termInfo.term!.basis]} date from ${school.shortName}'s academic calendar)`
              : ' (estimated term end)'}
          .{' '}
          {!state.exactDate && termInfo.basis === 'official' ? (
            <>
              Source: <Ext href={termInfo.term!.sourceUrl}>{termInfo.term!.sourceTitle}</Ext> says “{termInfo.term!.quote}”
              {termInfo.term!.tentative ? ' (marked tentative by the school)' : ''} (checked{' '}
              {fmtDate(new Date(termInfo.term!.checked + 'T12:00'))}). {termInfo.term!.note}
            </>
          ) : (
            school.termEndsNote
          )}
        </p>
      </div>

      <Callout tone="warn" title={`Verify with ${school.shortName === 'your school' ? 'your school' : school.shortName}`}>
        Each rule below quotes {school.kind === 'school' ? `${school.shortName}'s` : "the provider's"} own web pages (checked{' '}
        {fmtDate(new Date(schoolsReviewed + 'T12:00'))}). Dates marked <em>Estimated</em> are worked out from your graduation term, not
        printed by the school. Policies change, so confirm with your IT help desk before you count on a date. {BRAND.name} isn't affiliated
        with any school. <a href="#/sources">How we get our dates</a>
      </Callout>

      <ol className="timeline">
        {items.map((i) => (
          <TimelineRow key={i.policy.id} item={i} now={now} exact={!!state.exactDate} />
        ))}
      </ol>

      {school.notes.length > 0 && (
        <div className="card">
          <h3>Also good to know</h3>
          <ul>
            {school.notes.map((n, idx) => (
              <li key={idx}>{n}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="btn-row">
        <button className="btn" onClick={downloadAll}>Add deadlines to my calendar (.ics)</button>
      </div>
      <NextLink to="scan">Find accounts that use your school email</NextLink>
    </section>
  );
}

function FactLine({ label, fact, children }: { label: string; fact: Fact; children: ReactNode }) {
  return (
    <div className="fact">
      <dt>{label}</dt>
      <dd>
        {children} {confidenceBadge[fact.confidence]}
        {fact.quote && <blockquote className="quote">“{fact.quote}”</blockquote>}
        {fact.note && <span className="muted small block">{fact.note}</span>}
        {fact.sourceUrl && (
          <span className="muted small block">
            Source: <Ext href={fact.sourceUrl}>{new URL(fact.sourceUrl).hostname}</Ext> · {checkedLabel(fact.checked)}
          </span>
        )}
      </dd>
    </div>
  );
}

const alumniText: Record<string, string> = {
  'lifetime-account': 'Yes, graduates keep an email account',
  'lifetime-address': 'Yes, a lifetime alumni address',
  forwarding: 'Forwarding only',
  none: 'No alumni email',
  'not-found': 'Not found on school pages',
};

function FactsCard({ school }: { school: School }) {
  const f = school.facts!;
  return (
    <div className="card">
      <h3>At a glance</h3>
      <dl className="facts">
        <FactLine label="Email system" fact={f.provider}>
          {providerLabel[school.provider]} · @{school.emailDomains.join(', @')}
        </FactLine>
        <FactLine label="Alumni email or forwarding" fact={f.alumniEmail}>
          {alumniText[f.alumniEmail.value] ?? f.alumniEmail.value}
          {f.alumniEmail.address ? ` (${f.alumniEmail.address})` : ''}
        </FactLine>
        <FactLine label="Sign in to keep it?" fact={f.keepActive}>
          {f.keepActive.value === 'yes' ? 'Yes, there is a sign-in rule' : 'No sign-in rule found'}
        </FactLine>
      </dl>
    </div>
  );
}

function TimelineRow({ item, now, exact }: { item: TimelineItem; now: Date; exact: boolean }) {
  const p = item.policy;
  const past = item.date && item.date < now;
  const basis =
    item.dateBasis === 'published' ? (
      <span className="date-basis stated">Date stated by school</span>
    ) : item.dateBasis === 'computed' ? (
      <span className="date-basis">{exact ? 'Computed from your date' : 'Estimated'}</span>
    ) : null;
  return (
    <li className={`tl-item sev-${p.severity} ${past ? 'past' : ''}`}>
      <div className="tl-date">
        {item.date ? (
          <>
            {item.earliest && <span className="tl-early">As early as {fmtDate(item.earliest)}</span>}
            <span className="tl-main">{item.earliest ? `Likely ${fmtDate(item.date)}` : fmtDate(item.date)}</span>
            <span className="tl-rel">{relative(item.earliest ?? item.date, now)}</span>
            {basis}
          </>
        ) : (
          <span className="tl-main">{p.rule.type === 'noDeadline' ? 'No end date' : 'Not found'}</span>
        )}
      </div>
      <div className="tl-body">
        <h3>
          {p.title} <Badge tone={severityTone[p.severity]}>{p.severity === 'critical' ? 'Act before this' : p.severity}</Badge>
        </h3>
        <p className="muted small">{item.label}</p>
        {p.quote && (
          <blockquote className="quote">
            “{p.quote}”
          </blockquote>
        )}
        {p.detail && <p>{p.detail}</p>}
        {item.alternates.length > 0 && (
          <div className="callout callout-warn small">
            <strong>{p.kind === 'email' ? 'Email' : 'This'}: school pages disagree.</strong> We show the earliest date. Other stated rule
            {item.alternates.length > 1 ? 's' : ''}:
            <ul>
              {item.alternates.map((a) => (
                <li key={a.policy.id}>
                  {a.date ? fmtDate(a.date) : 'No date'} ({a.label}){a.policy.quote ? `: “${a.policy.quote}”` : ''}{' '}
                  <Ext href={a.policy.sourceUrl}>{a.policy.sourceTitle}</Ext>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p>
          <strong>Do this:</strong> {p.action}
        </p>
        <p className="sources">
          {confidenceBadge[p.confidence]} Source: <Ext href={p.sourceUrl}>{p.sourceTitle}</Ext>
          {p.checked && <span className="muted"> · {checkedLabel(p.checked)}</span>}
        </p>
        {p.extraSources && p.extraSources.length > 0 && (
          <ul className="extra-sources small">
            {p.extraSources.map((s) => (
              <li key={s.url + (s.quote ?? '')}>
                Also: <Ext href={s.url}>{s.title}</Ext>
                {s.quote ? <> “{s.quote}”</> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
