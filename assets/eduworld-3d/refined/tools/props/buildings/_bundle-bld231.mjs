import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld231-art.mjs';

const rgb = (color, scale = 1) => [...color.map(v => v / 255 * scale), 1];

// Start from the reviewed bld202 plan, with the C06 A's measured 2 cm shorter body.
// These dimensions retain the original canopy, terrace, rooftop box and roof ridges.
export function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.325;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.15);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    right: cx + bw / 2, left: cx - bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd],
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, points) {
  const u = points[1].map((v, i) => v - points[0][i]), v = points[2].map((q, i) => q - points[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), normal = n.map(x => x / len), indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(mat, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(M, f) {
  const hw = (f.bw + .5) / 2, hd = (f.bd + .5) / 2, e = 2.63, ridge = 3.28;
  const fl = [f.cx - hw, e, f.cz + hd], fr = [f.cx + hw, e, f.cz + hd];
  const bl = [f.cx - hw, e, f.cz - hd], br = [f.cx + hw, e, f.cz - hd];
  const rl = [f.cx - hw / 2, ridge, f.cz], rr = [f.cx + hw / 2, ridge, f.cz];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, f.cx, e, f.cz + s * (hd - .04), hw * 2, .12, .08);
    box(M.roof, f.cx + s * (hw - .04), e, f.cz, .08, .12, hd * 2 - .16);
  }
  box(M.roof, f.cx, 3.305, f.cz, hw, .05, .075);
  // Original narrow chimney and cream cap, the A model's 3.53 m landmark.
  const x = f.cx - .3 * f.bw, z = f.cz - .2 * f.bd;
  box(M.clay, x, 3.075, z, .25, .75, .3);
  box(M.trim, x, 3.49, z, .35, .08, .4);
  for (let i = 0; i < 3; i++) box(M.brickMortar, x, 3.16 + i * .105, z + .153, .25, .012, .012);
}

function terrace(M, f, h) {
  box(M.roof, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = 5.65;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const l = x - rw / 2, r = x + rw / 2, b = z - rd / 2, fr = z + rd / 2;
  face(M.roof, [[l, e, fr], [r, e, fr], [r, ridge, z], [l, ridge, z]]);
  face(M.roof, [[r, e, b], [l, e, b], [l, ridge, z], [r, ridge, z]]);
  face(M.roof, [[l, e, b], [l, 4.84, b], [l, 4.84, fr], [l, e, fr], [l, ridge, z]]);
  face(M.roof, [[r, e, fr], [r, 4.84, fr], [r, 4.84, b], [r, e, b], [r, ridge, z]]);
  for (const s of [-1, 1]) box(M.roof, x, 4.9, z + s * rd / 2, rw, .12, .09);
  cylinder(M.roof, x, ridge, z, h - ridge, rw, { axis: 'x', seg: 8, res: 10 });
  box(M.door, x + .1, 4.62, z + d / 2 + .015, .52, .43, .03);
  for (let i = 0; i < 4; i++) box(M.trim, x + .1, 4.48 + i * .085, z + d / 2 + .038, .44, .027, .016);
}

function canopy(M, f, kind) {
  const cd = f.B ? 1.35 : .9, cw = f.bw + (f.B ? .45 : .2), y = f.B ? 2.215 : 2.015;
  const z = f.front - (f.B ? .025 : .02) + cd / 2, edge = z + cd / 2;
  box(M.canopy, f.cx, y, z, cw, .13, cd);
  if (f.B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (cw / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
  }
  // The striped trim hangs below a full solid slab, leaving its original colour visible.
  box(M.canopy, f.cx, y - .09, edge - .018, cw, .05, .028);
  const n = Math.floor(cw / .33);
  for (let i = 0; i < n; i += 2) box(M.trim, f.cx - cw / 2 + (i + .5) * cw / n,
    y - .09, edge - .009, cw / n * .62, .05, .014);
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .55, (y + .065 + sy) / 2,
    sz - .022, .04, sy - y - .065, .04);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, { seg: 1, res: 5 });
  atlas(M.sign, f.cx, sy, sz + .05, 1.57, .65, '+z', [0, kind === 'canteen' ? 0 : 128, 512, 128], 512, 256);
}

function leaf(M, x, y, z, size = 1) {
  for (let i = 0; i < 4; i++) {
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x + (i % 2 ? .05 : -.05) * size,
      y + i * .035 * size, z, .16 * size, .065 * size, .1 * size, .028 * size, { seg: 1, res: 5 });
    transform(p, { rotY: i * 67, rotZ: (i % 2 ? 1 : -1) * 23, about: [x, y, z] });
  }
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.clay, x, floor + .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, floor + .25 * scale, z, .15 * scale, .04 * scale, { seg: 8, res: 10 });
  box(M.wood, x, floor + .34 * scale, z, .025, .18 * scale, .025);
  leaf(M, x, floor + .37 * scale, z, scale);
}

