import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

// Main paint, dimensions and window points were read from each variant's own source GLB.
const SOURCE = {
  'vehicle-delivery-van-001': {
    body: [0.1651321948, 0.6038273573, 0.6239603758, 1],
    bodyHalf: 0.54351538, base: 0.48805460, roof: 1.33105803,
    rearZ: -1.31081486, frontZ: 1.32911694, frontY: 0.843,
    roofFrontZ: 0.664, wheelX: 0.5435, wheelY: 0.2775, wheelRadius: 0.2775, tireWidth: 0.155,
    rearWheelZ: -0.809, frontWheelZ: 0.828,
    wind: { half: 0.455, topY: 1.253, topZ: 0.779, lowY: 0.898, lowZ: 1.279 },
    sideGlass: { x: 0.55128, rearBottomY: 0.854, rearBottomZ: 0.586, frontBottomY: 0.887, frontBottomZ: 1.263, rearTopY: 1.242, rearTopZ: 0.608 },
  },
  'vehicle-delivery-van-002': {
    body: [0.2158605009, 0.4735314846, 0.3139887154, 1],
    bodyHalf: 0.53572100, base: 0.48105562, roof: 1.49783218,
    rearZ: -1.36854851, frontZ: 1.38658810, frontY: 0.831,
    roofFrontZ: 0.654, wheelX: 0.5355, wheelY: 0.2735, wheelRadius: 0.2735, tireWidth: 0.153,
    rearWheelZ: -0.845, frontWheelZ: 0.863,
    wind: { half: 0.448, topY: 1.421, topZ: 0.748, lowY: 0.886, lowZ: 1.348 },
    sideGlass: { x: 0.54337, rearBottomY: 0.842, rearBottomZ: 0.578, frontBottomY: 0.875, frontBottomZ: 1.321, rearTopY: 1.410, rearTopZ: 0.599 },
  },
  'vehicle-delivery-van-003': {
    body: [0.0886555836, 0.3467040658, 0.6307571530, 1],
    bodyHalf: 0.51625794, base: 0.46357855, roof: 1.26430523,
    rearZ: -1.37150776, frontZ: 1.38889194, frontY: 0.801,
    roofFrontZ: 0.630, wheelX: 0.5165, wheelY: 0.2635, wheelRadius: 0.2635, tireWidth: 0.147,
    rearWheelZ: -0.847, frontWheelZ: 0.865,
    wind: { half: 0.432, topY: 1.191, topZ: 0.760, lowY: 0.853, lowZ: 1.329 },
    sideGlass: { x: 0.52363, rearBottomY: 0.811, rearBottomZ: 0.557, frontBottomY: 0.843, frontBottomZ: 1.326, rearTopY: 1.180, rearTopZ: 0.578 },
    ladder: [0.5840784311, 0.3139887154, 0.1247718185, 1],
  },
};

// EduMetal is metallic 0.48 in the source, so reduce its base colour for the
// non-metallic output material. The remaining colours match the source vertex colours.
const C = {
  tire: [0.0395462364, 0.0544802770, 0.0684781671, 1],
  steel: [0.1728747916, 0.2117649102, 0.2462363720, 1],
  dark: [0.0343398079, 0.0703600943, 0.1247718185, 1],
  ivory: [0.9046611786, 0.8631572127, 0.7605245113, 1],
  glass: [0.5583403707, 0.7758222222, 0.8227857351, 1],
  lamp: [1, 0.9386857152, 0.7379103899, 1],
  orange: [0.8307698965, 0.3762621284, 0.1384316087, 1],
  tail: [0.7991027236, 0.1529261470, 0.1169706658, 1],
  ladder: [0.5840784311, 0.3139887154, 0.1247718185, 1],
};

const M = { body: 0, tire: 1, steel: 2, dark: 3, ivory: 4, glass: 5, lamp: 6, orange: 7, tail: 8, label: 9, ladder: 10 };
const rounded = (mat, x, y, z, w, h, d, r = 0.01) => {
  if (Math.min(w, h, d) < 0.035) return box(mat, x, y, z, w, h, d);
  return roundedBox(mat, x, y, z, w, h, d, Math.min(r, w * 0.24, h * 0.24, d * 0.24), { seg: 1, res: 0.32 });
};

function face(mat, points, normal) {
  const P = points.flat(), N = points.flatMap(() => normal), U = [];
  for (const p of points) U.push(p[0], p[1]);
  const I = [];
  for (let i = 1; i < points.length - 1; i++) I.push(0, i, i + 1);
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  allParts().push({ material: mat, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });
}

