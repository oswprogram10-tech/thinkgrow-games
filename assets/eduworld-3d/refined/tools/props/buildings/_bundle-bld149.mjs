// C24 community-service buildings.  The two A models retain the low hipped
// shell; the two B models retain the broad terrace and offset rooftop room.
// The family maker is shared so each A/B pair has the same construction logic
// while its colour, sign, and street life are deliberately distinct.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, brickTexture, roofTexture } from '../../style.mjs';

const rgb = (c, k = 1, a = 1) => [...c.map((v) => (v / 255) * k), a];
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const soft = { seg: 1, res: 0.42 };
const tube = (m, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, length, { axis, seg, res: 0.48 });
const round = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, soft);
const font = 'WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif';
const css = (c) => `rgb(${c.join(',')})`;

function quad(material, points, uvScale = 2.4) {
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  const n0 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n0) || 1, flip = n0[1] < 0, n = n0.map((v) => (flip ? -v : v) / len);
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  allParts().push({ material, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap((p) => [p[0] / uvScale, (p[2] + p[1] * 0.55) / uvScale]),
    indices: flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], box: { min, max } });
}

function triangle(material, points, uvScale = 2.4) {
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  const n0 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n0) || 1, flip = n0[1] < 0, n = n0.map((v) => (flip ? -v : v) / len);
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  allParts().push({ material, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap((p) => [p[0] / uvScale, (p[2] + p[1] * 0.55) / uvScale]),
    indices: flip ? [0, 2, 1] : [0, 1, 2], box: { min, max } });
}

function hipRoof(M, cx, w, front, back, eaveY, topY, ridgeZ, ridgeHalf) {
  const x = w / 2;
  // Broad front/back slopes and the two short hip ends retain the source's
  // shallow, recognisable hipped roof rather than changing it to a gable.
  quad(M.roof, [[cx - x, eaveY, front], [cx + x, eaveY, front], [cx + ridgeHalf, topY, ridgeZ], [cx - ridgeHalf, topY, ridgeZ]]);
  quad(M.roof, [[cx + x, eaveY, back], [cx - x, eaveY, back], [cx - ridgeHalf, topY, ridgeZ], [cx + ridgeHalf, topY, ridgeZ]]);
  triangle(M.roof, [[cx - x, eaveY, back], [cx - x, eaveY, front], [cx - ridgeHalf, topY, ridgeZ]]);
  triangle(M.roof, [[cx + x, eaveY, front], [cx + x, eaveY, back], [cx + ridgeHalf, topY, ridgeZ]]);
  // Thin eave boards stop exactly at the roof's authored bounds.
  box(M.roofEdge, cx, eaveY, front - 0.04, w, 0.12, 0.08);
  box(M.roofEdge, cx, eaveY, back + 0.04, w, 0.12, 0.08);
  box(M.roofEdge, cx - x + 0.04, eaveY, (front + back) / 2, 0.08, 0.12, front - back - 0.08);
  box(M.roofEdge, cx + x - 0.04, eaveY, (front + back) / 2, 0.08, 0.12, front - back - 0.08);
}

function atlasDecal(material, x, y, z, w, h, facing, index, cols, rows) {
  const p = decal(material, x, y, z, w, h, facing);
  const cw = 1 / cols, ch = 1 / rows, u = (index % cols) * cw, v = Math.floor(index / cols) * ch;
  p.uvs = [u, v + ch, u + cw, v + ch, u + cw, v, u, v];
  return p;
}

