import { allParts, box, roundedBox, cylinder, decal, prism } from '../../kit.mjs';
import { PALETTE as P, roofTexture, woodTexture, drawing } from '../../style.mjs';

const linear = (c) => [...c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }), 1];
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const B = (m, x, y, z, w, h, d, options) => box(m, x, y, z, w, h, d, options);
const C = (m, x, y, z, r, h, axis = 'y', seg = 10) => {
  const part = cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });
  // The kit swaps y and z without reversing the triangle winding. Correct
  // these local fan and jewellery faces so their outward caps remain visible.
  if (axis === 'z') for (let i = 0; i < part.indices.length; i += 3) {
    [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  }
  return part;
};
const soft = (m, x, y, z, w, h, d, r = 0.02) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });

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
    ['모자가게', '햇살 모자 · 수선', '#537b70', 'hat'],
    ['모자가게', '주문 · 리폼 · 2층 작업실', '#b66e55', 'hat'],
    ['액세서리가게', '귀걸이 · 목걸이 · 반지', '#8b789e', 'jewel'],
    ['액세서리가게', '작은 빛 · 2층 공방', '#4f8586', 'jewel'],
  ];
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">';
  for (let i = 0; i < signs.length; i++) {
    const [title, sub, color, icon] = signs[i], x = (i % 2) * 256, y = Math.floor(i / 2) * 96;
    svg += `<g transform="translate(${x},${y})"><rect width="256" height="92" rx="8" fill="${color}"/><rect x="5" y="5" width="246" height="82" rx="5" fill="none" stroke="#f8f4e8" stroke-width="2"/>`;
    if (icon === 'hat') svg += '<path d="M24 45 Q27 23 45 24 Q62 25 64 45 L74 50 Q74 59 45 59 Q16 59 16 50 Z" fill="#f8e4b1" stroke="#f8f4e8" stroke-width="2"/><path d="M29 43 H60" stroke="#b56f56" stroke-width="4"/>';
    else svg += '<circle cx="43" cy="37" r="12" fill="none" stroke="#f5d18b" stroke-width="4"/><path d="M28 58 Q43 45 58 58 M43 49 V69 M34 68 H52" fill="none" stroke="#f8f4e8" stroke-width="3"/><circle cx="43" cy="37" r="4" fill="#f5d18b"/>';
    svg += `<text x="163" y="41" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${title.length >= 6 ? 22 : 28}" text-anchor="middle" fill="#fffaf0">${title}</text><text x="164" y="68" font-family="WenQuanYi Zen Hei,sans-serif" font-size="13" text-anchor="middle" fill="#fff2d7">${sub}</text></g>`;
  }
  svg += '<rect x="8" y="201" width="150" height="45" rx="6" fill="#4f8586"/><text x="83" y="232" font-family="WenQuanYi Zen Hei,sans-serif" font-size="24" text-anchor="middle" fill="#fffaf0">영업중</text><rect x="169" y="201" width="166" height="45" rx="5" fill="#f8f4e8" stroke="#6c7772" stroke-width="3"/><text x="252" y="232" font-family="sans-serif" font-size="25" text-anchor="middle" fill="#40545a">12-3</text><rect x="344" y="201" width="160" height="45" rx="5" fill="#f8f4e8"/><text x="424" y="231" font-family="WenQuanYi Zen Hei,sans-serif" font-size="22" text-anchor="middle" fill="#4f8586">분리수거</text></svg>';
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
  for (const z of [zFront, zBack]) B(M.roofEdge, x, y, z, width, 0.12, 0.10);
  for (const s of [-1, 1]) B(M.roofEdge, x + s * half, y, ridgeZ, 0.10, 0.12, run);
}

