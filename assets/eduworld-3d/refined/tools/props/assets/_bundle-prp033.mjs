// Care furniture: keep the originals' rockers, separate footstools, low wooden
// sofa plinths, seat divisions and +z fronts. All dimensions below are metres.
import { roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { surfaces } from './_bundle-prp033-textures.mjs';

const M = { cloth: 0, wood: 1, ivory: 2, linen: 3, metal: 4, atlas: 5, edge: 6, rubber: 7 };
const normal = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rb = (m, x, y, z, w, h, d, r = 0.008, seg = 1, res = 2) => roundedBox(m, x, y, z, w, h, d, r, { seg, res, uv: m === M.wood ? 0.8 : 0.45 });

function bounds(p) {
  p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
    p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
  }
  return p;
}

// Low-count swept cord, used for actual raised cushion welting and stitched
// seams. Four or five sides are enough at a 1.5–3 mm radius.
function cord(material, points, radius = 0.002, closed = false, sides = 5) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  points.forEach((pt, i) => {
    const prev = points[i ? i - 1 : closed ? points.length - 1 : 0];
    const next = points[i < points.length - 1 ? i + 1 : closed ? 0 : i];
    const tangent = normal(next.map((v, k) => v - prev[k]));
    const u = normal(cross(tangent, Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]));
    const v = cross(tangent, u);
    for (let s = 0; s < sides; s++) {
      const a = s * Math.PI * 2 / sides, n = u.map((q, k) => q * Math.cos(a) + v[k] * Math.sin(a));
      p.positions.push(...pt.map((q, k) => q + n[k] * radius));
      p.normals.push(...n); p.uvs.push(s / sides, i / points.length);
    }
  });
  for (let i = 0; i < points.length - (closed ? 0 : 1); i++) for (let s = 0; s < sides; s++) {
    const a = i * sides + s, b = i * sides + (s + 1) % sides;
    const c = ((i + 1) % points.length) * sides + s, d = ((i + 1) % points.length) * sides + (s + 1) % sides;
    p.indices.push(a, b, d, a, d, c);
  }
  allParts().push(bounds(p)); return p;
}

function outline(material, cx, cy, cz, w, h, plane = 'up', radius = 0.002, corner = 0.025) {
  const r = Math.min(corner, w / 3, h / 3), pts = [];
  for (let i = 0; i < 4; i++) {
    const sx = i === 0 || i === 3 ? 1 : -1, sy = i < 2 ? 1 : -1;
    for (let j = 0; j <= 3; j++) {
      const a = (i * Math.PI / 2) + j * Math.PI / 6;
      const x = sx * (w / 2 - r) + Math.cos(a) * r;
      const y = sy * (h / 2 - r) + Math.sin(a) * r;
      pts.push(plane === 'up' ? [cx + x, cy, cz - y] : [cx + x, cy + y, cz]);
    }
  }
  return cord(material, pts, radius, true);
}

function patch(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = ((tile % 4) + p.uvs[i]) / 4;
    p.uvs[i + 1] = (Math.floor(tile / 4) + p.uvs[i + 1]) / 4;
  }
  return p;
}

function bolt(x, y, z, axis = 'z') {
  cylinder(M.metal, x, y, z, 0.008, 0.0035, { axis, seg: 8, res: 2 });
  // A flush inset slot needs only four points; keep geometry for the head.
  if (axis === 'x') decal(M.rubber, x + Math.sign(x) * 0.0019, y, z, 0.009, 0.002, x > 0 ? '+x' : '-x');
  else decal(M.rubber, x, y, z + Math.sign(z || 1) * 0.0019, 0.009, 0.002, z >= 0 ? '+z' : '-z');
}

function rocker(x) {
  const p = { material: M.wood, positions: [], normals: [], uvs: [], indices: [] };
  const sections = 16, halfLength = 0.548125, centre = -0.200925;
  const ring = [[1, 0.62], [0.70, 1], [-0.70, 1], [-1, 0.62], [-1, -0.62], [-0.70, -1], [0.70, -1], [1, -0.62]];
  for (let i = 0; i <= sections; i++) {
    const t = -1 + 2 * i / sections, z = centre + halfLength * t, y = 0.018 + 0.119 * t * t;
    const slope = 0.238 * t / halfLength;
    ring.forEach(([u, v]) => {
      p.positions.push(x + u * 0.023, y + v * 0.018, z);
      p.normals.push(...normal([u, v, -v * slope])); p.uvs.push((z + 1) / 0.8, (u + v) * 0.035);
    });
  }
  for (let i = 0; i < sections; i++) for (let j = 0; j < 8; j++) {
    const a = i * 8 + j, b = i * 8 + (j + 1) % 8;
    p.indices.push(a, b, b + 8, a, b + 8, a + 8);
  }
  for (const i of [0, sections]) {
    const off = p.positions.length / 3, z = centre + (i ? halfLength : -halfLength), y = 0.137;
    p.positions.push(x, y, z); p.normals.push(0, 0, i ? 1 : -1); p.uvs.push(0.5, 0.5);
    for (let j = 0; j < 8; j++) p.indices.push(...(i ? [off, i * 8 + j, i * 8 + (j + 1) % 8] : [off, (j + 1) % 8, j]));
  }
  allParts().push(bounds(p));
}

