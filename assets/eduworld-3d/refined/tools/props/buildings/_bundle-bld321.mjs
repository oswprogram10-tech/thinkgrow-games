import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld321-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

// The reviewed bld202 form(row, B) method, with dimensions measured on T16.
// The canopy, rather than a ground plate, establishes the front depth bound.
function form(row) {
  const B = row.h > 4, bw = row.w - .5, bd = row.d - 1.25, cx = 0, cz = -.375;
  return { B, bw, bd, cx, cz, left: -bw / 2, right: bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: B ? 4.48 : 2.98,
    floors: B ? 3 : 2, fh: (B ? 4.3 : 2.8) / (B ? 3 : 2),
    wx: [-.28 * bw, .28 * bw], sideZ: [cz - .27 * bd, cz + .27 * bd],
    roofUnit: { x: .3 * bw, z: cz - .2 * bd } };
}

function face(material, vertices) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((n, i) => n - vertices[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(a => a / length)),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...normal);
      normals.push(...normal.map(a => a / len)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, f, row) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, y = f.top, z = f.cz;
  const fl = [-hw, y, z + hd], fr = [hw, y, z + hd];
  const bl = [-hw, y, z - hd], br = [hw, y, z - hd];
  const rl = [-hw / 2, row.h, z], rr = [hw / 2, row.h, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, 0, y, z + s * hd, hw * 2, .12, .1);
    box(M.slate, s * hw, y, z, .1, .12, hd * 2);
  }
  // A short vent seats into the rear slope and stays below the original ridge.
  const vz = z - .67, vy = y + (row.h - y) * (1 - .67 / hd);
  cylinder(M.steel, f.bw * .22, vy + .035, vz, .065, .2, { seg: 8, res: 8 });
  cylinder(M.slate, f.bw * .22, vy + .145, vz, .105, .035, { seg: 8, res: 8 });
}

