import { allParts, box, cylinder, roundedBox } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { atlasDecal, bundleTextures } from './_bundle-bld148-art.mjs';

function panel(material, x, y, z, w, h, d) {
  return box(material, x, y, z, w, h, d);
}

function hipRoof(material, cx, cz, w, d, eaveY, topY, inset, thickness = 0.09) {
  const ridgeHalf = Math.max(0.25, w / 2 - inset), z = d / 2;
  const front = [
    [-w / 2, eaveY, z], [w / 2, eaveY, z], [ridgeHalf, topY, 0], [-ridgeHalf, topY, 0],
  ];
  const back = [
    [w / 2, eaveY, -z], [-w / 2, eaveY, -z], [-ridgeHalf, topY, 0], [ridgeHalf, topY, 0],
  ];
  const left = [[-w / 2, eaveY, -z], [-w / 2, eaveY, z], [-ridgeHalf, topY, 0]];
  const right = [[w / 2, eaveY, z], [w / 2, eaveY, -z], [ridgeHalf, topY, 0]];
  const surfaces = [front, back, left, right];
  const P = [], N = [], U = [], I = [];
  const addSurface = (vertices, lower) => {
    const v = vertices.map(([x, y, zz]) => [x + cx, y - (lower ? thickness : 0), zz + cz]);
    for (let i = 1; i < v.length - 1; i++) {
      let tri = [v[0], v[i], v[i + 1]];
      let a = tri[1].map((q, k) => q - tri[0][k]), b = tri[2].map((q, k) => q - tri[0][k]);
      let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      if ((!lower && n[1] < 0) || (lower && n[1] > 0)) {
        tri = [tri[0], tri[2], tri[1]];
        n = n.map((q) => -q);
      }
      const length = Math.hypot(...n) || 1;
      n = n.map((q) => q / length);
      const base = P.length / 3;
      for (const q of tri) {
        P.push(...q); N.push(...n); U.push(q[0], q[2]);
      }
      I.push(base, base + 1, base + 2);
    }
  };
  for (const face of surfaces) {
    addSurface(face, false);
    addSurface(face, true);
  }
  const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });

  // The shallow eave boards make the paper-thin roof shell read as a finished hip roof.
  const fasciaY = eaveY;
  panel(material, cx, fasciaY, cz + d / 2 - 0.025, w, 0.12, 0.05);
  panel(material, cx, fasciaY, cz - d / 2 + 0.025, w, 0.12, 0.05);
  panel(material, cx - w / 2 + 0.025, fasciaY, cz, 0.05, 0.12, d);
  panel(material, cx + w / 2 - 0.025, fasciaY, cz, 0.05, 0.12, d);
}

