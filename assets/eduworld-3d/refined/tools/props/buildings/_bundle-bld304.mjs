import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld304-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Start with the reviewed bld202 plan rule, using the L05 galleries' measured offsets.
function form(row, B) {
  const cx = 0, cz = -.35, bw = row.w - .5, bd = row.d - 1.2;
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, top: B ? 3.08 : 3.28,
    wx: [-.3 * bw, .3 * bw], ww: .25 * bw + .13,
    room: { x: -.2 * bw, z: cz - .15 * bd, w: .55 * bw, d: .6 * bd } };
}

function face(material, vertices) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((n, i) => n - vertices[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / length)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function hipRoof(M, x, z, w, d, eave, ridge) {
  const hw = w / 2, hd = d / 2;
  const fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd];
  const bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - hw / 2, ridge, z], rr = [x + hw / 2, ridge, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, eave, z + s * hd, w, .12, .1);
    box(M.slate, x + s * hw, eave, z, .1, .12, d);
  }
  box(M.slate, x, ridge - .016, z, hw, .032, .055);
}

function ring(material, x, y, z, radius, tube) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 12, sides = 6;
  for (let j = 0; j <= sides; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, b = j / sides * Math.PI * 2;
    positions.push(x + (radius + tube * Math.cos(b)) * Math.cos(a),
      y + (radius + tube * Math.cos(b)) * Math.sin(a), z + tube * Math.sin(b));
    normals.push(Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b));
    uvs.push(i / seg, j / sides);
    if (j < sides && i < seg) {
      const k = j * (seg + 1) + i;
      indices.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
    }
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - radius - tube, y - radius - tube, z - tube],
      max: [x + radius + tube, y + radius + tube, z + tube] } });
}

function pyramid(material, x, bottom, z, radius, height, depth = radius) {
  const corners = [[x - radius, bottom, z - depth], [x + radius, bottom, z - depth],
    [x + radius, bottom, z + depth], [x - radius, bottom, z + depth]];
  const top = [x + radius * .12, bottom + height, z];
  for (let i = 0; i < 4; i++) face(material, [corners[(i + 1) % 4], corners[i], top]);
  face(material, corners);
}

function foliage(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let i = 0; i <= seg; i++) {
      const b = i / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...normal);
      normals.push(...normal.map(v => v / length)); uvs.push(i / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let i = 0; i < seg; i++) {
    indices.push(0, i + 1, i + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + i;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + i;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function display(M, width, alternate, B) {
  // Exhibition silhouettes sit in the glazing recess, behind the original crossbars.
  // The surrounding jade remains a clean, flat, opaque pane, as in the source GLB.
  const x = width * .23;
  for (const s of [-1, 1]) {
    box(M.cream, s * x, -.49, .121, width * .28, .21, .012);
    box(M.stone, s * x, -.374, .123, width * .32, .022, .016);
  }
  if (B && !alternate) {
    // Two balanced geometric studies distinguish B's contemporary collection.
    let bottom = -.363;
    for (const [size, angle, material] of [[.22, 35, M.clay], [.16, -20, M.lilac]]) {
      const a = angle * Math.PI / 180, extent = size * (Math.cos(a) + Math.abs(Math.sin(a)));
      const cy = bottom + extent / 2;
      const p = box(material, -x, cy, .127, size, size, .018);
      transform(p, { rotZ: angle, about: [-x, cy, .127] });
      bottom += extent;
    }
  } else pyramid(B ? M.clay : M.brass, -x, -.363, .126, .145, alternate ? .43 : .57, .008);
  ring(B ? M.lilac : M.sky, x, -.12, .132, .18, .018);
  if (B && alternate) ring(M.brass, x + .065, .115, .132, .105, .014);
  box(M.wood, x, -.315, .126, .036, .063, .016);
}

function window(M, x, y, z, w, h, angle = 0, scene = -1, B = false) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .097, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .05, .065, h, .1);
      box(M.trim, 0, s * (h / 2 - .0325), .05, w - .13, .065, .1);
    }
    box(M.trim, 0, 0, .139, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .139, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
    if (scene >= 0) display(M, w - .2, scene === 1, B);
    else {
      box(M.curtain, -w / 2 + .105, 0, .121, .05, h - .14, .01);
      box(M.curtain, w / 2 - .105, 0, .121, .05, h - .14, .01);
      box(M.pot, w * .2, -h / 2 + .12, .122, .11, .11, .014);
      foliage(M.leafLight, w * .2, -h / 2 + .23, .13, .085, .1, .008);
    }
  });
}

