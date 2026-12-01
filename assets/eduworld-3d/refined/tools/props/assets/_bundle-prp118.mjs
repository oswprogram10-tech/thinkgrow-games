// prp118: original layouts and linear vertex colours, measured separately for every GLB.
// Shared neutral material maps keep all original hues on their original components.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINAL = {
  'mission-carrycrate-002': { wood: [0.5840784311, 0.3139887154, 0.1247718185], ivory: [1, 0.9386857152, 0.7379103899] },
  'mission-carrycrate-003': { wood: [0.5840784311, 0.3139887154, 0.1247718185], brass: [0.7011018991, 0.4677838087, 0.1499597877] },
  'mission-carrycrate-001': { wood: [0.5840784311, 0.3139887154, 0.1247718185] },
  'mission-cooperativestation-003': { wood: [0.5840784311, 0.3139887154, 0.1247718185], steel: [0.3324515224, 0.4072402120, 0.4735314846] },
  'mission-cooperativestation-001': { ivory: [1, 0.9386857152, 0.7379103899], navy: [0.0343398079, 0.0703600943, 0.1247718185], steel: [0.3324515224, 0.4072402120, 0.4735314846], teal: [0.1651321948, 0.6038273573, 0.6239603758], orange: [0.8307698965, 0.3762621284, 0.1384316087] },
  'mission-cooperativestation-002': { ivory: [1, 0.9386857152, 0.7379103899], green: [0.2158605009, 0.4735314846, 0.3139887154], navy: [0.0343398079, 0.0703600943, 0.1247718185], teal: [0.1651321948, 0.6038273573, 0.6239603758], orange: [0.8307698965, 0.3762621284, 0.1384316087], gold: [0.8962693810, 0.5840784311, 0.1094617099] },
};
const linear = c => c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const neutral = PALETTE.white.map(() => 255);
const small = { seg: 1, res: 2, uv: 0.65 };
const rb = (m, x, y, z, w, h, d, r = 0.003, options = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...small, ...options });
const rad = n => n * Math.PI / 180;
const labels = ['01  교구 꾸러미', '02  손잡이 바구니', '03  열린 상자', '함께 나르기', '두 손으로', '둘이 함께', '하나 · 둘!', '01', '02', '양손 회전판', '왼손', '오른손', '같은 방향으로', '짝을 찾아요', '같은 별 두 개', '사용 후 제자리'];

