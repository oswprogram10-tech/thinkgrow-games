// Paired airport control towers: retain the tall cream shaft and shallow hip
// roof; the B form adds its open-topped equipment wing beside the shaft.
import { box, roundedBox, cylinder, decal, allParts, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, drawing } from '../../style.mjs';

const srgb = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const rgba = (c) => [...c.map(srgb), 1];
const multiply = (a, b, k = 1) => a.map((v, i) => v * k / b[i]);
const soft = { seg: 1, res: 8 };
const tube = { seg: 8, res: 8 };

function quad(material, points) {
  const e1 = points[1].map((v, i) => v - points[0][i]);
  const e2 = points[2].map((v, i) => v - points[0][i]);
  let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  if (n[1] < 0) n = n.map((v) => -v);
  const len = Math.hypot(...n); n = n.map((v) => v / len);
  const positions = points.flat();
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  allParts().push({ material, positions, normals: points.flatMap(() => n),
    uvs: points.flatMap((p) => [p[0] / 2, (p[1] + p[2]) / 2]),
    indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], box: { min, max } });
}

function signArt() {
  const fonts = 'WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif';
  const boards = [
    ['#397f78', '항공관제탑', '공항 관제 · 11-04', '#f6f0df'],
    ['#b96658', '항공관제탑', '확장 관제동 · 11-04', '#fff4de'],
    ['#536d91', '접근관제센터', '항공 접근 관제 · 11-05', '#f8efd9'],
    ['#548675', '접근관제센터', '확장 관제동 · 11-05', '#fff1d8'],
  ];
  const row = boards.map(([bg, title, sub, fg], i) => `<g transform="translate(${i * 128},0)">
    <rect width="128" height="64" rx="5" fill="${bg}"/><rect x="3" y="3" width="122" height="58" rx="4" fill="none" stroke="#edd39b" stroke-width="2"/>
    <text x="64" y="28" text-anchor="middle" font-family="${fonts}" font-size="${i >= 2 ? 18 : 19}" font-weight="bold" fill="${fg}">${title}</text>
    <text x="64" y="48" text-anchor="middle" font-family="${fonts}" font-size="9" fill="#fff0bf">${sub}</text></g>`).join('');
  const badges = [
    ['관제실', '출입문', '#456b69'], ['관계자 외', '출입 금지', '#435775'], ['11-04', '항공관제', '#3b6868'], ['11-05', '접근관제', '#4b6286'],
    ['VHF 121.5', '비상 주파수', '#456b69'], ['비행 정보', '상시 확인', '#536d91'], ['옥상 출입', '안전 확인', '#8b6652'], ['분리수거', '깨끗한 동네', '#548675'],
  ].map(([a, b, bg], i) => `<g transform="translate(${i * 64},72)"><rect x="2" y="2" width="60" height="52" rx="3" fill="${bg}" stroke="#f1dfb9" stroke-width="2"/><text x="32" y="24" text-anchor="middle" font-family="${fonts}" font-size="${a.length > 5 ? 10 : 13}" fill="#fff5df">${a}</text><text x="32" y="42" text-anchor="middle" font-family="${fonts}" font-size="8" fill="#f4d88f">${b}</text></g>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f6f0df"/>${row}${badges}</svg>`, 512, 256);
}

let cachedTextures;
async function textures() {
  if (!cachedTextures) cachedTextures = [
    await plasterTexture(P.white, { size: 128, seed: 151 }),
    await roofTexture(P.navy, { size: 128, rows: 7, seed: 154 }),
    await signArt(),
  ];
  return cachedTextures;
}

