// Hot-air balloons and airliners. Their original vertex colours are retained on matching fabric, hull,
// wing, glass, frame and burner parts; the added details follow those existing colour assignments.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, drawing } from '../../style.mjs';

const M = { body: 0, ivory: 1, frame: 2, rubber: 3, glass: 4, bronze: 5, print: 6, signal: 7 };
const C = {
  ivory: [218, 206, 175],
  frame: [85, 104, 112],
  rubber: [30, 47, 58],
  glass: [131, 183, 196],
  bronze: [154, 115, 73],
};
const VARIANTS = {
  'v96-hotair-balloon-001-v1': { kind: 'balloon', color: [115, 152, 164], form: 0, seed: 1691 },
  'v96-hotair-balloon-003-v1': { kind: 'balloon', color: [175, 128, 147], form: 1, seed: 1693 },
  'v96-hotair-balloon-002-v1': { kind: 'balloon', color: [139, 157, 101], form: 2, seed: 1692 },
  'v96-jet-airliner-001-v1': { kind: 'airliner', color: [115, 152, 164], form: 0, seed: 1691 },
  'v96-jet-airliner-003-v1': { kind: 'airliner', color: [175, 128, 147], form: 1, seed: 1693 },
  'v96-jet-airliner-002-v1': { kind: 'airliner', color: [139, 157, 101], form: 2, seed: 1692 },
};
const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const TAU = Math.PI * 2;

function b(mat, x, y, z, w, h, d, r = 0.01, res = 0.24) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res, uv: 0.4 });
}
function slab(mat, x, y, z, w, h, d) {
  return box(mat, x, y, z, w, h, d, { uv: 0.4 });
}
function c(mat, x, y, z, radius, length, axis = 'y', options = {}) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg: 8, res: 0.45, ...options });
}
function link(mat, a, z, radius = 0.012, seg = 6) {
  const v = z.map((n, i) => n - a[i]), length = Math.hypot(...v);
  if (length < 1e-5) return null;
  return transform(c(mat, 0, 0, 0, radius, length, 'y', { seg, res: 0.5 }), {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + z[i]) / 2),
  });
}
function path(mat, points, radius = 0.01) {
  for (let i = 1; i < points.length; i++) link(mat, points[i - 1], points[i], radius);
}

function mesh(mat, positions, indices, uvs = null) {
  const normals = new Array(positions.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const ai = indices[i] * 3, bi = indices[i + 1] * 3, ci = indices[i + 2] * 3;
    const ax = positions[bi] - positions[ai], ay = positions[bi + 1] - positions[ai + 1], az = positions[bi + 2] - positions[ai + 2];
    const bx = positions[ci] - positions[ai], by = positions[ci + 1] - positions[ai + 1], bz = positions[ci + 2] - positions[ai + 2];
    const n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    for (const k of [ai, bi, ci]) for (let axis = 0; axis < 3; axis++) normals[k + axis] += n[axis];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    normals[i] /= length; normals[i + 1] /= length; normals[i + 2] /= length;
  }
  if (!uvs) {
    uvs = [];
    for (let i = 0; i < positions.length; i += 3) uvs.push(positions[i], positions[i + 2]);
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min, max } });
}

