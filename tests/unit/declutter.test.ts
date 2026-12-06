// Crowding rule (plan 2.5, audit README section 3). Pure function, no browser.
import { describe, expect, it } from 'vitest';
import { DOT_CORE, PIN_GRAZE, PIN_PARTS, declutter, inset, labelBox, overlaps, shift, type DeclutterPark } from '../../src/lib/declutter';
import { mercatorPx } from '../../src/lib/geo';
import registry from '../../states/registry.json';

// Kerala's own extent, the first view, from the registry (G6b).
const KERALA_VIEW = registry.states.find((s) => s.slug === 'kerala')!.view as [number, number, number, number];

// The 16 demo parks (plan 4.2) with their positions and animal counts on 5 Dec 2026.
const PARKS = [
  { slug: 'parambikulam', lon: 76.7083, lat: 10.3833, count: 28 },
  { slug: 'periyar', lon: 77.18, lat: 9.5775, count: 26 },
  { slug: 'thattekad', lon: 76.71, lat: 10.57, count: 17 },
  { slug: 'wayanad', lon: 76.364, lat: 11.646, count: 16 },
  { slug: 'silent-valley', lon: 76.4667, lat: 11.1333, count: 13 },
  { slug: 'chinnar', lon: 77.175, lat: 10.3, count: 10 },
  { slug: 'aralam', lon: 75.8886, lat: 11.8788, count: 9 },
  { slug: 'vazhachal-athirappilly', lon: 76.6, lat: 10.29, count: 9 },
  { slug: 'kumarakom', lon: 76.43, lat: 9.62, count: 5 },
  { slug: 'eravikulam', lon: 77.083, lat: 10.2, count: 4 },
  { slug: 'mangalavanam', lon: 76.2728, lat: 9.9889, count: 3 },
  { slug: 'kadalundi', lon: 75.829, lat: 11.131, count: 2 },
  { slug: 'peechi', lon: 76.446, lat: 10.481, count: 2 },
  { slug: 'chulannur', lon: 76.4722, lat: 10.7144, count: 1 },
  { slug: 'neyyar', lon: 77.21, lat: 8.55, count: 0 },
  { slug: 'shendurney', lon: 77.15, lat: 8.812, count: 0 },
];

/** Positions as MapLibre places them after fitting Kerala into a pane (padding 14 px). */
function defaultView(width = 640, height = 668, pad = 14): DeclutterPark[] {
  const [w, s, e, n] = KERALA_VIEW;
  const a0 = mercatorPx({ lon: w, lat: n }, 0);
  const b0 = mercatorPx({ lon: e, lat: s }, 0);
  const zoom = Math.min(Math.log2((width - 2 * pad) / (b0.x - a0.x)), Math.log2((height - 2 * pad) / (b0.y - a0.y)));
  const a = mercatorPx({ lon: w, lat: n }, zoom);
  const b = mercatorPx({ lon: e, lat: s }, zoom);
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  return PARKS.map((p) => {
    const q = mercatorPx(p, zoom);
    return { slug: p.slug, x: q.x - cx + width / 2, y: q.y - cy + height / 2 };
  });
}

const count = (r: ReturnType<typeof declutter>, mode: string) => Object.values(r.parks).filter((p) => p.mode === mode).length;

