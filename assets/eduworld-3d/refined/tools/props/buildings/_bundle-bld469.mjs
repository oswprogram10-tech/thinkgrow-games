import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld469-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

function face(material, vertices) {
  const clean = vertices.filter((p, i) => i === 0 || Math.hypot(...p.map((v, k) => v - vertices[i - 1][k])) > 1e-8);
  if (clean.length < 3) return;
  const a = clean[1].map((v, k) => v - clean[0][k]);
  const b = clean[2].map((v, k) => v - clean[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n);
  if (length < 1e-9) return;
  const indices = [];
  for (let i = 1; i < clean.length - 1; i++) indices.push(0, i, i + 1);
  const normal = n.map(v => v / length);
  const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
  const axes = axis === 0 ? [2, 1] : axis === 1 ? [0, 2] : [0, 1];
  const part = { material, positions: clean.flat(), normals: clean.flatMap(() => normal),
    uvs: clean.flatMap(p => [p[axes[0]], p[axes[1]]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...clean.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...clean.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

// Window bars: retain their width and depth, omitting only the ends buried in
// the surrounding frame. This leaves room for courtyard details under budget.
function relief(material, x, y, z, w, h, depth) {
  const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2, f = z + depth / 2, back = z - depth / 2;
  face(material, [[l, b, f], [r, b, f], [r, t, f], [l, t, f]]);
  if (h > w) {
    face(material, [[l, b, back], [l, b, f], [l, t, f], [l, t, back]]);
    face(material, [[r, b, f], [r, b, back], [r, t, back], [r, t, f]]);
  } else {
    face(material, [[l, t, f], [r, t, f], [r, t, back], [l, t, back]]);
    face(material, [[l, b, back], [r, b, back], [r, b, f], [l, b, f]]);
  }
}

function frame(M, w, h) {
  const l = -w / 2, r = w / 2, b = -h / 2, t = h / 2, s = .065;
  const outer = [[l, b], [r, b], [r, t], [l, t]], inner = [[l + s, b + s], [r - s, b + s], [r - s, t - s], [l + s, t - s]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, at = (p, z) => [...p, z];
    face(M.trim, [at(outer[i], .063), at(outer[j], .063), at(inner[j], .063), at(inner[i], .063)]);
    face(M.trim, [at(outer[i], -.012), at(outer[j], -.012), at(outer[j], .063), at(outer[i], .063)]);
    face(M.trim, [at(inner[j], -.012), at(inner[i], -.012), at(inner[i], .063), at(inner[j], .063)]);
  }
}

function foliage(material, x, y, z, rx, ry, rz) {
  // A little faceted shrub, 14 vertices; no overlapping leaf spheres to darken it.
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (const ring of [-1, 1]) for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a);
    positions.push(x + nx * rx, y + ring * ry * .36, z + nz * rz);
    const n = [nx / rx, ring * .36 / ry, nz / rz], length = Math.hypot(...n);
    normals.push(...n.map(v => v / length)); uvs.push(i / seg, ring > 0 ? .7 : .3);
  }
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let i = 0; i < seg; i++) {
    const a = i + 1, b = (i + 1) % seg + 1;
    indices.push(0, a, b, a, b + seg, b, a, a + seg, b + seg, a + seg, 13, b + seg);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function window(M, x, y, z, w = .79, h = .9, angle = 0, scene = -1) {
  local(x, y, z, angle, () => {
    frame(M, w, h);
    // The source glazing is opaque jade: retain one full, clean, flat pane.
    decal(M.glass, 0, 0, .058, w - .13, h - .13, '+z');
    relief(M.trim, 0, 0, .098, .035, h - .13, .024);
    relief(M.trim, 0, -.0475, .101, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
    if (scene >= 0) {
      for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .105), .015, .068, .045, h - .17, '+z');
      const bottom = -h / 2 + .065;
      if (scene === 0) {
        decal(M.wood, 0, bottom + .105, .071, w - .2, .035, '+z');
        decal(M.pot, w * .2, bottom + .18, .074, .09, .105, '+z');
        foliage(M.leaf, w * .2, bottom + .285, .077, .085, .11, .006);
      } else if (scene === 1) {
        for (let i = 0; i < 3; i++) decal([M.accent, M.butter, M.sky][i], (i - 1) * w * .19,
          bottom + .12, .072, w * .13, .18 - i * .025, '+z');
        decal(M.wood, 0, bottom + .015, .078, w - .2, .03, '+z');
      } else if (scene === 2) {
        decal(M.wood, 0, bottom + .12, .071, w - .2, .045, '+z');
        decal(M.metal, -.06, bottom + .245, .074, .25, .18, '+z');
        decal(M.screen, -.06, bottom + .25, .079, .205, .13, '+z');
      } else if (scene === 3) {
        decal(M.wood, 0, bottom + .12, .071, w - .2, .04, '+z');
        for (const x of [-.17, .17]) {
          const circle = (mat, radius, zz) => face(mat, Array.from({ length: 8 }, (_, i) => {
            const a = i / 8 * Math.PI * 2;
            return [x + Math.cos(a) * radius, bottom + .235 + Math.sin(a) * radius, zz];
          }));
          circle(M.trim, .082, .075);
          circle(M.accent, .057, .079);
        }
        decal(M.pot, .22, bottom + .39, .074, .095, .12, '+z');
        decal(M.leaf, .22, bottom + .49, .078, .15, .065, '+z');
      } else {
        decal(M.wood, 0, bottom + .12, .071, w - .2, .045, '+z');
        decal(M.butter, 0, bottom + .36, .072, w - .27, .26, '+z');
        decal(M.sky, -.07, bottom + .36, .078, .18, .17, '+z');
        for (const x of [.1, .19]) {
          decal(M.metal, x, bottom + .36, .079, .015, .16, '+z');
          decal(M.metal, x, bottom + .445, .079, .055, .028, '+z');
        }
      }
    }
  });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 1 ? [.96, .885, .7, 1] : [.9473, .8714, .7084, 1]);
  add('annex', [.965, .895, .735, 1]); add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]); add('court', [.7084, .5711, .3663, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('canopy', [.14413, .28744, .34191, 1]);
  add('grass', [.23074, .31399, .10946, 1]); add('glass', [.346704, .62396, .55834, 1]);
  add('door', kind === 2 ? [.095, .205, .255, 1] : [.13843, .26225, .22697, 1]);
  add('brass', [.65837, .43966, .14703, 1]); add('metal', rgba(P.charcoal, .42));
  add('dark', rgba(P.charcoal, .28)); add('steel', rgba(P.steel, .45)); add('pipe', rgba(P.teal, .46));
  add('curtain', rgba(kind === 2 ? P.sky : P.cream, .92)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('soil', rgba(WOODS.walnut.base, .28));
  add('leaf', [.28315, .36625, .18116, 1]); add('leafLight', rgba(P.mint, .48));
  add('accent', rgba(kind === 1 ? P.blush : kind === 2 ? P.sky : P.peach, .8));
  add('butter', rgba(P.butter, .85)); add('sky', rgba(P.sky, .8)); add('screen', rgba(P.mint, .53));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  return { M, materials };
}

function block(M, x, z, w, d, top = 3.46, mat = M.wall, belt = true) {
  box(M.stone, x, .08, z, w + .08, .16, d + .08);
  box(mat, x, (.16 + top) / 2, z, w, top - .16, d);
  if (belt) box(M.trim, x, 1.8125, z, w + .09, .075, d + .09);
}

function flatRoof(M, x, z, w, d, top) {
  box(M.roof, x, top + .065, z, w + .3, .13, d + .3);
  // Original 10 cm thick cream parapets, no added rooftop furniture or equipment.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (w / 2 + .15), top + .14, z, .1, .28, d + .4);
    box(M.wall, x, top + .14, z + s * (d / 2 + .15), w + .3, .28, .1);
  }
}

function gable(M, row) {
  const l = -3.65, r = 3.65, b = -3.1125, f = .8875, z = -1.1125, e = 3.46, ridge = 4.16;
  face(M.roof, [[l, e, f], [r, e, f], [r, ridge, z], [l, ridge, z]]);
  face(M.roof, [[r, e, b], [l, e, b], [l, ridge, z], [r, ridge, z]]);
  face(M.roof, [[l, 3.36, b], [l, 3.36, f], [l, e, f], [l, ridge, z], [l, e, b]]);
  face(M.roof, [[r, 3.36, f], [r, 3.36, b], [r, e, b], [r, ridge, z], [r, e, f]]);
  for (const edge of [b, f]) box(M.roof, 0, 3.41, edge, 7.3, .12, .09);
  // Retain the source's narrow folded ridge cap and exact catalog height.
  face(M.roof, [[l, 4.1417, z + .05], [r, 4.1417, z + .05], [r, row.h, z], [l, row.h, z]]);
  face(M.roof, [[r, 4.1417, z - .05], [l, 4.1417, z - .05], [l, row.h, z], [r, row.h, z]]);
}

function sign(M, kind, x, y, wall, width = 2.15, height = .38) {
  roundedBox(M.door, x, y, wall + .03, width + .06, height + .06, .06, .015, { seg: 1, res: 8 });
  label(M.sign, [0, kind * 80, 512, 80], x, y, wall + .064, width, height, '+z', 512, 256);
}

function lamp(M, x, y, wall) {
  box(M.metal, x, y, wall + .035, .105, .17, .07);
  box(M.lamp, x, y, wall + .077, .07, .115, .014);
  box(M.metal, x, y + .095, wall + .055, .15, .025, .11);
}

function porch(M, row, kind, wall) {
  const x = row.entrance.x, front = wall + .155;
  // Catalog markers are under the open porch, ahead of the actual house door.
  // Preserve the original wall-mounted leaf, 65 mm posts, and 72 cm deep canopy.
  for (const s of [-1, 1]) box(M.trim, x + s * .45, .87, wall + .06, .08, 1.42, .16);
  box(M.trim, x, 1.54, wall + .06, .82, .08, .16);
  box(M.door, x, .81, front - .03, .82, 1.3, .06);
  for (const dx of [-.24, 0, .24]) box(M.brass, x + dx, .81, front + .008, .018, 1.1, .012);
  box(M.brass, x + .238, .8275, front + .06, .025, .14, .025);
  box(M.stone, x, .04, wall + .28, 1.34, .08, .5);
  box(M.trim, x, .115, wall + .11, .98, .07, .25);
  box(M.dark, x, .154, wall + .11, .66, .008, .15);
  box(M.canopy, x, 1.69, wall + .357, 1.42, .1, .714);
  // Fine painted fascia seams finish at the source canopy's exact front edge.
  for (let i = -3; i <= 3; i++) box(M.trim, x + i * .18, 1.68, wall + .717, .028, .055, .006);
  for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, wall + .59, .065, 1.64, .065);
  lamp(M, x + .61, 1.5, wall);
  box(M.door, x - .61, 1.49, wall + .02, .28, .13, .04);
  label(M.labels, [kind * 80, 0, 80, 34], x - .61, 1.49, wall + .044, .255, .105);
}

function plant(M, x, z, size = 1, floor = 0) {
  cylinder(M.pot, x, floor + .105 * size, z, .125 * size, .21 * size, { seg: 8, res: 10 });
  cylinder(M.soil, x, floor + .211 * size, z, .105 * size, .008, { seg: 8, res: 10 });
  foliage(M.leaf, x, floor + .36 * size, z, .16 * size, .19 * size, .14 * size);
  foliage(M.leafLight, x + .065 * size, floor + .46 * size, z + .025 * size, .1 * size, .12 * size, .095 * size);
}

function bench(M, x, z, width = 1, floor = 0) {
  const first = allParts().length;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .34, .17, z, .055, .34, .27);
    box(M.metal, x + s * width * .34, .47, z - .11, .035, .35, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .365, z - .105 + i * .105, width, .05, .085);
  for (const y of [.49, .61]) box(M.wood, x, y, z - .12, width, .075, .035);
  if (floor) for (const part of allParts().slice(first)) transform(part, { move: [0, floor, 0] });
}

