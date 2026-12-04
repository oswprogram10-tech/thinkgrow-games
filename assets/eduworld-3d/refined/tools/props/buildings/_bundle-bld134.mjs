import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, brickTexture, drawing } from '../../style.mjs';
import { originalParts, exactBounds } from './_bundle-bld134-original.mjs';

const linear = (c, k = 1) => [...c.map((v) => { const s = v * k / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const small = { seg: 8, res: 5 };
const soft = { seg: 1, res: 10 };
const text = (x, y, value, size = 22, fill = '#f8f4e8') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" font-weight="bold" fill="${fill}">${value}</text>`;

// The same five image payloads are reused by all four buildings. Walls and glass
// deliberately use solid colours; only timber, roof tiles and low brick plinths
// carry repeating surface textures.
async function sharedTextures() {
  const roofLines = Array.from({ length: 8 }, (_, r) => {
    const y = r * 32, shift = r % 2 * 32;
    return `<path d="M0 ${y + 31}H256" stroke="rgb(${P.charcoal})" stroke-opacity=".12"/>` +
      Array.from({ length: 5 }, (_, c) => `<path d="M${c * 64 - shift} ${y}v31" stroke="rgb(${P.charcoal})" stroke-opacity=".10"/>`).join('');
  }).join('');
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">` +
    [0, 64].map((y, i) => `<rect x="0" y="${y}" width="512" height="64" rx="6" fill="#386957"/><rect x="5" y="${y + 5}" width="502" height="54" rx="4" fill="none" stroke="#e8d7a7" stroke-width="2"/>` + text(276, y + 43, i ? '골프연습장' : '골프클럽하우스', i ? 37 : 33) + `<circle cx="39" cy="${y + 32}" r="20" fill="#f8f4e8"/><path d="M29 ${y + 43}h20M37 ${y + 42}V${y + 17}l15 6-15 6" fill="none" stroke="#386957" stroke-width="3"/>`).join('') + '</svg>';
  const cells = Array.from({ length: 16 }, (_, i) => {
    const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
    let art;
    if (i < 10) art = text(x + 32, y + 44, String(i + 1).padStart(2, '0'), 34);
    else if (i < 12) art = text(x + 32, y + 41, i === 10 ? '12-6' : '16-7', 23);
    else if (i === 12) art = text(x + 32, y + 29, '영업중', 18) + text(x + 32, y + 48, 'OPEN', 12);
    else if (i === 13) art = text(x + 32, y + 20, '예약 안내', 14) + text(x + 32, y + 36, '06–22시', 12) + text(x + 32, y + 52, '레슨 · 대여', 11);
    else if (i === 14) art = `<circle cx="${x + 32}" cy="${y + 32}" r="22" fill="#f8f4e8"/><circle cx="${x + 32}" cy="${y + 32}" r="15" fill="none" stroke="#74a28a" stroke-width="2"/><path d="M${x + 22} ${y + 46}l18-29m-3 1 8 4" fill="none" stroke="#386957" stroke-width="4"/>`;
    else art = `<circle cx="${x + 32}" cy="${y + 32}" r="22" fill="#f8f4e8"/><circle cx="${x + 32}" cy="${y + 32}" r="13" fill="none" stroke="#74a28a" stroke-width="3"/><circle cx="${x + 32}" cy="${y + 32}" r="4" fill="#c98f67"/>`;
    return `<rect x="${x}" y="${y}" width="64" height="64" fill="#386957"/><rect x="${x + 3}" y="${y + 3}" width="58" height="58" rx="3" fill="none" stroke="#e8d7a7" stroke-width="2"/>${art}`;
  }).join('');
  return [
    await woodTexture('oak', { size: 256, marks: false }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="rgb(${P.white})"/><g fill="none" stroke-width="1.1">${roofLines}</g></svg>`, 256, 256),
    await brickTexture(P.clay, { size: 256, rows: 10, mortar: P.sand, seed: 134 }),
    await drawing(signs, 512, 128),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${cells}</svg>`, 256, 256),
  ];
}

function materials(range, expanded) {
  const list = [], id = {};
  const add = (key, mat) => { id[key] = list.length; list.push({ name: key, ...mat }); };
  add('wall', { color: linear(range ? (expanded ? P.mint : mix(P.cream, P.butter, 0.4)) : expanded ? P.peach : P.brass) });
  add('trim', { color: linear(P.ivory) });
  add('stone', { color: linear(P.sand) });
  add('wood', { texture: 0 });
  add('woodDark', { texture: 0, color: linear(P.sand, 0.86) });
  add('roof', { texture: 1, color: expanded ? [0.14, 0.20, 0.255, 1] : [0.16, 0.23, 0.255, 1] });
  add('rangeRoof', { color: [0.34, 0.44, 0.225, 1] });
  add('accent', { color: linear(expanded ? P.teal : mix(P.teal, P.sage, 0.2), 0.76) });
  // The originals have opaque turquoise glass and no metallic materials.
  add('glass', { color: [0.347, 0.624, 0.558, 1] });
  add('brass', { color: linear(P.brass) });
  add('leaf', { color: linear(P.sage, 0.72) });
  add('turf', { color: expanded ? linear(P.teal, 0.87) : [0.283, 0.366, 0.181, 1] });
  add('brick', { texture: 2 });
  add('signs', { texture: 3 });
  add('labels', { texture: 4 });
  add('steel', { color: linear(P.steel, 0.82) });
  add('dark', { color: linear(P.charcoal) });
  add('light', { color: linear(P.butter) });
  add('flower', { color: linear(expanded ? P.blush : P.peach) });
  add('inside', { color: linear(P.cream) });
  add('tile', { color: linear(expanded ? P.sky : P.sage) });
  return { list, id };
}

function atlas(m, x, y, z, w, h, facing, index, cols = 4, rows = 4) {
  const p = decal(m, x, y, z, w, h, facing), u = index % cols / cols, v = Math.floor(index / cols) / rows;
  p.uvs = [u, v + 1 / rows, u + 1 / cols, v + 1 / rows, u + 1 / cols, v, u, v];
  return p;
}
function beam(m, a, b, thickness = 0.04) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d), center = a.map((v, k) => (v + b[k]) / 2);
  return transform(box(m, 0, 0, 0, thickness, length, thickness), {
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, move: center,
  });
}
function plant(M, x, y, z, scale = 1, flowers = false) {
  cylinder(M.brass, x, y + 0.15 * scale, z, 0.17 * scale, 0.3 * scale, small);
  cylinder(M.stone, x, y + 0.295 * scale, z, 0.19 * scale, 0.055 * scale, small);
  cylinder(M.dark, x, y + 0.326 * scale, z, 0.15 * scale, 0.018 * scale, small);
  box(M.woodDark, x, y + 0.49 * scale, z, 0.025 * scale, 0.34 * scale, 0.025 * scale);
  for (let i = 0; i < 5; i++) {
    const angle = i * 72 * Math.PI / 180, h = (0.48 + i % 2 * 0.1) * scale;
    const leaf = roundedBox(M.leaf, x + Math.cos(angle) * 0.105 * scale, y + h, z + Math.sin(angle) * 0.105 * scale,
      0.17 * scale, 0.29 * scale, 0.055 * scale, 0.022 * scale, soft);
    transform(leaf, { rotY: i * 72, rotZ: i % 2 ? 26 : -26, about: [x, y + h, z] });
  }
  if (flowers) for (let i = -1; i <= 1; i++) cylinder(M.flower, x + i * 0.09 * scale, y + (0.67 - Math.abs(i) * 0.06) * scale,
    z + i % 2 * 0.05 * scale, 0.065 * scale, 0.055 * scale, small);
}
function bench(M, x, y, z, width = 1.25) {
  for (const dx of [-width * 0.35, width * 0.35]) {
    box(M.accent, x + dx, y + 0.2, z, 0.065, 0.4, 0.4);
    box(M.accent, x + dx, y + 0.46, z - 0.18, 0.065, 0.75, 0.055);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, y + 0.43, z + (i - 1) * 0.125, width, 0.05, 0.105);
  for (let i = 0; i < 2; i++) box(M.wood, x, y + 0.62 + i * 0.14, z - 0.195, width, 0.105, 0.045);
}
function bin(M, x, y, z) {
  roundedBox(M.accent, x, y + 0.25, z, 0.31, 0.5, 0.3, 0.035, soft);
  box(M.wood, x, y + 0.52, z, 0.34, 0.045, 0.33);
  box(M.dark, x, y + 0.43, z + 0.154, 0.15, 0.045, 0.018);
  atlas(M.labels, x, y + 0.25, z + 0.153, 0.12, 0.12, '+z', 15);
}
function lamp(M, x, y, wallZ, sign = 1) {
  box(M.dark, x, y, wallZ + sign * 0.025, 0.11, 0.22, 0.05);
  box(M.dark, x, y + 0.06, wallZ + sign * 0.10, 0.08, 0.045, 0.16);
  roundedBox(M.light, x, y - 0.005, wallZ + sign * 0.15, 0.15, 0.15, 0.1, 0.025, soft);
  box(M.dark, x, y + 0.085, wallZ + sign * 0.15, 0.19, 0.035, 0.12);
}
function drain(M, x, top, z, sign = -1) {
  cylinder(M.steel, x, (top + 0.19) / 2, z, 0.028, top - 0.19, small);
  for (const y of [0.48, top - 0.3]) {
    box(M.steel, x, y, z - sign * 0.045, 0.075, 0.03, 0.11);
  }
  box(M.steel, x, 0.185, z + sign * 0.06, 0.056, 0.056, 0.14);
}
function ac(M, x, y, wallZ) {
  for (const dx of [-0.27, 0.27]) {
    box(M.steel, x + dx, y - 0.27, wallZ - 0.1, 0.04, 0.04, 0.2);
    box(M.steel, x + dx, y - 0.19, wallZ - 0.02, 0.04, 0.2, 0.04);
  }
  roundedBox(M.trim, x, y, wallZ - 0.11, 0.73, 0.47, 0.19, 0.035, soft);
  cylinder(M.dark, x - 0.12, y, wallZ - 0.211, 0.158, 0.012, { ...small, axis: 'z' });
  cylinder(M.steel, x - 0.12, y, wallZ - 0.222, 0.12, 0.008, { ...small, axis: 'z' });
  for (const t of [-1, 0, 1]) box(M.trim, x - 0.12 + t * 0.065, y, wallZ - 0.231, 0.018, 0.27, 0.008);
  for (let i = 0; i < 3; i++) box(M.steel, x + 0.22, y - 0.07 + i * 0.07, wallZ - 0.213, 0.16, 0.017, 0.012);
  beam(M.stone, [x + 0.4, y - 0.15, wallZ - 0.12], [x + 0.4, y - 0.15, wallZ - 0.01], 0.045);
}
function clubBag(M, x, y, z, mirrored = false) {
  cylinder(M.accent, x, y + 0.31, z, 0.14, 0.62, small);
  cylinder(M.woodDark, x, y + 0.635, z, 0.15, 0.04, small);
  box(M.brass, x, y + 0.3, z + 0.142, 0.07, 0.25, 0.02);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * 0.075;
    beam(M.steel, [xx, y + 0.52, z], [xx + (mirrored ? -0.08 : 0.08), y + 1.05 + i * 0.07, z - 0.07], 0.014);
    box(M.dark, xx + (mirrored ? -0.08 : 0.08), y + 1.05 + i * 0.07, z - 0.07, 0.105, 0.04, 0.055);
  }
}
function menu(M, x, y, z) {
  const cy = y + 0.35 * Math.cos(13 * Math.PI / 180) + 0.0225 * Math.sin(13 * Math.PI / 180);
  for (const s of [-1, 1]) transform(box(M.wood, x, cy, z + s * 0.12, 0.44, 0.7, 0.045), { rotX: -s * 13, about: [x, cy, z + s * 0.12] });
  box(M.woodDark, x, y + 0.7, z, 0.49, 0.045, 0.1);
  transform(atlas(M.labels, x, cy, z + 0.146, 0.35, 0.5, '+z', 13), { rotX: -13, about: [x, cy, z + 0.12] });
}

