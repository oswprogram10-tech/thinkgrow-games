// L10 craft workshops: preserve the original open bays, 14 cm posts, gable/barrel roofs,
// offset entrances, side offices and glass-furnace chimneys. All four use the same atlases.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, concreteTexture, brickTexture, drawing } from '../../style.mjs';

const linear = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const rgba = (c) => [...c.map(linear), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const soft = { seg: 1, res: 20 };
const looks = {
  woodA: { wall: 'butter', roof: 'teal', accent: 'teal', office: 'cream' },
  woodB: { wall: 'peach', roof: 'navy', accent: 'navy', office: 'butter' },
  glassA: { wall: 'mint', roof: 'navy', accent: 'teal', office: 'cream' },
  glassB: { wall: 'lilac', roof: 'teal', accent: 'navy', office: 'peach' },
};

function bounds(P) {
  return { min: [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k))) };
}

function face(mat, vertices, n, uv = 1) {
  const P = vertices.flat(), U = vertices.flatMap((p) => Math.abs(n[0]) > 0.9 ? [p[2] / uv, p[1] / uv]
    : Math.abs(n[2]) > 0.9 ? [p[0] / uv, p[1] / uv] : [p[0] / uv, p[2] / uv]);
  const p = { material: mat, positions: P, normals: vertices.flatMap(() => n), uvs: U,
    indices: vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], box: bounds(P) };
  allParts().push(p); return p;
}

function beam(mat, a, b, width = 0.025, depth = width) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d), mid = a.map((v, i) => (v + b[i]) / 2);
  const p = box(mat, 0, 0, 0, width, len, depth);
  transform(p, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, move: mid });
  return p;
}

function image(mat, x, y, z, w, h, facing, rect, size = [256, 256]) {
  const p = decal(mat, x, y, z, w, h, facing);
  if (rect) p.uvs = p.uvs.map((v, i) => (rect[i % 2] + v * rect[2 + i % 2]) / size[i % 2]);
  return p;
}

function sticker(M, cell, x, y, z, w, h, facing = '+z') {
  return image(M.label, x, y, z, w, h, facing, [(cell % 4) * 64, Math.floor(cell / 4) * 64, 64, 64]);
}

async function textures() {
  const p = PALETTE, navy = hex(p.navy), cream = hex(p.ivory), teal = hex(p.teal), brass = hex(p.brass);
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="128" fill="${teal}"/><rect y="128" width="512" height="128" fill="${navy}"/>
    <g fill="none" stroke="${cream}" stroke-width="3"><rect x="5" y="5" width="502" height="118" rx="5"/><rect x="5" y="133" width="502" height="118" rx="5"/></g>
    <g fill="${cream}" font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="294" y="72" font-size="59">목공체험관</text><text x="294" y="108" font-size="18">나무와 함께 만드는 하루</text>
      <text x="294" y="200" font-size="52">유리공예 공방</text><text x="294" y="236" font-size="18">빛을 담는 우리 동네 공방</text></g>
    <g stroke="${cream}" stroke-width="10" stroke-linecap="round"><path d="M36 39L79 88M79 39L36 88"/><path d="M36 167L79 216M79 167L36 216"/></g>
    <g fill="${brass}"><path d="M29 37L43 25L62 46L48 59Z"/><path d="M66 29L89 43L78 60L58 46Z"/>
      <path d="M49 163H68V182L80 215Q58 231 37 215L49 182Z"/></g></svg>`;
  const labels = [['안전제일', '보호구 착용'], ['체험 안내', '예약 운영'], ['영업중', '어서오세요'], ['반납함', '함께 정리해요'],
    ['목공 교실', 'WOOD STUDIO'], ['유리 교실', 'GLASS STUDIO'], ['재활용', '깨끗한 동네'], ['도구함', 'TOOLS'],
    ['12-3', '목공체험관'], ['12-4', '목공체험관'], ['14-2', '유리공예'], ['14-3', '유리공예'],
    ['01', '만들기'], ['02', '다듬기'], ['주의', '뜨거워요'], ['미는문', 'PUSH']];
  const cells = labels.map(([title, sub], i) => {
    const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
    return `<g transform="translate(${x},${y})"><rect width="64" height="64" fill="${cream}"/>
      <rect x="3" y="3" width="58" height="58" rx="3" fill="none" stroke="${teal}" stroke-width="2"/>
      <text x="32" y="29" font-family="WenQuanYi Zen Hei" font-size="${title.length > 4 ? 12 : title.length < 3 ? 27 : 14}" text-anchor="middle" fill="${navy}">${title}</text>
      <text x="32" y="47" font-family="WenQuanYi Zen Hei" font-size="8" text-anchor="middle" fill="${navy}">${sub}</text></g>`;
  }).join('');
  return Promise.all([woodTexture('oak', { size: 256, marks: false }),
    concreteTexture(p.sand, { size: 128, joint: 0, seed: 78 }), drawing(signs, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${cells}</svg>`, 256, 256),
    brickTexture(p.clay, { size: 128, rows: 8, mortar: p.sand })]);
}

