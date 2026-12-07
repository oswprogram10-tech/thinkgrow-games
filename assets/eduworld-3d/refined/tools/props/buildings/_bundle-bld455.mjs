import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, NAMES, NUMBERS, LABELS } from './_bundle-bld455-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 10 };
const TAU = Math.PI * 2;

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  positions.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
  return { min, max };
}

function face(material, vertices, outward, verticalRes = 0) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (outward && n.reduce((s, v, k) => s + v * outward[k], 0) < 0) {
    vertices = [...vertices].reverse(); n = n.map(v => -v);
  }
  const length = Math.hypot(...n), positions = vertices.flat(), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions, normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices, box: bounds(positions) };
  if (verticalRes && vertices.length === 4) {
    const steps = Math.ceil(Math.hypot(...vertices[3].map((v, k) => v - vertices[0][k])) / verticalRes);
    part.positions = []; part.normals = []; part.uvs = []; part.indices = [];
    for (let j = 0; j <= steps; j++) for (let i = 0; i < 2; i++) {
      const p = vertices[i].map((v, k) => v + (vertices[3 - i][k] - v) * j / steps);
      part.positions.push(...p); part.normals.push(...n.map(v => v / length)); part.uvs.push(p[0], p[1] + p[2]);
    }
    for (let j = 0; j < steps; j++) { const k = j * 2; part.indices.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, fn) {
  const first = allParts().length;
  fn();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? rh : rw)) / 256);
  return p;
}

function tube(material, x, y, z, radius, length, axis = 'y', seg = 8) {
  return cylinder(material, x, y, z, radius, length, { axis, seg, res: 10 });
}

