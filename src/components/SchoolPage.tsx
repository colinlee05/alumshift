import { useMemo, useState } from 'react';
import { BRAND } from '../config';
import { ranking, schools, searchSchools } from '../lib/data';
import type { AppState } from '../lib/store';
import type { School } from '../types';

export const providerLabel: Record<School['provider'], string> = {
  microsoft: 'Microsoft 365 · Outlook',
  google: 'Google Workspace · Gmail',
  other: 'Other email system',
  unknown: 'Email provider not confirmed',
};

const featured = ['lsu', 'subr', 'alabama', 'utexas', 'uga', 'mit', 'stanford', 'umich'];

function Tags({ s }: { s: School }) {
  return (
    <span className="school-tags">
      {s.ranking && <span className="tag">U.S. News #{s.ranking.rank}{s.ranking.tie ? ' (tie)' : ''}</span>}
      {s.sec && <span className="tag tag-sec">SEC</span>}
      {s.emailRetention?.status === 'not-found' && <span className="tag tag-muted">Email end date not published</span>}
    </span>
  );
}

export function SchoolPage({ state, update, go }: { state: AppState; update: (p: Partial<AppState>) => void; go: (r: string) => void }) {
  const [q, setQ] = useState('');
  const named = schools.filter((s) => s.kind === 'school');
  const generic = schools.filter((s) => s.kind === 'generic');
  const results = useMemo(() => searchSchools(q), [q]);
  const shown = q.trim() ? results.slice(0, 30) : featured.map((id) => named.find((s) => s.id === id)).filter((s): s is School => !!s);
  const pick = (id: string) => {
    update({ schoolId: id });
    go('timeline');
  };
  return (
    <section>
      <div className="hero">
        <div className="hero-text">
        <p className="step-label">Graduation checklist</p>
        <h1>{BRAND.tagline}</h1>
        <p className="lead">
          Your school email, files, and student discounts end on different dates after you graduate. {BRAND.name} shows those
          dates and finds accounts tied to your school email. It scans an export of your inbox right on this device.
        </p>
        </div>
        <ul className="hero-points">
          <li><strong>Deadlines</strong> for email, OneDrive, and software, quoted from your school's own pages.</li>
          <li><strong>Accounts</strong> signed up with your school email, ready to switch.</li>
          <li><strong>Private</strong>: no sign-in, no upload, works offline.</li>
        </ul>
      </div>

      <div className="section-head">
        <h2 id="pick">Where do you go to school?</h2>
      </div>
      <div className="picker">
        <label htmlFor="school-search" className="picker-label">
          Search {named.length} schools by name, nickname, or email domain
        </label>
        <input
          id="school-search"
          type="search"
          autoComplete="off"
          spellCheck={false}
          placeholder="e.g. Texas A&M, Bama, @crimson.ua.edu"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <p className="muted small">
          Covers the {ranking.edition.replace('U.S. News & World Report, ', 'U.S. News ')} top 100 (with ties) and every SEC school. Search
          runs on this device. <a href="#/sources">How we get our dates</a>
        </p>
      </div>

      {q.trim() && results.length === 0 && <p className="muted">No match for “{q}”. Pick your email provider below instead.</p>}
      {q.trim() && results.length > 0 && (
        <p className="muted small" aria-live="polite">
          {results.length} match{results.length === 1 ? '' : 'es'}
          {results.length > 30 ? ', showing 30' : ''}
        </p>
      )}
      {!q.trim() && <p className="list-label">Popular picks</p>}
      <div className="school-grid" role="list">
        {shown.map((s) => (
          <button key={s.id} role="listitem" className={`school-card ${state.schoolId === s.id ? 'selected' : ''}`} onClick={() => pick(s.id)}>
            <span className="school-name">{s.name}</span>
            <span className="school-meta">
              @{s.emailDomains[0]} · {providerLabel[s.provider]}
            </span>
            <Tags s={s} />
          </button>
        ))}
      </div>
      <p className="list-label">Not listed? Pick your school's email provider</p>
      <div className="school-grid" role="list">
        {generic.map((s) => (
          <button key={s.id} role="listitem" className={`school-card generic ${state.schoolId === s.id ? 'selected' : ''}`} onClick={() => pick(s.id)}>
            <span className="school-name">{s.name}</span>
            <span className="school-meta">{s.provider === 'microsoft' ? 'Your email opens in Outlook or outlook.office.com' : 'Your email opens in Gmail'}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
