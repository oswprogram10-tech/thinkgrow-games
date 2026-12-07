// Ship and communications museums. Import the original closed shells, hip roofs,
// deep porticos, long slanted entrance cover, lanterns and round domed vestibule.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { sharedTextures, CELLS, linear, mix } from './_bundle-bld169-art.mjs';
import { readGlb, pieces, ORIGINALS, center, dimensions, bounds } from './_bundle-bld169-source.mjs';

const near = (a, b) => Math.abs(a - b) < 0.001;
const soft = { seg: 1, res: 20 };
const tube = { seg: 8, res: 20 };

function palette(ship, expanded) {
  const materials = [], m = {};
  const color = (key, c) => { m[key] = materials.push({ name: key, color: linear(c) }) - 1; };
  const tex = (key, index, tint) => { m[key] = materials.push({ name: key, texture: index, ...(tint ? { color: tint } : {}) }) - 1; };
  color('wall', ship ? (expanded ? P.peach : mix(P.cream, P.butter, 0.72)) : (expanded ? P.butter : mix(P.cream, P.mint, 0.72)));
  color('trim', P.cream);
  color('portico', ship ? P.butter : mix(P.cream, P.butter, 0.35));
  color('vestibule', mix(P.butter, P.cream, 0.35));
  color('stone', P.sand);
  color('accent', ship ? (expanded ? mix(P.teal, P.charcoal, 0.24) : P.navy) : (expanded ? P.navy : mix(P.teal, P.charcoal, 0.23)));
  color('roofEdge', expanded ? P.navy : mix(P.navy, P.teal, 0.25));
  color('metal', P.warmGrey);
  color('dark', P.charcoal);
  color('brass', P.brass);
  color('light', P.butter);
  color('leaf', P.sage);
  color('deepLeaf', P.teal);
  color('pot', expanded ? P.clay : P.peach);
  color('flower', expanded ? P.blush : P.butter);
  color('exhibit', ship ? P.navy : P.clay);
  tex('roof', 0, expanded ? [0.88, 0.94, 1, 1] : undefined);
  tex('wood', 1); tex('brick', 2); tex('sign', 3); tex('art', 4);
  m.glass = materials.push({ name: 'Original flat opaque jade glass', color: [0.34670406579971313, 0.6239603757858276, 0.5583403706550598, 1] }) - 1;
  return { m, materials };
}

function architecture(row, m) {
  const windows = [], columns = [], roofs = [], doors = [];
  let body, lantern, canopy, sign, vestibule;
  for (const p of pieces(readGlb(`${ORIGINALS}/${row.short}.glb`))) {
    const c = p.sourceColor, s = dimensions(p), at = center(p), sourceMaterial = p.material;
    // Replace the old generic triangle emblem with the named Korean museum sign.
    if (sourceMaterial === 2 && !near(c[0], 0.3467)) continue;
    if (near(c[0], 0.86316)) {
      if (s[1] > 3 && s[0] > 6) { body = p; p.material = m.wall; }
      else if (s[1] > 0.8 && at[1] > 3.5) { lantern = p; p.material = m.wall; }
      else if (s[1] < 0.3 && at[1] < 3.3 && s[0] > 5) { canopy = p; p.material = m.portico; }
      else p.material = m.trim;
    } else if (near(c[0], 0.94731)) {
      if (s[0] > 3 && s[1] > 2) { vestibule = p; p.material = m.vestibule; }
      else p.material = m.trim;
      if (s[0] < 0.2 && s[1] > 2) columns.push(p);
    } else if (near(c[0], 0.57758)) p.material = s[1] < 0.2 && at[1] < 0.2 ? m.brick : m.stone;
    else if (near(c[0], 0.61721)) p.material = m.brass;
    else if (near(c[0], 0.65837)) p.material = m.brass;
    else if (near(c[0], 0.13843)) {
      p.material = m.accent;
      if (at[1] > 2) { sign = p; continue; } else doors.push(p);
    } else if (near(c[0], 0.12214) || near(c[0], 0.11786)) {
      p.material = s[1] < 0.15 ? m.roofEdge : m.roof;
      roofs.push(p);
    } else if (near(c[0], 0.3467)) { p.material = m.glass; windows.push(p); }
    else throw Error('Unrecognised museum source colour');
    for (let i = 0; i < p.positions.length; i += 3) {
      const [x, y, z] = p.positions.slice(i, i + 3), [nx, ny] = p.normals.slice(i, i + 3);
      const scale = p.material === m.roof ? 1.9 : p.material === m.brick ? 1.6 : 1;
      p.uvs[i / 3 * 2] = (Math.abs(ny) > 0.45 ? x : Math.abs(nx) > 0.5 ? z : x) / scale;
      p.uvs[i / 3 * 2 + 1] = (Math.abs(ny) > 0.45 ? z : y) / scale;
    }
    allParts().push(p);
  }
  if (!body || !sign) throw Error('Missing original museum architecture');
  return { body, lantern, canopy, sign, vestibule, windows, columns, roofs, doors };
}

