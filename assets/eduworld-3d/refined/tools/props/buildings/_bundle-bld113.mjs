// bld113: paired costume and food-culture museums. Original shell pieces are
// retained so the hipped roofs, round vestibule and rooftop monitors stay exact.
import { readFileSync } from 'node:fs';
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, roofTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const linear = c => [...c.slice(0, 3).map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const near = (a, b) => Math.abs(a - b) < 0.015;
const soft = { seg: 1, res: 0.18 };
const tube = { seg: 8, res: 0.18 };

function readGlb(path) {
  const bytes = readFileSync(path), jsonLength = bytes.readUInt32LE(12);
  return { json: JSON.parse(bytes.subarray(20, 20 + jsonLength)), bin: bytes.subarray(28 + jsonLength) };
}

function accessor(data, index) {
  const a = data.json.accessors[index], view = data.json.bufferViews[a.bufferView];
  const channels = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const divisor = a.normalized ? { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType] : 1;
  const offset = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || channels * size;
  return Array.from({ length: a.count * channels }, (_, i) => data.bin[read](offset + Math.floor(i / channels) * stride + (i % channels) * size) / (divisor || 1));
}

const bounds = P => ({
  min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))),
});
const dimensions = p => p.box.max.map((v, k) => v - p.box.min[k]);
const center = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);

