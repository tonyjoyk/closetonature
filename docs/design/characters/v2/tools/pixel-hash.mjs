// Prints a hash of each species drawn standing, walking and mid-special, day
// and dusk, at 160 and 48 px. Run before and after an engine change: a
// species whose line is unchanged draws exactly as before.
//   node tools/pixel-hash.mjs [species ...]
import fs from 'node:fs';
import path from 'node:path';
import { open, V2 } from '../render/browser.mjs';

const all = fs.readdirSync(path.join(V2, 'data')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).sort();
const ids = process.argv.slice(2).length ? process.argv.slice(2) : all;
const { page, close } = await open();
for (const id of ids) {
  const h = await page.evaluate(async (id) => {
    const { E, load, run, walkTo } = window.V2;
    const data = await load(id);
    const c = document.createElement('canvas'); c.width = 900; c.height = 700;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const mk = () => E.createCharacter(data, { seed: 2, blink: false });
    const sp = data.special && data.clips[data.special];
    [160, 48].forEach((size, r) => ['day', 'dusk'].forEach((light, k) => {
      const y = 200 + r * 250 + k * 110, at = (ch, x) => ch.draw(ctx, x, y, ch.scaleFor(size), light);
      at(run(mk(), [{ t: 2 }]), 150); at(walkTo(mk(), 0.3), 400);
      if (sp) at(run(mk(), [{ t: 1 }, { t: sp.keys[sp.keys.length - 1].t * 0.5, play: data.special }]), 680);
    }));
    const d = ctx.getImageData(0, 0, 900, 700).data;
    let a = 2166136261;
    for (let i = 0; i < d.length; i++) { a ^= d[i]; a = Math.imul(a, 16777619); }
    return (a >>> 0).toString(16);
  }, id);
  console.log(id.padEnd(12), h);
}
await close();