function flowerBox(M, x, wall, width = .58) {
  const y = 2.19;
  for (const s of [-1, 1]) box(M.metal, x + s * width * .32, y - .065, wall + .095, .026, .04, .19);
  box(M.door, x, y, wall + .19, width, .13, .18);
  box(M.soil, x, y + .068, wall + .19, width - .04, .006, .14);
  for (const s of [-1, 1]) {
    foliage(M.leaf, x + s * width * .25, y + .16, wall + .19, .12, .1, .09);
    foliage(M.accent, x + s * width * .25, y + .25, wall + .19, .046, .043, .046);
  }
}

function utilities(M, back, left, right, top = 3.46) {
  const x = (left + right) / 2 + .43, y = 1.68;
  for (const s of [-1, 1]) box(M.metal, x + s * .23, y - .22, back - .075, .03, .04, .15);
  roundedBox(M.trim, x, y, back - .085, .67, .4, .16, .014, { seg: 1, res: 8 });
  cylinder(M.dark, x - .13, y, back - .172, .135, .012, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.steel, x - .13, y, back - .182, .045, .009, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .13, y + i * .045, back - .183, .225, .012, .009);
  for (let i = 0; i < 3; i++) box(M.pipe, x + .19, y - .08 + i * .07, back - .172, .14, .02, .012);
  for (const px of [left + .13, right - .13]) {
    cylinder(M.pipe, px, (top - .03 + .12) / 2, back - .05, .025, top - .15, { seg: 8, res: 10 });
    box(M.pipe, px, top - .06, back - .025, .05, .05, .05);
    for (const yy of [.38, 1.76, top - .16]) box(M.metal, px, yy, back - .027, .065, .025, .054);
    box(M.pipe, px, .12, back - .075, .05, .05, .1);
  }
  for (let i = 0; i < 2; i++) {
    const bx = right - .36 - i * .31;
    box(i ? M.leaf : M.door, bx, .18, back - .075, .245, .36, .15);
    box(M.metal, bx, .377, back - .078, .27, .034, .156);
    label(M.labels, [i * 128, 152, 128, 28], bx, .24, back - .156, .21, .055, '-z');
  }
}

