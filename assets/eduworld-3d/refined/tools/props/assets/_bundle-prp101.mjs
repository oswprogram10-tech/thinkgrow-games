// Six closed library cupboards. Front is +z; dimensions and hardware positions follow
// each original. The source GLBs have white material factors: their actual finishes
// are in COLOR_0. These records were sampled independently from all six originals.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const SOURCE = {
  'interior-200-double-door-cabinet-001-v1': {
    type: 'cabinet', sx: 1, shelves: 2,
    wood: [0.63075715, 0.45641103, 0.27467731], ivory: [0.838799, 0.78353781, 0.66538727],
    paint: [0.47353148, 0.59720176, 0.63759685], metal: [0.36130562, 0.462077, 0.48514995],
  },
  'interior-200-double-door-cabinet-003-v1': {
    type: 'cabinet', sx: 1.06, shelves: 4,
    wood: [0.63075715, 0.45641103, 0.27467731], ivory: [0.838799, 0.78353781, 0.66538727],
    paint: [0.67244315, 0.50288647, 0.57112485], metal: [0.36130562, 0.462077, 0.48514995],
  },
  'interior-200-double-door-cabinet-002-v1': {
    type: 'cabinet', sx: 0.96, shelves: 3,
    wood: [0.63075715, 0.45641103, 0.27467731], ivory: [0.838799, 0.78353781, 0.66538727],
    paint: [0.53327638, 0.59720176, 0.39157248], metal: [0.36130562, 0.462077, 0.48514995],
  },
  'interior-200-traditional-mungap-001-v1': {
    type: 'mungap', sx: 1, doors: 3,
    wood: [0.63075715, 0.45641103, 0.27467731], ivory: [0.838799, 0.78353781, 0.66538727],
    paint: [0.47353148, 0.59720176, 0.63759685], metal: [0.36130562, 0.462077, 0.48514995],
  },
  'interior-200-traditional-mungap-003-v1': {
    type: 'mungap', sx: 1.06, doors: 5,
    wood: [0.63075715, 0.45641103, 0.27467731], ivory: [0.838799, 0.78353781, 0.66538727],
    paint: [0.67244315, 0.50288647, 0.57112485], metal: [0.36130562, 0.462077, 0.48514995],
  },
  'interior-200-traditional-mungap-002-v1': {
    type: 'mungap', sx: 0.96, doors: 4,
    wood: [0.63075715, 0.45641103, 0.27467731], ivory: [0.838799, 0.78353781, 0.66538727],
    paint: [0.53327638, 0.59720176, 0.39157248], metal: [0.36130562, 0.462077, 0.48514995],
  },
};

const M = { wood: 0, ivory: 1, paint: 2, metal: 3, dark: 4, route: 5, grain: 6, felt: 7, brass: 8, label: 9 };
const linear = (v) => v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
const factor = (rgb, textureBase, shade = 1) => [...rgb.map((v, k) => v * shade / linear(textureBase[k])), 1];
const colour = (rgb) => [...rgb.map(linear), 1];
const small = { seg: 1, res: 2, uv: 0.5 };

function timber(x, y, z, w, h, d, r = 0.004, vertical = false) {
  const p = roundedBox(M.wood, x, y, z, w, h, d, r, { seg: 1, res: 0.6, uv: 0.85 });
  if (vertical) for (let i = 0; i < p.uvs.length; i += 2) [p.uvs[i], p.uvs[i + 1]] = [p.uvs[i + 1], p.uvs[i]];
  return p;
}

// A rounded, flat filled patch or narrow routed line. Flat details are marked as
// decals so the occlusion baker does not treat their bounding boxes as solid boards.
function roundFace(mat, x, y, z, w, h, r, line = 0) {
  const path = (inset) => {
    const a = w / 2 - inset, b = h / 2 - inset, rad = Math.max(0.0001, r - inset), out = [];
    for (const [sx, sy, start] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
      for (let i = 0; i <= 3; i++) {
        const t = (start + i * 30) * Math.PI / 180;
        out.push([x + sx * (a - rad) + Math.cos(t) * rad, y + sy * (b - rad) + Math.sin(t) * rad, z]);
      }
    }
    return out;
  };
  const outside = path(0), inside = line ? path(line) : [[x, y, z]], ps = [...outside, ...inside], indices = [];
  for (let i = 0; i < outside.length; i++) {
    const k = (i + 1) % outside.length;
    if (line) indices.push(i, k, outside.length + k, i, outside.length + k, outside.length + i);
    else indices.push(outside.length, i, k);
  }
  const p = { material: mat, positions: ps.flat(), normals: ps.flatMap(() => [0, 0, 1]),
    uvs: ps.flatMap(([a, b]) => [a / 0.5, b / 0.5]), indices, decal: true,
    box: { min: [x - w / 2, y - h / 2, z - 0.001], max: [x + w / 2, y + h / 2, z + 0.001] } };
  allParts().push(p);
  return p;
}