function canopyAndSign(M, f) {
  const w = .55 * f.bw, y = 2.215, z = f.front + .444;
  box(M.canopy, 0, y, z, w, .13, 1);
  for (let i = 0; i < 13; i += 2) {
    decal(M.trim, -w / 2 + (i + .5) * w / 13, y - .025, f.front + .948, .085, .065, '+z');
  }
  for (const s of [-1, 1]) {
    box(M.brass, s * .65, 2.07, f.front + .07, .035, .16, .14);
    box(M.brass, s * .65, 2.13, f.front + .19, .035, .04, .38);
    box(M.metal, s * 1.13, 2.142, f.front + .46, .32, .016, .12);
    box(M.lamp, s * 1.13, 2.13, f.front + .46, .27, .008, .085);
  }
  // Keep the original plaque's 1.8 x .75 m size and its position above the canopy.
  roundedBox(M.door, 0, 2.795, f.front + .13, 1.8, .75, .09, .018, soft);
  label(M.art, [f.B ? 256 : 0, 0, 256, 104], 0, 2.795, f.front + .181, 1.72, .67, '+z', 512, 256);
}

function entrance(M, f, row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('L05 entrance must face +z');
  const x = row.entrance.x, edge = row.entrance.z - .2, leaf = edge - .075;
  // Both catalog interaction markers stand 20 cm outside their exact footprint.
  // Returned jambs connect the doorway at that front edge to the original facade.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .49, 1.035, (f.front + edge - .08) / 2, .08, 1.71, edge - .08 - f.front);
    box(M.trim, x + s * .49, 1.065, edge - .06, .08, 1.77, .12);
  }
  box(M.trim, x, 1.91, (f.front + edge) / 2, 1.06, .08, edge - f.front);
  box(M.door, x, 1.005, leaf - .03, .9, 1.65, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .27, 1.005, leaf + .01, .018, 1.45, .016);
  box(M.brass, x + .275, 1.02, leaf + .043, .026, .23, .03);
  for (const y of [.92, 1.12]) box(M.brass, x + .275, y, leaf + .021, .026, .02, .055);
  box(M.stone, x, .04, edge - .2, 1.1, .08, .4);
  box(M.trim, x, .125, edge - .26, 1.02, .09, .28);
  box(M.dark, x, .175, edge - .24, .72, .01, .21);
  box(M.trim, x, .186, leaf - .035, .9, .012, .11);
  label(M.labels, [0, 42, 256, 35], x - .03, 1.43, leaf + .025, .59, .081);
  box(M.metal, x + .615, 1.71, f.front + .064, .16, .22, .128);
  box(M.lamp, x + .615, 1.71, f.front + .138, .11, .15, .02);
  box(M.metal, x + .615, 1.835, f.front + .08, .21, .03, .18);
  box(M.door, x - .65, 1.78, f.front + .024, .34, .14, .048);
  label(M.labels, [f.B ? 128 : 0, 0, 128, 38], x - .65, 1.78, f.front + .054, .31, .11);
}

function bench(M, x, z, w = 1.18) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .36, .2, z, .055, .4, .3);
    box(M.metal, x + s * w * .36, .575, z - .12, .04, .4, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .11 + i * .105, w, .05, .085);
  for (const y of [.58, .71]) box(M.wood, x, y, z - .12, w, .09, .035);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .255 * scale, z, .155 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .276 * scale, z, .126 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .39 * scale, z, .025, .26 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .065 * scale,
      (.44 + i * .065) * scale, z + Math.sin(a) * .05 * scale, .13 * scale, .14 * scale, .11 * scale);
  }
}

