// 고전압 임펄스 시험동 (high-voltage impulse test hall): the original's open diorama kept open (back wall with three
// windows, two side walls, roof slab with the clerestory lantern over the back strip, no front wall, the door with its
// canopy at the front left). Its pieces stay in place, refined: by the left wall the teal plinth with the impulse
// generator module and its round grading ring, the tall control panel pushing out through the wall; by the right wall
// the teal transformer tank with three bushings and its louvred front; the leaning teal piece outside the right wall
// is a step ladder. Added: an impulse voltage divider in a chained test area with the HV lead to the transformer,
// a measuring bench in the back room, the signboard on the fascia, street life at the front.
import {
  P, finish, box, cylinder, cylZ, bar, crop, cellCrop, decal, sticker, smallCrop, pot, bench, planter, bins,
  IVORY, TEAL, NAVY, MINT, STEEL, DARK, BUTTER, ACCENT, WHITE, SKY, BLUSH, SIGN, GLASS, BRASS, HAZARD,
} from './_bundle-bld015.mjs';
import { labBench, chair, boxes, bigPlant, notice, shelfUnit } from './_bundle-bld015-open.mjs';
import { hall, ring, bushing, transformer, chainFence, stepLadder } from './_bundle-bld015-hv.mjs';

export default async function make(row) {
  const S = hall(row, { ox: -0.09, oz: -0.14, sign: 0, dado: SKY, core: MINT, cells: ['scope', 'lab'], right: [-1.55], left: [1.75],
    door: { color: NAVY, canopy: ACCENT, canopyDepth: 0.48, cell: 'scope' } });
  const { X0, X1, Z0, Z1, t } = S;

  // ---- the impulse generator by the left wall: teal plinth, the white module with the grading ring, the panel
  box(TEAL, -2.70, 0.31, 0.06, 2.17, 0.62, 1.70, { uv: 1.5 });
  box(IVORY, -2.70, 0.63, 0.06, 2.21, 0.04, 1.74);
  box(WHITE, -2.23, 1.13, 0.06, 1.08, 1.0, 1.01);
  box(TEAL, -2.23, 1.645, 0.06, 1.12, 0.05, 1.05);
  cylZ(NAVY, -2.23, 1.2, 0.575, 0.27, 0.03, { seg: 12, res: 3 });
  ring(BRASS, -2.23, 1.2, 0.62, 0.3, 0.07, { n: 8 });
  cylZ(BRASS, -2.23, 1.2, 0.6, 0.08, 0.06, { seg: 8, res: 3 });
  sticker(SIGN, -1.86, 0.88, 0.572, 0.26, 0.13, '+z', smallCrop(1));
  // a Marx stack on the module: capacitor stages and spark-gap spheres
  for (let i = 0; i < 4; i++) { box(i % 2 ? SKY : WHITE, -2.23, 1.72 + i * 0.16, 0.06, 0.7, 0.12, 0.5); }
  for (const s of [-1, 1]) box(BRASS, -1.86, 2.0 + s * 0.12, 0.06, 0.08, 0.06, 0.08);
  cylinder(BRASS, -2.23, 2.4, 0.06, 0.12, 0.08, { seg: 10, res: 10, bevel: 0.03 });
  // the tall control panel (through the wall, as the original), its lamps and a screen on the inner face
  box(IVORY, -3.39, 1.47, 0.06, 0.47, 1.71, 1.24);
  box(TEAL, -3.39, 2.345, 0.06, 0.5, 0.05, 1.27);
  crop(decal(GLASS, -3.15, 1.85, 0.06, 0.8, 0.5, '+x'), cellCrop('coil'), 256, 256);
  for (const [z, m] of [[-0.25, BUTTER], [0.0, ACCENT], [0.25, MINT]]) box(m, -3.145, 1.42, z, 0.03, 0.08, 0.08);
  box(DARK, -3.145, 1.1, 0.06, 0.02, 0.3, 0.6);
  for (const [y, m] of [[1.95, BUTTER], [1.65, ACCENT]]) cylZ(m, -3.39, y, 0.69, 0.07, 0.03, { seg: 8, res: 3 });
  // cables from the module along the floor to the test area
  bar(DARK, [-1.68, 0.5, 0.3], [-1.3, 0.14, 0.75], 0.05); bar(DARK, [-1.3, 0.14, 0.75], [-0.45, 0.14, 1.25], 0.05);

  // ---- the impulse voltage divider in a chained test area (middle)
  const VX = -0.15, VZ = 1.35;
  chainFence(VX - 0.75, VX + 0.75, VZ - 0.6, VZ + 0.65, { open: 3 });
  box(STEEL, VX, 0.17, VZ, 0.5, 0.1, 0.5);
  for (const s of [-1, 1]) box(DARK, VX + s * 0.2, 0.15, VZ + 0.3, 0.08, 0.06, 0.12);
  bushing(VX, 0.22, VZ, 1.7, 0.1, { sheds: 5 });
  ring(BRASS, VX, 2.05, VZ, 0.3, 0.07, { n: 8, axis: 'y' });
  for (const a of [0, 1, 2, 3]) bar(STEEL, [VX, 2.0, VZ], [VX + Math.cos(a * Math.PI / 2) * 0.28, 2.05, VZ + Math.sin(a * Math.PI / 2) * 0.28], 0.025);
  sticker(SIGN, VX, 0.85, VZ + 0.67, 0.36, 0.18, '+z', smallCrop(0));

  // ---- the transformer tank by the right wall (the original's), its HV lead to the divider
  transformer(2.29, 0.49, 1.86, 1.86, 1.24, { fins: [-1], body: TEAL });
  bar(BRASS, [1.67, 2.5, 0.54], [VX + 0.3, 2.06, VZ], 0.03);

  // ---- the back room: measuring bench, chair, a shelf of instruments, notices, a plant, boxes
  labBench(-0.9, Z0 + t + 0.33, 2.0, '+z', ['monitor', 'flasks'], { door: ACCENT });
  chair(-1.4, -1.7, Math.PI * 1.1, NAVY);
  // a tall instrument cabinet with a test certificate
  box(IVORY, 2.45, 1.07, Z0 + t + 0.25, 1.3, 1.9, 0.5); box(TEAL, 2.45, 2.04, Z0 + t + 0.25, 1.34, 0.05, 0.54);
  for (const s of [-1, 1]) { box(SKY, 2.45 + s * 0.32, 1.07, Z0 + t + 0.505, 0.6, 1.8, 0.02); box(STEEL, 2.45 + s * 0.06, 1.1, Z0 + t + 0.525, 0.03, 0.2, 0.03); }
  notice(2.45, 1.5, Z0 + t + 0.515, '+z', 3, 0.36);
  notice(-2.75, 1.75, Z0 + t + 0.012, '+z', 1);
  notice(X1 - t - 0.012, 1.7, -1.55, '-x', 0, 0.4);
  bigPlant(X0 + t + 0.35, -2.25, 1.0);

  // ---- outside: the step ladder by the right wall (the original's leaning piece), bench, planter, bins, pots
  stepLadder(3.56, 0.86, 1.15, { rotY: 0, mat: TEAL });
  bench(1.75, 2.87, '+z', 1.2);
  bins(3.0, 2.82, '+z');
  pot(row.entrance.x + 0.8, 2.85, { kind: 'flower', flower: BLUSH, r: 0.14 });
  pot(X0 + 0.25, 2.85, { kind: 'tall', r: 0.13 });

  return { ...(await finish({ wall: [248, 222, 156], wall2: [92, 112, 150], roof: [100, 148, 168], accent: [226, 124, 98], trim: P.navy, roofKind: 'roof', inner: [252, 248, 232], floor: [208, 222, 230] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