function palette(look) {
  const materials = [], M = {};
  const add = (name, data) => { M[name] = materials.length; materials.push({ name, ...data }); };
  for (const [name, c] of Object.entries({ wall: PALETTE[look.wall], inside: PALETTE.ivory, trim: PALETTE.cream,
    office: PALETTE[look.office], roof: PALETTE[look.roof], seam: PALETTE[look.roof].map((v) => v * 0.83),
    accent: PALETTE[look.accent], dark: PALETTE.charcoal, metal: PALETTE.steel, brass: PALETTE.brass,
    light: PALETTE.butter, white: PALETTE.white, leaf: PALETTE.sage, leafDark: PALETTE.teal,
    pot: PALETTE.clay, mint: PALETTE.mint, sky: PALETTE.sky, lilac: PALETTE.lilac,
    peach: PALETTE.peach, butter: PALETTE.butter, walnut: WOODS.walnut.base })) add(name, { color: rgba(c) });
  // Original office glazing is opaque green, not a frame or a streak texture.
  add('glass', { color: [0.3467040658, 0.6239603758, 0.5583403707, 1] });
  for (const [name, texture] of [['wood', 0], ['floor', 1], ['sign', 2], ['label', 3], ['brick', 4]]) add(name, { texture });
  return { materials, M };
}

function gable(M, g) {
  const { cx, cz, rw, rd } = g, xl = cx - rw / 2, xr = cx + rw / 2, zb = cz - rd / 2, zf = cz + rd / 2;
  const slope = (4.13 - 3.33) / (rd / 2), l = Math.hypot(1, slope);
  face(M.roof, [[xl, 3.33, zf], [xr, 3.33, zf], [xr, 4.13, cz], [xl, 4.13, cz]], [0, 1 / l, slope / l]);
  face(M.roof, [[xl, 4.13, cz], [xr, 4.13, cz], [xr, 3.33, zb], [xl, 3.33, zb]], [0, 1 / l, -slope / l]);
  face(M.inside, [[xl, 4.065, cz], [xr, 4.065, cz], [xr, 3.265, zf], [xl, 3.265, zf]], [0, -1 / l, -slope / l]);
  face(M.inside, [[xl, 3.265, zb], [xr, 3.265, zb], [xr, 4.065, cz], [xl, 4.065, cz]], [0, -1 / l, slope / l]);
  for (const [x, side] of [[xl, -1], [xr, 1]]) {
    const v = [[x, 3.23, zb], [x, 3.23, zf], [x, 4.13, cz]];
    face(M.roof, side > 0 ? v.reverse() : v, [side, 0, 0]);
  }
  for (const z of [zb, zf]) box(M.seam, cx, 3.28, z, rw, 0.12, 0.09);
  // The original hexagonal ridge cap fixes the woodworking A height at 4.1983 m.
  const profile = [[0.05, 4.155], [0.025, 4.1117], [-0.025, 4.1117], [-0.05, 4.155], [-0.025, 4.1983], [0.025, 4.1983]];
  for (let i = 0; i < 6; i++) {
    const a = profile[i], b = profile[(i + 1) % 6], dy = b[1] - a[1], dz = b[0] - a[0], n = Math.hypot(dy, dz);
    face(M.seam, [[xl, b[1], cz + b[0]], [xr, b[1], cz + b[0]], [xr, a[1], cz + a[0]], [xl, a[1], cz + a[0]]], [0, dz / n, -dy / n]);
  }
  const angle = Math.atan2(0.8, rd / 2) * 180 / Math.PI;
  for (let x = xl + 0.38; x < xr - 0.2; x += 0.66) for (const side of [-1, 1]) {
    const p = box(M.seam, x, 3.738, cz + side * rd / 4, 0.018, 0.014, Math.hypot(rd / 2, 0.8));
    transform(p, { rotX: side * angle, about: [x, 3.738, cz + side * rd / 4] });
  }
}