function exhibitionDetails(M, f) {
  const x = -.35 * f.bw, z = f.front + .634;
  // Retain the source's gold, pointed sculpture and its original height and radius.
  box(M.stone, x, .215, z, .6, .43, .6);
  box(M.cream, x, .414, z, .6, .032, .6);
  pyramid(M.brass, x, .43, z, .19, .65);
  box(M.door, x, .255, z + .304, .34, .115, .008);
  label(M.labels, [0, 116, 256, 56], x, .255, z + .312, .3, .09);
  // A framed exhibition poster is mounted on the visible side wall.
  const pz = f.cz + .3;
  box(M.wood, f.right + .026, 1.42, pz, .052, .82, 1.22);
  label(M.art, [f.B ? 256 : 0, 104, 256, 152], f.right + .058, 1.42, pz, 1.14, .72, '+x', 512, 256);
  for (const s of [-1, 1]) {
    box(M.metal, f.right + .065, 1.87, pz + s * .42, .13, .035, .035);
    box(M.metal, f.right + .13, 1.87, pz + s * .42, .1, .055, .12);
    box(M.lamp, f.right + .13, 1.838, pz + s * .42, .075, .012, .09);
  }
  bench(M, f.wx[1], f.front + .47);
  plant(M, f.right - .24, f.front + .62, f.B ? 1 : .88);
  plant(M, f.left + .22, f.front + .5, f.B ? .8 : .72);
  // A compact visitor lectern leaves the central threshold and gold sculpture clear.
  const ix = -1.13, iz = f.front + .58;
  box(M.metal, ix, .025, iz, .42, .05, .24);
  box(M.metal, ix, .325, iz, .055, .55, .055);
  roundedBox(M.wood, ix, .72, iz, .48, .36, .055, .014, soft);
  label(M.art, [f.B ? 256 : 0, 104, 256, 152], ix, .72, iz + .034, .43, .305, '+z', 512, 256);
  box(M.brass, ix, .55, iz + .044, .48, .018, .09);
}

function rearDoor(M, f) {
  local(-.25 * f.bw, 0, f.back, 180, () => {
    box(M.door, 0, 1.03, .065, .76, 1.7, .06);
    for (const s of [-1, 1]) box(M.trim, s * .42, 1.075, .05, .08, 1.79, .1);
    box(M.trim, 0, 1.93, .05, .92, .08, .1);
    box(M.brass, .25, 1.04, .116, .026, .17, .04);
    box(M.stone, 0, .045, .115, 1, .09, .23);
    box(M.trim, 0, .135, .08, .88, .09, .16);
    label(M.labels, [0, 80, 256, 32], 0, 2.12, .009, .65, .14);
    box(M.metal, .62, 1.87, .055, .16, .21, .11);
    box(M.lamp, .62, 1.87, .118, .105, .13, .016);
  });
}

