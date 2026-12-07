import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld332-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Derived from reviewed bld202 form(row, B), checked against all four C22 originals.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd],
    room: { x: cx - .25 * bw, z: cz - .2 * bd, w: .36 * bw, d: .55 * bd } };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / length)),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function leaf(material, x, y, z, rx, ry, rz, seg = 6) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const q = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...q);
      normals.push(...q.map(c => c / len)); uvs.push(j / seg, ring / 4);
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

function hipRoof(M, f, H) {
  const x = f.cx, z = f.cz, hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, H - .016, z, hw, .032, .065);
  const vz = z - .9, vy = e + (H - e) * (1 - .9 / hd);
  cylinder(M.steel, x + f.bw * .24, vy + .065, vz, .075, .21, { seg: 8, res: 8 });
  cylinder(M.slate, x + f.bw * .24, vy + .185, vz, .12, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Thin cream parapet, retaining the original 10 cm section and 28 cm height.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .3);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .5, .28, .1);
  }
  const r = f.room;
  box(M.stone, r.x, 4.22, r.z, r.w + .15, .16, r.d + .15);
  box(M.wall, r.x, 4.625, r.z, r.w, .65, r.d, { res: .75 });
  prism(M.slate, M.slate, r.x, 4.95, r.z, r.w + .4, r.d + .4, .7,
    { ridge: 'x', slab: .11, res: 0 });
  for (const s of [-1, 1]) box(M.slate, r.x, 4.895, r.z + s * (r.d / 2 + .2), r.w + .4, .11, .09);
  cylinder(M.slate, r.x, 5.65, r.z, H - 5.65, r.w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, r.x, 4.61, r.z + r.d / 2 + .016, .48, .44, .032);
  for (let i = 0; i < 4; i++) box(M.trim, r.x, 4.48 + i * .08, r.z + r.d / 2 + .04, .38, .025, .016);
  const tx = f.right - .65, tz = f.cz - .25;
  for (const s of [-1, 1]) box(M.metal, tx + s * .16, 4.31, tz, .05, .1, .4);
  cylinder(M.steel, tx, 4.65, tz, .25, .58, { seg: 10, res: 8 });
  for (const y of [4.4, 4.89]) cylinder(M.pipe, tx, y, tz, .263, .03, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.975, tz, .275, .07, { seg: 10, res: 8 });
  box(M.pipe, tx + .29, 4.48, tz, .1, .04, .04);
  box(M.pipe, tx + .33, 4.37, tz, .04, .25, .04);
}

function window(M, x, y, z, w, h, angle = 0, scene = -1) {
  local(x, y, z, angle, () => {
    // Solid jade glass is retained. Room drawings show goods within the recess.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (scene >= 0) atlas(M.rooms, [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128],
      0, 0, .068, w - .13, h - .13);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .01, .075, .065, h - .17, .014);
      box(M.pot, w * .23, -h / 2 + .12, .08, .12, .12, .025);
      leaf(M.leaf, w * .23, -h / 2 + .23, .082, .09, .11, .022);
    }
    box(M.trim, 0, 0, .101, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .101, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function canopy(M, f, kind) {
  const B = f.B, y = B ? 2.215 : 2.015, d = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  const edge = z + d / 2;
  // The solid original canopy remains full-depth, with a short fabric valance.
  box(M.canopy, f.cx, y - .09, edge - .016, w, .05, .025);
  const n = Math.floor(w / .38);
  for (let i = 0; i < n; i += 2) decal(M.trim, f.cx - w / 2 + (i + .5) * w / n,
    y - .09, edge - .001, w / n * .45, .045, '+z');
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    // The wrap is split at the corner to avoid overlapping, coplanar top faces.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395, top = sy - .28, bottom = y + .065;
  for (const s of [-1, 1]) {
    box(M.metal, f.cx + s * .57, (bottom + top) / 2, sz - .015, .035, top - bottom, .035);
    box(M.metal, f.cx + s * .57, sy - .25, (f.front + sz - .045) / 2, .035, .035, sz - .045 - f.front);
  }
  roundedBox(M.signEdge, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  atlas(M.sign, [kind * 256, B ? 128 : 0, 256, 128], f.cx, sy, sz + .051, 1.57, .67, '+z', 512, 256);
}

function entrance(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C22 entrance must face +z');
  const bottom = .18, top = f.B ? 2.065 : 1.9, h = top - bottom, d = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + h / 2, f.front + d / 2, .07, h, d);
    box(M.trim, x + s * .425, bottom + h / 2, z - .01, .07, h, .08);
  }
  box(M.trim, x, top - .035, f.front + d / 2, .92, .07, d + .06);
  box(M.door, x, bottom + (h - .09) / 2, z - .03, .78, h - .09, .06);
  for (const s of [-1, 0, 1]) box(M.post, x + s * .23, bottom + h * .46, z + .008, .018, h - .32, .016);
  box(M.brass, x + .285, .96, z + .041, .028, .2, .03);
  for (const y of [.88, 1.04]) box(M.brass, x + .285, y, z + .022, .028, .02, .044);
  box(M.stone, x, .04, z - .01, 1.01, .08, .42);
  box(M.trim, x, .115, z - .06, .93, .07, .29);
  box(M.dark, x, .155, z - .015, .66, .01, .17);
  box(M.trim, x, .172, z - .025, .8, .016, .09);
  atlas(M.labels, [0, 64, 256, 36], x - .04, 1.34, z + .023, .53, .075);
  const lx = x + .49;
  box(M.metal, lx, 1.63, z - .04, .13, .2, .14);
  box(M.lamp, lx, 1.63, z + .038, .085, .125, .016);
  box(M.metal, lx, 1.747, z - .025, .18, .03, .17);
  box(M.signEdge, x - .6, 1.7, f.front + .02, .31, .13, .04);
  atlas(M.labels, [(f.B ? 1 : 0) * 128, kind * 32, 128, 32], x - .6, 1.7, f.front + .046, .29, .1);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    // A complete leaf, three rails, jambs, a top frame and two real steps.
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .04, .08, 1.57, .08);
    box(M.trim, 0, 1.71, .04, .82, .08, .08);
    for (const s of [-1, 0, 1]) box(M.post, s * .2, .905, .145, .018, 1.25, .014);
    box(M.brass, .2, .94, .177, .027, .16, .035);
    box(M.stone, 0, .045, .12, .89, .09, .24);
    box(M.trim, 0, .135, .07, .77, .09, .14);
    atlas(M.labels, [0, 100, 256, 30], 0, 1.91, .009, .62, .13);
    box(M.metal, -.6, 1.66, .06, .17, .23, .12);
    box(M.lamp, -.6, 1.66, .13, .11, .15, .02);
  });
}