function notice(M, kind, x, y, wall) {
  box(M.wood, x, y, wall + .026, .46, .58, .052);
  label(M.labels, [kind * 80, 40, 80, 108], x, y, wall + .056, .41, .52);
}

function mailbox(M, x, y, wall) {
  roundedBox(M.door, x, y, wall + .047, .23, .28, .094, .012, { seg: 1, res: 8 });
  box(M.brass, x, y + .072, wall + .1, .16, .018, .012);
  label(M.labels, [0, 215, 256, 35], x, y - .03, wall + .101, .195, .045);
  box(M.brass, x + .075, y - .092, wall + .106, .018, .02, .012);
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal), lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(min - lo[k]) > 1e-6 || Math.abs(max - hi[k]) > 1e-6) throw Error(`Cohousing bounds ${k}: ${min} .. ${max}, expected ${lo[k]} .. ${hi[k]}`);
  }
}

async function finish(row, materials) {
  exactBounds(row);
  // A short, light bake keeps the original slate and cream clear in street light.
  return { materials, textures: await bundleTextures(), bake: { strength: .15, far: .45 } };
}

export async function makeDining(row) {
  const { M, materials } = palette(0), back = -2.9625, front = .7375, annex = 2.4375;
  block(M, 0, -1.1125, 7, 3.7);
  gable(M, row);
  block(M, 0, 1.3875, 4.3, 2.1, 1.81, M.annex, false);
  flatRoof(M, 0, 1.3875, 4.3, 2.1, 1.81);
  box(M.canopy, 0, 1.94, 1.3875, 4.55, .16, 2.35);
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 7 / 6;
      window(M, x, y, back, .79, .9, 180, i === 0 ? 1 : -1);
      if (floor || i === 0 || i === 4) window(M, x, y, front, .79, .9, 0, floor ? i % 2 : 0);
    }
    for (const z of [-1.7291667, -.4958333]) {
      window(M, -3.5, y, z, .73, .9, -90, -1);
      window(M, 3.5, y, z, .73, .9, 90, floor ? 1 : 0);
    }
  }
  for (const x of [-1.505, 1.505]) window(M, x, .955, annex, .81, 1.15, 0, 3);
  for (const x of [-.66, .66]) window(M, x, .955, annex, .3, 1.15);
  porch(M, row, 0, annex);
  mailbox(M, -.96, .71, annex);
  sign(M, 0, 0, 2.105, annex + .2, 2.42, .3);
  notice(M, 0, 2.78, .88, front);
  bench(M, 2.86, front + .46, 1.02);
  plant(M, -2.79, front + .55, 1.12);
  plant(M, 2.62, annex + .19, .82);
  flowerBox(M, -7 / 3, front);
  flowerBox(M, 7 / 3, front);
  utilities(M, back, -3.5, 3.5);
  return finish(row, materials);
}

