import { box, cylinder, decal, roundedBox, allParts, transform } from '../../kit.mjs';
import { drawing, PALETTE } from '../../style.mjs';

const C = {
  cream: [0.93, 0.86, 0.70, 1], ivory: [0.97, 0.93, 0.83, 1], slate: [0.12, 0.18, 0.20, 1],
  slateEdge: [0.09, 0.14, 0.16, 1], glass: [0.35, 0.63, 0.59, 1], brass: [0.69, 0.48, 0.19, 1],
  wood: [0.47, 0.29, 0.16, 1], leaf: [0.30, 0.52, 0.24, 1], soil: [0.22, 0.15, 0.11, 1],
  peach: [0.84, 0.40, 0.24, 1], light: [0.99, 0.77, 0.35, 1], dark: [0.10, 0.20, 0.22, 1],
  steel: [0.35, 0.38, 0.37, 1],
};
const rgba = (c) => [...c.map((v) => v / 255), 1];

function face(mat, points, normal) {
  const a = points[0], b = points[1], c = points[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n); n = n.map((q) => q / (len || 1));
  const flip = normal && n.reduce((sum, q, i) => sum + q * normal[i], 0) < 0;
  const indices = points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  if (flip) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const part = { material: mat, positions: points.flat(), normals: points.flatMap(() => flip ? n.map((q) => -q) : n),
    uvs: points.flatMap((p) => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))) } };
  allParts().push(part);
}

