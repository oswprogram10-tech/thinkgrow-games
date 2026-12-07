// Railway signal offices and control towers. Dimensions and roof profiles follow
// the four originals; the catalog entrance is independent of the overall bounds.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture, brickTexture } from '../../style.mjs';

const C = (name) => [...PALETTE[name].map((v) => v / 255), 1];
const ROOF = [0.122, 0.178, 0.202, 1];
const GLASS = [0.347, 0.624, 0.558, 1];
const M = {
  wall: 0, trim: 1, stone: 2, roof: 3, accent: 4, glass: 5, clear: 6,
  metal: 7, steel: 8, light: 9, leaf: 10, pot: 11, soil: 12,
  wood: 13, brick: 14, sign: 15, screen: 16, warm: 17,
};
const hex = (name) => '#' + PALETTE[name].map((v) => v.toString(16).padStart(2, '0')).join('');
const soft = (mat, x, y, z, w, h, d, r = 0.018) =>
  roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10 });

async function finish(tower, expanded) {
  const names = ['철도 신호취급소', '철도 신호취급소', '철도 운전관제센터', '철도 운전관제센터'];
  const sub = ['SIGNAL OFFICE  ·  06-A', 'SIGNAL OFFICE  ·  06-B', 'RAIL CONTROL  ·  07-A', 'RAIL CONTROL  ·  07-B'];
  const rows = names.map((name, i) => {
    const y = i * 112;
    return `<rect x="0" y="${y}" width="512" height="112" fill="${hex(i % 2 ? 'navy' : 'teal')}"/>
      <rect x="6" y="${y + 7}" width="500" height="98" rx="5" fill="none" stroke="${hex('ivory')}" stroke-width="3"/>
      <path d="M20 ${y + 31}h42v30H20z M41 ${y + 61}v10 M29 ${y + 73}h24" fill="none" stroke="${hex('ivory')}" stroke-width="4"/>
      <text x="286" y="${y + 53}" font-family="WenQuanYi Zen Hei" font-size="42" textLength="410" lengthAdjust="spacingAndGlyphs" text-anchor="middle" fill="${hex('ivory')}">${name}</text>
      <text x="286" y="${y + 85}" font-family="sans-serif" font-size="16" letter-spacing="2" text-anchor="middle" fill="${hex('ivory')}">${sub[i]}</text>`;
  }).join('');
  const small = ['06-A', '06-B', '07-A', '07-B', '관계자 전용', '비상 출입구', '신호 점검', '철도 안전'];
  const tiles = small.map((s, i) => `<rect x="${i * 64}" y="448" width="64" height="64" fill="${hex(i < 4 ? 'navy' : 'ivory')}"/>
    <text x="${i * 64 + 32}" y="486" font-family="WenQuanYi Zen Hei" font-size="${i < 4 ? 20 : 11}" text-anchor="middle" fill="${hex(i < 4 ? 'ivory' : 'navy')}">${s}</text>`).join('');
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${rows}${tiles}</svg>`, 512, 512);
  const diagram = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" fill="${hex('navy')}"/>
    <path d="M12 36H244 M12 84H244 M46 36l48 48 M146 36l48 48" fill="none" stroke="${hex('mint')}" stroke-width="5"/>
    <path d="M12 48H244 M12 96H244" fill="none" stroke="${hex('steel')}" stroke-width="2"/>
    <g fill="${hex('butter')}"><circle cx="42" cy="36" r="5"/><circle cx="143" cy="84" r="5"/><circle cx="222" cy="36" r="5"/></g>
    <g fill="${hex('ivory')}" font-family="sans-serif" font-size="9"><text x="12" y="18">SEOUL · SIGNAL / CONTROL</text><text x="18" y="119">01</text><text x="106" y="119">02</text><text x="214" y="119">03</text></g>
    </svg>`, 256, 128);
  return {
    materials: [
      { name: 'Smooth painted masonry', color: C(expanded ? (tower ? 'sky' : 'peach') : 'butter') },
      { name: 'Ivory frames and copings', color: C('ivory') },
      { name: 'Stone thresholds', color: C('sand') },
      { name: 'Original dark standing seam roof', color: ROOF },
      { name: 'Railway painted joinery', color: C(expanded ? 'navy' : 'teal').map((v, i) => i === 3 ? v : v * (expanded ? 0.75 : 0.45)) },
      { name: 'Original opaque green control room glass', color: GLASS },
      { name: 'New flat tinted window panes', color: [...GLASS.slice(0, 3), 0.54], alpha: 'blend' },
      { name: 'Dark powder coated brackets', color: C('charcoal') },
      { name: 'Nonmetallic grey fittings', color: C('warmGrey') },
      { name: 'Warm door lights', color: C('butter') },
      { name: 'Evergreen foliage', color: C('sage') },
      { name: 'Terracotta planters', color: C('clay') },
      { name: 'Potting soil', color: C('charcoal') },
      { name: 'Oak bench slats', texture: 2 },
      { name: 'Masonry plinth', texture: 3 },
      { name: 'Shared Korean railway sign atlas', texture: 0 },
      { name: 'Shared railway route displays', texture: 1 },
      { name: 'Brass handles', color: C('brass') },
    ],
    textures: [atlas, diagram,
      await woodTexture('oak', { size: 128, marks: false }),
      await brickTexture(PALETTE.sand, { size: 128, rows: 8, mortar: PALETTE.cream, seed: 86 })],
    bake: { strength: 0.15 },
  };
}