function window(M, x, y, z, w, h, facing, display = 'curtains') {
  const first = allParts().length;
  // A clean flat pane in the original opaque green, with displays inside its frame recess.
  box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .05, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .05, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .122, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .122, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .105, w + .09, .07, .19);
  const inner = w - .23;
  if (display === 'curtains') {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), .02, .077, .1, h - .2, .02);
    box(M.clay, w * .21, -h / 2 + .12, .079, .12, .13, .028);
    box(M.leaf, w * .21, -h / 2 + .23, .081, .19, .12, .025);
  } else {
    for (const yy of [-h * .32, h * .19]) box(M.wood, 0, yy, .083, inner, .035, .075);
    for (let i = 0; i < 3; i++) {
      const xx = (i - 1) * inner * .28;
      if (display === 'bowls') {
        for (let j = 0; j < 2; j++) box(j ? M.trim : M.clay, xx, -h * .32 + .06 + j * .045, .086, inner * .2 - j * .025, .04, .05);
        box(M.rice, xx, -h * .32 + .15, .086, inner * .14, .065, .035);
      } else {
        roundedBox(i % 2 ? M.sage : M.steel, xx, -h * .32 + .105, .087,
          inner * .18, .17, .045, .018, { seg: 1, res: 5 });
        box(M.trim, xx, -h * .32 + .2, .091, inner * .21, .023, .05);
        box(M.brass, xx, -h * .32 + .23, .087, .03, .04, .03);
      }
      box(i % 2 ? M.sage : M.butter, xx, h * .19 + .105, .082, inner * .15, .17, .04);
      box(M.trim, xx, h * .19 + .08, .107, inner * .11, .055, .009);
    }
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(first)) transform(p, { rotY, move: [x, y, z] });
}

function entry(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Unexpected C06 entrance normal');
  const bottom = .18, height = 1.58, center = bottom + height / 2;
  const depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, center, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .405, center, z - .025, .07, height, .09);
  }
  box(M.trim, x, bottom + height - .035, f.front + depth / 2, .88, .07, depth + .04);
  // The door leaf's exterior plane is exactly the catalog interaction point.
  box(M.door, x, center - .035, z - .03, .72, height - .07, .06);
  for (const s of [-1, 1]) box(M.brass, x + s * .225, center - .03, z + .009, .02, height - .28, .018);
  box(M.brass, x + .23, .93, z + .035, .03, .2, .035);
  box(M.tile, x, .04, z + .035, .96, .08, .32, { uv: .6 });
  box(M.trim, x, .115, z - .025, .84, .07, .2);
  box(M.roof, x, .155, z + .035, .61, .01, .12);
  atlas(M.labels, x - .02, 1.39, z + .007, .49, .09, '+z', [0, 40, 256, 40]);
  roundedBox(M.roof, x, 1.855, z - .025, .22, .16, .13, .018, { seg: 1, res: 5 });
  box(M.lamp, x, 1.85, z + .047, .14, .09, .018);
  const plate = kind === 'canteen' ? 0 : f.B ? 2 : 1;
  atlas(M.labels, x - .59, 1.68, f.front + .012, .25, .12, '+z', [plate * 85, 0, 85, 40]);
  // A wall-mounted ticket reader or cooking-class notice, in the gap by the entry.
  const tx = x + .59;
  roundedBox(M.trim, tx, 1.16, f.front + .075, .28, .43, .15, .018, { seg: 1, res: 5 });
  if (kind === 'canteen') {
    box(M.door, tx, 1.24, f.front + .158, .2, .11, .015);
    box(M.clay, tx + .07, 1.1, f.front + .158, .05, .06, .015);
    box(M.roof, tx - .04, 1.08, f.front + .158, .08, .018, .015);
  }
  atlas(M.labels, tx, kind === 'canteen' ? 1.02 : 1.17, f.front + .167,
    .24, .075, '+z', [kind === 'canteen' ? 0 : 128, 168, 128, 40]);
}

