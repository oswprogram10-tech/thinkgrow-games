// Sofas (2인 소파 = variants 0-2, 3인 소파 = variants 3-5): upholstered base, rolled arms with piping, loose seat cushions with
// a tufted button and piped top edge, a tall back (loose back cushions / tufted back / channel-stitched), wooden or brass-capped
// feet, a printed throw pillow, a plaid blanket over one arm and a sewn label at the back. The seat faces +z, the back is at -z.
// Styles: 0 balanced (loose back cushions, tapered legs), 1 modular (one more, narrower cushion, tufted back, block feet), 2 reinforced (wood plinth, wood arm caps, channel back).
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE as P, woodTexture, fabricTexture, labelTexture, drawing } from '../style.mjs';

const LOOKS = [
  { fab: P.sky, fab2: [196, 222, 236], pipe: [140, 172, 192], wood: 'oak', pillow: ['#e7a3a3', '#fffaf0'] },
  { fab: P.blush, fab2: [244, 208, 212], pipe: [204, 150, 158], wood: 'birch', pillow: ['#b9d3c8', '#fffaf0'] },
  { fab: P.sage, fab2: [208, 222, 192], pipe: [146, 168, 128], wood: 'walnut', pillow: ['#f0de9e', '#fffaf0'] },
  { fab: P.lilac, fab2: [222, 212, 238], pipe: [168, 156, 196], wood: 'walnut', pillow: ['#b0d0e0', '#fffaf0'] },
  { fab: P.peach, fab2: [248, 218, 200], pipe: [214, 160, 132], wood: 'oak', pillow: ['#9fc4c2', '#fffaf0'] },
  { fab: P.mint, fab2: [204, 232, 220], pipe: [142, 186, 166], wood: 'birch', pillow: ['#e7a3a3', '#fffaf0'] },
];
const c = (rgb) => [...rgb.map((v) => v / 255), 1];

