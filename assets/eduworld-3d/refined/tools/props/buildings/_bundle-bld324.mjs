import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures, LABELS } from './_bundle-bld324-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = (c) => [...c.map((v) => v / 255), 1];
const srgb = (c) => [...c.map((v) => { const q = v / 255; return q <= 0.04045 ? q / 12.92 : ((q + 0.055) / 1.055) ** 2.4; }), 1];

function local(x, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, 0, z] });
}

function label(material, key, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = LABELS[key];
  p.uvs = p.uvs.map((q, i) => i % 2 ? (v + q * rh) / 256 : (u + q * rw) / 512);
  return p;
}

function face(material, points) {
  const u = points[1].map((q, i) => q - points[0][i]), v = points[2].map((q, i) => q - points[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: points.flat(), normals: points.flatMap(() => n.map((q) => q / len)),
    uvs: points.flatMap((p) => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))),
      max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))) } });
}

// These offsets are measured from the two source meshes; the entrance and roof outline are never rescaled independently.
function form(row) {
  const B = row.h > 4.5, bw = row.w - 0.5, bd = row.d - 1.25, cz = -0.375;
  return { B, bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2,
    top: B ? 4.48 : 2.98, floors: B ? 3 : 2, floorH: B ? 4.3 / 3 : 1.4 };
}

// Full walls with individual apertures: the original is enclosed, while the window reveals and door returns remain real.
function wall(material, width, top, columns) {
  const bottom = 0.18, t = 0.18;
  const fill = (a, b, y0, y1) => {
    if (b - a > 0.0001 && y1 - y0 > 0.0001)
      box(material, (a + b) / 2, (y0 + y1) / 2, -t / 2, b - a, y1 - y0, t);
  };
  let edge = -width / 2;
  for (const c of [...columns].sort((a, b) => a.x - b.x)) {
    const l = c.x - c.w / 2, r = c.x + c.w / 2;
    fill(edge, l, bottom, top);
    let y = bottom;
    for (const hole of c.holes) { fill(l, r, y, hole[0]); y = hole[1]; }
    fill(l, r, y, top);
    edge = r;
  }
  fill(edge, width / 2, bottom, top);
}

function window(m, x, y, w, h, display = -1) {
  const t = 0.065, iw = w - 2 * t, ih = h - 2 * t;
  box(m.glass, x, y, 0.077, iw, ih, 0.036);
  for (const s of [-1, 1]) {
    box(m.trim, x + s * (w / 2 - t / 2), y, 0.05, t, h, 0.10);
    box(m.trim, x, y + s * (h / 2 - t / 2), 0.05, iw, t, 0.10);
  }
  box(m.trim, x, y, 0.118, 0.035, ih, 0.024);
  box(m.trim, x, y - h * 0.057, 0.118, iw, 0.035, 0.024);
  box(m.trim, x, y - h / 2 - 0.005, 0.09, w + 0.09, 0.07, 0.19);
  if (display >= 0) {
    const p = decal(m.office, x, y, 0.101, iw, ih, '+z');
    p.uvs = p.uvs.map((q, i) => i % 2 ? q : (q + display) / 2);
  }
}

function hipRoof(m, row, f) {
  const x = row.w / 2, z = (row.d - 0.75) / 2, ry = row.h, e = f.top, rx = (row.w - 2.69) / 2;
  const a = [-x, e, f.cz + z], b = [x, e, f.cz + z], c = [x, e, f.cz - z], d = [-x, e, f.cz - z];
  const l = [-rx, ry, f.cz], r = [rx, ry, f.cz];
  face(m.roof, [a, b, r, l]); face(m.roof, [c, d, l, r]);
  face(m.roof, [d, a, l]); face(m.roof, [b, c, r]);
  for (const s of [-1, 1]) {
    box(m.roof, 0, e, f.cz + s * (z - 0.035), row.w, 0.12, 0.07);
    box(m.roof, s * (x - 0.035), e, f.cz, 0.07, 0.12, 2 * z);
  }
  // A small vent on the back slope stays below the existing ridge.
  const vx = f.bw * 0.30, vz = f.cz - 0.69;
  const frontY = ry - (ry - e) * (0.69 - 0.125) / z;
  const backY = ry - (ry - e) * (0.69 + 0.125) / z, ventTop = frontY + 0.095;
  const low = [[vx - 0.115, frontY - 0.002, vz + 0.125], [vx + 0.115, frontY - 0.002, vz + 0.125],
    [vx + 0.115, backY - 0.002, vz - 0.125], [vx - 0.115, backY - 0.002, vz - 0.125]];
  const high = low.map(([x, , z]) => [x, ventTop, z]);
  for (let i = 0; i < 4; i++) face(m.metal, [low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i]]);
  box(m.roof, vx, ventTop + 0.0175, vz, 0.30, 0.035, 0.31);
  for (let i = 0; i < 2; i++) box(m.dark, vx, backY + 0.07 + i * 0.045, vz - 0.133, 0.16, 0.014, 0.015);
}

