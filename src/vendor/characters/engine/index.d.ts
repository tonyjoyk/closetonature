// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/v2/README.md, "Use it (the pose interface)" (commit 6408bfe).

export type CharacterState = 'walk' | 'pause' | 'idle' | 'special' | 'leave' | 'glide';
export interface CharacterInput {
  /** ground speed in screen px per second */
  speed?: number;
  /** px moved this frame, instead of speed * dt */
  moved?: number;
  /** radians on screen, 0 = right */
  heading?: number;
  state?: CharacterState;
  /** share of a flight done, 0 to 1 (state 'glide') */
  glide?: number;
  special?: string;
  scale?: number;
}
export interface Character {
  update(dt: number, input?: CharacterInput): void;
  draw(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, scale?: number, light?: 'day' | 'dusk'): void;
  scaleFor(heightPx: number): number;
  play(name: string): boolean;
  /** the special clip has finished */
  done: boolean;
  /** a clip is playing or waiting to play */
  clip: unknown;
  pending: unknown;
  /** 0 standing, 1 walking */
  walk: number;
  walkT: number;
  /** 1 faces right, -1 faces left */
  face: number;
  faceT: number;
  faceWant: number;
  /** height above the ground while flying, local units */
  alt: number;
  air: number;
  hop: { t: number } | null;
  scale: number;
  state: CharacterState;
}
export interface CharacterOptions {
  size?: number;
  scale?: number;
  seed?: number;
  phase?: number;
  blink?: boolean;
  pixelRatio?: number;
  bake?: boolean;
}
export function createCharacter(data: unknown, opts?: CharacterOptions): Character;
export function easeSpeed(speed: number, desired: number, dt: number): number;
