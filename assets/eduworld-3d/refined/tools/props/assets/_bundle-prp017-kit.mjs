// Shared airport-apron finishes and small fittings. All five texture images are
// identical across this bundle; labels and functional graphics each use an atlas.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, concreteTexture, drawing } from '../../style.mjs';

export const M = {
  slab: 0, cream: 1, teal: 2, navy: 3, mint: 4, butter: 5, brass: 6,
  steel: 7, rubber: 8, ivory: 9, clay: 10, sky: 11, label: 12,
  graphic: 13, seam: 14,
};
const hex = (name) => '#' + P[name].map((v) => v.toString(16).padStart(2, '0')).join('');
// glTF factors are linear, while the supplied palette and texture pixels are
// sRGB. Preserve the actual palette instead of brightening every painted part.
const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const tint = (name) => [...P[name].map((v, i) => Math.min(1, linear(v / 255) / linear(P.white[i] / 255))), 1];
export const materials = [
  { name: 'Warm sand apron concrete', texture: 0 },
  ...['cream', 'teal', 'navy', 'mint', 'butter'].map((name) => ({ name: `${name} powder coat`, texture: 1, color: tint(name) })),
  { name: 'Brass fittings', texture: 2, color: tint('brass') },
  { name: 'Brushed steel', texture: 2, color: tint('steel') },
  { name: 'Rubber seals', texture: 1, color: tint('charcoal') },
  { name: 'Ivory edge caps', texture: 1, color: tint('ivory') },
  { name: 'Clay warning button', texture: 1, color: tint('clay') },
  { name: 'Sky indicator', texture: 1, color: tint('sky') },
  { name: 'Korean airport service labels', texture: 3 },
  { name: 'Windows grilles instruments and grip', texture: 4 },
  { name: 'Expansion joint filler', texture: 1, color: tint('warmGrey') },
];

const LABELS = [
  ['급유전 · 소화전', 'PIT 507 · 잠금 확인'],
  ['급유', '닫힘 · CLOSED'],
  ['항공기 결박', 'TIE DOWN · 503'],
  ['비상 전원', 'GEN 508 · 대기 중'],
  ['탑승교', 'GATE 04'],
  ['탑승 계단', '천천히 올라가요'],
  ['지상 감시', 'RADAR 396'],
  ['점검 완료', '2026. 11'],
  ['작업 구역', '안전거리 유지'],
  ['전원', '접지 확인'],
  ['01', '결박 고리'], ['02', '결박 고리'], ['03', '결박 고리'],
  ['04', '결박 고리'], ['05', '결박 고리'], ['06', '결박 고리'],
];

async function labels() {
  const cells = LABELS.map(([title, sub], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x},${y})"><rect width="256" height="64" fill="${hex('cream')}"/>` +
      `<rect x="3" y="3" width="250" height="58" rx="7" fill="${hex('ivory')}" stroke="${hex('teal')}" stroke-width="3"/>` +
      `<text x="128" y="32" text-anchor="middle" fill="${hex('navy')}" font-size="${i >= 10 ? 32 : 27}" font-weight="bold">${title}</text>` +
      `<text x="128" y="52" text-anchor="middle" fill="${hex('navy')}" font-size="14">${sub}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei, sans-serif">${cells}</svg>`, 512, 512);
}

