import { BRAND } from '../config';
import { discounts, getSchool } from '../lib/data';
import { addDays, fmtDate, gradDate } from '../lib/dates';
import { buildIcs, downloadText } from '../lib/ics';
import type { AppState, Update } from '../lib/store';
import { Callout, Ext, NextLink } from './ui';

export function DiscountsPage({ state, update }: { state: AppState; update: Update }) {
  const school = getSchool(state.schoolId ?? 'other-microsoft')!;
  const gd = gradDate(school, { season: state.season, year: state.year, exactDate: state.exactDate });
  const today = new Date();
  const reminderDate = (offset: number) => {
    const d = addDays(gd, offset);
    return d < today ? addDays(today, 3) : d;
  };
  const selected = discounts.filter((d) => state.discountsHave[d.id]);

  const download = (ids: string[]) => {
    const evs = discounts
      .filter((d) => ids.includes(d.id))
      .map((d) => ({
        title: d.reminderTitle,
        date: reminderDate(d.reminderOffsetDays),
        description: `${d.whatHappens}\n\nDecide: ${d.decide}\n\nThis is a reminder from ${BRAND.name}. Check the official page; terms change.`,
        url: d.sourceUrl,
      }));
    downloadText(`${BRAND.name.toLowerCase()}-discount-reminders.ics`, buildIcs(evs, `${BRAND.name}: student discounts`), 'text/calendar');
  };

  return (
    <section>
      <h1>Student discounts that will end</h1>
      <p className="lead">
        Most student plans don't cancel when you graduate. They quietly move to full price. Check the ones you have, then add
        reminders to your calendar. Reminders are set around your graduation ({fmtDate(gd)}).
      </p>
      <div className="discount-grid">
        {discounts.map((d) => (
          <article key={d.id} className={`card discount ${state.discountsHave[d.id] ? 'selected' : ''}`}>
            <label className="discount-head">
              <input
                type="checkbox"
                checked={!!state.discountsHave[d.id]}
                onChange={() => update((s) => ({ discountsHave: { ...s.discountsHave, [d.id]: !s.discountsHave[d.id] } }))}
              />
              <h3>{d.name}</h3>
            </label>
            <p>{d.whatHappens}</p>
            <p className="small"><b>When:</b> {d.whenLabel}</p>
            <p className="small"><b>Decide:</b> {d.decide}</p>
            <p className="small sources">
              <Ext href={d.sourceUrl}>Official page</Ext>
              {d.extraSourceUrl && (
                <>
                  {' · '}
                  <Ext href={d.extraSourceUrl}>More</Ext>
                </>
              )}
            </p>
            <button className="btn btn-small" onClick={() => download([d.id])}>
              Reminder for {fmtDate(reminderDate(d.reminderOffsetDays))} (.ics)
            </button>
          </article>
        ))}
      </div>
      <div className="btn-row">
        <button className="btn btn-primary" disabled={!selected.length} onClick={() => download(selected.map((d) => d.id))}>
          Download reminders for the {selected.length || ''} I have (.ics)
        </button>
      </div>
      <Callout tone="info">Prices and rules here come from each company's help pages as of late October 2026. Always check the official page before you decide.</Callout>
      <NextLink to="move">Move your files and email</NextLink>
    </section>
  );
}