function face(facing, at, draw) {
  const start = allParts().length;
  draw();
  for (const p of allParts().slice(start)) transform(p, { rotY: { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing], move: at });
}

function cell(mat, rect, x, y, z, w, h, facing = '+z', tw = 512, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function plaque(m, rect, at, w, h, facing = '+z', depth = 0.055) {
  face(facing, at, () => {
    roundedBox(m.accent, 0, 0, depth / 2, w, h, depth, 0.012, soft);
    cell(m.sign, rect, 0, 0, depth + 0.004, w - 0.025, h - 0.025);
  });
}

function poster(m, index, at, facing = '+z', w = 0.57, h = 1.15) {
  face(facing, at, () => {
    box(m.accent, 0, 0, 0.025, w + 0.075, h + 0.075, 0.05);
    cell(m.art, [index * 64 + 2, 2, 60, 124], 0, 0, 0.055, w, h, '+z', 256, 256);
    for (const y of [-h / 2 - 0.04, h / 2 + 0.04]) box(m.brass, 0, y, 0.039, w + 0.11, 0.025, 0.065);
  });
}

function lamp(m, at, facing = '+z') {
  face(facing, at, () => {
    box(m.accent, 0, 0, 0.02, 0.14, 0.25, 0.04);
    box(m.brass, 0, 0.02, 0.065, 0.035, 0.10, 0.09);
    roundedBox(m.light, 0, -0.01, 0.105, 0.125, 0.18, 0.09, 0.013, soft);
    box(m.accent, 0, 0.09, 0.105, 0.18, 0.035, 0.14);
    box(m.accent, 0, -0.12, 0.105, 0.16, 0.025, 0.13);
  });
}

function foliage(mat, x, y, z, w, h, d) {
  const vertices = [[0, h / 2, 0], [0, -h / 2, 0], [-w / 2, 0, 0], [w / 2, 0, 0], [0, 0, -d / 2], [0, 0, d / 2]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const tri of [[0, 5, 3], [0, 3, 4], [0, 4, 2], [0, 2, 5], [1, 3, 5], [1, 4, 3], [1, 2, 4], [1, 5, 2]]) {
    for (const i of tri) {
      const v = vertices[i], n = [v[0] / (w * w), v[1] / (h * h), v[2] / (d * d)], len = Math.hypot(...n);
      positions.push(x + v[0], y + v[1], z + v[2]); normals.push(...n.map(c => c / len)); uvs.push(0, 0); indices.push(indices.length);
    }
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: bounds(positions) });
}

function pot(m, x, z, scale = 1, base = 0) {
  const h = 0.27 * scale;
  roundedBox(m.pot, x, base + h / 2, z, 0.33 * scale, h, 0.33 * scale, 0.025 * scale, soft);
  box(m.pot, x, base + h - 0.015 * scale, z, 0.37 * scale, 0.045 * scale, 0.37 * scale);
  box(m.dark, x, base + h + 0.01 * scale, z, 0.28 * scale, 0.012 * scale, 0.28 * scale);
  for (const [dx, dz, ht] of [[-0.07, 0.02, 0.24], [0.065, -0.045, 0.33], [0.04, 0.065, 0.22]]) {
    cylinder(m.deepLeaf, x + dx * scale, base + h + ht * scale / 2, z + dz * scale, 0.013 * scale, ht * scale, tube);
    foliage(m.leaf, x + dx * scale, base + h + ht * scale, z + dz * scale, 0.24 * scale, 0.24 * scale, 0.22 * scale);
    box(m.flower, x + dx * scale, base + h + (ht + 0.10) * scale, z + dz * scale, 0.075 * scale, 0.05 * scale, 0.075 * scale);
  }
}

