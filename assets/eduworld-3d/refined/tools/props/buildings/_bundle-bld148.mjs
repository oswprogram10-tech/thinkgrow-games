import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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
  const fasciaY = eaveY - 0.025;
  panel(material, cx, fasciaY, cz + d / 2 - 0.025, w, 0.11, 0.05);
  panel(material, cx, fasciaY, cz - d / 2 + 0.025, w, 0.11, 0.05);
  panel(material, cx - w / 2 + 0.025, fasciaY, cz, 0.05, 0.11, d);
  panel(material, cx + w / 2 - 0.025, fasciaY, cz, 0.05, 0.11, d);
}

function frontWindow(M, x, y, z, wall, glass) {
  const outerW = 1.68, outerH = 1.68, paneW = 1.52, paneH = 1.46;
  const paneZ = z + 0.035, frameZ = z + 0.07;
  panel(M.glass, x, y, paneZ, paneW, paneH, 0.024);
  panel(M.trim, x - outerW / 2 + 0.05, y, frameZ, 0.10, outerH, 0.07);
  panel(M.trim, x + outerW / 2 - 0.05, y, frameZ, 0.10, outerH, 0.07);
  panel(M.trim, x, y - outerH / 2 + 0.05, frameZ, outerW - 0.12, 0.10, 0.07);
  panel(M.trim, x, y + outerH / 2 - 0.05, frameZ, outerW - 0.12, 0.10, 0.07);
  panel(M.trim, x, y, frameZ + 0.038, 0.044, paneH, 0.045);
  panel(M.trim, x, y - 0.04, frameZ + 0.039, paneW, 0.038, 0.045);
  // Small, readable window displays sit just proud of the opaque sky-coloured pane.
  panel(M.shelf, x, y - 0.37, z + 0.095, 1.24, 0.07, 0.16);
  if (glass === 'reuse') {
    panel(M.displayA, x - 0.38, y - 0.16, z + 0.12, 0.34, 0.32, 0.20);
    panel(M.displayB, x + 0.13, y - 0.18, z + 0.12, 0.30, 0.28, 0.20);
    panel(M.displayC, x + 0.40, y - 0.12, z + 0.12, 0.18, 0.40, 0.20);
  } else {
    panel(M.displayA, x - 0.34, y - 0.16, z + 0.12, 0.20, 0.39, 0.18);
    panel(M.displayB, x + 0.16, y - 0.18, z + 0.12, 0.36, 0.26, 0.18);
    panel(M.displayC, x + 0.39, y - 0.12, z + 0.12, 0.17, 0.34, 0.18);
    cylinder(M.displayC, x - 0.34, y + 0.08, z + 0.13, 0.075, 0.17, { seg: 8, res: 0.2 });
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
  panel(M.metal, halfW + 0.105, 0.65, acZ, 0.23, 0.045, 0.82); // bracket, flush under the unit

  // Downpipe at the front corner, an outlet elbow, and two understated side-wall fittings.
  const px = halfW - 0.08, pz = frontZ - 0.055;
  panel(M.metal, px, 1.62, pz, 0.075, 2.78, 0.075);
  panel(M.metal, px, 0.23, pz - 0.11, 0.075, 0.075, 0.24);
  if (type === 'funeral') {
    panel(M.trim, -halfW - 0.025, 0.40, backZ + 0.62, 0.06, 0.28, 0.36);
  }
}

function streetPlanters(M, x, z, type) {
  panel(M.planter, x, 0.17, z, 0.40, 0.30, 0.38);
  panel(M.soil, x, 0.325, z, 0.34, 0.025, 0.32);
  for (const [dx, dz, h] of [[-0.09, -0.06, 0.48], [0.05, 0.02, 0.62], [0.12, -0.08, 0.43]]) {
    cylinder(M.leaf, x + dx, 0.34 + h / 2, z + dz, 0.035, h, { seg: 7, res: 0.25 });
    cylinder(type === 'reuse' ? M.leaf2 : M.flower, x + dx + 0.045, 0.34 + h, z + dz, 0.085, 0.11, { seg: 8, res: 0.15 });
  }
}

function frontDoor(M, row, frontZ, kind) {
  const x = row.entrance?.x ?? 0;
  const faceZ = frontZ + 0.055;
  const doorW = 0.72, doorH = 1.65, doorY = 0.18 + doorH / 2;
  panel(M.trim, x - 0.435, doorY, faceZ - 0.012, 0.09, 1.77, 0.09);
  panel(M.trim, x + 0.435, doorY, faceZ - 0.012, 0.09, 1.77, 0.09);
  panel(M.trim, x, 1.93, faceZ - 0.012, 0.96, 0.09, 0.09);
  panel(M.door, x, doorY, faceZ + 0.04, doorW, doorH, 0.075);
  panel(M.doorInset, x, 1.22, faceZ + 0.082, 0.48, 0.46, 0.025);
  panel(M.doorInset, x, 0.70, faceZ + 0.082, 0.48, 0.38, 0.025);
  panel(M.metal, x + 0.235, 1.02, faceZ + 0.102, 0.025, 0.12, 0.027);
  panel(M.metal, x + 0.22, 0.96, faceZ + 0.105, 0.055, 0.035, 0.034);

  // A pair of flush, shallow thresholds leading to the door.
  const E = row.entrance?.z ?? frontZ + 1.05;
  panel(M.stone, x, 0.07, E - 0.92, 1.24, 0.14, 0.24);
  panel(M.stone, x, 0.07, E - 0.61, 1.40, 0.14, 0.34);

  for (const side of [-1, 1]) {
    panel(M.metal, x + side * 0.66, 2.00, frontZ + 0.065, 0.13, 0.22, 0.10);
    panel(M.warmLight, x + side * 0.66, 2.00, frontZ + 0.125, 0.045, 0.13, 0.025);
  }
  if (kind === 'funeral') {
    // A small brass wreath marker is kept under the canopy beside the door.
    panel(M.sign, x + 0.83, 2.02, frontZ + 0.065, 0.28, 0.32, 0.055);
    panel(M.trim, x + 0.83, 2.02, frontZ + 0.099, 0.12, 0.16, 0.014);
  }
}

function bench(M, x, z) {
  panel(M.wood, x, 0.48, z, 1.06, 0.09, 0.30);
  panel(M.wood, x, 0.77, z - 0.115, 1.06, 0.42, 0.075);
  for (const dx of [-0.42, 0.42]) {
    panel(M.metal, x + dx, 0.25, z, 0.065, 0.42, 0.24);
    panel(M.metal, x + dx, 0.62, z - 0.10, 0.065, 0.12, 0.065);
  }
}

function wasteBins(M, x, z) {
  const colors = [M.displayA, M.displayB, M.displayC];
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * 0.29;
    panel(colors[i], xx, 0.32, z, 0.23, 0.57, 0.31);
    panel(M.metal, xx, 0.62, z, 0.25, 0.055, 0.33);
    panel(M.trim, xx, 0.49, z + 0.16, 0.11, 0.08, 0.018);
  }
}

