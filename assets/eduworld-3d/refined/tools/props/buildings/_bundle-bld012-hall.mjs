// The long low test hall shared by 수리모형 실험홀 and 해양파랑 수조동 (bundle bld012): a 10 m open room (back wall with
// three windows, two side walls, no front wall), a flat roof over the back strip with the name board hanging from its
// front edge, the control corner under it, the door in a short wall flank at the left front, and the street details.
import {
  box, cylinder, transform, place, bar, cyl, cylX, pane, sticker, plate, plateCrop, smallCrop,
  openShell, flatRoof, door, signboard, win, acUnit, pipe, pot, bins, bench, bikeRack, tube, notice, screen,
  workBench, shelfUnit, chair, firstAid, clock,
  WALL, WALL2, CONC, SIGN, IVORY, TEAL, NAVY, SAGE, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, SKY, WHITE, TRIM, INNER, WOOD, RED,
} from './_bundle-bld012.mjs';

/** o: {Z0, Z1, roofZ1, sign (atlas row), plate (row), cell (screen cell), note, doorX, dado, bike, tank}. Returns the shell. */
export function hall(o) {
  const X0 = -5, X1 = 5, H = 2.02, { Z0, Z1 } = o;
  const s = openShell({ X0, X1, Z0, Z1, H, t: 0.18, base: 0.42, dado: o.dado, dadoH: 0.7 });
  // flat roof over the back strip, ceiling lights, the name board hanging from its front edge
  flatRoof(-5.09, 5.09, Z0 - 0.04, o.roofZ1, 2.18, { thick: 0.16 });
  for (const x of [-2.6, 2.9]) { box(STEEL, x, 2.215, (Z0 + o.roofZ1) / 2, 0.5, 0.05, 0.5); box(DARK, x, 2.243, (Z0 + o.roofZ1) / 2, 0.36, 0.006, 0.36); } // low roof vents
  for (const x of [-3.2, 0, 3.2]) tube(x, 2.02, (Z0 + o.roofZ1) / 2 + 0.2, 1.1);
  for (const x of [-1.5, 1.5]) box(STEEL, x, 1.98, o.roofZ1 + 0.05, 0.03, 0.12, 0.03);
  signboard(o.sign, 0, 1.72, o.roofZ1 + 0.04, 3.1, 0.43, '+z', IVORY);
  // the control corner along the back wall
  workBench(-2.9, Z0 + 0.5, 2.0, '+z', ['monitor', 'laptop', 'jars'], { door: ACCENT, cell: o.cell });
  chair(-3.3, Z0 + 1.2, 15, TEAL);
  screen(-0.9, 1.45, s.zi + 0.01, 1.1, 0.62, '+z', o.cell);
  notice(0.7, 1.4, s.zi + 0.01, '+z', o.note, 0.5);
  clock(1.6, 1.6, s.zi + 0.01, '+z');
  shelfUnit(3.4, Z0 + 0.4, 1.4, 1.6, '+z', { fill: ['boot', 'box', 'binder'] });
  firstAid(-4.6, 1.3, Z0 + 1.0, '+x');
  // a storage water tank (저수조) in the back corner, piped to the test basin
  cyl(SKY, 4.45, 0.75, Z0 + 1.35, 0.34, 1.26, 12); cyl(WHITE, 4.45, 1.4, Z0 + 1.35, 0.14, 0.06, 8);
  for (const k of [0.45, 1.05]) cylinder(WHITE, 4.45, k, Z0 + 1.35, 0.35, 0.04, { seg: 12, res: 10, caps: false });
  bar(STEEL, [4.45, 0.25, Z0 + 1.69], [4.45, 0.25, Z0 + 2.3], 0.05);
  // the door in a short wall flank at the left front
  const dx = o.doorX ?? -3.4, fx1 = dx + 0.55;
  box(WALL, (X0 + 0.18 + fx1) / 2, H / 2, Z1 - 0.08, fx1 - X0 - 0.18, H, 0.16, { uv: 1.5 });
  box(IVORY, (X0 + 0.18 + fx1) / 2, H + 0.02, Z1 - 0.08, fx1 - X0 - 0.12, 0.04, 0.22);
  box(TRIM, fx1 + 0.02, H / 2, Z1 - 0.08, 0.05, H, 0.2);
  door(dx, Z1, '+z', { w: 0.82, h: 1.7, floor: 0.12, color: TEAL, canopy: ACCENT, steps: 1, stepDepth: 0.4, canopyDepth: 0.42, cell: 'lab' });
  plate(plateCrop(o.plate), -4.5, 1.45, Z1, 0.28, 0.14, '+z');
  box(SAGE, dx, 0.005, Z1 + 0.25, 0.78, 0.01, 0.3);
  pot(-4.6, Z1 + 0.25, { kind: 'flower', flower: o.flower ?? BLUSH, r: 0.15 });
  // the street side: bench, bins, bicycle
  bench(3.9, Z1 + 0.28, '+z', 1.2, TEAL);
  bins(4.3, Z1 - 0.75, '+z', 0.12);
  if (o.bike) bikeRack(...o.bike);
  pot(2.95, Z1 + 0.3, { kind: 'tall', r: 0.13 });
  // outside: back windows with hoods, AC on the ground, drainpipes, side windows
  for (const x of [-2.3, 0, 2.3]) win(x, 1.36, Z0, 0.72, 0.6, '-z', { cell: x ? 'lab' : o.cell, hood: ACCENT, mull: 1, sill: 0.12 });
  acUnit(-4.0, 0, Z0, '-z');
  pipe(-4.75, Z0, 2.0, '-z'); pipe(4.75, Z0, 2.0, '-z');
  pipe(X1, Z1 - 0.3, 2.0, '+x'); pipe(X0, Z1 - 0.3, 2.0, '-x');
  win(X1, 1.3, (Z0 + o.roofZ1) / 2, 0.8, 0.55, '+x', { cell: 'lab', sill: 0.08 });
  win(X0, 1.3, (Z0 + o.roofZ1) / 2, 0.8, 0.55, '-x', { cell: 'lab', sill: 0.08 });
  box(CONC, 0, 0.005, Z1 + 0.27, 10, 0.01, 0.55);
  return s;
}
