import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld456-art.mjs';

const rgba = (color, k = 1) => [...color.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Every dimension and roof axis was measured on the three originals. Their
// interaction marker is at the open porch edge, not at the door leaf.
function form(row, kind) {
  if (kind === 3) return [
    { x: -.44, z: -.735, w: 2.6, d: 2.5, roof: 'flat', e: 1.81 },
    { x: row.entrance.x, z: .315, w: 1.6, d: 2.3, roof: 'gable', e: 1.81, ridge: 2.41 },
  ];
  return [{ x: row.entrance.x, z: kind === 1 ? -.26 : -.2625,
    w: kind === 1 ? 2.4 : 2.5, d: kind === 1 ? 2.6 : 3.5,
    roof: kind === 1 ? 'hip' : 'gable', e: 1.81, ridge: kind === 1 ? row.h : 3.11 }];
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross), n = cross.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(M, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * rh : u + n * rw) / 256);
}

function leaf(material, x, y, z, rx, ry, rz) {
  const points = [[0, -1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, 1, 0]];
  const normals = points.map(p => {
    const n = [p[0] / rx, p[1] / ry, p[2] / rz], length = Math.hypot(...n);
    return n.map(v => v / length);
  });
  allParts().push({ material, positions: points.flatMap(p => [x + p[0] * rx, y + p[1] * ry, z + p[2] * rz]),
    normals: normals.flat(), uvs: points.flatMap(p => [.5 + p[0] / 2, .5 + p[1] / 2]),
    indices: [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 1],
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, u) {
  const hw = (u.w + .3) / 2, hd = (u.d + .3) / 2;
  const fl = [u.x - hw, u.e, u.z + hd], fr = [u.x + hw, u.e, u.z + hd];
  const bl = [u.x - hw, u.e, u.z - hd], br = [u.x + hw, u.e, u.z - hd];
  const rl = [u.x - hw / 2, u.ridge, u.z], rr = [u.x + hw / 2, u.ridge, u.z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  face(M.roof, [bl, br, fr, fl]);
  for (const s of [-1, 1]) {
    box(M.roof, u.x, u.e, u.z + s * hd, hw * 2 + .1, .12, .1);
    box(M.roof, u.x + s * hw, u.e, u.z, .1, .12, hd * 2);
  }
}

function gableRoof(M, u, capTop) {
  const w = u.w + .3, d = u.d + .3, l = u.x - w / 2, r = u.x + w / 2;
  const back = u.z - d / 2, front = u.z + d / 2;
  face(M.roof, [[l, u.e, front], [r, u.e, front], [r, u.ridge, u.z], [l, u.ridge, u.z]]);
  face(M.roof, [[r, u.e, back], [l, u.e, back], [l, u.ridge, u.z], [r, u.ridge, u.z]]);
  // The original triangles and 10 cm skirt are slate, not plaster.
  face(M.roof, [[l, u.e, back], [l, u.e - .1, back], [l, u.e - .1, front], [l, u.e, front], [l, u.ridge, u.z]]);
  face(M.roof, [[r, u.e, front], [r, u.e - .1, front], [r, u.e - .1, back], [r, u.e, back], [r, u.ridge, u.z]]);
  face(M.roof, [[l, u.e - .1, back], [r, u.e - .1, back], [r, u.e - .1, front], [l, u.e - .1, front]]);
  for (const z of [back, front]) box(M.roof, u.x, u.e - .05, z, w, .12, .09);
  cylinder(M.roof, u.x, capTop - .05, u.z, .05, w, { axis: 'x', seg: 8, res: 8 });
}

function shell(M, u, capTop) {
  box(M.stone, u.x, .08, u.z, u.w + .08, .16, u.d + .08);
  box(M.wall, u.x, (.16 + u.e) / 2, u.z, u.w, u.e - .16, u.d);
  if (u.roof === 'hip') hipRoof(M, u);
  else if (u.roof === 'gable') gableRoof(M, u, capTop);
  else {
    box(M.roof, u.x, 1.875, u.z, u.w + .3, .13, u.d + .3);
    for (const s of [-1, 1]) {
      box(M.wall, u.x + s * (u.w / 2 + .15), 1.95, u.z, .1, .28, u.d + .3);
      box(M.wall, u.x, 1.95, u.z + s * (u.d / 2 + .15), u.w + .3, .28, .1);
    }
  }
}

function window(M, x, y, z, w, h, angle, contents = 1) {
  local(x, y, z, angle, () => {
    const iw = w - .13, ih = h - .13;
    // Four independent 65 mm rails leave a clean flat green pane between them.
    box(M.glass, 0, 0, .072, iw, ih, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .025, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .025, iw, .065, .075);
    }
    if (contents) {
      for (const s of [-1, 1]) box(M.curtain, s * (iw / 2 - .027), .01, .096, .043, ih - .025, .006);
      if (contents === 1) {
        box(M.clay, -iw * .23, -ih / 2 + .075, .103, .085, .12, .006);
        leaf(M.leaf, -iw * .23, -ih / 2 + .19, .104, .075, .09, .003);
      } else {
        for (let i = 0; i < 3; i++) box(i % 2 ? M.butter : M.blush,
          iw * .14 + i * .043, -ih / 2 + .08, .103, .035, .14 + i % 2 * .04, .006);
      }
    }
    box(M.trim, 0, 0, .102, .035, ih, .024);
    box(M.trim, 0, -.0475, .102, iw, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
  });
}

function windows(M, u, kind, wing = false) {
  const front = u.z + u.d / 2, back = u.z - u.d / 2;
  const bw = Math.max(.56, u.w * .2333333333) + .13;
  if (wing) {
    // Keep the original partly hidden windows as separate pieces as well.
    window(M, u.x, 1.04, back, .69, .9, 180, 2);
    window(M, u.x, 1.04, front, .69, .9, 0, 0);
    window(M, u.x + u.w / 2, 1.04, u.z, .73, .9, 90, 2);
    window(M, u.x - u.w / 2, 1.04, u.z, .73, .9, -90);
    return;
  }
  for (const s of [-1, 1]) window(M, u.x + s * u.w / 6, 1.04, back, bw, .9, 180, s < 0 ? 1 : 2);
  const sidePositions = kind === 2 ? [u.z - u.d / 6, u.z + u.d / 6] : [u.z];
  for (const s of [-1, 1]) for (const zz of sidePositions) {
    window(M, u.x + s * u.w / 2, 1.04, zz, .73, .9, s * 90, s > 0 ? 2 : 1);
  }
  if (kind === 3) {
    window(M, u.x - u.w / 6, 1.04, front, bw, .9, 0);
    window(M, u.x + u.w / 6, 1.04, front, bw, .9, 0, 2);
  }
  if (kind === 2) {
    // Keep the existing dormer panel's cream back and join its lower edge to
    // the original slope, without inventing a dormer roof or a rooftop box.
    box(M.trim, u.x, 2.375, front + .03, .93, .73, .075);
    box(M.trim, u.x, 1.945, front + .03, .82, .15, .075);
    window(M, u.x, 2.375, front + .005, .93, .73, 0, 2);
  }
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.clay, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.clay, x, floor + .235 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .257 * scale, z, .12 * scale, .01, { seg: 8, res: 8 });
  box(M.timber, x, floor + .37 * scale, z, .018, .24 * scale, .018);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * scale,
      floor + (.39 + i * .035) * scale, z + Math.sin(a) * .065 * scale, .12 * scale, .11 * scale, .09 * scale);
  }
}

