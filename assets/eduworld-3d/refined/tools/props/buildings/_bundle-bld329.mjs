import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { lodgeTextures } from './_bundle-bld329-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const normal = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

// Dimensions measured from both source GLBs. The front porch has its own little
// gable, while only B's main roof is hipped. B's open timber frame is separate.
function form(row, B) {
  const bw = row.w - (B ? .5 : .45), bd = row.d - (B ? 1.675 : 1.27);
  const cz = B ? -.5875 : -.39, front = cz + bd / 2, back = cz - bd / 2;
  return { bw, bd, cz, front, back, top: B ? 3.13 : 2.53,
    wx: [-bw * .28, bw * .28], sideZ: [cz - bd * .27, cz + bd * .27] };
}

function face(material, vertices, occlude = true) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]], p[axes[1]]]), indices, ...(!occlude ? { decal: true } : {}),
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p);
  return p;
}

function atlas(mat, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function place(start, x, y, z, facing = '+z') {
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function gable(M, x, z, w, d, eave, ridge, capTop) {
  const l = x - w / 2, r = x + w / 2, b = z - d / 2, f = z + d / 2;
  // Thin roof skins must not occlude one another as solid bounding-box volumes.
  face(M.roof, [[l, eave, f], [r, eave, f], [r, ridge, z], [l, ridge, z]], false);
  face(M.roof, [[r, eave, b], [l, eave, b], [l, ridge, z], [r, ridge, z]], false);
  for (const s of [-1, 1]) {
    const xx = x + s * w / 2;
    const p = [[xx, eave - .05, b], [xx, eave - .05, f], [xx, ridge, z]];
    face(M.roof, s < 0 ? p : p.reverse(), false);
    box(M.roof, x, eave + .05, z + s * d / 2, w, .12, .09);
  }
  // A low solid ridge cap preserves the original highest point exactly.
  roundedBox(M.roof, x, (ridge + capTop) / 2, z, w, capTop - ridge, .1, .012, { seg: 1, res: 10 });
}

function hip(M, f, row) {
  const l = -f.bw / 2 - .2, r = -l, b = f.back - .2, fr = f.front + .2, e = 3.13;
  const ridgeHalf = (f.bw + .4) / 4;
  const rl = [-ridgeHalf, row.h, f.cz], rr = [ridgeHalf, row.h, f.cz];
  face(M.roof, [[l, e, fr], [r, e, fr], rr, rl], false);
  face(M.roof, [[r, e, b], [l, e, b], rl, rr], false);
  face(M.roof, [[l, e, b], [l, e, fr], rl], false);
  face(M.roof, [[r, e, fr], [r, e, b], rr], false);
  box(M.roof, 0, row.h - .01, f.cz, ridgeHalf * 2, .02, .035);
  for (const s of [-1, 1]) {
    box(M.roof, s * (f.bw / 2 + .2), e, f.cz, .1, .12, f.bd + .4);
    box(M.roof, 0, e, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .12, .1);
  }
}

function window(M, x, y, z, w, h, facing, kind = 0) {
  const start = allParts().length;
  box(M.glass, 0, 0, .078, w - .13, h - .13, .025);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .08);
    box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .08);
  }
  box(M.trim, 0, 0, .112, .035, h - .13, .024);
  box(M.trim, 0, -.045, .112, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  // A few shallow room silhouettes within the glazing, behind the outer mullions.
  for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .102), .02, .096, .065, h - .18, .008);
  if (kind === 1) {
    box(M.wood, 0, -h / 2 + .17, .098, w - .22, .025, .015);
    for (let i = 0; i < 3; i++) box([M.rust, M.navy, M.sage][i], (i - 1) * .12, -h / 2 + .25, .101, .08, .13, .01);
  } else if (kind === 2) {
    box(M.pot, w * .19, -h / 2 + .13, .102, .13, .13, .014);
    face(M.leaf, [[w * .19 - .1, -h / 2 + .2, .112], [w * .19 + .1, -h / 2 + .2, .112], [w * .19, -h / 2 + .4, .112]]);
  }
  place(start, x, y, z, facing);
}