function bench(m, x, z, w = 1.22) {
  for (const dx of [-w * 0.33, w * 0.33]) {
    box(m.accent, x + dx, 0.205, z, 0.065, 0.41, 0.32);
    box(m.accent, x + dx, 0.60, z - 0.135, 0.045, 0.39, 0.045);
  }
  for (const dz of [-0.115, 0, 0.115]) roundedBox(m.wood, x, 0.435, z + dz, w, 0.055, 0.095, 0.009, soft);
  for (const y of [0.62, 0.76]) box(m.wood, x, y, z - 0.145, w, 0.105, 0.04);
  for (const dx of [-w / 2 + 0.03, w / 2 - 0.03]) box(m.accent, x + dx, 0.58, z - 0.015, 0.035, 0.035, 0.3);
}

function bin(m, x, z) {
  roundedBox(m.accent, x, 0.29, z, 0.32, 0.58, 0.32, 0.025, soft);
  box(m.roofEdge, x, 0.60, z, 0.35, 0.05, 0.35);
  box(m.dark, x, 0.54, z + 0.164, 0.20, 0.065, 0.012);
  cell(m.sign, CELLS.recycling, x, 0.33, z + 0.167, 0.27, 0.135);
}

function bicycleRack(m, x, z) {
  for (const dx of [-0.24, 0.24]) {
    for (const dz of [-0.14, 0.14]) cylinder(m.metal, x + dx, 0.24, z + dz, 0.025, 0.48, { ...tube, seg: 6 });
    cylinder(m.metal, x + dx, 0.48, z, 0.025, 0.33, { ...tube, axis: 'z', seg: 6 });
  }
}

function museumExhibit(m, x, z, ship, expanded) {
  box(m.brick, x, 0.19, z, 0.44, 0.38, 0.34);
  box(m.stone, x, 0.405, z, 0.54, 0.05, 0.41);
  if (ship) {
    const hull = box(m.exhibit, x, 0.485, z, 0.61, 0.12, 0.23);
    for (let i = 0; i < hull.positions.length; i += 3) if (hull.positions[i + 1] < 0.485) {
      hull.positions[i] = x + (hull.positions[i] - x) * 0.72;
      hull.positions[i + 2] = z + (hull.positions[i + 2] - z) * 0.72;
    }
    hull.box = bounds(hull.positions);
    box(m.brass, x, 0.545, z, 0.61, 0.018, 0.23);
    box(m.wood, x, 0.775, z, 0.018, 0.48, 0.018);
    for (const side of [-1, 1]) {
      const points = [[x + side * 0.015, 0.965 - (side < 0 ? 0.055 : 0), z], [x + side * 0.015, 0.58, z], [x + side * 0.25, 0.58, z]];
      for (const facing of [-1, 1]) {
        const positions = points.flatMap(p => [p[0], p[1], p[2] + facing * 0.012]);
        allParts().push({ material: m.trim, positions, normals: [0, 0, facing, 0, 0, facing, 0, 0, facing], uvs: [0, 0, 0, 1, 1, 1], indices: side * facing > 0 ? [0, 1, 2] : [0, 2, 1], box: bounds(positions) });
      }
    }
    box(m.pot, x + 0.048, 0.995, z, 0.095, 0.055, 0.02);
  } else if (expanded) {
    box(m.exhibit, x, 0.505, z, 0.36, 0.15, 0.24);
    cylinder(m.trim, x, 0.52, z + 0.128, 0.068, 0.012, { ...tube, axis: 'z' });
    box(m.brass, x, 0.52, z + 0.14, 0.038, 0.038, 0.014);
    for (const dx of [-0.13, 0.13]) {
      box(m.exhibit, x + dx, 0.605, z, 0.05, 0.08, 0.06);
      box(m.accent, x + dx, 0.655, z, 0.09, 0.10, 0.09);
    }
    box(m.accent, x, 0.69, z, 0.34, 0.06, 0.08);
  } else {
    roundedBox(m.wood, x, 0.60, z, 0.37, 0.34, 0.22, 0.025, soft);
    cylinder(m.accent, x - 0.065, 0.59, z + 0.119, 0.09, 0.012, { ...tube, axis: 'z' });
    for (const dy of [-0.04, 0, 0.04]) box(m.trim, x - 0.065, 0.59 + dy, z + 0.129, 0.13, 0.012, 0.01);
    box(m.light, x + 0.105, 0.67, z + 0.119, 0.085, 0.045, 0.016);
    cylinder(m.brass, x + 0.105, 0.54, z + 0.127, 0.035, 0.025, { ...tube, axis: 'z' });
    box(m.metal, x + 0.12, 0.84, z, 0.012, 0.16, 0.012);
  }
  box(m.accent, x, 0.20, z + 0.178, 0.38, 0.14, 0.016);
  cell(m.sign, CELLS.welcome, x, 0.20, z + 0.190, 0.35, 0.12);
}

