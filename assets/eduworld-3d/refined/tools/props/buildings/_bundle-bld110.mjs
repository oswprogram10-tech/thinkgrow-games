// L02 local/modern history museums: retain the catalog architecture; add a
// welcoming Korean museum entrance, exhibition displays and service details.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { sharedTextures, CELLS, mix, linear } from './_bundle-bld110-art.mjs';
import { readGlb, pieces, ORIGINALS, center, dimensions, bounds } from './_bundle-bld110-source.mjs';

const near = (a, b) => Math.abs(a - b) < 0.001;
const soft = { seg: 1, res: 20 };
const tube = { seg: 8, res: 20 };

function palette(local, expanded) {
  const materials = [], m = {};
  const color = (key, c) => { m[key] = materials.push({ name: key, color: linear(c) }) - 1; };
  const texture = (key, index, tint) => { m[key] = materials.push({ name: key, texture: index, ...(tint ? { color: tint } : {}) }) - 1; };
  color('wall', local ? mix(P.cream, expanded ? P.peach : P.butter, expanded ? 0.8 : 0.7) : mix(P.cream, expanded ? P.sky : P.mint, expanded ? 0.82 : 0.65));
  color('trim', P.ivory);
  color('canopy', local ? P.butter : mix(P.cream, P.sky, 0.3));
  color('accent', local ? (expanded ? P.navy : mix(P.teal, P.charcoal, 0.18)) : (expanded ? mix(P.teal, P.charcoal, 0.2) : P.navy));
  color('vestibule', mix(P.cream, P.peach, 0.32));
  color('stone', P.sand);
  color('dark', P.charcoal);
  color('metal', P.warmGrey);
  color('brass', P.brass);
  color('leaf', P.sage);
  color('deepLeaf', P.teal);
  color('pot', expanded ? P.clay : P.peach);
  color('flower', expanded ? P.butter : P.blush);
  color('light', P.butter);
  color('exhibit', local ? P.clay : P.navy);
  texture('roof', local && expanded ? 1 : 0, !local && expanded ? [0.86, 0.91, 1, 1] : undefined);
  color('roofEdge', local && expanded ? mix(P.clay, P.charcoal, 0.16) : mix(P.navy, P.teal, 0.24));
  texture('wood', 2);
  texture('brick', 3);
  texture('sign', 4);
  texture('art', 5);
  // The original opaque jade panes stay flat and untextured.
  m.glass = materials.push({ name: 'Original clean jade opaque glazing', color: [0.34670406579971313, 0.6239603757858276, 0.5583403706550598, 1] }) - 1;
  return { m, materials };
}

