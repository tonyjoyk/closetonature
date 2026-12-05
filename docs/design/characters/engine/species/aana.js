// Aana (guide; Malayalam for elephant). An elephant calf: a big round head,
// short trunk, no tusks, a fuzz of hair on top. Poses: walking, peeking over
// an edge, and holding up a sign with blank space for text.
import { makeElephant } from './elephant.js';
import { blob, fillPath, shadeGrad, rimLight, eye, tintPalette, taperedPath, softSpot, clipFill, pcss } from '../shading.js';
import { TAU } from '../util.js';
import { chain } from './common.js';

// The sign: a paper board on a wooden post, held up by the curled trunk.
// Its blank text area, in the character's local units, is left in s.signBox.
function drawSign(ctx, s, light, pal, tr, layer) {
  const tip = tr[tr.length - 2];
  const post = { x: tip.x + 2, y: tip.y };
  const W = 92, H = 52;
  const board = { x: post.x - W * 0.42, y: post.y - 30 - H };
  if (layer === 'back') {
    // post behind the trunk, then the board
    fillPath(ctx, '#8a6a4a', () => ctx.roundRect(post.x - 1.8, board.y + H - 4, 3.6, post.y - board.y - H + 18, 1.5));
    fillPath(ctx, 'rgba(0,0,0,0.12)', () => ctx.roundRect(board.x + 1.5, board.y + 2.5, W, H, 4));
    fillPath(ctx, '#fbfaf5', () => ctx.roundRect(board.x, board.y, W, H, 4));
    shadeGrad(ctx, light, () => ctx.roundRect(board.x, board.y, W, H, 4), board.x, board.y + H, board.x, board.y + H - 14, 0.12);
    rimLight(ctx, light, () => ctx.roundRect(board.x, board.y, W, H, 4), 1.2, 0.8);
    // where the text goes (left blank), as the character's local coordinates
    const m0 = s._outerT;
    if (m0 && ctx.getTransform) {
      const M = m0.inverse().multiply(ctx.getTransform());
      const a = M.transformPoint(new DOMPoint(board.x + 6, board.y + 6));
      const b = M.transformPoint(new DOMPoint(board.x + W - 6, board.y + H - 6));
      s.signBox = { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
    }
  }
}

const aana = makeElephant({
  id: 'aana', name: 'Aana', ml: 'ആന', meaning: 'elephant', role: 'guide',
  blurb: 'Gentle and steady. Shows the way when the map is empty.',
  calf: true, tusks: false, head: 1.3, trunkLen: 1,
  palette: { skin: '#8d837d', ear: '#857a74', earRim: '#a99c94', belly: '#756b66', hair: '#3f3734', lip: '#8a6762' },
  drawSign,
  poses: {
    walk: { speed: 30, psi: 0.15 },
    peek: { speed: 0, pose: 'peek' },
    sign: { speed: 0, pose: 'sign' },
  },
});

// Peeking over an edge (y = 0), seen from the front: domed head, both ears,
// eyes looking up, and the trunk hooked over the edge.
function drawPeek(ctx, s, light, pal) {
  const bob = Math.sin(s.t * 1.2) * 0.8;
  ctx.save();
  ctx.translate(0, bob);
  ctx.save(); ctx.beginPath(); ctx.rect(-120, -120, 240, 120 - bob); ctx.clip();
  for (const side of [-1, 1]) {
    const ear = () => blob(ctx, [[side * 20, -28], [side * 30, -33], [side * 42, -29], [side * 49, -16], [side * 47, 0], [side * 39, 12], [side * 30, 8], [side * 22, -6]]);
    fillPath(ctx, pal.ear, ear);
    shadeGrad(ctx, light, ear, side * 18, 0, side * 46, 0, 0.0);
    shadeGrad(ctx, light, ear, side * 50, 0, side * 30, 0, 0.3);
    softSpot(ctx, ear, side * 34, -28, 14, pal.rgb.earRim, 0.5);
    rimLight(ctx, light, ear, 1.5, 0.8);
  }
  const head = () => blob(ctx, [[-22, 8], [-27, -12], [-22, -32], [-11, -42], [0, -39], [11, -42], [22, -32], [27, -12], [22, 8]]);
  fillPath(ctx, pal.skin, head);
  softSpot(ctx, head, -6, -38, 22, pal.rgb.earRim, 0.4);
  shadeGrad(ctx, light, head, 0, 6, 0, -12, 0.35);
  rimLight(ctx, light, head, 1.8, 1);
  // hair tuft
  ctx.strokeStyle = pal.hair; ctx.lineWidth = 0.8; ctx.globalAlpha = 0.5;
  for (const [x, a] of [[-8, -0.4], [-3, -0.15], [2, 0.1], [7, 0.35], [-12, -0.6], [11, 0.55]]) {
    ctx.beginPath(); ctx.moveTo(x, -39); ctx.quadraticCurveTo(x + Math.sin(a) * 2, -41.5, x + Math.sin(a) * 4, -44); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // eyes looking up
  for (const x of [-12, 12]) {
    fillPath(ctx, pcss(pal, 'belly', 0.45), () => ctx.ellipse(x, -21, 5.6, 4.8, 0, 0, TAU));
    eye(ctx, x + (x < 0 ? 0.5 : -0.5), -21.5, 3.8, { blink: s.blink, dark: pal.eye });
  }
  ctx.restore();
  // trunk down the middle and hooked over the edge
  const tr = [{ x: 0, y: -14 }, { x: 0.5, y: -6 }, { x: 1, y: 0 }, { x: 3, y: 5 }, { x: 8, y: 7 }];
  const trunk = () => taperedPath(ctx, tr, [15, 13, 11, 10, 9], true, true);
  fillPath(ctx, pal.skin, trunk);
  shadeGrad(ctx, light, trunk, -8, 0, 4, 0, 0.3);
  ctx.save(); ctx.beginPath(); trunk(); ctx.clip();
  ctx.strokeStyle = pcss(pal, 'belly', 0.35); ctx.lineWidth = 1;
  for (const y of [-10, -6, -2]) { ctx.beginPath(); ctx.moveTo(-6, y); ctx.quadraticCurveTo(0, y + 1.5, 6, y); ctx.stroke(); }
  ctx.restore();
  rimLight(ctx, light, trunk, 1.4, 1);
  ctx.restore();
}

const baseDraw = aana.draw;
aana.draw = (ctx, s, light) => {
  const pal = tintPalette(aana.id, aana.palette, light);
  if (s.pose === 'peek') return drawPeek(ctx, s, light, pal);
  if (ctx.getTransform) s._outerT = ctx.getTransform();
  return baseDraw(ctx, s, light);
};
void chain;

export default aana;