function flatRoof(M, f, row) {
  box(M.slate, 0, 4.545, f.cz, f.bw + .4, .13, f.bd + .4);
  // Preserve the original ten-centimetre cream parapet and dark slate field.
  for (const s of [-1, 1]) {
    box(M.wall, s * (f.bw / 2 + .2), 4.62, f.cz, .1, .28, f.bd + .4);
    box(M.wall, 0, 4.62, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const { x, z } = f.roofUnit;
  for (const s of [-1, 1]) box(M.dark, x + s * .31, 4.655, z, .07, .09, .43);
  // This is a low wide original HVAC box, not a chimney or rooftop room.
  box(M.trim, x, 4.935, z, .9, .47, .585);
  box(M.trim, x, row.h - .015, z, .9, .03, .585);
  for (let i = 0; i < 4; i++) box(M.slate, x, 4.795 + i * .107, z + .3, .72, .04, .03);
  cylinder(M.dark, x - .456, 4.95, z, .15, .012, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.steel, x - .47, 4.95, z, .05, .016, { axis: 'x', seg: 8, res: 8 });
  for (let i = -1; i <= 1; i++) box(M.steel, x - .474, 4.95 + i * .075, z, .012, .012, .26);
}

function officeScene(M, w, h, training, alternate) {
  // Small silhouettes sit inside the framed recess, against the original opaque pane.
  // The glass itself is a single clean, flat jade material, with no reflection texture.
  box(M.wood, 0, -h * .26, .101, w * .73, .027, .012);
  box(M.dark, alternate ? -.08 : .08, -h * .25 + .047, .103, .025, .085, .009);
  box(M.dark, alternate ? -.08 : .08, -h * .25 + .145, .103, w * .34, .15, .01);
  box(M.sky, alternate ? -.08 : .08, -h * .25 + .155, .11, w * .27, .1, .006);
  if (training) {
    box(M.cream, w * .27, h * .18, .101, w * .24, h * .32, .008);
    for (let i = 0; i < 3; i++) box(i === 1 ? M.brass : M.door, w * .27, h * .1 + i * .06, .109, w * .15, .015, .006);
  } else {
    for (let i = 0; i < 3; i++) {
      box([M.door, M.lilac, M.clay][i], -w * .27 + i * .05, -h * .25 + .083, .102, .035, .14, .009);
      box(M.cream, -w * .27 + i * .05, -h * .25 + .108, .111, .021, .012, .005);
    }
  }
}

function window(M, x, y, z, w, h, angle = 0, scene = -1, training = false) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    // Retain the original 65 mm borders and 35 mm bars, as separate rails.
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    if (scene >= 0) officeScene(M, w - .13, h - .13, training, scene % 2);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .1), .015, .1, .045, h - .17, .008);
      box(M.pot, w * .23, -h / 2 + .12, .1, .09, .095, .008);
      foliage(M.leaf, w * .23, -h / 2 + .21, .105, .07, .085, .007);
    }
    box(M.trim, 0, 0, .103, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .103, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function canopyAndSign(M, f, training) {
  const width = f.bw * .6, z = f.front + .5;
  box(M.canopy, 0, 2.165, z, width, .13, 1);
  // A narrow cloth valance is attached below the solid original olive slab.
  // Its stripes stand 8 mm clear of the cloth face, inside the catalog bounds.
  box(M.canopy, 0, 2.07, f.front + .976, width, .06, .028);
  const stripes = Math.floor(width / .4);
  for (let i = 0; i < stripes; i += 2) {
    box(M.trim, -width / 2 + (i + .5) * width / stripes, 2.07, f.front + .994,
      width / stripes * .34, .052, .008);
  }
  for (const s of [-1, 1]) {
    box(M.dark, s * width * .35, 2.045, f.front + .12, .045, .14, .24);
    const bracket = box(M.dark, s * width * .35, 2.035, f.front + .21, .035, .035, .35);
    transform(bracket, { rotX: -25, about: [s * width * .35, 2.035, f.front + .21] });
    box(M.dark, s * .63, 2.44, f.front + .04, .045, .2, .08);
  }
  roundedBox(M.door, 0, 2.225, f.front + .1, 1.8, .75, .09, .012, soft);
  label(M.sign, [0, training ? 128 : 0, 512, 128], 0, 2.435, f.front + .151, 1.7, .29, '+z', 512, 256);
}

function entrance(M, f, row, training) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.front - .14) > 1e-6) throw Error('Unexpected T16 entrance');
  // The front face of the door leaf is precisely on the catalog entrance plane.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, .9, (f.front + z - .025) / 2, .07, 1.44, z - .025 - f.front);
    box(M.trim, x + s * .405, .94, z - .04, .07, 1.52, .08);
  }
  box(M.trim, x, 1.665, z - .04, .88, .07, .08);
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const s of [-1, 0, 1]) box(M.post, x + s * .216, .88, z + .009, .018, 1.2, .012);
  box(M.brass, x + .24, .92, z + .04, .025, .19, .025);
  for (const y of [.84, 1]) box(M.brass, x + .24, y, z + .02, .025, .02, .06);
  box(M.stone, x, .04, z + .09, .9, .08, .42);
  box(M.stone, x, .11, z + .015, .79, .06, .27);
  box(M.dark, x, .146, z + .01, .62, .012, .16);
  label(M.labels, [0, 64, 256, 32], x, 1.36, z + .019, .53, .075);
  const lx = x + .55;
  box(M.dark, lx, 1.7, f.front + .055, .135, .2, .11);
  box(M.lamp, lx, 1.7, f.front + .119, .09, .13, .018);
  box(M.dark, lx, 1.82, f.front + .07, .18, .035, .15);
  box(M.door, x - .57, 1.72, f.front + .02, .31, .14, .04);
  label(M.labels, [f.B ? 128 : 0, training ? 32 : 0, 128, 32], x - .57, 1.72, f.front + .046, .29, .115);
  box(M.wood, x - .62, 1.34, f.front + .022, .35, .5, .044);
  label(M.labels, [training ? 128 : 0, 128, 128, 96], x - .62, 1.34, f.front + .051, .31, .45);
}

function rearDoor(M, f) {
  local(-.12, 0, f.back, 180, () => {
    // A separate leaf and jambs, with two genuine steps inside the roof overhang.
    box(M.door, 0, .87, .05, .64, 1.46, .06);
    for (const s of [-1, 1]) box(M.trim, s * .35, .91, .04, .06, 1.54, .08);
    box(M.trim, 0, 1.64, .04, .76, .08, .08);
    for (const s of [-1, 0, 1]) box(M.post, s * .19, .85, .086, .016, 1.24, .012);
    box(M.brass, .23, .9, .115, .023, .16, .025);
    for (const y of [.835, .965]) box(M.brass, .23, y, .095, .023, .018, .06);
    box(M.stone, 0, .04, .12, .86, .08, .24);
    box(M.trim, 0, .11, .07, .76, .06, .14);
    label(M.labels, [0, 96, 256, 32], 0, 1.41, .098, .52, .085);
    box(M.dark, -.53, 1.64, .045, .13, .2, .09);
    box(M.lamp, -.53, 1.64, .098, .09, .13, .016);
  });
}

function bench(M, x, z, w = .94) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * w * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, w, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .1, z - .115, w, .075, .035);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .24 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .26 * scale, z, .12 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .38 * scale, z, .025, .24 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .065 * scale, (.41 + i % 2 * .11) * scale,
      z + Math.sin(a) * .065 * scale, .13 * scale, .14 * scale, .1 * scale);
  }
}