function cutWall(mat, axis, fixed, lo, hi, bottom, top, holes, thickness = 0.18) {
  const ys = [...new Set([bottom, top, ...holes.flatMap((h) => [Math.max(bottom, h.y0), Math.min(top, h.y1)])])].sort((a, b) => a - b);
  const strip = (a, b, y0, y1) => {
    if (b - a < 0.001 || y1 - y0 < 0.001) return;
    const u = (a + b) / 2, span = b - a;
    if (axis === 'z') box(mat, u, (y0 + y1) / 2, fixed, span, y1 - y0, thickness);
    else box(mat, fixed, (y0 + y1) / 2, u, thickness, y1 - y0, span);
  };
  for (let j = 0; j < ys.length - 1; j++) {
    const y0 = ys[j], y1 = ys[j + 1], mid = (y0 + y1) / 2;
    const open = holes.filter((h) => mid > h.y0 && mid < h.y1)
      .map((h) => [Math.max(lo, h.lo), Math.min(hi, h.hi)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
    let x = lo;
    for (const [a, b] of open) { strip(x, a, y0, y1); x = Math.max(x, b); }
    strip(x, hi, y0, y1);
  }
}

function hipRoof(m, cx, cz, width, depth, eave, ridge, rise) {
  const x = width / 2, zf = cz + depth / 2, zb = cz - depth / 2, rx = width * 0.18;
  const l = cx - rx, r = cx + rx;
  face(m.roof, [[cx - x, eave, zf], [cx + x, eave, zf], [r, ridge, cz], [l, ridge, cz]], [0, 1, 0]);
  face(m.roof, [[cx + x, eave, zb], [cx - x, eave, zb], [l, ridge, cz], [r, ridge, cz]], [0, 1, 0]);
  face(m.roof, [[cx - x, eave, zb], [cx - x, eave, zf], [l, ridge, cz]], [-1, 0, 0]);
  face(m.roof, [[cx + x, eave, zf], [cx + x, eave, zb], [r, ridge, cz]], [1, 0, 0]);
  // Thin folded eaves preserve the original four-sided hip profile.
  box(m.roofEdge, cx, eave - 0.01, zf - 0.04, width, 0.11, 0.08);
  box(m.roofEdge, cx, eave - 0.01, zb + 0.04, width, 0.11, 0.08);
  box(m.roofEdge, cx - x + 0.04, eave - 0.01, cz, 0.08, 0.11, depth - 0.08);
  box(m.roofEdge, cx + x - 0.04, eave - 0.01, cz, 0.08, 0.11, depth - 0.08);
}

function signAtlas() {
  const cells = [
    ['#345f4d', '지중해요리', '올리브 · 파스타', '#e9c96c', 'M'],
    ['#6e4638', '지중해식당', '따뜻한 한 끼', '#f2c28e', 'M'],
    ['#386b49', '채식식당', '신선한 채소', '#b7d583', 'V'],
    ['#294f39', '채식 전문식당', '텃밭에서 식탁까지', '#a6d27b', 'V'],
  ];
  const items = cells.map(([bg, name, sub, accent, icon], i) => {
    const y = i * 128;
    const mark = icon === 'M'
      ? `<circle cx="57" cy="${y + 62}" r="29" fill="none" stroke="${accent}" stroke-width="5"/><path d="M39 ${y + 70}Q55 ${y + 40} 75 ${y + 53}M47 ${y + 59}l-8-10m22 6 8-11" fill="none" stroke="#f7edcf" stroke-width="5" stroke-linecap="round"/>`
      : `<path d="M55 ${y + 91}C18 ${y + 74} 27 ${y + 42} 61 ${y + 35}C76 ${y + 62} 69 ${y + 82} 55 ${y + 91}ZM58 ${y + 83}C52 ${y + 59} 68 ${y + 46} 88 ${y + 49}C88 ${y + 74} 75 ${y + 88} 58 ${y + 83}Z" fill="${accent}"/><path d="M45 ${y + 79}l22-29m-9 28 21-22" stroke="#31543d" stroke-width="3"/>`;
    return `<g><rect x="4" y="${y + 4}" width="504" height="120" rx="13" fill="${bg}"/><rect x="9" y="${y + 9}" width="494" height="110" rx="10" fill="none" stroke="${accent}" stroke-width="3"/>${mark}<text x="302" y="${y + 66}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${name.length > 6 ? 41 : 48}" font-weight="bold" fill="#fff8e5">${name}</text><text x="303" y="${y + 99}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${accent}">${sub}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f5efde"/>${items}</svg>`, 512, 512);
}

function windowUnit(m, x, z, y, w, h, side, display = 0) {
  const plane = side ? x : z;
  const uBox = (mat, u, yy, offset, uw, hh, dep) => side
    ? box(mat, plane + offset, yy, u, dep, hh, uw)
    : box(mat, u, yy, plane + offset, uw, hh, dep);
  const u = side ? z : x, paneW = w - 0.13, paneH = h - 0.13;
  const frameOffset = side ? 0.14 : 0.165, barOffset = side ? 0.17 : 0.222;
  // Flat, opaque glass stays clear of its projecting timber frame.
  uBox(m.glass, u, y, 0.112, paneW, paneH, 0.025);
  for (const s of [-1, 1]) {
    uBox(m.trim, u + s * (w / 2 - 0.035), y, frameOffset, 0.07, h + 0.09, 0.08);
    uBox(m.trim, u, y + s * (h / 2 - 0.035), frameOffset, w, 0.07, 0.08);
  }
  uBox(m.trim, u, y, barOffset, 0.035, paneH, 0.025);
  uBox(m.trim, u, y - 0.045, barOffset, paneW, 0.035, 0.025);
  uBox(m.trim, u, y - h / 2 - 0.095, side ? 0.11 : 0.135, w + 0.18, 0.08, side ? 0.18 : 0.22);
  // A warm shelf and neatly stacked colour in the room sit immediately behind each pane.
  if (display) {
    uBox(m.wood, u, y - h * 0.20, 0.045, w * 0.58, 0.055, 0.09);
    for (let i = 0; i < 3; i++) {
      const pos = u + (i - 1) * Math.min(0.24, w * 0.2);
      uBox(i === 1 ? m.peach : m.herb, pos, y - h * 0.02, 0.045, 0.12, 0.19, 0.11);
    }
  }
}

function label(mat, x, y, z, w, h, cell, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), v0 = cell / 4;
  p.uvs = p.uvs.map((value, i) => i % 2 ? v0 + value * 0.25 : value);
}

function door(g, m, x, z, back = false) {
  const sign = back ? -1 : 1, leafZ = z - sign * 0.045;
  const width = back ? 0.72 : 0.82, height = back ? 1.53 : 1.63;
  box(m.door, x, 0.16 + height / 2, leafZ, width, height, 0.09);
  const faceZ = z + sign * 0.035;
  for (const s of [-1, 1]) box(m.trim, x + s * (width / 2 + 0.045), 0.98, z + sign * 0.018, 0.09, 1.72, 0.11);
  box(m.trim, x, 1.85, z + sign * 0.018, width + 0.18, 0.09, 0.11);
  for (const s of [-1, 1]) box(m.brass, x + s * 0.24, 0.98, faceZ, 0.022, 1.24, 0.018);
  box(m.brass, x + 0.25, 0.92, z + sign * 0.087, 0.035, 0.17, 0.04);
  // Recessed door panels add depth without washing out the saturated door colour.
  for (const y of [0.56, 1.36]) box(m.doorInset, x - 0.11, y, z + sign * 0.003, 0.36, 0.46, 0.014);
  if (!back) {
    const reveal = Math.max(0, z - g.front - 0.03);
    if (reveal > 0.02) {
      for (const s of [-1, 1]) box(m.wall, x + s * 0.46, 0.97, (g.front + z) / 2, 0.08, 1.62, reveal);
      box(m.trim, x, 1.81, (g.front + z) / 2, 0.91, 0.08, reveal);
    }
    const stepD = Math.min(0.31, Math.max(0.12, g.D / 2 - z + 0.13));
    box(m.stone, x, 0.055, z + 0.015, width + 0.22, 0.11, stepD);
    box(m.trim, x, 0.125, z - 0.045, width + 0.12, 0.05, 0.14);
    box(m.metal, x, 1.99, z - 0.09, 0.21, 0.11, 0.20);
    box(m.light, x, 1.93, z - 0.035, 0.15, 0.035, 0.15);
  } else {
    const stepD = Math.min(0.20, Math.max(0.06, g.D / 2 + z));
    box(m.stone, x, 0.055, z - stepD / 2, width + 0.16, 0.11, stepD);
    box(m.metal, x, 1.83, z + 0.10, 0.17, 0.12, 0.12);
    box(m.light, x, 1.78, z + 0.045, 0.13, 0.035, 0.02);
  }
}

function planter(m, x, z, scale = 1) {
  const r = 0.16 * scale;
  cylinder(m.pot, x, 0.16 * scale, z, r, 0.30 * scale, { seg: 9, res: 8 });
  cylinder(m.brass, x, 0.315 * scale, z, r * 1.12, 0.035 * scale, { seg: 9, res: 8 });
  cylinder(m.soil, x, 0.337 * scale, z, r * 0.88, 0.012 * scale, { seg: 9, res: 8 });
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4, px = x + Math.cos(a) * r * 0.58, pz = z + Math.sin(a) * r * 0.58;
    const leaf = box(i % 2 ? m.herb : m.leaf, px, 0.49 * scale + (i % 2) * 0.045 * scale, pz, 0.15 * scale, 0.11 * scale, 0.12 * scale);
    if (i % 2) {
      transform(leaf, { rotZ: (i - 2) * 14, about: [px, 0.49 * scale, pz] });
    }
  }
}

function acUnit(m, x, y, z) {
  // Wall brackets bear the condenser; circular fan and grille sit on its exposed end.
  for (const dz of [-0.2, 0.2]) box(m.steel, x - 0.02, y - 0.25, z + dz, 0.16, 0.06, 0.07);
  roundedBox(m.steel, x + 0.14, y, z, 0.09, 0.48, 0.64, 0.018, { seg: 1, res: 0.4 });
  cylinder(m.darkMetal, x + 0.188, y, z - 0.08, 0.16, 0.012, { axis: 'x', seg: 10, res: 6 });
  for (let i = -2; i <= 2; i++) box(m.brass, x + 0.194, y + i * 0.045, z - 0.08, 0.008, 0.014, 0.27);
  box(m.steel, x + 0.17, y - 0.29, z, 0.035, 0.56, 0.035);
}

function canopy(g, m, B) {
  const width = B ? g.W - 0.32 : g.W - 0.26;
  const depth = B ? 1.24 : Math.max(0.76, g.D / 2 - g.front + 0.08);
  const front = g.D / 2 - 0.045, back = front - depth;
  const y = B ? 2.215 : 2.015;
  box(m.canopy, 0, y, (front + back) / 2, width, 0.13, depth);
  if (B) {
    for (const s of [-1, 1]) box(m.wood, s * (width / 2 - 0.11), 1.075, front - 0.09, 0.10, 2.15, 0.10);
    // A narrow, solid return canopy wraps the original right-hand shop corner.
    const gap = g.W / 2 - g.right;
    const sideLen = Math.min(1.75, g.bodyDepth * 0.58);
    box(m.canopy, g.right + gap / 2, y, front - 0.23 - sideLen / 2, gap, 0.13, sideLen);
  }
  // Alternating short valance panels are offset from the slab's front face.
  const n = Math.floor(width / 0.48);
  for (let i = 0; i < n; i += 2) {
    const x = -width / 2 + (i + 0.5) * width / n;
    box(m.ivory, x, y - 0.065, front + 0.007, width / n * 0.72, 0.065, 0.014);
  }
  const signZ = front - 0.23, signY = B ? 2.70 : 2.64, signH = 0.72;
  box(m.signBase, 0, signY, signZ, 1.67, signH, 0.10);
  label(m.sign, 0, signY, signZ + 0.056, 1.59, signH - 0.07, g.cell);
  if (B) for (const s of [-1, 1]) box(m.brass, s * 0.57, 2.39, signZ, 0.035, 0.34, 0.035);
}

function frontMenu(m, x, z, cell) {
  // A compact pavement menu, feet and board contained within the inherited footprint.
  box(m.wood, x, 0.48, z, 0.48, 0.60, 0.065);
  for (const s of [-1, 1]) {
    box(m.wood, x + s * 0.17, 0.24, z - 0.045, 0.035, 0.44, 0.045);
    box(m.wood, x + s * 0.17, 0.11, z + 0.02, 0.04, 0.20, 0.24);
  }
  box(m.ivory, x, 0.48, z + 0.039, 0.38, 0.48, 0.012);
  label(m.sign, x, 0.48, z + 0.047, 0.36, 0.44, cell);
}

function streetDetails(g, m, entrance) {
  const sideX = g.W / 2 - 0.42;
  planter(m, -sideX, g.D / 2 - 0.32, 0.82);
  planter(m, sideX, g.D / 2 - 0.32, 0.82);
  const menuX = entrance.x > 0 ? -g.W * 0.34 : g.W * 0.34;
  frontMenu(m, menuX, g.D / 2 - 0.58, g.cell);
  // Door-side opening-hours plaque and a separate street number plate.
  const plaqueX = entrance.x + (entrance.x < 0 ? 0.66 : -0.66);
  box(m.signBase, plaqueX, 1.55, g.front + 0.112, 0.37, 0.22, 0.045);
  box(m.ivory, plaqueX, 1.55, g.front + 0.14, 0.30, 0.15, 0.014);
  box(m.door, plaqueX, 1.55, g.front + 0.15, 0.26, 0.035, 0.008);
  box(m.trim, entrance.x + 0.57, 1.78, g.front + 0.12, 0.27, 0.12, 0.05);
  box(m.ivory, entrance.x + 0.57, 1.78, g.front + 0.15, 0.22, 0.075, 0.012);
  // Compact waste/recycling bins sit against the rear wall, clear of the back door.
  for (let i = 0; i < 2; i++) {
    const x = g.left + 0.38 + i * 0.34, z = g.back + 0.27;
    roundedBox(i ? m.leaf : m.door, x, 0.24, z, 0.27, 0.48, 0.24, 0.018, { seg: 1, res: 0.4 });
    box(m.steel, x, 0.49, z, 0.29, 0.045, 0.26);
    box(m.ivory, x, 0.30, z + 0.123, 0.16, 0.08, 0.009);
  }
}

function roofAndUtilities(g, m, B) {
  if (!B) {
    hipRoof(m, 0, 0, g.W, g.D, 2.63, g.H, g.H - 2.63);
    // The original's small capped chimney stays low against the slate roof.
    const x = -g.W * 0.30, z = -g.D * 0.27;
    const y = 2.63 + (g.H - 2.63) * (1 - Math.max(Math.abs(x) / (g.W / 2), Math.abs(z) / (g.D / 2)));
    box(m.chimney, x, y + 0.13, z, 0.23, 0.26, 0.23);
    box(m.ivory, x, y + 0.275, z, 0.31, 0.05, 0.31);
    return;
  }
  // The large flat terrace, edge parapets and compact full rooftop room preserve B's outline.
  box(m.roofEdge, 0, 4.16, 0, g.W - 0.20, 0.16, g.D - 0.20);
  const parapetY = 4.32;
  for (const s of [-1, 1]) {
    box(m.wall, s * (g.W / 2 - 0.06), parapetY, 0, 0.12, 0.22, g.D);
    box(m.wall, 0, parapetY, s * (g.D / 2 - 0.06), g.W, 0.22, 0.12);
  }
  const rw = Math.min(2.72, g.W * 0.43), rd = Math.min(2.35, g.D * 0.49), rx = -0.12, rz = -0.38;
  box(m.stone, rx, 4.245, rz, rw + 0.12, 0.10, rd + 0.12);
  box(m.wall, rx, 4.555, rz, rw, 0.62, rd);
  const eave = 4.87;
  hipRoof(m, rx, rz, rw + 0.28, rd + 0.28, eave, g.H, g.H - eave);
  // Small roof access door on the rooftop room's front wall.
  const rzFront = rz + rd / 2;
  box(m.door, rx + 0.38, 4.58, rzFront + 0.105, 0.47, 0.48, 0.04);
  box(m.brass, rx + 0.54, 4.57, rzFront + 0.13, 0.025, 0.08, 0.02);
  // Original low, broad service equipment and a modest Korean rooftop water tank.
  const ux = g.W / 2 - 0.68, uz = g.D / 2 - 0.65;
  box(m.steel, ux, 4.38, uz, 0.68, 0.30, 0.54);
  box(m.slateEdge, ux, 4.55, uz, 0.74, 0.05, 0.59);
  for (let i = -2; i <= 2; i++) box(m.ivory, ux + i * 0.105, 4.37, uz + 0.28, 0.045, 0.17, 0.018);
  const tx = -g.W / 2 + 0.62, tz = g.D / 2 - 0.62;
  for (const dx of [-0.16, 0.16]) box(m.steel, tx + dx, 4.30, tz, 0.06, 0.14, 0.42);
  cylinder(m.tank, tx, 4.52, tz, 0.25, 0.38, { seg: 10, res: 0.3 });
  cylinder(m.brass, tx, 4.72, tz, 0.26, 0.035, { seg: 10, res: 0.3 });
  cylinder(m.steel, tx, 4.755, tz, 0.20, 0.035, { seg: 10, res: 0.3 });
}

function serviceDetails(g, m, B, rearX) {
  const top = B ? 4.06 : 2.57;
  for (const x of [g.left + 0.12, g.right - 0.12]) {
    cylinder(m.darkMetal, x, top / 2, g.back - 0.09, 0.032, top, { seg: 8, res: 0.16 });
    for (const y of [0.45, 1.6, top - 0.16]) box(m.brass, x, y, g.back - 0.075, 0.07, 0.032, 0.08);
  }
  acUnit(m, g.right, B ? 2.4 : 1.63, g.cz + 0.2);
  // The rear entrance has a real leaf, frame, handle, lamp and shallow step.
  door(g, m, rearX, g.back - 0.02, true);
}

export async function makeRestaurant(row, cuisine) {
  const B = /-b-v1$/.test(row.short || row.id || '') || /B ·/.test(row.name);
  const vegetarian = cuisine === 'vegetarian', textures = [await signAtlas()], materials = [];
  const mat = (name, color, extra = {}) => { materials.push({ name, color, ...extra }); return materials.length - 1; };
  const wallA = vegetarian ? [0.48, 0.61, 0.30, 1] : rgba([166, 104, 30]);
  const wallB = vegetarian ? [0.40, 0.55, 0.25, 1] : rgba([184, 106, 36]);
  const m = {};
  m.wall = mat('Saturated neighbourhood restaurant render', B ? wallB : wallA);
  m.trim = mat('Warm ivory window and door frames', C.ivory);
  m.stone = mat('Sandstone thresholds and steps', [0.66, 0.55, 0.38, 1]);
  m.roof = mat('Original dark slate roof', C.slate);
  m.roofEdge = mat('Dark folded slate eaves and terrace', C.slateEdge);
  m.canopy = mat(B ? 'Original full-depth terracotta canopy' : 'Original olive green canopy', B ? [0.485, 0.159, 0.089, 1] : [0.283, 0.366, 0.181, 1]);
  m.wood = mat('Oiled timber canopy posts and interior ledges', C.wood);
  m.door = mat('Deep saturated entrance doors', vegetarian ? [0.08, 0.23, 0.15, 1] : [0.12, 0.20, 0.24, 1]);
  m.doorInset = mat('Recessed door panels', vegetarian ? [0.12, 0.30, 0.19, 1] : [0.19, 0.28, 0.30, 1]);
  m.glass = mat('Flat original-colour opaque glazing', C.glass);
  m.signBase = mat('Painted Korean restaurant signboard', vegetarian ? [0.13, 0.27, 0.17, 1] : B ? [0.28, 0.16, 0.12, 1] : [0.15, 0.25, 0.20, 1]);
  m.sign = mat('Korean restaurant signs and menu', [1, 1, 1, 1], { texture: 0 });
  m.brass = mat('Warm brass handles and accents', C.brass);
  m.light = mat('Warm entrance lamps', C.light);
  m.metal = mat('Charcoal wall fixtures', [0.24, 0.26, 0.25, 1]);
  m.darkMetal = mat('Dark condenser fan and downpipes', [0.18, 0.20, 0.20, 1]);
  m.steel = mat('Matte outdoor service equipment', C.steel);
  m.pot = mat('Terracotta planters', rgba(PALETTE.clay));
  m.leaf = mat('Leafy street planters', [0.22, 0.40, 0.18, 1]);
  m.herb = mat('Fresh culinary herbs', vegetarian ? [0.36, 0.62, 0.22, 1] : [0.46, 0.55, 0.20, 1]);
  m.soil = mat('Potting soil', C.soil);
  m.peach = mat('Warm ceramic and menu accents', C.peach);
  m.ivory = mat('Clean cream lettering and highlights', C.ivory);
  m.chimney = mat('Original warm terracotta chimney', [0.57, 0.30, 0.20, 1]);
  m.tank = mat('Muted rooftop water tank', vegetarian ? [0.32, 0.50, 0.39, 1] : [0.38, 0.50, 0.51, 1]);

  const W = row.w, D = row.d, H = row.h, entrance = row.entrance || { x: 0, z: D / 2 - 0.25, nx: 0, nz: 1 };
  if (entrance.nz !== 1 || entrance.nx !== 0) throw new Error('C04 shop entrance must face +z');
  const bodyW = W - (B ? 0.80 : 0.40), bodyDepth = D - (B ? 1.00 : 0.96);
  const left = -bodyW / 2, right = bodyW / 2;
  const back = -D / 2 + 0.14, front = D / 2 - (B ? 1.00 : 0.78), cz = (front + back) / 2;
  const top = B ? 4.05 : 2.63, wallBottom = 0.18, doorHole = { lo: entrance.x - 0.46, hi: entrance.x + 0.46, y0: 0.14, y1: 1.82 };
  const low = [-bodyW * 0.29, bodyW * 0.29].map((x) => ({ x, y: 1.20, w: bodyW * 0.26, h: 1.12 }));
  const upper = B ? [-0.30, 0, 0.30].map((p) => ({ x: p * bodyW, y: 3.36, w: bodyW * 0.19, h: 0.68 })) : [];
  const holesFront = [...low, ...upper].map((w) => ({ lo: w.x - w.w / 2, hi: w.x + w.w / 2, y0: w.y - w.h / 2, y1: w.y + w.h / 2 }));
  holesFront.push(doorHole);
  const sideZ = [cz - bodyDepth * 0.25, cz + bodyDepth * 0.22];
  const holesSide = sideZ.map((z) => ({ lo: z - 0.36, hi: z + 0.36, y0: 0.72, y1: 1.68 }));
  const rearX = -bodyW * 0.29;

  // Slim masonry footing and an interior floor; front, rear and side walls are cut around real openings.
  box(m.stone, 0, 0.10, cz, bodyW + 0.16, 0.20, bodyDepth + 0.16);
  box(m.peach, 0, 0.205, cz, bodyW - 0.22, 0.045, bodyDepth - 0.22);
  cutWall(m.wall, 'z', front, left, right, wallBottom, top, holesFront);
  cutWall(m.wall, 'z', back, left, right, wallBottom, top,
    [{ lo: rearX - 0.40, hi: rearX + 0.40, y0: 0.14, y1: 1.78 }]);
  cutWall(m.wall, 'x', right, back, front, wallBottom, top, holesSide);
  cutWall(m.wall, 'x', left, back, front, wallBottom, top, []);

  for (const o of [...low, ...upper]) windowUnit(m, o.x, front, o.y, o.w, o.h, false, true);
  for (const z of sideZ) windowUnit(m, right, z, 1.19, 0.72, 0.96, true, true);
  canopy({ W, D, front, back, bodyDepth, right }, { ...m, cell: (vegetarian ? 2 : 0) + (B ? 1 : 0) }, B);
  const cell = (vegetarian ? 2 : 0) + (B ? 1 : 0);
  const g = { W, D, H, bodyDepth, left, right, back, front, cz, cell };
  door(g, m, entrance.x, entrance.z);
  serviceDetails(g, m, B, rearX);
  roofAndUtilities(g, m, B);
  streetDetails(g, m, entrance);

  return { materials, textures, bake: { strength: 0.15 } };
}

export default makeRestaurant;