function courtyardRoof(M) {
  // The five source roof rectangles are trimmed at their joins so that no faces
  // overlap. Their transverse cream dividers and the open central court remain.
  const rects = [[0, -2.225, 7.8, 1.85], [-2.175, 2.225, 3.45, 1.85], [2.175, 2.225, 3.45, 1.85],
    [-2.975, 0, 1.85, 2.6], [2.975, 0, 1.85, 2.6]];
  for (const [x, z, w, d] of rects) box(M.roof, x, 3.525, z, w, .13, d);
  const rail = (x, z, w, d) => box(M.wall, x, 3.6, z, w, .28, d);
  for (const s of [-1, 1]) {
    rail(s * 3.9, 0, .1, 6.4);
    rail(0, s * 3.15, 7.8, .1);
    rail(s * 2.05, 0, .1, 2.6);
    rail(s * 2.175, 1.3, 3.45, .1);
    rail(s * 2.175, -1.3, 3.45, .1);
    rail(s * .45, 2.225, .1, 1.75);
    rail(s * 2.05, 2.225, .1, 1.75);
  }
  rail(0, -1.3, .9, .1);
  // No roof or new railing spans across the original entrance gap.
}

function arch(M) {
  box(M.wall, 0, 2.63, 2.225, 1.2, 1.66, 1.55);
  const radius = .6, spring = 1.2, outer = .68, count = 10;
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI, b = (i + 1) / count * Math.PI;
    const p = [radius * Math.cos(a), spring + radius * Math.sin(a)], q = [radius * Math.cos(b), spring + radius * Math.sin(b)];
    const op = [outer * Math.cos(a), spring + outer * Math.sin(a)], oq = [outer * Math.cos(b), spring + outer * Math.sin(b)];
    face(M.wall, [[...p, 3], [p[0], 1.8, 3], [q[0], 1.8, 3], [...q, 3]]);
    face(M.wall, [[...q, 1.45], [q[0], 1.8, 1.45], [p[0], 1.8, 1.45], [...p, 1.45]]);
    face(M.wall, [[...p, 1.45], [...p, 3], [...q, 3], [...q, 1.45]]);
    face(M.trim, [[...p, 3.15], [...op, 3.15], [...oq, 3.15], [...q, 3.15]]);
    face(M.trim, [[...q, 2.97], [...p, 2.97], [...p, 3.15], [...q, 3.15]]);
    face(M.trim, [[...op, 2.97], [...oq, 2.97], [...oq, 3.15], [...op, 3.15]]);
  }
  for (const s of [-1, 1]) box(M.trim, s * .64, .635, 3.06, .08, 1.13, .18);
  box(M.trim, 0, .0825, 2.225, 1.08, .025, 1.55);
  lamp(M, -.81, 1.46, 3);
  lamp(M, .81, 1.46, 3);
  box(M.door, -.87, 1.13, 3.02, .27, .13, .04);
  label(M.labels, [80, 0, 80, 34], -.87, 1.13, 3.044, .25, .1);
}