function barrel(M, g) {
  const { cx, cz, rw, rd } = g, back = cz - rd / 2, front = cz + rd / 2;
  const at = (a, z, inset = 0) => [cx + (rw / 2 - inset) * Math.cos(a), 3.83 + (0.9 - inset) * Math.sin(a), z];
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
    // Narrow coloured joints partition the surface, so there are no overlapping roof planes.
    for (const [aa, bb, mat] of [[a, a + 0.006, M.seam], [a + 0.006, b, M.roof]]) {
      const mid = (aa + bb) / 2, n = [Math.cos(mid) * 0.9, Math.sin(mid) * rw / 2, 0], len = Math.hypot(...n);
      face(mat, [at(aa, back), at(bb, back), at(bb, front), at(aa, front)], n.map((v) => v / len));
    }
    const mid = (a + b) / 2, n = [-Math.cos(mid) * 0.9, -Math.sin(mid) * rw / 2, 0], len = Math.hypot(...n);
    face(M.inside, [at(b, back, 0.055), at(a, back, 0.055), at(a, front, 0.055), at(b, front, 0.055)], n.map((v) => v / len));
    for (const [z, sign] of [[back, -1], [front, 1]]) {
      const v = [[cx, 3.83, z], at(a, z), at(b, z)];
      face(sign > 0 ? M.trim : M.wall, sign > 0 ? v : v.reverse(), [0, 0, sign]);
    }
  }
}

function window(M, x, y, z, w, h, facing = '+z') {
  // Local axes: width follows u, depth follows the outward normal. Frames project 24 mm.
  const ax = facing === '+x' ? 1 : facing === '-x' ? -1 : 0;
  const az = facing === '+z' ? 1 : facing === '-z' ? -1 : 0;
  const put = (mat, u, v, n, a, b, c) => box(mat, x + (az ? u : n * ax), y + v, z + (az ? n * az : -u * ax), az ? a : c, b, az ? c : a);
  put(M.glass, 0, 0, 0.012, w, h, 0.018);
  for (const u of [-w / 2 - 0.033, w / 2 + 0.033]) put(M.trim, u, 0, 0.022, 0.065, h + 0.13, 0.075);
  for (const v of [-h / 2 - 0.033, h / 2 + 0.033]) put(M.trim, 0, v, 0.022, w, 0.065, 0.075);
  put(M.trim, 0, 0, 0.043, 0.035, h, 0.024);
  put(M.trim, 0, -0.0475, 0.043, w, 0.035, 0.024);
  put(M.trim, 0, -h / 2 - 0.075, 0.04, w + 0.22, 0.07, 0.16);
  // Curtain edges and a little shelf of objects sit in the deep reveal, separated from the pane.
  for (const u of [-w * 0.4, w * 0.4]) put(M.inside, u, 0, 0.027, w * 0.09, h * 0.94, 0.01);
  put(M.wood, 0, -h * 0.36, 0.032, w * 0.88, 0.035, 0.014);
  put(M.peach, -w * 0.25, -h * 0.27, 0.04, w * 0.16, h * 0.15, 0.012);
  put(M.sky, w * 0.26, -h * 0.26, 0.04, w * 0.14, h * 0.17, 0.012);
}

function plant(M, x, z, floor = 0.18, size = 1) {
  cylinder(M.pot, x, floor + 0.13 * size, z, 0.135 * size, 0.26 * size, { seg: 8, res: 1 });
  cylinder(M.trim, x, floor + 0.255 * size, z, 0.145 * size, 0.035 * size, { seg: 8, res: 1 });
  cylinder(M.walnut, x, floor + 0.278 * size, z, 0.113 * size, 0.012 * size, { seg: 8, res: 1 });
  box(M.leafDark, x, floor + 0.44 * size, z, 0.025 * size, 0.35 * size, 0.025 * size);
  for (const [dx, dy, dz, a] of [[-0.08, 0.39, 0, -35], [0.07, 0.46, 0.02, 35], [-0.03, 0.57, -0.01, -10]]) {
    const at = [x + dx * size, floor + dy * size, z + dz * size];
    const edge = [[-0.085, 0, 0], [0, 0.0575, 0], [0.085, 0, 0], [0, -0.0575, 0]];
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const v = [edge[i], edge[(i + 1) % 4], [0, 0, side * 0.0375]].map((p) => p.map((c, k) => at[k] + c * size));
      const p = face(M.leaf, side > 0 ? v.reverse() : v, [0, 0, side]);
      transform(p, { rotZ: a, about: at });
    }
  }
}

function bench(M, x, z) {
  for (const dz of [-0.095, 0.095]) roundedBox(M.wood, x, 0.67, z + dz, 1.03, 0.075, 0.15, 0.018, soft);
  for (const dx of [-0.38, 0.38]) {
    box(M.accent, x + dx, 0.405, z, 0.06, 0.45, 0.29);
    box(M.accent, x + dx, 0.91, z - 0.15, 0.05, 0.52, 0.05);
  }
  box(M.wood, x, 1.02, z - 0.15, 1.03, 0.17, 0.055);
}

