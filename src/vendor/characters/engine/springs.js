// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/v2/engine/springs.js (commit 6408bfe).
// Secondary motion.
// Spring: Walking for Nothing, src/scene/dog.js:94-97 (same owner):
//   v = (v + (target - x) * k * dt) * e^(-d * dt);  x += v * dt
// Chain: a short Verlet rope whose points are also pulled towards a posed
// target shape, so a trunk or tail can be keyframed and still lag, swing and
// settle on its own.

export class Spring {
  constructor(k = 180, d = 9) { this.k = k; this.d = d; this.x = 0; this.v = 0; }
  step(target, dt) {
    this.v = (this.v + (target - this.x) * this.k * dt) * Math.exp(-this.d * dt);
    this.x += this.v * dt;
    return this.x;
  }
}

export const SUBSTEP = 1 / 120;

export class VerletChain {
  // lengths: n segment lengths. stiff: pull towards the target per substep at
  // the root and at the tip (0..1). drag: velocity kept per substep. gravity: units/s^2.
  constructor(lengths, { stiff = [0.2, 0.05], drag = 0.9, gravity = 0, iterations = 3 } = {}) {
    this.len = lengths;
    this.n = lengths.length + 1;
    this.x = new Float64Array(this.n); this.y = new Float64Array(this.n);
    this.px = new Float64Array(this.n); this.py = new Float64Array(this.n);
    this.stiff = stiff; this.drag = drag; this.gravity = gravity; this.iterations = iterations;
    this.started = false;
  }
  // tx, ty: target joint positions (n of each); joint 0 is the pinned root.
  // ax: extra sideways acceleration (the body speeding up or braking).
  substep(tx, ty, ax = 0) {
    const { n, x, y, px, py } = this;
    if (!this.started) { for (let i = 0; i < n; i++) { x[i] = px[i] = tx[i]; y[i] = py[i] = ty[i]; } this.started = true; }
    const h2 = SUBSTEP * SUBSTEP;
    x[0] = tx[0]; y[0] = ty[0]; px[0] = x[0]; py[0] = y[0];
    for (let i = 1; i < n; i++) {
      const vx = (x[i] - px[i]) * this.drag, vy = (y[i] - py[i]) * this.drag;
      px[i] = x[i]; py[i] = y[i];
      x[i] += vx - ax * h2; y[i] += vy + this.gravity * h2;
      const s = this.stiff[0] + (this.stiff[1] - this.stiff[0]) * ((i - 1) / Math.max(1, n - 2));
      x[i] += (tx[i] - x[i]) * s; y[i] += (ty[i] - y[i]) * s;
    }
    for (let it = 0; it < this.iterations; it++) {
      for (let i = 1; i < n; i++) {
        const dx = x[i] - x[i - 1], dy = y[i] - y[i - 1];
        const d = Math.hypot(dx, dy) || 1e-6, k = this.len[i - 1] / d;
        x[i] = x[i - 1] + dx * k; y[i] = y[i - 1] + dy * k;
      }
    }
  }
}
