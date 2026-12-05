import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture } from '../../style.mjs';

const linear = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgba = (rgb, alpha = 1) => [...rgb.map(linear), alpha];
const signCells = { metroA: [0, 0], metroB: [256, 0], heritageA: [0, 128], heritageB: [256, 128] };

let artworkPromise;
function artwork() {
  if (!artworkPromise) artworkPromise = (async () => {
    const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#efe3c5"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <g transform="translate(4 4)"><rect width="248" height="120" rx="10" fill="#1d5b59"/><rect x="4" y="4" width="240" height="112" rx="8" fill="none" stroke="#e8c982" stroke-width="3"/><circle cx="35" cy="36" r="20" fill="#f2d77d"/><path d="M20 41h30M25 30h20v24H25z" fill="none" stroke="#1d5b59" stroke-width="4"/><text x="145" y="54" font-size="29" font-weight="bold" fill="#fff3dc">지하철 입구</text><text x="145" y="91" font-size="16" fill="#f2d77d">지하역사 · 1호선</text></g>
        <g transform="translate(260 4)"><rect width="248" height="120" rx="10" fill="#17656a"/><rect x="4" y="4" width="240" height="112" rx="8" fill="none" stroke="#edca81" stroke-width="3"/><circle cx="35" cy="36" r="20" fill="#f2d77d"/><path d="M20 41h30M25 30h20v24H25z" fill="none" stroke="#17656a" stroke-width="4"/><text x="145" y="54" font-size="29" font-weight="bold" fill="#fff3dc">지하철 입구</text><text x="145" y="91" font-size="16" fill="#f2d77d">환승 · 역사 안내</text></g>
        <g transform="translate(4 132)"><rect width="248" height="120" rx="10" fill="#69734b"/><rect x="4" y="4" width="240" height="112" rx="8" fill="none" stroke="#f0d797" stroke-width="3"/><path d="M17 53h38v31H17zM22 44h28v9H22zM22 59h28" fill="none" stroke="#f5e5bd" stroke-width="4"/><text x="151" y="54" font-size="26" font-weight="bold" fill="#fff3dc">보존 철도역</text><text x="151" y="91" font-size="16" fill="#f0d797">관광 · 시간여행</text></g>
        <g transform="translate(260 132)"><rect width="248" height="120" rx="10" fill="#386e68"/><rect x="4" y="4" width="240" height="112" rx="8" fill="none" stroke="#f1d38e" stroke-width="3"/><path d="M17 53h38v31H17zM22 44h28v9H22zM22 59h28" fill="none" stroke="#f5e5bd" stroke-width="4"/><text x="151" y="54" font-size="26" font-weight="bold" fill="#fff3dc">보존 철도역</text><text x="151" y="91" font-size="16" fill="#f1d38e">문화관광역 · 안내</text></g>
      </g></svg>`, 512, 256);
    const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="#f6efd9"/><rect x="3" y="4" width="122" height="54" rx="8" fill="#214f52"/><text x="64" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff3dc">영업중</text><rect x="131" y="4" width="122" height="54" rx="8" fill="#37576b"/><text x="192" y="40" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="bold" fill="#fff3dc">12-3</text><rect x="3" y="66" width="250" height="58" rx="8" fill="#e6d6ad"/><text x="128" y="102" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#514534">역무실 · 안내</text></svg>`, 256, 128);
    return [sign, labels, await woodTexture('oak', { size: 128, marks: false })];
  })();
  return artworkPromise;
}

function atlas(material, key, x, y, z, w, h) {
  const p = decal(material, x, y, z, w, h, '+z'), [u, v] = signCells[key];
  p.uvs = [u / 512, (v + 128) / 256, (u + 256) / 512, (v + 128) / 256,
    (u + 256) / 512, v / 256, u / 512, v / 256];
  return p;
}

