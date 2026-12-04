// C03 restaurants: the measured original hip roof / two-storey terrace and rooftop gable.
// All four models use the same texture bytes; the two restaurant families share their A/B construction.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, brickTexture, roofTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const css = (c) => `rgb(${c.join(',')})`;
const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const rgba = (c, k = 1) => [...c.map((v) => linear(v / 255) * k), 1];
const font = 'Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif';
const soften = { seg: 1, res: 10 };
const round = (m, x, y, z, w, h, d, r = 0.018) => roundedBox(m, x, y, z, w, h, d, r, soften);
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });

function cell(m, x, y, z, w, h, facing, rect, size = [256, 256]) {
  const p = decal(m, x, y, z, w, h, facing);
  const [u, v, a, b] = rect, [tw, th] = size;
  p.uvs = [u / tw, (v + b) / th, (u + a) / tw, (v + b) / th, (u + a) / tw, v / th, u / tw, v / th];
  return p;
}

// Local u is right when looking at the face; n points out of the building.
function face(x, z, facing = '+z') {
  const angle = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing];
  const place = (p) => transform(p, { rotY: angle, move: [x, 0, z] });
  return {
    box: (m, u, y, n, w, h, d) => place(box(m, u, y, n, w, h, d)),
    round: (m, u, y, n, w, h, d, r) => place(round(m, u, y, n, w, h, d, r)),
    cyl: (m, u, y, n, r, h, axis = 'z', seg = 8) => place(cyl(m, u, y, n, r, h, axis, seg)),
    label: (m, u, y, n, w, h, rect, size) => place(cell(m, u, y, n, w, h, '+z', rect, size)),
  };
}

function quad(m, pts, uv = 1.3) {
  const a = pts[1].map((v, k) => v - pts[0][k]), b = pts[2].map((v, k) => v - pts[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n); n = n.map((v) => v / length);
  const min = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
  const uvs = pts.flatMap((p) => [p[0] / uv, (p[2] + p[1] * 0.7) / uv]);
  allParts().push({ material: m, positions: pts.flat(), normals: pts.flatMap(() => n), uvs,
    indices: pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], box: { min, max } });
}

function hipRoof(M, w, d) {
  const x = w / 2 - 0.05, z = d / 2 - 0.05, center = -0.325, e = 2.63, top = 3.33;
  // These are the original four hip planes, including its short horizontal ridge.
  quad(M.roof, [[-x, e, center + z], [x, e, center + z], [x / 2, top, center], [-x / 2, top, center]]);
  quad(M.roof, [[x, e, center - z], [-x, e, center - z], [-x / 2, top, center], [x / 2, top, center]]);
  quad(M.roof, [[-x, e, center - z], [-x, e, center + z], [-x / 2, top, center]]);
  quad(M.roof, [[x, e, center + z], [x, e, center - z], [x / 2, top, center]]);
  for (const s of [-1, 1]) {
    box(M.roofEdge, 0, e, center + s * z, 2 * x, 0.12, 0.10);
    box(M.roofEdge, s * x, e, center, 0.10, 0.12, 2 * z);
  }
  box(M.roofEdge, 0, top + 0.015, center, x, 0.03, 0.065);
}

function rooftopGable(M, x, z, w, d, height) {
  const left = x - w / 2, right = x + w / 2, front = z + d / 2, back = z - d / 2;
  quad(M.roof, [[left, 4.95, front], [right, 4.95, front], [right, 5.65, z], [left, 5.65, z]]);
  quad(M.roof, [[right, 4.95, back], [left, 4.95, back], [left, 5.65, z], [right, 5.65, z]]);
  for (const [xx, s] of [[left, -1], [right, 1]]) {
    const points = [[xx, 4.95, back], [xx, 4.95, front], [xx, 5.65, z]];
    quad(M.roofEdge, s === -1 ? points : points.reverse());
    box(M.roofEdge, xx - s * 0.012, 4.90, z, 0.024, 0.10, d);
  }
  for (const zz of [back, front]) box(M.roofEdge, x, 4.90, zz, w, 0.12, 0.09);
  // The six-sided original ridge cap determines the catalog height, 5.7183 m.
  const cap = cyl(M.roofEdge, x, 5.675, z, (height - 5.675) / Math.sin(Math.PI / 3), w, 'x', 6);
  transform(cap, { rotX: 30, about: [x, 5.675, z] });
}

