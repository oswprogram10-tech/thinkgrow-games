// 미생물 발효 파일럿동 (fermentation pilot plant): the same walled yard and gabled back strip as the insect lab, with
// the two fermentation tanks (tall one at the left, short one beside it) joined by pipes, onggi jars, a control
// cabinet and grain sacks; exhaust stack on the roof, rooftop Korean signboard on the eave.
import { transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { setup, shell, frontDoor, fence, signboard, plant, bin, bench, bicycle, acUnit, art, REG, B, C, R } from './_bundle-bld005.mjs';

export default async function make(row) {
  const { textures, materials, M } = await setup();
  const o = {
    w: row.w, d: row.d, h: row.h, wall: 3.02, roof: 'gable', beam: false,
    WALL: M.tex('Peach render', 0, P.peach), BASE: M.tex('Clay brick base', 4, [214, 150, 122]),
    TRIM: M.IVORY, ROOF: M.tex('Teal roof tiles', 1, [104, 160, 166]), DOOR: M.TEAL, CANOPY: M.CLAY, RAIL: M.NAVY,
    winY: 1.96, winX: [-1.38, 0, 1.38], winRegion: REG.winFerm, plate: REG.plate289,
    doorX: row.entrance?.x ?? -2.0, doorH: 1.95,
  };
  const F = shell(M, o);
  const door = frontDoor(M, F, o);
  fence(M, F, o, door.right, F.xi);

  // fermentation tanks: plinth, body, domed top, teal bands, valve, label, gauge
  const tank = (x, z, r, top, label, bandC) => {
    C(M.SAGE, x, 0.17, z, r + 0.12, 0.1, { seg: 16 });
    C(M.IVORY, x, (0.22 + top) / 2, z, r, top - 0.22, { seg: 18, bevel: 0.06 });
    C(M.CREAM, x, top + 0.04, z, r * 0.86, 0.22, { seg: 16, bevel: 0.1 });
    for (const y of [0.7, 1.7, top - 0.29].filter((y) => y < top - 0.2)) C(bandC, x, y, z, r + 0.02, 0.07, { seg: 18, caps: false });
    C(M.BRASS, x, top + 0.26, z, 0.12, 0.3, { seg: 10 });
    C(M.TEAL, x, top + 0.43, z, 0.17, 0.05, { seg: 10 });
    art(M.ATLAS, label, x, 1.22, z + r + 0.012, Math.min(0.9, r * 1.1), 0.17);
    C(M.WHITE, x + r * 0.45, 1.55, z + r * 0.9, 0.08, 0.04, { axis: 'z', seg: 10 });
  };
  tank(-2.19, 0.03, 0.82, 2.72, REG.tankA, M.TEAL);
  tank(-0.79, 0.4, 0.47, 2.0, REG.tankB, M.CLAY);
  // ladder up the big tank's right side
  for (const dz of [-0.17, 0.17]) B(M.STEEL, -1.33, 1.5, 0.35 + dz, 0.04, 2.5, 0.04);
  for (let i = 0; i < 8; i++) B(M.STEEL, -1.33, 0.45 + i * 0.3, 0.35, 0.04, 0.03, 0.34);
  // pipes: tank A top -> across -> down into tank B; tank B -> down to the pump
  const PIPE = M.TEAL;
  C(PIPE, -1.5, 2.55, 0.3, 0.06, 0.95, { axis: 'x', seg: 8 });
  C(PIPE, -1.02, 2.55, 0.3, 0.06, 0.7, { axis: 'x', seg: 8 });
  C(PIPE, -0.67, 2.32, 0.3, 0.06, 0.5, { seg: 8 });
  C(M.BRASS, -0.67, 2.56, 0.3, 0.09, 0.1, { seg: 8 });
  C(PIPE, -0.12, 1.2, 0.62, 0.06, 1.95, { seg: 8 });
  C(PIPE, -0.3, 2.16, 0.62, 0.06, 0.42, { axis: 'x', seg: 8 });
  R(M.NAVY, -0.12, 0.35, 0.9, 0.5, 0.45, 0.4, 0.03); // pump
  C(M.CHAR, -0.12, 0.35, 1.11, 0.12, 0.03, { axis: 'z', seg: 10 });
  C(M.CLAY, -0.12, 0.75, 0.62, 0.1, 0.06, { axis: 'z', seg: 10 }); // valve wheel

  // control cabinet with screen and buttons
  B(M.WHITE, 0.75, 0.82, -0.05, 0.62, 1.4, 0.42);
  B(M.NAVY, 0.75, 1.22, 0.17, 0.44, 0.28, 0.02);
  B(M.MINT, 0.75, 1.22, 0.182, 0.36, 0.2, 0.01);
  for (let i = 0; i < 3; i++) B([M.CLAY, M.BUTTER, M.MINT][i], 0.62 + i * 0.13, 0.95, 0.18, 0.07, 0.07, 0.03);
  // onggi jars on a stone stand (장독대)
  B(M.STEP, 1.95, 0.2, 1.15, 1.55, 0.16, 0.95, { uv: 0.5 });
  for (const [x, z, s] of [[1.45, 0.95, 1], [2.05, 0.9, 1.15], [2.55, 1.05, 0.9], [1.85, 1.42, 0.78]]) {
    C(M.WALNUT, x, 0.28 + 0.31 * s, z, 0.24 * s, 0.62 * s, { seg: 12, bevel: 0.13 * s });
    C(M.WALNUT, x, 0.3 + 0.63 * s, z, 0.17 * s, 0.05, { seg: 10 });
  }
  // grain sacks on a pallet under the roof edge
  B(M.OAK, 2.15, 0.19, -0.75, 1.1, 0.12, 0.8);
  for (const [x, z, y] of [[1.88, -0.95, 0.38], [2.42, -0.95, 0.38], [1.88, -0.55, 0.38], [2.42, -0.55, 0.38], [2.15, -0.75, 0.62]]) B(M.CREAM, x, y, z, 0.5, 0.24, 0.36);
  // hose reel on the right wall
  C(M.CLAY, F.xi - 0.08, 1.2, 0.9, 0.22, 0.12, { axis: 'x', seg: 12 });
  C(M.SAGE, F.xi - 0.08, 1.2, 0.9, 0.16, 0.14, { axis: 'x', seg: 10 });

  // rooftop signboard, exhaust stack on the back slope, back wall services
  signboard(M, REG.sign289, 0.05, row.h - 0.3, F.zr - 0.3, 3.6, 0.45, M.CLAY, M.NAVY, false);
  for (const x of [-1.3, 1.4]) B(M.STEEL, x, F.eave + 0.25, F.zr - 0.4, 0.05, 0.6, 0.05);
  C(M.STEEL, 1.9, 3.38, F.zb + 0.45, 0.1, 0.62, { seg: 10 });
  C(M.CHAR, 1.9, 3.7, F.zb + 0.45, 0.16, 0.06, { seg: 10 });
  B(M.STEEL, -1.9, 3.18, F.zb + 0.45, 0.5, 0.3, 0.4); // exhaust fan box on the back slope
  B(M.CHAR, -1.9, 3.18, F.zb + 0.24, 0.36, 0.2, 0.02);
  acUnit(M, 2.25, 0.95, F.zb, -1);
  B(M.STEEL, -2.35, 1.2, F.zb - 0.06, 0.3, 0.42, 0.12);
  // under the roof: lab shelf with flasks and the notice
  B(M.OAK, -0.1, 1.0, F.zbi + 0.2, 1.6, 0.05, 0.36);
  B(M.OAK, -0.1, 1.5, F.zbi + 0.2, 1.6, 0.05, 0.36);
  for (const dx of [-0.78, 0.78]) B(M.CHAR, -0.1 + dx, 0.8, F.zbi + 0.2, 0.04, 1.36, 0.36);
  for (let i = 0; i < 5; i++) C([M.BUTTER, M.PEACH, M.MINT, M.BLUSH, M.SKY][i], -0.6 + i * 0.25, 1.62, F.zbi + 0.2, 0.06, 0.2, { seg: 8 });
  art(M.ATLAS, REG.notice, 1.6, 1.7, F.zbi + 0.005, 0.7, 0.35);

  // street strip: plants by the steps, bench, bin, bicycle
  plant(M, door.x - 0.68, F.zf + 0.34, 0.9);
  plant(M, door.x + 0.7, F.zf + 0.34, 0.9, M.WHITE);
  bicycle(M, 0.25, F.zf + 0.36, M.TEAL);
  bench(M, 1.65, F.zf + 0.36, 1.2);
  bin(M, 2.7, F.zf + 0.32, M.CLAY);
  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.5 } };
}
