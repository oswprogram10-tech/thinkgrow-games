// Six compact trucks: original cab at -z, original cargo at +z, original colours.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { SOURCES, layout } from './_bundle-prp149-source.mjs';
import { M, CELLS, surfaces } from './_bundle-prp149-surfaces.mjs';

const LOW = { seg: 1, res: 4, uv: 0.65 };
const round = (m, x, y, z, w, h, d, r = 0.018, options = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...LOW, ...options });
const slab = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.65 });
function cyl(m, x, y, z, r, len, axis = 'y', options = {}) {
  const p = cylinder(m, x, y, z, r, len, { axis, seg: 10, res: 4, ...options });
  // The kit's y-to-z coordinate swap reverses handedness. Correct only our
  // z-axis cylinders locally, so the closed tanker skin faces outwards.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

function bounds(part) {
  part.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    part.box.min[k] = Math.min(part.box.min[k], part.positions[i + k]);
    part.box.max[k] = Math.max(part.box.max[k], part.positions[i + k]);
  }
  return part;
}

function quad(m, points, uvs = [0, 1, 1, 1, 1, 0, 0, 0]) {
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n); n = n.map(v => v / length);
  const part = { material: m, positions: points.flat(), normals: [...n, ...n, ...n, ...n], uvs, indices: [0, 1, 2, 0, 2, 3], decal: true };
  bounds(part); allParts().push(part); return part;
}

function stamp(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, sw, sh] = CELLS[key];
  p.uvs = p.uvs.map((a, i) => (i % 2 ? v + 1 + a * (sh - 2) : u + 1 + a * (sw - 2)) / 512);
  return p;
}

function line(m, a, b, width = 0.012) {
  const v = b.map((n, k) => n - a[k]), len = Math.hypot(...v);
  const p = slab(m, 0, 0, 0, width, len, width);
  transform(p, { rotX: Math.asin(v[2] / len) * 180 / Math.PI, rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI, move: a.map((n, k) => (n + b[k]) / 2) });
  return p;
}

function bolt(x, y, z, facing) {
  const p = decal(M.steel, x, y, z, 0.019, 0.019, facing);
  return p;
}

function loop(m, x, y, z, radius, tube, axis = 'z', segments = 12) {
  const positions = [], normals = [], uvs = [], indices = [], sides = 4;
  const place = a => axis === 'x' ? [a[2], a[0], a[1]] : axis === 'y' ? [a[0], a[2], -a[1]] : a;
  for (let i = 0; i <= segments; i++) for (let j = 0; j <= sides; j++) {
    const a = i * Math.PI * 2 / segments, b = j * Math.PI * 2 / sides;
    const p = place([(radius + tube * Math.cos(b)) * Math.cos(a), (radius + tube * Math.cos(b)) * Math.sin(a), tube * Math.sin(b)]);
    const n = place([Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]);
    positions.push(p[0] + x, p[1] + y, p[2] + z); normals.push(...n); uvs.push(i / segments, j / sides);
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const p = { material: m, positions, normals, uvs, indices };
  bounds(p); allParts().push(p); return p;
}

function wheel(z) {
  const y = 0.27;
  cyl(M.chassis, 0, y, z, 0.037, 1.196, 'x', { seg: 8 });
  for (const side of [-1, 1]) {
    cyl(M.tyre, side * 0.575, y, z, 0.27, 0.13, 'x', { seg: 16, bevel: 0.016 });
    cyl(M.ivory, side * 0.648, y, z, 0.162, 0.018, 'x', { seg: 12, bevel: 0.007 });
    cyl(M.chassis, side * 0.662, y, z, 0.112, 0.012, 'x', { seg: 12 });
    cyl(M.steel, side * 0.669, y, z, 0.064, 0.012, 'x', { seg: 10 });
    const facing = side > 0 ? '+x' : '-x';
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 2 / 5;
      bolt(side * 0.676, y + Math.cos(a) * 0.079, z + Math.sin(a) * 0.079, facing);
    }
    // The tyre sidewall remains the original blue charcoal; small tread shoulders.
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, r = 0.243;
      const p = decal(M.chassis, side * 0.641, y + Math.cos(a) * r, z + Math.sin(a) * r, 0.032, 0.013, facing);
      transform(p, { rotX: -a * 180 / Math.PI, about: [side * 0.641, y + Math.cos(a) * r, z + Math.sin(a) * r] });
    }
    round(M.tyre, side * 0.586, 0.285, z + 0.26, 0.13, 0.19, 0.026, 0.009);
  }
}