// Draw in a local front-facing coordinate frame, then attach to a real wall.
function mount(face, x, z, draw) {
  const first = allParts().length;
  draw();
  const rotY = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[face];
  for (const p of allParts().slice(first)) transform(p, { rotY, move: [x, 0, z] });
}

function atlas(u, y, z, w, h, tile, small = false) {
  const p = decal(M.sign, u, y, z, w, h, '+z');
  const x0 = small ? tile / 8 : 0, x1 = small ? (tile + 1) / 8 : 1;
  const y0 = small ? 448 / 512 : tile * 112 / 512;
  const y1 = small ? 1 : (tile + 1) * 112 / 512;
  p.uvs = [x0, y1, x1, y1, x1, y0, x0, y0];
}

function sign(u, y, z, w, h, tile) {
  soft(M.trim, u, y, z + 0.035, w + 0.08, h + 0.07, 0.07, 0.016);
  atlas(u, y, z + 0.074, w, h, tile);
}

// Split only actual openings out of a wall. There is no wall behind a pane.
function wall(w, bottom, top, thickness, openings = []) {
  const edges = [...new Set([-w / 2, w / 2, ...openings.flatMap((o) => [o.x - o.w / 2, o.x + o.w / 2])])].sort((a, b) => a - b);
  for (let i = 0; i < edges.length - 1; i++) {
    const l = Math.max(-w / 2, edges[i]), r = Math.min(w / 2, edges[i + 1]);
    if (r - l < 0.0001) continue;
    const x = (l + r) / 2;
    const gaps = openings.filter((o) => x > o.x - o.w / 2 && x < o.x + o.w / 2).sort((a, b) => a.y - b.y);
    let lo = bottom;
    for (const gap of [...gaps, { y: top, h: 0 }]) {
      if (gap.y > lo) box(M.wall, x, (lo + gap.y) / 2, -thickness / 2, r - l, gap.y - lo, thickness);
      lo = Math.max(lo, gap.y + gap.h);
    }
  }
}

function window(u, y, w, h, z = 0, transparent = true) {
  const t = 0.06;
  box(transparent ? M.clear : M.glass, u, y, z + 0.018, w - t, h - t, 0.025);
  for (const sx of [-1, 1]) box(M.trim, u + sx * (w - t) / 2, y, z + 0.025, t, h, 0.07);
  for (const sy of [-1, 1]) box(M.trim, u, y + sy * (h - t) / 2, z + 0.025, w - 2 * t, t, 0.07);
  box(M.trim, u, y, z + 0.065, 0.045, h - 2 * t, 0.045);
  box(M.stone, u, y - h / 2 - 0.025, z + 0.075, w + 0.12, 0.05, 0.17);
}

