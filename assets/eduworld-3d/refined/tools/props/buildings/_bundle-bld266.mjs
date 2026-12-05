import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld266-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Starts with bld202's form(row, B), using the C16 originals' measured deeper porch.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = -.625;
  const bw = row.w - (B ? .775 : .5), bd = row.d - 1.75;
  return { cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: { x: cx - .25 * bw, z: cz - .2 * bd, w: .36 * bw, d: .55 * bd } };
}

function face(material, vertices, uv = 1.5) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), normal = n.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] / uv, (p[2] + p[1]) / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function foliage(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...normal);
      normals.push(...normal.map(v => v / len)); uvs.push(j / seg, ring / 4);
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
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, row.h, z], rr = [x + hw / 2, row.h, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
}

function terrace(M, f, row) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.upper, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.upper, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const r = f.room;
  box(M.stone, r.x, 4.22, r.z, r.w + .15, .16, r.d + .15);
  box(M.upper, r.x, 4.625, r.z, r.w, .65, r.d);
  prism(M.roof, M.slate, r.x, 4.95, r.z, r.w + .4, r.d + .4, .7,
    { ridge: 'x', slab: .11, res: 0, uv: 1.5 });
  for (const s of [-1, 1]) box(M.slate, r.x, 4.895, r.z + s * (r.d / 2 + .2), r.w + .4, .11, .09);
  cylinder(M.slate, r.x, 5.65, r.z, row.h - 5.65, r.w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, r.x, 4.6, r.z + r.d / 2 + .016, .48, .5, .032);
  for (const s of [-1, 1]) box(M.trim, r.x + s * .26, 4.6, r.z + r.d / 2 + .024, .04, .55, .048);
  box(M.brass, r.x + .16, 4.6, r.z + r.d / 2 + .047, .025, .07, .025);
}

function window(M, x, y, z, w, h, angle, scene = -1) {
  local(x, y, z, angle, () => {
    // Original 65 mm frame, 35 mm glazing bars, and a single flat jade pane.
    box(M.glass, 0, 0, .092, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .0325, .065, h, .1);
      box(M.trim, 0, s * (h / 2 - .0325), .0325, w - .13, .065, .1);
    }
    box(M.trim, 0, 0, .118, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .118, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .095, w + .09, .07, .21);
    if (scene >= 0) {
      // Flat room illustrations keep opaque original glass clean, with furnishings visible.
      atlas(M.rooms, 0, 0, .115, w - .13, h - .13, '+z', [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128]);
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .11), .015, .115, .06, h - .17, .008);
      box(M.pot, w * .23, -h / 2 + .13, .115, .12, .12, .008);
      foliage(M.leaf, w * .23, -h / 2 + .24, .115, .08, .095, .006);
    }
  });
}

function canopy(M, f, B, row, kind) {
  const y = B ? 2.215 : 2.015, depth = B ? 1.35 : .9, w = f.bw + (B ? .45 : .2);
  const z = f.front - (B ? .025 : .02) + depth / 2;
  box(M.canopy, f.cx, y, z, w, .13, depth);
  // A solid, full-depth porch slab, measured at 1.40 m on all C16 originals.
  box(M.green, f.cx, 1.965, f.front + .8, 1.35, .13, 1.4);
  for (const s of [-1, 1]) {
    box(M.brass, f.cx + s * .49, 1.83, f.front + .19, .035, .18, .2);
    if (B) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + depth / 2 - .1, .1, 2.15, .1);
  }
  if (B) {
    // Same wraparound outline, with a notch where the two original slabs meet.
    // Disjoint top faces avoid coplanar overlaps at the front-right corner.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
    for (let i = 0; i < Math.floor((f.bd + .25) / .36); i++) {
      decal(M.trim, f.right + .45, y + .068, f.back - .08 + i * .36, .12, .052, 'up');
    }
  }
  const stripes = Math.floor(w / .34);
  for (let i = 0; i < stripes; i++) {
    decal(M.trim, f.cx - w / 2 + (i + .5) * w / stripes, y, z + depth / 2 + .003, .055, .065, '+z');
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) {
    box(M.metal, f.cx + s * .58, (y + .065 + sy - .28) / 2, sz, .035, sy - .28 - y - .065, .035);
    box(M.metal, f.cx + s * .58, sy - .26, (f.front + sz) / 2, .035, .035, sz - f.front + .04);
  }
  roundedBox(M.signEdge, f.cx, sy, sz, 1.65, .75, .09, .018, soft);
  atlas(M.sign, f.cx, sy, sz + .051, 1.57, .67, '+z', [kind * 256, B ? 128 : 0, 256, 128], 512, 256);
  // The simple cream triangle and golden roundel remain as a wall emblem beside the door.
  const ex = f.wx[1], ez = f.front + .213;
  face(M.trim, [[ex - .11, 1.79, ez], [ex + .11, 1.79, ez], [ex, 1.988, ez]]);
  box(M.trim, ex, 1.84, f.front + .104, .04, .035, .215);
  cylinder(M.brass, ex + .07, 1.956, ez + .022, .038, .025, { axis: 'z', seg: 10, res: 8 });
}

