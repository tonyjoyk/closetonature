// Renders the elephant pilot to v2/renders/. Run: node render/render.mjs [sheet|strip|idle|gifs]
//   elephant-sheet.png        large, UI 160 px and map 48 px, day and dusk, v1 beside it
//   elephant-walk-strip.png   12 frames of one walk cycle
//   elephant-idle-poses.png   stand, ear fan, dust-bath reach and throw
//   elephant-walk.gif, elephant-idle.gif
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { open, writeDataURL, V2 } from './browser.mjs';

const OUT = path.join(V2, 'renders');
const TMP = path.join(V2, '.tmp');
const only = process.argv[2];
const want = (k) => !only || only === k;
const { page, close } = await open();

// shared in-page setup: fonts, colours, the base map and small drawing helpers
await page.evaluate(async () => {
  const { E, load } = window.V2;
  const data = await load('elephant');
  const map = new Image();
  map.src = '/branding/basemaps/kerala-relief-natural-640x668.webp';
  await map.decode();
  const INK = '#1F2420', PAPER = '#F6F4EE', LOW = '#b7d2a0', FOREST = '#4a8a4a';
  const mk = (o = {}) => E.createCharacter(data, { seed: 2, blink: false, ...o });
  const canvas = (w, h, bg = PAPER) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    return [c, ctx];
  };
  const label = (ctx, text, x, y, o = {}) => {
    ctx.font = `${o.weight || 400} ${o.size || 13}px system-ui, sans-serif`;
    ctx.fillStyle = o.color || INK; ctx.textAlign = o.align || 'left'; ctx.fillText(text, x, y);
  };
  // the dusk grade used for backgrounds in these renders (the product's own dusk map is not drawn yet)
  const dusk = (ctx, x, y, w, h) => {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#cbb3b4'; ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = '#1b1830'; ctx.fillRect(x, y, w, h);
    ctx.restore();
  };
  // a piece of the V1 relief map: sx, sy, sw, sh in map pixels, drawn into x, y, w, h
  const mapPatch = (ctx, x, y, w, h, sx, sy, zoom, light) => {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(map, sx, sy, w / zoom, h / zoom, x, y, w, h);
    if (light === 'dusk') dusk(ctx, x, y, w, h);
    ctx.restore();
  };
  const flat = (ctx, x, y, w, h, color, light) => {
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.clip();
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
    if (light === 'dusk') dusk(ctx, x, y, w, h);
    ctx.restore();
  };
  window.R = { E, data, map, mk, canvas, label, dusk, mapPatch, flat, INK, PAPER, LOW, FOREST };
});

