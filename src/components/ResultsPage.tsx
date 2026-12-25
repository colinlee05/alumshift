import { useMemo, useState } from 'react';
import { BRAND } from '../config';
import { serviceById, services } from '../lib/data';
import { fmtDate } from '../lib/dates';
import { downloadText } from '../lib/ics';
import type { AppState, StoredAccount, Update } from '../lib/store';
import type { CueType, Service } from '../types';
import { Badge, Callout, Ext, NextLink } from './ui';

type Row = StoredAccount & { service: Service | null; samples?: string[]; manual?: boolean };

const cueLabel: Record<CueType, string> = {
  signup: 'signed up',
  verify: 'verified email',
  password: 'password / security',
  receipt: 'receipts',
  student: 'student status',
};

const groups = [
  { id: 'money', title: 'Money & banking: do these first', blurb: 'Losing this email can lock you out of password resets, statements, and fraud alerts.' },
  { id: 'student', title: 'Tied to your student status', blurb: 'Student pricing or verification often ends at graduation. Switch the email before you re-verify or change plans.' },
  { id: 'normal', title: 'Everything else', blurb: '' },
  { id: 'unknown', title: "Possible accounts we don't recognize", blurb: 'These senders sent a welcome, verify, or password email. Check whether you still use them.' },
] as const;

