// The roam runtime (T13): one overlay canvas, the frame loop, the context for the roam world, and the
// adapter between the roam world (where each animal is) and the character engine (how it is drawn).
// No Preact in here. RoamLayer.tsx owns the buttons and feeds the store's state in through setInputs().
//
// Rules: character study README (ROAM, BUD, CTX, INT, PERF, ACC), ADR "Integration with the MapLibre
// map" and "Reduced motion and Pause", build plan 2.6. How each rule is met: README.md in this folder.
import type { Map as MapLibreMap } from 'maplibre-gl';
import type { IndexAnimal, IndexPark } from '../../lib/types';
import type { Group } from '../../lib/url';
import type { MapHandle } from '../../state/map';
import { createCharacter, type Character, type CharacterInput } from '../../vendor/characters/engine/index.js';
import { createRoamWorld, decodeMasks, type RoamContext, type RoamPark, type RoamRect, type RoamWorld, type Roamer } from '../../vendor/characters/roam/roam.js';
import masksUrl from '../../vendor/characters/roam/masks.json?url';
import { linkedParks, speciesByPark } from './links';
import { ROAMERS, SPECIAL_LEAD, WORLD_SPECIES, clearanceBox, inSeason, type Box, type RoamerDef } from './species';

// ---------------------------------------------------------------- tuning
/**
 * Gap between a roamer's whole drawn box and every pin, dot, label, control and card (BUD-7), at every
 * zoom. The character study asks for 24 px around a 48 by 40 px box; the drawings are up to 96 by 55 px,
 * so 12 px around the true box keeps an animal at least as far from a pin as that rule did.
 * 12 px is also the coordinator's default for state zoom (roam README, 5 Dec 2026).
 */
const UI_GAP = 12;
/**
 * Share of a home ring an animal must be able to stand on (the roam world's own value is 0.15).
 * At the state view the pins leave two small clear patches of land, at the north tip and in the south.
 * 0.08 lets a ring use the southern one, so one animal still shows while the location card covers the north.
 */
const MIN_WALKABLE = 0.08;
/** How far a home ring's centre may be from its park, as the roam world's anchorMax (px at state zoom;
 * it grows with the ring). Park zoom is tighter than the roam world's own 80: an animal that cannot
 * stand within about 110 px of its park does not show there, so each one reads as "lives at the park
 * beside it" (ROAM-3, NEV-6). */
const ANCHOR_STATE = 80;
const ANCHOR_PARK = 44;
/** The part of a dot that can be seen, in px: a 10 px mark with a 2.5 px halo, or the faded mark with its outline. */
const DOT_MARK = 16;
const DOT_MARK_FADED = 20;
/** Normal and reduced frame gaps in ms (PERF-2: at most 30 frames a second; ADR: 15 when frames are slow). */
const FRAME_MS = 1000 / 30;
const SLOW_FRAME_MS = 1000 / 15;
/** ADR "Frame budget": a median above this for 3 s drops the rate, then stops the motion. */
const SLOW_MEDIAN_MS = 8;
/** The context (parks, boxes of the UI) is read again this often while animals move. */
const CONTEXT_MS = 1000;
/** With no pointer or key input for this long, the animals settle and the loop stops (ADR "Battery"). */
const REST_AFTER_MS = 120_000;
/** A clip that is cut short (Pause, hover) fades out over this long (NEV-8). */
const EASE_S = 0.8;
/** The peafowl's fan: this long between two fans of one bird, and before its first (specialRule in peafowl.json). */
const FAN_GAP_S: [number, number] = [180, 420];
/** A hornbill flies a wander leg of at least this many px, if the air above the path is clear. */
const GLIDE_MIN_PX = 32;
/** Room kept between a signature clip or a glide and the UI. */
const POSE_GAP = 6;
/** Shares of a flight, as in hornbill.json: the climb ends at RISE, the level part at LEVEL_END. */
const RISE = 0.32;
const LEVEL_END = 0.7;
/** A pause longer than any the roam world plans (its longest is 7 s). */
const LONG_PAUSE_S = 7.5;
const FRAME_LOG = 300;

// ---------------------------------------------------------------- types
export interface RoamInputs {
  parks: readonly IndexPark[];
  animals: readonly IndexAnimal[];
  /** park slugs in pin rank order (BUD-4) */
  rank: readonly string[];
  group: Group;
  openAnimal: string | null;
  focusAnimal: string | null;
  selectedPark: string | null;
  /** animals per park in the current filter; a park with none has a faded pin */
  counts: ReadonlyMap<string, number>;
  paused: boolean;
  /** 1 to 12, or null for today's month */
  month: number | null;
}

/** What RoamLayer needs to render one roamer's button. */
export interface ProxyInfo {
  id: string;
  slug: string;
  animal: string;
  park: string;
  parkName: string;
  w: number;
  h: number;
}

