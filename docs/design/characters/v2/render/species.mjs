// Renders one species (any body plan) to v2/renders/.
//   node render/species.mjs <id> [sheet|strip|idle|glide|gifs]
//   <id>-sheet.png        400 px, 160 px day and dusk, 48 px on the V1 map, v1 "before"
//   <id>-walk-strip.png   12 frames of its main way of moving (walk or hop)
//   <id>-idle-poses.png   stand and clip poses
//   <id>-glide-strip.png  12 frames of one glide (species with data.glide)
//   <id>-walk.gif, <id>-idle.gif
// The elephant pilot keeps its own script (render/render.mjs). What is drawn
// for each species is the CONFIG table below; poses are described as data:
//   { stand: seconds } | { move: phase } | { clip: name, t: seconds } | { glide: share }
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { open, writeDataURL, V2 } from './browser.mjs';

const CONFIG = {
  peafowl: {
    title: 'Indian peafowl', moving: 'walking', gait: 'walk with a forward head-bob: the head holds still over the ground, then thrusts',
    big: { size: 400, x: 470, moveX: 470 }, bigPoses: [{ stand: 2 }, { move: 0.66 }],
    ui: [['day, standing', 'day', { stand: 2 }, 'PAPER'], ['day, walking', 'day', { move: 0.3 }, 'PAPER'], ['day, looking up', 'day', { clip: 'lookUp', t: 1.6 }, 'LOW'], ['dusk, standing', 'dusk', { stand: 2 }, 'LOW'], ['dusk, walking', 'dusk', { move: 0.8 }, 'FOREST']],
    uiX: 150, uiSize: 160, v1: [[1420, 818, 100], [1492, 706, 48]],
    map: [{ move: 0.2 }, { move: 0.55, left: true }, { move: 0.85 }, { clip: 'lookUp', t: 1.5 }, { stand: 2 }],
    strip: { W: 300, H: 215, x: 190, size: 160, dot: 6 },
    idle: { W: 400, H: 360, x: 250, size: 160, head: 'Signature idle: the rare tail fan. The train swings up whole, spreads, holds, and folds the same way back', cells: [['Stand (breathes, blinks)', { stand: 2 }], ['Fan: the train swings up', { clip: 'fan', t: 2.2 }], ['Fan: train up, starting to spread', { clip: 'fan', t: 3.3 }], ['Fan: half spread', { clip: 'fan', t: 3.9 }], ['Fan: held open', { clip: 'fan', t: 6 }], ['Fan: folding', { clip: 'fan', t: 8.9 }]] },
    walkGif: { size: 190, x: 215, y: 232, w: 340, h: 270 },
    idleGif: { secs: 21.6, size: 150, x: 255, y: 330, w: 420, h: 380, plays: [[1, 'lookUp'], [6.4, 'fan']] },
  },
  hornbill: {
    title: 'Great hornbill', moving: 'hopping', gait: 'two-footed ground hop: crouch, spring, land and settle; the dots are fixed to the ground',
    big: { size: 380, x: 400, moveX: 380 }, bigPoses: [{ stand: 2 }, { move: 0.3 }],
    ui: [['day, standing', 'day', { stand: 2 }, 'PAPER'], ['day, mid-hop', 'day', { move: 0.3 }, 'PAPER'], ['day, casque turn', 'day', { clip: 'casqueTurn', t: 1.5 }, 'LOW'], ['dusk, standing', 'dusk', { stand: 2 }, 'LOW'], ['dusk, gliding (110 px)', 'dusk', { glide: 0.55, size: 110, dx: -10 }, 'FOREST']],
    uiX: 112, uiSize: 150, v1: [[1390, 806, 150], [1515, 806, 48]],
    map: [{ move: 0.2 }, { glide: 0.5, left: true, dy: -6 }, { move: 0.85 }, { clip: 'casqueTurn', t: 1.5 }, { stand: 2 }],
    strip: { W: 250, H: 240, x: 130, size: 160, dot: 0, y: 200, span: 0.6 },
    idle: { W: 400, H: 330, x: 210, size: 200, head: 'Signature idle: the casque turn (one slow look up and over, one hold)', cells: [['Stand (breathes, blinks)', { stand: 2 }], ['Casque turn: rising', { clip: 'casqueTurn', t: 0.9 }], ['Casque turn: held', { clip: 'casqueTurn', t: 2.2 }], ['Tail dip', { clip: 'tailDip', t: 1.1 }], ['Preen reach', { clip: 'preen', t: 1.6 }], ['Glide (state "glide", 120 px)', { glide: 0.55, size: 120 }]] },
    glide: { W: 250, H: 300, x: 135, size: 130, y: 262 },
    walkGif: { size: 190, x: 170, y: 236, w: 340, h: 270 },
    idleGif: { secs: 16.8, size: 180, x: 200, y: 316, w: 420, h: 360, plays: [[1, 'casqueTurn'], [6.5, 'tailDip'], [10.5, 'preen']] },
  },
  purplefrog: {
    title: 'Purple frog', moving: 'hopping', gait: 'short heavy hop: squash, a low arc with the hind legs trailing, forefeet land first, belly settles',
    big: { size: 280, x: 380, moveX: 360 }, bigPoses: [{ stand: 2 }, { move: 0.34 }],
    ui: [['day, sitting', 'day', { stand: 2 }, 'PAPER'], ['day, mid-hop', 'day', { move: 0.33 }, 'PAPER'], ['day, puffed up', 'day', { clip: 'puff', t: 2.2 }, 'LOW'], ['dusk, sitting', 'dusk', { stand: 2 }, 'LOW'], ['dusk, landing', 'dusk', { move: 0.52 }, 'FOREST']],
    uiX: 112, uiSize: 100, v1: [[1385, 806, 90], [1505, 806, 32]],
    map: [{ move: 0.3 }, { move: 0.5, left: true }, { stand: 2.6 }, { clip: 'puff', t: 2.2 }, { stand: 2 }],
    strip: { W: 290, H: 200, x: 150, size: 100, dot: 0, y: 160, span: 0.5 },
    idle: { W: 400, H: 300, x: 200, size: 170, head: 'Idle: it breathes through its throat. Signature idle: the slow puff-up (one swell, one hold)', cells: [['Sit: throat out', { stand: 2.05 }], ['Sit: throat in', { stand: 2.85 }], ['Blink', { clip: 'slowBlink', t: 0.7 }], ['Puff: swelling', { clip: 'puff', t: 1.1 }], ['Puff: held', { clip: 'puff', t: 2.6 }], ['Shuffle', { clip: 'shuffle', t: 0.9 }]] },
    walkGif: { size: 130, x: 170, y: 226, w: 340, h: 270 },
    idleGif: { secs: 16, size: 150, x: 210, y: 300, w: 420, h: 360, plays: [[2.4, 'puff'], [9.6, 'slowBlink'], [12, 'shuffle']] },
  },
};

