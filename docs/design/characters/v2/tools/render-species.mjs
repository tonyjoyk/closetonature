// Renders one four-legged roamer to v2/renders/, the same pictures that
// render/render.mjs makes for the elephant (that script is elephant-only, so
// this is a thin wrapper around the same page helpers; render/ is untouched).
//   node tools/render-species.mjs <species> [sheet|strip|idle|gifs]
//   <species>-sheet.png        large, UI 160 px and map 48 px, day and dusk, v1 beside it
//   <species>-walk-strip.png   12 frames of one walk cycle
//   <species>-idle-poses.png   stand, idles, the signature idle
//   <species>-walk.gif, <species>-idle.gif
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { open, writeDataURL, V2 } from '../render/browser.mjs';
import { CONFIG } from './species-config.mjs';

const id = process.argv[2];
const cfg = CONFIG[id];
if (!cfg) { console.error('usage: node tools/render-species.mjs <' + Object.keys(CONFIG).join('|') + '> [sheet|strip|idle|gifs]'); process.exit(1); }
const OUT = path.join(V2, 'renders');
const TMP = path.join(V2, '.tmp', id);
const only = process.argv[3];
const want = (k) => !only || only === k;
const { page, close } = await open();

await page.evaluate(async ({ id, cfg }) => {
  const { E, load, run } = window.V2;
  const data = await load(id);
  const map = new Image();
  map.src = '/branding/basemaps/kerala-relief-natural-640x668.webp';
  await map.decode();
  const INK = '#1F2420', PAPER = '#F6F4EE', LOW = '#b7d2a0', FOREST = '#4a8a4a';
  const mk = (o = {}) => E.createCharacter(data, { seed: 2, blink: false, ...o });
  // how wide the standing animal is, and where its middle is, in local units
  const probe = run(mk(), [{ t: 1 }]);
  let x0 = Infinity, x1 = -Infinity;
  for (const p of probe.pts) for (let k = 0; k < p.length; k += 2) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); }
  const box = { x0, x1, w: x1 - x0, mid: (x0 + x1) / 2, aspect: (x1 - x0) / data.height };
  const canvas = (w, h, bg = PAPER) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    return [c, ctx];
  };
  const label = (ctx, text, x, y, o = {}) => {
    ctx.font = `${o.weight || 400} ${o.size || 13}px system-ui, sans-serif`;
    ctx.fillStyle = o.color || INK; ctx.textAlign = o.align || 'left'; ctx.fillText(text, x, y);
  };
  const dusk = (ctx, x, y, w, h) => {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#cbb3b4'; ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = '#1b1830'; ctx.fillRect(x, y, w, h);
    ctx.restore();
  };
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
  // draw with the animal's middle (not its feet origin) on cx
  const put = (ctx, ch, cx, y, size, light, grain) => window.V2.paint(ctx, ch, { x: cx - box.mid * (size / data.height) * (ch.face < 0 ? -1 : 1), y, size, light, grain });
  window.R = { E, data, cfg, id, map, mk, box, canvas, label, dusk, mapPatch, flat, put, INK, PAPER, LOW, FOREST };
}, { id, cfg });

