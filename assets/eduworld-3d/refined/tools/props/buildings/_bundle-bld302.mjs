import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld302-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Measured L05 originals: both A and the B rooftop room have HIPPED roofs.
// The bld202 row-based plan is adapted to these taller galleries, not copied as a shop.
export function form(row) {
  const B = row.short.includes('-b-'), art = row.short.includes('-07-');
  const bw = row.w - .5, bd = row.d - 1.2, cx = 0, cz = -.35;
  return { B, art, bw, bd, cx, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, top: B ? 3.08 : 3.28,
    wx: [-.3 * bw, .3 * bw], ww: .25 * bw + .13,
    room: [-.2 * bw, cz - .15 * bd, .55 * bw, .6 * bd],
    approach: row.entrance.z, limit: row.d / 2 };
}

function face(material, vertices, repeat = 1.6) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]), v = vertices[2].map((n, i) => n - vertices[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / len)),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[2] + p[1]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p);
  return p;
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, angle, fn) {
  const first = allParts().length;
  fn();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function hipRoof(M, x, z, w, d, eave, height) {
  const hw = w / 2, hd = d / 2;
  const fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd];
  const bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - hw / 2, height, z], rr = [x + hw / 2, height, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, eave, z + s * hd, w, .12, .1);
    box(M.slate, x + s * hw, eave, z, .1, .12, d);
  }
  box(M.slate, x, height - .018, z, w / 2, .036, .065);
}

function print(M, x, y, w, h, index) {
  box(M.wood, x, y, .104, w, h, .028);
  box(M.cream, x, y, .122, w - .055, h - .055, .012);
  atlas(M.artwork, [index % 2 * 128, Math.floor(index / 2) * 128, 128, 128], x, y, .132, w - .115, h - .115);
}

function display(M, f, w, alternate) {
  const iw = w - .2;
  for (const s of [-1, 1]) print(M, s * iw * .25, .375, iw * .37, .65, f.art ? 2 + (s > 0 ? 1 : 0) : (s > 0 ? 1 : 0));
  box(M.wood, 0, -.58, .105, iw, .035, .085);
  if (f.art) {
    for (const s of [-1, 1]) {
      box(M.stone, s * iw * .25, -.46, .105, .28, .21, .045);
      cylinder(s > 0 ? M.lilac : M.clay, s * iw * .25, -.21, .107, .085, .27, { seg: 8, res: 8 });
      cylinder(M.brass, s * iw * .25, -.065, .107, .06, .035, { seg: 8, res: 8 });
    }
  } else {
    for (const s of [-1, 1]) {
      const x = s * iw * .25;
      box(M.dark, x, -.4, .105, .3, .22, .035);
      box(M.brass, x - .065, -.255, .105, .1, .065, .035);
      cylinder(M.steel, x, -.4, .133, .078, .017, { axis: 'z', seg: 10, res: 8 });
      cylinder(M.dark, x, -.4, .145, .047, .012, { axis: 'z', seg: 10, res: 8 });
    }
  }
  if (alternate) {
    for (let i = 0; i < 3; i++) box([M.mint, M.clay, M.butter][i], iw * .05 + i * .11, -.53, .147, .08, .065, .025);
  }
}

function window(M, x, y, z, w, h, facing, exhibit) {
  const angle = facing === '-z' ? 180 : facing === '+x' ? 90 : facing === '-x' ? -90 : 0;
  local(x, y, z, angle, () => {
    // Retain the source's opaque, flat jade glass and 6.5/3.5 cm frame sections.
    box(M.glass, 0, 0, .089, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .05, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .05, w - .13, .065, .075);
    }
    if (exhibit) exhibit(w);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), 0, .114, .09, h - .14, .016);
      box(M.pot, w * .17, -h / 2 + .13, .117, .14, .15, .024);
      box(M.leaf, w * .17, -h / 2 + .26, .124, .14, .15, .018);
    }
    box(M.trim, 0, 0, .153, .035, h - .13, .024);
    if (h > 1) box(M.trim, 0, -.0475, .153, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .11, w + .09, .07, .19);
  });
}

function plant(M, x, z, s = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * s, z, .14 * s, .24 * s, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .235 * s, z, .151 * s, .035 * s, { seg: 8, res: 8 });
  cylinder(M.dark, x, floor + .254 * s, z, .125 * s, .006 * s, { seg: 8, res: 8 });
  box(M.wood, x, floor + .35 * s, z, .025, .22 * s, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, y = floor + (.4 + i % 2 * .1) * s;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .06 * s, y, z + Math.sin(a) * .06 * s,
      .2 * s, .17 * s, .14 * s, .05 * s, soft);
    transform(p, { rotY: i * 53, about: [x, y, z] });
  }
}