const LABELS = {
  balloon: [0, 0], basket: [1, 0], check: [0, 1], serial: [1, 1],
  airline: [0, 2], safety: [1, 2], cabin: [0, 3], flight: [1, 3],
};
async function labelAtlas() {
  const cells = [
    ['하늘 여행', '천천히 · 안전하게'], ['열기구', '승객 탑승'], ['안전 운항', '점검 완료'], ['KOR · 169', '기체 관리 번호'],
    ['EDU AIR', '어린이 항공'], ['안전 운항', '안전벨트를 매세요'], ['승객 출입구', '탑승 안내'], ['오늘도 맑음', '즐거운 비행'],
  ];
  const groups = cells.map(([title, subtitle], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 128;
    return `<g transform="translate(${x},${y})"><rect x="3" y="3" width="250" height="122" rx="14" fill="#daceaf" stroke="#556870" stroke-width="4"/><path d="M14 17v94" stroke="#556870" stroke-width="6" stroke-linecap="round"/><text x="137" y="60" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="30" font-weight="bold" fill="#1e2f3a">${title}</text><text x="137" y="94" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="17" fill="#1e2f3a">${subtitle}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#daceaf"/>${groups}</svg>`, 512, 512);
}
function stamp(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [cx, cy] = LABELS[key];
  p.uvs = p.uvs.map((n, i) => ((i % 2 ? cy * 128 + 2 + n * 124 : cx * 256 + 2 + n * 252) / 512));
  return p;
}

async function texturesAndMaterials(variant) {
  const neutral = [255, 255, 255];
  const textures = [
    await paintTexture(neutral, { size: 128, seed: variant.seed, chips: 1, under: neutral }),
    await paintTexture(neutral, { size: 128, seed: 1694, chips: 1, under: neutral }),
    await metalTexture(neutral, { size: 128, seed: 1695 }),
    await paintTexture(neutral, { size: 128, seed: 1696, chips: 1, under: neutral }),
    await labelAtlas(),
  ];
  const materials = [
    { name: 'Original variant pastel hull and envelope', texture: 0, color: rgba(variant.color) },
    { name: 'Original warm ivory fabric and wings', texture: 1, color: rgba(C.ivory) },
    { name: 'Original blue-grey fittings and frames', texture: 2, color: rgba(C.frame) },
    { name: 'Original dark rubber', texture: 3, color: rgba(C.rubber) },
    { name: 'Original pale blue windows', color: rgba(C.glass) },
    { name: 'Original warm burner metal', color: rgba(C.bronze) },
    { name: 'Korean vehicle labels', texture: 4 },
    { name: 'Warm signal lamps', color: rgba(P.butter) },
  ];
  return { materials, textures };
}

const BALLOON_PROFILE = [
  [0.00, 0.18], [0.045, 0.29], [0.12, 0.48], [0.24, 0.71], [0.40, 0.90],
  [0.59, 1.00], [0.73, 0.98], [0.85, 0.84], [0.94, 0.63], [0.985, 0.36], [1.00, 0.10],
];
const ENVELOPE_BASE = 1.28;

function balloonFabric(mat, row, sectors) {
  const rx = row.w / 2, rz = row.d / 2, height = row.h - ENVELOPE_BASE;
  const radialSteps = 4, rings = BALLOON_PROFILE.length;
  for (const sector of sectors) {
    const positions = [], normals = [], indices = [], uvs = [];
    for (let j = 0; j < rings; j++) {
      const [fy, radius] = BALLOON_PROFILE[j], prev = BALLOON_PROFILE[Math.max(0, j - 1)], next = BALLOON_PROFILE[Math.min(rings - 1, j + 1)];
      const slope = (next[1] - prev[1]) / Math.max(0.001, (next[0] - prev[0]) * height);
      for (let k = 0; k <= radialSteps; k++) {
        const a = (sector + k / radialSteps) * TAU / 12, co = Math.cos(a), si = Math.sin(a);
        positions.push(rx * radius * co, ENVELOPE_BASE + height * fy, rz * radius * si);
        let nx = co / rx, ny = -slope, nz = si / rz, nl = Math.hypot(nx, ny, nz) || 1;
        // A coarse radial normal reads as soft woven cloth while following the crown and skirt.
        uvs.push(k / radialSteps, fy);
        normals.push(nx / nl, ny / nl, nz / nl);
      }
    }
    for (let j = 0; j < rings - 1; j++) for (let k = 0; k < radialSteps; k++) {
      const a = j * (radialSteps + 1) + k, d = a + radialSteps + 1;
      indices.push(a, d, d + 1, a, d + 1, a + 1);
    }
    // Keep each gore's occlusion bounds local; a whole-envelope AABB darkens every neighbouring panel.
    meshWithNormals(mat, positions, normals, indices, uvs);
  }
}
function meshWithNormals(mat, positions, normals, indices, uvs) {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min, max } });
}

