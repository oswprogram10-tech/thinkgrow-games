// Construction vehicles: six source-matched concrete mixers and wheel loaders.
// Source colours were read from each original GLB's COLOR_0 values, separately per short id.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const SRC = {
  'v96-concrete-mixer-001-v1': { paint: [0.4507857859134674, 0.5972017645835876, 0.6444796919822693], kind: 'mixer', detail: 1 },
  'v96-concrete-mixer-003-v1': { paint: [0.68668532371521, 0.5028864741325378, 0.577580451965332], kind: 'mixer', detail: 3 },
  'v96-concrete-mixer-002-v1': { paint: [0.5457244515419006, 0.6172065734863281, 0.3967552185058594], kind: 'mixer', detail: 2 },
  'v96-wheel-loader-001-v1': { paint: [0.4507857859134674, 0.5972017645835876, 0.6444796919822693], kind: 'loader', detail: 1 },
  'v96-wheel-loader-003-v1': { paint: [0.68668532371521, 0.5028864741325378, 0.577580451965332], kind: 'loader', detail: 3 },
  'v96-wheel-loader-002-v1': { paint: [0.5457244515419006, 0.6172065734863281, 0.3967552185058594], kind: 'loader', detail: 2 },
};
const M = { body: 0, frame: 1, steel: 2, tyre: 3, ivory: 4, glass: 5, dark: 6, lamp: 7, red: 8, amber: 9, print: 10 };
const C = {
  frame: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746], steel: [0.3324515223503113, 0.40724021196365356, 0.43965718150138855],
  tyre: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652], ivory: [0.8549926280975342, 0.8069522380828857, 0.68668532371521],
  glass: [0.5583403706550598, 0.7758222222328186, 0.8227857351303101], dark: [0.03433980792760849, 0.07036009430885315, 0.12477181851863861],
  lamp: [0.9046611785888672, 0.8631572127342224, 0.7605245113372803], red: [0.6583748459815979, 0.34670406579971313, 0.31854677200317383], amber: [1, 0.8713670969009399, 0.5457244515419006],
};
const rgb = c => [...c, 1];
const soft = (m, x, y, z, w, h, d, r = 0.012) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20, uv: 0.6 });
const plain = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const bolt = (m, x, y, z, axis = 'z', radius = 0.012, depth = 0.012, seg = 8) => cylinder(m, x, y, z, radius, depth, { axis, seg, res: 20 });

function vector(a, b) { return b.map((v, i) => v - a[i]); }
function unit(a) { const n = Math.hypot(...a) || 1; return a.map(v => v / n); }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function bounds(p) {
  p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  allParts().push(p); return p;
}

// A low-poly rectangular hydraulic/lift arm from endpoint to endpoint.
function beam(material, a, b, width, depth = width) {
  const d = unit(vector(a, b)), ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = unit(cross(d, ref)), v = cross(d, u), P = [], N = [], U = [], I = [];
  const mid = a.map((x, i) => (x + b[i]) / 2), half = Math.hypot(...vector(a, b)) / 2;
  const corners = [];
  for (const t of [-1, 1]) for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    corners.push(mid.map((x, k) => x + d[k] * half * t + u[k] * width * su / 2 + v[k] * depth * sv / 2));
  }
  const faces = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  for (const face of faces) {
    let pts = face.map(i => corners[i]);
    let n = unit(cross(vector(pts[0], pts[1]), vector(pts[0], pts[2])));
    const fc = pts.reduce((s, p) => s.map((x, k) => x + p[k] / 4), [0, 0, 0]);
    if (n.reduce((s, x, k) => s + x * (fc[k] - mid[k]), 0) < 0) { pts = [pts[0], pts[3], pts[2], pts[1]]; n = n.map(x => -x); }
    const base = P.length / 3;
    pts.forEach((p, i) => { P.push(...p); N.push(...n); U.push(i === 1 || i === 2 ? 1 : 0, i >= 2 ? 1 : 0); });
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return bounds({ material, positions: P, normals: N, uvs: U, indices: I });
}

