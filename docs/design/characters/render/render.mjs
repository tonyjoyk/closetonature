// Renders the character set to docs/design/characters/renders/.
//   NODE_PATH=$(npm root -g) node render.mjs [page] [walk] [poses] [daydusk] [sprites] [gifs]
// With no arguments it renders everything. Uses the preinstalled Playwright
// Chromium; GIFs are assembled with Pillow (make_gif.py).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { open, writeDataURL, CHAR } from './browser.mjs';

const OUT = path.join(CHAR, 'renders');
const want = new Set(process.argv.slice(2));
const all = want.size === 0;
const on = (k) => all || want.has(k);

const { page, close } = await open({ width: 2560, height: 1440, scale: 1 });
await page.evaluate(() => window.CH.loadMap());
const ids = await page.evaluate(() => ({ all: window.CH.ALL.map((s) => s.id), roamers: window.CH.ROAMERS.map((s) => s.id), guides: window.CH.GUIDES.map((s) => s.id) }));
const t0 = Date.now();
const log = (m) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s ${m}`);

if (on('page')) {
  await page.addScriptTag({ type: 'module', url: '/characters/render/page-character.js' });
  await page.waitForFunction(() => typeof window.buildCharacterPage === 'function');
  await page.evaluate(() => window.buildCharacterPage());
  await page.screenshot({ path: path.join(OUT, 'character-page.png'), clip: { x: 0, y: 0, width: 2560, height: 1440 } });
  log('character-page.png');
  await page.evaluate(() => { document.getElementById('root').innerHTML = ''; });
}
if (on('walk')) {
  for (const id of ids.all) {
    const url = await page.evaluate((id) => window.CH.filmstrip(id).toDataURL('image/png'), id);
    writeDataURL(path.join(OUT, `walk-${id}.png`), url);
  }
  // the hornbill also glides: a second strip of its flight
  const url = await page.evaluate(() => {
    const CH = window.CH, spec = CH.SPECIES.hornbill;
    const per = (2 * Math.PI) / (5.2 * 0.55), cyc = 3 * per + 1.6;
    return CH.filmstrip('hornbill', 8, 220, 'day', { pose: 'glide', stateAt: (u) => CH.makeState(spec, { speed: 0, state: { mode: 'fly', flyT: u * cyc - 2 } }) }).toDataURL('image/png');
  });
  writeDataURL(path.join(OUT, 'walk-hornbill-glide.png'), url);
  log('walk filmstrips');
}
if (on('poses')) {
  for (const id of ids.guides) {
    const url = await page.evaluate((id) => window.CH.posesSheet(id).toDataURL('image/png'), id);
    writeDataURL(path.join(OUT, `poses-${id}.png`), url);
  }
  log('guide poses');
}
if (on('daydusk')) {
  for (const id of ids.all) {
    const url = await page.evaluate((id) => window.CH.dayDusk(id).toDataURL('image/png'), id);
    writeDataURL(path.join(OUT, `${id}-day-dusk.png`), url);
  }
  log('day and dusk');
}
if (on('sprites')) {
  const files = await page.evaluate(() => {
    const CH = window.CH, out = [];
    for (const spec of CH.ALL) for (const pose of Object.keys(spec.poses)) {
      const s = CH.poseState(spec.id, pose);
      if (s.mode === 'fly') s.noShadow = true;
      const m = CH.measure(spec, s);
      for (const size of [48, 96, 160]) out.push([`${spec.id}-${pose}-${size}.png`, CH.sprite(spec, s, size, 'day', { measure: m }).toDataURL('image/png')]);
    }
    return out;
  });
  for (const [name, url] of files) writeDataURL(path.join(OUT, 'sprites', name), url);
  log(`${files.length} sprites`);
}
if (on('gifs')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ctn-gif-'));
  const jobs = [];
  for (const id of ids.roamers) jobs.push([id, 'walk'], [id, 'idle']);
  for (const id of ids.guides) jobs.push([id, 'walk']);
  for (const [id, kind] of jobs) {
    const { frames, delay } = await page.evaluate(([id, kind]) => window.CH.gifFrames(id, kind), [id, kind]);
    const dir = path.join(tmp, `${id}-${kind}`);
    fs.mkdirSync(dir, { recursive: true });
    frames.forEach((f, i) => writeDataURL(path.join(dir, `${String(i).padStart(4, '0')}.png`), f));
    const out = path.join(OUT, 'gifs', `${id}-${kind}.gif`);
    execFileSync('python3', [path.join(CHAR, 'render', 'make_gif.py'), dir, out, String(delay)], { stdio: 'inherit' });
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  log('gifs');
}
await close();