function frontWindow(M, x, y, z, paneW, kind) {
  const outerW = paneW + 0.128, outerH = 1.78, paneH = 1.65;
  const paneZ = z + 0.035, frameZ = z + 0.07;
  panel(M.glass, x, y, paneZ, paneW, paneH, 0.024);
  panel(M.trim, x - outerW / 2 + 0.032, y, frameZ, 0.064, outerH, 0.07);
  panel(M.trim, x + outerW / 2 - 0.032, y, frameZ, 0.064, outerH, 0.07);
  panel(M.trim, x, y - outerH / 2 + 0.032, frameZ, outerW - 0.128, 0.064, 0.07);
  panel(M.trim, x, y + outerH / 2 - 0.032, frameZ, outerW - 0.128, 0.064, 0.07);
  panel(M.trim, x, y, frameZ + 0.038, 0.034, paneH, 0.024);
  panel(M.trim, x, y - 0.04, frameZ + 0.039, paneW, 0.035, 0.024);
  panel(M.trim, x, y - outerH / 2 - 0.005, z + 0.045, outerW + 0.09, 0.07, 0.19);
  // Small, readable window displays sit just proud of the opaque sky-coloured pane.
  panel(M.shelf, x, y - 0.37, z + 0.095, 1.24, 0.07, 0.16);
  if (kind === 'reuse') {
    panel(M.displayA, x - 0.38, y - 0.175, z + 0.12, 0.34, 0.32, 0.20);
    panel(M.displayB, x + 0.13, y - 0.195, z + 0.12, 0.30, 0.28, 0.20);
    panel(M.displayC, x + 0.40, y - 0.135, z + 0.12, 0.18, 0.40, 0.20);
    // A repaired radio, a small box and a pair of books read as reuse
    // goods while the original uninterrupted teal pane stays flat.
    panel(M.door, x - 0.38, y - 0.14, z + 0.226, 0.22, 0.17, 0.012);
    panel(M.brass, x - 0.31, y - 0.18, z + 0.239, 0.034, 0.034, 0.012);
    panel(M.metal, x - 0.38, y, z + 0.12, 0.17, 0.045, 0.09);
    panel(M.emblem, x + 0.40, y + 0.03, z + 0.226, 0.13, 0.035, 0.012);
    panel(M.displayB, x + 0.57, y - 0.175, z + 0.12, 0.10, 0.32, 0.18);
  } else {
    panel(M.displayA, x - 0.34, y - 0.14, z + 0.12, 0.20, 0.39, 0.18);
    panel(M.displayB, x + 0.16, y - 0.205, z + 0.12, 0.36, 0.26, 0.18);
    panel(M.displayC, x + 0.39, y - 0.165, z + 0.12, 0.17, 0.34, 0.18);
    cylinder(M.displayC, x - 0.34, y + 0.08, z + 0.13, 0.075, 0.17, { seg: 8, res: 0.2 });
    cylinder(M.leaf, x - 0.34, y + 0.21, z + 0.13, 0.016, 0.15, { seg: 6, res: 1 });
    cylinder(M.flower, x - 0.34, y + 0.30, z + 0.13, 0.09, 0.09, { seg: 8, res: 1 });
    panel(M.emblem, x + 0.16, y - 0.16, z + 0.217, 0.25, 0.13, 0.012);
  }
}

function sideDetails(M, halfW, backZ, frontZ, type) {
  // One framed utility window on the right-hand return and the neighbourhood AC condenser below it.
  const x = halfW + 0.025, wz = backZ + (frontZ - backZ) * 0.34;
  panel(M.glass, x + 0.02, 1.76, wz, 0.025, 0.74, 1.05);
  panel(M.trim, x + 0.052, 1.76, wz - 0.56, 0.07, 0.86, 0.08);
  panel(M.trim, x + 0.052, 1.76, wz + 0.56, 0.07, 0.86, 0.08);
  panel(M.trim, x + 0.052, 1.37, wz, 0.07, 0.08, 1.18);
  panel(M.trim, x + 0.052, 2.15, wz, 0.07, 0.08, 1.18);
  const acZ = backZ + (frontZ - backZ) * 0.68;
  panel(M.metal, halfW + 0.105, 0.99, acZ, 0.19, 0.62, 0.78);
  panel(M.trim, halfW + 0.21, 0.99, acZ, 0.018, 0.39, 0.53);
  for (let i = 0; i < 4; i++) panel(M.metal, halfW + 0.223, 0.84 + i * 0.095, acZ, 0.012, 0.025, 0.48);
  panel(M.metal, halfW + 0.105, 0.6575, acZ, 0.23, 0.045, 0.82);
  for (const dz of [-0.27, 0.27]) panel(M.metal, halfW + 0.02, 0.73, acZ + dz, 0.05, 0.26, 0.045);

  // Downpipe at the front corner, an outlet elbow, and two understated side-wall fittings.
  const px = halfW + 0.042, pz = frontZ - 0.17;
  panel(M.metal, px, 1.70, pz, 0.075, 3.04, 0.075);
  panel(M.metal, px, 0.18, pz + 0.075, 0.075, 0.075, 0.22);
  for (const y of [0.66, 2.70]) panel(M.metal, halfW + 0.01, y, pz, 0.14, 0.055, 0.12);
  if (type === 'funeral') {
    panel(M.trim, -halfW - 0.025, 0.40, backZ + 0.62, 0.06, 0.28, 0.36);
  }
}

