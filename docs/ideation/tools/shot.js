const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:720}});
  for (const f of process.argv.slice(2)) {
    await p.goto('file://' + f, {waitUntil:'load'}); await p.waitForTimeout(150);
    await p.screenshot({path: f.replace('.html','.png')});
  }
  await b.close();
})();