function flatRoof(m, row, f) {
  const rw = f.bw + 0.40, rd = f.bd + 0.40;
  box(m.roof, 0, 4.545, f.cz, rw, 0.13, rd);
  // Thin, 10 cm cream parapet on the original flat slate deck.
  for (const s of [-1, 1]) {
    box(m.parapet, s * rw / 2, 4.62, f.cz, 0.10, 0.28, rd);
    box(m.parapet, 0, 4.62, f.cz + s * rd / 2, rw, 0.28, 0.10);
  }
  const x = f.bw * 0.3, z = f.cz - f.bd * 0.2;
  box(m.metal, x, 4.655, z, 0.79, 0.09, 0.49);
  box(m.trim, x, row.h - 0.25, z, 0.90, 0.50, 0.585);
  for (let i = 0; i < 4; i++) box(m.roof, x, 4.80 + i * 0.10, z + 0.300, 0.72, 0.045, 0.025);
  // A low roof service hatch adds a separate use detail without a new rooftop landmark.
  box(m.metal, -f.bw * 0.28, 4.635, f.cz - 0.22, 0.67, 0.05, 0.63);
  box(m.trim, -f.bw * 0.28, 4.665, f.cz - 0.22, 0.57, 0.015, 0.53);
}

function entry(m, row, f) {
  const x = row.entrance.x, z = row.entrance.z;
  local(x, z, 0, () => {
    // The front of each dark door leaf is exactly at its catalog entrance plane.
    for (const s of [-1, 1]) {
      box(m.wall, s * 0.405, 0.94, -0.105, 0.07, 1.52, 0.21);
      box(m.trim, s * 0.405, 0.94, -0.015, 0.07, 1.52, 0.08);
    }
    box(m.trim, 0, 1.66, -0.06, 0.88, 0.08, 0.20);
    box(m.door, 0, 0.88, -0.03, 0.72, 1.40, 0.06);
    for (const s of [-1, 0, 1]) box(m.brass, s * 0.225, 0.88, 0.009, 0.012, 1.20, 0.012);
    box(m.brass, 0.225, 0.94, 0.036, 0.03, 0.15, 0.035);
    box(m.brass, 0.192, 0.995, 0.039, 0.08, 0.025, 0.04);
    label(m.sign, 'duty', 0, 1.36, 0.017, 0.30, 0.13);
    box(m.stone, 0, 0.04, 0.09, 0.94, 0.08, 0.34);
    box(m.stone, 0, 0.10, 0.045, 0.90, 0.08, 0.27);
    box(m.trim, 0, 0.155, -0.005, 0.84, 0.03, 0.20);
    box(m.dark, 0, 0.176, -0.015, 0.58, 0.012, 0.15);
  });
  // The original thick olive canopy remains a wall-mounted cantilever, one metre deep.
  box(m.canopy, 0, 2.165, f.front + 0.5, f.bw * 0.6, 0.13, 1);
  for (const s of [-1, 1]) {
    box(m.metal, s * 0.72, 2.065, f.front + 0.19, 0.045, 0.07, 0.37);
    box(m.brass, s * 0.72, 2.07, f.front + 0.045, 0.08, 0.08, 0.09);
  }
  box(m.signBack, 0, 2.225, f.front + 0.10, 1.8, 0.75, 0.09);
  label(m.sign, f.B ? 'nameB' : 'nameA', 0, 2.414, f.front + 0.151, 1.70, 0.34);
  // Small cast-metal lamp housings touch the plaster and stand clear of the sign.
  for (const s of [-1, 1]) {
    box(m.metal, s * 0.58, 1.75, f.front + 0.055, 0.13, 0.19, 0.11);
    box(m.lamp, s * 0.58, 1.745, f.front + 0.12, 0.085, 0.12, 0.024);
    box(m.metal, s * 0.58, 1.86, f.front + 0.075, 0.17, 0.035, 0.15);
  }
  box(m.signBack, 0.75, 1.94, f.front + 0.015, 0.32, 0.16, 0.03);
  label(m.sign, f.B ? 'addressB' : 'addressA', 0.75, 1.94, f.front + 0.035, 0.30, 0.135);
  box(m.trim, -0.70, 1.25, f.front + 0.025, 0.36, 0.56, 0.05);
  label(m.sign, 'hours', -0.70, 1.25, f.front + 0.055, 0.32, 0.23);
}