function streetPlanters(M, x, z, type) {
  roundedBox(M.planter, x, 0.15, z, 0.40, 0.30, 0.38, 0.025, { seg: 1, res: 4 });
  panel(M.soil, x, 0.3025, z, 0.34, 0.015, 0.32);
  for (const [dx, dz, h] of [[-0.09, -0.06, 0.48], [0.05, 0.02, 0.62], [0.12, -0.08, 0.43]]) {
    cylinder(M.leaf, x + dx, 0.30 + h / 2, z + dz, 0.035, h, { seg: 7, res: 0.25 });
    cylinder(type === 'reuse' ? M.leaf2 : M.flower, x + dx + 0.045, 0.30 + h, z + dz, 0.085, 0.11, { seg: 8, res: 0.15 });
  }
}

function frontDoor(M, row, frontZ, kind) {
  const x = row.entrance?.x ?? 0;
  const faceZ = frontZ + 0.055;
  const doorW = 0.90, doorH = 1.65, doorY = 0.18 + doorH / 2;
  panel(M.trim, x - 0.49, 1.065, faceZ - 0.012, 0.08, 1.77, 0.09);
  panel(M.trim, x + 0.49, 1.065, faceZ - 0.012, 0.08, 1.77, 0.09);
  panel(M.trim, x, 1.91, faceZ - 0.012, 1.06, 0.08, 0.09);
  for (const side of [-1, 1]) {
    panel(M.door, x + side * 0.227, doorY, faceZ + 0.04, doorW / 2 - 0.006, doorH, 0.075);
    panel(M.brass, x + side * 0.27, doorY, faceZ + 0.086, 0.018, 1.45, 0.012);
    panel(M.brass, x + side * 0.073, 1.04, faceZ + 0.104, 0.025, 0.22, 0.035);
    for (const yy of [0.95, 1.13]) panel(M.brass, x + side * 0.073, yy, faceZ + 0.085, 0.044, 0.025, 0.025);
  }
  panel(M.brass, x, doorY, faceZ + 0.086, 0.018, 1.45, 0.012);

  // A pair of flush, shallow thresholds leading to the door.
  panel(M.stone, x, 0.09, frontZ + 0.16, 1.24, 0.18, 0.38);
  panel(M.stone, x, 0.045, frontZ + 0.64, 1.40, 0.09, 0.60);

  for (const side of [-1, 1]) {
    panel(M.metal, x + side * 0.66, 2.00, frontZ + 0.0475, 0.13, 0.22, 0.10);
    panel(M.metal, x + side * 0.66, 2.00, frontZ + 0.115, 0.07, 0.16, 0.055);
    panel(M.warmLight, x + side * 0.66, 2.00, frontZ + 0.125, 0.045, 0.13, 0.025);
  }
  if (kind === 'funeral') {
    // A small brass wreath marker is kept under the canopy beside the door.
    panel(M.sign, x + 0.83, 2.02, frontZ + 0.045, 0.28, 0.32, 0.09);
    panel(M.trim, x + 0.83, 2.02, frontZ + 0.099, 0.12, 0.16, 0.014);
  }
}

function bench(M, x, z) {
  roundedBox(M.wood, x, 0.48, z, 1.06, 0.09, 0.30, 0.018, { seg: 1, res: 4 });
  for (const y of [0.67, 0.85]) roundedBox(M.wood, x, y, z - 0.115, 1.06, 0.13, 0.075, 0.015, { seg: 1, res: 4 });
  for (const dx of [-0.42, 0.42]) {
    panel(M.metal, x + dx, 0.22, z, 0.065, 0.44, 0.24);
    panel(M.metal, x + dx, 0.68, z - 0.10, 0.065, 0.56, 0.065);
  }
}

