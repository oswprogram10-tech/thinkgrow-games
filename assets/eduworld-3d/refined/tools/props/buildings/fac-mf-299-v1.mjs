// 화산 가스 관측소 (volcanic gas observatory): a low open lab block with a flat roof strip at the back, the round
// two-storey monitoring drum on the left with the entry porch, a small gas tank, and the instrument yard in front: the
// teal deck, the suction analyzer with its round fan, the gantry with the name beam and the big gas-reading screen,
// the tall guyed mast with its anemometer, and the cabinet on the right. Open front kept open.
import {
  finish, box, cylinder, transform, place, bar, cyl, cylZ, pane, sticker, plate, plateCrop, smallCrop, stripCrop, signCrop,
  openShell, door, win, acUnit, pipe, waterTank, vent, pot, bins, bench, rocks, tube, notice, workBench, shelfUnit, chair,
  WALL, WALL2, CONC, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, WHITE, SAND, TRIM,
  INNER, ROCK, RED, ORANGE,
} from './_bundle-bld008.mjs';

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [248, 222, 194], wall2: [214, 146, 116], roof: [104, 164, 172], accent: [232, 124, 98], trim: [80, 140, 150], inner: [252, 246, 236], floor: [222, 226, 212] });
  const HX = row.w / 2, HZ = row.d / 2, H = row.h;

  // ---- the lab block: open front, flat roof over the back strip
  const S = openShell({ X0: -2.24, X1: 1.56, Z0: -2.12, Z1: 1.08, H: 1.83, base: 0.4 });
  box(TEAL, -0.34, 1.91, -1.35, 3.98, 0.16, 1.54);
  box(IVORY, -0.34, 2.0, -0.6, 3.98, 0.05, 0.08);
  box(IVORY, -0.34, 2.0, -2.1, 3.98, 0.05, 0.08);
  box(DARK, -0.34, 1.82, -0.62, 3.6, 0.03, 0.06); // drip edge
  waterTank(0.25, 1.99, -1.45, 0.34, 0.56, SKY);
  vent(1.25, 1.99, -1.8, 0.32);
  vent(-0.5, 1.99, -1.85, 0.25, WHITE);
  // back windows (three, as the original), a drainpipe, the AC unit on the right wall
  for (const x of [-1.21, -0.34, 0.54]) win(x, 1.31, -2.12, 0.66, 0.56, '-z', { cell: 'lab', frame: TEAL, mull: 1, hood: ACCENT });
  pipe(1.45, -2.12, 1.86, '-z');
  pipe(-2.12, -2.12, 1.86, '-z');
  acUnit(1.56, 0.85, -1.3, '+x');
  // inside: the analysis bench along the back wall, a shelf, a stool, gas cylinders, a notice and the tube light
  workBench(0.55, S.zi + 0.3, 1.5, '+z', ['monitor', 'analyzer'], { door: TEAL, h: 0.82 });
  chair(0.4, -0.95, 180, ACCENT);
  shelfUnit(S.xr - 0.2, -0.55, 0.8, 1.45, '-x', { rows: 4, fill: ['jar', 'binder', 'box'] });
  for (const [x, z] of [[-0.55, -1.6], [-0.3, -1.68]]) { cyl(ORANGE, x, 0.12 + 0.42, z, 0.1, 0.84, 10); cyl(STEEL, x, 0.12 + 0.88, z, 0.04, 0.08, 6); }
  notice(-0.35, 1.25, S.zi + 0.02, '+z', 0, 0.4);
  tube(0.4, 1.83, -1.25, 1.0);

  // ---- the monitoring drum (two storeys) and its entry porch
  const TX = -1.75, TZ = -0.4, R = 1.02;
  cylinder(CONC, TX, 0.1, TZ, R + 0.125, 0.2, { seg: 20, res: 10 });
  cylinder(WALL, TX, 1.36, TZ, R, 2.32, { seg: 20, res: 0.6, caps: false });
  cylinder(WALL2, TX, 0.42, TZ, R + 0.012, 0.44, { seg: 20, res: 10, caps: false });
  for (const y of [0.71, 1.72]) cylinder(TRIM, TX, y, TZ, R + 0.03, 0.07, { seg: 20, res: 10, caps: false });
  cylinder(TEAL, TX, 2.58, TZ, R + 0.06, 0.12, { seg: 20, res: 10 });
  cylinder(IVORY, TX, 2.66, TZ, R - 0.05, 0.04, { seg: 20, res: 10 });
  // a railing round the top and the sampling dome
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; box(STEEL, TX + Math.sin(a) * (R - 0.08), 2.86, TZ + Math.cos(a) * (R - 0.08), 0.035, 0.4, 0.035); }
  cylinder(STEEL, TX, 3.06, TZ, R - 0.08, 0.04, { seg: 20, res: 10, caps: false });
  cyl(WHITE, TX + 0.1, 2.8, TZ - 0.2, 0.32, 0.24, 12);
  cyl(WHITE, TX + 0.1, 2.98, TZ - 0.2, 0.2, 0.14, 12);
  cyl(RED, TX + 0.1, 3.08, TZ - 0.2, 0.05, 0.08, 6);
  // drum windows (tangent frames with glass), upper floor all round, one lower
  const onDrum = (a, y, w, h, cell = 'lab') => place([box(TEAL, 0, 0, 0.0, w + 0.1, h + 0.1, 0.06), pane(0, 0, 0.034, w, h, '+z', cell), box(IVORY, 0, 0, 0.04, 0.03, h, 0.02), box(CONC, 0, -h / 2 - 0.05, 0.06, w + 0.16, 0.05, 0.12)],
    TX + Math.sin((a * Math.PI) / 180) * (R + 0.01), y, TZ + Math.cos((a * Math.PI) / 180) * (R + 0.01), a);
  for (const a of [-75, -30, 25, 150, -150]) onDrum(a, 2.12, 0.42, 0.5, 'gas');
  onDrum(-80, 1.2, 0.42, 0.5);
  onDrum(180, 1.2, 0.42, 0.5);
  // a drainpipe down the drum's back
  pipe(TX - 0.62, TZ - 0.82, 2.6, '-z');
  // entry porch at the entrance
  const DX = row.entrance.x, DZ = 1.12;
  box(WALL, DX, 1.15, 0.73, 1.26, 2.3, 0.78, { res: 1, uv: 1.5 });
  box(WALL2, DX, 0.2, 0.73, 1.29, 0.4, 0.8, { uv: 1.5 });
  box(TEAL, DX, 2.35, 0.75, 1.36, 0.1, 0.88);
  door(DX, DZ, '+z', { w: 0.84, h: 1.72, floor: 0.12, steps: 1, stepDepth: 0.45, color: ACCENT, canopy: TEAL, canopyDepth: 0.5, cell: 'gas', light: true });
  plate(plateCrop(0), DX - 0.633, 1.55, 0.8, 0.3, 0.15, '-x');
  sticker(SIGN, DX - 0.633, 1.25, 0.8, 0.34, 0.17, '-x', smallCrop(1));
  pot(DX - 0.85, 1.55, { r: 0.16, kind: 'flower', flower: PEACH });
  pot(-2.62, 0.95, { r: 0.14, kind: 'tall' });

  // ---- the small gas tank inside the block
  cyl(CONC, -0.43, 0.1, 0.07, 0.59, 0.2, 14);
  cylinder(WHITE, -0.43, 0.98, 0.07, 0.47, 1.56, { seg: 16, res: 10, caps: false });
  cylinder(ORANGE, -0.43, 0.71, 0.07, 0.49, 0.12, { seg: 16, res: 10, caps: false });
  cylinder(TEAL, -0.43, 1.8, 0.07, 0.49, 0.1, { seg: 16, res: 10 });
  cylZ(RED, -0.43, 1.2, 0.58, 0.14, 0.03, { seg: 10 });
  bar(STEEL, [-0.43, 1.45, -0.35], [-0.75, 1.45, -0.4], 0.07); // pipe into the drum

  // ---- the instrument deck in front
  box(TEAL, -0.34, 0.3, 1.49, 2.17, 0.6, 1.71);
  box(CONC, -0.34, 0.615, 1.49, 2.21, 0.04, 1.75, { uv: 1 });
  box(IVORY, -0.34, 0.08, 2.35, 2.2, 0.16, 0.02);
  for (let k = 0; k < 6; k++) box(STEEL, -1.4 + k * 0.42, 0.88, 2.33, 0.035, 0.46, 0.035);
  box(STEEL, -0.34, 1.1, 2.33, 2.15, 0.04, 0.04);
  for (let k = 0; k < 3; k++) box(CONC, 0.9 + k * 0.0, 0.1 + k * 0.2, 2.15 - k * 0.0, 0.3, 0.2, 0.36); // a step up on the right
  // the tall sampling cabinet (the original's ivory column) with louvres and a gauge
  box(IVORY, -1.03, 1.49, 1.49, 0.47, 1.71, 1.24);
  for (let k = 0; k < 5; k++) box(TRIM, -1.03, 1.9 + k * 0.08, 2.115, 0.36, 0.03, 0.02);
  cylZ(WHITE, -1.03, 1.35, 2.12, 0.1, 0.03, { seg: 10 });
  box(RED, -1.03, 1.35, 2.14, 0.012, 0.08, 0.01);
  sticker(SIGN, -1.03, 1.0, 2.116, 0.36, 0.18, '+z', smallCrop(0));
  // the suction analyzer with its round fan
  box(SAND, 0.13, 1.14, 1.49, 1.09, 1.01, 1.01);
  box(TEAL, 0.13, 1.66, 1.49, 1.13, 0.05, 1.05);
  cylZ(DARK, 0.13, 1.18, 2.0, 0.3, 0.02, { seg: 16 });
  transform(cylinder(TEAL, 0, 0, 0, 0.36, 0.1, { seg: 16, res: 10, caps: false }), { rotX: 90, move: [0.13, 1.18, 2.03] });
  for (const r of [0, 60, 120]) transform(box(STEEL, 0, 0, 0, 0.52, 0.06, 0.02), { rotZ: r, move: [0.13, 1.18, 2.02] });
  cylZ(STEEL, 0.13, 1.18, 2.03, 0.06, 0.04, { seg: 8 });
  box(NAVY, 0.48, 1.45, 2.0, 0.22, 0.14, 0.02);
  box(LEAF, 0.55, 1.45, 2.012, 0.04, 0.04, 0.01);

  // ---- the gantry: two pillars, the name beam, the gas-reading screen
  for (const x of [-0.51, 2.43]) { box(IVORY, x, 1.645, 1.49, 0.28, 3.29, 0.47); box(WALL2, x, 0.2, 1.49, 0.32, 0.4, 0.51); }
  box(TEAL, 0.96, 3.515, 1.49, 3.26, 0.45, 0.54);
  box(IVORY, 0.96, 3.76, 1.49, 3.3, 0.04, 0.58);
  sticker(SIGN, 0.96, 3.515, 1.763, 2.86, 0.4, '+z', signCrop(0));
  sticker(SIGN, 0.96, 3.515, 1.217, 2.86, 0.4, '-z', signCrop(0));
  box(MINT, 0.96, 1.56, 1.49, 2.48, 2.01, 0.15);
  box(NAVY, 1.38, 1.72, 1.57, 1.5, 1.14, 0.03);
  pane(1.38, 1.72, 1.588, 1.4, 1.04, '+z', 'gas');
  box(IVORY, 0.96, 2.58, 1.49, 2.52, 0.05, 0.2);
  for (const x of [0.2, 2.05]) box(STEEL, x, 0.28, 1.49, 0.08, 0.56, 0.08);
  for (const x of [0.05, 0.38]) box(BUTTER, x, 2.4, 1.575, 0.18, 0.1, 0.02);
  bench(1.38, 2.02, '+z', 1.1);

  // ---- the guyed mast with its instruments
  const MX = 0.96, MZ = -0.15;
  box(TEAL, MX, 2.15, MZ, 0.19, 4.3, 0.19);
  box(RED, MX, 4.325, MZ, 0.1, 0.055, 0.1);
  box(IVORY, MX, 3.31, MZ, 1.09, 0.08, 0.08);
  for (const s of [-1, 1]) { box(WHITE, MX + s * 0.5, 3.18, MZ, 0.14, 0.2, 0.14); box(STEEL, MX + s * 0.5, 3.29, MZ, 0.03, 0.06, 0.03); }
  bar(TEAL, [-0.47, 0.05, MZ], [MX, 3.9, MZ], 0.05);
  bar(TEAL, [2.39, 0.05, MZ], [MX, 3.9, MZ], 0.05);
  // anemometer: hub, three arms with cups, and a vane
  cyl(STEEL, MX, 4.12, MZ, 0.04, 0.16, 6);
  for (let k = 0; k < 3; k++) { const a = (k * 120 * Math.PI) / 180; bar(STEEL, [MX, 4.18, MZ], [MX + Math.cos(a) * 0.3, 4.18, MZ + Math.sin(a) * 0.3], 0.02); box(WHITE, MX + Math.cos(a) * 0.3, 4.18, MZ + Math.sin(a) * 0.3, 0.09, 0.08, 0.09); }
  box(ACCENT, MX + 0.22, 3.95, MZ, 0.4, 0.12, 0.02);
  // a small solar panel facing the street
  transform(box(NAVY, 0, 0, 0, 0.7, 0.04, 0.46), { rotX: 35, move: [MX, 2.75, MZ + 0.3] });
  bar(STEEL, [MX, 2.65, MZ + 0.1], [MX, 2.65, MZ + 0.3], 0.03);
  box(WHITE, MX, 2.3, MZ + 0.14, 0.2, 0.26, 0.1);

  // ---- the cabinet on the right, rocks, bins, plants
  box(TEAL, 2.66, 0.4, 1.49, 0.46, 0.78, 0.47);
  box(IVORY, 2.66, 0.81, 1.49, 0.5, 0.04, 0.51);
  box(NAVY, 2.66, 0.42, 1.73, 0.34, 0.6, 0.02);
  sticker(SIGN, 2.66, 0.58, 1.742, 0.26, 0.13, '+z', smallCrop(0));
  bins(2.3, -1.5, '+x');
  pot(2.0, 0.45, { r: 0.16, kind: 'bush' });
  rocks([[-2.55, 0, 1.9, 0.34, 10], [-2.15, 0, 2.15, 0.22, 50], [2.65, 0, 2.1, 0.3, 30], [1.95, 0, -2.15, 0.26, 70], [-2.75, 0, -1.9, 0.28, 0]]);
  pot(-2.3, 2.15, { r: 0.13, kind: 'bush' });
  return { materials, textures };
}