function rearDoor(M, f) {
  const x = f.cx - .29 * f.bw, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .365, .965, z - .04, .08, 1.57, .08);
  box(M.trim, x, 1.725, z - .04, .81, .05, .08);
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const dx of [-.21, 0, .21]) box(M.brass, x + dx, .9, z - .144, .018, 1.25, .012);
  box(M.brass, x - .2, .91, z - .17, .03, .17, .035);
  box(M.tile, x, .06, z - .12, .87, .12, .22, { uv: .6 });
  box(M.trim, x, .15, z - .065, .74, .06, .17);
  atlas(M.labels, x, 1.92, z - .01, .65, .14, '-z', [0, 80, 256, 40]);
  box(M.roof, x + .56, 1.65, z - .06, .15, .2, .12);
  box(M.lamp, x + .56, 1.65, z - .127, .1, .12, .014);
}

function utilities(M, f) {
  const y = f.B ? 2.9 : 2.01, z = f.cz - .015;
  for (const s of [-1, 1]) box(M.roof, f.right + .1, y - .245, z + s * .25, .2, .04, .045);
  roundedBox(M.trim, f.right + .115, y, z, .21, .45, .7, .022, { seg: 1, res: 5 });
  cylinder(M.roof, f.right + .228, y, z + .1, .158, .012, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, f.right + .237, y, z + .1, .062, .009, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) box(M.steel, f.right + .23, y - .11 + i * .07, z - .235, .012, .025, .13);
  box(M.trim, f.right + .022, y - .45, z - .27, .045, .46, .04);
  const top = f.B ? 4.24 : 2.6;
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .13);
    cylinder(M.pipe, x, (top + .15) / 2, f.back - .08, .035, top - .15, { seg: 8, res: 10 });
    for (let yy = .4; yy < top; yy += 1.2) box(M.roof, x, yy, f.back - .04, .09, .035, .08);
    cylinder(M.pipe, x, .15, f.back - .11, .035, .12, { axis: 'z', seg: 8, res: 10 });
  }
  for (let i = 0; i < 2; i++) {
    const x = f.cx + f.bw * .21 + i * .39;
    box(i ? M.sage : M.door, x, .23, f.back - .11, .3, .46, .19);
    box(M.roof, x, .48, f.back - .11, .33, .04, .21);
    atlas(M.labels, x, .27, f.back - .211, .2, .11, '-z', [i * 85, 208, 85, 48]);
  }
  if (f.B) {
    const x = f.cx + .24 * f.bw, z = f.cz - .17;
    box(M.roof, x, 4.31, z, .6, .1, .6);
    cylinder(M.steel, x, 4.64, z, .26, .56, { seg: 12, res: 10 });
    for (const yy of [4.4, 4.87]) cylinder(M.pipe, x, yy, z, .27, .04, { seg: 12, res: 10 });
    cylinder(M.steel, x, 4.955, z, .28, .07, { seg: 12, res: 10 });
    box(M.pipe, x + .32, 4.49, z, .13, .045, .045);
    box(M.pipe, x + .365, 4.4, z, .045, .22, .045);
    box(M.steel, f.cx + .22 * f.bw, 4.38, f.cz + .95, .64, .24, .42);
    box(M.roof, f.cx + .22 * f.bw, 4.515, f.cz + .95, .72, .03, .5);
  }
}

function windowBox(M, x, y, z, width, facing, flowers = false) {
  const first = allParts().length, depth = .16;
  // Two brackets run all the way to the wall and carry the trough's bottom.
  for (const s of [-1, 1]) box(M.roof, s * width * .33, -.1, .11, .035, .04, .22);
  box(M.wood, 0, -.06, .15, width, .04, depth);
  box(flowers ? M.clay : M.sage, 0, .015, .222, width, .11, .016);
  for (const s of [-1, 1]) box(flowers ? M.clay : M.sage, s * (width / 2 - .012), .015, .15, .024, .11, depth);
  box(M.leaf, 0, .027, .15, width - .05, .025, depth - .035);
  for (let i = -1; i <= 1; i++) {
    const xx = i * width * .28;
    box(M.leaf, xx, .12, .15, .018, .17, .018);
    for (const s of [-1, 1]) {
      const p = box(i % 2 ? M.leafLight : M.leaf, xx + s * .035, .13, .15, .11, .04, .07);
      transform(p, { rotZ: s * 28, about: [xx, .13, .15] });
    }
    if (flowers) roundedBox(M.butter, xx, .215, .15, .068, .065, .06, .018, { seg: 1, res: 5 });
  }
  for (const p of allParts().slice(first)) transform(p, { rotY: facing === '+x' ? 90 : 0, move: [x, y, z] });
}

