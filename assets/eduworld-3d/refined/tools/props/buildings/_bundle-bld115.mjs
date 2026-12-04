// C03 neighbourhood restaurants: retain the compact hip-roof A form and the
// taller B terrace with its rooftop gable; customise a soup shop and a noodle shop.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, brickTexture, roofTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const hex = (c) => `rgb(${c.map((v) => Math.round(v)).join(',')})`;
const lin = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const rgba = (c, k = 1) => [...c.map((v) => lin(v / 255) * k), 1];
const font = 'Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif';
const soft = { seg: 1, res: 12 };
const tube = { seg: 8, res: 12 };
const round = (m, x, y, z, w, h, d, r = 0.018) => roundedBox(m, x, y, z, w, h, d, r, soft);
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 12 });
const text = (x, y, size, color, value, extra = '') => `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${hex(color)}" text-anchor="middle" ${extra}>${value}</text>`;

function cell(material, x, y, z, w, h, facing, rect, size = [512, 256]) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect, [tw, th] = size;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function face(x, z, facing = '+z') {
  const angle = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing];
  const place = (p) => transform(p, { rotY: angle, move: [x, 0, z] });
  return {
    box: (m, u, y, n, w, h, d) => place(box(m, u, y, n, w, h, d)),
    round: (m, u, y, n, w, h, d, r) => place(round(m, u, y, n, w, h, d, r)),
    cyl: (m, u, y, n, r, h, axis = 'z', seg = 8) => place(cyl(m, u, y, n, r, h, axis, seg)),
    label: (m, u, y, n, w, h, rect, size) => place(cell(m, u, y, n, w, h, '+z', rect, size)),
  };
}

function quad(material, points) {
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n); n = n.map((v) => v / length);
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  // Wide roof repeats keep the tile pattern calm at the building's street-view scale.
  const uvs = points.flatMap((p) => [p[0] / 3.8, (p[2] + p[1] * 0.7) / 3.8]);
  allParts().push({ material, positions: points.flat(), normals: points.flatMap(() => n), uvs,
    indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], box: { min, max } });
}

function hipRoof(M, row) {
  const x = row.w / 2 - 0.05, z = row.d / 2 - 0.05, center = 0, eave = 2.63, top = 3.33;
  quad(M.roof, [[-x, eave, center + z], [x, eave, center + z], [x / 2, top, center], [-x / 2, top, center]]);
  quad(M.roof, [[x, eave, center - z], [-x, eave, center - z], [-x / 2, top, center], [x / 2, top, center]]);
  quad(M.roof, [[-x, eave, center - z], [-x, eave, center + z], [-x / 2, top, center]]);
  quad(M.roof, [[x, eave, center + z], [x, eave, center - z], [x / 2, top, center]]);
  // The eave trim reaches the measured catalogue footprint exactly.
  for (const s of [-1, 1]) {
    box(M.roofEdge, 0, eave, s * (row.d / 2 - 0.05), row.w, 0.12, 0.10);
    box(M.roofEdge, s * (row.w / 2 - 0.05), eave, 0, 0.10, 0.12, row.d);
  }
  box(M.roofEdge, 0, top + 0.015, 0, x, 0.03, 0.065);
}

function rooftopGable(M, x, z, w, d, height) {
  const left = x - w / 2, right = x + w / 2, front = z + d / 2, back = z - d / 2;
  quad(M.roof, [[left, 4.95, front], [right, 4.95, front], [right, 5.65, z], [left, 5.65, z]]);
  quad(M.roof, [[right, 4.95, back], [left, 4.95, back], [left, 5.65, z], [right, 5.65, z]]);
  for (const [xx, sign] of [[left, -1], [right, 1]]) {
    const pts = [[xx, 4.95, back], [xx, 4.95, front], [xx, 5.65, z]];
    quad(M.roofEdge, sign === -1 ? pts : pts.reverse());
    box(M.roofEdge, xx - sign * 0.012, 4.90, z, 0.024, 0.10, d);
  }
  for (const zz of [back, front]) box(M.roofEdge, x, 4.90, zz, w, 0.12, 0.09);
  const cap = cyl(M.roofEdge, x, 5.675, z, (height - 5.675) / Math.sin(Math.PI / 3), w, 'x', 6);
  transform(cap, { rotX: 30, about: [x, 5.675, z] });
}