function sculpture(M, f) {
  // Preserve the source's gold cone on the left plinth; ground the original raised pedestal.
  const x = -.35 * f.bw, z = f.front + .64, r = .19, count = 10;
  box(M.stone, x, .215, z, .6, .43, .6);
  box(M.trim, x, .419, z, .59, .022, .59);
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count, b = (i + 1) * Math.PI * 2 / count;
    face(M.brass, [[x + r * Math.cos(a), .43, z + r * Math.sin(a)], [x, 1.08, z], [x + r * Math.cos(b), .43, z + r * Math.sin(b)]]);
  }
  box(M.door, x, .24, z + .305, .26, .095, .01);
}

function entrance(M, f, row) {
  const { x, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('L05 galleries require the original +z entrance');
  // Catalog interaction points are 0.20 m beyond the model AABB. Align a short
  // vestibule with that approach and finish its door/steps inside the exact bounds.
  const doorZ = f.limit - .19, depth = doorZ - f.front, bottom = .18, top = 1.95;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .49, (bottom + top) / 2, f.front + depth / 2, .08, top - bottom, depth);
    box(M.door, x + s * .443, 1.005, f.front + depth / 2, .018, 1.65, depth);
    box(M.trim, x + s * .49, (bottom + top) / 2, doorZ, .08, top - bottom, .08);
  }
  box(M.trim, x, 1.91, f.front + depth / 2, 1.06, .08, depth + .08);
  box(M.entryLeaf, x, 1.005, doorZ - .03, .9, 1.65, .06);
  for (const dx of [-.27, 0, .27]) box(M.brass, x + dx, 1.005, doorZ + .01, .018, 1.45, .012);
  for (const s of [-1, 1]) box(M.glass, x + s * .14, 1.41, doorZ + .009, .17, .48, .018);
  box(M.brass, x + .27, 1.02, doorZ + .055, .03, .23, .026);
  for (const y of [.92, 1.12]) box(M.brass, x + .27, y, doorZ + .034, .03, .02, .06);
  box(M.stone, x, .045, f.limit - .215, 1.09, .09, .43);
  box(M.trim, x, .13, f.limit - .285, .99, .08, .29);
  box(M.dark, x, .176, f.limit - .25, .68, .012, .17);
  box(M.door, x - .035, .7, doorZ + .012, .52, .11, .024);
  atlas(M.labels, [0, 64, 256, 34], x - .035, .7, doorZ + .029, .49, .078);
  const address = (f.art ? 2 : 0) + (f.B ? 1 : 0);
  box(M.door, x - .73, 1.76, f.front + .025, .34, .145, .05);
  atlas(M.labels, [address % 2 * 128, Math.floor(address / 2) * 32, 128, 32], x - .73, 1.76, f.front + .055, .31, .11);
  box(M.dark, x + .72, 1.84, f.front + .075, .16, .22, .15);
  box(M.lamp, x + .72, 1.84, f.front + .16, .11, .14, .02);
  box(M.dark, x + .72, 1.965, f.front + .1, .21, .03, .21);
}

function canopyAndSign(M, f) {
  // Original olive slab is one metre deep and 55% of the wall width, without posts.
  const w = .55 * f.bw;
  box(M.canopy, 0, 2.215, f.front + .45, w, .13, 1);
  // Round one: a restrained striped valance hangs from the original solid slab.
  // Both layers remain inside the measured front edge and are 3 mm apart.
  box(M.canopy, 0, 2.115, f.limit - .016, w, .07, .024);
  const stripes = Math.floor(w / .3);
  for (let i = 0; i < stripes; i += 2) {
    box(M.trim, -w / 2 + (i + .5) * w / stripes, 2.115, f.limit - .002,
      w / stripes * .55, .065, .002);
  }
  for (const s of [-1, 1]) {
    box(M.dark, s * w * .4, 2.095, f.front + .35, .035, .045, .7);
    box(M.dark, s * w * .4, 1.98, f.front + .035, .035, .27, .07);
  }
  const index = (f.art ? 2 : 0) + (f.B ? 1 : 0);
  for (const x of [-.6, .6]) box(M.dark, x, 2.795, f.front + .07, .04, .46, .14);
  roundedBox(M.door, 0, 2.795, f.front + .13, 1.8, .75, .09, .018, soft);
  atlas(M.signs, [index % 2 * 256, Math.floor(index / 2) * 128, 256, 128], 0, 2.795, f.front + .18, 1.72, .67, '+z', 512, 256);
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .42, .19, z, .055, .38, .3);
    box(M.dark, x + s * .42, .53, z - .13, .04, .43, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .11 + i * .11, 1.16, .05, .09);
  for (let i = 0; i < 2; i++) box(M.wood, x, .6 + i * .1, z - .13, 1.16, .075, .035);
}

