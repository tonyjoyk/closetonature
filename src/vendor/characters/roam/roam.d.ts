// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/roam/README.md, "API" (commit 6408bfe).

export interface RoamSpecies {
  id: string;
  group: string;
  /** walk speed, px per second at map size */
  speed: number;
  stride: number;
  pause: [number, number];
  idle: [number, number];
  idles: string[];
  forest?: boolean;
  months?: number[];
}
export interface RoamMasks {
  w: number;
  h: number;
  west: number;
  north: number;
  res: number;
  land: Uint8Array;
  forest: Uint8Array;
}
export interface RoamRect {
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: string;
  park?: string;
}
export interface RoamPark {
  park: string;
  name: string;
  lon: number;
  lat: number;
  /** what the park may show, most iconic first */
  species: string[];
  faded?: boolean;
}
export interface RoamContext {
  zoom: number;
  bounds: [number, number, number, number];
  project(lon: number, lat: number): { x: number; y: number };
  unproject(x: number, y: number): { lon: number; lat: number };
  parksInView: RoamPark[];
  openAnimal: string | null;
  focusedTile: string | null;
  uiRects: RoamRect[];
  paused: boolean;
  reducedMotion: boolean;
  moving?: boolean;
  hidden?: boolean;
  month?: number;
  focusId?: string | null;
}
export type RoamState = 'enter' | 'wander' | 'pause' | 'idle' | 'leave';
/** One roamer. The world reuses these objects: read, do not write. */
export interface Roamer {
  id: string;
  species: string;
  speciesId: string;
  park: string;
  parkName: string;
  lon: number;
  lat: number;
  x: number;
  y: number;
  heading: number;
  speed: number;
  phase: number;
  distance: number;
  state: RoamState;
  stateTime: number;
  idleKind: string | null;
  opacity: number;
  facing: 1 | -1;
  tabOrder: number;
  focused: boolean;
  displaced: boolean;
  /** not part of the documented interface; read with care (see src/components/roam/README.md) */
  _tx?: number;
  _ty?: number;
  _hasT?: boolean;
  _timer?: number;
}
export interface RoamConfig {
  boxW: number;
  boxH: number;
  ringState: number;
  ringPark: number;
  zoomState: number;
  zoomPark: number;
  anchorMax: number;
  minWalkable: number;
  capState: number;
  capPark: number;
  perParkState: number;
  perParkPark: number;
  spacing: number;
  uiGap: number;
  clearance: 'centre' | 'box';
  ownRing: boolean;
  turnRate: number;
  cone: number;
  accel: number;
  brake: number;
  fade: number;
  resume: number;
  rotate: [number, number];
  budgetEvery: number;
  maxDt: number;
  dim: number;
}
export interface RoamWorld {
  roamers: Roamer[];
  config: RoamConfig;
  time: number;
  frozen: boolean;
  band: 'state' | 'park';
  ring: number;
  anchors: Map<string, { x: number; y: number; r: number }>;
  order: string[];
  view: { zoom: number; W: number; H: number };
  stats: { rotations: unknown[]; hardStops: number; spawnFails: number };
  step(dt: number, context: RoamContext): Roamer[];
  walkable(x: number, y: number): boolean;
}
export const DEFAULTS: RoamConfig;
export const SPECIES: Record<string, RoamSpecies>;
export function decodeMasks(json: unknown): RoamMasks;
export function maskAt(masks: RoamMasks, lon: number, lat: number): number;
export function createRoamWorld(opts: { masks: RoamMasks; seed?: number; rng?: () => number; species?: Record<string, RoamSpecies>; config?: Partial<RoamConfig> }): RoamWorld;
