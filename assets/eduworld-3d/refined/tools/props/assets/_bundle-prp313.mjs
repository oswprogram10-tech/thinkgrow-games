// Tectonic-plate teaching models.  The colored slabs, central boundaries, arrows and
// mountain stay in the same places and use the colors sampled from each source GLB.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const C = {
  ivory: [1, 0.939, 0.738, 1],
  dark: [0.034, 0.07, 0.125, 1],
  red: [0.799, 0.153, 0.117, 1],
  brown: [0.407, 0.216, 0.107, 1],
  blue: [0.089, 0.347, 0.631, 1],
  green: [0.13, 0.356, 0.198, 1],
  orange: [0.831, 0.376, 0.138, 1],
  yellow: [0.896, 0.584, 0.109, 1],
  tan: [0.791, 0.624, 0.296, 1],
  cyan: [0.165, 0.604, 0.624, 1],
};

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

function tri(material, a, b, c, outward, P, N, U, I) {
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const sub = (u, v) => u.map((n, i) => n - v[i]);
  const dot = (u, v) => u.reduce((s, n, i) => s + n * v[i], 0);
  if (dot(cross(sub(b, a), sub(c, a)), outward) < 0) [b, c] = [c, b];
  const start = P.length / 3, n = outward.map((v) => v / (Math.hypot(...outward) || 1));
  for (const p of [a, b, c]) { P.push(...p); N.push(...n); U.push(p[0], p[2]); }
  I.push(start, start + 1, start + 2);
}

function addTrianglePart(material, faces) {
  const P = [], N = [], U = [], I = [];
  for (const [a, b, c, normal] of faces) tri(material, a, b, c, normal, P, N, U, I);
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part);
  return part;
}

function pyramid(material, cx, baseY, cz, w, d, topY) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const p = [[x0, baseY, z0], [x1, baseY, z0], [x1, baseY, z1], [x0, baseY, z1]], tip = [cx, topY, cz];
  const center = [cx, (baseY + topY) / 2, cz], faces = [];
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[(i + 1) % 4], mid = [(a[0] + b[0] + tip[0]) / 3, (a[1] + b[1] + tip[1]) / 3, (a[2] + b[2] + tip[2]) / 3];
    const u = b.map((v, k) => v - a[k]), v = tip.map((n, k) => n - a[k]);
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const outward = mid.map((n, k) => n - center[k]);
    faces.push([a, b, tip, outward.map((n, k) => n + normal[k] * 0.001)]);
  }
  faces.push([p[0], p[3], p[2], [0, -1, 0]], [p[0], p[2], p[1], [0, -1, 0]]);
  return addTrianglePart(material, faces);
}

function rotateXZ(x, z, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x * c + z * s, -x * s + z * c];
}

function arrow(material, cx, surfaceY, cz, length, width, angle, headLength, headWidth, topY) {
  const headBase = length / 2 - headLength;
  const shaftLength = length - headLength * 0.62;
  const shaftCenter = -headLength * 0.31;
  const [sx, sz] = rotateXZ(shaftCenter, 0, angle);
  const shaft = roundedBox(material, cx + sx, surfaceY + 0.019, cz + sz, shaftLength, 0.018, width, 0.006, { seg: 1, res: 1 });
  transform(shaft, { rotY: -angle * 180 / Math.PI, about: [cx + sx, surfaceY + 0.019, cz + sz] });
  const local = [[length / 2, 0], [headBase, headWidth / 2], [headBase, -headWidth / 2]];
  const at = ([x, z], y) => { const [rx, rz] = rotateXZ(x, z, angle); return [cx + rx, y, cz + rz]; };
  const bottom = surfaceY + 0.005;
  const top = [at(local[0], topY), at(local[1], topY), at(local[2], topY)];
  const low = [at(local[0], bottom), at(local[1], bottom), at(local[2], bottom)];
  const center = [cx, (topY + bottom) / 2, cz];
  const faces = [
    [top[0], top[1], top[2], [0, 1, 0]], [low[0], low[2], low[1], [0, -1, 0]],
  ];
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3, a = low[i], b = low[j], c = top[j], d = top[i];
    const mid = [0, 1, 2].map((k) => (a[k] + b[k] + c[k] + d[k]) / 4);
    faces.push([a, b, c, mid.map((v, k) => v - center[k])], [a, c, d, mid.map((v, k) => v - center[k])]);
  }
  addTrianglePart(material, faces);
}

