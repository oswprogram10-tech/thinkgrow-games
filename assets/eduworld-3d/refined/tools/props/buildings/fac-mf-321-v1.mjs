// 야생동물 치료 재활동 (wildlife treatment and rehab ward): an open room (back wall, two side walls) with a gable roof
// over the treatment strip at the back, and the two barred recovery pens in front (teal posts, ivory bars, flat ivory
// roofs): a water deer in the left pen, an owl on its perch in the right one. The door portal stands at the left front.
import {
  finish, box, cylinder, transform, place, bar, cyl, cylX, cylZ, pane, sticker, plate, plateCrop, smallCrop, stripCrop, signboard,
  openShell, portal, gableStrip, win, acUnit, pipe, vent, pot, bins, bench, rocks, tube, notice, workBench, shelfUnit, chair,
  WALL, WALL2, CONC, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, WHITE, SAND, TRIM,
  INNER, WATER, ROCK, MUD, RED, ORANGE,
} from './_bundle-bld008.mjs';

/** A water deer (고라니) standing at (x, y, z), facing +x (s = -1: facing -x). */
function deer(x, y, z, s = 1) {
  const p = [box(MUD, 0, 0.5, 0, 0.6, 0.28, 0.24), box(SAND, 0, 0.4, 0, 0.5, 0.06, 0.2)];
  for (const dx of [-0.22, 0.2]) for (const dz of [-0.07, 0.07]) p.push(box(MUD, dx, 0.2, dz, 0.05, 0.4, 0.05));
  p.push(box(WHITE, 0.2, 0.16, 0.07, 0.07, 0.1, 0.07)); // a bandage
  p.push(transform(box(MUD, 0, 0, 0, 0.1, 0.3, 0.1), { rotZ: -30, move: [0.33, 0.7, 0] }));
  p.push(box(MUD, 0.46, 0.84, 0, 0.2, 0.13, 0.13), box(DARK, 0.57, 0.83, 0, 0.03, 0.04, 0.04), box(WHITE, 0.5, 0.76, 0, 0.02, 0.06, 0.1));
  for (const dz of [-1, 1]) p.push(box(MUD, 0.4, 0.95, dz * 0.07, 0.05, 0.1, 0.06), box(DARK, 0.5, 0.86, dz * 0.066, 0.025, 0.025, 0.01));
  p.push(box(SAND, -0.31, 0.58, 0, 0.05, 0.08, 0.06));
  return place(p, x, y, z, s > 0 ? 90 : -90);
}
/** An owl on a perch at (x, y, z) (y: the perch's top), facing +z. */
function owl(x, y, z) {
  return [box(MUD, x, y + 0.15, z, 0.2, 0.26, 0.17), box(SAND, x, y + 0.13, z + 0.07, 0.14, 0.18, 0.04), box(MUD, x, y + 0.36, z, 0.2, 0.17, 0.17),
    box(BUTTER, x - 0.045, y + 0.38, z + 0.087, 0.06, 0.06, 0.01), box(BUTTER, x + 0.045, y + 0.38, z + 0.087, 0.06, 0.06, 0.01),
    box(DARK, x - 0.045, y + 0.38, z + 0.093, 0.025, 0.025, 0.005), box(DARK, x + 0.045, y + 0.38, z + 0.093, 0.025, 0.025, 0.005),
    box(ORANGE, x, y + 0.33, z + 0.09, 0.03, 0.04, 0.03), box(MUD, x - 0.07, y + 0.47, z, 0.04, 0.06, 0.04), box(MUD, x + 0.07, y + 0.47, z, 0.04, 0.06, 0.04)];
}

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [206, 228, 192], wall2: [132, 174, 128], roof: [92, 156, 150], accent: [238, 168, 132], trim: [72, 136, 130], inner: [252, 250, 238], floor: [226, 216, 190] });
  const H = 3.02, Z0 = -2.45, Z1 = 2.05;

  // ---- the room and its gable roof over the back strip
  const S = openShell({ X0: -3, X1: 3, Z0, Z1, H, base: 0.45, dado: MINT });
  gableStrip(0, 3.0, -2.57, -0.2, 6.18, 6.0, 0.668);
  vent(1.6, 3.2, -1.6, 0.3);
  for (const x of [-1.38, 0, 1.38]) win(x, 1.96, Z0, 0.7, 0.6, '-z', { cell: 'vet', frame: TEAL, box: x !== 0, hood: ACCENT });
  for (const x of [-2.9, 2.9]) pipe(x, Z0, 3.0, '-z');
  // ---- the treatment strip at the back: exam table, lamp, meds bench and sink, towel shelf, IV stand
  workBench(-1.4, S.zi + 0.3, 2.2, '+z', ['meds', 'sink', 'meds'], { door: ACCENT, h: 0.82 });
  shelfUnit(1.5, S.zi + 0.2, 1.4, 1.7, '+z', { rows: 4, fill: ['towel', 'jar', 'box'] });
  box(STEEL, 0, 0.6, -1.25, 1.2, 0.06, 0.6);
  box(WHITE, 0, 0.64, -1.25, 1.1, 0.03, 0.52);
  box(STEEL, 0, 0.36, -1.25, 0.12, 0.48, 0.12);
  box(DARK, 0, 0.14, -1.25, 0.5, 0.04, 0.4);
  box(BLUSH, 0.25, 0.7, -1.25, 0.4, 0.06, 0.4); // a blanket
  box(STEEL, -0.7, 1.05, -0.9, 0.03, 1.85, 0.03);
  box(STEEL, -0.7, 0.14, -0.9, 0.4, 0.03, 0.06);
  box(SKY, -0.7, 1.75, -0.86, 0.12, 0.2, 0.06);
  tube(0, 3.0, -1.25, 1.2);
  tube(-1.8, 3.0, -1.6, 0.9);
  notice(2.75, 1.6, -1.6, '-x', 2, 0.48);
  notice(-2.75, 1.7, -1.1, '+x', 3, 0.4);

  // ---- the two recovery pens
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -2.33 : 0.31, x1 = s < 0 ? -0.31 : 2.33, cx = (x0 + x1) / 2, zb = 0.12, zf = 1.98, cz = (zb + zf) / 2;
    for (const x of [x0, x1]) for (const z of [zb, zf]) box(TEAL, x, 1.38, z, 0.14, 2.52, 0.14);
    box(IVORY, cx, 2.735, (zb + zf + 0.12) / 2, x1 - x0 + 0.25, 0.19, zf - zb + 0.3);
    box(TEAL, cx, 2.64, zf + 0.15, x1 - x0 + 0.25, 0.03, 0.04);
    // bars across the front, a rail, the pen door frame and its little sign
    for (let k = 0; k < 9; k++) box(IVORY, x0 + 0.16 + k * ((x1 - x0 - 0.32) / 8), 1.36, zf, 0.035, 2.4, 0.035);
    box(TEAL, cx, 1.1, zf + 0.03, x1 - x0, 0.05, 0.05);
    box(TEAL, cx, 2.56, zf + 0.03, x1 - x0, 0.05, 0.05);
    box(TEAL, cx, 0.16, zf + 0.03, x1 - x0, 0.06, 0.06);
    bar(IVORY, [x0 + 0.1, 0.2, zf + 0.06], [x1 - 0.1, 2.5, zf + 0.06], 0.03);
    sticker(SIGN, cx + s * 0.55, 1.45, zf + 0.06, 0.4, 0.1, '+z', stripCrop(0));
    // pen sides: low wooden boards, a back partition with a soft mint panel
    for (const x of [x0, x1]) box(WOOD, x, 0.6, cz, 0.04, 0.9, zf - zb - 0.14);
    box(MINT, cx, 1.0, zb + 0.02, x1 - x0 - 0.14, 1.7, 0.04);
    // bedding (straw), a water bowl
    box(SAND, cx, 0.24, cz + 0.05, 1.4, 0.19, 1.24);
    box(BUTTER, cx - 0.1, 0.34, cz, 1.2, 0.02, 1.0);
    cyl(SKY, cx + s * 0.75, 0.19, zf - 0.3, 0.13, 0.1, 10);
    cyl(WATER, cx + s * 0.75, 0.245, zf - 0.3, 0.1, 0.012, 10, true);
  }
  deer(-1.3, 0.33, 1.1, 1);
  // right pen: a perch branch, an owl, a nest box, a log
  bar(WOOD, [0.5, 1.3, 0.9], [2.15, 1.45, 1.0], 0.07);
  for (const x of [0.55, 2.1]) box(WOOD, x, 0.85, 0.95, 0.06, 1.0, 0.06);
  owl(1.4, 1.42, 0.96);
  box(WOOD, 1.95, 2.1, 0.35, 0.4, 0.4, 0.34);
  box(DARK, 1.95, 2.12, 0.525, 0.13, 0.13, 0.01);
  cylX(MUD, 1.3, 0.48, 0.5, 0.14, 0.7, { seg: 8 });

  // ---- the door portal at the left front, its plate, plants; fascia with the name above the pens
  const D = row.entrance;
  portal(D.x, Z1, { w: 0.95, h: 1.9, top: 2.62, floor: 0.12, steps: 1, stepDepth: 0.56, color: ACCENT, canopy: TEAL, canopyDepth: 0.55, cell: 'vet' });
  plate(plateCrop(2), D.x + 0.8, 1.6, Z1 + 0.005, 0.24, 0.12, '+z');
  // the name board standing on the roof's front eave (above the pens' flat roofs, as a rooftop sign)
  for (const s of [-1, 1]) { box(TEAL, s * 1.3, 3.2, -0.12, 0.07, 0.4, 0.07); bar(STEEL, [s * 1.3, 3.3, -0.14], [s * 1.3, 3.05, -0.6], 0.03); }
  signboard(2, 0, 3.4, -0.1, 3.0, 0.42, '+z', IVORY);
  pot(D.x - 0.7, 2.4, { r: 0.13, kind: 'flower', flower: PEACH });
  pot(-0.1, 2.35, { r: 0.15, kind: 'tall' });
  // ---- outside: the AC unit and bins at the right front, a pet carrier, a planter at the back
  acUnit(1.85, 2.83, 1.3, '+z', true);
  bins(2.25, 2.37, '+z');
  bench(0.8, 2.42, '+z', 1.0);
  return { materials, textures };
}