function chair(variant) {
  const z = -0.200925, stoolZ = 0.54905;
  for (const side of [-1, 1]) {
    const x = side * 0.259;
    rocker(x);
    for (const dz of [-0.216, 0.216]) {
      const bz = z + dz, bottom = 0.018 + 0.119 * (dz / 0.548125) ** 2;
      rb(M.wood, x, (bottom + 0.399) / 2, bz, 0.043, 0.399 - bottom, 0.043, 0.008);
      bolt(x + side * 0.024, 0.348, bz, 'x');
    }
    rb(M.edge, side * 0.266, 0.6423, -0.4817, 0.035, 0.432, 0.045, 0.009);
    // The four splayed arm struts follow the original's outward slope.
    for (const dz of [-0.18, 0.18]) {
      const p = rb(M.edge, side * 0.3205, 0.5153, z + dz, 0.029, 0.248, 0.027, 0.008);
      transform(p, { rotZ: -side * 26, about: [side * 0.3205, 0.5153, z + dz] });
    }
    rb(M.wood, side * 0.375, 0.638, z, 0.070, 0.030, 0.684, 0.014, 2);
    rb(M.ivory, side * 0.375, 0.6595, z, 0.070, 0.037, 0.666, 0.017, 2);
    bolt(side * 0.377, 0.616, z + 0.25, 'x');
  }
  rb(M.wood, 0, 0.388, z, 0.674, 0.033, 0.688, 0.010);
  rb(M.cloth, 0, 0.423, z, 0.700, 0.074, 0.720, 0.030, 2);
  outline(M.edge, 0, 0.4608, z, 0.620, 0.640, 'up', 0.0018, 0.034);
  rb(M.cloth, 0, 0.7623, -0.4817, 0.672, 0.312, 0.075, 0.030, 2);
  outline(M.edge, 0, 0.7623, -0.4427, 0.628, 0.270, 'front', 0.0021, 0.030);
  for (const x of [-0.105, 0.105]) {
    cord(M.edge, [[x, 0.653, -0.4425], [x, 0.76, -0.4418], [x, 0.875, -0.4425]], 0.0012, false, 4);
    cylinder(M.cloth, x, 0.770, -0.439, 0.009, 0.004, { axis: 'z', seg: 8, res: 2 });
  }
  // A removable little lumbar pad, with a stitched leaf panel and wash tab.
  rb(M.linen, 0.015, 0.550, -0.392, 0.327, 0.190, 0.114, 0.035, 2);
  outline(M.ivory, 0.015, 0.550, -0.333, 0.257, 0.120, 'front', 0.0018, 0.022);
  patch(6, 0.015, 0.550, -0.3335, 0.160, 0.094);
  patch(4, 0.193, 0.532, -0.378, 0.028, 0.018, '+x');
  // Rear cloth pocket: an open dark mouth, bound edge, folded muslin inside.
  rb(M.edge, 0.115, 0.715, -0.523, 0.224, 0.124, 0.010, 0.010);
  rb(M.linen, 0.115, 0.704, -0.532, 0.218, 0.104, 0.016, 0.012);
  rb(M.ivory, 0.115, 0.753, -0.543, 0.216, 0.012, 0.015, 0.004);
  rb(M.linen, 0.088, 0.767, -0.530, 0.092, 0.062, 0.015, 0.006);
  outline(M.ivory, 0.115, 0.704, -0.542, 0.182, 0.068, 'front', 0.0012, 0.014);
  patch(12, 0.115, 0.706, -0.542, 0.117, 0.048, '-z');
  patch(0, -0.14, 0.846, -0.5205, 0.204, 0.070, '-z');
  patch(7 + variant, -0.235, 0.716, -0.5205, 0.080, 0.040, '-z');
  // Footrest silhouette and support construction distinguish all variants.
  rb(M.wood, 0, 0.224, stoolZ, 0.529, 0.040, 0.380, 0.009);
  rb(M.cloth, 0, 0.269, stoolZ, 0.550, 0.060, 0.400, 0.024, 2);
  outline(M.edge, 0, 0.2998, stoolZ, 0.486, 0.336, 'up', 0.0017, 0.026);
  if (variant === 3) {
    for (const side of [-1, 1]) {
      rb(M.edge, side * 0.185, 0.1203, stoolZ, 0.055, 0.220, 0.320, 0.014);
      rb(M.rubber, side * 0.185, 0.007, stoolZ, 0.056, 0.014, 0.304, 0.005);
    }
    rb(M.edge, 0, 0.160, stoolZ - 0.152, 0.390, 0.065, 0.040, 0.008);
  } else {
    const lx = variant === 2 ? 0.195 : 0.205;
    for (const side of [-1, 1]) {
      for (const dz of [-0.13, 0.13]) {
        rb(M.edge, side * lx, 0.1203, stoolZ + dz, 0.045, 0.220, 0.045, 0.009);
        rb(M.rubber, side * lx, 0.0085, stoolZ + dz, 0.047, 0.017, 0.047, 0.004);
      }
      if (variant === 2) rb(M.edge, side * lx, 0.14, stoolZ, 0.045, 0.035, 0.315, 0.007);
    }
    if (variant === 2) rb(M.edge, 0, 0.160, stoolZ - 0.132, 0.390, 0.055, 0.040, 0.007);
  }
  patch(1, 0, 0.224, stoolZ + 0.1908, 0.141, 0.028);
  for (const x of [-0.205, 0.205]) bolt(x, 0.224, stoolZ + 0.1918);
}