function ac(m, x, back, y) {
  local(x, back, 180, () => {
    for (const s of [-1, 1]) {
      box(m.metal, s * 0.25, y - 0.25, 0.11, 0.035, 0.04, 0.24);
      box(m.metal, s * 0.25, y - 0.14, 0.025, 0.035, 0.25, 0.05);
    }
    roundedBox(m.trim, 0, y, 0.105, 0.76, 0.43, 0.19, 0.025, soft);
    cylinder(m.metal, -0.15, y, 0.211, 0.145, 0.02, { axis: 'z', seg: 12, res: 8 });
    cylinder(m.steel, -0.15, y, 0.229, 0.044, 0.018, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(m.steel, -0.15, y + i * 0.046, 0.238, 0.25, 0.012, 0.015);
    for (let i = 0; i < 4; i++) box(m.metal, 0.22, y - 0.11 + i * 0.07, 0.207, 0.19, 0.017, 0.015);
    box(m.trim, 0.42, y - 0.30, 0.035, 0.035, 0.58, 0.04);
  });
}

function utilities(m, f) {
  for (const x of [-f.bw / 2 + 0.15, f.bw / 2 - 0.15]) {
    cylinder(m.pipe, x, (f.top + 0.10) / 2, f.back - 0.06, 0.035, f.top - 0.10, { seg: 8, res: 8 });
    box(m.pipe, x, 0.10, f.back - 0.095, 0.07, 0.07, 0.14);
    for (const y of [0.42, f.top - 0.28]) box(m.steel, x, y, f.back - 0.035, 0.085, 0.035, 0.07);
    box(m.pipe, x, f.top - 0.055, f.back - 0.11, 0.07, 0.07, 0.20);
  }
  box(m.roof, 0, f.top - 0.035, f.back - 0.12, f.bw, 0.06, 0.075);
  ac(m, f.bw * 0.24, f.back, f.B ? 2.26 : 2.10);
  local(0, f.back, 180, () => {
    box(m.door, 0, 0.96, 0.035, 0.66, 1.56, 0.07);
    for (const s of [-1, 1]) box(m.trim, s * 0.37, 1.00, 0.035, 0.08, 1.64, 0.09);
    box(m.trim, 0, 1.78, 0.035, 0.82, 0.08, 0.09);
    box(m.brass, 0.22, 0.96, 0.09, 0.025, 0.14, 0.035);
    box(m.stone, 0, 0.065, 0.10, 0.87, 0.13, 0.25);
    label(m.sign, 'service', 0, 1.37, 0.079, 0.51, 0.20);
    box(m.metal, 0, 1.96, 0.04, 0.23, 0.10, 0.08);
    box(m.lamp, 0, 1.945, 0.088, 0.16, 0.045, 0.02);
    // Separate equipment cabinet and conduit make the otherwise plain back a working service elevation.
    box(m.steel, -0.70, 0.56, 0.055, 0.31, 0.45, 0.11);
    box(m.metal, -0.70, 0.56, 0.116, 0.20, 0.025, 0.014);
    box(m.pipe, -0.70, 0.21, 0.035, 0.025, 0.25, 0.035);
  });
}

function planter(m, x, z, wide = false) {
  cylinder(m.pot, x, 0.13, z, 0.17, 0.26, { seg: 8, res: 8 });
  cylinder(m.pot, x, 0.265, z, 0.185, 0.035, { seg: 8, res: 8 });
  cylinder(m.dark, x, 0.286, z, 0.148, 0.012, { seg: 8, res: 8 });
  box(m.wood, x, 0.385, z, 0.027, 0.20, 0.027);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    roundedBox(i === 1 ? m.leaf2 : m.leaf, x + Math.cos(a) * 0.06, 0.44 + i * 0.055,
      z + Math.sin(a) * 0.05, wide ? 0.25 : 0.21, 0.22, 0.19, 0.06, soft);
  }
}