export function ResultsPage({
  state,
  update,
  samples,
}: {
  state: AppState;
  update: Update;
  samples: Record<string, string[]>;
}) {
  const [filter, setFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [addId, setAddId] = useState('');
  const scan = state.scan;

  const rows: Row[] = useMemo(() => {
    const found: Row[] = (scan?.accounts ?? []).map((a) => ({ ...a, service: a.serviceId ? serviceById.get(a.serviceId) ?? null : null }));
    const have = new Set(found.map((r) => r.serviceId));
    const manual: Row[] = state.manual
      .filter((id) => !have.has(id) && serviceById.has(id))
      .map((id) => ({
        key: id,
        serviceId: id,
        domain: serviceById.get(id)!.domains[0],
        displayName: serviceById.get(id)!.name,
        count: 0,
        firstSeen: null,
        lastSeen: null,
        cues: [],
        service: serviceById.get(id)!,
        manual: true,
      }));
    const unknown: Row[] = (scan?.unknown ?? []).map((a) => ({ ...a, service: null }));
    return [...found, ...manual, ...unknown].filter((r) => !state.hidden[r.key]).map((r) => ({ ...r, samples: samples[r.key] }));
  }, [scan, state.manual, state.hidden, samples]);

  const groupOf = (r: Row) => (r.service ? r.service.priority : 'unknown');
  const visible = rows.filter((r) => (filter === 'all' ? true : filter === 'done' ? state.done[r.key] : !state.done[r.key]));
  const doneCount = rows.filter((r) => state.done[r.key]).length;

  const toggle = (key: string) => update((s) => ({ done: { ...s.done, [key]: !s.done[key] } }));
  const hide = (key: string) => update((s) => ({ hidden: { ...s.hidden, [key]: true } }));

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [['Done', 'Account', 'Priority', 'Emails found', 'Last email', 'Change email at', 'How'].map(esc).join(',')];
    for (const g of groups)
      for (const r of rows.filter((x) => groupOf(x) === g.id))
        lines.push(
          [
            state.done[r.key] ? 'yes' : 'no',
            r.displayName,
            g.id,
            String(r.count),
            r.lastSeen ? new Date(r.lastSeen).toISOString().slice(0, 10) : '',
            r.service?.changeEmailUrl ?? `https://${r.domain}`,
            r.service?.howTo ?? 'Sign in and look for account settings > email',
          ]
            .map(esc)
            .join(','),
        );
    downloadText(`${BRAND.name.toLowerCase()}-accounts.csv`, lines.join('\r\n'), 'text/csv');
  };

  const addable = services.filter((s) => !rows.some((r) => r.serviceId === s.id)).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <section>
      <h1>Accounts to move to your personal email</h1>
      {scan ? (
        <p className="lead">
          Found <b>{(scan.accounts.length + scan.unknown.length).toLocaleString()}</b> likely accounts in <b>{scan.messages.toLocaleString()}</b> emails
          (scanned {fmtDate(scan.at)}). Nothing left this device.
        </p>
      ) : (
        <Callout title="No scan yet">
          <a href="#/scan">Scan an export of your inbox</a> to fill this list automatically, or add accounts by hand below.
        </Callout>
      )}

      <div className="toolbar no-print">
        <div className="seg" role="tablist" aria-label="Filter">
          {(['all', 'todo', 'done'] as const).map((f) => (
            <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>
              {f === 'all' ? `All (${rows.length})` : f === 'todo' ? `To do (${rows.length - doneCount})` : `Done (${doneCount})`}
            </button>
          ))}
        </div>
        <div className="btn-row">
          <button className="btn" onClick={() => window.print()}>Print / Save PDF</button>
          <button className="btn" onClick={exportCsv}>Download CSV</button>
        </div>
      </div>
      {rows.length > 0 && (
        <div className="meter" aria-label={`${doneCount} of ${rows.length} done`}>
          <div style={{ width: `${rows.length ? (doneCount / rows.length) * 100 : 0}%` }} />
        </div>
      )}

      {groups.map((g) => {
        const list = visible.filter((r) => groupOf(r) === g.id);
        if (!list.length) return null;
        return (
          <div key={g.id} className={`group group-${g.id}`}>
            <h2>
              {g.title} <span className="count">{list.length}</span>
            </h2>
            {g.blurb && <p className="muted small">{g.blurb}</p>}
            <ul className="acct-list">
              {list.map((r) => (
                <li key={r.key} className={`acct ${state.done[r.key] ? 'done' : ''}`}>
                  <label className="acct-check">
                    <input type="checkbox" checked={!!state.done[r.key]} onChange={() => toggle(r.key)} aria-label={`Mark ${r.displayName} done`} />
                  </label>
                  <div className="acct-body">
                    <div className="acct-title">
                      <strong>{r.displayName}</strong>
                      {!r.service && <span className="muted small"> {r.domain}</span>}
                      {g.id === 'money' && <Badge tone="red">Money</Badge>}
                      {g.id === 'student' && <Badge tone="amber">Student-verified</Badge>}
                      {r.manual && <Badge>Added by you</Badge>}
                      {r.cues.map((c) => (
                        <Badge key={c} tone="blue">{cueLabel[c]}</Badge>
                      ))}
                    </div>
                    {!r.manual && (
                      <p className="muted small">
                        {r.count} email{r.count === 1 ? '' : 's'} · last seen {fmtDate(r.lastSeen)}
                        {r.firstSeen && r.firstSeen !== r.lastSeen ? ` · first ${fmtDate(r.firstSeen)}` : ''}
                      </p>
                    )}
                    {r.samples && r.samples.length > 0 && (
                      <p className="samples small">“{r.samples.slice(0, 2).join('”, “')}”</p>
                    )}
                    {r.service ? (
                      <p className="small">
                        <Ext href={r.service.changeEmailUrl}>Change email on {r.service.name.split(' (')[0]}</Ext> · {r.service.howTo}
                        {r.service.linkCheck === 'general-page' && <span className="muted"> (link opens the main site; sign in and find account settings)</span>}
                      </p>
                    ) : (
                      <p className="small">
                        <Ext href={`https://${r.domain}`}>Open {r.domain}</Ext> · Sign in, then look for Account or Profile › Email. If you don't use it, delete the account.
                        <button className="link-btn no-print" onClick={() => hide(r.key)}>Not an account, hide</button>
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <div className="card no-print">
        <h3>Add an account we missed</h3>
        <div className="form-row">
          <select value={addId} onChange={(e) => setAddId(e.target.value)} aria-label="Service">
            <option value="">Choose a service…</option>
            {addable.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <button
            className="btn"
            disabled={!addId}
            onClick={() => {
              update((s) => ({ manual: [...s.manual, addId], hidden: { ...s.hidden, [addId]: false } }));
              setAddId('');
            }}
          >
            Add
          </button>
        </div>
        <p className="muted small">
          Also check the logins saved in your password manager or browser for your school email. Those are accounts too.
        </p>
      </div>
      <NextLink to="discounts">Student discounts that will end</NextLink>
    </section>
  );
}