function bench(M, x, y, z, w = 1.05, facing = '+z') {
  const start = allParts().length;
  for (const s of [-1, 1]) {
    box(M.iron, s * w * .35, .19, 0, .055, .38, .31);
    box(M.iron, s * w * .35, .52, -.13, .045, .44, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, 0, .405, -.115 + i * .105, w, .055, .085);
  for (let i = 0; i < 2; i++) box(M.wood, 0, .58 + i * .105, -.14, w, .075, .035);
  place(start, x, y, z, facing);
}

function fir(M, x, y, z, scale = 1) {
  cylinder(M.pot, x, y + .12 * scale, z, .15 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, y + .245 * scale, z, .164 * scale, .045 * scale, { seg: 8, res: 10 });
  box(M.wood, x, y + .37 * scale, z, .04, .35 * scale, .04);
  for (let tier = 0; tier < 3; tier++) {
    const bottom = y + (.29 + tier * .17) * scale, top = bottom + .34 * scale, r = (.24 - tier * .045) * scale;
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7, b = (i + 1) * Math.PI * 2 / 7;
      face(tier % 2 ? M.leafLight : M.leaf, [[x + Math.cos(a) * r, bottom, z + Math.sin(a) * r], [x, top, z], [x + Math.cos(b) * r, bottom, z + Math.sin(b) * r]]);
    }
  }
}

function skis(M, x, y, z, B) {
  const start = allParts().length, w = B ? 1.16 : .92;
  for (const s of [-1, 1]) box(M.wood, s * w / 2, .49, -.04, .055, .98, .12);
  for (const yy of [.12, .82]) box(M.wood, 0, yy, -.04, w + .11, .07, .12);
  for (let i = 0; i < (B ? 6 : 4); i++) {
    const xx = (i - (B ? 2.5 : 1.5)) * .155;
    const mat = [M.rust, M.rust, M.navy, M.navy, M.sage, M.sage][i];
    roundedBox(mat, xx, .68, .065, .09, 1.25, .035, .025, { seg: 1, res: 10 });
    const tip = roundedBox(mat, xx, 1.3, .1, .09, .16, .035, .023, { seg: 1, res: 10 });
    transform(tip, { rotX: 24, about: [xx, 1.22, .065] });
    box(M.trim, xx, .51, .091, .061, .1, .025);
    box(M.iron, xx, .76, .095, .068, .11, .03);
  }
  for (const dx of [-w / 2 - .09, w / 2 + .09]) {
    box(M.steel, dx, .67, .075, .015, 1.28, .015);
    box(M.iron, dx, 1.27, .075, .028, .13, .025);
  }
  place(start, x, y, z);
}

function entry(M, f, row, B) {
  const x = row.entrance.x;
  // The A interaction marker is 0.175 m outside its own centered footprint.
  // Keep the door on that approach axis, as near the marker as the exact bounds allow.
  const z = Math.min(row.entrance.z, row.d / 2 - .045), y = .94, h = 1.52;
  const depth = z - f.front;
  // Lightweight glazed storm lobby beneath the retained porch, not a new roof.
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .415, y, z, .05, h, .07);
    box(M.trim, x + s * .415, y, f.front + .015, .05, h, .03);
    box(M.trim, x + s * .415, 1.65, f.front + depth / 2, .05, .06, depth);
    box(M.trim, x + s * .415, .24, f.front + depth / 2, .05, .06, depth);
    box(M.glass, x + s * .415, y, f.front + depth / 2, .023, 1.31, depth - .06);
    box(M.trim, x + s * .415, y, f.front + depth / 2, .035, 1.31, .035);
    box(M.trim, x + s * .415, y, f.front + depth / 2, .035, .035, depth - .06);
  }
  box(M.trim, x, 1.675, z, .88, .05, .07);
  box(M.door, x, .9, z - .025, .77, 1.44, .05);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .175, 1.18, z + .006, .24, .61, .012);
    box(M.brass, x + s * .28, .9, z + .015, .016, 1.22, .012);
  }
  box(M.brass, x + .27, .87, z + .031, .025, .24, .016);
  for (const yy of [.77, .97]) box(M.brass, x + .27, yy, z + .02, .025, .02, .036);
  box(M.plinth, x, .04, z - .115, .98, .08, .32);
  box(M.trim, x, .115, z - .16, .88, .07, .25);
  box(M.trim, x, .17, z - .06, .8, .04, .1);
  box(M.trim, x, .18, z - .015, .88, .04, .12);
  atlas(M.labels, x - .06, .64, z + .003, .46, .075, '+z', [0, 42, 256, 38]);
  // Door light and number remain anchored to the masonry behind the storm screen.
  box(M.iron, x + .62, 1.62, f.front + .065, .15, .23, .13);
  box(M.lamp, x + .62, 1.62, f.front + .138, .105, .15, .024);
  box(M.iron, x + .62, 1.75, f.front + .085, .19, .035, .17);
  box(M.door, x - .62, 1.56, f.front + .018, .28, .115, .036);
  atlas(M.labels, x - .62, 1.56, f.front + .04, .255, .09, '+z', [B ? 128 : 0, 0, 128, 40]);
  // Keep the source's wall sign, with its small alpine-flower badge.
  for (const s of [-1, 1]) box(M.post, s * .6, 2.075, f.front + .035, .04, .55, .08);
  box(M.door, 0, 2.075, f.front + .1, 1.8, .75, .09);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    cylinder(M.trim, Math.sin(a) * .13, 2.07 + Math.cos(a) * .13, f.front + .165, .08, .025, { axis: 'z', seg: 8, res: 10 });
  }
  cylinder(M.brass, 0, 2.07, f.front + .19, .06, .024, { axis: 'z', seg: 8, res: 10 });
}

