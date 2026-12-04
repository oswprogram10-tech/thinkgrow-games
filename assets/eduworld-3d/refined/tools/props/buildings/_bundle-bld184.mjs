import { box, cylinder, decal, prism, allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgb = (c, a = 1) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), a];
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const B = box;

const schemes = {
  teaA: {
    wall: [235, 213, 157], inner: [249, 230, 184], trim: [251, 237, 202], roof: [79, 105, 116],
    canopy: [137, 166, 96], sign: [43, 105, 83], door: [29, 90, 73], wood: [164, 119, 73],
    accent: [111, 75, 49], produce: [122, 79, 48], subtitle: '차와 커피 향 가득',
  },
  teaB: {
    wall: [240, 218, 174], inner: [252, 235, 199], trim: [251, 239, 210], roof: [79, 105, 116],
    canopy: [195, 104, 72], sign: [44, 102, 110], door: [31, 78, 91], wood: [151, 106, 70],
    accent: [93, 68, 51], produce: [136, 81, 47], subtitle: '좋은 원두 · 정성스런 차',
  },
  honeyA: {
    wall: [241, 214, 133], inner: [252, 231, 171], trim: [255, 241, 197], roof: [79, 105, 116],
    canopy: [129, 158, 83], sign: [49, 112, 75], door: [43, 88, 57], wood: [168, 119, 62],
    accent: [111, 74, 39], produce: [206, 145, 40], subtitle: '국산 천연꿀 · 소량 채밀',
  },
  honeyB: {
    wall: [240, 205, 161], inner: [251, 226, 188], trim: [255, 237, 207], roof: [79, 105, 116],
    canopy: [190, 99, 73], sign: [48, 101, 123], door: [39, 73, 103], wood: [153, 102, 73],
    accent: [94, 65, 48], produce: [209, 147, 42], subtitle: '산지 직송 · 달콤한 한 병',
  },
};

const materialColors = {
  glass: [144, 207, 215], floor: [221, 195, 143], stone: [204, 189, 160], metal: [99, 113, 118],
  brass: [209, 167, 82], lamp: [255, 214, 119], leaf: [101, 145, 77], leafLight: [144, 179, 96],
  planter: [185, 112, 75], dark: [62, 62, 54], cream: [252, 243, 220], teaDark: [91, 55, 34], teaLight: [192, 148, 77],
  paper: [243, 229, 196], honey: [221, 155, 42], honeyLite: [240, 191, 73], cream2: [255, 246, 219],
};

function makeMaterials(c) {
  const names = [
    ['warm painted exterior', c.wall], ['sunlit interior plaster', c.inner], ['matte slate roof', c.roof],
    ['slate edge', [56, 77, 87]], ['ivory window trim', c.trim], ['saturated shop doors', c.door],
    ['door inset', c.accent], ['clear aqua glass', materialColors.glass], ['solid shop canopy', c.canopy],
    ['painted oak joinery', c.wood], ['warm stone', materialColors.stone], ['galvanized fittings', materialColors.metal],
    ['aged brass', materialColors.brass], ['amber door lamp', materialColors.lamp], ['planter leaves', materialColors.leaf],
    ['sunlit leaves', materialColors.leafLight], ['deep reveal', materialColors.dark], ['shop emblem backing', c.sign],
    ['coffee and tea goods', c.produce], ['coffee bean', c.accent], ['honey jars', materialColors.honey],
    ['honey highlights', materialColors.honeyLite], ['wood shelf', c.wood], ['soft display label', materialColors.paper],
  ];
  const materials = names.map(([name, color]) => ({ name, color: rgb(color) }));
  materials[7] = { name: 'clean lightly tinted glass', color: rgb(materialColors.glass) };
  materials.push({ name: 'Korean shop fascia artwork', texture: 0 });
  materials.push({ name: 'house number and open sign artwork', texture: 1 });
  return materials;
}