function cabinet(M, f, kind) {
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  // Original warm wooden cabinet and four small jars remain in their places.
  for (const s of [-1, 1]) box(M.metal, x + s * .4, .065, z, .065, .13, .32);
  box(M.wood, x, .375, z, 1.05, .55, .45);
  box(M.post, x, .665, z, 1.075, .03, .47);
  for (const s of [-1, 1]) box(M.post, x + s * .485, .38, z + .233, .025, .5, .02);
  box(M.post, x, .38, z + .233, .025, .5, .02);
  atlas(M.labels, [kind * 128, 130, 128, 58], x, .41, z + .249, .84, .31);
  for (let i = 0; i < 4; i++) {
    const xx = x - .38 + i * .25;
    cylinder(i % 2 ? M.green : M.honey, xx, .74, z, .08, .12, { seg: 8, res: 8 });
    cylinder(i % 2 ? M.trim : M.green, xx, .809, z, .085, .018, { seg: 8, res: 8 });
    box(M.cream, xx, .738, z + .078, .07, .055, .012);
  }
}

function bench(M, x, z, width = 1.05) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, .19, z, .055, .38, .28);
    box(M.metal, x + s * width * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, width, .05, .08);
  for (const y of [.59, .69]) box(M.wood, x, y, z - .115, width, .075, .035);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .24 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .26 * scale, z, .12 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .35 * scale, z, .025, .21 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * scale, (.4 + i * .055) * scale,
      z + Math.sin(a) * .05 * scale, .12 * scale, .13 * scale, .1 * scale);
  }
}

function harvestCrate(M, f, kind) {
  const x = f.left + .205, z = f.front + .57;
  box(M.wood, x, .0175, z, .36, .035, .32);
  for (const s of [-1, 1]) {
    box(M.post, x + s * .17, .115, z, .025, .195, .32);
    for (const y of [.075, .165]) box(M.wood, x, y, z + s * .15, .32, .06, .025);
  }
  box(M.honey, x, .105, z, .31, .14, .27);
  if (kind) {
    // A labelled rice sack and two apples distinguish the cooperative storefront.
    roundedBox(M.cream, x, .315, z - .065, .23, .28, .14, .025, soft);
    box(M.green, x, .325, z + .009, .16, .11, .012);
    box(M.trim, x, .325, z + .019, .09, .025, .008);
    for (const s of [-1, 1]) {
      leaf(M.fruit, x + s * .075, .23, z + .08, .065, .06, .06);
      box(M.wood, x + s * .075, .294, z + .08, .012, .03, .012);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const xx = x - .105 + i * .105;
      box([M.gift, M.green, M.fruit][i], xx, .305, z, .085, .26, .19);
      box(M.cream, xx, .305, z + .101, .018, .24, .012);
      box(M.cream, xx, .28, z + .103, .07, .035, .014);
    }
  }
}