function ac(M, wallX, y, z, depth) {
  box(M.trim, wallX + depth / 2, y, z, depth, 0.46, 0.69);
  const front = wallX + depth + 0.004;
  cylinder(M.dark, front, y, z - 0.11, 0.158, 0.008, { axis: 'x', seg: 12, res: 1 });
  for (const dz of [-0.105, 0, 0.105]) box(M.metal, front + 0.006, y, z - 0.11 + dz, 0.009, 0.285, 0.014);
  for (const dy of [-0.1, 0, 0.1]) box(M.metal, front + 0.01, y + dy, z - 0.11, 0.012, 0.014, 0.3);
  for (const dy of [-0.12, -0.04, 0.04, 0.12]) box(M.seam, front + 0.004, y + dy, z + 0.245, 0.007, 0.018, 0.13);
  for (const dz of [-0.23, 0.23]) box(M.metal, wallX + depth / 2, y - 0.265, z + dz, depth + 0.01, 0.05, 0.045);
  box(M.trim, wallX + 0.025, y - 0.59, z + 0.32, 0.04, 0.73, 0.035);
}

function drain(M, x, z, top) {
  cylinder(M.seam, x, (top + 0.2) / 2, z, 0.035, top - 0.2, { seg: 8, res: 10 });
  for (const y of [0.6, 1.65, top - 0.2]) box(M.metal, x - 0.025, y, z, 0.09, 0.035, 0.09);
  box(M.seam, x, 0.22, z + 0.055, 0.07, 0.07, 0.15);
}

function door(M, g, row, expanded, glass) {
  const x = row.entrance.x, z = row.entrance.z, bottom = 0.18, h = expanded ? 1.84 : 1.92, w = expanded ? 0.57 : 0.65;
  const wallZ = expanded ? g.officeFront : g.front + 0.05;
  if (!expanded) box(M.wall, x, 1.53, g.front + 0.03, 1.06, 2.7, 0.18);
  // Full-depth jambs connect the door and canopy to the retained wall/reveal.
  const depth = z - wallZ + 0.04, mid = z - depth / 2;
  for (const dx of [-w / 2 - 0.035, w / 2 + 0.035]) box(M.trim, x + dx, bottom + h / 2, mid, 0.07, h + 0.12, depth);
  box(M.trim, x, bottom + h + 0.04, mid, w + 0.14, 0.08, depth);
  box(M.accent, x, bottom + h / 2, z - 0.025, w, h, 0.05);
  for (const dx of [-w * 0.3, 0, w * 0.3]) box(M.brass, x + dx, bottom + h / 2, z + 0.006, 0.018, h - 0.2, 0.012);
  box(M.metal, x + w * 0.28, 1.1, z + 0.027, 0.025, 0.24, 0.027);
  const maxStep = Math.min(g.cz + g.fd / 2 + 0.2, row.d / 2), sd = Math.max(0.12, maxStep - wallZ);
  box(M.floor, x, 0.045, maxStep - sd / 2, w + 0.35, 0.09, sd);
  box(M.floor, x, 0.125, z - 0.04, w + 0.2, 0.07, 0.15);
  sticker(M, 2, x, 1.56, z + 0.014, 0.22, 0.22);
  const aw = expanded ? 0.91 : 1.05, ad = Math.min(0.25, row.d / 2 - wallZ - 0.035), ay = expanded ? 2.27 : 2.58;
  for (let i = 0; i < 7; i++) {
    const p = box(i % 2 ? M.trim : M.accent, x - aw / 2 + aw * (i + 0.5) / 7, ay, wallZ + ad / 2, aw / 7, 0.035, ad);
    transform(p, { rotX: 10, about: [x, ay, wallZ + ad / 2] });
  }
  box(M.accent, x, ay - 0.05, wallZ + ad - 0.012, aw, 0.09, 0.025);
  box(M.metal, x + 0.49, expanded ? 1.97 : 2.32, wallZ + 0.045, 0.13, 0.055, 0.09);
  box(M.light, x + 0.49, expanded ? 1.9 : 2.25, wallZ + 0.045, 0.09, 0.1, 0.07);
  box(M.accent, x - 0.48, expanded ? 1.6 : 1.97, wallZ + 0.022, 0.23, 0.23, 0.035);
  sticker(M, (glass ? 10 : 8) + (expanded ? 1 : 0), x - 0.48, expanded ? 1.6 : 1.97, wallZ + 0.043, 0.21, 0.21);
}