function balloonSeam(row, angle) {
  const rx = row.w / 2, rz = row.d / 2, h = row.h - ENVELOPE_BASE;
  const inset = 0.007;
  const points = BALLOON_PROFILE.map(([fy, r]) => [
    Math.sign(Math.cos(angle)) * Math.max(0, rx * r - inset) * Math.abs(Math.cos(angle)),
    Math.min(row.h - inset, ENVELOPE_BASE + h * fy),
    Math.sign(Math.sin(angle)) * Math.max(0, rz * r - inset) * Math.abs(Math.sin(angle)),
  ]);
  path(M.ivory, points, 0.006);
}
function basket(row, form) {
  const bw = 0.46, bd = 0.40;
  // Open wicker gondola, bound by a rounded rim and four dark runners at the floor.
  slab(M.frame, 0, 0.025, 0, bw + 0.06, 0.05, bd + 0.06);
  slab(M.body, 0, 0.095, 0, bw, 0.09, bd);
  slab(M.body, 0, 0.285, bd / 2 - 0.018, bw, 0.31, 0.036);
  slab(M.body, 0, 0.285, -bd / 2 + 0.018, bw, 0.31, 0.036);
  slab(M.body, bw / 2 - 0.018, 0.285, 0, 0.036, 0.31, bd - 0.07);
  slab(M.body, -bw / 2 + 0.018, 0.285, 0, 0.036, 0.31, bd - 0.07);
  slab(M.body, 0, 0.45, 0, bw + 0.06, 0.06, bd + 0.06);
  slab(M.frame, 0, 0.423, 0, bw - 0.08, 0.012, bd - 0.08);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const px = x * (bw / 2 - 0.028), pz = z * (bd / 2 - 0.028);
    slab(M.frame, px, 0.25, pz, 0.025, 0.34, 0.025);
    c(M.bronze, px, 0.42, pz, 0.018, 0.018, 'z', { seg: 6, res: 0.5 });
  }
  const slats = form === 0 ? 5 : form === 1 ? 7 : 6;
  for (let i = 0; i < slats; i++) {
    const x = -bw * 0.39 + i * (bw * 0.78 / Math.max(1, slats - 1));
    slab(M.body, x, 0.282, bd / 2 + 0.003, 0.014, 0.285, 0.010);
  }
  for (const y of [0.16, 0.21, 0.35, 0.40]) {
    slab(M.body, 0, y, bd / 2 + 0.004, bw - 0.015, 0.012, 0.010);
    slab(M.body, 0, y, -bd / 2 - 0.004, bw - 0.015, 0.012, 0.010);
  }
  // A pair of fuel bottles, valves, and flexible lines remain visible above the open basket.
  for (const x of [-0.12, 0.12]) {
    c(M.bronze, x, 0.535, -0.035, 0.042, 0.17, 'y', { seg: 8, bevel: 0.006, res: 0.15 });
    c(M.frame, x, 0.63, -0.035, 0.026, 0.026, 'y', { seg: 8 });
    c(M.bronze, x, 0.65, -0.035, 0.018, 0.05, 'y', { seg: 6 });
    path(M.bronze, [[x, 0.64, -0.035], [x, 0.71, 0.015], [x * 0.45, 0.90, 0.015]], 0.009);
  }
  // Front carrying label, a little latch, and two rope handles.
  stamp('basket', 0, 0.30, bd / 2 + 0.009, 0.19, 0.095);
  slab(M.frame, 0, 0.145, bd / 2 + 0.009, 0.10, 0.028, 0.012);
  c(M.bronze, 0, 0.145, bd / 2 + 0.018, 0.016, 0.012, 'z', { seg: 6 });
  for (const x of [-1, 1]) {
    link(M.frame, [x * 0.26, 0.35, 0], [x * 0.28, 0.43, 0], 0.012);
    link(M.frame, [x * 0.28, 0.43, -0.06], [x * 0.28, 0.43, 0.06], 0.012);
  }
  if (form === 1) {
    // Extra carrier shelf and a canvas supply roll for the equipment/transport variant.
    slab(M.frame, 0, 0.52, -0.255, 0.34, 0.035, 0.12);
    b(M.body, 0, 0.60, -0.26, 0.28, 0.12, 0.11, 0.018, 0.12);
    for (const x of [-0.12, 0.12]) link(M.frame, [x, 0.46, -0.22], [x, 0.66, -0.22], 0.012);
    c(M.ivory, 0, 0.69, -0.25, 0.052, 0.19, 'x', { seg: 8, bevel: 0.008, res: 0.15 });
    stamp('serial', 0, 0.60, -0.316, 0.18, 0.06, '-z');
  } else if (form === 2) {
    // Green reinforced frame variant keeps its taller corner rails and braced equipment rack.
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const px = x * 0.24, pz = z * 0.21;
      link(M.frame, [px, 0.46, pz], [px, 0.75, pz], 0.014);
    }
    link(M.frame, [-0.24, 0.72, 0.21], [0.24, 0.72, 0.21], 0.014);
    link(M.frame, [-0.24, 0.72, -0.21], [0.24, 0.72, -0.21], 0.014);
    stamp('check', 0, 0.62, bd / 2 + 0.01, 0.16, 0.07);
  }
}