const FAMILIES = {
  soup: {
    names: ['설렁탕집', '설렁탕집'], sub: ['오래 끓인 진한 국물', '뜨끈한 한 그릇 · 2층 식당'],
    walls: [P.cream, P.butter], doors: [mix(P.teal, P.charcoal, 0.2), P.navy],
    canopies: [P.sage, P.clay], signs: [mix(P.teal, P.charcoal, 0.20), mix(P.clay, P.charcoal, 0.18)],
    menu: [['진한 설렁탕', '도가니탕 · 수육', '깍두기 직접 담가요'], ['설렁탕 10,000', '수육 한 접시', '포장 됩니다']],
    dishes: ['국밥', '수육'], number: ['12-4', '12-5'], color: P.butter,
  },
  noodle: {
    names: ['냉면집', '냉면집'], sub: ['시원한 육수 · 직접 뽑는 면', '물냉면 · 비빔냉면 · 왕만두'],
    walls: [mix(P.sky, P.cream, 0.48), P.peach], doors: [P.navy, mix(P.teal, P.charcoal, 0.18)],
    canopies: [P.teal, mix(P.clay, P.blush, 0.16)], signs: [P.navy, mix(P.clay, P.charcoal, 0.10)],
    menu: [['물냉면 · 비빔냉면', '시원한 육수 · 직접 뽑는 면', '만두도 있어요'], ['물냉면 9,000', '비빔냉면 9,000', '왕만두 한 접시']],
    dishes: ['물냉면', '왕만두'], number: ['12-6', '12-7'], color: P.sky,
  },
};