function smallLabel(material, half, x, y, z, w, h, face = '+z') {
  const p = decal(material, x, y, z, w, h, face), u = half === 'open' ? 0 : 128;
  p.uvs = [u / 256, 64 / 128, (u + 128) / 256, 64 / 128,
    (u + 128) / 256, 0, u / 256, 0];
  return p;
}

function face(material, vertices, upward = false) {
  let pts = vertices.map((p) => [...p]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  let n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
  if (upward && n[1] < 0) { pts.reverse(); n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])); }
  const len = Math.hypot(...n) || 1; n = n.map((v) => v / len);
  const indices = pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const part = { material, positions: pts.flat(), normals: pts.flatMap(() => n),
    uvs: pts.flatMap((p) => [p[0] / 1.6, (p[1] + p[2]) / 1.6]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k]))) } };
  allParts().push(part);
}

function hipRoof(m, cx, cz, w, d, eave, ridge) {
  const x = w / 2, z = d / 2, rx = w / 4;
  const fl = [cx - x, eave, cz + z], fr = [cx + x, eave, cz + z];
  const bl = [cx - x, eave, cz - z], br = [cx + x, eave, cz - z];
  const rl = [cx - rx, ridge, cz], rr = [cx + rx, ridge, cz];
  face(m.roof, [fl, fr, rr, rl], true); face(m.roof, [br, bl, rl, rr], true);
  face(m.roof, [bl, fl, rl], true); face(m.roof, [fr, br, rr], true);
  // Fine eave boards lie on the original roof line without widening its footprint.
  for (const s of [-1, 1]) {
    box(m.roofEdge, cx, eave - 0.018, cz + s * (z - 0.035), w - 0.08, 0.075, 0.07);
    box(m.roofEdge, cx + s * (x - 0.035), eave - 0.018, cz, 0.07, 0.075, d - 0.08);
  }
}

function materialsFor(kind, B) {
  const materials = [], add = (name, color, extra = {}) => materials.push({ name, color, ...extra }) - 1;
  const wallColor = kind === 'metro'
    ? (B ? [94, 163, 151] : [128, 184, 168])
    : (B ? [226, 202, 161] : [244, 234, 210]);
  const trimColor = kind === 'metro' ? [235, 218, 171] : [239, 226, 191];
  const m = {};
  m.wall = add('Warm station render', rgba(wallColor));
  m.trim = add('Cream painted joinery', rgba(trimColor));
  m.stone = add('Pale stone plinth and steps', rgba([221, 204, 166]));
  m.roof = add('Original dark slate roof', rgba([85, 106, 114]));
  m.roofEdge = add('Dark slate roof edges', rgba([66, 85, 91]));
  m.glass = add('Clean jade station glazing', rgba([137, 194, 183]));
  m.wood = add('Oiled oak fittings', [1, 1, 1, 1], { texture: 2 });
  m.door = add('Saturated railway-green door', rgba(kind === 'metro' ? (B ? [20, 83, 79] : [24, 92, 75]) : (B ? [29, 73, 79] : [31, 82, 70])));
  m.dark = add('Charcoal utility metal', rgba([66, 74, 75]));
  m.canopy = add(kind === 'metro' ? 'Compact coloured entrance hood' : 'Original olive station canopy', rgba(kind === 'metro' ? (B ? [41, 104, 104] : [70, 125, 105]) : (B ? [77, 125, 91] : [125, 151, 83])));
  m.brass = add('Warm brass fittings', rgba([185, 144, 69]));
  m.light = add('Warm entrance light', rgba([255, 224, 135]));
  m.mat = add('Dark entrance mat', rgba([74, 81, 77]));
  m.pot = add('Terracotta planters', rgba([172, 97, 66]));
  m.leaf = add('Fresh station greenery', rgba([104, 153, 78]));
  m.mint = add('Mint foliage and display', rgba([146, 197, 156]));
  m.butter = add('Ochre display detail', rgba([235, 191, 87]));
  m.blue = add('Blue display detail', rgba([83, 146, 175]));
  m.signBase = add('Station sign backing', rgba(kind === 'metro' ? [29, 76, 72] : [64, 83, 62]));
  m.sign = add('Shared Korean station sign atlas', [1, 1, 1, 1], { texture: 0 });
  m.labels = add('Shared neighbourhood labels', [1, 1, 1, 1], { texture: 1 });
  return { materials, m };
}

