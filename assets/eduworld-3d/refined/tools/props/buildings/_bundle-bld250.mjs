import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { clinicTextures } from './_bundle-bld250-art.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const normal = v => { const l = Math.hypot(...v); return v.map(n => n / l); };

// Measured on all four originals: the entrance canopy, rather than the wall,
// defines the front extent. The altered buildings share the same plan formula.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = -.625, bw = row.w - (B ? .775 : .5), bd = row.d - 1.75;
  return { cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    wx: [cx - bw * .31, cx + bw * .3], ww: bw * .24 + .13,
    uw: bw * .2 + .13, sideZ: [cz - bd * .27, cz + bd * .22],
    rearX: cx - bw * .29, room: [cx - bw * .25, cz - bd * .2, bw * .36, bd * .55] };
}

function face(material, vertices, uv = 1) {
  const a = vertices[0], u = vertices[1].map((v, i) => v - a[i]), v = vertices[2].map((n, i) => n - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n), uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function leaf(material, x, y, z, rx, ry, rz) {
  const vertices = [[x, y + ry, z], [x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz], [x, y - ry, z]];
  for (let i = 0; i < 4; i++) {
    face(material, [vertices[0], vertices[1 + i], vertices[1 + (i + 1) % 4]]);
    face(material, [vertices[5], vertices[1 + (i + 1) % 4], vertices[1 + i]]);
  }
}

function hipRoof(M, f, height) {
  const x = f.cx, z = f.cz, hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, height, z], rr = [x + hw / 2, height, z];
  face(M.roof, [fl, fr, rr, rl], 1.5); face(M.roof, [br, bl, rl, rr], 1.5);
  face(M.roof, [bl, fl, rl], 1.5); face(M.roof, [fr, br, rr], 1.5);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, height - .018, z, hw, .036, .065);
}

function rooftopRoom(M, f, height) {
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, back = z - rd / 2, front = z + rd / 2, e = 4.95, ridge = 5.65;
  face(M.roof, [[xl, e, front], [xr, e, front], [xr, ridge, z], [xl, ridge, z]], 1.5);
  face(M.roof, [[xr, e, back], [xl, e, back], [xl, ridge, z], [xr, ridge, z]], 1.5);
  face(M.slate, [[xl, e, back], [xl, 4.85, back], [xl, 4.85, front], [xl, e, front], [xl, ridge, z]]);
  face(M.slate, [[xr, e, front], [xr, 4.85, front], [xr, 4.85, back], [xr, e, back], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.slate, x, 4.9, z + s * rd / 2, rw, .12, .09);
  box(M.slate, x, height - .04, z, rw, .08, .1);
  box(M.door, x, 4.57, z + d / 2 + .016, .43, .43, .032);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.44 + i * .075, z + d / 2 + .039, .34, .027, .014);
}

function pane(M, x, y, z, w, h, facing = '+z', display = 'curtains', kind = 0) {
  const start = allParts().length;
  // Flat original green glass, with objects between the recessed pane and rails.
  box(M.glass, 0, 0, .059, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .112, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .112, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  if (display === 'curtains') {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .025, .083, .07, h - .19, .016);
    box(M.pot, w * .24, -h / 2 + .14, .087, .12, .13, .023);
    leaf(M.leaf, w * .24, -h / 2 + .28, .088, .1, .12, .012);
  } else {
    const posterRect = kind === 0 ? [0, 0, 128, 128] : kind === 1 ? [128, 0, 128, 128] : [0, 128, 128, 128];
    // A small health poster and a waiting-room shelf leave the glazing legible.
    box(M.cream, -w * .23, h * .13, .084, w * .3, h * .42, .018);
    atlas(M.posters, -w * .23, h * .13, .095, w * .29, h * .4, '+z', posterRect);
    box(M.wood, 0, -h * .3, .085, w - .22, .034, .035);
    for (let i = 0; i < 3; i++) {
      box([M.mint, M.coral, M.butter][i], w * .12 + i * w * .12, -h * .19, .087, w * .09, h * (.15 + i % 2 * .05), .024);
      box(M.cream, w * .12 + i * w * .12, -h * .19, .103, w * .045, .035, .005);
    }
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .13 * scale, z, .135 * scale, .26 * scale, { seg: 8, res: 5 });
  cylinder(M.trim, x, floor + .25 * scale, z, .146 * scale, .04 * scale, { seg: 8, res: 5 });
  box(M.wood, x, floor + .37 * scale, z, .023, .29 * scale, .023);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .075 * scale, floor + (.39 + i % 2 * .12) * scale, z + Math.sin(a) * .075 * scale, .115 * scale, .16 * scale, .08 * scale);
  }
}

