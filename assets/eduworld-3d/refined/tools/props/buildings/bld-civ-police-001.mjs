// Two-storey neighbourhood police station, folded roof, lookout tower and patrol forecourt.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture, glassTexture, drawing, labelTexture } from '../../style.mjs';

const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgba = rgb => [...rgb.map(v => v / 255), 1];
const C = Object.fromEntries(Object.entries(P).map(([name, value]) => [name, hex(value)]));
const SOFT = { seg: 1, res: 20 };
const M = { wall: 0, roof: 1, stone: 2, glass: 3, sign: 4, atlas: 5, blue: 6, ivory: 7, grey: 8, gold: 9, green: 10, pink: 11, wood: 12, dark: 13, teal: 14, sky: 15 };

function tile(x, y, z, w, h, facing, rect) {
  const part = decal(M.atlas, x, y, z, w, h, facing);
  const [u, v, a, b] = rect;
  part.uvs = part.uvs.map((value, i) => (i % 2 ? v + value * b : u + value * a) / 256);
  return part;
}

function windowAt(x, y, z, w, h, facing = '+z', split = true, office = true) {
  const side = facing === '+x' || facing === '-x';
  const s = facing === '-x' || facing === '-z' ? -1 : 1;
  const part = (mat, u, v, out, a, b, depth) => side
    ? box(mat, x + out * s, y + v, z - u * s, depth, b, a)
    : box(mat, x + u * s, y + v, z + out * s, a, b, depth);
  part(M.blue, 0, 0, 0.018, w + 0.14, h + 0.14, 0.065);
  const pane = decal(M.glass, x + (side ? 0.056 * s : 0), y, z + (!side ? 0.056 * s : 0), w, h, facing);
  if (!office) pane.uvs = pane.uvs.map((value, i) => i % 2 ? value * 0.35 : value);
  for (const u of [-w / 2, w / 2]) part(M.ivory, u, 0, 0.078, 0.045, h + 0.05, 0.035);
  for (const v of [-h / 2, h / 2]) part(M.ivory, 0, v, 0.078, w + 0.04, 0.045, 0.035);
  if (split) part(M.blue, 0, 0, 0.087, 0.04, h, 0.035);
  part(M.stone, 0, -h / 2 - 0.07, 0.10, w + 0.23, 0.09, 0.23);
}

function beam(mat, a, b, width = 0.035, depth = width) {
  // Orient upwards before rotating the y-aligned beam, including descending roof edges.
  if (b[1] < a[1]) [a, b] = [b, a];
  const [dx, dy, dz] = b.map((v, i) => v - a[i]);
  const part = box(mat, 0, 0, 0, width, Math.hypot(dx, dy, dz), depth);
  transform(part, { rotX: Math.atan2(dz, dy) * 180 / Math.PI });
  transform(part, { rotZ: -Math.atan2(dx, Math.hypot(dy, dz)) * 180 / Math.PI });
  transform(part, { move: a.map((v, i) => (v + b[i]) / 2) });
  return part;
}

function roofWedge(x0, x1, y0, y1, z, back) {
  const vertices = [[x0, 3.67, z], [x1, 3.67, z], [x0, y0, z], [x1, y1, z]];
  const part = { material: M.blue, positions: vertices.flat(), normals: vertices.flatMap(() => [0, 0, back ? -1 : 1]), uvs: vertices.flatMap(p => [p[0], p[1]]), indices: back ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2], box: { min: [x0, 3.67, z - 0.002], max: [x1, Math.max(y0, y1), z + 0.002] } };
  allParts().push(part);
}

function planter(x, z) {
  roundedBox(M.stone, x, 0.29, z, 0.49, 0.30, 0.45, 0.045, SOFT);
  box(M.dark, x, 0.445, z, 0.40, 0.018, 0.36);
  for (const [dx, dz, h] of [[-0.12, 0, 0.27], [0.09, 0.06, 0.35], [0.02, -0.10, 0.24]]) {
    cylinder(M.green, x + dx, 0.43 + h / 2, z + dz, 0.12, h, { seg: 7, res: 20 });
  }
  for (const [dx, dz, h, mat] of [[-0.12, 0.01, 0.78, M.pink], [0.10, 0.05, 0.86, M.gold]]) {
    box(M.green, x + dx, h - 0.055, z + dz, 0.018, 0.11, 0.018);
    cylinder(mat, x + dx, h, z + dz, 0.068, 0.045, { seg: 8, res: 20 });
    cylinder(M.ivory, x + dx, h + 0.025, z + dz, 0.025, 0.012, { seg: 6, res: 20 });
  }
}

