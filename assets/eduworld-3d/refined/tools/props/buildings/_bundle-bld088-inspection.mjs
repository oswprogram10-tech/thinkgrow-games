import { look, box, cylinder, decal, transform, label, windowPane, wallLamp, door, buildingSign, louver, acUnit, drain, bench, plant, bin, profileRoof, finish } from './_bundle-bld088.mjs';

function workbench(M, x, z) {
  for (const s of [-1, 1]) box(M.accent, x + s * 0.51, 0.59, z, 0.055, 0.82, 0.43);
  box(M.wood, x, 1.02, z, 1.20, 0.07, 0.54, { uv: 1.2 });
  box(M.accent, x, 0.58, z - 0.08, 1.02, 0.42, 0.30);
  box(M.steel, x, 0.77, z + 0.077, 0.20, 0.022, 0.018);
  box(M.dark, x + 0.23, 1.21, z - 0.05, 0.33, 0.27, 0.045);
  box(M.sky, x + 0.23, 1.21, z - 0.021, 0.27, 0.20, 0.012);
  box(M.dark, x + 0.23, 1.07, z - 0.05, 0.055, 0.10, 0.055);
  box(M.yellow, x - 0.29, 1.10, z, 0.28, 0.10, 0.22);
}

function toolCart(M, x, z) {
  box(M.accent, x, 0.53, z, 0.50, 0.48, 0.37);
  box(M.steel, x, 0.79, z, 0.56, 0.045, 0.42);
  for (const y of [0.44, 0.59]) box(M.steel, x, y, z + 0.193, 0.25, 0.022, 0.016);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(M.dark, x + sx * 0.19, 0.25, z + sz * 0.14, 0.07, 0.04, { axis: 'x', seg: 8, res: 2 });
  box(M.yellow, x - 0.09, 0.84, z, 0.25, 0.06, 0.16);
}