function office(M, g) {
  const { ox, od, cz } = g;
  box(M.floor, ox, 0.1, cz, 1.55, 0.16, od + 0.15);
  box(M.office, ox, 1.28, cz, 1.4, 2.2, od);
  for (const side of [-1, 1]) for (const z of [cz - od * 0.27, cz + od * 0.27]) window(M, ox + side * 0.705, 1.145, z, 0.6, 0.7, side > 0 ? '+x' : '-x');
  for (const dx of [-0.35, 0.35]) window(M, ox + dx, 1.22, cz - od / 2 - 0.005, 0.266, 0.65, '-z');
  box(M.roof, ox, 2.445, cz, 1.8, 0.13, od + 0.4);
  for (const dx of [-0.9, 0.9]) box(M.trim, ox + dx, 2.52, cz, 0.1, 0.28, od + 0.4);
  for (const dz of [-od / 2 - 0.2, od / 2 + 0.2]) box(M.trim, ox, 2.52, cz + dz, 1.8, 0.28, 0.1);
  cylinder(M.metal, ox + 0.1, 2.79, cz - 0.58, 0.255, 0.56, { seg: 10, res: 2 });
  for (const y of [2.59, 2.91]) cylinder(M.trim, ox + 0.1, y, cz - 0.58, 0.264, 0.035, { seg: 10, res: 2 });
  cylinder(M.seam, ox + 0.1, 3.09, cz - 0.58, 0.29, 0.055, { seg: 10, res: 2 });
  box(M.seam, ox - 0.19, 2.8, cz - 0.58, 0.06, 0.59, 0.06);
  ac(M, ox + 0.7, 2.04, cz + 0.25, 0.17);
}

function shell(M, row, expanded, glass) {
  const g = expanded
    ? { cx: -0.7, cz: -0.045, fw: row.w - 1.7, fd: row.d - 0.39, rw: row.w - 1.4, rd: row.d - 0.09, top: 3.83 }
    : { cx: 0, cz: -0.046, fw: row.w - 0.3, fd: row.d - 0.482, rw: row.w, rd: row.d - 0.182, top: 3.33 };
  g.front = g.cz + g.fd / 2 - 0.07;
  g.back = g.cz - g.fd / 2 + 0.06;
  g.right = g.cx + g.fw / 2;
  g.left = g.cx - g.fw / 2;
  box(M.floor, g.cx, 0.09, g.cz, g.fw, 0.18, g.fd);
  box(M.wall, g.cx, (g.top + 0.18) / 2, g.back, g.fw, g.top - 0.18, 0.15);
  // The open +z face is intentionally only three posts and the original fascia.
  for (const x of [g.left + 0.08, g.right - 0.08]) box(M.wall, x, (g.top + 0.18) / 2, g.cz, 0.16, g.top - 0.18, g.fd);
  // Thin interior finishes have their exposed face clear of the masonry.
  box(M.inside, g.cx, (g.top + 0.18) / 2, g.back + 0.083, g.fw - 0.32, g.top - 0.18, 0.012);
  for (const x of [g.left + 0.166, g.right - 0.166]) box(M.inside, x, (g.top + 0.18) / 2, g.cz, 0.012, g.top - 0.18, g.fd - 0.3);
  for (const x of [g.left, g.cx, g.right]) {
    box(M.trim, x, (g.top + 0.18) / 2, g.front, 0.14, g.top - 0.18, 0.14);
    box(M.accent, x, 0.34, g.front, 0.142, 0.32, 0.142);
  }
  box(M.wall, g.cx, g.top - 0.105, g.front + 0.02, g.fw, 0.45, 0.15);
  for (const x of [g.cx - g.fw / 4, g.cx + g.fw / 4]) {
    for (const dy of [0.155, 0.275, 0.395]) box(M.seam, x, g.top - dy, g.front + 0.1, g.fw / 2 - 0.25, 0.07, 0.07);
    box(M.brass, x, 0.2, g.cz, 0.06, 0.02, g.fd - 0.35);
  }
  if (expanded) {
    barrel(M, g);
    g.ox = row.entrance.x; g.od = g.fd * 0.75; g.officeFront = g.cz + g.od / 2;
    office(M, g);
  } else {
    gable(M, g);
    ac(M, g.right, 2.3, g.back + 0.76, 0.125);
  }
  door(M, g, row, expanded, glass);
  drain(M, g.right + (expanded ? 0.02 : 0.073), g.back + 0.3, g.top - 0.05);
  // Name stays on the original central signboard above the two open bays.
  const sy = expanded ? 3.855 : 3.355, sz = row.d / 2 - 0.055, sw = 2.9, sh = 0.725;
  box(M.accent, g.cx, sy, sz - 0.025, sw, sh, 0.14);
  for (const dy of [-sh / 2 + 0.018, sh / 2 - 0.018]) box(M.brass, g.cx, sy + dy, row.d / 2 - 0.014, sw, 0.036, 0.028);
  for (const dx of [-sw / 2 + 0.018, sw / 2 - 0.018]) box(M.brass, g.cx + dx, sy, row.d / 2 - 0.014, 0.036, sh, 0.028);
  for (const dx of [-0.9, 0.9]) box(M.metal, g.cx + dx, sy - 0.08, g.front + 0.12, 0.045, 0.34, 0.25);
  image(M.sign, g.cx, sy, row.d / 2 - 0.003, sw - 0.055, sh - 0.055, '+z', [0, glass ? 128 : 0, 512, 128], [512, 256]);
  // Back windows add readable habitation without altering any original opening.
  for (const x of [g.cx - g.fw * 0.24, g.cx + g.fw * 0.24]) window(M, x, 1.92, g.back - 0.081, 0.98, 0.86, '-z');
  // Side windows remain inside the existing overhang; the B office sits below the high window.
  window(M, g.right + 0.004, expanded ? 3.03 : 1.88, g.cz + 0.18, 1.02, expanded ? 0.66 : 0.88, '+x');
  window(M, g.left - 0.004, 1.94, g.cz - 0.2, 1.02, 0.88, '-x');
  box(M.accent, g.cx, 2.75, g.back - 0.091, 0.52, 0.36, 0.025);
  sticker(M, glass ? 5 : 4, g.cx, 2.75, g.back - 0.108, 0.48, 0.32, '-z');
  if (glass) {
    g.chimneyX = g.cx - g.fw * 0.3; g.chimneyZ = g.cz - g.fd * 0.2;
    box(M.brick, g.chimneyX, 4.375, g.chimneyZ, 0.25, 0.75, 0.3, { uv: 0.55 });
    box(M.trim, g.chimneyX, 4.79, g.chimneyZ, 0.36, 0.08, 0.4);
  } else if (!expanded) {
    const vz = g.cz - g.rd * 0.32, base = 3.58;
    cylinder(M.metal, g.cx + g.fw * 0.3, base + 0.14, vz, 0.11, 0.36, { seg: 8, res: 2 });
    cylinder(M.seam, g.cx + g.fw * 0.3, base + 0.34, vz, 0.16, 0.06, { seg: 8, res: 2 });
  }
  return g;
}