function makeBalloon(row, variant) {
  const primary = [], cream = [];
  for (let i = 0; i < 12; i++) (i % 3 === 2 ? cream : primary).push(i);
  balloonFabric(M.body, row, primary);
  balloonFabric(M.ivory, row, cream);
  // Four fine sewn gore seams echo the ivory panels without changing the original colour layout.
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) balloonSeam(row, angle);
  c(M.body, 0, row.h - 0.035, 0, row.w * 0.052, 0.07, 'y', { seg: 12, bevel: 0.014, res: 0.08 });
  // Small fabric inspection patch and crown cap.
  b(M.ivory, 0, ENVELOPE_BASE + (row.h - ENVELOPE_BASE) * 0.53, row.d * 0.484, 0.18, 0.13, 0.018, 0.025, 0.08);
  stamp('check', 0, ENVELOPE_BASE + (row.h - ENVELOPE_BASE) * 0.53, row.d * 0.493, 0.14, 0.07);
  basket(row, variant.form);
  // Four suspension cables and a compact burner frame under the envelope.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const start = [sx * 0.20, 0.47, sz * 0.17];
    const end = [sx * row.w * 0.145, 1.43, sz * row.d * 0.145];
    link(M.frame, start, end, 0.012);
    c(M.frame, start[0], 0.47, start[2], 0.023, 0.028, 'y', { seg: 6 });
  }
  slab(M.frame, 0, 1.105, 0, 0.35, 0.035, 0.25);
  c(M.bronze, 0, 1.18, 0, 0.074, 0.13, 'y', { seg: 10, bevel: 0.012, res: 0.08 });
  c(M.signal, 0, 1.255, 0, 0.035, 0.09, 'y', { seg: 8, bevel: 0.012, res: 0.08 });
  c(M.ivory, 0, 1.31, 0, 0.105, 0.045, 'y', { seg: 12, bevel: 0.012, res: 0.08 });
  for (const x of [-0.13, 0.13]) link(M.frame, [x, 1.06, 0], [x * 0.75, 1.36, 0], 0.012);
  if (variant.form === 2) {
    // Additional paired stays and a tiny front-facing wind indicator on the reinforced basket.
    for (const sx of [-1, 1]) link(M.frame, [sx * 0.24, 0.48, 0], [sx * row.w * 0.22, 1.50, 0], 0.009);
    link(M.frame, [0, 1.45, 0], [0, 1.61, 0], 0.009);
    slab(M.body, 0, 1.61, 0, 0.13, 0.025, 0.055);
    stamp('safety', 0.15, 0.30, 0.22, 0.12, 0.06);
  }
  if (variant.form === 1) {
    // The transport variant's small rear tether reel and service tag.
    c(M.frame, 0.28, 0.62, -0.11, 0.07, 0.035, 'x', { seg: 10 });
    c(M.bronze, 0.305, 0.62, -0.11, 0.025, 0.045, 'x', { seg: 8 });
    path(M.frame, [[0.30, 0.62, -0.11], [0.34, 0.50, -0.16], [0.32, 0.34, -0.20]], 0.008);
  }
}

