// Refined counting abacuses.  The three library meshes are the same family:
// a rounded four-piece frame, horizontal or vertical metal rails, and the
// original bead counts/positions.  Colours below are sampled from each source
// GLB's COLOR_0 (the source material factors are white).
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const SOURCE = {
  wood: [149, 80, 32],
  metal: [85, 104, 121],
  red: [204, 39, 30],
  orange: [212, 96, 35],
  yellow: [229, 149, 28],
  green: [55, 121, 80],
  blue: [23, 88, 161],
  ivory: [231, 220, 194],
};

// A low-poly ellipsoid keeps the source bead proportions while using far fewer
// points than the high-resolution source spheres.
function bead(material, cx, cy, cz, rx, ry, rz) {
  const seg = 8, rings = 6, P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const t = -Math.PI / 2 + (Math.PI * j) / rings, st = Math.sin(t), ct = Math.cos(t);
    for (let i = 0; i <= seg; i++) {
      const a = (Math.PI * 2 * i) / seg, ca = Math.cos(a), sa = Math.sin(a);
      P.push(cx + rx * ct * ca, cy + ry * st, cz + rz * ct * sa);
      const n = [ct * ca / rx, st / ry, ct * sa / rz], l = Math.hypot(...n);
      N.push(n[0] / l, n[1] / l, n[2] / l); U.push(i / seg, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i, q = [k, k + 1, k + seg + 2, k + seg + 1];
    I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [cx - rx, cy - ry, cz - rz], max: [cx + rx, cy + ry, cz + rz] } });
}

function railCaps(material, horizontal, rowY, xOrX, length, radius) {
  if (horizontal) {
    for (const sx of [-1, 1]) cylinder(material, sx * (length / 2 - 0.006), rowY, 0, radius, 0.012,
      { axis: 'x', seg: 6, caps: true, res: 1 });
  } else {
    for (const sy of [0.1178, 0.8211]) cylinder(material, xOrX, sy, 0, radius, 0.012,
      { axis: 'y', seg: 6, caps: true, res: 1 });
  }
}

function frame(baseMat, woodMat, metalMat, W, D, H) {
  const baseH = 0.1118, postW = 0.0503, postD = 0.067, topH = 0.0503, postX = 0.39115;
  roundedBox(baseMat, 0, baseH / 2, 0, W, baseH, D, 0.018, { seg: 2, res: 0.14, uv: 1 });
  const postH = H - baseH - topH;
  for (const sx of [-1, 1]) roundedBox(woodMat, sx * postX, baseH + postH / 2, 0, postW, postH, postD, 0.007,
    { seg: 2, res: 0.16, uv: 0.4 });
  roundedBox(woodMat, 0, H - topH / 2, 0, 0.827, topH, postD, 0.007, { seg: 2, res: 0.16, uv: 0.4 });

  // Four small front fasteners make the uprights read as assembled woodwork.
  for (const sx of [-1, 1]) for (const y of [baseH + 0.038, H - 0.082]) {
    cylinder(metalMat, sx * postX, y, postD / 2 - 0.002, 0.008, 0.004,
      { axis: 'z', seg: 6, caps: true, res: 1 });
  }
}

function horizontalAbacus(row, short, mats) {
  const { base, wood, metal, red, orange, yellow, green, blue, ivory, label } = mats;
  frame(base, wood, metal, row.w, row.d, row.h);
  const beadMats = short.endsWith('-002') ? [red, ivory] : [red, orange, yellow, green, blue];
  const ys = short.endsWith('-002') ? [0.2459, 0.4918] : [0.2459, 0.3912, 0.5365, 0.6818, 0.8271];
  const horizontal = true, rodLength = 0.7376, rodRadius = 0.0089;
  const rx = 0.02555, ry = 0.03575, rz = 0.0323;
  for (let r = 0; r < ys.length; r++) {
    cylinder(metal, 0, ys[r], 0, rodRadius, rodLength, { axis: 'x', seg: 8, caps: true, res: 1 });
    railCaps(metal, horizontal, ys[r], 0, rodLength, 0.012);
    for (let i = 0; i < 10; i++) {
      const x = -0.3129 + i * 0.0626;
      bead(beadMats[short.endsWith('-002') ? (i < 5 ? 0 : 1) : r], x, ys[r], 0, rx, ry, rz);
    }
  }
  // A small, front-facing classroom label is inset into the same base colour family.
  decal(label, 0, 0.058, row.d / 2 + 0.0002, 0.39, 0.052, '+z');
}