function desk(u, y, z, w = 0.8, floor = 0.22) {
  box(M.wood, u, y, z, w, 0.06, 0.43);
  const legH = y - 0.03 - floor;
  for (const sx of [-1, 1]) box(M.steel, u + sx * (w / 2 - 0.06), floor + legH / 2, z, 0.05, legH, 0.32);
  box(M.metal, u, y + 0.13, z - 0.04, 0.06, 0.22, 0.07);
  box(M.metal, u, y + 0.3, z - 0.04, 0.5, 0.32, 0.045);
  decal(M.screen, u, y + 0.3, z - 0.013, 0.46, 0.28, '+z');
  box(M.trim, u + 0.21, y + 0.05, z + 0.12, 0.22, 0.025, 0.1);
  for (let i = 0; i < 3; i++) box([M.accent, M.warm, M.pot][i], u - w / 2 + 0.065 + i * 0.045, y + 0.115, z + 0.02, 0.035, 0.17, 0.15);
}

function door(u = 0, z = 0, back = false) {
  const w = back ? 0.76 : 0.88, h = 1.52;
  for (const sx of [-1, 1]) box(M.trim, u + sx * (w / 2 - 0.04), 0.94, z - 0.07, 0.08, h, 0.14);
  box(M.trim, u, 1.66, z - 0.07, w - 0.16, 0.08, 0.14);
  box(M.accent, u, 0.88, z - 0.015, w - 0.16, 1.4, 0.06);
  box(M.glass, u, 1.12, z + 0.021, w - 0.31, 0.65, 0.012);
  for (const sx of [-1, 1]) box(M.warm, u + sx * (w / 2 - 0.2), 0.88, z + 0.032, 0.018, 1.2, 0.012);
  box(M.warm, u + w * 0.24, 0.91, z + 0.062, 0.025, 0.19, 0.045);
  box(M.stone, u, 0.04, z + (back ? 0.025 : 0.04), w + 0.02, 0.08, back ? 0.26 : 0.28);
  if (!back) box(M.stone, u, 0.1, z + 0.16, 0.9, 0.08, 0.28);
}

function entry(row, tile, tower) {
  const e = row.entrance;
  mount('+z', e.x, e.z, () => {
    door();
    sign(0, tower ? 2.175 : 2.125, -0.14, tower ? 1.82 : (tile === 1 ? 1.95 : 1.7), 0.6, tile);
    box(M.accent, 0, 1.735, -0.035, 1.01, 0.06, 0.23);
    for (let i = 0; i < 5; i++) box(M.trim, -0.4 + i * 0.2, 1.77, -0.035, 0.085, 0.008, 0.23);
    for (const sx of [-1, 1]) box(M.metal, sx * 0.4, 1.68, -0.105, 0.035, 0.11, 0.07);
    box(M.metal, -0.62, 1.48, -0.105, 0.13, 0.23, 0.09);
    soft(M.light, -0.62, 1.48, -0.045, 0.1, 0.15, 0.055, 0.013);
    box(M.accent, 0.67, 1.5, -0.1175, 0.28, 0.18, 0.045);
    atlas(0.67, 1.5, -0.09, 0.25, 0.135, tile, true);
    box(M.steel, 0.67, 0.95, -0.1025, 0.22, 0.3, 0.075);
    box(M.metal, 0.67, 1.02, -0.058, 0.16, 0.018, 0.012);
  });
}

function planter(x, z, taller = false) {
  cylinder(M.pot, x, 0.15, z, 0.16, 0.3, { seg: 8, res: 1 });
  cylinder(M.pot, x, 0.29, z, 0.18, 0.055, { seg: 8, res: 1 });
  cylinder(M.soil, x, 0.321, z, 0.147, 0.012, { seg: 8, res: 1 });
  const h = taller ? 0.56 : 0.33;
  box(M.wood, x, 0.32 + h / 2, z, 0.025, h, 0.025);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    const p = box(M.leaf, x + Math.sin(a) * 0.065, 0.45 + h * 0.35 + i * 0.035, z + Math.cos(a) * 0.065, 0.18, 0.09, 0.13);
    transform(p, { rotY: i * 137, rotZ: i % 2 ? 24 : -24, about: [x, p.box.min[1] + 0.045, z] });
  }
}