function frontWindow(M, x, y, z, w, h, kind, variant, upper = false) {
  const paneZ = z + 0.035, frameZ = z + 0.078, fw = 0.065;
  B(M.glass, x, y, paneZ, w, h, 0.025);
  for (const s of [-1, 1]) B(M.trim, x + s * (w + fw) / 2, y, frameZ, fw, h + 2 * fw, 0.075);
  for (const s of [-1, 1]) B(M.trim, x, y + s * (h + fw) / 2, frameZ, w + 2 * fw, fw, 0.075);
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
  const w = 0.65, h = 0.85, paneX = wallX + 0.014, frameX = wallX + 0.027;
  B(M.glass, paneX, y, z, 0.025, h, w);
  for (const s of [-1, 1]) B(M.trim, frameX, y + s * (h + 0.065) / 2, z, 0.075, 0.065, w + 0.13);
  for (const s of [-1, 1]) B(M.trim, frameX, y, z + s * (w + 0.065) / 2, 0.075, h, 0.065);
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
  const { x, z } = row.entrance, bottom = 0.18, top = 1.58, height = top - bottom, centerY = (top + bottom) / 2;
  const leafZ = z - 0.045;
  // The catalog entrance is on the porch. An open-sided lintel and a small
  // doorstep connect its slim original jambs back to the recessed shop wall.
  const revealD = leafZ - front, revealZ = (leafZ + front) / 2;
  B(M.trim, x, 1.66, revealZ, 0.88, 0.08, revealD);
  B(M.trim, x, 0.94, leafZ, 0.88, 1.52, 0.10);
  B(M.door, x, centerY, leafZ + 0.018, 0.72, height, 0.085);
  for (const s of [-1, 1]) B(M.wood, x + s * 0.31, centerY, z + 0.012, 0.027, height - 0.09, 0.022);
  B(M.glass, x, bottom + height * 0.70, z + 0.018, 0.43, height * 0.38, 0.018);
  for (const s of [-1, 1]) B(M.trim, x + s * 0.225, bottom + height * 0.70, z + 0.035, 0.025, height * 0.42, 0.025);
  B(M.brass, x, bottom + height * 0.40, z + 0.035, 0.38, 0.026, 0.022);
  C(M.brass, x + 0.25, bottom + height * 0.39, z + 0.032, 0.017, 0.035, 'z', 8);
  C(M.gold, x + 0.25, bottom + height * 0.39, z + 0.055, 0.022, 0.018, 'z', 8);
  const stepFront = z + Math.min(0.13, row.d / 2 - z - 0.02);
  soft(M.stone, x, 0.055, (front + stepFront) / 2, 0.98, 0.11, stepFront - front, 0.025);
  B(M.trim, x, 0.145, z - 0.025, 0.9, 0.07, 0.11);
  // Number plaque and a warm wall lamp, each separated from the wall face.
  B(M.brass, x + 0.62, 1.57, front + 0.015, 0.28, 0.11, 0.03);
  soft(M.signBase, x + 0.62, 1.57, front + 0.045, 0.38, 0.17, 0.065, 0.014);
  atlas(M.labels, x + 0.62, 1.57, front + 0.081, 0.34, 0.13, [169, 201, 166, 45]);
  B(M.brass, x - 0.58, canopyY - 0.28, front + 0.025, 0.10, 0.14, 0.05);
  soft(M.gold, x - 0.58, canopyY - 0.28, front + 0.07, 0.12, 0.22, 0.10, 0.018);
  soft(M.light, x - 0.58, canopyY - 0.29, front + 0.125, 0.105, 0.13, 0.045, 0.018);
  B(M.brass, x - 0.58, canopyY - 0.39, front + 0.13, 0.15, 0.022, 0.09);
  atlas(M.labels, x + 0.83, canopyY - 0.30, front + 0.045, 0.36, 0.11, [8, 201, 150, 45]);
}

function sign(M, x, y, front, width, panel) {
  const z = front + 0.395, bottom = y - 0.375;
  for (const s of [-1, 1]) {
    B(M.brass, x + s * width * 0.34, bottom - 0.035, front + 0.1925, 0.035, 0.15, 0.385);
    B(M.brass, x + s * width * 0.34, bottom - 0.025, z, 0.035, 0.16, 0.045);
  }
  soft(M.signBase, x, y, z, width, 0.75, 0.09, 0.025);
  atlas(M.labels, x, y, z + 0.052, width - 0.06, 0.68, [(panel % 2) * 256, Math.floor(panel / 2) * 96, 256, 92]);
}

