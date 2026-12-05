import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld303-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Starting from the reviewed bld202 plan derivation, with the L05 originals'
// measured 3.28 m eaves, central one-metre canopy and rear-left hip pavilion.
function form(row, B) {
  const bw = row.w - .5, bd = row.d - 1.2, cx = 0, cz = -.35;
  return { B, bw, bd, cx, cz, left: -bw / 2, right: bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: B ? 3.08 : 3.28,
    wx: [-.3 * bw, .3 * bw], ww: .25 * bw + .13,
    room: { x: -.2 * bw, z: cz - .15 * bd, w: .55 * bw, d: .6 * bd } };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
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

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hip(M, x, z, w, d, eave, ridge) {
  const hw = w / 2, hd = d / 2;
  const fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd];
  const bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - w / 4, ridge, z], rr = [x + w / 4, ridge, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  // Original 100 mm wide, 120 mm deep separate eave members.
  for (const s of [-1, 1]) {
    box(M.slate, x, eave, z + s * hd, w, .12, .1);
    box(M.slate, x + s * hw, eave, z, .1, .12, d);
  }
  box(M.slate, x, ridge - .014, z, w / 2, .028, .05);
}

function roof(M, f, row) {
  if (!f.B) {
    hip(M, 0, f.cz, f.bw + .4, f.bd + .4, 3.28, row.h);
    const x = f.bw * .3, z = f.cz - .75;
    const surface = 3.28 + (row.h - 3.28) * (1 - .75 / ((f.bd + .4) / 2));
    cylinder(M.pipe, x, surface + .025, z, .07, .19, { seg: 8, res: 8 });
    cylinder(M.slate, x, surface + .13, z, .12, .035, { seg: 8, res: 8 });
    return;
  }
  box(M.slate, 0, 3.145, f.cz, f.bw + .4, .13, f.bd + .4);
  // Keep the flat roof exposed and the original thin, pale cream parapet.
  for (const s of [-1, 1]) {
    box(M.upper, s * (f.bw / 2 + .2), 3.22, f.cz, .1, .28, f.bd + .4);
    box(M.upper, 0, 3.22, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const r = f.room;
  box(M.stone, r.x, 3.14, r.z, r.w + .15, .16, r.d + .15);
  box(M.upper, r.x, 3.845, r.z, r.w, 1.25, r.d);
  hip(M, r.x, r.z, r.w + .4, r.d + .4, 4.47, row.h);
  window(M, r.x + .6, 3.87, r.z + r.d / 2, .88, .58, 0, -1);
  box(M.door, r.x - .81, 3.72, r.z + r.d / 2 + .022, .54, .98, .044);
  for (const s of [-1, 1]) box(M.trim, r.x - .81 + s * .29, 3.75, r.z + r.d / 2 + .032, .04, 1.05, .064);
  box(M.trim, r.x - .81, 4.255, r.z + r.d / 2 + .032, .62, .04, .064);
  box(M.brass, r.x - .64, 3.7, r.z + r.d / 2 + .061, .025, .13, .025);
  box(M.trim, r.x - .81, 3.23, r.z + r.d / 2 + .045, .62, .04, .09);
  const tx = f.bw * .34, tz = f.cz - .55;
  for (const s of [-1, 1]) box(M.metal, tx + s * .17, 3.25, tz, .055, .08, .44);
  cylinder(M.steel, tx, 3.62, tz, .27, .66, { seg: 10, res: 8 });
  for (const yy of [3.37, 3.87]) cylinder(M.pipe, tx, yy, tz, .282, .035, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 3.975, tz, .29, .05, { seg: 10, res: 8 });
  box(M.pipe, tx + .32, 3.5, tz, .1, .04, .04);
  box(M.pipe, tx + .35, 3.37, tz, .04, .3, .04);
  box(M.slate, tx, 3.27, f.cz + .8, .64, .12, .4);
  for (let i = 0; i < 5; i++) box(M.steel, tx - .24 + i * .12, 3.339, f.cz + .8, .045, .015, .3);
}

function window(M, x, y, z, w, h, angle, scene = -1) {
  local(x, y, z, angle, () => {
    // A complete, flat original-colour pane, separate from its 65 mm frame.
    box(M.glass, 0, 0, .105, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .05, .065, h, .1);
      box(M.trim, 0, s * (h / 2 - .0325), .05, w - .13, .065, .1);
    }
    if (scene >= 0) atlas(M.rooms, [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128], 0, 0, .128, w - .13, h - .13);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .01, .13, .06, h - .15, .009);
      box(M.pot, w * .2, -h / 2 + .13, .132, .11, .12, .012);
      box(M.leaf, w * .2, -h / 2 + .23, .135, .12, .14, .012);
    }
    box(M.trim, 0, 0, .15, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .15, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .11, w + .09, .07, .19);
  });
}