function bench(x, z, length = 1.05, face = '+z') {
  mount(face, x, z, () => {
    for (const sx of [-1, 1]) {
      box(M.metal, sx * (length / 2 - 0.12), 0.22, 0, 0.045, 0.44, 0.25);
      box(M.metal, sx * (length / 2 - 0.12), 0.56, -0.12, 0.045, 0.3, 0.045);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, 0.45, -0.1 + i * 0.1, length, 0.05, 0.085);
    for (let i = 0; i < 2; i++) box(M.wood, 0, 0.59 + i * 0.11, -0.13, length, 0.085, 0.045);
  });
}

function bin(x, z, expanded) {
  soft(M.accent, x, 0.3, z, 0.3, 0.6, 0.3, 0.022);
  box(M.trim, x, 0.62, z, 0.33, 0.045, 0.33);
  box(M.metal, x, 0.53, z + 0.154, 0.18, 0.07, 0.012);
  box(expanded ? M.trim : M.light, x, 0.33, z + 0.154, 0.12, 0.12, 0.012);
}

function windowBox(u, z, expanded) {
  box(M.accent, u, 0.79, z + 0.08, 0.98, 0.16, 0.17);
  box(M.soil, u, 0.874, z + 0.08, 0.88, 0.008, 0.12);
  for (const s of [-1, 1]) box(M.metal, u + s * 0.34, 0.7, z + 0.045, 0.035, 0.09, 0.09);
  for (let i = 0; i < 5; i++) {
    box(M.leaf, u - 0.36 + i * 0.18, 0.9, z + 0.08, 0.16, 0.065, 0.13);
    if (i % 2 === 0) box(expanded ? M.pot : M.light, u - 0.36 + i * 0.18, 0.946, z + 0.09, 0.065, 0.035, 0.065);
  }
}