export async function makeCourtyard(row) {
  const { M, materials } = palette(1);
  // Source courtyard floor, entirely inside the original building outline.
  box(M.court, 0, .03, 0, 7.5, .06, 6);
  block(M, 0, -2.225, 7.5, 1.55);
  for (const s of [-1, 1]) {
    block(M, s * 2.975, 0, 1.55, 2.9);
    block(M, s * 2.175, 2.225, 3.15, 1.55);
  }
  courtyardRoof(M);
  arch(M);
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    for (let i = 0; i < 6; i++) window(M, -7.5 / 2 + (i + 1) * 7.5 / 7, y, -3, .79, .9, 180, -1);
    for (const s of [-1, 1]) {
      for (const z of [-2.225, -.3375, .775, 2.225]) window(M, s * 3.75, y, z, .73, .9, s * 90, floor ? -1 : 0);
      for (const x of [s * 1.65, s * 2.7]) window(M, x, y, 3, .79, .9, 0, floor ? 0 : 1);
      for (const z of [-.55, .6]) window(M, s * 2.2, y, z, .73, .9, -s * 90, -1);
      window(M, s * 1.65, y, 1.45, .79, .9, 180, -1);
    }
    for (const x of [-1.6, -.5357, .5357, 1.6]) window(M, x, y, -1.45, .79, .9, 0, -1);
  }
  box(M.trim, 0, .0825, 0, 1.08, .025, 2.9);
  // The original pair of low courtyard shrubs remain at ground level.
  plant(M, -.6, -.4, 1.1, .06);
  plant(M, .6, -.4, 1.1, .06);
  bench(M, 1.4, .88, .95, .06);
  notice(M, 1, -1.38, 1.36, -1.45);
  sign(M, 1, 0, 2.18, 3, 2.04, .34);
  mailbox(M, .91, .89, 3);
  plant(M, -.98, 3.095, .65);
  plant(M, .98, 3.095, .65);
  utilities(M, -3, -3.75, 3.75);
  return finish(row, materials);
}

