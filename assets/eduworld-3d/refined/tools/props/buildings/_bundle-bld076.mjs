import { allParts, box, roundedBox, cylinder, decal, prism } from '../../kit.mjs';
import { PALETTE as P, roofTexture, woodTexture, drawing } from '../../style.mjs';

const linear = (c) => [...c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }), 1];
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const B = (m, x, y, z, w, h, d, options) => box(m, x, y, z, w, h, d, options);
const C = (m, x, y, z, r, h, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, h, { axis, seg, res: 0.12 });
const soft = (m, x, y, z, w, h, d, r = 0.02) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 0.16 });

let sharedTextures;
async function getTextures() {
  sharedTextures ??= Promise.all([
    roofTexture(mix(P.navy, P.warmGrey, 0.24), { size: 128, rows: 8 }),
    woodTexture('oak', { size: 128, marks: false }),
    drawing(signAtlas(), 512, 256),
  ]);
  return sharedTextures;
}

function signAtlas() {
  const signs = [
    ['모자 전문점', '햇살 모자 · 수선', '#537b70', 'hat'],
    ['모자 아틀리에', '주문 · 리폼 · 2층 작업실', '#b66e55', 'hat'],
    ['액세서리', '귀걸이 · 목걸이 · 반지', '#8b789e', 'jewel'],
    ['주얼리 공방', '작은 빛을 골라보세요', '#4f8586', 'jewel'],
  ];
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">';
  for (let i = 0; i < signs.length; i++) {
    const [title, sub, color, icon] = signs[i], x = (i % 2) * 256, y = Math.floor(i / 2) * 96;
    svg += `<g transform="translate(${x},${y})"><rect width="256" height="92" rx="8" fill="${color}"/><rect x="5" y="5" width="246" height="82" rx="5" fill="none" stroke="#f8f4e8" stroke-width="2"/>`;
    if (icon === 'hat') svg += '<path d="M24 45 Q27 23 45 24 Q62 25 64 45 L74 50 Q74 59 45 59 Q16 59 16 50 Z" fill="#f8e4b1" stroke="#f8f4e8" stroke-width="2"/><path d="M29 43 H60" stroke="#b56f56" stroke-width="4"/>';
    else svg += '<circle cx="43" cy="37" r="12" fill="none" stroke="#f5d18b" stroke-width="4"/><path d="M28 58 Q43 45 58 58 M43 49 V69 M34 68 H52" fill="none" stroke="#f8f4e8" stroke-width="3"/><circle cx="43" cy="37" r="4" fill="#f5d18b"/>';
    svg += `<text x="163" y="41" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${title.length > 6 ? 23 : 28}" text-anchor="middle" fill="#fffaf0">${title}</text><text x="164" y="68" font-family="WenQuanYi Zen Hei,sans-serif" font-size="13" text-anchor="middle" fill="#fff2d7">${sub}</text></g>`;
  }
  svg += '<rect x="8" y="201" width="150" height="45" rx="6" fill="#4f8586"/><text x="83" y="232" font-family="WenQuanYi Zen Hei,sans-serif" font-size="24" text-anchor="middle" fill="#fffaf0">영업중</text><rect x="169" y="201" width="166" height="45" rx="5" fill="#f8f4e8" stroke="#6c7772" stroke-width="3"/><text x="252" y="232" font-family="sans-serif" font-size="25" text-anchor="middle" fill="#40545a">12-3</text></svg>';
  return svg;
}

function atlas(mat, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 512);
  return p;
}

