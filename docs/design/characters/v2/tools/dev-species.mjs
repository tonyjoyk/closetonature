// Quick look while drawing a species: node tools/dev-species.mjs <id> [out.png]
// Large standing and walking poses, four walk phases, the special clip at
// four times, and the 160, 96 and 48 px sizes on light, forest and paper.
import path from 'node:path';
import { open, writeDataURL, V2 } from '../render/browser.mjs';

const id = process.argv[2] || 'gaur';
const out = process.argv[3] || path.join(V2, `.tmp/dev-${id}.png`);
const { page, close } = await open();
const url = await page.evaluate(async (id) => {
  const { E, load, walkTo, run, paint } = window.V2;
  const data = await load(id);
  const c = document.createElement('canvas');
  c.width = 1500; c.height = 1240;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b7d2a0'; ctx.fillRect(0, 0, 1500, 520);
  ctx.fillStyle = '#4a8a4a'; ctx.fillRect(750, 0, 750, 520);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#cbb3b4'; ctx.fillRect(750, 0, 750, 520);
  ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = '#1b1830'; ctx.fillRect(750, 0, 750, 520); ctx.restore();
  ctx.fillStyle = '#F6F4EE'; ctx.fillRect(0, 520, 1500, 720);
  const mk = () => E.createCharacter(data, { seed: 2, blink: false });
  const big = Math.min(400, 560 * data.height / (data.width || data.height));
  paint(ctx, run(mk(), [{ t: 2 }]), { x: 350, y: 470, size: big, light: 'day' });
  paint(ctx, walkTo(mk(), 0.4), { x: 1100, y: 470, size: big, light: 'dusk' });
  [0, 0.25, 0.5, 0.75].forEach((p, i) => paint(ctx, walkTo(mk(), p + 0.12), { x: 130 + i * 250, y: 740, size: 160, light: 'day' }));
  const sp = data.clips[data.special], dur = sp.keys[sp.keys.length - 1].t;
  [0.3, 0.5, 0.7, 0.85].forEach((f, i) => paint(ctx, run(mk(), [{ t: 1 }, { t: dur * f, play: data.special }]), { x: 130 + i * 250, y: 960, size: 160 }));
  Object.keys(data.clips).filter((k) => k !== data.special).slice(0, 2).forEach((k, i) => {
    const cl = data.clips[k]; paint(ctx, run(mk(), [{ t: 1 }, { t: cl.keys[1].t, play: k }]), { x: 1130 + i * 240, y: 740, size: 160 });
  });
  ['#b7d2a0', '#4a8a4a', '#F6F4EE', '#e9ecdf'].forEach((bg, i) => {
    ctx.fillStyle = bg; ctx.fillRect(40 + i * 330, 1000, 300, 220);
    paint(ctx, walkTo(mk(), 0.3), { x: 100 + i * 330, y: 1080, size: 48 });
    paint(ctx, run(mk(), [{ t: 2 }]), { x: 190 + i * 330, y: 1080, size: 48 });
    paint(ctx, run(mk(), [{ t: 2 }]), { x: 280 + i * 330, y: 1080, size: 48, light: 'dusk' });
    paint(ctx, walkTo(mk(), 0.8), { x: 120 + i * 330, y: 1200, size: 96 });
    paint(ctx, run(mk(), [{ t: 2 }]), { x: 260 + i * 330, y: 1200, size: 96, light: 'dusk' });
  });
  return c.toDataURL('image/png');
}, id);
writeDataURL(out, url);
await close();
console.log('wrote', out);