// ------------------------------------------------------------------- sheet
if (want('sheet')) {
  const url = await page.evaluate(async () => {
    const { E, data, mk, canvas, label, mapPatch, flat, LOW, FOREST, PAPER } = window.R;
    const { run, walkTo, paint } = window.V2;
    const [c, ctx] = canvas(1600, 1240);
    label(ctx, 'Asian elephant: character engine v2 (pilot)', 40, 46, { size: 22, weight: 600 });
    label(ctx, 'Art stored as data (data/elephant.json), animated by the v2 engine. Every figure below is the same file at a different size, pose and light.', 40, 70, { color: '#5b625c' });

    // large, day and dusk
    flat(ctx, 40, 96, 740, 470, LOW, 'day');
    flat(ctx, 820, 96, 740, 470, FOREST, 'dusk');
    paint(ctx, run(mk(), [{ t: 2 }]), { x: 400, y: 510, size: 400, light: 'day' });
    paint(ctx, walkTo(mk(), 0.66), { x: 1180, y: 510, size: 400, light: 'dusk' });
    label(ctx, 'Large, 400 px, day, standing', 56, 120, { weight: 600 });
    label(ctx, 'Large, 400 px, dusk, walking', 836, 120, { weight: 600, color: '#f3ece6' });

    // UI size
    label(ctx, 'UI size, 160 px', 40, 606, { weight: 600 });
    const ui = [
      ['day, standing', 'day', () => run(mk(), [{ t: 2 }]), PAPER],
      ['day, walking', 'day', () => walkTo(mk(), 0.3), PAPER],
      ['day, ear fan', 'day', () => run(mk(), [{ t: 1 }, { t: 0.8, play: 'earFan' }]), LOW],
      ['dusk, standing', 'dusk', () => run(mk({ phase: 0.36 }), [{ t: 2 }]), LOW],
      ['dusk, walking', 'dusk', () => walkTo(mk(), 0.8), FOREST],
    ];
    ui.forEach(([text, light, make, bg], i) => {
      const x = 40 + i * 248;
      flat(ctx, x, 620, 236, 220, bg, light);
      paint(ctx, make(), { x: x + 112, y: 806, size: 160, light });
      label(ctx, text, x + 10, 640, { size: 12, color: bg === FOREST || (light === 'dusk' && bg !== PAPER) ? '#f3ece6' : '#3d443e' });
    });

    // before: the v1 elephant, drawn by the v1 engine without touching its files
    label(ctx, 'Before: engine v1', 1290, 606, { weight: 600 });
    flat(ctx, 1290, 620, 270, 220, PAPER, 'day');
    ctx.strokeStyle = '#d9d5c9'; ctx.strokeRect(1290.5, 620.5, 269, 219);
    let v1 = null;
    try {
      const V1 = await import('/characters/engine/index.js');
      const spec = V1.SPECIES.elephant;
      const s = V1.makeState(spec, spec.poses.stand || {});
      // measure its height the way the v1 renderer does, then draw at 160 px and 48 px
      const [m, mc] = canvas(900, 700, 'rgba(0,0,0,0)');
      mc.clearRect(0, 0, 900, 700); mc.setTransform(2, 0, 0, 2, 450, 600); spec.draw(mc, s, 'day');
      const d = mc.getImageData(0, 0, 900, 700).data;
      let y0 = 700, y1 = 0;
      for (let y = 0; y < 700; y++) for (let x = 0; x < 900; x += 2) if (d[(y * 900 + x) * 4 + 3] > 127) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const h = (y1 - y0) / 2, base = (y1 - 600) / 2;
      v1 = { spec, s, h, base };
      const at = (x, y, px) => { ctx.save(); const k = px / h; ctx.setTransform(k, 0, 0, k, x, y - base * k); spec.draw(ctx, s, 'day'); ctx.restore(); };
      at(1400, 806, 160);
      at(1520, 806, 48);
      window.R.v1 = { ...v1, at: (c2, x, y, px, light = 'day') => { c2.save(); const k = px / h; c2.setTransform(k, 0, 0, k, x, y - base * k); spec.draw(c2, s, light); c2.restore(); } };
    } catch (e) {
      label(ctx, 'v1 engine could not be loaded: ' + e.message, 1300, 730, { size: 11 });
    }
    label(ctx, '160 px and 48 px', 1300, 640, { size: 12, color: '#3d443e' });

    // map size, on the real base map
    label(ctx, 'Map size, 48 px, on base map V1 Full relief (left: state zoom 1:1; right: enlarged 3x as at park zoom)', 40, 884, { weight: 600 });
    const spots = [[52, 56, 0.2, 0], [150, 92, 0.55, 1], [250, 62, 0.85, 2], [96, 150, 0.4, 3], [215, 158, 0, 4]];
    const cell = (x, light, sx, sy, zoom, text) => {
      mapPatch(ctx, x, 900, 370, 300, sx, sy, zoom, light);
      spots.forEach(([dx, dy, psi, k]) => {
        const ch = k === 3 ? run(mk({ phase: psi }), [{ t: 1 }, { t: 0.8, play: 'earFan' }]) : k === 4 ? run(mk({ phase: 0.5 }), [{ t: 2 }]) : walkTo(mk(), psi);
        if (k === 1) run(ch, [{ t: 1.2, speed: data.gait.speed, heading: Math.PI }]);
        paint(ctx, ch, { x: x + dx * 1.2, y: 900 + dy * 1.45, size: 48, light });
      });
      label(ctx, text, x + 10, 920, { size: 12, color: light === 'dusk' ? '#f3ece6' : '#26302a' });
    };
    cell(40, 'day', 205, 140, 1, 'day, state zoom');
    cell(420, 'day', 395, 395, 3, 'day, park zoom');
    cell(800, 'dusk', 205, 140, 1, 'dusk, state zoom');
    cell(1180, 'dusk', 395, 395, 3, 'dusk, park zoom');
    return c.toDataURL('image/png');
  });
  writeDataURL(path.join(OUT, 'elephant-sheet.png'), url);
  console.log('wrote renders/elephant-sheet.png');
}

