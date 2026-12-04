// Usage: NODE_PATH=$(npm root -g) node shot.js /abs/path/a.html ...  -> PNGs in ../concepts/previews/
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:720}});
  const out = path.join(__dirname, '..', 'concepts', 'previews');
  for (const f of process.argv.slice(2)) {
    await p.goto('file://' + f, {waitUntil:'networkidle'}); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    await p.screenshot({path: path.join(out, path.basename(f).replace('.html','.png'))});
  }
  await b.close();
})();