function foliage(material, x, y, z, rx, ry, rz) {
  const v = [[0, ry, 0], [0, -ry, 0], [-rx, 0, 0], [0, 0, rz], [rx, 0, 0], [0, 0, -rz]];
  const positions = v.flatMap(p => [x + p[0], y + p[1], z + p[2]]);
  allParts().push({ material, positions,
    normals: [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat(),
    uvs: Array(12).fill(0), indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2],
    box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.70838, .57112, .36625, 1], [.73, .59, .38, 1], [.72, .575, .36, 1]][kind - 1]);
  add('inner', [.70838, .57112, .36625, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('plinth', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('frame', [.57758, .31855, .18447, 1]);
  add('glass', [.14996, .13014, .0999, 1]);
  add('timber', [.61721, .40198, .16513, 1]);
  add('darkWood', [.31399, .13563, .06301, 1]);
  add('door', [[.16, .075, .031, 1], [.13843, .26225, .22697, 1], [.11, .205, .26, 1]][kind - 1]);
  add('accent', [[.09, .24, .16, 1], [.09, .16, .28, 1], [.32, .14, .065, 1]][kind - 1]);
  add('rail', kind === 1 ? [.61721, .40198, .16513, 1] : [.13843, .26225, .22697, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('iron', rgba(P.charcoal, .36)); add('steel', rgba(P.steel, .5));
  add('pipe', rgba(P.brass, .5)); add('lamp', rgba(P.butter));
  add('pot', rgba([P.clay, P.sky, P.peach][kind - 1], .72));
  add('soil', rgba(WOODS.walnut.base, .24));
  add('leaf', [.12, .29, .095, 1]); add('leafLight', rgba(P.sage, .58));
  add('flower', rgba([P.blush, P.butter, P.peach][kind - 1]));
  add('curtain', rgba([P.cream, P.sky, P.peach][kind - 1], .82));
  add('cloth', rgba([P.mint, P.sky, P.blush][kind - 1], .85));
  add('wood', [1, 1, 1, 1], { texture: 1 });
  add('labels', [1, 1, 1, 1], { texture: 0 });
  return { materials, M };
}

// Measured wall, courtyard and roof dimensions. The square and rectangular
// originals share a plan: only the spans change, including the longer side gables.
export function form(row, kind) {
  if (kind === 1) return { kind, radius: row.w / 2 - .2, inner: 2.15, eave: 4.4, front: 3.5, back: -2.15 };
  const rx = row.w / 2, rz = row.d / 2 - .045;
  return { kind, rx, rz, hx: rx - .2, hz: rz - .2, ix: rx - 1.6, iz: rz - 1.6,
    front: rz - .2, back: -(rz - 1.6), eave: 4.55 };
}

function annulus(material, outer, inner, y, segments = 40, upward = true) {
  for (let i = 0; i < segments; i++) {
    const a = i / segments * TAU, b = (i + 1) / segments * TAU;
    const point = (r, t) => [r * Math.sin(t), y, r * Math.cos(t)];
    face(material, [point(outer, a), point(outer, b), point(inner, b), point(inner, a)], [0, upward ? 1 : -1, 0]);
  }
}

function ringWall(material, radius, bottom, top, inward = false, opening = false) {
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * TAU, b = (i + 1) / 40 * TAU, middle = (a + b) / 2;
    const lo = opening && (i === 0 || i === 39) ? 1.55 : bottom;
    const at = (t, y) => [radius * Math.sin(t), y, radius * Math.cos(t)];
    face(material, [at(a, lo), at(b, lo), at(b, top), at(a, top)],
      [Math.sin(middle) * (inward ? -1 : 1), 0, Math.cos(middle) * (inward ? -1 : 1)], inward ? 2.2 : 1.1);
  }
}

function roundHandrail(material, radius, y) {
  // Four independent, smooth faces keep the original 60 mm handrail section.
  const profile = [[radius - .03, y - .03], [radius + .03, y - .03], [radius + .03, y + .03], [radius - .03, y + .03]];
  for (let side = 0; side < 4; side++) {
    const positions = [], normals = [], uvs = [], indices = [], next = (side + 1) % 4;
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * TAU, n = side === 0 ? [0, -1, 0] : side === 2 ? [0, 1, 0]
        : [Math.sin(a) * (side === 1 ? 1 : -1), 0, Math.cos(a) * (side === 1 ? 1 : -1)];
      for (const p of [profile[side], profile[next]]) {
        positions.push(p[0] * Math.sin(a), p[1], p[0] * Math.cos(a)); normals.push(...n); uvs.push(i / 40, p[1]);
      }
    }
    for (let i = 0; i < 40; i++) { const k = i * 2; indices.push(k, k + 2, k + 3, k, k + 3, k + 1); }
    allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions) });
  }
}

function roundStructure(M, row, f) {
  // The outer wall remains closed except for the original entrance passage.
  ringWall(M.wall, f.radius, 0, 4.4, false, true);
  ringWall(M.darkWood, f.inner, .12, 4.4, true, true);
  for (const s of [-1, 1]) {
    const a = s * Math.PI / 20;
    face(M.darkWood, [[f.radius * Math.sin(a), .12, f.radius * Math.cos(a)], [f.inner * Math.sin(a), .12, f.inner * Math.cos(a)],
      [f.inner * Math.sin(a), 1.55, f.inner * Math.cos(a)], [f.radius * Math.sin(a), 1.55, f.radius * Math.cos(a)]], [s, 0, 0]);
  }
  tube(M.wall, 0, .035, 0, 2.1, .07, 'y', 40);
  for (const y of [.15, 1.6, 3.05]) annulus(M.timber, f.radius, 1.83, y);
  for (const y of [1.6, 3.05]) {
    roundHandrail(M.rail, 1.87, y + .55);
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * TAU;
      local(1.87 * Math.sin(a), y + .26, 1.87 * Math.cos(a), a * 180 / Math.PI, () => box(M.timber, 0, 0, 0, .05, .52, .05));
    }
  }
  // Two slopes meet at r=2.9, leaving the original 3.74 m courtyard opening.
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * TAU, b = (i + 1) / 40 * TAU;
    const at = (r, y, t) => [r * Math.sin(t), y, r * Math.cos(t)];
    face(M.roof, [at(row.w / 2, 4.4, a), at(row.w / 2, 4.4, b), at(2.9, row.h, b), at(2.9, row.h, a)], [0, 1, 0]);
    face(M.roof, [at(2.9, row.h, a), at(2.9, row.h, b), at(1.87, 4.4, b), at(1.87, 4.4, a)], [0, 1, 0]);
  }
  // A flat underside seats the unchanged ring roof on both original walls;
  // it closes only the roof section, leaving the courtyard open to the sky.
  annulus(M.roof, row.w / 2, 1.87, 4.4, 40, false);
  box(M.darkWood, 0, 1.62, 3, .85, .14, 1.1);
}

