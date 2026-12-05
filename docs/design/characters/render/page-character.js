// Builds the character review page (2560 x 1440) in the DOM for a screenshot.
const CH = window.CH;
const PRIMARY = { elephant: 'walk', tahr: 'walk', macaque: 'walk', hornbill: 'stand', squirrel: 'walk', gaur: 'walk', peafowl: 'walk', purplefrog: 'sit', thavala: 'sit', kaaka: 'binoculars', aana: 'walk' };
const PLACE = {
  elephant: 'Periyar, Wayanad, Parambikulam', tahr: 'Eravikulam', macaque: 'Silent Valley, Parambikulam', hornbill: 'Thattekad, Athirappilly',
  squirrel: 'Thattekad, Periyar, Wayanad', gaur: 'Periyar, Parambikulam', peafowl: 'Chulannur, Chinnar, Peechi', purplefrog: 'Periyar (monsoon only)',
};
const IDLE = {
  elephant: 'Idle: ear fan and trunk swing', tahr: 'Idle: looks up the slope', macaque: 'Idle: sits and grooms', hornbill: 'Idle: casque turn; glides',
  squirrel: 'Idle: tail flick', gaur: 'Idle: head toss', peafowl: 'Idle: head bob, a rare tail fan', purplefrog: 'Idle: breathing throat, a hop',
  thavala: 'Sitting, hopping, sleeping, peeking', kaaka: 'Binoculars, a note, a head tilt', aana: 'Walking, peeking, holding a sign',
};

function url(c) { return c.toDataURL('image/png'); }

// A swatch (map or paper) holding the 160 and the 48 versions on a shared ground line.
function swatch(spec, s, kind, light) {
  const big = CH.fitSprite(spec, s, 160, light, 1.55), small = CH.fitSprite(spec, s, 48, light, 1.55);
  const pad = 14;
  const w = Math.max(big.width + small.width + pad * 3 - 14, 200), h = 178;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (kind === 'map') CH.mapSwatch(g, 0, 0, w, h, light, 0.12);
  else { g.fillStyle = '#F6F4EE'; g.beginPath(); g.roundRect(0, 0, w, h, 6); g.fill(); }
  const gy = h - 10;
  CH.place(g, big, pad + big.originX - 4, gy);
  CH.place(g, small, w - pad - small.width + small.originX + 4, gy);
  return c;
}