function sofa(variant) {
  const seats = variant === 3 ? 4 : variant === 2 ? 3 : 2;
  const seatSpan = 1.75, pitch = seatSpan / seats;
  // Preserve the panel-foot version, and the four-foot/reinforced versions.
  if (variant === 3) {
    for (const side of [-1, 1]) {
      rb(M.wood, side * 0.785, 0.100, 0.0025, 0.055, 0.200, 1.120, 0.012);
      rb(M.rubber, side * 0.785, 0.008, 0.0025, 0.055, 0.016, 1.095, 0.004);
    }
    rb(M.wood, 0, 0.136, -0.4535, 1.59, 0.065, 0.040, 0.008);
  } else {
    for (const side of [-1, 1]) {
      for (const z of [-0.5275, 0.5325]) {
        rb(M.wood, side * 0.805, 0.100, z, 0.045, 0.200, 0.045, 0.009);
        rb(M.rubber, side * 0.805, 0.009, z, 0.048, 0.018, 0.048, 0.004);
      }
      if (variant === 2) rb(M.wood, side * 0.805, 0.13, 0.0025, 0.045, 0.035, 1.10, 0.008);
    }
    if (variant === 2) rb(M.wood, 0, 0.136, -0.3935, 1.61, 0.055, 0.040, 0.008);
  }
  rb(M.wood, 0, 0.28, 0.0025, 1.75, 0.200, 1.20, 0.022, 1, 0.55);
  // Slim plinth lips, and the front pull for unfolding the existing sofa bed.
  rb(M.edge, 0, 0.366, 0.0025, 1.732, 0.016, 1.176, 0.006);
  rb(M.rubber, 0.07, 0.287, 0.603, 0.248, 0.045, 0.006, 0.013);
  for (const x of [-0.023, 0.163]) rb(M.metal, x, 0.285, 0.608, 0.018, 0.026, 0.012, 0.005);
  rb(M.edge, 0.07, 0.290, 0.615, 0.198, 0.018, 0.014, 0.006);
  patch(2, -0.49, 0.280, 0.6035, 0.282, 0.100);
  patch(3, 0.429, 0.288, 0.6035, 0.186, 0.075);
  for (const side of [-1, 1]) {
    // Top caps carry the full original width; the inset sides leave room for
    // a shallow practical pocket without increasing the catalog footprint.
    rb(M.ivory, side * 0.825, 0.505, 0.0025, 0.113, 0.310, 1.20, 0.021, 1, 0.60);
    rb(M.ivory, side * 0.825, 0.666, 0.0025, 0.130, 0.048, 1.20, 0.021, 2);
    rb(M.wood, side * 0.825, 0.368, 0.0025, 0.113, 0.025, 1.16, 0.008);
    bolt(side * 0.884, 0.412, 0.48, 'x');
    bolt(side * 0.884, 0.412, -0.44, 'x');
  }
  for (let i = 0; i < seats; i++) {
    const x = (i + 0.5) * pitch - seatSpan / 2;
    rb(M.cloth, x, 0.420, 0.0175, pitch - 0.025, 0.120, 1.140, 0.033, 2, 0.65);
    outline(M.edge, x, 0.4808, 0.0175, pitch - 0.100, 1.065, 'up', 0.0018, 0.036);
    // A single short rear channel per seat keeps the original continuous back.
    cord(M.edge, [[x, 0.552, -0.4505], [x, 0.742, -0.4498], [x, 0.879, -0.4505]], 0.0013, false, 4);
    cylinder(M.cloth, x, 0.741, -0.4475, 0.010, 0.004, { axis: 'z', seg: 8, res: 2 });
  }
  rb(M.cloth, 0, 0.680, -0.5275, 1.750, 0.520, 0.150, 0.034, 2, 0.7);
  outline(M.edge, 0, 0.683, -0.450, 1.698, 0.456, 'front', 0.0025, 0.030);
  outline(M.edge, 0, 0.681, -0.6040, 1.682, 0.454, 'front', 0.0022, 0.026);
  patch(2, 0.558, 0.540, -0.6049, 0.235, 0.082, '-z');
  // One removable linen cushion, with stitched edging and a woven leaf panel.
  const pillowStart = allParts().length, pc = [-0.47, 0.600, -0.365];
  rb(M.linen, ...pc, 0.340, 0.282, 0.112, 0.045, 2);
  outline(M.ivory, pc[0], pc[1], pc[2] + 0.058, 0.295, 0.240, 'front', 0.0023, 0.032);
  patch(6, pc[0], pc[1], pc[2] + 0.059, 0.235, 0.156);
  patch(4, pc[0] + 0.178, pc[1] - 0.063, pc[2], 0.038, 0.025, '+x');
  for (const p of allParts().slice(pillowStart)) transform(p, { rotX: -12, rotZ: -8, about: pc });
  // A folded cotton throw leaves the sofa's seat divisions easy to identify.
  for (let i = 0; i < 2; i++) rb(M.linen, 0.46, 0.491 + i * 0.020, 0.240 - i * 0.015, 0.395, 0.025, 0.365 - i * 0.016, 0.009);
  patch(7, 0.46, 0.5245, 0.223, 0.355, 0.300, 'up');
  // Bound side pouch and a real slim care booklet, all inside the arm width.
  rb(M.edge, 0.881, 0.505, 0.175, 0.009, 0.198, 0.287, 0.009);
  rb(M.linen, 0.885, 0.482, 0.175, 0.008, 0.147, 0.280, 0.009);
  rb(M.ivory, 0.884, 0.582, 0.148, 0.007, 0.120, 0.205, 0.004);
  for (const z of [0.048, 0.302]) cord(M.ivory, [[0.8888, 0.425, z], [0.8888, 0.480, z], [0.8888, 0.536, z]], 0.0012, false, 4);
  patch(5, 0.888, 0.587, 0.148, 0.188, 0.098, '+x');
  patch(12, 0.8895, 0.482, 0.175, 0.173, 0.075, '+x');
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(00[123])-v1$/)?.[1] || 1);
  const isChair = row.short.includes('nursing-chair');
  const colours = { 1: P.sky, 2: P.sage, 3: P.blush };
  const textures = await surfaces(colours[variant]);
  (isChair ? chair : sofa)(variant);
  // Fit all geometry (not only its metadata) to the exact catalog envelope.
  // This also corrects the source rockers' tiny left/right asymmetry.
  const parts = allParts();
  parts.forEach(bounds);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k];
      const n = normal(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    bounds(p);
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp033 point budget exceeded: ${points}`);
  const color = c => [...c.map(v => v / 255), 1];
  return {
    textures,
    materials: [
      { name: 'Woven upholstery', texture: 0 },
      { name: 'Warm oak grain', texture: 1 },
      { name: 'Ivory washable trim', texture: 2 },
      { name: 'Cotton linen', texture: 3 },
      { name: 'Brushed fasteners', texture: 4 },
      { name: 'Shared Korean care labels', texture: 5 },
      { name: 'Tailored piping and frame', color: color(variant === 3 ? P.clay : P.teal) },
      { name: 'Quiet rubber and recesses', color: color(P.charcoal) },
    ],
    bake: { strength: 0.42 },
  };
}