function gable(M, x, z, w, d, peak) {
  const l = x - w / 2, r = x + w / 2, b = z - d / 2, f = z + d / 2, e = 4.55, bottom = 4.45;
  face(M.roof, [[l, e, f], [r, e, f], [r, peak, z], [l, peak, z]], [0, 1, 0]);
  face(M.roof, [[r, e, b], [l, e, b], [l, peak, z], [r, peak, z]], [0, 1, 0]);
  face(M.roof, [[l, bottom, b], [l, bottom, f], [l, e, f], [l, peak, z], [l, e, b]], [-1, 0, 0]);
  face(M.roof, [[r, bottom, f], [r, bottom, b], [r, e, b], [r, peak, z], [r, e, f]], [1, 0, 0]);
  face(M.roof, [[l, bottom, b], [r, bottom, b], [r, bottom, f], [l, bottom, f]], [0, -1, 0]);
  for (const s of [-1, 1]) box(M.roof, x, 4.5, z + s * d / 2, w, .12, .09);
  const cy = peak + .025;
  transform(tube(M.roof, x, cy, z, .05, w, 'x', 6), { rotX: 30, about: [x, cy, z] });
}

function squareStructure(M, row, f) {
  box(M.wall, 0, .035, 0, f.hx * 2, .07, f.hz * 2);
  box(M.wall, 0, 2.35, -(f.hz + f.iz) / 2, f.hx * 2, 4.4, 1.4, { res: 1.1 });
  for (const s of [-1, 1]) {
    box(M.wall, s * (f.hx + f.ix) / 2, 2.35, .7, 1.4, 4.4, f.hz + f.iz, { res: 1.1 });
    const width = f.ix - .54;
    box(M.wall, s * (.54 + width / 2), 2.35, (f.hz + f.iz) / 2, width, 4.4, 1.4, { res: 1.1 });
    // Original low stone strips, with an entrance gap and no surrounding plaza.
    box(M.plinth, s * (f.hx + .54) / 2, .08, .775, f.hx - .39, .16, f.hz + f.iz);
  }
  box(M.wall, 0, (2.02 + 4.55) / 2, (f.hz + f.iz) / 2, 1.08, 4.55 - 2.02, 1.4, { res: 1.1 });
  box(M.plinth, 0, .08, -(f.hz + f.iz) / 2, f.hx * 2 + .15, .16, 1.55);

  for (const y of [1.6166667, 3.0833333]) for (const s of [-1, 1]) {
    box(M.timber, s * (f.ix - .12), y + .055, 0, .4, .11, f.iz * 2);
    box(M.timber, s * (f.ix - .05), y - .006, 0, .36, .12, f.iz * 2 + .1);
    const railX = s * (f.ix - .27), count = Math.round(f.iz * 2 / .32) + 1;
    box(M.rail, railX, y + .6025, 0, .05, .045, f.iz * 2);
    for (let i = 0; i < count; i++) box(M.darkWood, railX, y + .345, -f.iz + i * f.iz * 2 / (count - 1), .04, .49, .04);
  }
  // Retain the rear higher gable, the two deep side gables and the split front
  // gables. All run left-right, exactly as on these unusual source roofs.
  const backPeak = row.h - .025 - .05 * Math.sin(Math.PI / 3);
  gable(M, 0, -f.rz + .9, row.w, 1.8, backPeak);
  for (const s of [-1, 1]) {
    gable(M, s * (f.rx - .9), .7, 1.8, f.rz * 2 - 1.4, 5.05);
    gable(M, s * (.34 + (f.rx - .34) / 2), f.rz - .9, f.rx - .34, 1.8, 5.05);
  }
}

