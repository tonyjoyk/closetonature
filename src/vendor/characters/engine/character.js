// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/v2/engine/character.js (commit 6408bfe).
// One animated character. Everything it knows about its species comes from
// the compiled rig (rig.js), which comes from a JSON file.
//
// Pose interface for the roaming layer:
//   update(dt, { speed, heading, state })   // advance by dt seconds
//   draw(ctx, x, y, scale, light)           // feet on (x, y)
//
// Gait ideas from Walking for Nothing, src/scene/dog.js:145-202 and
// src/scene/Scene.js:249 (same owner): the phase advances by distance moved,
// planted paws move back exactly as fast as the body moves forward, legs are
// solved with two-bone IK, and the body bobs twice per cycle.
import { rng, lerp, clamp, frac, smooth, smoother, DEG, TAU, mmul, mapX, mapY, pivotMatrix, IDENT } from './util.js';
import { Spring, VerletChain, SUBSTEP } from './springs.js';
import { solveTwoBone } from './ik.js';
import { trace } from './path.js';
import { getLight, fillSurface, bakeRun, shadowSprite } from './shading.js';

export const STATES = ['walk', 'pause', 'idle', 'special', 'leave', 'glide'];
const EASE = 0.9;        // seconds for walk <-> stand, clip fade-out and the leave fade
const TURN = 0.8;        // seconds to turn round
const STOPPED = 0.06;    // below this share of the walking speed a lifted paw finishes its step by time
const STEP_TIME = 0.55;  // seconds for such a step

// Speed easing from Walking for Nothing, src/scene/dog.js:74: brake faster
// than you accelerate. The roaming layer can use it to pick `speed`.
export function easeSpeed(speed, desired, dt) {
  return lerp(speed, desired, 1 - Math.exp(-dt * (desired < speed ? 4 : 1.6)));
}

export class Character {
  // opts: { seed, scale | size, phase, blink, pixelRatio, bake }
  constructor(rig, opts = {}) {
    this.rig = rig;
    const d = rig.data;
    this.rand = rng(opts.seed ?? 1);
    this.scale = opts.scale ?? (opts.size ?? d.sizes.map) / rig.height;
    this.pixelRatio = opts.pixelRatio ?? 1;
    this.bake = opts.bake ?? true;
    this.blinkOn = opts.blink ?? true;
    this.state = 'pause';
    this.psi = opts.phase ?? 0.1;
    this.time = 0;
    this.speed = 0;           // local units per second
    this.accel = 0;
    this.walkT = 0; this.walk = 0;
    this.alphaT = 1; this.alpha = 1;
    this.faceT = 1; this.face = 1; this.faceWant = 1;
    this.done = false;        // the special clip has finished
    this.clip = null; this.clipT = 0; this.clipAmtT = 0; this.pending = null;
    this.idleWait = 1 + this.rand() * 2; this.lastIdle = null;
    this.blinkAt = 2 + this.rand() * 3;
    this.ch = new Float32Array(rig.nCh);
    this.M = rig.bones.map(() => IDENT);
    this.pts = rig.parts.map((p) => new Float32Array(p.rest.length));
    this.chains = rig.chains.map((c) => ({
      def: c, sim: new VerletChain(c.len, c.opts), tx: new Float64Array(c.n + 1), ty: new Float64Array(c.n + 1),
    }));
    this.springs = rig.springs.map((s) => ({ def: s, s: new Spring(s.k, s.d) }));
    this.src = { chestVy: 0, hipsVy: 0, accel: 0, headVr: 0, bodyVy: 0, headVx: 0 };
    this.last = {};
    this.acc = 0;
    this.puffs = [];        // small dust particles from clip effects
    // body plans beyond the walker (both optional, see README "Body plans"):
    //   gait.hop   the animal sits still on the ground and covers it in hops
    //   glide      a bird that can leave the ground (state 'glide')
    this.hop = d.gait.hop ? { ax: 0, t: -1, D: 0, k: 1, target: null, hops: 0 } : null;
    this.bodyX = 0;           // how far the body is drawn from the caller's point (hops), local units
    this.air = 0; this.airT = 0; this.alt = 0; this.flap = 0; this.flapAmt = 0;
    this.feet = rig.legs.map((L) => this.initFoot(L));
    this.legState = rig.legs.map(() => ({ flex: 0, reached: true }));
    this.update(0, {});
  }

  scaleFor(heightPx) { return heightPx / this.rig.height; }

  // Start a clip by name now (idle or special). Returns false if unknown.
  play(name) {
    const c = this.rig.clips[name];
    if (!c) return false;
    this.pending = c;
    return true;
  }