function workbench(M, x, z, w = 1.65) {
  roundedBox(M.wood, x, 1.04, z, w, 0.11, 0.78, 0.025, soft);
  for (const dx of [-w / 2 + 0.13, w / 2 - 0.13]) for (const dz of [-0.27, 0.27]) box(M.accent, x + dx, 0.585, z + dz, 0.075, 0.81, 0.075);
  box(M.wood, x, 0.4, z, w - 0.12, 0.055, 0.62);
  box(M.wood, x, 0.89, z + 0.35, w - 0.12, 0.18, 0.04);
  for (const dx of [-0.35, 0.35]) box(M.brass, x + dx, 0.89, z + 0.379, 0.12, 0.018, 0.035);
}

function crate(M, x, z, h = 0.36, w = 0.4) {
  box(M.walnut, x, 0.18 + h / 2, z, w - 0.04, h, 0.32);
  for (const dy of [0.04, h - 0.04]) for (const dz of [-0.17, 0.17]) box(M.wood, x, 0.18 + dy, z + dz, w, 0.06, 0.035);
  for (const dx of [-w / 2 + 0.025, w / 2 - 0.025]) box(M.wood, x + dx, 0.18 + h / 2, z + 0.181, 0.05, h, 0.025);
}

function pegboard(M, x, z, w = 1.9) {
  box(M.wood, x, 2.02, z, w, 1.03, 0.065);
  box(M.trim, x, 2.02, z + 0.039, w - 0.1, 0.92, 0.012);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) box(M.walnut, x - w * 0.4 + i * w * 0.16, 1.73 + j * 0.28, z + 0.048, 0.018, 0.018, 0.005);
  for (let i = 0; i < 5; i++) {
    const tx = x - 0.68 + i * 0.34;
    box(M.brass, tx, 1.96, z + 0.07, 0.04, 0.37, 0.035);
    if (i % 2) box(M.metal, tx, 2.15, z + 0.072, 0.2, 0.06, 0.055);
    else box(M.metal, tx, 2.18, z + 0.07, 0.08, 0.17, 0.04);
  }
  box(M.wood, x, 1.45, z + 0.12, w + 0.05, 0.065, 0.26);
}

function shelf(M, x, z, w = 1.55) {
  for (const dx of [-w / 2, w / 2]) box(M.accent, x + dx, 1.28, z, 0.06, 2.2, 0.36);
  for (const y of [0.3, 0.92, 1.54, 2.15]) box(M.wood, x, y, z, w, 0.06, 0.4);
}

function vessel(M, x, y, z, r, h, mat) {
  // Small faceted art-glass silhouette: body, narrow neck and lip, no overlapping panes.
  const profile = [[r * 0.65, 0], [r, h * 0.2], [r * 0.4, h * 0.78], [r * 0.4, h]];
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, b = (i + 1) * Math.PI / 3, [ra, ya] = profile[j], [rb, yb] = profile[j + 1];
    const n = [Math.cos((a + b) / 2), (ra - rb) / (yb - ya), Math.sin((a + b) / 2)], len = Math.hypot(...n);
    face(mat, [[x + ra * Math.cos(a), y + ya, z + ra * Math.sin(a)], [x + rb * Math.cos(a), y + yb, z + rb * Math.sin(a)],
      [x + rb * Math.cos(b), y + yb, z + rb * Math.sin(b)], [x + ra * Math.cos(b), y + ya, z + ra * Math.sin(b)]], n.map((v) => v / len));
  }
  cylinder(M.brass, x, y + h + 0.008, z, r * 0.44, 0.016, { seg: 6, res: 2 });
}