function window(M, x, y, z, angle, round = false, motif = -1, sill = false) {
  const w = round ? .25 : .3, h = round ? .48 : .5, gw = round ? .17 : .2, gh = .36 + (round ? 0 : .02);
  local(x, y, z, angle, () => {
    // An indexed ring and its outer edge preserve the original narrow border.
    // The dark, opaque source glass is one clean plane, with a separate offset.
    const outer = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    const inner = [[-gw / 2, -gh / 2], [gw / 2, -gh / 2], [gw / 2, gh / 2], [-gw / 2, gh / 2]];
    const positions = [...outer, ...inner].flatMap(p => [p[0], p[1], .0575]);
    const indices = [];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; indices.push(i, j, j + 4, i, j + 4, i + 4); }
    allParts().push({ material: M.frame, positions, normals: Array.from({ length: 8 }, () => [0, 0, 1]).flat(),
      uvs: positions.flatMap((_, i) => i % 3 === 0 ? [positions[i] * 2, positions[i + 1] * 2] : []), indices, box: bounds(positions) });
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face(M.frame, [[...outer[i], 0], [...outer[j], 0], [...outer[j], .0575], [...outer[i], .0575]]);
    }
    decal(M.glass, 0, 0, .064, gw, gh, '+z');
    if (motif >= 0) {
      decal(M.curtain, -gw / 2 + .018, .015, .068, .024, gh - .025, '+z');
      if (motif % 2) {
        decal(M.pot, gw * .18, -gh / 2 + .042, .07, .055, .065, '+z');
        foliage(M.leafLight, gw * .18, -gh / 2 + .105, .073, .045, .055, .008);
      } else {
        decal(M.timber, 0, -gh / 2 + .015, .069, gw - .03, .02, '+z');
        for (let i = 0; i < 2; i++) decal(i ? M.cloth : M.trim, -.025 + i * .055, -gh / 2 + .075, .072, .035, .09, '+z');
      }
    }
    if (sill) box(M.frame, 0, -h / 2 - .013, .045, w + .035, .026, .09);
  });
}

function windows(M, f) {
  if (f.kind === 1) {
    for (let i = 0; i < 20; i++) for (let floor = 0; floor < 2; floor++) {
      const a = Math.PI / 40 + i / 20 * TAU, r = f.radius * Math.cos(Math.PI / 40);
      window(M, r * Math.sin(a), 2.33 + floor * 1.4, r * Math.cos(a), a * 180 / Math.PI, true,
        i % 3 === 0 ? i + floor : -1, i % 2 === 0);
    }
    return;
  }
  for (let floor = 0; floor < 3; floor++) {
    const y = .94 + floor * 4.4 / 3;
    for (const s of [-1, 1]) {
      const span = f.hx - .54;
      for (const t of [.22, .78]) window(M, s * (.54 + t * span), y, f.hz, 0, false, floor === 1 ? floor : -1, true);
      const zs = [-f.rz + .522, -f.rz + 1.278, .7 - (f.rz * 2 - 1.4) * .252,
        .7 + (f.rz * 2 - 1.4) * .252, f.rz - 1.278, f.rz - .522];
      for (let i = 0; i < zs.length; i++) window(M, s * f.hx, y, zs[i], s * 90, false,
        i === 2 ? floor : -1, i === 2 || i === 3);
      window(M, s * (f.ix - .14), y, -f.iz, 0, false, floor === 1 ? 1 : -1);
      window(M, s * f.ix, y, .7 - (f.rz * 2 - 1.4) * .252, -s * 90, false, floor === 1 ? 0 : -1);
      if (floor === 0) {
        window(M, s * f.hx / 2, 1.04, -f.hz, 180);
        window(M, s * (f.ix * .61), 1.04, f.iz, 180);
      }
    }
  }
}