function windowFrame(M, facing, u, y, wall, width, height, cross = true) {
  const front = facing === '+z' || facing === '-z';
  const sign = facing[0] === '+' ? 1 : -1;
  const place = (along, yy, off) => front
    ? [u + (facing === '-z' ? -along : along), yy, wall + sign * off]
    : [wall + sign * off, yy, u + (facing === '-x' ? -along : along)];
  const add = (mat, along, yy, off, w, h, t) => {
    const [x, py, z] = place(along, yy, off);
    return front ? box(mat, x, py, z, w, h, t) : box(mat, x, py, z, t, h, w);
  };
  // The clean, original-colour pane is recessed a little behind the visible frame.
  add(M.glass, 0, y, 0.014, width, height, 0.014);
  for (const s of [-1, 1]) add(M.ivory, s * (width / 2 + 0.025), y, 0.039, 0.055, height + 0.09, 0.055);
  for (const s of [-1, 1]) add(M.ivory, 0, y + s * (height / 2 + 0.025), 0.039, width + 0.10, 0.055, 0.055);
  if (cross) {
    add(M.ivory, 0, y, 0.045, 0.035, height, 0.04);
    add(M.ivory, 0, y - 0.13, 0.045, width, 0.032, 0.04);
  }
  add(M.sand, 0, y - height / 2 - 0.095, 0.075, width + 0.17, 0.075, 0.16);
}

function atlasCell(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 512, (v + rh) / 256, (u + rw) / 512, (v + rh) / 256, (u + rw) / 512, v / 256, u / 512, v / 256];
  return p;
}

function plant(M, x, z, scale = 1) {
  const ph = 0.29 * scale;
  cylinder(M.pot, x, ph / 2, z, 0.15 * scale, ph, { ...tube, seg: 10 });
  cylinder(M.ivory, x, ph - 0.018, z, 0.158 * scale, 0.04 * scale, { ...tube, seg: 10 });
  cylinder(M.dark, x, ph + 0.008, z, 0.127 * scale, 0.018, { ...tube, seg: 10 });
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, lx = x + Math.cos(a) * 0.075 * scale, lz = z + Math.sin(a) * 0.075 * scale;
    const leaf = roundedBox(i % 2 ? M.leaf2 : M.leaf, lx, ph + 0.17 * scale, lz, 0.12 * scale, 0.22 * scale, 0.10 * scale, 0.035 * scale, soft);
    transform(leaf, { rotZ: (i % 2 ? -1 : 1) * 19, rotY: i * 72, about: [lx, ph + 0.17 * scale, lz] });
  }
  cylinder(M.leaf, x, ph + 0.25 * scale, z, 0.018 * scale, 0.28 * scale, { ...tube, seg: 6 });
}

function acUnit(M, x, y, z, side) {
  box(M.steel, x - side * 0.06, y - 0.32, z, 0.33, 0.05, 0.68);
  roundedBox(M.ivory, x, y, z, 0.32, 0.48, 0.64, 0.025, soft);
  cylinder(M.dark, x + side * 0.17, y, z, 0.17, 0.018, { ...tube, axis: 'x', seg: 12 });
  cylinder(M.steel, x + side * 0.184, y, z, 0.115, 0.012, { ...tube, axis: 'x', seg: 10 });
  for (const yy of [-0.11, -0.055, 0, 0.055, 0.11]) box(M.steel, x + side * 0.19, y + yy, z, 0.015, 0.018, 0.34);
}

function bench(M, x, z) {
  for (const dx of [-0.42, 0.42]) {
    box(M.metal, x + dx, 0.22, z, 0.05, 0.44, 0.30);
    box(M.metal, x + dx, 0.58, z - 0.13, 0.045, 0.34, 0.045);
  }
  for (let i = 0; i < 3; i++) roundedBox(M.wood, x, 0.43, z - 0.105 + i * 0.105, 1.16, 0.055, 0.082, 0.01, soft);
  for (const y of [0.62, 0.75]) box(M.wood, x, y, z - 0.14, 1.15, 0.09, 0.04);
}