function cab(row, source, g) {
  const bottom = 0.7087, height = g.top - bottom;
  round(M.body, 0, 0.5687, g.cabCenter, 1.15, 0.30, g.cabRear - g.cabFront, 0.035, { res: 0.55 });
  const upper = round(M.body, 0, (bottom + g.top) / 2, (g.upperFront + g.upperRear) / 2, 1.0465, height, g.upperRear - g.upperFront, 0.028, { res: 0.48, seg: 2 });
  for (let i = 0; i < upper.positions.length; i += 3) {
    const t = (upper.positions[i + 1] - bottom) / height, u = (upper.positions[i + 2] - g.upperFront) / (g.upperRear - g.upperFront);
    const dzdy = (0.19 - 0.27 * u) / height, dzdz = 1 - 0.27 * t / (g.upperRear - g.upperFront);
    upper.positions[i + 2] += (0.19 - 0.27 * u) * t;
    const n = [upper.normals[i], upper.normals[i + 1] - upper.normals[i + 2] * dzdy / dzdz, upper.normals[i + 2] / dzdz];
    const len = Math.hypot(...n); for (let k = 0; k < 3; k++) upper.normals[i + k] = n[k] / len;
  }
  bounds(upper);
  const frontZ = y => g.upperFront + (y - bottom) / height * 0.19;
  const rearZ = y => g.upperRear - (y - bottom) / height * 0.08;
  const low = 0.7787, high = g.top - 0.06;
  const face = (m, xl, xh, yl, yh, offset) => quad(m, [[xh, yl, frontZ(yl) - offset], [xl, yl, frontZ(yl) - offset], [xl, yh, frontZ(yh) - offset], [xh, yh, frontZ(yh) - offset]]);
  face(M.trim, -0.462, 0.462, low - 0.010, high + 0.010, 0.007);
  face(M.glass, -0.450, 0.450, low, high, 0.009);
  // A matching rear window, retaining the original view into the empty carrier.
  quad(M.glass, [[-0.45, low, rearZ(low) + 0.008], [0.45, low, rearZ(low) + 0.008], [0.45, high, rearZ(high) + 0.008], [-0.45, high, rearZ(high) + 0.008]]);
  for (const side of [-1, 1]) {
    const x = side * 0.52925, facing = side > 0 ? '+x' : '-x';
    const panes = source.variant === 2 ? [[0.03, 0.49], [0.54, 0.97]] : [[0.03, 0.97]];
    for (const [a, b] of panes) {
      const point = (f, y) => [x, y, frontZ(y) + 0.055 + f * (rearZ(y) - frontZ(y) - 0.11)];
      const q = [point(b, low), point(a, low), point(a, high), point(b, high)];
      quad(M.glass, side > 0 ? q : q.reverse());
    }
    // Original ivory handle and light ivory lower grip stay ivory.
    round(M.ivory, side * 0.529, 0.7487, g.cabCenter, 0.035, 0.025, 0.16, 0.010);
    const handles = source.variant === 2 ? [0.24, 0.76] : [0.58];
    for (const f of handles) {
      const z = g.cabFront + (g.cabRear - g.cabFront) * f;
      round(M.handle, side * 0.53525, 0.6187, z, 0.022, 0.025, 0.13, 0.010);
      bolt(side * 0.548, 0.6187, z - 0.047, facing);
    }
    // Painted low mirror housings match the unusually compact original mirrors.
    const mz = g.upperFront + 0.17;
    round(M.body, side * (row.w / 2 - 0.055), 0.8087, mz, 0.11, 0.08, 0.10, 0.015);
    slab(M.trim, side * 0.5775, 0.7887, mz, 0.11, 0.024, 0.024);
    decal(M.glass, side * (row.w / 2 - 0.055), 0.811, mz - 0.0505, 0.074, 0.048, '-z');
    // Fine door gap and sill, plus two hinges and a ribbed step.
    line(M.chassis, [side * 0.576, 0.458, g.cabRear - 0.045], [side * 0.576, 0.697, g.cabRear - 0.045], 0.008);
    for (const y of [0.48, 0.66]) slab(M.steel, side * 0.580, y, g.cabRear - 0.049, 0.014, 0.036, 0.035);
    slab(M.steel, side * 0.566, 0.4187, g.cabCenter + 0.12, 0.095, 0.025, 0.30);
    stamp('rib', side * 0.567, 0.432, g.cabCenter + 0.12, 0.070, 0.27, 'up');
    stamp('safety', side * 0.576, 0.541, g.cabCenter + 0.10, 0.27, 0.067, facing);
  }
  // Recessed fuel filler with a short slot, below the painted driver's door.
  cyl(M.steel, -0.579, 0.642, g.cabFront + 0.14, 0.031, 0.007, 'x', { seg: 8 });
  slab(M.trim, -0.584, 0.642, g.cabFront + 0.14, 0.003, 0.006, 0.030);
  // Two wipers lie on the sloping glass, with no artificial centre pillar.
  for (const x of [-0.22, 0.22]) {
    line(M.trim, [x - 0.075, low + 0.025, frontZ(low + 0.025) - 0.018], [x + 0.075, low + 0.067, frontZ(low + 0.067) - 0.018], 0.011);
  }
  for (let k = 0; k < source.variant; k++) round(M.ivory, 0, 0.7187, g.cabRear + 0.035 + k * 0.035, 0.897, 0.045, 0.025, 0.009);
  slab(M.trim, 0, 0.554, g.cabFront - 0.001, 0.35, 0.072, 0.012);
  for (const y of [0.535, 0.559, 0.583]) slab(M.steel, 0, y, g.cabFront - 0.009, 0.31, 0.008, 0.010);
  for (const side of [-1, 1]) {
    round(M.head, side * 0.368, 0.5467, -row.d / 2 + 0.0125, 0.17, 0.09, 0.025, 0.015);
    stamp('lamp', side * 0.368, 0.5467, -row.d / 2 + 0.0004, 0.127, 0.058, '-z');
  }
  stamp('plate', 0, 0.443, g.cabFront - 0.008, 0.245, 0.061, '-z');
}