function vanShell(cfg) {
  const { bodyHalf: b, base, roof, rearZ: rz, frontZ: fz, frontY: fy, roofFrontZ: tz } = cfg;
  const profile = [
    [0, base, rz], [0, roof, rz], [0, roof, tz], [0, fy, fz], [0, base, fz],
  ];
  const plus = profile.map((p) => [b, p[1], p[2]]);
  const minus = profile.map((p) => [-b, p[1], p[2]]).reverse();
  face(M.body, plus, [1, 0, 0]);
  face(M.body, minus, [-1, 0, 0]);

  // Flat roof and floor, vertical end panels, and the original sloped windscreen surround.
  face(M.body, [[-b, roof, rz], [-b, roof, tz], [b, roof, tz], [b, roof, rz]], [0, 1, 0]);
  face(M.body, [[-b, base, rz], [b, base, rz], [b, base, fz], [-b, base, fz]], [0, -1, 0]);
  face(M.body, [[-b, base, rz], [-b, roof, rz], [b, roof, rz], [b, base, rz]], [0, 0, -1]);
  face(M.body, [[-b, base, fz], [b, base, fz], [b, fy, fz], [-b, fy, fz]], [0, 0, 1]);
  face(M.body, [[-b, roof, tz], [-b, fy, fz], [b, fy, fz], [b, roof, tz]], [0, 0.78, 0.63]);
}

function glazing(cfg) {
  const w = cfg.wind;
  // Clean, flat source-sized glass with a few millimetres of stand-off from the painted slope.
  const slope = (p) => [p[0], p[1] + 0.0032, p[2] + 0.0041];
  face(M.glass, [
    slope([-w.half, w.topY, w.topZ]), slope([-w.half, w.lowY, w.lowZ]),
    slope([w.half, w.lowY, w.lowZ]), slope([w.half, w.topY, w.topZ]),
  ], [0, 0.78, 0.63]);

  const g = cfg.sideGlass;
  for (const side of [-1, 1]) {
    const x = side * g.x;
    const points = [
      [x, g.rearBottomY, g.rearBottomZ], [x, g.rearTopY, g.rearTopZ], [x, g.frontBottomY, g.frontBottomZ],
    ];
    face(M.glass, side > 0 ? points : points.slice().reverse(), [side, 0, 0]);
  }
}

function wheel(side, z, cfg, overallHalfWidth) {
  const { wheelX, wheelY, wheelRadius: r, tireWidth } = cfg;
  const x = side * wheelX;
  cylinder(M.tire, x, wheelY, z, r, tireWidth, { axis: 'x', seg: 12, res: 0.18 });

  const rimX = x + side * (tireWidth / 2 - 0.003);
  cylinder(M.steel, rimX, wheelY, z, r * 0.61, 0.010, { axis: 'x', seg: 12, res: 0.18 });
  cylinder(M.dark, rimX + side * 0.006, wheelY, z, r * 0.48, 0.008, { axis: 'x', seg: 10, res: 0.18 });
  // A small source-coloured hub cap reaches the catalog's outer wheel-face plane.
  const capX = side * (overallHalfWidth - 0.004);
  cylinder(M.steel, capX, wheelY, z, r * 0.22, 0.008, { axis: 'x', seg: 10, res: 0.18 });
  cylinder(M.ivory, capX + side * 0.001, wheelY, z, r * 0.10, 0.006, { axis: 'x', seg: 8, res: 0.18 });
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI * 2 * i) / 4;
    cylinder(M.ivory, rimX + side * 0.008, wheelY + Math.sin(a) * r * 0.36, z + Math.cos(a) * r * 0.36,
      0.007, 0.006, { axis: 'x', seg: 6, res: 0.18 });
  }
}