function base(materialRail, materialIvory, materialDark, w, d, labelMat) {
  const o = { seg: 2, res: 0.32 };
  // Four sturdy feet and substantial posts, keeping the original dark metal footprint.
  for (const x of [-0.622, 0.622]) for (const z of [-0.355, 0.355]) {
    roundedBox(materialDark, x, 0.028, z, 0.08, 0.056, 0.08, 0.009, { seg: 1, res: 1 });
    roundedBox(materialDark, x, 0.155, z, 0.032, 0.202, 0.032, 0.006, { seg: 1, res: 1 });
    roundedBox(materialDark, x, 0.251, z, 0.045, 0.012, 0.045, 0.004, { seg: 1, res: 1 });
  }
  // Original colored apron/rim and warm ivory work surface.
  roundedBox(materialRail, 0, 0.292, 0, w, 0.076, d, 0.01, o);
  roundedBox(materialIvory, 0, 0.337, 0, w - 0.03, 0.014, d - 0.029, 0.006, o);
  // Small dark fasteners sit flush at the four corners of the top rim.
  for (const x of [-0.65, 0.65]) for (const z of [-0.398, 0.398]) {
    cylinder(materialDark, x, 0.345, z, 0.007, 0.004, { axis: 'y', seg: 8, res: 1 });
  }
  // A mounted Korean classroom label, on the front-facing apron.
  roundedBox(materialIvory, 0, 0.292, d / 2 - 0.0045, 0.29, 0.049, 0.009, 0.006, { seg: 1, res: 1 });
  decal(labelMat, 0, 0.292, d / 2 + 0.0002, 0.268, 0.041, '+z');
  for (const x of [-0.126, 0.126]) cylinder(materialDark, x, 0.292, d / 2 - 0.0015, 0.0055, 0.003, { axis: 'z', seg: 8, res: 1 });
}

