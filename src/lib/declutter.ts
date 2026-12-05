// Crowding on the map (plan 2.5, audit README section 3). Pure: no map and no DOM, so it is tested
// without a browser.
//
// 1. Parks come in rank order (open animal's parks, selected park, most animals in the filter).
// 2. Each park in view gets a full pin unless the pin would overlap a pin already placed, cover the
//    point of another park, or sit under a map control. Then it is a dot. A pin never hides a park,
//    so in a tight cluster the park whose pin covers nothing wins, and zooming in opens the rest.
//    The pin's outer PIN_GRAZE pixels are halo and may graze another park's dot: a 1 px touch on
//    Idukki's dot cost Periyar, the park with the most animals, its pin at 1280 x 720 (review F5).
// 3. Dots never vanish: every park in view is a pin or a dot. Only parks outside the view are hidden.
// 4. Labels go right of the mark, or flip left if the right side would cover a pin, a dot, a label
//    or a control. A label the visitor asked for (select, focus, hover) always shows.
// 5. Towns and place names show only where they cover nothing else.

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Boxes relative to the park's point. The pin's tip is the point (DESIGN.md MAP-2). */
export const PIN_PARTS: readonly Box[] = [
  { x0: -23, y0: -50, x1: 23, y1: -8 }, // round body with its halo
  { x0: -7, y0: -10, x1: 7, y1: 3 }, // pointer
  { x0: 6, y0: -57, x1: 30, y1: -36 }, // count badge
];
/** Pixels at the edge of each pin part (its halo) that may touch another park's dot core (review F5). */
export const PIN_GRAZE = 2;
export const inset = (b: Box, d: number): Box => ({ x0: b.x0 + d, y0: b.y0 + d, x1: b.x1 - d, y1: b.y1 - d });
/** The part of a dot that must stay visible. */
export const DOT_CORE: Box = { x0: -8, y0: -8, x1: 8, y1: 8 };
export const LABEL_HEIGHT = 24;
/** Where a label starts, beside a pin (vertical centre on the photo) or a dot. */
export const PIN_LABEL = { right: 30, left: -26, centreY: -30 };
export const DOT_LABEL = { right: 11, left: -11, centreY: 0 };
/** A place label is centred on its point. */
export const PLACE_HEIGHT = 18;

/** none; pin: show if the park is a pin and there is room; auto: show if there is room; force: always */
export type LabelWant = 'none' | 'pin' | 'auto' | 'force';
export type Side = 'left' | 'right';

export interface DeclutterPark {
  slug: string;
  /** position in the map pane, in CSS pixels */
  x: number;
  y: number;
  /** the park may only be a dot (the open animal is not there) */
  dotOnly?: boolean;
  /** see LabelWant */
  label?: LabelWant;
  /** label width in pixels */
  labelWidth?: number;
}

export interface DeclutterPlace {
  id: string;
  x: number;
  y: number;
  width: number;
}

export interface DeclutterInput {
  /** in rank order, best first */
  parks: readonly DeclutterPark[];
  width: number;
  height: number;
  /** pixels outside the pane in which a park still counts as in view */
  margin?: number;
  /** boxes of map controls and cards; pins and labels keep clear of them */
  obstacles?: readonly Box[];
  /** towns and place names, in priority order */
  places?: readonly DeclutterPlace[];
}

export interface Placement {
  mode: 'pin' | 'dot' | 'hidden';
  label: Side | null;
}

export interface DeclutterResult {
  parks: Record<string, Placement>;
  /** ids of the places that have room */
  places: string[];
}

export const shift = (b: Box, x: number, y: number): Box => ({ x0: b.x0 + x, y0: b.y0 + y, x1: b.x1 + x, y1: b.y1 + y });
export const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const hitsAny = (a: Box, list: readonly Box[]) => list.some((b) => overlaps(a, b));
const area = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** The box a label would take, beside a pin or a dot, on one side. */
export function labelBox(x: number, y: number, mode: 'pin' | 'dot', side: Side, width: number): Box {
  const g = mode === 'pin' ? PIN_LABEL : DOT_LABEL;
  const cy = y + g.centreY;
  const y0 = cy - LABEL_HEIGHT / 2;
  return side === 'right'
    ? { x0: x + g.right, y0, x1: x + g.right + width, y1: y0 + LABEL_HEIGHT }
    : { x0: x + g.left - width, y0, x1: x + g.left, y1: y0 + LABEL_HEIGHT };
}