let textureCache;
async function bundleTextures() {
  if (textureCache) return textureCache;
  const signColors = [P.teal, P.navy, P.clay, mix(P.sage, P.teal, 0.25)];
  const signs = ['자원봉사센터', '자원봉사센터', '무료급식소', '무료급식소'];
  const sub = ['함께 만드는 따뜻한 동네', '나눔 · 상담 · 연결', '따뜻한 한 끼 나눔', '오늘도 정성껏 준비해요'];
  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs.map((title, i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 128, c = signColors[i];
    return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${css(c)}"/><rect x="5" y="5" width="246" height="118" rx="8" fill="none" stroke="${css(P.ivory)}" stroke-width="4"/><circle cx="31" cy="54" r="21" fill="${css(P.butter)}"/><path d="M17 57q14 18 28 0M21 47q4-11 9 0M32 47q5-11 10 0" fill="none" stroke="${css(c)}" stroke-width="4"/><text x="151" y="58" text-anchor="middle" font-family="${font}" font-weight="700" font-size="28" fill="${css(P.ivory)}">${title}</text><text x="151" y="91" text-anchor="middle" font-family="${font}" font-size="13" fill="${css(P.butter)}">${sub[i]}</text><path d="M54 107H235" stroke="${css(P.brass)}" stroke-width="3"/></g>`;
  }).join('')}</svg>`;
  const labels = [
    ['영업중', '어서오세요'], ['나눔', '상담 안내'], ['급식', '오늘의 식단'], ['직원', '관계자 전용'],
    ['11-11', '봉사센터'], ['12-12', '무료급식'], ['출입구', '천천히'], ['분리수거', '깨끗한 동네'],
    ['자원', '함께해요'], ['한 끼', '따뜻하게'], ['물품', '기부함'], ['안내', '09:00–18:00'],
    ['조리실', '직원 전용'], ['식판', '반납함'], ['감사', '또 만나요'], ['안전', '미끄럼 주의'],
  ];
  const labelSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${css(P.ivory)}"/>${labels.map(([a, b], i) => {
    const x = (i % 4) * 64, y = Math.floor(i / 4) * 64, bg = [P.teal, P.navy, P.clay, P.sage][i % 4];
    return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="60" height="60" rx="5" fill="${css(bg)}"/><rect x="5" y="5" width="54" height="54" rx="3" fill="none" stroke="${css(P.butter)}" stroke-width="2"/><text x="32" y="28" text-anchor="middle" font-family="${font}" font-size="${a.length > 3 ? 10 : 15}" font-weight="700" fill="${css(P.ivory)}">${a}</text><text x="32" y="47" text-anchor="middle" font-family="${font}" font-size="9" fill="${css(P.ivory)}">${b}</text></g>`;
  }).join('')}</svg>`;
  textureCache = [
    await roofTexture(mix(P.navy, P.charcoal, 0.18), { rows: 7, size: 256, seed: 149 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 149 }),
    await brickTexture(P.clay, { size: 128, rows: 8, mortar: P.sand, seed: 149 }),
    await drawing(signSvg, 512, 256),
    await drawing(labelSvg, 256, 256),
  ];
  return textureCache;
}

const front = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const side = (m, x, y, z, w, h, d) => box(m, x, y, z, d, h, w);

function framedWindow(M, x, y, z, w, h, goods = false) {
  const t = 0.065;
  front(M.glass, x, y, z, w - 2 * t, h - 2 * t, 0.018);
  for (const s of [-1, 1]) {
    front(M.trim, x + s * (w - t) / 2, y, z + 0.045, t, h, 0.085);
    front(M.trim, x, y + s * (h - t) / 2, z + 0.045, w, t, 0.085);
  }
  front(M.trim, x, y, z + 0.050, 0.035, h - 2 * t, 0.035);
  front(M.trim, x, y - 0.06, z + 0.052, w - 2 * t, 0.032, 0.035);
  front(M.stone, x, y - h / 2 - 0.075, z + 0.04, w + 0.16, 0.07, 0.17);
  if (goods) {
    // The source glass is opaque, so the little display pieces are offset a
    // few centimetres toward the street and remain visible without z-fighting.
    front(M.wood, x, y - h * 0.30, z + 0.105, w - 0.20, 0.035, 0.07);
    for (const s of [-1, 1]) {
      tube(M.goodsLight, x + s * w * 0.23, y - h * 0.18, z + 0.125, 0.07, 0.035, 'y', 8);
      tube(M.goodsWarm, x + s * w * 0.23, y - h * 0.12, z + 0.125, 0.055, 0.025, 'y', 8);
    }
    round(M.goodsWarm, x, y - h * 0.17, z + 0.12, 0.14, 0.22, 0.10, 0.012);
  }
}

function sideWindow(M, x, y, z, w, h, right = true) {
  side(M.glass, x, y, z, w - 0.12, h - 0.12, 0.018);
  for (const s of [-1, 1]) {
    side(M.trim, x, y, z + s * (w - 0.065) / 2, w > 0 ? 0.065 : 0.065, h, 0.09);
    side(M.trim, x, y + s * (h - 0.065) / 2, z, w, 0.065, 0.09);
  }
  side(M.trim, x, y, z, 0.035, h - 0.12, 0.035);
  side(M.stone, x, y - h / 2 - 0.075, z, w + 0.15, 0.07, 0.17);
  // A small curtain and shelf are raised just outside the opaque pane.
  side(M.wood, x, y - h * 0.28, z, w - 0.16, 0.035, 0.10);
  side(M.goodsLight, x, y - h * 0.10, z - 0.18, 0.10, 0.16, 0.12);
}

function door(M, row, bodyFront, bodyBack, expanded, family) {
  const x = row.entrance.x || 0;
  const faceZ = bodyFront + 0.045;
  // The marker is the approach point; the leaf is seated in the original
  // front wall, with the shallow step running toward the marker.
  front(M.trim, x, 1.05, faceZ, 1.08, 2.08, 0.12);
  for (const s of [-1, 1]) {
    const leafX = x + s * 0.207;
    front(M.door, leafX, 1.02, faceZ + 0.07, 0.405, 1.90, 0.045);
    front(M.brass, leafX, 1.02, faceZ + 0.098, 0.022, 1.69, 0.018);
    front(M.brass, leafX - s * 0.145, 1.03, faceZ + 0.101, 0.018, 1.68, 0.016);
    front(M.brass, leafX + s * 0.145, 1.03, faceZ + 0.101, 0.018, 1.68, 0.016);
    front(M.brass, leafX + s * 0.12, 1.03, faceZ + 0.12, 0.025, 0.25, 0.025);
  }
  front(M.brass, x, 0.32, faceZ + 0.13, 0.70, 0.035, 0.022);
  front(M.stone, x, 0.07, bodyFront + 0.16, 1.18, 0.14, 0.28);
  front(M.stone, x, 0.045, bodyFront + 0.39, 1.30, 0.09, 0.18);
  // A wall lamp and a number plate are on the door surround, not floating.
  front(M.dark, x + 0.64, 1.78, faceZ + 0.07, 0.11, 0.22, 0.05);
  round(M.lamp, x + 0.64, 1.78, faceZ + 0.11, 0.09, 0.15, 0.045, 0.012);
  atlasDecal(M.label, x - 0.24, 1.77, faceZ + 0.14, 0.31, 0.16, '+z', family === 'volunteer' ? (expanded ? 4 : 0) : (expanded ? 5 : 1), 4, 4);
  atlasDecal(M.label, x + 0.62, 2.03, faceZ + 0.14, 0.30, 0.15, '+z', family === 'volunteer' ? (expanded ? 8 : 4) : (expanded ? 9 : 5), 4, 4);
}

function canopyAndSign(M, row, bodyFront, expanded, family) {
  const D = row.d, W = row.w, cz = D / 2 - 0.50, cw = Math.min(W * 0.70, W - 1.2);
  const canopyY = 2.15, bodyTop = expanded ? 3.08 : 3.28;
  roundedBox(M.canopy, 0, canopyY, cz, cw, 0.13, 1.0, 0.025, { seg: 1, res: 0.45 });
  const signIndex = family === 'volunteer' ? (expanded ? 1 : 0) : (expanded ? 3 : 2);
  const panelBottom = canopyY + 0.08, panelTop = bodyTop - 0.02;
  const panelH = panelTop - panelBottom, panelY = (panelTop + panelBottom) / 2, panelW = 1.78;
  // Keep this landmark tight to the wall. The earlier deep panel stood proud
  // enough to read as a floating box and competed with the roof eave.
  const panelZ = bodyFront + 0.002, panelFront = bodyFront + 0.008;
  front(M.signPanel, 0, panelY, panelZ, panelW, panelH, 0.012);
  // White civic-building emblem on the tall teal panel above the canopy.
  front(M.emblem, 0, panelTop - 0.19, panelFront + 0.005, 0.43, 0.035, 0.008);
  front(M.emblem, 0, panelTop - 0.38, panelFront + 0.005, 0.43, 0.035, 0.008);
  for (const ex of [-0.15, 0, 0.15]) front(M.emblem, ex, panelTop - 0.28, panelFront + 0.005, 0.035, 0.18, 0.008);
  const signY = panelBottom + 0.235;
  front(M.signFrame, 0, signY, panelFront + 0.010, 1.68, 0.39, 0.014);
  atlasDecal(M.sign, 0, signY, panelFront + 0.019, 1.60, 0.34, '+z', signIndex, 2, 2);
}

function backDoor(M, row, bodyBack, family) {
  const x = row.w * 0.27, z = bodyBack + 0.05;
  front(M.trim, x, 1.02, z, 0.96, 1.90, 0.09);
  front(M.door, x, 0.98, z + 0.06, 0.74, 1.74, 0.045);
  front(M.glass, x, 1.48, z + 0.095, 0.52, 0.46, 0.014);
  front(M.trim, x, 1.48, z + 0.11, 0.03, 0.48, 0.025);
  front(M.brass, x - 0.25, 1.00, z + 0.12, 0.025, 0.22, 0.025);
  front(M.stone, x, 0.06, bodyBack + 0.12, 1.12, 0.12, 0.24);
  atlasDecal(M.label, x, 1.78, z + 0.13, 0.28, 0.16, '+z', family === 'volunteer' ? 12 : 13, 4, 4);
}

function drainsAndAC(M, row, bodyFront, bodyBack, top, expanded) {
  const W = row.w, D = row.d;
  const corners = [[-W / 2 + 0.08, bodyBack + 0.06], [W / 2 - 0.08, bodyBack + 0.06]];
  for (const [x, z] of corners) {
    tube(M.roofEdge, x, (top + 0.11) / 2, z, 0.03, top - 0.11, 'y', 8);
    for (const y of [0.48, top * 0.55, top - 0.28]) front(M.metal, x, y, z + 0.02, 0.08, 0.035, 0.08);
    tube(M.roofEdge, x, 0.08, z + 0.05, 0.03, 0.10, 'z', 8);
  }
  // A wall-mounted condenser touches the right side; all supports terminate
  // on the wall instead of hanging in space.
  const sx = W / 2 - 0.13, sz = bodyBack + D * 0.36, sy = expanded ? 1.72 : 1.48;
  side(M.metal, sx, sy - 0.27, sz, 0.045, 0.07, 0.20);
  side(M.metal, sx, sy - 0.18, sz, 0.045, 0.20, 0.04);
  side(M.trim, sx, sy, sz, 0.78, 0.45, 0.17);
  tube(M.dark, sx + 0.09, sy, sz, 0.15, 0.016, 'x', 10);
  for (let i = -2; i <= 2; i++) side(M.metal, sx + 0.105, sy, sz + i * 0.05, 0.012, 0.27, 0.012);
  for (let i = 0; i < 4; i++) side(M.dark, sx + 0.09, sy - 0.11 + i * 0.06, sz + 0.25, 0.15, 0.012, 0.016);
}

function plant(M, x, z, scale = 1, flower = false) {
  const h = 0.25 * scale, r = 0.14 * scale;
  tube(M.pot, x, h / 2, z, r, h, 'y', 8);
  tube(M.pot, x, h + 0.01, z, r + 0.018, 0.04, 'y', 8);
  tube(M.soil, x, h + 0.035, z, r * 0.72, 0.014, 'y', 8);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    round(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * 0.07 * scale, h + 0.15 * scale, z + Math.sin(a) * 0.07 * scale, 0.11 * scale, 0.18 * scale, 0.075 * scale, 0.018);
    if (flower && i < 2) round(M.flower, x + Math.cos(a) * 0.07 * scale, h + 0.28 * scale, z + Math.sin(a) * 0.07 * scale, 0.055 * scale, 0.055 * scale, 0.05 * scale, 0.012);
  }
}

function bench(M, x, z, width = 1.08) {
  for (const s of [-1, 1]) {
    front(M.dark, x + s * width * 0.38, 0.22, z, 0.05, 0.44, 0.22);
    front(M.dark, x + s * width * 0.38, 0.62, z - 0.12, 0.04, 0.38, 0.04);
  }
  for (let i = 0; i < 3; i++) front(M.wood, x, 0.43, z - 0.12 + i * 0.085, width, 0.055, 0.08);
  for (const y of [0.60, 0.72]) front(M.wood, x, y, z - 0.15, width, 0.085, 0.04);
}

function bin(M, x, z) {
  round(M.accent, x, 0.29, z, 0.34, 0.58, 0.30, 0.03);
  front(M.metal, x, 0.60, z, 0.37, 0.06, 0.32);
  front(M.dark, x, 0.48, z + 0.16, 0.18, 0.06, 0.02);
  atlasDecal(M.label, x, 0.30, z + 0.161, 0.22, 0.22, '+z', 7, 4, 4);
}

function bicycleRack(M, x, z) {
  for (const s of [-1, 1]) {
    tube(M.metal, x + s * 0.20, 0.16, z, 0.018, 0.32, 'y', 8);
    tube(M.metal, x + s * 0.20, 0.16, z + 0.10, 0.018, 0.32, 'z', 8);
  }
  tube(M.metal, x, 0.30, z + 0.10, 0.018, 0.44, 'x', 8);
}

function rooftopTank(M, x, z, baseY, scale = 1) {
  const r = 0.25 * scale, h = 0.48 * scale;
  for (const dx of [-r * 0.62, r * 0.62]) front(M.metal, x + dx, baseY + 0.06, z, 0.045, 0.12, 0.28 * scale);
  tube(M.tank, x, baseY + 0.06 + h / 2, z, r, h, 'y', 10);
  for (const y of [baseY + 0.08, baseY + h + 0.04]) tube(M.metal, x, y, z, r + 0.008, 0.025, 'y', 10);
  tube(M.tank, x, baseY + h + 0.085, z, r * 0.38, 0.05, 'y', 8);
  tube(M.metal, x + r + 0.13, baseY + h * 0.52, z, 0.028, h + 0.10, 'y', 8);
  front(M.metal, x + r * 0.82, baseY + h * 0.78, z, 0.18, 0.04, 0.05);
  atlasDecal(M.label, x, baseY + h * 0.52, z + r + 0.012, 0.16, 0.13, '+z', 5, 4, 4);
}

function materialsFor(family, expanded) {
  const volunteer = family === 'volunteer';
  const look = volunteer
    ? expanded ? { wall: P.peach, roof: P.navy, canopy: [56, 124, 104], accent: P.navy, pot: P.clay, flower: P.blush, interior: P.butter }
      : { wall: P.mint, roof: P.navy, canopy: [96, 140, 62], accent: P.teal, pot: P.clay, flower: P.butter, interior: P.cream }
    : expanded ? { wall: mix(P.sage, P.teal, 0.30), roof: P.navy, canopy: [48, 118, 112], accent: P.teal, pot: P.teal, flower: P.blush, interior: P.mint }
      : { wall: P.butter, roof: P.navy, canopy: [110, 136, 52], accent: P.clay, pot: P.clay, flower: P.blush, interior: P.cream };
  const materials = [];
  const M = {};
  const color = (key, c, k = 1, a = 1) => { M[key] = materials.push({ name: key, color: rgb(c, k, a) }) - 1; };
  const tex = (key, i) => { M[key] = materials.push({ name: key, texture: i }) - 1; };
  color('wall', look.wall); color('trim', P.ivory); color('stone', P.sand, 0.88);
  color('roofEdge', mix(P.navy, P.charcoal, 0.22), 0.94); color('canopy', look.canopy);
  color('door', volunteer ? (expanded ? [38, 66, 91] : [34, 91, 83]) : (expanded ? [53, 57, 90] : [112, 49, 42]));
  color('glass', [88, 159, 142]); color('metal', mix(P.warmGrey, P.charcoal, 0.34)); color('dark', P.charcoal);
  color('brass', P.brass, 0.88); color('lamp', P.butter, 1.10); color('interior', look.interior);
  color('goodsWarm', volunteer ? P.clay : P.butter); color('goodsLight', volunteer ? P.cream : P.sky);
  color('accent', look.accent); color('pot', look.pot); color('soil', mix(P.charcoal, P.sand, 0.20));
  color('leaf', P.sage); color('leafLight', P.mint); color('flower', look.flower); color('tank', volunteer ? P.sky : P.teal);
  // The source landmark uses a deep teal panel; keep it distinctly darker
  // than the pastel wall so the civic emblem reads from the street.
  color('signPanel', [34, 91, 86]); color('emblem', P.ivory);
  tex('roof', 0); tex('wood', 1); tex('brick', 2); tex('sign', 3); tex('label', 4);
  M.signFrame = M.trim;
  return { M, materials };
}

function baseWalls(M, row, expanded) {
  const W = row.w, D = row.d, H = row.h;
  if (!expanded) {
    const bodyFront = D / 2 - 0.51, bodyBack = -D / 2 + 0.175, bodyW = W - 0.35, bodyTop = 3.28;
    box(M.stone, 0, 0.09, (bodyFront + bodyBack) / 2, bodyW + 0.15, 0.18, bodyFront - bodyBack + 0.15);
    box(M.wall, 0, (0.18 + bodyTop) / 2, (bodyFront + bodyBack) / 2, bodyW, bodyTop - 0.18, bodyFront - bodyBack, { uv: 2.0 });
    box(M.brick, 0, 0.30, bodyFront + 0.008, bodyW, 0.22, 0.016, { uv: 1.7 });
    box(M.brick, 0, 0.30, bodyBack - 0.008, bodyW, 0.22, 0.016, { uv: 1.7 });
    for (const s of [-1, 1]) box(M.brick, s * (bodyW / 2 + 0.008), 0.30, (bodyFront + bodyBack) / 2, 0.016, 0.22, bodyFront - bodyBack, { uv: 1.7 });
    return { bodyFront, bodyBack, bodyW, bodyTop, roofFront: D / 2, roofBack: -D / 2, H };
  }
  const bodyFront = D / 2 - 0.51, bodyBack = -D / 2, bodyW = W - 0.35, bodyTop = 3.08;
  box(M.stone, 0, 0.09, (bodyBack + bodyFront + 0.15) / 2, bodyW + 0.15, 0.18, bodyFront + 0.15 - bodyBack);
  // The back wall face sits 2 cm inside the footprint so the brick band can stand proud of it (no z-fighting streaks).
  box(M.wall, 0, (0.18 + bodyTop) / 2, (bodyFront + bodyBack + 0.02) / 2, bodyW, bodyTop - 0.18, bodyFront - bodyBack - 0.02, { uv: 2.0 });
  box(M.brick, 0, 0.30, bodyFront + 0.008, bodyW, 0.22, 0.016, { uv: 1.7 });
  box(M.brick, 0, 0.30, bodyBack + 0.0085, bodyW, 0.22, 0.016, { uv: 1.7 });
  for (const s of [-1, 1]) box(M.brick, s * (bodyW / 2 + 0.008), 0.30, (bodyFront + bodyBack) / 2, 0.016, 0.22, bodyFront - bodyBack, { uv: 1.7 });
  // The expanded form keeps its broad, parapeted roof terrace around the
  // raised rear room, just as in the source silhouette.
  const terraceFront = D / 2;
  box(M.roof, 0, 3.14, (terraceFront + bodyBack) / 2, W, 0.12, terraceFront - bodyBack);
  for (const s of [-1, 1]) {
    box(M.trim, s * (W / 2 - 0.05), 3.34, (terraceFront + bodyBack) / 2, 0.10, 0.28, terraceFront - bodyBack);
    box(M.trim, 0, 3.34, bodyBack + 0.05, W, 0.28, 0.10);
    box(M.trim, 0, 3.34, terraceFront - 0.05, W, 0.28, 0.10);
  }
  const upperW = W * 0.55 - 0.125, upperD = D * 0.60 - 0.57, upperX = -W * 0.20 + 0.10, upperZ = -1.075;
  box(M.stone, upperX, 3.26, upperZ, upperW + 0.15, 0.12, upperD + 0.15);
  box(M.wall, upperX, (3.32 + 4.47) / 2, upperZ, upperW, 1.15, upperD, { uv: 1.8 });
  const upperFront = upperZ + upperD / 2, upperBack = upperZ - upperD / 2;
  // The small, even eave is measured from the rooftop room itself; all four
  // hip planes meet above that block, with the ridge centred on its footprint.
  const eave = 0.12;
  hipRoof(M, upperX, upperW + eave * 2, upperFront + eave, upperBack - eave, 4.47, H, upperZ, upperW * 0.265);
  return { bodyFront, bodyBack, bodyW, bodyTop, roofFront: bodyFront, roofBack: bodyBack, H, upperX, upperZ, upperW, upperD, upperFront, upperBack };
}

function buildFamily(row, family) {
  return (async () => {
    const expanded = /-b-v1$/.test(row.short), { M, materials } = materialsFor(family, expanded), textures = await bundleTextures();
    const base = baseWalls(M, row, expanded);
    if (!expanded) {
      hipRoof(M, 0, row.w, base.roofFront, base.roofBack, 3.28, row.h, -0.35, row.w * 0.247);
      // Two low roof vents and a small chimney retain the low A silhouette.
      for (const x of [-1.25, 0.95]) {
        round(M.roofEdge, x, 3.49, -2.66, 0.34, 0.16, 0.28, 0.025);
        front(M.metal, x, 3.58, -2.66, 0.24, 0.025, 0.19);
      }
      const chimneyX = -row.w * 0.31;
      box(M.accent, chimneyX, 3.55, -2.66, 0.25, 0.34, 0.27);
      box(M.trim, chimneyX, 3.73, -2.66, 0.36, 0.07, 0.36);
    } else {
      // The rooftop room is the B landmark; its two upper windows stay small
      // so the altered structure remains a solid offset box like the source.
      framedWindow(M, base.upperX - base.upperW * 0.22, 3.72, base.upperFront + 0.025, base.upperW * 0.28, 0.56, false);
      framedWindow(M, base.upperX + base.upperW * 0.24, 3.72, base.upperFront + 0.025, base.upperW * 0.28, 0.56, false);
      sideWindow(M, base.upperX + base.upperW / 2 - 0.02, 3.72, base.upperZ - 0.35, base.upperD * 0.32, 0.56, true);
      const terraceX = row.w / 2 - 0.66, terraceZ = -0.92;
      rooftopTank(M, terraceX, terraceZ, 3.20, 0.90);
      for (const x of [terraceX - 0.72, terraceX + 0.05]) {
        round(M.roofEdge, x, 3.31, terraceZ + 0.65, 0.30, 0.16, 0.24, 0.02);
        front(M.metal, x, 3.40, terraceZ + 0.65, 0.22, 0.025, 0.16);
      }
    }
    const winY = expanded ? 1.33 : 1.33, winH = 1.20, winW = expanded ? 1.24 : 1.42;
    framedWindow(M, -row.w * 0.28, winY, base.bodyFront + 0.025, winW, winH, true);
    framedWindow(M, row.w * 0.28, winY, base.bodyFront + 0.025, winW, winH, true);
    sideWindow(M, row.w / 2 - 0.085, 1.30, base.bodyBack + (base.bodyFront - base.bodyBack) * 0.62, 0.88, 1.02, true);
    sideWindow(M, -row.w / 2 + 0.085, 1.30, base.bodyBack + (base.bodyFront - base.bodyBack) * 0.35, 0.88, 1.02, false);
    door(M, row, base.bodyFront, base.bodyBack, expanded, family);
    canopyAndSign(M, row, base.bodyFront, expanded, family);
    // No back door: the original back wall is plain (an inward-facing door here showed as a flat panel).
    drainsAndAC(M, row, base.bodyFront, base.bodyBack, expanded ? 3.08 : 3.28, expanded);
    const streetZ = Math.min(row.d / 2 - 0.23, base.bodyFront + 0.31);
    bench(M, -row.w * 0.30, streetZ - 0.08, expanded ? 1.20 : 1.05);
    plant(M, row.w * 0.42, streetZ, expanded ? 0.92 : 0.82, true);
    plant(M, -row.w * 0.43, streetZ - 0.02, expanded ? 0.78 : 0.68, false);
    bin(M, -row.w * 0.42, streetZ - 0.02);
    bicycleRack(M, row.w * 0.34, streetZ - 0.10);
    // A small wall notice gives the two roles a readable street identity.
    atlasDecal(M.label, row.w * 0.40, 1.78, base.bodyFront + 0.09, 0.42, 0.30, '+z', family === 'volunteer' ? (expanded ? 8 : 4) : (expanded ? 9 : 5), 4, 4);
    return { materials, textures, bake: { strength: 0.15 } };
  })();
}

export function makeVolunteer(row) { return buildFamily(row, 'volunteer'); }
export function makeMeal(row) { return buildFamily(row, 'meal'); }