function arch(M, row, f) {
  const round = f.kind === 1, rx = round ? .525 : .66, ry = round ? .4 : .62;
  const innerX = rx - .12, innerY = ry - .12, spring = 1.4, z = round ? 3.51 : f.front;
  const depth = round ? .12 : .24;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI, b = (i + 1) / 16 * Math.PI;
    const at = (x, y, t, zz) => [row.entrance.x + x * Math.cos(t), spring + y * Math.sin(t), zz];
    const front = z + depth / 2, back = z - depth / 2;
    face(M.trim, [at(rx, ry, a, front), at(rx, ry, b, front), at(innerX, innerY, b, front), at(innerX, innerY, a, front)], [0, 0, 1]);
    face(M.trim, [at(innerX, innerY, a, front), at(innerX, innerY, b, front), at(innerX, innerY, b, back), at(innerX, innerY, a, back)]);
    face(M.trim, [at(rx, ry, b, front), at(rx, ry, a, front), at(rx, ry, a, back), at(rx, ry, b, back)]);
  }
}

function lantern(M, x, z, y) {
  box(M.iron, x, y + .045, z + .022, .085, .17, .044);
  box(M.iron, x, y + .1, z + .075, .035, .03, .15);
  roundedBox(M.lamp, x, y - .01, z + .125, .1, .15, .075, .012, soft);
  for (const yy of [y - .1, y + .08]) box(M.accent, x, yy, z + .125, .14, .03, .11);
}

function entrance(M, row, f) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Tulou entrance must face +z');
  const round = f.kind === 1, half = round ? .405 : .51, top = round ? 1.55 : 1.9;
  arch(M, row, f);
  // Inward-open dark leaves preserve the recognisable open arch and passage.
  for (const s of [-1, 1]) {
    box(M.darkWood, x + s * (half + .025), (.15 + 1.4) / 2, (f.front + z) / 2, .05, 1.25, z - f.front);
    const pivot = [x + s * half, 0, z - .014];
    local(...pivot, 0, () => {
      const first = allParts().length, width = half - .02;
      box(M.door, -s * width / 2, .77, -.02, width, 1.24, .04);
      for (const yy of [.31, 1.24]) box(M.brass, -s * width / 2, yy, .006, width - .055, .025, .012);
      box(M.brass, -s * (width - .09), .79, .022, .025, .13, .03);
      for (const p of allParts().slice(first)) transform(p, { rotY: -s * 68 });
    });
  }
  const stepDepth = z - f.front + .2;
  box(M.plinth, x, .04, z - stepDepth / 2, half * 2 + .1, .08, stepDepth);
  box(M.trim, x, .11, z - stepDepth / 2 - .025, half * 2, .06, stepDepth - .05);
  const signY = top + .38, signZ = round ? f.front + .05 : f.front + .045;
  roundedBox(M.accent, x, signY, signZ, 1.43, .29, .07, .012, soft);
  for (const s of [-1, 1]) {
    const wall = round ? Math.sqrt(f.radius ** 2 - .55 ** 2) - .012 : f.front - .006;
    const back = signZ - .034;
    box(M.brass, x + s * .55, signY, (wall + back) / 2, .025, .15, back - wall);
  }
  atlas(M.labels, NAMES[f.kind - 1], x, signY, signZ + .039, 1.38, .25);
  const plateX = x - (round ? .79 : .92), plateZ = round ? Math.sqrt(f.radius ** 2 - plateX ** 2) - .012 : f.front;
  local(plateX, 0, plateZ, round ? Math.asin(plateX / f.radius) * 180 / Math.PI : 0, () => {
    box(M.accent, 0, 1.45, .025, .31, .14, .05);
    atlas(M.labels, NUMBERS[f.kind - 1], 0, 1.45, .054, .285, .115);
    box(M.accent, 0, 1.12, .05, .25, .25, .1);
    box(M.iron, 0, 1.19, .106, .17, .018, .012);
    atlas(M.labels, LABELS.mail, 0, 1.07, .105, .21, .065);
  });
  for (const s of [-1, 1]) {
    const lx = x + s * (round ? .67 : .78), lz = round ? Math.sqrt(f.radius ** 2 - lx ** 2) - .012 : f.front;
    lantern(M, lx, lz, 1.62);
  }
}