function historyPanel(m, ship, back) {
  face('-z', [-1.31, 2.73, back], () => {
    box(m.accent, 0, 0, 0.025, 1.48, 0.65, 0.05);
    cell(m.art, [ship ? 3 : 131, 135, 122, 118], 0, 0, 0.055, 1.40, 0.58, '+z', 256, 256);
  });
}

function windowLife(m, w, h, index, ship) {
  // Small exhibition silhouettes lie behind the original projecting mullions.
  // Most of each original flat jade pane remains clear and untextured.
  box(m.wood, 0, -h / 2 + 0.14, 0.007, w * 0.68, 0.03, 0.012);
  if (ship) {
    box(m.exhibit, -0.08, -h / 2 + 0.205, 0.01, 0.25, 0.075, 0.012);
    box(m.brass, -0.08, -h / 2 + 0.33, 0.013, 0.014, 0.23, 0.012);
    box(m.trim, -0.015, -h / 2 + 0.33, 0.014, 0.10, 0.13, 0.012);
  } else {
    box(m.exhibit, -0.08, -h / 2 + 0.245, 0.01, 0.24, 0.18, 0.012);
    cylinder(m.trim, -0.12, -h / 2 + 0.25, 0.021, 0.045, 0.012, { ...tube, axis: 'z' });
    box(m.brass, 0.008, -h / 2 + 0.28, 0.022, 0.055, 0.025, 0.01);
  }
  for (let i = 0; i < 2; i++) box([m.light, m.pot, m.exhibit][(index + i) % 3], w * 0.20 + i * 0.055, -h / 2 + 0.23, 0.01, 0.04, 0.15 + i * 0.03, 0.012);
}

function window(m, at, w, h, facing = '+x', index = 0, ship = false) {
  face(facing, at, () => {
    box(m.glass, 0, 0, 0.023, w, h, 0.02);
    for (const x of [-w / 2 - 0.0325, w / 2 + 0.0325]) box(m.trim, x, 0, 0.034, 0.065, h + 0.13, 0.068);
    for (const y of [-h / 2 - 0.0325, h / 2 + 0.0325]) box(m.trim, 0, y, 0.034, w + 0.13, 0.065, 0.068);
    box(m.trim, 0, 0, 0.066, 0.035, h, 0.024);
    box(m.trim, 0, -0.05, 0.066, w, 0.035, 0.024);
    box(m.stone, 0, -h / 2 - 0.11, 0.06, w + 0.22, 0.075, 0.18);
    const start = allParts().length;
    windowLife(m, w, h, index, ship);
    for (const p of allParts().slice(start)) transform(p, { move: [0, 0, 0.028] });
  });
}