function planter(m, x, z, size = 1) {
  cylinder(m.pot, x, 0.13 * size, z, 0.13 * size, 0.24 * size, { seg: 8, res: 5 });
  cylinder(m.trim, x, 0.25 * size, z, 0.145 * size, 0.035 * size, { seg: 8, res: 5 });
  cylinder(m.dark, x, 0.27 * size, z, 0.105 * size, 0.012 * size, { seg: 8, res: 5 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const lx = x + Math.cos(a) * 0.065 * size, lz = z + Math.sin(a) * 0.045 * size;
    const p = box(i % 2 ? m.mint : m.leaf, lx, 0.39 * size, lz, 0.13 * size, 0.12 * size, 0.095 * size);
    transform(p, { rotY: -a * 180 / Math.PI, about: [lx, 0.39 * size, lz] });
  }
}

function bench(m, x, z, width = 0.9) {
  for (const s of [-1, 1]) {
    box(m.dark, x + s * width * 0.36, 0.19, z, 0.055, 0.36, 0.25);
    box(m.dark, x + s * width * 0.36, 0.48, z - 0.09, 0.04, 0.38, 0.04);
  }
  for (let i = 0; i < 3; i++) box(m.wood, x, 0.385, z - 0.095 + i * 0.08, width, 0.045, 0.065);
  for (let i = 0; i < 2; i++) box(m.wood, x, 0.57 + i * 0.085, z - 0.1, width, 0.06, 0.035);
}

function bin(m, x, z) {
  box(m.canopy, x, 0.24, z, 0.28, 0.46, 0.27);
  box(m.dark, x, 0.485, z, 0.31, 0.045, 0.29);
  box(m.trim, x, 0.34, z + 0.139, 0.15, 0.065, 0.012);
}

function frontDoor(m, x, y, z, w, h, facing = '+z') {
  const front = z + (facing === '+z' ? 0.035 : -0.035), backSign = facing === '+z' ? 1 : -1;
  box(m.door, x, y, z, w, h, 0.07);
  for (const s of [-1, 1]) box(m.trim, x + s * (w / 2 + 0.045), y, z + backSign * 0.012, 0.075, h + 0.09, 0.105);
  box(m.trim, x, y + h / 2 + 0.045, z + backSign * 0.012, w + 0.16, 0.075, 0.105);
  // One clean glazed panel in the leaf sits proud of the dark paint.
  box(m.glass, x - w * 0.19, y + h * 0.17, front, w * 0.3, h * 0.53, 0.018);
  box(m.trim, x + w * 0.26, y, front + backSign * 0.018, 0.022, h - 0.12, 0.018);
  box(m.brass, x + w * 0.29, y - 0.03, front + backSign * 0.02, 0.045, 0.16, 0.035);
  return front;
}

function sideWindow(m, x, y, z, w, h, side = 1, product = true) {
  const faceX = x + side * 0.006;
  box(m.glass, faceX, y, z, 0.018, h - 0.12, w - 0.12);
  for (const s of [-1, 1]) {
    box(m.trim, x + side * 0.045, y + s * (h / 2 - 0.03), z, 0.09, 0.06, w);
    box(m.trim, x + side * 0.045, y, z + s * (w / 2 - 0.03), 0.09, h, 0.06);
  }
  box(m.trim, x + side * 0.07, y, z, 0.025, h - 0.1, 0.035);
  box(m.stone, x + side * 0.06, y - h / 2 - 0.065, z, 0.16, 0.07, w + 0.12);
  if (product) {
    box(m.wood, x - side * 0.085, y - 0.15, z, 0.08, 0.035, w - 0.18);
    for (let i = 0; i < 3; i++) box([m.butter, m.mint, m.blue][i], x - side * 0.12, y - 0.015, z + (i - 1) * (w * 0.23), 0.10, 0.23 + (i % 2) * 0.06, 0.12);
  }
}

function metroUtilities(m, row, B, wallFront, bodyLeft, bodyRight, roofTop) {
  const back = -row.d * 0.42, top = B ? 3.73 : 2.83;
  for (const x of [bodyLeft + 0.12, bodyRight - 0.12]) {
    cylinder(m.dark, x, top / 2, back, 0.027, top, { seg: 8, res: 8 });
    for (const y of [0.35, top - 0.28]) box(m.brass, x, y, back + 0.035, 0.075, 0.035, 0.08);
  }
  const ax = bodyRight + 0.045, az = 0.1, ay = B ? 2.7 : 1.88;
  for (const s of [-1, 1]) box(m.dark, bodyRight + 0.045, ay - 0.22, az + s * 0.21, 0.17, 0.045, 0.045);
  box(m.trim, ax, ay, az, 0.2, 0.4, 0.55);
  cylinder(m.dark, ax + 0.1, ay, az - 0.07, 0.13, 0.018, { axis: 'x', seg: 10, res: 5 });
  cylinder(m.stone, ax + 0.116, ay, az - 0.07, 0.045, 0.018, { axis: 'x', seg: 8, res: 5 });
  for (let i = -2; i <= 2; i++) box(m.dark, ax + 0.12, ay + i * 0.05, az + 0.17, 0.016, 0.018, 0.12);
  box(m.dark, ax - 0.01, ay - 0.35, az + 0.23, 0.035, 0.38, 0.035);
  if (B) {
    const tx = row.entrance.x + 0.68, tz = -0.4;
    box(m.dark, tx, 3.82, tz, 0.55, 0.08, 0.53);
    cylinder(m.stone, tx, 4.02, tz, 0.22, 0.34, { seg: 10, res: 5 });
    for (const y of [3.88, 4.15]) cylinder(m.trim, tx, y, tz, 0.235, 0.035, { seg: 10, res: 5 });
    cylinder(m.stone, tx, 4.25, tz, 0.24, 0.035, { seg: 10, res: 5 });
    box(m.dark, tx + 0.25, 3.97, tz, 0.08, 0.045, 0.05);
  } else {
    const ventY = Math.min(roofTop - 0.27, 3.05);
    box(m.dark, -0.55, ventY, -0.42, 0.38, 0.22, 0.34);
    box(m.roofEdge, -0.55, ventY + 0.125, -0.42, 0.44, 0.03, 0.4);
    for (let i = 0; i < 3; i++) box(m.stone, -0.55 + (i - 1) * 0.08, ventY + 0.08, -0.42 + 0.175, 0.025, 0.02, 0.025);
  }
}

export async function makeMetro(row) {
  const B = /-b-v1$/.test(row.short || row.id || '') || row.name.includes('B ·'), { materials, m } = materialsFor('metro', B);
  const textures = await artwork(), W = row.w, D = row.d, H = row.h, ex = row.entrance.x, ez = row.entrance.z;
  const base = box(m.stone, 0, 0.075, 0, W, 0.15, D);
  const bodyW = W - (B ? 0.40 : 0.35), bodyD = D - (B ? 0.46 : 0.5125);
  const front = ez - (B ? 0.10 : 0.01625), back = front - bodyD, cz = (front + back) / 2;
  const bodyH = B ? 3.72 : 2.82, left = -bodyW / 2, right = bodyW / 2;
  box(m.wall, 0, (0.15 + bodyH) / 2, cz, bodyW, bodyH - 0.15, bodyD);
  box(m.trim, 0, 0.24, cz, bodyW + 0.04, 0.12, bodyD + 0.04);
  if (!B) {
    hipRoof(m, 0, 0, W - 0.08, D - 0.19, 2.82, H);
  } else {
    // The B model keeps its original dark flat terrace and a broken cream parapet, not a gable.
    box(m.roof, 0, 3.77, 0, W - 0.22, 0.13, D - 0.20);
    for (const s of [-1, 1]) {
      box(m.trim, 0, 3.88, s * (D / 2 - 0.075), W - 0.12, 0.14, 0.12);
      box(m.trim, s * (W / 2 - 0.075), 3.88, 0, 0.12, 0.14, D - 0.18);
    }
    // Two taller, separate parapet fins retain the distinctive raised ends of the original.
    box(m.trim, left + 0.10, (3.95 + H) / 2, front - 0.08, 0.2, H - 3.95, 0.18);
    box(m.trim, right - 0.10, (3.95 + H) / 2, back + 0.08, 0.2, H - 3.95, 0.18);
    box(m.roofEdge, ex + 0.75, 3.86, -0.35, 0.72, 0.12, 0.58);
    for (let i = 0; i < 4; i++) box(m.dark, ex + 0.75, 3.94 + i * 0.055, -0.35 + 0.2, 0.42, 0.018, 0.02);
  }

  // The small subway facade retains its front door and sign position; framed side lights add station detail.
  const doorY = B ? 1.20 : 1.10, doorH = B ? 2.14 : 1.90, doorW = 0.83;
  const zLeaf = ez - 0.04, faceZ = front + 0.012;
  frontDoor(m, ex, doorY, zLeaf, doorW, doorH);
  box(m.stone, ex, 0.045, ez - 0.07, 1.04, 0.09, 0.32);
  box(m.trim, ex, 0.12, ez - 0.13, 0.92, 0.055, 0.22);
  box(m.mat, ex, 0.153, ez - 0.12, 0.62, 0.012, 0.15);
  const hoodD = Math.min(B ? 0.34 : 0.25, D / 2 - front - 0.025), hoodZ = front + hoodD / 2;
  box(m.canopy, ex, B ? 2.49 : 2.16, hoodZ, 1.34, 0.11, hoodD);
  for (const s of [-1, 1]) box(m.trim, ex + s * 0.67, B ? 2.40 : 2.07, front + hoodD - 0.035, 0.055, 0.18, 0.055);
  const signY = B ? 2.88 : 2.39, signW = 1.68, signH = 0.61, signZ = front + 0.08;
  box(m.signBase, ex, signY, signZ, signW, signH, 0.07);
  atlas(m.sign, B ? 'metroB' : 'metroA', ex, signY, signZ + 0.039, signW - 0.045, signH - 0.045);
  // A small side window with the station map board and two framed staff-room panes.
  sideWindow(m, right + 0.008, B ? 2.12 : 1.65, cz + 0.57, 0.85, 0.82, 1, true);
  sideWindow(m, left - 0.008, B ? 2.12 : 1.65, cz - 0.42, 0.68, 0.72, -1, false);
  for (const s of [-1, 1]) {
    const x = ex + s * 0.54;
    box(m.dark, x, 1.92, faceZ + 0.025, 0.15, 0.23, 0.09);
    box(m.light, x, 1.92, faceZ + 0.074, 0.11, 0.14, 0.025);
  }
  smallLabel(m.labels, 'open', ex - 0.60, 1.96, faceZ + 0.07, 0.38, 0.19);
  smallLabel(m.labels, 'number', ex + 0.63, 1.68, faceZ + 0.07, 0.32, 0.16);
  box(m.trim, ex + 0.63, 1.68, faceZ + 0.018, 0.36, 0.20, 0.045);
  smallLabel(m.labels, 'number', ex + 0.63, 1.68, faceZ + 0.043, 0.31, 0.15);
  metroUtilities(m, row, B, front, left, right, H);
  bench(m, left + 0.48, front - 0.40, 0.78);
  planter(m, right - 0.18, front - 0.34, 0.85);
  bin(m, left + 0.52, front - 0.34);
  return { materials, textures, bake: { strength: 0.15 } };
}

function stationWindow(m, x, y, z, w, h, display = true) {
  // The flat pane is a few millimetres behind its independent frame; display goods sit visibly in front of it.
  box(m.glass, x, y, z + 0.012, w - 0.13, h - 0.13, 0.018);
  for (const s of [-1, 1]) {
    box(m.trim, x + s * (w / 2 - 0.035), y, z + 0.055, 0.07, h, 0.075);
    box(m.trim, x, y + s * (h / 2 - 0.035), z + 0.055, w, 0.07, 0.075);
  }
  box(m.trim, x, y, z + 0.10, 0.035, h - 0.13, 0.022);
  box(m.trim, x, y - 0.06, z + 0.10, w - 0.13, 0.035, 0.022);
  box(m.stone, x, y - h / 2 - 0.065, z + 0.04, w + 0.14, 0.07, 0.19);
  if (display) {
    box(m.wood, x, y - 0.18, z + 0.11, w - 0.22, 0.035, 0.16);
    for (let i = 0; i < 3; i++) {
      const px = x - (i - 1) * 0.02, pz = z + 0.14;
      box([m.butter, m.mint, m.blue][i], px + (i - 1) * w * 0.23, y - 0.01, pz, 0.16, 0.19 + (i % 2) * 0.07, 0.045);
      box(m.trim, px + (i - 1) * w * 0.23, y - 0.11, pz + 0.024, 0.1, 0.018, 0.009);
    }
  }
}

function stationEntrance(m, row, cx, front, outerZ, wallTop, canopyFront, B) {
  const ex = row.entrance.x, innerZ = front + 0.005, doorZ = outerZ - 0.045, w = 1.02, h = B ? 1.94 : 1.82;
  const span = doorZ - innerZ;
  // A short covered entrance passage joins the original front wall to the catalog interaction point.
  if (span > 0.12) {
    for (const s of [-1, 1]) box(m.wall, ex + s * (w / 2 + 0.04), (0.18 + h + 0.04) / 2, (innerZ + doorZ) / 2, 0.08, h + 0.04, span);
    box(m.trim, ex, h + 0.24, (innerZ + doorZ) / 2, w + 0.15, 0.09, span);
  }
  const doorFace = frontDoor(m, ex, 0.18 + h / 2, doorZ, 0.9, h);
  for (const s of [-1, 1]) box(m.brass, ex + s * 0.18, 0.18 + h / 2 + 0.18, doorFace + 0.016, 0.025, 0.55, 0.014);
  box(m.stone, ex, 0.055, outerZ - 0.13, 1.28, 0.11, 0.26);
  box(m.trim, ex, 0.132, outerZ - 0.22, 1.12, 0.055, 0.21);
  box(m.mat, ex, 0.166, outerZ - 0.22, 0.75, 0.012, 0.15);
  box(m.dark, ex + 0.66, 1.44, front + 0.03, 0.19, 0.27, 0.11);
  box(m.light, ex + 0.66, 1.44, front + 0.091, 0.12, 0.16, 0.018);
  box(m.trim, ex + 0.87, 1.58, front + 0.04, 0.42, 0.25, 0.07);
  smallLabel(m.labels, 'number', ex + 0.87, 1.58, front + 0.081, 0.37, 0.19);
  smallLabel(m.labels, 'open', ex - 0.86, 1.82, front + 0.038, 0.46, 0.22);
  return { doorFace, canopyFront };
}

function stationUtilities(m, row, B, back, left, right, wallTop, cx) {
  for (const x of [left + 0.16, right - 0.16]) {
    cylinder(m.dark, x, (wallTop + 0.22) / 2, back - 0.018, 0.03, wallTop - 0.22, { seg: 8, res: 8 });
    for (const y of [0.36, wallTop - 0.23]) box(m.brass, x, y, back + 0.02, 0.075, 0.035, 0.08);
  }
  const ax = right - 0.02, az = -0.5, ay = B ? 2.95 : 1.83;
  for (const s of [-1, 1]) box(m.dark, right - 0.13, ay - 0.23, az + s * 0.24, 0.24, 0.05, 0.05);
  box(m.trim, ax, ay, az, 0.23, 0.44, 0.66);
  cylinder(m.dark, ax + 0.12, ay, az - 0.09, 0.15, 0.02, { axis: 'x', seg: 10, res: 5 });
  cylinder(m.stone, ax + 0.137, ay, az - 0.09, 0.048, 0.02, { axis: 'x', seg: 8, res: 5 });
  for (let i = -2; i <= 2; i++) box(m.dark, ax + 0.14, ay + i * 0.055, az + 0.2, 0.018, 0.02, 0.15);
  box(m.dark, right - 0.01, ay - 0.39, az + 0.28, 0.045, 0.42, 0.035);
  if (!B) {
    const x = cx - 2.7, z = -0.4, y = 3.18;
    box(m.dark, x, y + 0.07, z, 0.5, 0.11, 0.48);
    box(m.stone, x, y + 0.19, z, 0.42, 0.18, 0.4);
    for (let i = -1; i <= 1; i++) box(m.trim, x + i * 0.11, y + 0.20, z + 0.21, 0.03, 0.10, 0.018);
  } else {
    // Low wide roof vent stays below the retained clock-tower landmark.
    const x = cx - 3.1, z = -0.45;
    box(m.dark, x, 4.22, z, 0.66, 0.20, 0.52);
    box(m.stone, x, 4.33, z, 0.72, 0.035, 0.57);
    for (let i = 0; i < 4; i++) box(m.dark, x, 4.18 + i * 0.045, z + 0.269, 0.48, 0.018, 0.014);
  }
}

function clockTower(m, cx, cz, row) {
  const x = cx - 3.05, z = cz - 0.075, w = 1.15, d = 1.27, bottom = 4.60, top = 5.25;
  box(m.stone, x, bottom + 0.055, z, w + 0.12, 0.11, d + 0.12);
  box(m.trim, x, (bottom + top) / 2, z, w, top - bottom, d);
  box(m.wall, x, bottom + 0.36, z, w - 0.08, 0.61, d - 0.08);
  // The original clock face sits high on the tower, framed but kept separate from the cream tower walls.
  const clockY = 4.81;
  cylinder(m.brass, x, clockY, z + d / 2 + 0.025, 0.25, 0.045, { axis: 'z', seg: 12, res: 5 });
  cylinder(m.trim, x, clockY, z + d / 2 + 0.052, 0.205, 0.022, { axis: 'z', seg: 12, res: 5 });
  box(m.dark, x, clockY, z + d / 2 + 0.067, 0.018, 0.15, 0.012);
  box(m.dark, x + 0.035, clockY + 0.025, z + d / 2 + 0.074, 0.10, 0.018, 0.012);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    box(m.dark, x + Math.sin(a) * 0.165, clockY + Math.cos(a) * 0.165, z + d / 2 + 0.071, 0.018, 0.035, 0.012);
  }
  hipRoof(m, x, z, 1.65, 1.65, top, row.h);
}