let textureCache;
async function bundleTextures() {
  if (textureCache) return textureCache;
  const signs = [], menus = [];
  for (let familyIndex = 0; familyIndex < 2; familyIndex++) {
    const family = FAMILIES[familyIndex ? 'noodle' : 'soup'];
    for (let variant = 0; variant < 2; variant++) {
      const i = familyIndex * 2 + variant, x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
      const bg = family.signs[variant], name = family.names[variant], sub = family.sub[variant];
      signs.push(`<g transform="translate(${x},${y})"><rect width="256" height="64" fill="${hex(bg)}"/><rect x="4" y="4" width="248" height="56" rx="4" fill="none" stroke="${hex(P.brass)}" stroke-width="3"/><circle cx="30" cy="31" r="19" fill="${hex(P.ivory)}"/><path d="M17 29 Q30 43 43 29 M20 25 Q24 18 28 25 M32 25 Q36 18 40 25" fill="none" stroke="${hex(bg)}" stroke-width="4"/><text x="155" y="32" text-anchor="middle" font-family="${font}" font-weight="700" font-size="31" fill="${hex(P.ivory)}">${name}</text><text x="155" y="51" text-anchor="middle" font-family="${font}" font-size="11" fill="${hex(P.butter)}">${sub}</text></g>`);
      const mx = i * 128, lines = family.menu[variant];
      menus.push(`<g transform="translate(${mx},128)"><rect width="128" height="128" fill="${hex(bg)}"/><rect x="5" y="5" width="118" height="118" rx="4" fill="none" stroke="${hex(P.brass)}" stroke-width="3"/>${lines.map((line, k) => `<text x="64" y="${31 + k * 31}" text-anchor="middle" font-family="${font}" font-size="${k ? 12 : 16}" fill="${hex(k ? P.ivory : P.butter)}">${line}</text>`).join('')}</g>`);
    }
  }
  const badges = [
    ['영업중', '어서 오세요', P.teal], ['12-4', '설렁탕집', P.navy], ['12-5', '2층 식당', P.clay], ['주방', '직원 출입문', P.teal],
    ['11:00', '21:00', P.cream], ['포장', '됩니다', P.navy], ['온국물', '매일 끓여요', P.clay], ['수육', '국내산', P.butter],
    ['냉면', '시원한 육수', P.navy], ['12-6', '냉면집', P.sky], ['12-7', '왕만두', P.clay], ['물', '저수조', P.teal],
    ['면', '직접 뽑아요', P.teal], ['만두', '손으로 빚어요', P.butter], ['감사합니다', '또 오세요', P.clay], ['분리수거', '깨끗한 동네', P.sage],
  ];
  const labels = badges.map(([a, b, bg], i) => {
    const x = i % 4 * 64, y = Math.floor(i / 4) * 64, dark = [4, 7, 9, 13].includes(i);
    return `<g transform="translate(${x},${y})"><rect width="64" height="64" fill="${hex(bg)}"/><rect x="3" y="3" width="58" height="58" rx="4" fill="none" stroke="${hex(dark ? P.brass : P.ivory)}" stroke-width="2"/><text x="32" y="28" text-anchor="middle" font-family="${font}" font-size="${a.length > 3 ? 11 : 16}" font-weight="700" fill="${hex(dark ? P.charcoal : P.ivory)}">${a}</text><text x="32" y="47" text-anchor="middle" font-family="${font}" font-size="9" fill="${hex(dark ? P.charcoal : P.ivory)}">${b}</text></g>`;
  }).join('');
  textureCache = [
    await roofTexture(mix(P.navy, P.teal, 0.17), { rows: 6, size: 256, seed: 115 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 115 }),
    await brickTexture(P.clay, { size: 128, rows: 8, mortar: P.sand, seed: 115 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs.join('')}${menus.join('')}</svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels}</svg>`, 256, 256),
  ];
  return textureCache;
}

function palette(family, expanded) {
  const mats = [], M = {}, f = FAMILIES[family], variant = expanded ? 1 : 0;
  const color = (key, value, strength = 1) => { M[key] = mats.push({ name: key, color: rgba(value, strength) }) - 1; };
  const tex = (key, texture) => { M[key] = mats.push({ name: key, texture }) - 1; };
  color('wall', f.walls[variant]); color('trim', P.ivory);
  color('stone', P.sand); color('door', f.doors[variant]); color('canopy', f.canopies[variant]);
  color('awningStripe', variant ? P.butter : P.ivory); color('roofEdge', mix(P.navy, P.charcoal, 0.17), 0.96);
  color('metal', mix(P.warmGrey, P.charcoal, 0.18)); color('dark', P.charcoal);
  color('brass', P.brass); color('pot', family === 'soup' ? P.clay : P.sky);
  color('leaf', P.sage); color('leafLight', P.mint); color('flower', variant ? P.blush : P.butter);
  color('soil', mix(P.charcoal, P.sand, 0.15)); color('lamp', P.butter, 1.12);
  color('brickAccent', mix(P.clay, f.walls[variant], 0.28)); color('goodsWarm', family === 'soup' ? P.clay : P.butter);
  color('goodsGreen', P.sage); color('goodsWhite', P.ivory);
  color('tank', family === 'soup' ? P.sky : P.teal);
  // The original panes are opaque, flat jade: keep the exact clean colour.
  M.glass = mats.push({ name: 'original clean opaque jade glass', color: [0.3467040658, 0.6239603758, 0.5583403707, 1] }) - 1;
  tex('roof', 0); tex('wood', 1); tex('brick', 2); tex('sign', 3); tex('label', 4);
  return { M, mats };
}

const badge = (F, M, i, u, y, n, w, h) => F.label(M.label, u, y, n, w, h, [i % 4 * 64, Math.floor(i / 4) * 64, 64, 64], [256, 256]);

function windowAt(F, M, u, y, w, h, index = 0, food = false) {
  const t = 0.065;
  F.box(M.glass, u, y, 0.025, w - 2 * t, h - 2 * t, 0.018);
  for (const s of [-1, 1]) F.box(M.trim, u + s * (w - t) / 2, y, 0.075, t, h, 0.075);
  for (const s of [-1, 1]) F.box(M.trim, u, y + s * (h - t) / 2, 0.075, w, t, 0.075);
  F.box(M.trim, u, y, 0.072, 0.035, h - 2 * t, 0.025);
  F.box(M.trim, u, y - 0.06, 0.072, w - 2 * t, 0.032, 0.025);
  F.box(M.stone, u, y - h / 2 - 0.095, 0.09, w + 0.18, 0.075, 0.16);
  // Little bowls, jars and a shelf sit just in front of the opaque pane, reading as shop stock.
  if (food) {
    F.box(M.wood, u, y - h / 2 + 0.20, 0.095, w - 0.18, 0.035, 0.065);
    for (const s of [-1, 1]) {
      F.cyl(M.goodsWhite, u + s * w * 0.23, y - h / 2 + 0.29, 0.11, 0.075, 0.035, 'y', 10);
      F.cyl(index ? M.goodsWarm : M.goodsGreen, u + s * w * 0.23, y - h / 2 + 0.315, 0.11, 0.045, 0.018, 'y', 10);
    }
    F.box(index ? M.goodsWarm : M.goodsGreen, u, y - h / 2 + 0.32, 0.105, 0.13, 0.19, 0.10);
  }
}

function entrance(M, row, coreFront, expanded, family, signIndex) {
  const { x, z } = row.entrance, F = face(x, z), depth = z - coreFront, f = FAMILIES[family];
  // Short porch reveals meet the inset shop wall and frame the catalog entrance.
  for (const s of [-1, 1]) box(M.wall, x + s * 0.565, 1.04, z - depth / 2, 0.13, 1.82, depth + 0.025);
  box(M.trim, x, 1.94, z - depth / 2, 1.28, 0.09, depth + 0.08);
  box(M.stone, x, 0.085, z - (depth + 0.13) / 2, 0.98, 0.17, Math.max(0.12, depth - 0.14));
  box(M.stone, x, 0.055, z + 0.055, 1.12, 0.11, 0.25);
  box(M.stone, x, 0.14, z - 0.015, 0.98, 0.08, 0.22);
  const front = face(x, z);
  front.box(M.trim, 0, 1.04, 0.045, 0.94, 2.04, 0.09);
  front.box(M.door, 0, 1.01, 0.095, 0.78, 1.88, 0.045);
  front.box(M.wood, 0, 0.48, 0.122, 0.57, 0.33, 0.012);
  front.box(M.glass, 0, 1.48, 0.125, 0.56, 0.76, 0.012);
  front.box(M.trim, 0, 1.48, 0.14, 0.025, 0.77, 0.014);
  front.box(M.brass, 0.28, 1.02, 0.14, 0.022, 0.27, 0.026);
  front.box(M.brass, 0, 0.32, 0.135, 0.68, 0.035, 0.018);
  front.box(M.stone, 0, 0.065, 0.055, 1.1, 0.13, 0.18);
  badge(front, M, 0, -0.17, 1.77, 0.15, 0.33, 0.18);
  badge(front, M, family === 'soup' ? (expanded ? 2 : 1) : (expanded ? 10 : 9), -0.55, 1.57, 0.055, 0.22, 0.18);
  // Wall-mounted door light and compact house number plate.
  front.box(M.dark, 0.62, 1.78, 0.04, 0.12, 0.24, 0.05);
  front.round(M.lamp, 0.62, 1.78, 0.085, 0.09, 0.17, 0.05, 0.012);
  badge(front, M, family === 'soup' ? (expanded ? 2 : 1) : (expanded ? 10 : 9), -0.66, 2.02, 0.055, 0.27, 0.15);

  // The original broad canopy remains the street-front landmark; B wraps it around the right side.
  const canopyY = expanded ? 2.215 : 2.015, canopyDepth = expanded ? 1.35 : 0.90;
  const canopyZ = expanded ? coreFront + 0.65 : coreFront + 0.43;
  box(M.canopy, expanded ? -0.1375 : 0, canopyY, canopyZ, row.w - (expanded ? 0.775 : 0.5) + (expanded ? 0.45 : 0.20), 0.13, canopyDepth);
  if (expanded) {
    const right = -0.1375 + (row.w - 0.775) / 2;
    box(M.canopy, right + 0.20, canopyY, -0.5375, 0.65, 0.13, row.d - 1.325);
    for (const sx of [-1, 1]) box(M.wood, -0.1375 + sx * ((row.w - 0.775) / 2 + 0.125), 1.075, canopyZ + 0.575, 0.10, 2.15, 0.10);
  }
  for (let i = -3; i <= 3; i++) box(M.awningStripe, (expanded ? -0.1375 : 0) + i * row.w / 7.5, canopyY + 0.068, canopyZ, 0.075, 0.006, canopyDepth - 0.035);
  // The sign is backed against the wall and attached to the canopy with short metal hangers.
  const signY = expanded ? 2.705 : 2.91;
  const signZ = expanded ? coreFront + 0.395 : row.d / 2 - 0.03;
  if (expanded) {
    for (const s of [-1, 1]) {
      box(M.metal, s * 0.66, signY, coreFront + 0.205, 0.045, 0.30, 0.30);
      box(M.dark, s * 0.66, signY + 0.31, signZ, 0.10, 0.045, 0.10);
      box(M.lamp, s * 0.66, signY + 0.28, signZ + 0.04, 0.07, 0.018, 0.06);
    }
  } else {
    // Short hanger posts meet the canopy top and the sign's lower frame at the front eave.
    for (const s of [-1, 1]) box(M.metal, s * 0.66, (canopyY + 0.065 + signY - 0.34) / 2, signZ - 0.06, 0.04, signY - 0.34 - canopyY - 0.065, 0.08);
  }
  round(M.door, 0, signY, signZ, 1.82, 0.68, expanded ? 0.09 : 0.05, 0.02);
  cell(M.sign, 0, signY, signZ + (expanded ? 0.052 : 0.028), 1.74, 0.60, '+z', [signIndex % 2 * 256, Math.floor(signIndex / 2) * 64, 256, 64]);

  // Menu A-board, a Korean earthenware crock, and a low bench keep the frontage lived in.
  const itemZ = Math.min(coreFront + (expanded ? 1.02 : 0.54), row.d / 2 - 0.43);
  const menuX = -row.w * 0.41;
  for (const s of [-1, 1]) box(M.wood, menuX + s * 0.19, 0.43, itemZ, 0.035, 0.82, 0.075);
  box(M.wood, menuX, 0.47, itemZ + 0.04, 0.46, 0.66, 0.05);
  cell(M.sign, menuX, 0.47, itemZ + 0.068, 0.40, 0.60, '+z', [signIndex * 128, 128, 128, 128]);
  const crockX = row.entrance.x - row.w * 0.33;
  box(M.stone, crockX, 0.06, itemZ + 0.10, 0.60, 0.12, 0.58);
  cyl(M.pot, crockX, 0.40, itemZ + 0.10, 0.29, 0.56, 'y', 10);
  for (const y of [0.22, 0.57]) cyl(M.brass, crockX, y, itemZ + 0.10, 0.294, 0.028, 'y', 10);
  cyl(M.dark, crockX, 0.69, itemZ + 0.10, 0.27, 0.025, 'y', 10);
  const benchX = row.w * 0.28;
  for (const s of [-1, 1]) {
    box(M.dark, benchX + s * 0.42, 0.22, itemZ - 0.04, 0.055, 0.44, 0.28);
    box(M.dark, benchX + s * 0.42, 0.59, itemZ - 0.16, 0.04, 0.34, 0.04);
  }
  for (let i = 0; i < 3; i++) round(M.wood, benchX, 0.44, itemZ - 0.13 + i * 0.09, 1.05, 0.055, 0.08, 0.008);
  for (const y of [0.59, 0.71]) round(M.wood, benchX, y, itemZ - 0.16, 1.05, 0.085, 0.04, 0.008);
  // Pair of small pots with rounded leaf clusters; all feet meet the ground.
  for (const [px, k] of [[-row.w * 0.44, 0.82], [row.w * 0.44, 0.82]]) {
    const pz = Math.min(coreFront + (expanded ? 0.96 : 0.48), row.d / 2 - 0.29), ph = 0.24 * k;
    cyl(M.pot, px, ph / 2, pz, 0.14 * k, ph, 'y', 8);
    cyl(M.pot, px, ph - 0.012, pz, 0.155 * k, 0.04, 'y', 8);
    cyl(M.soil, px, ph + 0.012, pz, 0.11 * k, 0.012, 'y', 8);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, lx = px + Math.cos(a) * 0.065, lz = pz + Math.sin(a) * 0.065;
      round(i % 2 ? M.leaf : M.leafLight, lx, ph + 0.20, lz, 0.11, 0.20, 0.075, 0.03);
      if (i < 2) round(M.flower, lx, ph + 0.31, lz, 0.06, 0.06, 0.055, 0.02);
    }
  }
  // Small steel bicycle stand outside the seating side, clear of the door and footprint.
  const rackX = row.w * 0.43, rackZ = Math.min(coreFront + 0.34, row.d / 2 - 0.20);
  for (const s of [-1, 1]) {
    cyl(M.metal, rackX + s * 0.20, 0.16, rackZ, 0.018, 0.32, 'y', 8);
    cyl(M.metal, rackX + s * 0.20, 0.16, rackZ + 0.10, 0.018, 0.32, 'z', 8);
  }
  cyl(M.metal, rackX, 0.30, rackZ + 0.10, 0.018, 0.44, 'x', 8);
  return { canopyY, canopyZ, canopyDepth, signY, signZ, itemZ, frontF: face(0, coreFront) };
}

function backDoor(M, x, back) {
  const F = face(x, back, '-z');
  F.box(M.trim, 0, 1.00, 0.035, 0.86, 1.82, 0.08);
  F.box(M.door, 0, 0.95, 0.09, 0.68, 1.68, 0.05);
  F.box(M.glass, 0, 1.46, 0.125, 0.48, 0.50, 0.012);
  F.box(M.trim, 0, 1.46, 0.14, 0.025, 0.51, 0.014);
  F.box(M.brass, 0.23, 0.96, 0.145, 0.025, 0.21, 0.025);
  badge(F, M, 3, 0, 1.82, 0.15, 0.28, 0.16);
  F.box(M.stone, 0, 0.055, 0.12, 0.96, 0.11, 0.23);
  F.box(M.dark, 0.62, 1.56, 0.05, 0.10, 0.20, 0.04);
  F.round(M.lamp, 0.62, 1.56, 0.09, 0.07, 0.13, 0.04, 0.01);
}

function airConditioner(M, x, y, back) {
  const F = face(x, back, '-z');
  for (const s of [-1, 1]) {
    F.box(M.metal, s * 0.27, y - 0.27, 0.07, 0.045, 0.07, 0.16);
    F.box(M.metal, s * 0.27, y - 0.18, 0.03, 0.045, 0.20, 0.04);
  }
  F.round(M.trim, 0, y, 0.09, 0.80, 0.46, 0.17, 0.025);
  F.cyl(M.dark, -0.16, y, 0.182, 0.16, 0.016, 'z', 12);
  F.cyl(M.metal, -0.16, y, 0.194, 0.055, 0.012, 'z', 10);
  for (let i = -2; i <= 2; i++) F.box(M.metal, -0.16 + i * 0.05, y, 0.207, 0.010, 0.27, 0.012);
  for (let i = 0; i < 4; i++) F.box(M.dark, 0.25, y - 0.10 + i * 0.06, 0.18, 0.15, 0.012, 0.016);
}

function drainpipes(M, cx, cz, w, d, height) {
  const points = [[cx - w / 2 - 0.03, cz - d / 2 + 0.08], [cx + w / 2 + 0.03, cz + d / 2 - 0.08]];
  for (const [x, z] of points) {
    cyl(M.roofEdge, x, (height + 0.10) / 2, z, 0.03, height - 0.10, 'y', 8);
    for (const y of [0.45, height * 0.55, height - 0.28]) box(M.metal, x, y, z, 0.08, 0.035, 0.08);
    cyl(M.roofEdge, x, 0.08, z, 0.03, 0.10, 'z', 8);
  }
}

function rooftopTank(M, cx, cz, w, d) {
  const x = cx + w * 0.29, z = cz - d * 0.23;
  for (const s of [-1, 1]) box(M.metal, x + s * 0.17, 4.325, z, 0.055, 0.13, 0.32);
  cyl(M.tank, x, 4.65, z, 0.29, 0.53, 'y', 12);
  for (const y of [4.42, 4.65, 4.88]) cyl(M.metal, x, y, z, 0.297, 0.025, 'y', 12);
  cyl(M.tank, x, 4.935, z, 0.105, 0.045, 'y', 8);
  cyl(M.metal, x + 0.40, 4.56, z, 0.035, 0.60, 'y', 8);
  box(M.metal, x + 0.29, 4.81, z, 0.24, 0.045, 0.045);
  badge(face(x, z + 0.298), M, 11, 0, 4.65, 0.005, 0.19, 0.16);
}

export async function makeRestaurant(row, family) {
  const expanded = /-b-v1$/.test(row.short), signIndex = (family === 'soup' ? 0 : 2) + (expanded ? 1 : 0);
  const { M, mats } = palette(family, expanded), textures = await bundleTextures();
  // Measured original wall positions: inset shop front, small A hipped roof, B terrace and rooftop gable.
  const w = row.w - (expanded ? 0.775 : 0.5), d = row.d - (expanded ? 1.575 : 1.15);
  const cx = expanded ? -0.1375 : 0, cz = expanded ? -0.5375 : -0.325;
  const front = cz + d / 2, back = cz - d / 2, left = cx - w / 2, right = cx + w / 2;
  const top = expanded ? 4.13 : 2.63;
  const shopWallWidth = w, shopWallDepth = d;

  // Thin stone threshold under the walls (no surrounding paved plate).
  box(M.stone, cx, 0.10, cz, shopWallWidth + 0.15, 0.16, shopWallDepth + 0.15);
  box(M.wall, cx, (top + 0.18) / 2, cz, shopWallWidth, top - 0.18, shopWallDepth, { uv: 2, res: 0.8 });
  for (const s of [-1, 1]) {
    box(M.brick, cx, 0.325, cz + s * (d / 2 + 0.008), w, 0.29, 0.016, { uv: 1.9 });
    box(M.brick, cx + s * (w / 2 + 0.008), 0.325, cz, 0.016, 0.29, d, { uv: 1.9 });
    box(M.trim, cx, 0.49, cz + s * (d / 2 + 0.017), w + 0.015, 0.045, 0.025);
    box(M.trim, cx + s * (w / 2 + 0.017), 0.49, cz, 0.025, 0.045, d);
  }

  if (expanded) {
    // Flat upper terrace with low parapet; the original small gabled room remains the high landmark.
    box(M.roofEdge, cx, 4.195, cz, w + 0.4, 0.13, d + 0.4);
    for (const s of [-1, 1]) {
      box(M.wall, cx + s * (w / 2 + 0.2), 4.27, cz, 0.10, 0.28, d + 0.4);
      box(M.wall, cx, 4.27, cz + s * (d / 2 + 0.2), w + 0.4, 0.28, 0.10);
      box(M.trim, cx + s * (w / 2 + 0.2), 4.415, cz, 0.10, 0.03, d + 0.4);
      box(M.trim, cx, 4.415, cz + s * (d / 2 + 0.2), w + 0.4, 0.03, 0.10);
    }
    const sx = cx - w * 0.25, sz = cz - d * 0.20, sw = w * 0.36, sd = d * 0.55;
    box(M.stone, sx, 4.22, sz, sw + 0.15, 0.16, sd + 0.15);
    box(M.wall, sx, 4.625, sz, sw, 0.65, sd);
    rooftopGable(M, sx, sz, sw + 0.4, sd + 0.4, row.h);
    const hatch = face(sx, sz + sd / 2);
    hatch.box(M.door, 0.20, 4.605, 0.012, 0.42, 0.55, 0.024);
    for (let i = 0; i < 3; i++) hatch.box(M.metal, 0.20, 4.48 + i * 0.10, 0.032, 0.30, 0.025, 0.025);
    rooftopTank(M, cx, cz, w, d);
  } else {
    hipRoof(M, row);
    const chimneyX = cx - w * 0.30, chimneyZ = cz - d * 0.20;
    box(M.brickAccent, chimneyX, 3.315, chimneyZ, 0.25, 0.27, 0.30);
    box(M.trim, chimneyX, row.h - 0.04, chimneyZ, 0.40, 0.08, 0.40);
    box(M.dark, chimneyX, 3.45, chimneyZ + 0.152, 0.17, 0.035, 0.008);
  }

  const frontF = face(cx, front);
  const leftWindow = -w * 0.31, rightWindow = w * 0.30;
  windowAt(frontF, M, leftWindow, 1.23, expanded ? 1.16 : 1.26, 1.22, 0, true);
  windowAt(frontF, M, rightWindow, 1.23, expanded ? 1.16 : 1.26, 1.22, 1, true);
  if (expanded) for (const u of [-w * 0.31, 0, w * 0.30]) windowAt(frontF, M, u, 3.53, w * 0.20 + 0.12, 0.74, 0, false);
  windowAt(face(right, cz + d * 0.22, '+x'), M, 0, 1.20, 0.82, 1.00, 0, false);
  windowAt(face(right, cz - d * 0.27, '+x'), M, 0, 1.20, 0.82, 1.00, 1, false);
  windowAt(face(left, cz + d * 0.08, '-x'), M, 0, 1.20, 0.82, 1.00, 0, false);

  const street = entrance(M, row, front, expanded, family, signIndex);
  backDoor(M, cx - w * 0.29, back);
  // Side awnings and window boxes are attached to their frames, not floating away from the wall.
  for (const [i, z] of [cz - d * 0.27, cz + d * 0.22].entries()) {
    const side = face(right, z, '+x');
    side.box(M.canopy, 0, 1.88, 0.08, 1.02, 0.08, 0.16);
    for (let s = -2; s <= 2; s++) side.box(M.awningStripe, s * 0.17, 1.925, 0.08, 0.055, 0.008, 0.14);
    if (i === 0) {
      side.box(M.metal, 0, 0.89, 0.13, 0.72, 0.12, 0.15);
      for (let j = 0; j < 3; j++) round(j === 1 ? M.flower : M.leaf, -0.22 + j * 0.22, 1.00, 0.17, 0.15, 0.15, 0.10, 0.03);
    }
  }
  // Original back elevations stay serviceable: real door, outdoor AC, drainpipes and vent.
  airConditioner(M, cx + w * 0.22, expanded ? 2.70 : 1.90, back);
  drainpipes(M, cx, cz, w, d, top - 0.02);
  if (!expanded) {
    cyl(M.metal, cx + w * 0.22, 2.91, cz - d * 0.18, 0.045, 0.34, 'y', 8);
    box(M.metal, cx + w * 0.22, 3.08, cz - d * 0.18, 0.14, 0.035, 0.14);
  }
  // These tiny service notes sit a few centimetres forward of the opaque glazing.
  badge(frontF, M, family === 'soup' ? 6 : 8, w * 0.43, 1.82, 0.14, 0.24, 0.22);
  if (expanded) badge(frontF, M, family === 'soup' ? 5 : 12, 0, 2.95, 0.14, 0.26, 0.24);

  // A small rear-facing utility label on the wall and discreet exit lamps.
  const rear = face(cx + w * 0.39, back, '-z');
  rear.round(M.door, 0, 0.25, 0.12, 0.29, 0.50, 0.20, 0.018);
  rear.box(M.dark, 0, 0.51, 0.12, 0.31, 0.035, 0.22);
  badge(rear, M, 3, 0, 0.30, 0.226, 0.18, 0.18);

  // Explicit extents coincide with the catalogue box: roof eaves for A, terrace and canopy for B.
  return { materials: mats, textures, bake: { strength: 0.15 } };
}