function bench(m, x, z) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * 0.36, 0.21, z, 0.045, 0.42, 0.25);
    box(m.metal, x + s * 0.36, 0.55, z - 0.10, 0.045, 0.32, 0.045);
  }
  for (const dz of [-0.08, 0, 0.08]) box(m.wood, x, 0.425, z + dz, 0.98, 0.055, 0.071);
  for (const y of [0.56, 0.69]) box(m.wood, x, y, z - 0.10, 0.98, 0.09, 0.045);
}

function patrolCone(m, x, z) {
  box(m.dark, x, 0.024, z, 0.25, 0.048, 0.25);
  const radius = (y) => 0.095 + (0.023 - 0.095) * (y - 0.048) / (0.34 - 0.048);
  const at = (a, y) => [x + Math.cos(a) * radius(y), y, z + Math.sin(a) * radius(y)];
  for (const [bottom, top, material] of [[0.048, 0.17, m.cone], [0.17, 0.224, m.trim], [0.224, 0.34, m.cone]]) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4;
      face(material, [at(a, bottom), at(a, top), at(b, top), at(b, bottom)]);
    }
  }
  face(m.cone, Array.from({ length: 8 }, (_, i) => at(-i * Math.PI / 4, 0.34)));
}

function street(m, row, f) {
  const z = f.front + 0.46;
  if (!f.B) bench(m, -f.bw * 0.30, z);
  else {
    // Two modest bicycle hoops sit within the original entrance apron, with their feet on the ground.
    const x = -f.bw * 0.29;
    for (const dx of [-0.29, 0.29]) {
      for (const dz of [-0.105, 0.105]) box(m.metal, x + dx, 0.255, z + dz, 0.04, 0.51, 0.04);
      box(m.metal, x + dx, 0.51, z, 0.04, 0.04, 0.25);
      box(m.steel, x + dx, 0.018, z, 0.15, 0.036, 0.31);
    }
    box(m.signBack, f.bw * 0.28, 1.855, f.front + 0.02, 0.70, 0.37, 0.04);
    label(m.sign, 'map', f.bw * 0.28, 1.855, f.front + 0.045, 0.65, 0.33);
  }
  planter(m, f.bw * 0.30, f.front + 0.53, f.B);
  planter(m, -f.bw * 0.43, f.front + 0.43);
  const bx = f.bw * 0.43, bz = f.front + 0.40;
  roundedBox(m.bin, bx, 0.26, bz, 0.29, 0.52, 0.29, 0.025, soft);
  box(m.metal, bx, 0.535, bz, 0.32, 0.045, 0.32);
  box(m.dark, bx, 0.46, bz + 0.151, 0.15, 0.045, 0.013);
  label(m.sign, 'bin', bx, 0.26, bz + 0.151, 0.23, 0.15);
  // Patrol cones are compact working equipment, clear of the central doorway.
  patrolCone(m, f.bw * 0.43, f.front + 0.77);
}

