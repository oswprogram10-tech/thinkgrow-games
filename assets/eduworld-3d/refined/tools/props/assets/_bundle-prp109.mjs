import { soft, hidden, woodPanel, desktop, print, screw, book, stack, bookend, basket, finish } from './_bundle-prp109-geometry.mjs';
import { makeMaterials } from './_bundle-prp109-materials.mjs';

function tray(M, x, y, z, w) {
  soft(M.LEG, x, y, z, w, 0.014, 0.28, 0.004);
  soft(M.LEG, x, y + 0.018, z - 0.134, w, 0.038, 0.012, 0.004);
  soft(M.LEG, x, y + 0.012, z + 0.134, w, 0.032, 0.012, 0.004);
  const hangerTop = 0.69;
  for (const s of [-1, 1]) for (const dz of [-0.105, 0.105]) {
    hidden(M.LEG, x + s * (w / 2 - 0.006), (y + hangerTop) / 2, z + dz, 0.012, hangerTop - y, 0.018);
  }
  stack(M, x - 0.015, y + 0.007, z + 0.018, { w: w * 0.76, d: 0.19, count: 1 });
  print(M, 'label7', x, y + 0.012, z + 0.1402, w * 0.44, 0.026);
  for (const s of [-1, 1]) screw(M, x + s * (w / 2 - 0.025), y + 0.012, z + 0.1402, '+z', 0.003);
}

function desk(row, M) {
  const { w: W, d: D, h: H, short } = row, teacher = short.endsWith('003'), pair = short.endsWith('002');
  const lx = W / 2 - 0.055, lz = D / 2 - 0.055;
  // Same two-layer top as the original: saturated edge underneath warm ivory laminate.
  soft(M.TRIM, 0, 0.72, 0, W, 0.065, D, 0.012, 0.5);
  desktop(M, W, D, H);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * lx, z = sz * lz;
    soft(M.LEG, x, 0.365, z, 0.045, 0.65, 0.045, 0.005);
    soft(M.RUBBER, x, 0.0275, z, 0.085, 0.055, 0.085, 0.009);
    soft(M.LEG, x, 0.059, z, 0.047, 0.01, 0.047, 0.002);
    hidden(M.STEEL, x, 0.681, z, 0.075, 0.012, 0.075);
    screw(M, x, 0.645, z + 0.02265, '+z', 0.005);
    screw(M, x, 0.645, z - 0.02265, '-z', 0.005);
  }
  // Narrow navy support tubes remain tucked below the original top.
  for (const z of [-lz, lz]) soft(M.LEG, 0, 0.675, z, 2 * lx - 0.045, 0.024, 0.025, 0.005);
  for (const x of [-lx, lx]) soft(M.LEG, x, 0.675, 0, 0.025, 0.024, 2 * lz, 0.005);
  const tag = teacher ? 1 : pair ? 0 : 2;
  print(M, 'label' + tag, teacher ? 0.2 : 0, 0.721, D / 2 + 0.00016, teacher ? 0.2 : 0.19, 0.047);
  if (teacher) {
    // Keep the original left pedestal, ivory carcass, blue drawer faces and brass handles.
    soft(M.IVORY, -0.35, 0.4, 0, 0.4, 0.55, 0.48, 0.008);
    for (const y of [0.3, 0.52]) {
      soft(M.LEG, -0.35, y, 0.243, 0.334, 0.194, 0.008, 0.003);
      soft(M.TRIM, -0.35, y, 0.25, 0.32, 0.18, 0.025, 0.006);
      for (const x of [-0.397, -0.303]) soft(M.BRASS, x, y, 0.267, 0.013, 0.025, 0.013, 0.003);
      soft(M.BRASS, -0.35, y, 0.276, 0.11, 0.018, 0.009, 0.004);
      print(M, y > 0.4 ? 'label7' : 'label8', -0.35, y - 0.052, 0.2627, 0.105, 0.027);
      screw(M, -0.49, y + 0.064, 0.2627, '+z', 0.0034);
      screw(M, -0.21, y + 0.064, 0.2627, '+z', 0.0034);
    }
    screw(M, -0.222, 0.563, 0.263, '+z', 0.008);
    hidden(M.LEG, -0.35, 0.143, 0.008, 0.35, 0.018, 0.43);
    tray(M, 0.225, 0.571, 0.065, 0.42);
  } else {
    for (const x of pair ? [-0.36, 0.36] : [0]) tray(M, x, 0.571, 0.065, pair ? 0.43 : 0.47);
  }
  // An inward-facing bag hook and tiny fasteners stay inside the original footprint.
  const hx = lx - 0.05;
  soft(M.STEEL, hx, 0.631, 0.205, 0.024, 0.045, 0.01, 0.004);
  soft(M.STEEL, hx, 0.611, 0.223, 0.018, 0.012, 0.046, 0.004);
  soft(M.STEEL, hx, 0.622, 0.244, 0.018, 0.03, 0.012, 0.004);
  screw(M, hx, 0.643, 0.211, '+z', 0.004);
}