function rod(material, a, b, radius, seg = 6) {
  const d = unit(vector(a, b)), mid = a.map((x, i) => (x + b[i]) / 2), length = Math.hypot(...vector(a, b));
  const p = cylinder(material, ...mid, radius, length, { axis: 'y', seg, bevel: Math.min(radius * 0.18, length * 0.02), res: 20 });
  const rotX = Math.asin(Math.max(-1, Math.min(1, d[2]))) * 180 / Math.PI;
  const rotZ = Math.atan2(-d[0], d[1]) * 180 / Math.PI;
  transform(p, { rotX, rotZ, about: mid });
  return p;
}

function wheelFace(material, side, x, y, z, radius, seg = 12) {
  const P = [x, y, z], N = [side, 0, 0], U = [0.5, 0.5], I = [];
  for (let i = 0; i < seg; i++) {
    const a = i * Math.PI * 2 / seg, dy = Math.sin(a), dz = Math.cos(a);
    P.push(x, y + dy * radius, z + dz * radius); N.push(side, 0, 0); U.push(0.5 + dy * 0.5, 0.5 + dz * 0.5);
    I.push(0, side > 0 ? ((i + 1) % seg) + 1 : i + 1, side > 0 ? i + 1 : ((i + 1) % seg) + 1);
  }
  const p = { material, positions: P, normals: N, uvs: U, indices: I, decal: true };
  p.box = { min: [x - 0.001, y - radius, z - radius], max: [x + 0.001, y + radius, z + radius] };
  allParts().push(p); return p;
}

function wheel(row, z, y, r, isMixer) {
  const width = isMixer ? 0.13 : 0.19, x = isMixer ? 0.60 : 0.59;
  cylinder(M.frame, 0, y, z, 0.042, row.w * 0.84, { axis: 'x', seg: 6, res: 20 });
  for (const s of [-1, 1]) {
    cylinder(M.tyre, s * x, y, z, r, width, { axis: 'x', seg: 6, bevel: 0.016, res: 20 });
    const hubX = s * Math.min(x + width / 2 + 0.01, row.w / 2 - 0.022);
    cylinder(M.steel, hubX, y, z, r * 0.46, 0.014, { axis: 'x', seg: 6, res: 20 });
    wheelFace(M.ivory, s, hubX + s * 0.008, y, z, r * 0.28, 10);
    // Small outer axle cap lands exactly on the source's full-width envelope.
    cylinder(M.steel, s * (row.w / 2 - 0.007), y, z, 0.022, 0.014, { axis: 'x', seg: 6, res: 20 });
  }
}

function axisDrum(material, a, b, profile, seg = 20) {
  const axis = unit(vector(a, b)), ref = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = unit(cross(axis, ref)), v = cross(axis, u), P = [], N = [], U = [], I = [];
  profile.forEach(([t, radius], ring) => {
    const center = a.map((x, k) => x + (b[k] - x) * t), before = profile[Math.max(0, ring - 1)], after = profile[Math.min(profile.length - 1, ring + 1)];
    const slope = (after[1] - before[1]) / Math.max(0.001, after[0] - before[0]);
    for (let i = 0; i <= seg; i++) {
      const angle = i * Math.PI * 2 / seg, radial = u.map((x, k) => x * Math.cos(angle) + v[k] * Math.sin(angle));
      P.push(...center.map((x, k) => x + radial[k] * radius));
      N.push(...unit(radial.map((x, k) => x - axis[k] * slope)));
      U.push(i / seg, t);
    }
  });
  const ringSize = seg + 1;
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * ringSize + i, n = k + ringSize;
    I.push(k, k + 1, n + 1, k, n + 1, n);
  }
  // Flat end caps keep the concrete drum sealed without adding a separate panel.
  for (const end of [0, profile.length - 1]) {
    const center = a.map((x, k) => x + (b[k] - x) * profile[end][0]), base = P.length / 3, radius = profile[end][1], sign = end ? 1 : -1;
    P.push(...center); N.push(...axis.map(x => x * sign)); U.push(0.5, 0.5);
    const start = end * ringSize;
    for (let i = 0; i < seg; i++) I.push(base, start + i + (end ? 1 : 0), start + i + (end ? 0 : 1));
  }
  return bounds({ material, positions: P, normals: N, uvs: U, indices: I });
}