function innerDoor(M, f) {
  if (f.kind === 1) return;
  const z = -f.iz;
  box(M.door, 0, .85, z + .047, .72, 1.4, .06);
  for (const s of [-1, 1]) box(M.trim, s * .4, .91, z + .04, .08, 1.52, .08);
  box(M.trim, 0, 1.63, z + .04, .72, .08, .08);
  for (const dx of [-.216, 0, .216]) box(M.timber, dx, .85, z + .085, .018, 1.2, .012);
  tube(M.brass, .209, .8675, z + .13, .0175, .054, 'z', 8);
  box(M.plinth, 0, .04, z + .18, .9, .08, .28);
  box(M.plinth, 0, .1, z + .3, .9, .08, .28);
}

function plant(M, x, floor, z, scale = 1, narrow = 1) {
  const spread = scale * narrow;
  tube(M.pot, x, floor + .105 * scale, z, .105 * spread, .21 * scale);
  tube(M.trim, x, floor + .207 * scale, z, .115 * spread, .03 * scale);
  tube(M.soil, x, floor + .225 * scale, z, .092 * spread, .006);
  for (const s of [-1, 0, 1]) foliage(s ? M.leaf : M.leafLight, x + s * .045 * spread,
    floor + .35 * scale, z + (s ? .015 : -.025) * spread, .07 * spread, .14 * scale, .065 * spread);
  for (const s of [-1, 1]) box(M.flower, x + s * .05 * spread, floor + .48 * scale, z, .035 * narrow, .03, .035 * narrow);
}

function bench(M, x, floor, z, width, compact = false) {
  const back = compact ? .075 : .095, spacing = compact ? .055 : .075;
  for (const s of [-1, 1]) {
    box(M.iron, x + s * width * .35, floor + .17, z, .04, .34, compact ? .14 : .2);
    box(M.iron, x + s * width * .35, floor + .43, z - back, .03, .36, .03);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .35, z - spacing + i * spacing, width, .045, compact ? .048 : .062);
  for (const y of [.46, .58]) box(M.wood, x, floor + y, z - back, width, .07, .03);
}

function bin(M, x, z, compact = false) {
  box(M.accent, x, .18, z, .22, .36, compact ? .14 : .19);
  box(M.iron, x, .3725, z, .24, .025, compact ? .16 : .21);
  box(M.steel, x, .29, z + (compact ? .0775 : .102), .085, .02, .014);
  atlas(M.labels, LABELS.recycle, x, .20, z + (compact ? .075 : .1), .195, .06);
}

function utilities(M, f) {
  const round = f.kind === 1;
  // Every utility is mounted below an eave, with its brackets touching the wall.
  const acX = round ? f.radius * Math.cos(Math.PI / 40) : f.hx;
  local(acX, 1.51, round ? -.11 : .25, 90, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .19, -.17, .075, .03, .03, .15);
      box(M.iron, s * .19, -.1, .018, .03, .16, .036);
    }
    roundedBox(M.trim, 0, 0, .083, .5, .31, .15, .012, soft);
    tube(M.iron, -.1, 0, .165, .105, .012, 'z', 10);
    tube(M.steel, -.1, 0, .176, .027, .01, 'z', 6);
    for (let i = -2; i <= 2; i++) box(M.steel, -.1, i * .035, .178, .17, .009, .008);
    for (let i = 0; i < 4; i++) box(M.pipe, .16, -.07 + i * .044, .165, .1, .012, .012);
    box(M.trim, .28, -.24, .028, .03, .48, .055);
  });
  for (const s of [-1, 1]) {
    const x = round ? s * 2.1 : s * (f.hx - .13);
    const z = round ? -Math.sqrt(f.radius ** 2 - x ** 2) - .055 : -f.hz - .055;
    const top = f.eave - .08;
    tube(M.pipe, x, (top + .12) / 2, z, .026, top - .12);
    box(M.pipe, x, top - .015, z + .02, .052, .052, .09);
    for (const y of [.4, 1.8, 3.6]) box(M.iron, x, y, z + .025, .075, .025, .07);
    box(M.pipe, x, .12, z - .02, .052, .055, .1);
  }
}

