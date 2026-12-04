import { allParts, box, cylinder, decal, prism, transform } from '../../kit.mjs';
import { drawing, PALETTE as P } from '../../style.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

function polygon(material, faces) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of faces) {
    const a = face[0], b = face[1], c = face[2];
    const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
    const raw = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...raw) || 1, normal = raw.map((n) => n / length), start = positions.length / 3;
    for (const p of face) { positions.push(...p); normals.push(...normal); uvs.push(p[0], p[1]); }
    for (let i = 1; i < face.length - 1; i++) indices.push(start, start + i, start + i + 1);
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  allParts().push({ material, positions, normals, uvs, indices, box: { min, max } });
}

function hipRoof(m, cx, cz, width, depth, eave, peak, roofMaterial = m.roof) {
  const x = width / 2, z = depth / 2, ridge = Math.max(0.08, (width - depth) / 2);
  const lf = [cx - x, eave, cz + z], rf = [cx + x, eave, cz + z];
  const rb = [cx + x, eave, cz - z], lb = [cx - x, eave, cz - z];
  const r0 = [cx - ridge, peak, cz], r1 = [cx + ridge, peak, cz];
  polygon(roofMaterial, [[lf, rf, r1, r0], [rb, lb, r0, r1], [lb, lf, r0], [rf, rb, r1]]);
  for (const s of [-1, 1]) {
    box(m.roofEdge, cx, eave - 0.04, cz + s * (z - 0.045), width, 0.08, 0.09);
    box(m.roofEdge, cx + s * (x - 0.045), eave - 0.04, cz, 0.09, 0.08, depth);
  }
}

function local(x, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, 0, z] });
}

function crop(part, x, y, w, h, tw = 512, th = 192) {
  part.uvs = [x / tw, (y + h) / th, (x + w) / tw, (y + h) / th,
    (x + w) / tw, y / th, x / tw, y / th];
  return part;
}

function windowAt(m, x, z, y, width, height, facing = '+z', scene = 0) {
  const angle = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing];
  local(x, z, angle, () => {
    const rail = 0.065, paneW = width - rail * 2, paneH = height - rail * 2;
    box(m.shadow, 0, y, 0.016, width + 0.07, height + 0.07, 0.045);
    crop(decal(m.display, 0, y, 0.047, paneW, paneH, '+z'), scene * 128, 0, 128, 128, 256, 128);
    for (const s of [-1, 1]) {
      box(m.trim, s * (width / 2 - rail / 2), y, 0.082, rail, height, 0.07);
      box(m.trim, 0, y + s * (height / 2 - rail / 2), 0.082, paneW, rail, 0.07);
    }
    box(m.trim, 0, y, 0.09, 0.045, paneH, 0.045);
    box(m.trim, 0, y - 0.06, 0.09, paneW, 0.04, 0.045);
    box(m.sill, 0, y - height / 2 - 0.055, 0.06, width + 0.18, 0.09, 0.18);
  });
}