  // ------------------------------------------------------------------ update
  // input: { speed, heading, state, scale, moved, special }
  //   speed    ground speed in screen px per second (taken as the truth: the
  //            caller moves the character by speed * dt in the same frame)
  //   heading  direction of travel in radians, screen space (0 = right)
  //   state    'walk' | 'pause' | 'idle' | 'special' | 'leave'
  //            (default: walk when speed > 0, else pause)
  //   scale    px per local unit, if it differs from the last draw
  //   moved    px moved this frame, instead of speed * dt
  //   special  name of the clip for state 'special' (default: data.special)
  update(dt, input = {}) {
    const rig = this.rig, d = rig.data, g = d.gait;
    dt = clamp(dt || 0, 0, 0.1);
    if (input.scale) this.scale = input.scale;
    const pxSpeed = Math.max(0, input.speed || 0);
    const moved = (input.moved != null ? input.moved : pxSpeed * dt) / this.scale;
    const speed = dt > 0 ? moved / dt : pxSpeed / this.scale;
    const moving = speed > 0.02 * g.speed;
    const want = STATES.includes(input.state) ? input.state : (moving ? 'walk' : 'pause');
    const entered = want !== this.state;
    this.state = want;
    if (dt > 0) {
      const a = (speed - this.speed) / dt;
      this.accel = lerp(this.accel, a, 1 - Math.exp(-dt * 8));
    }
    this.speed = speed;
    this.time += dt;

    // eased blends: nothing snaps
    this.walkT = clamp(this.walkT + (moving ? dt : -dt) / EASE, 0, 1);
    this.walk = smooth(this.walkT);
    this.alphaT = clamp(this.alphaT + (want === 'leave' ? -dt : dt) / EASE, 0, 1);
    this.alpha = smooth(this.alphaT);
    if (input.heading != null) {
      const c = Math.cos(input.heading);
      if (Math.abs(c) > 0.2) this.faceWant = c > 0 ? 1 : -1; // hysteresis near straight up or down
    }
    this.faceT = clamp(this.faceT + this.faceWant * dt * 2 / TURN, -1, 1);
    this.face = lerp(-1, 1, smooth((this.faceT + 1) / 2));

    this.psi += moved / g.stride;

    // ---- clips (idles and the special)
    if (want === 'special' && entered) { this.done = false; this.play(input.special || d.special); }
    if (want === 'idle' && !this.clip && !this.pending && this.walkT === 0) {
      this.idleWait -= dt;
      if (this.idleWait <= 0) this.pending = this.pickIdle();
    }
    if (this.pending && !this.clip && this.walkT === 0 && !(this.hop && this.hop.t >= 0) && this.air === 0 && want !== 'glide') {
      this.clip = this.pending; this.pending = null; this.clipT = 0; this.clipAmtT = 1;
    }
    if (moving) this.pending = null;
    let clipV = null, clipAmt = 0;
    if (this.clip) {
      for (const fx of this.clip.fx) if (this.clipT < fx.t && this.clipT + dt >= fx.t && this.clipAmtT === 1) this.emit(fx);
      this.clipT += dt;
      if (moving) this.clipAmtT = Math.max(0, this.clipAmtT - dt / EASE);
      if (this.clipT >= this.clip.dur || this.clipAmtT === 0) {
        if (this.clip.kind === 'special') this.done = true;
        this.lastIdle = this.clip.name;
        this.clip = null;
        this.idleWait = 2 + this.rand() * 3.5;
      } else { clipV = this.evalClip(this.clip, this.clipT); clipAmt = smooth(this.clipAmtT); }
    }

    // ---- pose channels: stand + walk cycle + clip
    const ch = this.ch, n = rig.nCh, stand = rig.stand;
    const wv = this.walk > 0 ? this.evalWalk(frac(this.psi)) : null;
    for (let i = 0; i < n; i++) {
      let v = stand[i];
      if (wv) v += wv[i] * this.walk;
      if (clipV) v += clipV[i] * clipAmt;
      ch[i] = v;
    }
    const CI = rig.chIndex;
    const still = 1 - this.walk;

    // breathing (only while standing, so the walk loops exactly)
    if (d.breath && still > 0) {
      const b = Math.sin(this.time * TAU / d.breath.period) * still;
      for (const [name, amp] of Object.entries(d.breath.channels)) ch[CI[name]] += amp * b;
    }
    // blink
    if (d.blink && this.blinkOn) {
      const t = this.time - this.blinkAt;
      if (t > d.blink.dur) this.blinkAt = this.time + lerp(d.blink.every[0], d.blink.every[1], this.rand());
      else if (t > 0) ch[CI[d.blink.channel]] += Math.sin(Math.PI * t / d.blink.dur) ** 0.6;
    }
    // body bob: each girdle rises over the middle of its legs' stance, twice per cycle
    const bob = (leg) => -Math.cos(2 * TAU * (this.psi + g.offsets[leg] - g.duty / 2)) * this.walk;
    const hipsBob = g.bob ? g.bob.hips * bob(g.bob.hipsLeg) : 0, chestBob = g.bob ? g.bob.chest * bob(g.bob.chestLeg) : 0;
    if (g.bob) {
      if (CI['hips.y'] != null) ch[CI['hips.y']] += hipsBob;
      if (CI['chest.y'] != null) ch[CI['chest.y']] += chestBob;
    }
    if (g.headBob) this.headBob(g.headBob, ch, CI);
    const rootY0 = ch[CI['root.y']];
    if (this.hop) this.stepHop(dt, moved, moving, want);
    if (d.glide) this.stepGlide(dt, want, input.glide);

    // springs: ears and the like lag the body
    const headRot = ch[CI['head.rot']] ?? 0;
    if (dt > 0) {
      this.src.chestVy = (chestBob - (this.last.chestBob ?? chestBob)) / dt;
      this.src.hipsVy = (hipsBob - (this.last.hipsBob ?? hipsBob)) / dt;
      this.src.headVr = (headRot - (this.last.headRot ?? headRot)) / dt;
      this.src.accel = this.accel;
      // hops and flight: how fast the body rises or falls (0 for a walker)
      const hx = this.hbX ?? 0;
      this.src.headVx = (hx - (this.last.hx ?? hx)) / dt; this.last.hx = hx;
      const by = ch[CI['root.y']] - rootY0;
      this.src.bodyVy = (by - (this.last.by ?? by)) / dt;
      this.last.by = by;
    }
    this.last.chestBob = chestBob; this.last.hipsBob = hipsBob; this.last.headRot = headRot;
    for (const sp of this.springs) {
      let target = 0;
      for (const [src, gain, lim] of sp.def.drive) target += clamp(this.src[src] * gain, -lim, lim);
      // fixed substeps keep the spring independent of the frame rate
      for (let t = dt; t > 1e-9; t -= SUBSTEP) sp.s.step(target, Math.min(SUBSTEP, t));
      ch[sp.def.ch] += sp.s.x;
    }

    this.solve(dt, moved);
    if (this.puffs.length) {
      for (const p of this.puffs) { p.age += dt; p.x += p.vx * dt - moved; p.y += p.vy * dt; p.vx *= Math.exp(-1.3 * dt); p.vy = p.vy * Math.exp(-1.3 * dt) + 70 * dt; }
      this.puffs = this.puffs.filter((p) => p.age < p.life);
    }
  }

