// 곤충 생태관 & 나비 돔 온실: the original offset rotunda, blue-roofed wing,
// orange entrance gable, tall butterfly emblem and flower pool, in muted pastels.
import { allParts, box as kitBox, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture, woodTexture, glassTexture } from '../../style.mjs';
import { makeArt, CELLS } from './_bld-sci-butterfly-001-art.mjs';

const WALL = 0, ROOF = 1, STONE = 2, WOOD = 3, GLASS = 4, ART = 5;
const IVORY = 6, TEAL = 7, NAVY = 8, STEEL = 9, BRASS = 10, SAGE = 11, CLAY = 12;
const MINT = 13, BUTTER = 14, BLUSH = 15, LILAC = 16, SAND = 17, PEACH = 18, SOIL = 19;
const CANOPY = 20;
const soft = { seg: 1, res: 10 };
const tube = { seg: 8, res: 10 };
const factor = (c) => [...c.map((v) => v / 255), 1];
const TAU = Math.PI * 2;

// Slender painted members share the four corner normals along their section.
// Their ends meet frames, sills, rings or fittings, so no hidden end caps are needed.
function box(material, x, y, z, w, h, d, options = {}) {
  const dims = [w, h, d], sorted = [...dims].sort((a, b) => a - b);
  if (material < IVORY || sorted[0] > .09 || sorted[1] > .16 || sorted[2] < .15) return kitBox(material, x, y, z, w, h, d, options);
  const axis = dims.indexOf(sorted[2]), a = (axis + 1) % 3, b = (axis + 2) % 3;
  const positions = [], normals = [], uvs = [], indices = [], c = [x, y, z];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const side of [-1, 1]) for (const [sa, sb] of corners) {
    const p = [...c], n = [0, 0, 0];
    p[axis] += side * dims[axis] / 2; p[a] += sa * dims[a] / 2; p[b] += sb * dims[b] / 2;
    n[a] = sa / Math.SQRT2; n[b] = sb / Math.SQRT2;
    positions.push(...p); normals.push(...n); uvs.push(0, 0);
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, face = [i, j, j + 4, i + 4];
    const p = face.map((q) => positions.slice(q * 3, q * 3 + 3));
    const u = p[1].map((q, k) => q - p[0][k]), v = p[2].map((q, k) => q - p[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n.reduce((s, q, k) => s + q * normals[i * 3 + k], 0) < 0) face.reverse();
    indices.push(face[0], face[1], face[2], face[0], face[2], face[3]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min: c.map((q, i) => q - dims[i] / 2), max: c.map((q, i) => q + dims[i] / 2) } };
  allParts().push(part);
  return part;
}

function compactVertices() {
  for (const part of allParts()) {
    const positions = [], normals = [], uvs = [], remap = [], seen = new Map();
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
      const uv = part.material >= IVORY && part.material !== CANOPY ? [0, 0] : part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map((v) => Math.round(v * 1e6)).join(',');
      if (!seen.has(key)) {
        seen.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...uv);
      }
      remap.push(seen.get(key));
    }
    part.positions = positions; part.normals = normals; part.uvs = uvs;
    const indices = part.indices.map((i) => remap[i]);
    part.indices = [];
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3);
      if (a !== b && b !== c && a !== c) part.indices.push(a, b, c);
    }
  }
}

