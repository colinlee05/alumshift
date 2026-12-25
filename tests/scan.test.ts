import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cues, getSchool, services } from '../src/lib/data';
import { buildTimeline, fmtDate } from '../src/lib/dates';
import { decodeRfc2047, parseHeaderBlock } from '../src/lib/headers';
import { parseOlmMessageXml } from '../src/lib/olm';
import { scanInputs, type ScanInput } from '../src/lib/scan';
import { buildIcs } from '../src/lib/ics';

const expected = JSON.parse(readFileSync('samples/expected.json', 'utf8')) as {
  mbox: string[];
  mboxUnknown: string[];
  olm: string[];
};

function input(path: string, chunkSize = 64 * 1024): ScanInput {
  const bytes = new Uint8Array(readFileSync(path));
  return {
    name: path,
    size: bytes.length,
    stream: () =>
      new ReadableStream<Uint8Array>({
        start(c) {
          for (let i = 0; i < bytes.length; i += chunkSize) c.enqueue(bytes.slice(i, i + chunkSize));
          c.close();
        },
      }),
  };
}

const opts = { services, cues, ignoreDomains: ['lsu.edu'] };

describe('catalog', () => {
  it('has 40+ services with unique ids and https links', () => {
    expect(services.length).toBeGreaterThanOrEqual(40);
    expect(new Set(services.map((s) => s.id)).size).toBe(services.length);
    for (const s of services) expect(s.changeEmailUrl).toMatch(/^https:\/\//);
  });
});

describe('mbox scan', () => {
  for (const [label, path, chunk] of [
    ['LF, big chunks', 'samples/test-inbox.mbox', 65536],
    ['CRLF, 7-byte chunks (boundary stress)', 'samples/test-inbox-crlf.mbox', 7],
    ['Apple Mail package file', 'samples/Inbox.mbox/mbox', 1000],
  ] as const) {
    it(`finds every expected service (${label})`, async () => {
      const r = await scanInputs([input(path, chunk)], opts);
      const found = r.accounts.map((a) => a.serviceId).sort();
      expect(found).toEqual([...expected.mbox].sort());
      expect(r.unknown.map((u) => u.domain).sort()).toEqual([...expected.mboxUnknown].sort());
      expect(r.messages).toBe(38);
      expect(r.warnings).toEqual([]);
    });
  }

  it('keeps dates, counts, cues and decoded subjects', async () => {
    const r = await scanInputs([input('samples/test-inbox.mbox')], opts);
    const spotify = r.accounts.find((a) => a.serviceId === 'spotify')!;
    expect(spotify.count).toBe(2);
    expect(spotify.lastSeen!).toBeGreaterThan(spotify.firstSeen!);
    expect(spotify.cues).toContain('signup');
    expect(spotify.samples).toContain('Your Spotify Premium Student renewal reminder');
    const duo = r.accounts.find((a) => a.serviceId === 'duolingo')!;
    expect(duo.samples[0]).toBe('Welcome to Duolingo 🦉');
    const foo = r.unknown.find((u) => u.domain === 'fooapp.io')!;
    expect(foo.count).toBe(2);
  });

  it('reads a Google Takeout .zip directly', async () => {
    const r = await scanInputs([input('samples/takeout-sample.zip', 512)], opts);
    expect(r.accounts.map((a) => a.serviceId).sort()).toEqual([...expected.mbox].sort());
  });
});

describe('olm scan', () => {
  it('finds every expected service in the tiny .olm', async () => {
    const r = await scanInputs([input('samples/test-archive.olm', 100)], opts);
    expect(r.accounts.map((a) => a.serviceId).sort()).toEqual([...expected.olm].sort());
    expect(r.messages).toBe(5);
    const venmo = r.accounts.find((a) => a.serviceId === 'venmo')!;
    expect(venmo.samples[0]).toBe('Welcome to Venmo & thanks for joining');
    expect(new Date(venmo.lastSeen!).toISOString()).toBe('2024-04-10T18:45:00.000Z');
  });

  it('parses sender fallback', () => {
    const recs = parseOlmMessageXml(
      '<emails><email><OPFMessageCopySubject>Hi</OPFMessageCopySubject><OPFMessageCopySenderAddress><emailAddress OPFContactEmailAddressAddress="a@b.com"/></OPFMessageCopySenderAddress></email></emails>',
    );
    expect(recs[0].fromAddr).toBe('a@b.com');
  });
});

describe('headers', () => {
  it('decodes RFC 2047 and folded headers', () => {
    expect(decodeRfc2047('=?ISO-8859-1?Q?caf=E9?= =?utf-8?B?IOKYlQ==?=')).toBe('café ☕');
    const h = parseHeaderBlock('From: "X" <A@Ex.com>\nSubject: one\n two\nDate: Tue, 2 Jan 2024 10:00:00 -0600');
    expect(h).toMatchObject({ fromAddr: 'a@ex.com', subject: 'one two' });
    expect(new Date(h.date!).toISOString()).toBe('2024-01-02T16:00:00.000Z');
  });
});

describe('timeline', () => {
  it('computes LSU deadlines for Spring 2027', () => {
    const lsu = getSchool('lsu')!;
    const t = buildTimeline(lsu, { season: 'spring', year: 2027 });
    const byId = Object.fromEntries(t.map((i) => [i.policy.id, i]));
    expect(fmtDate(byId.onedrive.date)).toBe('May 14, 2027'); // LSU official: Spring 2027 commencement May 14-15
    // spring 27 grad -> Fall 27 (1), Spring 28 (2), Fall 28 (3)
    expect(fmtDate(byId.lsumail.earliest)).toBe('May 12, 2028'); // LSU official: Spring 2028 commencement May 12-13
    expect(fmtDate(byId.lsumail.date)).toBe('Dec 14, 2028'); // LSU official: Fall 2028 commencement Dec 14 (tentative)
    expect(fmtDate(byId['mylsu-disabled'].date)).toBe('Nov 14, 2028');
    expect(fmtDate(byId['mylsu-purged'].date)).toBe('Dec 14, 2028');
  });
  it('fall graduation counts the next spring first', () => {
    const t = buildTimeline(getSchool('lsu')!, { season: 'fall', year: 2026 });
    const mail = t.find((i) => i.policy.id === 'lsumail')!;
    expect(fmtDate(mail.date)).toBe('May 12, 2028');
  });
});

describe('ics', () => {
  it('builds a valid calendar', () => {
    const s = buildIcs([{ title: 'Test; one, two', date: new Date(2027, 4, 1, 12), description: 'x' }], 'Cal');
    expect(s).toContain('BEGIN:VCALENDAR');
    expect(s).toContain('DTSTART;VALUE=DATE:20270501');
    expect(s).toContain('SUMMARY:Test\\; one\\, two');
  });
});