function plant(M, x, z, variant = false) {
  C(variant ? M.clay : M.peach, x, 0.13, z, 0.12, 0.26, 'y', 9);
  C(M.soil, x, 0.265, z, 0.103, 0.012, 'y', 9);
  C(M.leaf, x, 0.34, z, 0.035, 0.16, 'y', 8);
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
    C(M.metal, rackX + dx, 0.285, rackZ, 0.018, 0.57, 'y', 8);
    C(M.metal, rackX + dx, 0.018, rackZ, 0.04, 0.036, 'y', 8);
  }
  C(M.metal, rackX, 0.57, rackZ, 0.018, 0.30, 'x', 8);
  // Recycling bin and a small sidewalk display, kept within the original footprint.
  const binX = edge - 0.42, binZ = porchZ - 0.12;
  soft(M.teal, binX, 0.24, binZ, 0.25, 0.48, 0.18, 0.025);
  B(M.trim, binX, 0.495, binZ, 0.27, 0.055, 0.20);
  B(M.dark, binX, 0.31, binZ + 0.095, 0.12, 0.11, 0.012);
  atlas(M.labels, binX, 0.31, binZ + 0.104, 0.11, 0.07, [344, 201, 160, 45]);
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
  // Refine the original three hanging goods, retaining their position in
  // front of the left shop window and adding a grounded, freestanding rail.
  const displayX = shellX - shellW * 0.32, displayZ = front + 0.58;
  for (const s of [-1, 1]) {
    B(M.wood, displayX + s * 0.49, 0.725, displayZ, 0.035, 1.45, 0.035);
    B(M.wood, displayX + s * 0.49, 0.025, displayZ, 0.16, 0.05, 0.22);
  }
  B(M.wood, displayX, 1.45, displayZ, 1.0, 0.055, 0.07);
  for (let i = 0; i < 3; i++) {
    const gx = displayX + (i - 1) * 0.30;
    B(M.brass, gx, 1.36, displayZ, 0.018, 0.18, 0.018);
    B([M.peach, M.mint, M.accent][i], gx, 0.99, displayZ, 0.20, 0.66, 0.07);
    B(M.signInk, gx, 0.74, displayZ + 0.04, 0.16, 0.035, 0.012);
  }
}

function rearAndUtilities(M, row, shellX, shellW, shellD, back, variant, kind, tall) {
  const sideX = shellX + shellW / 2;
  const serviceX = shellX - shellW * 0.29;
  // Original rear door: 65 x 145 cm, on the negative-x end of the rear
  // wall. Its leaf and battens project outward beyond the cream surround.
  B(M.trim, serviceX, 0.965, back - 0.040, 0.81, 1.57, 0.08);
  B(M.rearDoor, serviceX, 0.905, back - 0.105, 0.65, 1.45, 0.06);
  for (const s of [-1, 0, 1]) B(M.wood, serviceX + s * 0.195, 0.905, back - 0.144, 0.018, 1.25, 0.012);
  C(M.gold, serviceX - 0.1885, 0.9225, back - 0.180, 0.027, 0.054, 'z', 8);
  B(M.stone, serviceX, 0.055, back - 0.155, 0.84, 0.11, 0.17);
  B(M.trim, serviceX, 0.15, back - 0.10, 0.67, 0.06, 0.11);
  const acW = Math.min(0.70, shellW * 0.14);
  const acX = variant && tall ? sideX + 0.06 : serviceX + 0.55 + acW / 2;
  if (variant && tall) {
    soft(M.trim, acX, 1.24, row.entrance.z - 0.92, 0.12, 0.48, 0.64, 0.025);
    C(M.metal, acX + 0.066, 1.24, row.entrance.z - 0.92, 0.14, 0.02, 'x', 12);
    for (let i = 0; i < 4; i++) B(M.metal, acX + 0.066, 1.10 + i * 0.075, row.entrance.z - 0.92, 0.012, 0.018, 0.42);
  } else {
    soft(M.trim, acX, 1.28, back - 0.06, acW, 0.42, 0.12, 0.025);
    C(M.metal, acX - acW * 0.17, 1.28, back - 0.127, Math.min(0.13, acW * 0.19), 0.018, 'z', 12);
    for (let i = 0; i < 4; i++) B(M.metal, acX + acW * 0.28, 1.16 + i * 0.07, back - 0.124, acW * 0.25, 0.016, 0.012);
  }
  // A slim drainpipe follows the right rear corner without changing the silhouette.
  const pipeX = sideX - 0.055, pipeZ = back - 0.025, pipeTop = tall ? 4.13 : 2.63;
  C(M.pipe, pipeX, (pipeTop + 0.12) / 2, pipeZ, 0.025, pipeTop - 0.12, 'y', 8);
  C(M.pipe, pipeX, tall ? 4.13 : 2.60, back - 0.125, 0.025, 0.20, 'z', 8);
  for (const y of [0.28, 1.32, pipeTop - 0.15]) B(M.metal, pipeX, y, pipeZ, 0.08, 0.035, 0.08);
  if (!tall) {
    const vx = shellX + shellW * 0.31, vz = back + 0.60;
    const roofHalfW = (row.w - 0.10) / 2, roofHalfD = (shellD + 0.40) / 2;
    const roofY = 2.63 + 0.70 * Math.min(1 - Math.abs(vz - (back + shellD / 2)) / roofHalfD,
      (roofHalfW - Math.abs(vx)) / (roofHalfW / 2));
    C(M.metal, vx, roofY + 0.09, vz, 0.06, 0.24, 'y', 8);
    C(M.roofEdge, vx, roofY + 0.21, vz, 0.10, 0.035, 'y', 8);
  }
  void shellD; void kind;
}