// ------------------------------------------------------------------- sheet
if (want('sheet')) {
  const url = await page.evaluate(async () => {
    const { data, cfg, id, mk, box, canvas, label, mapPatch, flat, put, LOW, FOREST, PAPER } = window.R;
    const { run, walkTo } = window.V2;
    const [c, ctx] = canvas(1600, 1240);
    label(ctx, `${cfg.title}: character engine v2`, 40, 46, { size: 22, weight: 600 });
    label(ctx, `Art stored as data (data/${id}.json), animated by the v2 engine. Every figure below is the same file at a different size, pose and light.`, 40, 70, { color: '#5b625c' });

    const big = Math.round(Math.min(400, 640 / box.aspect));
    flat(ctx, 40, 96, 740, 470, LOW, 'day');
    flat(ctx, 820, 96, 740, 470, FOREST, 'dusk');
    const by = 96 + 470 - Math.max(52, (470 - big) / 2 - 10);
    put(ctx, run(mk(), [{ t: 2 }]), 410, by, big, 'day');
    put(ctx, walkTo(mk(), 0.66), 1190, by, big, 'dusk');
    label(ctx, `Large, ${big} px, day, standing`, 56, 120, { weight: 600 });
    label(ctx, `Large, ${big} px, dusk, walking`, 836, 120, { weight: 600, color: '#f3ece6' });

    label(ctx, 'UI size, 160 px', 40, 606, { weight: 600 });
    const ui = [
      ['day, standing', 'day', () => run(mk(), [{ t: 2 }]), PAPER],
      ['day, walking', 'day', () => walkTo(mk(), 0.3), PAPER],
      [cfg.uiClip[0], 'day', () => run(mk(), [{ t: 1 }, { t: cfg.uiClip[2], play: cfg.uiClip[1] }]), LOW],
      ['dusk, standing', 'dusk', () => run(mk({ phase: 0.36 }), [{ t: 2 }]), LOW],
      ['dusk, walking', 'dusk', () => walkTo(mk(), 0.8), FOREST],
    ];
    const uiPx = Math.round(Math.min(160, 216 / box.aspect));
    if (uiPx < 160) label(ctx, `(shown at ${uiPx} px to fit the cell)`, 150, 606, { size: 12, color: '#5b625c' });
    ui.forEach(([text, light, make, bg], i) => {
      const x = 40 + i * 248;
      flat(ctx, x, 620, 236, 220, bg, light);
      put(ctx, make(), x + 118, 806, uiPx, light);
      label(ctx, text, x + 10, 640, { size: 12, color: bg === FOREST || (light === 'dusk' && bg !== PAPER) ? '#f3ece6' : '#3d443e' });
    });

    // before: the v1 animal, drawn by the v1 engine without touching its files
    label(ctx, 'Before: engine v1', 1290, 606, { weight: 600 });
    flat(ctx, 1290, 620, 270, 220, PAPER, 'day');
    ctx.strokeStyle = '#d9d5c9'; ctx.strokeRect(1290.5, 620.5, 269, 219);
    try {
      const V1 = await import('/characters/engine/index.js');
      const spec = V1.SPECIES[id];
      const s = V1.makeState(spec, spec.poses.stand || {});
      const [m, mc] = canvas(900, 700, 'rgba(0,0,0,0)');
      mc.clearRect(0, 0, 900, 700); mc.setTransform(2, 0, 0, 2, 450, 600); spec.draw(mc, s, 'day');
      const d = mc.getImageData(0, 0, 900, 700).data;
      let y0 = 700, y1 = 0, xa = 900, xb = 0;
      for (let y = 0; y < 700; y++) for (let x = 0; x < 900; x += 2) if (d[(y * 900 + x) * 4 + 3] > 127) { if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < xa) xa = x; if (x > xb) xb = x; }
      const h = (y1 - y0) / 2, base = (y1 - 600) / 2, mid = ((xa + xb) / 2 - 450) / 2, w = (xb - xa) / 2;
      const at = (cx, y, px) => { ctx.save(); const k = px / h; ctx.setTransform(k, 0, 0, k, cx - mid * k, y - base * k); spec.draw(ctx, s, 'day'); ctx.restore(); };
      const px = Math.min(160, 180 * h / w);
      at(1385, 806, px);
      at(1520, 806, 48);
      label(ctx, `${Math.round(px)} px and 48 px`, 1300, 640, { size: 12, color: '#3d443e' });
    } catch (e) {
      label(ctx, 'v1 engine could not be loaded: ' + e.message, 1300, 730, { size: 11 });
    }

    label(ctx, 'Map size, 48 px, on base map V1 Full relief (left: state zoom 1:1; right: enlarged 3x as at park zoom)', 40, 884, { weight: 600 });
    const spots = [[52, 56, 0.2, 0], [150, 92, 0.55, 1], [250, 62, 0.85, 2], [96, 150, 0.4, 3], [215, 158, 0, 4]];
    const cell = (x, light, sx, sy, zoom, text) => {
      mapPatch(ctx, x, 900, 370, 300, sx, sy, zoom, light);
      spots.forEach(([dx, dy, psi, k]) => {
        const ch = k === 3 ? run(mk({ phase: psi }), [{ t: 1 }, { t: cfg.mapClip[1], play: cfg.mapClip[0] }]) : k === 4 ? run(mk({ phase: 0.5 }), [{ t: 2 }]) : walkTo(mk(), psi);
        if (k === 1) run(ch, [{ t: 1.2, speed: data.gait.speed, heading: Math.PI }]);
        put(ctx, ch, x + dx * 1.2, 900 + dy * 1.45, 48, light);
      });
      label(ctx, text, x + 10, 920, { size: 12, color: light === 'dusk' ? '#f3ece6' : '#26302a' });
    };
    cell(40, 'day', 205, 140, 1, 'day, state zoom');
    cell(420, 'day', 395, 395, 3, 'day, park zoom');
    cell(800, 'dusk', 205, 140, 1, 'dusk, state zoom');
    cell(1180, 'dusk', 395, 395, 3, 'dusk, park zoom');
    return c.toDataURL('image/png');
  });
  writeDataURL(path.join(OUT, `${id}-sheet.png`), url);
  console.log(`wrote renders/${id}-sheet.png`);
}

