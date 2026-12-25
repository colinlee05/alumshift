// Screenshots for the expanded school database: picker search, an SEC timeline, a top-100 timeline, and /sources.
import { chromium } from 'playwright';
const BASE = 'http://localhost:3300/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const out = { errors: [], external: [], shots: [] };
for (const [name, opts] of [
  ['desktop', { viewport: { width: 1280, height: 860 } }],
  ['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
]) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && out.errors.push(`${name}: ${m.text()}`));
  page.on('pageerror', (e) => out.errors.push(`${name}: ${e}`));
  page.on('request', (r) => !r.url().startsWith(BASE) && out.external.push(r.url()));
  const shot = async (f) => { const p = `shots/${name}-${f}.png`; await page.screenshot({ path: p, fullPage: true }); out.shots.push(p); };
  await page.goto(BASE);
  await page.fill('#school-search', 'texas');
  await page.waitForTimeout(250);
  await shot('s1-picker-search-texas');
  await page.fill('#school-search', 'me@crimson.ua.edu');
  await page.waitForTimeout(250);
  if (name === 'desktop') await shot('s1b-picker-search-email');
  out[`${name}-emailMatch`] = await page.locator('.school-card .school-name').first().textContent();
  await page.locator('.school-card').first().click();
  await page.waitForTimeout(300);
  await page.locator('select').nth(0).selectOption('spring');
  await page.locator('select').nth(1).selectOption('2027');
  await page.waitForTimeout(250);
  await shot('s2-sec-alabama-timeline');
  for (const [q, id, f] of [['stanford', 'stanford', 's3-top100-stanford-timeline'], ['rice', 'rice', 's3b-top100-rice-conflict']]) {
    if (name === 'mobile' && id === 'rice') continue;
    await page.goto(BASE);
    await page.fill('#school-search', q);
    await page.waitForTimeout(200);
    await page.locator('.school-card').first().click();
    await page.waitForTimeout(300);
    await shot(f);
  }
  await page.goto(BASE + '#/sources');
  await page.waitForTimeout(300);
  await shot('s4-sources');
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(out, null, 2));