function windowLife(M, x, y, z, width, height, face = '+z') {
  // Curtain edges sit within the frame recess, forward of the clean solid pane.
  const sign = face[0] === '-' ? -1 : 1, alongX = face.endsWith('z');
  for (const s of [-1, 1]) {
    const u = s * (width / 2 - 0.055), normal = sign * 0.008;
    box(M.inside, x + (alongX ? u : normal), y, z + (alongX ? normal : u),
      alongX ? 0.055 : 0.018, height - 0.02, alongX ? 0.018 : 0.055);
  }
  if (face === '+z') {
    box(M.woodDark, x + width * 0.2, y - height * 0.35, z + 0.024, 0.16, 0.07, 0.025);
    box(M.leaf, x + width * 0.2, y - height * 0.35 + 0.09, z + 0.024, 0.11, 0.13, 0.025);
  }
}

function clubhouse(row, M, expanded, doorZ) {
  const wallFront = expanded ? 1.6458 : 1.97, wallBack = expanded ? -2.8208 : -2.75;
  const wallX = row.w / 2 - 0.225, roofY = expanded ? 3.13 : 2.53;
  const porchZ = wallFront + 0.45, canopyFront = wallFront + 1.025;
  const signZ = Math.min(row.d / 2 - 0.025, canopyFront + 0.015);
  const signY = expanded ? 1.93 : 1.835, signH = expanded ? 0.34 : 0.27;
  box(M.woodDark, 0, 1.985, canopyFront - 0.06, row.w - 0.16, 0.085, 0.09);
  roundedBox(M.brass, 0, signY, signZ - 0.023, 2.85, signH, 0.04, 0.025, soft);
  atlas(M.signs, 0, signY, signZ, 2.78, signH - 0.025, '+z', 0, 1, 2);

  // Outer porch entry: original wall door remains under its original crest.
  // A's supplied arrival point extends beyond the allowed footprint, so this
  // outer leaf is at the nearest usable front edge (the handle stays in bounds).
  const leafZ = doorZ - 0.035, jambZ = doorZ - 0.055;
  for (const s of [-1, 1]) {
    box(M.trim, s * 0.43, expanded ? 0.94 : 0.9, jambZ, 0.065, expanded ? 1.52 : 1.44, 0.08);
    box(M.wood, s * 0.43, 1.72, (jambZ + wallFront) / 2, 0.065, 0.08, jambZ - wallFront + 0.08);
  }
  box(M.trim, 0, expanded ? 1.715 : 1.66, jambZ, 0.925, 0.08, 0.08);
  box(M.accent, 0, expanded ? 0.93 : 0.88, leafZ, 0.76, expanded ? 1.48 : 1.4, 0.055);
  box(M.glass, 0, 1.12, doorZ - 0.003, 0.6, 0.82, 0.015);
  for (const s of [-1, 1]) box(M.trim, s * 0.318, 1.12, doorZ + 0.013, 0.028, 0.86, 0.018);
  for (const y of [0.695, 1.545]) box(M.trim, 0, y, doorZ + 0.013, 0.665, 0.028, 0.018);
  box(M.brass, 0.27, 0.91, doorZ + 0.04, 0.035, 0.21, 0.035);
  atlas(M.labels, -0.13, 1.15, doorZ + 0.008, 0.24, 0.18, '+z', 12);
  const edge = Math.min(row.d / 2, row.entrance.z + 0.16);
  box(M.stone, 0, 0.08, (wallFront + 0.9 + edge) / 2, 1.03, 0.16, edge - wallFront - 0.9);
  box(M.tile, 0, 0.17, doorZ - 0.12, 0.73, 0.02, 0.24);
  lamp(M, 0.66, 1.48, wallFront);
  box(M.accent, -0.7, 1.5, wallFront + 0.045, 0.31, 0.18, 0.065);
  atlas(M.labels, -0.7, 1.5, wallFront + 0.082, 0.28, 0.15, '+z', 10);

  const frontWindowX = (row.w - 0.45) * 0.28;
  for (const sx of [-1, 1]) {
    windowLife(M, sx * frontWindowX, expanded ? 1.16375 : 1.185, wallFront + 0.093, 0.64, expanded ? 0.7375 : 0.78);
    if (expanded) windowLife(M, sx * frontWindowX, 2.63875, wallFront + 0.093, 0.64, 0.7375);
  }
  for (const sx of [-1, 1]) for (const z of expanded ? [-1.7935, 0.6185] : [-1.6644, 0.8844]) {
    windowLife(M, sx * (wallX + 0.093), 1.145, z, 0.6, 0.7, sx > 0 ? '+x' : '-x');
    if (expanded) windowLife(M, sx * (wallX + 0.093), 2.62, z, 0.6, 0.7, sx > 0 ? '+x' : '-x');
  }
  for (const sx of [-1, 1]) windowLife(M, sx * wallX / 2, 1.22, wallBack - 0.093, 0.6, 0.65, '-z');

  bench(M, expanded ? 1.95 : -1.78, 0.18, porchZ + 0.09, expanded ? 1.12 : 1.22);
  plant(M, expanded ? -2.75 : 2.47, 0.18, porchZ + 0.06, 0.72, true);
  bin(M, expanded ? 2.77 : -2.63, 0.18, wallFront + 0.29);
  clubBag(M, expanded ? -1.15 : 1.12, 0.18, wallFront + 0.3, expanded);
  menu(M, expanded ? -2.5 : 2.0, 0.18, wallFront + 0.24);

  // Service elevation: a properly framed rear door, a wall-supported AC,
  // gutters, clipped pipes, and a small roof vent below the old ridge height.
  const rearZ = wallBack - 0.092;
  box(M.trim, 0, 0.96, rearZ + 0.035, 0.87, 1.56, 0.075);
  box(M.accent, 0, 0.94, rearZ - 0.015, 0.73, 1.48, 0.045);
  box(M.glass, 0, 1.31, rearZ - 0.041, 0.51, 0.44, 0.014);
  box(M.brass, -0.26, 0.94, rearZ - 0.06, 0.035, 0.18, 0.03);
  box(M.stone, 0, 0.08, wallBack - 0.1, 0.96, 0.16, 0.27);
  box(M.trim, 0, 0.17, rearZ - 0.015, 0.75, 0.02, 0.09);
  lamp(M, 0.61, 1.63, wallBack, -1);
  ac(M, expanded ? -2.38 : -2.15, expanded ? 2.35 : 1.98, wallBack);
  for (const s of [-1, 1]) drain(M, s * (wallX - 0.11), roofY - 0.05, wallBack - 0.115);
  box(M.roof, 0, roofY - 0.03, wallBack - 0.13, row.w - 0.15, 0.075, 0.11);
  plant(M, expanded ? 2.45 : 2.25, 0, wallBack - 0.12, 0.36);
  // Small sloped-roof vent remains below the original roof's apex.
  const ventY = expanded ? 4.04 : 3.39, ventZ = -1.6;
  box(M.steel, -0.9, ventY, ventZ, 0.25, 0.34, 0.25);
  box(M.roof, -0.9, ventY + 0.19, ventZ, 0.36, 0.045, 0.35);
}