function shelfHardware(M, xs, ys, front, back = null) {
  for (const x of xs) for (const y of ys) {
    screw(M, x, y, front, '+z', 0.0042);
    if (back !== null) screw(M, x, y, back, '-z', 0.0042);
  }
}

function supportPegs(M, xs, levels, zs) {
  for (const x of xs) for (const y of levels) for (const z of zs) soft(M.BRASS, x, y - 0.034, z, 0.018, 0.013, 0.024, 0.003);
}

function lowShelf(row, M) {
  const front = row.d / 2;
  for (const x of [-0.6, 0.6]) woodPanel(M, x, 0.5, 0.00875, 0.055, 1, 0.35, 0.006);
  const floors = [0.0825, 0.3858333333333333, 0.6891666666666667];
  for (let i = 0; i < 4; i++) soft(M.IVORY, 0, 0.055 + i * (0.91 / 3), 0.00875, 1.2, 0.055, 0.35, 0.006);
  woodPanel(M, 0, 0.5, -0.16625, 1.2, 1, 0.035, 0.004);
  shelfHardware(M, [-0.6, 0.6], [0.055, 0.358333333, 0.661666667, 0.965], front + 0.0001);
  // Rear-facing brads and a small school inventory label on the original wooden back.
  for (const x of [-0.548, 0.548]) for (const y of [0.065, 0.938]) screw(M, x, y, -0.18385, '-z', 0.0035);
  print(M, 'label13', 0.34, 0.13, -0.1839, 0.14, 0.04, '-z');
  supportPegs(M, [-0.563, 0.563], [0.358333333, 0.661666667], [0.11]);
  for (let i = 0; i < 3; i++) print(M, 'label' + (3 + i), -0.23, floors[i] - 0.026, front + 0.0002, 0.18, 0.041);
  const colours = [M.BLUE, M.MINT, M.PEACH, M.YELLOW, M.LILAC, M.SAGE];
  for (let level = 0; level < 3; level++) {
    for (let k = 0; k < 4; k++) book(M, { x: -0.46 + k * 0.066, floor: floors[level], z: 0.041, w: 0.045 + (k % 2) * 0.014, h: 0.175 + ((k + level) % 3) * 0.026, material: colours[(k + level) % colours.length], title: k + level });
    bookend(M, -0.18, floors[level], 0.04);
  }
  stack(M, 0.3, floors[0], 0.025, { w: 0.28, count: 3 });
  basket(M, 0.29, floors[1], 0.022);
  for (let k = 0; k < 3; k++) book(M, { x: 0.16 + k * 0.07, floor: floors[2], z: 0.035, h: 0.2 + k * 0.018, w: 0.054, material: colours[k + 2], title: k + 4, lean: k === 2 ? -7 : 0 });
  for (const x of [-0.6, 0.6]) hidden(M.RUBBER, x, 0.004, 0.00875, 0.045, 0.008, 0.3);
}