function surface(mat, points, uv = 1.4) {
  let verts = points;
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let n = cross(sub(verts[1], verts[0]), sub(verts[2], verts[0]));
  if (n[1] < 0) { verts = [...verts].reverse(); n = n.map((v) => -v); }
  const len = Math.hypot(...n) || 1; n = n.map((v) => v / len);
  const part = {
    material: mat, positions: verts.flat(), normals: verts.flatMap(() => n),
    uvs: verts.flatMap((p) => [p[0] / uv, p[2] / uv]),
    indices: verts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...verts.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...verts.map((p) => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function hipRoof(M, x, y, zFront, zBack, width, peakY) {
  const half = width / 2, run = zFront - zBack, ridgeZ = (zFront + zBack) / 2, ridgeHalf = width * 0.25;
  const eL = x - half, eR = x + half, rL = x - ridgeHalf, rR = x + ridgeHalf;
  surface(M.roof, [[eL, y, zFront], [eR, y, zFront], [rR, peakY, ridgeZ], [rL, peakY, ridgeZ]]);
  surface(M.roof, [[eR, y, zBack], [eL, y, zBack], [rL, peakY, ridgeZ], [rR, peakY, ridgeZ]]);
  surface(M.roof, [[eL, y, zBack], [eL, y, zFront], [rL, peakY, ridgeZ]]);
  surface(M.roof, [[eR, y, zFront], [eR, y, zBack], [rR, peakY, ridgeZ]]);
  for (const z of [zFront, zBack]) B(M.roofEdge, x, y - 0.015, z, width, 0.12, 0.09);
  for (const s of [-1, 1]) B(M.roofEdge, x + s * (half - 0.035), y - 0.015, ridgeZ, 0.09, 0.12, run);
}

function frontWindow(M, x, y, z, w, h, kind, variant, upper = false) {
  const paneZ = z + 0.035, frameZ = z + 0.078, fw = 0.065;
  B(M.glass, x, y, paneZ, w, h, 0.025);
  for (const s of [-1, 1]) B(M.trim, x + s * (w + fw) / 2, y, frameZ, fw, h + 2 * fw, 0.07);
  for (const s of [-1, 1]) B(M.trim, x, y + s * (h + fw) / 2, frameZ, w + 2 * fw, fw, 0.07);
  B(M.wood, x, y - h / 2 - 0.075, z + 0.08, w + 0.16, 0.08, 0.17);
  B(M.trim, x, y, z + 0.105, 0.035, h, 0.025);
  B(M.trim, x, y - 0.045, z + 0.105, w, 0.035, 0.025);
  const shelfY = y - h * 0.25;
  B(M.wood, x, shelfY, z + 0.07, w * 0.82, 0.045, 0.045);
  if (kind === 'hat') {
    const colors = variant ? [M.clay, M.mint, M.gold] : [M.teal, M.peach, M.navy];
    for (let i = 0; i < 3; i++) {
      const hx = x + (i - 1) * w * 0.25, hy = shelfY + h * 0.27;
      B(colors[i], hx, hy, z + 0.085, w * 0.19, h * (upper ? 0.17 : 0.13), 0.035);
      B(M.wood, hx, hy - h * 0.08, z + 0.087, w * 0.27, 0.035, 0.055);
      B(M.brass, hx, hy + h * 0.03, z + 0.11, w * 0.19, 0.022, 0.008);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const jx = x + (i - 1) * w * 0.27, jy = shelfY + h * 0.2;
      B(i === 1 ? M.peach : M.accent, jx, jy, z + 0.083, w * 0.18, h * 0.25, 0.035);
      C(M.gold, jx, jy + h * 0.025, z + 0.108, w * 0.055, 0.018, 'z', 10);
      B(M.brass, jx, jy + h * 0.11, z + 0.11, 0.055, 0.055, 0.012);
    }
  }
  if (!upper) {
    B(M.wood, x, y - h * 0.42, z + 0.075, w * 0.76, 0.035, 0.045);
    atlas(M.labels, x + w * 0.29, y + h * 0.30, z + 0.095, 0.28, 0.11, [8, 201, 150, 45]);
  }
}

function sideWindow(M, wallX, y, z, kind, variant) {
  const w = 0.78, h = 0.82, paneX = wallX + 0.014, frameX = wallX + 0.027;
  B(M.glass, paneX, y, z, 0.025, h, w);
  for (const s of [-1, 1]) B(M.trim, frameX, y + s * (h + 0.06) / 2, z, 0.035, 0.06, w + 0.06);
  for (const s of [-1, 1]) B(M.trim, frameX, y, z + s * (w + 0.06) / 2, 0.035, h, 0.06);
  B(M.wood, wallX + 0.02, y - h / 2 - 0.06, z, 0.035, 0.07, 0.9);
  B(M.trim, wallX + 0.026, y, z, 0.02, h, 0.035);
  for (let i = 0; i < 3; i++) {
    const zz = z + (i - 1) * 0.19;
    if (kind === 'hat') {
      B(variant ? M.clay : M.teal, wallX + 0.045, y + 0.12, zz, 0.02, 0.16, 0.14);
      B(M.wood, wallX + 0.038, y + 0.04, zz, 0.014, 0.025, 0.19);
    } else {
      C(M.gold, wallX + 0.0425, y + 0.06, zz, 0.06, 0.018, 'x', 8);
      B(M.peach, wallX + 0.0425, y + 0.18, zz, 0.025, 0.08, 0.08);
    }
  }
}

function door(M, row, front, canopyY, panel) {
  const { x, z } = row.entrance, bottom = 0.15, top = canopyY - 0.24, height = top - bottom, centerY = (top + bottom) / 2;
  const leafZ = z - 0.045;
  B(M.trim, x, centerY, leafZ, 0.91, height + 0.1, 0.10);
  B(M.door, x, centerY, leafZ + 0.009, 0.77, height, 0.085);
  for (const s of [-1, 1]) B(M.wood, x + s * 0.31, centerY, z + 0.012, 0.027, height - 0.09, 0.022);
  B(M.glass, x, bottom + height * 0.70, z + 0.018, 0.43, height * 0.38, 0.018);
  for (const s of [-1, 1]) B(M.trim, x + s * 0.225, bottom + height * 0.70, z + 0.035, 0.025, height * 0.42, 0.025);
  B(M.brass, x, bottom + height * 0.40, z + 0.037, 0.38, 0.026, 0.018);
  C(M.gold, x + 0.25, bottom + height * 0.39, z + 0.055, 0.022, 0.018, 'z', 8);
  const stepD = Math.min(0.20, row.d / 2 - z - 0.035);
  soft(M.stone, x, 0.055, z + 0.025, 0.98, 0.11, Math.max(0.10, stepD), 0.025);
  B(M.trim, x, 0.13, z - 0.025, 0.9, 0.035, 0.11);
  // Number plaque and a warm wall lamp, each separated from the wall face.
  soft(M.signBase, x + 0.62, 1.57, front + 0.045, 0.38, 0.17, 0.065, 0.014);
  atlas(M.labels, x + 0.62, 1.57, front + 0.081, 0.34, 0.13, [169, 201, 166, 45]);
  soft(M.gold, x - 0.58, canopyY - 0.28, front + 0.07, 0.12, 0.22, 0.10, 0.018);
  soft(M.light, x - 0.58, canopyY - 0.29, front + 0.125, 0.105, 0.13, 0.045, 0.018);
  B(M.brass, x - 0.58, canopyY - 0.39, front + 0.13, 0.15, 0.022, 0.09);
  atlas(M.labels, x + 0.83, canopyY - 0.30, front + 0.045, 0.36, 0.11, [8, 201, 150, 45]);
}

function sign(M, x, y, front, width, panel) {
  const z = front + 0.035;
  for (const s of [-1, 1]) B(M.brass, x + s * width * 0.34, y - 0.34, front + 0.015, 0.035, 0.15, 0.08);
  soft(M.signBase, x, y, z, width, 0.62, 0.09, 0.025);
  atlas(M.labels, x, y, z + 0.052, width - 0.06, 0.56, [(panel % 2) * 256, Math.floor(panel / 2) * 96, 256, 92]);
}

function plant(M, x, z, variant = false) {
  C(variant ? M.clay : M.peach, x, 0.13, z, 0.12, 0.26, 'y', 9);
  C(M.soil, x, 0.265, z, 0.103, 0.012, 'y', 9);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.8, lx = x + Math.cos(a) * 0.055, lz = z + Math.sin(a) * 0.055;
    B(i % 2 ? M.leaf : M.accent, lx, 0.40 + (i % 2) * 0.035, lz, 0.07, 0.22, 0.045);
  }
}

function streetDetails(M, row, front, shellX, shellW, variant, kind) {
  const edge = row.w / 2, porchZ = row.d / 2;
  plant(M, -edge + 0.24, porchZ - 0.13, variant);
  plant(M, edge - 0.24, porchZ - 0.13, variant);
  // A compact U-shaped bicycle rail at the edge of the covered storefront.
  const rackX = -edge + 0.66, rackZ = porchZ - 0.12;
  for (const dx of [-0.15, 0.15]) {
    C(M.metal, rackX + dx, 0.23, rackZ, 0.018, 0.38, 'y', 8);
    C(M.metal, rackX + dx, 0.42, rackZ, 0.018, 0.24, 'z', 8);
  }
  C(M.metal, rackX, 0.57, rackZ, 0.018, 0.30, 'x', 8);
  // Recycling bin and a small sidewalk display, kept within the original footprint.
  const binX = edge - 0.42, binZ = porchZ - 0.12;
  soft(M.teal, binX, 0.28, binZ, 0.25, 0.48, 0.18, 0.025);
  B(M.trim, binX, 0.535, binZ, 0.27, 0.055, 0.20);
  B(M.dark, binX, 0.31, binZ + 0.095, 0.12, 0.11, 0.012);
  atlas(M.labels, binX, 0.31, binZ + 0.104, 0.11, 0.07, [8, 201, 150, 45]);
  const ax = edge - 0.92, az = porchZ - 0.14;
  for (const s of [-1, 1]) {
    const leg = B(M.wood, ax + s * 0.17, 0.30, az, 0.035, 0.58, 0.04);
    B(M.wood, ax + s * 0.17, 0.045, az, 0.07, 0.09, 0.22);
    void leg;
  }
  soft(M.signBase, ax, 0.38, az + 0.035, 0.40, 0.39, 0.04, 0.018);
  B(M.signInk, ax, 0.38, az + 0.061, 0.31, 0.26, 0.012);
  for (let i = 0; i < 3; i++) B([M.peach, M.gold, M.teal][i], ax + (i - 1) * 0.08, 0.38, az + 0.07, 0.045, 0.14, 0.014);
  // Small service labels under the awning fascia.
  if (kind === 'accessories') B(M.brass, shellX, 0.46, front + 0.04, 0.36, 0.045, 0.018);
}

function rearAndUtilities(M, row, shellX, shellW, shellD, back, variant, kind, tall) {
  const sideX = shellX + shellW / 2;
  const serviceX = shellX + shellW * 0.28;
  const rearDoorZ = back + 0.025;
  B(M.trim, serviceX, 0.95, rearDoorZ, 0.78, 1.55, 0.10);
  B(M.door, serviceX, 0.92, back + 0.02, 0.64, 1.42, 0.07);
  B(M.brass, serviceX + 0.23, 0.96, back + 0.01, 0.035, 0.1, 0.025);
  B(M.stone, serviceX, 0.06, back - 0.06, 0.84, 0.12, 0.08);
  const acW = Math.min(0.70, shellW * 0.14);
  const acX = variant && tall ? sideX + 0.06 : serviceX + 0.42 + acW / 2;
  if (variant && tall) {
    soft(M.trim, acX, 1.24, row.entrance.z - 0.92, 0.12, 0.48, 0.64, 0.025);
    C(M.metal, acX + 0.066, 1.24, row.entrance.z - 0.92, 0.14, 0.02, 'x', 12);
    for (let i = 0; i < 4; i++) B(M.metal, acX + 0.066, 1.10 + i * 0.075, row.entrance.z - 0.92, 0.012, 0.018, 0.42);
  } else {
    soft(M.trim, acX, 1.28, back - 0.03, acW, 0.42, 0.12, 0.025);
    C(M.metal, acX - acW * 0.17, 1.28, back - 0.085, Math.min(0.13, acW * 0.19), 0.018, 'z', 12);
    for (let i = 0; i < 4; i++) B(M.metal, acX + acW * 0.28, 1.16 + i * 0.07, back - 0.085, acW * 0.25, 0.016, 0.012);
  }
  // A slim drainpipe follows the right rear corner without changing the silhouette.
  const pipeX = sideX - 0.055, pipeZ = back + 0.13, pipeTop = tall ? 4.02 : 2.55;
  C(M.pipe, pipeX, (pipeTop + 0.12) / 2, pipeZ, 0.025, pipeTop - 0.12, 'y', 8);
  for (const y of [0.28, 1.32, pipeTop - 0.15]) B(M.metal, pipeX, y, pipeZ, 0.08, 0.035, 0.08);
  if (!tall) C(M.metal, shellX + shellW * 0.31, 2.90, row.entrance.z - 1.05, 0.06, 0.24, 'y', 8);
  void shellD; void kind;
}

function upperRoofRoom(M, row) {
  const x = row.entrance.x - row.w * 0.22, z = -row.d * 0.245;
  const roomW = Math.min(2.65, row.w * 0.39), roomD = Math.min(2.32, row.d * 0.46);
  const roofW = roomW + 0.28, roofD = Math.min(roomD + 0.24, 2 * (z + row.d / 2) - 0.01), baseY = 4.20, eaveY = 4.96;
  B(M.wall, x, (baseY + eaveY) / 2, z, roomW, eaveY - baseY, roomD);
  B(M.trim, x, 4.31, z + roomD / 2 + 0.018, roomW, 0.08, 0.04);
  B(M.trim, x, 4.31, z - roomD / 2 - 0.018, roomW, 0.08, 0.04);
  const paneY = 4.62, frontZ = z + roomD / 2;
  B(M.trim, x, paneY, frontZ + 0.025, 0.58, 0.40, 0.06);
  B(M.glass, x, paneY, frontZ + 0.06, 0.46, 0.27, 0.018);
  for (let i = 0; i < 4; i++) B(M.wood, x, paneY - 0.095 + i * 0.06, frontZ + 0.077, 0.45, 0.018, 0.012);
  const slab = 0.004;
  let ridgeY = row.h;
  for (let i = 0; i < 3; i++) ridgeY = row.h - (slab / 2) * (roofD / 2) / Math.hypot(roofD / 2, ridgeY - eaveY);
  prism(M.roof, M.gable, x, eaveY, z, roofW, roofD, ridgeY - eaveY, { ridge: 'x', slab, uv: 1.5, res: 0.9 });
  // Rooftop water tank on the open side of the roof deck.
  const tx = Math.min(row.w / 2 - 0.48, row.entrance.x + row.w * 0.27), tz = 0.32;
  for (const s of [-1, 1]) B(M.metal, tx + s * 0.16, 4.33, tz, 0.045, 0.26, 0.34);
  C(M.tank, tx, 4.57, tz, 0.27, 0.48, 'y', 12);
  for (const y of [4.37, 4.77]) C(M.trim, tx, y, tz, 0.282, 0.035, 'y', 12);
  C(M.metal, tx, 4.83, tz, 0.13, 0.06, 'y', 10);
}

export default async function make(row) {
  const short = row.short || row.id || '';
  const variant = short.includes('-b-'), kind = short.includes('-11-') ? 'accessories' : 'hat';
  const tall = variant, front = row.entrance.z - (variant ? 0.27 : 0.02);
  const back = variant ? -row.d / 2 + 0.10 : -row.d / 2 + 0.17;
  const shellX = variant ? row.entrance.x : 0.06;
  const shellW = row.w - (variant ? 0.275 : 0.23), shellD = front - back;
  const shellZ = (front + back) / 2;
  const palette = kind === 'hat'
    ? (variant ? { wall: mix(P.sky, P.cream, 0.28), awning: P.clay, accent: P.teal, door: mix(P.navy, P.teal, 0.25) } : { wall: mix(P.cream, P.sand, 0.10), awning: P.sage, accent: P.teal, door: mix(P.navy, P.teal, 0.28) })
    : (variant ? { wall: mix(P.mint, P.cream, 0.24), awning: P.clay, accent: P.navy, door: mix(P.navy, P.teal, 0.18) } : { wall: mix(P.cream, P.peach, 0.13), awning: P.lilac, accent: P.navy, door: mix(P.teal, P.navy, 0.25) });
  const materials = [], M = {};
  const add = (key, color, texture) => {
    M[key] = materials.length;
    materials.push({ name: key, ...(color ? { color: linear(color) } : {}), ...(texture !== undefined ? { texture } : {}) });
  };
  add('wall', palette.wall); add('inner wall', mix(P.ivory, P.cream, 0.25)); add('trim', P.ivory);
    add('stone', P.sand); add('roof', null, 0); add('roof edge', P.navy);
    add('flat roof', mix(P.navy, P.warmGrey, 0.12)); add('wood', null, 1);
  add('glass', [146, 207, 198]); add('door', palette.door); add('awning', palette.awning); add('awning stripe', P.ivory);
  add('sign base', palette.accent); add('sign ink', P.ivory); add('labels', null, 2);
  add('brass', P.brass); add('gold', mix(P.brass, P.peach, 0.12)); add('metal', mix(P.steel, P.warmGrey, 0.20));
  add('pipe', mix(P.steel, P.warmGrey, 0.4)); add('peach', P.peach); add('teal', P.teal); add('navy', P.navy);
  add('mint', P.mint); add('clay', P.clay); add('accent', palette.accent); add('leaf', P.sage); add('soil', P.charcoal);
  add('light', P.butter); add('dark', P.charcoal); add('tank', mix(P.sky, P.ivory, 0.3)); add('gable', palette.wall);

  if (!variant) {
    B(M.stone, shellX, 0.17, shellZ, shellW + 0.08, 0.18, shellD + 0.08);
    B(M.wall, shellX, 1.405, shellZ, shellW, 2.45, shellD);
    for (const s of [-1, 1]) B(M.trim, shellX + s * (shellW / 2 - 0.04), 1.40, front + 0.015, 0.08, 2.38, 0.035);
    const roofFront = front - 0.43, roofBack = -row.d / 2 + 0.05;
    hipRoof(M, 0, 2.63, roofFront, roofBack, row.w - 0.10, row.h);
    // The original's narrow rear eave strip stays separate from the broad hipped roof.
    B(M.roofEdge, 0, 2.63, -row.d / 2 + 0.05, row.w - 0.10, 0.12, 0.10);
    const canopyY = 2.19, canopyD = 0.58, porchZ = row.d / 2;
    B(M.awning, 0, canopyY, porchZ - canopyD / 2, row.w, 0.14, canopyD);
    for (let i = 0; i < 14; i++) if (i % 2 === 0) {
      const sw = row.w / 14;
      B(M.awningStripe, -row.w / 2 + sw * (i + 0.5), canopyY + 0.076, porchZ - canopyD / 2, sw * 0.72, 0.012, canopyD - 0.06);
      B(M.awningStripe, -row.w / 2 + sw * (i + 0.5), canopyY - 0.015, porchZ - 0.035, sw * 0.72, 0.13, 0.025);
    }
    sign(M, 0.06, 2.50, front, Math.min(1.65, row.w * 0.35), kind === 'hat' ? 0 : 2);
    const windowW = shellW * 0.25;
    for (const s of [-1, 1]) frontWindow(M, shellX + s * shellW * 0.28, 1.32, front, windowW, 1.02, kind, false);
    const sideX = shellX + shellW / 2;
    for (const z of [shellZ - shellD * 0.28, shellZ + shellD * 0.24]) sideWindow(M, sideX, 1.34, z, kind, false);
    door(M, row, front, canopyY, kind === 'hat' ? 0 : 2);
    streetDetails(M, row, front, shellX, shellW, false, kind);
    rearAndUtilities(M, row, shellX, shellW, shellD, back, false, kind, false);
  } else {
    const deckY = 4.15, bodyTop = 4.12;
    B(M.stone, shellX, 0.16, shellZ, shellW, 0.16, shellD);
    B(M.wall, shellX, (0.15 + bodyTop) / 2, shellZ, shellW, bodyTop - 0.15, shellD);
    B(M['flat roof'], 0, deckY, 0, row.w, 0.12, row.d);
    for (const s of [-1, 1]) {
      B(M.trim, 0, 4.29, s * (row.d / 2 - 0.06), row.w, 0.22, 0.12);
      B(M.trim, s * (row.w / 2 - 0.06), 4.29, 0, 0.12, 0.22, row.d - 0.12);
    }
    const canopyY = 2.22, canopyD = 0.84, porchZ = row.d / 2;
    B(M.awning, 0, canopyY, porchZ - canopyD / 2, row.w, 0.16, canopyD);
    for (let i = 0; i < 16; i++) if (i % 2 === 0) {
      const sw = row.w / 16;
      B(M.awningStripe, -row.w / 2 + sw * (i + 0.5), canopyY + 0.087, porchZ - canopyD / 2, sw * 0.75, 0.012, canopyD - 0.08);
      B(M.awningStripe, -row.w / 2 + sw * (i + 0.5), canopyY - 0.018, porchZ - 0.04, sw * 0.75, 0.15, 0.025);
    }
    for (const s of [-1, 1]) B(M.wood, s * (row.w / 2 - 0.075), 1.16, porchZ - 0.075, 0.15, 2.32, 0.15);
    sign(M, shellX, 2.72, front, Math.min(1.65, row.w * 0.31), kind === 'hat' ? 1 : 3);
    const windowW = Math.min(1.38, shellW * 0.22);
    for (const s of [-1, 1]) frontWindow(M, shellX + s * shellW * 0.30, 1.30, front, windowW, 1.0, kind, true);
    for (const x of [shellX - shellW * 0.30, shellX, shellX + shellW * 0.30]) frontWindow(M, x, 3.53, front, Math.min(1.08, shellW * 0.19), 0.62, kind, true, true);
    const sideX = shellX + shellW / 2;
    for (const z of [shellZ - shellD * 0.28, shellZ + shellD * 0.23]) {
      sideWindow(M, sideX, 1.30, z, kind, true);
      sideWindow(M, sideX, 3.48, z, kind, true);
    }
    door(M, row, front, canopyY, kind === 'hat' ? 1 : 3);
    streetDetails(M, row, front, shellX, shellW, true, kind);
    rearAndUtilities(M, row, shellX, shellW, shellD, back, true, kind, true);
    upperRoofRoom(M, row);
  }
  return { materials, textures: await getTextures(), bake: { strength: 0.15 } };
}