function entry(M, f, row, kind, B) {
  const x = row.entrance.x, edge = Math.min(row.d / 2, row.entrance.z), leaf = edge - .075;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('C16 door must face +z');
  // Entrance markers are 0.10 m beyond the footprint. The frame meets that edge,
  // aligned with the marker; short returned jambs connect it to the old facade.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, .99, (f.front + edge - .1) / 2, .07, 1.62, edge - .1 - f.front);
    box(M.trim, x + s * .405, .99, edge - .06, .07, 1.7, .12);
  }
  box(M.trim, x, 1.8, (f.front + edge) / 2, .88, .08, edge - f.front);
  box(M.door, x, .955, leaf - .03, .74, 1.59, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .23, .965, leaf + .008, .018, 1.34, .016);
  box(M.brass, x + .255, .95, leaf + .034, .027, .19, .04);
  for (const y of [.88, 1.02]) box(M.brass, x + .255, y, leaf + .016, .027, .025, .045);
  box(M.stone, x, .04, edge - .19, 1.0, .08, .38);
  box(M.trim, x, .12, edge - .23, .91, .08, .3);
  box(M.dark, x, .166, edge - .22, .63, .012, .21);
  atlas(M.labels, x, 1.38, leaf + .017, .53, .075, '+z', [0, 80, 256, 40]);
  box(M.metal, x + .47, 1.64, edge - .09, .13, .2, .14);
  box(M.lamp, x + .47, 1.64, edge - .014, .087, .135, .012);
  const ax = f.cx + .58;
  box(M.signEdge, ax, 1.7, f.front + .024, .3, .16, .048);
  atlas(M.labels, ax, 1.7, f.front + .054, .28, .12, '+z', [(B ? 1 : 0) * 128, kind * 40, 128, 40]);
  // Programme notice is fixed to the wall; it never blocks the entrance corridor.
  box(M.wood, f.cx - .58, 1.48, f.front + .035, .27, .34, .07);
  atlas(M.labels, f.cx - .58, 1.48, f.front + .076, .235, .28, '+z', [66, 152, 190, 64]);
  if (kind) {
    box(M.signEdge, x + .47, 1.25, edge - .034, .16, .2, .05);
    atlas(M.labels, x + .47, 1.25, edge - .004, .14, .17, '+z', [0, 152, 64, 64]);
  }
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .1, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .035, .08, 1.57, .1);
    box(M.trim, 0, 1.71, .035, .81, .08, .1);
    for (const s of [-1, 0, 1]) box(M.brass, s * .2, .905, .143, .018, 1.25, .012);
    box(M.brass, .2, .93, .174, .028, .16, .04);
    box(M.stone, 0, .045, .115, .88, .09, .23);
    box(M.trim, 0, .135, .08, .76, .09, .16);
    atlas(M.labels, 0, 1.91, .008, .58, .13, '+z', [0, 120, 256, 32]);
    box(M.metal, -.55, 1.73, .045, .18, .2, .09);
    box(M.lamp, -.55, 1.73, .098, .12, .12, .016);
  });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .26 * scale, z, .155 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .281 * scale, z, .126 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .39 * scale, z, .025, .25 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * scale, (.44 + i * .055) * scale,
      z + Math.sin(a) * .05 * scale, .13 * scale, .14 * scale, .11 * scale);
  }
}