function flowerBox(M, f, x, alternate) {
  const z = f.front + .18, width = .69;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .23, 3.015, f.front + .105, .035, .035, .21);
    box(M.metal, x + s * .23, 3.07, f.front + .025, .035, .14, .05);
  }
  box(alternate ? M.door : M.pot, x, 3.055, z, width, .15, .22);
  box(M.soil, x, 3.135, z, width - .05, .01, .17);
  for (let i = -1; i <= 1; i++) {
    const xx = x + i * .2;
    box(M.leaf, xx, 3.2, z, .018, .14, .018);
    leaf(M.leafLight, xx, 3.2, z, .095, .09, .07);
    cylinder(alternate ? M.gift : M.fruit, xx, 3.3, z, .043, .045, { seg: 6, res: 8 });
  }
}

function finishing(M, f, kind) {
  // A shallow timber notice case touches the side wall above its two original windows.
  const x = f.right, z = f.cz - .025 * f.bd, y = f.B ? 1.88 : 2.015;
  box(M.wood, x + .035, y, z, .07, .47, .57);
  atlas(M.labels, [kind * 128, 130, 128, 58], x + .076, y + .055, z, .51, .27, '+x');
  atlas(M.labels, [kind * 128, 224, 128, 32], x + .077, y - .14, z, .48, .085, '+x');
  harvestCrate(M, f, kind);
  if (f.B) {
    flowerBox(M, f, f.wx[0], kind === 1);
    flowerBox(M, f, f.wx[1], kind === 0);
  }
}

function utilities(M, f) {
  const y = f.B ? 2.85 : 1.9, x = f.cx + f.bw * .16, back = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .27, y - .255, back - .1, .035, .035, .2);
    box(M.metal, x + s * .27, y - .17, back - .025, .035, .18, .05);
  }
  roundedBox(M.trim, x, y, back - .105, .79, .47, .18, .025, soft);
  cylinder(M.dark, x - .15, y, back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .219, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .23, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .28, back - .03, .04, .54, .06);
  const top = f.B ? 4.13 : 2.63;
  box(M.slate, f.cx, top - .055, back - .1, f.bw + .15, .07, .09);
  for (const px of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    for (let yy = .4; yy < top; yy += 1.1) box(M.metal, px, yy, back - .04, .085, .035, .08);
    box(M.pipe, px, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .42 - i * .38, bz = back - .13;
    roundedBox(i ? M.green : M.signEdge, bx, .23, bz, .29, .46, .19, .02, soft);
    box(M.metal, bx, .475, bz, .32, .04, .21);
    atlas(M.labels, [i * 128, 188, 128, 36], bx, .3, bz - .103, .21, .075, '-z');
  }
}

function exactBounds(row) {
  // Include decal vertices: kit.sizeCheck intentionally excludes their padded boxes.
  const positions = allParts().flatMap(p => p.positions);
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - expected[k]) > 1e-6)
    throw Error(`C22 exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${expected[k]}`);
  if (Math.abs(min[1]) > 1e-6 || Math.abs(max[0] + min[0]) > 1e-6 || Math.abs(max[2] + min[2]) > 1e-6)
    throw Error('C22 building must stand on zero and be centred');
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`C22 point budget exceeded: ${points}`);
}

export default async function make(row) {
  const kind = row.short.includes('-07-') ? 1 : 0, B = row.h > 4, f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('skirt', [1, 1, 1, 1], { texture: 4 });
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('door', kind ? (B ? [.1, .21, .28, 1] : [.12, .25, .2, 1]) : (B ? [.11, .205, .145, 1] : [.13843, .26225, .22697, 1]));
  add('signEdge', kind ? [.105, .22, .25, 1] : [.13843, .26225, .22697, 1]);
  add('post', [.61721, .40198, .16513, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('green', [.28315, .36625, .18116, 1]); add('honey', rgba(P.brass, .77));
  add('fruit', rgba(B ? P.peach : P.clay, .7)); add('gift', rgba(B ? P.lilac : P.sky, .7));
  add('wood', [1, 1, 1, 1], { texture: 3 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('rooms', [1, 1, 1, 1], { texture: 2 });
  add('metal', rgba(P.charcoal, .4)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('pot', rgba(P.clay, .72)); add('soil', rgba(WOODS.walnut.base, .27));
  add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .55));
  add('cream', rgba(P.cream)); add('curtain', rgba(B ? P.lilac : P.butter));
  add('lamp', rgba(P.butter)); add('dark', rgba(P.charcoal, .3));

  const top = B ? 4.13 : 2.63;
  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  // Subdivision confines the gentle bake to edges instead of darkening a whole wall.
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd, { res: .75 });
  // Small masonry skirt; smooth, untextured cream walls and slate roofs above.
  box(M.skirt, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, kind);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, 0,
    kind + ((i === 0 ? B : !B) ? 2 : 0));
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75);
  entrance(M, f, row, kind); rearDoor(M, f); cabinet(M, f, kind); utilities(M, f);
  bench(M, f.wx[1], f.front + .38, Math.min(1.05, f.ww * .8));
  plant(M, f.right - .22, f.front + .66, B ? .95 : .8);
  finishing(M, f, kind);
  exactBounds(row);
  // The first game-light comparison showed the .55 bake greying nested cream walls.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