function wasteBins(M, x, z) {
  const colors = [M.displayA, M.displayB, M.displayC];
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * 0.29;
    panel(colors[i], xx, 0.285, z, 0.23, 0.57, 0.31);
    panel(M.metal, xx, 0.5925, z, 0.25, 0.045, 0.33);
    atlasDecal(M.signPrint, xx, 0.45, z + 0.159, 0.18, 0.065, [i * 100 + 3, 227, 94, 26]);
  }
}

function rooftopTank(M, x, z) {
  panel(M.trim, x, 3.26, z, 0.78, 0.10, 0.72);
  panel(M.tank, x, 3.545, z, 0.66, 0.47, 0.62);
  panel(M.trim, x, 3.815, z, 0.68, 0.07, 0.64);
  panel(M.metal, x + 0.23, 3.925, z, 0.06, 0.15, 0.06);
}

function entranceEmblem(M, x, z) {
  panel(M.emblem, x, 2.58, z, 0.636, 0.056, 0.034);
  panel(M.emblem, x, 2.918, z, 0.636, 0.043, 0.034);
  for (const dx of [-0.212, 0, 0.212]) panel(M.emblem, x + dx, 2.753, z, 0.053, 0.291, 0.034);
  const positions = [x - 0.318, 2.94, z + 0.019, x + 0.318, 2.94, z + 0.019, x, 3.108, z + 0.019];
  allParts().push({ material: M.emblem, positions, normals: [0, 0, 1, 0, 0, 1, 0, 0, 1], uvs: [0, 1, 1, 1, 0.5, 0], indices: [0, 1, 2], box: { min: [x - 0.318, 2.94, z + 0.018], max: [x + 0.318, 3.108, z + 0.020] } });
}

function rearService(M, halfW, backZ, variant) {
  const x = halfW * 0.43, doorY = 1.10;
  panel(M.door, x, doorY, backZ - 0.03, 0.84, 1.84, 0.06);
  for (const side of [-1, 1]) panel(M.trim, x + side * 0.47, doorY, backZ - 0.045, 0.08, 1.96, 0.09);
  panel(M.trim, x, 2.04, backZ - 0.045, 1.02, 0.08, 0.09);
  panel(M.stone, x, 0.09, backZ - 0.10, 1.14, 0.18, 0.28);
  panel(M.brass, x - 0.27, 1.08, backZ - 0.09, 0.03, 0.18, 0.04);
  for (const y of [1.005, 1.155]) panel(M.brass, x - 0.27, y, backZ - 0.065, 0.045, 0.025, 0.025);
  panel(M.metal, x, 0.35, backZ - 0.068, 0.73, 0.16, 0.012);
  atlasDecal(M.signPrint, x, 1.69, backZ - 0.064, 0.40, 0.11, [303, 227, 94, 26], '-z');
  panel(M.metal, x, 2.30, backZ - 0.0475, 0.16, 0.22, 0.10);
  panel(M.warmLight, x, 2.30, backZ - 0.11, 0.09, 0.14, 0.025);

  const ventX = -halfW * 0.30;
  panel(M.trim, ventX, 1.74, backZ - 0.02, 1.02, 0.55, 0.04);
  panel(M.metal, ventX, 1.74, backZ - 0.049, 0.90, 0.43, 0.012);
  for (let i = 0; i < 5; i++) panel(M.roof, ventX, 1.58 + i * 0.08, backZ - 0.065, 0.84, 0.028, 0.016);
  const binX = -halfW * 0.68;
  panel(variant ? M.displayA : M.displayC, binX, 0.27, backZ - 0.10, 0.35, 0.54, 0.25);
  panel(M.metal, binX, 0.5575, backZ - 0.10, 0.37, 0.035, 0.27);
  panel(M.trim, binX, 0.43, backZ - 0.231, 0.16, 0.05, 0.012);
}