export default async function make(row) {
  const result = await look(row, 'hall'), { M, extended: B } = result;
  const cx = B ? -0.7 : 0, half = B ? 3.882 : 3.6;
  const x0 = cx - half, x1 = cx + half;
  const floorBack = B ? -3.4785 : -3.596, floorFront = B ? 3.3485 : 3.504;
  const back = B ? -3.4935 : -3.611, front = B ? 3.2785 : 3.434;
  const top = B ? 3.83 : 3.33;
  box(M.base, cx, 0.09, (floorBack + floorFront) / 2, 2 * half, 0.18, floorFront - floorBack);
  box(M.wall, cx, (top + 0.18) / 2, back + 0.075, 2 * half, top - 0.18, 0.15, { res: 1.0 });
  decal(M.inside, cx, (top + 0.18) / 2, back + 0.154, 2 * half - 0.30, top - 0.18, '+z');
  for (const s of [-1, 1]) {
    const x = cx + s * (half - 0.075);
    box(M.wall, x, (top + 0.18) / 2, (floorBack + floorFront) / 2, 0.15, top - 0.18, floorFront - floorBack, { res: 1.0 });
    box(M.accent, x + s * 0.078, 0.57, (floorBack + floorFront) / 2, 0.014, 0.78, floorFront - floorBack);
  }
  box(M.accent, cx, 0.57, back - 0.008, 2 * half, 0.78, 0.016);
  // Four 14 cm posts and the original full-width open bay header. No front wall is introduced.
  for (let i = 0; i <= 3; i++) box(M.trim, x0 + i * 2 * half / 3, (top + 0.18) / 2, front, 0.14, top - 0.18, 0.14);
  for (let i = 1; i <= 3; i++) for (const y of [0.41, 0.55, 0.69]) decal(M.yellow, x0 + i * 2 * half / 3, y, front + 0.074, 0.116, 0.065, '+z');
  box(M.wall, cx, top - 0.105, front + 0.02, 2 * half, 0.45, 0.15);
  const bayW = 2 * half / 3;
  for (let i = 0; i < 3; i++) {
    const bx = x0 + bayW * (i + 0.5);
    for (let j = 0; j < 3; j++) box(M.roof, bx, top - 0.155 - j * 0.12, front + 0.10, bayW - 0.25, 0.07, 0.07);
    box(M.yellow, bx, 0.195, (floorBack + floorFront) / 2, 0.06, 0.02, floorFront - floorBack - 0.35);
    // Original narrow inspection rails stay separate, including the offset first/last pairs.
    const tracks = B ? [[-3.2492, -2.8092], [-0.92, -0.48], [1.4092, 1.8492]] : [[-2.38, -1.94], [-0.22, 0.22], [1.94, 2.38]];
    const [r0, r1] = tracks[i];
    for (let j = 0; j < 8; j++) box(M.wood, (r0 + r1) / 2, 0.192, floorBack + 0.35 + j * (floorFront - floorBack - 0.7) / 7, r1 - r0 + 0.25, 0.024, 0.09, { uv: 0.5 });
    for (const rx of [r0, r1]) {
      box(M.dark, rx, 0.2175, (floorBack + floorFront) / 2, 0.04, 0.035, floorFront - floorBack - 0.10);
      box(M.steel, rx, 0.239, (floorBack + floorFront) / 2, 0.025, 0.008, floorFront - floorBack - 0.10);
    }
    label(M, `bay${i + 1}`, bx, top - 0.105, front + 0.102, 0.28, 0.18);
    box(M.steel, bx, top - 0.36, 0.3, 0.055, 0.035, 3.4);
    box(M.light, bx, top - 0.385, 0.3, 0.09, 0.028, 1.25);
    const ceiling = B ? 3.75 : 3.23, fixtureTop = top - 0.3425;
    for (const z of [-0.9, 1.5]) box(M.steel, bx, (ceiling + fixtureTop) / 2, z, 0.022, ceiling - fixtureTop, 0.022);
    wallLamp(M, x0 + (i + 1) * bayW, top - 0.48, front + 0.07);
  }
  if (B) {
    const profile = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI - i * Math.PI / 16;
      profile.push([cx + 4.032 * Math.cos(a), 3.83 + 0.90 * Math.sin(a)]);
    }
    profileRoof(M.roof, M.trim, profile, -3.6285, 3.4985, 3.75);
    for (const i of [3, 5, 7, 9, 11, 13]) {
      const [x, y] = profile[i];
      box(M.seam, x, y + 0.004, -0.065, 0.018, 0.008, 7.127);
    }
  } else {
    // The A hall has a low gable running across x, with the original small ridge cap.
    profileRoof(M.roof, M.roof, [[-3.746, 3.33], [-0.046, 4.13], [3.654, 3.33]], -3.75, 3.75, 3.23, 'z');
    for (const z of [-3.746, 3.654]) box(M.roof, 0, 3.28, z, 7.5, 0.12, 0.09);
    const ridge = cylinder(M.roof, 0, 4.155, -0.046, 0.05, 7.5, { axis: 'x', seg: 6, res: 10 });
    transform(ridge, { rotX: 30, about: [0, 4.155, -0.046] });
    for (const x of [-3.0, -1.5, 0, 1.5, 3.0]) for (const s of [-1, 1]) {
      const p = box(M.seam, 0, 0, 0, 0.018, 0.012, Math.hypot(3.7, 0.8));
      transform(p, { rotX: s * Math.atan2(0.8, 3.7) * 180 / Math.PI, move: [x, 3.737, -0.046 + s * 1.85] });
    }
  }
  buildingSign(M, 'hall', cx, B ? 3.855 : 3.355, front + 0.095, B ? 3.5235 : 3.679, 1.70);
  if (B) {
    // The original narrow office and its flat parapet roof stay on the right, below the barrel roof.
    const ox = 3.782, oz = -0.065, ow = 1.40, od = 5.1203, of = 2.49515, ob = -2.62515;
    box(M.base, ox, 0.10, oz, 1.55, 0.16, 5.2703);
    box(M.wall, ox, 1.28, oz, ow, 2.20, od);
    box(M.accent, 4.489, 0.37, oz, 0.014, 0.38, od);
    box(M.roof, ox, 2.445, oz, 1.80, 0.13, od + 0.4);
    for (const s of [-1, 1]) {
      box(M.wall, ox + s * 0.90, 2.52, oz, 0.10, 0.28, od + 0.4);
      box(M.wall, ox, 2.52, oz + s * (od / 2 + 0.2), 1.80, 0.28, 0.10);
    }
    for (const z of [-1.4475, 1.3175]) windowPane(M, 4.482, 1.145, z, 0.73, 0.83, '+x', true);
    for (const x of [3.432, 4.132]) windowPane(M, x, 1.22, ob, 0.396, 0.78, '-z', true);
    door(M, row, { w: 0.58, top: 1.70, wall: of, plate: 'hallB' });
    box(M.trim, ox, 2.04, of + 0.014, 1.02, 0.24, 0.028);
    label(M, 'office', ox, 2.04, of + 0.032, 0.95, 0.20);
    acUnit(M, 4.482, 1.93, -0.05, '+x');
    drain(M, 4.482, 2.30, 2.53, '+x');
    plant(M, 4.28, 2.87, 0, 0.72);
    bin(M, 3.26, 2.87);
  } else {
    box(M.wall, -3.10, 1.53, 3.464, 1.06, 2.70, 0.18);
    door(M, row, { w: 0.81, top: 1.90, wall: 3.554, plate: 'hallA', step: 0.012, above: true });
    acUnit(M, 3.60, 1.52, -1.60, '+x', 0.14);
    for (const z of [0.25, 2.05]) windowPane(M, 3.60, 2.18, z, 1.12, 0.66, '+x', true);
    bin(M, -3.22, 3.10, 0.18);
    plant(M, -2.69, 3.14, 0.18, 0.70);
  }
  for (const s of [-1, 1]) drain(M, cx + s * (half - 0.16), back, top - 0.05, '-z');
  louver(M, cx, 2.26, back, 1.10, 0.56, '-z');
  for (const z of [-1.85, 0.05, 1.95]) windowPane(M, x0, B ? 2.54 : 2.18, z, 1.05, 0.60, '-x', true);
  box(M.trim, cx - 1.93, 1.22, back - 0.045, 0.57, 0.72, 0.09);
  label(M, 'danger', cx - 1.93, 1.28, back - 0.095, 0.46, 0.23, '-z');
  cylinder(M.steel, cx - 1.93, 0.51, back - 0.043, 0.018, 0.70, { seg: 6, res: 2 });
  for (const y of [0.30, 0.73]) box(M.steel, cx - 1.93, y, back - 0.025, 0.065, 0.035, 0.050);
  box(M.trim, cx + 1.98, 1.56, back - 0.009, 0.70, 0.37, 0.018);
  label(M, 'safety', cx + 1.98, 1.56, back - 0.022, 0.65, 0.325, '-z');
  // Visible workshop furnishings, backed against the existing rear wall rather than blocking the bays.
  workbench(M, cx - 1.70, back + 0.52);
  workbench(M, cx + 1.38, back + 0.52);
  box(M.trim, cx, 1.67, back + 0.175, 0.95, 0.54, 0.05);
  label(M, 'safety', cx, 1.67, back + 0.206, 0.86, 0.43);
  box(M.accent, x0 + 0.31, 0.92, -1.55, 0.38, 1.48, 0.66);
  box(M.trim, x0 + 0.31, 1.32, -1.212, 0.24, 0.40, 0.016);
  label(M, 'controls', x0 + 0.31, 1.32, -1.199, 0.22, 0.15);
  toolCart(M, cx - 0.92, 0.85);
  toolCart(M, x1 - 0.47, 1.82);
  bench(M, x0 + 0.38, -0.05, 1.05, '+x', 0.18);
  for (const [i, x] of (B ? [-3.3398, -3.0998] : [-2.448, -2.208]).entries()) {
    box(M.base, x, (0.32 + i * 0.035) / 2, floorBack + 0.12, 0.16, 0.32 + i * 0.035, 0.20);
    box(M.yellow, x, 0.31 + i * 0.035, floorBack + 0.12, 0.16, 0.02, 0.20);
  }
  return finish(row, result);
}