function hoop(material, center, axis, radius, thickness = 0.014, seg = 24, tubeSeg = 5) {
  const d = unit(axis), ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = unit(cross(d, ref)), v = cross(d, u);
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= tubeSeg; j++) {
    const a = i * 2 * Math.PI / seg, b = j * 2 * Math.PI / tubeSeg;
    const radial = u.map((x, k) => x * Math.cos(a) + v[k] * Math.sin(a));
    const normal = unit(radial.map((x, k) => x * Math.cos(b) + d[k] * Math.sin(b)));
    P.push(...center.map((x, k) => x + radial[k] * (radius + thickness * Math.cos(b)) + d[k] * thickness * Math.sin(b)));
    N.push(...normal); U.push(i / seg, j / tubeSeg);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < tubeSeg; j++) {
    const k = i * (tubeSeg + 1) + j, n = k + tubeSeg + 1;
    I.push(k, n, n + 1, k, n + 1, k + 1);
  }
  return bounds({ material, positions: P, normals: N, uvs: U, indices: I });
}

const ATLAS = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f6f0df"/>` +
  [['콘크리트 믹서','안전 운전'],['휠로더','작업 전 점검'],['점검 완료','천천히 이동'],['건설 장비','안전 제일']].map((pair, i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 128, bg = ['#dcebf0','#f3e4cc','#e6eddc','#e5e3ef'][i];
    return `<g transform="translate(${x} ${y})"><rect x="5" y="5" width="246" height="118" rx="14" fill="${bg}" stroke="#687b80" stroke-width="5"/><path d="M18 96H238" stroke="#9aaba7" stroke-width="3"/><text x="128" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" font-weight="bold" fill="#304852">${pair[0]}</text><text x="128" y="84" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#5d6d68">${pair[1]}</text><circle cx="20" cy="20" r="4" fill="#bc8061"/><circle cx="236" cy="20" r="4" fill="#bc8061"/></g>`;
  }).join('') + '</svg>';

function label(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col * 256 + 5 + p.uvs[i] * 246) / 512;
    p.uvs[i + 1] = (row * 128 + 5 + p.uvs[i + 1] * 118) / 256;
  }
  return p;
}