async function make(row, kind, variant) {
  const funeral = kind === 'funeral';
  const M = {
    wall: 0, roof: 1, trim: 2, glass: 3, canopy: 4, door: 5, sign: 6,
    metal: 7, accent: 8, stone: 9, planter: 10, leaf: 11, leaf2: 12,
    shelf: 13, displayA: 14, displayB: 15, displayC: 16, doorInset: 17,
    warmLight: 18, wood: 19, soil: 20, flower: 21, tank: 22, number: 23, signPrint: 24,
    brass: 25, emblem: 26,
  };
  let wall, roof, trim, glass, canopy, door, board, accent;
  if (!funeral && variant === 0) {
    [wall, roof, trim, glass, canopy, door, board, accent] = [
      [248, 222, 176], [31, 45, 51], [249, 239, 212], [88, 159, 142],
      [72, 94, 46], [22, 68, 48], [35, 67, 58], [203, 145, 93],
    ];
  } else if (!funeral) {
    [wall, roof, trim, glass, canopy, door, board, accent] = [
      [244, 207, 121], [31, 45, 51], [249, 233, 191], [88, 159, 142],
      [65, 105, 42], [18, 49, 83], [35, 67, 58], [219, 167, 91],
    ];
  } else if (variant === 0) {
    [wall, roof, trim, glass, canopy, door, board, accent] = [
      [248, 219, 168], [31, 45, 51], [249, 239, 212], [88, 159, 142],
      [72, 94, 46], [51, 16, 26], [35, 67, 58], [187, 153, 110],
    ];
  } else {
    [wall, roof, trim, glass, canopy, door, board, accent] = [
      [244, 180, 138], [31, 45, 51], [249, 231, 191], [88, 159, 142],
      [132, 108, 66], [45, 26, 61], [35, 67, 58], [176, 128, 104],
    ];
  }
  const materials = [
    { name: 'Pastel exterior render', color: [...wall.map((v) => v / 255), 1] },
    { name: 'Deep slate hip roof', color: [...roof.map((v) => v / 255), 1] },
    { name: 'Warm painted frames', color: [...trim.map((v) => v / 255), 1] },
    { name: 'Original opaque teal glass', color: [0.346704, 0.623960, 0.558340, 1] },
    { name: 'Front canopy', color: [...canopy.map((v) => v / 255), 1] },
    { name: 'Saturated entrance door', color: [...door.map((v) => v / 255), 1] },
    { name: 'Korean signboard', color: [...board.map((v) => v / 255), 1] },
    { name: 'Soft silver fittings', color: [0.53, 0.57, 0.56, 1] },
    { name: 'Warm accent', color: [...accent.map((v) => v / 255), 1] },
    { name: 'Warm sandstone plinth and thresholds', color: [0.67, 0.59, 0.41, 1] },
    { name: 'Glazed planter', color: [0.71, 0.49, 0.34, 1] },
    { name: 'Garden green', color: [0.30, 0.55, 0.34, 1] },
    { name: 'Leaf highlights', color: [0.42, 0.67, 0.38, 1] },
    { name: 'Window display shelf', color: [0.69, 0.54, 0.38, 1] },
    { name: funeral ? 'Display rose' : 'Reuse display teal', color: funeral ? [0.68, 0.36, 0.39, 1] : [0.26, 0.57, 0.52, 1] },
    { name: funeral ? 'Display keepsake' : 'Reuse display ochre', color: funeral ? [0.81, 0.70, 0.54, 1] : [0.82, 0.61, 0.31, 1] },
    { name: funeral ? 'Display bouquet' : 'Reuse display blue', color: funeral ? [0.78, 0.54, 0.60, 1] : [0.37, 0.57, 0.72, 1] },
    { name: 'Dark door recesses', color: [...door.map((v) => v / 255), 1] },
    { name: 'Warm door lantern', color: [0.98, 0.78, 0.39, 1] },
    { name: 'Oak bench timber', texture: 1 },
    { name: 'Potting soil', color: [0.28, 0.22, 0.16, 1] },
    { name: 'Funeral flowers', color: [0.91, 0.78, 0.69, 1] },
    { name: 'Rooftop water tank', color: [0.50, 0.67, 0.67, 1] },
    { name: 'Street number plate', texture: 0 },
    { name: 'Printed Korean fascia', texture: 0 },
    { name: 'Original gold entrance lines', color: [0.616638, 0.401978, 0.165132, 1] },
    { name: 'White civic entrance emblem', color: [...P.ivory.map((v) => v / 255), 1] },
  ];

  const W = row.w, D = row.d, H = row.h, E = row.entrance?.z ?? D / 2 + 0.2;
  const frontZ = E - 1.15, backZ = -D / 2 + 0.25;
  const bodyW = W - 0.50, halfW = bodyW / 2, bodyD = frontZ - backZ, bodyZ = (frontZ + backZ) / 2;
  const wallTop = variant === 0 ? 3.28 : 3.08;
  const eaveY = wallTop;
  const baseH = wallTop - 0.18;

  // Plinth, solid rear and side returns, and a warm interior floor line.
  panel(M.stone, 0, 0.09, bodyZ, bodyW + 0.15, 0.18, bodyD + 0.15);
  panel(M.wall, 0, 0.18 + baseH / 2, bodyZ, bodyW, baseH, bodyD);

  if (variant === 0) {
    hipRoof(M.roof, 0, -0.35, W, D - 0.70, eaveY, H, (W + 0.10) / 4, 0.06);
    // A compact ridge vent, kept low so the familiar uninterrupted hip silhouette remains dominant.
    const ventZ = -1.55, ventY = H - (H - eaveY) * Math.abs(ventZ + 0.35) / ((D - 0.70) / 2);
    cylinder(M.metal, 0, ventY + 0.035, ventZ, 0.10, 0.19, { seg: 8, res: 1 });
    panel(M.roof, 0, ventY + 0.14, ventZ, 0.30, 0.045, 0.28);
  } else {
    // Flat parapet roof and the smaller raised hip-roof service block from the B originals.
    const roofD = D - 0.70, roofZ = -0.35;
    panel(M.roof, 0, 3.145, roofZ, W - 0.10, 0.13, roofD - 0.10);
    const py = 3.22, ph = 0.28;
    panel(M.trim, 0, py, D / 2 - 0.75, W - 0.10, ph, 0.10);
    panel(M.trim, 0, py, -D / 2 + 0.05, W - 0.10, ph, 0.10);
    panel(M.trim, -W / 2 + 0.05, py, roofZ, 0.10, ph, roofD - 0.10);
    panel(M.trim, W / 2 - 0.05, py, roofZ, 0.10, ph, roofD - 0.10);
    const pcx = -bodyW * 0.20, pcz = -0.35 - (D - 1.20) * 0.15;
    const roomW = bodyW * 0.55, roomD = (D - 1.20) * 0.60, roomBase = 3.22;
    const smallEave = 4.47;
    const roomTop = smallEave;
    panel(M.stone, pcx, roomBase - 0.08, pcz, roomW + 0.15, 0.16, roomD + 0.15);
    panel(M.wall, pcx, (roomBase + roomTop) / 2, pcz, roomW, roomTop - roomBase, roomD);
    const smallRoofW = roomW + 0.50, smallRoofD = roomD + 0.50;
    hipRoof(M.roof, pcx, pcz, smallRoofW, smallRoofD, smallEave, H, (smallRoofW + 0.10) / 4, 0.06);
    // The compact raised block gets its own small framed window; it remains a distinct roof landmark.
    const pf = pcz + roomD / 2;
    panel(M.glass, pcx, 3.91, pf + 0.025, 1.40, 0.45, 0.025);
    panel(M.trim, pcx - 0.76, 3.91, pf + 0.065, 0.08, 0.60, 0.07);
    panel(M.trim, pcx + 0.76, 3.91, pf + 0.065, 0.08, 0.60, 0.07);
    panel(M.trim, pcx, 3.91, pf + 0.065, 0.034, 0.45, 0.024);
    for (const y of [3.65, 4.17]) panel(M.trim, pcx, y, pf + 0.065, 1.60, 0.07, 0.07);
    rooftopTank(M, W * 0.32, -D * 0.27);
  }

  // Two generous front windows retain the originals' broad, symmetrical shop/hall facade.
  const wx = bodyW * 0.30, paneW = bodyW * 0.25;
  frontWindow(M, -wx, 1.44, frontZ, paneW, kind);
  frontWindow(M, wx, 1.44, frontZ, paneW, kind);

  frontDoor(M, row, frontZ, kind);

  // Restore the original 1.8 m dark teal landmark panel from the lintel to
  // the eaves, with its white temple emblem above the unchanged sage canopy.
  panel(M.sign, 0, 2.56, frontZ + 0.049, 1.80, 1.22, 0.09);
  entranceEmblem(M, 0, frontZ + 0.115);
  const canopyW = bodyW * 0.55, canopyDepth = 1.00;
  panel(M.canopy, 0, 2.215, D / 2 - canopyDepth / 2 - 0.025, canopyW, 0.13, canopyDepth);
  // The name is mounted on the front fascia. It leaves the tall emblem
  // panel visible above it and stays a few mm inside the catalog bounds.
  panel(M.sign, 0, 2.18, D / 2 - 0.045, canopyW - 0.08, 0.31, 0.07);
  atlasDecal(M.signPrint, 0, 2.18, D / 2 - 0.007, canopyW - 0.12, 0.285, [3, funeral ? 67 : 3, 506, 58]);
  // The sign sits in front of the canopy, with separate edge caps giving
  // the original exact +z extent. No sign or glass shares a surface plane.
  for (const side of [-1, 1]) panel(M.canopy, side * (canopyW / 2 - 0.025), 2.18, D / 2 - 0.02, 0.05, 0.31, 0.04);
  // Repeat the readable name on the wall below the emblem. The front
  // fascia remains useful in a lower street view, and this one is visible
  // from the game's elevated camera without hiding the white landmark.
  const nameW = canopyW - 0.30;
  panel(M.sign, 0, 2.40, frontZ + 0.10, nameW, 0.28, 0.06);
  for (const side of [-1, 1]) panel(M.sign, side * (nameW / 2 - 0.12), 2.40, frontZ + 0.035, 0.09, 0.16, 0.07);
  atlasDecal(M.signPrint, 0, 2.40, frontZ + 0.134, nameW - 0.06, 0.25, [3, funeral ? 67 : 3, 506, 58]);
  const plateX = -1.35, plateY = 2.87, plateZ = frontZ + 0.035;
  panel(M.trim, plateX, plateY, plateZ, 0.55, 0.28, 0.07);
  atlasDecal(M.number, plateX, plateY, plateZ + 0.039, 0.48, 0.21, [(funeral ? 2 : 0) * 128 + variant * 128 + 3, 131, 122, 58]);
  panel(M.sign, 1.43, 2.89, frontZ + 0.039, 0.98, 0.20, 0.07);
  atlasDecal(M.signPrint, 1.43, 2.89, frontZ + 0.078, 0.92, 0.15, [funeral ? 259 : 3, 195, 250, 26]);

  // Exterior planters, a bench, and bins/flower pots make the entrance feel lived in without a plaza base.
  streetPlanters(M, -halfW + 0.24, D / 2 - 0.24, kind);
  streetPlanters(M, halfW - 0.24, D / 2 - 0.24, kind);
  bench(M, wx, D / 2 - 0.26);
  if (funeral) {
    panel(M.planter, -wx, 0.26, D / 2 - 0.24, 0.42, 0.52, 0.42);
    for (const dx of [-0.1, 0, 0.1]) cylinder(M.flower, -wx + dx, 0.60, D / 2 - 0.24, 0.08, 0.22, { seg: 8, res: 0.16 });
  } else {
    wasteBins(M, -wx, D / 2 - 0.24);
  }

  sideDetails(M, halfW, backZ, frontZ, kind);
  rearService(M, halfW, backZ, variant);

  const textures = await bundleTextures();
  return { materials, textures, bake: { strength: 0.15 } };
}

export const makeReuse = (row, variant = 0) => make(row, 'reuse', variant);
export const makeFuneral = (row, variant = 0) => make(row, 'funeral', variant);
