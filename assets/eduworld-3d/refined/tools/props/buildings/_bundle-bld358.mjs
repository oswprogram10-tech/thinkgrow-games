import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, furnishingColors } from './_bundle-bld358-art.mjs';

const soft = { seg: 1, res: 8 };
const rgb = (color, scale = 1) => [...color.map(v => v / 255 * scale), 1];

// Derived from bld202's row-based plan, with the L01 originals' measured setbacks and roof heights.
function form(row, B) {
  const cx = 0, cz = -.35, bw = row.w - .5, bd = row.d - 1.2;
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, eave: B ? 3.08 : 3.28,
    wx: [-.3 * bw, .3 * bw], ww: .25 * bw + .13,
    room: { x: -.2 * bw, z: cz - .15 * bd, w: .55 * bw, d: .6 * bd } };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...cross), normal = cross.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(v => [v[0], v[2] + v[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } });
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(M, x, z, w, d, eave, ridge) {
  const hw = w / 2, hd = d / 2;
  const fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd];
  const bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - hw / 2, ridge, z], rr = [x + hw / 2, ridge, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    // Butt joints retain the original 10 x 12 cm edge without duplicate coplanar corner faces.
    box(M.roof, x, eave, z + s * hd, w + .1, .12, .1);
    box(M.roof, x + s * hw, eave, z, .1, .12, d - .1);
  }
  box(M.roof, x, ridge - .015, z, hw, .03, .045);
}

function foliage(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let i = 0; i <= seg; i++) {
      const b = i / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const norm = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...norm);
      normals.push(...norm.map(v => v / len)); uvs.push(i / seg, r / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let i = 0; i < seg; i++) {
    indices.push(0, i + 1, i + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + i; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + i; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function display(M, width, digital, alternate, B) {
  const colors = B ? [M.lilac, M.sky, M.clay, M.butter, M.mint] : [M.clay, M.mint, M.sky, M.butter, M.lilac];
  if (!digital) {
    for (const y of [-.52, -.08]) box(M.wood, 0, y, .125, width, .035, .03);
    for (let shelf = 0; shelf < 2; shelf++) for (let i = 0; i < 5; i++) {
      const x = (i - 2) * width * .17, h = .22 + ((i + shelf) % 3) * .045, y = -.5 + shelf * .44 + h / 2;
      box(colors[(i + shelf + (alternate ? 2 : 0)) % 5], x, y, .124, width * .115, h, .018);
      box(M.paper, x, y + h * .18, .138, width * .077, .018, .008);
    }
  } else {
    box(M.wood, 0, -.38, .125, width, .045, .035);
    for (const s of [-1, 1]) {
      const x = s * width * .25;
      box(M.dark, x, -.17, .123, width * .35, .31, .018);
      box(alternate ? M.lilac : M.mint, x, -.155, .138, width * .29, .23, .008);
      box(M.paper, x - width * .04, -.14, .146, width * .11, .012, .006);
      box(M.dark, x, -.34, .124, .045, .055, .02);
    }
    box(M.wood, 0, .2, .125, width, .035, .03);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * width * .22;
      box(colors[(i + (alternate ? 1 : 0)) % 5], x, .32, .123, width * .15, .2, .018);
      box(M.paper, x, .35, .137, width * .1, .017, .008);
    }
  }
}

function window(M, x, y, z, w, h, angle = 0, scene) {
  local(x, y, z, angle, () => {
    // The original flat opaque jade glazing and 65/35 mm frame sections are retained.
    box(M.glass, 0, 0, .092, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .09, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .09, w - .13, .065, .075);
    }
    if (scene) scene(w - .23);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .01, .12, .07, h - .17, .012);
      box(M.pot, w * .21, -h / 2 + .14, .125, .13, .14, .018);
      foliage(M.leaf, w * .21, -h / 2 + .27, .127, .09, .11, .009);
    }
    box(M.trim, 0, 0, .16, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .16, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .105, w + .09, .07, .19);
  });
}