const id = process.argv[2];
const cfg = CONFIG[id];
if (!cfg) { console.error(`usage: node render/species.mjs <${Object.keys(CONFIG).join('|')}> [sheet|strip|idle|glide|gifs]`); process.exit(1); }
const OUT = path.join(V2, 'renders');
const TMP = path.join(V2, '.tmp', `gif-${id}`);
const only = process.argv[3];
const want = (k) => !only || only === k;
const { page, close } = await open();

await page.evaluate(async ({ id, cfg }) => {
  const { E, load, run, moveTo } = window.V2;
  const data = await load(id);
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
  // the same stand-in dusk grade as the elephant renders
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
  // one glide flown from start to the share p of the way
  const glideTo = (ch, p, secs = 3.2) => {
    run(ch, [{ t: 1 }]);
    const n = Math.max(1, Math.round(secs * 60 * p));
    for (let i = 1; i <= n; i++) ch.update(1 / 60, { state: 'glide', glide: p * i / n, speed: data.glide.speed * ch.scale });
    return ch;
  };
  // a pose described as data (see the top of render/species.mjs)
  const pose = (p, o = {}) => {
    const ch = mk(o);
    if (p.left) { ch.faceWant = -1; ch.faceT = -1; ch.update(0, {}); }
    if (p.move != null) moveTo(ch, p.move);
    else if (p.clip) run(ch, [{ t: 1 }, { t: p.t, play: p.clip }]);
    else if (p.glide != null) glideTo(ch, p.glide);
    else run(ch, [{ t: p.stand ?? 2 }]);
    return ch;
  };
  window.R = { E, data, map, mk, canvas, label, dusk, mapPatch, flat, pose, glideTo, INK, PAPER, LOW, FOREST, cfg, id };
}, { id, cfg });

