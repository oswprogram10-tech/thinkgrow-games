// Teaching clocks, rebuilt from the original per-variant dimensions, positions and vertex colours.
// The two open clocks keep their original ten-tooth gear lesson; the cased clock keeps its pendulum layout.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (r, g, b) => [r / 255, g / 255, b / 255, 1];

function addMesh(material, positions, normals, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const count = positions.length / 3;
  allParts().push({ material, positions, normals, indices, uvs: Array(count * 2).fill(0), box: { min, max } });
}

// Extruded cog outline: four corners per tooth retain the original educational tooth count
// without the dense tessellation of the source mesh.
function cog(material, cx, cy, cz, radius, thickness, teeth, phase = 0) {
  const points = [];
  for (let i = 0; i < teeth; i++) {
    const a = phase + (i * Math.PI * 2) / teeth, step = (Math.PI * 2) / teeth;
    for (const [da, r] of [[-0.36, 0.79], [-0.19, 1], [0.19, 1], [0.36, 0.79]]) {
      const angle = a + da * step; points.push([cx + Math.cos(angle) * radius * r, cy + Math.sin(angle) * radius * r]);
    }
  }
  const n = points.length, z0 = cz - thickness / 2, z1 = cz + thickness / 2;
  const P = [cx, cy, z1], N = [0, 0, 1], I = [];
  for (const [x, y] of points) { P.push(x, y, z1); N.push(0, 0, 1); }
  const backCenter = P.length / 3; P.push(cx, cy, z0); N.push(0, 0, -1);
  const back = P.length / 3;
  for (const [x, y] of points) { P.push(x, y, z0); N.push(0, 0, -1); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    I.push(0, i + 1, j + 1, backCenter, back + j, back + i);
    const [x0, y0] = points[i], [x1, y1] = points[j], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
    const side = P.length / 3, nx = dy / l, ny = -dx / l;
    P.push(x0, y0, z0, x1, y1, z0, x1, y1, z1, x0, y0, z1);
    N.push(nx, ny, 0, nx, ny, 0, nx, ny, 0, nx, ny, 0);
    I.push(side, side + 1, side + 2, side, side + 2, side + 3);
  }
  addMesh(material, P, N, I);
}

function annulus(material, cx, cy, z, outer, inner, segments = 40) {
  const P = [], N = [], I = [];
  const point = (r, a, z) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
  for (let i = 0; i < segments; i++) {
    const a = (i * Math.PI * 2) / segments, b = ((i + 1) * Math.PI * 2) / segments;
    const b0 = P.length / 3;
    P.push(...point(outer, a, z), ...point(outer, b, z), ...point(inner, b, z), ...point(inner, a, z));
    N.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
    I.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
  }
  addMesh(material, P, N, I);
}

function circleCap(material, cx, cy, z, radius, facing, segments = 48) {
  const P = [cx, cy, z], N = [0, 0, facing], I = [];
  for (let i = 0; i < segments; i++) {
    const a = (i * Math.PI * 2) / segments; P.push(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, z); N.push(0, 0, facing);
  }
  for (let i = 0; i < segments; i++) {
    const a = i + 1, b = ((i + 1) % segments) + 1;
    I.push(...(facing > 0 ? [0, a, b] : [0, b, a]));
  }
  addMesh(material, P, N, I);
}

function extrudedPolygon(material, points, z0, z1) {
  const n = points.length, P = [], N = [], I = [];
  P.push(points.reduce((s, p) => s + p[0], 0) / n, points.reduce((s, p) => s + p[1], 0) / n, z1); N.push(0, 0, 1);
  for (const [x, y] of points) { P.push(x, y, z1); N.push(0, 0, 1); }
  const backCenter = P.length / 3;
  P.push(points.reduce((s, p) => s + p[0], 0) / n, points.reduce((s, p) => s + p[1], 0) / n, z0); N.push(0, 0, -1);
  const back = P.length / 3;
  for (const [x, y] of points) { P.push(x, y, z0); N.push(0, 0, -1); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n; I.push(0, i + 1, j + 1, backCenter, back + j, back + i);
    const [x0, y0] = points[i], [x1, y1] = points[j], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
    const side = P.length / 3, nx = dy / l, ny = -dx / l;
    P.push(x0, y0, z0, x1, y1, z0, x1, y1, z1, x0, y0, z1);
    N.push(nx, ny, 0, nx, ny, 0, nx, ny, 0, nx, ny, 0);
    I.push(side, side + 1, side + 2, side, side + 2, side + 3);
  }
  addMesh(material, P, N, I);
}