function utilities(M, f) {
  const x = .12 * f.bw, y = 1.9, z = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .28, y - .265, z - .1, .035, .035, .2);
    box(M.metal, x + s * .28, y - .17, z - .025, .035, .2, .05);
  }
  roundedBox(M.trim, x, y, z - .105, .8, .48, .18, .025, soft);
  cylinder(M.dark, x - .15, y, z - .205, .16, .012, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, z - .222, .055, .01, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, z - .215, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .23, y - .14 + i * .067, z - .203, .15, .017, .012);
  box(M.trim, x + .44, y - .42, z - .035, .04, .4, .07);
  box(M.slate, 0, f.top - .1, z - .18, f.bw + .15, .07, .09);
  for (const px of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, px, (f.top + .12) / 2, z - .075, .033, f.top - .12, { seg: 8, res: 8 });
    for (const yy of [.45, 1.6, f.top - .15]) box(M.metal, px, yy, z - .04, .085, .035, .08);
    box(M.pipe, px, .12, z - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .45 - i * .4;
    roundedBox(i ? M.leafLight : M.door, bx, .23, z - .12, .29, .46, .19, .018, soft);
    box(M.metal, bx, .475, z - .12, .32, .035, .21);
    label(M.labels, [i * 128, 176, 128, 32], bx, .3, z - .224, .22, .075, '-z');
  }
  if (f.B) {
    const tx = f.right - 1.12, tz = f.cz - .2;
    for (const s of [-1, 1]) box(M.metal, tx + s * .18, 3.26, tz, .045, .1, .4);
    cylinder(M.steel, tx, 3.59, tz, .27, .56, { seg: 10, res: 8 });
    for (const yy of [3.34, 3.83]) cylinder(M.pipe, tx, yy, tz, .282, .025, { seg: 10, res: 8 });
    cylinder(M.steel, tx, 3.9, tz, .29, .06, { seg: 10, res: 8 });
    box(M.pipe, tx + .3, 3.48, tz, .12, .04, .04);
    box(M.pipe, tx + .34, 3.36, tz, .04, .24, .04);
  } else {
    const vz = f.cz - .9, vy = f.top + (1 - .9 / ((f.bd + .4) / 2));
    cylinder(M.steel, 1.1, vy + .075, vz, .075, .2, { seg: 8, res: 8 });
    cylinder(M.slate, 1.1, vy + .195, vz, .13, .04, { seg: 8, res: 8 });
  }
}

export default async function make(row) {
  const B = row.short.includes('-b-'), f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('cream', rgba(P.cream));
  add('stone', [.5776, .521, .4125, 1]); add('slate', [.12214, .17789, .20156, 1]);
  add('door', B ? [.105, .19, .28, 1] : [.13843, .26225, .22697, 1]);
  add('canopy', B ? [.265, .355, .16, 1] : [.28315, .36625, .18116, 1]);
  add('glass', [.346704, .62396, .55834, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .43)); add('dark', rgba(P.charcoal, .3));
  add('steel', rgba(P.steel, .49)); add('pipe', rgba(P.teal, .5));
  add('pot', rgba(B ? P.clay : P.sand, .8)); add('soil', rgba(WOODS.walnut.base, .27));
  add('leaf', rgba(P.sage, .4)); add('leafLight', rgba(P.mint, .58));
  add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('sky', rgba(P.sky, .85)); add('lilac', rgba(P.lilac, .85)); add('clay', rgba(P.clay, .85));
  add('art', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 });

  box(M.stone, 0, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  if (B) {
    box(M.slate, 0, 3.145, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.wall, s * (f.bw / 2 + .2), 3.22, f.cz, .1, .28, f.bd + .4);
      box(M.wall, 0, 3.22, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
    }
    const r = f.room;
    box(M.stone, r.x, 3.14, r.z, r.w + .15, .16, r.d + .15);
    box(M.wall, r.x, 3.845, r.z, r.w, 1.25, r.d);
    hipRoof(M, r.x, r.z, r.w + .4, r.d + .4, 4.47, row.h);
    window(M, r.x, 3.94, r.z + r.d / 2, .9, .7, 0, -1, B);
  } else hipRoof(M, 0, f.cz, f.bw + .4, f.bd + .4, f.top, row.h);
  canopyAndSign(M, f);
  f.wx.forEach((x, i) => window(M, x, 1.44, f.front, f.ww, 1.78, 0, i, B));
  for (const z of [f.cz - .95, f.cz + .95]) window(M, f.right, 2.36, z, .8, .68, 90);
  entrance(M, f, row);
  exhibitionDetails(M, f);
  rearDoor(M, f);
  utilities(M, f);

  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(max[k] - min[k] - target[k]) > 1e-6) throw Error(`L05 exact size axis ${k}: ${min[k]} .. ${max[k]}`);
    if (k !== 1 && Math.abs(max[k] + min[k]) > 1e-6) throw Error(`L05 is not centered on axis ${k}`);
  }
  if (Math.abs(min[1]) > 1e-6) throw Error('L05 must stand on y = 0');
  // The first original/refined comparison showed .55 AO darkening the cream and slate.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