let cachedTextures;
async function commonTextures() {
  if (cachedTextures) return cachedTextures;
  const bg = [mix(P.teal, P.charcoal, 0.48), mix(P.clay, P.charcoal, 0.4), mix(P.navy, P.teal, 0.2), mix(P.teal, P.charcoal, 0.25)];
  const names = ['한정식집', '국밥집', '한정식집', '국밥집'];
  const subtitles = ['정성 담은 제철 밥상', '매일 아침 푹 끓인 국물', '2층 단체석 · 예약 환영', '뜨끈한 한 그릇 · 2층 식당'];
  let signs = '';
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
    signs += `<g transform="translate(${x},${y})"><rect width="256" height="64" fill="${css(bg[i])}"/><rect x="4" y="4" width="248" height="56" rx="3" fill="none" stroke="${css(P.brass)}" stroke-width="2"/><path d="M16 28 H51 Q48 45 34 45 Q20 45 16 28 M25 23 Q19 17 25 11 M35 23 Q29 17 35 11 M45 23 Q39 17 45 11" fill="${css(P.ivory)}" stroke="${css(P.ivory)}" stroke-width="2"/><text x="151" y="36" text-anchor="middle" font-family="${font}" font-weight="700" font-size="32" fill="${css(P.ivory)}">${names[i]}</text><text x="151" y="52" text-anchor="middle" font-family="${font}" font-size="10" fill="${css(P.butter)}">${subtitles[i]}</text></g>`;
  }
  const menus = [['오늘의 밥상', '제철 한정식', '나물 · 된장찌개', '정성으로 차립니다'], ['따뜻한 국밥', '돼지국밥 9,000', '순대국밥 9,000', '포장 됩니다'], ['우리집 한상', '정갈한 반찬', '2층 단체석', '예약 환영'], ['매일 끓이는', '돼지 · 순대국밥', '깍두기 직접 담가요', '든든한 한 그릇']];
  for (let i = 0; i < 4; i++) {
    signs += `<g transform="translate(${i * 128},128)"><rect width="128" height="128" fill="${css(bg[i])}"/><rect x="5" y="5" width="118" height="118" rx="3" fill="none" stroke="${css(P.brass)}" stroke-width="2"/>`;
    menus[i].forEach((text, k) => { signs += `<text x="64" y="${29 + k * 25}" text-anchor="middle" font-family="${font}" font-size="${k === 0 ? 17 : 12}" fill="${css(k === 0 ? P.butter : P.ivory)}">${text}</text>`; });
    signs += '</g>';
  }
  const badges = [
    ['영업중', '어서 오세요', P.teal], ['12-3', '한정식집', P.navy], ['18-6', '국밥집', P.clay], ['주방', '직원 출입문', P.teal],
    ['11:00', '21:00', P.cream], ['예약석', '2층 식당', P.navy], ['밥상', '제철 재료', P.clay], ['국밥', '든든한 한 끼', P.clay],
    ['분리수거', '깨끗한 동네', P.teal], ['신선한', '우리 농산물', P.sage], ['물', '저수조', P.sky], ['환영', '편히 쉬세요', P.teal],
    ['식당', '매일 정성껏', P.navy], ['쌀', '국내산', P.butter], ['포장', '됩니다', P.clay], ['감사합니다', '또 오세요', P.teal],
  ];
  const labels = badges.map(([a, b, color], i) => {
    const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
    const dark = [4, 9, 10, 13].includes(i);
    return `<g transform="translate(${x},${y})"><rect width="64" height="64" fill="${css(color)}"/><rect x="3" y="3" width="58" height="58" rx="4" fill="none" stroke="${css(dark ? P.brass : P.ivory)}" stroke-width="2"/><text x="32" y="29" text-anchor="middle" font-family="${font}" font-size="${a.length > 3 ? 12 : 17}" font-weight="700" fill="${css(dark ? P.charcoal : P.ivory)}">${a}</text><text x="32" y="47" text-anchor="middle" font-family="${font}" font-size="10" fill="${css(dark ? P.charcoal : P.ivory)}">${b}</text></g>`;
  }).join('');
  cachedTextures = [
    await roofTexture(mix(P.navy, P.teal, 0.14), { rows: 6, size: 256, seed: 114 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 114 }),
    await brickTexture(P.clay, { size: 128, rows: 8, mortar: P.sand, seed: 114 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels}</svg>`, 256, 256),
  ];
  return cachedTextures;
}

function materials(family, expanded) {
  const mats = [], M = {};
  const color = (key, col, k = 1) => { M[key] = mats.push({ name: key, color: rgba(col, k) }) - 1; };
  const tex = (key, texture, tint = [1, 1, 1, 1]) => { M[key] = mats.push({ name: key, texture, color: tint }) - 1; };
  const han = family === 'han';
  color('wall', expanded ? (han ? P.peach : P.butter) : P.cream);
  color('trim', P.ivory); color('stone', P.sand); color('door', mix(P.teal, P.charcoal, expanded ? 0.1 : 0.32));
  // The canopy is a landmark colour in both source variants; retain its measured linear colour.
  M.canopy = mats.push({ name: 'original green or terracotta canopy', color: expanded
    ? [0.485, 0.159, 0.089, 1] : [0.283, 0.366, 0.181, 1] }) - 1;
  color('awningStripe', expanded ? P.peach : P.butter);
  color('roofEdge', mix(P.navy, P.teal, expanded ? 0.30 : 0.12), 0.85);
  color('metal', P.steel); color('dark', P.charcoal); color('brass', P.brass);
  color('pot', han ? P.clay : P.peach); color('leaf', P.sage, 0.66); color('leafLight', P.mint, 0.84);
  color('flower', expanded ? P.blush : P.butter); color('soil', P.charcoal, 0.62);
  color('tank', expanded && han ? P.sky : P.teal); color('lamp', P.butter, 1.15);
  color('brickChimney', P.clay);
  // The source is opaque, non-metallic green glass. Keep a full, clean pane in its exact colour.
  M.glass = mats.push({ name: 'original opaque mint glass', color: [0.347, 0.624, 0.558, 1] }) - 1;
  tex('roof', 0, expanded ? (han ? [1.1, 0.97, 0.85, 1] : [0.86, 1.1, 0.96, 1]) : [1, 1, 1, 1]);
  tex('wood', 1); tex('brick', 2); tex('sign', 3); tex('label', 4);
  return { M, mats };
}

const badge = (F, M, index, u, y, n, w, h) => F.label(M.label, u, y, n, w, h, [index % 4 * 64, Math.floor(index / 4) * 64, 64, 64]);

function window(F, M, u, y, w, h, dining = false, han = false) {
  const t = 0.065;
  F.box(M.glass, u, y, 0.092, w - 2 * t, h - 2 * t, 0.036);
  for (const s of [-1, 1]) {
    F.box(M.trim, u + s * (w - t) / 2, y, 0.045, t, h, 0.075);
    F.box(M.trim, u, y + s * (h - t) / 2, 0.045, w - 2 * t, t, 0.075);
  }
  F.box(M.trim, u, y, 0.120, 0.035, h - 2 * t, 0.024);
  F.box(M.trim, u, y - 0.048, 0.120, w - 2 * t, 0.035, 0.024);
  F.box(M.stone, u, y - h / 2 - 0.005, 0.105, w + 0.09, 0.07, 0.19);
  // Curtains and the dining shelf are in the frame's recess; most of the pane stays flat mint glass.
  for (const s of [-1, 1]) F.box(M.trim, u + s * (w / 2 - 0.11), y + 0.035, 0.115, 0.085, h - 0.17, 0.012);
  if (dining) {
    F.box(M.wood, u, y - h / 2 + 0.19, 0.142, w - 0.22, 0.035, 0.07);
    for (const s of [-1, 1]) {
      F.cyl(M.trim, u + s * w * 0.22, y - h / 2 + 0.25, 0.142, 0.069, 0.08, 'y');
      F.cyl(han ? M.pot : M.dark, u + s * w * 0.22, y - h / 2 + 0.295, 0.142, 0.055, 0.012, 'y');
    }
    F.box(M.brass, u - 0.07, y - h / 2 + 0.24, 0.149, 0.012, 0.09, 0.013);
    F.box(M.brass, u - 0.03, y - h / 2 + 0.24, 0.149, 0.012, 0.09, 0.013);
  }
}

function entrance(M, row, coreFront) {
  const { x, z } = row.entrance, F = face(x, z), depth = z - coreFront;
  // The original porch is retained; its short entry reveals carry the door to the catalog entrance.
  for (const s of [-1, 1]) box(M.wall, x + s * 0.565, 1.035, z - depth / 2 - 0.015, 0.13, 1.79, depth + 0.03);
  box(M.trim, x, 1.91, z - depth / 2, 1.26, 0.08, depth + 0.08);
  box(M.stone, x, 0.09, z - (depth + 0.15) / 2, 0.98, 0.18, depth - 0.15);
  box(M.stone, x, 0.06, z + 0.075, 1.10, 0.12, 0.32);
  box(M.stone, x, 0.14, z - 0.035, 0.98, 0.08, 0.23);
  box(M.brass, x, 0.183, z + 0.075, 0.90, 0.006, 0.025);
  box(M.wood, x, 0.185, z - 0.23, 0.70, 0.01, 0.18);
  for (let i = -2; i <= 2; i++) box(M.door, x + i * 0.12, 0.192, z - 0.23, 0.025, 0.004, 0.15);
  F.box(M.door, 0, 1.005, -0.030, 0.78, 1.65, 0.06);
  for (const s of [-1, 1]) F.box(M.trim, s * 0.435, 1.035, 0, 0.09, 1.79, 0.09);
  F.box(M.trim, 0, 1.885, 0, 0.96, 0.09, 0.09);
  for (const u of [-0.23, 0, 0.23]) F.box(M.brass, u, 1.005, 0.009, 0.012, 1.42, 0.012);
  for (const s of [-1, 1]) F.box(M.glass, s * 0.117, 1.29, 0.018, 0.185, 0.60, 0.012);
  F.box(M.wood, 0, 0.47, 0.018, 0.56, 0.31, 0.015);
  F.cyl(M.brass, 0.265, 1.02, 0.049, 0.014, 0.28, 'y');
  for (const y of [0.90, 1.14]) F.box(M.brass, 0.265, y, 0.030, 0.024, 0.024, 0.040);
  badge(F, M, 0, -0.13, 1.53, 0.030, 0.28, 0.16);
  // Both the lantern and number plaque are fixed to the porch's solid side reveals.
  F.box(M.dark, 0.565, 1.67, 0.048, 0.105, 0.25, 0.045);
  F.round(M.lamp, 0.565, 1.68, 0.083, 0.078, 0.17, 0.045, 0.009);
  for (const y of [1.58, 1.78]) F.box(M.dark, 0.565, y, 0.09, 0.12, 0.035, 0.08);
  badge(F, M, row.short.includes('-02-') ? 1 : 2, -0.565, 1.57, 0.054, 0.11, 0.17);
}

function backDoor(M, x, back) {
  const F = face(x, back, '-z');
  F.box(M.trim, 0, 0.965, 0.035, 0.81, 1.57, 0.08);
  F.box(M.door, 0, 0.905, 0.095, 0.65, 1.45, 0.06);
  for (const u of [-0.20, 0, 0.20]) F.box(M.brass, u, 0.905, 0.133, 0.012, 1.25, 0.012);
  F.box(M.wood, 0, 0.49, 0.143, 0.46, 0.34, 0.012);
  F.cyl(M.brass, 0.20, 0.96, 0.165, 0.015, 0.16, 'y');
  badge(F, M, 3, 0, 1.35, 0.142, 0.30, 0.17);
  F.box(M.stone, 0, 0.05, 0.105, 0.88, 0.10, 0.21);
  F.box(M.dark, 0.56, 1.51, 0.055, 0.11, 0.20, 0.06);
  F.box(M.lamp, 0.56, 1.51, 0.095, 0.075, 0.135, 0.035);
}

function airConditioner(M, x, y, back) {
  const F = face(x, back, '-z');
  for (const u of [-0.27, 0.27]) {
    F.box(M.metal, u, y - 0.26, 0.08, 0.045, 0.06, 0.16);
    F.box(M.metal, u, y - 0.19, 0.025, 0.045, 0.18, 0.04);
  }
  F.round(M.trim, 0, y, 0.09, 0.79, 0.46, 0.16, 0.025);
  F.cyl(M.dark, -0.16, y, 0.180, 0.163, 0.016, 'z', 12);
  F.cyl(M.metal, -0.16, y, 0.191, 0.052, 0.012, 'z');
  for (let i = -2; i <= 2; i++) F.box(M.metal, -0.16 + i * 0.05, y, 0.205, 0.010, 0.285, 0.012);
  for (let i = 0; i < 4; i++) F.box(M.dark, 0.245, y - 0.10 + i * 0.065, 0.177, 0.15, 0.012, 0.016);
  F.box(M.metal, 0.47, y - 0.34, 0.028, 0.035, 0.65, 0.035);
  F.box(M.metal, 0.425, y - 0.04, 0.028, 0.13, 0.035, 0.035);
}

function planter(M, x, z, large = false) {
  const r = large ? 0.18 : 0.135, h = large ? 0.30 : 0.23;
  cyl(M.pot, x, h / 2, z, r, h);
  cyl(M.pot, x, h - 0.015, z, r + 0.016, 0.05);
  cyl(M.soil, x, h + 0.012, z, r - 0.025, 0.012);
  for (let i = 0; i < 5; i++) {
    const angle = i / 5 * Math.PI * 2, xx = x + Math.cos(angle) * r * 0.42, zz = z + Math.sin(angle) * r * 0.42;
    box(M.leaf, xx, h + 0.13, zz, 0.018, 0.25, 0.018);
    const leaf = box(i % 2 ? M.leaf : M.leafLight, xx, h + 0.22 + i % 2 * 0.07, zz, 0.11, 0.18, 0.045);
    transform(leaf, { rotZ: i % 2 ? 25 : -25, rotY: i * 72, about: [xx, h + 0.22 + i % 2 * 0.07, zz] });
    if (i < 2) round(M.flower, xx, h + 0.34, zz, 0.07, 0.07, 0.065, 0.02);
  }
}

function bench(M, x, z, w = 1.0) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * (w / 2 - 0.12), 0.205, z, 0.055, 0.41, 0.29);
    box(M.dark, x + s * (w / 2 - 0.12), 0.58, z - 0.12, 0.04, 0.35, 0.04);
  }
  for (let i = 0; i < 3; i++) round(M.wood, x, 0.435, z - 0.10 + i * 0.10, w, 0.055, 0.085, 0.009);
  for (const y of [0.59, 0.71]) round(M.wood, x, y, z - 0.12, w, 0.09, 0.045, 0.009);
}

function windowBox(F, M, u, y, w, blossoms) {
  // The brackets reach the wall and carry the shallow planted tray just below the original sill.
  for (const s of [-1, 1]) {
    F.box(M.metal, u + s * w * 0.32, y - 0.08, 0.09, 0.035, 0.20, 0.035);
    F.box(M.metal, u + s * w * 0.32, y - 0.15, 0.14, 0.035, 0.035, 0.14);
  }
  F.round(M.pot, u, y, 0.135, w, 0.15, 0.17, 0.015);
  F.box(M.soil, u, y + 0.078, 0.135, w - 0.06, 0.012, 0.13);
  for (let i = 0; i < 5; i++) {
    const uu = u + (i - 2) * w / 6;
    F.box(i % 2 ? M.leafLight : M.leaf, uu, y + 0.13, 0.16, w / 6.5, 0.10 + i % 2 * 0.04, 0.12);
    if (blossoms && i % 2 === 0) F.round(M.flower, uu, y + 0.20, 0.17, 0.06, 0.055, 0.06, 0.012);
  }
}

function barrel(M, x, z, han) {
  box(M.stone, x, 0.06, z, 0.60, 0.12, 0.60);
  cyl(han ? M.pot : M.wood, x, 0.41, z, 0.32, 0.58, 'y', 8);
  for (const y of [0.23, 0.59]) cyl(han ? M.pot : M.brass, x, y, z, 0.326, 0.035, 'y', 8);
  cyl(han ? M.dark : M.wood, x, 0.715, z, 0.30, 0.03, 'y', 8);
  cyl(M.brass, x, 0.746, z, 0.04, 0.032, 'y', 8);
}

function menuBoard(M, x, z, index) {
  for (const s of [-1, 1]) {
    const p = box(M.wood, x + s * 0.20, 0.43, z, 0.035, 0.86, 0.07);
    transform(p, { rotX: -8, about: [x, 0, z] });
    transform(p, { move: [0, -p.box.min[1], 0] });
    box(M.wood, x + s * 0.20, 0.32, z - 0.15, 0.035, 0.64, 0.045);
  }
  box(M.wood, x, 0.49, z + 0.018, 0.46, 0.65, 0.045);
  cell(M.sign, x, 0.49, z + 0.045, 0.40, 0.59, '+z', [index * 128, 128, 128, 128], [512, 256]);
}

function drainpipes(M, cx, cz, w, d, height) {
  for (const [x, z] of [[cx - w / 2 - 0.035, cz - d / 2 + 0.08], [cx + w / 2 + 0.035, cz + d / 2 - 0.08]]) {
    cyl(M.roofEdge, x, height / 2 + 0.08, z, 0.031, height - 0.16, 'y', 8);
    for (const y of [0.45, height - 0.35]) box(M.metal, x, y, z, 0.082, 0.035, 0.082);
    box(M.roofEdge, x, 0.11, z, 0.09, 0.06, 0.08);
  }
}

function roofTank(M, cx, cz, w, d) {
  const x = cx + w * 0.29, z = cz - d * 0.23;
  for (const s of [-1, 1]) box(M.metal, x + s * 0.17, 4.325, z, 0.055, 0.13, 0.32);
  cyl(M.tank, x, 4.65, z, 0.29, 0.53, 'y', 12);
  for (const y of [4.42, 4.65, 4.88]) cyl(M.metal, x, y, z, 0.297, 0.025, 'y', 12);
  cyl(M.tank, x, 4.935, z, 0.105, 0.045, 'y');
  cyl(M.metal, x + 0.40, 4.56, z, 0.035, 0.60, 'y');
  box(M.metal, x + 0.29, 4.81, z, 0.24, 0.045, 0.045);
  const F = face(x, z + 0.298);
  badge(F, M, 10, 0, 4.65, 0.005, 0.19, 0.16);
}

export async function makeRestaurant(row, family) {
  const expanded = row.short.includes('-b-'), han = family === 'han';
  const { M, mats } = materials(family, expanded), textures = await commonTextures();
  const w = row.w - (expanded ? 0.775 : 0.5), d = row.d - (expanded ? 1.575 : 1.15);
  const cx = expanded ? -0.1375 : 0, cz = expanded ? -0.5375 : -0.325;
  const front = cz + d / 2, back = cz - d / 2, left = cx - w / 2, right = cx + w / 2;
  const top = expanded ? 4.13 : 2.63, canopyY = expanded ? 2.215 : 2.015;
  const signIndex = (expanded ? 2 : 0) + (han ? 0 : 1);

  box(M.stone, cx, 0.10, cz, w + 0.15, 0.16, d + 0.15);
  box(M.wall, cx, (top + 0.18) / 2, cz, w, top - 0.18, d);
  // A modest tiled plinth follows the original walls, without adding a surrounding paved base.
  for (const s of [-1, 1]) {
    box(M.brick, cx, 0.325, cz + s * (d / 2 + 0.008), w, 0.29, 0.016, { uv: 1.9 });
    box(M.brick, cx + s * (w / 2 + 0.008), 0.325, cz, 0.016, 0.29, d, { uv: 1.9 });
    box(M.trim, cx, 0.49, cz + s * (d / 2 + 0.017), w + 0.015, 0.045, 0.025);
    box(M.trim, cx + s * (w / 2 + 0.017), 0.49, cz, 0.025, 0.045, d);
  }
  if (expanded) {
    box(M.roofEdge, cx, 4.195, cz, w + 0.4, 0.13, d + 0.4);
    for (const s of [-1, 1]) {
      box(M.wall, cx + s * (w / 2 + 0.20), 4.27, cz, 0.10, 0.28, d + 0.4);
      box(M.wall, cx, 4.27, cz + s * (d / 2 + 0.20), w + 0.4, 0.28, 0.10);
      box(M.trim, cx + s * (w / 2 + 0.20), 4.415, cz, 0.10, 0.03, d + 0.4);
      box(M.trim, cx, 4.415, cz + s * (d / 2 + 0.20), w + 0.4, 0.03, 0.10);
    }
    const sx = cx - w * 0.25, sz = cz - d * 0.20, sw = w * 0.36, sd = d * 0.55;
    box(M.stone, sx, 4.22, sz, sw + 0.15, 0.16, sd + 0.15);
    box(M.wall, sx, 4.625, sz, sw, 0.65, sd);
    rooftopGable(M, sx, sz, sw + 0.4, sd + 0.4, row.h);
    const shedFace = face(sx, sz + sd / 2);
    shedFace.box(M.door, 0.20, 4.605, 0.012, 0.42, 0.55, 0.024);
    for (let i = 0; i < 3; i++) shedFace.box(M.metal, 0.20, 4.48 + i * 0.10, 0.032, 0.30, 0.025, 0.025);
    roofTank(M, cx, cz, w, d);
    // Original B wraps its terracotta canopy around the right-hand side and has two thin front posts.
    box(M.canopy, cx, canopyY, front + 0.65, w + 0.45, 0.13, 1.35);
    box(M.canopy, right + 0.20, canopyY, cz - 0.025, 0.65, 0.13, d + 0.25);
    for (const s of [-1, 1]) box(M.wood, cx + s * (w / 2 + 0.125), 1.075, front + 1.225, 0.10, 2.15, 0.10);
  } else {
    hipRoof(M, row.w, row.d - 0.65);
    const chimneyX = cx - w * 0.30, chimneyZ = cz - d * 0.20;
    box(M.brickChimney, chimneyX, 3.315, chimneyZ, 0.25, 0.27, 0.30);
    box(M.trim, chimneyX, row.h - 0.04, chimneyZ, 0.40, 0.08, 0.40);
    box(M.dark, chimneyX, 3.45, chimneyZ + 0.152, 0.17, 0.035, 0.008);
    box(M.canopy, cx, canopyY, front + 0.43, w + 0.20, 0.13, 0.90);
  }

  // A few inset awning stripes leave the original canopy colour dominant.
  const canopyDepth = expanded ? 1.35 : 0.90, canopyZ = front + (expanded ? 0.65 : 0.43);
  for (let i = -3; i <= 3; i++) box(M.awningStripe, cx + i * (w / 7), canopyY + 0.068, canopyZ, 0.085, 0.006, canopyDepth - 0.025);
  const frontF = face(cx, front);
  window(frontF, M, -w * 0.31, 1.155, w * 0.24 + 0.13, 1.21, true, han);
  window(frontF, M, w * 0.30, 1.155, w * 0.24 + 0.13, 1.21, true, han);
  if (expanded) for (const u of [-w * 0.31, 0, w * 0.30]) window(frontF, M, u, 3.555, w * 0.20 + 0.13, 0.75);
  if (expanded) {
    for (const u of [-w * 0.31, w * 0.30]) windowBox(frontF, M, u, 3.055, 0.80, han);
  } else {
    windowBox(face(right, cz + d * 0.22, '+x'), M, 0, 0.52, 0.59, han);
  }
  for (const zz of [cz - d * 0.27, cz + d * 0.22]) window(face(right, zz, '+x'), M, 0, 1.14, 0.78, 0.98);
  entrance(M, row, front);
  backDoor(M, cx - w * 0.29, back);

  // Keep the original signboard position immediately above the canopy, fixed back to the front wall.
  const signY = expanded ? 2.705 : 2.545, signZ = front + 0.395;
  for (const s of [-1, 1]) box(M.dark, cx + s * 0.57, signY, front + 0.18, 0.035, 0.30, 0.36);
  round(M.door, cx, signY, signZ, 1.65, 0.75, 0.09, 0.018);
  cell(M.sign, cx, signY, signZ + 0.051, 1.57, 0.66, '+z', [han ? 0 : 256, expanded ? 64 : 0, 256, 64], [512, 256]);
  for (const s of [-1, 1]) {
    box(M.dark, cx + s * 0.58, signY + 0.395, signZ, 0.10, 0.05, 0.10);
    box(M.lamp, cx + s * 0.58, signY + 0.362, signZ + 0.024, 0.07, 0.016, 0.06);
  }

  airConditioner(M, cx + w * 0.22, expanded ? 2.62 : 1.90, back);
  drainpipes(M, cx, cz, w, d, top - 0.02);
  // Original front barrel and threshold blocks, with a menu and seating to make the shopfront lived-in.
  barrel(M, cx - w * 0.32, front + 0.574, han);
  menuBoard(M, cx - w * 0.44, front + 0.46, signIndex);
  bench(M, cx + w * 0.31, front + 0.49, expanded ? 1.15 : 0.98);
  planter(M, cx + w * 0.44, front + (expanded ? 0.92 : 0.58));
  if (expanded) planter(M, cx - w * 0.43, front + 1.06, true);
  const rear = face(cx + w * 0.39, back, '-z');
  rear.round(M.door, 0, 0.255, 0.12, 0.29, 0.51, 0.20, 0.018);
  rear.box(M.dark, 0, 0.52, 0.12, 0.31, 0.035, 0.22);
  badge(rear, M, 8, 0, 0.31, 0.226, 0.18, 0.18);
  badge(frontF, M, han ? 6 : 7, w * 0.43, 1.82, 0.012, 0.23, 0.25);
  if (expanded) {
    const upper = face(cx + w * 0.43, front);
    badge(upper, M, 5, 0, 2.82, 0.015, 0.28, 0.28);
  }

  return { materials: mats, textures, bake: { strength: 0.15 } };
}