async function sharedTextures() {
  const tiles = labels.map((s, i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x},${y})"><rect width="256" height="64" fill="#fff6df"/><rect x="4" y="4" width="248" height="56" rx="9" fill="none" stroke="#bc914e" stroke-width="2"/><text x="128" y="42" text-anchor="middle" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" font-weight="600" font-size="${s.length > 9 ? 25 : 29}" fill="#5b4530">${s}</text></g>`;
  }).join('');
  return [
    await woodTexture({ ...WOODS.oak, base: neutral, grain: 0.022 }, { size: 256, seed: 118, marks: true }),
    await paintTexture(neutral, { size: 128, seed: 118, chips: 1 }),
    await metalTexture(neutral, { size: 128, seed: 118 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${tiles}</svg>`, 512, 512),
  ];
}
function print(m, cell, x, y, z, w, h, face = '+z', angle = 0) {
  const p = decal(m, x, y, z, w, h, face), u = (cell % 2) / 2, v = Math.floor(cell / 2) / 8;
  p.uvs = p.uvs.map((n, i) => i % 2 ? v + 0.004 + n * (1 / 8 - 0.008) : u + 0.004 + n * (1 / 2 - 0.008));
  if (angle) transform(p, { rotZ: angle, about: [x, y, z] });
  return p;
}
function beam(m, a, b, thickness = 0.018, bevel = 0.004) {
  const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d);
  const p = rb(m, 0, 0, 0, thickness, length, thickness, bevel);
  // Orthonormal frame with its Y axis along the segment; supports any orientation.
  const ey = d.map(v => v / length), seed = Math.abs(ey[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const ex0 = [ey[1] * seed[2] - ey[2] * seed[1], ey[2] * seed[0] - ey[0] * seed[2], ey[0] * seed[1] - ey[1] * seed[0]], el = Math.hypot(...ex0), ex = ex0.map(v => v / el);
  const ez = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]];
  for (let i = 0; i < p.positions.length; i += 3) {
    const at = p.positions.slice(i, i + 3), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { p.positions[i + k] = ex[k] * at[0] + ey[k] * at[1] + ez[k] * at[2] + (a[k] + b[k]) / 2; p.normals[i + k] = ex[k] * n[0] + ey[k] * n[1] + ez[k] * n[2]; }
  }
  rebox(p); return p;
}
function rebox(p) {
  p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
}
function screw(m, dark, x, y, z, radius = 0.004, face = '+z') {
  const axis = face === 'up' ? 'y' : face.includes('x') ? 'x' : 'z';
  cylinder(m, x, y, z, radius, 0.0016, { axis, seg: 8, res: 1 });
  if (face === 'up') box(dark, x, y + 0.00086, z, radius * 1.2, 0.00025, 0.00065);
  else if (axis === 'z') box(dark, x, y, z + (face === '-z' ? -0.00086 : 0.00086), radius * 1.2, 0.00065, 0.00025);
  else box(dark, x + (face === '-x' ? -0.00086 : 0.00086), y, z, 0.00025, 0.00065, radius * 1.2);
}
function ring(m, cx, cy, cz, rx, ry, width, depth, segments = 32) {
  const bevel = 0.003;
  const profile = [[rx - width + bevel, -depth / 2], [rx - bevel, -depth / 2], [rx, -depth / 2 + bevel], [rx, depth / 2 - bevel], [rx - bevel, depth / 2], [rx - width + bevel, depth / 2], [rx - width, depth / 2 - bevel], [rx - width, -depth / 2 + bevel]];
  const nr = [-0.707, 0.707, 1, 1, 0.707, -0.707, -1, -1], nz = [-0.707, -0.707, 0, 0, 0.707, 0.707, 0, 0];
  for (let s = 0; s < segments; s++) {
    const p = { material: m, positions: [], normals: [], uvs: [], indices: [] };
    for (let end = 0; end < 2; end++) {
      const a = (s + end) / segments * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      profile.forEach(([r, z], i) => { p.positions.push(cx + c * r, cy + sn * r * ry / rx, cz + z); p.normals.push(c * nr[i], sn * nr[i], nz[i]); p.uvs.push((s + end) / segments * 4, i / 8); });
    }
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; p.indices.push(i, j + 8, j, i, i + 8, j + 8); }
    rebox(p); allParts().push(p);
  }
}
function star(m, x, y, z, r = 0.13, depth = 0.035) {
  const outline = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.46 : r; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; });
  const p = { material: m, positions: [], normals: [], uvs: [], indices: [] };
  for (let side = 0; side < 2; side++) {
    const base = p.positions.length / 3, zz = z + (side ? depth / 2 : -depth / 2), nz = side ? 1 : -1;
    p.positions.push(x, y, zz); p.normals.push(0, 0, nz); p.uvs.push(0.5, 0.5);
    outline.forEach(v => { p.positions.push(x + (v[0] - x) * (side ? 0.966 : 1), y + (v[1] - y) * (side ? 0.966 : 1), zz); p.normals.push(0, 0, nz); p.uvs.push((v[0] - x) / (2 * r) + 0.5, (v[1] - y) / (2 * r) + 0.5); });
    for (let i = 0; i < 10; i++) { const a = base + 1 + i, b = base + 1 + (i + 1) % 10; p.indices.push(...(side ? [base, a, b] : [base, b, a])); }
  }
  for (let i = 0; i < 10; i++) {
    const a = outline[i], b = outline[(i + 1) % 10], base = p.positions.length / 3, length = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / length, (a[0] - b[0]) / length, 0];
    for (const v of [[...a, z - depth / 2], [...b, z - depth / 2], [...b, z + depth / 2 - 0.0035], [...a, z + depth / 2 - 0.0035]]) { p.positions.push(...v); p.normals.push(...n); p.uvs.push(v[0], v[1]); }
    p.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    const bevelBase = p.positions.length / 3;
    const bevelFace = [[...a, z + depth / 2 - 0.0035], [...b, z + depth / 2 - 0.0035], [x + (b[0] - x) * 0.966, y + (b[1] - y) * 0.966, z + depth / 2], [x + (a[0] - x) * 0.966, y + (a[1] - y) * 0.966, z + depth / 2]];
    for (const v of bevelFace) { p.positions.push(...v); p.normals.push(n[0] * 0.707, n[1] * 0.707, 0.707); p.uvs.push(v[0], v[1]); }
    p.indices.push(bevelBase, bevelBase + 1, bevelBase + 2, bevelBase, bevelBase + 2, bevelBase + 3);
  }
  rebox(p); allParts().push(p);
}
function fit(row) {
  const parts = allParts(), all = parts;
  for (const p of parts) rebox(p); // Exact visible geometry, excluding the kit's padded thin-part AO bounds.
  const lo = [0, 1, 2].map(k => Math.min(...all.map(p => p.box.min[k]))), hi = [0, 1, 2].map(k => Math.max(...all.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), length = Math.hypot(...n);
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k]; p.normals[i + k] = n[k] / length; }
    }
    rebox(p);
  }
}
function crate(row, m) {
  const closed = row.short.endsWith('002'), basket = row.short.endsWith('003'), W = 0.675, D = 0.505;
  // Seventeen original wooden components: floor, four corner posts and three courses on all four sides.
  rb(m.wood, 0, 0.025, 0, 0.65, 0.05, 0.48, 0.005, { res: 0.28 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb(m.wood, sx * 0.3, 0.21, sz * 0.215, 0.05, 0.42, 0.05, 0.004);
  for (const y of [0.1, 0.2, 0.3]) {
    for (const sz of [-1, 1]) rb(m.wood, 0, y, sz * 0.24, 0.65, 0.065, 0.025, 0.004);
    for (const sx of [-1, 1]) rb(m.wood, sx * 0.325, y, 0, 0.025, 0.065, 0.48, 0.004);
    // The original wall boards remain tan; small inset fasteners and joint marks add scale.
    for (const sz of [-1, 1]) for (const x of [-0.3, 0.3]) screw(m.fastener, m.ink, x, y, sz * (D / 2 - 0.0006), 0.004, sz > 0 ? '+z' : '-z');
    for (const sx of [-1, 1]) for (const z of [-0.21, 0.21]) cylinder(m.endgrain, sx * (W / 2 - 0.00025), y, z, 0.004, 0.001, { axis: 'x', seg: 6, res: 1 });
  }
  // Floor plank joints and end-grain shoulders are visible in the two open variants.
  for (const x of [-0.19, -0.065, 0.065, 0.19]) box(m.seam, x, 0.0501, 0, 0.0011, 0.0005, 0.36);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(m.endgrain, sx * 0.3, 0.416, sz * 0.215, 0.034, 0.0005, 0.002);
    box(m.endgrain, sx * 0.3, 0.408, sz * 0.215, 0.002, 0.0005, 0.032);
  }
  rb(m.endgrain, 0, 0.2, 0.25175, 0.205, 0.048, 0.0016, 0.003);
  print(m.print, closed ? 0 : basket ? 1 : 2, 0, 0.2, 0.25262, 0.193, 0.038);
  print(m.print, 15, 0, 0.3, -0.25262, 0.151, 0.029, '-z');
  // Tiny rubbed grain and a stamped handling instruction, without covering the original wood colour.
  box(m.endgrain, -0.17, 0.105, 0.2523, 0.032, 0.0011, 0.0005);
  box(m.endgrain, 0.15, 0.308, -0.2523, 0.04, 0.0011, 0.0005);
  if (closed) {
    rb(m.ivory, 0, 0.42, 0, 0.68, 0.05, 0.51, 0.006, { res: 0.25 });
    // An ivory lid, still ivory on every face; inset seam, two rear hinges and a front latch.
    for (const x of [-0.21, 0.21]) {
      rb(m.fastener, x, 0.395, -0.228, 0.042, 0.018, 0.026, 0.003);
      cylinder(m.fastener, x, 0.4, -0.24, 0.005, 0.047, { axis: 'x', seg: 8, res: 1 });
    }
    rb(m.fastener, 0, 0.377, 0.248, 0.033, 0.049, 0.007, 0.003);
    rb(m.seam, 0, 0.377, 0.252, 0.012, 0.02, 0.001, 0.001);
    for (const y of [0.359, 0.395]) screw(m.fastener, m.ink, 0, y, 0.2521, 0.0025);
    print(m.print, 4, 0.15, 0.44505, 0.145, 0.14, 0.035, 'up');
  } else if (basket) {
    // Same pair of triangular bronze handles, at the original X locations.
    for (const x of [-0.2275, 0.2275]) {
      const a = [x, 0.37, -0.234], b = [x, 0.604, 0], c = [x, 0.37, 0.234];
      beam(m.brass, a, b, 0.028, 0.005); beam(m.brass, b, c, 0.028, 0.005); beam(m.brass, c, a, 0.02, 0.004);
      for (const z of [-0.217, 0.217]) screw(m.fastener, m.ink, x + 0.0103, 0.37, z, 0.006, '+x');
      for (let i = 0; i < 4; i++) {
        const t = 0.57 + i * 0.07;
        const aa = a.map((v, k) => v + (b[k] - v) * t), bb = a.map((v, k) => v + (b[k] - v) * (t + 0.014));
        beam(m.brassDark, aa, bb, 0.029, 0.003);
      }
    }
  } else {
    // Flush floor screws keep the empty crate useful for mission objects.
    for (const x of [-0.24, 0.24]) for (const z of [-0.15, 0.15]) screw(m.fastener, m.ink, x, 0.0498, z, 0.0035, 'up');
  }
}
function carrier(row, m) {
  rb(m.wood, 0, 0.25, 0, 1.1, 0.16, 0.45, 0.009, { res: 0.35 });
  for (const sx of [-1, 1]) {
    rb(m.wood, sx * 0.4, 0.1, 0, 0.07, 0.2, 0.3, 0.004);
    rb(m.wood, sx * 0.612, 0.25, 0, 0.136, 0.06, 0.06, 0.004);
    const x = sx * (row.w / 2 - 0.02), z = row.d / 2 - 0.02, top = row.h - 0.02;
    for (const sz of [-1, 1]) rb(m.steel, x, (0.25 + top) / 2, sz * z, 0.04, top - 0.25 + 0.04, 0.04, 0.008);
    for (const y of [0.25, top]) rb(m.steel, x, y, 0, 0.04, 0.04, row.d, 0.008);
    for (let i = -4; i <= 4; i++) rb(m.steelDark, x, top + 0.0002, i * 0.032, 0.041, 0.041, 0.003, 0.001);
    for (const z0 of [-0.155, 0.155]) screw(m.fastener, m.ink, sx * 0.445, 0.3303, z0, 0.007, 'up');
    rb(m.rubber, sx * 0.4, 0.004, 0, 0.064, 0.008, 0.286, 0.003);
    screw(m.fastener, m.ink, sx * 0.612, 0.281, 0, 0.006, 'up');
    screw(m.fastener, m.ink, sx * (row.w / 2 - 0.00065), 0.25, 0, 0.009, sx > 0 ? '+x' : '-x');
  }
  for (const z of [-0.073, 0.073]) box(m.seam, 0, 0.3302, z, 1.04, 0.0005, 0.0011);
  print(m.print, 5, 0, 0.331, 0.04, 0.22, 0.055, 'up');
  print(m.print, 6, 0, 0.244, 0.2259, 0.18, 0.045);
  print(m.print, 3, 0, 0.244, -0.2259, 0.16, 0.034, '-z');
  for (const sx of [-1, 1]) print(m.print, sx < 0 ? 7 : 8, sx * 0.42, 0.331, 0.015, 0.058, 0.029, 'up');
  // Recessed wooden joinery on the apron and modest wear at the working edge.
  for (const x of [-0.49, 0.49]) cylinder(m.endgrain, x, 0.25, 0.2249, 0.009, 0.0015, { axis: 'z', seg: 8, res: 1 });
  box(m.endgrain, -0.27, 0.31, 0.225, 0.055, 0.0012, 0.0006);
}
function wheels(row, m) {
  rb(m.ivory, 0, 0.06, 0, 1.2, 0.12, 0.65, 0.009, { res: 0.32 });
  for (const [i, x] of [-0.4, 0.4].entries()) {
    rb(m.navy, x, 0.45, 0, 0.08, 0.8, 0.08, 0.006);
    rb(m.navy, x, 0.127, 0, 0.14, 0.016, 0.145, 0.004);
    for (const dx of [-0.052, 0.052]) for (const z of [-0.052, 0.052]) screw(m.fastener, m.ink, x + dx, 0.1356, z, 0.006, 'up');
    const wheel = i === 0 ? m.teal : m.orange, rx = 0.2415, ry = 0.238;
    ring(wheel, x, 0.85, 0.06, rx, ry, 0.034, 0.05);
    for (const a of [0, 120, 240]) {
      const c = Math.cos(rad(a)), s = Math.sin(rad(a));
      beam(m.steel, [x + c * 0.025, 0.85 + s * 0.025, 0.06], [x + c * 0.214, 0.85 + s * 0.211, 0.06], 0.023, 0.004);
    }
    cylinder(m.steel, x, 0.85, 0.06, 0.049, 0.07, { axis: 'z', seg: 12, bevel: 0.003, res: 1 });
    cylinder(m.steelDark, x, 0.85, -0.026, 0.028, 0.036, { axis: 'z', seg: 12, res: 1 });
    cylinder(m.steelDark, x, 0.85, 0.098, 0.022, 0.006, { axis: 'z', seg: 12, res: 1 });
    screw(m.fastener, m.ink, x, 0.85, 0.102, 0.009);
    for (const a of [60, 180, 300]) screw(m.fastener, m.ink, x + Math.cos(rad(a)) * 0.034, 0.85 + Math.sin(rad(a)) * 0.034, 0.0952, 0.0032);
    for (let k = 0; k < 8; k++) {
      const a = k * 45, xx = x + Math.cos(rad(a)) * 0.224, yy = 0.85 + Math.sin(rad(a)) * 0.2205;
      const mark = box(m.ivory, xx, yy, 0.0855, 0.0017, 0.011, 0.0006);
      transform(mark, { rotZ: a - 90, about: [xx, yy, 0.0855] });
    }
    print(m.print, i ? 11 : 10, x, 0.49, 0.0407, 0.068, 0.026);
  }
  print(m.print, 9, 0, 0.121, 0.2, 0.265, 0.066, 'up');
  print(m.print, 12, 0, 0.063, 0.32505, 0.19, 0.038);
}
function matching(row, m) {
  rb(m.ivory, 0, 0.885, -0.02, 1.4, 0.75, 0.08, 0.011, { res: 0.32 });
  for (const sx of [-1, 1]) {
    rb(m.green, sx * 0.49, 0.02, 0, 0.18, 0.04, 0.32, 0.005);
    rb(m.navy, sx * 0.49, 0.26, -0.02, 0.045, 0.5, 0.045, 0.004);
    for (const z of [-0.105, 0.105]) screw(m.fastener, m.ink, sx * 0.49, 0.0405, z, 0.006, 'up');
    rb(m.ivory, sx * 0.49, 0.605, -0.066, 0.09, 0.16, 0.008, 0.003);
    for (const y of [0.55, 0.66]) screw(m.fastener, m.ink, sx * 0.49, y, -0.0708, 0.005, '-z');
    const x = sx * 0.38, paint = sx < 0 ? m.teal : m.orange;
    rb(paint, x, 0.915, 0.035, 0.35, 0.34, 0.025, 0.008);
    star(m.gold, x, 0.915, 0.06);
    // Matching panels retain both raised golden stars, with recessed mounts and card-guide lips.
    for (const dx of [-0.151, 0.151]) for (const dy of [-0.146, 0.146]) screw(m.fastener, m.ink, x + dx, 0.915 + dy, 0.0478, 0.0035);
    rb(paint, x, 0.756, 0.051, 0.284, 0.009, 0.013, 0.003);
    rb(m.fastener, x, 1.087, 0.045, 0.031, 0.023, 0.011, 0.003);
    screw(m.fastener, m.ink, x, 1.091, 0.0512, 0.003);
    print(m.print, sx < 0 ? 7 : 8, x, 0.697, 0.0209, 0.053, 0.024);
  }
  print(m.print, 13, 0, 1.175, 0.0208, 0.32, 0.06);
  print(m.print, 14, 0, 0.592, 0.0208, 0.255, 0.047);
  print(m.print, 15, 0.32, 0.605, -0.0609, 0.2, 0.04, '-z');
  for (const x of [-0.65, 0.65]) for (const y of [0.56, 1.21]) {
    screw(m.fastener, m.ink, x, y, 0.0204, 0.0045);
    screw(m.fastener, m.ink, x, y, -0.0604, 0.0045, '-z');
  }
}

export default async function make(row) {
  const colors = ORIGINAL[row.short];
  if (!colors) throw Error(`Unexpected prp118 asset: ${row.short}`);
  const materials = [], m = {};
  const add = (name, color, texture) => { m[name] = materials.length; materials.push({ name, color: color.length === 4 ? color : [...color, 1], ...(texture === undefined ? {} : { texture }) }); };
  for (const [name, color] of Object.entries(colors)) add(name, color, name === 'wood' ? 0 : ['steel', 'navy', 'brass'].includes(name) ? 2 : 1);
  add('fastener', linear(PALETTE.steel), 2);
  add('ink', linear(PALETTE.charcoal));
  add('rubber', linear(PALETTE.charcoal), 1);
  if (colors.wood) {
    add('seam', colors.wood.map(v => v * 0.56));
    add('endgrain', colors.wood.map(v => Math.min(1, v * 1.1)), 0);
  }
  if (colors.brass) add('brassDark', colors.brass.map(v => v * 0.83), 2);
  if (colors.steel) add('steelDark', colors.steel.map(v => v * 0.78), 2);
  add('print', [1, 1, 1, 1], 3);
  if (row.short.startsWith('mission-carrycrate')) crate(row, m);
  else if (row.short.endsWith('003')) carrier(row, m);
  else if (row.short.endsWith('001')) wheels(row, m);
  else matching(row, m);
  fit(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp118 point budget exceeded: ${points}`);
  return { materials, textures: await sharedTextures(), bake: { rays: 32, strength: 0.22, far: 0.16 } };
}