async function signTexture(c, isHoney) {
  const title = isHoney ? '벌꿀 전문점' : '차·커피 원두 판매점';
  const brand = hex(c.sign), warm = '#fff5d8', gold = '#f2ce73';
  const icon = isHoney
    ? `<path d="M50 34l13-8 14 8v16L63 59 50 50Z" fill="none" stroke="${gold}" stroke-width="4"/><path d="M75 34l13-8 14 8v16L88 59 75 50Z" fill="none" stroke="${gold}" stroke-width="4"/><path d="M63 59l13-8 14 8v15L76 82 63 74Z" fill="none" stroke="${gold}" stroke-width="4"/><circle cx="108" cy="72" r="7" fill="${warm}"/><path d="M107 80l-8 10m11-8 8 7m-14-22-9-7m13 5 9-8" stroke="${warm}" stroke-width="3" stroke-linecap="round"/>`
    : `<path d="M46 38h41l-4 35q-2 10-17 10T49 73Z" fill="${warm}"/><path d="M86 45q24-4 18 13-3 8-17 8" fill="none" stroke="${gold}" stroke-width="6"/><path d="M45 91h54" stroke="${gold}" stroke-width="5" stroke-linecap="round"/><path d="M58 25q-7-8 0-15m16 15q-7-8 0-15" fill="none" stroke="${warm}" stroke-width="4" stroke-linecap="round"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" rx="10" fill="${brand}"/><rect x="6" y="6" width="500" height="116" rx="8" fill="none" stroke="${gold}" stroke-width="4"/><path d="M132 14v100" stroke="${gold}" stroke-width="2" opacity=".8"/><g>${icon}</g><text x="324" y="62" font-family="WenQuanYi Zen Hei" font-size="43" font-weight="bold" text-anchor="middle" fill="${warm}">${title}</text><text x="324" y="100" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="${gold}">${c.subtitle}</text></svg>`;
  return drawing(svg, 512, 128);
}

async function smallLabels() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128" font-family="WenQuanYi Zen Hei"><rect x="3" y="5" width="122" height="118" rx="9" fill="#fff4cf" stroke="#587565" stroke-width="5"/><text x="64" y="47" font-size="17" text-anchor="middle" fill="#665642">우리 동네</text><text x="64" y="90" font-size="32" font-weight="bold" text-anchor="middle" fill="#365f59">12-7</text><rect x="131" y="5" width="122" height="118" rx="9" fill="#fff0bd" stroke="#587565" stroke-width="5"/><circle cx="192" cy="36" r="16" fill="#d8a94a"/><path d="M183 36h18m-9-9v18" stroke="#fff7df" stroke-width="3"/><text x="192" y="83" font-size="22" font-weight="bold" text-anchor="middle" fill="#365f59">영업중</text><text x="192" y="106" font-size="10" text-anchor="middle" fill="#80694d">OPEN</text></svg>`;
  return drawing(svg, 256, 128);
}

function atlasDecal(material, x, y, z, w, h, facing, cell) {
  const p = decal(material, x, y, z, w, h, facing), u0 = cell * 0.5;
  p.uvs = p.uvs.map((v, i) => i % 2 === 0 ? u0 + v * 0.5 : v);
  return p;
}

function hippedRoof(material, cx, eaveY, cz, w, d, ridgeY) {
  const hx = w / 2, hz = d / 2, ridgeHalf = (w - d) / 2;
  const A = [-hx, 0, -hz], D = [-hx, 0, hz], C = [hx, 0, hz], E = [hx, 0, -hz];
  const R1 = [-ridgeHalf, ridgeY - eaveY, 0], R2 = [ridgeHalf, ridgeY - eaveY, 0];
  const faces = [[D, C, R2, R1], [E, A, R1, R2], [C, E, R2], [A, D, R1]];
  const P = [], N = [], U = [], I = [];
  for (const face of faces) {
    const e1 = face[1].map((v, k) => v - face[0][k]), e2 = face[2].map((v, k) => v - face[0][k]);
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const len = Math.hypot(...n); n = n.map((v) => v / len);
    const flip = n[1] < 0; if (flip) n = n.map((v) => -v);
    const base = P.length / 3;
    for (const p of face) {
      P.push(cx + p[0], eaveY + p[1], cz + p[2]); N.push(...n); U.push((p[0] + hx) / 1.2, (p[2] + hz) / 1.2);
    }
    const ix = face.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    for (let i = 0; i < ix.length; i += 3) {
      const tri = ix.slice(i, i + 3).map((k) => base + k); I.push(...(flip ? [tri[0], tri[2], tri[1]] : tri));
    }
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [cx - hx, eaveY, cz - hz], max: [cx + hx, ridgeY, cz + hz] } };
  allParts().push(part);
}

