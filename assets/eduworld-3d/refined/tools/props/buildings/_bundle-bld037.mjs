import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture, concreteTexture } from '../../style.mjs';
import { sourceParts, bounds } from './_bundle-bld037-source.mjs';

const NAMES = ['목재 건조 가마동', '펄프 제조 공장', '골판지 제조 공장', '산업용 종이 코팅 공장'];
const SUBS = ['동네 목공소 · 건조실', '깨끗한 섬유 · 자원 순환', '포장재 생산 · 출하 작업장', '종이 가공 · 품질 관리'];
const ACCENTS = ['#788e64', '#397f81', '#b87757', '#697ba0'];
const UNIT = c => [...c.map(n => n / 255), 1];
let sharedTextures;

async function textures() {
  sharedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${NAMES.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${ACCENTS[i]}"/><rect x="4" y="4" width="504" height="56" rx="4" fill="none" stroke="#f8f4e8" stroke-width="2"/><text x="256" y="32" fill="#fffaf0" font-family="WenQuanYi Zen Hei" font-size="27" font-weight="bold" text-anchor="middle">${name}</text><text x="256" y="51" fill="#fff4d5" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle">${SUBS[i]}</text></g>`).join('')}</svg>`, 512, 256),
    woodTexture('oak', { size: 128, seed: 370, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${['안전제일', '가동중', '73-1', '74-1', '75-1', '76-1', '건조실', '재활용', '출하', '품질검사', '소화기', '운전반', 'A-01', 'B-02', '종이', '주의'].map((label, i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})"><rect x="1" y="1" width="62" height="62" rx="4" fill="${i === 0 || i === 15 ? '#f0dea0' : '#f8f4e8'}" stroke="#78969a" stroke-width="2"/><path d="M12 17h40M12 46h40" stroke="#b2decd" stroke-width="3"/><text x="32" y="36" fill="#465b66" font-family="WenQuanYi Zen Hei" font-size="${label.length > 3 ? 12 : 15}" font-weight="bold" text-anchor="middle">${label}</text></g>`).join('')}</svg>`, 256, 256),
    concreteTexture(PALETTE.sand, { size: 128, seed: 371, joint: 1 }),
  ]);
  return sharedTextures;
}

function atlas(mat, tile, columns, rows, x, y, z, w, h, facing = '+z') {
  const part = decal(mat, x, y, z, w, h, facing), col = tile % columns, row = Math.floor(tile / columns);
  part.uvs = part.uvs.map((n, i) => i % 2 ? (row + 0.015 + n * 0.97) / rows : (col + 0.008 + n * 0.984) / columns);
  return part;
}

export default async function make(row) {
  const variant = Number(row.short.match(/mf-(\d+)/)[1]) - 73;
  const W = row.w, D = row.d, H = row.h;
  const parts = allParts(), imported = sourceParts(row.short), materials = [], mapped = new Map();
  const add = (name, color, extra = {}) => { materials.push({ name, ...(color ? { color: UNIT(color) } : {}), ...extra }); return materials.length - 1; };
  const m = {
    ivory: add('Warm ivory enamel', PALETTE.ivory), teal: add('Teal steel', PALETTE.teal),
    sage: add('Leaf green', PALETTE.sage), dark: add('Graphite rubber and grilles', PALETTE.charcoal),
    metal: add('Matte steel fittings', PALETTE.warmGrey), butter: add('Safety yellow', PALETTE.butter),
    clay: add('Terracotta pots', PALETTE.clay), mint: add('Mint paint', PALETTE.mint),
    sky: add('Clean blue instrument glass', PALETTE.sky), navy: add('Blue control panels', PALETTE.navy),
    peach: add('Coating line guards', PALETTE.peach), accent: add('Workshop accent', [PALETTE.sage, PALETTE.teal, PALETTE.clay, PALETTE.lilac][variant]),
    leaf: add('Planter foliage', PALETTE.sage.map(n => n * 0.68)),
    wood: add('Shared oak grain', null, { texture: 1 }), floor: add('Shared concrete floor', null, { texture: 3 }),
    sign: add('Shared Korean factory sign atlas', null, { texture: 0 }), label: add('Shared workshop labels', null, { texture: 2 }),
  };
  // Preserve source colors and solid glazing, including all original roof faces.
  for (const p of imported) {
    const key = `${p.sourceMaterial}:${p.originalColor.join(',')}`;
    if (!mapped.has(key)) {
      const metallic = p.sourcePbr.metallicFactor || 0, factor = p.sourcePbr.baseColorFactor || [1, 1, 1, 1];
      const color = p.originalColor.map((c, i) => c * factor[i] * (i < 3 && metallic > 0.3 ? 1 - metallic : 1));
      const entry = { name: p.sourceMaterial === 2 ? 'Original clean flat green glazing' : 'Preserved original finish ' + mapped.size, color };
      if (p.sourceAlpha === 'BLEND' || color[3] < 1) entry.alpha = 'blend';
      mapped.set(key, materials.push(entry) - 1);
    }
    p.material = mapped.get(key);
    const b = p.box, dx = b.max[0] - b.min[0], dy = b.max[1] - b.min[1];
    if (b.min[1] === 0 && dy < 0.13 && dx > W * 0.7) p.material = m.floor;
    if (p.originalColor[0] > 0.6 && p.originalColor[0] < 0.64 && dx > 0.3 && b.max[2] < D * 0.3) p.material = m.wood;
    if (dx > W * 0.7 && dy > 1.5 && p.originalColor[0] > 0.85 && p.originalColor[0] < 0.9) {
      // Only inward-facing triangles of the existing U-shaped wall get pale render.
      const inside = { positions: [], normals: [], uvs: [], indices: [], material: m.ivory };
      const outside = [];
      for (let t = 0; t < p.indices.length; t += 3) {
        const ids = p.indices.slice(t, t + 3), v = ids[0], normal = p.normals.slice(v * 3, v * 3 + 3);
        const cx = ids.reduce((s, i) => s + p.positions[i * 3], 0) / 3;
        const cz = ids.reduce((s, i) => s + p.positions[i * 3 + 2], 0) / 3;
        const inward = (normal[2] > 0.8 && cz < 0) || (normal[0] > 0.8 && cx < 0) || (normal[0] < -0.8 && cx > 0);
        if (!inward) { outside.push(...ids); continue; }
        for (const id of ids) { inside.indices.push(inside.positions.length / 3); inside.positions.push(...p.positions.slice(id * 3, id * 3 + 3)); inside.normals.push(...p.normals.slice(id * 3, id * 3 + 3)); inside.uvs.push(...p.uvs.slice(id * 2, id * 2 + 2)); }
      }
      p.indices = outside;
      if (inside.positions.length) { inside.box = bounds(inside.positions); parts.push(inside); }
    }
    parts.push(p);
  }
  const B = (mat, x, y, z, w, h, d) => box(mat, x, y, z, w, h, d);
  const C = (mat, x, y, z, r, len, axis = 'y', seg = 10) => cylinder(mat, x, y, z, r, len, { axis, seg, res: 10 });
  const label = (tile, x, y, z, w = 0.32, h = 0.22, face = '+z') => atlas(m.label, tile, 4, 4, x, y, z, w, h, face);
  const wall = imported.find(p => p.box.max[0] - p.box.min[0] > W * 0.7 && p.box.max[1] - p.box.min[1] > 1.5 && p.originalColor[0] > 0.85 && p.originalColor[0] < 0.9);
  const left = wall.box.min[0], right = wall.box.max[0], back = wall.box.min[2], front = wall.box.max[2], eave = wall.box.max[1];
  function roofAt(x, z, topFace = false) {
    let hit = topFace ? -Infinity : Infinity;
    for (const p of imported) for (let t = 0; t < p.indices.length; t += 3) {
      const [a, b, c] = p.indices.slice(t, t + 3).map(i => p.positions.slice(i * 3, i * 3 + 3));
      const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(det) < 1e-8) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
      const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
      if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
      const y = u * a[1] + v * b[1] + (1 - u - v) * c[1];
      if (y >= eave - 0.05) hit = topFace ? Math.max(hit, y) : Math.min(hit, y);
    }
    if (!Number.isFinite(hit)) throw Error('No roof over suspended fixture');
    return hit;
  }
  const roofFront = variant === 0 ? -0.174 : variant === 1 ? -0.249 : variant === 2 ? -0.225 : -0.237;
  const signX = variant === 1 ? 0.05 : 0.2, signW = variant === 1 ? 2.85 : Math.min(4.7, W * 0.48);
  // The narrow fascia follows the open roof edge; it never closes the cut-away.
  B(m.accent, signX, eave - 0.07, roofFront + 0.045, signW + 0.12, 0.42, 0.09);
  atlas(m.sign, variant, 1, 4, signX, eave - 0.07, roofFront + 0.093, signW, 0.36);
  for (const x of [signX - signW / 2 + 0.08, signX + signW / 2 - 0.08]) B(m.metal, x, eave - 0.07, roofFront + 0.099, 0.025, 0.025, 0.008);

  // Existing entry portal, canopy and inset door stay in their source locations.
  const ex = row.entrance.x, dz = front + 0.15;
  B(m.ivory, ex, 0.065, front + 0.2, 1.14, 0.045, 0.35);
  B(m.butter, ex, 0.09, front + 0.37, 1.12, 0.012, 0.035);
  label(variant + 2, ex - 0.36, 1.41, front + 0.089, 0.22, 0.14);
  label(1, ex + 0.08, 1.18, dz + 0.009, 0.29, 0.16);
  B(m.metal, ex + 0.53, 1.37, front + 0.11, 0.11, 0.24, 0.08);
  B(m.butter, ex + 0.53, 1.37, front + 0.157, 0.085, 0.17, 0.018);
  // Alternating small stripes on the top of the original canopy.
  for (let i = 0; i < 7; i++) B(i % 2 ? m.accent : m.ivory, ex - 0.57 + i * 0.19, 1.804, front + 0.19, 0.185, 0.008, 0.44);
  B(m.ivory, ex, 1.682, front + 0.433, 1.33, 0.06, 0.028);

  function plant(x, z, scale = 1) {
    C(m.clay, x, 0.12 + 0.12 * scale, z, 0.14 * scale, 0.24 * scale);
    C(m.dark, x, 0.12 + 0.24 * scale, z, 0.12 * scale, 0.018);
    const soil = 0.12 + 0.24 * scale - 0.005;
    for (const [dx, dz, h] of [[0, 0, 0.43], [-0.08, 0.03, 0.34], [0.08, -0.03, 0.38]]) {
      C(m.leaf, x + dx * scale, soil + h * scale / 2, z + dz * scale, 0.018 * scale, h * scale, 'y', 6);
      for (const side of [-1, 1]) {
        const cy = soil + h * scale * 0.72;
        const leaf = roundedBox(m.leaf, x + dx * scale + side * 0.065 * scale, cy, z + dz * scale, 0.18 * scale, 0.065 * scale, 0.1 * scale, 0.025 * scale, { seg: 1, res: 10 });
        transform(leaf, { rotZ: side * 32, about: [x + dx * scale, cy, z + dz * scale] });
      }
    }
  }
  function bench(x, z, len = 1.3) {
    for (const dx of [-len * 0.33, len * 0.33]) B(m.navy, x + dx, 0.31, z, 0.09, 0.38, 0.38);
    for (const dz of [-0.13, 0, 0.13]) B(m.wood, x, 0.525, z + dz, len, 0.055, 0.11);
    for (const dx of [-len * 0.38, len * 0.38]) B(m.navy, x + dx, 0.7, z - 0.17, 0.055, 0.45, 0.055);
    B(m.wood, x, 0.83, z - 0.17, len, 0.14, 0.055);
  }
  plant(ex + 1.02, front - 0.12, 0.8);
  const bx = variant === 1 ? -1.25 : right - 0.85;
  bench(bx, front - 0.33, variant === 1 ? 1.05 : 1.25);
  if (variant !== 1) plant(right - 0.35, front - 0.2, 0.75);
  const binX = variant === 1 ? -0.2 : left + 0.4;
  B(m.accent, binX, 0.39, front - 0.24, 0.3, 0.54, 0.31);
  B(m.ivory, binX, 0.67, front - 0.24, 0.33, 0.055, 0.34);
  label(7, binX, 0.42, front - 0.078, 0.2, 0.19);

  // Rear services occupy the original wall recess, within the catalog envelope.
  const acx = right - 1.05, acz = back - 0.11;
  B(m.ivory, acx, 0.66, acz, 0.82, 0.48, 0.18);
  for (const dx of [-0.29, 0.29]) B(m.navy, acx + dx, 0.397, acz, 0.07, 0.05, 0.22);
  C(m.dark, acx + 0.16, 0.66, acz - 0.097, 0.17, 0.014, 'z', 12);
  for (let i = -2; i <= 2; i++) B(m.metal, acx + 0.16, 0.66 + i * 0.052, acz - 0.104, 0.32, 0.013, 0.012);
  for (let i = 0; i < 4; i++) B(m.metal, acx - 0.25, 0.54 + i * 0.075, acz - 0.102, 0.15, 0.012, 0.015);
  C(m.metal, right - 0.17, eave / 2 + 0.08, back - 0.11, 0.037, eave - 0.2);
  for (const y of [0.45, eave - 0.35]) B(m.ivory, right - 0.17, y, back - 0.11, 0.11, 0.035, 0.11);
  label(0, (left + right) / 2, 0.7, back - 0.121, 0.6, 0.35, '-z');
  // Supplies on the inward sills stay behind the original flat green panes.
  const panes = imported.filter(p => p.sourceMaterial === 2 && p.box.max[1] < 2.5);
  for (const p of panes) {
    const cx = (p.box.min[0] + p.box.max[0]) / 2, yy = p.box.min[1] + 0.11;
    B(m.ivory, cx, yy - 0.04, back + 0.14, 0.66, 0.045, 0.22);
    for (let j = 0; j < 3; j++) B(j % 2 ? m.accent : m.butter, cx - 0.2 + j * 0.12, yy + 0.09, back + 0.12, 0.075, 0.2 + j * 0.025, 0.12);
  }
  // Small suspended work lights touch the existing roof underside.
  for (const x of [-0.9, 1.0]) {
    const bottom = eave - 0.18, top = roofAt(x, -0.8) + 0.006;
    B(m.metal, x, (top + bottom) / 2, -0.8, 0.035, top - bottom, 0.035);
    B(m.ivory, x, eave - 0.21, -0.8, 0.7, 0.07, 0.15);
    B(m.butter, x, eave - 0.251, -0.8, 0.59, 0.014, 0.1);
  }
  // Safety lane follows the open factory floor, not the street outside its bounds.
  for (let i = 0; i < 8; i++) B(m.butter, -0.8 + i * 0.48, 0.124, front - 0.52, 0.27, 0.008, 0.035);

  // Compact exhaust hoods sit beside the original curved and monitor roofs.
  // Individually sized feet meet the curved surface without altering its form.
  if (variant >= 2) {
    const vx = variant === 2 ? 4.55 : 3.8, vz = -1.35;
    const baseY = Math.max(roofAt(vx - 0.23, vz, true), roofAt(vx + 0.23, vz, true)) + 0.045;
    for (const dx of [-0.23, 0.23]) for (const dz of [-0.15, 0.15]) {
      const bottom = roofAt(vx + dx, vz + dz, true) - 0.006, top = baseY - 0.01;
      C(m.metal, vx + dx, (bottom + top) / 2, vz + dz, 0.024, top - bottom, 'y', 6);
    }
    B(m.metal, vx, baseY, vz, 0.6, 0.03, 0.46);
    B(m.accent, vx, baseY + 0.105, vz, 0.48, 0.18, 0.36);
    roundedBox(m.ivory, vx, baseY + 0.215, vz, 0.62, 0.05, 0.48, 0.018, { seg: 1, res: 10 });
    for (let j = 0; j < 3; j++) decal(m.navy, vx, baseY + 0.065 + j * 0.042, vz + 0.183, 0.35, 0.016, '+z');
  }

  function consoleAt(x, z, y = 0.12) {
    B(m.accent, x, y + 0.39, z, 0.53, 0.78, 0.38);
    B(m.ivory, x, y + 0.79, z, 0.57, 0.08, 0.43);
    B(m.navy, x, y + 0.59, z + 0.197, 0.43, 0.27, 0.025);
    B(m.sky, x - 0.06, y + 0.62, z + 0.214, 0.22, 0.15, 0.008);
    for (let i = 0; i < 3; i++) C(i === 2 ? m.clay : m.butter, x + 0.135, y + 0.52 + i * 0.072, z + 0.219, 0.019, 0.016, 'z', 6);
    label(11, x, y + 0.25, z + 0.198, 0.3, 0.17);
  }
  function roller(x, y, z, length = 1.5, r = 0.18, mat = m.ivory) { C(mat, x, y, z, r, length, 'x', 12); C(m.navy, x - length / 2 - 0.035, y, z, r * 0.37, 0.08, 'x', 8); C(m.navy, x + length / 2 + 0.035, y, z, r * 0.37, 0.08, 'x', 8); }
  function table(x, z, width, depth = 0.72) {
    for (const dx of [-width / 2 + 0.08, width / 2 - 0.08]) for (const dz of [-depth / 2 + 0.06, depth / 2 - 0.06]) B(m.navy, x + dx, 0.53, z + dz, 0.075, 0.82, 0.075);
    B(m.ivory, x, 0.97, z, width, 0.08, depth);
  }
  function gauge(x, y, z) {
    C(m.metal, x, y, z, 0.11, 0.036, 'z', 12);
    C(m.ivory, x, y, z + 0.022, 0.087, 0.008, 'z', 12);
    const needle = B(m.navy, x, y + 0.019, z + 0.029, 0.013, 0.08, 0.006);
    transform(needle, { rotZ: -32, about: [x, y, z + 0.029] });
  }
  function stool(x, z) {
    for (const dx of [-0.13, 0.13]) for (const dz of [-0.13, 0.13]) B(m.navy, x + dx, 0.335, z + dz, 0.04, 0.43, 0.04);
    roundedBox(m.wood, x, 0.59, z, 0.4, 0.08, 0.4, 0.018, { seg: 1, res: 10 });
  }
  // Individual factory processes, in the original open work rooms.
  if (variant === 0) {
    for (const y of [0.79, 1.255, 1.72]) for (let j = 0; j < 3; j++) B(m.wood, -3.18, y, -0.23 + j * 0.32, 1.68, 0.065, 0.23);
    // Stacked kiln chamber with a readable, recessed loading face.
    roundedBox(m.accent, 0.48, 0.92, -0.35, 2.3, 1.6, 1.5, 0.035, { seg: 1, res: 10 });
    B(m.navy, 0.48, 0.91, 0.411, 1.93, 1.27, 0.035);
    B(m.ivory, 0.48, 0.91, 0.435, 1.76, 1.1, 0.025);
    for (let i = 0; i < 5; i++) B(m.wood, 0.48, 0.52 + i * 0.18, 0.457, 1.51, 0.115, 0.025);
    for (const dx of [-0.77, 0.77]) B(m.metal, 0.48 + dx, 0.91, 0.477, 0.065, 1.03, 0.04);
    label(6, 0.48, 1.53, 0.439, 0.6, 0.22);
    B(m.metal, -0.26, 1.53, 0.453, 0.25, 0.25, 0.024);
    gauge(-0.26, 1.53, 0.478);
    consoleAt(2.25, 0.13);
    table(2.63, -1.12, 1.2, 0.5);
    B(m.wood, 2.63, 1.04, -1.12, 0.85, 0.065, 0.33);
    B(m.navy, 2.88, 1.07, -1.18, 0.045, 0.13, 0.04);
    B(m.navy, 2.88, 1.22, -1.18, 0.28, 0.22, 0.055);
    B(m.sky, 2.88, 1.22, -1.148, 0.23, 0.16, 0.008);
    stool(3.0, -0.45);
    for (const x of [-2.4098, 1.8542]) C(m.ivory, x, H - 0.04, -1.181, 0.215, 0.06, 'y', 12);
    const top = roofAt(0.48, -0.8) + 0.01;
    C(m.metal, 0.48, (top + 1.715) / 2, -0.8, 0.13, top - 1.715, 'y', 10);
  } else if (variant === 1) {
    // Existing three tanks and their conical and flat lids remain unchanged.
    for (const [x, y, z] of [[-3.19, 2.4, 0.756], [2.37, 1.82, 1.4855], [3.69, 1.1, 1.393]]) {
      B(m.ivory, x, y, z, 0.36, 0.4, 0.025); label(12, x, y, z + 0.016, 0.3, 0.26);
    }
    // Ladder, inspection windows and connected pipework on the tall vessel.
    for (const dx of [-0.16, 0.16]) C(m.metal, -3.19 + dx, 1.86, 0.804, 0.022, 2.65);
    for (let j = 0; j < 9; j++) C(m.metal, -3.19, 0.62 + j * 0.28, 0.804, 0.022, 0.35, 'x', 6);
    for (const dx of [-0.16, 0.16]) for (const y of [0.7, 2.71]) B(m.metal, -3.19 + dx, y, 0.756, 0.055, 0.045, 0.13);
    gauge(2.37, 1.23, 1.488);
    C(m.mint, -1.35, 0.62, 0.25, 0.064, 2.5, 'x', 10);
    C(m.mint, -2.6, 0.58, 0.05, 0.064, 0.4, 'z', 10);
    C(m.teal, -0.12, 0.72, 0.25, 0.1, 0.25, 'y', 8);
    C(m.clay, -0.12, 0.86, 0.25, 0.15, 0.035, 'y', 8);
    for (const x of [-2.32, -0.9]) B(m.navy, x, 0.35, 0.25, 0.09, 0.46, 0.14);
    C(m.mint, 0.65, 0.65, 0.15, 0.47, 0.6, 'y', 16);
    C(m.ivory, 0.65, 0.953, 0.15, 0.4, 0.018, 'y', 16);
    C(m.mint, 0.1, 0.62, 0.25, 0.064, 0.4, 'x', 10);
    for (const dx of [-0.31, 0.31]) B(m.navy, 0.65 + dx, 0.245, 0.15, 0.09, 0.25, 0.26);
    for (const dx of [-0.5, 0.5]) B(m.teal, 0.65 + dx, 0.85, 0.15, 0.07, 0.5, 0.08);
    B(m.teal, 0.65, 1.08, 0.15, 1.1, 0.07, 0.14);
    C(m.navy, 0.65, 1.22, 0.15, 0.13, 0.22, 'y', 10);
    C(m.metal, 0.65, 1.01, 0.15, 0.027, 0.25, 'y', 8);
    consoleAt(-0.9, 0.92);
    table(0.48, -1.02, 1.3);
    for (let j = 0; j < 4; j++) B(m.ivory, 0.16 + j * 0.21, 1.07, -1.02, 0.16, 0.12, 0.34);
  } else if (variant === 2) {
    // Original left press and right dispatch shelves stay fully visible.
    table(-0.1, 0.24, 3.8, 0.94);
    for (let j = 0; j < 7; j++) C(j % 2 ? m.metal : m.ivory, -1.56 + j * 0.48, 1.07, 0.24, 0.07, 0.86, 'z', 12);
    for (const x of [-1.2, 0, 1.15]) { B(m.wood, x, 1.205, 0.24, 0.65, 0.13, 0.6); B(m.butter, x, 1.2775, 0.24, 0.045, 0.015, 0.61); }
    consoleAt(-2.4, 0.64);
    label(0, -4.464, 2.42, 0.981, 0.77, 0.15);
    // Tape and printed labels refine each original shipping carton.
    for (const p of imported.filter(p => p.originalColor[0] > 0.6 && p.originalColor[0] < 0.64 && p.box.max[0] - p.box.min[0] > 0.3)) {
      const x = (p.box.min[0] + p.box.max[0]) / 2, y = (p.box.min[1] + p.box.max[1]) / 2, z = p.box.max[2];
      B(m.butter, x, y, z + 0.007, 0.055, 0.5, 0.012); label(8, x - 0.12, y + 0.06, z + 0.015, 0.17, 0.13);
    }
    for (const x of [3.3, 3.8, 4.3]) B(m.butter, x, 0.309, 1.87, 0.18, 0.018, 0.5);
    // An open carton and its hinged flaps leave the packing work visible.
    B(m.wood, 1.72, 0.1325, 1.1, 0.56, 0.025, 0.52);
    for (const dx of [-0.2675, 0.2675]) B(m.wood, 1.72 + dx, 0.38, 1.1, 0.025, 0.5, 0.52);
    for (const dz of [-0.2475, 0.2475]) B(m.wood, 1.72, 0.38, 1.1 + dz, 0.51, 0.5, 0.025);
    for (const side of [-1, 1]) {
      const flap = B(m.wood, 1.72 + side * 0.36, 0.63, 1.1, 0.2, 0.025, 0.52);
      transform(flap, { rotZ: -side * 20, about: [1.72 + side * 0.26, 0.63, 1.1] });
    }
    B(m.ivory, 1.72, 0.23, 1.1, 0.4, 0.17, 0.34);
    label(8, 1.72, 0.38, 1.367, 0.3, 0.19);
  } else {
    // Keep the raised monitor roof; add trim without replacing its green glass.
    for (const x of [-2.39, -1.2, 0, 1.2, 2.39]) B(m.ivory, x, 3.19, -0.504, 0.035, 0.43, 0.025);
    table(0.75, 0.15, 4.15, 1.05);
    for (const [z, y] of [[-0.13, 1.22], [0.3, 1.22], [0.64, 1.08]]) roller(0.75, y, z, 3.68, z === 0.64 ? 0.12 : 0.2);
    for (const x of [-1.33, 2.83]) { B(m.peach, x, 1.07, 0.15, 0.17, 0.66, 1.12); B(m.butter, x, 1.425, 0.15, 0.2, 0.05, 1.15); }
    B(m.ivory, 0.75, 1.424, 0.13, 3.6, 0.008, 0.35);
    consoleAt(3.38, 0.35);
    table(3.78, -1.1, 1.5, 0.6);
    for (let i = 0; i < 3; i++) {
      B(m.ivory, 3.45 + i * 0.28, 1.04 + i * 0.016, -1.1, 0.25, 0.08, 0.42);
      decal([m.mint, m.butter, m.peach][i], 3.45 + i * 0.28, 1.082 + i * 0.016, -1.1, 0.19, 0.32, 'up');
    }
    stool(4.05, -0.48);
    C(m.navy, 2.99, 1.16, 0.15, 0.15, 0.24, 'x', 12);
    C(m.metal, 3.12, 1.16, 0.15, 0.12, 0.035, 'x', 12);
    for (const p of imported.filter(p => p.originalColor[0] > 0.6 && p.originalColor[0] < 0.64 && p.box.max[0] - p.box.min[0] > 0.3)) {
      const x = (p.box.min[0] + p.box.max[0]) / 2, y = (p.box.min[1] + p.box.max[1]) / 2, z = p.box.max[2];
      B(m.butter, x, y, z + 0.007, 0.05, 0.5, 0.012); label(14, x + 0.12, y, z + 0.015, 0.17, 0.14);
    }
  }
  // Source float precision is normalized to the exact catalog bounds, not to an
  // approximate roof or a new ground plinth. All added detail stays inside them.
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) if (!p.decal) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const target = [W, H, D], scale = target.map((n, k) => n / (max[k] - min[k]));
  if (scale.some(n => Math.abs(n - 1) > 0.002)) throw Error(`Detail exceeds source envelope: ${scale}`);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
    p.box = bounds(p.positions);
  }
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
