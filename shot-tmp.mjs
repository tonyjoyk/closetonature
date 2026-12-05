import { chromium } from '@playwright/test';
const OUT = '/tmp/claude-0/-home-user/fe7371c7-f443-5606-81c9-199df276c5d5/scratchpad/shots/';
const B = 'http://127.0.0.1:4321/closetonature/';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
const logs = [];
p.on('console', (m) => logs.push(m.type() + ' ' + m.text()));
p.on('pageerror', (e) => logs.push('pageerror ' + e.message));
p.on('requestfailed', (r) => logs.push('failed ' + r.url()));
const mode = process.argv[2] ?? 'state';
await p.goto(B + 'in/kerala/');
await p.waitForSelector('[data-area=map][data-state=ready]', { timeout: 20000 }).catch(() => logs.push('not ready'));
await p.waitForTimeout(1500);
if (mode === 'state') await p.screenshot({ path: OUT + '01-state-key.png' });
if (mode === 'state') { await p.getByRole('button', { name: 'Got it' }).click(); await p.waitForTimeout(1200); await p.screenshot({ path: OUT + '02-state-card.png' }); }
if (mode === 'park') { await p.getByRole('button', { name: 'Got it' }).click(); await p.getByRole('button', { name: 'Not now' }).click(); await p.locator('[data-park=thattekad]').click(); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '03-park.png' }); }
if (mode === 'focus') { await p.getByRole('button', { name: 'Got it' }).click(); await p.getByRole('button', { name: 'Not now' }).click(); await p.locator('a.tile[data-slug=asian-elephant], .tile[data-slug=asian-elephant]').first().focus(); await p.waitForTimeout(800); await p.screenshot({ path: OUT + '04-focus.png' }); }
if (mode === 'kbd') { await p.getByRole('button', { name: 'Got it' }).click(); await p.getByRole('button', { name: 'Not now' }).click(); await p.locator('[data-park]').first().focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); await p.screenshot({ path: OUT + '05-kbd.png' }); console.log(await p.evaluate(() => document.activeElement?.getAttribute('aria-label'))); }
if (mode === 'open') { await p.getByRole('button', { name: 'Got it' }).click(); await p.getByRole('button', { name: 'Not now' }).click(); await p.locator('.tile[data-slug=great-hornbill]').first().click(); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '06-open.png' }); }
console.log(logs.join('\n'));
console.log(await p.evaluate(() => [...document.querySelectorAll('[data-park]')].map((e) => e.className + ':' + e.getAttribute('data-park')).join(' ')));
await b.close();
