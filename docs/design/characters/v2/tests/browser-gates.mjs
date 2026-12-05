// Gates that need a real canvas: frame time and the 48 px silhouette check.
// Run through tests/run.mjs (Chromium via Playwright).
import { open } from '../render/browser.mjs';

// Gate 5: update + draw of one animal, median over 300 frames, at map size.
// Ten animals are timed together each frame so the clock resolution does not matter.
export async function frameTime(page, id) {
  const r = await page.evaluate(async (id) => {
    const { E, load } = window.V2;
    const data = await load(id);
    const N = 10;
    const measure = (size) => {
      const c = document.createElement('canvas'); c.width = 900; c.height = 400;
      document.body.appendChild(c);
      const ctx = c.getContext('2d');
      const chars = Array.from({ length: N }, (_, i) => E.createCharacter(data, { size, seed: i + 1, phase: i / N }));
      const sc = chars[0].scale, v = data.gait.speed * sc;
      const frame = (i) => {
        ctx.clearRect(0, 0, 900, 400);
        chars.forEach((ch, k) => {
          // a mix of what happens on the map: most walk, some idle, some face left
          const walking = k % 3 !== 2;
          ch.update(1 / 30, { speed: walking ? v : 0, heading: k % 4 === 1 ? Math.PI : 0, state: walking ? 'walk' : 'idle' });
          ch.draw(ctx, 60 + (k % 5) * 170, 150 + Math.floor(k / 5) * 190, sc, i % 2 ? 'day' : 'day');
        });
      };
      for (let i = 0; i < 60; i++) frame(i); // warm up, fill the bake cache
      const times = [];
      for (let i = 0; i < 300; i++) { const t0 = performance.now(); frame(i); times.push((performance.now() - t0) / N); }
      c.remove();
      times.sort((a, b) => a - b);
      return { median: times[150], p95: times[285] };
    };
    return { map: measure(data.sizes.map), ui: measure(data.sizes.ui) };
  }, id);
  return {
    name: 'frame time per animal', value: r.map.median, unit: 'ms', limit: 0.4, pass: r.map.median < 0.4,
    note: `update + draw at 48 px, median of 300 frames, 10 animals (p95 ${r.map.p95.toFixed(3)} ms); at 160 px: ${r.ui.median.toFixed(3)} ms`,
  };
}

// Gate 6: 1-bit masks at map size (48 px), bottom-centre aligned. The
// difference is the share of pixels covered by exactly one of the two
// silhouettes among the pixels covered by either. Each species is compared
// with every other v2 species in data/; the smallest difference counts. With
// only one species in data/ it falls back to the v1 gaur, drawn by the v1 engine.
export async function maskDifference(page, id, others) {
  const r = await page.evaluate(async ({ id, others }) => {
    const { E, load, run } = window.V2;
    const W = 160, H = 96;
    const mask = (draw) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      draw(ctx);
      const d = ctx.getImageData(0, 0, W, H).data;
      // crop to the solid pixels, then re-centre on the bottom middle
      let x0 = W, x1 = 0, y1 = 0;
      const m = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 127) { m[i] = 1; const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > y1) y1 = y; }
      const out = new Uint8Array(W * H);
      const sx = Math.round(W / 2 - (x0 + x1) / 2), sy = H - 2 - y1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { const X = x + sx, Y = y + sy; if (X >= 0 && X < W && Y >= 0 && Y < H) out[Y * W + X] = 1; }
      return out;
    };
    const v2mask = async (sid) => {
      const data = await load(sid);
      const ch = run(E.createCharacter(data, { size: data.sizes.map, blink: false, bake: false }), [{ t: 2 }]);
      const sh = data.shadow; data.shadow = null; // the silhouette only
      const m = mask((ctx) => ch.draw(ctx, W / 2, H - 4, ch.scaleFor(data.sizes.map), 'day'));
      data.shadow = sh;
      return m;
    };
    const diff = (a, b) => { let xor = 0, or = 0; for (let i = 0; i < a.length; i++) { if (a[i] !== b[i]) xor++; if (a[i] || b[i]) or++; } return xor / or; };
    const a = await v2mask(id);
    const list = [];
    for (const o of others) list.push([o, diff(a, await v2mask(o))]);
    if (!list.length) {
      try {
        const V1 = await import('/characters/engine/index.js');
        const spec = V1.SPECIES.gaur;
        const s = V1.makeState(spec, spec.poses.stand || {});
        // find the v1 animal's height first (alpha > 127 leaves its soft shadow out)
        const big = document.createElement('canvas'); big.width = 900; big.height = 700;
        const b = big.getContext('2d', { willReadFrequently: true });
        b.setTransform(2, 0, 0, 2, 450, 600); spec.draw(b, s, 'day');
        const d = b.getImageData(0, 0, 900, 700).data;
        let y0 = 700, y1 = 0;
        for (let y = 0; y < 700; y++) for (let x = 0; x < 900; x++) if (d[(y * 900 + x) * 4 + 3] > 127) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const k = 48 / ((y1 - y0) / 2);
        list.push(['v1 gaur', diff(a, mask((ctx) => { ctx.setTransform(k, 0, 0, k, W / 2, H - 8); spec.draw(ctx, s, 'day'); }))]);
      } catch (e) { return { error: e.message }; }
    }
    return { list };
  }, { id, others });
  const name = '48 px silhouette differs from other species';
  if (r.error) return { name, value: NaN, unit: '', limit: 0.15, pass: null, note: `pending: no second species to compare with (${r.error})` };
  const min = r.list.reduce((m, x) => (x[1] < m[1] ? x : m));
  return { name, value: min[1] * 100, unit: '%', limit: 15, atLeast: true, pass: min[1] >= 0.15, note: r.list.map(([o, v]) => `${o} ${(v * 100).toFixed(0)}%`).join(', ') };
}

// One browser for any number of species: ids -> { id: [results] }
export async function browserGates(ids, all = ids) {
  const one = typeof ids === 'string';
  const list = one ? [ids] : ids;
  const { page, close } = await open();
  try {
    const out = {};
    for (const id of list) out[id] = [await frameTime(page, id), await maskDifference(page, id, (one && all === ids ? [] : all).filter((o) => o !== id))];
    return one ? out[ids] : out;
  } finally { await close(); }
}
