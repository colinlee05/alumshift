import { chromium } from 'playwright';
import fs from 'node:fs';
const SUBJECTS = [...fs.readFileSync('samples/test-inbox.mbox','utf8').matchAll(/^Subject: (?!=\\?)(.{12,})$/gm)].map((m) => m[1].trim().slice(0, 30));
const BASE = 'http://localhost:3300/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const report = {};
for (const [name, opts] of [
  ['desktop', { viewport: { width: 1280, height: 860 } }],
  ['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
]) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  const reqs = [];
  page.on('request', (r) => reqs.push(r.url()));
  await page.goto(BASE);
  await page.waitForSelector('.school-card');
  await page.screenshot({ path: `shots/redesign/${name}-1-school.png`, fullPage: true });
  await page.locator('.school-card', { hasText: 'LSU' }).first().click();
  await page.waitForTimeout(300);
  if (!page.url().includes('timeline')) await page.goto(BASE + '#/timeline');
  await page.locator('select').nth(0).selectOption('spring');
  await page.locator('select').nth(1).selectOption('2027');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `shots/redesign/${name}-2-timeline.png`, fullPage: true });
  await page.goto(BASE + '#/scan');
  await page.waitForSelector('[data-testid=file-input]', { state: 'attached' });
  await page.screenshot({ path: `shots/redesign/${name}-3-privacy-export.png`, fullPage: true });
  const before = reqs.length;
  await page.setInputFiles('[data-testid=file-input]', 'samples/test-inbox.mbox');
  await page.waitForFunction(() => location.hash.includes('results'), null, { timeout: 15000 });
  await page.waitForTimeout(400);
  const during = reqs.slice(before);
  // tick the first two items to show progress
  const boxes = page.locator('.acct-check input');
  await boxes.nth(0).check(); await boxes.nth(1).check();
  await page.screenshot({ path: `shots/redesign/${name}-4-results.png`, fullPage: true });
  const counts = await page.evaluate(() => ({ items: document.querySelectorAll('.acct').length, ls: JSON.parse(localStorage.getItem('alumshift:v1')) }));
  await page.goto(BASE + '#/discounts');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `shots/redesign/${name}-5-discounts.png`, fullPage: true });
  await page.goto(BASE + '#/move');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `shots/redesign/${name}-6-move.png`, fullPage: true });
  // offline: SW should serve the app shell
  const swReady = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
  await ctx.setOffline(true);
  await page.reload().catch((e) => errors.push('reload ' + e));
  const offlineOk = await page.locator('.brand').isVisible().catch(() => false);
  // scan works offline too
  let offlineScan = false; let offlineErr = '';
  try {
    await page.goto(BASE + '#/scan', { timeout: 8000 });
    await page.setInputFiles('[data-testid=file-input]', 'samples/test-archive.olm', { timeout: 8000 });
    offlineScan = await page.waitForFunction(() => location.hash.includes('results'), null, { timeout: 15000 }).then(() => true).catch(() => false);
  } catch (e) { offlineErr = String(e).slice(0, 300); }
  await ctx.setOffline(false);
  const lsStr = JSON.stringify(counts.ls);
  report[name] = {
    errors, requestsDuringScan: during, resultItems: counts.items,
    storedAccounts: counts.ls?.scan?.accounts?.length, storedUnknown: counts.ls?.scan?.unknown?.length,
    subjectsInStorage: SUBJECTS.filter((x) => lsStr.includes(x)).length, lsHasSamples: lsStr.includes('"samples"'),
    checked: counts.ls?.done ? Object.keys(counts.ls.done).length : counts.ls, swReady, offlineOk, offlineScan, offlineErr, offlineTitle: await page.title().catch(()=>''),
    externalRequests: reqs.filter((u) => !u.startsWith(BASE)),
  };
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(report, null, 2));