function upperRoofRoom(M, row, shellX, shellW, shellD, back) {
  const x = shellX - shellW * 0.25, z = back + shellD * 0.30;
  const roomW = shellW * 0.36, roomD = shellD * 0.55;
  const roofW = roomW + 0.40, roofD = roomD + 0.40, baseY = 4.30, eaveY = 4.95;
  B(M.stone, x, 4.22, z, roomW + 0.15, 0.16, roomD + 0.15);
  B(M.wall, x, (baseY + eaveY) / 2, z, roomW, eaveY - baseY, roomD);
  B(M.trim, x, 4.31, z + roomD / 2 + 0.018, roomW, 0.08, 0.04);
  B(M.trim, x, 4.31, z - roomD / 2 - 0.018, roomW, 0.08, 0.04);
  const paneY = 4.62, frontZ = z + roomD / 2;
  B(M.trim, x, paneY, frontZ + 0.025, 0.58, 0.40, 0.06);
  B(M.glass, x, paneY, frontZ + 0.06, 0.46, 0.27, 0.018);
  for (let i = 0; i < 4; i++) B(M.wood, x, paneY - 0.095 + i * 0.06, frontZ + 0.077, 0.45, 0.018, 0.012);
  prism(M.roof, M.gable, x, eaveY, z, roofW, roofD, 0.70, { ridge: 'x', slab: 0.08, uv: 1.5, res: 0 });
  for (const s of [-1, 1]) B(M.roofEdge, x, 4.90, z + s * roofD / 2, roofW, 0.12, 0.09);
  C(M.roofEdge, x, row.h - 0.05, z, 0.05, roofW, 'x', 10);
  // Rooftop water tank on the open side of the roof deck.
  const tx = Math.min(row.w / 2 - 0.48, row.entrance.x + row.w * 0.27), tz = 0.32;
  for (const s of [-1, 1]) B(M.metal, tx + s * 0.16, 4.335, tz, 0.045, 0.15, 0.34);
  C(M.tank, tx, 4.57, tz, 0.27, 0.48, 'y', 12);
  for (const y of [4.37, 4.77]) C(M.trim, tx, y, tz, 0.282, 0.035, 'y', 12);
  C(M.metal, tx, 4.83, tz, 0.13, 0.06, 'y', 10);
}

