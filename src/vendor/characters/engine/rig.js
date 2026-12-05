// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/v2/engine/rig.js (commit 6408bfe).
// Turns a species file (schema 1) into a rig the runtime can animate:
// bone tables, pose channels, and for every outline point the one or two
// bones it follows and how much (2D skinning).
import { parsePath, flatten, polylines, signedArea, reversePath } from './path.js';
import { smooth, DEG } from './util.js';

export const SCHEMA = 1;
const BONE_CH = ['rot', 'x', 'y', 'sx', 'sy'];

export function compile(data) {
  if (data.schema !== SCHEMA) throw new Error(`character data: schema ${data.schema} is not supported (need ${SCHEMA})`);
  const rig = { data, id: data.id, height: data.height };

  // ---- bones (plain bones first, then the segments of legs and chains)
  const bones = [];
  const boneIndex = {};
  const addBone = (id, parent, pivot, extra = {}) => {
    if (id in boneIndex) throw new Error(`duplicate bone ${id}`);
    if (parent != null && !(parent in boneIndex)) throw new Error(`bone ${id}: parent ${parent} must come first`);
    boneIndex[id] = bones.length;
    bones.push({ id, parent: parent == null ? -1 : boneIndex[parent], pivot, ...extra });
  };
  for (const b of data.bones) addBone(b.id, b.parent, b.pivot, { limit: b.limit || null, plain: true });
  rig.nPlain = bones.length;

  // ---- pose channels
  const channels = [];
  const chIndex = {};
  const addCh = (name) => { chIndex[name] = channels.length; channels.push(name); };
  for (const b of data.bones) for (const c of BONE_CH) addCh(`${b.id}.${c}`);

  // ---- legs: three bones each (upper, lower, foot), driven by the gait and IK
  const skinChains = {};
  rig.legs = (data.legs || []).map((L) => {
    const { hip, knee, ankle, toe } = L.joints;
    const first = bones.length;
    addBone(`${L.id}.upper`, L.parent, hip);
    addBone(`${L.id}.lower`, `${L.id}.upper`, knee);
    addBone(`${L.id}.foot`, `${L.id}.lower`, ankle);
    const sole = [ankle[0], toe[1]];
    skinChains[L.id] = { bones: [first, first + 1, first + 2], joints: [hip, knee, ankle, sole], blend: L.blend || [8, 4] };
    return {
      id: L.id, parent: boneIndex[L.parent], first, hip, knee, ankle, toe, tuck: L.tuck || null, tuckRot: L.tuckRot ?? 0,
      l1: Math.hypot(knee[0] - hip[0], knee[1] - hip[1]), l2: Math.hypot(ankle[0] - knee[0], ankle[1] - knee[1]),
      a1: Math.atan2(knee[1] - hip[1], knee[0] - hip[0]), a2: Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]),
      bend: L.bend ?? 1, offset: data.gait.offsets[L.id] ?? 0, limit: L.limit || null,
      lift: L.lift ?? data.gait.lift ?? 6, fold: (L.fold ?? 30) * DEG, heel: (L.heel ?? 25) * DEG,
    };
  });

  // ---- chains: Verlet ropes (trunk, tail); each segment is a bone
  rig.chains = (data.chains || []).map((C) => {
    const first = bones.length;
    const n = C.joints.length - 1;
    const len = [], ang = [];
    for (let k = 0; k < n; k++) {
      const a = C.joints[k], b = C.joints[k + 1];
      addBone(`${C.id}.${k}`, k ? `${C.id}.${k - 1}` : C.parent, a);
      len.push(Math.hypot(b[0] - a[0], b[1] - a[1])); ang.push(Math.atan2(b[1] - a[1], b[0] - a[0]));
      addCh(`${C.id}.${k}`);
    }
    skinChains[C.id] = { bones: Array.from({ length: n }, (_, k) => first + k), joints: C.joints, blend: C.blend ?? null };
    return { id: C.id, parent: boneIndex[C.parent], first, n, joints: C.joints, len, ang, ch0: chIndex[`${C.id}.0`], opts: C, limit: C.limit || null };
  });
  // legs can also be posed: `legs: { legNF: { x, y, rot, home } }` in a pose moves that paw from where the gait
  // put it (local units, degrees), so an idle clip can lift a hand to groom or step a foot forward to sit.
  // home (0..1) first brings the paw to its rest spot under the body, so the pose is the same wherever the walk stopped.
  for (const L of rig.legs) { for (const c of ['x', 'y', 'rot', 'home']) addCh(`${L.id}:${c}`); L.cx = chIndex[`${L.id}:x`]; }
  rig.bones = bones; rig.boneIndex = boneIndex;

  // ---- parts
  rig.parts = data.parts.map((p) => compilePart(p, rig, skinChains, addCh, chIndex));
  rig.partIndex = Object.fromEntries(rig.parts.map((p, i) => [p.id, i]));
  rig.channels = channels; rig.chIndex = chIndex; rig.nCh = channels.length;

  // surfaces: consecutive parts on the same surface are filled as one silhouette
  rig.runs = [];
  for (let i = 0; i < rig.parts.length; i++) {
    const p = rig.parts[i];
    if (p.over) {
      // an overlay: painted on top of the latest run of that surface, clipped to it
      const host = [...rig.runs].reverse().find((r) => r.surface === p.over) || fail(`part ${p.id}: no surface ${p.over} before it`);
      const os = data.surfaces[p.surface] || fail(`part ${p.id}: unknown surface ${p.surface}`);
      // a surface with `mark: true` is a marking of the coat (saddle, stocking edge): see shading.js
      (host.overlays ||= []).push({ part: i, tone: os.base, minPx: p.minPx || 0, ...(os.mark ? { mark: true, hi: os.hi, shade: os.shade } : null) });
      continue;
    }
    const last = rig.runs[rig.runs.length - 1];
    if (last && last.surface === p.surface && last.minPx === p.minPx) last.parts.push(i);
    else rig.runs.push({ surface: p.surface, minPx: p.minPx, parts: [i], tones: data.surfaces[p.surface] });
    if (!data.surfaces[p.surface]) throw new Error(`part ${p.id}: unknown surface ${p.surface}`);
  }
  for (const r of rig.runs) {
    const ps = r.parts.map((i) => rig.parts[i]);
    const b = ps[0].rigid;
    r.rigid = b >= 0 && !r.overlays && ps.every((p) => p.rigid === b && !p.shapes.length) ? b : -1;
    r.key = ps.map((p) => p.id).join('+');
  }

  // ---- poses
  const vec = (spec) => poseVector(spec, rig);
  rig.poses = {};
  for (const [name, spec] of Object.entries(data.poses)) if (!Array.isArray(spec)) rig.poses[name] = vec(spec);
  const resolve = (p) => (typeof p === 'string' ? (rig.poses[p] || fail(`unknown pose ${p}`)) : vec(p));
  rig.stand = rig.poses.stand || new Float32Array(rig.nCh);
  rig.walk = (data.poses.walk || []).map((k) => ({ at: k.at, v: resolve(k.pose) })).sort((a, b) => a.at - b.at);
  rig.clips = {};
  for (const [name, c] of Object.entries(data.clips || {})) {
    const keys = c.keys.map((k) => ({ t: k.t, v: resolve(k.pose), ease: k.ease || 'smooth' })).sort((a, b) => a.t - b.t);
    rig.clips[name] = { name, kind: c.kind || 'idle', weight: c.weight ?? 1, dur: keys[keys.length - 1].t, keys, fx: c.fx || [] };
  }
  rig.springs = Object.entries(data.springs || {}).map(([id, s]) => ({ id, ...s, ch: chIndex[s.channel] ?? fail(`spring ${id}: unknown channel ${s.channel}`) }));
  return rig;
}