// Flat facets keep curved glass and the sculpted sign economical. Every facet has
// its own small bounds so the kit's box-based occlusion also follows the dome.
function surface(material, face, uv = [0, 1, 1, 1, 1, 0, 0, 0]) {
  const u = face[1].map((v, k) => v - face[0][k]), v = face[2].map((q, k) => q - face[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n) || 1, positions = face.flat(), indices = [];
  for (let i = 1; i < face.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions, normals: face.flatMap(() => n.map((q) => q / len)), uvs: uv, indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...face.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...face.map((p) => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function atlas(x, y, z, w, h, cell, facing = '+z') {
  const p = decal(ART, x, y, z, w, h, facing), r = CELLS[cell];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (r[0] + p.uvs[i] * r[2]) / 512;
    p.uvs[i + 1] = (r[1] + p.uvs[i + 1] * r[3]) / 512;
  }
  return p;
}

// Small flush hexagonal inlays need only six points, rather than a full cylinder.
function spot(material, x, y, z, r, facing = 'up') {
  const points = [];
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6;
    points.push(facing === 'up' ? [x + r * Math.cos(a), y, z - r * Math.sin(a)] : [x + r * Math.cos(a), y + r * Math.sin(a), z]);
  }
  if (facing === '-z') points.reverse();
  return surface(material, points, points.flatMap(() => [0, 0]));
}

function beam(material, a, b, width = .045) {
  const d = b.map((n, k) => n - a[k]), length = Math.hypot(...d);
  const p = box(material, 0, 0, 0, width, length, width);
  transform(p, { rotZ: -Math.atan2(Math.hypot(d[0], d[2]), d[1]) * 180 / Math.PI });
  transform(p, { rotY: -Math.atan2(d[2], d[0]) * 180 / Math.PI, move: a.map((n, k) => (n + b[k]) / 2) });
  return p;
}

function relief(material, points, z, thickness) {
  const area = points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length];
    return sum + a[0] * b[1] - b[0] * a[1];
  }, 0);
  if (area < 0) points = [...points].reverse();
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    surface(material, [[cx, cy, z + thickness / 2], [...a, z + thickness / 2], [...b, z + thickness / 2]], [0, 0, 0, 1, 1, 1]);
    surface(material, [[cx, cy, z - thickness / 2], [...b, z - thickness / 2], [...a, z - thickness / 2]], [0, 0, 0, 1, 1, 1]);
    surface(material, [[...a, z - thickness / 2], [...b, z - thickness / 2], [...b, z + thickness / 2], [...a, z + thickness / 2]]);
  }
}

function plant(x, z, size = 1, flower = BLUSH) {
  const y = .34, r = .15 * size;
  cylinder(CLAY, x, y + .13 * size, z, r, .26 * size, tube);
  cylinder(SAND, x, y + .25 * size, z, r + .018, .045, tube);
  cylinder(SOIL, x, y + .28 * size, z, r - .015, .012, tube);
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5, xx = x + Math.cos(a) * r * .55, zz = z + Math.sin(a) * r * .55;
    beam(TEAL, [xx, y + .28 * size, zz], [xx, y + (.47 + i % 2 * .1) * size, zz], .022);
    const p = box(i % 2 ? MINT : SAGE, xx, y + .37 * size, zz, .08 * size, .18 * size, .05 * size);
    transform(p, { rotZ: i % 2 ? 30 : -30, about: [xx, y + .31 * size, zz] });
    cylinder(flower, xx, y + (.48 + i % 2 * .1) * size, zz, .065 * size, .045, { ...tube, seg: 6 });
    spot(BUTTER, xx, y + (.48 + i % 2 * .1) * size + .0235, zz, .026 * size);
  }
}