function lamp(M, x, y, z, facing = '+z') {
  const start = allParts().length;
  box(M.dark, 0, 0, .042, .13, .21, .084);
  box(M.lamp, 0, 0, .09, .09, .135, .018);
  box(M.dark, 0, .12, .075, .19, .035, .15);
  for (const p of allParts().slice(start)) transform(p, { rotY: facing === '-z' ? 180 : 0, move: [x, y, z] });
}

function entry(M, f, row, kind) {
  const x = row.entrance?.x ?? f.cx, end = row.d / 2;
  // Catalog interaction coordinates are 10 cm outside the model. Keep the
  // complete threshold inside the bounds, on that same +z approach axis.
  const doorZ = Math.min(row.entrance?.z ?? end, end - .095), depth = doorZ - f.front, h = 1.7, y0 = .14, cy = y0 + h / 2;
  for (const s of [-1, 1]) {
    // A light storm porch under the existing green canopy. Only these new
    // side panes are translucent; all original windows remain opaque green.
    for (const zz of [f.front + .025, doorZ - .025]) box(M.trim, x + s * .425, cy, zz, .065, h, .065);
    box(M.clearGlass, x + s * .425, cy, f.front + depth / 2, .018, h - .14, depth - .09);
    for (const yy of [y0 + .035, y0 + h - .035]) box(M.door, x + s * .425, yy, f.front + depth / 2, .068, .07, depth);
    box(M.door, x + s * .425, .77, f.front + depth / 2, .027, .03, depth - .065);
  }
  // The original wall doorway remains visible through the porch sides.
  box(M.door, x, .88, f.front + .11, .72, 1.4, .06);
  for (const dx of [-.216, 0, .216]) box(M.brass, x + dx, .88, f.front + .15, .018, 1.2, .012);
  box(M.trim, x, y0 + h - .0325, f.front + depth / 2, .915, .065, depth + .07);
  box(M.door, x, cy - .03, doorZ - .028, .78, h - .12, .056);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, cy + .23, doorZ + .006, .255, .61, .012);
    box(M.brass, x + s * .29, cy - .02, doorZ + .016, .018, h - .33, .014);
    box(M.trim, x + s * .425, cy, doorZ + .005, .065, h, .07);
  }
  for (const yy of [.82, 1.01]) box(M.brass, x + .29, yy, doorZ + .028, .026, .022, .048);
  box(M.brass, x + .29, .915, doorZ + .055, .027, .22, .027);
  box(M.plinth, x, .04, end - .16, 1.05, .08, .32);
  box(M.trim, x, .105, doorZ - .1, .94, .05, .25);
  box(M.trim, x, .1525, doorZ - .03, .83, .045, .08);
  box(M.dark, x, .134, doorZ + .035, .65, .008, .1);
  atlas(M.labels, x - .08, .59, doorZ + .005, .48, .073, '+z', [0, 80, 256, 38]);
  // Retain the original broad green brow, including its full 1.4 m depth.
  box(M.greenCanopy, x, 1.965, end - .7, 1.35, .13, 1.4);
  box(M.trim, x, 1.893, end - .29, .69, .014, .12);
  lamp(M, x + .61, 1.65, f.front);
  box(M.trim, x - .62, 1.56, f.front + .024, .3, .14, .048);
  atlas(M.labels, x - .62, 1.56, f.front + .051, .28, .116, '+z', [kind * 85 + 2, 160, 80, 38]);
  box(M.door, x + .69, .94, f.front + .023, .26, .3, .046);
  box(M.brass, x + .69, 1.04, f.front + .051, .17, .02, .01);
}

function rearDoor(M, f) {
  const z = f.back, x = f.rearX;
  for (const s of [-1, 1]) box(M.trim, x + s * .38, .965, z - .04, .05, 1.57, .08);
  box(M.trim, x, 1.725, z - .04, .81, .05, .08);
  box(M.door, x, .905, z - .104, .65, 1.45, .06);
  for (const dx of [-.21, 0, .21]) box(M.brass, x + dx, .91, z - .143, .018, 1.25, .012);
  box(M.brass, x - .2, .91, z - .168, .028, .17, .038);
  box(M.plinth, x, .06, z - .14, .88, .12, .21);
  box(M.trim, x, .15, z - .09, .76, .06, .15);
  atlas(M.labels, x, 1.94, z - .009, .67, .14, '-z', [0, 119, 256, 36]);
  lamp(M, x + .65, 1.68, z, '-z');
}