const fail = (m) => { throw new Error(m); };

function poseVector(spec, rig) {
  const v = new Float32Array(rig.nCh);
  const set = (name, val) => { const i = rig.chIndex[name]; if (i == null) fail(`pose: unknown channel ${name}`); v[i] = val; };
  for (const [bone, o] of Object.entries(spec.bones || {})) for (const [k, val] of Object.entries(o)) set(`${bone}.${k}`, val);
  for (const [chain, arr] of Object.entries(spec.chains || {})) arr.forEach((a, k) => set(`${chain}.${k}`, a));
  for (const [m, w] of Object.entries(spec.morph || {})) set(m, w);
  for (const [leg, o] of Object.entries(spec.legs || {})) for (const [k, val] of Object.entries(o)) set(`${leg}:${k}`, val);
  return v;
}

function compilePart(p, rig, skinChains, addCh, chIndex) {
  let cmds = parsePath(p.d);
  const area = signedArea(polylines(...Object.values(flatten(cmds)))[0]);
  const flip = area < 0; // make every outline wind the same way
  if (flip) cmds = reversePath(cmds);
  const { ops, pts } = flatten(cmds);
  const n = pts.length / 2;
  const i0 = new Int16Array(n), i1 = new Int16Array(n), w1 = new Float32Array(n);
  let rigid = -1;
  const bind = p.bind;
  const bone = (id) => rig.boneIndex[id] ?? fail(`part ${p.id}: unknown bone ${id}`);
  if (typeof bind === 'string') {
    rigid = bone(bind); i0.fill(rigid); i1.fill(rigid);
  } else if (bind.weights) {
    // explicit: one [bone, weight, otherBone] per point
    if (flip) fail(`part ${p.id}: explicit weights need a clockwise outline`);
    bind.weights.forEach(([a, w, b], k) => { i0[k] = bone(a); i1[k] = bone(b ?? a); w1[k] = 1 - (w ?? 1); });
  } else if (bind.blend) {
    // gradient between two bones along the line from -> to
    const [a, b] = bind.blend.map(bone);
    const [fx, fy] = bind.from, [tx, ty] = bind.to;
    const dx = tx - fx, dy = ty - fy, dd = dx * dx + dy * dy;
    for (let k = 0; k < n; k++) {
      const t = ((pts[k * 2] - fx) * dx + (pts[k * 2 + 1] - fy) * dy) / dd;
      i0[k] = a; i1[k] = b; w1[k] = smooth(Math.min(1, Math.max(0, t)));
    }
  } else if (bind.chain) {
    const ch = skinChains[bind.chain] || fail(`part ${p.id}: unknown chain ${bind.chain}`);
    for (let k = 0; k < n; k++) chainWeights(ch, pts[k * 2], pts[k * 2 + 1], k, i0, i1, w1);
  } else fail(`part ${p.id}: bad bind`);

  // morph targets: same commands, different coordinates (point-by-point blend)
  const shapes = Object.entries(p.shapes || {}).map(([name, d]) => {
    let c2 = parsePath(d);
    if (flip) c2 = reversePath(c2);
    const f = flatten(c2);
    if (f.ops !== ops) fail(`part ${p.id}: shape ${name} must have the same commands as the base outline`);
    const delta = new Float32Array(pts.length);
    for (let k = 0; k < pts.length; k++) delta[k] = f.pts[k] - pts[k];
    const chName = `${p.follows || p.id}:${name}`; // follows: reuse another part's morph channels
    if (!(chName in chIndex)) addCh(chName);
    return { name, delta, ch: chIndex[chName] };
  });
  return { id: p.id, surface: p.surface, over: p.over || null, minPx: p.minPx || 0, ops, rest: pts, n, i0, i1, w1, rigid, shapes };
}