function bodyStations(row) {
  const d = row.d;
  return [
    [-0.500, 0.055, 0.065, 1.18], [-0.465, 0.125, 0.145, 1.15], [-0.375, 0.22, 0.245, 1.12],
    [-0.235, 0.33, 0.33, 1.075], [-0.045, 0.415, 0.385, 1.055], [0.15, 0.405, 0.36, 1.055],
    [0.30, 0.34, 0.30, 1.065], [0.415, 0.235, 0.215, 1.09], [0.475, 0.105, 0.105, 1.11], [0.500, 0.003, 0.003, 1.11],
  ].map(([z, rx, ry, cy]) => [z * d, rx, ry, cy]);
}
function loftHull(row) {
  const stations = bodyStations(row), around = 16, positions = [], indices = [], uvs = [];
  for (let j = 0; j < stations.length; j++) {
    const [z, rx, ry, cy] = stations[j];
    for (let i = 0; i <= around; i++) {
      const a = i * TAU / around, x = rx * Math.cos(a), y = cy + ry * Math.sin(a);
      positions.push(x, y, z); uvs.push(i / around, j / (stations.length - 1));
    }
  }
  for (let j = 0; j < stations.length - 1; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, d = a + around + 1;
    // z advances toward the nose; this winding faces away from the centre of the loft.
    indices.push(a, a + 1, d + 1, a, d + 1, d);
  }
  mesh(M.body, positions, indices, uvs);
  return stations;
}
function hullRadius(stations, z) {
  for (let i = 0; i < stations.length - 1; i++) {
    if (z >= stations[i][0] && z <= stations[i + 1][0]) {
      const t = (z - stations[i][0]) / (stations[i + 1][0] - stations[i][0]);
      return [1, 2, 3].map((k) => stations[i][k] + (stations[i + 1][k] - stations[i][k]) * t);
    }
  }
  return stations[z < 0 ? 0 : stations.length - 1].slice(1);
}