// -------------------------------------------------------------- walk strip
if (want('strip')) {
  const url = await page.evaluate(() => {
    const { mk, canvas, label, data } = window.R;
    const { walkTo, paint } = window.V2;
    const W = 250, H = 215;
    const [c, ctx] = canvas(40 + W * 6, 80 + H * 2);
    label(ctx, 'Asian elephant: one walk cycle, 12 frames, 160 px (slow lateral-sequence walk; the dots are fixed to the ground)', 24, 34, { size: 15, weight: 600 });
    const g = data.gait, sc = 160 / data.height;
    for (let i = 0; i < 12; i++) {
      const x = 20 + (i % 6) * W, y = 56 + Math.floor(i / 6) * H;
      const psi = i / 12;
      // ground marks one stride apart; they move back as the animal moves on
      ctx.fillStyle = '#cfcabb';
      for (let k = -3; k < 4; k++) {
        const gx = x + 120 + (k * g.stride / 2 - psi * g.stride + 6) * sc;
        if (gx > x + 8 && gx < x + W - 8) ctx.fillRect(gx - 1.5, y + 177, 3, 3);
      }
      paint(ctx, walkTo(mk(), psi), { x: x + 120, y: y + 172, size: 160, light: 'day' });
      label(ctx, String(i + 1), x + 12, y + 20, { size: 12, color: '#7a8079' });
    }
    return c.toDataURL('image/png');
  });
  writeDataURL(path.join(OUT, 'elephant-walk-strip.png'), url);
  console.log('wrote renders/elephant-walk-strip.png');
}

// -------------------------------------------------------------- idle poses
if (want('idle')) {
  const url = await page.evaluate(() => {
    const { mk, canvas, label, flat, LOW } = window.R;
    const { run, paint } = window.V2;
    const W = 400, H = 330;
    const [c, ctx] = canvas(40 + W * 3, 70 + H * 2 + 12);
    label(ctx, 'Asian elephant: idle poses, 200 px. Signature idles: ear fan and the dust-bath trunk flick', 24, 34, { size: 15, weight: 600 });
    const at = (t, clip) => () => run(mk({ phase: 0.3 }), [{ t: 1 }, { t, play: clip }]);
    const cells = [
      ['Stand (breathes, blinks)', () => run(mk({ phase: 0.3 }), [{ t: 2 }])],
      ['Ear fan: ears out', at(0.78, 'earFan')],
      ['Ear fan: ears back', at(1.5, 'earFan')],
      ['Dust bath: scoop', at(1.85, 'dustBath')],
      ['Dust bath: the flick', at(4.25, 'dustBath')],
      ['Dust bath: follow-through', at(4.85, 'dustBath')],
    ];
    cells.forEach(([text, make], i) => {
      const x = 20 + (i % 3) * W, y = 50 + Math.floor(i / 3) * (H + 12);
      flat(ctx, x + 6, y, W - 12, H, i % 2 ? LOW : '#efece3', 'day');
      paint(ctx, make(), { x: x + 170, y: y + H - 36, size: 200, light: 'day' });
      label(ctx, text, x + 18, y + 24, { size: 13, color: '#3d443e' });
    });
    return c.toDataURL('image/png');
  });
  writeDataURL(path.join(OUT, 'elephant-idle-poses.png'), url);
  console.log('wrote renders/elephant-idle-poses.png');
}