export default async function make(row) {
  const glass = await glassTexture({ tint: P.sky, curtain: P.mint, size: 128 });
  const materials = [
    { name: 'Cream lime render', texture: 0 }, { name: 'Soft blue roof tiles', texture: 1, color: factor(P.sky) },
    { name: 'Warm jointed stone', texture: 2 }, { name: 'Oak bench and display wood', texture: 3 },
    { name: 'Opaque reflected greenhouse glass', texture: 4 }, { name: 'Korean signs and habitat interiors', texture: 5 },
    ...[['Ivory frames', P.ivory], ['Teal powder coat', P.teal], ['Navy recesses', P.navy], ['Steel fittings', P.steel],
      ['Brass details', P.brass], ['Sage garden', P.sage], ['Clay entrance and pots', P.clay], ['Mint enamel', P.mint],
      ['Butterfly yellow', P.butter], ['Flower blush', P.blush], ['Flower lilac', P.lilac], ['Sand trim', P.sand],
      ['Peach wings', P.peach], ['Potting soil', WOODS.walnut.base]].map(([name, color]) => ({ name, color: factor(color) })),
    { name: 'Terracotta entrance tiles', texture: 1, color: factor(P.clay) },
  ];

  // The original three-level landscaped pad fixes the complete, centred footprint.
  roundedBox(STONE, 0, .09, 0, row.w, .18, row.d, .035, { ...soft, uv: 1.2 });
  box(STONE, 0, .23, 0, 5.04, .10, 4.64, { uv: 1.2 });
  box(SAGE, 0, .31, 0, 4.76, .06, 4.36);
  box(STONE, 0, .355, 1.48, 1.74, .05, 1.94, { uv: .8 });
  box(STONE, 0, .30, row.entrance.z - .13, 1.88, .10, .26);
  for (const x of [-.56, 0, .56]) box(SAND, x, .383, 2.04, .012, .006, .70);

  const cx = -.78, cz = -.35, segments = 16;
  cylinder(STONE, cx, .53, cz, 1.52, .38, { seg: segments, res: 1, uv: 1 });
  cylinder(WALL, cx, 1.30, cz, 1.44, 1.16, { seg: segments, res: .6, uv: 1.2 });
  cylinder(IVORY, cx, .76, cz, 1.47, .10, { seg: segments, res: 10 });
  cylinder(TEAL, cx, 1.93, cz, 1.50, .12, { seg: segments, res: 10 });

  // Sill windows on the rotunda follow its actual facets, with botanical rooms.
  for (const i of [0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) {
    const a = (i + .5) * TAU / segments, x = cx + 1.424 * Math.cos(a), z = cz + 1.424 * Math.sin(a);
    const begin = allParts().length;
    box(NAVY, 0, 1.30, 0, .48, .80, .045);
    atlas(0, 1.30, .024, .40, .67, 'habitat');
    for (const s of [-1, 1]) {
      box(IVORY, s * .222, 1.30, .038, .045, .78, .065);
      box(IVORY, 0, 1.30 + s * .366, .038, .48, .048, .065);
    }
    box(STONE, 0, .875, .047, .56, .09, .16);
    box(MINT, 0, 1.30, .063, .027, .69, .025);
    for (const p of allParts().slice(begin)) transform(p, { rotY: 90 - a * 180 / Math.PI, move: [x, 0, z] });
  }

  // Original blue dome profile, now separated into opaque panes and slim ribs.
  const profile = [[1.44, 1.99], [1.35, 2.70], [1.17, 3.18], [.89, 3.56], [.48, 3.83], [.27, 3.91]];
  for (let j = 0; j < profile.length - 1; j++) {
    const [r0, y0] = profile[j], [r1, y1] = profile[j + 1];
    for (let i = 0; i < segments; i++) {
      const a = i * TAU / segments, b = (i + 1) * TAU / segments;
      const point = (r, y, angle) => [cx + r * Math.cos(angle), y, cz + r * Math.sin(angle)];
      const p = surface(GLASS, [point(r0, y0, b), point(r0, y0, a), point(r1, y1, a), point(r1, y1, b)]);
      if (j === 0 && i % 2 === 0) {
        p.material = ART;
        const [x, y, w, h] = CELLS.habitat;
        p.uvs = [x / 512, (y + h) / 512, (x + w) / 512, (y + h) / 512, (x + w) / 512, y / 512, x / 512, y / 512];
      }
      beam(IVORY, point(r0 + .015, y0, a), point(r1 + .015, y1, a), j > 2 ? .032 : .043);
    }
  }
  for (const [r, y] of [[1.36, 2.70], [1.18, 3.18], [.90, 3.56]]) cylinder(TEAL, cx, y, cz, r + .018, .055, { seg: segments, caps: false, res: 10 });
  cylinder(TEAL, cx, 3.94, cz, .36, .12, { seg: 12, res: 10 });
  cylinder(BRASS, cx, 4.06, cz, .43, .14, { seg: 12, res: 10 });
  cylinder(IVORY, cx, 4.17, cz, .30, .08, { seg: 12, res: 10 });

  // Small rear-right observation wing, with the same blue gable roof as before.
  box(STONE, 1.55, .46, -1.05, 1.43, .24, 1.69, { uv: 1 });
  box(WALL, 1.55, 1.24, -1.05, 1.34, 1.46, 1.60, { uv: 1.2, res: .65 });
  box(WALL, .75, 1.14, -1.05, .39, 1.57, .78);
  box(TEAL, 1.55, 2.00, -1.05, 1.49, .10, 1.77);
  prism(ROOF, WALL, 1.55, 2.08, -1.05, 1.54, 1.80, .53, { ridge: 'z', slab: .07, uv: .9, res: 10 });
  box(IVORY, 1.55, 2.62, -1.05, .10, .08, 1.84);

  function wingWindow(x, y, z, w, h, facing = '+z', kind = 'exhibit') {
    const begin = allParts().length;
    box(NAVY, 0, y, 0, w + .12, h + .12, .045);
    atlas(0, y, .026, w, h, kind);
    for (const s of [-1, 1]) {
      box(IVORY, s * (w / 2 + .032), y, .035, .055, h + .13, .08);
      box(IVORY, 0, y + s * (h / 2 + .032), .035, w + .13, .055, .08);
    }
    box(MINT, 0, y, .065, .035, h, .025);
    box(STONE, 0, y - h / 2 - .11, .065, w + .24, .13, .22);
    const rot = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing];
    for (const p of allParts().slice(begin)) transform(p, { rotY: rot, move: [x, 0, z] });
  }
  wingWindow(1.55, 1.28, -.245, .93, .81);
  wingWindow(2.225, 1.31, -1.02, 1.04, .77, '+x');
  roundedBox(TEAL, 1.55, 1.91, -.19, 1.23, .24, .10, .025, soft);
  atlas(1.55, 1.91, -.136, 1.17, .20, 'wing');
  for (const x of [1.0, 2.1]) box(TEAL, x, 2.02, -.25, .065, .08, .16);

  // Extended entrance: front plane is exactly the catalog entrance, x=0,z=2.45.
  const front = row.entrance.z, entry = row.entrance.x;
  box(STONE, entry, .41, 1.49, 1.51, .10, 1.88);
  box(WALL, entry, .68, 1.47, 1.43, .46, 1.82);
  for (const x of [-.695, .695]) {
    box(IVORY, entry + x, 1.44, 1.47, .08, 1.83, 1.82);
    wingWindow(entry + x * 1.06, 1.46, 1.45, 1.22, 1.14, x > 0 ? '+x' : '-x', 'habitat');
  }
  box(IVORY, entry, 2.30, 1.47, 1.46, .10, 1.84);
  prism(CANOPY, WALL, entry, 2.32, 1.46, 1.66, 1.94, .43, { ridge: 'z', slab: .065, res: 10, uv: .8 });
  box(SAND, entry, 2.77, 1.46, .10, .07, 1.96);
  for (const x of [-.59, 0, .59]) box(TEAL, entry + x, 1.36, front - .035, .064, 1.86, .07);
  for (const x of [-.29, .29]) {
    decal(GLASS, entry + x, 1.37, front - .001, .51, 1.72, '+z');
    box(TEAL, entry + x, .60, front - .032, .51, .24, .05);
    box(BRASS, entry + x, 1.22, front - .008, .40, .030, .014);
  }
  for (const x of [-.077, .077]) box(BRASS, entry + x, 1.33, front - .009, .022, .30, .016);
  box(IVORY, entry, 2.27, front - .04, 1.26, .10, .08);
  atlas(entry + .28, 1.84, front - .0008, .37, .123, 'open');
  roundedBox(IVORY, entry, 2.44, front - .061, 1.74, .43, .10, .035, soft);
  atlas(entry, 2.44, front - .009, 1.66, .386, 'name');
  box(NAVY, entry, .469, 2.20, .91, .014, .31);
  atlas(entry - .50, 2.12, front - .001, .34, .147, 'address');
  for (const x of [-.65, .65]) {
    box(BRASS, entry + x, 2.13, 2.33, .15, .025, .16);
    box(BUTTER, entry + x, 2.105, 2.33, .115, .025, .12);
  }
  for (const s of [-1, 1]) beam(SAND, [entry + s * .68, 1.96, 2.14], [entry + s * .77, 2.31, 2.32], .04);

  // An outlined, four-lobed butterfly stays on the original crown at full height.
  cylinder(BRASS, cx, 4.32, cz, .065, .29, tube);
  const upper = [[0, 0], [.25, .38], [.64, .65], [.94, .62], [1.12, .39], [1.08, .10], [.85, -.13], [.37, -.20]];
  const lower = [[0, 0], [.33, .02], [.68, -.10], [.78, -.36], [.66, -.61], [.36, -.73], [.13, -.54]];
  for (const side of [-1, 1]) {
    for (const [shape, yy, material] of [[upper, 5.02, BUTTER], [lower, 4.96, BLUSH]]) {
      const points = shape.map(([x, y]) => [cx + side * x, yy + y]);
      if (side < 0) points.reverse();
      relief(TEAL, points, cz, .16);
      const mx = cx + side * .43, my = yy + (shape === upper ? .20 : -.26);
      const inset = points.map(([x, y]) => [mx + (x - mx) * .87, my + (y - my) * .87]);
      relief(material, inset, cz, .18);
    }
    for (const depth of [-.10, .10]) {
      cylinder(TEAL, cx + side * .72, 5.28, cz + depth, .16, .020, { ...tube, axis: 'z', seg: 12 });
      cylinder(MINT, cx + side * .72, 5.28, cz + depth * 1.13, .11, .020, { ...tube, axis: 'z', seg: 12 });
      cylinder(PEACH, cx + side * .49, 4.56, cz + depth, .095, .025, { ...tube, axis: 'z' });
      for (const [x, y] of [[.98, 5.42], [.99, 5.14], [.76, 4.98]]) spot(IVORY, cx + side * x, y, cz + Math.sign(depth) * .091, .029, depth > 0 ? '+z' : '-z');
    }
    beam(BRASS, [cx + side * .035, 5.47, cz], [cx + side * .22, row.h - .03, cz], .027);
    cylinder(BRASS, cx + side * .22, row.h - .03, cz, .03, .06, { ...tube, axis: 'z' });
  }
  roundedBox(TEAL, cx, 4.99, cz, .14, 1.10, .24, .06, soft);
  cylinder(BRASS, cx, 5.49, cz, .105, .24, { ...tube, axis: 'z' });

  // The original little flower pool becomes a pollinator garden focal point.
  const fx = 1.58, fz = 1.03;
  cylinder(STONE, fx, .46, fz, .74, .24, { seg: 12, res: 10 });
  cylinder(TEAL, fx, .59, fz, .66, .05, { seg: 12, res: 10 });
  cylinder(MINT, fx, .62, fz, .56, .018, { seg: 12, res: 10 });
  cylinder(TEAL, fx, .88, fz, .085, .52, tube);
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6;
    cylinder(BLUSH, fx + Math.cos(a) * .245, 1.16, fz + Math.sin(a) * .245, .19, .085, tube);
  }
  cylinder(BUTTER, fx, 1.23, fz, .19, .10, { ...tube, seg: 10 });
  cylinder(BRASS, fx, 1.29, fz, .11, .02, tube);
  beam(SAGE, [fx, .86, fz], [fx + .24, .98, fz], .065);
  const leaf = box(SAGE, fx + .22, .97, fz, .26, .07, .15);
  transform(leaf, { rotZ: 20, about: [fx + .22, .97, fz] });
  box(IVORY, fx, .51, fz + .714, .74, .27, .065);
  atlas(fx, .51, fz + .749, .68, .25, 'garden');

  // Low street furniture and pots leave the front-centre route open.
  for (const x of [-2.26, -1.34]) for (const z of [1.78, 2.07]) box(TEAL, x, .49, z, .06, .30, .06);
  for (const z of [1.76, 1.89, 2.02, 2.15]) box(WOOD, -1.80, .67, z, 1.24, .065, .10, { uv: .7 });
  for (const x of [-2.26, -1.34]) box(TEAL, x, .88, 1.78, .05, .46, .05);
  for (const y of [.87, 1.04]) box(WOOD, -1.80, y, 1.75, 1.24, .12, .06, { uv: .7 });
  for (const x of [-2.30, -1.30]) box(TEAL, x, .84, 1.96, .045, .045, .40);
  plant(-2.04, .95, 1.12, LILAC);
  plant(.99, 1.99, .82, BLUSH);
  plant(2.16, -.03, .88, BUTTER);
  for (const x of [-1.18, -.77]) for (const z of [1.72, 2.05]) box(WOOD, x, .65, z, .035, .62, .035);
  roundedBox(WOOD, -.975, .93, 1.94, .51, .68, .06, .025, soft);
  atlas(-.975, .93, 1.974, .46, .60, 'info');

  // Rear service details: framed door, grounded AC brackets, downpipes and vents.
  box(TEAL, 1.55, 1.18, -1.877, .69, 1.43, .06);
  for (const x of [1.17, 1.93]) box(IVORY, x, 1.18, -1.91, .055, 1.51, .075);
  box(IVORY, 1.55, 1.93, -1.91, .82, .06, .075);
  box(BRASS, 1.79, 1.15, -1.924, .022, .20, .025);
  atlas(1.55, 1.64, -1.91, .42, .163, 'service', '-z');
  box(STONE, 1.55, .40, -2.03, .88, .12, .34);
  for (const z of [-1.42, -.66]) {
    box(STEEL, 2.32, .83, z, .30, .065, .055);
    box(STEEL, 2.235, 1.04, z, .055, .45, .055);
  }
  roundedBox(IVORY, 2.37, 1.12, -1.04, .31, .55, .91, .035, soft);
  cylinder(NAVY, 2.533, 1.13, -1.17, .208, .022, { ...tube, axis: 'x', seg: 12 });
  for (let i = 0; i < 5; i++) {
    const p = box(STEEL, 2.55, 1.13, -1.17, .014, .38, .022);
    transform(p, { rotX: i * 36, about: [2.55, 1.13, -1.17] });
  }
  cylinder(STEEL, 2.561, 1.13, -1.17, .054, .025, { ...tube, axis: 'x' });
  for (let i = 0; i < 5; i++) box(STEEL, 2.535, .96 + i * .07, -.78, .015, .018, .18);
  beam(IVORY, [2.25, .48, -.56], [2.25, 1.33, -.56], .035);
  for (const x of [.87, 2.23]) {
    cylinder(TEAL, x, 1.23, -1.91, .036, 1.75, tube);
    for (const y of [.51, 1.34, 1.98]) box(STEEL, x, y, -1.91, .10, .034, .08);
    beam(TEAL, [x, .38, -1.91], [x, .38, -2.09], .06);
  }
  for (const x of [1.04, 2.09]) {
    cylinder(STEEL, x, 2.46, -1.43, .09, .37, tube);
    cylinder(TEAL, x, 2.67, -1.43, .14, .055, tube);
  }
  for (const z of [-.95, -.44]) {
    roundedBox(MINT, -2.40, .62, z, .31, .55, .34, .03, soft);
    box(IVORY, -2.40, .91, z, .34, .04, .37);
    box(NAVY, -2.561, .78, z, .012, .07, .19);
    atlas(-2.562, .61, z, .25, .145, 'recycle', '-x');
  }

  // A shallow pollinator bed fits the original strip between the rotunda and kerb.
  box(CLAY, -1.02, .425, -2.04, 1.82, .17, .25);
  box(SAND, -1.02, .515, -2.04, 1.87, .045, .28);
  box(SOIL, -1.02, .541, -2.04, 1.69, .012, .17);
  for (let i = 0; i < 5; i++) {
    const x = -1.73 + i * .35, y = .72 + i % 2 * .06;
    beam(TEAL, [x, .545, -2.04], [x, y, -2.04], .025);
    const p = box(SAGE, x, .65, -2.04, .13, .15, .07);
    transform(p, { rotZ: i % 2 ? -25 : 25, about: [x, .59, -2.04] });
    spot(i % 2 ? BLUSH : LILAC, x, y + .005, -2.04, .08);
    spot(BUTTER, x, y + .008, -2.04, .025);
  }

  compactVertices();
  return {
    materials,
    textures: [await plasterTexture(P.cream, { size: 256 }), await roofTexture(P.ivory, { size: 128, rows: 6 }),
      await concreteTexture(P.sand, { size: 256, joint: .5 }), await woodTexture('oak', { size: 128, marks: false }), glass, await makeArt(glass)],
    bake: { rays: 48, far: .65, strength: .37 },
  };
}