function bench(M, x, z, w = .65, floor = 0) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .34, floor + .15, z, .045, .3, .24);
    box(M.dark, x + s * w * .34, floor + .42, z - .1, .035, .35, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .325, z - .085 + i * .085, w, .05, .07);
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + .47 + i * .09, z - .11, w, .065, .035);
}

function lantern(M, x, y, z) {
  box(M.dark, x, y, z + .025, .065, .18, .05);
  roundedBox(M.lamp, x, y, z + .079, .095, .15, .108, .012, soft);
  for (const yy of [-.085, .085]) box(M.dark, x, y + yy, z + .079, .13, .025, .13);
  for (const s of [-1, 1]) box(M.dark, x + s * .039, y, z + .137, .012, .15, .012);
}

function flowerBox(M, u, z) {
  local(u.x + u.w / 2, .415, z, 90, () => {
    for (const s of [-1, 1]) box(M.dark, s * .2, -.09, .065, .035, .035, .13);
    roundedBox(M.timber, 0, 0, .107, .58, .15, .13, .012, soft);
    box(M.timber, 0, .075, .105, .61, .025, .146);
    box(M.soil, 0, .09, .107, .53, .008, .105);
    for (let i = 0; i < 5; i++) {
      // Blooms rise above the existing sill rather than disappearing behind it.
      const x = -.21 + i * .105, yy = .195 + i % 2 * .035;
      box(M.leaf, x, (.09 + yy) / 2, .106, .012, yy - .09, .012);
      leaf(M.leafLight, x + .025, yy - .015, .11, .047, .026, .035);
      leaf(i % 2 ? M.butter : M.blush, x, yy + .035, .107, .04, .035, .036);
    }
  });
}

