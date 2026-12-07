// Wave pendulum (길이가 다른 진자 전시대): a mint post-and-beam frame on a wooden deck with seven coloured bobs on V
// strings (one string to each top beam, so each swings front-to-back, the same way). The lengths are progressive and
// follow the pendulum-wave rule: period T ~ 1/(N0+i), so L_i = L0 * (N0/(N0+i))^2 with N0 = 20 (longest on the left,
// shortest on the right; the bobs hang on a smooth curve). Details: eyelets, bolts, gussets, side rails, a ruler on
// the front-left post, numbered track strip and a start bar on the deck, a slanted info board, rubber feet.
// Front +z (the row of bobs runs along x).
import { roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, labelTexture, drawing } from '../../style.mjs';
import { sphere, tube, flat } from './_sci.mjs';

// (a rainbow of deeper pastels, so each bob reads from across the room)
const BOBS = [[226, 124, 112], [238, 164, 104], [236, 206, 98], [140, 196, 128], [96, 172, 190], [112, 140, 206], [172, 130, 200]];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export default async function make({ w: W, d: D, h: H }) {
  const DECK = 0, PAINT = 1, RUBBER = 2, BRASS = 3, STRING = 4, SIGN = 5, STRIP = 6, RULER = 7, BEAM = 8, BOB = 9; // bobs 9..15
  const foot = 0.014, yd = 0.064, px = 0.46, pz = D / 2 - 0.05, post = 0.04;
  // deck: rubber feet, mint skirt, birch top plank
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(RUBBER, sx * (W / 2 - 0.06), foot / 2, sz * (D / 2 - 0.06), 0.022, foot, { seg: 10, bevel: 0.003, res: 1 });
  roundedBox(PAINT, 0, (foot + 0.046) / 2, 0, W, 0.032, D, 0.01, { seg: 2, res: 0.3, uv: 0.5 });
  roundedBox(DECK, 0, (0.046 + yd) / 2, 0, W - 0.02, yd - 0.046, D - 0.02, 0.006, { seg: 2, res: 0.3, uv: 0.8 });
  // frame: four posts, top beams along x, top end ties along z, low side rails, gussets, bolts, a ruler
  const top = H - 0.02;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(PAINT, sx * px, (yd + H - 0.04) / 2, sz * pz, post, H - 0.04 - yd, post, 0.008, { seg: 1, res: 0.4, uv: 0.3 });
    cylinder(BRASS, sx * px, top, sz * (pz + post / 2 + 0.0012), 0.0085, 0.003, { axis: 'z', seg: 8, res: 1 }); // bolt heads
    const g = tube(PAINT, [[sx * px, top - 0.2, sz * pz], [sx * px, top - 0.015, sz * (pz - 0.16)]], 0.009, { seg: 6 }); flat(g);
  }
  for (const sz of [-1, 1]) roundedBox(BEAM, 0, top, sz * pz, 2 * px + post + 0.02, 0.04, 0.05, 0.01, { seg: 2, res: 0.2, uv: 0.5 });
  for (const sx of [-1, 1]) {
    roundedBox(PAINT, sx * px, top, 0, post, 0.04, 2 * pz - post, 0.008, { seg: 1, res: 0.3, uv: 0.3 });
    roundedBox(PAINT, sx * px, 0.3, 0, 0.026, 0.03, 2 * pz - post, 0.007, { seg: 1, res: 0.3, uv: 0.3 });
  }
  decal(RULER, -px, 0.62, pz + post / 2 + 0.0008, 0.026, 1.12, '+z');
  // pendulums
  const r = 0.042, ys = top - 0.02 - 0.008, drop0 = 1.07, N0 = 20;
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.115, drop = drop0 * Math.pow(N0 / (N0 + i), 2), yAttach = ys - drop, yc = yAttach - 0.006 - r;
    sphere(BOB + i, x, yc, 0, r, r, r, { seg: 16, rings: 10 });
    cylinder(BRASS, x, yc + r + 0.003, 0, 0.0045, 0.008, { seg: 6, res: 1 });
    for (const sz of [-1, 1]) {
      cylinder(BRASS, x, top - 0.02 - 0.004, sz * pz, 0.0035, 0.008, { seg: 6, res: 1 });
      flat(tube(STRING, [[x, yAttach, 0], [x, ys, sz * pz]], 0.0017, { seg: 4, caps: false }));
    }
  }
  // deck: numbered track strip under the bobs, a start bar with two rests
  decal(STRIP, 0, yd + 0.0012, 0, 0.82, 0.06, 'up');
  cylinder(BEAM, -0.16, yd + 0.016, D / 2 - 0.085, 0.011, 0.6, { axis: 'x', seg: 10, bevel: 0.004, res: 1 });
  for (const x of [-0.4, 0.04]) roundedBox(PAINT, x, yd + 0.008, D / 2 - 0.085, 0.02, 0.016, 0.03, 0.005, { seg: 1, res: 1 });
  // slanted info board at the front right of the deck, leaning back on two rods
  const bx = 0.3, bz = D / 2 - 0.1, tilt = -38, bh = 0.17, about = [bx, yd, bz];
  const board = roundedBox(PAINT, bx, yd + bh / 2, bz, 0.34, bh, 0.014, 0.005, { seg: 1, res: 1, uv: 0.3 });
  const face = decal(SIGN, bx, yd + bh / 2, bz + 0.0075, 0.32, 0.15, '+z');
  flat(board); for (const p of [board, face]) transform(p, { rotX: tilt, about });
  for (const sx of [-1, 1]) {
    const hold = [bx + sx * 0.13, yd + 0.0946, bz - 0.074 - 0.007], t = [bx + sx * 0.13, yd + 0.004, bz - 0.15];
    flat(tube(PAINT, [t, hold], 0.007, { seg: 6 }));
  }
  const lab = (c) => hex(c);
  const pal = BOBS.map(lab), ticks = [];
  for (let k = 0; k <= 56; k++) ticks.push(`<line x1="${k % 5 ? 20 : 8}" y1="${12 + k * 10}" x2="32" y2="${12 + k * 10}" stroke="#7a6f62" stroke-width="${k % 5 ? 2 : 3}"/>`);
  const strip = BOBS.map((c, i) => `<circle cx="${256 + (i - 3) * 71.8}" cy="19" r="15" fill="${pal[i]}" stroke="#fffaf0" stroke-width="3"/><text x="${256 + (i - 3) * 71.8}" y="26" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="#5d5144">${i + 1}</text>`).join('');
  return {
    materials: [
      { name: 'Deck', texture: 0 }, { name: 'Paint', texture: 1 }, { name: 'Rubber', color: [0.32, 0.31, 0.3, 1] }, { name: 'Brass', color: [0.81, 0.69, 0.44, 1] },
      { name: 'String', color: [0.35, 0.34, 0.33, 1] }, { name: 'Sign', texture: 2 }, { name: 'Strip', texture: 3 }, { name: 'Ruler', texture: 4 }, { name: 'Beam', texture: 5 },
      ...BOBS.map((c, i) => ({ name: 'Bob' + (i + 1), color: c.map((v) => Math.pow(v / 255, 2.2)).concat(1) })),
    ],
    textures: [
      await woodTexture('birch', { size: 256 }), await paintTexture(PALETTE.mint),
      await labelTexture([{ text: '길이가 다른 진자', size: 40, color: '#4d6f66' }, { text: '줄이 길수록 천천히', size: 28 }, { text: '짧을수록 빨리 흔들려요', size: 28 }, { text: '1번이 가장 길어요', size: 22, color: '#9a8c7a' }], { width: 340, height: 160, out: [340, 160], border: '#9fd0c0' }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="38"><rect width="512" height="38" rx="14" fill="#fff6e4" opacity="0.92"/><line x1="20" y1="19" x2="492" y2="19" stroke="#d8c9ae" stroke-width="2" stroke-dasharray="6 5"/>${strip}</svg>`, 512, 38),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="600"><rect width="40" height="600" fill="#fff6e4"/>${ticks.join('')}</svg>`, 40, 600),
      await woodTexture('oak', { size: 256 }),
    ],
  };
}
