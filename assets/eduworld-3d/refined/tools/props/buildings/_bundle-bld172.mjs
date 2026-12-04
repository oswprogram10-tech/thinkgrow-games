// Shared refinement for the L04 mining and electricity museums.
// The A pair keeps the single hipped pavilion and columned front porch. The B
// pair keeps the flat-roof extension, rooftop lantern, and its variant-specific
// entrance landmark (sloping canopy for mining, round drum for electricity).
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, glassTexture, concreteTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1, a = 1) => [...c.map((v) => (v / 255) * k), a];

function face(material, points, uv = 1) {
  let ps = points;
  const a = ps[1].map((v, i) => v - ps[0][i]);
  const b = ps[2].map((v, i) => v - ps[0][i]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (n[1] < 0) { ps = [...ps].reverse(); n = n.map((v) => -v); }
  const len = Math.hypot(...n) || 1;
  n = n.map((v) => v / len);
  const positions = ps.flat(), normals = ps.flatMap(() => n);
  const uvs = ps.flatMap((p) => [p[0] / uv, p[2] / uv]);
  const indices = ps.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const boxOf = { min: [0, 1, 2].map((k) => Math.min(...ps.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...ps.map((p) => p[k]))) };
  const part = { material, positions, normals, uvs, indices, box: boxOf };
  allParts().push(part);
  return part;
}

function hipRoofAt(material, edge, cx, cz, W, D, eave, H) {
  const x = W / 2, z = D / 2, ridge = Math.max(0.55, Math.min(W * 0.28, (W - D) * 0.5));
  face(material, [[cx - x, eave, cz + z], [cx + x, eave, cz + z], [cx + ridge, H, cz], [cx - ridge, H, cz]], 1.5);
  face(material, [[cx + x, eave, cz - z], [cx - x, eave, cz - z], [cx - ridge, H, cz], [cx + ridge, H, cz]], 1.5);
  face(material, [[cx + x, eave, cz + z], [cx + x, eave, cz - z], [cx + ridge, H, cz]], 1.5);
  face(material, [[cx - x, eave, cz - z], [cx - x, eave, cz + z], [cx - ridge, H, cz]], 1.5);
  box(edge, cx, eave - 0.045, cz + z - 0.035, W, 0.09, 0.07);
  box(edge, cx, eave - 0.045, cz - z + 0.035, W, 0.09, 0.07);
  box(edge, cx + x - 0.035, eave - 0.045, cz, 0.07, 0.09, D - 0.08);
  box(edge, cx - x + 0.035, eave - 0.045, cz, 0.07, 0.09, D - 0.08);
  box(edge, cx, H - 0.035, cz, ridge * 2 + 0.12, 0.07, 0.12);
}

function hipRoof(material, edge, W, D, eave, H) { hipRoofAt(material, edge, 0, 0, W, D, eave, H); }

function flatRoof(material, edge, W, D, y, cz = 0) {
  box(material, 0, y, cz, W, 0.16, D, { uv: 1.7 });
  box(edge, 0, y + 0.095, cz + D / 2 - 0.035, W, 0.10, 0.07);
  box(edge, 0, y + 0.095, cz - D / 2 + 0.035, W, 0.10, 0.07);
  box(edge, W / 2 - 0.035, y + 0.095, cz, 0.07, 0.10, D - 0.08);
  box(edge, -W / 2 + 0.035, y + 0.095, cz, 0.07, 0.10, D - 0.08);
}

function dome(material, cx, cz, radius, eave, rise) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 16, rings = 5;
  for (let j = 0; j <= rings; j++) {
    const phi = j / rings * Math.PI / 2, r = radius * Math.cos(phi), y = eave + rise * Math.sin(phi);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      positions.push(cx + r * x, y, cz + r * z);
      const raw = [Math.cos(phi) * x / radius, Math.sin(phi) / rise, Math.cos(phi) * z / radius], len = Math.hypot(...raw);
      normals.push(...raw.map((v) => v / len)); uvs.push(i / seg, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [cx - radius, eave, cz - radius], max: [cx + radius, eave + rise, cz + radius] } });
}