export default async function make(row) {
  const short = row.short || row.id || '';
  const variant = short.includes('-b-'), kind = short.includes('-11-') ? 'accessories' : 'hat';
  const tall = variant, front = row.entrance.z - (variant ? 0.90 : 0.65);
  const back = -row.d / 2 + 0.25;
  const shellX = variant ? row.entrance.x : 0;
  const shellW = row.w - (variant ? 0.775 : 0.50), shellD = front - back;
  const shellZ = (front + back) / 2;
  const palette = kind === 'hat'
    ? (variant ? { wall: mix(P.sky, P.teal, 0.16), awning: P.clay, accent: P.teal, door: mix(P.navy, P.teal, 0.25) } : { wall: mix(P.cream, P.sand, 0.10), awning: P.sage, accent: P.teal, door: mix(P.navy, P.teal, 0.28) })
    : (variant ? { wall: mix(P.mint, P.teal, 0.14), awning: P.clay, accent: P.navy, door: mix(P.navy, P.teal, 0.18) } : { wall: mix(P.cream, P.peach, 0.13), awning: P.lilac, accent: P.navy, door: mix(P.teal, P.navy, 0.25) });
  const materials = [], M = {};
  const add = (key, color, texture) => {
    M[key] = materials.length;
    materials.push({ name: key, ...(color ? { color: linear(color) } : {}), ...(texture !== undefined ? { texture } : {}) });
  };
    add('wall', palette.wall); add('innerWall', mix(P.ivory, P.cream, 0.25)); add('trim', P.ivory);
    add('stone', P.sand); add('roof', null, 0); add('roofEdge', P.navy);
    add('flatRoof', mix(P.navy, P.warmGrey, 0.12)); add('wood', null, 1);
    M.glass = materials.push({ name: 'Original clean green glass', color: [0.34670, 0.62396, 0.55834, 1] }) - 1;
    add('door', palette.door);
    M.rearDoor = materials.push({ name: 'Original dark green service door', color: [0.13843, 0.26225, 0.22697, 1] }) - 1;
    M.awning = materials.push({ name: 'Original canopy colour', color: variant ? [0.48515, 0.15896, 0.08866, 1] : [0.28315, 0.36625, 0.18116, 1] }) - 1;
    add('awningStripe', P.ivory);
    add('signBase', palette.accent); add('signInk', P.ivory); add('labels', null, 2);
  add('brass', P.brass); add('gold', mix(P.brass, P.peach, 0.12)); add('metal', mix(P.steel, P.warmGrey, 0.20));
  add('pipe', mix(P.steel, P.warmGrey, 0.4)); add('peach', P.peach); add('teal', P.teal); add('navy', P.navy);
  add('mint', P.mint); add('clay', P.clay); add('accent', palette.accent); add('leaf', P.sage); add('soil', P.charcoal);
  add('light', P.butter); add('dark', P.charcoal); add('tank', mix(P.sky, P.ivory, 0.3)); add('gable', palette.wall);

  if (!variant) {
    B(M.stone, shellX, 0.10, shellZ, shellW + 0.15, 0.16, shellD + 0.15);
    B(M.wall, shellX, 1.405, shellZ, shellW, 2.45, shellD);
    for (const s of [-1, 1]) B(M.trim, shellX + s * (shellW / 2 - 0.04), 1.40, front + 0.015, 0.08, 2.38, 0.035);
    const roofFront = front + 0.20, roofBack = back - 0.20;
    hipRoof(M, 0, 2.63, roofFront, roofBack, row.w - 0.10, row.h);
    const canopyY = 2.015, canopyD = 0.90, canopyW = row.w - 0.30, porchZ = row.d / 2;
    B(M.awning, 0, canopyY, porchZ - canopyD / 2, canopyW, 0.13, canopyD);
    for (let i = 0; i < 14; i++) if (i % 2 === 0) {
      const sw = canopyW / 14;
      B(M.awningStripe, -canopyW / 2 + sw * (i + 0.5), canopyY + 0.071, porchZ - canopyD / 2, sw * 0.52, 0.012, canopyD - 0.06);
      B(M.awningStripe, -canopyW / 2 + sw * (i + 0.5), canopyY - 0.015, porchZ - 0.018, sw * 0.52, 0.10, 0.025);
    }
    sign(M, 0, 2.545, front, Math.min(1.65, row.w * 0.35), kind === 'hat' ? 0 : 2);
    const windowW = shellW * 0.24;
    for (const factor of [-0.31, 0.30]) frontWindow(M, shellX + shellW * factor, 1.155, front, windowW, 1.08, kind, false);
    const sideX = shellX + shellW / 2;
    for (const z of [back + shellD * 0.23, back + shellD * 0.72]) sideWindow(M, sideX, 1.14, z, kind, false);
    door(M, row, front, canopyY, kind === 'hat' ? 0 : 2);
    streetDetails(M, row, front, shellX, shellW, false, kind);
    rearAndUtilities(M, row, shellX, shellW, shellD, back, false, kind, false);
  } else {
    const deckY = 4.195, bodyTop = 4.13;
    B(M.stone, shellX, 0.10, shellZ, shellW + 0.15, 0.16, shellD + 0.15);
    B(M.wall, shellX, (0.18 + bodyTop) / 2, shellZ, shellW, bodyTop - 0.18, shellD);
    B(M.flatRoof, shellX, deckY, shellZ, shellW + 0.40, 0.13, shellD + 0.40);
    for (const s of [-1, 1]) {
      B(M.trim, shellX, 4.27, shellZ + s * (shellD / 2 + 0.20), shellW + 0.40, 0.28, 0.10);
      B(M.trim, shellX + s * (shellW / 2 + 0.20), 4.27, shellZ, 0.10, 0.28, shellD + 0.40);
    }
    const canopyY = 2.215, canopyD = 1.35, canopyW = shellW + 0.45, porchZ = row.d / 2;
    B(M.awning, shellX, canopyY, porchZ - canopyD / 2, canopyW, 0.13, canopyD);
    // Keep the original right-hand canopy wing. Adjacent slabs meet without
    // overlapping top faces at the L-shaped corner.
    const sideX = shellX + shellW / 2, sideBack = back - 0.125, sideFront = front - 0.025;
    B(M.awning, sideX + 0.20, canopyY, (sideBack + sideFront) / 2, 0.65, 0.13, sideFront - sideBack);
    B(M.awning, sideX + 0.375, canopyY, front + 0.05, 0.30, 0.13, 0.15);
    for (let i = 0; i < 16; i++) if (i % 2 === 0) {
      const sw = canopyW / 16;
      B(M.awningStripe, shellX - canopyW / 2 + sw * (i + 0.5), canopyY + 0.071, porchZ - canopyD / 2, sw * 0.60, 0.012, canopyD - 0.08);
      B(M.awningStripe, shellX - canopyW / 2 + sw * (i + 0.5), canopyY - 0.018, porchZ - 0.018, sw * 0.60, 0.10, 0.025);
    }
    for (const s of [-1, 1]) B(M.wood, shellX + s * (shellW / 2 + 0.125), 1.075, porchZ - 0.10, 0.10, 2.15, 0.10);
    sign(M, shellX, 2.705, front, 1.65, kind === 'hat' ? 1 : 3);
    const windowW = shellW * 0.24;
    for (const factor of [-0.31, 0.30]) frontWindow(M, shellX + shellW * factor, 1.155, front, windowW, 1.08, kind, true);
    for (const x of [shellX - shellW * 0.31, shellX, shellX + shellW * 0.30]) frontWindow(M, x, 3.555, front, shellW * 0.20, 0.62, kind, true, true);
    for (const z of [back + shellD * 0.23, back + shellD * 0.72]) {
      sideWindow(M, sideX, 1.14, z, kind, true);
      sideWindow(M, sideX, 3.48, z, kind, true);
    }
    door(M, row, front, canopyY, kind === 'hat' ? 1 : 3);
    streetDetails(M, row, front, shellX, shellW, true, kind);
    rearAndUtilities(M, row, shellX, shellW, shellD, back, true, kind, true);
    upperRoofRoom(M, row, shellX, shellW, shellD, back);
  }
  return { materials, textures: await getTextures(), bake: { strength: 0.15 } };
}