function importMuseum(row, m) {
  const source = pieces(readGlb(`${ORIGINALS}/${row.short}.glb`));
  const windows = [], columns = [], roofs = [], doors = [];
  let body, lantern, canopy, sign, vestibule;
  for (const p of source) {
    const c = p.sourceColor, s = dimensions(p), at = center(p), sourceMaterial = p.material;
    // Replace the old triangle-and-dot pictogram with a legible Korean plaque.
    if (sourceMaterial === 2 && !near(c[0], 0.3467)) continue;
    if (near(c[0], 0.86316)) {
      if (s[1] > 3 && s[0] > 6) { body = p; p.material = m.wall; }
      else if (s[1] > 0.8 && at[1] > 3.5) { lantern = p; p.material = m.wall; }
      else if (s[1] < 0.3 && at[1] < 3.3 && s[0] > 5) { canopy = p; p.material = m.canopy; }
      else p.material = m.trim;
    } else if (near(c[0], 0.94731)) {
      if (s[0] > 3 && s[1] > 2) { p.material = m.vestibule; vestibule = p; }
      else p.material = m.trim;
      if (s[0] < 0.2 && s[1] > 2) columns.push(p);
    } else if (near(c[0], 0.57758)) p.material = m.brick;
    else if (near(c[0], 0.61721)) p.material = m.wood;
    else if (near(c[0], 0.65837)) p.material = m.brass;
    else if (near(c[0], 0.13843)) {
      p.material = m.accent;
      if (at[1] > 2) sign = p; else doors.push(p);
    } else if (near(c[0], 0.12214) || near(c[0], 0.11786)) {
      p.material = s[1] < 0.15 ? m.roofEdge : m.roof;
      roofs.push(p);
    } else if (near(c[0], 0.3467)) {
      p.material = m.glass; windows.push(p);
    } else p.material = m.trim;
    // One source depth was rounded 0.00004 m differently in the catalog.
    // Clamp only that export rounding at the boundary, never the architecture.
    for (let i = 0; i < p.positions.length; i++) {
      const limit = [row.w / 2, row.h, row.d / 2][i % 3];
      if (Math.abs(p.positions[i]) > limit && Math.abs(p.positions[i]) - limit < 0.0001) p.positions[i] = Math.sign(p.positions[i]) * limit;
    }
    p.box = bounds(p.positions);
    for (let i = 0; i < p.positions.length; i += 3) {
      const [x, y, z] = p.positions.slice(i, i + 3), [nx, ny] = p.normals.slice(i, i + 3);
      const scale = p.material === m.roof ? 1.7 : p.material === m.brick ? 1.6 : 1;
      p.uvs[i / 3 * 2] = (Math.abs(ny) > 0.45 ? x : Math.abs(nx) > 0.5 ? z : x) / scale;
      p.uvs[i / 3 * 2 + 1] = (Math.abs(ny) > 0.45 ? z : y) / scale;
    }
    allParts().push(p);
  }
  if (!body || !sign) throw Error('Museum architecture missing');
  return { body, lantern, canopy, sign, vestibule, windows, columns, roofs, doors };
}

function cell(mat, rect, x, y, z, w, h, facing = '+z', width = 512, height = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / width, (v + rh) / height, (u + rw) / width, (v + rh) / height, (u + rw) / width, v / height, u / width, v / height];
  return p;
}

function face(facing, at, draw) {
  const start = allParts().length;
  draw();
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: at });
}

function plaque(m, rect, at, w, h, facing = '+z', depth = 0.055) {
  face(facing, at, () => {
    roundedBox(m.accent, 0, 0, depth / 2, w, h, depth, 0.015, soft);
    cell(m.sign, rect, 0, 0, depth + 0.004, w - 0.035, h - 0.025);
  });
}

function exhibition(m, index, x, y, z, facing = '+z', width = 0.57, height = 1.18) {
  face(facing, [x, y, z], () => {
    box(m.accent, 0, 0, 0.028, width + 0.07, height + 0.07, 0.056);
    cell(m.art, [index * 64 + 2, 2, 60, 124], 0, 0, 0.061, width, height, '+z', 256, 256);
    for (const y of [-height / 2 - 0.035, height / 2 + 0.035]) box(m.brass, 0, y, 0.045, width + 0.11, 0.035, 0.075);
  });
}

function lamp(m, x, y, z, facing = '+z') {
  face(facing, [x, y, z], () => {
    box(m.accent, 0, 0, 0.02, 0.14, 0.24, 0.04);
    box(m.brass, 0, 0.035, 0.065, 0.04, 0.11, 0.09);
    roundedBox(m.light, 0, -0.015, 0.095, 0.12, 0.18, 0.09, 0.012, soft);
    box(m.accent, 0, 0.09, 0.095, 0.19, 0.035, 0.15);
    box(m.accent, 0, -0.12, 0.095, 0.16, 0.025, 0.13);
  });
}