function porch(M, f, row, B) {
  box(M.deck, 0, .115, f.front + .45, f.bw + .25, .13, .9, { uv: 1.5 });
  for (const s of [-1, 1]) box(M.post, s * (f.bw / 2 + .025), 1.13, f.front + .82, .09, 1.9, .09);
  gable(M, 0, f.front + .45, f.bw + .45, 1.06, 1.98, 2.43, 2.4983);
  for (const s of [-1, 1]) box(M.post, s * (f.bw / 2 + .025), 1.98, f.front + .81, .12, .09, .2);
  if (B) {
    for (const x of [-f.bw / 2, -f.bw * .1]) for (const z of [f.front + .05, f.front + 1.35]) {
      box(M.deck, x, 1.075, z, .09, 2.15, .09);
    }
    for (let i = 0; i < 7; i++) {
      const x = -f.bw / 2 + i * (f.bw * .4) / 6;
      box(M.post, x, 2.195, f.front + .7, .065, .09, 1.45);
    }
  }
  // A readable name plate is bolted to the front fascia at the source sign height.
  const sz = f.front + .985, sy = 2.22;
  for (const s of [-1, 1]) box(M.brass, s * 1.03, 2.12, sz - .025, .035, .26, .04);
  roundedBox(M.door, 0, sy, sz, 3.04, .49, .04, .018, { seg: 1, res: 10 });
  atlas(M.sign, 0, sy, sz + .024, 2.96, .43, '+z', [0, B ? 128 : 0, 512, 128], 512, 256);
  bench(M, f.wx[1], .18, f.front + .42, B ? 1.23 : 1.08);
  skis(M, f.wx[0], .18, f.front + .3, B);
  box(M.iron, f.wx[0], .195, f.front + .58, .66, .03, .25);
  for (let i = 0; i < 4; i++) {
    const x = f.wx[0] + (i - 1.5) * .14;
    box(i < 2 ? M.rust : M.navy, x, .26, f.front + .6, .105, .1, .19);
    box(i < 2 ? M.rust : M.navy, x, .35, f.front + .56, .09, .17, .1);
  }
  if (B) {
    const x = -f.bw * .3, z = f.front + 1.33;
    for (const s of [-1, 1]) box(M.brass, x + s * f.bw * .4 / 6, 2.12, z, .025, .12, .03);
    roundedBox(M.door, x, 1.99, z, 1.19, .23, .04, .012, { seg: 1, res: 10 });
    atlas(M.labels, x, 1.99, z + .024, 1.12, .19, '+z', [0, 156, 256, 50]);
  } else {
    box(M.trim, f.wx[0], 1.755, f.front + .024, .99, .16, .048);
    atlas(M.labels, f.wx[0], 1.755, f.front + .052, .93, .12, '+z', [0, 80, 256, 40]);
  }
  fir(M, f.bw / 2 - .28, .18, f.front + .37, .8);
  // Wall-mounted trail map has a timber frame and a short shade hood.
  const x = f.bw / 2 + .028, z = f.cz - .05;
  box(M.wood, x + .009, 1.29, z, .078, .86, .67);
  atlas(M.map, x + .052, 1.29, z, .59, .77, '+x', [0, 0, 256, 256]);
  box(M.roof, x + .059, 1.77, z, .18, .055, .75);
}