function exhibitionBoard(M, f) {
  const x = .155 * f.bw, z = f.front + .62, angle = 13, a = angle * Math.PI / 180;
  const y = .36 * Math.cos(a) + .0175 * Math.sin(a);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .085, .46, .72, .035);
    transform(p, { rotX: -s * angle, about: [x, y, z + s * .085] });
  }
  box(M.brass, x, .13, z, .39, .025, .28);
  const label = atlas(M.labels, [f.art ? 128 : 0, 166, 128, 90], x, y + .04, z + .109, .39, .47);
  transform(label, { rotX: -angle, about: [x, y, z + .085] });
}

function rearDoor(M, f) {
  const x = -.27 * f.bw, z = f.back;
  box(M.door, x, 1.005, z - .105, .72, 1.65, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .4, 1.045, z - .05, .08, 1.73, .1);
  box(M.trim, x, 1.87, z - .05, .88, .08, .1);
  for (const dx of [-.22, 0, .22]) box(M.brass, x + dx, 1.005, z - .145, .018, 1.4, .018);
  box(M.brass, x - .22, .99, z - .175, .03, .18, .035);
  box(M.stone, x, .045, z - .11, .97, .09, .22);
  box(M.trim, x, .13, z - .08, .85, .08, .16);
  box(M.door, x, 2.07, z - .025, .76, .18, .05);
  atlas(M.labels, [0, 98, 256, 34], x, 2.07, z - .055, .7, .13, '-z');
  box(M.dark, x + .65, 1.85, z - .065, .16, .22, .13);
  box(M.lamp, x + .65, 1.85, z - .139, .105, .14, .018);
}

function utilities(M, f) {
  const x = .12 * f.bw, z = f.back, y = 1.98;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .29, y - .27, z - .1, .035, .035, .2);
    box(M.dark, x + s * .29, y - .18, z - .025, .035, .2, .05);
  }
  roundedBox(M.trim, x, y, z - .1, .8, .48, .18, .025, soft);
  cylinder(M.dark, x - .15, y, z - .203, .156, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, z - .218, .057, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, z - .223, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, z - .201, .17, .015, .012);
  box(M.trim, x + .46, y - .28, z - .03, .04, .54, .06);
  box(M.pipe, 0, f.top - .065, z - .16, f.bw + .28, .07, .09);
  for (const s of [-1, 1]) {
    const px = s * (f.bw / 2 - .13);
    cylinder(M.pipe, px, (f.top + .12) / 2, z - .08, .033, f.top - .12, { seg: 8, res: 8 });
    for (let yy = .4; yy < f.top; yy += 1.05) box(M.dark, px, yy, z - .04, .09, .035, .08);
    box(M.pipe, px, .115, z - .12, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .47 - i * .39;
    roundedBox(i ? M.leaf : M.door, bx, .23, z - .115, .29, .46, .19, .018, soft);
    box(M.dark, bx, .475, z - .115, .32, .04, .21);
    atlas(M.labels, [i * 128, 132, 128, 34], bx, .29, z - .218, .21, .08, '-z');
  }
}

function sideFlowerBox(M, f) {
  const z = f.cz - .95, y = 1.53;
  // The brackets meet the wall and planter; all projection stays inside the
  // original 25 cm eave allowance rather than increasing the catalog width.
  for (const s of [-1, 1]) {
    box(M.dark, f.right + .1, y - .075, z + s * .2, .2, .035, .035);
    box(M.dark, f.right + .018, y, z + s * .2, .036, .18, .035);
  }
  box(f.B ? M.door : M.pot, f.right + .14, y + .015, z, .18, .15, .6);
  box(M.dark, f.right + .14, y + .097, z, .14, .012, .55);
  for (let i = -1; i <= 1; i++) {
    const zz = z + i * .18;
    box(M.leaf, f.right + .14, y + .17, zz, .018, .15, .018);
    const leaf = box(M.leafLight, f.right + .14, y + .16, zz, .11, .045, .12);
    transform(leaf, { rotX: i * 20, about: [f.right + .14, y + .16, zz] });
    roundedBox(f.B ? M.lilac : M.butter, f.right + .14, y + .255, zz, .075, .06, .085, .018, soft);
  }
}