function awning(m, at, w, facing = '+x') {
  face(facing, at, () => {
    box(m.accent, 0, -0.025, 0.09, w, 0.06, 0.18);
    box(m.accent, 0, -0.075, 0.165, w, 0.07, 0.03);
    for (let i = -2; i <= 2; i++) box(m.trim, i * w / 6, 0.008, 0.092, w / 12, 0.006, 0.175);
    for (const x of [-w * 0.35, w * 0.35]) box(m.brass, x, -0.10, 0.055, 0.025, 0.15, 0.11);
  });
}

function serviceDoor(m, back) {
  face('-z', [0, 1.10, back], () => {
    box(m.trim, 0, 0, 0.025, 0.96, 1.92, 0.05);
    box(m.accent, 0, 0, 0.064, 0.80, 1.76, 0.028);
    box(m.glass, 0, 0.40, 0.085, 0.61, 0.62, 0.014);
    box(m.brass, 0.27, -0.03, 0.107, 0.028, 0.21, 0.04);
    box(m.accent, 0, -0.43, 0.085, 0.65, 0.70, 0.014);
    box(m.brass, 0, -0.38, 0.098, 0.62, 0.025, 0.012);
    box(m.stone, 0, -1.02, 0.11, 1.06, 0.16, 0.22);
  });
  plaque(m, CELLS.exit, [0, 2.23, back], 0.62, 0.26, '-z');
  lamp(m, [-0.68, 1.83, back], '-z');
}

function ac(m, x, y, back) {
  face('-z', [x, y, back], () => {
    roundedBox(m.trim, 0, 0, 0.08, 0.81, 0.46, 0.16, 0.022, soft);
    cylinder(m.dark, -0.16, 0, 0.171, 0.155, 0.015, { ...tube, axis: 'z', seg: 12 });
    cylinder(m.metal, -0.16, 0, 0.183, 0.117, 0.009, { ...tube, axis: 'z', seg: 10 });
    for (const angle of [0, 60, 120]) transform(box(m.trim, -0.16, 0, 0.194, 0.26, 0.014, 0.009), { rotZ: angle, about: [-0.16, 0, 0.194] });
    for (const dy of [-0.12, -0.04, 0.04, 0.12]) box(m.metal, 0.22, dy, 0.172, 0.22, 0.014, 0.013);
    for (const dx of [-0.29, 0.29]) box(m.accent, dx, -0.255, 0.09, 0.045, 0.075, 0.18);
    cylinder(m.trim, 0.46, -0.15, 0.045, 0.02, 0.65, tube);
    box(m.trim, 0.425, 0.135, 0.045, 0.09, 0.04, 0.04);
  });
}

function drainpipe(m, x, back, top) {
  cylinder(m.roofEdge, x, (top + 0.09) / 2, back - 0.09, 0.032, top - 0.09, tube);
  for (const y of [0.35, top * 0.52, top - 0.16]) box(m.metal, x, y, back - 0.05, 0.10, 0.035, 0.10);
  cylinder(m.roofEdge, x, 0.09, back - 0.13, 0.032, 0.11, { ...tube, axis: 'z' });
  cylinder(m.roofEdge, x, top - 0.01, back - 0.13, 0.032, 0.12, { ...tube, axis: 'z' });
}

function surface(parts, a, b, vertical = false) {
  const axis = vertical ? 2 : 1, u = 0, v = vertical ? 1 : 2;
  let result = -Infinity;
  for (const p of parts) for (let i = 0; i < p.indices.length; i += 3) {
    const [p0, p1, p2] = p.indices.slice(i, i + 3).map(n => p.positions.slice(n * 3, n * 3 + 3));
    const det = (p1[v] - p2[v]) * (p0[u] - p2[u]) + (p2[u] - p1[u]) * (p0[v] - p2[v]);
    if (Math.abs(det) < 1e-9) continue;
    const s = ((p1[v] - p2[v]) * (a - p2[u]) + (p2[u] - p1[u]) * (b - p2[v])) / det;
    const t = ((p2[v] - p0[v]) * (a - p2[u]) + (p0[u] - p2[u]) * (b - p2[v])) / det;
    if (s >= -1e-5 && t >= -1e-5 && s + t <= 1.00001) result = Math.max(result, s * p0[axis] + t * p1[axis] + (1 - s - t) * p2[axis]);
  }
  if (!Number.isFinite(result)) throw Error('Museum attachment has no supporting surface');
  return result;
}