// -------------------------------------------------------------- walk strip
if (want('strip')) {
  const url = await page.evaluate(() => {
    const { mk, canvas, label, data, cfg, box, put } = window.R;
    const { walkTo } = window.V2;
    const g = data.gait, sc = 160 / data.height;
    const W = Math.max(250, Math.round(box.w * sc + 44)), H = 215;
    const [c, ctx] = canvas(40 + W * 6, 80 + H * 2);
    label(ctx, `${cfg.title}: one walk cycle, 12 frames, 160 px (${cfg.gaitNote}; the dots are fixed to the ground)`, 24, 34, { size: 15, weight: 600 });
    for (let i = 0; i < 12; i++) {
      const x = 20 + (i % 6) * W, y = 56 + Math.floor(i / 6) * H;
      const psi = i / 12;
      const ox = x + W / 2 - box.mid * sc; // where the animal's origin is drawn
      ctx.fillStyle = '#cfcabb';
      for (let k = -8; k < 9; k++) {
        const gx = ox + (k * g.stride / 2 - psi * g.stride + 6) * sc;
        if (gx > x + 8 && gx < x + W - 8) ctx.fillRect(gx - 1.5, y + 177, 3, 3);
      }
      put(ctx, walkTo(mk(), psi), x + W / 2, y + 172, 160, 'day');
      label(ctx, String(i + 1), x + 12, y + 20, { size: 12, color: '#7a8079' });
    }
    return c.toDataURL('image/png');
  });
  writeDataURL(path.join(OUT, `${id}-walk-strip.png`), url);
  console.log(`wrote renders/${id}-walk-strip.png`);
}

