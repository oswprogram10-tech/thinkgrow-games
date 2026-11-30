// Swivel office chairs (회전 사무 의자): five-star base on twin-wheel casters, a gas lift with a bellows cover, a tilt box and
// lever under a piped, upholstered seat, two padded armrests and a tilted back. The sitter faces +z, the back is at -z.
// Variants: 0 curved wrap-around back panel (sky), 1 three upholstered slats (blush), 2 two bands, a lumbar and a top rail (sage).
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE as P, fabricTexture, paintTexture, metalTexture, labelTexture } from '../style.mjs';

const LOOKS = [
  { seat: P.sky, back: P.sky, arm: P.cream, base: P.charcoal, pipe: [150, 180, 198] },
  { seat: P.blush, back: P.lilac, arm: P.butter, base: P.charcoal, pipe: [205, 160, 168] },
  { seat: P.sage, back: P.mint, arm: P.cream, base: P.navy, pipe: [152, 174, 134] },
];
const c = (rgb) => [...rgb.map((v) => v / 255), 1];

export default async function make({ w: W, d: D, h: H, variant }) {
  const L = LOOKS[variant % LOOKS.length], style = variant % 3;
  const T = [], M = [];
  const tx = (p) => (T.push(p), T.length - 1), mt = (o) => (M.push(o), M.length - 1);
  const SEAT = mt({ name: 'Seat', texture: tx(fabricTexture(L.seat, { seed: 51 + variant })) });
  const BACK = mt({ name: 'Back', texture: tx(fabricTexture(L.back, { seed: 71 + variant })) });
  const ARM = mt({ name: 'Arm', texture: tx(paintTexture(L.arm, { seed: 91 + variant })) });
  const BASE = mt({ name: 'Base', texture: tx(paintTexture(L.base, { seed: 33 + variant, chips: 0.97 })) });
  const METAL = mt({ name: 'Chrome', texture: tx(metalTexture()) });
  const RUB = mt({ name: 'Rubber', color: [0.32, 0.31, 0.3, 1] });
  const DARK = mt({ name: 'Dark', color: [0.22, 0.22, 0.24, 1] });
  const PIPE = mt({ name: 'Piping', color: c(L.pipe) });
  const TAG = mt({ name: 'Tag', texture: tx(labelTexture([{ text: '선생님 의자', size: 34 }, { text: 'No.' + (variant + 3), size: 30, color: '#c0605a' }], { width: 260, height: 110, out: [128, 56], radius: 10 })) });
  const o1 = { res: 1, seg: 1 };

  const sY = H * 0.62, sw = W - 0.12, sd = D - 0.1, seatZ = 0.01;
  // ---- base: five arms, each with a stem and twin wheels, and a hub
  const R = Math.min(D / 1.809, W / 2 / 0.951) - 0.003;
  for (let i = 0; i < 5; i++) {
    const a = i * 72 + 90, ps = [];
    ps.push(roundedBox(BASE, R / 2 - 0.01, 0.083, 0, R - 0.03, 0.034, 0.048, 0.014, { seg: 2, res: 0.2 }));
    ps.push(cylinder(METAL, R - 0.045, 0.062, 0, 0.007, 0.03, { seg: 8, res: 1 }));
    for (const s of [-1, 1]) {
      ps.push(cylinder(RUB, R - 0.045, 0.026, s * 0.0105, 0.026, 0.012, { axis: 'z', seg: 14, bevel: 0.003, res: 1 }));
      ps.push(cylinder(METAL, R - 0.045, 0.026, s * 0.0185, 0.009, 0.004, { axis: 'z', seg: 8, res: 1 }));
    }
    ps.push(roundedBox(RUB, R - 0.045, 0.054, 0, 0.034, 0.012, 0.028, 0.004, o1)); // caster fork
    ps.forEach((p) => transform(p, { rotY: a }));
  }
  cylinder(BASE, 0, 0.092, 0, 0.05, 0.05, { seg: 20, bevel: 0.012, res: 1 });
  // ---- gas lift + bellows cover + tilt box + lever
  const colTop = sY - 0.115;
  cylinder(METAL, 0, (0.11 + colTop) / 2, 0, 0.024, colTop - 0.11, { seg: 14, res: 0.3 });
  cylinder(DARK, 0, (0.15 + colTop - 0.01) / 2, 0, 0.034, colTop - 0.16, { seg: 16, res: 0.3, bevel: 0.006 });
  for (let k = 0; k < 4; k++) cylinder(DARK, 0, 0.19 + k * ((colTop - 0.22) / 3), 0, 0.0375, 0.008, { seg: 16, res: 1, bevel: 0.003 });
  roundedBox(DARK, 0, sY - 0.105, -0.015, 0.2, 0.034, 0.22, 0.012, { seg: 2, res: 0.15 });
  cylinder(METAL, sw / 2 - 0.06, sY - 0.107, 0.02, 0.005, 0.07, { axis: 'x', seg: 8, res: 1 });
  roundedBox(DARK, sw / 2 - 0.02, sY - 0.107, 0.02, 0.012, 0.014, 0.04, 0.005, o1); // lever paddle
  cylinder(DARK, -sw / 2 + 0.06, sY - 0.107, 0.05, 0.008, 0.02, { axis: 'x', seg: 8, res: 1 }); roundedBox(DARK, -sw / 2 + 0.01, sY - 0.107, 0.05, 0.03, 0.012, 0.012, 0.004, o1);
  // ---- seat: plastic shell, cushion, piping round the top, waterfall front roll, rear label
  roundedBox(DARK, 0, sY - 0.082, seatZ, sw - 0.03, 0.022, sd - 0.03, 0.01, { seg: 2, res: 0.2 });
  roundedBox(SEAT, 0, sY - 0.04, seatZ, sw, 0.08, sd, 0.03, { uv: 0.4, seg: 3, res: 0.1 });
  const pi = 0.032, pp = (w, d, x, z) => roundedBox(PIPE, x, sY + 0.0008, z, w, 0.005, d, 0.0024, o1);
  pp(sw - 2 * pi, 0.005, 0, seatZ + sd / 2 - pi); pp(sw - 2 * pi, 0.005, 0, seatZ - sd / 2 + pi);
  pp(0.005, sd - 2 * pi, sw / 2 - pi, seatZ); pp(0.005, sd - 2 * pi, -sw / 2 + pi, seatZ);
  for (const s of [-1, 1]) roundedBox(PIPE, s * (sw / 2 - 0.0005), sY - 0.04, seatZ, 0.003, 0.004, sd - 0.06, 0.0015, o1); // seam on the sides
  roundedBox(PIPE, 0, sY - 0.04, seatZ + sd / 2 - 0.0005, sw - 0.06, 0.004, 0.003, 0.0015, o1);
  // ---- armrests: posts, a bracket under the seat, padded tops with a screw each
  const armY = sY + 0.17, ax = W / 2 - 0.034;
  roundedBox(DARK, 0, sY - 0.126, -0.02, 2 * ax, 0.022, 0.05, 0.008, o1); // U bracket under the seat
  for (const s of [-1, 1]) {
    roundedBox(ARM, s * ax, (sY - 0.126 + armY) / 2, -0.02, 0.026, armY - (sY - 0.126), 0.04, 0.01, { uv: 0.3, res: 0.2, seg: 1 });
    roundedBox(ARM, s * ax, armY + 0.014, 0.02, 0.07, 0.034, 0.27, 0.016, { uv: 0.3, res: 0.12, seg: 2 });
    roundedBox(DARK, s * ax, armY - 0.004, 0.02, 0.04, 0.008, 0.07, 0.003, o1);
    for (const dz of [-0.02, 0.02]) cylinder(METAL, s * ax, armY + 0.0275, 0.02 + dz * 2.2, 0.005, 0.003, { seg: 8, res: 1 });
    roundedBox(ARM, s * ax, armY - 0.06, -0.02, 0.03, 0.007, 0.05, 0.003, o1);
  }
  // ---- the back, tilted a few degrees
  const bTop = H - 0.004, bBot = sY + 0.02, bh = bTop - bBot, bz = seatZ - sd / 2 + 0.01, tilt = -7, pivot = [0, sY, bz];
  const tilted = (part) => transform(part, { rotX: tilt, about: pivot });
  // spine: a flat steel bar from the tilt box up behind the back
  tilted(roundedBox(DARK, 0, sY + 0.12, bz - 0.04, 0.05, 0.3, 0.02, 0.008, o1)); tilted(roundedBox(DARK, 0, sY - 0.03, bz - 0.0, 0.05, 0.1, 0.024, 0.008, o1));
  if (style === 0) { // one curved panel: a middle piece and two wrapped sides
    const mw = sw - 0.17;
    tilted(roundedBox(BACK, 0, bBot + bh / 2, bz, mw, bh, 0.05, 0.02, { uv: 0.4, seg: 3, res: 0.08 }));
    for (const s of [-1, 1]) { const p = roundedBox(BACK, s * (mw / 2 + 0.034), bBot + bh / 2 - 0.006, bz + 0.012, 0.085, bh - 0.02, 0.05, 0.02, { uv: 0.4, seg: 2, res: 0.1 }); transform(p, { rotY: s * 22, about: [s * (mw / 2 + 0.034), bBot, bz] }); tilted(p); }
    for (const s of [-1, 1]) tilted(roundedBox(PIPE, s * (mw / 2 - 0.0), bBot + bh / 2, bz + 0.0255, 0.004, bh - 0.06, 0.004, 0.0018, o1));
    tilted(roundedBox(PIPE, 0, bTop - 0.03, bz + 0.0255, mw - 0.06, 0.004, 0.004, 0.0018, o1));
    tilted(roundedBox(PIPE, 0, bBot + 0.04, bz + 0.0255, mw - 0.06, 0.004, 0.004, 0.0018, o1));
    // rear tag
    const tg = decal(TAG, 0, bBot + bh * 0.3, bz - 0.0255, 0.1, 0.05, '-z'); tilted(tg);
  } else if (style === 1) { // three slats
    const sl = (W - 0.2) / 3;
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * (sl + 0.018), part = roundedBox(BACK, x, bBot + bh / 2 + 0.01 * (i === 1 ? 1 : 0), bz, sl, bh - 0.02 + (i === 1 ? 0.02 : 0), 0.035, 0.015, { uv: 0.3, seg: 2, res: 0.1 });
      tilted(part);
      tilted(roundedBox(PIPE, x, bBot + bh / 2 + 0.01 * (i === 1 ? 1 : 0), bz + 0.0178, 0.004, bh - 0.08, 0.003, 0.0014, o1));
    }
    for (const dy of [bBot + 0.05, bTop - 0.045]) tilted(roundedBox(ARM, 0, dy, bz - 0.027, W - 0.2, 0.024, 0.016, 0.006, { uv: 0.3, res: 0.2, seg: 1 })); // wooden-look cross rails behind
    tilted(decal(TAG, 0, bBot + bh * 0.5, bz - 0.0183, 0.1, 0.05, '-z'));
  } else { // two bands + lumbar roll + a top rail
    const bw = W - 0.16;
    tilted(roundedBox(BACK, 0, bTop - 0.07, bz, bw, 0.14, 0.032, 0.014, { uv: 0.4, seg: 2, res: 0.1 }));
    tilted(roundedBox(BACK, 0, bBot + 0.06, bz + 0.005, bw - 0.04, 0.1, 0.034, 0.016, { uv: 0.4, seg: 2, res: 0.1 }));
    tilted(roundedBox(PIPE, 0, bTop - 0.07, bz + 0.0165, bw - 0.05, 0.004, 0.004, 0.0018, o1)); tilted(roundedBox(PIPE, 0, bBot + 0.06, bz + 0.0225, bw - 0.08, 0.004, 0.004, 0.0018, o1));
    for (const s of [-1, 1]) tilted(roundedBox(ARM, s * (bw / 2 - 0.012), (bTop + bBot) / 2, bz - 0.005, 0.024, bh, 0.026, 0.01, { uv: 0.3, res: 0.2, seg: 1 })); // side uprights
    tilted(roundedBox(ARM, 0, bTop - 0.005, bz - 0.0, bw + 0.03, 0.024, 0.04, 0.011, { uv: 0.3, res: 0.2, seg: 2 })); // top rail
    tilted(decal(TAG, 0, bTop - 0.07, bz - 0.0165, 0.1, 0.05, '-z'));
    for (const s of [-1, 1]) tilted(cylinder(METAL, s * (bw / 2 - 0.012), bTop - 0.07, bz + 0.0145, 0.005, 0.003, { axis: 'z', seg: 8, res: 1 }));
  }
  const textures = await Promise.all(T);
  return { materials: M, textures };
}