function canopy(M, f, kind) {
  // L05 has a central full-depth green slab, not the wider C-series shop roof.
  const w = .55 * f.bw, z = f.front + .45, edge = f.front + .95;
  box(M.canopy, 0, 2.215, z, w, .13, 1);
  box(M.canopy, 0, 2.125, edge - .02, w, .05, .028);
  for (let i = 0; i < Math.floor(w / .29); i++) {
    decal(M.trim, -w / 2 + .12 + i * .29, 2.125, edge - .003, .055, .038, '+z');
  }
  for (const s of [-1, 1]) {
    const p = box(M.brass, s * .65, 2.08, f.front + .23, .04, .04, .56);
    transform(p, { rotX: -24, about: [s * .65, 2.08, f.front + .23] });
  }
  roundedBox(M.door, 0, 2.795, f.front + .13, 2.64, .75, .09, .018, soft);
  const index = kind * 2 + Number(f.B);
  atlas(M.sign, [0, index * 64, 512, 64], 0, 2.795, f.front + .182, 2.56, .66, '+z', 512, 256);
}

function entrance(M, f, row, kind) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Expected the original +z entrance');
  const x = row.entrance.x, edge = Math.min(row.d / 2, row.entrance.z), front = edge - .07;
  const bottom = .18, top = 1.95, depth = front - f.front;
  // The interaction marker is 20 cm outside the footprint in every L05 row.
  // Returned jambs carry the original doorway to its front edge on that axis.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .495, (bottom + top) / 2, f.front + depth / 2, .07, top - bottom, depth);
    box(M.trim, x + s * .495, (bottom + top) / 2, front - .015, .07, top - bottom, .1);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, 1.06, .07, depth + .08);
  box(M.door, x, 1.005, front - .035, .9, 1.65, .07);
  for (const dx of [-.27, 0, .27]) box(M.brass, x + dx, 1.005, front + .013, .018, 1.45, .016);
  for (const s of [-1, 1]) box(M.glass, x + s * .135, 1.4, front + .007, .17, .44, .014);
  box(M.brass, x + .285, 1.0, front + .052, .027, .23, .027);
  for (const y of [.9, 1.1]) box(M.brass, x + .285, y, front + .028, .027, .025, .054);
  box(M.stone, x, .04, edge - .25, 1.12, .08, .5);
  box(M.trim, x, .12, edge - .28, 1.02, .08, .4);
  box(M.dark, x, .165, edge - .24, .72, .01, .23);
  atlas(M.labels, [0, 64, 256, 26], x - .04, .62, front + .008, .63, .07);
  box(M.metal, x + .5, 1.67, edge - .06, .125, .22, .12);
  box(M.lamp, x + .5, 1.67, edge - .01, .085, .14, .012);
  box(M.metal, x + .5, 1.795, edge - .075, .18, .03, .14);
  box(M.door, .73, 1.84, f.front + .025, .32, .15, .05);
  atlas(M.labels, [Number(f.B) * 128, kind * 32, 128, 32], .73, 1.84, f.front + .056, .29, .12);
}

function rearDoor(M, f) {
  local(-f.bw * .29, 0, f.back, 180, () => {
    box(M.door, 0, .99, .075, .72, 1.62, .06);
    for (const s of [-1, 1]) box(M.trim, s * .395, 1.015, .035, .07, 1.71, .09);
    box(M.trim, 0, 1.835, .035, .86, .07, .09);
    for (const dx of [-.21, 0, .21]) box(M.brass, dx, 1, .116, .018, 1.42, .016);
    box(M.brass, .22, .97, .151, .027, .17, .025);
    box(M.stone, 0, .045, .12, .92, .09, .24);
    box(M.trim, 0, .135, .09, .82, .09, .18);
    atlas(M.labels, [0, 90, 256, 26], 0, 2.02, .008, .74, .11);
    box(M.metal, -.59, 1.7, .045, .14, .21, .09);
    box(M.lamp, -.59, 1.7, .098, .09, .13, .016);
  });
}