function practice(row, M, expanded) {
  const ex = row.entrance.x, front = row.entrance.z;
  const backCenter = expanded ? -1.554225 : -1.413125;
  const backDepth = expanded ? 1.8555 : 1.9425;
  const backFace = backCenter + backDepth / 2, backWall = backCenter - backDepth / 2;
  const roofBottom = expanded ? 4.35 : 3.65, frontPostZ = expanded ? 1.79176 : 2.09438;
  const tierZ = expanded ? -1.02414 : -0.85812;
  const usableWidth = row.w - 0.5 - (expanded ? 0.1 : 0);

  // Floor is entirely inside the existing open shelter. The exposed front and
  // both open sides remain un-walled; the rear block and reception stay intact.
  const floorBack = tierZ - 0.23, floorFront = frontPostZ - 0.15;
  box(M.stone, 0, 0.075, (floorBack + floorFront) / 2, usableWidth, 0.15, floorFront - floorBack);
  for (let r = 0; r < 5; r++) {
    const z = tierZ + r * 0.42, y = 0.325 + r * 0.38;
    box(M.inside, 0, y + 0.13, z + 0.205, usableWidth - 0.03, 0.024, 0.045);
    for (let i = 0; i < 10; i++) {
      const x = (-0.43 + i * 0.86 / 9) * usableWidth;
      atlas(M.labels, x, y + 0.269, z, 0.18, 0.16, 'up', 15);
    }
  }
  // Slender stringers support the original stepped platforms without filling
  // their gaps or putting any facade across the cut-away.
  for (const x of [-3.1, -1.4, 0.3, 2, 3.7, usableWidth / 2 - 0.12])
    beam(M.woodDark, [x, 0.19, tierZ - 0.18], [x, 1.72, tierZ + 1.72], 0.085);

  box(M.woodDark, 0, roofBottom - 0.065, frontPostZ, row.w - 0.2, 0.13, 0.1);
  for (const s of [-1, 1]) {
    const x = s * (row.w / 2 - 0.1 - (expanded ? 0.05 : 0));
    beam(M.wood, [x, roofBottom - 0.5, frontPostZ], [x - s * 0.42, roofBottom - 0.04, frontPostZ], 0.065);
  }
  for (const x of [-2.7, 0.45, 3.6]) {
    beam(M.steel, [x, roofBottom, 0.18], [x, roofBottom - 0.23, 0.18], 0.018);
    box(M.trim, x, roofBottom - 0.25, 0.18, 0.74, 0.055, 0.19);
    box(M.light, x, roofBottom - 0.282, 0.18, 0.65, 0.012, 0.13);
  }
  // Keep the original sign's central location; mount the Korean board on a
  // narrow beam at the front of that same equipment bank.
  const signZ = expanded ? 1.225 : 1.49;
  for (const x of [-1.08, 1.08]) box(M.wood, x, 1.57, signZ - 0.04, 0.055, 2.84, 0.055);
  roundedBox(M.brass, 0, 2.675, signZ, 3.12, 0.65, 0.07, 0.025, soft);
  atlas(M.signs, 0, 2.675, signZ + 0.039, 3.04, 0.59, '+z', 1, 1, 2);
  for (const x of [-1.15, 1.15]) {
    box(M.dark, x, 3.025, signZ - 0.015, 0.05, 0.12, 0.06);
    box(M.light, x, 3.085, signZ + 0.025, 0.19, 0.045, 0.16);
  }

  for (const sx of [-1, 1]) for (const z of expanded ? [-0.9658, 1.0382] : [-0.7971, 1.3008])
    windowLife(M, ex + sx * 0.743, 1.145, z, 0.6, 0.7, sx > 0 ? '+x' : '-x');
  box(M.accent, ex + 0.43, 1.8, front - 0.127, 0.29, 0.18, 0.04);
  atlas(M.labels, ex + 0.43, 1.8, front - 0.104, 0.26, 0.15, '+z', 11);
  atlas(M.labels, ex, 1.21, front + 0.005, 0.22, 0.17, '+z', 12);
  lamp(M, ex - 0.45, 1.84, front - 0.2);
  box(M.accent, ex, 2.365, front - 0.13, 1.05, 0.16, 0.06);
  atlas(M.labels, ex, 2.365, front - 0.096, 0.13, 0.13, '+z', 14);
  box(M.accent, ex, 2.02, front - 0.125, 0.72, 0.07, 0.04);
  for (let i = 0; i < 4; i++) box(i % 2 ? M.trim : M.accent, ex - 0.27 + i * 0.18, 1.985,
    front - 0.035, 0.18, 0.035, 0.2);
  plant(M, ex + 0.92, 0.15, front - 0.61, 0.7, true);
  menu(M, ex + 1.49, 0.15, front - 0.69);

  // Golf equipment is on the exposed stepped bank and to the right of the
  // booth: balls, numbered bays, a club rack, a basket, and a small lesson desk.
  for (let i = 0; i < 8; i++) {
    const x = (-0.43 + (i + 2) * 0.86 / 9) * usableWidth, z = tierZ + 1.68, y = 2.11;
    cylinder(M.trim, x, y + 0.025, z, 0.037, 0.055, small);
    atlas(M.labels, x, 1.845, z + 0.237, 0.22, 0.13, '+z', i);
  }
  const equipmentZ = tierZ + 2.2;
  clubBag(M, usableWidth / 2 - 0.57, 0.15, equipmentZ, expanded);
  bin(M, usableWidth / 2 - 0.12, 0.15, equipmentZ);
  box(M.steel, 2.75, 0.52, equipmentZ, 0.035, 0.74, 0.035);
  box(M.wood, 2.75, 0.92, equipmentZ, 0.71, 0.065, 0.4);
  box(M.dark, 2.75, 1.145, equipmentZ - 0.05, 0.43, 0.3, 0.045);
  box(M.glass, 2.75, 1.145, equipmentZ - 0.024, 0.36, 0.23, 0.012);
  box(M.dark, 2.75, 0.98, equipmentZ - 0.05, 0.045, 0.13, 0.045);
  bench(M, 1.55, 0.15, equipmentZ, 1.05);
  plant(M, -2.48, 0.15, frontPostZ - 0.4, 0.56);

  // Roof service items occupy the existing narrow back roof strip, under the
  // large original canopy. No extension of either roof is introduced.
  ac(M, expanded ? -3.1 : -2.9, 1.78, backWall);
  drain(M, usableWidth / 2 - 0.16, 3.1, backWall - 0.115);
  cylinder(M.steel, 3.3, 3.28, backCenter, 0.14, 0.36, small);
  cylinder(M.roof, 3.3, 3.475, backCenter, 0.2, 0.055, small);
  box(M.accent, 0, 1.86, backWall - 0.035, 0.35, 0.2, 0.06);
  atlas(M.labels, 0, 1.86, backWall - 0.069, 0.31, 0.17, '-z', 11);
  // An actual service door on the otherwise plain back wall.
  box(M.trim, 0, 0.96, backWall - 0.04, 0.84, 1.56, 0.075);
  box(M.accent, 0, 0.94, backWall - 0.09, 0.7, 1.48, 0.045);
  box(M.brass, -0.25, 0.94, backWall - 0.13, 0.035, 0.18, 0.035);
  box(M.stone, 0, 0.08, backWall - 0.1, 0.94, 0.16, 0.27);
  box(M.trim, 0, 0.17, backWall - 0.09, 0.72, 0.02, 0.09);
  lamp(M, 0.6, 1.7, backWall, -1);
}

export default async function make(row) {
  const range = row.short.includes('-07-'), expanded = row.short.includes('-b-');
  const { list, id: M } = materials(range, expanded);
  // Leave space for the handle in front of A's nearest in-bounds door plane.
  const doorZ = range ? row.entrance.z : Math.min(row.entrance.z, row.d / 2 - 0.075);
  originalParts(row, M, { range, expanded, doorZ });
  if (range) practice(row, M, expanded); else clubhouse(row, M, expanded, doorZ);
  exactBounds(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`bld134 point budget exceeded: ${points}`);
  return { materials: list, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