  // A clip effect. { kind: 'puff', chain, tone, count, dir }: a little dust thrown from the tip of a
  // chain, along the tip or along dir (local space) if given.
  emit(fx) {
    const c = this.chains.find((k) => k.def.id === fx.chain);
    if (!c || fx.kind !== 'puff') return;
    const s = c.sim, n = c.def.n;
    const dx = s.x[n] - s.x[n - 1], dy = s.y[n] - s.y[n - 1], len = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < (fx.count || 6); i++) {
      const a = (fx.dir ? Math.atan2(fx.dir[1], fx.dir[0]) : Math.atan2(dy, dx)) + (this.rand() - 0.5) * 0.9, v = (fx.speed || 110) * (0.75 + this.rand() * 0.5);
      this.puffs.push({ x: s.x[n] + dx / len * 3, y: s.y[n] + dy / len * 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: -this.rand() * 0.12, life: 1.2 + this.rand() * 0.5, r: 1.8 + this.rand() * 2, tone: fx.tone });
    }
  }

  pickIdle() {
    const list = Object.values(this.rig.clips).filter((c) => c.kind === 'idle' && c.weight > 0);
    if (!list.length) return null;
    const pool = list.length > 1 ? list.filter((c) => c.name !== this.lastIdle) : list;
    let r = this.rand() * pool.reduce((s, c) => s + c.weight, 0);
    for (const c of pool) { r -= c.weight; if (r <= 0) return c; }
    return pool[0];
  }

  evalClip(clip, t) {
    const K = clip.keys;
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = K[i], b = K[i + 1];
    let f = clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1);
    f = b.ease === 'linear' ? f : b.ease === 'in' ? f * f : b.ease === 'out' ? 1 - (1 - f) * (1 - f) : smooth(f);
    const out = (this.clipV ||= new Float32Array(this.rig.nCh));
    for (let k = 0; k < out.length; k++) out[k] = a.v[k] + (b.v[k] - a.v[k]) * f;
    return out;
  }

  // Walk keyframes, blended smoothly round the cycle (periodic Catmull-Rom).
  evalWalk(psi) {
    const K = this.rig.walk, n = K.length;
    const out = (this.walkV ||= new Float32Array(this.rig.nCh));
    if (!n) { out.fill(0); return out; }
    let i = n - 1;
    for (let k = 0; k < n; k++) if (psi >= K[k].at) i = k;
    const k1 = K[i], k2 = K[(i + 1) % n], k0 = K[(i - 1 + n) % n], k3 = K[(i + 2) % n];
    const span = frac(k2.at - k1.at) || 1;
    const t = frac(psi - k1.at) / span, t2 = t * t, t3 = t2 * t;
    const c0 = -0.5 * t3 + t2 - 0.5 * t, c1 = 1.5 * t3 - 2.5 * t2 + 1, c2 = -1.5 * t3 + 2 * t2 + 0.5 * t, c3 = 0.5 * t3 - 0.5 * t2;
    for (let k = 0; k < out.length; k++) out[k] = c0 * k0.v[k] + c1 * k1.v[k] + c2 * k2.v[k] + c3 * k3.v[k];
    return out;
  }

  // ------------------------------------------------------------------- feet
  initFoot(L) {
    const g = this.rig.data.gait;
    if (this.hop) { const x = L.toe[0] + this.hop.ax; return { planted: true, x, ax: x, lift: 0, th: 0 }; }
    const half = g.duty * g.stride / 2;
    const u = frac(this.psi + L.offset);
    const inSwing = u >= g.duty;
    const tNom = inSwing ? (u - g.duty) / (1 - g.duty) : 0;
    // standing start: paws that would be in the air are already down
    const x = inSwing ? L.toe[0] + half + (1 - tNom) * (1 - g.duty) * g.stride * 0.5 : L.toe[0] + half - u * g.stride;
    return { planted: true, x, lift: 0, th: 0, early: inSwing, win: Math.floor(this.psi + L.offset - g.duty), s: 0, t0: 0, xLift: x, thLift: 0 };
  }

  stepFoot(L, f, moved, dt) {
    const g = this.rig.data.gait;
    const half = g.duty * g.stride / 2, x0 = L.toe[0];
    const u = frac(this.psi + L.offset);
    const inSwing = u >= g.duty;
    const tNom = inSwing ? (u - g.duty) / (1 - g.duty) : 0;
    const win = Math.floor(this.psi + L.offset - g.duty);
    if (f.planted) {
      f.x -= moved; // pinned to the ground
      const fresh = inSwing && win !== f.win;
      const again = inSwing && f.early && tNom < 0.5 && this.speed > 0.3 * g.speed;
      if (fresh || again) {
        f.planted = false; f.win = win; f.early = false; f.s = 0; f.t0 = fresh ? 0 : tNom; f.xLift = f.x; f.thLift = f.th;
      }
    }
    if (!f.planted) {
      const sPhase = inSwing && win === f.win ? (tNom - f.t0) / (1 - f.t0) : 1;
      let s = Math.max(f.s, sPhase);
      if (this.speed < STOPPED * g.speed) s = Math.max(s, f.s + dt / STEP_TIME);
      f.s = Math.min(1, s);
      // the landing spot is fixed on the ground, so in body space it drifts back as the body advances
      const ahead = inSwing && win === f.win ? Math.min(1 - tNom, 0.5) * (1 - g.duty) * g.stride : 0;
      const xLand = x0 + half + ahead;
      if (f.s >= 1) {
        f.planted = true; f.x = xLand; f.lift = 0; f.early = sPhase < 1;
      } else {
        const e = smoother(f.s);
        f.x = lerp(f.xLift, xLand, e);
        const amp = clamp(Math.abs(x0 + half - f.xLift) / (2 * half), 0.3, 1);
        f.lift = L.lift * Math.sqrt(amp) * Math.sin(Math.PI * f.s);
        f.th = f.thLift * (1 - smooth(Math.min(1, f.s / 0.4))) + L.fold * amp * Math.sin(Math.PI * f.s) * (1 - 0.35 * f.s);
      }
    }
    if (f.planted) {
      // late stance: the heel peels off and the paw rolls onto its toe
      f.th = L.heel * smooth(clamp((x0 - 0.3 * half - f.x) / (0.7 * half), 0, 1)) * lerp(0.45, 1, this.walk);
    }
  }

  // ------------------------------------------------------- other body plans
  // Bird walk: the head holds still over the ground while the body moves on,
  // then thrusts forward, `per` times per gait cycle (once per step).
  // { bone, per, hold, amp, phase, dip }: amp is the travel in local units;
  // a full hold needs amp = hold * stride / per.
  headBob(hb, ch, CI) {
    const u = frac(this.psi * (hb.per ?? 2) + (hb.phase ?? 0));
    const hold = hb.hold ?? 0.6;
    const x = u < hold ? 0.5 - u / hold : -0.5 + smooth((u - hold) / (1 - hold));
    ch[CI[`${hb.bone}.x`]] += hb.amp * x * this.walk;
    this.hbX = hb.amp * x * this.walk;
    if (hb.dip) ch[CI[`${hb.bone}.y`]] += hb.dip * (u < hold ? 0 : Math.sin(Math.PI * (u - hold) / (1 - hold))) * this.walk;
  }

  // Hopper (gait.hop). The caller still moves the point (x, y) smoothly at
  // `speed`; the animal sits on a spot that is fixed to the ground, and when
  // the point has run far enough ahead it makes one hop to catch up. A hop is
  // the clip gait.hop.clip (crouch, stretch, tuck, landing squash) played once
  // by time, so it always finishes; between its takeoff and land times the
  // body travels the hop length along an arc. Each foot stays on its spot
  // until its own lift time and comes down one hop length further on.
  // gait.hop: { clip, takeoff, land, height, trigger, legs: { id: [lift, land] } }
  stepHop(dt, moved, moving, want) {
    const h = this.hop, g = this.rig.data.gait, c = g.hop, clip = this.rig.clips[c.clip];
    const ch = this.ch, CI = this.rig.chIndex;
    h.ax -= moved; // the spot it sits on is fixed to the ground
    if (this.air > 0 || want === 'glide') { h.ax *= Math.exp(-dt * 5); if (h.t < 0) { this.bodyX = h.ax; ch[CI['root.x']] += h.ax; return; } }
    if (h.t < 0 && !this.clip) {
      const lag = -h.ax, thr = g.stride * (c.trigger ?? 0.5);
      // a late start is made up with a longer hop; a last short hop brings a stopped animal home
      if (moving && lag >= thr - 1e-6) { h.t = 0; h.D = Math.min(lag + g.stride - thr, g.stride * (c.maxLength ?? 1.5)); }
      else if (!moving && this.walkT === 0 && lag > g.stride * (c.minLength ?? 0.3)) { h.t = 0; h.D = lag; }
      if (h.t === 0) {
        h.k = clamp(h.D / g.stride, 0.35, 1.15); h.hops++;
        h.target = { x: h.ax + h.D, k: h.k }; // where it will land, in local units from the caller's point at this moment
      } else if (h.target) h.target.x -= moved;
    } else if (h.target) h.target.x -= moved;
    let bx = h.ax, by = 0;
    if (h.t >= 0) {
      h.t += dt;
      if (h.t >= clip.dur) { h.t = -1; h.ax += h.D; bx = h.ax; for (const f of this.feet) { f.ax += h.D; f.x = f.ax; f.lift = 0; f.th = 0; f.planted = true; } } else {
        const v = this.evalClip(clip, h.t);
        for (let i = 0; i < v.length; i++) ch[i] += v[i] * h.k;
        const p = clamp((h.t - c.takeoff) / (c.land - c.takeoff), 0, 1);
        bx = h.ax + h.D * p;
        by = -c.height * Math.sqrt(h.k) * 4 * p * (1 - p);
      }
    }
    this.bodyX = bx;
    ch[CI['root.x']] += bx; ch[CI['root.y']] += by;
  }

  hopFoot(L, f, moved) {
    const h = this.hop, c = this.rig.data.gait.hop;
    f.ax -= moved;
    f.x = f.ax; f.lift = 0; f.th = 0; f.planted = true;
    if (h.t < 0) return;
    const [a, b] = (c.legs && c.legs[L.id]) || [c.takeoff, c.land];
    const s = clamp((h.t - a) / (b - a), 0, 1);
    if (s <= 0) return;
    f.x = f.ax + h.D * lerp(s, smooth(s), 0.5);
    if (s < 1) {
      f.planted = false;
      const up = Math.sin(Math.PI * s);
      f.lift = L.lift * Math.sqrt(h.k) * up;
      f.th = L.fold * h.k * up;
    }
  }

  // Bird flight (data.glide, state 'glide'). The caller flies the point (x, y)
  // from A to B and passes `glide`, the share of the way done (0..1); the bird
  // climbs, flaps, soars and comes down on that arc, and is on the ground
  // again at 1. Without `glide` it climbs while the state lasts and descends
  // when it ends. glide: { height, pose, flare, wing: [upChannel, downChannel],
  // flap: { rate, until, bob }, soar, rise, fall, ease, tuckAt }
  stepGlide(dt, want, p) {
    const gl = this.rig.data.glide, ch = this.ch, CI = this.rig.chIndex;
    const flying = want === 'glide';
    let flapWant, flare;
    if (flying && p != null) {
      p = clamp(p, 0, 1);
      this.air = smooth(clamp(p / (gl.rise ?? 0.3), 0, 1)) * smooth(clamp((1 - p) / (gl.fall ?? 0.3), 0, 1));
      this.airT = this.air;
      const until = gl.flap.until ?? 0.42;
      flapWant = p < until || p > (gl.flap.again ?? 0.86) ? 1 : 0;
      flare = smooth(clamp((p - (gl.flareAt ?? 0.74)) / 0.16, 0, 1));
    } else {
      this.airT = clamp(this.airT + (flying ? dt : -dt) / (gl.ease ?? 1.4), 0, 1);
      this.air = smooth(this.airT);
      flapWant = this.airT < 1 ? 1 : 0;
      flare = flying ? 0 : 1;
    }
    if (this.air <= 0 && !flying) { this.alt = 0; this.flapAmt = 0; return; }
    this.alt = gl.height * this.air;
    this.flapAmt = lerp(this.flapAmt, flapWant, 1 - Math.exp(-dt * 3.2));
    this.flap += dt * TAU * gl.flap.rate * lerp(0.35, 1, this.flapAmt);
    const open = smooth(clamp(this.air / 0.16, 0, 1));      // wings are out as soon as the feet leave
    const fly = smooth(clamp(this.air / 0.5, 0, 1));        // the body levels out as it climbs
    // the downstroke is quicker than the upstroke
    const beat = Math.sin(this.flap - 0.35 * Math.sin(this.flap));
    // flap.range: how far a beat swings (default the full -1..1); flareWing: where the wings are held to brake
    const fr = gl.flap.range;
    let w = lerp(gl.soar ?? 0.2, fr ? lerp(fr[0], fr[1], (beat + 1) / 2) : beat, this.flapAmt);
    if (gl.flareWing != null) w = lerp(w, gl.flareWing, flare);
    // keys: poses at a share of the flight, each fading in and out over `w` (take-off crouch, landing squash)
    if (gl.keys && flying && p != null) for (const k of gl.keys) {
      const kw = Math.max(0, 1 - Math.abs(p - k.at) / k.w);
      if (kw > 0) { const v = this.rig.poses[k.pose], e = smooth(kw); for (let i = 0; i < v.length; i++) ch[i] += v[i] * e; }
    }
    if (gl.wing[2]) {
      // three outlines: raised, lowered, and level between them (so the wing never folds flat mid-beat)
      ch[CI[gl.wing[0]]] += open * Math.max(0, w);
      ch[CI[gl.wing[1]]] += open * Math.max(0, -w);
      ch[CI[gl.wing[2]]] += open * (1 - Math.abs(w));
    } else {
      ch[CI[gl.wing[0]]] += open * (1 + w) / 2;
      ch[CI[gl.wing[1]]] += open * (1 - w) / 2;
    }
    const pose = this.rig.poses[gl.pose], fl = gl.flare && this.rig.poses[gl.flare];
    const kf = fl ? flare * open : 0;
    for (let i = 0; i < pose.length; i++) ch[i] += pose[i] * fly * (1 - 0.6 * kf) + (fl ? fl[i] * kf : 0);
    ch[CI['root.y']] += -this.alt + (gl.flap.bob ?? 0) * this.flapAmt * open * Math.cos(this.flap - 0.6);
  }

  // ------------------------------------------------------------------ solve
  // Bones -> legs (IK) -> chains (Verlet) -> skin.
  solve(dt, moved) {
    const rig = this.rig, ch = this.ch, M = this.M, B = rig.bones, g = rig.data.gait;
    for (let i = 0; i < rig.nPlain; i++) {
      const b = B[i], c = i * 5;
      const local = pivotMatrix(b.pivot[0], b.pivot[1], b.pivot[0] + ch[c + 1], b.pivot[1] + ch[c + 2], ch[c] * DEG, 1 + ch[c + 3], 1 + ch[c + 4]);
      M[i] = b.parent < 0 ? local : mmul(M[b.parent], local);
    }
    // legs
    for (let i = 0; i < rig.legs.length; i++) {
      const L = rig.legs[i], f = this.feet[i], Mp = M[L.parent];
      if (this.hop) this.hopFoot(L, f, moved); else this.stepFoot(L, f, moved, dt);
      let tox = f.x, toy = L.toe[1] - f.lift;
      if (this.alt > 0 && L.tuck) {
        if (this.hop) f.ax = L.toe[0] + this.hop.ax; // it will land with its feet under it
        // in flight the feet leave the ground and fold up under the body
        const k = smooth(clamp(this.alt / (rig.data.glide.tuckAt ?? 12), 0, 1));
        tox = lerp(tox, mapX(Mp, L.tuck[0], L.tuck[1]), k); toy = lerp(Math.min(toy, L.toe[1] - this.alt * 0.2), mapY(Mp, L.tuck[0], L.tuck[1]), k);
        f.th = lerp(f.th, (L.tuckRot ?? 0) * DEG, k); f.lift = this.alt; f.planted = false;
      }
      // posed paws (pose key `legs`): an offset from where the gait put the paw
      const px = ch[L.cx], py = ch[L.cx + 1], th = f.th + ch[L.cx + 2] * DEG;
      f.up = py < 0 ? -py : 0;
      const home = ch[L.cx + 3];
      if (home) tox = lerp(tox, L.toe[0], clamp(home, 0, 1));
      tox += px; toy += py;
      const c = Math.cos(th), s = Math.sin(th);
      const rx = L.ankle[0] - L.toe[0], ry = L.ankle[1] - L.toe[1];
      const ax = tox + rx * c - ry * s, ay = toy + rx * s + ry * c;
      // the shoulder blade and pelvis give a little towards the paw
      const hx = mapX(Mp, L.hip[0], L.hip[1]) + (g.reach ?? 0) * (f.x - L.toe[0]), hy = mapY(Mp, L.hip[0], L.hip[1]);
      const k = solveTwoBone(hx, hy, ax, ay, L.l1, L.l2, L.bend);
      M[L.first] = pivotMatrix(L.hip[0], L.hip[1], k.hx, k.hy, Math.atan2(k.ky - k.hy, k.kx - k.hx) - L.a1);
      M[L.first + 1] = pivotMatrix(L.knee[0], L.knee[1], k.kx, k.ky, Math.atan2(k.ay - k.ky, k.ax - k.kx) - L.a2);
      M[L.first + 2] = pivotMatrix(L.ankle[0], L.ankle[1], k.ax, k.ay, th);
      this.legState[i].flex = k.flex; this.legState[i].reached = k.reached;
    }
    // chains
    this.acc += dt;
    let steps = Math.floor(this.acc / SUBSTEP + 1e-6);
    this.acc -= steps * SUBSTEP;
    for (const c of this.chains) {
      const C = c.def, Mp = M[C.parent], sim = c.sim;
      const pr = Math.atan2(Mp[1], Mp[0]);
      c.tx[0] = mapX(Mp, C.joints[0][0], C.joints[0][1]); c.ty[0] = mapY(Mp, C.joints[0][0], C.joints[0][1]);
      let cum = pr;
      for (let k = 0; k < C.n; k++) {
        cum += ch[C.ch0 + k] * DEG;
        c.tx[k + 1] = c.tx[k] + Math.cos(C.ang[k] + cum) * C.len[k];
        c.ty[k + 1] = c.ty[k] + Math.sin(C.ang[k] + cum) * C.len[k];
      }
      const ax = clamp(this.accel, -200, 200) * (C.opts.inertia ?? 0);
      for (let s = sim.started ? steps : 1; s > 0; s--) sim.substep(c.tx, c.ty, ax);
      for (let k = 0; k < C.n; k++) {
        const a = Math.atan2(sim.y[k + 1] - sim.y[k], sim.x[k + 1] - sim.x[k]);
        M[C.first + k] = pivotMatrix(C.joints[k][0], C.joints[k][1], sim.x[k], sim.y[k], a - C.ang[k]);
      }
    }
    // skin
    for (let p = 0; p < rig.parts.length; p++) {
      const P = rig.parts[p], out = this.pts[p], rest = P.rest;
      for (let k = 0; k < P.n; k++) {
        let x = rest[2 * k], y = rest[2 * k + 1];
        for (const sh of P.shapes) { const w = ch[sh.ch]; if (w) { x += sh.delta[2 * k] * w; y += sh.delta[2 * k + 1] * w; } }
        const A = M[P.i0[k]];
        let X = A[0] * x + A[2] * y + A[4], Y = A[1] * x + A[3] * y + A[5];
        const w = P.w1[k];
        if (w > 0) {
          const Bm = M[P.i1[k]];
          X += (Bm[0] * x + Bm[2] * y + Bm[4] - X) * w; Y += (Bm[1] * x + Bm[3] * y + Bm[5] - Y) * w;
        }
        out[2 * k] = X; out[2 * k + 1] = Y;
      }
    }
  }

  // Where each paw touches the ground, in local units (for tests and shadows).
  contacts() {
    return this.rig.legs.map((L, i) => {
      const Mf = this.M[L.first + 2];
      return { id: L.id, planted: this.feet[i].planted, x: mapX(Mf, L.toe[0], L.toe[1]), y: mapY(Mf, L.toe[0], L.toe[1]), lift: this.feet[i].lift, reached: this.legState[i].reached };
    });
  }

  // Joint values to compare with the limits in the data (degrees).
  joints() {
    const rig = this.rig, out = {};
    rig.bones.slice(0, rig.nPlain).forEach((b, i) => { out[b.id] = this.ch[i * 5]; });
    rig.legs.forEach((L, i) => { out[L.id] = this.legState[i].flex / DEG; });
    for (const c of this.chains) {
      const s = c.sim; let prev = null; let worst = 0;
      for (let k = 0; k < c.def.n; k++) {
        const a = Math.atan2(s.y[k + 1] - s.y[k], s.x[k + 1] - s.x[k]) - c.def.ang[k];
        if (prev != null) { let dA = (a - prev) / DEG; dA = ((dA + 540) % 360) - 180; if (Math.abs(dA) > Math.abs(worst)) worst = dA; }
        prev = a;
      }
      out[c.def.id] = worst;
    }
    return out;
  }

  // -------------------------------------------------------------------- draw
  // (x, y): where the feet stand, in the context's own units. scale: px per
  // local unit (see scaleFor). light: 'day' | 'dusk' or a light object.
  draw(ctx, x, y, scale, light) {
    if (scale) this.scale = scale; else scale = this.scale;
    if (this.alpha <= 0.003) return;
    const rig = this.rig, d = rig.data, L = getLight(light);
    const pal = d.palette[L.name] || d.palette.day;
    const flip = this.face < 0 ? -1 : 1;
    const sizePx = scale * rig.height;
    ctx.save();
    ctx.translate(x, y);
    if (this.alpha < 1) ctx.globalAlpha *= this.alpha;
    ctx.scale(scale * this.face, scale);

    // contact shadow first: one soft pool under the body, a darker touch under each planted paw
    const sh = d.shadow, spr = this.bake ? shadowSprite(L) : null;
    if (sh && spr) {
      const a0 = ctx.globalAlpha;
      if (this.bodyX || this.alt || this.hop) {
        // hoppers and fliers: the pool stays on the ground under the body and thins out with height
        const up = Math.max(0, -(this.ch[rig.chIndex['root.y']] - rig.stand[rig.chIndex['root.y']])) / (sh.fadeAt ?? rig.height);
        const k = 1 / (1 + up * 1.6), bx = sh.x + this.bodyX;
        ctx.globalAlpha = a0 * L.shadow.alpha * k;
        ctx.drawImage(spr, bx - sh.rx * (0.6 + 0.4 * k), sh.y - sh.ry * (0.6 + 0.4 * k), sh.rx * 2 * (0.6 + 0.4 * k), sh.ry * 2 * (0.6 + 0.4 * k));
      } else {
        ctx.globalAlpha = a0 * L.shadow.alpha;
        ctx.drawImage(spr, sh.x - sh.rx, sh.y - sh.ry, sh.rx * 2, sh.ry * 2);
      }
      for (let i = 0; i < rig.legs.length; i++) {
        const f = this.feet[i], Lg = rig.legs[i];
        const k = 1 - clamp((f.lift + (f.up || 0)) / (Lg.lift * 0.6), 0, 1);
        if (k <= 0) continue;
        ctx.globalAlpha = a0 * L.shadow.foot * k;
        ctx.drawImage(spr, f.x + sh.foot.dx - sh.foot.rx, Lg.toe[1] - sh.foot.ry + sh.foot.dy, sh.foot.rx * 2, sh.foot.ry * 2);
      }
      ctx.globalAlpha = a0;
    }

    const lx = L.dir[0] * flip, ly = L.dir[1];
    const ppu = scale * this.pixelRatio;
    const rimW = Math.max(L.rim, L.rimMinPx / ppu);
    for (const run of rig.runs) {
      if (run.minPx > sizePx) continue;
      const t = run.tones;
      if (run.rigid >= 0 && this.bake) {
        const b = bakeRun(rig, run, pal, L, ppu, flip);
        if (b) {
          const m = this.M[run.rigid];
          ctx.save();
          ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
          ctx.drawImage(b.canvas, b.x, b.y, b.w, b.h);
          ctx.restore();
          continue;
        }
      }
      fillSurface(ctx, (target) => { for (const i of run.parts) trace(target, rig.parts[i].ops, this.pts[i]); },
        { base: pal[t.base], hi: pal[t.hi], shade: pal[t.shade], rim: pal[t.rim], rimAbove: t.rimAbove }, lx, ly, rimW, L.shade * (t.shadeScale ?? 1), L.hi * (t.hiScale ?? 1),
        run.overlays && run.overlays.filter((o) => !(o.mark && o.minPx > sizePx)).map((o) => ({ color: pal[o.tone], mark: o.mark, hi: pal[o.hi], shade: pal[o.shade], build: (target) => trace(target, rig.parts[o.part].ops, this.pts[o.part]) })), L.rimDir[0] * flip, L.rimDir[1]);
    }
    if (this.puffs.length) {
      const a0 = ctx.globalAlpha;
      for (const p of this.puffs) {
        if (p.age < 0) continue;
        const k = p.age / p.life;
        ctx.globalAlpha = a0 * 0.55 * (1 - k) * Math.min(1, p.age / 0.08);
        ctx.fillStyle = pal[p.tone] || pal.dust || '#b59a7a';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + 1.4 * k), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = a0;
    }
    ctx.restore();
  }
}
