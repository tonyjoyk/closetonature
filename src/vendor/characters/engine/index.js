// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/v2/engine/index.js (commit 6408bfe).
// Close to Nature character engine v2. Plain ES modules, Canvas 2D, no dependencies.
//
//   import { createCharacter } from './engine/index.js';
//   const elephant = createCharacter(elephantJson, { size: 48, seed: 3 });
//   elephant.update(dt, { speed, heading, state });
//   elephant.draw(ctx, x, y, elephant.scaleFor(48), 'day');
import { compile } from './rig.js';
import { Character, STATES, easeSpeed } from './character.js';

const rigs = new WeakMap();
// The compiled rig is shared by every character made from the same data object.
export function rigFor(data) {
  let r = rigs.get(data);
  if (!r) { r = compile(data); rigs.set(data, r); }
  return r;
}
export function createCharacter(data, opts) { return new Character(rigFor(data), opts); }

export { compile, Character, STATES, easeSpeed };
export { LIGHTS, getLight, applyGrain, setCanvasFactory, tintPalette } from './shading.js';
export { parsePath, toPathString, polylines, selfIntersects } from './path.js';