function ellipsoid(material, cx, cy, cz, rx, ry, rz, segments = 12, rings = 7, flat = false) {
  const P = [cx, cy - ry, cz], N = [0, -1, 0], I = [], rows = [];
  for (let j = 1; j < rings; j++) {
    const phi = -Math.PI / 2 + (j * Math.PI) / rings, ring = [];
    for (let i = 0; i < segments; i++) {
      const theta = (i * Math.PI * 2) / segments, nx = Math.cos(phi) * Math.cos(theta), ny = Math.sin(phi), nz = Math.cos(phi) * Math.sin(theta);
      ring.push(P.length / 3); P.push(cx + rx * nx, cy + ry * ny, cz + rz * nz);
      const n = Math.hypot(nx / rx, ny / ry, nz / rz) || 1; N.push(nx / rx / n, ny / ry / n, nz / rz / n);
    }
    rows.push(ring);
  }
  const top = P.length / 3; P.push(cx, cy + ry, cz); N.push(0, 1, 0);
  const first = rows[0];
  for (let i = 0; i < segments; i++) I.push(0, first[i], first[(i + 1) % segments]);
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = rows[j][i], b = rows[j][(i + 1) % segments], c = rows[j + 1][(i + 1) % segments], d = rows[j + 1][i];
    I.push(a, d, c, a, c, b);
  }
  const last = rows[rows.length - 1];
  for (let i = 0; i < segments; i++) I.push(last[(i + 1) % segments], last[i], top);
  if (!flat) { addMesh(material, P, N, I); return; }
  const FP = [], FN = [], FI = [];
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const A = P.slice(a, a + 3), B = P.slice(b, b + 3), C = P.slice(c, c + 3);
    const u = B.map((v, k) => v - A[k]), v = C.map((n, k) => n - A[k]);
    let normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const center = [0, 1, 2].map((k) => (A[k] + B[k] + C[k]) / 3 - [cx, cy, cz][k]);
    if (normal.reduce((sum, n, k) => sum + n * center[k], 0) < 0) normal = normal.map((n) => -n);
    const length = Math.hypot(...normal) || 1;
    normal = normal.map((n) => n / length);
    const base = FP.length / 3;
    FP.push(...A, ...B, ...C); FN.push(...normal, ...normal, ...normal); FI.push(base, base + 1, base + 2);
  }
  addMesh(material, FP, FN, FI);
}

function clockHand(material, cx, cy, tipX, tipY, widthBase, widthTip, z0, z1) {
  const dx = tipX - cx, dy = tipY - cy, length = Math.hypot(dx, dy), px = -dy / length, py = dx / length;
  const pts = [
    [cx + px * widthBase / 2, cy + py * widthBase / 2],
    [tipX + px * widthTip / 2, tipY + py * widthTip / 2],
    [tipX, tipY],
    [tipX - px * widthTip / 2, tipY - py * widthTip / 2],
    [cx - px * widthBase / 2, cy - py * widthBase / 2],
    [cx, cy],
  ];
  extrudedPolygon(material, pts, z0, z1);
}