function faceBolts(material, xEdges, yLevels, zFront) {
  for (const x of xEdges) for (const y of yLevels) {
    cylinder(material, x, y, zFront + 0.001, 0.007, 0.002, { axis: 'z', seg: 8, res: 1 });
  }
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const id = row.short.slice(-3);
  const railColor = id === '001' ? C.cyan : id === '002' ? [0.216, 0.474, 0.314, 1] : [0.089, 0.347, 0.631, 1];
  const MAT = { rail: 0, ivory: 1, dark: 2, brown: 3, red: 4, green: 5, cyan: 6, orange: 7, yellow: 8, tan: 9, blue: 10, mountain: 11, label: 12 };
  const materials = [
    { name: 'Original colored table rim', color: railColor },
    { name: 'Original warm ivory', color: C.ivory },
    { name: 'Original dark metal', color: C.dark },
    { name: 'Original brown plate faces', color: C.brown },
    { name: 'Original red movement arrows', color: C.red },
    { name: 'Original green plate', color: [0.216, 0.474, 0.314, 1] },
    { name: 'Original cyan plate', color: C.cyan },
    { name: 'Original orange boundary', color: C.orange },
    { name: 'Original yellow boundary', color: C.yellow },
    { name: 'Original tan plate', color: C.tan },
    { name: 'Original blue ridge', color: C.blue },
    { name: 'Original green mountain', color: C.green },
    { name: 'Korean identification label', texture: 0 },
  ];
  const label = await labelTexture([
    { text: '판 구조 모형', size: 36, color: '#493a2d' },
    { text: '움직임 관찰', size: 25, color: '#a35140' },
  ], { paper: '#fff3c4', border: '#c86b56', width: 360, height: 120, out: [256, 96] });
  base(MAT.rail, MAT.ivory, MAT.dark, W, D, MAT.label);

  if (id === '001') {
    // Two offset-colour crust blocks, the original diagonal blue boundary feature,
    // the single green faceted mountain and the long rightward red arrow.
    const plateW = 0.583, plateD = 0.537, bottom = 0.35, top = 0.618, centerZ = -0.0175;
    roundedBox(MAT.tan, -0.3265, (bottom + top) / 2, centerZ, plateW, top - bottom, plateD, 0.009, { seg: 2, res: 0.16 });
    roundedBox(MAT.brown, 0.3265, (bottom + top) / 2, centerZ, plateW, top - bottom, plateD, 0.009, { seg: 2, res: 0.16 });
    faceBolts(MAT.dark, [-0.58, -0.073, 0.073, 0.58], [0.382, 0.586], 0.251);
    const ridge = roundedBox(MAT.blue, 0.1635, 0.452, 0.268, 0.60, 0.022, 0.076, 0.008, { seg: 1, res: 1 });
    transform(ridge, { rotZ: -20, about: [0.1635, 0.452, 0.268] });
    pyramid(MAT.mountain, 0.21, 0.613, -0.0435, 0.342, 0.333, H);
    arrow(MAT.red, 0, 0.618, 0.14, 1.05, 0.026, 0, 0.16, 0.078, 0.675);
  } else if (id === '002') {
    // Matching brown blocks with cyan caps, a visible orange spreading boundary,
    // and the opposed pair of arrows from the source lesson diagram.
    const centers = [-0.3035, 0.3035], bottom = 0.344, top = 0.5775, plateW = 0.60, plateD = 0.584;
    for (const x of centers) {
      roundedBox(MAT.brown, x, (bottom + top) / 2, 0, plateW, top - bottom, plateD, 0.009, { seg: 2, res: 0.16 });
      roundedBox(MAT.cyan, x, (top + 0.6) / 2, 0, plateW, 0.6 - top, plateD, 0.005, { seg: 1, res: 0.2 });
    }
    roundedBox(MAT.orange, 0, 0.42, 0, 0.104, 0.152, 0.584, 0.006, { seg: 1, res: 0.2 });
    faceBolts(MAT.dark, [-0.57, -0.04, 0.04, 0.57], [0.38, 0.54], 0.292);
    arrow(MAT.red, -0.3035, 0.6, 0.1635, 0.405, 0.025, Math.PI, 0.105, 0.071, H);
    arrow(MAT.red, 0.3035, 0.6, 0.1635, 0.405, 0.025, 0, 0.105, 0.071, H);
  } else {
    // Diagonally staggered brown crust bodies with their own green and cyan caps;
    // the narrow yellow boundary and the original opposing diagonal arrows remain.
    const bottom = 0.344, top = 0.5542, w = 0.572, d = 0.56;
    roundedBox(MAT.brown, -0.315, (bottom + top) / 2, -0.07, w, top - bottom, d, 0.009, { seg: 2, res: 0.16 });
    roundedBox(MAT.brown, 0.315, (bottom + top) / 2, 0.07, w, top - bottom, d, 0.009, { seg: 2, res: 0.16 });
    roundedBox(MAT.green, -0.315, (top + 0.5772) / 2, -0.07, w, 0.5772 - top, d, 0.005, { seg: 1, res: 0.2 });
    roundedBox(MAT.cyan, 0.315, (top + 0.5772) / 2, 0.07, w, 0.5772 - top, d, 0.005, { seg: 1, res: 0.2 });
    roundedBox(MAT.yellow, -0.017, 0.572, 0, 0.018, 0.018, 0.654, 0.004, { seg: 1, res: 1 });
    faceBolts(MAT.dark, [-0.56, -0.07, 0.07, 0.56], [0.378, 0.521], 0.35);
    const angle = Math.atan2(0.46, 0.887);
    arrow(MAT.red, -0.14, 0.5772, -0.075, 0.38, 0.023, angle + Math.PI, 0.095, 0.068, H);
    arrow(MAT.red, 0.14, 0.5772, 0.075, 0.38, 0.023, angle, 0.095, 0.068, H);
  }

  return { materials, textures: [label], bake: { strength: 0.12 } };
}