function woodworking(M, g, expanded) {
  const z = g.cz + 0.53, left = g.cx - g.fw * 0.235, right = g.cx + g.fw * 0.235;
  workbench(M, left, z); workbench(M, right, z - 0.15);
  pegboard(M, g.cx + 0.58, g.back + 0.16, expanded ? 2.3 : 1.9);
  shelf(M, g.left + 1.16, g.back + 0.36, 1.3);
  for (const [i, y] of [0.35, 0.97, 1.59].entries()) for (let j = 0; j < 3; j++) {
    box(i % 2 ? M.butter : M.peach, g.left + 0.75 + j * 0.36, y + 0.16, g.back + 0.34, 0.28, 0.26, 0.27);
  }
  // A vice, a held workpiece, pencil and hand plane on the left bench.
  box(M.metal, left - 0.52, 1.12, z + 0.2, 0.25, 0.18, 0.2);
  box(M.seam, left - 0.52, 1.04, z + 0.42, 0.3, 0.16, 0.07);
  cylinder(M.brass, left - 0.52, 0.98, z + 0.48, 0.019, 0.33, { axis: 'x', seg: 6, res: 2 });
  box(M.wood, left - 0.16, 1.14, z + 0.05, 0.66, 0.09, 0.22);
  box(M.walnut, left + 0.43, 1.15, z - 0.07, 0.25, 0.09, 0.13);
  box(M.brass, left + 0.43, 1.22, z - 0.07, 0.05, 0.06, 0.09);
  box(M.brass, left + 0.21, 1.102, z + 0.28, 0.43, 0.015, 0.02);
  // Guarded bench saw: pedestal, separate grey table, blade and visible safety hood.
  box(M.mint, right, 1.28, z - 0.15, 0.8, 0.35, 0.55);
  box(M.metal, right, 1.485, z - 0.15, 0.95, 0.06, 0.63);
  cylinder(M.metal, right + 0.07, 1.49, z - 0.15, 0.16, 0.025, { axis: 'x', seg: 12, res: 2 });
  box(M.butter, right + 0.07, 1.655, z - 0.15, 0.105, 0.08, 0.31);
  box(M.seam, right - 0.28, 1.54, z - 0.15, 0.035, 0.08, 0.63);
  sticker(M, 0, right, 1.3, z + 0.129, 0.22, 0.18);
  // Preserve the original pair of little rear-floor blocks as labelled offcut bins.
  for (const [i, x] of [g.cx - g.fw * 0.34, g.cx - g.fw * 0.34 + 0.24].entries()) {
    box(M.wood, x, 0.18 + (i ? 0.355 : 0.32) / 2, g.back + 0.24, 0.16, i ? 0.355 : 0.32, 0.2);
    box(M.walnut, x, i ? 0.54 : 0.505, g.back + 0.24, 0.13, 0.018, 0.17);
  }
  for (let i = 0; i < 4; i++) {
    const x = g.left + 0.35 + i * 0.16, y = 0.95 + i * 0.08;
    const p = box(M.wood, x, y, g.cz - 0.55, 0.11, (y - 0.18) * 2, 0.045);
    transform(p, { rotX: -8, about: [x, 0.18, g.cz - 0.55] });
  }
  crate(M, right + 0.28, g.front - 0.71, 0.38, 0.48);
}