export default async function make({ w: W, d: D, h: H, variant }) {
  const L = LOOKS[variant % LOOKS.length], style = variant % 3, seats = variant < 3 ? 2 : 3, T = [], M = [];
  const tx = (p) => (T.push(p), T.length - 1), mt = (o) => (M.push(o), M.length - 1);
  const FAB = mt({ name: 'Fabric', texture: tx(fabricTexture(L.fab, { seed: 51 + variant })) });
  const FAB2 = mt({ name: 'Cushion', texture: tx(fabricTexture(L.fab2, { seed: 77 + variant })) });
  const WOOD = mt({ name: 'Wood', texture: tx(woodTexture(L.wood, { seed: 5 + variant, size: 256 })) });
  const PIPE = mt({ name: 'Piping', color: c(L.pipe) });
  const BRASS = mt({ name: 'Brass', color: c(P.brass) });
  const DARK = mt({ name: 'Dark', color: [0.22, 0.22, 0.24, 1] });
  const col = (rgb) => mt({ name: 'Item', color: c(rgb) });
  const o1 = { res: 1, seg: 1 };

  const aw = 0.15, legH = 0.1, baseTop = 0.3, seatTop = 0.45, armTop = 0.64, depthBack = 0.15;
  const inW = W - 2 * aw, nC = style === 1 ? seats + 1 : seats, cw = inW / nC;
  const zFront = D / 2, zBack = -D / 2 + depthBack, cd = zFront - zBack - 0.01;

  // ---- feet / plinth
  if (style === 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * (W / 2 - 0.1), z = sz * (D / 2 - 0.1);
      cylinder(WOOD, x, (legH + 0.006) / 2, z, 0.028, legH + 0.006, { seg: 14, bevel: 0.006, res: 0.1, uv: 0.4 });
      cylinder(BRASS, x, 0.004, z, 0.03, 0.008, { seg: 14, res: 1 });
    }
    if (W > 1.9) cylinder(WOOD, 0, (legH + 0.006) / 2, D / 2 - 0.1, 0.028, legH + 0.006, { seg: 14, bevel: 0.006, res: 0.1, uv: 0.4 });
  } else if (style === 1) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      roundedBox(WOOD, sx * (W / 2 - 0.1), legH / 2, sz * (D / 2 - 0.1), 0.06, legH + 0.004, 0.06, 0.01, { uv: 0.4, res: 0.1, seg: 1 });
      roundedBox(DARK, sx * (W / 2 - 0.1), 0.006, sz * (D / 2 - 0.1), 0.064, 0.012, 0.064, 0.005, o1);
    }
  } else {
    roundedBox(WOOD, 0, 0.05, 0, W - 0.04, 0.09, D - 0.04, 0.012, { uv: 0.6, res: 0.2, seg: 2 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) roundedBox(DARK, sx * (W / 2 - 0.08), 0.008, sz * (D / 2 - 0.08), 0.05, 0.016, 0.05, 0.006, o1);
    for (let i = -3; i <= 3; i++) roundedBox(DARK, i * (W / 8), 0.052, D / 2 - 0.0185, 0.05, 0.008, 0.002, 0.001, o1); // vent slots? no: little inlay marks on the plinth front
  }
  // ---- base, back, arms
  roundedBox(FAB, 0, (legH + baseTop) / 2 - 0.005, 0, W - 0.01, baseTop - legH + 0.01, D, 0.035, { uv: 0.5, res: 0.22, seg: 2 });
  roundedBox(WOOD, 0, legH + 0.0, D / 2 - 0.0, W - 0.07, 0.012, 0.003, 0.001, o1); // thin wood welt under the front
  roundedBox(FAB, 0, (baseTop + H) / 2 - 0.005, -D / 2 + depthBack / 2, W - 0.01, H - baseTop + 0.005, depthBack, 0.05, { uv: 0.5, res: 0.22, seg: 2 });
  for (const s of [-1, 1]) {
    const ax = s * (W / 2 - aw / 2);
    roundedBox(FAB, ax, (legH + armTop) / 2 + 0.005, -0.05, aw, armTop - legH - 0.01, D - 0.1, 0.06, { uv: 0.5, res: 0.22, seg: 2 });
    // arm piping: a seam along the outside and one along the roll
    roundedBox(PIPE, s * (W / 2 - 0.0035), armTop - 0.1, (zBack + zFront) / 2, 0.004, 0.004, zFront - zBack - 0.05, 0.0018, o1);
    roundedBox(PIPE, ax, armTop - 0.0005, (zBack + zFront) / 2, 0.004, 0.004, zFront - zBack - 0.05, 0.0018, o1); // seam on the roll
  }
  if (style === 2) for (const s of [-1, 1]) roundedBox(WOOD, s * (W / 2 - aw / 2), armTop + 0.0, -0.05, aw + 0.004, 0.022, D - 0.1, 0.01, { uv: 0.6, res: 0.22, seg: 2 }); // wooden arm caps
  // ---- seat cushions: piped top, a tufted button, a seam on the front
  for (let i = 0; i < nC; i++) {
    const x = -inW / 2 + cw * (i + 0.5), zc = (zBack + zFront) / 2 + 0.005;
    roundedBox(FAB2, x, (baseTop + seatTop) / 2, zc, cw - 0.008, seatTop - baseTop, cd, 0.05, { uv: 0.5, res: 0.22, seg: 2 });
    const iw = cw - 0.07, id = cd - 0.07;
    for (const dz of [-1, 1]) roundedBox(PIPE, x, seatTop + 0.0008, zc + dz * id / 2, iw, 0.004, 0.004, 0.0018, o1);
    for (const dx of [-1, 1]) roundedBox(PIPE, x + dx * iw / 2, seatTop + 0.0008, zc, 0.004, 0.004, id, 0.0018, o1);
    cylinder(PIPE, x, seatTop + 0.0, zc + 0.02, 0.011, 0.006, { seg: 10, res: 1 }); // tuft button, sunk a little
    cylinder(col([236, 232, 220]), x, seatTop + 0.0025, zc + 0.02, 0.0065, 0.004, { seg: 10, res: 1 });
    roundedBox(PIPE, x, (baseTop + seatTop) / 2 + 0.0, zFront + 0.0 - 0.0045, cw - 0.07, 0.004, 0.004, 0.0018, o1);
  }
  // ---- backs
  const backTop = H - 0.04;
  if (style === 0) { // loose back cushions leaning on the back
    for (let i = 0; i < nC; i++) {
      const x = -inW / 2 + cw * (i + 0.5), bz = zBack + 0.065, p = roundedBox(FAB2, x, seatTop + 0.19, bz, cw - 0.012, 0.38, 0.13, 0.05, { uv: 0.5, res: 0.22, seg: 2 });
      transform(p, { rotX: -9, about: [x, seatTop, bz] });
      const s1 = roundedBox(PIPE, x, seatTop + 0.378, bz + 0.0, cw - 0.07, 0.004, 0.004, 0.0018, o1); transform(s1, { rotX: -9, about: [x, seatTop, bz] });
      const bt = cylinder(PIPE, x, seatTop + 0.2, bz + 0.067, 0.011, 0.006, { axis: 'z', seg: 10, res: 1 }); transform(bt, { rotX: -9, about: [x, seatTop, bz] });
    }
  } else if (style === 1) { // tufted back: buttons in rows with diamond-ish seams
    for (let i = 0; i < nC; i++) { // stuffed back panels per seat with soft pillow tops
      const x = -inW / 2 + cw * (i + 0.5);
      roundedBox(FAB2, x, seatTop + 0.2, zBack + 0.03, cw - 0.012, 0.4, 0.07, 0.03, { uv: 0.5, res: 0.22, seg: 2 });
      for (const [dy, dxx] of [[0.1, 0], [0.31, 0]]) { cylinder(PIPE, x + dxx, seatTop + dy, zBack + 0.066, 0.011, 0.006, { axis: 'z', seg: 10, res: 1 }); cylinder(col([236, 232, 220]), x + dxx, seatTop + dy, zBack + 0.0687, 0.0065, 0.004, { axis: 'z', seg: 10, res: 1 }); }
      roundedBox(PIPE, x, seatTop + 0.2, zBack + 0.0665, 0.004, 0.3, 0.003, 0.0014, o1); // the pleat line between the two buttons
    }
  } else { // channel-stitched back cushions
    for (let i = 0; i < nC; i++) {
      const x = -inW / 2 + cw * (i + 0.5), bz = zBack + 0.05;
      roundedBox(FAB2, x, seatTop + 0.2, bz, cw - 0.012, 0.4, 0.1, 0.045, { uv: 0.5, res: 0.22, seg: 2 });
      for (let k = -2; k <= 2; k++) if (k) roundedBox(PIPE, x + k * (cw - 0.07) / 5.2, seatTop + 0.2, bz + 0.0505, 0.004, 0.34, 0.003, 0.0015, o1);
    }
  }
  // seam down the middle of the back, a sewn label and a zip at the rear
  roundedBox(PIPE, 0, (baseTop + H) / 2, -D / 2 - 0.0005, 0.004, H - baseTop - 0.1, 0.003, 0.0015, o1);
  for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) roundedBox(PIPE, x, (baseTop + H) / 2, -D / 2 - 0.0005, 0.004, H - baseTop - 0.1, 0.003, 0.0015, o1);
  roundedBox(PIPE, 0, H - 0.05, -D / 2 - 0.0005, W - 0.2, 0.004, 0.003, 0.0015, o1);
  const TAG = mt({ name: 'Label', texture: tx(labelTexture([{ text: '튼튼 소파', size: 40 }, { text: '3 seat'.replace('3', String(seats)), size: 26, color: '#8a7e6a' }], { width: 260, height: 110, out: [128, 56], radius: 10 })) });
  decal(TAG, W / 2 - 0.3, baseTop + 0.08, -D / 2 - 0.002, 0.1, 0.05, '-z');
  // ---- throw pillow (printed) against the back at one end, plaid blanket over the other arm
  const PIL = mt({ name: 'Pillow', texture: tx(drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${L.pillow[1]}"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${i * 16}" y="0" width="8" height="128" fill="${L.pillow[0]}"/>`).join('')}<circle cx="64" cy="64" r="22" fill="#fffaf0" stroke="${L.pillow[0]}" stroke-width="5"/><path d="M64 78 C46 64 54 50 64 58 C74 50 82 64 64 78Z" fill="#e7a3a3"/></svg>`, 128, 128)) });
  const px = -inW / 2 + 0.22, pz = zBack + 0.2, pp = roundedBox(PIL, px, seatTop + 0.17, pz, 0.38, 0.36, 0.12, 0.055, { uv: 0.4, res: 0.1, seg: 3 });
  transform(pp, { rotY: 18, about: [px, seatTop, pz] }); transform(pp, { rotX: -14, about: [px, seatTop, pz] });
  const pb = cylinder(PIPE, px, seatTop + 0.17, pz + 0.062, 0.012, 0.008, { axis: 'z', seg: 10, res: 1 }); transform(pb, { rotY: 18, about: [px, seatTop, pz] }); transform(pb, { rotX: -14, about: [px, seatTop, pz] });
  const PLAID = mt({ name: 'Blanket', texture: tx(drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#f2e6c9"/>${[0, 1, 2, 3].map((i) => `<rect x="${i * 32 + 8}" y="0" width="14" height="128" fill="#d9a0a0" opacity="0.75"/><rect x="0" y="${i * 32 + 8}" width="128" height="14" fill="#a6c1cf" opacity="0.75"/>`).join('')}</svg>`, 128, 128)) });
  const bx = W / 2 - aw / 2 - 0.0, bz2 = (zBack + zFront) / 2 + 0.05;
  roundedBox(PLAID, bx, armTop + (style === 2 ? 0.02 : 0.0) + 0.012, bz2, aw - 0.01, 0.026, 0.34, 0.012, { uv: 0.3, res: 0.1, seg: 2 });
  roundedBox(PLAID, bx, armTop + (style === 2 ? 0.02 : 0.0) + 0.032, bz2 + 0.02, aw - 0.04, 0.016, 0.3, 0.007, { uv: 0.3, res: 0.1, seg: 1 });
  for (let k = -3; k <= 3; k++) roundedBox(col([217, 160, 160]), bx + k * 0.018, armTop + (style === 2 ? 0.02 : 0.0) + 0.012, bz2 + 0.172, 0.006, 0.02, 0.014, 0.003, o1); // fringe
  const textures = await Promise.all(T);
  return { materials: M, textures };
}