function frontDoor(m, x, front, doorZ, zMin, zMax, tall) {
  const bottom = 0.13, height = tall ? 1.89 : 1.84, centerY = bottom + height / 2;
  // The entrance projects in front of the original wall line. Short returns keep
  // the catalog door position while leaving the storefront canopy over the wall.
  const returnDepth = Math.max(0, doorZ - front);
  if (returnDepth > 0.01) {
    for (const s of [-1, 1]) box(m.wall, x + s * 0.455, centerY, (front + doorZ) / 2, 0.08, height, returnDepth);
    box(m.trim, x, bottom + height + 0.02, (front + doorZ) / 2, 0.98, 0.08, returnDepth + 0.04);
  }
  box(m.trim, x, centerY, doorZ + 0.032, 1.02, height + 0.12, 0.09);
  box(m.door, x, centerY, doorZ + 0.083, 0.82, height, 0.052);
  for (const s of [-1, 1]) box(m.doorTrim, x + s * 0.30, centerY, doorZ + 0.115, 0.035, height - 0.18, 0.018);
  box(m.doorTrim, x, bottom + 0.58, doorZ + 0.12, 0.66, 0.028, 0.018);
  box(m.brass, x + 0.25, 1.03, doorZ + 0.128, 0.038, 0.15, 0.035);
  box(m.trim, x, bottom - 0.035, doorZ + 0.025, 1.10, 0.08, 0.11);
  const stepDepth = Math.max(0.08, zMax - doorZ);
  box(m.stone, x, 0.055, doorZ + stepDepth / 2, 1.08, 0.11, stepDepth);
  box(m.mat, x, 0.119, doorZ + stepDepth / 2, 0.72, 0.012, Math.max(0.08, stepDepth - 0.06));
  // A warm porch lamp and a small open-hours plaque sit just beside the door.
  box(m.metal, x + 0.61, 1.86, doorZ + 0.07, 0.12, 0.045, 0.16);
  box(m.light, x + 0.61, 1.79, doorZ + 0.13, 0.10, 0.11, 0.045);
  box(m.signEdge, x + 0.62, 1.56, doorZ + 0.072, 0.28, 0.16, 0.055);
  crop(decal(m.sign, x + 0.62, 1.56, doorZ + 0.102, 0.25, 0.13, '+z'), 0, 152, 512, 38);
}

function rearDoor(m, x, back, zMin) {
  const height = 1.84, y = 0.13 + height / 2;
  local(x, back, 180, () => {
    box(m.trim, 0, y, 0.028, 0.98, height + 0.12, 0.09);
    box(m.door, 0, y, 0.08, 0.78, height, 0.055);
    for (const s of [-1, 1]) box(m.doorTrim, s * 0.28, y, 0.112, 0.03, height - 0.19, 0.018);
    box(m.doorTrim, 0, 0.70, 0.114, 0.62, 0.03, 0.018);
    box(m.brass, 0.23, 1.02, 0.13, 0.035, 0.14, 0.035);
  });
  box(m.stone, x, 0.055, (back + zMin) / 2, 1.02, 0.11, back - zMin);
}

function mainSign(m, x, z, y, width, height) {
  box(m.signEdge, x, y, z, width + 0.10, height + 0.10, 0.055);
  box(m.signFace, x, y, z + 0.032, width, height, 0.012);
  decal(m.sign, x, y, z + 0.041, width - 0.08, height - 0.06, '+z');
  for (const s of [-1, 1]) box(m.metal, x + s * (width * 0.34), y - height / 2 - 0.055, z - 0.012, 0.035, 0.12, 0.05);
}

function plant(m, x, z, size = 1) {
  cylinder(m.pot, x, 0.13 * size, z, 0.14 * size, 0.26 * size, { seg: 8, res: 0.2 });
  cylinder(m.pot, x, 0.265 * size, z, 0.16 * size, 0.035 * size, { seg: 8, res: 0.2 });
  cylinder(m.soil, x, 0.284 * size, z, 0.13 * size, 0.01 * size, { seg: 8, res: 0.2 });
  for (const [dx, h] of [[-0.06, 0.35], [0, 0.47], [0.07, 0.39]]) {
    box(m.wood, x + dx * size, (0.29 + h / 2) * size, z, 0.025 * size, h * size, 0.025 * size);
    box(dx === 0 ? m.leaf2 : m.leaf, x + dx * size, (0.31 + h) * size, z, 0.16 * size, 0.15 * size, 0.14 * size);
  }
}

function bench(m, x, z) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * 0.31, 0.22, z, 0.045, 0.42, 0.24);
    box(m.metal, x + s * 0.31, 0.54, z - 0.09, 0.045, 0.38, 0.045);
  }
  for (const dz of [-0.07, 0.02, 0.11]) box(m.wood, x, 0.43, z + dz, 0.78, 0.045, 0.075);
  for (const y of [0.61, 0.73]) box(m.wood, x, y, z - 0.09, 0.78, 0.085, 0.04);
}