function rooftop(m, model, expanded) {
  const b = model.body.box, x = b.max[0] - 0.88, z = b.min[2] + 0.88;
  const y = surface(model.roofs, x, z);
  if (expanded) {
    for (const dx of [-0.20, 0.20]) box(m.metal, x + dx, y + 0.045, z, 0.065, 0.09, 0.42);
    cylinder(m.metal, x, y + 0.32, z, 0.28, 0.48, { ...tube, seg: 12 });
    for (const yy of [y + 0.12, y + 0.30, y + 0.51]) cylinder(m.trim, x, yy, z, 0.286, 0.024, { ...tube, seg: 12 });
    cylinder(m.roofEdge, x, y + 0.58, z, 0.12, 0.04, tube);
    cylinder(m.trim, x + 0.25, y + 0.13, z, 0.025, 0.24, tube);
  } else {
    cylinder(m.metal, x, y + 0.10, z, 0.10, 0.25, tube);
    box(m.roofEdge, x, y + 0.24, z, 0.28, 0.035, 0.28);
    box(m.metal, x, y + 0.17, z, 0.15, 0.055, 0.15);
  }
}

function entry(m, row, model, ship, expanded) {
  const b = model.body.box, front = b.max[2], bw = dimensions(model.body)[0];
  const at = center(model.sign), title = ship ? CELLS.ship : CELLS.communication;
  const round = !!model.vestibule;
  const signBack = round ? model.sign.box.min[2] - 0.03 : front;
  const signFront = round ? row.d / 2 - 0.004 : model.sign.box.max[2] + 0.045;
  plaque(m, title, [row.entrance.x, at[1], signBack], round ? 1.65 : 2.55, 0.54, '+z', signFront - signBack - 0.004);
  if (round) box(m.brass, 0, at[1] - 0.29, row.d / 2 - 0.008, 1.61, 0.025, 0.016);
  for (const p of model.columns) {
    const [x, , z] = center(p);
    box(m.stone, x, 0.075, z, 0.23, 0.15, 0.24);
    box(m.trim, x, 2.91, z, 0.23, 0.08, 0.24);
  }
  if (model.canopy) {
    // The entire original entablature and its four 15 cm posts remain intact.
    const z = model.canopy.box.max[2] - 0.075;
    const x = ship && expanded ? 1.62 : 0, w = ship && expanded ? 2.48 : 2.95;
    plaque(m, title, [x, 2.70, z], w, 0.42, '+z', 0.065);
    for (const dx of [-w * 0.36, w * 0.36]) box(m.brass, x + dx, 2.93, z + 0.035, 0.025, 0.04, 0.04);
  }
  for (const p of model.doors) {
    const [x, y, z] = center(p), sz = dimensions(p);
    box(m.glass, x, y + sz[1] / 2 - 0.21, p.box.max[2] + 0.009, sz[0] - 0.17, 0.25, 0.018);
    box(m.brass, x, y + 0.03, p.box.max[2] + 0.035, sz[0] * 0.65, 0.025, 0.04);
    if (!round || z > front + 0.2) {
      const lx = x - sz[0] / 2 - 0.23, ly = y + 0.6;
      lamp(m, [lx, ly, round ? surface([model.vestibule], lx, ly, true) - 0.003 : front]);
    }
  }
  const posterXs = round ? [-bw * 0.35, bw * 0.35] : [-1.52, 1.52];
  posterXs.forEach((x, i) => poster(m, (ship ? 0 : 2) + i, [x, 1.48, front]));
  plaque(m, ship ? CELLS.shipNumber : CELLS.communicationNumber, [round ? -2.35 : -0.95, 2.02, front], 0.40, 0.20);
  plaque(m, CELLS.hours, [round ? 2.40 : 2.95, 2.04, front], 0.58, 0.29);
  bench(m, b.max[0] - 0.73, front + 0.28);
  bin(m, b.min[0] + 0.28, front + 0.25);
  if (round) {
    for (const x of [-1.20, 1.20]) pot(m, x, row.d / 2 - 0.45, 0.85);
    box(m.stone, 0, 0.08, row.d / 2 - 0.17, 1.12, 0.16, 0.30);
    for (const x of [-1.5, -1.06, 1.06, 1.5]) {
      const z = surface([model.vestibule], x, 1.48, true);
      box(m.trim, x, 1.48, z + 0.012, 0.04, 2.04, 0.028);
    }
  } else {
    for (const x of [-1.02, 1.02]) pot(m, x, front + 0.44, 0.82);
  }
  if (!ship) bicycleRack(m, b.min[0] + 0.95, front + 0.48);
  museumExhibit(m, round ? b.min[0] + 1.70 : b.min[0] + 0.91, front + 0.39, ship, expanded);
  if (ship && expanded) {
    // Keep the long slanted slate cover's exact angle, length and width.
    // Its outer end gains discreet structural supports, within the footprint.
    const z = row.d / 2 - 0.30;
    for (const x of [-0.49, 0.49]) {
      box(m.trim, x, 1.57, z, 0.15, 2.84, 0.16);
      box(m.stone, x, 0.075, z, 0.23, 0.15, 0.24);
      box(m.trim, x, 3.015, z, 0.20, 0.05, 0.21);
    }
  }
}

