// C24: two public restrooms and two bathhouses. Dimensions below are measured from the originals.
// In particular, B's bathhouse pavilion stays offset to the rear left and every hip keeps its ridge.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { REGIONS, sharedTextures } from './_bundle-bld146-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgba = (c, k = 1) => [...c.map((v) => v / 255 * k), 1];
const B = (row) => /-b-v1$/.test(row.short || row.id || '') || row.name.includes('B ·');
const soft = { seg: 1, res: 10 };

function palette(wall, accent) {
  const materials = [];
  const add = (name, color, texture) => {
    materials.push({ name, ...(color ? { color: rgba(color) } : {}), ...(texture === undefined ? {} : { texture }) });
    return materials.length - 1;
  };
  return { materials,
    wall: add('Smooth pastel render', wall), trim: add('Ivory stone frames', P.ivory),
    accent: add('Painted joinery', accent), canopy: add('Sage green canvas', P.sage.map(v => v * 0.62)), dark: add('Graphite fittings', P.charcoal.map(v => v * 0.5)),
    roof: add('Slate hip roof', null, 3), roofEdge: add('Slate eaves', mix(P.navy, P.charcoal, 0.6).map(v => v * 0.55)),
    tile: add('Glazed ceramic dado', mix(P.ivory, accent, 0.3), 1),
    wood: add('Oak bench slats', null, 2), brass: add('Brass door hardware', P.brass),
    metal: add('Painted service metal', P.steel), green: add('Shrub leaves', mix(P.sage, P.teal, 0.4)),
    pot: add('Terracotta pots', P.clay), soil: add('Potting soil', P.charcoal.map(v => v * 0.4)),
    light: add('Warm lamp diffuser', P.butter), atlas: add('Korean signs and amenity plaques', null, 0),
    // Preserve the original bathhouse's flat, opaque jade glazing, including its original RGB.
    glass: (() => { materials.push({ name: 'Original clean jade glass', color: [0.347, 0.624, 0.558, 1] }); return materials.length - 1; })(),
    privacy: add('Flat blue privacy glass', mix(P.sky, P.teal, 0.5)),
    interior: add('Pale interior curtains', P.cream),
  };
}

function patch(mat, region, x, y, z, w, h, facing = '+z') {
  const q = decal(mat, x, y, z, w, h, facing), [a, b, c, d] = REGIONS[region];
  q.uvs = q.uvs.map((v, i) => (i % 2 ? b + v * d : a + v * c) / 256);
  return q;
}

function plate(m, region, x, y, z, w, h, facing = '+z') {
  const q = box(m.trim, 0, 0, 0, w + 0.035, h + 0.025, 0.025);
  if (facing === '-z') transform(q, { rotY: 180 });
  if (facing === '+x') transform(q, { rotY: 90 });
  transform(q, { move: [x, y, z] });
  const n = facing === '+x' ? [1, 0] : facing === '-z' ? [0, -1] : [0, 1];
  patch(m.atlas, region, x + n[0] * 0.017, y, z + n[1] * 0.017, w, h, facing);
}

function door(m, x, z, { w = 0.68, h = 1.5, floor = 0.18, facing = '+z', plaque, step = true } = {}) {
  // Build locally, so a rear entrance is a complete framed door with hardware and a threshold too.
  const start = allParts().length;
  box(m.dark, 0, floor + h / 2, -0.021, w + 0.035, h + 0.025, 0.04);
  roundedBox(m.accent, 0, floor + h / 2, 0, w, h, 0.06, 0.012, soft);
  for (const side of [-1, 1]) box(m.trim, side * (w / 2 + 0.04), floor + (h + 0.08) / 2, -0.047, 0.08, h + 0.08, 0.12);
  box(m.trim, 0, floor + h + 0.04, -0.047, w + 0.16, 0.08, 0.12);
  for (const sx of [-0.3, 0, 0.3]) box(m.brass, w * sx, floor + h / 2, 0.039, 0.018, h - 0.2, 0.012);
  for (const yy of [floor + h * 0.25, floor + h * 0.75]) box(m.brass, -w / 2 + 0.02, yy, 0.04, 0.025, 0.065, 0.025);
  box(m.brass, w * 0.27, floor + h * 0.51, 0.063, 0.04, 0.11, 0.038);
  box(m.brass, w * 0.27 - 0.045, floor + h * 0.51, 0.088, 0.12, 0.022, 0.025);
  box(m.dark, 0, floor + 0.09, 0.032, w - 0.09, 0.12, 0.012);
  box(m.trim, 0, floor - 0.025, 0.015, w + 0.18, 0.05, 0.22);
  if (plaque) plate(m, plaque, 0, floor + h * 0.78, 0.046, 0.26, 0.23);
  if (step) box(m.trim, 0, 0.055, 0.12, w + 0.2, 0.11, 0.31);
  for (const p of allParts().slice(start)) transform(p, { rotY: facing === '-z' ? 180 : 0, move: [x, 0, z] });
}