function utilities(M, f, B) {
  // Gutters and clipped downpipes, kept within the source eave envelope.
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .12), z = f.back - .105;
    cylinder(M.pipe, x, (f.top + .17) / 2, z, .032, f.top - .17, { seg: 8, res: 10 });
    for (const yy of [.42, 1.48, f.top - .17]) box(M.iron, x, yy, f.back - .063, .08, .035, .126);
    cylinder(M.pipe, x, .17, f.back - .145, .032, .12, { axis: 'z', seg: 8, res: 10 });
  }
  const x = -f.bw / 2, acY = B ? 1.99 : 1.84, z = f.cz + .03;
  for (const s of [-1, 1]) box(M.iron, x - .075, acY - .25, z + s * .245, .15, .04, .045);
  roundedBox(M.trim, x - .088, acY, z, .176, .45, .7, .025, { seg: 1, res: 10 });
  cylinder(M.iron, x - .183, acY, z - .11, .145, .012, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, x - .191, acY, z - .11, .055, .008, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) box(M.steel, x - .182, acY - .12 + .08 * i, z + .21, .012, .021, .15);
  box(M.trim, x - .022, acY - .41, z + .29, .044, .42, .04);
  // Low vent emerges from the rear slope and stays below the existing ridge.
  const ventZ = f.cz - .95, roofY = B ? 3.94 : 3.33;
  box(M.roof, .87, roofY, ventZ, .3, .26, .3);
  box(M.steel, .87, roofY + .145, ventZ, .38, .04, .37);
  for (let i = 0; i < 3; i++) box(M.iron, .87, roofY - .07 + i * .06, ventZ - .155, .22, .019, .014);
  // A genuine rear service door, with projecting trim, leaf, handle and two steps.
  const dx = 0, dz = f.back - .04;
  for (const s of [-1, 1]) box(M.trim, dx + s * .37, .95, dz, .055, 1.54, .08);
  box(M.trim, dx, 1.69, dz, .795, .06, .08);
  box(M.door, dx, .91, dz - .022, .66, 1.46, .055);
  box(M.brass, dx - .22, .89, dz - .066, .025, .2, .03);
  box(M.plinth, dx, .04, f.back - .13, .89, .08, .21);
  box(M.trim, dx, .12, f.back - .075, .78, .08, .15);
  atlas(M.labels, 0, 1.45, dz - .054, .45, .1, '-z', [0, 120, 256, 36]);
  box(M.iron, .56, 1.55, f.back - .055, .13, .19, .11);
  box(M.lamp, .56, 1.55, f.back - .118, .085, .12, .018);
  for (let i = 0; i < 2; i++) {
    const bx = f.bw / 2 - .69 + i * .34;
    roundedBox(i ? M.sage : M.navy, bx, .23, f.back - .1, .27, .46, .18, .018, { seg: 1, res: 10 });
    box(M.iron, bx, .478, f.back - .1, .29, .035, .2);
    atlas(M.labels, bx, .3, f.back - .197, .21, .06, '-z', [i * 128, 208, 128, 48]);
  }
}

export default async function make(row) {
  const B = row.short.includes('-b-'), f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.70, .455, .17, 1] : [.65, .41, .13, 1]);
  add('trim', [.947, .871, .708, 1]);
  add('plinth', [.578, .521, .413, 1]);
  add('roof', [.122, .178, .202, 1]);
  add('post', [.314, .136, .063, 1]);
  add('door', B ? [.075, .17, .245, 1] : [.138, .262, .227, 1]);
  add('glass', [.347, .624, .558, 1]);
  add('curtain', rgb(B ? P.peach : P.cream));
  add('deck', [.8, .58, .3, 1], { texture: 3 });
  add('wood', [.72, .5, .27, 1], { texture: 3 });
  add('iron', rgb(P.charcoal, .4)); add('steel', rgb(P.steel, .52));
  add('brass', [.658, .44, .147, 1]); add('pipe', rgb(P.teal, .5));
  add('lamp', rgb(P.butter)); add('pot', rgb(P.clay, .74));
  add('leaf', [.14, .29, .12, 1]); add('leafLight', [.25, .4, .17, 1]);
  add('rust', rgb(P.clay, .75)); add('navy', rgb(P.navy, .65)); add('sage', rgb(P.sage, .65));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  add('map', [1, 1, 1, 1], { texture: 2 });

  box(M.plinth, 0, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(M.wall, 0, (f.top + .18) / 2, f.cz, f.bw, f.top - .18, f.bd);
  if (B) hip(M, f, row);
  else gable(M, 0, f.cz, f.bw + .4, f.bd + .4, 2.43, 3.83, row.h);

  for (let i = 0; i < 2; i++) window(M, f.wx[i], B ? 1.16375 : 1.185, f.front, .77, B ? .8675 : .91, '+z', i + 1);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    window(M, s * f.bw / 2, 1.145, f.sideZ[i], .73, .83, s > 0 ? '+x' : '-x', i ? 2 : 0);
    if (B) window(M, s * f.bw / 2, 2.62, f.sideZ[i], .73, .83, s > 0 ? '+x' : '-x', i ? 1 : 0);
  }
  if (B) for (const x of f.wx) window(M, x, 2.63875, f.front, .77, .8675, '+z', 1);
  for (const s of [-1, 1]) window(M, s * f.bw * .25, 1.22, f.back, .73, .78, '-z', s > 0 ? 1 : 2);
  porch(M, f, row, B);
  entry(M, f, row, B);
  utilities(M, f, B);
  return { materials, textures: await lodgeTextures(), bake: { strength: .15, far: .45 } };
}