function gearSet(M, variant, shiftX) {
  const brass = M('Warm brass axles', [179, 119, 38], 0.48);
  const dark = M('Inset axle centres', [16, 23, 33], 0.48);
  const sets = variant === 1
    ? [
      { x: -0.1625, y: 0.31417, radius: 0.12133, teeth: 10, color: [42, 154, 159], phase: -Math.PI / 10, back: true },
      { x: 0.0861, y: 0.31473, radius: 0.15327, teeth: 10, color: [212, 96, 35], phase: 0.19 * (Math.PI * 2 / 10), back: true },
    ]
    : [
      { x: -0.00594, y: 0.39, radius: 0.18544, teeth: 10, color: [42, 154, 159], phase: -Math.PI / 10, back: false },
      { x: 0.307667, y: 0.39056, radius: 0.153272, teeth: 10, color: [229, 149, 28], phase: 0.19 * (Math.PI * 2 / 10), back: false },
    ];
  for (const g of sets) {
    const x = g.x + shiftX, gearMat = M(g.teeth + '-tooth lesson wheel', g.color, 0.48), zc = g.back ? 0.043333 : 0;
    cog(gearMat, x, g.y, zc, g.radius, 0.054167, g.teeth, g.phase);
    const hubLength = 0.10075, hubZ = g.back ? 0.0417 : 0;
    cylinder(brass, x, g.y, hubZ, g.radius * 0.22, hubLength, { axis: 'z', seg: 12, bevel: 0.003, res: 1 });
    cylinder(dark, x, g.y, g.back ? 0.09696 : 0.05363, 0.00975, 0.00758, { axis: 'z', seg: 10, bevel: 0.001, res: 1 });
  }
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d+)$/)?.[1] || 1);
  const colors = new Map(), materials = [];
  const M = (name, color, metallic = 0.03) => {
    const key = color.join(',') + ':' + metallic;
    if (!colors.has(key)) {
      colors.set(key, materials.length);
      materials.push({ name, color: rgb(...color.map((v) => Math.round(v * (1 - metallic)))) });
    }
    return colors.get(key);
  };
  const ivory = M('Original warm ivory dial', [231, 220, 194], 0.03);
  const steel = M('Original blue grey support', [85, 104, 121], 0.48);
  const brass = M('Original brass details', [179, 119, 38], 0.48);
  const dark = M('Original dark hardware', [16, 23, 33], 0.48);
  const tick = M('Original dial markers', [9, 18, 32], 0.02);
  const blue = M('Original blue hand', [23, 88, 161], 0.02);
  const red = M('Original red hand', [204, 39, 30], 0.02);
  const baseColor = variant === 1 ? [42, 154, 159] : variant === 2 ? [55, 121, 80] : [23, 88, 161];
  const base = M('Original painted plinth', baseColor, 0.03);
  const trim = M('Original clock bezel', baseColor, 0.48);
  const bx = variant === 3 ? -0.027605 : 0;
  const baseW = variant === 3 ? 0.8666667 : row.w, baseH = 0.0758333, floorD = row.d;

  // Catalog footprint: variant 003 deliberately has its original left-shifted plinth and right wheel,
  // whose combined bounds are the wider 0.9219 m catalog width.
  roundedBox(base, bx, baseH / 2, 0, baseW, baseH, floorD, 0.010, { seg: 2, res: 0.28 });
  const plate = M('Cream enamel lesson plaque', [231, 220, 194], 0.03);
  const labelMaterial = materials.length;
  materials.push({ name: 'Korean clock lesson tag', texture: 0 });
  roundedBox(plate, bx, baseH + 0.002, floorD * 0.33, 0.250, 0.004, 0.083, 0.002, { seg: 1, res: 1 });
  decal(labelMaterial, bx, baseH + 0.0041, floorD * 0.33, 0.234, 0.072, 'up');

  // Small fasteners on the base top are added detail; the original base paint remains unchanged.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(brass, bx + sx * (baseW / 2 - 0.037), baseH + 0.0013, sz * (floorD / 2 - 0.035), 0.0065, 0.0026, { axis: 'y', seg: 8, bevel: 0.0005, res: 1 });
  }

  const inlaid = M('Original dark clock panel', [9, 18, 32], 0.03);
  let faceY, faceR, faceX = variant === 3 ? -0.027605 : 0;
  if (variant === 2) {
    const wood = M('Original warm brown case', [149, 80, 32], 0.03);
    roundedBox(wood, 0, row.h - 1.01834 / 2, -0.07583, 0.67166, 1.01834, 0.195, 0.009, { seg: 1, res: 0.18 });
    roundedBox(inlaid, 0, 0.574165, 0.025, 0.56334, 0.75833, 0.006, 0.002, { seg: 1, res: 0.2 });
    faceR = 0.24917; faceY = row.h - 0.27084;
    cylinder(steel, 0, (baseH + 0.17333) / 2, 0, 0.03792, 0.17333 - baseH, { axis: 'y', seg: 12, bevel: 0.003, res: 1 });
    // Warm metal pendulum rod and its rounded, faceted weight retain the source centre and reach.
    const rodY = (0.3128 + 0.71636) / 2, rod = roundedBox(brass, 0.021665, rodY, 0.0655, 0.016, 0.40356, 0.0247, 0.007, { seg: 1, res: 1 });
    transform(rod, { rotZ: 9.6, about: [0.021665, rodY, 0.0655] });
    ellipsoid(brass, 0.04333, 0.31417, 0.065, 0.0685, 0.0705, 0.0685, 12, 6, true);
    // Four tiny brass case pins on the exposed wood corners.
    for (const sx of [-1, 1]) for (const sy of [0.21, 0.96]) {
      cylinder(brass, sx * 0.307, sy, 0.024, 0.008, 0.003, { axis: 'z', seg: 8, bevel: 0.001, res: 1 });
    }
  } else {
    faceR = 0.31417; faceY = row.h - faceR;
    const postBottom = 0.1625, postTop = 0.7367;
    roundedBox(steel, faceX, (postBottom + postTop) / 2, -0.0379, 0.047, postTop - postBottom, 0.0542, 0.003, { seg: 1, res: 0.3 });
    gearSet(M, variant, variant === 3 ? 0 : 0);
  }

  // Original ivory clock body, teal/green/blue outer ring, and the same twelve lesson positions.
  const backZ = -0.002705, bodyDepth = 0.08125;
  cylinder(ivory, faceX, faceY, backZ, faceR, bodyDepth, { axis: 'z', seg: 40, bevel: 0.003, res: 1 });
  // Explicit front/back enamel faces keep the ivory disc continuous behind the bezels and case panel.
  circleCap(ivory, faceX, faceY, 0.0385, faceR, 1, 48);
  circleCap(ivory, faceX, faceY, -0.04334, faceR, -1, 48);
  const ringOuter = variant === 2 ? 0.24765 : 0.31005;
  const ringInner = variant === 2 ? 0.225 : 0.284;
  annulus(trim, faceX, faceY, 0.039, ringOuter, ringInner, 48);

  const markRadius = variant === 2 ? 0.2093 : 0.264;
  const markZ = 0.04658;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    cylinder(tick, faceX + Math.sin(a) * markRadius, faceY + Math.cos(a) * markRadius, markZ, 0.01517, 0.0065, { axis: 'z', seg: 10, bevel: 0.0008, res: 1 });
  }
  const blueTip = variant === 2 ? [-0.10411, faceY + 0.05473] : [faceX - 0.13011, faceY + 0.06664];
  const redTip = variant === 2 ? [0.07776, faceY + 0.17029] : [faceX + 0.09596, faceY + 0.21383];
  clockHand(blue, faceX, faceY, blueTip[0], blueTip[1], 0.018, 0.013, 0.0585, 0.0715);
  clockHand(red, faceX, faceY, redTip[0], redTip[1], 0.018, 0.012, 0.07583, 0.08667);
  cylinder(brass, faceX, faceY, 0.07475, 0.02708, 0.04117, { axis: 'z', seg: 14, bevel: 0.004, res: 1 });

  const texture = await labelTexture([{ text: '톱니 시계', size: 42, color: '#172b32' }], {
    width: 300, height: 120, paper: '#f7edcf', border: '#bd8b45', radius: 12, out: [256, 112],
  });
  return { materials, textures: [texture], bake: { strength: 0.12 } };
}