interface Actor {
  def: RoamerDef;
  char: Character;
  scale: number;
  lastDistance: number;
  lastOpacity: number;
  prevState: string;
  /** the signature clip: not now, waiting for the animal to stand, or playing */
  special: 'no' | 'wait' | 'play';
  specialIdle: number;
  glide: { p: number; seconds: number; landing: boolean; back: boolean } | null;
  /** a wander leg that will be flown once the bird faces the right way */
  glideWait: boolean;
  seen: number;
  /** where the button was last put */
  px: number;
  py: number;
}

export interface RoamDebug {
  stats(): {
    frames: number;
    running: boolean;
    still: boolean;
    frameGapMs: number;
    medianMs: number;
    frameMs: number[];
    frameAt: number[];
    seed: number;
    band: string;
    gap: number;
    box: { w: number; h: number; down: number };
    month: number;
    loaded: string[];
    fans: number;
    glides: number;
    specials: number;
    skips: { kind: number; wait: number; time: number; room: number };
  };
  roamers(): {
    id: string;
    slug: string;
    park: string;
    lon: number;
    lat: number;
    x: number;
    y: number;
    state: string;
    opacity: number;
    speed: number;
    pose: 'base' | 'special' | 'glide';
    box: { x: number; y: number; w: number; h: number };
  }[];
  uiRects(): RoamRect[];
  context(): { bounds: number[]; zoom: number; w: number; h: number; parks: RoamPark[]; anchors: { park: string; x: number; y: number; r: number }[] };
  bench(count: number, frames?: number): { medianMs: number; p95Ms: number; count: number; frames: number; species: string[] };
  fanDueNow(): void;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const median = (a: number[]) => {
  if (a.length === 0) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};

export class RoamRuntime {
  private readonly map: MapLibreMap;
  private readonly handle: MapHandle;
  private readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D;
  private readonly onList: (list: ProxyInfo[]) => void;
  private readonly box = clearanceBox();
  private readonly seed = Math.floor(Math.random() * 0xffff) + 1;
  private rand: () => number;

  private world: RoamWorld | null = null;
  private inputs: RoamInputs | null = null;
  private ctx: RoamContext;
  private actors = new Map<string, Actor>();
  private proxies = new Map<string, HTMLElement>();
  private data = new Map<string, unknown>(); // species file by slug
  private asked = new Set<string>();
  private pending = 0;
  private order: Map<string, string[]> | null = null;
  private orderFor: unknown = null;

  private W = 0;
  private H = 0;
  private dpr = 1;
  private viewKey = '';
  private mapMoving = false;
  private parksDirty = true;
  private rectsKey = '';
  private contextAt = -Infinity;
  private focusId: string | null = null;
  private hoverId: string | null = null;

  private raf = 0;
  private lastTick = 0;
  private frameGap = FRAME_MS;
  private wakeUntil = 0;
  private settled = false;
  private resting = false;
  private tooSlow = false;
  private lastInput = performance.now();
  private slowSince = 0;
  private destroyed = false;
  private listKey = '';
  private frameNo = 0;
  private activeSeconds = 0;

  private frames = 0;
  private frameMs: number[] = [];
  private frameAt: number[] = [];
  private counts = { fans: 0, glides: 0, specials: 0 };
  /** why a signature clip did not start: not this idle's kind, not due yet, too short an idle, no room */
  private skips = { kind: 0, wait: 0, time: 0, room: 0 };
  private fanDue = new Map<string, number>(); // park|slug -> active seconds when the next fan may start
  private fanBy: string | null = null;

  private scratch: HTMLCanvasElement | null = null;
  private sg: CanvasRenderingContext2D | null = null;
  private readonly cleanup: (() => void)[] = [];

