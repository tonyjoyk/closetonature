// The mockup map's pins, badges, labels, dots and controls as rects, ported
// from kmap(), pin(), dot() and map_ui() in docs/design/tools/final.py and the
// popover cards (KEY, LOC) in final_screens.py. In the real site the caller
// measures these from the DOM; the simulation needs the same numbers.
// Pin rank (audit section 3, BUD-4): the open animal's parks, the selected park,
// then the parks with the most animals in the current filter.
export function layout(view, parks, animals, { selected = null, animal = null, labels = [], flip = [], r = 18, popovers = false, filter = 'All' } = {}) {
  const { W, H } = view, rects = [], pins = [];
  const animalParks = animal ? animals.find((a) => a.name === animal).parks : [];
  const count = (p) => (filter === 'All' ? p.animals : animals.filter((a) => a.group === filter && a.parks.includes(p.key)).length);
  const ranked = [...parks].sort((a, b) => (animalParks.includes(b.key) - animalParks.includes(a.key)) || ((b.key === selected) - (a.key === selected)) || count(b) - count(a) || b.animals - a.animals);
  const placed = [];
  for (const p of ranked) {
    const q = view.project(p.lon, p.lat), x = Math.round(q.x * 10) / 10, y = Math.round(q.y * 10) / 10;
    if (!(x > 0 && x < W && y > 0 && y < H)) continue;
    const cx = x, cy = y - r - 9;
    const ok = placed.every(([a, b]) => Math.hypot(cx - a, cy - b) >= 2 * r + 8);
    if (ok) placed.push([cx, cy]);
    let name = labels.includes(p.key) || p.key === selected ? p.name.split(' ')[0] : null;
    if (p.key === selected) name = p.name;
    const pin = { key: p.key, x, y, cx, cy, r, ok, name, solid: p.key === selected, top: p.top, badge: null, flip: flip.includes(p.key) };
    const add = (kind, x0, y0, w, h) => rects.push({ kind, park: p.key, x: x0, y: y0, w, h });
    if (ok) {
      const rr = animal && animalParks.includes(p.key) ? r + 7 : r;      // dashed ring round the open animal's parks
      add('pin', cx - rr, cy - rr, 2 * rr, 2 * rr);
      add('pin', x - 7, cy + r - 3, 14, y - (cy + r - 3));
      if (!(animal && animalParks.includes(p.key))) {
        pin.badge = p.animals;
        const bw = 14 + 7 * String(p.animals).length;
        pin.badgeRect = [cx + r - 8, cy - r - 6, bw, 20];
        add('badge', ...pin.badgeRect);
      }
      if (name) {
        const w = 14 + name.length * 6.9;
        pin.labelRect = [pin.flip ? cx - r - 8 - w : cx + r + 8, cy - 12, w, 24];
        add('label', ...pin.labelRect);
      }
    } else {
      add('dot', x - 7, y - 7, 14, 14);
      if (name) { const w = 14 + name.length * 6.9; pin.labelRect = [x + 12, y - 12, w, 24]; add('label', ...pin.labelRect); }
    }
    pins.push(pin);
  }
  for (let i = 0; i < 4; i++) rects.push({ kind: 'control', x: W - 54, y: H - 30 - 40 - i * 46, w: 40, h: 40 });
  rects.push({ kind: 'control', x: 14, y: H - 62, w: 86, h: 32 });      // Map key chip
  rects.push({ kind: 'label', x: 14, y: H - 22, w: 216, h: 14 });       // attribution
  if (popovers) {
    rects.push({ kind: 'popover', x: 14, y: H - 76 - 200, w: 304, h: 204 });   // map key card with its 4 px shadow
    rects.push({ kind: 'popover', x: W - 314, y: 14, w: 304, h: 134 });        // location card
  }
  return { rects, pins };
}