function disk(mat, x, y, z, r, facing = '+z', slot = false) {
  const p = decal(mat, x, y, z, 2 * r, 2 * r, facing);
  const frame = facing === '+z' ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] :
    facing === '-z' ? [[-1, 0, 0], [0, 1, 0], [0, 0, -1]] :
      facing === '+x' ? [[0, 0, -1], [0, 1, 0], [1, 0, 0]] : [[0, 0, 1], [0, 1, 0], [-1, 0, 0]];
  const at = (a, b) => [x, y, z].map((v, k) => v + frame[0][k] * a + frame[1][k] * b);
  p.positions = [x, y, z]; p.normals = [...frame[2]]; p.uvs = [0.5, 0.5]; p.indices = [];
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, u = Math.cos(a), v = Math.sin(a);
    p.positions.push(...at(u * r, v * r)); p.normals.push(...frame[2]); p.uvs.push(u * 0.5 + 0.5, v * 0.5 + 0.5);
    p.indices.push(0, i + 1, (i + 1) % 12 + 1);
  }
  if (slot) {
    const n = frame[2], c = [x, y, z].map((v, k) => v + n[k] * 0.00025);
    decal(M.dark, ...c, r * 1.15, Math.min(0.0014, r * 0.24), facing);
  }
}

function label(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.label, x, y, z, w, h, facing), col = tile % 4, row = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col + 0.025 + p.uvs[i] * 0.95) / 4;
    p.uvs[i + 1] = (row + 0.025 + p.uvs[i + 1] * 0.95) / 4;
  }
}

function handle(x, y, face, front, length, horizontal) {
  const radius = 0.0065, z = front - radius, span = length - radius * 2;
  const ends = [-1, 1].map((s) => [x + (horizontal ? s * span / 2 : 0), y + (horizontal ? 0 : s * span / 2)]);
  for (const [a, b] of ends) {
    disk(M.metal, a, b, face + 0.0015, 0.0115);
    cylinder(M.metal, a, b, (face + z) / 2, 0.004, z - face, { axis: 'z', seg: 8, caps: false, res: 1 });
  }
  cylinder(M.metal, x, y, z, radius, length, { axis: horizontal ? 'x' : 'y', seg: 8, bevel: 0.0013, res: 1 });
}

function hinge(x, y, face, traditional) {
  roundedBox(traditional ? M.brass : M.metal, x + 0.005, y, face + 0.002, 0.021, 0.034, 0.004, 0.002, small);
  cylinder(M.metal, x - 0.005, y, face + 0.0045, 0.0033, 0.043, { seg: 8, res: 1 });
  for (const s of [-1, 1]) disk(M.metal, x + 0.009, y + s * 0.01, face + 0.0042, 0.0032, '+z', true);
}

function keyhole(x, y, face) {
  disk(M.brass, x, y, face + 0.002, 0.0105);
  disk(M.dark, x, y + 0.001, face + 0.0023, 0.0026);
  roundFace(M.dark, x, y - 0.0023, face + 0.0024, 0.0028, 0.006, 0.0012);
}