  constructor(handle: MapHandle, onList: (list: ProxyInfo[]) => void) {
    this.handle = handle;
    this.map = handle.map;
    this.onList = onList;
    let s = this.seed;
    this.rand = () => {
      // small deterministic generator for the adapter's own choices
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'roam-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    handle.roamLayer.appendChild(this.canvas);
    const g = this.canvas.getContext('2d');
    if (!g) throw new Error('no 2D canvas');
    this.g = g;

    const map = this.map;
    this.ctx = {
      zoom: map.getZoom() + 1,
      bounds: [0, 0, 0, 0],
      project: (lon, lat) => map.project([lon, lat]),
      unproject: (x, y) => {
        const l = map.unproject([x, y]);
        return { lon: l.lng, lat: l.lat };
      },
      parksInView: [],
      openAnimal: null,
      focusedTile: null,
      uiRects: [],
      paused: false,
      reducedMotion: false,
      moving: false,
      hidden: false,
      focusId: null,
    };

    // ---- size
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(handle.roamLayer);
    this.cleanup.push(() => ro.disconnect());
    this.resize();

    // ---- the map: freeze while it moves, draw with its own frames so roamers stay fixed to it (CTX-2)
    const onMoveStart = () => {
      this.mapMoving = true;
      this.wake();
    };
    const onMoveEnd = () => {
      this.mapMoving = false;
      this.contextAt = -Infinity;
      this.wake();
    };
    const onRender = () => {
      if (!this.world || this.destroyed) return;
      if (!this.mapMoving && !this.viewChanged()) return;
      const now = performance.now();
      this.frame(Math.min((now - this.lastTick) / 1000, 0.1), now);
      this.lastTick = now;
    };
    map.on('movestart', onMoveStart);
    map.on('moveend', onMoveEnd);
    map.on('render', onRender);
    this.cleanup.push(() => {
      map.off('movestart', onMoveStart);
      map.off('moveend', onMoveEnd);
      map.off('render', onRender);
    });

    // ---- hidden tab: the loop stops; on return nothing jumps (CTX-3)
    const onVisible = () => {
      if (!document.hidden) {
        this.lastTick = performance.now();
        this.wake();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    this.cleanup.push(() => document.removeEventListener('visibilitychange', onVisible));

    // ---- rest after two minutes without input
    const onInput = () => {
      this.lastInput = performance.now();
      if (this.resting) {
        this.resting = false;
        this.wake();
      }
    };
    for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const) {
      window.addEventListener(type, onInput, { passive: true });
      this.cleanup.push(() => window.removeEventListener(type, onInput));
    }

    // ---- while the animals stand still, look once a second for a label or card that has moved onto one
    const watch = window.setInterval(() => {
      if (this.raf || !this.world || document.hidden) return;
      if (this.readRects()) this.wake();
    }, CONTEXT_MS);
    this.cleanup.push(() => window.clearInterval(watch));

    void this.start();
  }

  // ---------------------------------------------------------------- public
  setInputs(inputs: RoamInputs): void {
    const prev = this.inputs;
    this.inputs = inputs;
    if (
      !prev ||
      prev.parks !== inputs.parks ||
      prev.animals !== inputs.animals ||
      prev.rank !== inputs.rank ||
      prev.group !== inputs.group ||
      prev.openAnimal !== inputs.openAnimal ||
      prev.focusAnimal !== inputs.focusAnimal ||
      prev.selectedPark !== inputs.selectedPark ||
      prev.counts !== inputs.counts ||
      prev.month !== inputs.month
    ) {
      this.parksDirty = true;
      this.contextAt = -Infinity;
    }
    if (!prev || prev.paused !== inputs.paused || this.parksDirty) this.wake();
  }

  /** The roamer under keyboard focus and the one under the pointer. Either one stops for you (INT-3). */
  setHot(focusId: string | null, hoverId: string | null): void {
    if (focusId === this.focusId && hoverId === this.hoverId) return;
    this.focusId = focusId;
    this.hoverId = hoverId;
    this.wake();
  }

  setProxy(id: string, el: HTMLElement | null): void {
    if (el) {
      this.proxies.set(id, el);
      const a = this.actors.get(id);
      if (a) a.px = a.py = NaN;
      this.wake(200);
    } else this.proxies.delete(id);
  }

  destroy(): void {
    this.destroyed = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const fn of this.cleanup) fn();
    this.canvas.remove();
    const w = window as { __ctnRoam?: RoamDebug };
    if (w.__ctnRoam === this.debug) delete w.__ctnRoam;
  }

  // ---------------------------------------------------------------- start
  private async start(): Promise<void> {
    const res = await fetch(masksUrl);
    if (!res.ok) throw new Error(`masks: ${res.status}`);
    const masks = decodeMasks(await res.json());
    if (this.destroyed) return;
    this.world = createRoamWorld({
      masks,
      seed: this.seed,
      species: WORLD_SPECIES,
      // The roam world's own 64 px between two roamers was set for 48 px boxes. The drawings are up to
      // 96 px long, so two animals keep a whole box apart and never stand on each other (BUD-6). A home
      // ring is 140 px across at park zoom: with that spacing it holds one animal that can still walk,
      // so each park shows one at a time (BUD-2 allows up to 3) and the rotation brings the others.
      config: {
        boxW: this.box.w,
        boxH: this.box.h,
        clearance: 'box',
        uiGap: UI_GAP,
        spacing: Math.max(64, this.box.w),
        perParkPark: 1,
        minWalkable: MIN_WALKABLE,
      },
    });
    (window as { __ctnRoam?: RoamDebug }).__ctnRoam = this.debug;
    this.lastTick = performance.now();
    this.wake();
  }

  private resize(): void {
    const el = this.handle.roamLayer;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === this.W && h === this.H && dpr === this.dpr) return;
    this.W = w;
    this.H = h;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.viewKey = '';
    this.wake();
  }

  // ---------------------------------------------------------------- loop
  private still(): boolean {
    return !!this.inputs?.paused || this.resting || this.tooSlow;
  }