function rooftop(M, f, row) {
  if (!f.B) {
    hipRoof(M, f.cx, f.cz, f.bw + .4, f.bd + .4, f.eave, row.h);
    const z = f.cz - .95, roofY = f.eave + (row.h - f.eave) * (1 - .95 / ((f.bd + .4) / 2));
    cylinder(M.steel, f.bw * .24, roofY + .075, z, .075, .23, { seg: 8, res: 8 });
    cylinder(M.roof, f.bw * .24, roofY + .205, z, .13, .04, { seg: 8, res: 8 });
    return;
  }
  box(M.roof, f.cx, 3.145, f.cz, f.bw + .4, .13, f.bd + .4);
  // B has a one-storey podium and a full 1.25 m rooftop room under a HIP roof.
  for (const s of [-1, 1]) {
    box(M.parapet, f.cx + s * (f.bw / 2 + .2), 3.22, f.cz, .1, .28, f.bd + .3);
    box(M.parapet, f.cx, 3.22, f.cz + s * (f.bd / 2 + .2), f.bw + .5, .28, .1);
  }
  const r = f.room;
  box(M.stone, r.x, 3.14, r.z, r.w + .15, .16, r.d + .15);
  box(M.wall, r.x, 3.845, r.z, r.w, 1.25, r.d);
  hipRoof(M, r.x, r.z, r.w + .4, r.d + .4, 4.47, row.h);
  window(M, r.x, 3.91, r.z + r.d / 2, r.w * .46, .63, 0);
  const rz = r.z + r.d / 2;
  for (const s of [-1, 1]) {
    box(M.dark, r.x + s * .3, 3.42, rz + .095, .035, .035, .19);
    box(M.dark, r.x + s * .3, 3.46, rz + .018, .035, .12, .036);
  }
  box(M.pot, r.x, 3.49, rz + .105, .88, .14, .2);
  box(M.soil, r.x, 3.564, rz + .105, .82, .008, .15);
  for (let i = -1; i <= 1; i++) {
    foliage(M.leaf, r.x + i * .24, 3.62, rz + .105, .105, .085, .072);
    cylinder(M.flower, r.x + i * .24, 3.71, rz + .105, .044, .036, { seg: 6, res: 8 });
  }
  local(r.x + r.w / 2, 3.22, r.z + .33, 90, () => {
    box(M.door, 0, .535, .035, .51, 1.07, .07);
    for (const s of [-1, 1]) box(M.trim, s * .29, .57, .047, .06, 1.14, .094);
    box(M.trim, 0, 1.11, .047, .64, .06, .094);
    box(M.brass, .17, .53, .084, .022, .12, .028);
    box(M.stone, 0, .025, .1, .65, .05, .2);
  });
  const tx = f.right - .64, tz = f.cz - .32;
  for (const s of [-1, 1]) box(M.dark, tx + s * .17, 3.27, tz, .045, .12, .38);
  cylinder(M.steel, tx, 3.57, tz, .24, .48, { seg: 10, res: 8 });
  for (const y of [3.36, 3.77]) cylinder(M.pipe, tx, y, tz, .251, .026, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 3.84, tz, .26, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .28, 3.44, tz, .1, .04, .04);
  box(M.pipe, tx + .32, 3.33, tz, .04, .24, .04);
}

function canopyAndSign(M, f, kind) {
  const w = .55 * f.bw, z = f.front + .45, y = 2.215;
  // Original continuous olive slab: full original width, 1 m depth, 13 cm thickness.
  box(M.canopy, f.cx, y, z, w, .13, 1);
  for (const s of [-1, 1]) {
    box(M.brass, s * w * .36, 2.065, f.front + .17, .035, .17, .34);
    box(M.brass, s * w * .36, 2.045, f.front + .022, .035, .22, .044);
  }
  box(M.canopy, 0, 2.12, f.front + .93, w, .06, .026);
  for (let i = 0; i < 11; i++) box(M.trim, -w / 2 + (i + .5) * w / 11, 2.12, f.front + .945, .06, .055, .008);
  for (const s of [-1, 1]) box(M.brass, s * .61, 2.795, f.front + .045, .065, .43, .09);
  roundedBox(M.door, 0, 2.795, f.front + .13, 1.8, .75, .09, .02, soft);
  label(M.sign, [kind * 256, f.B ? 128 : 0, 256, 128], 0, 2.795, f.front + .181, 1.72, .67, '+z', 512, 256);
}