function rooftop(M, f, row) {
  if (f.B) {
    box(M.slate, 0, 3.145, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.wall, s * (f.bw / 2 + .2), 3.22, f.cz, .1, .28, f.bd + .4);
      box(M.wall, 0, 3.22, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
    }
    const [x, z, w, d] = f.room;
    box(M.stone, x, 3.14, z, w + .15, .16, d + .15);
    box(M.wall, x, 3.845, z, w, 1.25, d, { res: .75 });
    hipRoof(M, x, z, w + .4, d + .4, 4.47, row.h);
    window(M, x, 3.84, z + d / 2, 1.05, .68, '+z');
    const tx = f.bw * .28, tz = f.cz - .43;
    for (const s of [-1, 1]) box(M.dark, tx + s * .17, 3.265, tz, .055, .11, .4);
    cylinder(M.steel, tx, 3.63, tz, .28, .62, { seg: 10, res: 8 });
    for (const yy of [3.36, 3.88]) cylinder(M.pipe, tx, yy, tz, .292, .028, { seg: 10, res: 8 });
    cylinder(M.steel, tx, 3.97, tz, .3, .06, { seg: 10, res: 8 });
    box(M.pipe, tx + .32, 3.43, tz, .11, .04, .04);
    box(M.pipe, tx + .36, 3.31, tz, .04, .26, .04);
  } else {
    hipRoof(M, 0, f.cz, f.bw + .4, f.bd + .4, 3.28, row.h);
    const vz = f.cz - .85, vy = 3.28 + (row.h - 3.28) * (1 - .85 / ((f.bd + .4) / 2));
    cylinder(M.steel, f.bw * .22, vy + .055, vz, .075, .19, { seg: 8, res: 8 });
    cylinder(M.slate, f.bw * .22, vy + .17, vz, .13, .04, { seg: 8, res: 8 });
  }
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('cream', rgba(P.cream));
  add('stone', [.5776, .521, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('roof', [.1221, .1779, .2016, 1]); // flat slate like the original, no shingle speckle
  add('glass', [.3467, .624, .5583, 1]);
  const door = f.art ? (f.B ? [.105, .14, .235, 1] : [.25, .125, .08, 1]) : (f.B ? [.25, .09, .135, 1] : [.1384, .2623, .227, 1]);
  add('door', door); add('entryLeaf', door); materials[M.entryLeaf].name = 'Entrance door leaf';
  add('canopy', [.2831, .3663, .1812, 1]); add('brass', [.6584, .4397, .147, 1]);
  add('wood', [1, 1, 1, 1], { texture: 4 });
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  add('curtain', rgba(f.B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  for (const c of ['mint', 'lilac', 'clay', 'butter']) add(c, rgba(P[c], .85));
  add('signs', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('artwork', [1, 1, 1, 1], { texture: 2 });

  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  // Broad, flat plaster uses a sparse grid: corner AO must not tint a whole wall.
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: .75 });
  rooftop(M, f, row);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.44, f.front, f.ww, 1.78, '+z', w => display(M, f, w, i === 1));
  entrance(M, f, row); canopyAndSign(M, f); sculpture(M, f);
  bench(M, f.wx[1] + .07, f.front + .48); exhibitionBoard(M, f);
  plant(M, f.right - .27, f.front + .58, .93);
  plant(M, f.left + .27, f.front + .43, .78);
  rearDoor(M, f); utilities(M, f);
  window(M, f.bw * .34, 1.94, f.back, .95, .83, '-z');
  for (const z of [f.cz - .95, f.cz + .8]) window(M, f.right, 2.16, z, .98, .68, '+x');
  sideFlowerBox(M, f);
  // A compact, wall-mounted exhibition case gives the previously blank side a purpose.
  box(M.door, f.right + .025, 1.28, f.cz + .8, .05, .76, .62);
  atlas(M.labels, [f.art ? 128 : 0, 166, 128, 90], f.right + .055, 1.28, f.cz + .8, .54, .65, '+x');
  // First original/refined render: the default .55 bake greys the nested cream
  // facade and jade glazing. Preserve their source colours with the reviewed .15 bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