  /** Run the loop for at least this long, then until every animal has come to rest. */
  private wake(ms = 1800): void {
    const now = performance.now();
    this.wakeUntil = Math.max(this.wakeUntil, now + ms);
    this.settled = false;
    if (!this.raf && !this.destroyed && this.world && !document.hidden) {
      this.lastTick = Math.max(this.lastTick, now - this.frameGap);
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  private readonly tick = (now: number): void => {
    this.raf = 0;
    if (this.destroyed || !this.world || document.hidden) return;
    if (!this.resting && now - this.lastInput > REST_AFTER_MS) {
      this.resting = true;
      this.wakeUntil = Math.max(this.wakeUntil, now + 1800);
      this.settled = false;
    }
    const gap = now - this.lastTick;
    if (gap >= this.frameGap - 1.5) {
      if (this.mapMoving) {
        // the map's own render event draws while it moves
      } else {
        this.lastTick = now;
        this.frame(Math.min(gap / 1000, 0.1), now);
      }
    }
    // Moving animals need every frame. Standing animals need frames only until they have settled.
    if (!this.still() || now < this.wakeUntil || !this.settled || this.mapMoving) this.raf = requestAnimationFrame(this.tick);
  };

  private viewChanged(): boolean {
    const c = this.map.getCenter();
    const key = `${c.lng.toFixed(6)},${c.lat.toFixed(6)},${this.map.getZoom().toFixed(4)},${this.W},${this.H}`;
    if (key === this.viewKey) return false;
    this.viewKey = key;
    const b = this.map.getBounds();
    this.ctx.bounds = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
    this.ctx.zoom = this.map.getZoom() + 1;
    return true;
  }

  private frame(dt: number, now: number): void {
    const world = this.world;
    const inputs = this.inputs;
    if (!world || !inputs || this.W < 2 || this.H < 2) return;
    const t0 = performance.now();
    const still = this.still();

    this.viewChanged();
    if (!this.mapMoving && (this.parksDirty || now - this.contextAt >= CONTEXT_MS)) this.readContext(now);
    const ctx = this.ctx;
    ctx.moving = this.mapMoving;
    ctx.paused = still;
    ctx.focusId = this.focusId ?? this.hoverId;
    ctx.openAnimal = inputs.openAnimal;
    ctx.month = inputs.month ?? new Date().getMonth() + 1;
    // Park zoom keeps a home ring nearer its park than the roam world's own limit (see ANCHOR_PARK).
    const t = clamp((ctx.zoom - world.config.zoomState) / (world.config.zoomPark - world.config.zoomState), 0, 1);
    world.config.anchorMax = t >= 0.5 ? ANCHOR_PARK : ANCHOR_STATE;

    const list = world.step(dt, ctx);
    if (!world.frozen && !still) this.activeSeconds += dt;
    this.act(list, dt, still, world.frozen);
    this.draw(list);
    this.place(list);

    this.frames++;
    this.frameNo++;
    const cost = performance.now() - t0;
    this.frameMs.push(cost);
    this.frameAt.push(now);
    if (this.frameMs.length > FRAME_LOG) {
      this.frameMs.shift();
      this.frameAt.shift();
    }
    this.watchCost(now);
  }

  /** ADR "Frame budget": slow frames for 3 s halve the rate; if they stay slow, the animals stand still. */
  private watchCost(now: number): void {
    if (this.frameMs.length < 45 || this.tooSlow) return;
    const recent = median(this.frameMs.slice(-45));
    if (recent <= SLOW_MEDIAN_MS) {
      this.slowSince = 0;
      return;
    }
    if (!this.slowSince) this.slowSince = now;
    else if (now - this.slowSince > 3000) {
      this.slowSince = 0;
      if (this.frameGap === FRAME_MS) this.frameGap = SLOW_FRAME_MS;
      else this.tooSlow = true;
    }
  }

  // ---------------------------------------------------------------- context
  /** Boxes of every pin, dot, label, control and card, in map pixels. True if they changed. */
  private readRects(): boolean {
    const root = this.map.getContainer();
    const o = root.getBoundingClientRect();
    const down = this.box.down;
    const rects: RoamRect[] = [];
    let key = '';
    const add = (r: DOMRect) => {
      if (r.width <= 0 || r.height <= 0) return;
      const x = Math.round((r.left - o.left) * 2) / 2;
      const y = Math.round((r.top - o.top) * 2) / 2;
      const w = Math.round(r.width * 2) / 2;
      const h = Math.round(r.height * 2) / 2;
      if (x > this.W || y > this.H || x + w < 0 || y + h < 0) return;
      // The contact shadow lies a little below the feet: move each box's top edge up by that much.
      rects.push({ x, y: y - down, w, h: h + down });
      key += `${x},${y},${w},${h};`;
    };
    // A dot is a 32 px button around a small mark. Only the mark can be seen, so only the mark (with its
    // halo) is kept clear; with the gap on top, a roamer still never reaches the button. A dot that is
    // chosen, ringed or in focus is drawn larger and keeps its whole button.
    const marks = new Map<string, number>();
    const sig = (r: DOMRect) => `${r.left},${r.top},${r.width},${r.height}`;
    for (const el of root.querySelectorAll<HTMLElement>('.ui-dot')) {
      const plain = !el.dataset.ring && !el.dataset.focus && !el.matches(':focus-visible');
      const size = !plain ? 0 : el.dataset.state === 'normal' ? DOT_MARK : el.dataset.state === 'faded' ? DOT_MARK_FADED : 0;
      if (size) marks.set(sig(el.getBoundingClientRect()), size);
    }
    for (const r of this.handle.obstacles()) {
      const mark = marks.get(sig(r));
      if (mark && r.width > mark && r.height > mark) add(new DOMRect(r.left + (r.width - mark) / 2, r.top + (r.height - mark) / 2, mark, mark));
      else add(r);
    }
    // the visitor's own mark, which the handle's list leaves out
    for (const el of root.querySelectorAll('.map-you')) add(el.getBoundingClientRect());
    if (key === this.rectsKey) return false;
    this.rectsKey = key;
    this.ctx.uiRects = rects;
    return true;
  }

  private readContext(now: number): void {
    this.contextAt = now;
    this.readRects();
    if (this.parksDirty) this.readParks();
  }

  /** Parks in pin rank order, each with the roamer species the published data links to it (ROAM-1, BUD-4, BUD-5). */
  private readParks(): void {
    const inputs = this.inputs;
    if (!inputs) return;
    if (this.orderFor !== inputs.animals) {
      this.orderFor = inputs.animals;
      this.order = speciesByPark(inputs.animals, inputs.parks, (slug) => slug in ROAMERS);
    }
    const order = this.order!;
    const month = inputs.month ?? new Date().getMonth() + 1;
    const bySlug = new Map<string, IndexPark>(inputs.parks.map((p) => [p.slug, p]));
    const groupOf = new Map<string, string>(inputs.animals.map((a) => [a.slug, a.group]));
    const ringSlug = inputs.openAnimal ?? inputs.focusAnimal;
    const ringAnimal = ringSlug ? inputs.animals.find((a) => a.slug === ringSlug) : undefined;
    const ringParks = new Set(ringAnimal ? linkedParks(ringAnimal) : []);

    const list: RoamPark[] = [];
    let waiting = false;
    for (const slug of inputs.rank) {
      const p = bySlug.get(slug);
      if (!p) continue;
      const pt = this.map.project([p.lon, p.lat]);
      const inView = pt.x > -64 && pt.y > -64 && pt.x < this.W + 64 && pt.y < this.H + 64;
      const species = (order.get(slug) ?? []).filter((s) => (inputs.group === 'all' || groupOf.get(s) === inputs.group) && inSeason(ROAMERS[s], month));
      // A species shows once its file is here. Files are asked for only for parks in view.
      if (inView) for (const s of species) if (!this.ensureData(s)) waiting = true;
      // CTX-5: a roamer fades with its park's pin (the same rule as MapPane's faded pin).
      const faded = slug !== inputs.selectedPark && ((!!ringAnimal && !ringParks.has(slug)) || (inputs.counts.get(slug) ?? 0) === 0);
      list.push({ park: slug, name: p.name, lon: p.lon, lat: p.lat, species: species.filter((s) => this.data.has(s)), faded });
    }
    // Wait for the files in flight, so the roam world lays its rings out once and not once per file.
    if (waiting && this.pending > 0) return;
    this.parksDirty = false;
    this.ctx.parksInView = list;
  }

  private ensureData(slug: string): boolean {
    if (this.data.has(slug)) return true;
    if (this.asked.has(slug)) return false;
    this.asked.add(slug);
    this.pending++;
    fetch(ROAMERS[slug].url)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((json) => {
        this.data.set(slug, json);
      })
      .catch(() => {
        // This species does not show. The others still do.
      })
      .finally(() => {
        this.pending--;
        this.parksDirty = true;
        this.contextAt = -Infinity;
        this.wake();
      });
    return false;
  }

  // ---------------------------------------------------------------- adapter: roam world -> engine
  private act(list: Roamer[], dt: number, still: boolean, frozen: boolean): void {
    const seen = this.frameNo;
    let settled = !frozen;
    let key = '';
    for (const r of list) {
      let a = this.actors.get(r.id);
      if (!a) {
        const def = ROAMERS[r.species];
        const json = this.data.get(r.species);
        if (!def || !json) continue;
        const char = createCharacter(json, { size: def.size, seed: Math.floor(this.rand() * 1e6) + 1, phase: this.rand(), pixelRatio: this.dpr });
        a = { def, char, scale: char.scaleFor(def.size), lastDistance: r.distance, lastOpacity: -1, prevState: '', special: 'no', specialIdle: 0, glide: null, glideWait: false, seen, px: NaN, py: NaN };
        this.actors.set(r.id, a);
      }
      a.seen = seen;
      const moved = Math.max(0, r.distance - a.lastDistance);
      a.lastDistance = r.distance;
      const entered = r.state !== a.prevState;
      const input: CharacterInput = { moved, speed: r.speed, heading: r.heading, scale: a.scale };

      // ---- signature clips: only with time and room, the peafowl's fan on its own slow timer
      const endSpecial = () => {
        a.special = 'no';
        if (this.fanBy === r.id) this.fanBy = null;
      };
      if (r.state !== 'idle' || still) {
        if (a.special !== 'no') endSpecial();
      } else if (entered && !frozen && this.maySpecial(r, a)) {
        // The engine drops a clip that is asked for while the animal still moves, so wait for it to stand.
        a.special = 'wait';
        a.specialIdle = 0;
        this.counts.specials++;
        if (a.def.rareSpecial) {
          this.fanBy = r.id;
          this.counts.fans++;
          this.fanDue.set(`${r.park}|${r.species}`, this.activeSeconds + FAN_GAP_S[0] + this.rand() * (FAN_GAP_S[1] - FAN_GAP_S[0]));
        }
      } else if (a.special === 'wait' && r.speed === 0) {
        a.special = 'play';
      } else if (a.special === 'play') {
        if (a.char.done) endSpecial();
        else if (!a.char.clip && !a.char.pending) {
          // nothing is playing and nothing will: let go
          a.specialIdle += dt;
          if (a.specialIdle > 0.5) endSpecial();
        }
      }

      // ---- the hornbill's glide: a long enough wander leg, flown
      // It takes off only once it has turned to face the way it will fly and has begun to move.
      if (entered) a.glideWait = r.state === 'wander' && a.def.glideShare > 0 && !a.glide && this.rand() < a.def.glideShare;
      if (a.glideWait && (r.state !== 'wander' || still || r.focused)) a.glideWait = false;
      if (a.glideWait && !frozen && r.speed > 0.6 && Math.abs(a.char.faceT) === 1 && a.char.face * Math.cos(r.heading) > 0) {
        a.glideWait = false;
        this.mayGlide(r, a);
      }
      if (a.glide) {
        const gl = a.glide;
        const leg = r.state === 'wander' && !r.focused && !still;
        if (!leg) gl.landing = true;
        if (!frozen) {
          if (gl.landing && gl.p < RISE) {
            // Hardly off the ground: come back down the way it went up.
            gl.back = true;
            gl.p -= dt * (RISE / 0.9);
          } else if (gl.landing) {
            // Skip what is left of the level part, then come down in about a second and a half.
            if (gl.p < LEVEL_END) gl.p = LEVEL_END;
            gl.p += dt * Math.max(1 / gl.seconds, (1 - LEVEL_END) / 1.4);
          } else gl.p += dt / gl.seconds;
        }
        if (gl.p >= 1 || (gl.back && gl.p <= 0)) a.glide = null;
        else {
          input.state = 'glide';
          input.glide = gl.p;
        }
      }
      if (!a.glide) {
        if (a.special === 'play') input.state = 'special';
        else if (still) input.state = r.speed > 0 ? 'walk' : 'pause';
        else if (r.state === 'idle') input.state = 'idle';
        // An animal with no room to walk waits in 'pause' for as long as it stands there. After a
        // while it gets its small idles too, so it does not look frozen.
        else if (r.state === 'pause') input.state = r.stateTime > LONG_PAUSE_S ? 'idle' : 'pause';
        else input.state = r.speed > 0 ? 'walk' : 'pause';
      }
      // The engine lets a clip run to its end. Under Pause, hover or focus it must come to rest within
      // 0.8 s, so the adapter fades the clip itself (engine field clipAmtT; see README.md, "Adapter notes").
      const c = a.char as Character & { clipAmtT?: number };
      if ((still || r.focused) && a.special === 'no' && c.clip && typeof c.clipAmtT === 'number') {
        c.pending = null;
        c.clipAmtT = Math.max(0, c.clipAmtT - dt / EASE_S);
      }
      a.char.update(frozen ? 0 : dt, input);
      a.prevState = r.state;

      if (r.state !== 'leave') key += `${r.id}:${r.tabOrder};`;
      if (settled) {
        const rest = r.speed === 0 && r.state !== 'leave' && r.state !== 'enter' && Math.abs(r.opacity - a.lastOpacity) < 1e-4 && this.atRest(a);
        if (!rest) settled = false;
      }
      a.lastOpacity = r.opacity;
    }
    for (const [id, a] of this.actors) {
      if (a.seen !== seen) {
        this.actors.delete(id);
        if (this.fanBy === id) this.fanBy = null;
      }
    }
    this.settled = settled;
    if (key !== this.listKey) {
      this.listKey = key;
      this.publish(list);
    }
  }

  private atRest(a: Actor): boolean {
    const c = a.char;
    return c.walkT === 0 && !c.clip && !c.pending && !a.glide && c.air === 0 && (!c.hop || c.hop.t < 0) && Math.abs(c.faceT) === 1;
  }

  /** The drawn box of a pose, in map pixels, for the way the animal faces. */
  private poseBox(r: Roamer, a: Actor, box: Box): { x: number; y: number; w: number; h: number } {
    const right = a.char.faceWant >= 0;
    return { x: r.x - (right ? box.back : box.fwd), y: r.y - box.up, w: box.fwd + box.back, h: box.up + box.down };
  }

  private clear(b: { x: number; y: number; w: number; h: number }, gap: number): boolean {
    if (b.x < gap || b.y < gap || b.x + b.w > this.W - gap || b.y + b.h > this.H - gap) return false;
    for (const u of this.ctx.uiRects) {
      if (b.x - gap < u.x + u.w && b.x + b.w + gap > u.x && b.y - gap < u.y + u.h && b.y + b.h + gap > u.y) return false;
    }
    return true;
  }

  private maySpecial(r: Roamer, a: Actor): boolean {
    const e = a.def.extents;
    const no = (why: 'time' | 'kind' | 'wait' | 'room') => {
      this.skips[why]++;
      return false;
    };
    if (r.focused || r.displaced) return false;
    if (a.def.rareSpecial) {
      // The fan is a rare treat: one bird at a time, minutes apart for each bird, never soon after it appears.
      const k = `${r.park}|${r.species}`;
      let due = this.fanDue.get(k);
      if (due === undefined) {
        due = this.activeSeconds + FAN_GAP_S[0] + this.rand() * (FAN_GAP_S[1] - FAN_GAP_S[0]);
        this.fanDue.set(k, due);
      }
      if (this.fanBy || this.activeSeconds < due) return no('wait');
    } else if (r.idleKind !== 'special') return no('kind');
    // time: the world's own idle timer says how long the animal will stand (see README.md, "Adapter notes")
    if (typeof r._timer !== 'number' || r._timer < e.specialSeconds + SPECIAL_LEAD) return no('time');
    // room: the clip reaches further than the walking box (the macaque's seated tail, the open fan)
    return this.clear(this.poseBox(r, a, e.specialBox), POSE_GAP) || no('room');
  }

  private mayGlide(r: Roamer, a: Actor): void {
    const box = a.def.extents.glideBox;
    if (!box || !r._hasT || typeof r._tx !== 'number' || typeof r._ty !== 'number') return;
    const dx = r._tx - r.x;
    const dy = r._ty - r.y;
    const len = Math.hypot(dx, dy);
    if (len < GLIDE_MIN_PX) return;
    // the air above the whole path must be clear of pins, labels and controls
    const wide: Box = { fwd: Math.max(box.fwd, box.back), back: Math.max(box.fwd, box.back), up: box.up, down: box.down };
    for (let i = 0; i <= 4; i++) {
      const x = r.x + (dx * i) / 4;
      const y = r.y + (dy * i) / 4;
      if (!this.clear({ x: x - wide.back, y: y - wide.up, w: wide.fwd + wide.back, h: wide.up + wide.down }, POSE_GAP)) return;
    }
    // how long the roam world will take over the leg: its own speed law, stepped ahead
    const cfg = this.world!.config;
    const top = a.def.world.speed;
    let v = r.speed;
    let d = len;
    let t = 0;
    const h = 1 / 30;
    while (d > 2.5 && t < 40) {
      const want = top * Math.min(1, 0.12 + d / 9);
      v += (want - v) * (1 - Math.exp(-h * (want < v ? cfg.brake : cfg.accel)));
      d -= v * h;
      t += h;
    }
    a.glide = { p: 0, seconds: Math.max(2.5, t), landing: false, back: false };
    this.counts.glides++;
  }

  // ---------------------------------------------------------------- draw
  private draw(list: Roamer[]): void {
    const g = this.g;
    const dpr = this.dpr;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // further up the screen is further away: draw it first
    const order = list.length > 1 ? [...list].sort((p, q) => p.y - q.y) : list;
    for (const r of order) {
      const a = this.actors.get(r.id);
      if (!a || r.opacity <= 0.004) continue;
      if (r.opacity >= 0.996) {
        a.char.draw(g, r.x, r.y, a.scale, 'day');
        continue;
      }
      // A fading animal is drawn whole first and then laid down see-through, so its parts do not show through each other.
      const SW = 184;
      const SH = 124;
      const FEET = 12;
      if (!this.scratch) {
        this.scratch = document.createElement('canvas');
        this.sg = this.scratch.getContext('2d');
      }
      const sc = this.scratch;
      const sg = this.sg;
      if (!sg) continue;
      if (sc.width !== Math.round(SW * dpr) || sc.height !== Math.round(SH * dpr)) {
        sc.width = Math.round(SW * dpr);
        sc.height = Math.round(SH * dpr);
      }
      sg.setTransform(1, 0, 0, 1, 0, 0);
      sg.clearRect(0, 0, sc.width, sc.height);
      sg.setTransform(dpr, 0, 0, dpr, 0, 0);
      // keep the same sub-pixel position as on the map, so nothing shimmers when the fade ends
      const fx = r.x - Math.floor(r.x);
      const fy = r.y - Math.floor(r.y);
      a.char.draw(sg, SW / 2 + fx, SH - FEET + fy, a.scale, 'day');
      g.globalAlpha = r.opacity;
      g.drawImage(sc, Math.floor(r.x) - SW / 2, Math.floor(r.y) - (SH - FEET), SW, SH);
      g.globalAlpha = 1;
    }
  }

  /** Moves each roamer's button with it (ADR "Hit and keyboard"). */
  private place(list: Roamer[]): void {
    for (const r of list) {
      const a = this.actors.get(r.id);
      const el = this.proxies.get(r.id);
      if (!a || !el) continue;
      const b = a.def.extents.base;
      const right = a.char.face >= 0;
      const lift = a.char.alt > 0 ? a.char.alt * a.scale : 0;
      const x = r.x - (right ? b.back : b.fwd);
      const y = r.y - b.up - lift;
      if (Math.abs(x - a.px) < 0.25 && Math.abs(y - a.py) < 0.25) continue;
      a.px = x;
      a.py = y;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }

  private publish(list: Roamer[]): void {
    const inputs = this.inputs;
    if (!inputs) return;
    const names = new Map(inputs.animals.map((a) => [a.slug, a.name]));
    const out: ProxyInfo[] = [];
    for (const r of [...list].sort((p, q) => p.tabOrder - q.tabOrder)) {
      const a = this.actors.get(r.id);
      if (!a || r.state === 'leave') continue;
      const b = a.def.extents.base;
      out.push({ id: r.id, slug: r.species, animal: names.get(r.species) ?? r.species, park: r.park, parkName: r.parkName, w: Math.max(32, b.fwd + b.back), h: Math.max(32, b.up) });
    }
    this.onList(out);
  }

  // ---------------------------------------------------------------- for the tests and for a close look
  readonly debug: RoamDebug = {
    stats: () => ({
      frames: this.frames,
      running: this.raf !== 0,
      still: this.still(),
      frameGapMs: this.frameGap,
      medianMs: median(this.frameMs),
      frameMs: [...this.frameMs],
      frameAt: [...this.frameAt],
      seed: this.seed,
      band: this.world?.band ?? '',
      gap: this.world?.config.uiGap ?? 0,
      box: this.box,
      month: this.ctx.month ?? 0,
      loaded: [...this.data.keys()],
      ...this.counts,
      skips: { ...this.skips },
    }),
    roamers: () =>
      (this.world?.roamers ?? []).flatMap((r) => {
        const a = this.actors.get(r.id);
        if (!a) return [];
        const pose = a.glide ? 'glide' : a.special !== 'no' ? 'special' : 'base';
        const e = a.def.extents;
        const box = pose === 'glide' ? e.glideBox! : pose === 'special' ? e.specialBox : e.base;
        const right = a.char.face >= 0;
        // while it turns round, both sides count
        const turning = Math.abs(a.char.faceT) !== 1;
        const back = turning ? Math.max(box.back, box.fwd) : right ? box.back : box.fwd;
        const fwd = turning ? Math.max(box.back, box.fwd) : right ? box.fwd : box.back;
        return [
          {
            id: r.id,
            slug: r.species,
            park: r.park,
            lon: r.lon,
            lat: r.lat,
            x: r.x,
            y: r.y,
            state: r.state,
            opacity: r.opacity,
            speed: r.speed,
            pose,
            box: { x: r.x - back, y: r.y - box.up, w: back + fwd, h: box.up + box.down },
          },
        ];
      }),
    uiRects: () => this.ctx.uiRects.map((r) => ({ ...r })),
    context: () => ({
      bounds: [...this.ctx.bounds],
      zoom: this.ctx.zoom,
      w: this.W,
      h: this.H,
      parks: this.ctx.parksInView.map((p) => ({ ...p, species: [...p.species] })),
      anchors: [...(this.world?.anchors ?? [])].map(([park, a]) => ({ park, x: a.x, y: a.y, r: a.r })),
    }),
    bench: (count, frames = 300) => {
      // The cost of one frame with `count` animals walking: clear, then update and draw each one.
      const slugs = [...this.data.keys()];
      if (slugs.length === 0) return { medianMs: 0, p95Ms: 0, count: 0, frames: 0, species: [] };
      const chars = Array.from({ length: count }, (_, i) => {
        const def = ROAMERS[slugs[i % slugs.length]];
        const char = createCharacter(this.data.get(def.slug), { size: def.size, seed: i + 1, phase: i / count, pixelRatio: this.dpr });
        return { def, char, scale: char.scaleFor(def.size), x: 60 + ((i * 97) % Math.max(1, this.W - 120)), y: 80 + ((i * 61) % Math.max(1, this.H - 120)) };
      });
      const g = this.g;
      const times: number[] = [];
      const dt = 1 / 30;
      for (let f = 0; f < frames + 30; f++) {
        const t0 = performance.now();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, this.canvas.width, this.canvas.height);
        g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        for (const c of chars) {
          const speed = c.def.world.speed;
          c.x += speed * dt;
          c.char.update(dt, { speed, heading: 0, state: 'walk', scale: c.scale });
          c.char.draw(g, c.x, c.y, c.scale, 'day');
        }
        // getImageData would force the pixels out, but it reads back far more than a frame costs; the
        // fills above are what the page pays for.
        if (f >= 30) times.push(performance.now() - t0);
      }
      times.sort((p, q) => p - q);
      const world = this.world;
      if (world) this.draw(world.roamers);
      return { medianMs: times[Math.floor(times.length / 2)], p95Ms: times[Math.floor(times.length * 0.95)], count, frames, species: chars.map((c) => c.def.engine) };
    },
    fanDueNow: () => {
      for (const k of this.fanDue.keys()) this.fanDue.set(k, 0);
      for (const r of this.world?.roamers ?? []) this.fanDue.set(`${r.park}|${r.species}`, 0);
    },
  };
}