function entrance(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - row.d / 2 - .2) > 1e-6) throw Error('Unexpected L01 entrance');
  // The interaction marker is 20 cm outside the footprint. The frame reaches the footprint edge.
  const edge = z - .2, leaf = edge - .075, depth = edge - .1 - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .495, 1.065, f.front + depth / 2, .07, 1.77, depth);
    box(M.trim, x + s * .495, 1.065, edge - .06, .07, 1.77, .12);
  }
  box(M.trim, x, 1.915, f.front + (edge - f.front) / 2, 1.06, .07, edge - f.front);
  box(M.door, x, 1.005, leaf - .03, .9, 1.65, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .27, 1.005, leaf + .01, .018, 1.45, .016);
  box(M.brass, x + .27, 1.02, leaf + .041, .027, .2, .036);
  for (const y of [.935, 1.105]) box(M.brass, x + .27, y, leaf + .018, .027, .02, .046);
  box(M.stone, x, .04, edge - .21, 1.06, .08, .42);
  box(M.trim, x, .12, edge - .25, .98, .08, .34);
  box(M.dark, x, .166, edge - .22, .68, .012, .22);
  box(M.trim, x, .174, edge - .115, .91, .012, .07);
  label(M.labels, [0, 64, 256, 32], x, 1.48, leaf + .02, .65, .085);
  box(M.dark, x + .62, 1.77, f.front + .068, .14, .22, .136);
  box(M.lamp, x + .62, 1.77, f.front + .145, .1, .15, .018);
  box(M.dark, x + .62, 1.9, f.front + .085, .2, .035, .18);
  box(M.door, x - .68, 1.86, f.front + .025, .37, .16, .05);
  label(M.labels, [(f.B ? 1 : 0) * 128, kind * 32, 128, 32], x - .68, 1.86, f.front + .056, .34, .125);
}

function rearDoor(M, f) {
  local(-f.bw * .27, 0, f.back, 180, () => {
    box(M.door, 0, 1.055, .035, .73, 1.75, .07);
    for (const s of [-1, 1]) box(M.trim, s * .4, 1.095, .043, .07, 1.83, .086);
    box(M.trim, 0, 1.975, .043, .87, .07, .086);
    for (const x of [-.23, 0, .23]) box(M.brass, x, 1.055, .081, .018, 1.52, .018);
    box(M.brass, .25, 1.05, .115, .025, .19, .04);
    box(M.stone, 0, .045, .115, .95, .09, .23);
    box(M.trim, 0, .135, .08, .84, .09, .16);
    label(M.labels, [0, 96, 256, 32], 0, 2.16, .009, .66, .14);
    box(M.dark, -.56, 1.86, .05, .15, .2, .1);
    box(M.lamp, -.56, 1.86, .11, .1, .13, .02);
  });
}

function returnBox(M, f, kind) {
  const x = .33 * f.bw, z = f.front + .18;
  // Retain the original return cabinet's position, width, height, depth and cream slot.
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .23, .25, z, .055, .5, .18);
    box(M.dark, x + s * .23, .49, f.front + .09, .055, .04, .18);
  }
  roundedBox(M.door, x, .875, z, .65, .75, .25, .02, soft);
  box(M.trim, x, 1.0825, z + .143, .45, .065, .04);
  box(M.dark, x, 1.083, z + .166, .37, .026, .01);
  for (const s of [-1, 1]) box(M.brass, x + s * .267, .85, z + .132, .012, .51, .014);
  label(M.labels, [kind * 128, 128, 128, 64], x, .85, z + .132, .45, .23);
  cylinder(M.brass, x + .24, .64, z + .138, .022, .018, { axis: 'z', seg: 8, res: 8 });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .26 * scale, z, .154 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .281 * scale, z, .127 * scale, .009, { seg: 8, res: 8 });
  box(M.wood, x, .4 * scale, z, .025, .27 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .065 * scale, (.44 + i * .06) * scale,
      z + Math.sin(a) * .05 * scale, .14 * scale, .14 * scale, .11 * scale);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, .2, z, .06, .4, .3);
    box(M.dark, x + s * width * .35, .59, z - .12, .045, .42, .045);
    box(M.dark, x + s * width * .42, .6, z, .045, .035, .32);
    box(M.dark, x + s * width * .42, .51, z + .115, .04, .18, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .11 + i * .105, width, .05, .085);
  for (const y of [.6, .73]) box(M.wood, x, y, z - .12, width, .09, .035);
}