function cab(row) {
  const { h: H } = row, zc = -1.36, halfW = 0.55, front = zc - 0.53, back = zc + 0.53;
  // Cab lower panel, roof, pillars and four opaque blue windows retain the source arrangement.
  soft(M.body, 0, 0.71, zc, 1.09, 0.42, 1.08, 0.03);
  soft(M.body, 0, H - 0.055, zc, 1.12, 0.11, 1.08, 0.026);
  const glassBottom = 0.92, glassTop = H - 0.40, glassH = glassTop - glassBottom, glassY = (glassTop + glassBottom) / 2;
  for (const sx of [-1, 1]) for (const z of [front + 0.04, back - 0.04])
    soft(M.body, sx * 0.515, glassY, z, 0.07, glassH + 0.09, 0.075, 0.012);
  for (const sx of [-1, 1]) {
    soft(M.body, sx * 0.52, 0.90, zc, 0.065, 0.24, 0.94, 0.01);
    plain(M.glass, sx * 0.553, glassY, zc, 0.012, glassH - 0.025, 0.84);
    soft(M.ivory, sx * 0.571, 0.79, zc + 0.03, 0.024, 0.036, 0.18, 0.006);
    soft(M.dark, sx * 0.59, 1.17, front + 0.13, 0.035, 0.14, 0.032, 0.006);
    // Exterior mirror stalk and blue mirror face.
    rod(M.steel, [sx * 0.53, 1.25, front + 0.13], [sx * 0.67, 1.30, front + 0.10], 0.012, 6);
    soft(M.steel, sx * 0.68, 1.31, front + 0.09, 0.045, 0.10, 0.11, 0.013);
    plain(M.glass, sx * 0.706, 1.31, front + 0.09, 0.006, 0.071, 0.078);
    soft(M.ivory, sx * 0.58, 0.72, zc + 0.26, 0.03, 0.022, 0.12, 0.005);
    for (const y of [0.59, 0.82]) bolt(M.steel, sx * 0.562, y, zc + 0.48, 'x', 0.012, 0.01);
  }
  // Front/rear opaque windows; the source glass remains its own blue material.
  for (const [z, side] of [[front, -1], [back, 1]]) {
    soft(M.steel, 0, glassY, z + side * 0.018, 0.93, glassH + 0.055, 0.035, 0.012);
    plain(M.glass, 0, glassY, z + side * 0.04, 0.83, glassH - 0.02, 0.012);
    // Wiper at the driver's lower windscreen edge.
    if (side < 0) {
      rod(M.dark, [-0.29, glassBottom + 0.035, z - 0.002], [0.28, glassBottom + 0.12, z - 0.002], 0.009, 6);
      soft(M.dark, 0, glassBottom + 0.03, z - 0.008, 0.065, 0.026, 0.016, 0.005);
    }
  }
  // Rear service grille and a short, raised model/inspection badge.
  soft(M.frame, 0, 0.79, back + 0.022, 0.39, 0.13, 0.016, 0.006);
  for (let i = 0; i < 7; i++) plain(M.steel, -0.15 + i * 0.05, 0.79, back + 0.033, 0.018, 0.09, 0.008);
  label(3, 0, 0.66, back + 0.032, 0.28, 0.11);
  // Roof marker lights and a small amber beacon on the equipment cab.
  for (const sx of [-1, 1]) soft(M.lamp, sx * 0.40, H - 0.105, front + 0.02, 0.14, 0.042, 0.035, 0.008);
  cylinder(M.steel, 0.38, H - 0.038, zc + 0.12, 0.035, 0.012, { seg: 10, res: 20 });
  cylinder(M.amber, 0.38, H - 0.020, zc + 0.12, 0.028, 0.040, { seg: 12, bevel: 0.005, res: 20 });
}