function cabinet(row, source) {
  const { w: W, d: D, h: H } = row, sz = D / 0.488, t = 0.045 * source.sx;
  const back = -D / 2, front = 0.176 * sz, depth = front - back, z = (back + front) / 2;
  const ys = Array.from({ length: source.shelves + 1 }, (_, i) => 0.0225 + i * (H - 0.045) / source.shelves);
  // Ivory shelves remain ivory on the top, base, and exposed shelf edges. Wood
  // stays on the sides, back, and centre partition; no overlapping coplanar panels.
  for (const y of ys.slice(0, -1)) roundedBox(M.ivory, 0, y, z + 0.002, W, 0.045, depth - 0.004, 0.005, { seg: 1, res: 0.6, uv: 0.8 });
  const edge = 0.009 * source.sx, seam = 0.012 * source.sx, topW = (W - edge * 2 - seam) / 2;
  for (const s of [-1, 1]) {
    roundedBox(M.ivory, s * (seam / 2 + topW / 2), H - 0.0225, z + 0.002, topW, 0.045, depth - 0.004, 0.003, { seg: 1, res: 0.6, uv: 0.8 });
    timber(s * (W / 2 - edge / 2), H - 0.0225, z + 0.002, edge, 0.045, depth - 0.004, 0.003);
  }
  timber(0, H - 0.0225, z + 0.002, seam, 0.045, depth - 0.004, 0.003);
  for (let i = 0; i < ys.length - 1; i++) {
    const lo = ys[i] + 0.0225, hi = ys[i + 1] - 0.0225;
    for (const s of [-1, 1]) timber(s * (W / 2 - t / 2 - 0.001), (lo + hi) / 2, z, t, hi - lo, depth - 0.002, 0.003, true);
  }
  // The original back is wood, including behind the shelf joints. Recess the
  // ivory shelves slightly instead of turning those rear faces into ivory bars.
  timber(0, H / 2, back + 0.0225 * sz, W - 2 * t, H - 0.012, 0.045 * sz, 0.003);
  timber(0, H / 2, z, t, H - 0.09, depth - 0.003, 0.003, true);
  const face = 0.2055 * sz, dw = W / 2 - 0.025 * source.sx, dh = H - 0.025;
  for (let i = 0; i < 2; i++) {
    const x = (i - 0.5) * W / 2, hx = x + dw * 0.28174;
    roundedBox(M.paint, x, H / 2, 0.188 * sz, dw, dh, 0.035 * sz, 0.008, { seg: 2, res: 0.38, uv: 0.65 });
    roundFace(M.route, x, H / 2, face + 0.0007, dw - 0.048, dh - 0.055, 0.014, 0.0022);
    handle(hx, H / 2, face, D / 2, 0.15, false);
    for (const y of [H * 0.22, H * 0.78]) hinge(x - dw / 2 + 0.009, y, face, false);
    keyhole(hx, H / 2 - 0.115, face);
    label(i, x, H * 0.795, face + 0.001, 0.166, 0.070);
    for (let j = 0; j < 3; j++) roundFace(M.route, x, 0.100 + j * 0.020, face + 0.0008, 0.116, 0.0055, 0.0026);
    if (i === 1) for (let j = 0; j < 2; j++) roundFace(M.wood, x + dw / 2 - 0.022 - j * 0.009, 0.031 + j * 0.003, face + 0.0009, 0.007, 0.0014, 0.0006);
  }
  // Flush shelf fixings, side edge banding, and a small rear inventory label.
  for (const s of [-1, 1]) for (const y of ys.slice(1, -1)) for (const q of [-1, 1]) {
    disk(M.metal, s * (W / 2 - 0.0005), y, z + q * depth * 0.32, 0.005, s > 0 ? '+x' : '-x', true);
  }
  label(7, -W * 0.25, H * 0.78, back - 0.0005, 0.135, 0.063, '-z');
  for (const y of ys.slice(1, -1)) decal(M.ivory, 0, y, back - 0.0004, W - 2 * t - 0.005, source.shelves === 4 ? 0.004 : 0.0025, '-z');
  for (const x of [-W * 0.36, W * 0.36]) for (const y of [H * 0.20, H * 0.80]) {
    disk(M.metal, x, y, back - 0.0005, 0.004, '-z', true);
  }
}