function facadeWall(mat, faceZ, face, x0, x1, y0, y1, openings, thick = 0.14) {
  const breaks = [...new Set([y0, y1, ...openings.flatMap((o) => [Math.max(y0, o.y - o.h / 2), Math.min(y1, o.y + o.h / 2)])])].sort((a, b) => a - b);
  for (let i = 0; i < breaks.length - 1; i++) {
    const lo = breaks[i], hi = breaks[i + 1]; if (hi - lo < 0.015) continue;
    const blocked = openings.filter((o) => o.y - o.h / 2 <= lo + 0.005 && o.y + o.h / 2 >= hi - 0.005)
      .map((o) => [Math.max(x0, o.x - o.w / 2), Math.min(x1, o.x + o.w / 2)]).sort((a, b) => a[0] - b[0]);
    let cursor = x0;
    for (const [a, b] of blocked) { if (a - cursor > 0.025) B(mat, (cursor + a) / 2, (lo + hi) / 2, faceZ - face * thick / 2, a - cursor, hi - lo, thick); cursor = Math.max(cursor, b); }
    if (x1 - cursor > 0.025) B(mat, (cursor + x1) / 2, (lo + hi) / 2, faceZ - face * thick / 2, x1 - cursor, hi - lo, thick);
  }
}

function sideWall(mat, side, xFace, zBack, zFront, y0, y1, openings, thick = 0.14) {
  const breaks = [...new Set([y0, y1, ...openings.flatMap((o) => [Math.max(y0, o.y - o.h / 2), Math.min(y1, o.y + o.h / 2)])])].sort((a, b) => a - b);
  for (let i = 0; i < breaks.length - 1; i++) {
    const lo = breaks[i], hi = breaks[i + 1]; if (hi - lo < 0.015) continue;
    const blocked = openings.filter((o) => o.y - o.h / 2 <= lo + 0.005 && o.y + o.h / 2 >= hi - 0.005)
      .map((o) => [Math.max(zBack, o.z - o.w / 2), Math.min(zFront, o.z + o.w / 2)]).sort((a, b) => a[0] - b[0]);
    let cursor = zBack;
    for (const [a, b] of blocked) { if (a - cursor > 0.025) B(mat, xFace - side * thick / 2, (lo + hi) / 2, (cursor + a) / 2, thick, hi - lo, a - cursor); cursor = Math.max(cursor, b); }
    if (zFront - cursor > 0.025) B(mat, xFace - side * thick / 2, (lo + hi) / 2, (cursor + zFront) / 2, thick, hi - lo, zFront - cursor);
  }
}

function frontWindow(c, x, y, w, h, z, face = 1, flowerBox = false) {
  const paneZ = z + face * 0.026, frameZ = z + face * 0.082, wt = 0.065;
  B(7, x, y, paneZ, w - 2 * wt, h - 2 * wt, 0.014);
  B(4, x - w / 2 + wt / 2, y, frameZ, wt, h + 0.025, 0.075);
  B(4, x + w / 2 - wt / 2, y, frameZ, wt, h + 0.025, 0.075);
  B(4, x, y + h / 2 - wt / 2, frameZ, w, wt, 0.075);
  B(4, x, y - h / 2 + wt / 2, frameZ, w, wt, 0.075);
  B(9, x, y, z + face * 0.094, 0.038, h - 0.12, 0.04);
  B(9, x, y + 0.045, z + face * 0.095, w - 0.13, 0.035, 0.04);
  B(10, x, y - h / 2 - 0.075, z + face * 0.10, w + 0.14, 0.08, 0.20);
  if (flowerBox) {
    B(9, x, y - h / 2 - 0.19, z + face * 0.13, w * 0.76, 0.16, 0.18);
    for (let i = 0; i < 4; i++) {
      const px = x - w * 0.27 + i * w * 0.18;
      B(i % 2 ? 14 : 15, px, y - h / 2 - 0.07, z + face * 0.13, 0.13, 0.10, 0.12);
    }
  }
}