async function graphics() {
  const cell = (i, body, bg = 'ivory') => `<g transform="translate(${(i % 2) * 256},${Math.floor(i / 2) * 128})"><rect width="256" height="128" fill="${hex(bg)}"/>${body}</g>`;
  const glass = cell(0,
    `<rect x="4" y="4" width="248" height="120" rx="5" fill="${hex('teal')}"/>` +
    `<rect x="8" y="8" width="240" height="94" fill="${hex('mint')}"/>` +
    `<path d="M38 8 L71 8 L8 99 L8 58 Z M157 8 L170 8 L85 120 L71 120 Z" fill="${hex('ivory')}"/>` +
    `<path d="M8 109 H248" stroke="${hex('sky')}" stroke-width="8"/>`, 'teal');
  const vent = cell(1, `<rect x="6" y="6" width="244" height="116" rx="8" fill="${hex('navy')}"/>` +
    Array.from({ length: 8 }, (_, i) => `<path d="M18 ${17 + i * 13} H238" stroke="${hex('teal')}" stroke-width="7"/><path d="M18 ${20 + i * 13} H238" stroke="${hex('steel')}" stroke-width="1"/>`).join(''), 'teal');
  const grip = cell(2, `<rect x="3" y="3" width="250" height="122" rx="5" fill="${hex('charcoal')}"/>` +
    Array.from({ length: 7 }, (_, y) => Array.from({ length: 14 }, (_, x) => `<path d="M${x * 19 - 5 + (y % 2) * 9} ${y * 19 + 7} l5 -4 l5 4 l-5 4 Z" fill="${hex('steel')}"/>`).join('')).join(''), 'charcoal');
  const stripes = cell(3, Array.from({ length: 10 }, (_, i) => `<path d="M${i * 48 - 180} 128 l96 -128 h23 l-96 128 Z" fill="${hex('navy')}"/>`).join(''), 'butter');
  const control = cell(4, `<rect x="5" y="5" width="246" height="118" rx="8" fill="${hex('navy')}"/>` +
    `<rect x="17" y="17" width="131" height="60" rx="5" fill="${hex('mint')}"/>` +
    `<text x="27" y="44" font-size="24" fill="${hex('navy')}">220 V</text><text x="28" y="65" font-size="16" fill="${hex('navy')}">60 Hz</text>` +
    `<circle cx="183" cy="43" r="22" fill="${hex('ivory')}"/><path d="M183 43 l12 -12" stroke="${hex('navy')}" stroke-width="4"/>` +
    `<circle cx="36" cy="100" r="9" fill="${hex('mint')}"/><circle cx="69" cy="100" r="9" fill="${hex('butter')}"/><circle cx="184" cy="100" r="13" fill="${hex('clay')}"/>`, 'teal');
  const fan = cell(5, `<g transform="translate(128 64) scale(2 1) translate(-128 -64)"><circle cx="128" cy="64" r="60" fill="${hex('navy')}"/>` +
    Array.from({ length: 12 }, (_, i) => `<path d="M133 60 Q185 14 177 52 Q165 76 137 70 Z" transform="rotate(${i * 30} 128 64)" fill="${hex('teal')}"/>`).join('') +
    `<circle cx="128" cy="64" r="12" fill="${hex('steel')}"/>` +
    [27, 42, 57].map((r) => `<circle cx="128" cy="64" r="${r}" fill="none" stroke="${hex('steel')}" stroke-width="2"/>`).join('') + '</g>', 'teal');
  const checker = cell(6, `<rect x="5" y="5" width="246" height="118" rx="5" fill="${hex('teal')}"/>` +
    Array.from({ length: 6 }, (_, y) => Array.from({ length: 12 }, (_, x) => `<path d="M${x * 23 - 7} ${y * 23 + 4} l8 6 M${x * 23 + 4} ${y * 23 + 16} l8 -6" stroke="${hex('steel')}" stroke-width="2"/>`).join('')).join(''), 'teal');
  const radar = cell(7, `<rect x="4" y="4" width="248" height="120" rx="8" fill="${hex('navy')}"/>` +
    Array.from({ length: 13 }, (_, i) => `<path d="M${17 + i * 18} 13 V115" stroke="${hex('teal')}" stroke-width="3"/>`).join('') +
    [27, 52, 77, 102].map((y) => `<path d="M12 ${y} H244" stroke="${hex('teal')}" stroke-width="2"/>`).join('') +
    `<rect x="224" y="13" width="12" height="9" rx="3" fill="${hex('mint')}"/>`, 'cream');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei, sans-serif">${glass}${vent}${grip}${stripes}${control}${fan}${checker}${radar}</svg>`, 512, 512);
}

export async function finishes() {
  return {
    materials,
    textures: [
      await concreteTexture(P.sand, { size: 256, seed: 17017 }),
      await paintTexture(P.white, { size: 256, seed: 17018, chips: 0.997, under: P.steel }),
      await metalTexture(P.white, { size: 128, seed: 17019 }),
      await labels(), await graphics(),
    ],
    bake: { far: 0.34, strength: 0.43 },
  };
}

export function rb(mat, x, y, z, w, h, d, r = 0.012, more = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 99, uv: 0.65, ...more });
}
export function thin(mat, x, y, z, w, h, d) {
  return box(mat, x, y, z, w, h, d, { uv: 0.5 });
}
export function cyl(mat, x, y, z, r, length, axis = 'y', more = {}) {
  return cylinder(mat, x, y, z, r, length, { axis, seg: 12, res: 99, uv: 0.5, ...more });
}
export function link(mat, a, b, radius, more = {}) {
  const v = b.map((n, i) => n - a[i]), len = Math.hypot(...v);
  const p = cyl(mat, 0, 0, 0, radius, len, 'y', { seg: 8, ...more });
  return transform(p, {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + b[i]) / 2),
  });
}