function mungap(row, source) {
  const { w: W, d: D, h: H } = row, sx = source.sx, sz = D / 0.438;
  const bw = W - 0.08 * sx, bd = 0.35 * sz, z = -0.024 * sz, t = 0.045 * sx, n = source.doors;
  const back = z - bd / 2, face = 0.1805 * sz;
  for (const y of [0.1525, 0.5875]) roundedBox(M.ivory, 0, y, z + 0.002, bw - 0.004, 0.045, bd - 0.004, 0.004, { seg: 1, res: 0.65, uv: 0.8 });
  timber(0, 0.37, back + 0.0225 * sz, bw - 2 * t, 0.468, 0.045 * sz);
  for (const s of [-1, 1]) timber(s * (bw / 2 - t / 2), 0.37, z, t, 0.468, bd, 0.004, true);
  for (let i = 1; i < n; i++) timber(-bw / 2 + i * bw / n, 0.37, z, t, 0.390, bd - 0.002, 0.003, true);
  // The original's substantial warm-tan cap and four short block feet.
  roundedBox(M.wood, 0, H - 0.03, z, W, 0.06, 0.39 * sz, 0.012, { seg: 2, res: 0.4, uv: 0.85 });
  for (const x of [-0.56 * sx, 0.56 * sx]) for (const q of [-0.134 * sz, 0.086 * sz]) {
    timber(x, 0.068, q, 0.10 * sx, 0.124, 0.10 * sz, 0.004, true);
    roundedBox(M.felt, x, 0.003, q, 0.094 * sx, 0.006, 0.094 * sz, 0.002, small);
    if (q > 0) disk(M.grain, x, 0.081, q + 0.05 * sz + 0.0005, 0.0055);
  }
  const dw = bw / n - 0.025 * sx;
  for (let i = 0; i < n; i++) {
    const x = -bw / 2 + (i + 0.5) * bw / n;
    roundedBox(M.paint, x, 0.37, 0.163 * sz, dw, 0.455, 0.035 * sz, 0.007, { seg: 1, res: 0.55, uv: 0.65 });
    roundFace(M.route, x, 0.37, face + 0.0007, dw - 0.038, 0.414, 0.012, 0.0019);
    handle(x, 0.37, face, D / 2, Math.min(0.16 * sx, dw * 0.48), true);
    for (const y of [0.227, 0.512]) hinge(x - dw / 2 + 0.009, y, face, true);
    label(2 + i, x, 0.493, face + 0.001, Math.min(0.112, dw * 0.48), 0.045);
    if (i === Math.floor(n / 2)) keyhole(x, 0.318, face);
    if (i === n - 1) for (let j = 0; j < 2; j++) roundFace(M.wood, x + dw / 2 - 0.017 - j * 0.008, 0.157 + j * 0.0025, face + 0.0009, 0.006, 0.0012, 0.0005);
  }
  // End-grain pegs on the cap's front edge, plus discreet side and rear fasteners.
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
    roundFace(M.grain, s * (W / 2 - 0.030 - j * 0.024), H - 0.030, 0.171 * sz + 0.0007, 0.009, 0.025, 0.001);
  }
  for (const s of [-1, 1]) for (const y of [0.205, 0.535]) {
    disk(M.brass, s * (bw / 2 + 0.0005), y, z + bd * 0.28, 0.0045, s > 0 ? '+x' : '-x', true);
  }
  label(13, -bw * 0.28, 0.48, back - 0.0005, 0.125, 0.058, '-z');
  for (const y of [0.138, 0.602]) decal(M.ivory, 0, y, back - 0.0004, bw - 2 * t - 0.005, 0.003, '-z');
  for (const x of [-bw * 0.38, bw * 0.38]) for (const y of [0.207, 0.534]) disk(M.brass, x, y, back - 0.0005, 0.004, '-z', true);
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    woodTexture({ ...WOODS.oak, grain: 0.014 }, { size: 256, seed: 101, marks: true }),
    paintTexture(PALETTE.white, { size: 128, seed: 101, chips: 1 }),
    metalTexture(PALETTE.steel, { size: 64, seed: 101 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${[
      ['학습 자료', '01 · 우리 반'], ['만들기', '02 · 차곡차곡'], ['문구', '01'], ['한지', '02'],
      ['색종이', '03'], ['도구', '04'], ['소품', '05'], ['교구 보관', '사용 후 제자리'],
      ['01', ''], ['02', ''], ['03', ''], ['04', ''], ['05', ''], ['목제 가구', '오래오래 함께'],
      ['차곡차곡', ''], ['조심조심', ''],
    ].map(([title, sub], i) => {
      const x = i % 4 * 128, y = Math.floor(i / 4) * 64;
      return `<g transform="translate(${x},${y})"><rect width="128" height="64" fill="#f8f4e8"/><rect x="5" y="5" width="118" height="54" rx="6" fill="none" stroke="#c9ac77" stroke-width="1.5"/><text x="64" y="${sub ? 29 : 40}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${title.length > 4 ? 19 : 23}" fill="#66523e">${title}</text>${sub ? `<text x="64" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#857461">${sub}</text>` : ''}</g>`;
    }).join('')}</svg>`, 512, 256),
  ]);
  return sharedTextures;
}

export default async function make(row) {
  const source = SOURCE[row.short];
  if (!source) throw Error(`prp101: unknown model ${row.short}`);
  if (source.type === 'cabinet') cabinet(row, source); else mungap(row, source);
  return {
    materials: [
      { name: 'Original warm tan wood · fine oak grain', texture: 0, color: factor(source.wood, WOODS.oak.base) },
      { name: 'Original ivory shelves and edge bands', texture: 1, color: factor(source.ivory, PALETTE.white) },
      { name: 'Original door paint · colour sampled from this GLB', texture: 1, color: factor(source.paint, PALETTE.white) },
      { name: 'Original blue-grey handle metal', texture: 2, color: factor(source.metal, PALETTE.steel) },
      { name: 'Screw slots and keyways', color: colour(PALETTE.charcoal) },
      { name: 'Shallow routed lines · same door hue', texture: 1, color: factor(source.paint, PALETTE.white, 0.77) },
      { name: 'Recessed end-grain joinery', texture: 0, color: factor(source.wood, WOODS.oak.base, 0.80) },
      { name: 'Soft felt under the original block feet', color: colour(PALETTE.charcoal) },
      { name: 'Small aged brass fittings', texture: 1, color: factor(PALETTE.brass.map(linear), PALETTE.white) },
      { name: 'Shared Korean label atlas', texture: 3 },
    ],
    textures: await textures(),
    bake: { strength: 0.22, far: 0.17, rays: 32 },
  };
}