function glassworks(M, g, expanded) {
  const fx = g.chimneyX, fz = g.chimneyZ + 0.58;
  box(M.brick, fx, 0.88, fz, 1.05, 1.4, 0.95, { uv: 1.2 });
  roundedBox(M.pot, fx, 1.64, fz, 1.14, 0.16, 1.04, 0.025, soft);
  roundedBox(M.dark, fx, 0.96, fz + 0.49, 0.78, 0.81, 0.04, 0.1, soft);
  roundedBox(M.light, fx, 0.99, fz + 0.516, 0.57, 0.55, 0.018, 0.09, soft);
  box(M.pot, fx, 0.715, fz + 0.54, 0.67, 0.09, 0.04);
  box(M.metal, fx, 0.6, fz + 0.64, 1.2, 0.055, 0.3);
  cylinder(M.metal, fx, 2.195, fz, 0.105, 0.95, { seg: 8, res: 10 });
  beam(M.metal, [fx, 2.65, fz], [fx, 3.25, g.chimneyZ], 0.21, 0.21);
  cylinder(M.metal, fx, 3.575, g.chimneyZ, 0.105, 0.69, { seg: 8, res: 10 });
  box(M.metal, fx, 3.93, g.chimneyZ, 0.25, 0.13, 0.3);
  box(M.accent, fx + 0.66, 1.1, fz + 0.15, 0.23, 0.38, 0.2);
  box(M.light, fx + 0.66, 1.19, fz + 0.256, 0.14, 0.09, 0.015);
  sticker(M, 14, fx, 1.45, fz + 0.481, 0.25, 0.2);
  const wx = g.cx + g.fw * 0.23, wz = g.cz + 0.6;
  workbench(M, wx, wz, 1.8);
  for (let i = 0; i < 3; i++) beam(M.metal, [wx - 0.6, 1.125, wz - 0.24 + i * 0.17], [wx + 0.62, 1.125, wz - 0.24 + i * 0.17], 0.018);
  vessel(M, wx + 0.6, 1.11, wz + 0.18, 0.12, 0.34, M.sky);
  vessel(M, wx - 0.35, 1.11, wz + 0.19, 0.1, 0.26, M.mint);
  const sx = g.cx + g.fw * 0.23, sz = g.back + 0.38;
  shelf(M, sx, sz, expanded ? 1.95 : 1.7);
  const colors = [M.sky, M.peach, M.mint, M.lilac];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) vessel(M, sx - 0.63 + col * 0.42, 0.33 + row * 0.62, sz, 0.09 + (col % 2) * 0.02, 0.28 + (col % 2) * 0.1, colors[(row + col) % 4]);
  box(M.accent, g.cx - 0.1, 2.03, g.back + 0.12, 0.82, 0.7, 0.055);
  sticker(M, 5, g.cx - 0.1, 2.03, g.back + 0.152, 0.73, 0.61);
  crate(M, wx + 0.26, g.front - 0.78, 0.34, 0.48);
  vessel(M, wx + 0.26, 0.55, g.front - 0.78, 0.13, 0.35, M.peach);
}

function finishing(M, g, expanded, glass) {
  const front = g.front - 0.3;
  plant(M, g.left + (expanded ? 0.4 : 1.24), front, 0.18, 0.85);
  plant(M, g.right - 0.27, front - 0.04, 0.18, 0.8);
  bench(M, g.right - 0.77, g.front - 0.43);
  const bx = g.cx + 0.25, bz = g.front - 0.28;
  roundedBox(M.accent, bx, 0.46, bz, 0.29, 0.56, 0.3, 0.025, soft);
  box(M.trim, bx, 0.765, bz, 0.32, 0.065, 0.33);
  sticker(M, 6, bx, 0.51, bz + 0.154, 0.23, 0.22);
  // Hanging LED battens have rods that terminate at the actual roof underside.
  for (const x of [g.cx - g.fw * 0.23, g.cx + g.fw * 0.23]) {
    const y = g.top - 0.35, z = g.cz + 0.35;
    box(M.metal, x, y, z, 1.03, 0.065, 0.13);
    box(M.light, x, y - 0.038, z, 0.95, 0.015, 0.09);
    for (const dx of [-0.37, 0.37]) {
      const roofY = expanded ? 3.83 + 0.845 * Math.sqrt(1 - ((x + dx - g.cx) / (g.rw / 2 - 0.055)) ** 2)
        : 4.065 - Math.abs(z - g.cz) * 0.8 / (g.rd / 2);
      box(M.metal, x + dx, (roofY + y + 0.03) / 2, z, 0.018, roofY - y - 0.03, 0.018);
    }
  }
  for (const [i, x] of [g.cx - g.fw / 4, g.cx + g.fw / 4].entries()) {
    box(M.accent, x, g.top - 0.63, g.front + 0.025, 0.28, 0.2, 0.05);
    sticker(M, 12 + i, x, g.top - 0.63, g.front + 0.054, 0.25, 0.18);
  }
  // Small freestanding information board is inside the existing slab and leaves both bays open.
  const x = g.cx - 0.34, z = g.front - 0.3;
  for (const dx of [-0.21, 0.21]) box(M.wood, x + dx, 0.66, z, 0.045, 0.96, 0.045);
  box(M.accent, x, 0.92, z + 0.026, 0.47, 0.58, 0.055);
  sticker(M, 1, x, 0.92, z + 0.058, 0.41, 0.52);
}

export async function makeWorkshop(row, kind) {
  const expanded = /-b-v1$/.test(row.short || row.id || ''), glass = kind === 'glass';
  const look = looks[kind + (expanded ? 'B' : 'A')], { materials, M } = palette(look);
  const g = shell(M, row, expanded, glass);
  if (glass) glassworks(M, g, expanded); else woodworking(M, g, expanded);
  finishing(M, g, expanded, glass);
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