function verticalAbacus(row, mats) {
  const { base, wood, metal, red, orange, yellow, green, blue, label } = mats;
  frame(base, wood, metal, row.w, row.d, row.h);
  const columns = [
    { x: -0.3129, mat: red, ys: [0.1431, 0.1698, 0.2046, 0.2313] },
    { x: -0.1565, mat: orange, ys: [0.1431, 0.1698, 0.2046, 0.2313, 0.2661, 0.2928, 0.3275, 0.3542, 0.3890, 0.4157] },
    { x: 0, mat: yellow, ys: [0.1431, 0.1698, 0.2046, 0.2313, 0.2661, 0.2928] },
    { x: 0.1565, mat: green, ys: [0.1431, 0.1698, 0.2046, 0.2313, 0.2661, 0.2928, 0.3275, 0.3542, 0.3890, 0.4157, 0.4505, 0.4772, 0.5119, 0.5386] },
    { x: 0.3129, mat: blue, ys: [0.1431, 0.1698, 0.2046, 0.2313, 0.2661, 0.2928, 0.3275, 0.3542] },
  ];
  const rodLength = 0.7153, rodRadius = 0.0101, beadRx = 0.0531, beadRy = 0.0176, beadRz = 0.0505;
  for (const col of columns) {
    cylinder(metal, col.x, 0.46945, 0, rodRadius, rodLength, { axis: 'y', seg: 8, caps: true, res: 1 });
    railCaps(metal, false, 0, col.x, rodLength, 0.012);
    for (const y of col.ys) bead(col.mat, col.x, y, 0, beadRx, beadRy, beadRz);
  }
  decal(label, 0, 0.058, row.d / 2 + 0.0002, 0.39, 0.052, '+z');
}

export default async function make(row) {
  const short = row.short;
  const is002 = short.endsWith('-002'), is003 = short.endsWith('-003');
  const BASE = 0, WOOD = 1, METAL = 2, RED = 3, ORANGE = 4, YELLOW = 5, GREEN = 6, BLUE = 7, IVORY = 8, LABEL = 9;
  const baseColor = is002 ? SOURCE.green : is003 ? SOURCE.blue : SOURCE.wood;
  const materials = [
    { name: 'Original base colour', color: rgb(baseColor) },
    { name: 'Warm wood frame', color: rgb(SOURCE.wood) },
    { name: 'Dark steel rails and fasteners', color: rgb(SOURCE.metal) },
    { name: 'Counting red', color: rgb(SOURCE.red) },
    { name: 'Counting orange', color: rgb(SOURCE.orange) },
    { name: 'Counting yellow', color: rgb(SOURCE.yellow) },
    { name: 'Counting green', color: rgb(SOURCE.green) },
    { name: 'Counting blue', color: rgb(SOURCE.blue) },
    { name: 'Source ivory beads', color: rgb(SOURCE.ivory) },
    { name: 'Korean learning label', texture: 0 },
  ];
  const textures = [await labelTexture([{ text: '주판 · 수 세기', size: 31 }], {
    width: 360, height: 92, paper: '#f2dfbd', border: '#955020', radius: 12, out: [256, 64],
  })];
  const mats = { base: BASE, wood: WOOD, metal: METAL, red: RED, orange: ORANGE, yellow: YELLOW,
    green: GREEN, blue: BLUE, ivory: IVORY, label: LABEL };
  if (is003) verticalAbacus(row, mats); else horizontalAbacus(row, short, mats);
  // Source rods/beads are nested at their joints; reduce the default bake so
  // the refined colours retain the source's clear, saturated appearance.
  return { materials, textures, bake: { strength: 0.12 } };
}
