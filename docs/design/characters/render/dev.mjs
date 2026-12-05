// Quick review sheet for iterating on the art: every pose of the given
// species large, plus 48 px and 160 px on the map and on paper.
// node dev.mjs out.png elephant tahr ...
import { open, writeDataURL } from './browser.mjs';
const [out, ...ids] = process.argv.slice(2);
const light = process.env.LIGHT || 'day';
const big = +(process.env.BIG || 300);
const { page, close } = await open({ width: 1800, height: 1000 });
const url = await page.evaluate(async ({ ids, light, big, poses }) => {
  const CH = window.CH;
  const map = new Image(); map.src = '/branding/basemaps/kerala-relief-natural-640x668.webp'; await map.decode();
  const list = ids.length ? ids : CH.ALL.map((s) => s.id);
  const rows = [];
  for (const id of list) {
    const spec = CH.SPECIES[id];
    const cells = [];
    for (const pose of Object.keys(spec.poses).filter((p) => !poses || poses.includes(p))) {
      const s = CH.poseState(id, pose);
      cells.push({ pose, big: CH.sprite(spec, s, big, light), s160: CH.sprite(spec, s, 160, light), s48: CH.sprite(spec, s, 48, light) });
    }
    rows.push({ id, cells });
  }
  const rowH = big + 60 + 190;
  let W = 40;
  for (const r of rows) W = Math.max(W, 40 + r.cells.reduce((a, c) => a + Math.max(c.big.width, c.s160.width * 2 + c.s48.width * 2 + 60) + 30, 0));
  const c = document.createElement('canvas'); c.width = Math.min(W, 6000); c.height = rows.length * rowH + 20;
  const g = c.getContext('2d');
  g.fillStyle = '#F6F4EE'; g.fillRect(0, 0, c.width, c.height);
  g.font = '16px sans-serif'; g.fillStyle = '#1E2B2F';
  rows.forEach((r, ri) => {
    let x = 20; const y0 = 20 + ri * rowH;
    for (const cell of r.cells) {
      g.fillStyle = '#1E2B2F'; g.fillText(`${r.id} / ${cell.pose}`, x, y0 + 14);
      g.drawImage(cell.big, x, y0 + 24 + big + 10 - cell.big.height);
      const sy = y0 + big + 50;
      // map swatch: a forest patch of the V1 map, at 1:1
      const mw = cell.s160.width + cell.s48.width + 30;
      g.drawImage(map, 330, 330, mw / 2, 95, x, sy, mw, 190);
      g.drawImage(cell.s160, x + 10, sy + 180 - cell.s160.height);
      g.drawImage(cell.s48, x + 20 + cell.s160.width, sy + 180 - cell.s48.height);
      g.drawImage(cell.s160, x + mw + 10, sy + 180 - cell.s160.height);
      g.drawImage(cell.s48, x + mw + 20 + cell.s160.width, sy + 180 - cell.s48.height);
      x += Math.max(cell.big.width, mw * 2 + 30) + 30;
    }
  });
  return c.toDataURL('image/png');
}, { ids, light, big, poses: process.env.POSES ? process.env.POSES.split(',') : null });
writeDataURL(out, url);
await close();