function wingMesh(row, { halfSpan, rootLead, rootTrail, tipLead, tipTrail, y, thick = 0.085 }) {
  const span = halfSpan, stationT = [-1, -0.84, -0.58, -0.28, 0, 0.28, 0.58, 0.84, 1];
  const chordT = [0, 0.10, 0.30, 0.58, 0.84, 1], positions = [], indices = [], uvs = [];
  const chordAt = (a, t) => {
    const lead = rootLead + (tipLead - rootLead) * a, trail = rootTrail + (tipTrail - rootTrail) * a;
    return lead + (trail - lead) * t;
  };
  const thickness = (a) => thick * (1 - 0.64 * a) + 0.012;
  for (let si = 0; si < stationT.length; si++) {
    const st = stationT[si], a = Math.abs(st);
    for (let ci = 0; ci < chordT.length; ci++) {
      const u = chordT[ci], z = chordAt(a, u), profile = Math.max(0.18, Math.sin(Math.PI * u) ** 0.55), t = thickness(a) * profile;
      positions.push(st * span, y + t, z, st * span, y - t, z);
      uvs.push(si / (stationT.length - 1), u, si / (stationT.length - 1), u);
    }
  }
  const ix = (s, u, side) => (s * chordT.length + u) * 2 + side;
  for (let s = 0; s < stationT.length - 1; s++) for (let u = 0; u < chordT.length - 1; u++) {
    const a = ix(s, u, 0), b0 = ix(s + 1, u, 0), c0 = ix(s + 1, u + 1, 0), d0 = ix(s, u + 1, 0);
    indices.push(a, b0, c0, a, c0, d0);
    const ab = ix(s, u, 1), bb = ix(s + 1, u, 1), cb = ix(s + 1, u + 1, 1), db = ix(s, u + 1, 1);
    indices.push(ab, cb, bb, ab, db, cb);
  }
  // Close the narrow leading and trailing edges and the two wing tips.
  for (let s = 0; s < stationT.length - 1; s++) for (const u of [0, chordT.length - 1]) {
    const a = ix(s, u, 0), b0 = ix(s + 1, u, 0), c0 = ix(s + 1, u, 1), d0 = ix(s, u, 1);
    indices.push(a, b0, c0, a, c0, d0);
  }
  for (const s of [0, stationT.length - 1]) for (let u = 0; u < chordT.length - 1; u++) {
    const a = ix(s, u, 0), b0 = ix(s, u + 1, 0), c0 = ix(s, u + 1, 1), d0 = ix(s, u, 1);
    indices.push(a, b0, c0, a, c0, d0);
  }
  mesh(M.ivory, positions, indices, uvs);
}

function verticalFin(row) {
  const d = row.d, x = 0.075;
  const section = [[-0.485 * d, 1.18], [-0.235 * d, 1.18], [-0.345 * d, row.h], [-0.438 * d, row.h - 0.035]];
  const positions = [], indices = [];
  for (const xx of [-x, x]) for (const [z, y] of section) positions.push(xx, y, z);
  // Both side faces and the four edges are independently shaded for a clean filled fin.
  indices.push(0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    indices.push(i, j, j + 4, i, j + 4, i + 4);
  }
  mesh(M.body, positions, indices);
  // Ivory rudder trim and a small registration tab sit on the trailing edge.
  link(M.ivory, [x + 0.004, 1.27, -0.25 * d], [x + 0.004, row.h - 0.15, -0.37 * d], 0.008);
}

function canopy(row, stations) {
  const z0 = 0.15 * row.d, z1 = 0.39 * row.d, zValues = [z0, z0 + (z1 - z0) * 0.18, z0 + (z1 - z0) * 0.50, z0 + (z1 - z0) * 0.82, z1];
  const across = [-0.72, -0.36, 0, 0.36, 0.72], positions = [], indices = [], uvs = [];
  for (let j = 0; j < zValues.length; j++) {
    const z = zValues[j], [rx, ry, cy] = hullRadius(stations, z);
    for (let i = 0; i < across.length; i++) {
      const x = across[i] * rx, y = cy + ry * Math.sqrt(Math.max(0.05, 1 - across[i] * across[i])) + 0.006;
      positions.push(x, y, z); uvs.push(i / (across.length - 1), j / (zValues.length - 1));
    }
  }
  for (let j = 0; j < zValues.length - 1; j++) for (let i = 0; i < across.length - 1; i++) {
    const a = j * across.length + i, d = a + across.length;
    indices.push(a, d, d + 1, a, d + 1, a + 1);
  }
  mesh(M.glass, positions, indices, uvs);
}