// -------------------------------------------------------------------- gifs
if (want('gifs')) {
  fs.rmSync(TMP, { recursive: true, force: true });
  const gif = async (name, fps, frames, setup, frameFn) => {
    const dir = path.join(TMP, name);
    fs.mkdirSync(dir, { recursive: true });
    await page.evaluate(setup, frames);
    for (let i = 0; i < frames; i++) {
      const url = await page.evaluate(frameFn, i);
      writeDataURL(path.join(dir, `f${String(i).padStart(4, '0')}.png`), url);
    }
    execFileSync('python3', ['-I', path.join(V2, 'render/gif.py'), dir, path.join(process.env.SHEETS ? TMP : OUT, `${name}.gif`), String(fps), ...(process.env.SHEETS ? ['8'] : [])], { stdio: 'inherit' });
  };

  // walk: one cycle = stride / speed seconds; day on the left, dusk on the right
  const FPS = 20;
  const cycle = await page.evaluate(() => window.R.data.gait.stride / window.R.data.gait.speed);
  const nWalk = Math.round(cycle * FPS);
  await gif('elephant-walk', FPS, nWalk, (n) => {
    const { mk, data } = window.R;
    const g = data.gait;
    const a = window.V2.walkTo(mk(), 0), b = window.V2.walkTo(mk(), 0);
    window.G = { a, b, n, dt: g.stride / g.speed / n, i: 0 };
  }, (i) => {
    const { canvas, flat, LOW, FOREST, data } = window.R;
    const G = window.G, g = data.gait, sc = 200 / data.height;
    const [c, ctx] = canvas(720, 290);
    flat(ctx, 8, 8, 348, 274, LOW, 'day'); flat(ctx, 364, 8, 348, 274, FOREST, 'dusk');
    [[G.a, 8, 'day', '#9dbb86'], [G.b, 364, 'dusk', '#35583f']].forEach(([ch, x0, light, dot]) => {
      const psi = ch.psi % 1;
      ctx.fillStyle = dot;
      for (let k = -6; k < 7; k++) {
        const gx = x0 + 170 + (k * g.stride / 2 - psi * g.stride + 9) * sc;
        if (gx > x0 + 10 && gx < x0 + 338) { ctx.beginPath(); ctx.ellipse(gx, 246, 4, 1.6, 0, 0, 7); ctx.fill(); }
      }
      window.V2.paint(ctx, ch, { x: x0 + 170, y: 240, size: 200, light, grain: false });
      ch.update(G.dt, { speed: g.speed * ch.scale });
    });
    return c.toDataURL('image/png');
  });

  // idle: stand, ear fan, stand, dust bath, stand. 17.6 s = four breaths, so it loops.
  const IFPS = 15, nIdle = Math.round(17.6 * IFPS);
  await gif('elephant-idle', IFPS, nIdle, () => {
    const { mk } = window.R;
    const a = window.V2.run(mk({ phase: 0.3, blink: true, seed: 11 }), [{ t: 8.8 }]);
    window.G = { a, t: 0 };
  }, (i) => {
    const { canvas, flat, LOW } = window.R;
    const G = window.G, dt = 1 / 15;
    const [c, ctx] = canvas(420, 360);
    flat(ctx, 8, 8, 404, 344, LOW, 'day');
    window.V2.paint(ctx, G.a, { x: 180, y: 318, size: 180, light: 'day', grain: false });
    const t0 = G.t; G.t += dt;
    const hit = (t) => t0 < t && G.t >= t;
    if (hit(1.2)) G.a.play('earFan');
    if (hit(7.2)) G.a.play('dustBath');
    for (let k = 0; k < 4; k++) G.a.update(dt / 4, {});
    return c.toDataURL('image/png');
  });

  // roam: map size on the base map. Walk, stop, idle, turn, walk back: every
  // change of state is eased, and the paws stay where they land.
  const RFPS = 12, nRoam = Math.round(20 * RFPS);
  await gif('elephant-roam', RFPS, nRoam, () => {
    const { mk, E } = window.R;
    const a = mk({ size: 48, blink: true, seed: 4 });
    window.G = { a, t: 0, ax: 120, speed: 0, E };
  }, (i) => {
    const { canvas, mapPatch, data } = window.R;
    const G = window.G, dt = 1 / 12;
    const [c, ctx] = canvas(300, 180);
    mapPatch(ctx, 0, 0, 300, 180, 400, 420, 3, 'day');
    const sc = G.a.scaleFor(48), v = data.gait.speed * sc;
    window.V2.paint(ctx, G.a, { x: G.ax, y: 120, size: 48, grain: false });
    // the plan: [until second, speed, heading, state]
    const plan = [[5.2, v, 0, 'walk'], [6.5, 0, 0, 'pause'], [11.5, 0, 0, 'idle'], [16.4, v, Math.PI, 'walk'], [18.4, 0, Math.PI, 'pause'], [20, 0, 0, 'pause']];
    const step = plan.find((p) => G.t < p[0]) || plan[plan.length - 1];
    for (let k = 0; k < 4; k++) {
      const h = dt / 4;
      G.speed = G.E.easeSpeed(G.speed, step[1], h);
      if (step[1] === 0 && G.speed < 0.3) G.speed = 0;
      G.a.update(h, { speed: G.speed, heading: step[2], state: step[3] });
      G.ax += G.speed * h * (G.a.face >= 0 ? 1 : -1);
    }
    G.t += dt;
    return c.toDataURL('image/png');
  });
  if (!process.env.SHEETS) fs.rmSync(TMP, { recursive: true, force: true }); // SHEETS=1 keeps contact sheets of the frames in .tmp/
}

await close();