function porch(M, u, row, kind) {
  const front = u.z + u.d / 2, x = row.entrance.x;
  const z = front + .11;
  // The leaf stays in the house wall under the OPEN two-post canopy.
  for (const s of [-1, 1]) box(M.trim, x + s * .45, .87, front + .06, .08, 1.42, .13);
  box(M.trim, x, 1.54, front + .06, .82, .08, .13);
  box(M.door, x, .81, z, .82, 1.3, .06);
  for (const s of [-1, 0, 1]) box(M.timber, x + s * .246, .81, z + .039, .018, 1.1, .012);
  box(M.brass, x + .24, .81, z + .071, .024, .17, .024);
  for (const yy of [.75, .87]) box(M.brass, x + .24, yy, z + .051, .024, .018, .05);
  cylinder(M.brass, x, 1.18, z + .035, .016, .012, { axis: 'z', seg: 8, res: 8 });
  box(M.dark, x - .56, 1.31, front + .014, .06, .115, .028);
  cylinder(M.brass, x - .56, 1.31, front + .033, .013, .012, { axis: 'z', seg: 8, res: 8 });
  if (kind === 3) for (const yy of [.585, .9925]) box(M.trim, x, yy, z + .048, .82, .035, .024);
  box(M.stone, x, .04, front + .28, 1.34, .08, .5);
  box(M.stone, x, .025, row.entrance.z - .09, 1.2, .05, .18);
  box(M.trim, x, .11, front + .185, .96, .06, .3);
  box(M.dark, x, .146, front + .18, .65, .012, .25);

  const canopyFront = row.d / 2, canopyZ = canopyFront - .36;
  box(M.canopy, x, 1.69, canopyZ, 1.42, .1, .72);
  for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, canopyFront - .13, .065, 1.64, .065);
  // The nameplate sits on an exposed house wall, clear of the canopy face.
  const sx = kind === 3 ? -.58 : x - .96, sy = kind === 3 ? 1.635 : 1.34;
  const sz = kind === 3 ? .515 : front, sw = kind === 3 ? 1.14 : .45, sh = kind === 3 ? .2 : .25;
  roundedBox(M.accent, sx, sy, sz + .025, sw, sh, .05, .012, soft);
  const label = kind === 3 ? [2, 62, 252, 50] : [2 + (kind - 1) * 128, 2, 124, 56];
  atlas(M, label, sx, sy, sz + .054, sw - .035, sh - .035);
  lantern(M, x + .64, 1.45, front);
  const numberX = kind === 3 ? x - .66 : sx;
  box(M.accent, numberX, 1.14, front + .025, .28, .14, .05);
  atlas(M, [2 + (kind - 1) * 86, 158, 80, 32], numberX, 1.14, front + .054, .25, .1);
  roundedBox(M.accent, x + .76, .9, front + .065, .23, .25, .13, .015, soft);
  box(M.brass, x + .76, .953, front + .135, .15, .015, .015);
  atlas(M, [2, 226, 124, 28], x + .76, .867, front + .134, .19, .06);
}

function airConditioner(M, u) {
  local(u.x - u.w / 2, .35, u.z - .75, -90, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .21, -.1875, .07, .035, .035, .14);
      box(M.dark, s * .21, -.135, .018, .035, .14, .036);
    }
    roundedBox(M.trim, 0, 0, .07, .6, .34, .14, .018, soft);
    cylinder(M.dark, -.11, 0, .146, .12, .012, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.11, 0, .156, .038, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.11, i * .04, .17, .21, .012, .008);
    for (let i = 0; i < 4; i++) box(M.pipe, .18, -.11 + i * .07, .148, .11, .015, .012);
    box(M.trim, .32, -.05, .021, .03, .3, .042);
  });
}