function bench(M, x, z, width = 1) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .065, .38, .3);
    box(M.dark, x + s * width * .36, .54, z - .12, .045, .46, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .105 + i * .105, width, .055, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, .61 + i * .1, z - .13, width, .075, .035);
}

function utilities(M, f, B) {
  const left = f.cx - f.bw / 2, acz = f.cz + .2, acy = B ? 2.94 : 1.82;
  for (const s of [-1, 1]) box(M.dark, left - .115, acy - .25, acz + s * .25, .23, .04, .045);
  roundedBox(M.trim, left - .13, acy, acz, .22, .46, .7, .023, { seg: 1, res: 5 });
  cylinder(M.dark, left - .238, acy, acz - .1, .156, .012, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.steel, left - .244, acy, acz - .1, .065, .012, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, left - .24, acy - .14 + i * .07, acz + .23, .014, .025, .15);
  box(M.pipe, left - .038, acy - .4, acz + .29, .06, .4, .035);
  const top = B ? 4.24 : 2.6;
  for (const sx of [-1, 1]) {
    const x = f.cx + sx * (f.bw / 2 - .11), z = f.back - .07;
    cylinder(M.pipe, x, (top + .15) / 2, z, .033, top - .15, { seg: 8, res: 5 });
    for (let y = .43; y < top; y += 1.13) box(M.dark, x, y, f.back - .038, .086, .035, .076);
    cylinder(M.pipe, x, .15, f.back - .09, .033, .11, { axis: 'z', seg: 8, res: 5 });
  }
  for (let i = 0; i < 2; i++) {
    const x = f.cx + f.bw * .22 + i * .36, z = f.back - .115;
    box(i ? M.door : M.blue, x, .23, z, .28, .46, .18);
    box(M.dark, x, .475, z, .31, .04, .2);
    atlas(M.labels, x, .31, z - .097, .23, .06, '-z', [i * 128, 201, 128, 29]);
  }
  box(M.trim, f.cx + f.bw * .1, 1.25, f.back - .045, .35, .48, .09);
  box(M.dark, f.cx + f.bw * .1, 1.32, f.back - .096, .19, .1, .014);
  box(M.pipe, f.cx + f.bw * .1, .73, f.back - .034, .035, .56, .068);
  if (B) {
    const x = f.cx + f.bw * .26, z = f.cz - .28;
    box(M.dark, x, 4.31, z, .59, .1, .59);
    cylinder(M.steel, x, 4.64, z, .25, .56, { seg: 10, res: 5 });
    for (const yy of [4.4, 4.86]) cylinder(M.pipe, x, yy, z, .264, .035, { seg: 10, res: 5 });
    cylinder(M.steel, x, 4.945, z, .272, .05, { seg: 10, res: 5 });
    box(M.pipe, x + .3, 4.52, z, .11, .045, .045);
    box(M.pipe, x + .34, 4.4, z, .045, .26, .045);
  } else {
    const x = f.cx + .72, z = f.cz - .83;
    box(M.slate, x, 3.005, z, .3, .29, .28);
    box(M.steel, x, 3.165, z, .36, .04, .34);
  }
}