function bench(M, x, z, width = 1.12) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, .205, z, .055, .41, .3);
    box(M.metal, x + s * width * .36, .59, z - .12, .045, .39, .045);
    box(M.metal, x + s * width * .41, .6, z, .045, .035, .32);
    box(M.metal, x + s * width * .41, .51, z + .11, .04, .18, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .435, z - .11 + i * .105, width, .05, .085);
  for (const y of [.59, .72]) box(M.wood, x, y, z - .12, width, .09, .035);
}

function utilities(M, f, B) {
  const y = B ? 2.95 : 1.86, z = f.cz + .14, left = f.left;
  for (const s of [-1, 1]) {
    box(M.metal, left - .11, y - .255, z + s * .25, .22, .04, .045);
    box(M.metal, left - .025, y - .16, z + s * .25, .05, .2, .045);
  }
  roundedBox(M.trim, left - .115, y, z, .21, .46, .7, .025, soft);
  cylinder(M.dark, left - .227, y, z - .11, .16, .014, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.steel, left - .239, y, z - .11, .055, .012, { axis: 'x', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, left - .24, y + i * .05, z - .11, .015, .014, .26);
  for (let i = 0; i < 5; i++) box(M.metal, left - .227, y - .14 + i * .07, z + .23, .012, .018, .14);
  box(M.pipe, left - .025, y - .44, z + .29, .05, .36, .04);
  const top = B ? 4.17 : 2.6;
  box(M.slate, f.cx, top - .02, f.back - .18, f.bw + .2, .07, .08);
  for (const x of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, x, (top + .12) / 2, f.back - .07, .033, top - .12, { seg: 8, res: 8 });
    box(M.pipe, x, top - .055, f.back - .13, .066, .066, .18);
    for (const yy of [.38, 1.5, top - .2]) box(M.metal, x, yy, f.back - .038, .085, .035, .076);
    box(M.pipe, x, .12, f.back - .1, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .44 - i * .37, bz = f.back - .12;
    box(i ? M.leafLight : M.signEdge, x, .23, bz, .28, .46, .19);
    box(M.metal, x, .475, bz, .3, .035, .21);
    atlas(M.labels, x, .29, bz - .103, .2, .065, '-z', [i * 128, 216, 128, 40]);
  }
  if (B) {
    const tx = f.right - .64, tz = f.cz - .25;
    for (const s of [-1, 1]) box(M.metal, tx + s * .17, 4.32, tz, .045, .12, .38);
    cylinder(M.steel, tx, 4.65, tz, .25, .55, { seg: 10, res: 8 });
    for (const yy of [4.42, 4.87]) cylinder(M.pipe, tx, yy, tz, .263, .03, { seg: 10, res: 8 });
    cylinder(M.steel, tx, 4.96, tz, .27, .06, { seg: 10, res: 8 });
    box(M.pipe, tx + .3, 4.5, tz, .12, .04, .04);
    box(M.pipe, tx + .34, 4.39, tz, .04, .24, .04);
    box(M.steel, f.cx + .35, 4.36, f.front - .23, .6, .2, .42);
    box(M.slate, f.cx + .35, 4.48, f.front - .23, .66, .04, .48);
    for (let i = 0; i < 4; i++) box(M.metal, f.cx + .35, 4.3 + i * .035, f.front - .012, .47, .012, .016);
  } else {
    const vz = f.cz - .8, vy = 2.63 + .7 * (1 - .8 / ((f.bd + .4) / 2));
    cylinder(M.steel, f.cx + .7, vy + .095, vz, .075, .24, { seg: 8, res: 8 });
    cylinder(M.slate, f.cx + .7, vy + .23, vz, .12, .045, { seg: 8, res: 8 });
  }
}

function flowerBox(M, x, z, alternate = false) {
  const w = .62;
  for (const s of [-1, 1]) box(M.metal, x + s * .21, 3.06, z + .065, .035, .15, .13);
  box(M.pot, x, 3.15, z + .11, w, .16, .22);
  box(M.soil, x, 3.234, z + .11, w - .05, .008, .17);
  for (let i = -1; i <= 1; i++) {
    foliage(M.leaf, x + i * .18, 3.29, z + .11, .095, .095, .075);
    cylinder(alternate ? M.lilac : M.flower, x + i * .18, 3.39, z + .11, .043, .04, { seg: 6, res: 8 });
  }
}

export async function makeCentre(row, kind = 0) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  // Measured original linear cream, with a slightly warmer shade on B.
  add('wall', B ? [.86316, .77082, .59383, 1] : [.86316, .77582, .60383, 1]);
  add('upper', [.86316, .77582, .60383, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('skirt', [1, 1, 1, 1], { texture: 5 });
  add('slate', [.12214, .17789, .20156, 1]); add('roof', [1, 1, 1, 1], { texture: 3 });
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('green', [.28315, .36625, .18116, 1]); add('post', [.6172, .402, .1651, 1]);
  add('door', kind ? [.085, .205, .29, 1] : [.13843, .26225, .22697, 1]);
  add('signEdge', kind ? [.085, .205, .29, 1] : [.13843, .26225, .22697, 1]);
  add('glass', [.346704, .62396, .55834, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('wood', [1, 1, 1, 1], { texture: 4 }); add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 }); add('rooms', [1, 1, 1, 1], { texture: 2 });
  add('metal', rgba(P.charcoal, .43)); add('steel', rgba(P.steel, .5)); add('pipe', rgba(P.teal, .53));
  add('pot', rgba(P.clay, .72)); add('soil', rgba(WOODS.walnut.base, .27));
  add('leaf', rgba(P.sage, .4)); add('leafLight', rgba(P.mint, .58));
  add('curtain', rgba(kind ? P.lilac : P.butter)); add('lilac', rgba(P.lilac));
  add('flower', rgba(B ? P.peach : P.butter)); add('lamp', rgba(P.butter)); add('dark', rgba(P.charcoal, .32));

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (top + .18) / 2, f.cz, f.bw, top - .18, f.bd, { res: .75 });
  // Masonry is confined to the skirt. Large cream plaster walls remain perfectly flat.
  box(M.skirt, f.cx, .29, f.cz, f.bw + .012, .22, f.bd + .012, { uv: 1.6 });
  if (B) terrace(M, f, row); else hipRoof(M, f, row);
  canopy(M, f, B, row, kind);
  f.wx.forEach((x, i) => window(M, x, 1.155, f.front, f.ww, 1.21, 0, kind + ((i === 0 ? B : !B) ? 2 : 0)));
  for (const z of f.sideZ) window(M, f.right, 1.14, z, .78, .98, 90);
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front, .2 * f.bw + .13, .75, 0);
    flowerBox(M, f.wx[0], f.front, !!kind);
    flowerBox(M, f.wx[1], f.front, !kind);
  }
  entry(M, f, row, kind, B); rearDoor(M, f); utilities(M, f, B);
  bench(M, f.wx[0], f.front + .45, Math.min(1.12, f.ww * .88));
  plant(M, f.left + .22, f.front + .57, B ? 1.02 : .88);
  plant(M, f.right - .21, f.front + .59, .78);

  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - target[k]) > 1e-6) {
    throw Error(`C16 exact bounds axis ${k}: ${min[k]} .. ${max[k]} (expected ${target[k]})`);
  }
  // The first comparison showed the default .55 bake greying nested cream walls.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export async function makeElder(row) { return makeCentre(row, 0); }
export async function makeAccess(row) { return makeCentre(row, 1); }