function plant(M, x, z, s = 1) {
  cylinder(M.pot, x, .13 * s, z, .13 * s, .26 * s, { seg: 8, res: 8 });
  cylinder(M.pot, x, .26 * s, z, .145 * s, .035 * s, { seg: 8, res: 8 });
  cylinder(M.soil, x, .282 * s, z, .12 * s, .008, { seg: 8, res: 8 });
  box(M.wood, x, .39 * s, z, .022, .25 * s, .022);
  for (let i = 0; i < 3; i++) {
    const y = (.42 + i * .07) * s;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(i * 2.4) * .055 * s, y,
      z + Math.sin(i * 2.4) * .055 * s, .23 * s, .2 * s, .15 * s, .055 * s, soft);
    transform(p, { rotY: i * 63, about: [x, y, z] });
  }
}

function bench(M, x, z, angle, w = 1.25) {
  local(x, 0, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * w * .36, .205, 0, .055, .41, .3);
      box(M.metal, s * w * .36, .57, -.12, .04, .42, .04);
      box(M.metal, s * w * .43, .58, 0, .04, .035, .3);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .435, -.1 + i * .1, w, .05, .08);
    for (const y of [.59, .72]) box(M.wood, 0, y, -.12, w, .085, .035);
  });
}

function sculpture(M, f, kind) {
  const x = -.35 * f.bw, z = f.front + .64;
  box(M.stone, x, .2, z, .6, .4, .6);
  box(M.trim, x, .42, z, .56, .04, .56);
  // Retain the original small golden obelisk on its square forecourt plinth.
  const bottom = .44, top = 1.09, radius = .19, vertices = [];
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 + .3;
    vertices.push([x + Math.cos(a) * radius, bottom, z + Math.sin(a) * radius]);
  }
  for (let i = 0; i < 5; i++) face(M.gold, [vertices[(i + 1) % 5], vertices[i], [x + .04, top, z]]);
  atlas(M.labels, [kind * 128, 116, 128, 76], x, .25, z + .306, .32, .11);
}

function utilities(M, f) {
  const x = f.left, z = f.cz + .12, y = 1.82;
  for (const s of [-1, 1]) {
    box(M.metal, x - .1, y - .255, z + s * .25, .2, .04, .045);
    box(M.metal, x - .025, y - .17, z + s * .25, .05, .2, .045);
  }
  roundedBox(M.trim, x - .115, y, z, .21, .46, .7, .025, soft);
  cylinder(M.dark, x - .228, y, z - .11, .16, .012, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.steel, x - .238, y, z - .11, .055, .012, { axis: 'x', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .24, y + i * .05, z - .11, .014, .014, .26);
  for (let i = 0; i < 5; i++) box(M.metal, x - .23, y - .14 + i * .07, z + .23, .012, .018, .14);
  box(M.pipe, x - .025, y - .45, z + .29, .05, .37, .04);
  const top = f.B ? 3.19 : 3.23;
  box(M.slate, 0, top, f.back - .16, f.bw + .2, .075, .08);
  for (const xx of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, xx, (top + .12) / 2, f.back - .065, .032, top - .12, { seg: 8, res: 8 });
    box(M.pipe, xx, top - .04, f.back - .115, .064, .064, .17);
    for (const yy of [.4, 1.5, top - .17]) box(M.metal, xx, yy, f.back - .034, .08, .035, .068);
    box(M.pipe, xx, .12, f.back - .095, .064, .07, .12);
  }
  for (let i = 0; i < 2; i++) {
    const xx = f.right - .45 - i * .37, zz = f.back - .12;
    box(i ? M.blue : M.leaf, xx, .23, zz, .28, .46, .19);
    box(M.metal, xx, .475, zz, .3, .035, .21);
    atlas(M.labels, [i * 128, 192, 128, 32], xx, .3, zz - .103, .22, .07, '-z');
  }
}

function notice(M, x, y, z, angle, kind) {
  local(x, y, z, angle, () => {
    box(M.wood, 0, 0, .025, .65, .83, .05);
    atlas(M.labels, [kind * 128, 116, 128, 76], 0, .035, .056, .57, .57);
    atlas(M.labels, [0, 224, 256, 32], 0, -.31, .058, .57, .075);
    box(M.metal, 0, .45, .07, .71, .035, .14);
  });
}

