// 염수분무 부식시험동 (salt spray corrosion test hall): an open room (back wall with three windows, two side walls) under
// a barrel-vault roof over the back strip. At the left lies the big salt-spray chamber (a drum with a teal door ring)
// on its plinth, half through the left wall; at the right a tall rack of tilted metal test coupons; in front a raised
// loading platform with a crate rack and a bench. The door portal stands at the left front.
import {
  finish, box, cylinder, transform, place, bar, cyl, cylZ, cylX, pane, sticker, plate, plateCrop, smallCrop, stripCrop,
  openShell, portal, signboard, win, acUnit, pipe, vent, pot, bins, bench, bikeRack, tube, notice, screen,
  workBench, shelfUnit, chair, cone, firstAid, clock, planter,
  WALL, WALL2, CONC, SIGN, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, WHITE, SAND, TRIM,
  INNER, SOIL, RUST, RED, ORANGE, WOOD,
} from './_bundle-bld012.mjs';

export default async function make(row) {
  const out = await finish({ wall: [246, 224, 196], wall2: [214, 150, 120], roof: [100, 158, 172], accent: [240, 168, 120], trim: [96, 150, 164], inner: [252, 248, 238], floor: [214, 222, 218], conc: [226, 214, 196] });
  const H = 2.32, Z0 = -3.32, Z1 = 1.68, X0 = -3.55, X1 = 3.85, cx = 0.15;
  const s = openShell({ X0, X1, Z0, Z1, H, t: 0.18, base: 0.45, dado: PEACH, dadoH: 0.8 });

  // ---- the barrel vault over the back strip (z -3.32 .. -0.92), its end fills on the side walls
  const vz = -2.12, chord = 2.4, rise = 0.63, R = (chord * chord / 4 + rise * rise) / (2 * rise), yc = H + rise - R, half = Math.asin(chord / 2 / R), n = 8;
  for (let i = 0; i < n; i++) {
    const a0 = -half + (2 * half * i) / n, a1 = a0 + (2 * half) / n, am = (a0 + a1) / 2, wseg = 2 * R * Math.sin(half / n) + 0.02;
    const slab = box(ROOF, 0, -0.045, 0, X1 - X0 + 0.12, 0.09, wseg, { uv: 1.2, res: i % 2 ? 0 : 2 });
    transform(slab, { rotX: (am * 180) / Math.PI, move: [cx, yc + R * Math.cos(am), vz + R * Math.sin(am)] });
    // a seam strip on every other joint
    if (i) { const sj = box(TRIM, 0, 0.005, 0, X1 - X0 + 0.13, 0.03, 0.05); transform(sj, { rotX: (a0 * 180) / Math.PI, move: [cx, yc + R * Math.cos(a0), vz + R * Math.sin(a0)] }); }
    const top = yc + R * Math.cos(am) - 0.06, zz = vz + R * Math.sin(am), dz = R * (Math.sin(a1) - Math.sin(a0));
    if (top > H + 0.02) for (const x of [X0 + 0.09, X1 - 0.09]) box(WALL, x, (H + top) / 2, zz, 0.18, top - H, dz + 0.01);
  }
  for (const x of [-1.2, 1.9]) { box(STEEL, x, H + rise + 0.03, vz, 0.5, 0.08, 0.34); box(DARK, x, H + rise + 0.03, vz + 0.172, 0.4, 0.04, 0.005); } // ridge vents
  for (const sz of [-1, 1]) box(TRIM, cx, H - 0.02, vz + sz * (chord / 2 + 0.04), X1 - X0 + 0.14, 0.08, 0.1); // gutters
  for (const x of [-1.6, 1.0, 2.6]) tube(x, 2.42, -1.6, 1.0);

  // ---- the salt-spray chamber on its plinth
  const dx = -2.62, dy = 1.55;
  box(CONC, dx, 0.2, -0.64, 2.17, 0.4, 2.01);
  box(TRIM, dx, 0.42, -0.64, 2.2, 0.04, 2.04);
  for (const z of [-1.3, 0.0]) box(STEEL, dx, 0.5, z, 1.8, 0.2, 0.18); // saddles
  cylZ(WHITE, dx, dy, -0.66, 1.18, 1.8, { seg: 20 });
  for (const z of [-1.2, -0.66, -0.12]) cylZ(TEAL, dx, dy, z, 1.2, 0.06, { seg: 20, caps: false });
  cylZ(TEAL, dx, dy, 0.31, 1.27, 0.16, { seg: 20 });
  cylZ(IVORY, dx, dy, 0.42, 1.08, 0.08, { seg: 20 });
  cylZ(MINT, dx, dy + 0.15, 0.47, 0.36, 0.04, { seg: 14 });
  cylZ(TEAL, dx, dy + 0.15, 0.46, 0.42, 0.03, { seg: 14, caps: false });
  cylZ(STEEL, dx, dy - 0.5, 0.5, 0.17, 0.04, { seg: 10 }); // the hand wheel
  box(STEEL, dx, dy - 0.5, 0.53, 0.32, 0.03, 0.02); box(STEEL, dx, dy - 0.5, 0.53, 0.03, 0.32, 0.02);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.4; box(NAVY, dx + Math.cos(a) * 1.18, dy + Math.sin(a) * 1.18, 0.42, 0.1, 0.1, 0.12); }
  box(STEEL, dx + 1.1, dy, 0.45, 0.08, 0.5, 0.1); // hinge
  sticker(SIGN, dx, dy + 0.72, 0.465, 0.6, 0.15, '+z', stripCrop(1));
  // control cabinet, salt-solution tank, compressor, pipes
  box(WHITE, -0.95, 0.75, -0.6, 0.55, 1.5, 0.45);
  box(NAVY, -0.95, 1.15, -0.37, 0.4, 0.32, 0.02);
  pane(-0.95, 1.15, -0.355, 0.34, 0.26, '+z', 'lab');
  for (const [k, m] of [[0, LEAF], [1, BUTTER], [2, RED]]) box(m, -1.1 + k * 0.15, 0.8, -0.37, 0.07, 0.07, 0.02);
  sticker(SIGN, -0.95, 0.55, -0.36, 0.4, 0.2, '+z', smallCrop(0));
  cyl(SKY, -2.9, 0.75, -2.65, 0.36, 1.3, 14);
  cyl(WHITE, -2.9, 1.44, -2.65, 0.2, 0.1, 10);
  box(WHITE, -2.9, 0.9, -2.285, 0.3, 0.3, 0.01);
  sticker(SIGN, -2.9, 0.9, -2.28, 0.28, 0.14, '+z', stripCrop(2));
  bar(STEEL, [-2.9, 1.45, -2.65], [-2.9, 2.2, -2.2], 0.05);
  bar(STEEL, [-2.9, 2.2, -2.2], [-2.62, 2.2, -1.6], 0.05);
  box(NAVY, -1.75, 0.4, -2.75, 0.7, 0.55, 0.55); box(STEEL, -1.75, 0.4, -2.47, 0.4, 0.3, 0.01);
  bar(STEEL, [-1.75, 0.7, -2.6], [-1.75, 2.15, -1.5], 0.04);

  // ---- the back strip: bench with laptop and analyser, notices, clock, first aid
  workBench(0.75, Z0 + 0.5, 2.2, '+z', ['laptop', 'analyzer', 'boxes'], { door: PEACH, cell: 'salt' });
  chair(0.3, -2.2, 12, TEAL);
  notice(2.45, 1.55, s.zi + 0.01, '+z', 1, 0.5);
  clock(-0.2, 1.95, s.zi + 0.01, '+z');
  firstAid(2.45, 0.95, s.zi + 0.01, '+z');
  cyl(RED, 3.5, 0.37, -2.9, 0.09, 0.5, 8); box(DARK, 3.5, 0.66, -2.9, 0.06, 0.08, 0.06); // extinguisher

  // ---- the coupon rack at the right: tilted metal test plates, some rusted
  const ax0 = 1.5, ax1 = 3.62, az = -0.25;
  for (const x of [ax0, ax1]) box(TEAL, x, 1.38, az, 0.1, 2.76, 0.93);
  [0.29, 1.22, 2.15].forEach((y, r) => {
    box(IVORY, (ax0 + ax1) / 2, y, az, ax1 - ax0, 0.06, 0.92);
    for (let c = 0; c < 3; c++) for (let k = 0; k < 2; k++) {
      const m = [STEEL, RUST, MINT, PEACH, RUST, MINT][(r * 3 + c + k) % 6], p = box(m, 0, 0, 0, 0.52, 0.5, 0.03);
      transform(p, { rotX: -25, move: [ax0 + 0.37 + c * 0.69, y + 0.27, az - 0.18 + k * 0.38] });
    }
  });
  sticker(SIGN, (ax0 + ax1) / 2, 2.5, az + 0.47, 0.8, 0.2, '+z', smallCrop(0));
  box(BUTTER, (ax0 + ax1) / 2, 2.5, az + 0.46, 0.84, 0.24, 0.02);

  // ---- the raised platform in front with the crate rack, steps and a bench
  const pz0 = 1.3, pz1 = 3.32, px = 0.15;
  box(CONC, px, 0.195, (pz0 + pz1) / 2, 2.48, 0.39, pz1 - pz0);
  box(ORANGE, px, 0.39, pz1 - 0.04, 2.48, 0.012, 0.08); // yellow edge line
  for (const sx of [-1, 1]) box(CONC, px + sx * 1.42, 0.1, 2.6, 0.36, 0.2, 0.8); // side steps
  const bx0 = -0.94, bx1 = 1.23, bz = 1.77;
  for (const x of [bx0, bx1]) box(TEAL, x, 0.39 + 1.085, bz, 0.1, 2.17, 0.93);
  [0.5, 1.33, 2.16].forEach((y, r) => {
    box(IVORY, (bx0 + bx1) / 2, y, bz, bx1 - bx0, 0.06, 0.92);
    if (r === 2) return;
    for (let c = 0; c < 3; c++) {
      const x = bx0 + 0.38 + c * 0.7;
      if ((r + c) % 3 === 2) { cyl(SKY, x, y + 0.27, bz, 0.22, 0.48, 10); cyl(WHITE, x, y + 0.52, bz, 0.08, 0.04, 8); }
      else { box(WOOD, x, y + 0.26, bz, 0.54, 0.46, 0.65); box(SAND, x, y + 0.26, bz + 0.33, 0.3, 0.14, 0.01); }
    }
  });
  for (let c = 0; c < 3; c++) box([PEACH, SKY, WHITE][c], bx0 + 0.38 + c * 0.7, 2.31, bz, 0.5, 0.24, 0.5);
  bench(px, 3.3, '+z', 1.6, TEAL);

  // ---- the door portal at the left front
  portal(-2.37, 1.86, { w: 0.85, h: 1.95, floor: 0.12, top: 2.3, t: 0.18, pier: 0.16, color: TEAL, canopy: ACCENT, steps: 1, stepDepth: 0.36, canopyDepth: 0.5, cell: 'lab' });
  plate(plateCrop(1), -3.12, 1.55, 1.86, 0.26, 0.13, '+z');
  box(SAGE, -2.37, 0.005, 2.4, 0.8, 0.01, 0.3);
  pot(-3.35, 2.3, { kind: 'flower', flower: BUTTER, r: 0.16 });
  pot(-1.45, 2.25, { kind: 'tall', r: 0.14 });

  // ---- the name board on the vault's front edge
  signboard(1, -0.15, 2.55, -0.9, 2.9, 0.41, '+z', IVORY);
  for (const x of [-1.3, 1.0]) box(STEEL, x, 2.4, -0.94, 0.04, 0.2, 0.06);

  // ---- street side: bins, bicycle, cone, planter, apron
  box(CONC, cx, 0.005, 2.6, 7.4, 0.01, 1.84);
  bins(3.0, 1.1, '+z', 0.12);
  bikeRack(3.0, 2.75, '+z', SKY);
  cone(-1.3, 3.2); cone(1.6, 3.25);
  planter(2.1, 3.35, 1.0, { d: 0.32, flowers: [PEACH, BUTTER] });

  // ---- outside walls: back windows with hoods, AC on the ground, pipes, vent duct
  for (const x of [-1.55, 0.15, 1.85]) win(x, 1.58, Z0, 0.72, 0.62, '-z', { cell: x === 0.15 ? 'salt' : 'lab', hood: ACCENT, mull: 1, sill: 0.12 });
  acUnit(3.0, 0, Z0, '-z');
  pipe(-3.3, Z0, 2.3, '-z'); pipe(3.6, Z0, 2.3, '-z');
  box(STEEL, 0.9, 1.4, Z0 - 0.15, 0.3, 2.8, 0.3); // exhaust duct up the back
  box(STEEL, 0.9, 2.84, Z0 - 0.15, 0.4, 0.06, 0.4);
  pipe(X1, 1.4, 2.3, '+x');
  win(X1, 1.5, -2.1, 0.8, 0.6, '+x', { cell: 'lab', sill: 0.08 });
  notice(X1, 1.45, 0.6, '+x', 1, 0.44);

  return { ...out, bake: { rays: 48, far: 1.2 } };
}