// -------------------------------------------------------------- idle poses
if (want('idle')) {
  const url = await page.evaluate(() => {
    const { mk, canvas, label, flat, LOW, cfg, box, put } = window.R;
    const { run } = window.V2;
    const W = 400, H = 330;
    const px = Math.round(Math.min(200, 330 / box.aspect));
    const [c, ctx] = canvas(40 + W * 3, 70 + H * 2 + 12);
    label(ctx, `${cfg.title}: idle poses, ${px} px. ${cfg.idleTitle}`, 24, 34, { size: 15, weight: 600 });
    cfg.idleCells.forEach(([text, clip, t], i) => {
      const x = 20 + (i % 3) * W, y = 50 + Math.floor(i / 3) * (H + 12);
      flat(ctx, x + 6, y, W - 12, H, i % 2 ? LOW : '#efece3', 'day');
      const ch = clip ? run(mk({ phase: 0.3 }), [{ t: 1 }, { t, play: clip }]) : run(mk({ phase: 0.3 }), [{ t: 2 }]);
      put(ctx, ch, x + W / 2, y + H - 36, px, 'day');
      label(ctx, text, x + 18, y + 24, { size: 13, color: '#3d443e' });
    });
    return c.toDataURL('image/png');
  });
  writeDataURL(path.join(OUT, `${id}-idle-poses.png`), url);
  console.log(`wrote renders/${id}-idle-poses.png`);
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
    const sheets = process.env.SHEETS;
    execFileSync('python3', ['-I', path.join(V2, 'render/gif.py'), dir, path.join(sheets || OUT, `${name}.gif`), String(fps), ...(sheets ? [process.env.EVERY || '6'] : [])], { stdio: 'inherit' });
  };

  // walk: whole cycles that fill at least 1.5 s; day on the left, dusk on the right
  const FPS = 20;
  const cycle = await page.evaluate(() => window.R.data.gait.stride / window.R.data.gait.speed);
  const cycles = Math.max(1, Math.round(1.6 / cycle));
  const nWalk = Math.round(cycle * cycles * FPS);
  await gif(`${id}-walk`, FPS, nWalk, (n) => {
    const { mk, data } = window.R;
    const g = data.gait;
    const a = window.V2.walkTo(mk(), 0), b = window.V2.walkTo(mk(), 0);
    window.G = { a, b, n };
  }, (i) => {
    const { canvas, flat, LOW, FOREST, data, box, put } = window.R;
    const G = window.G, g = data.gait;
    const size = Math.round(Math.min(200, 300 / box.aspect)), sc = size / data.height;
    const [c, ctx] = canvas(720, 290);
    flat(ctx, 8, 8, 348, 274, LOW, 'day'); flat(ctx, 364, 8, 348, 274, FOREST, 'dusk');
    // exact phase for this frame, so the loop closes however many cycles it holds
    const cyc = Math.max(1, Math.round(1.6 / (g.stride / g.speed)));
    const dt = (g.stride / g.speed) * cyc / G.n;
    [[G.a, 8, 'day', '#9dbb86'], [G.b, 364, 'dusk', '#35583f']].forEach(([ch, x0, light, dot]) => {
      const psi = ch.psi % 1;
      const ox = x0 + 174 - box.mid * sc;
      ctx.fillStyle = dot;
      for (let k = -10; k < 11; k++) {
        const gx = ox + (k * g.stride / 2 - psi * g.stride + 9) * sc;
        if (gx > x0 + 10 && gx < x0 + 338) { ctx.beginPath(); ctx.ellipse(gx, 246, 4, 1.6, 0, 0, 7); ctx.fill(); }
      }
      put(ctx, ch, x0 + 174, 240, size, light, false);
      ch.update(dt, { speed: g.speed * ch.scale });
    });
    return c.toDataURL('image/png');
  });

  // idle: stand, a small idle, the signature idle, another small idle, stand.
  const IFPS = 15, nIdle = Math.round(cfg.idleGif.total * IFPS);
  await gif(`${id}-idle`, IFPS, nIdle, () => {
    const { mk, cfg, data } = window.R;
    // start one loop early so the breath is already where the loop ends
    const a = window.V2.run(mk({ phase: 0.3, blink: true, seed: 11 }), [{ t: cfg.idleGif.total }]);
    window.G = { a, t: 0 };
  }, (i) => {
    const { canvas, flat, LOW, cfg, box, put } = window.R;
    const G = window.G, dt = 1 / 15;
    const size = Math.round(Math.min(180, 330 / box.aspect));
    const [c, ctx] = canvas(420, 360);
    flat(ctx, 8, 8, 404, 344, LOW, 'day');
    put(ctx, G.a, 210, 318, size, 'day', false);
    const t0 = G.t; G.t += dt;
    for (const [t, clip] of cfg.idleGif.plays) if (t0 < t && G.t >= t) G.a.play(clip);
    for (let k = 0; k < 4; k++) G.a.update(dt / 4, {});
    return c.toDataURL('image/png');
  });
  if (!process.env.SHEETS) fs.rmSync(TMP, { recursive: true, force: true }); // SHEETS=<dir> writes the GIFs and contact sheets of their frames there instead
}

await close();
