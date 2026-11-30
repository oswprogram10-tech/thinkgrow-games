import { commonColors, registry, kbox, cylinder, decal, B, win, door, hipRoof, sign, plant, atlas } from './_h.mjs';
import { concreteTexture, glassTexture, labelTexture, plasterTexture, roofTexture } from '../../style.mjs';

export default async function make(row) {
  const R = registry(), I = R.id;
  commonColors(R, {
    trim: [244, 235, 216], door: [119, 157, 146], canopy: [197, 157, 119],
    stone: [201, 194, 177], pipe: [143, 157, 147], roofCap: [92, 119, 119],
    shutter: [164, 190, 171], shutterDark: [126, 157, 141], wood: [197, 163, 119],
    woodDark: [146, 117, 87], leaf: [135, 166, 117], leaf2: [104, 145, 103],
    pot: [185, 137, 117], potRim: [213, 174, 146], acBody: [224, 226, 216],
    doorLight: [221, 231, 213], brass: [196, 161, 98], gas: [209, 177, 104],
    glow: [255, 231, 164],
  });

  await R.tex('wall', plasterTexture([231, 218, 190], { seed: 47, size: 256 }));
  await R.tex('roof', roofTexture([112, 139, 141], { rows: 10, seed: 52, size: 256 }));
  await R.tex('glass', glassTexture({ tint: [161, 197, 205], curtain: [239, 228, 202], seed: 49, size: 128 }));
  await R.tex('conc', concreteTexture([190, 185, 171], { joint: 0.55, seed: 57, size: 256 }));
  await R.tex('atlas', atlas({ num: '12-3', name: '소담집', shop: ['소담집', '어서오세요'] }));
  await R.tex('name', labelTexture([
    { text: '소담집', size: 58, color: '#526a60' },
    { text: '낮고 긴 방갈로 · 12-3', size: 22, color: '#8a7156' },
  ], { width: 512, height: 128, paper: '#f8f0dc', border: '#9eb5a1', radius: 18, out: [512, 128] }));

  const wallH = 1.88;
  const front = row.d / 2 - 0.17;
  const back = -row.d / 2 + 0.31;
  const wallD = front - back;

  // One low, long plaster body, stone plinth and corner boards.
  kbox(I.wall, 0, wallH / 2, (front + back) / 2, row.w - 0.24, wallH, wallD, { uv: 2, res: 0.85 });
  kbox(I.conc, 0, 0.13, (front + back) / 2, row.w - 0.16, 0.26, wallD + 0.08, { uv: 0.8, res: 0.9 });
  for (const x of [-2.92, 2.92]) {
    kbox(I.trim, x, 0.97, front + 0.027, 0.09, 1.82, 0.05);
    kbox(I.trim, x, 0.97, back - 0.027, 0.09, 1.82, 0.05);
  }
  kbox(I.trim, 0, 0.43, front + 0.03, 5.8, 0.075, 0.045);
  kbox(I.trim, 0, 0.43, back - 0.03, 5.8, 0.075, 0.045);
  kbox(I.trim, 0, wallH - 0.045, front + 0.018, 5.82, 0.07, 0.045);

  // Keep the original broad, shallow hipped roof and its full catalog outline.
  hipRoof(R, I.roof, 0, wallH, 0, row.w, row.d, row.h - wallH, { ix: 0.64, iz: 0.42, uv: 1.25, fascia: false });
  for (const z of [-1.78, 1.78]) {
    kbox(I.roofCap, 0, 1.835, z, 6.04, 0.09, 0.05);
    kbox(I.pipe, 0, 1.79, z, 5.98, 0.045, 0.045);
  }
  for (const x of [-3.075, 3.075]) kbox(I.roofCap, x, 1.835, 0, 0.05, 0.09, 3.50);

  // A pair of small roof vents sit flush to the sloping planes, below the roof's top height.
  cylinder(I.metal, 2.77, 2.29, -0.45, 0.045, 0.22, { seg: 8, res: 5 });
  kbox(I.dark, 2.77, 2.40, -0.45, 0.12, 0.02, 0.12);
  cylinder(I.metal, -2.76, 2.30, 0.50, 0.04, 0.22, { seg: 8, res: 5 });
  kbox(I.dark, -2.76, 2.41, 0.50, 0.11, 0.02, 0.11);

  // Gutters and four restrained downpipes, all contained by the roof footprint.
  for (const x of [-2.90, 2.90]) for (const z of [-1.75, 1.75]) {
    cylinder(I.pipe, x, 0.91, z, 0.027, 1.76, { seg: 8, res: 8 });
    kbox(I.pipe, x, 1.79, z, 0.07, 0.05, 0.07);
    for (const y of [0.5, 1.08, 1.62]) kbox(I.metal, x, y, z, 0.065, 0.025, 0.065);
  }

  // Two front windows retain the original rhythm; rear and side windows make the small home feel occupied.
  for (const x of [-2.0, 2.0]) {
    win(R, '+z', front, x, 1.03, 0.90, 0.72, { shutter: I.shutter });
    kbox(I.wood, x, 0.49, front + 0.075, 0.98, 0.13, 0.12);
    kbox(I.trim, x, 0.57, front + 0.075, 1.00, 0.025, 0.13);
    for (const dx of [-0.29, 0, 0.29]) {
      kbox(I.leaf, x + dx, 0.68, front + 0.075, 0.08, 0.18, 0.075);
      kbox(dx === 0 ? I.yellow : I.pink, x + dx, 0.78, front + 0.075, 0.075, 0.075, 0.07);
    }
  }
  for (const x of [-2.25, -0.75, 0.75, 2.25]) win(R, '-z', back, x, 1.02, 0.78, 0.68, { shutter: I.shutter });
  win(R, '+x', 2.99, -0.12, 1.03, 0.72, 0.68, { sill: false, lintel: false });
  win(R, '-x', -2.99, -0.12, 1.03, 0.72, 0.68, { sill: false, lintel: false });
  B('+x', I.trim, 2.99, -0.12, 0.62, 0.055, 0.83, 0.04, 0.09);
  B('-x', I.trim, -2.99, -0.12, 0.62, 0.055, 0.83, 0.04, 0.09);

  // Front door at the supplied entrance, with a shallow striped porch canopy and two low steps.
  door(R, front, row.entrance.x, { w: 0.82, h: 1.43, leaf: I.door, glassTop: true, light: true });
  for (let i = 0; i < 6; i++) {
    const width = 1.38 / 6;
    kbox(i % 2 ? I.canopy : I.trim, -0.69 + (i + 0.5) * width, 1.535, front + 0.085, width, 0.075, 0.17);
  }
  kbox(I.canopy, 0, 1.485, front + 0.15, 1.38, 0.06, 0.04);
  for (const x of [-0.62, 0.62]) kbox(I.trim, x, 0.76, front + 0.13, 0.055, 1.43, 0.055);
  kbox(I.conc, 0, 0.055, front + 0.07, 1.38, 0.11, 0.14, { uv: 0.5 });
  kbox(I.conc, 0, 0.105, front + 0.02, 1.12, 0.09, 0.08, { uv: 0.5 });

  // A legible Korean nameboard and a separate house number.
  kbox(I.woodDark, 0, 1.74, front + 0.04, 2.15, 0.26, 0.07);
  decal(I.name, 0, 1.74, front + 0.078, 2.06, 0.22, '+z');
  sign('+z', I.atlas, front, 0.82, 1.17, 0.105, 0.30, 0);
  kbox(I.wood, 0.84, 1.17, front + 0.045, 0.25, 0.24, 0.075);
  kbox(I.brass, 0.84, 1.17, front + 0.087, 0.20, 0.19, 0.012);

  // Flush utility panel and a compact AC condenser on the right side.
  B('+z', I.metal, front, 1.22, 0.96, 0.035, 0.25, 0.34, 0.045);
  B('+z', I.gas, front, 1.39, 0.92, 0.036, 0.035, 0.88, 0.035);
  kbox(I.acBody, 3.045, 1.00, -0.68, 0.11, 0.31, 0.50);
  decal(I.dark, 3.10, 1.00, -0.68, 0.36, 0.22, '+x');
  for (const z of [-0.80, -0.68, -0.56]) kbox(I.metal, 3.085, 1.00, z, 0.03, 0.19, 0.018);
  for (const z of [-0.88, -0.48]) kbox(I.metal, 3.015, 0.78, z, 0.15, 0.035, 0.035);

  // Two tucked-in doorstep pots add a little garden without crowding the narrow frontage.
  plant(R, -2.58, front + 0.02, 0.68);
  plant(R, 2.58, front + 0.02, 0.68);

  return R.out();
}