export default async function make(row) {
  if (Math.abs(row.entrance.x) > 0.001 || row.entrance.nz !== 1) throw new Error('Expected centred front entrance.');

  // The foundation fixes the exact catalogue footprint. Everything, including the car, stays inside it.
  roundedBox(M.stone, 0, 0.07, 0, row.w, 0.14, row.d, 0.045, SOFT);
  box(M.green, -2.43, 0.145, -0.17, 0.12, 0.015, 4.38);
  box(M.green, 2.43, 0.145, -0.82, 0.12, 0.015, 3.12);
  for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) box(M.grey, x, 0.146, 2.25, 0.012, 0.008, 0.36);

  // Keep the original asymmetric composition: low wing left, slim tall tower right.
  box(M.wall, -0.84, 1.945, -0.30, 2.92, 3.45, 3.60, { uv: 1.5, res: 0.85 });
  box(M.stone, -0.84, 0.34, -0.30, 2.99, 0.31, 3.65);
  box(M.blue, -0.84, 2.52, -0.30, 2.98, 0.105, 3.65);
  box(M.ivory, -0.84, 3.665, -0.30, 3.02, 0.10, 3.73);
  box(M.blue, 1.38, 2.26, -0.72, 1.55, 4.08, 2.76, { res: 0.8 });
  box(M.stone, 1.38, 0.35, -0.72, 1.64, 0.34, 2.86);
  for (const x of [0.64, 2.12]) box(M.ivory, x, 2.36, 0.69, 0.075, 4.0, 0.07);
  box(M.ivory, 1.38, 4.31, -0.72, 1.72, 0.15, 2.92);

  // Original butterfly silhouette: two shallow slopes meet at the low central gutter.
  for (const [a, b, ya, yb] of [[-2.42, -0.85, 4.23, 3.76], [-0.85, 0.73, 3.76, 4.18]]) {
    const angle = Math.atan2(yb - ya, b - a) * 180 / Math.PI;
    const slope = roundedBox(M.roof, (a + b) / 2, (ya + yb) / 2, -0.30, Math.hypot(b - a, yb - ya), 0.12, 3.98, 0.025, SOFT);
    transform(slope, { rotZ: angle, about: [(a + b) / 2, (ya + yb) / 2, -0.30] });
    for (const z of [-2.30, 1.70]) {
      beam(M.ivory, [a, ya - 0.055, z], [b, yb - 0.055, z], 0.055, 0.055);
      roofWedge(a, b, ya - 0.07, yb - 0.07, z + (z > 0 ? -0.04 : 0.04), z < 0);
    }
  }
  box(M.grey, -0.85, 3.77, -0.30, 0.15, 0.08, 3.96);

  // Wraparound glazed lookout and its old civic mast.
  box(M.blue, 1.38, 4.66, -0.72, 1.48, 0.59, 2.67);
  for (const [x, z, w, facing] of [[1.38, 0.62, 1.44, '+z'], [1.38, -2.06, 1.44, '-z'], [2.125, -0.72, 2.64, '+x'], [0.635, -0.72, 2.64, '-x']]) {
    const pane = decal(M.glass, x, 4.66, z, w, 0.55, facing);
    pane.uvs = pane.uvs.map((value, i) => i % 2 ? value * 0.35 : value);
  }
  for (const x of [0.65, 2.11]) for (const z of [-2.04, 0.60]) box(M.blue, x, 4.67, z, 0.07, 0.65, 0.07);
  for (const z of [-2.07, 0.63]) box(M.blue, 1.38, 4.67, z, 0.06, 0.62, 0.065);
  for (const z of [-1.16, -0.28]) box(M.blue, 2.12, 4.67, z, 0.06, 0.62, 0.06);
  roundedBox(M.ivory, 1.38, 5.045, -0.72, 1.82, 0.16, 2.98, 0.035, SOFT);
  box(M.blue, 1.38, 5.145, -0.72, 1.86, 0.07, 3.02);
  box(M.grey, 1.38, 5.27, -0.72, 0.35, 0.19, 0.40);
  box(M.ivory, 1.38, 5.44, -0.72, 0.92, 0.07, 0.16);
  for (const x of [0.91, 1.85]) box(M.gold, x, 5.44, -0.72, 0.09, 0.075, 0.18);
  cylinder(M.blue, 1.38, 5.53, -0.72, 0.025, 0.44, { seg: 8, res: 20 });
  cylinder(M.sky, 1.38, 5.715, -0.72, 0.046, 0.07, { seg: 8, res: 20 });

  // Properly framed windows with sills; opaque reflected glass includes desks and files.
  windowAt(-1.54, 1.54, 1.51, 1.07, 1.05);
  for (const x of [-1.56, -0.14]) windowAt(x, 3.25, 1.51, 0.99, 0.69);
  for (const y of [1.40, 3.14]) for (const z of [-1.22, 0.48]) windowAt(-2.31, y, z, 0.88, 0.85, '-x');
  for (const x of [-1.57, -0.15]) windowAt(x, 3.15, -2.11, 0.83, 0.83, '-z');
  windowAt(-1.56, 1.40, -2.11, 0.87, 0.83, '-z');
  windowAt(1.38, 2.46, 0.68, 0.47, 2.45, '+z', false, false);
  windowAt(2.17, 2.47, -0.43, 0.50, 2.45, '+x', false, false);
  windowAt(1.38, 2.68, -2.12, 0.64, 1.67, '-z', false, false);

  // Front vestibule reaches the actual entrance marker (0, +d/2), with its threshold at ground level.
  box(M.wall, 0, 1.23, 1.91, 1.25, 2.03, 0.81);
  box(M.stone, 0, 0.18, 2.03, 1.52, 0.08, 0.84);
  box(M.ivory, 0, 0.235, 2.105, 1.32, 0.03, 0.69);
  box(M.blue, 0, 1.23, 2.412, 1.14, 2.00, 0.066);
  const doorGlass = decal(M.glass, 0, 1.27, 2.447, 0.97, 1.79, '+z');
  doorGlass.uvs = doorGlass.uvs.map((value, i) => i % 2 ? value * 0.35 : value);
  for (const x of [-0.53, 0, 0.53]) box(M.ivory, x, 1.25, 2.436, 0.045, 1.98, 0.023);
  box(M.ivory, 0, 2.25, 2.435, 1.12, 0.055, 0.025);
  box(M.blue, 0, 0.38, 2.439, 1.04, 0.18, 0.02);
  for (const x of [-0.12, 0.12]) box(M.gold, x, 1.13, 2.441, 0.035, 0.28, 0.016);
  tile(0, 1.67, 2.449, 0.65, 0.30, '+z', [128, 0, 128, 64]);
  roundedBox(M.blue, 0, 2.33, 1.99, 1.52, 0.14, 0.91, 0.035, SOFT);
  box(M.gold, 0, 2.328, 2.448, 1.34, 0.045, 0.004);
  box(M.gold, 0, 2.245, 2.28, 0.52, 0.035, 0.12);
  box(M.ivory, 0, 2.285, 2.447, 0.55, 0.055, 0.006);

  roundedBox(M.blue, -0.83, 2.72, 1.61, 2.75, 0.48, 0.16, 0.04, SOFT);
  decal(M.sign, -0.83, 2.72, 1.694, 2.64, 0.41, '+z');
  box(M.blue, -0.85, 3.25, 1.56, 0.35, 0.40, 0.08);
  tile(-0.85, 3.25, 1.604, 0.30, 0.35, '+z', [0, 0, 64, 64]);
  box(M.ivory, 1.38, 4.02, 0.69, 0.81, 0.42, 0.06);
  tile(1.38, 4.02, 0.724, 0.74, 0.36, '+z', [128, 64, 128, 64]);
  tile(0.44, 1.96, 2.449, 0.16, 0.10, '+z', [64, 0, 64, 40]);

  // Rear service entry, access light and the outdoor unit on two real wall brackets.
  box(M.blue, -0.15, 1.12, -2.135, 0.77, 1.80, 0.055);
  for (let i = 0; i < 4; i++) box(M.ivory, -0.15, 0.71 + i * 0.14, -2.17, 0.57, 0.024, 0.025);
  box(M.gold, -0.43, 1.14, -2.178, 0.035, 0.21, 0.02);
  box(M.stone, -0.15, 0.19, -2.21, 0.95, 0.10, 0.35);
  box(M.blue, -0.15, 2.12, -2.17, 0.86, 0.10, 0.32);
  box(M.gold, -0.15, 2.03, -2.19, 0.20, 0.09, 0.12);
  for (const z of [-1.70, -1.07]) {
    box(M.grey, 2.245, 1.20, z, 0.16, 0.24, 0.045);
    box(M.grey, 2.28, 1.10, z, 0.26, 0.045, 0.045);
  }
  roundedBox(M.ivory, 2.29, 1.40, -1.385, 0.25, 0.54, 0.92, 0.035, SOFT);
  tile(2.418, 1.40, -1.55, 0.39, 0.40, '+x', [192, 128, 64, 64]);
  for (let i = 0; i < 4; i++) box(M.grey, 2.419, 1.26 + i * 0.085, -1.12, 0.014, 0.02, 0.24);
  beam(M.ivory, [2.27, 1.65, -1.87], [2.27, 2.03, -1.87], 0.045);

  for (const x of [-2.37, 0.58]) {
    cylinder(M.grey, x, 2.14, -2.20, 0.035, 4.00, { seg: 8, res: 20 });
    for (const y of [0.65, 2.03, 3.46]) box(M.blue, x, y, -2.20, 0.11, 0.035, 0.11);
  }
  // Small vent stack on the low roof, supported on the slab rather than suspended over it.
  box(M.grey, -1.66, 4.13, -1.27, 0.24, 0.32, 0.24);
  box(M.ivory, -1.66, 4.32, -1.27, 0.35, 0.07, 0.35);

  // Keep the original friendly little patrol car and boom barrier in the right-hand forecourt.
  box(M.dark, 1.70, 0.15, 1.62, 1.29, 0.012, 1.65);
  for (const x of [1.035, 2.365]) box(M.ivory, x, 0.161, 1.63, 0.035, 0.012, 1.62);
  roundedBox(M.blue, 1.70, 0.43, 1.62, 1.03, 0.30, 1.39, 0.055, SOFT);
  roundedBox(M.ivory, 1.70, 0.60, 1.64, 1.01, 0.20, 1.37, 0.045, SOFT);
  for (const x of [1.186, 2.214]) box(M.blue, x, 0.61, 1.64, 0.016, 0.10, 1.15);
  tile(1.70, 0.703, 2.09, 0.28, 0.25, 'up', [0, 0, 64, 64]);
  tile(2.225, 0.62, 1.55, 0.14, 0.15, '+x', [0, 0, 64, 64]);
  tile(1.175, 0.62, 1.55, 0.14, 0.15, '-x', [0, 0, 64, 64]);
  roundedBox(M.ivory, 1.70, 0.81, 1.46, 0.84, 0.35, 0.74, 0.07, SOFT);
  box(M.sky, 1.70, 0.82, 1.844, 0.70, 0.23, 0.018);
  box(M.sky, 1.70, 0.82, 1.075, 0.70, 0.23, 0.018);
  for (const x of [1.267, 2.133]) {
    box(M.sky, x, 0.82, 1.46, 0.018, 0.23, 0.55);
    box(M.blue, x, 0.82, 1.46, 0.025, 0.25, 0.04);
    box(M.gold, x, 0.60, 1.44, 0.025, 0.035, 0.13);
  }
  for (const x of [1.17, 2.23]) for (const z of [1.14, 2.07]) {
    cylinder(M.dark, x, 0.31, z, 0.17, 0.12, { axis: 'x', seg: 10, res: 20 });
    cylinder(M.grey, x + (x < 1.7 ? -0.062 : 0.062), 0.31, z, 0.082, 0.012, { axis: 'x', seg: 8, res: 20 });
  }
  box(M.grey, 1.70, 1.01, 1.46, 0.68, 0.055, 0.16);
  roundedBox(M.pink, 1.48, 1.075, 1.46, 0.21, 0.11, 0.17, 0.025, SOFT);
  roundedBox(M.sky, 1.92, 1.075, 1.46, 0.21, 0.11, 0.17, 0.025, SOFT);
  for (const x of [1.35, 2.05]) box(M.gold, x, 0.59, 2.332, 0.18, 0.09, 0.018);
  box(M.grey, 1.70, 0.40, 2.337, 0.93, 0.07, 0.05);
  tile(1.70, 0.58, 2.345, 0.42, 0.10, '+z', [0, 192, 128, 32]);
  box(M.blue, 2.36, 0.56, 0.81, 0.18, 0.84, 0.20);
  box(M.gold, 2.36, 0.90, 0.925, 0.11, 0.16, 0.025);
  box(M.ivory, 1.71, 0.99, 0.81, 1.44, 0.075, 0.08);
  for (const x of [1.14, 1.52, 1.90, 2.28]) box(M.pink, x, 0.992, 0.855, 0.16, 0.078, 0.014);

  // A public noticeboard, waiting bench, planting and sorted bins complete the small street edge.
  for (const x of [-2.10, -1.24]) box(M.blue, x, 0.36, 1.99, 0.065, 0.44, 0.28);
  for (let i = 0; i < 3; i++) box(M.wood, -1.67, 0.58, 1.86 + i * 0.10, 1.11, 0.065, 0.075);
  for (let i = 0; i < 2; i++) box(M.wood, -1.67, 0.77 + i * 0.14, 1.82, 1.11, 0.095, 0.055);
  for (const x of [-2.10, -1.24]) box(M.blue, x, 0.70, 1.82, 0.045, 0.40, 0.045);
  box(M.blue, -2.36, 1.65, 1.22, 0.075, 0.81, 0.49);
  tile(-2.401, 1.65, 1.22, 0.43, 0.72, '-x', [0, 64, 128, 128]);
  planter(-2.12, 0.93);
  planter(0.82, 2.08);
  for (const [x, mat] of [[-1.81, M.teal], [-1.35, M.sky]]) {
    roundedBox(mat, x, 0.46, -2.23, 0.36, 0.62, 0.31, 0.035, SOFT);
    box(M.blue, x, 0.79, -2.23, 0.39, 0.07, 0.34);
    box(M.dark, x, 0.80, -2.23, 0.17, 0.02, 0.12);
    tile(x, 0.53, -2.39, 0.25, 0.12, '-z', [128, 192, 128, 64]);
  }
  box(M.blue, 1.38, 1.00, 0.69, 0.72, 0.35, 0.06);
  tile(1.38, 1.00, 0.724, 0.66, 0.30, '+z', [128, 64, 128, 64]);

  const baseGlass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const room = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <image href="data:${baseGlass.mime};base64,${baseGlass.data.toString('base64')}" width="256" height="256"/>
    <path d="M30 25H224V168H30Z" fill="${C.sky}" opacity=".23"/>
    <path d="M154 108H215V210H154Z" fill="${C.navy}" opacity=".65"/>
    <path d="M159 139H210M159 176H210" stroke="${C.sand}" stroke-width="5"/>
    <path d="M163 115V136M174 119V136M186 113V136M198 116V136M165 149V172M179 148V172M192 153V172" stroke="${C.cream}" stroke-width="7"/>
    <rect x="43" y="180" width="108" height="12" rx="3" fill="${C.sand}"/>
    <path d="M52 190V229M141 190V229" stroke="${C.navy}" stroke-width="6"/>
    <rect x="73" y="147" width="40" height="29" rx="3" fill="${C.navy}"/>
    <path d="M94 176V182" stroke="${C.navy}" stroke-width="6"/>
    <path d="M31 20L189 20L32 172Z" fill="${C.ivory}" opacity=".13"/>
  </svg>`, 256, 256);
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei">
    <rect width="256" height="256" fill="${C.ivory}"/>
    <rect width="64" height="64" rx="7" fill="${C.navy}"/>
    <path d="M32 7L53 16V34Q50 48 32 57Q14 48 11 34V16Z" fill="${C.brass}"/>
    <path d="M32 15L36 28L49 32L36 36L32 49L28 36L15 32L28 28Z" fill="${C.ivory}"/>
    <rect x="64" width="64" height="40" fill="${C.navy}"/><text x="96" y="27" font-size="21" text-anchor="middle" fill="${C.ivory}">12-3</text>
    <rect x="128" width="128" height="64" fill="${C.ivory}"/><text x="192" y="27" font-size="24" text-anchor="middle" fill="${C.navy}">민원실</text><text x="192" y="51" font-size="15" text-anchor="middle" fill="${C.navy}">어서오세요</text>
    <rect x="4" y="68" width="120" height="120" rx="3" fill="${C.cream}" stroke="${C.brass}" stroke-width="3"/>
    <text x="64" y="90" font-size="16" text-anchor="middle" fill="${C.navy}">우리 동네</text><text x="64" y="111" font-size="20" text-anchor="middle" fill="${C.navy}">안전 안내</text>
    <rect x="16" y="123" width="42" height="50" fill="${C.sky}"/><path d="M22 147L37 134L51 147V164H22Z" fill="${C.ivory}"/>
    <path d="M70 132H111M70 144H107M70 157H112M70 170H102" stroke="${C.teal}" stroke-width="5"/>
    <rect x="128" y="64" width="128" height="64" fill="${C.navy}"/><text x="192" y="103" font-size="37" text-anchor="middle" fill="${C.butter}">112</text><text x="192" y="121" font-size="12" text-anchor="middle" fill="${C.ivory}">도움이 필요할 때</text>
    <rect x="128" y="128" width="64" height="64" fill="${C.sky}"/><text x="160" y="172" font-size="42" text-anchor="middle" fill="${C.ivory}">P</text>
    <rect x="192" y="128" width="64" height="64" fill="${C.steel}"/><circle cx="224" cy="160" r="25" fill="${C.navy}"/><circle cx="224" cy="160" r="19" fill="${C.steel}"/>
    <path d="M200 142L248 179M199 153L240 185M207 137L250 170M198 165L222 185" stroke="${C.navy}" stroke-width="4"/>
    <rect y="192" width="128" height="32" fill="${C.navy}"/><text x="64" y="216" font-size="25" text-anchor="middle" fill="${C.ivory}">POLICE</text>
    <rect x="128" y="192" width="128" height="64" fill="${C.ivory}"/><text x="192" y="232" font-size="23" text-anchor="middle" fill="${C.navy}">분리수거</text>
  </svg>`, 256, 256);
  return {
    materials: [
      { name: 'Warm cream render', texture: 0 }, { name: 'Slate folded roof', texture: 1 },
      { name: 'Pale concrete and sills', texture: 2 }, { name: 'Opaque office glass', texture: 3 },
      { name: 'Korean station name', texture: 4 }, { name: 'Civic signs and equipment', texture: 5 },
      ...[['Powder blue trim', P.navy], ['Warm white frames', P.ivory], ['Brushed steel', P.steel], ['Honey brass', P.brass], ['Planting', P.sage], ['Soft signal red', P.blush], ['Bench timber', WOODS.oak.base], ['Tyres and recesses', P.charcoal], ['Recycling teal', P.teal], ['Signal blue', P.sky]].map(([name, color]) => ({ name, color: rgba(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256 }), await roofTexture(P.navy, { size: 256, rows: 8 }),
      await concreteTexture(P.steel, { size: 128, joint: 0.5 }), room,
      await labelTexture([{ text: '마을 경찰서', size: 56, color: C.ivory }], { width: 512, height: 100, paper: C.navy, border: C.brass, radius: 8, out: [512, 100] }), atlas,
    ],
    bake: { rays: 48, far: 1.2, strength: 0.43 },
  };
}