export default async function make(row) {
  const f = form(row), materials = [], m = {};
  const mat = (key, name, color, extra = {}) => m[key] = materials.push({ name, color, ...extra }) - 1;
  mat('wall', 'Original pale cream mineral render', f.B ? [0.96, 0.885, 0.70, 1] : [0.9473, 0.8714, 0.7084, 1]);
  mat('trim', 'Warm cream joinery at original frame thickness', [0.9473, 0.8714, 0.7084, 1]);
  mat('parapet', 'Thin cream masonry parapet', [0.94, 0.86, 0.68, 1]);
  mat('stone', 'Original warm stone plinth and steps', [0.5776, 0.5210, 0.4125, 1]);
  mat('roof', 'Original smooth dark slate roof', [0.1221, 0.1779, 0.2016, 1]);
  mat('canopy', 'Original olive green solid canopy', f.B ? [0.265, 0.35, 0.168, 1] : [0.2831, 0.3663, 0.1812, 1]);
  mat('glass', 'Original clean flat opaque jade glazing', [0.3467, 0.6240, 0.5583, 1]);
  mat('door', 'Saturated patrol office door', f.B ? [0.067, 0.16, 0.22, 1] : [0.1384, 0.2623, 0.2270, 1]);
  mat('signBack', 'Patrol sign enamel casing', f.B ? [0.067, 0.16, 0.22, 1] : [0.1384, 0.2623, 0.2270, 1]);
  mat('brass', 'Warm brass handles and canopy fixings', [0.6172, 0.4020, 0.1651, 1]);
  mat('metal', 'Dark painted support steel', srgb(PALETTE.charcoal));
  mat('steel', 'Matte service equipment', srgb(PALETTE.steel));
  mat('pipe', 'Grey green rainwater pipe', [0.23, 0.31, 0.27, 1]);
  mat('dark', 'Dark mat and equipment recesses', [0.065, 0.085, 0.07, 1]);
  mat('lamp', 'Warm entry light', rgba(PALETTE.butter));
  mat('pot', 'Neighbourhood terracotta pots', srgb(PALETTE.clay));
  mat('leaf', 'Fresh green planting', [0.23, 0.43, 0.17, 1]);
  mat('leaf2', 'Soft sage new leaves', [0.36, 0.52, 0.23, 1]);
  mat('bin', 'Patrol recycling bin', f.B ? [0.13, 0.26, 0.32, 1] : [0.19, 0.37, 0.27, 1]);
  mat('cone', 'Warm orange patrol equipment', [0.66, 0.235, 0.075, 1]);
  mat('sign', 'Shared Korean patrol signboard and notice atlas', [1, 1, 1, 1], { texture: 0 });
  mat('office', 'Office equipment behind opaque jade glazing', [1, 1, 1, 1], { texture: 1 });
  mat('wood', 'Warm wood bench and planter stems', [1, 1, 1, 1], { texture: 2 });

  box(m.stone, 0, 0.09, f.cz, f.bw + 0.15, 0.18, f.bd + 0.15);
  const frontY = Array.from({ length: f.floors }, (_, i) => 1.145 + i * f.floorH + (f.B ? 1 / 120 : 0));
  const frontH = f.B ? 0.8466666667 : 0.83;
  const frontColumns = [-1, 1].map((s) => ({ x: s * f.bw * 0.28, w: 0.64,
    holes: frontY.map((y) => [y - (frontH - 0.13) / 2, y + (frontH - 0.13) / 2]) }));
  frontColumns.push({ x: row.entrance.x, w: 0.75, holes: [[0.18, 1.70]] });
  local(0, f.front, 0, () => {
    wall(m.wall, f.bw, f.top, frontColumns);
    for (let i = 0; i < f.floors; i++) for (const s of [-1, 1])
      window(m, s * f.bw * 0.28, frontY[i], 0.77, frontH, (i + (s > 0 ? 1 : 0)) % 2);
  });
  for (const side of [-1, 1]) local(side * f.bw / 2, f.cz, side * 90, () => {
    const ys = Array.from({ length: f.floors }, (_, i) => 1.145 + i * f.floorH);
    const columns = [-1, 1].map((s) => ({ x: s * f.bd * 0.27, w: 0.60,
      holes: ys.map((y) => [y - 0.35, y + 0.35]) }));
    wall(m.wall, f.bd, f.top, columns);
    for (let i = 0; i < f.floors; i++) for (const s of [-1, 1])
      window(m, s * f.bd * 0.27, ys[i], 0.73, 0.83, i === 0 ? (s > 0 ? 1 : 0) : -1);
  });
  local(0, f.back, 180, () => {
    const columns = [-1, 1].map((s) => ({ x: s * f.bw * 0.25, w: 0.60, holes: [[0.895, 1.545]] }));
    columns.push({ x: 0, w: 0.68, holes: [[0.18, 1.80]] });
    wall(m.wall, f.bw, f.top, columns);
    for (const s of [-1, 1]) window(m, s * f.bw * 0.25, 1.22, 0.73, 0.78, s > 0 ? 0 : 1);
  });
  if (f.B) flatRoof(m, row, f); else hipRoof(m, row, f);
  entry(m, row, f);
  utilities(m, f);
  street(m, row, f);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