function lamp(m, x, y, z, facing = '+z') {
  const first = allParts().length;
  box(m.dark, 0, y, -0.01, 0.18, 0.23, 0.055);
  roundedBox(m.light, 0, y, 0.04, 0.13, 0.16, 0.07, 0.018, soft);
  box(m.accent, 0, y + 0.105, 0.04, 0.21, 0.04, 0.14);
  for (const p of allParts().slice(first)) transform(p, { rotY: facing === '-z' ? 180 : 0, move: [x, 0, z] });
}

function window(m, x, y, z, w, h, { facing = '+z', original = false, cross = false, curtain = false } = {}) {
  const first = allParts().length, t = original ? 0.065 : 0.055;
  box(m.dark, 0, y, 0.012, w + 0.025, h + 0.025, 0.024);
  box(original ? m.glass : m.privacy, 0, y, 0.042, w, h, 0.036);
  for (const sx of [-1, 1]) box(m.trim, sx * (w / 2 + t / 2), y, 0.045, t, h + 2 * t, 0.075);
  for (const sy of [-1, 1]) box(m.trim, 0, y + sy * (h / 2 + t / 2), 0.045, w, t, 0.075);
  if (cross) {
    box(m.trim, 0, y, 0.08, 0.035, h, 0.024);
    box(m.trim, 0, y - 0.0475, 0.08, w, 0.035, 0.024);
  } else box(m.trim, 0, y, 0.08, 0.03, h, 0.024);
  box(m.trim, 0, y - h / 2 - t - 0.015, 0.07, w + 0.22, 0.07, 0.19);
  if (curtain) for (const sx of [-1, 1]) {
    box(m.interior, sx * (w / 2 - 0.055), y, 0.063, 0.08, h - 0.02, 0.012);
    box(m.brass, sx * (w / 2 - 0.055), y - 0.1, 0.073, 0.085, 0.03, 0.008);
  }
  for (const p of allParts().slice(first)) transform(p, { rotY: facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0, move: [x, 0, z] });
}

function dado(m, w, d, cz, top = 0.63) {
  const h = top - 0.18;
  for (const s of [-1, 1]) {
    box(m.tile, s * (w / 2 + 0.006), 0.18 + h / 2, cz, 0.012, h, d, { uv: 1.1 });
    box(m.trim, s * (w / 2 + 0.014), top, cz, 0.028, 0.055, d + 0.028);
    box(m.tile, 0, 0.18 + h / 2, cz + s * (d / 2 + 0.006), w, h, 0.012, { uv: 1.1 });
    box(m.trim, 0, top, cz + s * (d / 2 + 0.014), w, 0.055, 0.028);
  }
}

function parapet(m, cx, y, cz, w, d) {
  box(m.roofEdge, cx, y - 0.075, cz, w, 0.13, d);
  for (const s of [-1, 1]) {
    box(m.trim, cx + s * w / 2, y, cz, 0.1, 0.28, d);
    box(m.trim, cx, y, cz + s * d / 2, w, 0.28, 0.1);
  }
}

