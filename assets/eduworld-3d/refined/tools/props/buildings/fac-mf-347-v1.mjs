// 수리모형 실험홀 (hydraulic model hall): the long open hall with a flat roof over the back strip; in front the big
// model basin (ivory rims, running past the front line) with a river model inside (banks with tiny houses and trees,
// a model bridge), the measuring bridge across it on its rims, the inlet head box and the outlet weir.
import { finish, SIGN, box, transform, bar, cyl, sticker, stripCrop, smallCrop, cone,
  IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, LEAF, WHITE, SAND, TRIM, WATER, SOIL, POOL, RED, ORANGE, SKY, CONC, PEACH, BLUSH,
} from './_bundle-bld012.mjs';
import { hall } from './_bundle-bld012-hall.mjs';

export default async function make(row) {
  const out = await finish({ wall: [250, 236, 208], wall2: [150, 196, 170], roof: [96, 164, 156], accent: [150, 208, 176], trim: [92, 152, 150], inner: [252, 248, 236], floor: [222, 226, 214], water: [120, 206, 210] });
  const Z1 = 2.22;
  hall({ Z0: -2.58, Z1, roofZ1: -0.28, sign: 2, plate: 2, cell: 'wave', note: 2, dado: MINT, flower: BUTTER, bike: [3.75, 0.55, '+z', BLUSH, 0.12] });

  // ---- the model basin
  const bx = 2.78, bz0 = -0.57, bz1 = 2.81, bcz = (bz0 + bz1) / 2, bd = bz1 - bz0;
  box(CONC, 0, 0.11, bcz, 2 * bx, 0.22, bd);
  box(POOL, 0, 0.23, bcz, 2 * bx - 0.3, 0.02, bd - 0.3, { uv: 0.6 });
  box(WATER, 0, 0.44, bcz, 2 * bx - 0.32, 0.04, bd - 0.32, { res: 1.4 });
  for (const sz of [-1, 1]) {
    box(IVORY, 0, 0.49, bcz + sz * (bd / 2 - 0.08), 2 * bx - 0.02, 0.54, 0.16);
    box(IVORY, sz * (bx - 0.08), 0.49, bcz, 0.16, 0.54, bd - 0.32);
  }
  box(TRIM, 0, 0.6, bz1 + 0.005, 2 * bx, 0.05, 0.01);
  for (let k = 0; k < 9; k++) box(k % 2 ? WHITE : ORANGE, -2.0 + k * 0.5, 0.765, bz1 - 0.08, 0.5, 0.012, 0.06); // ruler on the rim
  sticker(SIGN, 1.9, 0.48, bz1 + 0.002, 0.7, 0.175, '+z', stripCrop(2));

  // the river model: banks (soil, grass tops) leaving a winding channel; tiny houses, trees, a bridge
  const bank = (x, z, w, d, rot = 0) => {
    const p = [box(SOIL, 0, 0.5, 0, w, 0.14, d), box(LEAF, 0, 0.58, 0, w - 0.08, 0.03, d - 0.08)];
    for (const q of p) transform(q, { rotY: rot, move: [x, 0, z] });
  };
  bank(-1.55, 0.2, 1.3, 0.9, 8); bank(0.62, 0.15, 1.1, 0.8, -6); bank(-0.77, 1.9, 1.4, 0.9, -10); bank(1.55, 1.6, 1.2, 1.0, 12);
  bank(-2.25, 1.6, 0.7, 1.4); bank(2.3, 0.1, 0.6, 0.9);
  const house = (x, z, c) => { box(WHITE, x, 0.67, z, 0.14, 0.13, 0.12); box(c, x, 0.76, z, 0.17, 0.05, 0.15); };
  house(-1.75, 0.15, CLAY); house(-1.45, 0.35, NAVY); house(1.5, 1.7, CLAY); house(1.8, 1.45, BLUSH); house(-0.6, 2.0, TEAL);
  for (const [x, z] of [[0.5, 0.1], [0.8, 0.3], [-1.0, 1.75], [-0.4, 1.8], [1.3, 1.9], [-2.3, 1.4]]) { box(DARK, x, 0.63, z, 0.03, 0.08, 0.03); box(SAGE, x, 0.72, z, 0.13, 0.12, 0.13); }
  box(BUTTER, 0.05, 0.62, 1.0, 0.14, 0.03, 1.1); // the model bridge across the channel
  for (const z of [0.6, 1.4]) box(STEEL, 0.05, 0.53, z, 0.06, 0.14, 0.06);
  for (const [x, z] of [[-0.35, 0.95], [0.45, 1.15], [1.1, 0.75], [-1.3, 1.15]]) box(WHITE, x, 0.465, z, 0.22, 0.008, 0.06); // ripples

  // the measuring bridge on the side rims, its carriage and point gauge
  for (const sx of [-1, 1]) box(NAVY, sx * (bx - 0.08), 0.84, 1.12, 0.2, 0.14, 0.3);
  box(IVORY, 0, 0.95, 1.12, 2 * bx - 0.1, 0.1, 0.3);
  box(TRIM, 0, 0.89, 1.12, 2 * bx - 0.14, 0.03, 0.32);
  box(NAVY, -0.6, 1.08, 1.12, 0.4, 0.18, 0.36); box(MINT, -0.6, 1.1, 1.305, 0.24, 0.1, 0.01);
  box(STEEL, -0.6, 0.72, 1.32, 0.025, 0.55, 0.025);
  box(WHITE, 0.9, 1.04, 1.12, 0.3, 0.08, 0.2); // a camera on the bridge
  box(DARK, 0.9, 1.04, 1.225, 0.1, 0.06, 0.01);

  // the inlet head box at the left end, the outlet weir at the right
  box(TEAL, -bx + 0.35, 0.62, 1.12, 0.5, 0.36, 1.6);
  for (let k = 0; k < 5; k++) box(WHITE, -bx + 0.62, 0.52, 0.52 + k * 0.3, 0.04, 0.12, 0.2);
  bar(STEEL, [-bx + 0.35, 0.8, 0.4], [-bx + 0.35, 0.8, -0.85], 0.08);
  box(STEEL, bx - 0.25, 0.55, 1.12, 0.06, 0.2, 1.4);
  box(DARK, bx - 0.25, 0.6, 1.12, 0.065, 0.1, 0.3);
  sticker(SIGN, -bx + 0.35, 0.65, 1.92 + 0.003, 0.4, 0.2, '+z', smallCrop(0));
  cone(-4.4, 1.2, 0.12);

  return { ...out, bake: { rays: 48, far: 1.0 } };
}