function mixer(row, detail) {
  const D = row.d, H = row.h, cabZ = -1.36, wheelR = 0.2827291;
  const wheelZ = [D * 0.30, D * 0.142, -D * 0.325];
  // Ladder-frame chassis, six source-positioned road wheels, bumpers and paired lamps.
  soft(M.frame, 0, 0.39, 0, 0.86, 0.19, D - 0.20, 0.035);
  for (const sx of [-1, 1]) soft(M.frame, sx * 0.39, 0.43, 0, 0.065, 0.11, D - 0.30, 0.016);
  for (const z of wheelZ) wheel(row, z, wheelR, wheelR, true);
  for (const end of [-1, 1]) {
    const z = end * (D / 2 - 0.035);
    soft(M.steel, 0, 0.43, z, 1.06, 0.09, 0.07, 0.018);
    for (const sx of [-1, 1]) {
      plain(M.tyre, sx * 0.47, 0.43, z + end * 0.018, 0.15, 0.045, 0.012);
      plain(end < 0 ? M.lamp : M.red, sx * 0.38, 0.61, z + end * 0.012, 0.17, 0.085, 0.018);
      plain(M.ivory, sx * 0.38, 0.62, z + end * 0.021, 0.08, 0.039, 0.006);
    }
    label(end < 0 ? 0 : 2, 0, 0.43, z + end * 0.034, 0.30, 0.075, end < 0 ? '-z' : '+z');
  }
  // Cab: original coloured lower shell/roof, with broad blue panes and door hardware.
  cab({ ...row, h: H });
  // Drum support cradle over the source's long mid/rear bed.
  for (const [z, rollerY] of [[-0.17, 0.98], [0.68, 0.78]]) {
    for (const sx of [-1, 1]) {
      beam(M.steel, [sx * 0.38, 0.49, z - 0.10], [sx * 0.31, rollerY - 0.02, z + 0.04], 0.075, 0.075);
      cylinder(M.ivory, sx * 0.31, rollerY, z, 0.085, 0.04, { axis: 'x', seg: 10, res: 20 });
      bolt(M.steel, sx * 0.35, rollerY, z, 'x', 0.027, 0.018);
    }
    rod(M.steel, [-0.31, rollerY, z], [0.31, rollerY, z], 0.027, 8);
  }
  // Conical mixing drum, raised above the chassis and sloping gently toward its discharge end.
  const a = [0, 1.30, -0.38], b = [0, 0.92, 1.35], dir = unit(vector(a, b));
  axisDrum(M.body, a, b, [[0, 0.27], [0.18, 0.39], [0.42, 0.53], [0.72, 0.45], [0.91, 0.32], [1, 0.24]], 18);
  for (const t of [0.28, 0.68]) {
    const c = a.map((x, k) => x + (b[k] - x) * t), rad = t < 0.5 ? 0.45 : 0.47;
    hoop(M.body, c, dir, rad, 0.018, 18, 4);
    for (let i = 0; i < 4; i++) {
      const ang = i * Math.PI / 2, cSide = c.map((x, k) => x + (k === 0 ? Math.cos(ang) * rad : 0) + (k === 2 ? Math.sin(ang) * rad : 0));
      bolt(M.ivory, cSide[0], cSide[1], cSide[2], 'z', 0.012, 0.01);
    }
  }
  // Discharge funnel, articulated chute and its folding support struts remain ivory/steel.
  soft(M.ivory, 0, 0.90, 1.30, 0.38, 0.22, 0.28, 0.025);
  beam(M.ivory, [0, 0.98, 1.25], [0, 0.64, 1.72], 0.28, 0.23);
  soft(M.ivory, 0, 0.62, 1.79, 0.55, 0.055, 0.31, 0.012);
  for (const sx of [-1, 1]) {
    beam(M.ivory, [sx * 0.15, 0.88, 1.30], [sx * 0.24, 0.65, 1.89], 0.035, 0.04);
    beam(M.steel, [sx * 0.30, 0.47, 1.13], [sx * 0.20, 0.77, 1.48], 0.025, 0.025);
    for (const z of [1.30, 1.75]) bolt(M.steel, sx * 0.25, 0.68, z, 'x', 0.016, 0.014);
  }
  // Side ladder and safety rail; the taller variants have extra rungs and a reinforcing brace.
  const ladderX = -0.61, zA = 0.73, zB = 1.45, top = Math.min(H - 0.22, 1.55), rungCount = 4 + detail;
  for (const sx of [-1, 1]) rod(M.steel, [ladderX + sx * 0.075, 0.48, zA], [ladderX + sx * 0.075, top, zB], 0.015, 7);
  for (let i = 0; i < rungCount; i++) {
    const t = i / (rungCount - 1), y = 0.58 + (top - 0.62) * t, z = zA + (zB - zA) * t;
    rod(M.steel, [ladderX - 0.075, y, z], [ladderX + 0.075, y, z], 0.013, 7);
  }
  if (detail > 1) {
    rod(M.steel, [0.45, 0.50, 0.86], [0.45, 1.20, 1.20], 0.018, 7);
    rod(M.steel, [0.45, 1.20, 1.20], [-0.45, 1.20, 1.20], 0.018, 7);
  }
  // Mudguards, air tanks, exhaust, mirrors and safety markings.
  for (const z of wheelZ) for (const sx of [-1, 1]) {
    soft(M.steel, sx * 0.61, 0.59, z, 0.055, 0.05, 0.34, 0.012);
    bolt(M.ivory, sx * 0.64, 0.64, z, 'x', 0.014, 0.01);
  }
  for (const sx of [-1, 1]) label(0, sx * 0.551, 0.72, cabZ, 0.34, 0.11, sx > 0 ? '+x' : '-x');
  soft(M.frame, 0.37, 0.55, -0.58, 0.18, 0.18, 0.48, 0.018);
  cylinder(M.steel, -0.42, 0.73, cabZ + 0.28, 0.028, 0.38, { seg: 10, bevel: 0.004, res: 20 });
  label(0, -0.61, 1.48, 0.95, 0.37, 0.13, '-x');
  label(2, 0.441, 0.83, -0.45, 0.27, 0.10, '+x');
  for (const sx of [-1, 1]) for (const z of [-1.76, -0.91, 0.52, 1.54]) {
      plain(M.lamp, sx * 0.53, 0.52, z, 0.046, 0.035, 0.075);
  }
}