function sideWindow(c, side, xFace, zc, y, w, h) {
  const paneX = xFace + side * 0.026, frameX = xFace + side * 0.082, wt = 0.065;
  B(7, paneX, y, zc, 0.014, h - 2 * wt, w - 2 * wt);
  B(4, frameX, y, zc - w / 2 + wt / 2, 0.075, h + 0.025, wt);
  B(4, frameX, y, zc + w / 2 - wt / 2, 0.075, h + 0.025, wt);
  B(4, frameX, y - h / 2 + wt / 2, zc, 0.075, wt, w);
  B(4, frameX, y + h / 2 - wt / 2, zc, 0.075, wt, w);
  B(9, xFace + side * 0.094, y, zc, 0.04, h - 0.12, 0.038);
  B(10, xFace + side * 0.10, y - h / 2 - 0.075, zc, 0.20, 0.08, w + 0.14);
}

function door(c, x, faceZ, face, upperY, rear = false) {
  const w = rear ? 0.84 : 0.88, h = rear ? 1.94 : 2.02, base = 0.12;
  const outZ = faceZ + face * 0.09, leafZ = faceZ + face * 0.045;
  B(16, x, base + h / 2, faceZ - face * 0.075, w + 0.15, h + 0.14, 0.10);
  B(4, x - w / 2 - 0.045, base + h / 2, outZ + face * 0.04, 0.09, h + 0.11, 0.12);
  B(4, x + w / 2 + 0.045, base + h / 2, outZ + face * 0.04, 0.09, h + 0.11, 0.12);
  B(4, x, base + h + 0.075, outZ + face * 0.04, w + 0.19, 0.10, 0.12);
  B(5, x, base + h / 2, leafZ, w, h, 0.095);
  B(6, x, base + 0.34, faceZ + face * 0.102, w - 0.16, 0.36, 0.018);
  B(6, x, base + h - 0.47, faceZ + face * 0.102, w - 0.16, 0.54, 0.018);
  B(7, x, base + h - 0.47, faceZ + face * 0.116, 0.32, 0.39, 0.012);
  B(4, x, base + h - 0.47, faceZ + face * 0.13, 0.045, 0.43, 0.035);
  cylinder(12, x + (rear ? -0.26 : 0.27), base + h * 0.49, faceZ + face * 0.15, 0.026, 0.035, { axis: 'z', seg: 8, res: 2 });
  B(12, x, base + 0.15, faceZ + face * 0.11, w - 0.13, 0.045, 0.022);
  const stepZ = faceZ + face * 0.08;
  B(10, x, 0.055, stepZ + face * 0.065, w + 0.36, 0.11, 0.13);
  B(4, x, 0.115, stepZ + face * 0.065, w + 0.18, 0.035, 0.13);
  if (!rear) {
    const lightX = x - w / 2 - 0.22;
    B(9, lightX, upperY, faceZ + 0.11, 0.10, 0.24, 0.13);
    B(13, lightX, upperY, faceZ + 0.19, 0.07, 0.14, 0.04);
  }
}