function life(M, f) {
  if (f.kind === 1) {
    bench(M, -1.37, 0, 3.52, .85);
    plant(M, -2.03, 0, 3.06, .95);
    plant(M, 1.9, 0, 3.12, .82);
    bin(M, 1.18, 3.46);
    plant(M, -.98, .07, -.95, 1.1);
    bench(M, .7, .07, -1.19, .8);
  } else {
    // Slender street furniture stands clear of the existing stone footing and
    // fits wholly below the original 245 mm roof projection.
    bench(M, -f.hx * .57, 0, f.hz + .16, 1.0, true);
    plant(M, -f.hx + .5, 0, f.hz + .17, .9, .7);
    plant(M, f.hx - .48, 0, f.hz + .17, .8, .7);
    bin(M, f.hx * .55, f.hz + .16, true);
    plant(M, -f.ix + .7, .07, -f.iz + .6, 1.1);
    bench(M, f.ix - .8, .07, -f.iz + .43, .8);
    // A wall-mounted courtyard notice stays under the rear roof, above the door.
    box(M.accent, 0, 2.05, -f.iz + .035, 1.2, .25, .07);
    atlas(M.labels, LABELS.court, 0, 2.05, -f.iz + .075, 1.14, .19);
  }
}

function courtyardLife(M, f) {
  if (f.kind === 1) {
    plant(M, -1.95, 3.05, -.15, .6);
    local(0, 0, -1.87, 0, () => {
      decal(M.cloth, .12, 3.35, .035, .27, .46, '+z');
      for (const x of [.03, .21]) box(M.brass, x, 3.59, .015, .018, .045, .07);
    });
    return;
  }
  const z = -f.iz;
  // Small fabric shade on the courtyard wall, below the existing galleries.
  face(M.cloth, [[-.48, 1.85, z + .015], [.48, 1.85, z + .015], [.48, 1.76, z + .29], [-.48, 1.76, z + .29]], [0, 1, 0]);
  box(M.accent, 0, 1.735, z + .285, .96, .05, .025);
  for (const s of [-1, 1]) box(M.iron, s * .41, 1.78, z + .125, .025, .035, .25);
  local(-f.ix + .27, 0, .4, 90, () => {
    decal(M.cloth, 0, 3.49, .035, .28, .36, '+z');
    for (const x of [-.09, .09]) box(M.brass, x, 3.68, .015, .018, .045, .07);
  });
  plant(M, -f.ix + .1, 3.1933333, -.7, .6);
  // The original floor remains inside the building footprint. Only a few fine
  // joints and two small wooden crates are placed in the open courtyard.
  for (const x of [-.65, .65]) box(M.plinth, x, .072, .12, .012, .004, f.iz * 1.2);
  for (let i = 0; i < 2; i++) {
    const x = f.ix - .35, yy = .16 + i * .18;
    box(M.wood, x, yy, .7, .25, .18, .23);
    box(M.darkWood, x, yy, .821, .19, .018, .012);
  }
}

function check(row) {
  const parts = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    const lo = k === 1 ? 0 : -target[k] / 2;
    if (Math.abs(min - lo) > 1e-6 || Math.abs(max - min - target[k]) > 1e-6)
      throw Error(`Tulou exact bounds axis ${k}: ${min} .. ${max}, catalog ${target[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Tulou point budget: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/tulou-(\d+)/)[1]), f = form(row, kind), { materials, M } = palette(kind);
  if (kind === 1) roundStructure(M, row, f); else squareStructure(M, row, f);
  windows(M, f); entrance(M, row, f); innerDoor(M, f); utilities(M, f); life(M, f); courtyardLife(M, f);
  check(row);
  // Comparison pass 1: the default .55 bake darkened the original warm render
  // and made the ring roof streak. Preserve the colours and use the light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