// ------------------------------------------------------------------- sheet
if (want('sheet')) {
  const url = await page.evaluate(async () => {
    const { data, canvas, label, mapPatch, flat, pose, cfg, id } = window.R;
    const BG = { PAPER: window.R.PAPER, LOW: window.R.LOW, FOREST: window.R.FOREST };
    const { paint } = window.V2;
    const [c, ctx] = canvas(1600, 1240);
    label(ctx, `${cfg.title}: character engine v2`, 40, 46, { size: 22, weight: 600 });
    label(ctx, `Art stored as data (data/${id}.json), animated by the v2 engine. Every figure below is the same file at a different size, pose and light.`, 40, 70, { color: '#5b625c' });

    flat(ctx, 40, 96, 740, 470, BG.LOW, 'day');
    flat(ctx, 820, 96, 740, 470, BG.FOREST, 'dusk');
    paint(ctx, pose(cfg.bigPoses[0]), { x: cfg.big.x, y: 510, size: cfg.big.size, light: 'day' });
    paint(ctx, pose(cfg.bigPoses[1]), { x: 780 + cfg.big.moveX, y: 510, size: cfg.big.size, light: 'dusk' });
    label(ctx, `Large, ${cfg.big.size} px, day, standing`, 56, 120, { weight: 600 });
    label(ctx, `Large, ${cfg.big.size} px, dusk, ${cfg.moving}`, 836, 120, { weight: 600, color: '#f3ece6' });

    label(ctx, `UI size, ${cfg.uiSize} px`, 40, 606, { weight: 600 });
    cfg.ui.forEach(([text, light, p, bg, y], i) => {
      const x = 40 + i * 248;
      flat(ctx, x, 620, 236, 220, BG[bg], light);
      ctx.save(); ctx.beginPath(); ctx.rect(x, 620, 236, 220); ctx.clip();
      paint(ctx, pose(p), { x: x + cfg.uiX + (p.dx || 0), y: 806 + (p.dy || 0), size: p.size || cfg.uiSize, light });
      ctx.restore();
      label(ctx, text, x + 10, 640, { size: 12, color: bg === 'FOREST' || (light === 'dusk' && bg !== 'PAPER') ? '#f3ece6' : '#3d443e' });
    });

    // before: the v1 character, drawn by the v1 engine without touching its files
    label(ctx, 'Before: engine v1', 1290, 606, { weight: 600 });
    flat(ctx, 1290, 620, 270, 220, BG.PAPER, 'day');
    ctx.strokeStyle = '#d9d5c9'; ctx.strokeRect(1290.5, 620.5, 269, 219);
    try {
      const V1 = await import('/characters/engine/index.js');
      const spec = V1.SPECIES[id];
      const s = V1.makeState(spec, spec.poses.stand || {});
      const [m, mc] = canvas(1400, 900, 'rgba(0,0,0,0)');
      mc.clearRect(0, 0, 1400, 900); mc.setTransform(2, 0, 0, 2, 700, 760); spec.draw(mc, s, 'day');
      const d = mc.getImageData(0, 0, 1400, 900).data;
      let y0 = 900, y1 = 0, x0 = 1400, x1 = 0;
      for (let y = 0; y < 900; y++) for (let x = 0; x < 1400; x += 2) if (d[(y * 1400 + x) * 4 + 3] > 127) { if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x; }
      const h = (y1 - y0) / 2, base = (y1 - 760) / 2, mid = ((x0 + x1) / 2 - 700) / 2;
      const at = (x, y, px) => { ctx.save(); ctx.beginPath(); ctx.rect(1291, 621, 268, 218); ctx.clip(); const k = px / h; ctx.setTransform(k, 0, 0, k, x - mid * k, y - base * k); spec.draw(ctx, s, 'day'); ctx.restore(); };
      cfg.v1.forEach(([x, y, px]) => at(x, y, px));
    } catch (e) {
      label(ctx, 'v1 engine could not be loaded: ' + e.message, 1300, 730, { size: 11 });
    }
    label(ctx, `${cfg.v1[0][2]} px and ${cfg.v1[1][2]} px`, 1300, 640, { size: 12, color: '#3d443e' });

    const mapPx = data.sizes.map;
    label(ctx, `Map size, ${mapPx} px, on base map V1 Full relief (left: state zoom 1:1; right: enlarged 3x as at park zoom)`, 40, 884, { weight: 600 });
    const spots = [[52, 56], [150, 92], [250, 62], [96, 150], [215, 158]];
    const cell = (x, light, sx, sy, zoom, text) => {
      mapPatch(ctx, x, 900, 370, 300, sx, sy, zoom, light);
      ctx.save(); ctx.beginPath(); ctx.rect(x, 900, 370, 300); ctx.clip();
      spots.forEach(([dx, dy], k) => paint(ctx, pose(cfg.map[k]), { x: x + dx * 1.2, y: 900 + dy * 1.45 + (cfg.map[k].dy || 0), size: mapPx, light }));
      ctx.restore();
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
    const { canvas, label, data, pose, cfg } = window.R;
    const { paint } = window.V2;
    const { W, H, x: cx, size, dot } = cfg.strip, gy = cfg.strip.y ?? 172;
    const [c, ctx] = canvas(40 + W * 6, 80 + H * 2);
    label(ctx, `${cfg.title}: ${cfg.strip.span ? 'one hop' : 'one cycle'}, 12 frames, ${size} px (${cfg.gait})`, 24, 34, { size: 15, weight: 600 });
    const g = data.gait, sc = size / data.height;
    for (let i = 0; i < 12; i++) {
      const x = 20 + (i % 6) * W, y = 56 + Math.floor(i / 6) * H;
      const psi = i / 12 * (cfg.strip.span ?? 1); // hoppers: only the hop itself, not the rest before the next
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, W, H); ctx.clip();
      // ground marks half a stride apart; they move back as the animal moves on
      ctx.fillStyle = '#cfcabb';
      for (let k = -6; k < 7; k++) {
        const gx = x + cx + (k * g.stride / 2 - psi * g.stride + dot) * sc;
        if (gx > x + 8 && gx < x + W - 8) ctx.fillRect(gx - 1.5, y + gy + 5, 3, 3);
      }
      paint(ctx, pose({ move: psi }), { x: x + cx, y: y + gy, size, light: 'day' });
      ctx.restore();
      label(ctx, String(i + 1), x + 12, y + 20, { size: 12, color: '#7a8079' });
    }
    return c.toDataURL('image/png');
  });
  writeDataURL(path.join(OUT, `${id}-walk-strip.png`), url);
  console.log(`wrote renders/${id}-walk-strip.png`);
}