function productDisplay(isHoney, x, y, w, frontZ, variant) {
  // A shallow display immediately inside the framed plane remains visible through this catalog's solid-color glass.
  const shelfZ = frontZ + 0.105, shelfY = y - 0.30;
  B(22, x, shelfY, shelfZ, w - 0.14, 0.065, 0.16);
  const n = variant ? 5 : 4, gap = (w - 0.42) / (n - 1);
  for (let i = 0; i < n; i++) {
    const px = x - (n - 1) * gap / 2 + i * gap;
    if (isHoney) {
      const r = variant ? 0.092 : 0.102, bodyH = variant ? 0.27 : 0.30;
      cylinder(20, px, shelfY + 0.18, shelfZ, r, bodyH, { seg: 8, res: 2 });
      cylinder(21, px, shelfY + 0.18 + bodyH / 2 + 0.035, shelfZ, r * 1.05, 0.07, { seg: 8, res: 2 });
      B(23, px, shelfY + 0.18, shelfZ + r + 0.006, r * 1.42, 0.085, 0.018);
    } else {
      const color = i % 2 ? 18 : 19;
      cylinder(color, px, shelfY + 0.18, shelfZ, 0.085, 0.30, { seg: 8, res: 2 });
      cylinder(12, px, shelfY + 0.345, shelfZ, 0.088, 0.045, { seg: 8, res: 2 });
      B(23, px, shelfY + 0.17, shelfZ + 0.087, 0.095, 0.075, 0.016);
    }
  }
  B(9, x, shelfY - 0.14, shelfZ, w - 0.2, 0.06, 0.12);
}

function frontBadge(c, x, y, z, w, h, cell) {
  B(17, x, y, z, w + 0.06, h + 0.045, 0.045);
  atlasDecal(25, x, y, z + 0.027, w, h, '+z', cell);
}

function acUnit(xFace, y, z) {
  B(11, xFace + 0.045, y - 0.25, z, 0.15, 0.045, 0.58);
  B(11, xFace + 0.045, y - 0.25, z + 0.19, 0.05, 0.11, 0.08);
  B(11, xFace + 0.045, y - 0.25, z - 0.19, 0.05, 0.11, 0.08);
  B(4, xFace + 0.08, y, z, 0.15, 0.46, 0.70);
  cylinder(16, xFace + 0.161, y, z, 0.155, 0.016, { axis: 'x', seg: 10, res: 2 });
  cylinder(11, xFace + 0.174, y, z, 0.12, 0.014, { axis: 'x', seg: 10, res: 2 });
  for (const dz of [-0.19, -0.11, 0, 0.11, 0.19]) B(11, xFace + 0.184, y, z + dz, 0.012, 0.36, 0.018);
}

function drainpipe(side, x, z, topY) {
  cylinder(11, x, topY / 2, z, 0.027, topY, { seg: 8, res: 4 });
  for (const y of [0.43, 1.32, topY - 0.24]) B(11, x - side * 0.035, y, z, 0.09, 0.035, 0.055);
  B(11, x, 0.13, z + (z < 0 ? -0.08 : 0.08), 0.055, 0.055, 0.18);
}

function smallCrate(x, y, z, w = 0.76) {
  B(9, x, y + 0.30, z, w, 0.58, 0.46);
  B(12, x, y + 0.60, z, w + 0.05, 0.055, 0.50);
  B(16, x, y + 0.47, z + 0.235, w - 0.10, 0.025, 0.012);
}

function pottedPlant(x, z) {
  cylinder(14, x, 0.20, z, 0.17, 0.34, { seg: 8, res: 3 });
  B(10, x, 0.08, z, 0.36, 0.06, 0.34);
  cylinder(16, x, 0.385, z, 0.145, 0.025, { seg: 8, res: 2 });
  for (const [dx, dy, dz, w] of [[0, 0.58, 0, 0.26], [-0.12, 0.51, 0.04, 0.21], [0.12, 0.52, -0.03, 0.21]]) {
    B(14, x + dx, dy, z + dz, w, 0.25, w * 0.70);
  }
}