function pot(m, x, z, scale = 1, base = 0) {
  const h = 0.27 * scale;
  roundedBox(m.pot, x, base + h / 2, z, 0.33 * scale, h, 0.33 * scale, 0.025 * scale, soft);
  box(m.pot, x, base + h - 0.015 * scale, z, 0.37 * scale, 0.045 * scale, 0.37 * scale);
  box(m.dark, x, base + h + 0.01 * scale, z, 0.28 * scale, 0.012 * scale, 0.28 * scale);
  for (const [dx, dz, ht] of [[-0.075, 0.02, 0.27], [0.065, -0.045, 0.36], [0.04, 0.065, 0.25]]) {
    cylinder(m.deepLeaf, x + dx * scale, base + h + ht * scale / 2, z + dz * scale, 0.015 * scale, ht * scale, tube);
    roundedBox(m.leaf, x + dx * scale, base + h + ht * scale, z + dz * scale, 0.22 * scale, 0.21 * scale, 0.20 * scale, 0.07 * scale, soft);
    box(m.flower, x + dx * scale, base + h + (ht + 0.11) * scale, z + dz * scale, 0.075 * scale, 0.055 * scale, 0.075 * scale);
  }
}

function bench(m, x, z, w = 1.25) {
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

function potteryDisplay(m, x, z) {
  box(m.brick, x, 0.19, z, 0.35, 0.38, 0.33);
  box(m.stone, x, 0.405, z, 0.40, 0.05, 0.38);
  cylinder(m.exhibit, x, 0.46, z, 0.10, 0.06, tube);
  cylinder(m.exhibit, x, 0.60, z, 0.155, 0.23, { ...tube, bevel: 0.02 });
  cylinder(m.exhibit, x, 0.75, z, 0.075, 0.12, tube);
  cylinder(m.brass, x, 0.815, z, 0.095, 0.025, tube);
  box(m.accent, x, 0.20, z + 0.173, 0.29, 0.15, 0.016);
  cell(m.art, [68, 99, 56, 19], x, 0.20, z + 0.185, 0.26, 0.11, '+z', 256, 256);
}

function bicycleRack(m, x, z) {
  for (const dz of [-0.11, 0.11]) {
    for (const dx of [-0.26, 0.26]) cylinder(m.metal, x + dx, 0.25, z + dz, 0.028, 0.5, { ...tube, seg: 6 });
    cylinder(m.metal, x, 0.5, z + dz, 0.028, 0.55, { ...tube, axis: 'x', seg: 6 });
  }
}

function timeline(m, x, y, back) {
  face('-z', [x, y, back], () => {
    box(m.accent, 0, 0, 0.025, 1.65, 0.72, 0.05);
    cell(m.art, [2, 134, 252, 116], 0, 0, 0.055, 1.55, 0.64, '+z', 256, 256);
    for (const dx of [-0.78, 0.78]) box(m.brass, dx, 0, 0.058, 0.025, 0.59, 0.018);
  });
}

function windowLife(m, w, h, index = 0) {
  // Shallow interior silhouettes leave most of the original jade pane clear.
  for (const sx of [-1, 1]) box(m.trim, sx * (w / 2 - 0.05), 0.04, 0.009, 0.045, h - 0.13, 0.01);
  box(m.wood, 0, -h / 2 + 0.13, 0.013, w * 0.65, 0.032, 0.025);
  for (let i = 0; i < 3; i++) {
    const bh = 0.14 + (i % 2) * 0.045;
    box([m.exhibit, m.light, m.wood][(index + i) % 3], -w * 0.16 + i * 0.085, -h / 2 + 0.15 + bh / 2, 0.017, 0.055, bh, 0.022);
  }
}

function newWindow(m, at, w, h, facing = '+x', index = 0) {
  face(facing, at, () => {
    box(m.glass, 0, 0, 0.018, w, h, 0.02);
    for (const x of [-w / 2 - 0.0325, w / 2 + 0.0325]) box(m.trim, x, 0, 0.035, 0.065, h + 0.13, 0.07);
    for (const y of [-h / 2 - 0.0325, h / 2 + 0.0325]) box(m.trim, 0, y, 0.035, w + 0.13, 0.065, 0.07);
    box(m.trim, 0, 0, 0.062, 0.035, h, 0.024);
    box(m.trim, 0, -0.05, 0.062, w, 0.035, 0.024);
    box(m.stone, 0, -h / 2 - 0.11, 0.07, w + 0.22, 0.075, 0.16);
    const start = allParts().length;
    windowLife(m, w, h, index);
    for (const p of allParts().slice(start)) transform(p, { move: [0, 0, 0.026] });
  });
}

function awning(m, at, w, facing = '+x') {
  face(facing, at, () => {
    box(m.accent, 0, 0, 0.085, w, 0.055, 0.17);
    box(m.accent, 0, -0.04, 0.157, w, 0.065, 0.025);
    for (let i = -2; i <= 2; i++) box(m.trim, i * w / 6, 0.0305, 0.09, w / 12, 0.006, 0.15);
    for (const dx of [-w * 0.36, w * 0.36]) box(m.brass, dx, -0.08, 0.055, 0.025, 0.14, 0.1);
  });
}

function serviceDoor(m, back) {
  face('-z', [0, 1.10, back], () => {
    box(m.trim, 0, 0, 0.025, 0.93, 1.92, 0.05);
    box(m.accent, 0, 0, 0.063, 0.78, 1.76, 0.026);
    box(m.wood, 0, -0.43, 0.081, 0.64, 0.72, 0.016);
    box(m.glass, 0, 0.40, 0.081, 0.58, 0.63, 0.016);
    box(m.trim, 0, 0.40, 0.095, 0.025, 0.63, 0.012);
    box(m.brass, 0.27, -0.03, 0.103, 0.028, 0.20, 0.04);
    box(m.stone, 0, -1.02, 0.105, 1.04, 0.16, 0.21);
  });
  plaque(m, CELLS.exit, [0, 2.25, back], 0.64, 0.26, '-z', 0.05);
  lamp(m, -0.68, 1.82, back, '-z');
}

function ac(m, x, y, back) {
  face('-z', [x, y, back], () => {
    roundedBox(m.trim, 0, 0, 0.08, 0.81, 0.46, 0.16, 0.022, soft);
    cylinder(m.dark, -0.16, 0, 0.171, 0.155, 0.015, { ...tube, axis: 'z', seg: 12 });
    cylinder(m.metal, -0.16, 0, 0.183, 0.117, 0.009, { ...tube, axis: 'z', seg: 10 });
    for (const angle of [0, 60, 120]) transform(box(m.trim, -0.16, 0, 0.19, 0.26, 0.014, 0.009), { rotZ: angle, about: [-0.16, 0, 0.19] });
    for (const dy of [-0.12, -0.04, 0.04, 0.12]) box(m.metal, 0.22, dy, 0.17, 0.22, 0.014, 0.013);
    for (const dx of [-0.29, 0.29]) box(m.accent, dx, -0.255, 0.09, 0.045, 0.075, 0.18);
    cylinder(m.trim, 0.46, -0.15, 0.045, 0.02, 0.65, tube);
    box(m.trim, 0.425, 0.135, 0.045, 0.09, 0.04, 0.04);
  });
}

function pipe(m, x, back, top) {
  cylinder(m.roofEdge, x, (top + 0.09) / 2, back - 0.095, 0.033, top - 0.09, tube);
  for (const y of [0.36, top * 0.52, top - 0.17]) box(m.metal, x, y, back - 0.055, 0.10, 0.038, 0.11);
  cylinder(m.roofEdge, x, 0.09, back - 0.13, 0.033, 0.11, { ...tube, axis: 'z' });
  cylinder(m.roofEdge, x, top - 0.015, back - 0.145, 0.033, 0.12, { ...tube, axis: 'z' });
}

function roofHeight(roofs, x, z) {
  let height = 0;
  for (const p of roofs) for (let i = 0; i < p.indices.length; i += 3) {
    const [a, b, c] = p.indices.slice(i, i + 3).map(v => p.positions.slice(v * 3, v * 3 + 3));
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) height = Math.max(height, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  return height;
}

function frontSurface(part, x, y) {
  let front = -Infinity;
  for (let i = 0; i < part.indices.length; i += 3) {
    const [a, b, c] = part.indices.slice(i, i + 3).map(v => part.positions.slice(v * 3, v * 3 + 3));
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) front = Math.max(front, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  if (!Number.isFinite(front)) throw Error('No surface for vestibule lamp');
  return front;
}

function rooftop(m, model, expanded) {
  const b = model.body.box, x = b.max[0] - 0.9, z = b.min[2] + 0.8;
  const y = roofHeight(model.roofs, x, z);
  if (expanded) {
    for (const dx of [-0.2, 0.2]) box(m.metal, x + dx, y + 0.04, z, 0.06, 0.08, 0.4);
    cylinder(m.metal, x, y + 0.32, z, 0.28, 0.48, { ...tube, seg: 12 });
    for (const yy of [y + 0.12, y + 0.30, y + 0.51]) cylinder(m.trim, x, yy, z, 0.286, 0.024, { ...tube, seg: 12 });
    cylinder(m.roofEdge, x, y + 0.58, z, 0.12, 0.04, tube);
    cylinder(m.trim, x + 0.25, y + 0.13, z, 0.025, 0.24, tube);
  } else {
    cylinder(m.metal, x, y + 0.11, z, 0.105, 0.28, tube);
    box(m.roofEdge, x, y + 0.265, z, 0.30, 0.035, 0.30);
    box(m.metal, x, y + 0.19, z, 0.15, 0.055, 0.15);
  }
}

function entrance(m, row, model, local, expanded) {
  const b = model.body.box, front = b.max[2], bodyW = b.max[0] - b.min[0];
  const s = model.sign, at = center(s), size = dimensions(s);
  const plaqueFront = local && expanded ? row.d / 2 - 0.004 : s.box.max[2] + 0.11;
  const depth = plaqueFront - front;
  // The rounded B vestibule projects beyond the main building, so its plaque
  // mounts to the existing sign backing instead of crossing the entire room.
  const wall = local && expanded ? s.box.min[2] - 0.04 : front;
  plaque(m, local ? CELLS.local : CELLS.modern, [row.entrance.x, at[1], wall], local && expanded ? 2.25 : 3.3, 0.57, '+z', local && expanded ? plaqueFront - wall - 0.004 : depth - 0.004);
  if (local && expanded) {
    // Preserve the maximum depth formerly set by the little brass emblem.
    box(m.brass, 0, at[1] - 0.31, row.d / 2 - 0.008, 2.18, 0.025, 0.016);
    for (const x of [-0.5, 0.5]) box(m.stone, x, at[1], wall - 0.045, 0.075, 0.13, 0.09);
  }
  for (const p of model.columns) {
    const [x, , z] = center(p);
    box(m.stone, x, 0.075, z, 0.23, 0.15, 0.24);
    box(m.trim, x, 2.91, z, 0.23, 0.08, 0.24);
  }
  if (model.canopy) {
    // A small hanging nameboard is ahead of the four original posts. Its
    // hangers meet the underside of the original canopy; its face is inset
    // 6 mm from the existing depth limit, with no coincident sign surfaces.
    const z = model.canopy.box.max[2] - 0.08;
    plaque(m, local ? CELLS.local : CELLS.modern, [0, 2.70, z], 3.3, 0.38, '+z', 0.07);
    for (const x of [-1.20, 1.20]) box(m.brass, x, 2.92, z + 0.04, 0.035, 0.08, 0.05);
  }
  for (const p of model.doors) {
    const [x, y, z] = center(p), sz = dimensions(p);
    // Small door transom, a push bar, and a mounted door light.
    box(m.glass, x, y + sz[1] / 2 - 0.2, p.box.max[2] + 0.007, sz[0] - 0.17, 0.25, 0.014);
    box(m.brass, x, y + 0.03, p.box.max[2] + 0.035, sz[0] * 0.65, 0.025, 0.04);
    if (z > front + 0.2 || !local || !expanded) {
      const lx = x - sz[0] / 2 - 0.22, ly = y + 0.58;
      const lz = model.vestibule ? frontSurface(model.vestibule, lx, ly) - 0.004 : front;
      lamp(m, lx, ly, lz);
    }
  }
  const posterXs = local && expanded ? [-bodyW * 0.34, bodyW * 0.34] : [-1.47, 1.47];
  posterXs.forEach((x, i) => exhibition(m, (local ? 0 : 2) + i, x, 1.48, front));
  const numberX = local && expanded ? -2.0 : -0.99;
  plaque(m, local ? CELLS.localNumber : CELLS.modernNumber, [numberX, 2.0, front], 0.38, 0.19);
  plaque(m, CELLS.hours, [local && expanded ? 2.15 : 2.98, 1.98, front], 0.57, 0.29);
  bench(m, b.max[0] - 0.72, front + 0.28, 1.16);
  bin(m, b.min[0] + 0.28, front + 0.24);
  if (local && expanded) {
    pot(m, -1.31, row.d / 2 - 0.44, 0.85);
    pot(m, 1.31, row.d / 2 - 0.44, 0.85);
    // A real shallow threshold meets the retained vestibule door.
    box(m.stone, 0, 0.08, row.d / 2 - 0.18, 1.08, 0.16, 0.29);
  } else {
    pot(m, -1.02, front + 0.42, 0.8);
    pot(m, 1.02, front + 0.42, 0.8);
  }
  if (local) {
    potteryDisplay(m, expanded ? -2.35 : -2.98, front + 0.38);
    if (model.vestibule) {
      for (const x of [-1.55, -1.10, 1.10, 1.55]) {
        const z = frontSurface(model.vestibule, x, 1.50);
        box(m.trim, x, 1.50, z + 0.009, 0.04, 1.95, 0.028);
      }
    }
  } else bicycleRack(m, b.min[0] + 0.95, front + 0.47);
  if (!local && expanded) {
    // The original long gabled entrance cover keeps its exact width, slopes
    // and length; square posts now support its street end.
    for (const x of [-0.49, 0.49]) for (const z of [4.02]) {
      box(m.trim, x, 1.57, z, 0.15, 2.84, 0.16);
      box(m.stone, x, 0.075, z, 0.23, 0.15, 0.24);
      box(m.trim, x, 3.015, z, 0.20, 0.05, 0.21);
    }
  }
}

export async function museum(row, local) {
  const expanded = /-b-v1$/.test(row.short);
  const { m, materials } = palette(local, expanded), model = importMuseum(row, m);
  entrance(m, row, model, local, expanded);
  const b = model.body.box, back = b.min[2], front = b.max[2];
  for (const [index, p] of model.windows.entries()) {
    const at = center(p), s = dimensions(p);
    face('-z', [at[0], at[1], p.box.min[2] - 0.003], () => windowLife(m, s[0], s[1], index));
    awning(m, [at[0], p.box.max[1] + 0.18, back], 1.08, '-z');
  }
  for (const [i, z] of [front - 1.24, back + 1.05].entries()) {
    newWindow(m, [b.max[0], 1.52, z], 0.90, 1.18, '+x', i);
    awning(m, [b.max[0], 2.29, z], 1.14, '+x');
  }
  exhibition(m, local ? 0 : 2, b.min[0], 1.60, (front + back) / 2, '-x', 0.78, 1.50);
  serviceDoor(m, back);
  if (!local) timeline(m, -0.98, 2.77, back);
  ac(m, 1.15, 2.50, back);
  pipe(m, b.min[0] + 0.12, back, expanded ? 3.70 : 3.34);
  pipe(m, b.max[0] - 0.12, back, expanded ? 3.70 : 3.34);
  rooftop(m, model, expanded);
  if (model.lantern) {
    const l = model.lantern.box, y = center(model.lantern)[1];
    for (const x of [l.min[0] + 0.65, l.max[0] - 0.65]) newWindow(m, [x, y, l.max[2]], 0.55, 0.40, '+z');
    newWindow(m, [l.max[0], y, (l.min[2] + l.max[2]) / 2], 0.68, 0.40, '+x');
    plaque(m, CELLS.archive, [(l.min[0] + l.max[0]) / 2, y, l.min[2]], 0.75, 0.30, '-z');
  }
  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