function hip(m, cx, y, cz, w, d, rise) {
  // The original hip has a ridge exactly half the eave width, rather than a pyramid or a gable.
  const corners = [[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]];
  const ridge = [[-w / 4, rise, 0], [w / 4, rise, 0]];
  const faces = [[corners[0], corners[1], ridge[1], ridge[0]], [corners[1], corners[2], ridge[1]], [corners[2], corners[3], ridge[0], ridge[1]], [corners[3], corners[0], ridge[0]]];
  for (const verts of faces) {
    const a = verts[1].map((v, k) => v - verts[0][k]), b = verts[2].map((v, k) => v - verts[0][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n);
    const positions = verts.flatMap(v => [v[0] + cx, v[1] + y, v[2] + cz]);
    const part = { material: m.roof, positions, normals: verts.flatMap(() => n.map(v => v / l)),
      uvs: verts.flatMap(v => [v[0] / 2.2, v[2] / 2.2]), indices: verts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
      box: { min: [cx - w / 2, y, cz - d / 2], max: [cx + w / 2, y + rise, cz + d / 2] } };
    allParts().push(part);
  }
  for (const s of [-1, 1]) {
    box(m.roofEdge, cx, y, cz + s * d / 2, w, 0.12, 0.1);
    box(m.roofEdge, cx + s * w / 2, y, cz, 0.1, 0.12, d);
  }
}

function vent(m, x, floor, z, height = 0.5) {
  box(m.trim, x, floor + height / 2, z, 0.5, height, 0.325);
  for (let i = 0; i < 4; i++) box(m.roofEdge, x, floor + 0.1 + i * (height - 0.18) / 3, z + 0.17, 0.4, 0.04, 0.03);
}

function plant(m, x, z, { floor = 0, wide = false } = {}) {
  const w = wide ? 0.7 : 0.32, d = wide ? 0.27 : 0.32;
  roundedBox(m.pot, x, floor + 0.145, z, w, 0.29, d, 0.025, soft);
  box(m.trim, x, floor + 0.28, z, w + 0.02, 0.04, d + 0.02);
  box(m.soil, x, floor + 0.304, z, w - 0.05, 0.012, d - 0.05);
  for (const sx of wide ? [-0.21, 0, 0.21] : [-0.065, 0.065]) {
    box(m.green, x + sx, floor + 0.4, z, 0.028, 0.2, 0.028);
    for (const side of [-1, 1]) {
      const p = box(m.green, x + sx + side * 0.055, floor + 0.44, z, 0.13, 0.17, 0.105);
      transform(p, { rotZ: side * -25, about: [x + sx, floor + 0.4, z] });
    }
    cylinder(m.green, x + sx, floor + 0.55, z, 0.075, 0.12, { seg: 6, res: 1 });
  }
}

function bench(m, x, z, w = 1.1, { facing = '+z' } = {}) {
  const first = allParts().length;
  for (const side of [-1, 1]) {
    box(m.dark, side * (w / 2 - 0.15), 0.2, 0, 0.055, 0.4, 0.3);
    box(m.dark, side * (w / 2 - 0.15), 0.58, -0.12, 0.045, 0.48, 0.045);
  }
  for (const s of [-1, 0, 1]) box(m.wood, 0, 0.435, s * 0.105, w, 0.055, 0.085, { uv: 1 });
  for (const y of [0.61, 0.75]) box(m.wood, 0, y, -0.12, w, 0.1, 0.04, { uv: 1 });
  for (const p of allParts().slice(first)) transform(p, { rotY: facing === '+x' ? 90 : 0, move: [x, 0, z] });
}

function bins(m, x, z, rearEdge) {
  // The little pair at the rear is already present in the originals; keep it separate from the building.
  for (let i = 0; i < 2; i++) {
    const xx = x + i * 0.35, zz = rearEdge === undefined ? z : rearEdge + 0.155;
    roundedBox(i ? m.accent : m.metal, xx, 0.26, zz, 0.28, 0.52, 0.29, 0.02, soft);
    box(m.dark, xx, 0.49, zz + 0.148, 0.16, 0.07, 0.012);
    box(m.trim, xx, 0.55, zz, 0.30, 0.06, 0.31);
    box(m.dark, xx, 0.36, zz + 0.153, 0.12, 0.015, 0.014);
  }
}

function services(m, w, d, cz, top, { bath = false } = {}) {
  const right = w / 2, back = cz - d / 2;
  // Rear drainpipes sit against the wall, and both offsets actually reach their wall brackets.
  for (const xx of [-right + 0.15, right - 0.15]) {
    cylinder(m.metal, xx, (top + 0.15) / 2, back - 0.07, 0.033, top - 0.15, { seg: 8, res: 10 });
    for (const yy of [0.55, top - 0.3]) box(m.accent, xx, yy, back - 0.04, 0.10, 0.04, 0.11);
    box(m.metal, xx, 0.15, back - 0.10, 0.065, 0.08, 0.13);
  }
  // An outdoor condenser on the rear wall, two brackets and one uninterrupted refrigerant conduit.
  const ax = bath ? right - 0.95 : 0.55, az = back - 0.065, ay = bath ? 1.25 : 1.2;
  roundedBox(m.trim, ax, ay, az, 0.76, 0.49, 0.28, 0.02, soft);
  cylinder(m.dark, ax - 0.13, ay, az - 0.148, 0.17, 0.018, { seg: 12, axis: 'z', res: 1 });
  cylinder(m.metal, ax - 0.13, ay, az - 0.163, 0.14, 0.012, { seg: 12, axis: 'z', res: 1 });
  for (const dx of [-0.1, 0, 0.1]) box(m.dark, ax - 0.13 + dx, ay, az - 0.173, 0.012, 0.27, 0.012);
  for (let i = 0; i < 4; i++) box(m.dark, ax + 0.23, ay - 0.12 + i * 0.075, az - 0.151, 0.13, 0.022, 0.012);
  for (const sx of [-1, 1]) box(m.metal, ax + sx * 0.25, ay - 0.28, back - 0.07, 0.055, 0.055, 0.27);
  box(m.trim, ax + 0.43, ay + 0.23, back - 0.038, 0.045, 0.94, 0.076);
  box(m.trim, ax + 0.39, ay - 0.15, back - 0.085, 0.09, 0.04, 0.17);
  window(m, -0.45, bath ? 2.38 : 1.9, back - 0.004, 1.05, 0.4, { facing: '-z' });
  lamp(m, -right + 1.22, 1.86, back - 0.018, '-z');
  plate(m, 'service', -right + 0.75, 1.96, back - 0.038, 0.64, 0.14, '-z');
}

export async function restroom(row) {
  const b = B(row), m = palette(b ? mix(P.peach, P.butter, 0.38) : mix(P.butter, P.sand, 0.4), b ? mix(P.navy, P.teal, 0.55).map(v => v * 0.72) : mix(P.teal, P.sage, 0.22).map(v => v * 0.68));
  const w = row.w - 0.5, d = b ? 3.6663 : 3.8664, cz = b ? 0.12645 : 0.1459;
  const front = cz + d / 2, back = cz - d / 2, roofW = w + 0.4, roofD = d + 0.4;
  roundedBox(m.trim, 0, 0.09, cz, w + 0.15, 0.18, d + 0.15, 0.018, soft);
  box(m.wall, 0, 1.305, cz, w, 2.25, d);
  dado(m, w, d, cz, 0.58);
  if (b) hip(m, 0, 2.43, cz, roofW, roofD, 0.7);
  else parapet(m, 0, 2.57, cz, roofW, roofD);
  vent(m, 0, 2.6, cz, 0.5);
  for (const [i, x] of [row.entrance.x, 0, -row.entrance.x].entries()) {
    const z = row.entrance.z - (i === 1 ? 0.075 : 0.095);
    door(m, x, z, { w: i === 1 ? 0.72 : 0.68, h: i === 1 ? 1.4 : 1.5, plaque: ['male', 'access', 'female'][i], step: false });
    box(m.trim, x, 0.055, row.d / 2 - 0.17, 0.89, 0.11, 0.34);
    lamp(m, x + (i === 2 ? 0.52 : -0.52), 1.86, front + 0.025);
  }
  // Keep the small original central stoop, with individual thresholds also serving the side doors.
  plate(m, 'wc', 0, 2.16, front + 0.065, 2.25, 0.39);
  plate(m, 'wcNumber', w / 2 - 0.4, 1.72, front + 0.025, 0.35, 0.10);
  window(m, w / 2 + 0.004, 1.84, cz + 0.55, 1.18, 0.42, { facing: '+x', curtain: true });
  window(m, -w / 2 - 0.004, 1.84, cz + 0.4, 0.95, 0.42, { facing: '-x', curtain: true });
  services(m, w, d, cz, 2.4);
  bench(m, w / 2 + 0.1, cz + 0.15, b ? 1.3 : 1.1, { facing: '+x' });
  plant(m, w / 2 - 0.25, front + 0.24);
  plant(m, -w / 2 + 0.22, front + 0.24);
  bins(m, -w / 2 + 0.12, back - 0.25, -row.d / 2);
  // A small drip edge above all three doors: remains below and within the original roof silhouette.
  box(m.accent, 0, 1.99, front + 0.11, 3.62, 0.055, 0.24);
  return { materials: m.materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}

function bathSign(m, front) {
  const z = front + 0.13;
  roundedBox(m.accent, 0, 2.795, z, 1.8, 0.75, 0.09, 0.018, soft);
  patch(m.atlas, 'bath', 0, 2.795, z + 0.049, 1.76, 0.72);
  // Preserve the original little classical-bathhouse emblem, in relief above the Korean lettering.
  const y = 2.98, zz = z + 0.065;
  box(m.trim, 0, y - 0.085, zz, 0.48, 0.035, 0.035);
  for (const x of [-0.17, 0, 0.17]) box(m.trim, x, y + 0.025, zz, 0.042, 0.19, 0.035);
  const p = { material: m.trim, positions: [-0.26, y + 0.12, zz + 0.025, 0.26, y + 0.12, zz + 0.025, 0, y + 0.25, zz + 0.025], normals: [0, 0, 1, 0, 0, 1, 0, 0, 1], uvs: [0, 0, 1, 0, 0.5, 1], indices: [0, 1, 2], decal: true, box: { min: [-0.26, y + 0.12, zz + 0.024], max: [0.26, y + 0.25, zz + 0.026] } };
  allParts().push(p);
}

export async function bathhouse(row) {
  const b = B(row), m = palette(b ? mix(P.mint, P.cream, 0.15) : mix(P.butter, P.cream, 0.5), b ? mix(P.navy, P.teal, 0.55).map(v => v * 0.72) : mix(P.teal, P.sage, 0.18).map(v => v * 0.68));
  const w = row.w - 0.5, d = row.d - 1.2, cz = -0.35, wallTop = b ? 3.08 : 3.28;
  const front = cz + d / 2, back = cz - d / 2;
  roundedBox(m.trim, 0, 0.09, cz, w + 0.15, 0.18, d + 0.15, 0.018, soft);
  box(m.wall, 0, (wallTop + 0.18) / 2, cz, w, wallTop - 0.18, d);
  dado(m, w, d, cz, 0.51);
  if (b) {
    parapet(m, 0, 3.22, cz, w + 0.4, d + 0.4);
    const pw = w * 0.55, pd = d * 0.6, px = -w * 0.2, pz = cz - d * 0.15;
    box(m.trim, px, 3.14, pz, pw + 0.15, 0.16, pd + 0.15);
    box(m.wall, px, 3.845, pz, pw, 1.25, pd);
    hip(m, px, 4.47, pz, pw + 0.4, pd + 0.4, 0.7);
    window(m, px, 3.89, pz + pd / 2 + 0.004, 1.25, 0.41, { curtain: true });
    window(m, px + pw / 2 + 0.004, 3.89, pz - 0.1, 0.85, 0.41, { facing: '+x' });
    // Low rooftop hot-water reservoir on the clear right side; below the pavilion ridge.
    for (const zz of [-1.55, -1.05]) box(m.dark, 1.9, 3.31, zz, 0.66, 0.2, 0.055);
    cylinder(m.metal, 1.9, 3.67, -1.3, 0.32, 0.58, { seg: 12, res: 1 });
    cylinder(m.trim, 1.9, 3.98, -1.3, 0.34, 0.07, { seg: 12, res: 1 });
    for (const yy of [3.45, 3.83]) cylinder(m.trim, 1.9, yy, -1.3, 0.327, 0.028, { seg: 12, res: 1 });
    box(m.metal, 2.19, 3.42, -1.3, 0.045, 0.42, 0.045);
  } else hip(m, 0, 3.28, cz, w + 0.4, d + 0.4, 1);
  const dz = row.entrance.z - 1.025;
  door(m, row.entrance.x, dz, { w: 0.9, h: 1.65, step: true });
  plate(m, 'open', 0, 1.52, dz + 0.06, 0.29, 0.25);
  plate(m, 'bathNumber', 0.77, 1.79, front + 0.025, 0.35, 0.10);
  lamp(m, -0.72, 1.86, front + 0.025);
  lamp(m, 0.72, 2.03, front + 0.025);
  const wx = w * 0.3, ww = w * 0.25;
  for (const sx of [-1, 1]) window(m, sx * wx, 1.44, front + 0.05, ww, 1.65, { original: true, cross: true, curtain: true });
  // The original canopy's depth, height, colour family and width are retained exactly.
  const canopyW = w * 0.55;
  box(m.canopy, 0, 2.215, front + 0.45, canopyW, 0.13, 1);
  box(m.trim, 0, 2.155, front + 0.9375, canopyW, 0.09, 0.025);
  for (const sx of [-1, 1]) {
    box(m.canopy, sx * (canopyW / 2 - 0.22), 2.09, front + 0.22, 0.055, 0.25, 0.45);
    plant(m, sx * (w / 2 - 0.33), front + 0.3);
  }
  bathSign(m, front);
  plate(m, 'hours', -0.8, 1.58, front + 0.025, 0.43, 0.12);
  window(m, w / 2 + 0.004, 2.12, -0.6, 1.34, 0.58, { facing: '+x', curtain: true });
  services(m, w, d, cz, wallTop - 0.05, { bath: true });
  bench(m, w / 2 + 0.05, 0.8, 1.35, { facing: '+x' });
  bins(m, -w / 2 + 0.3, back + 0.26);
  plant(m, w / 2 - 0.23, -1.55, { wide: false });
  return { materials: m.materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