export async function makeWorkshop(row) {
  const { M, materials } = palette(2), back = -3.11, front = 1.29, wing = 2.59;
  block(M, -1.35, -.91, 4.4, 4.4);
  flatRoof(M, -1.35, -.91, 4.4, 4.4, 3.46);
  block(M, 2.15, -.06, 2.8, 5.3, 1.81, M.annex, false);
  flatRoof(M, 2.15, -.06, 2.8, 5.3, 1.81);
  box(M.canopy, 2.15, 1.94, -.06, 3.05, .16, 5.55);
  // A 6 mm lift separates the full grass surface from the blue membrane below.
  box(M.grass, 2.15, 2.023, -.06, 2.5, .006, 5);
  // These two long cream strips belong to the original planted terrace.
  for (const x of [1.02, 3.28]) box(M.trim, x, 2.175, -.06, .22, .31, 4.8);
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    for (const x of [-2.45, -1.35, -.25]) {
      window(M, x, y, back, .79, .9, 180, -1);
      window(M, x, y, front, .79, .9, 0, floor ? 0 : 2);
    }
    for (const z of [-2.01, -.91, .19]) {
      window(M, -3.55, y, z, .73, .9, -90, floor ? -1 : 1);
      if (floor) window(M, .85, y, z, .73, .9, 90, 0);
    }
  }
  for (const x of [1.17, 3.13]) window(M, x, .955, wing, .81, 1.15, 0, x < 2 ? 4 : 2);
  porch(M, row, 2, wing);
  sign(M, 2, 2.15, 2.105, wing + .2, 2.48, .3);
  notice(M, 2, -.05, 1.24, front);
  mailbox(M, -.8, 1.33, front);
  bench(M, -2.51, front + .48, 1.15);
  plant(M, -3.18, front + .67, 1.05);
  plant(M, .29, front + .49, .9);
  flowerBox(M, -2.45, front, .65);
  utilities(M, back, -3.55, .85);
  return finish(row, materials);
}
