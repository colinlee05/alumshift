import { useEffect, useRef, useState } from 'react';
import { BRAND } from './config';
import { DiscountsPage } from './components/DiscountsPage';
import { MovePage } from './components/MovePage';
import { ResultsPage } from './components/ResultsPage';
import { ScanPage } from './components/ScanPage';
import { SchoolPage } from './components/SchoolPage';
import { SourcesPage } from './components/SourcesPage';
import { TimelinePage } from './components/TimelinePage';
import { getSchool } from './lib/data';
import { useAppState, useHashRoute } from './lib/store';
import type { ScanResult } from './types';

const NAV = [
  { id: '', label: 'School' },
  { id: 'timeline', label: 'Deadlines' },
  { id: 'scan', label: 'Scan' },
  { id: 'results', label: 'Accounts' },
  { id: 'discounts', label: 'Discounts' },
  { id: 'move', label: 'Move files' },
];

export function App() {
  const { state, update, clearAll } = useAppState();
  const [route, go] = useHashRoute();
  // Email subjects from the last scan live only in memory (never in storage).
  const [samples, setSamples] = useState<Record<string, string[]>>({});
  const school = getSchool(state.schoolId);

  const onResult = (r: ScanResult) => {
    const strip = ({ samples: _s, ...rest }: ScanResult['accounts'][number]) => rest; // eslint-disable-line @typescript-eslint/no-unused-vars
    setSamples(Object.fromEntries([...r.accounts, ...r.unknown].map((a) => [a.key, a.samples])));
    update({ scan: { messages: r.messages, files: r.files, at: Date.now(), accounts: r.accounts.map(strip), unknown: r.unknown.map(strip) } });
    go('results');
  };

  const current = NAV.some((n) => n.id === route) || route === 'sources' ? route : '';
  // On narrow screens the step list scrolls sideways; keep the current step in view.
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('a.active');
    if (nav && active) {
      const left = active.offsetLeft - nav.offsetLeft;
      if (left < nav.scrollLeft || left + active.offsetWidth > nav.scrollLeft + nav.clientWidth) {
        nav.scrollLeft = Math.max(0, left - 20);
      }
    }
  }, [current]);
  return (
    <div className="app">
      <div className="site-header no-print">
        <header className="topbar wrap">
          <a className="brand" href="#/">
            {BRAND.name}
          </a>
          <div className="topbar-meta">
            {school && <span className="school-pill">{school.shortName === 'your school' ? school.name.replace('My school uses ', '') : school.shortName}</span>}
            <a className="topbar-link" href="#/sources">How we get our dates</a>
          </div>
        </header>
        <nav ref={navRef} className="stepper wrap" aria-label="Steps">
          {NAV.map((n, i) => (
            <a key={n.id} href={`#/${n.id}`} className={current === n.id ? 'active' : ''} aria-current={current === n.id ? 'page' : undefined}>
              <span className="num">{String(i + 1).padStart(2, '0')}</span>
              {n.label}
            </a>
          ))}
        </nav>
      </div>
      <main className="container">
        {current === '' && <SchoolPage state={state} update={update} go={go} />}
        {current === 'timeline' && <TimelinePage state={state} update={update} />}
        {current === 'scan' && <ScanPage state={state} onResult={onResult} />}
        {current === 'results' && <ResultsPage state={state} update={update} samples={samples} />}
        {current === 'discounts' && <DiscountsPage state={state} update={update} />}
        {current === 'move' && <MovePage state={state} />}
        {current === 'sources' && <SourcesPage />}
      </main>
      <footer className="footer wrap">
        <p>
          <b>{BRAND.name}</b> is an independent tool. It is not affiliated with, endorsed by, or sponsored by any university, athletic
          conference, ranking publisher, or company listed. Dates come from schools' public pages and our estimates; <strong>verify them with your school</strong>.
          School names are used only to identify them.
        </p>
        <p className="no-print">
          Everything runs in your browser. No analytics, no uploads. <a href="#/sources">How we get our dates</a> ·{' '}
          <a href="#/sources">Report a correction</a> ·{' '}
          <button
            className="link-btn"
            onClick={() => {
              if (confirm('Clear your school, deadlines, scan results and checklist from this browser?')) {
                setSamples({});
                clearAll();
                go('');
              }
            }}
          >
            Clear everything
          </button>
        </p>
      </footer>
    </div>
  );
}