function engine(row, x, z, length, radius) {
  const y = 0.73;
  c(M.frame, x, y, z, radius, length, 'z', { seg: 12, bevel: 0.025, res: 0.3 });
  // Dark intake, bright rolled lip, spinner and six short turbine vanes.
  const face = z + length / 2 + 0.018;
  c(M.rubber, x, y, face, radius * 0.84, 0.025, 'z', { seg: 12, res: 0.3 });
  c(M.frame, x, y, face + 0.018, radius * 0.30, 0.035, 'z', { seg: 10, bevel: 0.006 });
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6, r0 = radius * 0.34, r1 = radius * 0.76;
    link(M.ivory, [x + Math.cos(a) * r0, y + Math.sin(a) * r0, face + 0.02], [x + Math.cos(a) * r1, y + Math.sin(a) * r1, face + 0.02], 0.006, 5);
  }
  slab(M.ivory, x, 0.94, z - 0.05, 0.15, 0.24, 0.25);
  c(M.rubber, x, y, z - length / 2 - 0.006, radius * 0.80, 0.025, 'z', { seg: 10 });
}

function wheel(x, z, y, radius, width) {
  c(M.rubber, x, y, z, radius, width, 'x', { seg: 12, bevel: 0.014, res: 0.12 });
  for (const side of [-1, 1]) {
    const at = x + side * (width / 2 + 0.008);
    c(M.frame, at, y, z, radius * 0.54, 0.018, 'x', { seg: 10, bevel: 0.004 });
    c(M.ivory, at + side * 0.011, y, z, radius * 0.19, 0.012, 'x', { seg: 8 });
  }
}
function landingGear(row, form) {
  for (const sx of [-1, 1]) {
    const x = sx * 0.69, z = -0.16;
    path(M.frame, [[sx * 0.48, 0.80, 0.02], [sx * 0.50, 0.52, -0.02], [x, 0.25, z]], 0.022);
    path(M.frame, [[sx * 0.46, 0.68, -0.05], [sx * 0.66, 0.39, z]], 0.014);
    wheel(x, z, 0.135, 0.135, 0.095);
  }
  path(M.frame, [[0, 0.73, 1.72], [0, 0.46, 1.93], [0, 0.235, 1.98]], 0.022);
  wheel(0, 1.98, 0.115, 0.105, 0.09);
  for (const z of [-0.18, 1.98]) {
    slab(M.ivory, 0, 0.26, z, 0.20, 0.035, 0.055);
    c(M.bronze, 0, 0.275, z + 0.035, 0.018, 0.015, 'z', { seg: 6 });
  }
  if (form === 2) {
    // Two slim struts reinforce the longer green wing without changing the ivory wing surface.
    for (const sx of [-1, 1]) path(M.frame, [[sx * 0.50, 0.91, 0.02], [sx * 1.98, 1.00, 0.05]], 0.012);
  }
}

function cabinDetails(row, stations, variant) {
  canopy(row, stations);
  const windowZ = [-1.38, -1.08, -0.78, -0.48, -0.18, 0.12, 0.42, 0.72, 1.02];
  for (const sign of [-1, 1]) for (const z of windowZ) {
    const [rx, ry, cy] = hullRadius(stations, z), y = cy + 0.075;
    b(M.glass, sign * (rx + 0.006), y, z, 0.018, 0.071, 0.094, 0.012, 0.08);
  }
  // Passenger doors, service hatches, and compact Korean airline placards on both sides.
  for (const sign of [-1, 1]) {
    const [rx, ry, cy] = hullRadius(stations, -1.62);
    b(M.ivory, sign * (rx + 0.004), cy - 0.04, -1.62, 0.014, 0.30, 0.18, 0.025, 0.12);
    slab(M.frame, sign * (rx + 0.013), cy - 0.10, -1.62, 0.016, 0.025, 0.10);
    const [rx2, , cy2] = hullRadius(stations, 0.48);
    stamp('airline', sign * (rx2 + 0.009), cy2 - 0.03, 0.48, 0.43, 0.11, sign > 0 ? '+x' : '-x');
    const [rx3, , cy3] = hullRadius(stations, -0.52);
    stamp('safety', sign * (rx3 + 0.009), cy3 - 0.01, -0.52, 0.30, 0.09, sign > 0 ? '+x' : '-x');
  }
  // Small top antenna and paired, cream navigation lamp covers.
  link(M.frame, [0, 1.40, -0.95], [0, 1.62, -0.98], 0.009);
  slab(M.signal, -0.12, 1.06, 0.24, 0.055, 0.025, 0.09);
  slab(M.signal, 0.12, 1.06, 0.24, 0.055, 0.025, 0.09);
  if (variant.form === 1) {
    // Four-engine equipment/transport layout gets a second service hatch and cargo ID.
    const [rx, , cy] = hullRadius(stations, -2.0);
    stamp('serial', rx + 0.009, cy - 0.02, -2.0, 0.25, 0.08, '+x');
  }
}