// Split by the source vertex tint and connected surface, keeping separate
// structural pieces independent for the bake and for material assignment.
function sourcePieces(data) {
  const out = [];
  for (const mesh of data.json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(data, primitive.attributes.POSITION);
    const normals = accessor(data, primitive.attributes.NORMAL);
    const colors = accessor(data, primitive.attributes.COLOR_0);
    const channels = colors.length / (positions.length / 3);
    const indices = primitive.indices === undefined
      ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(data, primitive.indices);
    const parent = Array.from({ length: indices.length / 3 }, (_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    for (let t = 0; t < parent.length; t++) for (let k = 0; k < 3; k++) {
      const i = indices[t * 3 + k], key = [...positions.slice(i * 3, i * 3 + 3), ...colors.slice(i * channels, i * channels + channels)].map(v => v.toFixed(6)).join(',');
      if (seen.has(key)) parent[root(t)] = root(seen.get(key)); else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < parent.length; t++) {
      const r = root(t); if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...indices.slice(t * 3, t * 3 + 3));
    }
    for (const group of groups.values()) {
      const p = { sourceMaterial: primitive.material, sourceColor: colors.slice(group[0] * channels, group[0] * channels + channels), positions: [], normals: [], uvs: [], indices: [] };
      const vertices = new Map();
      for (const i of group) {
        const pos = positions.slice(i * 3, i * 3 + 3), n = normals.slice(i * 3, i * 3 + 3), key = [...pos, ...n].map(v => v.toFixed(6)).join(',');
        if (!vertices.has(key)) {
          vertices.set(key, p.positions.length / 3);
          p.positions.push(...pos); p.normals.push(...n); p.uvs.push(0, 0);
        }
        p.indices.push(vertices.get(key));
      }
      p.box = bounds(p.positions); out.push(p);
    }
  }
  return out;
}

const hex = c => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const title = (y, heading, color, sub) => `<g transform="translate(0 ${y})">
  <rect width="512" height="64" fill="${hex(P.ivory)}"/><path d="M5 5H507V59H5Z" fill="none" stroke="${hex(color)}" stroke-width="4"/>
  <path d="M22 43L48 15L74 43ZM30 45H68V50H30Z M35 44V29H41V44M47 44V29H53V44M59 44V29H65V44" fill="${hex(color)}"/>
  <text x="296" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" font-weight="bold" fill="${hex(P.charcoal)}">${heading}</text>
  <text x="296" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" letter-spacing="1.3" fill="${hex(P.navy)}">${sub}</text></g>`;

function artSvg() {
  const colors = [mix(P.teal, P.charcoal, 0.22), mix(P.navy, P.clay, 0.16), P.clay, mix(P.teal, P.charcoal, 0.30)];
  const titles = [
    title(0, '복식박물관', colors[0], '우리 옷, 오래된 이야기  ·  09:00—18:00'),
    title(64, '복식박물관', colors[1], '옷과 생활 특별전  ·  어린이 환영'),
    title(128, '음식문화박물관', colors[2], '우리 밥상 이야기  ·  09:00—18:00'),
    title(192, '음식문화박물관', colors[3], '맛으로 만나는 동네  ·  어린이 환영'),
  ].join('');
  const tile = (x, y, bg, name, picture) => `<g transform="translate(${x},${y})"><rect width="128" height="128" rx="5" fill="${hex(bg)}"/><rect x="5" y="5" width="118" height="118" rx="4" fill="none" stroke="${hex(P.ivory)}" stroke-width="3"/><text x="64" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${hex(P.navy)}">${name}</text>${picture}</g>`;
  const dress = `<path d="M54 39L43 44L34 58L45 64L50 55L48 99H82L80 55L87 64L97 58L88 44L77 39L70 47H62Z" fill="${hex(P.clay)}" stroke="${hex(P.navy)}" stroke-width="3"/><path d="M62 48L56 70H74L68 48M52 78H78" fill="none" stroke="${hex(P.butter)}" stroke-width="4"/><circle cx="64" cy="34" r="9" fill="${hex(P.brass)}"/>`;
  const hanbok = `<path d="M50 40L39 47L30 63L43 69L49 58L45 103H84L79 58L87 69L99 63L89 47L78 40L69 48H60Z" fill="${hex(P.teal)}" stroke="${hex(P.navy)}" stroke-width="3"/><path d="M45 76Q64 61 84 76L88 99H41Z" fill="${hex(P.peach)}"/><path d="M60 47L67 55L73 47" fill="none" stroke="${hex(P.butter)}" stroke-width="4"/>`;
  const bowl = `<path d="M28 61H100Q94 98 64 101Q35 98 28 61Z" fill="${hex(P.clay)}" stroke="${hex(P.navy)}" stroke-width="3"/><ellipse cx="64" cy="61" rx="36" ry="10" fill="${hex(P.ivory)}" stroke="${hex(P.navy)}" stroke-width="3"/><path d="M44 59L50 47M62 58L66 43M78 59L86 48" stroke="${hex(P.sage)}" stroke-width="5" stroke-linecap="round"/>`;
  const jar = `<path d="M48 38H79L76 50Q96 70 83 98Q64 110 43 98Q31 74 51 50Z" fill="${hex(P.butter)}" stroke="${hex(P.navy)}" stroke-width="3"/><path d="M49 55H78M42 78H85M45 89H82" stroke="${hex(P.teal)}" stroke-width="4"/><path d="M46 38H81" stroke="${hex(P.clay)}" stroke-width="6"/>`;
  const posters = [
    tile(0, 256, P.peach, '옛 옷 이야기', dress), tile(128, 256, P.sky, '한복의 멋', hanbok),
    tile(256, 256, P.butter, '우리 밥상', bowl), tile(384, 256, P.mint, '장독대의 지혜', jar),
  ].join('');
  const badges = [
    tile(0, 384, P.mint, '12-11', '<text x="64" y="77" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#354e55">복식 문화</text>'),
    tile(128, 384, P.peach, '12-12', '<text x="64" y="77" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#354e55">관람 안내</text>'),
    tile(256, 384, P.sky, '12-13', '<text x="64" y="77" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#354e55">음식 문화</text>'),
    tile(384, 384, P.butter, '12-14', '<text x="64" y="77" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#354e55">자료 보존</text>'),
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${titles}${posters}${badges}</svg>`;
}

let cachedTextures;
async function sharedTextures() {
  return cachedTextures ??= Promise.all([
    roofTexture([112, 130, 136], { rows: 10, seed: 113, size: 128 }),
    roofTexture([111, 147, 134], { rows: 10, seed: 114, size: 128 }),
    drawing(artSvg(), 512, 512),
  ]);
}

function palette(food, expanded) {
  const wall = food ? (expanded ? mix(P.cream, P.butter, 0.54) : mix(P.cream, P.sky, 0.58))
    : (expanded ? mix(P.cream, P.peach, 0.57) : mix(P.cream, P.butter, 0.50));
  const accent = food ? (expanded ? mix(P.teal, P.charcoal, 0.25) : mix(P.clay, P.peach, 0.12))
    : (expanded ? mix(P.navy, P.clay, 0.12) : mix(P.teal, P.charcoal, 0.24));
  const mats = [
    { name: `${food ? 'Food' : 'Costume'} museum pastel render`, color: linear(wall) },
    { name: 'Ivory enamel frames and trims', color: linear(P.ivory) },
    { name: 'Sandstone plinth and steps', color: linear(P.sand) },
    { name: 'Distinct museum door and sign accent', color: linear(accent) },
    { name: 'Original flat jade glass', color: [0.3467040658, 0.6239603758, 0.5583403707, 1] },
    { name: 'Warm oak details', color: linear(P.sand) },
    { name: 'Warm grey service metal', color: linear(P.warmGrey) },
    { name: 'Brass hardware', color: linear(P.brass) },
    { name: 'Garden sage leaves', color: linear(P.sage) },
    { name: 'Warm door lamps', color: linear(P.butter) },
    { name: 'Textured slate roof', texture: expanded ? 1 : 0 },
    { name: 'Korean museum sign and exhibit atlas', texture: 2 },
    { name: 'Dark fan openings', color: linear(P.charcoal) },
  ];
  return { mats, M: { wall: 0, trim: 1, stone: 2, accent: 3, glass: 4, wood: 5, metal: 6, brass: 7, leaf: 8, light: 9, roof: 10, atlas: 11, dark: 12 } };
}

function mapTexture(part) {
  for (let i = 0; i < part.positions.length; i += 3) {
    const x = part.positions[i], y = part.positions[i + 1], z = part.positions[i + 2];
    const nx = part.normals[i], ny = part.normals[i + 1], nz = part.normals[i + 2];
    const u = Math.abs(ny) > 0.55 ? x : Math.abs(nx) > 0.55 ? z : x;
    const v = Math.abs(ny) > 0.55 ? z : y;
    part.uvs[i / 3 * 2] = u / 2.8; part.uvs[i / 3 * 2 + 1] = v / 2.8;
  }
}

function atlasTile(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 512, (v + rh) / 512, (u + rw) / 512, (v + rh) / 512,
    (u + rw) / 512, v / 512, u / 512, v / 512];
  return p;
}

function signRect(food, expanded, compact = false) {
  if (compact) return [(food ? 2 : 0) * 128 + (expanded ? 128 : 0), 384, 128, 128];
  return [0, (food ? 2 : 0) * 64 + (expanded ? 64 : 0), 512, 64];
}

function frontSign(M, row, food, expanded, x, y, z, w, h) {
  // The front face is inset from its support by 5 mm, with no coplanar decal.
  box(M.trim, x, y, z - 0.035, w, h, 0.06);
  atlasTile(M.atlas, signRect(food, expanded), x, y, z, w - 0.06, h - 0.05);
}

function plant(M, x, z, scale = 1, flowers = false) {
  const potH = 0.28 * scale;
  roundedBox(M.stone, x, potH / 2, z, 0.34 * scale, potH, 0.34 * scale, 0.025, soft);
  box(M.trim, x, potH - 0.02, z, 0.37 * scale, 0.04, 0.37 * scale);
  box(M.metal, x, potH + 0.012, z, 0.26 * scale, 0.018, 0.26 * scale);
  for (const [dx, dz, ht] of [[-0.07, 0.015, 0.30], [0.06, -0.035, 0.38], [0.025, 0.065, 0.26]]) {
    cylinder(M.leaf, x + dx * scale, potH + ht * scale / 2, z + dz * scale, 0.018 * scale, ht * scale, tube);
    roundedBox(M.leaf, x + dx * scale, potH + ht * scale, z + dz * scale, 0.20 * scale, 0.18 * scale, 0.19 * scale, 0.055 * scale, soft);
    if (flowers) cylinder(M.brass, x + dx * scale, potH + (ht + 0.09) * scale, z + dz * scale, 0.045 * scale, 0.024, { ...tube, seg: 7 });
  }
}

function bench(M, x, z) {
  for (const dx of [-0.48, 0.48]) {
    box(M.metal, x + dx, 0.22, z, 0.06, 0.42, 0.32);
    box(M.metal, x + dx, 0.63, z - 0.12, 0.04, 0.40, 0.04);
  }
  for (const dz of [-0.12, 0, 0.12]) roundedBox(M.wood, x, 0.43, z + dz, 1.18, 0.055, 0.09, 0.01, soft);
  for (const y of [0.61, 0.75]) box(M.wood, x, y, z - 0.14, 1.18, 0.10, 0.04);
}

function bin(M, x, z) {
  roundedBox(M.accent, x, 0.28, z, 0.32, 0.56, 0.32, 0.025, soft);
  box(M.trim, x, 0.58, z, 0.35, 0.05, 0.35);
  box(M.metal, x, 0.53, z + 0.163, 0.20, 0.06, 0.014);
  box(M.trim, x, 0.28, z + 0.17, 0.16, 0.15, 0.014);
}

function doorAndEntry(M, row, source, body, halfD, food, expanded) {
  const doors = source.filter(p => p.sourceMaterial === 1 && near(p.sourceColor[0], 0.138) && dimensions(p)[1] > 1.25 && dimensions(p)[1] < 1.7 && dimensions(p)[0] < 1.0);
  const door = doors.sort((a, b) => Math.abs(center(a)[2] - row.entrance.z) - Math.abs(center(b)[2] - row.entrance.z))[0];
  if (!door) throw Error(`Original entry door missing for ${row.short}`);
  const [sourceX, y, z] = center(door), x = row.entrance?.x ?? sourceX, [w, h] = dimensions(door), front = door.box.max[2];
  // Brushed push rail, knob and a small threshold attached to the original leaf.
  box(M.brass, x + w * 0.27, y - 0.02, front + 0.018, 0.028, 0.24, 0.025);
  cylinder(M.brass, x + w * 0.27, y + 0.11, front + 0.031, 0.035, 0.022, { axis: 'z', seg: 8, res: 0.1 });
  const stepZ = Math.min(front + 0.12, halfD - 0.10);
  box(M.stone, x, 0.075, stepZ, 1.02, 0.15, 0.20);
  box(M.trim, x, 0.16, stepZ - 0.03, 0.86, 0.035, 0.12);
  for (const side of [-1, 1]) {
    const lx = x + side * 0.67, lz = Math.min(front + 0.02, halfD - 0.08);
    box(M.metal, lx, y + 0.52, lz - 0.03, 0.13, 0.22, 0.055);
    roundedBox(M.light, lx, y + 0.50, lz + 0.002, 0.10, 0.16, 0.04, 0.012, soft);
    box(M.brass, lx, y + 0.62, lz - 0.005, 0.17, 0.035, 0.09);
  }
  // A compact address plaque is mounted on the real front wall, away from the door.
  const plateX = -row.w * 0.34, plateY = 2.25, wallFront = body.box.max[2];
  const plateZ = Math.min(wallFront + 0.055, halfD - 0.035);
  box(M.accent, plateX, plateY, plateZ - 0.015, 0.48, 0.32, 0.04);
  atlasTile(M.atlas, signRect(food, expanded, true), plateX, plateY, plateZ + 0.008, 0.44, 0.28);
  return { door, front, doorY: y, wallFront };
}

function frameWindows(M, source) {
  const panes = source.filter(p => p.sourceMaterial === 2 && near(p.sourceColor[0], 0.347) && dimensions(p)[1] > 0.8);
  for (const [index, pane] of panes.entries()) {
    const [x, y, z] = center(pane), [w, h, d] = dimensions(pane), nz = pane.normals[2] < 0 ? -1 : 1;
    const face = nz < 0 ? pane.box.min[2] - 0.012 : pane.box.max[2] + 0.012;
    const depth = Math.min(0.04, Math.max(0.025, d));
    for (const sx of [-1, 1]) box(M.trim, x + sx * (w / 2 + 0.035), y, face, 0.055, h + 0.12, depth);
    for (const sy of [-1, 1]) box(M.trim, x, y + sy * (h / 2 + 0.035), face, w + 0.12, 0.055, depth);
    box(M.trim, x, y, face + nz * 0.025, 0.03, h, 0.025);
    box(M.trim, x, y - 0.04, face + nz * 0.025, w, 0.03, 0.025);
    // A narrow display ledge and three colourful museum objects brighten the
    // original clean jade panes without changing the glass material.
    const displayZ = face + nz * 0.052;
    box(M.wood, x, y - h * 0.31, displayZ, w * 0.70, 0.035, 0.11);
    for (let i = 0; i < 3; i++) {
      const itemX = x - w * 0.22 + i * w * 0.22, ih = 0.14 + ((index + i) % 2) * 0.06;
      roundedBox([M.accent, M.brass, M.leaf][(index + i) % 3], itemX, y - h * 0.31 + 0.035 + ih / 2, displayZ,
        0.10, ih, 0.065, 0.012, soft);
    }
  }
}

function serviceAndRoof(M, row, body, expanded, food) {
  const b = body.box, halfW = row.w / 2, halfD = row.d / 2, back = b.min[2];
  const side = b.max[0], acX = side + 0.08, acZ = back + 1.35;
  // One small wall-mounted condenser on the service side.
  box(M.metal, acX, 1.45, acZ, 0.16, 0.50, 0.72);
  cylinder(M.dark, side + 0.17, 1.45, acZ - 0.12, 0.14, 0.025, { axis: 'x', seg: 10, res: 0.1 });
  for (const dz of [-0.12, 0, 0.12]) box(M.trim, side + 0.185, 1.45, acZ + dz, 0.012, 0.29, 0.018);
  for (const dz of [-0.24, 0.24]) box(M.metal, side + 0.07, 1.16, acZ + dz, 0.07, 0.07, 0.09);
  // Rear downpipes follow the wall and end in a short outward elbow.
  for (const x of [-halfW + 0.12, halfW - 0.12]) {
    const px = Math.max(-side + 0.08, Math.min(side - 0.08, x));
    const pz = Math.max(-halfD + 0.05, back - 0.035), top = Math.min(3.45, row.h - 0.25);
    cylinder(M.metal, px, (0.12 + top) / 2, pz, 0.027, top - 0.12, tube);
    for (const y of [0.42, 1.65, top - 0.18]) box(M.metal, px, y, pz + 0.015, 0.09, 0.035, 0.07);
    cylinder(M.metal, px, 0.12, pz + 0.075, 0.027, 0.15, { ...tube, axis: 'z' });
  }
  // Roof hardware stays low and clear of the original raised lantern/monitor.
  if (expanded) {
    const tx = Math.min(halfW - 0.45, Math.max(0.7, row.w * 0.36)), tz = -Math.min(halfD - 0.55, row.d * 0.34);
    box(M.metal, tx, 3.82, tz, 0.40, 0.08, 0.42);
    cylinder(M.trim, tx, 4.09, tz, 0.20, 0.46, { ...tube, seg: 10 });
    for (const y of [3.94, 4.20, 4.34]) cylinder(M.brass, tx, y, tz, 0.205, 0.025, { ...tube, seg: 10 });
    cylinder(M.trim, tx, 4.35, tz, 0.10, 0.035, tube);
  } else {
    const x = row.w * 0.22, z = -row.d * 0.12, base = Math.min(row.h - 0.36, 3.65);
    cylinder(M.metal, x, base + 0.16, z, 0.105, 0.28, tube);
    cylinder(M.trim, x, base + 0.31, z, 0.15, 0.035, tube);
    for (const angle of [0, 90]) {
      const p = box(M.trim, x, base + 0.14, z, 0.25, 0.018, 0.022);
      // The two crossing louvres remain within the vent cap's original envelope.
      if (angle) { const a = angle * Math.PI / 180; for (let i = 0; i < p.positions.length; i += 3) {
        const dx = p.positions[i] - x, dz = p.positions[i + 2] - z;
        p.positions[i] = x + dx * Math.cos(a) - dz * Math.sin(a);
        p.positions[i + 2] = z + dx * Math.sin(a) + dz * Math.cos(a);
      } p.box = bounds(p.positions); }
    }
  }
}

function frontDetails(M, row, source, body, canopy, plaque, food, expanded, entry) {
  const halfW = row.w / 2, halfD = row.d / 2, b = body.box;
  // Hang the museum name on the original broad canopy or the round vestibule plaque.
  if (plaque && !canopy) {
    const [x, y] = center(plaque), [w, h] = dimensions(plaque), z = plaque.box.max[2] + 0.06;
    box(M.trim, x, y, plaque.box.max[2] + 0.03, w + 0.06, h + 0.06, 0.05);
    atlasTile(M.atlas, signRect(food, expanded, true), x, y, z, w - 0.03, h - 0.035);
  } else if (canopy) {
    const [cx, cy] = center(canopy), [cw] = dimensions(canopy), z = Math.min(canopy.box.max[2], halfD) - 0.015;
    const width = Math.min(food ? 3.35 : 3.45, cw * 0.58);
    frontSign(M, row, food, expanded, cx, cy, z, width, 0.42);
  }
  // Two framed exhibit posters sit on the original blank front wall, clear of
  // the existing posts, door and any vestibule projection.
  const posterZ = Math.min(b.max[2] + 0.065, halfD - 0.055);
  for (const [i, sx] of [-1, 1].entries()) {
    const x = sx * Math.min(row.w * 0.405, halfW - 0.48), y = 1.65, w = 0.56, h = 0.82;
    box(M.accent, x, y, posterZ - 0.025, w + 0.09, h + 0.10, 0.06);
    box(M.trim, x, y, posterZ + 0.005, w + 0.035, h + 0.045, 0.018);
    atlasTile(M.atlas, [(i + (food ? 2 : 0)) * 128, 256, 128, 128], x, y, posterZ + 0.016, w, h);
  }
  const plazaZ = Math.min(b.max[2] + 0.82, halfD - 0.52);
  const rightX = Math.min(halfW - 0.77, row.w * 0.36), leftX = -Math.min(halfW - 0.62, row.w * 0.38);
  bench(M, rightX, plazaZ);
  plant(M, leftX, Math.min(plazaZ + 0.05, halfD - 0.27), 0.84, true);
  bin(M, Math.max(-halfW + 0.22, -row.w * 0.22), Math.min(plazaZ + 0.06, halfD - 0.20));
  plant(M, Math.min(halfW - 0.26, row.w * 0.43), Math.min(plazaZ + 0.02, halfD - 0.27), 0.74, false);
}

export async function makeMuseum(row, food) {
  const expanded = row.short.includes('-b-v1');
  const source = sourcePieces(readGlb(`${ORIGINALS}/${row.short}.glb`));
  const { mats, M } = palette(food, expanded), halfW = row.w / 2, halfD = row.d / 2;
  const body = source.filter(p => p.sourceMaterial === 0 && near(p.sourceColor[0], 0.863) && dimensions(p)[1] > 2.8 && dimensions(p)[0] > row.w * 0.78 && dimensions(p)[2] > row.d * 0.50)
    .sort((a, b) => dimensions(b)[0] * dimensions(b)[1] * dimensions(b)[2] - dimensions(a)[0] * dimensions(a)[1] * dimensions(a)[2])[0];
  if (!body) throw Error(`Original museum shell missing for ${row.short}`);
  const canopy = source.find(p => p.sourceMaterial === 0 && near(p.sourceColor[0], 0.863) && dimensions(p)[0] > row.w * 0.62 && dimensions(p)[1] > 0.12 && dimensions(p)[1] < 0.28 && dimensions(p)[2] > 0.88 && center(p)[1] > 2.75 && center(p)[1] < 3.25);
  const signPanel = source.find(p => p.sourceMaterial === 1 && near(p.sourceColor[0], 0.138) && dimensions(p)[0] > 1.2 && dimensions(p)[1] > 0.6 && center(p)[1] > 2);

  for (const p of source) {
    const c = p.sourceColor, first = c[0];
    if (near(first, 0.122)) { p.material = M.roof; mapTexture(p); }
    else if (p.sourceMaterial === 0) {
      if (near(first, 0.578)) p.material = M.stone;
      else if (near(first, 0.947)) p.material = M.trim;
      else if (near(first, 0.863)) {
        const isCanopy = p === canopy;
        p.material = isCanopy ? M.trim : M.wall;
      } else p.material = M.trim;
    } else if (p.sourceMaterial === 1) {
      if (near(first, 0.138)) p.material = M.accent;
      else p.material = M.brass;
    } else if (p.sourceMaterial === 2) {
      p.material = near(first, 0.347) ? M.glass : near(first, 0.658) ? M.brass : M.trim;
    } else p.material = M.trim;
    allParts().push(p);
  }
  const entry = doorAndEntry(M, row, source, body, halfD, food, expanded);
  frameWindows(M, source);
  frontDetails(M, row, source, body, canopy, signPanel, food, expanded, entry);
  serviceAndRoof(M, row, body, expanded, food);
  if (![halfW, halfD].every(Number.isFinite)) throw Error('Invalid catalog dimensions');
  return { materials: mats, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