function door(M, row, trimColor) {
  const { x, z } = row.entrance;
  const w = 0.68, h = 1.58, cy = 0.92;
  const face = z - 0.018;
  box(M.dark, x, cy, face - 0.070, w + 0.20, h + 0.18, 0.09);
  box(M.ivory, x, cy, face - 0.018, w + 0.08, h + 0.08, 0.06);
  box(M.door, x, cy, face, w, h, 0.035);
  // Door light, kick plate, narrow clean glazed upper panel and push bar.
  box(M.glass, x - 0.06, 1.30, face + 0.022, 0.28, 0.52, 0.014);
  box(M.ivory, x - 0.06, 1.30, face + 0.033, 0.035, 0.52, 0.018);
  box(M.ivory, x - 0.06, 1.30, face + 0.033, 0.28, 0.035, 0.018);
  box(M.steel, x, 0.33, face + 0.021, 0.54, 0.15, 0.025);
  cylinder(M.steel, x + 0.20, 1.02, face + 0.044, 0.018, 0.38, { ...tube, axis: 'x', seg: 8 });
  box(M.steel, x - 0.01, 1.02, face + 0.044, 0.43, 0.022, 0.035);
  // Two small steps meet the threshold; no oversized forecourt.
  box(M.sand, x, 0.045, z + 0.21, 0.92, 0.09, 0.28);
  box(M.stone, x, 0.115, z + 0.04, 0.80, 0.08, 0.19);
  const signIndex = row.short.includes('04') ? (row.short.includes('-b-') ? 1 : 0) : (row.short.includes('-b-') ? 3 : 2);
  const plaqueColor = trimColor;
  roundedBox(plaqueColor, x, 2.22, face + 0.05, 1.30, 0.43, 0.10, 0.022, soft);
  atlasCell(M.sign, [signIndex * 128, 0, 128, 64], x, 2.22, face + 0.105, 1.22, 0.36);
  // Small Korean hours plaque and a warm entrance lamp sit clear of the door.
  roundedBox(M.navy, x - 0.58, 1.88, face + 0.05, 0.37, 0.24, 0.08, 0.015, soft);
  atlasCell(M.sign, [0, 72, 64, 56], x - 0.58, 1.88, face + 0.095, 0.33, 0.19);
  box(M.dark, x + 0.59, 1.88, face + 0.04, 0.14, 0.25, 0.08);
  roundedBox(M.light, x + 0.59, 1.89, face + 0.092, 0.095, 0.16, 0.035, 0.012, soft);
  // A compact, braced entrance hood preserves the tower's simple silhouette.
  box(M.roof, x, 2.62, z + 0.22, 1.30, 0.10, 0.53);
  for (const dx of [-0.48, 0.48]) {
    box(M.steel, x + dx, 2.46, z + 0.08, 0.035, 0.30, 0.04);
    const brace = box(M.steel, x + dx, 2.40, z + 0.20, 0.03, 0.23, 0.03);
    transform(brace, { rotX: 38, about: [x + dx, 2.40, z + 0.20] });
  }
  roundedBox(M.navy, x + 0.45, 1.73, face + 0.13, 0.28, 0.10, 0.025, 0.012, soft);
  atlasCell(M.sign, [128, 72, 64, 56], x + 0.45, 1.73, face + 0.146, 0.24, 0.075);
}

