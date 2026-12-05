// All scripted gates for the v2 species, with the real silhouette gate:
// every 48 px mask against every other v2 species in data/ (tests/run.mjs
// only compares with the v1 gaur). Calls the gate functions in tests/
// without changing them.
//   node tools/gates-roamers.mjs [species ...]     (default: every file in data/)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadData, nodeGates } from '../tests/gates.mjs';
import { frameTime } from '../tests/browser-gates.mjs';
import { open } from '../render/browser.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const all = fs.readdirSync(path.resolve(here, '../data')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).sort();
const args = process.argv.slice(2);
const ids = args.length ? args : all;

const { page, close } = await open();
// 1-bit masks of the standing animal at 48 px, bottom-centre aligned (as in tests/browser-gates.mjs)
const diffs = await page.evaluate(async (all) => {
  const { E, load, run } = window.V2;
  const W = 200, H = 72;
  const masks = {}, failed = {};
  for (const id of all) {
    try {
    const data = await load(id);
    const ch = run(E.createCharacter(data, { size: 48, blink: false, bake: false }), [{ t: 2 }]);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const sh = data.shadow; data.shadow = null;
    ch.draw(ctx, W / 2, H - 6, ch.scaleFor(48), 'day');
    data.shadow = sh;
    const d = ctx.getImageData(0, 0, W, H).data;
    let x0 = W, x1 = 0, y1 = 0;
    const m = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 127) { m[i] = 1; const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > y1) y1 = y; }
    const out = new Uint8Array(W * H);
    const sx = Math.round(W / 2 - (x0 + x1) / 2), sy = H - 2 - y1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { const X = x + sx, Y = y + sy; if (X >= 0 && X < W && Y >= 0 && Y < H) out[Y * W + X] = 1; }
    masks[id] = out;
    } catch (e) { failed[id] = e.message; }
  }
  const out = {};
  const ok = Object.keys(masks);
  for (const a of ok) { out[a] = {}; for (const b of ok) if (a !== b) { let xor = 0, or = 0; for (let i = 0; i < W * H; i++) { if (masks[a][i] !== masks[b][i]) xor++; if (masks[a][i] || masks[b][i]) or++; } out[a][b] = xor / or * 100; } }
  return { out, failed };
}, all);
for (const [id, msg] of Object.entries(diffs.failed)) console.log(`note: ${id}.json could not be drawn for the mask comparison (${msg})`);

let failedAll = 0;
for (const id of ids) {
  const data = loadData(id);
  const results = nodeGates.map((g) => g(data));
  results.push(await frameTime(page, id));
  const row = diffs.out[id] || {};
  const others = Object.entries(row).sort((a, b) => a[1] - b[1]);
  const least = others[0];
  results.push({ name: '48 px silhouette differs from other species', value: least ? least[1] : NaN, unit: '%', limit: 15, atLeast: true, pass: least ? least[1] >= 15 : null, note: others.map(([k, v]) => `${k} ${v.toFixed(0)}%`).join(', ') || 'no other species' });
  console.log(`\nQuality gates: ${data.name} (${id}.json)\n`);
  for (const r of results) {
    const tag = r.pass === null ? 'PEND' : r.pass ? 'PASS' : 'FAIL';
    if (r.pass === false) failedAll++;
    const v = Number.isNaN(r.value) ? '-' : `${+r.value.toFixed(3)} ${r.unit}`;
    console.log(`${tag}  ${r.name.padEnd(44)} ${v.padEnd(16)} (${r.atLeast ? 'at least' : r.limit === 0 ? 'must be' : 'under'} ${r.limit})`);
    console.log(`      ${r.note}`);
  }
}
await close();
console.log(failedAll ? `\n${failedAll} gate(s) failed` : '\nAll gates passed');
process.exit(failedAll ? 1 : 0);