function clock(y) {
  cylinder(M.warm, 0, y, 0.035, 0.225, 0.07, { axis: 'z', seg: 12, res: 1 });
  cylinder(M.trim, 0, y, 0.077, 0.197, 0.022, { axis: 'z', seg: 12, res: 1 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, x = Math.sin(a) * 0.169, yy = y + Math.cos(a) * 0.169;
    const p = box(M.accent, x, yy, 0.093, 0.012, 0.028, 0.008);
    transform(p, { rotZ: -i * 30, about: [x, yy, 0.093] });
  }
  box(M.metal, 0, y + 0.055, 0.099, 0.017, 0.12, 0.012);
  box(M.metal, 0.043, y, 0.099, 0.1, 0.019, 0.012);
  cylinder(M.warm, 0, y, 0.099, 0.025, 0.028, { axis: 'z', seg: 8, res: 1 });
}

function ac(u, y, z = 0, w = 0.68, h = 0.4, depth = 0.18) {
  for (const sx of [-1, 1]) box(M.steel, u + sx * (w / 2 - 0.09), y - h / 2 - 0.025, z + depth / 2, 0.045, 0.05, depth);
  soft(M.trim, u, y, z + depth / 2, w, h, depth, 0.018);
  for (let i = 0; i < 4; i++) box(M.roof, u - 0.08, y - h * 0.3 + i * h * 0.2, z + depth + 0.006, w * 0.61, 0.024, 0.012);
  box(M.steel, u + w * 0.32, y, z + depth + 0.007, w * 0.13, h * 0.7, 0.014);
}

function pipe(x, z, top) {
  cylinder(M.accent, x, (top + 0.2) / 2, z, 0.035, top - 0.2, { seg: 8, res: 10 });
  for (const y of [0.55, top - 0.3]) box(M.steel, x, y, z, 0.09, 0.04, 0.12);
}

// A real four-sided hip, with the original half-width ridge and shallow rise.
function hip(cx, eave, cz, w, d, rise) {
  const v = [[cx - w / 2, eave, cz + d / 2], [cx + w / 2, eave, cz + d / 2],
    [cx + w / 2, eave, cz - d / 2], [cx - w / 2, eave, cz - d / 2],
    [cx - w / 4, eave + rise, cz], [cx + w / 4, eave + rise, cz]];
  const triangles = [[0, 1, 5], [0, 5, 4], [1, 2, 5], [2, 3, 4], [2, 4, 5], [3, 0, 4]];
  const p = { material: M.roof, positions: [], normals: [], uvs: [], indices: [],
    box: { min: [cx - w / 2, eave, cz - d / 2], max: [cx + w / 2, eave + rise, cz + d / 2] } };
  for (const tri of triangles) {
    const [a, b, c] = tri.map((i) => v[i]), ab = b.map((x, i) => x - a[i]), ac = c.map((x, i) => x - a[i]);
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const len = Math.hypot(...n); n = n.map((x) => x / len);
    for (const at of [a, b, c]) { p.indices.push(p.positions.length / 3); p.positions.push(...at); p.normals.push(...n); p.uvs.push(at[0], at[2]); }
  }
  allParts().push(p);
  for (const side of [-1, 1]) {
    box(M.roof, cx, eave, cz + side * d / 2, w, 0.12, 0.1);
    box(M.roof, cx + side * w / 2, eave, cz, 0.1, 0.12, d);
  }
}

function parapet(cx, y, cz, w, d) {
  box(M.roof, cx, y + 0.065, cz, w, 0.13, d);
  for (const s of [-1, 1]) {
    box(M.wall, cx + s * w / 2, y + 0.14, cz, 0.1, 0.28, d);
    box(M.wall, cx, y + 0.14, cz + s * d / 2, w, 0.28, 0.1);
    box(M.trim, cx + s * w / 2, y + 0.282, cz, 0.1, 0.025, d);
    box(M.trim, cx, y + 0.282, cz + s * d / 2, w, 0.025, 0.1);
  }
}

export async function makeSignal(row) {
  const expanded = row.short.includes('-b-'), cx = row.entrance.x, cz = -0.095;
  const w = expanded ? row.w + 2 * cx - 0.5 : row.w - 0.5;
  const d = 2 * (row.entrance.z - 0.045), top = row.h - 0.57;
  const front = cz + d / 2, back = cz - d / 2;
  box(M.brick, cx, 0.09, cz, w + 0.15, 0.18, d + 0.15);
  const holes = [{ x: 0, w: 0.88, y: 0.18, h: 1.52 },
    { x: -w * 0.3, w: 1.18, y: 0.91, h: 1.08 }, { x: w * 0.3, w: 1.18, y: 0.91, h: 1.08 }];
  mount('+z', cx, front, () => {
    wall(w, 0.18, top, 0.16, holes);
    for (const sx of [-1, 1]) { window(sx * w * 0.3, 1.45, 1.18, 1.08); desk(sx * w * 0.3, 0.95, -0.28, 0.9); }
  });
  mount('-z', cx, back, () => {
    wall(w, 0.18, top, 0.16, [{ x: -0.6, w: 0.76, y: 0.18, h: 1.52 }, { x: 1.35, w: 0.95, y: 1.15, h: 0.8 }]);
    door(-0.6, 0.08, true);
    window(1.35, 1.55, 0.95, 0.8);
    ac(-1.55, top - 0.37, 0, 0.64, 0.38, 0.18);
    atlas(-0.6, 1.53, 0.133, 0.45, 0.12, 5, true);
  });
  for (const side of [-1, 1]) mount(side > 0 ? '+x' : '-x', cx + side * w / 2, cz, () => {
    wall(d - 0.32, 0.18, top, 0.16, [{ x: side > 0 ? -0.9 : -0.1, w: 0.75, y: 1.05, h: 0.95 }]);
    window(side > 0 ? -0.9 : -0.1, 1.525, 0.75, 0.95);
  });
  box(M.stone, cx, 0.2, cz, w - 0.32, 0.04, d - 0.32);
  box(M.trim, cx, top - 0.015, cz, w - 0.32, 0.03, d - 0.32);
  for (const s of [-1, 1]) box(M.light, cx + s * w * 0.25, top - 0.048, cz, 0.55, 0.036, 0.18);
  parapet(cx, top, cz, w + 0.4, d + 0.4);
  for (const side of [-1, 1]) {
    const x = cx + side * w * 0.3, z = cz - d * 0.2;
    for (const s of [-1, 1]) box(M.steel, x + s * 0.3, top + 0.145, z, 0.08, 0.03, 0.45);
    soft(M.trim, x, (top + 0.16 + row.h) / 2, z, 0.9, row.h - top - 0.16, 0.585, 0.018);
    for (let i = 0; i < 4; i++) {
      const y = top + 0.2 + i * 0.09;
      box(M.roof, x, y, z + 0.299, 0.72, 0.035, 0.018);
      box(M.steel, x, y, z - 0.299, 0.72, 0.026, 0.018);
    }
  }
  for (const s of [-1, 1]) pipe(cx + s * (w / 2 - 0.07), back - 0.05, top + 0.07);
  entry(row, expanded ? 1 : 0, false);
  windowBox(cx + w * 0.3, front, expanded);
  bench(cx - 1.66, front + 0.22, 1.1);
  planter(cx + 0.98, front + 0.18);
  bin(cx + w / 2 - 0.25, front + 0.18, expanded);
  if (expanded) {
    const ax = 1.9992, az = -0.78134, aw = 2.2848, ad = 1.71585;
    box(M.brick, ax, 0.09, az, aw + 0.15, 0.18, ad + 0.15);
    box(M.wall, ax, 0.93, az, aw, 1.5, ad);
    hip(ax, 1.68, az, aw + 0.4, ad + 0.4, 0.7);
    mount('+x', ax + aw / 2, az, () => {
      box(M.trim, 0, 1.0, 0.022, 0.82, 0.64, 0.044);
      for (let i = 0; i < 6; i++) box(M.accent, 0, 0.78 + i * 0.085, 0.053, 0.7, 0.033, 0.02);
      atlas(0, 1.43, 0.048, 0.58, 0.14, 6, true);
    });
  }
  return finish(false, expanded);
}

export async function makeTower(row) {
  const expanded = row.short.includes('-b-'), cx = row.entrance.x, cz = expanded ? 0.075 : 0;
  const w = expanded ? 2.78477 : 2.4864, d = 2 * (row.entrance.z - 0.14 - cz);
  const shaftTop = row.h - 2.82, glassBottom = shaftTop + 0.2, eave = row.h - 1.37;
  const slabW = expanded ? 5.22144 : 4.662, slabD = expanded ? 3.5075 : 3.7715;
  const gw = expanded ? 4.98938 : 4.4548, gd = expanded ? 3.32289 : 3.573;
  const front = cz + d / 2, back = cz - d / 2;
  box(M.brick, cx, 0.09, cz, w + 0.15, 0.18, d + 0.15);
  mount('+z', cx, front, () => {
    wall(w, 0.18, shaftTop, 0.16, [{ x: 0, w: 0.88, y: 0.18, h: 1.52 }, { x: 0, w: 0.58, y: 3.25, h: 1.12 }]);
    window(0, 3.81, 0.58, 1.12, 0, false);
  });
  mount('-z', cx, back, () => {
    const du = expanded ? 0.2 : 0;
    wall(w, 0.18, shaftTop, 0.16, [{ x: du, w: 0.76, y: 0.18, h: 1.52 }]);
    door(du, 0.08, true);
    atlas(du, 1.53, 0.133, 0.45, 0.12, 5, true);
    ac(0, shaftTop - 0.55, 0, 0.72, 0.42, 0.18);
  });
  for (const s of [-1, 1]) {
    mount(s > 0 ? '+x' : '-x', cx + s * w / 2, cz, () => wall(d - 0.32, 0.18, shaftTop, 0.16));
    box(M.trim, cx + s * (w / 2 - 0.04), shaftTop / 2 + 0.09, front + 0.008, 0.07, shaftTop - 0.18, 0.035);
  }
  box(M.stone, cx, 0.2, cz, w - 0.32, 0.04, d - 0.32);
  box(M.trim, cx, shaftTop + 0.1, cz, slabW, 0.2, slabD);
  // The original opaque panes stay flat and green; all framing remains 6 cm.
  for (const s of [-1, 1]) {
    box(M.glass, cx, glassBottom + 0.625, cz + s * (gd / 2 - 0.012), gw, 1.25, 0.024);
    box(M.glass, cx + s * (gw / 2 - 0.012), glassBottom + 0.625, cz, 0.024, 1.25, gd - 0.048);
  }
  for (const s of [-1, 1]) {
    const z = cz + s * (expanded ? 1.69837 : 1.8262);
    for (const u of [-1, 0, 1]) box(M.trim, cx + u * (expanded ? 2.43667 : 2.1756), glassBottom + 0.625, z, 0.06, 1.25, 0.06);
    box(M.trim, cx, glassBottom + 0.04, z, gw, 0.06, 0.06);
    box(M.trim, cx, eave - 0.04, z, gw, 0.06, 0.06);
  }
  for (const s of [-1, 1]) box(M.trim, cx + s * (gw / 2 + 0.025), glassBottom + 0.625, cz, 0.06, 1.25, 0.06);
  for (const u of [-1, 1]) desk(cx + u * gw * 0.24, glassBottom + 0.45, cz + gd * 0.22, 0.9, glassBottom);
  const outerW = expanded ? row.w + 2 * cx : row.w, outerD = expanded ? row.d - 0.15 : row.d;
  hip(cx, eave, cz, outerW - 0.1, outerD - 0.1, 0.55);
  const ventZ = cz - outerD * 0.22, slope = 0.55 / ((outerD - 0.1) / 2);
  const ventY = eave + 0.55 - (cz - ventZ) * slope, ventX = cx + 0.55;
  const flashing = box(M.roof, ventX, ventY + 0.006, ventZ, 0.31, 0.025, 0.31);
  transform(flashing, { rotX: -Math.atan(slope) * 180 / Math.PI, about: [ventX, ventY + 0.006, ventZ] });
  cylinder(M.steel, ventX, ventY + 0.06, ventZ, 0.105, 0.18, { seg: 8, res: 1 });
  soft(M.roof, ventX, ventY + 0.16, ventZ, 0.28, 0.045, 0.28, 0.012);
  box(M.roof, cx, row.h - 0.79, cz, 0.16, 0.08, 0.16);
  const antenna = cylinder(M.roof, cx, row.h - 0.6, cz, 0.035, 1.2, { seg: 6, res: 10 });
  transform(antenna, { rotY: 30, about: [cx, row.h - 0.6, cz] });
  pipe(cx - w / 2 - 0.045, back + 0.15, shaftTop + 0.03);
  entry(row, expanded ? 3 : 2, true);
  mount('+z', cx, front, () => clock(shaftTop - 0.43));
  planter(cx - 0.93, front + 0.23, true);
  if (!expanded) bench(cx + w / 2 + 0.25, cz + 0.05, 0.92, '+x');
  bin(cx - w / 2 - 0.24, cz + 0.04, expanded);
  if (expanded) {
    const ax = 1.54143, az = -0.478815;
    const roofW = 2 * (row.w / 2 - ax) - 0.1, roofD = 2 * (az + row.d / 2) - 0.1;
    const aw = roofW - 0.4, ad = roofD - 0.4, af = az + ad / 2;
    box(M.brick, ax, 0.09, az, aw + 0.15, 0.18, ad + 0.15);
    mount('+z', ax, af, () => {
      wall(aw, 0.18, 2.08, 0.16, [{ x: 0.45, w: 1.35, y: 0.85, h: 0.9 }]);
      window(0.45, 1.3, 1.35, 0.9);
      desk(0.45, 0.87, -0.3, 0.95);
    });
    mount('-z', ax, az - ad / 2, () => {
      wall(aw, 0.18, 2.08, 0.16, [{ x: -0.7, w: 0.76, y: 0.18, h: 1.52 }]);
      door(-0.7, 0.08, true);
    });
    for (const s of [-1, 1]) mount(s > 0 ? '+x' : '-x', ax + s * aw / 2, az, () => wall(ad - 0.32, 0.18, 2.08, 0.16));
    box(M.stone, ax, 0.2, az, aw - 0.32, 0.04, ad - 0.32);
    bench(ax + 0.4, af + 0.22, 1.05);
    parapet(ax, 2.08, az, roofW, roofD);
    mount('+x', ax + aw / 2, az, () => ac(0, 1.45, 0, 0.66, 0.42, 0.18));
    pipe(ax + aw / 2 + 0.04, az - ad / 2 + 0.12, 2.15);
  }
  return finish(true, expanded);
}
