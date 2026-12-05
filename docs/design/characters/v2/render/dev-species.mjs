// Quick look while drawing any species: node render/dev-species.mjs <id> [out.png] [clipA@t,clipB@t]
// Large standing pose (day) and moving pose (dusk), four phases of its way of
// moving, two clip poses, and the 48 px and 96 px sizes on three grounds.
import { open, writeDataURL, V2 } from './browser.mjs';
import path from 'node:path';

const id = process.argv[2] || 'elephant';
const out = process.argv[3] || path.join(V2, `.tmp/dev-${id}.png`);
const clips = (process.argv[4] || '').split(',').filter(Boolean).map((s) => s.split('@'));
const { page, close } = await open();
const url = await page.evaluate(async ({ id, clips }) => {
  const { E, load, moveTo, run, paint } = window.V2;
  const data = await load(id);
  const c = document.createElement('canvas');
  c.width = 1500; c.height = 1010;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b9d3a0'; ctx.fillRect(0, 0, 1500, 520);
  ctx.fillStyle = '#3f7d42'; ctx.fillRect(750, 0, 750, 520);
  ctx.fillStyle = '#F6F4EE'; ctx.fillRect(0, 520, 1500, 490);
  const mk = () => E.createCharacter(data, { seed: 2, blink: false });
  const big = Math.min(400, 330 * data.height / 100);
  paint(ctx, run(mk(), [{ t: 2 }]), { x: 400, y: 470, size: big, light: 'day' });
  paint(ctx, moveTo(mk(), 0.4), { x: 1150, y: 470, size: big, light: 'dusk' });
  [0, 0.25, 0.5, 0.75].forEach((p, i) => paint(ctx, moveTo(mk(), p + 0.12), { x: 130 + i * 250, y: 740, size: 160, light: 'day' }));
  clips.slice(0, 2).forEach(([name, t], i) => paint(ctx, run(mk(), [{ t: 1 }, { t: +t, play: name }]), { x: 1150 + i * 240, y: 760, size: 160 }));
  ['#b9d3a0', '#3f7d42', '#F6F4EE'].forEach((bg, i) => {
    ctx.fillStyle = bg; ctx.fillRect(40 + i * 330, 800, 300, 190);
    paint(ctx, moveTo(mk(), 0.3), { x: 100 + i * 330, y: 900, size: 48 });
    paint(ctx, run(mk(), [{ t: 2 }]), { x: 190 + i * 330, y: 900, size: 48, light: 'dusk' });
    paint(ctx, moveTo(mk(), 0.8), { x: 270 + i * 330, y: 970, size: 96 });
  });
  return c.toDataURL('image/png');
}, { id, clips });
writeDataURL(out, url);
await close();
console.log('wrote', out);