describe('declutter', () => {
  it('shows about 9 pins and 7 dots for the 16 parks at the default view', () => {
    const r = declutter({ parks: defaultView(), width: 640, height: 668 });
    expect(count(r, 'hidden')).toBe(0);
    expect(count(r, 'pin') + count(r, 'dot')).toBe(16);
    expect(count(r, 'pin')).toBeGreaterThanOrEqual(8);
    expect(count(r, 'pin')).toBeLessThanOrEqual(10);
  });

  it('places pins in rank order: of two parks whose pins would touch, the higher-ranked one wins', () => {
    const parks = [
      { slug: 'a', x: 100, y: 100 },
      { slug: 'b', x: 140, y: 110 },
    ];
    expect(declutter({ parks, width: 400, height: 400 }).parks.a.mode).toBe('pin');
    expect(declutter({ parks, width: 400, height: 400 }).parks.b.mode).toBe('dot');
    const rev = declutter({ parks: [...parks].reverse(), width: 400, height: 400 });
    expect(rev.parks.b.mode).toBe('pin');
    expect(rev.parks.a.mode).toBe('dot');
  });

  it('turns the lower-ranked of two overlapping parks into a dot', () => {
    const r = declutter({
      parks: [
        { slug: 'a', x: 100, y: 100 },
        { slug: 'b', x: 120, y: 100 },
      ],
      width: 400,
      height: 400,
    });
    expect(r.parks.a.mode).toBe('pin');
    expect(r.parks.b.mode).toBe('dot');
  });

  it('never lets a pin cover another park', () => {
    const parks = defaultView();
    const r = declutter({ parks, width: 640, height: 668 });
    for (const p of parks) {
      if (r.parks[p.slug].mode !== 'pin') continue;
      const parts = PIN_PARTS.map((b) => shift(b, p.x, p.y));
      for (const q of parks) {
        if (q.slug === p.slug) continue;
        const core = shift(DOT_CORE, q.x, q.y);
        // A pin's halo (its outer PIN_GRAZE px) may graze a dot; the pin itself never covers it (review F5).
        expect(parts.some((b) => overlaps(inset(b, PIN_GRAZE), core)), `${p.slug} covers ${q.slug}`).toBe(false);
      }
    }
  });

  it('gives Periyar its pin when its halo grazes Idukki\'s dot by 1 px, as at 1280 x 720 on 5 Dec 2026 (review F5)', () => {
    // Positions read from the map pane at the first view, in rank order (most animals first).
    const parks: DeclutterPark[] = [
      { slug: 'periyar', x: 464.6, y: 472.2 },
      { slug: 'idukki', x: 434.8, y: 443.4 },
    ];
    // The pin's body reaches 1 px into Idukki's dot core: the old rule turned Periyar into a dot.
    const body = shift(PIN_PARTS[0], parks[0].x, parks[0].y);
    expect(overlaps(body, shift(DOT_CORE, parks[1].x, parks[1].y))).toBe(true);
    const r = declutter({ parks, width: 640, height: 668 });
    expect(r.parks.periyar.mode).toBe('pin');
    expect(r.parks.idukki.mode).toBe('dot');
    // A real cover still makes a dot: move Idukki 6 px further under the pin.
    const covered = declutter({ parks: [parks[0], { slug: 'idukki', x: 440.8, y: 443.4 }], width: 640, height: 668 });
    expect(covered.parks.periyar.mode).toBe('dot');
  });

  it('keeps pins apart from each other', () => {
    const parks = defaultView();
    const r = declutter({ parks, width: 640, height: 668 });
    const pins = parks.filter((p) => r.parks[p.slug].mode === 'pin');
    for (const p of pins)
      for (const q of pins) {
        if (p === q) continue;
        const a = PIN_PARTS.map((b) => shift(b, p.x, p.y));
        const b = PIN_PARTS.map((x) => shift(x, q.x, q.y));
        expect(a.some((x) => b.some((y) => overlaps(x, y))), `${p.slug} and ${q.slug}`).toBe(false);
      }
  });

  it('keeps dots when zoomed out: dots never vanish, only parks outside the view are hidden', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ slug: `p${i}`, x: 200 + (i % 5) * 3, y: 200 + i * 2 }));
    const r = declutter({ parks: [...many, { slug: 'far', x: 2000, y: 200 }], width: 400, height: 400 });
    expect(count(r, 'pin') + count(r, 'dot')).toBe(30);
    expect(count(r, 'dot')).toBeGreaterThanOrEqual(29);
    expect(r.parks.far.mode).toBe('hidden');
  });

  it('turns more dots into pins as the map zooms in', () => {
    const at = (scale: number) =>
      declutter({
        parks: defaultView().map((p) => ({ ...p, x: 320 + (p.x - 320) * scale, y: 334 + (p.y - 334) * scale })),
        width: 640,
        height: 668,
        margin: 5000,
      });
    expect(count(at(4), 'pin')).toBeGreaterThan(count(at(1), 'pin'));
  });

  it('makes a park a dot when it may only be a dot, or when a control covers its pin', () => {
    const r = declutter({
      parks: [
        { slug: 'a', x: 100, y: 100, dotOnly: true },
        { slug: 'b', x: 300, y: 300 },
      ],
      width: 400,
      height: 400,
      obstacles: [{ x0: 280, y0: 240, x1: 340, y1: 280 }],
    });
    expect(r.parks.a.mode).toBe('dot');
    expect(r.parks.b.mode).toBe('dot');
  });

  it('puts a label on the right, and flips it left when the right would cover a pin', () => {
    const lone = declutter({ parks: [{ slug: 'a', x: 100, y: 100, label: 'auto', labelWidth: 80 }], width: 400, height: 400 });
    expect(lone.parks.a.label).toBe('right');

    const r = declutter({
      parks: [
        { slug: 'b', x: 270, y: 100 },
        { slug: 'a', x: 200, y: 100, label: 'auto', labelWidth: 80 },
      ],
      width: 400,
      height: 400,
    });
    expect(r.parks.b.mode).toBe('pin');
    expect(r.parks.a.label).toBe('left');
    const box = labelBox(200, 100, 'pin', 'left', 80);
    expect(PIN_PARTS.map((b) => shift(b, 270, 100)).some((b) => overlaps(b, box))).toBe(false);
  });

  it('flips left at the right edge of the pane', () => {
    const r = declutter({ parks: [{ slug: 'a', x: 380, y: 100, label: 'auto', labelWidth: 80 }], width: 400, height: 400 });
    expect(r.parks.a.label).toBe('left');
  });

  it('drops an auto label with no room, but always shows a forced one', () => {
    const parks = (want: 'auto' | 'force'): DeclutterPark[] => [
      { slug: 'l', x: 40, y: 100 },
      { slug: 'r', x: 160, y: 100 },
      { slug: 'a', x: 100, y: 130, label: want, labelWidth: 90 },
    ];
    expect(declutter({ parks: parks('auto'), width: 220, height: 400 }).parks.a.label).toBeNull();
    expect(declutter({ parks: parks('force'), width: 220, height: 400 }).parks.a.label).not.toBeNull();
  });

  it('shows a town name only where it covers nothing', () => {
    const r = declutter({
      parks: [{ slug: 'a', x: 100, y: 100 }],
      width: 400,
      height: 400,
      places: [
        { id: 'under-pin', x: 100, y: 75, width: 60 },
        { id: 'clear', x: 300, y: 300, width: 60 },
        { id: 'off-edge', x: 395, y: 50, width: 60 },
      ],
    });
    expect(r.places).toEqual(['clear']);
  });
});