export async function makeHeritage(row) {
  const B = /-b-v1$/.test(row.short || row.id || '') || row.name.includes('B ·'), { materials, m } = materialsFor('heritage', B);
  const textures = await artwork(), W = row.w, D = row.d, H = row.h, cx = row.entrance.x, cz = B ? -0.50 : -0.70;
  const front = row.entrance.z - (B ? 1.81 : 1.90), back = -D / 2 + 0.225;
  const bodyW = W - (B ? 0.70 : 0.8), bodyD = front - back, left = cx - bodyW / 2, right = cx + bodyW / 2;
  const wallTop = B ? 3.88 : 2.59, eave = B ? 3.94 : 2.65, canopyY = B ? 2.54 : 2.12;
  box(m.stone, cx, 0.09, cz, bodyW + 0.18, 0.16, bodyD + 0.16);
  // Flat exterior planes retain the original station's broad, quiet cream wall surfaces.
  box(m.wall, cx, (0.17 + wallTop) / 2, (front + back) / 2, bodyW, wallTop - 0.17, bodyD);
  box(m.trim, cx, 0.27, (front + back) / 2, bodyW + 0.035, 0.16, bodyD + 0.035);
  // The preserved hipped slate roof covers the same broad station mass on both variants.
  hipRoof(m, 0, 0, W, D, eave, B ? 5.12 : H);

  const outerZ = Math.min(row.entrance.z - 0.04, D / 2 - 0.035), canopyFront = D / 2 - 0.07;
  const entrance = stationEntrance(m, row, cx, front, outerZ, wallTop, canopyFront, B);
  const windowY = B ? 1.42 : 1.26, windowH = B ? 0.76 : 0.70;
  for (const x of [cx - 3.65, cx - 2.05, cx + 2.05, cx + 3.65]) {
    stationWindow(m, x, windowY, front + 0.006, B ? 1.05 : 0.96, windowH, true);
  }
  // Two high, narrow ticket-office windows preserve the quiet upper wall and improve street-scale detail.
  if (B) for (const x of [cx - 3.7, cx + 3.7]) stationWindow(m, x, 3.22, front + 0.008, 0.82, 0.46, false);

  const canopyD = Math.min(B ? 1.50 : 1.42, canopyFront - front), canopyZ = canopyFront - canopyD / 2;
  box(m.canopy, cx, canopyY, canopyZ, W - (B ? 0.17 : 0.12), 0.14, canopyD);
  const postX = B ? [-W * 0.43, -W * 0.15, W * 0.15, W * 0.43] : [-W * 0.46, W * 0.46];
  for (const dx of postX) {
    box(m.trim, cx + dx, canopyY / 2, canopyFront - 0.10, 0.10, canopyY, 0.10);
    box(m.stone, cx + dx, 0.07, canopyFront - 0.10, 0.18, 0.14, 0.18);
  }
  // Alternating short valance marks keep the original canopy olive-green and full-depth.
  box(m.canopy, cx, canopyY - 0.095, canopyFront - 0.035, W - 0.18, 0.065, 0.045);
  for (let i = 0; i < 13; i += 2) {
    const x = cx - (W - 0.18) / 2 + (i + 0.5) * (W - 0.18) / 13;
    box(m.trim, x, canopyY - 0.095, canopyFront - 0.009, 0.08, 0.065, 0.012);
  }
  const boardY = B ? 3.02 : 2.65, boardW = B ? 2.6 : 2.32, boardH = B ? 0.60 : 0.56, boardZ = canopyFront - 0.22;
  box(m.signBase, cx, boardY, boardZ, boardW, boardH, 0.08);
  atlas(m.sign, B ? 'heritageB' : 'heritageA', cx, boardY, boardZ + 0.046, boardW - 0.05, boardH - 0.05);
  for (const s of [-1, 1]) box(m.dark, cx + s * (boardW / 2 - 0.17), (canopyY + 0.15 + boardY - boardH / 2) / 2, boardZ - 0.02, 0.045, boardY - boardH / 2 - canopyY - 0.15, 0.05);

  const nearZ = front + 0.50;
  bench(m, left + 0.76, nearZ, 1.08);
  planter(m, right - 0.25, canopyFront - 0.34, 1.0);
  planter(m, left + 0.28, canopyFront - 0.42, 0.86);
  bin(m, cx + 1.14, outerZ - 0.32);
  box(m.dark, cx + 1.12, 0.93, front + 0.04, 0.25, 0.35, 0.12);
  box(m.trim, cx + 1.12, 0.95, front + 0.105, 0.16, 0.19, 0.015);
  smallLabel(m.labels, 'open', cx + 1.12, 0.95, front + 0.116, 0.15, 0.07);
  stationUtilities(m, row, B, back, left, right, wallTop, cx);
  if (B) clockTower(m, cx, 0.12, row);
  return { materials, textures, bake: { strength: 0.15 } };
}