function cell(material, x, y, z, w, h, facing, rect, image = [512, 384]) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, tw, th] = rect;
  p.uvs = facing === '-z'
    ? [u / image[0], (v + th) / image[1], (u + tw) / image[0], (v + th) / image[1], (u + tw) / image[0], v / image[1], u / image[0], v / image[1]]
    : [u / image[0], (v + th) / image[1], (u + tw) / image[0], (v + th) / image[1], (u + tw) / image[0], v / image[1], u / image[0], v / image[1]];
  return p;
}

function svgAtlas(power) {
  const ink = power ? '#536f8d' : '#866344';
  const accent = power ? '#7c9bc1' : '#c27d5c';
  const dark = power ? '#3f526f' : '#536c70';
  const title = power ? '전력박물관' : '광업박물관';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384">
    <rect width="512" height="384" fill="#f8f4e8"/>
    <g transform="translate(0 0)"><rect x="4" y="4" width="504" height="84" rx="12" fill="${dark}" stroke="#f0dca2" stroke-width="5"/><text x="256" y="62" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="48" font-weight="bold" fill="#fff8e4">${title}</text></g>
    <g transform="translate(0 96)"><rect width="246" height="130" rx="8" fill="#e4edf0" stroke="${ink}" stroke-width="4"/><rect x="18" y="30" width="210" height="60" fill="#fff7df" stroke="${accent}" stroke-width="5"/>
      ${power ? '<path d="M118 35L94 72h23l-12 39 37-51h-24z" fill="#e0b54e"/><circle cx="52" cy="119" r="9" fill="#536f8d"/><circle cx="194" cy="119" r="9" fill="#536f8d"/>' : '<path d="M37 86h172v14H37z" fill="#7c5c42"/><circle cx="66" cy="107" r="15" fill="#536c70"/><circle cx="177" cy="107" r="15" fill="#536c70"/><rect x="82" y="53" width="72" height="30" rx="5" fill="#c27d5c"/><path d="M154 58h28v25h-28z" fill="#866344"/>'}
      <text x="123" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${ink}">${power ? '빛과 전기의 발견' : '광산 장비 전시'}</text></g>
    <g transform="translate(266 96)"><rect width="246" height="130" rx="8" fill="#f4e9cf" stroke="${accent}" stroke-width="4"/><text x="123" y="32" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${ink}">${power ? '전기의 역사' : '광물 표본실'}</text><rect x="18" y="47" width="210" height="58" fill="#d2e5e5"/>
      ${power ? '<circle cx="77" cy="76" r="19" fill="#e0b54e"/><path d="M77 51v-12M77 101v12M52 76H40M114 76h12M59 58l-9-9M95 94l9 9" stroke="#b88f45" stroke-width="5"/><path d="M147 94h54M147 67h54" stroke="#536f8d" stroke-width="8"/>' : '<path d="M39 91l37-48 34 48z" fill="#bc8764"/><path d="M121 91l30-36 42 36z" fill="#d2a26d"/><circle cx="69" cy="84" r="8" fill="#f0ca72"/><circle cx="163" cy="84" r="8" fill="#6a7b7e"/>'}
      <text x="123" y="121" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${ink}">${power ? '발전 · 송전 · 생활' : '돌과 사람의 이야기'}</text></g>
    <g transform="translate(0 240)"><rect x="4" y="4" width="156" height="56" rx="6" fill="#fff8e4" stroke="${ink}" stroke-width="3"/><text x="82" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" fill="${ink}">12-7</text><rect x="174" y="4" width="156" height="56" rx="6" fill="${accent}"/><text x="252" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff8e4">개관중</text><rect x="344" y="4" width="164" height="56" rx="6" fill="#d9e8da" stroke="${ink}" stroke-width="3"/><text x="426" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${ink}">09:00–18:00</text></g>
    <g transform="translate(0 312)"><rect x="8" y="4" width="240" height="58" rx="8" fill="#f1dca8"/><text x="128" y="42" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${ink}">${power ? '전기 안전 · 탐구' : '땅속 보물 · 탐구'}</text><rect x="264" y="4" width="240" height="58" rx="8" fill="#e2eee3"/><text x="384" y="42" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${ink}">어린이 전시실</text></g>
  </svg>`;
}

function frameWindow(M, faceName, u, y, w, h, scene, { awning = false, grille = false } = {}) {
  const { box: bx, decal: dc } = M;
  const side = faceName === '+z' || faceName === '-z';
  const n = faceName === '+z' ? M.FZ : faceName === '-z' ? M.BZ : faceName === '+x' ? M.RX : M.LX;
  const sign = faceName === '+z' || faceName === '+x' ? 1 : -1;
  const place = (mat, du, yy, dn, ww, hh, dd) => side
    ? bx(mat, u + du, yy, n + sign * dn, ww, hh, dd)
    : bx(mat, n + sign * dn, yy, u + du, dd, hh, ww);
  const pane = side
    ? dc(M.glass, u, y, n + sign * 0.055, w, h, faceName)
    : dc(M.glass, n + sign * 0.055, y, u, w, h, faceName);
  place(M.trim, 0, y, 0.01, w + 0.16, h + 0.16, 0.10);
  pane;
  place(M.trim, -w / 2 - 0.03, y, 0.075, 0.065, h + 0.12, 0.035);
  place(M.trim, w / 2 + 0.03, y, 0.075, 0.065, h + 0.12, 0.035);
  place(M.trim, 0, y - h / 2 - 0.03, 0.075, w + 0.12, 0.065, 0.035);
  place(M.trim, 0, y + h / 2 + 0.03, 0.075, w + 0.12, 0.065, 0.035);
  place(M.trim, 0, y, 0.083, 0.045, h, 0.035);
  place(M.sill, 0, y - h / 2 - 0.12, 0.02, w + 0.24, 0.10, 0.25);
  // Display objects are behind the pane rather than painted on top of it.
  place(M.inner, 0, y, -0.02, w - 0.12, h - 0.12, 0.035);
  if (scene === 'mine') {
    place(M.wood, 0, y - h / 2 + 0.23, -0.08, w - 0.16, 0.055, 0.20);
    place(M.clay, -w * 0.25, y - h / 2 + 0.46, -0.11, 0.20, 0.30, 0.18);
    place(M.gold, w * 0.18, y - h / 2 + 0.43, -0.11, 0.24, 0.22, 0.20);
  } else {
    place(M.wood, 0, y - h / 2 + 0.23, -0.08, w - 0.16, 0.055, 0.20);
    place(M.gold, -w * 0.18, y - h / 2 + 0.50, -0.11, 0.16, 0.36, 0.16);
    place(M.teal, w * 0.22, y - h / 2 + 0.42, -0.11, 0.20, 0.24, 0.16);
  }
  if (grille) for (let i = 1; i < 3; i++) place(M.metal, -w / 2 + (w * i) / 3, y, 0.09, 0.025, h, 0.025);
  if (awning) {
    // Keep the shallow awning inside the catalog envelope even on the A
    // models whose approach marker lies just beyond the roof edge.
    place(M.accent, 0, y + h / 2 + 0.23, 0.02, w + 0.28, 0.07, 0.40);
    for (let i = -2; i <= 2; i++) place(i % 2 ? M.ivory : M.accent, i * 0.28, y + h / 2 + 0.18, 0.21, 0.20, 0.13, 0.025);
  }
}

function door(M, x, z, facing = '+z', w = 1.12, h = 2.02) {
  const sign = facing === '+z' ? 1 : -1;
  const n = z;
  const front = (mat, dx, yy, ww, hh, dd, inset = 0.04) => M.box(mat, x + dx, yy, n - sign * inset, ww, hh, dd);
  front(M.dark, 0, h / 2 + 0.12, w + 0.08, h + 0.08, 0.07, 0.16);
  front(M.door, 0, h / 2 + 0.12, w, h, 0.055, 0.090);
  // Jambs, head and threshold frame the dark saturated leaf without covering it.
  for (const side of [-1, 1]) front(M.trim, side * (w / 2 + 0.045), h / 2 + 0.12, 0.09, h + 0.16, 0.05, 0.025);
  front(M.trim, 0, h + 0.20, w + 0.18, 0.09, 0.05, 0.025);
  front(M.metal, 0, 0.94, w - 0.18, 0.045, 0.035, 0.014);
  front(M.gold, w * 0.31, 1.06, 0.06, 0.22, 0.05, 0.016);
  M.box(M.step, x, 0.08, z - sign * 0.18, w + 0.26, 0.16, 0.32);
  M.box(M.step, x, 0.025, z - sign * 0.38, w + 0.40, 0.05, 0.16);
}

function longMinerCanopy(M, D, frontZ) {
  const z0 = -2.733, z1 = D / 2, yLow = 3.15, yRidge = 3.70, w = 0.55;
  face(M.roof, [[-w, yLow, z0], [-w, yLow, z1], [0, yRidge, z1], [0, yRidge, z0]], 1.5);
  face(M.roof, [[0, yRidge, z0], [0, yRidge, z1], [w, yLow, z1], [w, yLow, z0]], 1.5);
  box(M.dark, -w, yLow - 0.055, (z0 + z1) / 2, 0.09, 0.11, z1 - z0);
  box(M.dark, w, yLow - 0.055, (z0 + z1) / 2, 0.09, 0.11, z1 - z0);
  box(M.trim, 0, yRidge + 0.025, (z0 + z1) / 2, 0.09, 0.06, z1 - z0);
  for (const x of [-w, w]) {
    box(M.trim, x, 1.56, z1 - 0.20, 0.09, 3.08, 0.09);
    box(M.step, x, 0.07, z1 - 0.20, 0.17, 0.14, 0.17);
  }
  box(M.accent, 0, 2.85, frontZ + 0.03, 1.18, 0.12, 0.16);
}

function drain(M, x, z, yTop) {
  M.cylinder(M.metal, x, yTop / 2, z, 0.045, yTop, { seg: 8, res: 0.5 });
  for (const y of [0.55, 1.65, 2.65]) M.box(M.dark, x, y, z, 0.12, 0.045, 0.12);
}

function ac(M, faceName, u, y) {
  const side = faceName === '+x' || faceName === '-x';
  let n = faceName === '+x' ? M.RX : faceName === '-x' ? M.LX : faceName === '+z' ? M.FZ : M.BZ;
  const sign = faceName === '+x' || faceName === '+z' ? 1 : -1;
  // The condenser is wall-fastened but its outer casing remains within the
  // source footprint, as the original's small side unit does.
  if (side) n -= sign * 0.14;
  const at = (mat, du, yy, dn, w, h, d) => side
    ? M.box(mat, n + sign * dn, yy, u + du, d, h, w)
    : M.box(mat, u + du, yy, n + sign * dn, w, h, d);
  at(M.metal, 0, y - 0.32, 0.12, 0.66, 0.05, 0.22);
  at(M.ivory, 0, y, 0.14, 0.72, 0.46, 0.22);
  at(M.dark, 0, y, 0.27, 0.32, 0.22, 0.04);
  for (let i = -1; i <= 1; i++) at(M.metal, 0, y + i * 0.07, 0.30, 0.38, 0.018, 0.018);
}

function rooftopTank(M, x, z, baseY, color) {
  M.box(M.metal, x - 0.31, baseY + 0.27, z - 0.31, 0.055, 0.54, 0.055);
  M.box(M.metal, x + 0.31, baseY + 0.27, z - 0.31, 0.055, 0.54, 0.055);
  M.box(M.metal, x - 0.31, baseY + 0.27, z + 0.31, 0.055, 0.54, 0.055);
  M.box(M.metal, x + 0.31, baseY + 0.27, z + 0.31, 0.055, 0.54, 0.055);
  M.cylinder(color, x, baseY + 0.70, z, 0.48, 0.75, { seg: 12, bevel: 0.035, res: 0.45 });
  M.cylinder(M.metal, x, baseY + 1.10, z, 0.50, 0.06, { seg: 12, res: 0.2 });
}

function minerDisplay(M, x, z, y) {
  M.box(M.step, x, y, z, 1.44, 0.08, 0.68);
  for (const dz of [-0.21, 0.21]) M.box(M.metal, x, y + 0.08, z + dz, 1.20, 0.045, 0.035);
  M.box(M.clay, x, y + 0.42, z, 0.86, 0.36, 0.34);
  M.box(M.dark, x - 0.39, y + 0.47, z, 0.18, 0.18, 0.37);
  M.cylinder(M.metal, x - 0.34, y + 0.25, z - 0.20, 0.15, 0.045, { axis: 'z', seg: 10, res: 0.2 });
  M.cylinder(M.metal, x + 0.34, y + 0.25, z - 0.20, 0.15, 0.045, { axis: 'z', seg: 10, res: 0.2 });
}

function powerDisplay(M, x, z, y) {
  M.box(M.step, x, y, z, 1.35, 0.08, 0.58);
  M.box(M.teal, x, y + 0.55, z, 0.68, 0.78, 0.34);
  M.box(M.gold, x, y + 0.64, z + 0.19, 0.18, 0.34, 0.035);
  M.box(M.dark, x - 0.24, y + 0.59, z + 0.19, 0.10, 0.18, 0.035);
  M.cylinder(M.gold, x + 0.48, y + 0.51, z, 0.20, 0.07, { axis: 'z', seg: 10, res: 0.2 });
  for (const dx of [-0.22, 0.22]) M.box(M.metal, x + dx, y + 0.96, z, 0.035, 0.28, 0.035);
}

export async function makeMuseum(row, { power = false, B = false } = {}) {
  const { w: W, d: D, h: H } = row;
  const wall = power ? (B ? [190, 197, 218] : [220, 224, 202]) : (B ? [230, 194, 165] : [235, 226, 194]);
  const roof = power ? [91, 114, 133] : [91, 119, 125];
  const accent = power ? (B ? P.lilac : P.teal) : (B ? P.clay : P.teal);
  const doorColor = power ? (B ? P.navy : P.teal) : (B ? P.charcoal : P.navy);
  const plaster = await plasterTexture(wall, { size: 256, seed: power ? 172 : 171 });
  const roofTex = await roofTexture(roof, { size: 256, rows: 8, seed: power ? 174 : 173 });
  const glass = await glassTexture({ tint: power ? [164, 201, 220] : [177, 212, 204], curtain: P.ivory, size: 128, seed: power ? 176 : 175 });
  const atlas = await drawing(svgAtlas(power), 512, 384);
  const concrete = await concreteTexture(P.sand, { size: 128, seed: power ? 178 : 177 });
  const materials = [
    { name: 'Painted museum plaster', texture: 0 },
    { name: 'Slate roof', texture: 1 },
    { name: 'Clean opaque glazing', texture: 2 },
    { name: 'Korean museum sign atlas', texture: 3 },
    { name: 'Stone and threshold', texture: 4 },
    { name: 'Ivory trim', color: rgb(P.ivory) },
    { name: 'Deep saturated door', color: rgb(doorColor, 0.92) },
    { name: 'Dark shadow', color: rgb(P.charcoal, 0.88) },
    { name: 'Metal', color: rgb(P.steel, 0.68) },
    { name: 'Warm wood', color: rgb(WOODS.oak.base, 0.92) },
    { name: 'Accent paint', color: rgb(accent, 0.94) },
    { name: 'Display interior', color: rgb(power ? P.sky : P.cream, 0.94) },
    { name: 'Mineral clay', color: rgb(power ? P.teal : P.clay, 0.95) },
    { name: 'Brass and light', color: rgb(P.brass, 0.82) },
    { name: 'Glass display gold', color: rgb(P.butter, 0.96) },
    { name: 'Window sill', color: rgb(P.sand, 0.95) },
  ];
  const M = {
    wall: 0, roof: 1, glass: 2, sign: 3, step: 4, trim: 5, door: 6, dark: 7,
    metal: 8, wood: 9, accent: 10, inner: 11, clay: 12, teal: 10, gold: 13, light: 13, sill: 15,
    box, decal, cylinder, FZ: 0, BZ: -D / 2 + 0.23, RX: W / 2 - 0.23, LX: -W / 2 + 0.23,
  };
  const frontEdge = D / 2;
  const miningB = B && !power;
  const rearWallZ = miningB ? -D / 2 : -D / 2 + 0.23;
  const detailRearZ = -D / 2 + 0.23;
  const drumZ = frontEdge - 1.32;
  const frontWallZ = miningB ? (row.entrance?.z ?? 0) - 0.175 : power && B ? drumZ + 0.02 : frontEdge - 0.23;
  const bodyCentreZ = (rearWallZ + frontWallZ) / 2;
  const bodyDepth = frontWallZ - rearWallZ;
  M.FZ = frontWallZ;
  const doorZ = miningB ? row.entrance.z : Math.min(row.entrance?.z ?? frontEdge, frontEdge - 0.085);
  const bodyW = W - 0.46;
  const eave = B ? 3.56 : 3.02;

  // Exact envelope foundation. No surrounding plaza is added.
  box(M.step, 0, 0.07, bodyCentreZ, W - 0.12, 0.14, miningB ? bodyDepth : bodyDepth - 0.12, { uv: 1.5 });
  box(M.wall, 0, (0.18 + eave) / 2, bodyCentreZ, bodyW, eave - 0.18, bodyDepth, { uv: 2, res: 1.0 });
  box(M.trim, 0, 0.29, bodyCentreZ, bodyW + 0.05, 0.10, miningB ? bodyDepth : bodyDepth + 0.05);
  box(M.trim, 0, eave - 0.11, bodyCentreZ, bodyW + 0.12, 0.14, miningB ? bodyDepth : bodyDepth + 0.12);

  if (!B) {
    hipRoof(M.roof, M.trim, W, D, eave, H);
    // The original front has a broad low portico with four slim posts.
    const porchZ = frontEdge - 0.24;
    for (const x of [-W * 0.37, -W * 0.12, W * 0.12, W * 0.37]) {
      box(M.trim, x, 1.38, porchZ, 0.13, 2.54, 0.13);
      box(M.step, x, 0.16, porchZ, 0.27, 0.16, 0.27);
    }
    box(M.accent, 0, 2.74, porchZ, W - 0.66, 0.16, 0.48);
    box(M.trim, 0, 2.84, porchZ + 0.17, W - 0.72, 0.08, 0.06);
  } else {
    const roofFront = power && B ? frontWallZ + 0.06 : frontEdge;
    const roofBack = miningB ? rearWallZ : power && B ? -D / 2 : -D / 2;
    const roofDepth = miningB ? bodyDepth : power && B ? roofFront - roofBack : D;
    const roofCentre = miningB ? bodyCentreZ : power && B ? (roofFront + roofBack) / 2 : 0;
    flatRoof(M.roof, M.trim, W, roofDepth, eave, roofCentre);
    // Raised rooftop service pavilion, retained as the B landmark.
    const pw = Math.min(3.65, W * 0.42), pd = 2.65, px = power ? 1.55 : -2.067, pz = power ? -1.42 : -1.764;
    box(M.step, px, eave + 0.15, pz, pw + 0.18, 0.16, pd + 0.18);
    box(M.wall, px, eave + 0.63, pz, pw, 0.80, pd);
    box(M.trim, px, eave + 1.05, pz, pw + 0.12, 0.12, pd + 0.12);
    hipRoofAt(M.roof, M.dark, px, pz, pw + 0.40, pd + 0.40, eave + 1.09, H);
    for (const side of [-1, 1]) {
      const z = pz + side * (pd / 2 + 0.06);
      box(M.trim, px, eave + 0.63, z, pw - 0.28, 0.46, 0.08);
      M.decal(M.glass, px, eave + 0.63, z + side * 0.045, pw - 0.42, 0.29, side > 0 ? '+z' : '-z');
    }
    if (power) rooftopTank(M, -2.35, -2.45, eave + 0.12, M.accent);
    else {
      M.cylinder(M.metal, 2.35, eave + 0.35, -2.45, 0.17, 0.46, { seg: 10, res: 0.25 });
      M.cylinder(M.gold, 2.35, eave + 0.62, -2.45, 0.24, 0.06, { seg: 10, res: 0.2 });
    }
  }

  // Door, signboard, lamp and two display windows on the public front.
  if (!(power && B)) door(M, row.entrance?.x ?? 0, doorZ, '+z');
  const signY = B ? 2.62 : 2.68;
  const fasciaZ = miningB ? frontWallZ + 0.11 : frontEdge - 0.18;
  if (!(power && B)) {
    box(M.dark, 0, signY, fasciaZ, 2.95, 0.56, 0.10);
    cell(M.sign, 0, signY, fasciaZ + 0.062, 2.78, 0.45, '+z', [0, 0, 512, 88], [512, 384]);
    box(M.light, 0.80, 2.18, fasciaZ, 0.13, 0.18, 0.08);
    box(M.gold, 0.80, 2.17, fasciaZ + 0.045, 0.08, 0.12, 0.025);
  }
  if (!miningB && !(power && B)) {
    for (const x of [-2.65, 2.65]) frameWindow(M, '+z', x, 1.48, 1.55, 1.25, power ? 'power' : 'mine', { awning: true });
    if (power) powerDisplay(M, -2.65, frontEdge - 0.40, 0.82);
    else minerDisplay(M, -2.65, frontEdge - 0.40, 0.82);
  }

  if (miningB) longMinerCanopy(M, D, frontWallZ);
  if (power && B) {
    const radius = 1.275;
    M.cylinder(M.wall, 0, 1.36, drumZ, radius, 2.28, { seg: 20, caps: false, res: 0.35 });
    M.cylinder(M.trim, 0, 2.51, drumZ, radius + 0.045, 0.10, { seg: 20, res: 0.2 });
    dome(M.roof, 0, drumZ, radius + 0.045, 2.56, 0.60);
    door(M, row.entrance.x, row.entrance.z, '+z', 0.98, 1.88);
    box(M.dark, 0, 2.30, drumZ + radius - 0.045, 1.64, 0.42, 0.08);
    cell(M.sign, 0, 2.30, drumZ + radius + 0.008, 1.50, 0.31, '+z', [0, 0, 512, 88], [512, 384]);
  }

  // One real back service door and opaque framed glazing on all other faces.
  frameWindow(M, '-z', -2.35, 1.48, 1.15, 1.12, power ? 'power' : 'mine', { grille: true });
  frameWindow(M, '-z', 1.05, 1.48, 1.15, 1.12, power ? 'power' : 'mine', { grille: true });
  door(M, power ? 1.75 : 1.90, -D / 2 + 0.24, '-z', 0.92, 1.90);
  cell(M.sign, power ? 1.75 : 1.90, 2.22, -D / 2 + 0.105, 0.74, 0.25, '-z', [0, 240, 156, 56], [512, 384]);
  for (const side of [-1, 1]) for (const z of [-1.55, 1.05]) frameWindow(M, side > 0 ? '+x' : '-x', z, 1.50, 1.10, 1.15, power ? 'power' : 'mine', { grille: true });

  // Korean street life: attached drains, AC condenser, plants, bins and bench.
  drain(M, W / 2 - 0.25, (miningB ? frontWallZ : frontEdge - 0.26) - 0.03, eave - 0.04);
  drain(M, -W / 2 + 0.25, -D / 2 + 0.26, eave - 0.04);
  ac(M, '+x', -0.65, 2.16);
  for (const x of [-3.72, 3.72]) {
    roundedBox(M.accent, x, 0.22, frontEdge - 0.33, 0.38, 0.40, 0.36, 0.035, { seg: 1, res: 0.22 });
    box(M.dark, x, 0.43, frontEdge - 0.33, 0.27, 0.025, 0.25);
    box(M.accent, x - 0.08, 0.64, frontEdge - 0.33, 0.12, 0.28, 0.10);
    box(M.gold, x + 0.08, 0.72, frontEdge - 0.33, 0.11, 0.22, 0.10);
  }
  const benchX = power ? 2.55 : -2.40;
  for (const x of [benchX - 0.48, benchX + 0.48]) box(M.dark, x, 0.28, frontEdge - 0.40, 0.07, 0.52, 0.07);
  box(M.wood, benchX, 0.54, frontEdge - 0.40, 1.35, 0.10, 0.35);
  box(M.wood, benchX, 0.82, frontEdge - 0.55, 1.35, 0.46, 0.08);
  box(M.accent, benchX + 1.15, 0.34, frontEdge - 0.40, 0.34, 0.58, 0.34);
  box(M.trim, benchX + 1.15, 0.65, frontEdge - 0.40, 0.36, 0.05, 0.36);
  cell(M.sign, benchX + 1.15, 0.36, frontEdge - 0.585, 0.22, 0.16, '+z', [174, 240, 156, 56], [512, 384]);

  if (!B) {
    const ventY = eave + (H - eave) * (1 - 2 * 1.65 / D) - 0.06;
    for (const x of [-2.20, 2.20]) {
      M.cylinder(M.metal, x, ventY + 0.14, -1.65, 0.10, 0.28, { seg: 8, res: 0.2 });
      M.cylinder(M.dark, x, ventY + 0.30, -1.65, 0.15, 0.045, { seg: 8, res: 0.2 });
    }
  }

  return { materials, textures: [plaster, roofTex, glass, atlas, concrete], bake: { strength: 0.15, rays: 48, far: 1.2 } };
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || row.id || '') || /·\s*B\s*·/.test(row.name || '');
  const power = /전력/.test(row.name || '');
  return makeMuseum(row, { power, B });
}