function doubleShelf(row, M) {
  for (const x of [-0.6, 0.6]) woodPanel(M, x, 0.9, 0, 0.055, 1.8, 0.6, 0.007);
  const floors = [0.0825, 0.6525, 1.2225];
  for (let i = 0; i < 4; i++) soft(M.IVORY, 0, 0.055 + i * 0.57, 0, 1.2, 0.055, 0.6, 0.007);
  shelfHardware(M, [-0.6, 0.6], [0.055, 0.625, 1.195, 1.765], 0.3001, -0.3001);
  supportPegs(M, [-0.563, 0.563], [0.625, 1.195], [-0.2, 0.2]);
  const colours = [M.MINT, M.BLUE, M.YELLOW, M.PEACH, M.LILAC, M.SAGE];
  for (const sign of [-1, 1]) {
    const facing = sign === 1 ? '+z' : '-z';
    for (let level = 0; level < 3; level++) {
      const floor = floors[level], offset = level === 1 ? 0.22 : -0.33;
      print(M, 'label' + (level + 3), sign * -0.27, floor - 0.026, sign * 0.3002, 0.18, 0.04, facing);
      for (let k = 0; k < 4; k++) book(M, { x: offset + k * 0.069, floor, z: sign * 0.168, w: 0.05 + (k % 2) * 0.009, h: 0.28 + ((k + level) % 3) * 0.043, d: 0.205, material: colours[(k + level + (sign < 0 ? 2 : 0)) % 6], title: k + level + (sign < 0 ? 3 : 0), facing });
      bookend(M, offset + 0.284, floor, sign * 0.168, facing);
      if (level === 1) stack(M, -0.3, floor, sign * 0.17, { w: 0.27, count: 2, facing });
    }
  }
  for (const x of [-0.6, 0.6]) for (const z of [-0.24, 0.24]) hidden(M.RUBBER, x, 0.004, z, 0.044, 0.008, 0.085);
}

function stairShelf(row, M) {
  const front = 0.17875, colours = [M.RED, M.BLUE, M.YELLOW];
  for (let column = 0; column < 3; column++) {
    const x = (column - 1) * 0.42, h = 0.65 + column * 0.32, middle = 0.325 + column * 0.16;
    for (const sx of [-1, 1]) woodPanel(M, x + sx * 0.2, h / 2, 0.00375, 0.035, h, 0.35, 0.004);
    for (const y of [0.035, middle, h - 0.025]) soft(M.IVORY, x, y, 0.00375, 0.4, 0.04, 0.35, 0.005);
    woodPanel(M, x, h / 2, -0.16625, 0.4, h, 0.025, 0.004);
    for (const dx of [-0.158, 0.158]) for (const y of [0.065, h - 0.065]) screw(M, x + dx, y, -0.17885, '-z', 0.0035);
    if (column === 0) print(M, 'label13', x, 0.13, -0.1789, 0.13, 0.037, '-z');
    const floor = middle + 0.02;
    // The three red, blue and golden original display books keep their positions and ivory fronts.
    soft(colours[column], x, floor + 0.095, 0.00375, 0.1, 0.18, 0.1, 0.004);
    print(M, 'book' + column, x, floor + 0.095, 0.05975, 0.085, 0.1548);
    print(M, 'pages', x, floor + 0.1852, 0.00375, 0.077, 0.089, 'up');
    print(M, 'label' + (9 + column), x, middle - 0.001, front + 0.0002, 0.145, 0.031);
    shelfHardware(M, [x - 0.2, x + 0.2], [0.035, middle, h - 0.025], front + 0.0001);
    for (let k = 0; k < 3; k++) book(M, { x: x - 0.115 + k * 0.06, floor: 0.055, z: 0.03, h: 0.155 + ((k + column) % 3) * 0.024, w: 0.045, d: 0.18, material: [M.MINT, M.PEACH, M.LILAC][(k + column) % 3], title: k + column + 3 });
    bookend(M, x + 0.085, 0.055, 0.025);
    for (const sx of [-1, 1]) hidden(M.RUBBER, x + sx * 0.2, 0.003, 0.00375, 0.025, 0.006, 0.29);
  }
}

export default async function make(row) {
  const { M, materials, textures } = await makeMaterials(row);
  if (row.short.includes('-desk-')) desk(row, M);
  else if (row.short.endsWith('003')) stairShelf(row, M);
  else if (row.short.endsWith('002')) doubleShelf(row, M);
  else lowShelf(row, M);
  return finish(row, materials, textures);
}