function rooftopTank(M, x, z) {
  panel(M.trim, x, 3.40, z, 0.78, 0.10, 0.72);
  panel(M.tank, x, 3.67, z, 0.66, 0.47, 0.62);
  panel(M.trim, x, 3.92, z, 0.68, 0.07, 0.64);
  panel(M.metal, x + 0.23, 4.02, z, 0.06, 0.15, 0.06);
}

async function make(row, kind, variant) {
  const funeral = kind === 'funeral';
  const M = {
    wall: 0, roof: 1, trim: 2, glass: 3, canopy: 4, door: 5, sign: 6,
    metal: 7, accent: 8, stone: 9, planter: 10, leaf: 11, leaf2: 12,
    shelf: 13, displayA: 14, displayB: 15, displayC: 16, doorInset: 17,
    warmLight: 18, wood: 19, soil: 20, flower: 21, tank: 22, number: 23, signPrint: 24,
  };
  let wall, roof, trim, glass, canopy, door, board, accent;
  if (!funeral && variant === 0) {
    [wall, roof, trim, glass, canopy, door, board, accent] = [
      [232, 217, 183], [35, 50, 54], [247, 232, 203], [112, 187, 181],
      [105, 132, 68], [34, 91, 73], [37, 96, 78], [203, 145, 93],
    ];
  } else if (!funeral) {
    [wall, roof, trim, glass, canopy, door, board, accent] = [
      [171, 207, 196], [34, 47, 57], [245, 231, 207], [103, 178, 190],
      [84, 122, 103], [31, 72, 97], [36, 77, 91], [219, 167, 91],
    ];
  } else if (variant === 0) {
    [wall, roof, trim, glass, canopy, door, board, accent] = [
      [226, 215, 188], [35, 50, 55], [248, 235, 213], [139, 190, 202],
      [100, 128, 101], [51, 16, 26], [77, 83, 89], [187, 153, 110],
    ];
  } else {
    [wall, roof, trim, glass, canopy, door, board, accent] = [
      [227, 188, 164], [34, 47, 57], [249, 231, 207], [120, 174, 193],
      [132, 108, 84], [45, 26, 61], [71, 67, 85], [176, 128, 104],
    ];
  }
  const materials = [
    { name: 'Pastel exterior render', color: [...wall.map((v) => v / 255), 1] },
    { name: 'Deep slate hip roof', color: [...roof.map((v) => v / 255), 1] },
    { name: 'Warm painted frames', color: [...trim.map((v) => v / 255), 1] },
    { name: 'Clean flat window glass', color: [...glass.map((v) => v / 255), 1] },
    { name: 'Front canopy', color: [...canopy.map((v) => v / 255), 1] },
    { name: 'Saturated entrance door', color: [...door.map((v) => v / 255), 1] },
    { name: 'Korean signboard', color: [...board.map((v) => v / 255), 1] },
    { name: 'Soft silver fittings', color: [0.53, 0.57, 0.56, 1] },
    { name: 'Warm accent', color: [...accent.map((v) => v / 255), 1] },
    { name: 'Threshold stone', color: [0.72, 0.68, 0.59, 1] },
    { name: 'Glazed planter', color: [0.71, 0.49, 0.34, 1] },
    { name: 'Garden green', color: [0.30, 0.55, 0.34, 1] },
    { name: 'Leaf highlights', color: [0.42, 0.67, 0.38, 1] },
    { name: 'Window display shelf', color: [0.69, 0.54, 0.38, 1] },
    { name: funeral ? 'Display rose' : 'Reuse display teal', color: funeral ? [0.68, 0.36, 0.39, 1] : [0.26, 0.57, 0.52, 1] },
    { name: funeral ? 'Display keepsake' : 'Reuse display ochre', color: funeral ? [0.81, 0.70, 0.54, 1] : [0.82, 0.61, 0.31, 1] },
    { name: funeral ? 'Display bouquet' : 'Reuse display blue', color: funeral ? [0.78, 0.54, 0.60, 1] : [0.37, 0.57, 0.72, 1] },
    { name: 'Door inset panels', color: [...door.map((v) => clamp(v + 25, 0, 255) / 255), 1] },
    { name: 'Warm door lantern', color: [0.98, 0.78, 0.39, 1] },
    { name: 'Bench timber', color: [0.58, 0.40, 0.27, 1] },
    { name: 'Potting soil', color: [0.28, 0.22, 0.16, 1] },
    { name: 'Funeral flowers', color: [0.91, 0.78, 0.69, 1] },
    { name: 'Rooftop water tank', color: [0.50, 0.67, 0.67, 1] },
    { name: 'Street number plate', texture: 1 },
    { name: 'Printed Korean fascia', texture: 0 },
  ];

  const W = row.w, D = row.d, H = row.h, E = row.entrance?.z ?? D / 2 + 0.2;
  const frontZ = E - 1.05, backZ = -D / 2 + 0.25;
  const bodyW = W - 0.50, halfW = bodyW / 2, bodyD = frontZ - backZ, bodyZ = (frontZ + backZ) / 2;
  const wallTop = variant === 0 ? H - 1.06 : 3.08;
  const eaveY = wallTop;
  const baseH = wallTop - 0.18;

  // Plinth, solid rear and side returns, and a warm interior floor line.
  panel(M.stone, 0, 0.09, bodyZ, bodyW, 0.18, bodyD);
  panel(M.wall, 0, 0.18 + baseH / 2, bodyZ, bodyW, baseH, bodyD);

  if (variant === 0) {
    hipRoof(M.roof, 0, 0, W, D, eaveY, H, Math.min(0.95, D * 0.27), 0.10);
    // A compact ridge vent, kept low so the familiar uninterrupted hip silhouette remains dominant.
    panel(M.metal, 0, H - 0.19, -0.36, 0.64, 0.18, 0.20);
    for (let i = -1; i <= 1; i++) panel(M.trim, i * 0.18, H - 0.18, -0.36, 0.035, 0.12, 0.22);
  } else {
    // Flat parapet roof and the smaller raised hip-roof service block from the B originals.
    panel(M.roof, 0, 3.155, 0, W, 0.13, D);
    const py = 3.27, ph = 0.19;
    panel(M.trim, 0, py, D / 2 - 0.06, W, ph, 0.12);
    panel(M.trim, 0, py, -D / 2 + 0.06, W, ph, 0.12);
    panel(M.trim, -W / 2 + 0.06, py, 0, 0.12, ph, D - 0.12);
    panel(M.trim, W / 2 - 0.06, py, 0, 0.12, ph, D - 0.12);
    const pcx = -W * 0.17, pcz = -D * 0.19;
    const roomW = W * 0.42, roomD = D * 0.40, roomBase = 3.34;
    const smallEave = H - 0.74;
    const roomTop = smallEave - 0.035;
    panel(M.stone, pcx, roomBase + 0.055, pcz, roomW, 0.11, roomD);
    panel(M.wall, pcx, (roomBase + 0.11 + roomTop) / 2, pcz, roomW, roomTop - (roomBase + 0.11), roomD);
    const roofW = roomW + 0.34, roofD = roomD + 0.30;
    hipRoof(M.roof, pcx, pcz, roofW, roofD, smallEave, H, Math.min(0.62, roofD * 0.28), 0.085);
    // The compact raised block gets its own small framed window; it remains a distinct roof landmark.
    const pf = pcz + roomD / 2;
    panel(M.glass, pcx, 3.91, pf + 0.025, 1.40, 0.45, 0.025);
    panel(M.trim, pcx - 0.76, 3.91, pf + 0.065, 0.08, 0.60, 0.07);
    panel(M.trim, pcx + 0.76, 3.91, pf + 0.065, 0.08, 0.60, 0.07);
    panel(M.trim, pcx, 3.91, pf + 0.065, 0.04, 0.45, 0.045);
    rooftopTank(M, W * 0.32, -D * 0.27);
    panel(M.metal, W * 0.32, 3.93, -D * 0.27, 0.055, 0.32, 0.055);
  }

  // Two generous front windows retain the originals' broad, symmetrical shop/hall facade.
  const wx = Math.min(W * 0.285, halfW - 0.9);
  frontWindow(M, -wx, 1.43, frontZ, wall, funeral ? 'funeral' : 'reuse');
  frontWindow(M, wx, 1.43, frontZ, wall, funeral ? 'funeral' : 'reuse');

  frontDoor(M, row, frontZ, kind);

  // Full-width, solid sage canopy exactly over the entrance, with the sign immediately above it.
  const canopyW = Math.min(3.82, bodyW - 0.2), canopyDepth = 0.90;
  panel(M.canopy, 0, 2.20, E - 0.20 - canopyDepth / 2, canopyW, 0.16, canopyDepth);
  panel(M.trim, 0, 2.105, E - 0.2275, canopyW, 0.045, 0.055);

  const signW = 2.75, signH = 0.55, signY = 2.82, signZ = frontZ + 0.05;
  panel(M.sign, 0, signY, signZ, signW, signH, 0.09);
  const mainLines = funeral
    ? [{ text: '장례식장', size: 46, color: '#514744' }, { text: variant ? '마음쉼 장례문화원' : '늘봄 장례문화원', size: 30, color: '#756359' }]
    : [{ text: '재활용품 재사용센터', size: 45, color: '#355b4e' }, { text: variant ? '새활용 · 나눔 · 수리' : '고쳐 쓰고, 나눠 써요', size: 30, color: '#55725f' }];
  const signTex = await labelTexture(mainLines, {
    width: 520, height: 118, paper: funeral ? '#f7edda' : '#fff3d8', border: funeral ? '#b99a79' : '#91b47f', radius: 8, out: [384, 88],
  });
  // A small street number plaque beside the main fascia; separate image avoids tiny illegible sign text.
  const num = funeral ? (variant ? '34-5' : '34-2') : (variant ? '12-5' : '12-3');
  const numTex = await labelTexture([{ text: num, size: 48, color: '#45504a' }], {
    width: 150, height: 82, paper: '#f4e4bf', border: '#bd9a62', radius: 10, out: [128, 72],
  });
  decal(M.signPrint, 0, signY, signZ + 0.048, signW - 0.10, signH - 0.08, '+z');
  const plateX = -1.52, plateY = 2.44, plateZ = frontZ + 0.047;
  panel(M.trim, plateX, plateY, plateZ, 0.55, 0.28, 0.07);
  // The labels are kept on one material each; the sign front surfaces sit a few millimetres proud of their boards.
  decal(M.number, plateX, plateY, plateZ + 0.039, 0.48, 0.21, '+z');

  // Exterior planters, a bench, and bins/flower pots make the entrance feel lived in without a plaza base.
  streetPlanters(M, -2.77, E - 0.46, kind);
  streetPlanters(M, 2.77, E - 0.46, kind);
  bench(M, Math.min(W / 2 - 0.84, 3.0), E - 0.55);
  if (funeral) {
    panel(M.planter, 2.23, 0.30, E - 0.48, 0.42, 0.52, 0.42);
    for (const dx of [-0.1, 0, 0.1]) cylinder(M.flower, 2.23 + dx, 0.69, E - 0.48, 0.08, 0.22, { seg: 8, res: 0.16 });
  } else {
    wasteBins(M, -3.00, E - 0.53);
  }

  sideDetails(M, halfW, backZ, frontZ, kind);

  const textures = [signTex, numTex];
  return { materials, textures, bake: { strength: 0.15 } };
}

export const makeReuse = (row, variant = 0) => make(row, 'reuse', variant);
export const makeFuneral = (row, variant = 0) => make(row, 'funeral', variant);