function wing(M, row, coreCenterX, coreW) {
  const x0 = coreCenterX + coreW / 2 - 0.035, x1 = row.w / 2 - 0.035;
  const z0 = -0.90, z1 = Math.min(1.35, row.d / 2 - 0.52), h = 2.42, t = 0.10;
  const width = x1 - x0, depth = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (width <= 0.65) return;
  // Open roofless room: floor, low front/back walls and a single end wall only.
  box(M.floor, cx, 0.19, cz, width, 0.09, depth);
  box(M.wall, cx, (0.18 + h) / 2, z1 - t / 2, width, h - 0.18, t);
  box(M.wall, cx, (0.18 + h) / 2, z0 + t / 2, width, h - 0.18, t);
  box(M.wall, x1 - t / 2, (0.18 + h) / 2, cz, t, h - 0.18, depth - 2 * t);
  for (const z of [z0 + t / 2, z1 - t / 2]) box(M.ivory, cx, h - 0.035, z, width, 0.07, t + 0.02);
  box(M.ivory, x1 - t / 2, h - 0.035, cz, t + 0.02, 0.07, depth - 0.12);
  // B room equipment is visible from above through the original open top.
  const deskX = cx - 0.06, deskZ = cz - 0.10;
  box(M.wood, deskX, 0.95, deskZ, Math.min(0.94, width * 0.54), 0.10, 0.48);
  for (const dx of [-0.35, 0.35]) box(M.metal, deskX + dx, 0.57, deskZ, 0.045, 0.72, 0.40);
  for (const dx of [-0.27, 0.27]) {
    roundedBox(M.navy, deskX + dx, 1.34, deskZ - 0.14, 0.31, 0.38, 0.055, 0.018, soft);
    box(M.sky, deskX + dx, 1.35, deskZ - 0.108, 0.25, 0.27, 0.012);
    box(M.steel, deskX + dx, 1.12, deskZ - 0.11, 0.05, 0.08, 0.07);
  }
  // Equipment cabinets sit against the shared tower wall and stop below the open roof.
  for (const dz of [-0.38, 0.32]) {
    roundedBox(M.teal, x0 + 0.23, 0.84, dz, 0.35, 1.20, 0.42, 0.025, soft);
    for (const y of [0.48, 0.72, 0.96, 1.20]) box(M.ivory, x0 + 0.23, y, dz + 0.216, 0.24, 0.025, 0.018);
    for (const y of [0.57, 0.82, 1.07]) cylinder(M.light, x0 + 0.12, y, dz + 0.23, 0.026, 0.018, { ...tube, axis: 'z', seg: 8 });
  }
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const is04 = row.short.includes('04'), expanded = row.short.includes('-b-');
  const wallColor = is04 ? (expanded ? P.peach : P.cream) : (expanded ? P.mint : P.sky);
  const roofColor = expanded ? [69, 91, 105] : [76, 93, 103];
  const doorColor = is04 ? (expanded ? P.navy : P.teal) : (expanded ? [119, 73, 62] : P.navy);
  const trimColor = is04 ? P.ivory : (expanded ? P.cream : P.white);
  const signBase = [255, 255, 255], roofBase = P.navy;
  const M = {
    wall: 0, roof: 1, glass: 2, ivory: 3, sand: 4, stone: 5, dark: 6,
    door: 7, sign: 8, steel: 9, wood: 10, leaf: 11, leaf2: 12,
    pot: 13, light: 14, floor: 15, navy: 16, teal: 17, sky: 18,
  };
  const materials = [
    { name: `Soft ${is04 ? 'sand' : 'sky'} tower plaster`, color: rgba(wallColor) },
    { name: 'Shallow slate hip roof', texture: 1, color: multiply(rgba(roofColor).slice(0, 3), rgba(roofBase).slice(0, 3)) },
    { name: 'Clean original sea-glass cabin glazing', color: [0.3467040658, 0.6239603758, 0.5583403707, 1] },
    { name: 'Porcelain cabin frames', color: rgba(trimColor) },
    { name: 'Warm sandstone ledges', color: rgba(P.sand) },
    { name: 'Concrete steps and thresholds', color: rgba([204, 192, 168]) },
    { name: 'Deep recesses and rubber', color: rgba(P.charcoal) },
    { name: 'Saturated tower entrance doors', color: rgba(doorColor) },
    { name: 'Korean control tower signage', texture: 2 },
    { name: 'Brushed aluminium details', color: rgba([124, 137, 143]) },
    { name: 'Oak bench and console trim', color: rgba(WOODS.oak.base) },
    { name: 'Sage foliage', color: rgba(P.sage) },
    { name: 'Mint foliage', color: rgba(P.mint) },
    { name: 'Terracotta planters', color: rgba(is04 ? P.clay : P.peach) },
    { name: 'Warm entrance lights', color: rgba(P.butter) },
    { name: 'Open wing equipment room floor', color: rgba(is04 ? [76, 104, 101] : [72, 92, 118]) },
    { name: 'Navy equipment and number plaques', color: rgba(P.navy) },
    { name: 'Teal equipment cabinets', color: rgba(is04 ? P.teal : P.teal) },
    { name: 'Control screens', color: rgba(P.sky) },
  ];
  const allTextures = await textures();

  // Original A shaft is narrow and centred. B preserves the entrance offset and
  // the deeper, taller shaft beside its roofless service wing.
  const coreW = expanded ? W * 0.425 : W - 2.33;
  const coreD = expanded ? D - 0.86 : D - 2.01;
  const coreX = expanded ? row.entrance.x + 0.10 : 0;
  const coreZ = expanded ? -0.43 : 0;
  const low = H - 1.37, baseTop = 0.18;
  const coreFront = coreZ + coreD / 2, coreBack = coreZ - coreD / 2;
  const coreLeft = coreX - coreW / 2, coreRight = coreX + coreW / 2;
  const footingZ = expanded ? coreZ + 0.075 : coreZ;

  // A compact footing matches the original pedestal, with the shaft standing on y=0.
  roundedBox(M.stone, coreX, 0.09, footingZ, coreW + 0.15, 0.18, coreD + 0.15, 0.028, soft);
  const wallT = 0.17, shellH = low - baseTop, doorGap = 0.88;
  // A hollow shaft shell leaves a real opening for the entrance door.
  box(M.wall, coreX, (low + baseTop) / 2, coreBack + wallT / 2, coreW - 2 * wallT, shellH, wallT, { uv: 1.4, res: 0.8 });
  for (const sx of [-1, 1]) box(M.wall, coreX + sx * (coreW / 2 - wallT / 2), (low + baseTop) / 2, coreZ, wallT, shellH, coreD, { uv: 1.4, res: 0.8 });
  const gapL = row.entrance.x - doorGap / 2, gapR = row.entrance.x + doorGap / 2;
  if (gapL > coreLeft + wallT) {
    const segW = gapL - (coreLeft + wallT);
    box(M.wall, (coreLeft + wallT + gapL) / 2, (low + baseTop) / 2, coreFront - wallT / 2, segW, shellH, wallT, { uv: 1.4, res: 0.8 });
  }
  if (gapR < coreRight - wallT) {
    const segW = coreRight - wallT - gapR;
    box(M.wall, (gapR + coreRight - wallT) / 2, (low + baseTop) / 2, coreFront - wallT / 2, segW, shellH, wallT, { uv: 1.4, res: 0.8 });
  }
  if (low > 1.90) box(M.wall, row.entrance.x, (1.90 + low) / 2, coreFront - wallT / 2, doorGap, low - 1.90, wallT, { uv: 1.4, res: 0.8 });
  box(M.sand, coreX, 0.30, footingZ, coreW + 0.03, 0.20, coreD + 0.03);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(M.ivory, coreX + sx * (coreW / 2 - 0.035), low / 2, coreZ + sz * (coreD / 2 - 0.035), 0.07, low - 0.10, 0.07);
  }
  // Thin corner piers and a belt define the shaft without changing its massing.
  for (const sx of [-1, 1]) box(M.sand, coreX + sx * (coreW / 2 - 0.07), low - 0.16, coreFront + 0.012, 0.10, 0.20, 0.045);
  box(M.ivory, coreX, low - 0.07, footingZ, coreW + 0.12, 0.12, coreD + 0.12);

  // Service louvres, a narrow side window and a utility notice break up the tall shaft.
  windowFrame(M, '-x', (coreFront + coreBack) / 2 + 0.30, low * 0.58, coreLeft - 0.014, 0.52, 0.80, false);
  for (const y of [low * 0.32, low * 0.35, low * 0.38, low * 0.41]) box(M.steel, coreRight + 0.012, y, coreZ - 0.12, 0.025, 0.027, 0.62);
  roundedBox(M.navy, coreRight + 0.045, low * 0.52, coreZ - 0.12, 0.07, 0.34, 0.48, 0.012, soft);
  for (const y of [low * 0.50, low * 0.54]) box(M.ivory, coreRight + 0.086, y, coreZ - 0.12, 0.012, 0.022, 0.34);

  door(M, row, M.ivory);

  // Cab glazing and trim follow all four original faces; panes stay flat and clean.
  const cabW = expanded ? W - 1.80 : W - 0.70;
  const cabD = expanded ? D - 0.69 : D - 0.56;
  const cabX = expanded ? row.entrance.x : 0;
  const cabZ = expanded ? 0.075 : 0;
  const paneY = low + 0.66, paneH = 1.12;
  const front = cabZ + cabD / 2, back = cabZ - cabD / 2, left = cabX - cabW / 2, right = cabX + cabW / 2;
  box(M.sand, cabX, low - 0.025, cabZ, cabW + 0.20, 0.16, cabD + 0.20);
  windowFrame(M, '+z', cabX, paneY, front - 0.012, cabW - 0.05, paneH, false);
  windowFrame(M, '-z', cabX, paneY, back + 0.012, cabW - 0.05, paneH, false);
  windowFrame(M, '+x', cabZ, paneY, right - 0.012, cabD - 0.05, paneH, false);
  windowFrame(M, '-x', cabZ, paneY, left + 0.012, cabD - 0.05, paneH, false);
  for (const u of [-0.25, 0.25]) {
    box(M.ivory, cabX + u * (cabW - 0.05), paneY, front + 0.042, 0.055, paneH + 0.07, 0.055);
    box(M.ivory, cabX + u * (cabW - 0.05), paneY, back - 0.042, 0.055, paneH + 0.07, 0.055);
  }
  for (const u of [-0.25, 0.25]) {
    box(M.ivory, right + 0.042, paneY, cabZ + u * (cabD - 0.05), 0.055, paneH + 0.07, 0.055);
    box(M.ivory, left - 0.042, paneY, cabZ + u * (cabD - 0.05), 0.055, paneH + 0.07, 0.055);
  }
  for (const z of [front + 0.045, back - 0.045]) box(M.ivory, cabX, low + 0.08, z, cabW + 0.10, 0.12, 0.10);
  for (const x of [right + 0.045, left - 0.045]) box(M.ivory, x, low + 0.08, cabZ, 0.10, 0.12, cabD + 0.10);
  // Ledge-mounted signal lamps and two camera housings are attached to the fascia.
  for (const x of [cabX - 0.62, cabX + 0.62]) {
    box(M.steel, x, low + 0.015, front + 0.10, 0.10, 0.18, 0.12);
    roundedBox(M.light, x, low - 0.02, front + 0.17, 0.10, 0.09, 0.06, 0.014, soft);
  }
  const camX = cabX + cabW / 2 - 0.13;
  box(M.steel, camX, low + 0.04, front + 0.11, 0.22, 0.035, 0.12);
  roundedBox(M.navy, camX, low - 0.04, front + 0.16, 0.17, 0.11, 0.19, 0.022, soft);
  cylinder(M.dark, camX, low - 0.04, front + 0.26, 0.043, 0.02, { ...tube, axis: 'z', seg: 10 });
  // Compact consoles sit within the glazed room; their low profiles read through the panes.
  box(M.wood, cabX, low + 0.29, cabZ - 0.12, Math.min(2.10, cabW * 0.54), 0.10, 0.54);
  for (const dx of [-0.58, 0, 0.58]) {
    roundedBox(M.navy, cabX + dx, low + 0.56, cabZ - 0.20, 0.35, 0.30, 0.045, 0.018, soft);
    box(M.sky, cabX + dx, low + 0.56, cabZ - 0.174, 0.28, 0.21, 0.012);
  }

  // Original shallow four-sided hip roof: exact catalog eaves, narrow raised ridge.
  const eave = H - 0.22, peak = H - 0.025, hx = W / 2, hz = D / 2;
  box(M.roof, 0, eave - 0.055, 0, W, 0.13, D);
  const ridgeHalf = Math.max(0.08, (W - D) / 2 - 0.08);
  const a = [-hx, eave, -hz], b = [hx, eave, -hz], c = [hx, eave, hz], d = [-hx, eave, hz];
  const r0 = [-ridgeHalf, peak, 0], r1 = [ridgeHalf, peak, 0];
  quad(M.roof, [d, c, r1, r0]); quad(M.roof, [b, a, r0, r1]);
  quad(M.roof, [a, d, r0]); quad(M.roof, [b, c, r1]);
  for (const sz of [-1, 1]) box(M.ivory, 0, eave - 0.02, sz * (hz - 0.04), W - 0.02, 0.065, 0.08);
  for (const sx of [-1, 1]) box(M.ivory, sx * (hx - 0.04), eave - 0.02, 0, 0.08, 0.065, D - 0.10);
  box(M.steel, 0, peak - 0.05, 0, ridgeHalf * 2 + 0.18, 0.055, 0.10);
  // The original roof mast remains the highest point and keeps its slender silhouette.
  cylinder(M.steel, 0.12, (H - 0.64 + H) / 2, -0.08, 0.018, 0.64, { ...tube, seg: 8 });
  roundedBox(M.navy, 0.12, H - 0.58, -0.08, 0.16, 0.07, 0.16, 0.015, soft);
  // Two short rooftop exhaust caps sit behind the roof ridge.
  for (const x of [-0.44, 0.50]) {
    cylinder(M.steel, x, H - 0.12, -hz * 0.42, 0.055, 0.20, { ...tube, seg: 8 });
    cylinder(M.ivory, x, H - 0.02, -hz * 0.42, 0.082, 0.035, { ...tube, seg: 8 });
  }

  // Downpipes, clips and a side AC condenser make the tall shaft serviceable.
  for (const sx of [-1, 1]) {
    const x = coreX + sx * (coreW / 2 - 0.055), z = coreBack + 0.055;
    cylinder(M.teal, x, (low - 0.16) / 2, z, 0.027, low - 0.16, { ...tube, seg: 8 });
    for (const y of [0.45, low * 0.42, low * 0.75]) box(M.steel, x, y, z + 0.025, 0.09, 0.035, 0.06);
    cylinder(M.teal, x, 0.18, coreBack + 0.075, 0.027, 0.13, { ...tube, axis: 'z', seg: 8 });
  }
  const acSide = coreLeft - 0.18;
  acUnit(M, acSide, Math.min(2.4, low * 0.37), coreZ - 0.10, -1);
  for (const sx of [-1, 1]) {
    const x = coreX + sx * (coreW / 2 - 0.12);
    box(M.steel, x, low - 0.46, coreFront + 0.055, 0.20, 0.05, 0.11);
    for (let i = 0; i < 4; i++) box(M.navy, x, low - 0.61 + i * 0.085, coreFront + 0.095, 0.12, 0.025, 0.025);
  }

  if (expanded) wing(M, row, coreX, coreW);

  // Street-scale life is kept within the eaves and away from the entrance.
  const itemZ = Math.min(row.entrance.z + 0.31, D / 2 - 0.22);
  const freeX = row.entrance.x < 0 ? 1 : -1;
  const plantX = Math.max(-W / 2 + 0.30, Math.min(W / 2 - 0.30, row.entrance.x + freeX * (expanded ? 1.72 : 1.45)));
  plant(M, plantX, itemZ, 0.86);
  plant(M, -plantX * 0.80, itemZ - 0.05, 0.73);
  bench(M, Math.max(-W / 2 + 0.78, Math.min(W / 2 - 0.78, row.entrance.x + freeX * 0.92)), D / 2 - 0.37);
  // A small, ground-level waste sorter and a two-arch bicycle stand.
  const binX = Math.max(-W / 2 + 0.24, Math.min(W / 2 - 0.24, row.entrance.x - freeX * 1.55));
  roundedBox(M.teal, binX, 0.25, D / 2 - 0.27, 0.34, 0.48, 0.26, 0.025, soft);
  box(M.ivory, binX, 0.50, D / 2 - 0.27, 0.38, 0.045, 0.29);
  atlasCell(M.sign, [448, 72, 64, 56], binX, 0.29, D / 2 - 0.132, 0.27, 0.13);
  for (const dx of [-0.18, 0.18]) {
    cylinder(M.steel, row.entrance.x + dx, 0.24, D / 2 - 0.22, 0.018, 0.48, { ...tube, seg: 8 });
    cylinder(M.steel, row.entrance.x + dx, 0.48, D / 2 - 0.22, 0.018, 0.36, { ...tube, axis: 'x', seg: 8 });
  }

  return { materials, textures: allTextures, bake: { rays: 48, far: 1.2, strength: 0.15 } };
}