function acUnit(m, x, back, y) {
  local(x, back, 180, () => {
    for (const s of [-1, 1]) box(m.metal, s * 0.25, y - 0.23, 0.05, 0.035, 0.035, 0.15);
    box(m.trim, 0, y, 0.11, 0.72, 0.43, 0.19);
    cylinder(m.metal, -0.14, y, 0.215, 0.125, 0.025, { axis: 'z', seg: 10, res: 0.2 });
    for (let i = -2; i <= 2; i++) box(m.steel, 0.21, y + i * 0.052, 0.215, 0.16, 0.012, 0.012);
  });
}

function drainpipe(m, x, back, height) {
  cylinder(m.metal, x, height / 2 + 0.12, back - 0.035, 0.027, height - 0.24, { seg: 8, res: 0.25 });
  for (const y of [0.38, height - 0.38]) box(m.steel, x, y, back - 0.015, 0.065, 0.03, 0.055);
  box(m.metal, x, 0.07, back - 0.09, 0.06, 0.08, 0.14);
}

function shopWindowSvg(isModel, colors) {
  const ink = '#574d46', wall = '#f4e9d4', wood = '#9d704d';
  const panels = [0, 1].map((n) => {
    const x = n * 128, shift = n ? 1 : 0;
    const shelves = `<path d="M${x + 8} 82H${x + 120}M${x + 8} 108H${x + 120}" stroke="${wood}" stroke-width="5"/>`;
    const goods = isModel
      ? `<path d="M${x + 18} 78L${x + 25} 47H${x + 34}L${x + 39} 78Z" fill="${hex(colors.accent)}"/><path d="M${x + 46} 78L${x + 62} 55L${x + 78} 78Z" fill="${hex(colors.goods)}"/><rect x="${x + 84}" y="57" width="28" height="21" fill="${hex(colors.door)}"/><path d="M${x + 18} 107V91H${x + 42}V107M${x + 55} 107V91H${x + 78}V107M${x + 89} 107V91H${x + 112}V107" fill="none" stroke="${ink}" stroke-width="3"/>`
      : `<rect x="${x + 14}" y="51" width="29" height="27" rx="2" fill="${hex(colors.accent)}"/><rect x="${x + 48}" y="43" width="32" height="35" rx="2" fill="${hex(colors.goods)}"/><rect x="${x + 85}" y="55" width="28" height="23" rx="2" fill="${hex(colors.door)}"/><path d="M${x + 18} 57H${x + 39}M${x + 52} 50H${x + 76}M${x + 89} 62H${x + 109}" stroke="#fff6df" stroke-width="3"/><rect x="${x + 18}" y="91" width="23" height="15" fill="${hex(colors.goods)}"/><rect x="${x + 48}" y="88" width="26" height="18" fill="${hex(colors.door)}"/><rect x="${x + 82}" y="91" width="27" height="15" fill="${hex(colors.accent)}"/>`;
    return `<g><rect x="${x}" width="128" height="128" fill="#9bc8cc"/><path d="M${x + 7} 8H${x + 121}V112H${x + 7}Z" fill="${wall}"/><path d="M${x + 11} 15L${x + 34} 15L${x + 83} 112H${x + 63}Z" fill="#fff" opacity=".22"/>${shelves}${goods}<text x="${x + 64}" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="${ink}">${isModel ? (shift ? '조립 완성품' : '미니어처 진열') : (shift ? '새 보드게임' : '가족 게임')}</text></g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">${panels}</svg>`;
}

function signSvg(isModel, colors, tall) {
  const title = isModel ? (tall ? '모형 프라모델' : '모형 · 프라모델') : (tall ? '보드게임 놀이터' : '보드게임 판매점');
  const sub = isModel ? '조립키트 · 미니어처 · 도색용품' : '가족게임 · 전략게임 · 신작입고';
  const font = 'WenQuanYi Zen Hei';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192">
    <rect width="512" height="192" fill="${hex(colors.sign)}"/>
    <rect x="6" y="6" width="500" height="140" rx="8" fill="${hex(colors.sign)}" stroke="${hex(colors.trim)}" stroke-width="5"/>
    <rect x="16" y="16" width="480" height="120" rx="5" fill="${hex(colors.signInner)}"/>
    <path d="M32 107L56 44L80 107ZM44 77H68" fill="none" stroke="${hex(colors.trim)}" stroke-width="5" stroke-linejoin="round"/>
    <text x="292" y="73" text-anchor="middle" font-family="${font}" font-size="48" font-weight="bold" fill="${hex(colors.trim)}">${title}</text>
    <text x="292" y="112" text-anchor="middle" font-family="${font}" font-size="21" fill="${hex(colors.trim)}">${sub}</text>
    <rect x="8" y="153" width="496" height="32" rx="4" fill="${hex(colors.trim)}"/>
    <text x="256" y="177" text-anchor="middle" font-family="${font}" font-size="22" fill="${hex(colors.sign)}">영업중  ·  동네 상점 12-3</text>
  </svg>`;
}

function colorsFor(isModel, tall) {
  if (!isModel && !tall) return { wall: [239, 223, 179], roof: [38, 49, 54], roofEdge: [55, 69, 72], canopy: [140, 170, 100], stripe: [245, 233, 198], door: [20, 78, 64], sign: [54, 116, 82], signInner: [39, 88, 66], goods: [228, 139, 83], accent: [236, 199, 106], trim: [248, 239, 214] };
  if (!isModel && tall) return { wall: [219, 231, 187], roof: [36, 47, 57], roofHip: [31, 39, 46], roofEdge: [49, 61, 68], canopy: [196, 98, 72], stripe: [247, 218, 180], door: [16, 69, 72], sign: [54, 116, 82], signInner: [39, 88, 66], goods: [238, 180, 82], accent: [207, 132, 164], trim: [248, 239, 214] };
  if (isModel && !tall) return { wall: [211, 209, 236], roof: [38, 49, 59], roofEdge: [52, 65, 75], canopy: [140, 170, 100], stripe: [241, 232, 211], door: [33, 58, 106], sign: [54, 116, 82], signInner: [39, 88, 66], goods: [221, 102, 85], accent: [221, 174, 71], trim: [246, 239, 220] };
  return { wall: [239, 201, 171], roof: [38, 47, 60], roofHip: [31, 38, 48], roofEdge: [50, 61, 72], canopy: [196, 98, 72], stripe: [248, 222, 197], door: [75, 34, 68], sign: [54, 116, 82], signInner: [39, 88, 66], goods: [77, 147, 168], accent: [229, 171, 80], trim: [249, 234, 212] };
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const tall = H > 4.5, isModel = row.name.includes('모형');
  const c = colorsFor(isModel, tall), materials = [];
  const mat = (name, color, extra = {}) => { const index = materials.length; materials.push({ name, color: rgba(color), ...extra }); return index; };
  const m = {};
  m.wall = mat('Saturated shop render', c.wall);
  m.trim = mat('Warm ivory window and door frames', c.trim);
  m.sill = mat('Painted limestone sills', [224, 209, 177]);
  m.roof = mat('Dark slate hipped roof', c.roof);
  m.roofHip = mat('Deep slate on the raised roof room', c.roofHip ?? c.roof);
  m.roofEdge = mat('Slate roof fascia and parapet cap', c.roofEdge);
  m.canopy = mat('Full-width shop canopy', c.canopy);
  m.stripe = mat('Canopy pinstripes', c.stripe);
  m.door = mat('Deep saturated shop door', c.door);
  m.doorTrim = mat('Door inset and brass detail', [210, 171, 95]);
  m.brass = mat('Warm brass fittings', [218, 183, 108]);
  m.glass = mat('Clean aqua shop glass', [143, 195, 198]);
  m.display = mat('Shop displays behind the windows', [255, 255, 255], { texture: 1 });
  m.shadow = mat('Window reveal shadow', [92, 113, 111]);
  m.stone = mat('Door steps and foundation', [211, 190, 151]);
  m.mat = mat('Dark woven welcome mats', [73, 91, 81]);
  m.signEdge = mat('Painted signboard casing', c.sign);
  m.signFace = mat('Signboard face', c.signInner);
  m.sign = mat('Korean shop sign and number labels', [255, 255, 255], { texture: 0 });
  m.metal = mat('Charcoal brackets and rainwater goods', [82, 91, 95]);
  m.steel = mat('Brushed steel hardware', [169, 177, 170]);
  m.wood = mat('Honey-toned bench timber', [180, 135, 84]);
  m.pot = mat('Terracotta planters', [185, 111, 83]);
  m.soil = mat('Planter soil', [91, 74, 58]);
  m.leaf = mat('Sage leaves', [112, 156, 91]);
  m.leaf2 = mat('Fresh green foliage', [144, 184, 101]);
  m.light = mat('Warm entrance light', [250, 215, 133]);
  m.goods = mat('Colourful shop stock', c.goods);

  const doorZ = row.entrance?.z ?? D / 2;
  // Original wall fronts sit behind the projecting entrance. The A forms have
  // a short return, while the taller B forms have the deeper shop canopy.
  const front = doorZ - (tall ? 1.325 : 0.88);
  const zMax = D / 2, zMin = -D / 2;
  const back = zMin + 0.30;
  const bodyW = W - 0.44, bodyD = front - back;
  const bodyZ = (front + back) / 2, sideX = bodyW / 2;
  const baseY = 0.18;

  // Solid original shop shell and its clear, slightly raised street plinth.
  box(m.stone, 0, 0.09, bodyZ, bodyW + 0.13, 0.18, bodyD + 0.13);
  box(m.wall, 0, tall ? 2.15 : 1.40, bodyZ, bodyW, tall ? 3.94 : 2.44, bodyD, { uv: 2, res: 0.9 });
  for (const s of [-1, 1]) {
    box(m.trim, s * (sideX - 0.045), tall ? 2.14 : 1.40, front + 0.022, 0.09, tall ? 3.90 : 2.38, 0.055);
    box(m.sill, s * (sideX - 0.045), 0.30, front + 0.025, 0.12, 0.055, 0.06);
  }
  box(m.sill, 0, 0.28, front + 0.024, bodyW - 0.08, 0.07, 0.065);

  if (!tall) {
    const roofEave = 2.62;
    hipRoof(m, 0, 0, W, D, roofEave, H, m.roofHip);
    // A shallow, continuous original shop canopy remains below the hipped roof.
    const canopyDepth = Math.max(0.16, zMax - front);
    const canopyZ = zMax - canopyDepth / 2;
    box(m.canopy, 0, 2.30, canopyZ, W - 0.04, 0.14, canopyDepth);
    for (const x of [-W * 0.28, 0, W * 0.28]) {
      box(m.metal, x, 2.225, canopyZ, 0.09, 0.035, 0.09);
      box(m.light, x, 2.198, canopyZ, 0.065, 0.018, 0.065);
    }
    for (let x = -W / 2 + 0.19; x < W / 2 - 0.12; x += 0.42) {
      box(m.stripe, x, 2.373, canopyZ, 0.035, 0.008, canopyDepth - 0.025);
    }
    box(m.canopy, 0, 2.22, zMax - 0.025, W - 0.08, 0.08, 0.05);
    mainSign(m, 0, zMax - 0.045, 2.53, 1.82, 0.43);
    // Two compact slate ridge vents respect the original low hipped silhouette.
    for (const x of [-0.62, 0.62]) {
      box(m.roofEdge, x, 2.99, 1.35, 0.30, 0.16, 0.30);
      for (let i = 0; i < 3; i++) box(m.metal, x - 0.08 + i * 0.08, 2.99, 1.51, 0.018, 0.10, 0.012);
    }
  } else {
    // The B form keeps the original rooftop deck and raised central room.
    box(m.roof, 0, 4.10, 0, W, 0.16, D);
    for (const s of [-1, 1]) {
      box(m.wall, s * (W / 2 - 0.055), 4.34, 0, 0.11, 0.32, D);
      box(m.trim, s * (W / 2 - 0.055), 4.515, 0, 0.11, 0.035, D);
      box(m.wall, 0, 4.34, s * (D / 2 - 0.055), W, 0.32, 0.11);
      box(m.trim, 0, 4.515, s * (D / 2 - 0.055), W, 0.035, 0.11);
    }
    const rw = 2.38, rd = 1.86, rz = -0.18;
    box(m.stone, 0, 4.27, rz, rw + 0.12, 0.18, rd + 0.12);
    box(m.wall, 0, 4.64, rz, rw, 0.64, rd);
    // Small roof-room louver, set forward of the wall and away from the roof plane.
    box(m.shadow, 0, 4.65, rz + rd / 2 + 0.014, 0.62, 0.23, 0.025);
    for (let i = 0; i < 4; i++) box(m.metal, 0, 4.57 + i * 0.055, rz + rd / 2 + 0.033, 0.52, 0.014, 0.012);
    // Its roof is a left-right gable with cream triangular ends and dark slate slopes.
    const roofEave = 4.98;
    prism(m.roofHip, m.wall, 0, roofEave, rz, rw + 0.32, rd + 0.32,
      Math.max(0.08, H - roofEave - 0.034), { ridge: 'x', slab: 0.08, res: 0 });
    // Two low rooftop vents and one capped service duct sit on the flat deck.
    for (const x of [-1.63, 1.63]) {
      box(m.roofEdge, x, 4.29, -0.90, 0.38, 0.22, 0.42);
      box(m.steel, x, 4.415, -0.90, 0.42, 0.03, 0.46);
      for (let i = -1; i <= 1; i++) box(m.metal, x + i * 0.09, 4.29, -0.90, 0.018, 0.11, 0.34);
    }
    cylinder(m.metal, 1.12, 4.48, 0.72, 0.085, 0.60, { seg: 8, res: 0.2 });
    cylinder(m.roofEdge, 1.12, 4.80, 0.72, 0.14, 0.045, { seg: 8, res: 0.2 });

    // Original full-width front awning and the right-hand return, carried by posts.
    const canopyDepth = zMax - front;
    box(m.canopy, 0, 2.25, (front + zMax) / 2, W - 0.03, 0.15, canopyDepth);
    for (const x of [-W * 0.30, 0, W * 0.30]) {
      box(m.metal, x, 2.17, front + 0.18, 0.09, 0.035, 0.09);
      box(m.light, x, 2.143, front + 0.18, 0.065, 0.018, 0.065);
    }
    const sideDepth = D - 0.12;
    box(m.canopy, W / 2 - 0.16, 2.25, 0, 0.32, 0.15, sideDepth);
    for (let x = -W / 2 + 0.23; x < W / 2 - 0.1; x += 0.46) {
      box(m.stripe, x, 2.329, (front + zMax) / 2, 0.032, 0.008, canopyDepth - 0.025);
    }
    for (const [x, z] of [[-W / 2 + 0.08, zMax - 0.08], [W / 2 - 0.08, zMax - 0.08], [W / 2 - 0.08, zMin + 0.08]]) {
      box(m.wood, x, 1.13, z, 0.12, 2.26, 0.12);
      box(m.stone, x, 0.08, z, 0.16, 0.16, 0.16);
    }
    mainSign(m, 0, zMax - 0.045, 2.67, 1.88, 0.50);
  }

  // Shopfront windows show their stock behind a clean aqua reflective pane.
  const frontXs = tall ? [-1.62, 0, 1.62] : [-1.34, 1.34];
  if (tall) {
    windowAt(m, frontXs[0], front, 1.25, 1.16, 1.12, '+z', 0);
    windowAt(m, frontXs[2], front, 1.25, 1.16, 1.12, '+z', 1);
    for (let i = 0; i < frontXs.length; i++) windowAt(m, frontXs[i], front, 3.46, 0.90, 0.75, '+z', i % 2);
    windowAt(m, sideX, -0.35, 1.25, 0.92, 1.05, '+x', 1);
    windowAt(m, sideX, -0.35, 3.45, 0.78, 0.74, '+x', 0);
    windowAt(m, -sideX, -0.45, 1.25, 0.88, 1.03, '-x', 0);
    plant(m, -W / 2 + 0.38, zMax - 0.20, 0.78);
    plant(m, W / 2 - 0.38, zMax - 0.20, 0.78);
  } else {
    windowAt(m, frontXs[0], front, 1.29, 1.27, 1.23, '+z', 0);
    windowAt(m, frontXs[1], front, 1.29, 1.27, 1.23, '+z', 1);
    windowAt(m, sideX, -0.48, 1.32, 0.95, 1.14, '+x', 1);
    windowAt(m, sideX, 0.82, 1.32, 0.78, 0.98, '+x', 0);
    windowAt(m, -sideX, 0.20, 1.30, 0.88, 1.08, '-x', 0);
  }
  windowAt(m, -0.92, back, tall ? 3.35 : 1.35, 0.85, tall ? 0.72 : 0.95, '-z', 1);

  // The front and delivery doors stay separate, framed, dark, and stepped.
  frontDoor(m, row.entrance?.x ?? 0, front, doorZ, zMin, zMax, tall);
  rearDoor(m, -bodyW * 0.28, back, zMin);

  if (tall) {
    // The shop canopy posts read clearly, with a little cross-bracing at each front corner.
    for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) {
      const brace = box(m.wood, 0, 0, 0, 0.06, 0.42, 0.06);
      transform(brace, { rotZ: x < 0 ? -42 : 42, move: [x + (x < 0 ? 0.14 : -0.14), 1.96, zMax - 0.17] });
    }
  }

  // Lived-in street and service details remain within the original footprint.
  const sidePlantX = W / 2 - 0.30;
  plant(m, -W / 2 + 0.36, zMax - 0.17, tall ? 0.7 : 0.9);
  bench(m, -W / 2 + 1.16, zMax - 0.20);
  box(m.door, W / 2 - 0.40, 0.28, zMax - 0.17, 0.32, 0.54, 0.28);
  box(m.metal, W / 2 - 0.40, 0.565, zMax - 0.17, 0.34, 0.035, 0.30);
  box(m.trim, W / 2 - 0.40, 0.31, zMax - 0.015, 0.16, 0.15, 0.012);
  acUnit(m, sideX - 0.62, back, tall ? 2.72 : 1.55);
  drainpipe(m, sideX - 0.08, back, tall ? 3.95 : 2.45);
  // A compact bicycle rack and a small model/game delivery crate finish the shop edge.
  for (const x of [sidePlantX - 0.21, sidePlantX + 0.21]) {
    box(m.metal, x, 0.19, zMax - 0.40, 0.035, 0.38, 0.04);
    box(m.metal, x, 0.38, zMax - 0.40, 0.035, 0.035, 0.22);
  }
  box(m.goods, -W / 2 + 0.49, 0.24, zMax - 0.20, 0.30, 0.42, 0.26);
  box(m.trim, -W / 2 + 0.49, 0.46, zMax - 0.20, 0.31, 0.035, 0.27);

  const sign = await drawing(signSvg(isModel, c, tall), 512, 192);
  const display = await drawing(shopWindowSvg(isModel, c), 256, 128);
  return { materials, textures: [sign, display], bake: { strength: 0.15 } };
}