function frontEnd(row, cfg) {
  const { w: W, d: D } = row, b = cfg.bodyHalf, faceZ = cfg.frontZ;
  // Headlamps, a recessed grille, warm indicator lenses and the slim original bumper.
  rounded(M.dark, 0, 0.585, faceZ + 0.008, 0.40, 0.125, 0.018, 0.014);
  for (let i = 0; i < 3; i++) rounded(M.steel, 0, 0.548 + i * 0.033, faceZ + 0.019, 0.34, 0.007, 0.006, 0.003);
  for (const side of [-1, 1]) {
    rounded(M.ivory, side * b * 0.69, 0.694, faceZ + 0.009, 0.17, 0.105, 0.018, 0.014);
    rounded(M.lamp, side * b * 0.69, 0.697, faceZ + 0.021, 0.135, 0.072, 0.010, 0.010);
    rounded(M.orange, side * b * 0.88, 0.558, faceZ + 0.013, 0.045, 0.032, 0.012, 0.006);
  }
  rounded(M.ivory, 0, 0.475, faceZ + 0.012, 0.27, 0.052, 0.012, 0.007);
  decal(M.label, 0, 0.475, faceZ + 0.019, 0.22, 0.040, '+z');
  rounded(M.steel, 0, 0.125, D / 2 - 0.030, W * 0.75, 0.075, 0.060, 0.014);
  rounded(M.ivory, 0, 0.126, D / 2 - 0.012, W * 0.52, 0.014, 0.006, 0.003);

  // Short, body-mounted mirrors; stems bridge directly to the side wall.
  for (const side of [-1, 1]) {
    rounded(M.steel, side * (b + 0.020), 0.948, cfg.frontZ - 0.115, 0.045, 0.016, 0.018, 0.005);
    rounded(M.body, side * (b + 0.044), 0.981, cfg.frontZ - 0.115, 0.048, 0.082, 0.105, 0.012);
    rounded(M.glass, side * (b + 0.070), 0.982, cfg.frontZ - 0.115, 0.006, 0.050, 0.073, 0.006);
  }
}

function sideDetails(cfg, labelIndex) {
  const b = cfg.bodyHalf;
  for (const side of [-1, 1]) {
    const x = side * (b + 0.009);
    // Original warm-ivory side badge and its two orange upright marks.
    rounded(M.ivory, x, 0.973, -0.275, 0.016, 0.292, 0.320, 0.009);
    for (const z of [-0.354, -0.196]) rounded(M.orange, side * (b + 0.019), 0.973, z, 0.008, 0.218, 0.045, 0.004);

    // Sliding-door seams, sturdy pull and small hinge plates.
    rounded(M.steel, side * (b + 0.011), 0.730, 0.145, 0.012, 0.018, 0.095, 0.004);
    rounded(M.ivory, side * (b + 0.019), 0.730, 0.145, 0.006, 0.007, 0.050, 0.002);
    for (const y of [0.66, 0.89, 1.11]) rounded(M.steel, side * (b + 0.010), y, -0.91, 0.014, 0.064, 0.032, 0.005);
    rounded(M.steel, side * (b + 0.006), 0.54, -0.15, 0.008, 0.025, 1.12, 0.003);

    // Small Korean fleet label and four flush fasteners add practical finish.
    rounded(M.ivory, side * (b + 0.012), 1.164, -1.035, 0.014, 0.092, 0.280, 0.006);
    decal(labelIndex, side * (b + 0.021), 1.164, -1.035, 0.23, 0.062, side > 0 ? '+x' : '-x');
    for (const [y, z] of [[0.58, -0.51], [0.58, -0.03], [1.30, -0.51], [1.30, -0.03]]) {
      cylinder(M.steel, side * (b + 0.013), y, z, 0.006, 0.006, { axis: 'x', seg: 6, res: 0.18 });
    }
  }
}

function rearEnd(row, cfg, labelIndex) {
  const { w: W, d: D } = row, b = cfg.bodyHalf, back = cfg.rearZ;
  const bottom = cfg.base + 0.035, top = cfg.roof - 0.055, mid = (bottom + top) / 2, h = top - bottom;
  // Two source-ivory rear doors, with offset seams, hinges and paired vertical handles.
  for (const side of [-1, 1]) {
    rounded(M.ivory, side * b * 0.245, mid, back - 0.014, b * 0.47, h, 0.025, 0.010);
    for (const y of [bottom + 0.10, top - 0.10]) rounded(M.steel, side * b * 0.43, y, back - 0.031, 0.036, 0.068, 0.012, 0.005);
    rounded(M.steel, side * 0.090, 0.93, back - 0.032, 0.030, 0.190, 0.014, 0.006);
    rounded(M.ivory, side * 0.090, 0.93, back - 0.043, 0.012, 0.130, 0.007, 0.003);
    rounded(M.tail, side * b * 0.78, 0.572, back - 0.030, 0.105, 0.142, 0.028, 0.012);
    rounded(M.lamp, side * b * 0.78, 0.613, back - 0.047, 0.060, 0.034, 0.010, 0.004);
  }
  decal(M.steel, 0, mid, back - 0.028, 0.010, h - 0.035, '-z');
  rounded(M.ivory, 0, 0.483, back - 0.028, 0.250, 0.050, 0.012, 0.006);
  decal(labelIndex, 0, 0.483, back - 0.036, 0.205, 0.038, '-z');

  // Thin bumpers end at the catalog depth; there is no heavy skirt under the body.
  rounded(M.steel, 0, 0.125, -D / 2 + 0.030, W * 0.75, 0.075, 0.060, 0.014);
  rounded(M.ivory, 0, 0.126, -D / 2 + 0.012, W * 0.52, 0.014, 0.006, 0.003);
}