// ------------------------------------------------------------- glide strip
if (want('glide') && cfg.glide) {
  const url = await page.evaluate(() => {
    const { canvas, label, pose, cfg, LOW } = window.R;
    const { paint } = window.V2;
    const { W, H, x: cx, size, y: gy } = cfg.glide;
    const [c, ctx] = canvas(40 + W * 6, 80 + H * 2);
    label(ctx, `${cfg.title}: one short glide between two points, 12 frames, ${size} px (takeoff, flap, soar, flare, land; the shadow stays on the ground)`, 24, 34, { size: 15, weight: 600 });
    for (let i = 0; i < 12; i++) {
      const x = 20 + (i % 6) * W, y = 56 + Math.floor(i / 6) * H;
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, W, H); ctx.clip();
      ctx.fillStyle = '#e4e0d4'; ctx.fillRect(x + 10, y + gy + 6, W - 20, 1.5);
      paint(ctx, pose({ glide: i / 11 }), { x: x + cx, y: y + gy, size, light: 'day' });
      ctx.restore();
      label(ctx, `${i + 1}`, x + 12, y + 20, { size: 12, color: '#7a8079' });
    }
    return c.toDataURL('image/png');
  });
  writeDataURL(path.join(OUT, `${id}-glide-strip.png`), url);
  console.log(`wrote renders/${id}-glide-strip.png`);
}