function utilities(M, f, training) {
  const x = f.bw * .08, y = f.B ? 2.68 : 2.12, back = f.back;
  // The fan, shell, brackets and cover all fit under the existing 25 cm overhang.
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .26, y - .245, back - .1, .035, .035, .2);
    box(M.dark, x + s * .26, y - .17, back - .02, .035, .17, .04);
  }
  roundedBox(M.trim, x, y, back - .105, .76, .45, .18, .022, soft);
  cylinder(M.dark, x - .14, y, back - .205, .15, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .14, y, back - .221, .055, .014, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .14, y + i * .048, back - .222, .25, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .203, .15, .015, .012);
  box(M.trim, x + .4, y - .3, back - .026, .045, .48, .052);
  for (const sx of [-1, 1]) {
    const px = sx * (f.bw / 2 - .12), top = f.top - .03;
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .032, top - .12, { seg: 8, res: 8 });
    box(M.pipe, px, top - .035, back - .12, .064, .064, .17);
    for (let yy = .4; yy < top; yy += 1.15) box(M.dark, px, yy, back - .04, .08, .035, .08);
    box(M.pipe, px, .12, back - .11, .064, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .43 - i * .37, bz = back - .12;
    box(i ? M.leafLight : M.door, bx, .23, bz, .28, .46, .19);
    box(M.dark, bx, .475, bz, .3, .035, .21);
    label(M.labels, [i * 128, 224, 128, 32], bx, .29, bz - .103, .21, .065, '-z');
  }
  if (training) {
    // The original small rear service block now has a cover and visible fixings.
    box(M.stone, -.34 * f.bw, .16, back - .085, .16, .32, .17);
    box(M.post, -.34 * f.bw, .2, back - .176, .12, .19, .012);
    box(M.dark, -.34 * f.bw, .25, back - .187, .075, .012, .01);
  }
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  for (const [axis, lo, hi] of [[0, -row.w / 2, row.w / 2], [1, 0, row.h], [2, -row.d / 2, row.d / 2]]) {
    if (Math.abs(min[axis] - lo) > 1e-6 || Math.abs(max[axis] - hi) > 1e-6) {
      throw Error(`T16 exact bound ${axis}: ${min[axis]} .. ${max[axis]}, expected ${lo} .. ${hi}`);
    }
  }
}

export default async function make(row) {
  const f = form(row), training = false // tunnel management office: the office scene and sign row 0;
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [.94731, .87137, .70838, 1]); add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]); add('skirt', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('door', f.B ? (training ? [.10, .17, .28, 1] : [.08, .19, .27, 1]) : (training ? [.10, .25, .24, 1] : [.13843, .26225, .22697, 1]));
  add('canopy', f.B ? [.26, .355, .16, 1] : [.28315, .36625, .18116, 1]);
  add('post', [.61721, .40198, .16513, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 }); add('cream', rgba(P.cream));
  add('dark', rgba(P.charcoal, .38)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('curtain', rgba(f.B ? P.lilac : P.butter)); add('lamp', rgba(P.butter));
  add('pot', rgba(f.B ? P.clay : P.peach, .72)); add('soil', rgba(WOODS.walnut.base, .27));
  add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  add('lilac', rgba(P.lilac, .8)); add('sky', rgba(P.sky, .75)); add('clay', rgba(P.clay, .8));

  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  // A quiet masonry skirt; the large original cream wall planes stay untextured.
  box(M.skirt, 0, .265, f.cz, f.bw + .012, .17, f.bd + .012, { uv: 1.6 });
  if (f.B) flatRoof(M, f, row); else hipRoof(M, f, row);
  for (let floor = 0; floor < f.floors; floor++) {
    const y = .795 + floor * f.fh + f.fh * .25, sy = .18 + floor * f.fh + .965;
    f.wx.forEach((x, i) => window(M, x, y, f.front, .77, f.fh * .5 + .13, 0, floor === 0 ? i : -1, training));
    for (const z of f.sideZ) {
      window(M, f.right, sy, z, .73, .83, 90);
      window(M, f.left, sy, z, .73, .83, -90);
    }
  }
  for (const x of [-f.bw * .25, f.bw * .25]) window(M, x, 1.22, f.back, .73, .78, 180);
  canopyAndSign(M, f, training); entrance(M, f, row, training);
  rearDoor(M, f); utilities(M, f, training);
  bench(M, f.wx[1], f.front + .43, f.B ? 1.03 : .94);
  plant(M, f.left + .25, f.front + .36, f.B ? 1.02 : .88);
  plant(M, f.right - .25, f.front + .4, training ? .83 : .72);
  exactBounds(row);
  // The first comparison showed .55 AO darkening entire cream walls and hips.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
