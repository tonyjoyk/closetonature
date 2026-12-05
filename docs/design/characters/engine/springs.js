// Damped springs for secondary motion (tails, ears, trunks, crests).
// The integration step is Walking for Nothing's, src/scene/dog.js:94-97:
//   v = (v + (target - x) * k * dt) * exp(-d * dt);  x += v * dt
// Juhu's tail uses k 60 / d 6; her ears k 180 / d 9. The same presets are
// exported here so every character's secondary motion feels related.

export const TAIL = { k: 60, d: 6 };
export const EAR = { k: 180, d: 9 };
export const TRUNK = { k: 40, d: 5 };
export const SOFT = { k: 25, d: 4.5 };   // long, heavy things: peacock train, squirrel tail
export const CREST = { k: 220, d: 10 };

export class Spring {
  constructor({ k, d } = TAIL, x = 0) { this.k = k; this.d = d; this.x = x; this.v = 0; }
  step(target, dt) {
    // sub-step so large frame times stay stable
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v = (this.v + (target - this.x) * this.k * h) * Math.exp(-this.d * h);
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(v) { this.v += v; }
  set(x) { this.x = x; this.v = 0; }
}

// A named bundle of springs: springs.step({ tail: 3, ear: 0 }, dt).
export function springSet(spec) {
  const s = {};
  for (const [name, cfg] of Object.entries(spec)) s[name] = new Spring(cfg);
  return {
    s,
    step(targets, dt) { for (const [k, v] of Object.entries(targets)) if (s[k]) s[k].step(v, dt); },
    get(k) { return s[k] ? s[k].x : 0; },
    kick(k, v) { if (s[k]) s[k].kick(v); },
    settle(targets) { for (const [k, v] of Object.entries(targets)) if (s[k]) s[k].set(v); },
  };
}