function loader(row, detail) {
  const D = row.d, H = row.h, r = 0.3217262, wheelZ = [D * 0.3885, -D * 0.1105];
  // The source has a painted carrier deck between the cab and scoop; reserve charcoal for axles,
  // tyres and small mechanical parts rather than exposing a dark bare rail through the body.
  soft(M.body, 0, 0.41, 0.06, 0.84, 0.22, D - 0.25, 0.035);
  for (const sx of [-1, 1]) soft(M.body, sx * 0.39, 0.42, 0.06, 0.07, 0.14, D - 0.34, 0.016);
  for (const z of wheelZ) wheel(row, z, r, r, false);
  // Rear counterweight, hood top, seam lines and source-matched body paint.
  soft(M.body, 0, 0.66, 0.83, 0.89, 0.41, 0.92, 0.04);
  soft(M.body, 0, 0.89, 0.86, 0.76, 0.055, 0.68, 0.018);
  for (const sx of [-1, 1]) {
    soft(M.steel, sx * 0.46, 0.67, 0.85, 0.018, 0.28, 0.67, 0.005);
    for (const y of [0.56, 0.78]) bolt(M.ivory, sx * 0.476, y, 0.94, 'x', 0.012, 0.01);
    soft(M.lamp, sx * 0.35, 0.67, 1.295, 0.14, 0.065, 0.032, 0.012);
  }
  // Operator cab over the rear frame, with four pale-blue opaque windows and visible seals.
  const cabZ = 0.81, cabFront = 0.39, cabBack = 1.23, glassY = 1.20, glassH = 0.55;
  soft(M.body, 0, 0.68, cabZ, 0.79, 0.30, 0.90, 0.03);
  soft(M.body, 0, H - 0.056, cabZ, 0.82, 0.112, 0.91, 0.03);
  for (const sx of [-1, 1]) for (const z of [cabFront, cabBack])
    soft(M.body, sx * 0.375, 1.18, z, 0.08, 0.78, 0.08, 0.014);
  plain(M.glass, 0, glassY, cabFront - 0.01, 0.65, glassH, 0.012);
  plain(M.glass, 0, glassY, cabBack + 0.01, 0.65, glassH, 0.012);
  for (const sx of [-1, 1]) plain(M.glass, sx * 0.414, glassY, cabZ, 0.012, glassH, 0.65);
  for (const sx of [-1, 1]) {
    soft(M.ivory, sx * 0.42, 0.82, cabZ, 0.03, 0.035, 0.13, 0.006);
    soft(M.dark, sx * 0.45, 1.21, cabFront - 0.05, 0.038, 0.14, 0.032, 0.006);
    rod(M.steel, [sx * 0.41, 1.27, cabFront - 0.05], [sx * 0.56, 1.31, cabFront - 0.07], 0.011, 6);
    soft(M.steel, sx * 0.58, 1.32, cabFront - 0.08, 0.05, 0.10, 0.10, 0.012);
    plain(M.glass, sx * 0.608, 1.32, cabFront - 0.08, 0.006, 0.07, 0.07);
    for (const z of [cabFront + 0.18, cabBack - 0.16]) {
      soft(M.dark, sx * 0.427, 0.83, z, 0.024, 0.07, 0.06, 0.006);
      soft(M.ivory, sx * 0.44, 0.83, z, 0.026, 0.025, 0.08, 0.005);
    }
  }
  // Instrument display and wiper behind the front pane.
  soft(M.frame, 0, 0.99, cabFront - 0.035, 0.36, 0.045, 0.12, 0.01);
  soft(M.dark, 0, 1.02, cabFront - 0.103, 0.18, 0.065, 0.012, 0.009);
  for (let i = 0; i < 3; i++) soft([M.lamp, M.red, M.ivory][i], -0.05 + i * 0.05, 1.02, cabFront - 0.112, 0.022, 0.018, 0.004, 0.004);
  rod(M.dark, [-0.25, 0.96, cabFront - 0.02], [0.23, 1.04, cabFront - 0.02], 0.009, 6);
  label(1, 0, 0.61, cabBack + 0.012, 0.30, 0.12);
  // Painted lift arms and hydraulic rams track the original open articulated profile to the bucket.
  // They are deliberately broad, body-coloured members rather than thin grey rods.
  for (const sx of [-1, 1]) {
    const side = sx;
    beam(M.body, [side * 0.39, 0.58, 0.30], [side * 0.47, 0.76, -0.49], 0.145, 0.115);
    beam(M.body, [side * 0.47, 0.76, -0.49], [side * 0.47, 0.55, -1.08], 0.14, 0.11);
    cylinder(M.ivory, side * 0.47, 0.74, -0.48, 0.072, 0.15, { axis: 'x', seg: 12, bevel: 0.005, res: 20 });
    bolt(M.steel, side * 0.56, 0.74, -0.48, 'x', 0.028, 0.018);
    // Two-stage lift cylinder, polished piston and retained pin collars.
    rod(M.dark, [side * 0.39, 0.52, 0.13], [side * 0.41, 0.82, -0.53], 0.048, 10);
    rod(M.steel, [side * 0.41, 0.78, -0.43], [side * 0.45, 0.65, -0.88], 0.023, 8);
    for (const [y, z] of [[0.52, 0.13], [0.82, -0.53]]) cylinder(M.steel, side * 0.41, y, z, 0.058, 0.14, { axis: 'x', seg: 10, res: 20 });
    // Hydraulic hose and two clamp rings stay on the grey arm surface.
    rod(M.dark, [side * 0.54, 0.59, 0.10], [side * 0.54, 0.72, -0.34], 0.009, 6);
    for (const z of [-0.12, -0.31]) bolt(M.ivory, side * 0.544, 0.65, z, 'x', 0.012, 0.01);
  }
  // Large raised scoop faces the source's -Z working end.  The painted shell wraps a dark inner floor;
  // the tall rear wall and sloped side cheeks are what make the original bucket read at a glance.
  const zBack = -1.08, zLip = -D / 2 + 0.045, bucketW = 0.90;
  soft(M.body, 0, 0.32, (zBack + zLip) / 2, bucketW, 0.12, zBack - zLip, 0.028);
  soft(M.steel, 0, 0.385, (zBack + zLip) / 2 + 0.01, bucketW - 0.12, 0.035, zBack - zLip - 0.08, 0.009);
  soft(M.body, 0, 0.55, zBack + 0.018, bucketW, 0.58, 0.13, 0.028);
  for (const sx of [-1, 1]) {
    beam(M.body, [sx * 0.40, 0.28, zLip + 0.0165], [sx * 0.40, 0.83, zBack + 0.04], 0.115, 0.15);
    beam(M.body, [sx * 0.40, 0.30, zLip + 0.0265], [sx * 0.40, 0.30, zBack + 0.02], 0.11, 0.10);
    for (const y of [0.40, 0.61, 0.78]) bolt(M.steel, sx * 0.46, y, zBack + 0.04, 'x', 0.017, 0.012);
  }
  const lipZ = -D / 2 + 0.0225;
  soft(M.steel, 0, 0.285, lipZ, bucketW + 0.015, 0.065, 0.045, 0.009);
  const teeth = detail === 3 ? 5 : detail === 2 ? 4 : 4;
  for (let i = 0; i < teeth; i++) {
    const x = -0.30 + i * 0.60 / (teeth - 1);
    // The source teeth hang just below and ahead of the cutting edge, so they remain readable from -Z.
    beam(M.ivory, [x, 0.29, lipZ + 0.014], [x, 0.235, -D / 2 + 0.0165], 0.035, 0.04);
  }
  // Body-colour bucket plate, workshop label, polished pins and careful edge marks.
  label(1, 0, 0.61, zBack - 0.038, 0.34, 0.12, '-z');
  for (const sx of [-1, 1]) {
    cylinder(M.ivory, sx * 0.46, 0.68, -1.02, 0.061, 0.13, { axis: 'x', seg: 10, res: 20 });
    bolt(M.steel, sx * 0.54, 0.68, -1.02, 'x', 0.025, 0.016);
  }
  // Rear grille, steps, grab rails, counterweight pin and warning/inspection plates.
  soft(M.frame, 0, 0.51, 1.32, 0.50, 0.19, 0.028, 0.008);
  for (let i = 0; i < 7; i++) plain(M.steel, -0.20 + i * 0.066, 0.51, 1.34, 0.018, 0.13, 0.008);
  soft(M.steel, 0, 0.36, D / 2 - 0.02, 0.70, 0.10, 0.04, 0.012);
  for (const sx of [-1, 1]) {
    soft(M.frame, sx * 0.52, 0.49, 0.25, 0.14, 0.035, 0.28, 0.009);
    for (let i = 0; i < 3; i++) soft(M.steel, sx * 0.52, 0.45 + i * 0.042, 0.25, 0.13, 0.012, 0.24, 0.004);
    rod(M.steel, [sx * 0.54, 0.79, 0.98], [sx * 0.58, 1.05, 0.96], 0.012, 6);
    rod(M.steel, [sx * 0.58, 1.05, 0.96], [sx * 0.58, 1.05, 0.60], 0.012, 6);
    soft(M.lamp, sx * 0.42, 0.92, 0.58, 0.095, 0.07, 0.026, 0.01);
    for (const z of wheelZ) {
      soft(M.steel, sx * 0.61, 0.67, z, 0.09, 0.04, 0.60, 0.012);
      bolt(M.ivory, sx * 0.654, 0.70, z, 'x', 0.016, 0.01);
    }
  }
  for (const sx of [-1, 1]) label(1, sx * 0.458, 0.68, 0.86, 0.34, 0.11, sx > 0 ? '+x' : '-x');
  label(3, 0, 0.57, 1.32, 0.32, 0.10);
  if (detail > 1) {
    // Expanded variant: reinforce both loader booms with a second brace and locking pins.
    for (const sx of [-1, 1]) {
      beam(M.steel, [sx * 0.32, 0.46, 0.20], [sx * 0.43, 0.64, -0.72], 0.045, 0.045);
      for (const z of [-0.62, -0.18, 0.15]) bolt(M.ivory, sx * 0.45, 0.61, z, 'x', 0.018, 0.012);
    }
  }
  if (detail === 3) {
    // The multi-stage carrier variant carries a cross-head and extra bucket pin collars.
    beam(M.steel, [-0.49, 0.78, -0.54], [0.49, 0.78, -0.54], 0.045, 0.045);
    for (const sx of [-1, 1]) {
      cylinder(M.ivory, sx * 0.52, 0.54, -0.92, 0.045, 0.12, { axis: 'x', seg: 6, res: 20 });
      bolt(M.steel, sx * 0.59, 0.54, -0.92, 'x', 0.018, 0.012, 4);
    }
  }
}

export default async function make(row) {
  const source = SRC[row.short];
  if (!source) throw new Error(`Unexpected prp167 asset ${row.short}`);
  const materials = [
    { name: 'Original per-asset body paint', color: rgb(source.paint) },
    { name: 'Original blue-charcoal frame', color: rgb(C.frame) },
    { name: 'Original blue-grey steel', color: rgb(C.steel) },
    { name: 'Original charcoal tyres', color: rgb(C.tyre) },
    { name: 'Original warm ivory hardware', color: rgb(C.ivory) },
    { name: 'Original opaque blue glass', color: rgb(C.glass) },
    { name: 'Original deep navy fittings', color: rgb(C.dark) },
    { name: 'Original warm lamps', color: rgb(C.lamp) },
    { name: 'Original red tail lamps', color: rgb(C.red) },
    { name: 'Original amber safety lights', color: rgb(C.amber) },
    { name: 'Korean equipment and inspection labels', texture: 0 },
  ];
  if (source.kind === 'mixer') mixer(row, source.detail);
  else loader(row, source.detail);
  return { materials, textures: [await drawing(ATLAS, 512, 256)], bake: { rays: 32, far: 0.12, strength: 0.20 } };
}