function utilities(M, f) {
  const x = f.bw * .12, y = 2.32, back = f.back;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .28, y - .25, back - .1, .04, .04, .2);
    box(M.dark, x + s * .28, y - .16, back - .025, .04, .18, .05);
  }
  roundedBox(M.trim, x, y, back - .11, .8, .46, .2, .025, soft);
  cylinder(M.dark, x - .15, y, back - .219, .153, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .232, .053, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .236, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .062, back - .217, .17, .015, .012);
  box(M.trim, x + .46, y - .33, back - .035, .04, .54, .07);
  for (const px of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, px, (f.eave + .1) / 2, back - .078, .033, f.eave - .1, { seg: 8, res: 8 });
    box(M.pipe, px, f.eave - .03, back - .13, .066, .066, .19);
    for (const yy of [.4, 1.6, f.eave - .2]) box(M.dark, px, yy, back - .039, .085, .035, .078);
    box(M.pipe, px, .105, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .43 - i * .39, bz = back - .12;
    roundedBox(i ? M.leafLight : M.door, bx, .23, bz, .29, .46, .19, .018, soft);
    box(M.dark, bx, .475, bz, .32, .035, .21);
    label(M.labels, [i * 128, 192, 128, 32], bx, .3, bz - .103, .22, .075, '-z');
  }
}

function notice(M, f, kind) {
  // A small wall-mounted notice case remains inside the original roof overhang.
  box(M.wood, f.left - .025, 1.54, f.cz + .3, .05, .62, .53);
  label(M.labels, [kind * 128, 224, 128, 32], f.left - .057, 1.72, f.cz + .3, .45, .1, '-x');
  box(M.paper, f.left - .058, 1.48, f.cz + .3, .012, .25, .39);
  for (let i = 0; i < 3; i++) box(M.pipe, f.left - .067, 1.55 - i * .065, f.cz + .3, .008, .012, .29 - i * .04);
  // A shallow programme case is fixed to the pier beside the original entrance.
  const x = -.79, z = f.front;
  box(M.wood, x, 1.4, z + .028, .32, .46, .056);
  box(M.paper, x, 1.39, z + .062, .27, .38, .012);
  label(M.labels, [kind * 128, 224, 128, 32], x, 1.535, z + .075, .27, .075);
  for (let i = 0; i < 3; i++) box(M.pipe, x, 1.43 - i * .065, z + .074, .19 - i * .025, .012, .008);
}

export async function makeLibrary(row, kind) {
  const B = row.h > 4.5, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94731, .87137, .70838, 1]);
  add('parapet', [.94731, .87137, .70838, 1]); add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]); add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.28315, .36625, .18116, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('door', kind ? (B ? [.15, .12, .285, 1] : [.105, .205, .295, 1]) : (B ? [.14, .255, .16, 1] : [.13843, .26225, .22697, 1]));
  add('brass', [.65837, .43966, .14703, 1]); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('dark', rgb(P.charcoal, .35)); add('steel', rgb(P.steel, .48)); add('pipe', rgb(P.teal, .46));
  add('paper', rgb(P.cream)); add('curtain', rgb(B ? P.lilac : P.butter)); add('lamp', rgb(P.butter));
  add('pot', rgb(P.clay, .75)); add('soil', rgb(WOODS.walnut.base, .25));
  add('leaf', rgb(P.sage, .4)); add('leafLight', rgb(P.mint, .55));
  add('flower', rgb(kind ? P.lilac : P.butter));
  for (let i = 0; i < furnishingColors.length; i++) add(['clay', 'mint', 'lilac', 'sky', 'butter'][i], rgb(furnishingColors[i], .88));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.eave) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  rooftop(M, f, row);
  canopyAndSign(M, f, kind);
  f.wx.forEach((x, i) => window(M, x, 1.44, f.front, f.ww, 1.78, 0, w => display(M, w, !!kind, i === 1, B)));
  for (const z of [f.cz - .95, f.cz + 1.05]) window(M, f.right, 1.55, z, 1.03, 1.2, 90);
  window(M, f.bw * .33, 1.56, f.back, 1.07, .98, 180);
  entrance(M, f, row, kind); rearDoor(M, f); returnBox(M, f, kind); utilities(M, f); notice(M, f, kind);
  bench(M, f.wx[0], f.front + .42, Math.min(1.34, f.ww * .74));
  plant(M, f.left + .25, f.front + .53, B ? 1.08 : .94);
  plant(M, f.right - .23, f.front + .56, .82);

  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - expected[k]) > 1e-6) {
    throw Error(`L01 exact bounds axis ${k}: ${min[k]} .. ${max[k]} (expected ${expected[k]})`);
  }
  if (Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error('L01 origin');
  // Comparison pass 1: the default .55 bake greyed the walls and smooth slate roofs.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