export default async function make(row) {
  const B = row.h > 4, kind = row.short.includes('-02-') ? 0 : row.short.includes('-03-') ? 1 : 2, f = form(row, B);
  const materials = [], M = {};
  const add = (name, c, extra = {}) => M[name] = materials.push({ name, color: c, ...extra }) - 1;
  add('wall', rgb(B ? (kind === 1 ? [235, 206, 142] : kind === 0 ? [230, 203, 146] : [231, 198, 130]) : [220, 187, 121]));
  add('trim', [.947, .871, .708, 1]); add('cream', rgb(P.cream)); add('plinth', [.578, .521, .413, 1]);
  add('door', kind === 1 ? [.10, .26, .29, 1] : B ? [.12, .26, .225, 1] : [.10, .23, .21, 1]);
  add('glass', [.347, .624, .558, 1]);
  add('clearGlass', [.347, .624, .558, .26], { alpha: 'blend' });
  add('slate', [.122, .178, .202, 1]); add('roof', [1, 1, 1, 1], { texture: 2 });
  add('canopy', B ? [.485, .159, .089, 1] : [.283, .366, .181, 1]); add('greenCanopy', [.283, .366, .181, 1]);
  add('post', [.617, .402, .165, 1]); add('brass', [.658, .440, .147, 1]);
  add('steel', rgb([111, 123, 123])); add('pipe', rgb([84, 111, 104])); add('dark', rgb([49, 62, 60]));
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('pot', rgb([178, 92, 54]));
  add('leaf', rgb([59, 111, 66])); add('leafLight', rgb([97, 145, 77]));
  add('curtain', rgb(kind === 1 ? P.peach : B ? P.mint : P.butter));
  add('mint', rgb(P.mint)); add('coral', rgb(P.clay)); add('butter', rgb(P.butter)); add('blue', rgb([72, 117, 142])); add('lamp', rgb([255, 223, 138]));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 }); add('posters', [1, 1, 1, 1], { texture: 4 });

  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, B ? 2.155 : 1.405, f.cz, f.bw, B ? 3.95 : 2.45, f.bd);
  // Three thin skirt strips, rather than a second nested wall shell.
  box(M.trim, f.cx, .315, f.front + .008, f.bw, .14, .016);
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 + .008), .315, f.cz, .016, .14, f.bd);
  if (B) {
    box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
      box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
    }
    rooftopRoom(M, f, row.h);
  } else hipRoof(M, f, row.h);

  const canopyY = B ? 2.215 : 2.06, cd = B ? 1.35 : .9, cw = f.bw + (B ? .45 : .2), cz = f.front - (B ? .025 : .02) + cd / 2;
  box(M.canopy, f.cx, canopyY, cz, cw, B ? .13 : .22, cd);
  const stripeCount = Math.ceil(cw / .44);
  for (let i = 0; i < stripeCount; i++) {
    const x = f.cx - cw / 2 + (i + .5) * cw / stripeCount;
    box(M.trim, x, canopyY - (B ? .012 : .045), cz + cd / 2 + .004, .045, .063, .008);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (cw / 2 - .1), 1.075, cz + cd / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.cx + f.bw / 2 + .2, canopyY, f.cz, .65, .13, f.bd + .25);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .44, sw = kind === 1 ? 2.65 : 2.3;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .65, sy - .23, sz - .045, .045, .56, .045);
  roundedBox(M.door, f.cx, sy, sz, sw, .75, .09, .022, { seg: 1, res: 5 });
  atlas(M.sign, f.cx, sy, sz + .05, sw - .08, .64, '+z', [0, kind * 84, 512, 80], 512, 256);
  const emblemX = f.cx - sw / 2 + .36;
  box(M.trim, emblemX, sy, sz + .064, .145, .465, .022);
  box(M.trim, emblemX, sy, sz + .069, .465, .145, .022);
  for (let i = 0; i < 2; i++) pane(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, '+z', i === 0 ? 'display' : 'curtains', kind);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) pane(M, x, 3.555, f.front + .012, f.uw, .75);
  for (const z of f.sideZ) pane(M, f.cx + f.bw / 2 + .012, 1.14, z, .78, .98, '+x');
  // The original second medical cross remains above the right-hand window.
  const crossX = f.wx[1], crossY = 2.05, crossZ = f.front + .026;
  box(M.door, crossX, crossY, f.front + .006, .53, .53, .012);
  box(M.trim, crossX, crossY, crossZ, .154, .495, .035);
  box(M.trim, crossX, crossY, crossZ + .002, .495, .154, .035);

  entry(M, f, row, kind); rearDoor(M, f); utilities(M, f, B);
  const nearZ = f.front + .67;
  bench(M, f.wx[0] - .05, nearZ, kind === 1 ? 1.13 : 1.0);
  if (kind === 1) {
    // One low padded place for a child, with a matching small waiting stool.
    roundedBox(M.coral, f.wx[0] - .31, .45, nearZ, .36, .04, .26, .017, { seg: 1, res: 5 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.wood, f.wx[0] + .72 + sx * .12, .13, nearZ + sz * .1, .04, .26, .04);
    roundedBox(M.mint, f.wx[0] + .72, .285, nearZ, .34, .05, .3, .02, { seg: 1, res: 5 });
  }
  plant(M, f.cx + f.bw / 2 - .29, f.front + .76, B ? .95 : .82);
  plant(M, f.cx - f.bw / 2 + .25, f.front + .32, .77);
  // The consultation-hours board is wall-mounted, with a physical backing.
  box(M.trim, f.cx + f.bw / 2 + .024, 1.86, f.cz + f.bd * .09, .048, .29, .56);
  atlas(M.labels, f.cx + f.bw / 2 + .052, 1.86, f.cz + f.bd * .09, .52, .25, '+x', [0, 0, 256, 77]);
  const textures = await clinicTextures();
  return { materials, textures, bake: { strength: .15 } };
}
