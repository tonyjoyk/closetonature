// Quick look while drawing: node render/dev.mjs [out.png]
// One large standing pose, four walk phases, and the 160 px and 48 px sizes.
import { open, writeDataURL, V2 } from './browser.mjs';
import path from 'node:path';

const out = process.argv[2] || path.join(V2, '.tmp/dev.png');
const { page, close } = await open();
const url = await page.evaluate(async () => {
  const { E, load, walkTo, run, paint } = window.V2;
  const data = await load('elephant');
  const c = document.createElement('canvas');
  c.width = 1500; c.height = 1010;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b9d3a0'; ctx.fillRect(0, 0, 1500, 520);
  ctx.fillStyle = '#3f7d42'; ctx.fillRect(750, 0, 750, 520);
  ctx.fillStyle = '#F6F4EE'; ctx.fillRect(0, 520, 1500, 490);
  const mk = () => E.createCharacter(data, { seed: 2, blink: false });
  paint(ctx, run(mk(), [{ t: 2 }]), { x: 330, y: 450, size: 400, light: 'day' });
  paint(ctx, walkTo(mk(), 0.4), { x: 1080, y: 450, size: 400, light: 'dusk' });
  [0, 0.25, 0.5, 0.75].forEach((p, i) => paint(ctx, walkTo(mk(), p + 0.12), { x: 130 + i * 250, y: 740, size: 160, light: 'day' }));
  paint(ctx, run(mk(), [{ t: 1 }, { t: 2.2, play: 'earFan' }]), { x: 1130, y: 740, size: 160 });
  paint(ctx, run(mk(), [{ t: 1 }, { t: 3.0, play: 'dustBath' }]), { x: 1370, y: 740, size: 160 });
  paint(ctx, run(mk(), [{ t: 1 }, { t: 1.6, play: 'dustBath' }]), { x: 1370, y: 960, size: 160 });
  ['#b9d3a0', '#3f7d42', '#F6F4EE'].forEach((bg, i) => {
    ctx.fillStyle = bg; ctx.fillRect(40 + i * 330, 800, 300, 190);
    paint(ctx, walkTo(mk(), 0.3), { x: 100 + i * 330, y: 900, size: 48 });
    paint(ctx, run(mk(), [{ t: 2 }]), { x: 190 + i * 330, y: 900, size: 48, light: 'dusk' });
    paint(ctx, walkTo(mk(), 0.8), { x: 280 + i * 330, y: 960, size: 96 });
  });
  return c.toDataURL('image/png');
});
writeDataURL(out, url);
await close();
console.log('wrote', out);