function exactBounds(row) {
  const all = allParts(), b = bounds(all.flatMap(p => p.positions));
  const got = b.max.map((v, k) => v - b.min[k]), wanted = [row.w, row.h, row.d];
  if (got.some((v, k) => Math.abs(v - wanted[k]) > 0.0002)) throw Error(`Attachment exceeds museum catalog bounds: ${got}`);
  // Correct only the source export's sub-millimetre decimal rounding.
  for (const p of all) {
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3;
      p.positions[i] = (p.positions[i] - b.min[k]) * wanted[k] / got[k] - (k === 1 ? 0 : wanted[k] / 2);
    }
    p.box = bounds(p.positions);
  }
}

export async function museum(row, ship) {
  const expanded = /-b-v1$/.test(row.short);
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected museum entrance direction');
  const { m, materials } = palette(ship, expanded), model = architecture(row, m);
  entry(m, row, model, ship, expanded);
  const b = model.body.box, back = b.min[2], front = b.max[2];
  for (const [i, p] of model.windows.entries()) {
    const at = center(p), sz = dimensions(p);
    face('-z', [at[0], at[1], p.box.min[2] - 0.003], () => windowLife(m, sz[0], sz[1], i, ship));
    awning(m, [at[0], p.box.max[1] + 0.16, back], 1.08, '-z');
  }
  for (const [i, z] of [front - 1.15, back + 1.15].entries()) {
    window(m, [b.max[0], 1.52, z], 0.90, 1.18, '+x', i, ship);
    awning(m, [b.max[0], 2.30, z], 1.14, '+x');
  }
  poster(m, ship ? 1 : 3, [b.min[0], 1.65, (front + back) / 2], '-x', 0.82, 1.55);
  serviceDoor(m, back);
  historyPanel(m, ship, back);
  ac(m, 1.22, 2.55, back);
  for (const x of [b.min[0] + 0.13, b.max[0] - 0.13]) drainpipe(m, x, back, expanded ? 3.70 : 3.34);
  rooftop(m, model, expanded);
  if (model.lantern) {
    const l = model.lantern.box, y = center(model.lantern)[1];
    for (const x of [l.min[0] + 0.62, l.max[0] - 0.62]) window(m, [x, y, l.max[2]], 0.55, 0.40, '+z', 0, ship);
    window(m, [l.max[0], y, (l.min[2] + l.max[2]) / 2], 0.66, 0.40, '+x', 0, ship);
    plaque(m, CELLS.archive, [(l.min[0] + l.max[0]) / 2, y, l.min[2]], 0.76, 0.31, '-z');
  }
  exactBounds(row);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