// Closest point on the chain's rest polyline gives a distance along it; near
// a joint the point is shared between the two bones that meet there.
function chainWeights(ch, x, y, k, i0, i1, w1) {
  const J = ch.joints, nb = ch.bones.length;
  let best = Infinity, s = 0, acc = 0;
  const S = [0];
  for (let j = 0; j < J.length - 1; j++) {
    const ax = J[j][0], ay = J[j][1], dx = J[j + 1][0] - ax, dy = J[j + 1][1] - ay;
    const len = Math.hypot(dx, dy);
    let t = ((x - ax) * dx + (y - ay) * dy) / (len * len);
    // the ends extend without limit so caps follow the end bones
    if (j > 0) t = Math.max(0, t);
    if (j < J.length - 2) t = Math.min(1, t);
    const px = ax + dx * t, py = ay + dy * t;
    const d = (x - px) ** 2 + (y - py) ** 2;
    if (d < best) { best = d; s = acc + len * t; }
    acc += len; S.push(acc);
  }
  let seg = 0;
  while (seg < nb - 1 && s > S[seg + 1]) seg++;
  i0[k] = i1[k] = ch.bones[seg]; w1[k] = 0;
  for (let j = 1; j < nb; j++) {
    const b = Array.isArray(ch.blend) ? ch.blend[j - 1] : (ch.blend ?? Math.min(S[j] - S[j - 1], S[j + 1] - S[j]) / 2);
    if (Math.abs(s - S[j]) < b) {
      i0[k] = ch.bones[j - 1]; i1[k] = ch.bones[j];
      w1[k] = smooth((s - S[j] + b) / (2 * b));
      break;
    }
  }
}