function produceCrate(M, f) {
  const x = f.cx + .21 * f.bw - .49, z = f.back - .11;
  box(M.wood, x, .025, z, .37, .05, .18);
  for (const s of [-1, 1]) {
    box(M.wood, x + s * .17, .15, z, .03, .25, .18);
    for (let i = 0; i < 2; i++) box(M.wood, x, .09 + i * .1, z + s * .08, .31, .06, .02);
  }
  for (let i = -1; i <= 1; i++) roundedBox(i % 2 ? M.leafLight : M.sage,
    x + i * .095, .24, z, .09, .13, .13, .035, { seg: 1, res: 5 });
}

function street(M, f, kind) {
  // Preserve the original gold round table and two low square stools at the left display.
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  cylinder(M.post, x, .06, z, .26, .12, { seg: 12, res: 10 });
  cylinder(M.post, x, .41, z, .3, .58, { seg: 12, res: 10 });
  cylinder(M.brass, x, .665, z, .32, .07, { seg: 12, res: 10 });
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .525, .1775, z, .26, .355, .27);
    box(M.sage, x + s * .525, .37, z, .27, .03, .28);
  }
  // A small tray and condiment jar make the canteen table distinct from the herb table.
  box(M.tile, x, .71, z, .34, .02, .23, { uv: .6 });
  cylinder(kind === 'canteen' ? M.clay : M.sage, x + .07, .775, z, .055, .11, { seg: 8, res: 10 });
  if (kind !== 'canteen') leaf(M, x + .07, .86, z, .55);
  const bx = f.wx[1], bz = f.front + .38, width = Math.min(1.1, f.ww * .8);
  for (const s of [-1, 1]) {
    box(M.roof, bx + s * width * .36, .195, bz, .055, .39, .29);
    box(M.roof, bx + s * width * .36, .55, bz - .12, .04, .42, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, .42, bz - .105 + i * .1, width, .06, .085);
  for (let i = 0; i < 2; i++) box(M.wood, bx, .6 + i * .1, bz - .13, width, .075, .035);
  plant(M, f.right - .2, f.front + .4, .83);
  const ax = f.left + .36, az = f.front + .28;
  for (const s of [-1, 1]) box(M.wood, ax + s * .19, .37, az, .045, .74, .11);
  box(M.door, ax, .5, az + .04, .43, .43, .05);
  box(M.wood, ax, .285, az + .04, .5, .04, .14);
  atlas(M.labels, ax, .5, az + .071, .4, .35, '+z', [kind === 'canteen' ? 0 : 128, 120, 128, 48]);
}

export async function makeFoodBuilding(row, kind) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', rgb(kind === 'canteen' ? [220, 198, 154] : B ? [224, 192, 137] : [226, 201, 142]));
  add('trim', [.9473, .8714, .7084, 1]); add('plinth', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]);
  add('door', B ? [.1384, .2623, .227, 1] : [.105, .25, .16, 1]);
  add('brass', rgb(P.brass, .78)); add('steel', rgb(P.steel, .54)); add('pipe', rgb(P.teal, .56));
  add('curtain', rgb(B ? P.peach : P.butter)); add('clay', rgb(P.clay, .82));
  add('sage', rgb(P.sage, .76)); add('butter', rgb(P.butter, .86)); add('rice', rgb(P.cream, .92));
  add('leaf', rgb(P.sage, .4)); add('leafLight', rgb(P.mint, .55)); add('lamp', rgb(P.butter));
  add('brickMortar', rgb(P.sand, .75));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('tile', [1, 1, 1, 1], { texture: 3 });
  add('brick', [1, 1, 1, 1], { texture: 4 });

  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, B ? 2.155 : 1.405, f.cz, f.bw, B ? 3.95 : 2.45, f.bd);
  box(M.brick, f.cx, .295, f.cz, f.bw + .014, .23, f.bd + .014, { uv: 1.5 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f);
  canopy(M, f, kind);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, '+z',
    kind === 'canteen' && i === 0 ? 'bowls' : 'pots');
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75, '+z');
    for (const x of f.wx) windowBox(M, x, 3.16, f.front + .012, (.2 * f.bw + .13) * .65, '+z', kind === 'canteen');
  } else windowBox(M, f.right + .012, .59, f.sideZ[1], .59, '+x');
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .82, .98, '+x');
  entry(M, f, row, kind); rearDoor(M, f); utilities(M, f); street(M, f, kind);
  if (kind === 'kitchen') produceCrate(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