function wallBench(xFace, z) {
  const cx = xFace + 0.06;
  B(9, cx, 0.51, z, 0.34, 0.09, 1.02);
  B(9, xFace + 0.035, 0.87, z, 0.08, 0.50, 0.98);
  for (const dz of [-0.36, 0.36]) {
    B(11, xFace + 0.08, 0.27, z + dz, 0.055, 0.43, 0.055);
    B(11, xFace - 0.025, 0.28, z + dz, 0.055, 0.44, 0.055);
  }
  B(11, xFace + 0.11, 0.33, z, 0.045, 0.06, 0.77);
}

async function storefront(c, row, isHoney, isTwoStorey) {
  const materials = makeMaterials(c), isB = isTwoStorey;
  const frontZ = row.entrance?.z ?? row.d / 2 - 0.23, backZ = -frontZ, halfW = row.w / 2;
  const wallW = row.w - (isB ? 0.62 : 0.48), sideX = wallW / 2, x0 = -sideX, x1 = sideX;
  const floorY = 0.18, eaveY = isB ? 4.32 : row.h - 0.63;
  const doorX = row.entrance?.x ?? 0, doorH = isB ? 2.02 : 2.02;
  const first = [
    { x: -1.62, y: 1.40, w: 1.34, h: 1.08 },
    { x: 1.57, y: 1.40, w: 1.34, h: 1.08 },
  ];
  const low = first.map((o) => ({ ...o }));
  const openings = [...low, { x: doorX, y: floorY + doorH / 2, w: 0.88, h: doorH }];
  const upper = isB ? [-2.05, 0, 2.05].map((x) => ({ x, y: 3.66, w: 1.12, h: 0.88 })) : [];
  openings.push(...upper);

  // Thin plinth and a finished shop floor; there is no broad surrounding plaza.
  B(10, 0, 0.12, (frontZ + backZ) / 2, wallW - 0.10, 0.18, frontZ - backZ - 0.10);
  B(1, 0, 0.205, (frontZ + backZ) / 2, wallW - 0.28, 0.10, frontZ - backZ - 0.30);

  // The walls are built around real window and doorway openings so the display goods sit behind clear glass.
  facadeWall(0, frontZ, 1, x0, x1, floorY, eaveY - 0.11, openings, 0.15);
  const rearOpenings = [
    { x: 0.76, y: floorY + 1.94 / 2, w: 0.84, h: 1.94 },
    { x: -1.38, y: 1.48, w: 0.94, h: 0.86 },
  ];
  facadeWall(0, backZ, -1, x0, x1, floorY, eaveY - 0.11, rearOpenings, 0.15);
  const sideOpenings = [-1.12, 0.52].map((z) => ({ z, y: 1.40, w: 0.78, h: 1.04 }));
  if (isB) sideOpenings.push({ z: -0.45, y: 3.62, w: 0.96, h: 0.82 });
  sideWall(0, 1, sideX, backZ, frontZ, floorY, eaveY - 0.11, sideOpenings, 0.15);
  sideWall(0, -1, -sideX, backZ, frontZ, floorY, eaveY - 0.11, sideOpenings, 0.15);

  // Warm reveals along the corners and floor line make the boxy original feel carefully finished.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    B(4, sx * (sideX - 0.07), eaveY / 2, sz > 0 ? frontZ - 0.025 : backZ + 0.025, 0.10, eaveY - floorY, 0.13);
  }
  B(4, 0, 0.29, frontZ + 0.014, wallW - 0.22, 0.075, 0.06);
  B(4, 0, 0.29, backZ - 0.014, wallW - 0.22, 0.075, 0.06);

  for (const win of low) {
    frontWindow(c, win.x, win.y, win.w, win.h, frontZ, 1);
    productDisplay(isHoney, win.x, win.y, win.w, frontZ, isB ? 1 : 0);
  }
  // No flower box under the middle window: it would cover the signboard below it.
  for (const win of upper) frontWindow(c, win.x, win.y, win.w, win.h, frontZ, 1, Math.abs(win.x) > 0.3);
  sideOpenings.forEach((win) => {
    sideWindow(c, 1, sideX, win.z, win.y, win.w, win.h);
    sideWindow(c, -1, -sideX, win.z, win.y, win.w, win.h);
  });
  frontWindow(c, -1.38, 1.48, 0.94, 0.86, backZ, -1);
  door(c, doorX, frontZ, 1, 2.16);
  door(c, 0.76, backZ, -1, 2.16, true);
  frontBadge(c, doorX + 0.61, 2.14, frontZ + 0.12, 0.39, 0.24, 1);

  // A compact framed Korean fascia retains the original emblem position directly above the canopy.
  const signY = isB ? 2.91 : 2.70, signW = isB ? 2.12 : 1.95, signH = isB ? 0.50 : 0.58;
  const signZ = frontZ + 0.12;
  B(17, 0, signY, signZ, signW + 0.11, signH + 0.10, 0.10);
  decal(24, 0, signY, signZ + 0.056, signW, signH, '+z');
  B(12, 0, signY + signH / 2 - 0.035, signZ + 0.066, signW - 0.10, 0.025, 0.025);

  // Canopy is a full-width, solid slab; the enlarged shop keeps its original side wrap and slim posts.
  const canopyY = isB ? 2.47 : 2.28, canopyThick = isB ? 0.20 : 0.18;
  const canopyDepth = row.d / 2 - frontZ + 0.22, canopyZ = row.d / 2 - canopyDepth / 2;
  B(8, 0, canopyY, canopyZ, row.w, canopyThick, canopyDepth);
  B(8, 0, canopyY - 0.13, row.d / 2 - 0.045, row.w - 0.08, 0.20, 0.075);
  if (isB) {
    B(8, sideX + (halfW - sideX) / 2, canopyY, 0, halfW - sideX, canopyThick, row.d - 0.22);
    for (const x of [-halfW + 0.15, halfW - 0.15]) {
      B(9, x, canopyY / 2, row.d / 2 - 0.09, 0.095, canopyY - 0.05, 0.10);
      B(10, x, 0.07, row.d / 2 - 0.09, 0.19, 0.12, 0.18);
    }
  } else {
    // Short returns at the canopy corners keep the small original's green eave wrapping the walls.
    for (const side of [-1, 1]) B(8, side * (halfW - 0.14), canopyY, frontZ - 0.20, 0.28, canopyThick, 0.42);
  }

  if (!isB) {
    // The original's low hipped slate cap remains a four-sided hip roof, with its ridge at the catalog height.
    const eave = row.h - 0.63;
    hippedRoof(2, 0, eave, 0, row.w, row.d, row.h);
    for (const z of [-row.d / 2 + 0.045, row.d / 2 - 0.045]) B(3, 0, eave - 0.025, z, row.w - 0.09, 0.09, 0.09);
    for (const x of [-halfW + 0.045, halfW - 0.045]) B(3, x, eave - 0.025, 0, 0.09, 0.09, row.d - 0.09);
    // Low wide exhaust boxes sit below the ridge line rather than becoming chimneys.
    B(11, -1.14, eave + 0.27, -0.48, 0.64, 0.20, 0.45);
    B(3, -1.14, eave + 0.38, -0.48, 0.68, 0.045, 0.49);
    for (let i = 0; i < 3; i++) B(4, -1.38 + i * 0.24, eave + 0.27, -0.716, 0.045, 0.12, 0.02);
  } else {
    // Two-storey block: dark flat roof recessed inside the cream parapet.
    const roofY = 4.43, parapetTop = 4.68;
    B(2, 0, roofY, 0, row.w - 0.35, 0.12, row.d - 0.35);
    const parapet = 0.18;
    B(1, 0, parapetTop - parapet / 2, row.d / 2 - parapet / 2, row.w, parapet, parapet);
    B(1, 0, parapetTop - parapet / 2, -row.d / 2 + parapet / 2, row.w, parapet, parapet);
    B(1, -halfW + parapet / 2, parapetTop - parapet / 2, 0, parapet, parapet, row.d - 2 * parapet);
    B(1, halfW - parapet / 2, parapetTop - parapet / 2, 0, parapet, parapet, row.d - 2 * parapet);
    B(4, 0, parapetTop - 0.035, row.d / 2 - parapet / 2, row.w, 0.07, parapet);
    B(4, 0, parapetTop - 0.035, -row.d / 2 + parapet / 2, row.w, 0.07, parapet);

    // The rooftop room keeps its compact footprint and left-right gable ridge.
    const cabinW = 2.34, cabinD = 1.62, cabinBottom = roofY + 0.06, cabinEave = row.h - 0.73;
    const cabinWallH = cabinEave - cabinBottom, cabinZ = -0.05;
    B(1, 0, cabinBottom + cabinWallH / 2, cabinZ, cabinW, cabinWallH, cabinD);
    B(4, 0, cabinBottom + 0.10, cabinZ, cabinW + 0.08, 0.12, cabinD + 0.08);
    prism(2, 1, 0, cabinEave, cabinZ, cabinW, cabinD, row.h - cabinEave - 0.0302694, { ridge: 'x', slab: 0.08, res: 1 });
    // A squat rooftop utility tank and vent enliven the roof without changing the crown silhouette.
    B(10, 1.62, 4.55, -1.45, 0.72, 0.12, 0.64);
    cylinder(11, 1.62, 4.77, -1.45, 0.23, 0.32, { seg: 10, res: 3 });
    B(4, 1.62, 4.94, -1.45, 0.50, 0.045, 0.50);
    B(11, -1.55, 4.59, -1.38, 0.68, 0.24, 0.54);
    B(3, -1.55, 4.72, -1.38, 0.72, 0.045, 0.58);
  }

  // Hardware and street life stay under the roofline and within the catalog footprint.
  acUnit(sideX, isB ? 2.05 : 2.02, -0.45);
  drainpipe(1, sideX - 0.055, backZ + 0.10, eaveY - 0.03);
  const merchandiseX = -sideX + 0.53;
  const merchandiseZ = Math.min(row.d / 2 - 0.25, frontZ + 0.23);
  smallCrate(merchandiseX, 0.08, merchandiseZ, isHoney ? 0.78 : 0.82);
  for (let i = 0; i < 3; i++) {
    const px = merchandiseX - 0.23 + i * 0.23, pz = merchandiseZ;
    if (isHoney) {
      cylinder(20, px, 0.94, pz, 0.085, 0.24, { seg: 8, res: 2 });
      cylinder(12, px, 1.075, pz, 0.088, 0.045, { seg: 8, res: 2 });
    } else {
      cylinder(18, px, 0.94, pz, 0.08, 0.25, { seg: 8, res: 2 });
      cylinder(12, px, 1.08, pz, 0.083, 0.04, { seg: 8, res: 2 });
    }
  }
  pottedPlant(halfW - 0.43, Math.min(row.d / 2 - 0.18, frontZ + 0.12));
  wallBench(sideX, -0.02);
  // Side-mounted meter, small waste bin and a rear service plaque.
  B(10, -sideX - 0.035, 1.28, 0.62, 0.08, 0.42, 0.31);
  B(17, -sideX - 0.08, 1.34, 0.62, 0.03, 0.20, 0.23);
  B(9, sideX + 0.07, 0.36, frontZ - 0.72, 0.28, 0.60, 0.30);
  B(11, sideX + 0.07, 0.69, frontZ - 0.72, 0.30, 0.055, 0.32);
  atlasDecal(25, 0.76, 2.27, backZ - 0.12, 0.40, 0.22, '-z', 0);

  return { materials, textures: [await signTexture(c, isHoney), await smallLabels()], bake: { strength: 0.15 } };
}

export async function makeTea(row) {
  return storefront(schemes[row.h > 4.5 ? 'teaB' : 'teaA'], row, false, row.h > 4.5);
}

export async function makeHoney(row) {
  return storefront(schemes[row.h > 4.5 ? 'honeyB' : 'honeyA'], row, true, row.h > 4.5);
}
