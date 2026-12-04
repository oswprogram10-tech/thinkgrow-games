import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, plasterTexture, roofTexture, glassTexture, paintTexture, metalTexture, labelTexture } from '../../style.mjs';

const rgb = (c, a = 1) => [...c.map((v) => v / 255), a];

function boundsOf(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

function mesh(material, P, N, U, I) {
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: boundsOf(P) };
  allParts().push(part); return part;
}

function normal(a, b, c) {
  const u = b.map((v, i) => v - a[i]), v = c.map((x, i) => x - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1; return n.map((x) => x / l);
}

function quad(material, verts, uvScale = 1) {
  const n = normal(verts[0], verts[1], verts[2]);
  return mesh(material, verts.flat(), [...n, ...n, ...n, ...n], [0, 0, uvScale, 0, uvScale, uvScale, 0, uvScale], [0, 1, 2, 0, 2, 3]);
}

function tri(material, verts, uvScale = 1) {
  const n = normal(verts[0], verts[1], verts[2]);
  return mesh(material, verts.flat(), [...n, ...n, ...n], [0, 0, uvScale, 0, uvScale * 0.5, uvScale], [0, 1, 2]);
}

// A thin, softly detailed perimeter foundation gives the exact footprint without a plaza slab.
function perimeter(mat, W, D, y = 0.08) {
  box(mat, 0, y, -D / 2 + 0.05, W, 0.16, 0.10, { uv: 0.5 });
  box(mat, 0, y, D / 2 - 0.05, W, 0.16, 0.10, { uv: 0.5 });
  box(mat, -W / 2 + 0.05, y, 0, 0.10, 0.16, D - 0.20, { uv: 0.5 });
  box(mat, W / 2 - 0.05, y, 0, 0.10, 0.16, D - 0.20, { uv: 0.5 });
}

function hippedRoof(roofMat, trimMat, W, D, eaveY, topY, ridgeW, ridgeD) {
  const x = W / 2, z = D / 2, rx = ridgeW / 2, rz = ridgeD / 2;
  quad(roofMat, [[-x, eaveY, z], [x, eaveY, z], [rx, topY, rz], [-rx, topY, rz]], 2);
  quad(roofMat, [[x, eaveY, -z], [-x, eaveY, -z], [-rx, topY, -rz], [rx, topY, -rz]], 2);
  quad(roofMat, [[-x, eaveY, -z], [-x, eaveY, z], [-rx, topY, rz], [-rx, topY, -rz]], 1.5);
  quad(roofMat, [[x, eaveY, z], [x, eaveY, -z], [rx, topY, -rz], [rx, topY, rz]], 1.5);
  box(roofMat, 0, topY - 0.04, 0, ridgeW, 0.08, ridgeD, { uv: 0.55 });
  box(trimMat, 0, eaveY - 0.035, -z + 0.045, W, 0.09, 0.09, { uv: 0.45 });
  box(trimMat, 0, eaveY - 0.035, z - 0.045, W, 0.09, 0.09, { uv: 0.45 });
  box(trimMat, -x + 0.045, eaveY - 0.035, 0, 0.09, 0.09, D, { uv: 0.45 });
  box(trimMat, x - 0.045, eaveY - 0.035, 0, 0.09, 0.09, D, { uv: 0.45 });
}

function gableRoof(roofMat, gableMat, trimMat, W, D, eaveY, topY, ridgeZ = 0) {
  const x = W / 2, z = D / 2;
  quad(roofMat, [[-x, eaveY, z], [x, eaveY, z], [x, topY, ridgeZ], [-x, topY, ridgeZ]], 2.4);
  quad(roofMat, [[x, eaveY, -z], [-x, eaveY, -z], [-x, topY, ridgeZ], [x, topY, ridgeZ]], 2.4);
  tri(gableMat, [[-x, eaveY, -z], [-x, eaveY, z], [-x, topY, ridgeZ]], 1.4);
  tri(gableMat, [[x, eaveY, z], [x, eaveY, -z], [x, topY, ridgeZ]], 1.4);
  box(trimMat, 0, eaveY - 0.035, -z + 0.045, W, 0.09, 0.09, { uv: 0.45 });
  box(trimMat, 0, eaveY - 0.035, z - 0.045, W, 0.09, 0.09, { uv: 0.45 });
}

// The expanded workshop retains its original broad arched roof, with a low-poly curved profile.
function barrelRoof(roofMat, W, D, eaveY, topY) {
  const steps = 10, x = W / 2, z0 = -D / 2, z1 = D / 2, rise = topY - eaveY;
  for (let i = 0; i < steps; i++) {
    const a = -x + (2 * x * i) / steps, b = -x + (2 * x * (i + 1)) / steps;
    const ya = eaveY + rise * (1 - (a / x) ** 2), yb = eaveY + rise * (1 - (b / x) ** 2);
    const n = normal([a, ya, z0], [a, ya, z1], [b, yb, z1]);
    mesh(roofMat, [a, ya, z0, a, ya, z1, b, yb, z1, b, yb, z0], [...n, ...n, ...n, ...n], [0, 0, 0, 2, 1, 2, 1, 0], [0, 1, 2, 0, 2, 3]);
    // A dark rolled edge makes the shell read as a real roof from the street.
    const frontN = [0, 0, 1], backN = [0, 0, -1];
    mesh(roofMat, [a, ya, z1, b, yb, z1, b, yb - 0.09, z1, a, ya - 0.09, z1], [...frontN, ...frontN, ...frontN, ...frontN], [0, 0, 1, 0, 1, 0.1, 0, 0.1], [0, 1, 2, 0, 2, 3]);
    mesh(roofMat, [b, yb, z0, a, ya, z0, a, ya - 0.09, z0, b, yb - 0.09, z0], [...backN, ...backN, ...backN, ...backN], [0, 0, 1, 0, 1, 0.1, 0, 0.1], [0, 1, 2, 0, 2, 3]);
  }
}

function frontWindow(glass, frame, x, y, z, w, h) {
  box(glass, x, y, z + 0.012, w - 0.12, h - 0.12, 0.025, { uv: 0.8 });
  box(frame, x, y - h / 2, z + 0.035, w, 0.055, 0.05, { uv: 0.3 });
  box(frame, x, y + h / 2, z + 0.035, w, 0.055, 0.05, { uv: 0.3 });
  box(frame, x - w / 2, y, z + 0.035, 0.055, h, 0.05, { uv: 0.3 });
  box(frame, x + w / 2, y, z + 0.035, 0.055, h, 0.05, { uv: 0.3 });
  box(frame, x, y, z + 0.038, 0.035, h - 0.08, 0.055, { uv: 0.3 });
}

function sideWindow(glass, frame, x, y, z, w, h, side = 1) {
  const face = x + side * 0.012, f = x + side * 0.035;
  box(glass, face, y, z, 0.025, h - 0.12, w - 0.12, { uv: 0.8 });
  box(frame, f, y - h / 2, z, 0.05, 0.055, w, { uv: 0.3 });
  box(frame, f, y + h / 2, z, 0.05, 0.055, w, { uv: 0.3 });
  box(frame, f, y, z - w / 2, 0.05, h, 0.055, { uv: 0.3 });
  box(frame, f, y, z + w / 2, 0.05, h, 0.055, { uv: 0.3 });
  box(frame, f, y, z, 0.055, h - 0.08, 0.035, { uv: 0.3 });
}

function frontDoor(doorMat, frameMat, metalMat, x, frontZ, bottom, w, h, step = 0.24) {
  const z = frontZ - 0.035;
  box(doorMat, x, bottom + h / 2, z, w, h, 0.07, { uv: 0.7 });
  box(frameMat, x - w / 2 - 0.045, bottom + h / 2, frontZ + 0.012, 0.07, h + 0.08, 0.08, { uv: 0.25 });
  box(frameMat, x + w / 2 + 0.045, bottom + h / 2, frontZ + 0.012, 0.07, h + 0.08, 0.08, { uv: 0.25 });
  box(frameMat, x, bottom + h + 0.04, frontZ + 0.012, w + 0.16, 0.07, 0.08, { uv: 0.25 });
  box(metalMat, x + w * 0.27, bottom + h * 0.52, frontZ + 0.045, 0.035, 0.035, 0.025, { uv: 0.2 });
  box(frameMat, x, 0.08, frontZ + step / 2, w + 0.16, 0.16, step, { uv: 0.35 });
}

function rollerDoor(dark, frame, stripe, x, frontZ, w = 1.4, bottom = 0.55, h = 1.8) {
  box(dark, x, bottom + h / 2, frontZ, w, h, 0.055, { uv: 0.75 });
  box(frame, x - w / 2 - 0.045, bottom + h / 2, frontZ + 0.035, 0.07, h + 0.08, 0.08, { uv: 0.25 });
  box(frame, x + w / 2 + 0.045, bottom + h / 2, frontZ + 0.035, 0.07, h + 0.08, 0.08, { uv: 0.25 });
  for (let i = 1; i < 6; i++) box(stripe, x, bottom + (h * i) / 6, frontZ + 0.04, w - 0.12, 0.035, 0.025, { uv: 0.2 });
  box(frame, x, bottom + h + 0.04, frontZ + 0.035, w + 0.16, 0.08, 0.08, { uv: 0.25 });
  box(frame, x, 0.08, frontZ + 0.18, w + 0.14, 0.16, 0.30, { uv: 0.35 });
}

function sign(mats, label, x, y, z, w, h) {
  box(mats.back, x, y, z, w, h, 0.055, { uv: 0.5 });
  decal(mats.label, x, y, z + 0.032, w - 0.08, h - 0.06, '+z');
}

function acUnit(mats, x, y, z, w = 0.72, h = 0.42, d = 0.32) {
  box(mats.ac, x, y, z, w, h, d, { uv: 0.35 });
  for (let i = -1; i <= 1; i++) box(mats.metal, x + i * w * 0.23, y, z + d / 2 + 0.018, 0.035, h * 0.65, 0.025, { uv: 0.15 });
  box(mats.metal, x, y - h * 0.28, z + d / 2 + 0.018, w * 0.72, 0.025, 0.025, { uv: 0.15 });
}

function pipe(metal, x, top, z) {
  cylinder(metal, x, top / 2, z, 0.035, top, { seg: 8, res: 0.5, bevel: 0.006 });
  box(metal, x, top - 0.06, z + 0.08, 0.12, 0.05, 0.18, { uv: 0.25 });
}

function smallStreetLife(mats, x, z, variant = 0) {
  box(mats.ac, x, 0.23, z, 0.42, 0.38, 0.34, { uv: 0.3 });
  box(mats.metal, x, 0.45, z + 0.02, 0.30, 0.035, 0.23, { uv: 0.2 });
  cylinder(mats.plant, x - 0.08, 0.68, z, 0.035, 0.38, { seg: 8, res: 0.12 });
  cylinder(mats.plant, x + 0.08, 0.67, z + 0.01, 0.035, 0.34, { seg: 8, res: 0.12 });
  if (variant) box(mats.trim, x + 0.18, 0.22, z + 0.14, 0.12, 0.28, 0.12, { uv: 0.25 });
}

function bench(mats, x, z, alongX = true) {
  if (alongX) {
    box(mats.trim, x, 0.36, z, 0.72, 0.11, 0.25, { uv: 0.35 });
    box(mats.metal, x - 0.26, 0.18, z, 0.055, 0.30, 0.18, { uv: 0.2 });
    box(mats.metal, x + 0.26, 0.18, z, 0.055, 0.30, 0.18, { uv: 0.2 });
  } else {
    box(mats.trim, x, 0.36, z, 0.25, 0.11, 0.72, { uv: 0.35 });
    box(mats.metal, x, 0.18, z - 0.26, 0.18, 0.30, 0.055, { uv: 0.2 });
    box(mats.metal, x, 0.18, z + 0.26, 0.18, 0.30, 0.055, { uv: 0.2 });
  }
}

function wallLamp(mats, x, y, z) {
  box(mats.metal, x, y, z + 0.025, 0.18, 0.05, 0.08, { uv: 0.2 });
  box(mats.ac, x, y + 0.08, z + 0.035, 0.11, 0.12, 0.08, { uv: 0.2 });
}

async function textures(theme, labelLines) {
  return Promise.all([
    plasterTexture(theme.wall, { seed: theme.seed, size: 256 }),
    roofTexture(theme.roof, { rows: 9, seed: theme.seed + 1, size: 256 }),
    glassTexture({ tint: theme.glass, seed: theme.seed + 2, size: 128 }),
    paintTexture(theme.trim, { seed: theme.seed + 3, size: 256, chips: 0.975 }),
    metalTexture(theme.metal, { seed: theme.seed + 4, size: 128 }),
    labelTexture(labelLines, { paper: theme.paper, border: theme.border, out: [256, 112] }),
  ]);
}

function materials(theme) {
  return [
    { name: 'Warm plaster', texture: 0 },
    { name: 'Roof finish', texture: 1 },
    { name: 'Clean glass', texture: 2 },
    { name: 'Painted trim', texture: 3 },
    { name: 'Brushed metal', texture: 4 },
    { name: 'Korean lettering', texture: 5 },
    { name: 'Saturated door', color: rgb(theme.door) },
    { name: 'Equipment', color: rgb(theme.equipment) },
    { name: 'Plant green', color: rgb(theme.plant) },
  ];
}

const CREW_A = {
  wall: [242, 222, 181], roof: [86, 108, 116], glass: [143, 204, 205], trim: [128, 164, 112], metal: [190, 194, 198],
  door: [35, 67, 58], equipment: [112, 132, 123], plant: [86, 142, 86], paper: '#f8efcf', border: '#6d996f', seed: 187,
};
const CREW_B = {
  wall: [242, 196, 170], roof: [70, 82, 91], glass: [132, 189, 206], trim: [80, 154, 151], metal: [186, 190, 194],
  door: [38, 70, 91], equipment: [200, 135, 78], plant: [70, 137, 92], paper: '#fff1d5', border: '#398e8b', seed: 197,
};
const REPAIR_A = {
  wall: [242, 234, 214], roof: [78, 99, 107], glass: [149, 201, 207], trim: [88, 126, 131], metal: [174, 181, 184],
  door: [40, 78, 82], equipment: [212, 160, 92], plant: [78, 136, 91], paper: '#f7edcf', border: '#40777b', seed: 207,
};
const REPAIR_B = {
  wall: [236, 190, 196], roof: [71, 82, 91], glass: [136, 191, 207], trim: [197, 117, 87], metal: [190, 192, 190],
  door: [45, 69, 87], equipment: [218, 137, 75], plant: [73, 130, 89], paper: '#fff0d8', border: '#b96458', seed: 217,
};

export async function makeCrew(row) {
  const isB = row.h > 4.5, t = isB ? CREW_B : CREW_A;
  const M = { plaster: 0, roof: 1, glass: 2, trim: 3, metal: 4, label: 5, door: 6, ac: 7, plant: 8 };
  const W = row.w, D = row.d, H = row.h, e = row.entrance;
  const bodyHalf = W / 2 - 0.25, back = -D / 2 + 0.25, front = e.z - 0.14, top = isB ? H - 0.72 : H - 0.70;
  perimeter(M.trim, W, D);
  box(M.plaster, 0, (0.18 + top) / 2, (back + front) / 2, bodyHalf * 2, top - 0.18, front - back, { uv: 1, res: 0.85 });
  if (!isB) hippedRoof(M.roof, M.trim, W, D, top, H, W * 0.55, 0.72);
  else {
    box(M.roof, 0, top + 0.055, 0, W, 0.11, D, { uv: 1.8 });
    box(M.trim, 0, top + 0.18, -D / 2 + 0.045, W, 0.16, 0.09, { uv: 0.35 });
    box(M.trim, 0, top + 0.18, D / 2 - 0.045, W, 0.16, 0.09, { uv: 0.35 });
    box(M.trim, -W / 2 + 0.045, top + 0.18, 0, 0.09, 0.16, D - 0.18, { uv: 0.35 });
    box(M.trim, W / 2 - 0.045, top + 0.18, 0, 0.09, 0.16, D - 0.18, { uv: 0.35 });
  }

  const floorYs = isB ? [0.83, 2.24, 3.65] : [0.92, 2.28];
  for (const y of floorYs) {
    for (const x of (isB ? [-1.48, 1.48] : [-1.26, 1.26])) frontWindow(M.glass, M.trim, x, y, front, 0.72, 0.78);
    sideWindow(M.glass, M.trim, bodyHalf, y, -1.30, 0.72, 0.78, 1);
    sideWindow(M.glass, M.trim, -bodyHalf, y, -1.30, 0.72, 0.78, -1);
  }
  frontDoor(M.door, M.trim, M.metal, e.x, e.z, 0.18, 0.72, 1.40, 0.26);
  // The original full-width green entrance canopy projects beyond the front wall.
  const canopyFront = D / 2 - 0.05, canopyW = isB ? 3.35 : 2.88, canopyBack = front + 0.02;
  box(M.trim, 0, 2.08, (canopyBack + canopyFront) / 2, canopyW, 0.13, canopyFront - canopyBack, { uv: 0.7 });
  box(M.trim, 0, 2.00, canopyFront - 0.035, canopyW, 0.16, 0.07, { uv: 0.25 });
  for (const x of [-canopyW / 2 + 0.12, canopyW / 2 - 0.12]) box(M.metal, x, 1.10, canopyBack + 0.05, 0.055, 1.7, 0.055, { uv: 0.2 });
  sign({ back: M.door, label: M.label }, '예선 승무원동', 0, isB ? 2.50 : 2.48, canopyFront - 0.0075, isB ? 2.70 : 2.52, 0.38);
  decal(M.label, 0.50, 0.64, e.z + 0.045, 0.38, 0.18, '+z');
  box(M.metal, -0.42, 1.73, e.z + 0.02, 0.16, 0.08, 0.08, { uv: 0.2 });
  wallLamp({ ac: M.ac, metal: M.metal }, e.x, 1.76, e.z + 0.025);

  acUnit({ ac: M.ac, metal: M.metal }, bodyHalf - 0.22, isB ? 3.30 : 1.92, -0.62, 0.70, 0.42, 0.34);
  pipe(M.metal, bodyHalf + 0.12, top - 0.12, -1.78);
  pipe(M.metal, -bodyHalf - 0.12, top - 0.12, 0.92);
  if (!isB) {
    for (const x of [-1.52, 1.52]) {
      cylinder(M.metal, x, H - 0.22, -0.42, 0.13, 0.30, { seg: 8, res: 0.2, bevel: 0.025 });
      box(M.metal, x, H - 0.06, -0.42, 0.25, 0.06, 0.25, { uv: 0.2 });
    }
    smallStreetLife({ ac: M.ac, metal: M.metal, plant: M.plant, trim: M.trim }, -bodyHalf + 0.36, front + 0.24, 1);
    bench({ trim: M.trim, metal: M.metal }, bodyHalf - 0.56, back + 0.04);
  } else {
    // B keeps the original high rooftop service block, with readable louvers.
    acUnit({ ac: M.ac, metal: M.metal }, 1.56, H - 0.28, -0.92, 0.90, 0.56, 0.58);
    box(M.trim, 1.56, H - 0.55, -0.92, 1.02, 0.06, 0.68, { uv: 0.3 });
    smallStreetLife({ ac: M.ac, metal: M.metal, plant: M.plant, trim: M.trim }, -bodyHalf + 0.38, front + 0.24, 1);
    bench({ trim: M.trim, metal: M.metal }, bodyHalf - 0.62, back + 0.04);
  }
  return { materials: materials(t), textures: await textures(t, [{ text: '예선 승무원동', size: 42 }, { text: isB ? '확장 승무원동' : '승무원 휴게실', size: 25, color: '#35655d' }]), bake: { strength: 0.15 } };
}

export async function makeRepair(row) {
  const isB = row.h > 5, t = isB ? REPAIR_B : REPAIR_A;
  const M = { plaster: 0, roof: 1, glass: 2, trim: 3, metal: 4, label: 5, door: 6, ac: 7, plant: 8 };
  const W = row.w, D = row.d, H = row.h, e = row.entrance;
  const bodyHalf = W / 2 - 0.075, back = -D / 2 + 0.15, front = isB ? e.z - 0.28 : e.z - 0.20, top = isB ? H - 1.10 : H - 0.75;
  perimeter(M.trim, W, D);
  box(M.plaster, 0, (0.18 + top) / 2, (back + front) / 2, bodyHalf * 2, top - 0.18, front - back, { uv: 1.2, res: 0.95 });
  if (isB) barrelRoof(M.roof, W, D, top, H);
  else gableRoof(M.roof, M.plaster, M.trim, W, D, top, H, -0.35);

  const doorFront = front + 0.08;
  for (const x of [-3.06, 0, 3.06]) rollerDoor(M.door, M.trim, M.metal, x, doorFront, 1.40, 0.55, 1.80);
  // Service door is the actual catalog entrance at the left-hand edge of the hall.
  frontDoor(M.door, M.trim, M.metal, e.x, e.z - 0.05, 0.18, 0.66, 1.50, 0.25);
  sign({ back: M.door, label: M.label }, '선박 수리작업동', 0, isB ? 3.76 : 3.04, doorFront + 0.055, 3.85, 0.50);
  wallLamp({ ac: M.ac, metal: M.metal }, e.x, isB ? 2.05 : 1.98, e.z + 0.025);
  decal(M.label, 3.65, 2.62, doorFront + 0.055, 0.46, 0.20, '+z');

  // High framed panes, tool notices and small service life break up the long side wall.
  for (const z of [-2.75, -0.90, 0.95]) sideWindow(M.glass, M.trim, bodyHalf, 2.62, z, 0.88, 0.72, 1);
  for (const z of [-2.75, -0.90, 0.95]) sideWindow(M.glass, M.trim, -bodyHalf, 2.62, z, 0.88, 0.72, -1);
  pipe(M.metal, bodyHalf - 0.05, top - 0.10, back + 0.38);
  pipe(M.metal, -bodyHalf + 0.05, top - 0.10, front - 0.30);
  acUnit({ ac: M.ac, metal: M.metal }, -3.55, isB ? 4.98 : 4.13, -1.38, 0.74, 0.34, 0.42);
  acUnit({ ac: M.ac, metal: M.metal }, 3.55, isB ? 4.98 : 4.13, -1.38, 0.74, 0.34, 0.42);
  if (isB) {
    // Low rooftop vents follow the arched shell rather than becoming chimneys.
    acUnit({ ac: M.ac, metal: M.metal }, -3.72, 4.78, 1.22, 0.46, 0.20, 0.30);
    acUnit({ ac: M.ac, metal: M.metal }, 3.72, 4.78, 1.22, 0.46, 0.20, 0.30);
  } else {
    acUnit({ ac: M.ac, metal: M.metal }, -3.55, H - 0.07, -0.90, 0.60, 0.14, 0.42);
    acUnit({ ac: M.ac, metal: M.metal }, 3.55, H - 0.07, -0.90, 0.60, 0.14, 0.42);
  }
  smallStreetLife({ ac: M.ac, metal: M.metal, plant: M.plant, trim: M.trim }, 4.22, doorFront - 0.03, isB ? 1 : 0);
  bench({ trim: M.trim, metal: M.metal }, 4.05, doorFront - 0.12);
  box(M.equipment ?? M.ac, -4.18, 0.28, doorFront - 0.10, 0.42, 0.46, 0.34, { uv: 0.3 });
  box(M.metal, -4.18, 0.54, doorFront - 0.10, 0.30, 0.035, 0.23, { uv: 0.2 });
  return { materials: materials(t), textures: await textures(t, [{ text: '선박 수리작업동', size: 39 }, { text: isB ? '대형 정비 베이' : '정비 · 안전 제일', size: 25, color: '#385e68' }]), bake: { strength: 0.15 } };
}