// -------------------------------------------------------------- idle poses
if (want('idle')) {
  const url = await page.evaluate(() => {
    const { canvas, label, flat, LOW, pose, cfg } = window.R;
    const { paint } = window.V2;
    const { W, H, x: cx, size, cells, head } = cfg.idle;
    const [c, ctx] = canvas(40 + W * 3, 70 + H * 2 + 12);
    label(ctx, `${cfg.title}: idle poses, ${size} px. ${head}`, 24, 34, { size: 15, weight: 600 });
    cells.forEach(([text, p], i) => {
      const x = 20 + (i % 3) * W, y = 50 + Math.floor(i / 3) * (H + 12);
      flat(ctx, x + 6, y, W - 12, H, i % 2 ? LOW : '#efece3', 'day');
      ctx.save(); ctx.beginPath(); ctx.rect(x + 6, y, W - 12, H); ctx.clip();
      paint(ctx, pose(p, { phase: 0.3 }), { x: x + cx, y: y + H - 36, size: p.size || size, light: 'day' });
      ctx.restore();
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
    execFileSync('python3', ['-I', path.join(V2, 'render/gif.py'), dir, path.join(process.env.SHEETS ? path.join(V2, '.tmp') : OUT, `${name}.gif`), String(fps), ...(process.env.SHEETS ? [process.env.SHEETS] : [])], { stdio: 'inherit' });
  };

  // moving: one cycle = stride / speed seconds (walkers: one gait cycle; hoppers: one hop and its rest).
  // Day on the left, dusk on the right; the dots are fixed to the ground.
  const FPS = 20;
  const cycle = await page.evaluate(() => window.R.data.gait.stride / window.R.data.gait.speed);
  const reps = cycle < 1.2 ? 2 : 1;
  const nWalk = Math.round(cycle * FPS) * reps;
  await gif(`${id}-walk`, FPS, nWalk, (n) => {
    const { pose, data } = window.R;
    const g = data.gait;
    const T = g.stride / g.speed;
    window.G = { a: pose({ move: 0 }), b: pose({ move: 0 }), dt: T * Math.max(1, Math.round(n / (T * 20))) / n, sub: 6, X: 0, i: 0 }; // whole cycles, so the GIF loops
  }, (i) => {
    const { canvas, flat, LOW, FOREST, data, cfg } = window.R;
    const G = window.G, g = data.gait, W = cfg.walkGif, sc = W.size / data.height;
    const [c, ctx] = canvas(W.w * 2 + 24, W.h + 16);
    flat(ctx, 8, 8, W.w, W.h, LOW, 'day'); flat(ctx, W.w + 16, 8, W.w, W.h, FOREST, 'dusk');
    [[G.a, 8, 'day', '#9dbb86'], [G.b, W.w + 16, 'dusk', '#35583f']].forEach(([ch, x0, light, dot]) => {
      ctx.save(); ctx.beginPath(); ctx.rect(x0, 8, W.w, W.h); ctx.clip();
      ctx.fillStyle = dot;
      for (let k = -8; k < 9; k++) {
        const gx = x0 + W.x + (k * g.stride / 2 - (G.X % g.stride) + 4) * sc;
        if (gx > x0 + 10 && gx < x0 + W.w - 10) { ctx.beginPath(); ctx.ellipse(gx, W.y + 6, 4, 1.6, 0, 0, 7); ctx.fill(); }
      }
      window.V2.paint(ctx, ch, { x: x0 + W.x, y: W.y, size: W.size, light, grain: false });
      ctx.restore();
      for (let k = 0; k < G.sub; k++) ch.update(G.dt / G.sub, { speed: g.speed * ch.scale });
    });
    G.X += g.speed * G.dt;
    return c.toDataURL('image/png');
  });

  // idle: stand, then the clips listed in the config
  const IFPS = 15, nIdle = Math.round(cfg.idleGif.secs * IFPS);
  await gif(`${id}-idle`, IFPS, nIdle, () => {
    const { mk } = window.R;
    const a = window.V2.run(mk({ phase: 0.3, blink: true, seed: 11 }), [{ t: window.R.data.breath ? window.R.data.breath.period * 2 : 2 }]);
    window.G = { a, t: 0 };
  }, (i) => {
    const { canvas, flat, LOW, cfg } = window.R;
    const G = window.G, dt = 1 / 15, I = cfg.idleGif;
    const [c, ctx] = canvas(I.w, I.h);
    flat(ctx, 8, 8, I.w - 16, I.h - 16, LOW, 'day');
    ctx.save(); ctx.beginPath(); ctx.rect(8, 8, I.w - 16, I.h - 16); ctx.clip();
    window.V2.paint(ctx, G.a, { x: I.x, y: I.y, size: I.size, light: 'day', grain: false });
    ctx.restore();
    const t0 = G.t; G.t += dt;
    for (const [t, name] of I.plays) if (t0 < t && G.t >= t) G.a.play(name);
    for (let k = 0; k < 4; k++) G.a.update(dt / 4, {});
    return c.toDataURL('image/png');
  });
  if (!process.env.SHEETS) fs.rmSync(TMP, { recursive: true, force: true }); // SHEETS=8 keeps contact sheets of every 8th frame in .tmp/
}

await close();