function roofRack(row, cfg) {
  const H = row.h, roof = cfg.roof, railY = H - 0.019;
  const front = 0.483, rear = -0.971, railZ = (front + rear) / 2, railD = front - rear;
  for (const z of [-0.69, 0.20]) {
    rounded(M.steel, 0, roof + 0.032, z, 0.88, 0.055, 0.11, 0.010);
    for (const side of [-1, 1]) rounded(M.steel, side * 0.33, (roof + railY) / 2, z,
      0.040, railY - roof, 0.045, 0.008);
  }
  for (const x of [-0.2635, 0.2635]) {
    rounded(M.ladder, x, railY, railZ, 0.037, 0.038, railD, 0.010);
    for (const z of [-0.72, 0.24]) rounded(M.steel, x, railY - 0.015, z, 0.034, 0.008, 0.038, 0.002);
  }
  for (let i = 0; i < 8; i++) rounded(M.ladder, 0, railY, -0.887 + i * 0.1836, 0.525, 0.030, 0.034, 0.008);
}

function refrigerationUnit(row, cfg) {
  const H = row.h, roof = cfg.roof, unitH = H - roof, y = roof + unitH / 2, z = -0.45;
  const unitW = 0.732, unitD = 0.601;
  rounded(M.ivory, 0, y, z, unitW, unitH, unitD, 0.032);
  rounded(M.steel, 0, y, z + unitD / 2 + 0.006, unitW * 0.70, unitH * 0.58, 0.014, 0.009);
  rounded(M.dark, 0, y, z + unitD / 2 + 0.015, unitW * 0.59, unitH * 0.39, 0.009, 0.005);
  for (let i = 0; i < 4; i++) rounded(M.steel, 0, y - unitH * 0.16 + i * unitH * 0.105, z + unitD / 2 + 0.022,
    unitW * 0.52, 0.007, 0.006, 0.002);
  for (const side of [-1, 1]) {
    rounded(M.steel, side * (unitW / 2 + 0.005), y, z - unitD * 0.08, 0.010, unitH * 0.44, unitD * 0.52, 0.004);
    for (const dz of [-0.19, 0.19]) cylinder(M.steel, side * (unitW / 2 + 0.011), y + unitH * 0.31, z + dz,
      0.006, 0.005, { axis: 'x', seg: 6, res: 0.18 });
  }
  rounded(M.steel, 0, y, z - unitD / 2 - 0.006, unitW * 0.54, unitH * 0.44, 0.012, 0.009);
}

export default async function make(row) {
  const cfg = SOURCE[row.short];
  if (!cfg) throw new Error(`Unknown PRP346 delivery van ${row.short}`);
  vanShell(row.short === 'vehicle-delivery-van-001' ? { ...cfg, roof: row.h } : cfg);
  glazing(cfg);
  for (const side of [-1, 1]) for (const z of [cfg.rearWheelZ, cfg.frontWheelZ]) wheel(side, z, cfg, row.w / 2);

  const badge = await labelTexture([{ text: '택배', size: 30, color: '#243746' }], {
    width: 256, height: 96, paper: '#f6eedc', border: '#76858a', radius: 12, out: [256, 96],
  });
  frontEnd(row, cfg);
  sideDetails(cfg, M.label);
  rearEnd(row, cfg, M.label);
  if (cfg.ladder) roofRack(row, cfg);
  if (row.short === 'vehicle-delivery-van-002') refrigerationUnit(row, cfg);

  const materials = [
    { name: 'Original painted van body', color: cfg.body },
    { name: 'Original blue-black rubber', color: C.tire },
    { name: 'Original metallic steel adjusted for non-metallic output', color: C.steel },
    { name: 'Original deep grille and seals', color: C.dark },
    { name: 'Original warm ivory', color: C.ivory },
    { name: 'Original pale blue glazing', color: C.glass },
    { name: 'Original warm headlamp lens', color: C.lamp },
    { name: 'Original orange side marks', color: C.orange },
    { name: 'Original rear lamp red', color: C.tail },
    { name: 'Korean parcel-fleet label', color: [1, 1, 1, 1], texture: 0 },
    { name: 'Original ladder rails', color: C.ladder },
  ];
  return { materials, textures: [badge], bake: { rays: 48, far: 0.30, strength: 0.04 } };
}