export function declutter(input: DeclutterInput): DeclutterResult {
  const { parks, width, height, margin = 24, obstacles = [], places = [] } = input;
  const out: Record<string, Placement> = {};
  const inView = (p: DeclutterPark) => p.x >= -margin && p.x <= width + margin && p.y >= -margin && p.y <= height + margin;

  const visible = parks.filter((p) => {
    const ok = inView(p);
    if (!ok) out[p.slug] = { mode: 'hidden', label: null };
    return ok;
  });

  // Pins, in rank order.
  const pinBoxes = new Map<string, Box[]>();
  const cores = new Map(visible.map((p) => [p.slug, shift(DOT_CORE, p.x, p.y)]));
  for (const p of visible) {
    let pin = !p.dotOnly;
    if (pin) {
      const parts = PIN_PARTS.map((b) => shift(b, p.x, p.y));
      const placed = [...pinBoxes.values()].flat();
      const otherCores = visible.filter((q) => q.slug !== p.slug).map((q) => cores.get(q.slug)!);
      pin = !parts.some((b) => hitsAny(b, placed) || hitsAny(inset(b, PIN_GRAZE), otherCores) || hitsAny(b, obstacles));
      if (pin) pinBoxes.set(p.slug, parts);
    }
    out[p.slug] = { mode: pin ? 'pin' : 'dot', label: null };
  }

  // Labels, in rank order.
  const taken: Box[] = [];
  const allPins = [...pinBoxes.entries()];
  for (const p of visible) {
    const want = p.label ?? 'none';
    const mode = out[p.slug].mode as 'pin' | 'dot';
    if (want === 'none' || (want === 'pin' && mode !== 'pin')) continue;
    const w = p.labelWidth ?? 80;
    const blockers = [
      ...allPins.filter(([s]) => s !== p.slug).flatMap(([, b]) => b),
      ...visible.filter((q) => q.slug !== p.slug).map((q) => cores.get(q.slug)!),
      ...taken,
      ...obstacles,
    ];
    const sides: Side[] = ['right', 'left'];
    const boxes = sides.map((s) => labelBox(p.x, p.y, mode, s, w));
    const fits = (b: Box) => b.x0 >= 0 && b.x1 <= width && !hitsAny(b, blockers);
    let side: Side | null = null;
    if (fits(boxes[0])) side = 'right';
    else if (fits(boxes[1])) side = 'left';
    else if (want === 'force') {
      // Least covered side, counting the pane's edge as cover.
      const cost = (b: Box) =>
        blockers.reduce((n, o) => n + area(b, o), 0) + (Math.max(0, -b.x0) + Math.max(0, b.x1 - width)) * LABEL_HEIGHT * 2;
      side = cost(boxes[1]) < cost(boxes[0]) ? 'left' : 'right';
    }
    if (side) {
      out[p.slug].label = side;
      taken.push(boxes[side === 'right' ? 0 : 1]);
    }
  }

  // Places: only where they cover nothing.
  const shown: string[] = [];
  const marks = [...allPins.flatMap(([, b]) => b), ...visible.map((q) => cores.get(q.slug)!)];
  for (const pl of places) {
    const b: Box = { x0: pl.x - pl.width / 2, y0: pl.y - PLACE_HEIGHT / 2, x1: pl.x + pl.width / 2, y1: pl.y + PLACE_HEIGHT / 2 };
    if (b.x0 < 0 || b.x1 > width || b.y0 < 0 || b.y1 > height) continue;
    if (hitsAny(b, marks) || hitsAny(b, taken) || hitsAny(b, obstacles)) continue;
    shown.push(pl.id);
    taken.push(b);
  }

  return { parks: out, places: shown };
}