function exhibitionBoard(M, f, kind) {
  const x = -1.02, z = f.front + .57;
  const legY = .375 * Math.cos(Math.PI / 12) + .0225 * Math.sin(Math.PI / 12);
  // Both pairs of legs meet the ground and the hinge; the board remains clear
  // of the doorway, the canopy brackets, and the original sculpture.
  for (const side of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const leg = box(M.wood, x + sx * .205, legY, z + side * .09, .045, .75, .045);
      transform(leg, { rotX: -side * 15, about: [x + sx * .205, legY, z + side * .09] });
    }
  }
  cylinder(M.brass, x, .735, z, .025, .51, { axis: 'x', seg: 8, res: 8 });
  const first = allParts().length;
  box(M.door, 0, 0, 0, .455, .57, .035);
  atlas(M.labels, [kind * 128, 116, 128, 76], 0, .04, .023, .395, .43);
  atlas(M.labels, [0, 224, 256, 32], 0, -.22, .024, .395, .055);
  for (const part of allParts().slice(first)) transform(part, { rotX: -15, move: [x, .43, z + .095] });
  box(M.brass, x, .21, z, .4, .025, .24);
}

function displayLights(M, f) {
  for (const x of f.wx) {
    box(M.metal, x, 2.61, f.front + .02, .14, .16, .04);
    box(M.metal, x, 2.66, f.front + .13, .035, .035, .24);
    box(M.metal, x, 2.63, f.front + .245, .25, .08, .11);
    box(M.lamp, x, 2.584, f.front + .245, .19, .012, .075);
  }
}

export async function makeGallery(row, kind) {
  const B = row.h > 4.5, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld303-${name}`, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.9473, .8714, .7084, 1]);
  add('upper', [.96, .885, .70, 1]); add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]); add('slate', [.1221, .1779, .2016, 1]);
  add('canopy', B ? [.305, .39, .185, 1] : [.2831, .3663, .1812, 1]);
  add('door', kind ? (B ? [.09, .275, .29, 1] : [.1, .20, .31, 1]) : (B ? [.245, .135, .23, 1] : [.1384, .2623, .227, 1]));
  add('glass', [.3467, .624, .5583, 1]); add('brass', [.6172, .402, .1651, 1]);
  add('gold', [.6584, .4397, .147, 1]); add('metal', rgb(P.charcoal, .55));
  add('steel', rgb(P.steel, .53)); add('pipe', rgb(P.teal, .58)); add('dark', rgb(P.charcoal, .39));
  add('curtain', rgb(B ? P.lilac : P.ivory)); add('pot', rgb(B ? P.blush : P.clay, .85));
  add('soil', rgb(P.charcoal, .45)); add('leaf', rgb(P.sage, .48)); add('leafLight', rgb(P.mint, .62));
  add('lamp', rgb(P.butter)); add('blue', rgb(P.navy, .7));
  for (const [name, texture] of [['sign', 0], ['labels', 1], ['rooms', 2], ['wood', 3]]) add(name, [1, 1, 1, 1], { texture });

  box(M.stone, 0, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  box(M.trim, 0, .255, f.cz, f.bw + .018, .15, f.bd + .018);
  roof(M, f, row);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.44, f.front, f.ww, 1.78, 0, kind * 2 + (B ? 1 - i : i));
  window(M, f.right, 1.7, f.cz - .35, 1.13, 1.12, 90, -1);
  window(M, f.bw * .15, 1.66, f.back, 1.13, 1.05, 180, -1);
  canopy(M, f, kind);
  displayLights(M, f);
  entrance(M, f, row, kind);
  rearDoor(M, f);
  sculpture(M, f, kind);
  bench(M, f.wx[1], f.front + .57, 0, 1.2);
  plant(M, f.right - .26, f.front + .56, .95);
  plant(M, f.left + .3, f.front + .39, .8);
  plant(M, f.left + .62, f.back - .15, .58);
  notice(M, f.right, 1.56, f.cz + 1.1, 90, kind);
  notice(M, f.left, 1.45, f.cz - 1.24, -90, kind);
  exhibitionBoard(M, f, kind);
  utilities(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