function frame(row, source, g) {
  round(M.chassis, 0, 0.3172, 0, 0.851, 0.12, g.L * 0.86, 0.018);
  for (const side of [-1, 1]) slab(M.steel, side * 0.33, 0.370, 0, 0.055, 0.065, g.L * 0.83);
  for (const z of g.wheels) wheel(z);
  for (const end of [-1, 1]) {
    round(M.steel, 0, 0.3967, end * (row.d / 2 - 0.0425), 1.035, 0.08, 0.07, 0.016);
    for (const x of [-0.45, 0.45]) bolt(x, 0.3967, end * (row.d / 2 - 0.0065), end > 0 ? '+z' : '-z');
  }
  for (const side of [-1, 1]) {
    round(M.tail, side * 0.368, 0.5467, row.d / 2 - 0.0125, 0.17, 0.09, 0.025, 0.015);
    decal(M.handle, side * 0.416, 0.5467, row.d / 2 - 0.0004, 0.025, 0.064, '+z');
  }
  stamp('plate', 0, 0.395, row.d / 2 - 0.0065, 0.245, 0.061);
}

function flatbed(row, source, g) {
  const len = g.bedRear - g.bedFront;
  round(M.wood, 0, 0.4387, g.bedCenter, 1.15, 0.13, len, 0.012, { uv: 1.1, res: 0.30 });
  for (const side of [-1, 1]) {
    round(M.body, side * 0.555, 0.6287, g.bedCenter, 0.04, 0.32, len, 0.010);
    // Existing raised rail, its posts, and variant cross-members are retained.
    cyl(M.steel, side * 0.5455, 0.8287, g.bedCenter, 0.012, len * 0.90, 'z', { seg: 8 });
    for (const z of [g.bedFront + 0.10, g.bedRear - 0.10]) cyl(M.steel, side * 0.5455, 0.7772, z, 0.012, 0.137, 'y', { seg: 8 });
    for (let k = 0; k < 3; k++) {
      const z = g.bedFront + 0.18 + (len - 0.36) * k / 2;
      slab(M.body, side * 0.579, 0.632, z, 0.015, 0.265, 0.026);
      bolt(side * 0.588, 0.708, z, side > 0 ? '+x' : '-x');
      bolt(side * 0.588, 0.541, z, side > 0 ? '+x' : '-x');
    }
    const facing = side > 0 ? '+x' : '-x';
    stamp('freight', side * 0.576, 0.636, g.bedCenter, 0.46, 0.172, facing);
    for (const z of [g.bedFront + 0.30, g.bedRear - 0.30]) {
      round(M.steel, side * 0.581, 0.516, z, 0.016, 0.04, 0.11, 0.007);
      loop(M.steel, side * 0.591, 0.492, z, 0.027, 0.005, 'x', 8);
    }
  }
  round(M.body, 0, 0.6287, g.bedRear, 1.15, 0.32, 0.04, 0.010);
  stamp('load', 0, 0.650, g.bedRear + 0.021, 0.40, 0.125);
  for (const x of [-0.39, 0.39]) {
    round(M.steel, x, 0.509, g.bedRear + 0.030, 0.13, 0.035, 0.023, 0.010);
    cyl(M.steel, x, 0.510, g.bedRear + 0.046, 0.014, 0.16, 'x', { seg: 8 });
    stamp('latch', x, 0.744, g.bedRear + 0.021, 0.12, 0.037);
  }
  for (let k = 0; k < source.variant; k++) {
    const z = g.bedFront + len * (k + 1) / (source.variant + 1);
    cyl(M.steel, 0, 0.8287, z, 0.012, 1.081, 'x', { seg: 8 });
  }
  // Fine board joints and fastening heads read as a real wooden load floor.
  for (const x of [-0.35, -0.117, 0.117, 0.35]) decal(M.chassis, x, 0.5045, g.bedCenter, 0.002, len - 0.06, 'up');
  for (const x of [-0.46, 0.46]) for (const z of [g.bedFront + 0.16, g.bedRear - 0.16]) decal(M.steel, x, 0.5055, z, 0.018, 0.018, 'up');
  // A thin end strip and amber marker lenses finish the existing drop sides.
  slab(M.wood, 0, 0.501, g.bedFront + 0.018, 1.06, 0.018, 0.026);
  for (const side of [-1, 1]) {
    decal(M.head, side * 0.576, 0.557, g.bedRear - 0.16, 0.054, 0.022, side > 0 ? '+x' : '-x');
  }
}