export async function build() {
  await CH.loadMap();
  const root = document.getElementById('root');
  root.innerHTML = '';
  const css = document.createElement('style');
  css.textContent = `
  body{margin:0;background:#F6F4EE;color:#1E2B2F;font-family:'Instrument Sans',sans-serif;}
  .page{width:2560px;height:1440px;box-sizing:border-box;padding:30px 48px 0 48px;position:relative;overflow:hidden}
  header{display:flex;align-items:baseline;gap:28px;height:58px;white-space:nowrap}
  .kicker{font:600 15px 'Instrument Sans';letter-spacing:.12em;text-transform:uppercase;color:#5B6568}
  h1{font:500 40px/1 'Fraunces';margin:0;letter-spacing:-.01em}
  .sub{font:400 18px 'Instrument Sans';color:#5B6568}
  .group{display:flex;align-items:baseline;gap:16px;margin:4px 0 8px;border-top:1px solid #CFC9BB;padding-top:7px}
  .group h2{font:500 24px 'Fraunces';margin:0}
  .group span{font:400 15px 'Instrument Sans';color:#5B6568}
  .grid{display:grid;grid-template-columns:1fr 1fr;column-gap:40px;row-gap:8px}
  .card{display:flex;align-items:flex-end;gap:10px;height:190px}
  .meta{width:162px;flex:none;align-self:stretch;display:flex;flex-direction:column;justify-content:center;gap:5px}
  .name{font:500 23px/1.1 'Fraunces'}
  .ml{font:400 17px 'Noto Sans Malayalam';color:#1E2B2F}
  .mean{font:400 14px 'Instrument Sans';color:#5B6568}
  .where{font:400 13.5px/1.35 'Instrument Sans';color:#5B6568}
  .idle{font:500 13px/1.3 'Instrument Sans';color:#2C6683}
  .hero{flex:none;width:262px;height:190px;display:flex;align-items:flex-end;justify-content:center;background:#FFFFFF;border-radius:8px;position:relative}
  .hero img{display:block}
  .sw{flex:none;position:relative}
  .sw img{display:block;border-radius:6px}
  .tag{position:absolute;left:8px;top:6px;font:500 11.5px 'Instrument Sans';letter-spacing:.04em;color:#1E2B2F;background:rgba(246,244,238,.85);padding:2px 6px;border-radius:4px}
  .legend{font:400 14.5px/1.45 'Instrument Sans';color:#1E2B2F;align-self:stretch;padding:12px 4px 0;columns:2;column-gap:36px}
  .legend b{font-weight:600}
  .foot{position:absolute;left:48px;right:48px;bottom:14px;font:400 13px 'Instrument Sans';color:#5B6568;display:flex;justify-content:space-between}
  `;
  root.appendChild(css);
  const page = document.createElement('div'); page.className = 'page'; root.appendChild(page);
  page.innerHTML = `<header><div class="kicker">Close to Nature · Characters v2</div><h1>Eleven characters, drawn the Walking for Nothing way</h1><div class="sub">Code-drawn and animated. Day light. Large, then at UI size (160 px) and map size (48 px), on the V1 map and on paper.</div></header>`;

  const card = (spec) => {
    const pose = PRIMARY[spec.id];
    const s = CH.poseState(spec.id, pose);
    const hero = CH.fitSprite(spec, s, 176, 'day', 250 / 176);
    const el = document.createElement('div'); el.className = 'card';
    const ml = spec.ml ? `<div class="ml">${spec.ml}</div><div class="mean">Malayalam for ${spec.meaning}</div>` : '';
    const where = PLACE[spec.id] ? `<div class="where">${PLACE[spec.id]}</div>` : `<div class="where">${spec.blurb}</div>`;
    el.innerHTML = `<div class="meta"><div class="name">${spec.name}</div>${ml}${where}<div class="idle">${IDLE[spec.id]}</div></div>`;
    const h = document.createElement('div'); h.className = 'hero';
    const hi = new Image(); hi.src = url(hero); hi.style.marginBottom = '6px'; h.appendChild(hi); const ht = document.createElement('div'); ht.className = 'tag'; ht.textContent = 'Large'; h.appendChild(ht); el.appendChild(h);
    for (const kind of ['map', 'paper']) {
      const w = document.createElement('div'); w.className = 'sw';
      const im = new Image(); im.src = url(swatch(spec, s, kind, 'day'));
      w.appendChild(im);
      const t = document.createElement('div'); t.className = 'tag'; t.textContent = kind === 'map' ? 'On the V1 map · 160 and 48 px' : 'On paper #F6F4EE · 160 and 48 px';
      w.appendChild(t); el.appendChild(w);
    }
    return el;
  };
  const g1 = document.createElement('div'); g1.className = 'group';
  g1.innerHTML = '<h2>Roamers</h2><span>Eight signature species that walk the map near the parks where they really live</span>';
  page.appendChild(g1);
  const grid1 = document.createElement('div'); grid1.className = 'grid'; page.appendChild(grid1);
  for (const spec of CH.ROAMERS) grid1.appendChild(card(spec));
  const g2 = document.createElement('div'); g2.className = 'group'; g2.style.marginTop = '10px';
  g2.innerHTML = '<h2>Guides</h2><span>Three friends for the map key, empty states, loading and the logo. Redrawn.</span>';
  page.appendChild(g2);
  const grid2 = document.createElement('div'); grid2.className = 'grid'; page.appendChild(grid2);
  for (const spec of CH.GUIDES) grid2.appendChild(card(spec));
  const leg = document.createElement('div'); leg.className = 'card';
  leg.innerHTML = `<div class="legend"><b>How they are drawn.</b> Layered filled shapes, no outlines. Far legs in a shade tone (base × 0.75), the back half shaded, a thin rim light, colours tinted by the scene light, a soft contact shadow, a fine grain.<br><b>How they move.</b> The gait advances with distance walked, and planted feet are pinned to the ground (tested: under 1 px a frame). Tails, ears, trunks and crests follow on springs. Each blinks and has one signature idle.<br><b>Sizes.</b> Heights are the character itself. Very wide poses (the purple frog) fit a box 1.7 × as wide as tall.<br><b>Also rendered:</b> walk filmstrips, guide poses, day and dusk, transparent sprites at 48, 96 and 160 px, GIF loops. Source: docs/design/characters/engine (ES modules, Canvas 2D).</div>`;
  grid2.appendChild(leg);
  await Promise.all([...page.querySelectorAll('img')].map((i) => i.decode()));
  await document.fonts.ready;
}
window.buildCharacterPage = build;