function utilities(M, u) {
  const back = u.z - u.d / 2;
  airConditioner(M, u);
  for (const s of [-1, 1]) {
    const x = u.x + s * (u.w / 2 - .12), z = back - .065;
    cylinder(M.pipe, x, .94, z, .026, 1.62, { seg: 8, res: 8 });
    for (const yy of [.35, 1.3, 1.7]) box(M.dark, x, yy, back - .035, .065, .022, .07);
    box(M.pipe, x, 1.74, back - .1, .052, .052, .14);
  }
  // Attached gutter, wholly beneath the roof edge.
  box(M.roof, u.x, 1.735, back - .15, u.w + .1, .045, .075);
  for (let i = 0; i < 2; i++) {
    const x = u.x - .18 + i * .36, z = back - .1;
    roundedBox(i ? M.binBlue : M.binGreen, x, .18, z, .28, .36, .14, .015, soft);
    box(M.dark, x, .376, z, .3, .032, .17);
    box(M.dark, x, .39, z, .11, .025, .05);
    atlas(M, [2 + i * 128, 194, 124, 28], x, .23, z - .075, .23, .075, '-z');
  }
}

function streetLife(M, u, row, kind) {
  if (kind === 3) {
    // The small original open deck and its two 90 mm timber posts.
    box(M.wood, -.54, .115, 1.215, 1.4, .13, .9, { uv: 1 });
    for (let i = 1; i < 6; i++) box(M.post, -.54, .1815, .765 + i * .15, 1.4, .003, .003);
    for (const x of [-1.12, .04]) for (const z of [.86, 1.57]) box(M.post, x, .025, z, .1, .05, .1);
    for (const x of [-1.14, .06]) box(M.post, x, .93, 1.585, .09, 1.5, .09);
    box(M.stone, -.54, .045, 1.73, .86, .09, .18);
    bench(M, -.55, 1.02, .67, .18);
    plant(M, -1.01, 1.43, .73, .18);
    return;
  }
  const front = u.z + u.d / 2;
  if (kind === 2) {
    box(M.wood, u.x, .05, front + .25, 2.6, .1, .55);
    for (let i = 1; i < 5; i++) box(M.post, u.x, .1015, front - .025 + i * .11, 2.6, .003, .003);
  }
  plant(M, u.x - 1.01, front + .38, .69, kind === 2 ? .1 : 0);
  bench(M, u.x + 1.01, front + .39, .52, kind === 2 ? .1 : 0);
}

function verify(row) {
  const target = [row.w, row.h, row.d], parts = allParts().filter(p => !p.decal);
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6) {
      throw Error(`Tiny house exact axis ${k}: ${min} .. ${max}; target ${target[k]}`);
    }
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Tiny house point budget ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/tiny-(\d+)/)[1]), units = form(row, kind), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 2 ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('door', kind === 2 ? [.11, .245, .29, 1] : [.13843, .26225, .22697, 1]);
  add('timber', [.61721, .40198, .16513, 1]); add('post', [.31399, .13563, .06301, 1]);
  add('accent', kind === 2 ? [.255, .115, .075, 1] : kind === 3 ? [.09, .22, .26, 1] : [.08, .22, .17, 1]);
  add('brass', [.65837, .43966, .14703, 1]); add('dark', rgba(P.charcoal, .28));
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .38));
  add('curtain', rgba(kind === 2 ? P.blush : P.cream)); add('lamp', rgba(P.butter));
  add('blush', rgba(P.blush, .84)); add('butter', rgba(P.butter, .85));
  add('clay', [.48515, .15896, .08866, 1]); add('soil', rgba(WOODS.walnut.base, .19));
  add('leaf', [.28315, .36625, .18116, 1]); add('leafLight', rgba(P.mint, .55));
  add('binGreen', [.16, .29, .18, 1]); add('binBlue', [.15, .24, .32, 1]);
  add('art', [1, 1, 1, 1], { texture: 0 }); add('wood', [.98, .94, .75, 1], { texture: 1 });

  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Expected front-facing tiny-house entrance');
  units.forEach((u, i) => {
    shell(M, u, row.h);
    windows(M, u, kind, i > 0);
  });
  porch(M, units.at(-1), row, kind);
  streetLife(M, units[0], row, kind);
  utilities(M, units[0]);
  const flowerUnit = units.at(-1), flowerZ = kind === 2 ? flowerUnit.z + flowerUnit.d / 6 : flowerUnit.z;
  flowerBox(M, flowerUnit, flowerZ);
  verify(row);
  // First comparison showed the default .55 bake darkening the nested roof
  // planes and cream walls. Keep their original flat colours with a light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