function tanker(row, source, g) {
  const cy = 1.0187, r = 0.55, front = g.tankCenter - g.tankLength / 2, back = g.tankCenter + g.tankLength / 2;
  cyl(M.body, 0, cy, g.tankCenter, r, g.tankLength, 'z', { seg: 24, bevel: 0.042, res: 0.50, uv: 1.6 });
  // Rolled seams stay the original tank paint rather than introducing grey bands.
  for (const z of [front + 0.23, back - 0.23]) loop(M.body, 0, cy, z, r + 0.001, 0.006, 'z', 20);
  for (let k = 0; k <= source.variant; k++) {
    const z = front + 0.377 + (g.tankLength - 0.754) * k / source.variant;
    round(M.steel, 0, 0.5387, z, 0.75, 0.22, 0.10, 0.020);
    cyl(M.ivory, 0, row.h - 0.047, z, 0.13, 0.09, 'y', { seg: 12, bevel: 0.009 });
    // Ivory caps, their small hinge tabs, and ivory folding grips stay ivory.
    slab(M.ivory, 0.117, row.h - 0.045, z, 0.035, 0.025, 0.07);
    // Low arch handle and six tiny fasteners, all within the original lid height.
    for (const x of [-0.033, 0.033]) slab(M.ivory, x, row.h - 0.011, z, 0.013, 0.016, 0.022);
    slab(M.ivory, 0, row.h - 0.006, z, 0.079, 0.010, 0.022);
    for (let j = 0; j < 6; j++) {
      const a = Math.PI * j / 3, bx = Math.cos(a) * 0.095, bz = z + Math.sin(a) * 0.095;
      // Two-millimetre raised screw heads define the catalog height exactly.
      const head = decal(M.steel, bx, row.h, bz, 0.011, 0.011, 'up');
      head.decal = false;
    }
  }
  for (const side of [-1, 1]) {
    const facing = side > 0 ? '+x' : '-x';
    stamp('water', side * (r + 0.001), cy + 0.015, g.tankCenter, 0.67, 0.251, facing);
    // Valve block, capped delivery pipe, metal coupling, and red handwheel.
    const z = back - 0.12;
    cyl(M.steel, side * 0.39, 0.573, z, 0.030, 0.30, 'x', { seg: 8 });
    cyl(M.steel, side * 0.539, 0.573, z, 0.054, 0.044, 'x', { seg: 10 });
    cyl(M.ivory, side * 0.567, 0.573, z, 0.041, 0.019, 'x', { seg: 8 });
    loop(M.tail, side * 0.43, 0.636, z, 0.047, 0.008, 'y', 12);
    slab(M.tail, side * 0.43, 0.636, z, 0.087, 0.010, 0.009);
    slab(M.tail, side * 0.43, 0.636, z, 0.009, 0.010, 0.087);
    stamp('valve', side * 0.45, 0.600, g.tankCenter, 0.33, 0.103, facing);
  }
  // Rear service gauge and serial plate; original tank ends remain painted.
  stamp('gauge', -0.16, 1.075, back + 0.001, 0.17, 0.17);
  stamp('serial', 0.04, 0.862, back + 0.001, 0.32, 0.080);
  // Compact service ladder and a coiled hose live on the existing tank chassis.
  for (const z of [back - 0.25, back - 0.50]) cyl(M.steel, 0.566, 0.945, z, 0.012, 0.86, 'y', { seg: 6 });
  for (const y of [0.57, 0.75, 0.93, 1.11, 1.29]) cyl(M.steel, 0.566, y, back - 0.375, 0.012, 0.274, 'z', { seg: 6 });
  loop(M.tyre, -0.564, 0.635, g.tankCenter - 0.26, 0.112, 0.013, 'x', 12);
}

function normalize(row) {
  const parts = allParts();
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (max[k] - min[k]));
  if (scale.some(v => Math.abs(1 - v) > 0.001)) throw Error('Truck envelope drift: ' + JSON.stringify({ min, max, scale }));
  const targetMin = [-row.w / 2, 0, -row.d / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] + targetMin[k];
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...n);
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / len;
    }
    bounds(p);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error('Over 10000 points: ' + points);
}

export default async function make(row) {
  const source = SOURCES[row.short];
  if (!source) throw Error('Not a prp149 asset: ' + row.short);
  const g = layout(row, source);
  frame(row, source, g);
  cab(row, source, g);
  if (source.tank) tanker(row, source, g); else flatbed(row, source, g);
  normalize(row);
  return { ...await surfaces(source), bake: { strength: 0.17, far: 0.17, rays: 24 } };
}