// Smooth closed tube in the xy plane, facing +z. Elliptical tube depth is useful
// for the boarding bridge's thick cream connector sleeve.
export function ring(mat, x, y, z, major, tube, { seg = 20, sides = 6, depth = tube } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= seg; i++) {
    const a = i * Math.PI * 2 / seg, ca = Math.cos(a), sa = Math.sin(a);
    for (let j = 0; j <= sides; j++) {
      const b = j * Math.PI * 2 / sides, cb = Math.cos(b), sb = Math.sin(b);
      positions.push(x + (major + tube * cb) * ca, y + (major + tube * cb) * sa, z + depth * sb);
      const n = [ca * cb / tube, sa * cb / tube, sb / depth], l = Math.hypot(...n);
      normals.push(...n.map((v) => v / l));
      uvs.push(i / seg * 2, j / sides);
      if (i < seg && j < sides) {
        const k = i * (sides + 1) + j;
        indices.push(k, k + sides + 1, k + sides + 2, k, k + sides + 2, k + 1);
      }
    }
  }
  const part = { material: mat, positions, normals, uvs, indices };
  part.box = bounds(positions); allParts().push(part); return part;
}

function atlas(mat, index, x, y, z, w, h, facing, rows) {
  const p = decal(mat, x, y, z, w, h, facing), col = index % 2, row = Math.floor(index / 2);
  const insetX = 1 / 512, insetY = 1 / 512;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = col / 2 + insetX + p.uvs[i] * (0.5 - insetX * 2);
    p.uvs[i + 1] = row / rows + insetY + p.uvs[i + 1] * (1 / rows - insetY * 2);
  }
  return p;
}
export const label = (i, x, y, z, w, h, facing = '+z') => atlas(M.label, i, x, y, z, w, h, facing, 8);
export const graphic = (i, x, y, z, w, h, facing = '+z') => atlas(M.graphic, i, x, y, z, w, h, facing, 4);

export function bolt(x, y, z, axis = 'y', r = 0.022) {
  cyl(M.steel, x, y, z, r, 0.014, axis, { seg: 6 });
  // A visible screwdriver slot on the outward face.
  if (axis === 'y') thin(M.navy, x, y + 0.0072, z, r * 1.1, 0.001, r * 0.23);
  else if (axis === 'z') thin(M.navy, x, y, z + 0.0072, r * 1.1, r * 0.23, 0.001);
}
export function pull(x, y, z, width = 0.16, facing = '+z') {
  const s = facing === '-z' ? -1 : 1;
  for (const dx of [-width / 2, width / 2]) cyl(M.steel, x + dx, y, z + s * 0.014, 0.015, 0.028, 'z', { seg: 8 });
  cyl(M.steel, x, y, z + s * 0.03, 0.017, width, 'x', { seg: 10 });
}
export function hinges(x, y, z, distance = 0.3) {
  for (const dy of [-distance / 2, distance / 2]) {
    rb(M.steel, x, y + dy, z, 0.06, 0.1, 0.018, 0.006);
    cyl(M.steel, x + 0.025, y + dy, z + 0.012, 0.016, 0.105, 'y', { seg: 8 });
  }
}

export function apron(row, tag) {
  rb(M.slab, 0, 0.04, 0, row.w, 0.08, row.d, 0.025, { seg: 2, res: 1.1, uv: 1.7 });
  for (const x of [-1.72, 1.72]) thin(M.seam, x, 0.0802, 0, 0.008, 0.001, 2.92);
  label(tag, -1.6, 0.0811, 1.06, 1.05, 0.265, 'up');
  // Small, clean paint abrasions in the service lane.
  for (const [x, z, w] of [[1.93, 1.14, 0.09], [1.81, 1.11, 0.05], [-2.13, -0.95, 0.07]]) {
    thin(M.cream, x, 0.0804, z, w, 0.001, 0.012);
  }
}
export function corners(x, z, w, d, y = 0.081) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    thin(M.butter, x + sx * (w / 2 - 0.1), y, z + sz * d / 2, 0.22, 0.002, 0.024);
    thin(M.butter, x + sx * w / 2, y, z + sz * (d / 2 - 0.1), 0.024, 0.002, 0.22);
  }
}

function bounds(p) {
  return {
    min: [0, 1, 2].map((k) => Math.min(...p.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...p.filter((_, i) => i % 3 === k))),
  };
}
// The stair handrail's analytical end differs from the rounded catalog value by
// a few microns. Correct only that tiny rounding, including decals and AO boxes.
export function exactCatalog(row) {
  const parts = allParts(), top = Math.max(...parts.map((p) => Math.max(...p.positions.filter((_, i) => i % 3 === 1))));
  if (Math.abs(top - row.h) > 0.001) throw Error(`Unexpected bundle height ${top}; catalog ${row.h}`);
  const sy = row.h / top;
  for (const p of parts) {
    for (let i = 1; i < p.positions.length; i += 3) p.positions[i] *= sy;
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Bundle point budget exceeded: ${points}`);
}