function makeAirliner(row, variant) {
  const stations = loftHull(row), d = row.d;
  wingMesh(row, { halfSpan: row.w / 2, rootLead: 0.44 * d, rootTrail: 0.12 * d, tipLead: -0.02 * d, tipTrail: -0.10 * d, y: 1.02, thick: 0.082 });
  wingMesh(row, { halfSpan: Math.min(row.w * 0.18, 1.38), rootLead: -0.34 * d, rootTrail: -0.43 * d, tipLead: -0.42 * d, tipTrail: -0.49 * d, y: 1.16, thick: 0.048 });
  verticalFin(row);
  if (variant.form === 1) {
    // Second pair of matching engine pods belongs to the transport equipment variant.
    for (const sx of [-1, 1]) for (const x of [1.05, 2.12]) engine(row, sx * x, 0.56, 0.76, x > 2 ? 0.155 : 0.17);
  } else {
    for (const sx of [-1, 1]) engine(row, sx * 1.42, 0.56, 0.92, 0.19);
  }
  landingGear(row, variant.form);
  cabinDetails(row, stations, variant);
  // Airbrake/flap divisions and visible hinge caps stay the same warm ivory as the original wings.
  for (const sx of [-1, 1]) {
    const x = sx * row.w * 0.31;
    slab(M.ivory, x, 1.125, 0.18, 0.42, 0.007, 0.34);
    for (const dx of [-0.12, 0.12]) c(M.frame, x + dx, 1.134, 0.14, 0.012, 0.012, 'y', { seg: 6 });
  }
  if (variant.form === 2) {
    // The original green model has compact green wingtip fences; retain them at the same outer tips.
    for (const sx of [-1, 1]) {
      b(M.body, sx * (row.w / 2 - 0.022), 1.15, -0.055 * d, 0.044, 0.20, 0.12, 0.014, 0.08);
      c(M.signal, sx * (row.w / 2 - 0.022), 1.28, -0.055 * d, 0.025, 0.025, 'x', { seg: 6 });
    }
  }
  if (variant.form === 1) {
    // Soft ivory cargo door panels and extra tiedown points for the four-engine transport plane.
    for (const sign of [-1, 1]) {
      const [rx, , cy] = hullRadius(stations, -0.98);
      b(M.ivory, sign * (rx + 0.004), cy - 0.015, -0.98, 0.014, 0.26, 0.40, 0.018, 0.12);
      for (const z of [-1.15, -0.82]) c(M.frame, sign * (rx + 0.014), cy - 0.02, z, 0.015, 0.012, 'x', { seg: 6 });
    }
  }
}

export default async function make(row) {
  const variant = VARIANTS[row.short];
  if (!variant) throw new Error(`Not part of bundle prp169: ${row.short}`);
  const firstPart = allParts().length;
  if (variant.kind === 'balloon') makeBalloon(row, variant);
  else {
    makeAirliner(row, variant);
    // The source airliners place the cockpit at -z and the tail at +z. Rotate every
    // generated part together so windows, engines, wing sweep, gear, and labels follow.
    for (const part of allParts().slice(firstPart)) transform(part, { rotY: 180 });
  }
  const built = await texturesAndMaterials(variant);
  return variant.kind === 'balloon' ? { ...built, bake: { strength: 0.28 } } : built;
}
