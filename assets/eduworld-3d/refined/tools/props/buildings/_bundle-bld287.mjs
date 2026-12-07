import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld287-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// bld202's measured form(row, B), checked against all four C10 source GLBs.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices, repeat = 1.6) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / length)),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[1] + p[2]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...normal);
      normals.push(...normal.map(v => v / length)); uvs.push(j / seg, ring / 4);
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
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2 + .1, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2 - .1);
  }
  box(M.slate, x, H - .016, z, hw, .032, .065);
  const vz = z - .85, vy = e + (H - e) * (1 - .85 / hd);
  cylinder(M.steel, x + .7, vy + .07, vz, .075, .24, { seg: 8, res: 8 });
  cylinder(M.slate, x + .7, vy + .21, vz, .12, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Thin cream parapet, with disjoint corner tops to avoid coplanar surfaces.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .3);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .5, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.roof, M.slate, x, 4.95, z, w + .4, d + .4, .7,
    { ridge: 'x', slab: .1, res: 0, uv: 1.6 });
  for (const s of [-1, 1]) box(M.slate, x, 4.9, z + s * (d / 2 + .2), w + .4, .12, .09);
  const cy = H - Math.sqrt(3) * .025;
  const cap = cylinder(M.slate, x, cy, z, .05, w + .4, { axis: 'x', seg: 6, res: 8 });
  transform(cap, { rotX: 30, about: [x, cy, z] });
  box(M.door, x, 4.615, z + d / 2 + .016, .48, .45, .032);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.49 + i * .075, z + d / 2 + .04, .39, .024, .016);
  const tx = f.cx + f.bw * .27, tz = f.cz - .42;
  for (const s of [-1, 1]) box(M.metal, tx + s * .16, 4.3, tz, .05, .08, .38);
  cylinder(M.steel, tx, 4.61, tz, .24, .54, { seg: 10, res: 8 });
  for (const yy of [4.38, 4.84]) cylinder(M.pipe, tx, yy, tz, .252, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.91, tz, .26, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .27, 4.45, tz, .08, .04, .04);
  box(M.pipe, tx + .3, 4.36, tz, .04, .2, .04);
}

function window(M, x, y, z, w, h, angle = 0, scene = -1) {
  local(x, y, z, angle, () => {
    // Original flat opaque jade glass; 65 mm border and 35 mm mullions.
    box(M.glass, 0, 0, .092, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .0325, .065, h, .1);
      box(M.trim, 0, s * (h / 2 - .0325), .0325, w - .13, .065, .1);
    }
    if (scene >= 0) {
      // Flat stock illustrations share the pane's jade colour, with no glass noise.
      label(M.rooms, [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128],
        0, 0, .114, w - .13, h - .13);
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .01, .115, .065, h - .17, .008);
      box(M.pot, w * .22, -h / 2 + .13, .116, .12, .12, .008);
      foliage(M.leaf, w * .22, -h / 2 + .24, .117, .085, .1, .006);
    }
    box(M.trim, 0, 0, .129, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .129, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .095, w + .09, .07, .21);
  });
}

function canopy(M, f, kind) {
  const B = f.B, y = B ? 2.215 : 2.015, d = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + d / 2, edge = z + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  box(M.canopy, f.cx, y - .1, edge - .022, w, .07, .024);
  const stripes = Math.floor(w / .38);
  for (let i = 0; i < stripes; i += 2) {
    box(M.trim, f.cx - w / 2 + (i + .5) * w / stripes, y - .1, edge - .007,
      w / stripes * .55, .06, .008);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    // Retain the full corner wrap, joining the slabs without overlapping top faces.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) {
    const low = y + .065, high = sy - .32;
    box(M.metal, f.cx + s * .57, (low + high) / 2, sz, .035, high - low, .035);
    box(M.metal, f.cx + s * .57, sy - .32, (f.front + sz) / 2, .035, .035, sz - f.front + .035);
  }
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [kind * 256, B ? 128 : 0, 256, 128], f.cx, sy, sz + .051, 1.57, .66, '+z', 512, 256);
}

function entrance(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C10 entrance must face +z');
  const bottom = .18, top = f.B ? 2.06 : 1.88, height = top - bottom, depth = z - f.front;
  // Returned jambs connect the catalog interaction point to the original facade.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .405, bottom + height / 2, z - .012, .07, height, .08);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .88, .07, depth + .04);
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .74, height - .09, .06);
  for (const s of [-1, 0, 1]) box(M.post, x + s * .216, bottom + (height - .09) / 2, z + .009, .018, height - .29, .012);
  box(M.brass, x + .25, .98, z + .042, .027, .22, .03);
  for (const y of [.89, 1.07]) box(M.brass, x + .25, y, z + .025, .027, .023, .05);
  box(M.stone, x, .04, z - .01, .99, .08, .42);
  box(M.trim, x, .12, z - .065, .91, .08, .29);
  box(M.metal, x, .166, z - .05, .64, .012, .17);
  label(M.labels, [0, 64, 256, 32], x, 1.35, z + .019, .55, .085);
  // The lantern is fixed to the extended right jamb.
  box(M.metal, x + .485, 1.64, z - .07, .17, .2, .14);
  box(M.lamp, x + .51, 1.64, z + .007, .087, .13, .014);
  box(M.metal, x + .51, 1.755, z - .04, .18, .03, .18);
  box(M.door, f.cx - .59, 1.76, f.front + .025, .31, .12, .05);
  label(M.labels, [f.B ? 128 : 0, kind * 32, 128, 32], f.cx - .59, 1.76, f.front + .056, .29, .095);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .04, .08, 1.57, .08);
    box(M.trim, 0, 1.71, .04, .82, .08, .08);
    for (const s of [-1, 0, 1]) box(M.post, s * .195, .905, .145, .018, 1.25, .012);
    box(M.brass, .2, .94, .179, .028, .16, .04);
    box(M.stone, 0, .045, .115, .88, .09, .23);
    box(M.trim, 0, .135, .08, .76, .09, .16);
    label(M.labels, [0, 96, 256, 32], 0, 1.91, .008, .58, .13);
    box(M.metal, -.55, 1.68, .05, .17, .22, .1);
    box(M.lamp, -.55, 1.68, .108, .11, .14, .016);
  });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .24 * scale, z, .145 * scale, .03 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .259 * scale, z, .12 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .37 * scale, z, .025, .25 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .065 * scale,
      (.41 + i * .06) * scale, z + Math.sin(a) * .05 * scale, .13 * scale, .14 * scale, .1 * scale);
  }
}

function bench(M, x, z, w, B) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .36, .2, z, .055, .4, .29);
    box(M.metal, x + s * w * .36, .57, z - .12, .035, .39, .035);
    if (B) {
      box(M.metal, x + s * w * .42, .58, z, .04, .035, .3);
      box(M.metal, x + s * w * .42, .5, z + .11, .04, .18, .04);
    }
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .1 + i * .1, w, .05, .08);
  for (const y of [.59, .71]) box(M.wood, x, y, z - .12, w, .085, .035);
}

function pavementSign(M, f, kind) {
  const x = f.wx[0] + .06, z = f.front + .49;
  const cy = .35 * Math.cos(Math.PI / 15) + .0175 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const panel = box(M.wood, x, cy, z + s * .075, .46, .7, .035);
    transform(panel, { rotX: -s * 12, about: [x, cy, z + s * .075] });
  }
  box(M.brass, x, .1, z, .37, .025, .27);
  const art = label(M.labels, [kind * 128, 128, 128, 64], x, cy + .025, z + .0985, .39, .31);
  transform(art, { rotX: -12, about: [x, cy, z + .075] });
}

function flowerBox(M, x, z, alternate) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .2, 3.05, z + .065, .035, .15, .13);
    box(M.metal, x + s * .2, 3.015, z + .15, .035, .04, .16);
  }
  box(alternate ? M.door : M.pot, x, 3.1, z + .15, .62, .15, .23);
  box(M.soil, x, 3.179, z + .15, .57, .008, .18);
  for (let i = -1; i <= 1; i++) {
    foliage(M.leaf, x + i * .18, 3.24, z + .15, .09, .09, .075);
    cylinder(alternate ? M.lilac : M.flower, x + i * .18, 3.335, z + .15, .04, .035, { seg: 6, res: 8 });
  }
}

function shopDisplay(M, f, kind) {
  // A shallow shelf, attached below the left window, leaves the entrance clear.
  const x = f.wx[0], z = f.front + .19, top = .9;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .23, .77, f.front + .025, .035, .22, .05);
    box(M.metal, x + s * .23, .845, f.front + .17, .035, .035, .3);
  }
  box(M.wood, x, .88, z, .64, .04, .38);
  if (kind === 0) {
    const xx = x - .045;
    roundedBox(M.metal, xx, top + .06, z, .34, .12, .17, .024, soft);
    for (const s of [-1, 1]) roundedBox(s < 0 ? M.lilac : M.flower,
      xx + s * .18, top + .06, z, .075, .12, .17, .023, soft);
    decal(M.glass, xx, top + .124, z, .225, .115, 'up');
    box(M.metal, xx - .18, top + .126, z, .044, .01, .013);
    box(M.metal, xx - .18, top + .133, z, .013, .008, .044);
    for (const s of [-1, 1]) cylinder(M.brass, xx + .18 + s * .014, top + .13, z + s * .026,
      .012, .012, { seg: 6, res: 8 });
    if (f.B) {
      for (let i = 0; i < 2; i++) {
        box(i ? M.flower : M.lilac, x + .24, top + .0275 + i * .055, z, .09, .055, .13);
        box(M.trim, x + .24, top + .0275 + i * .055, z + .069, .06, .018, .008);
      }
    }
  } else {
    box(M.leaf, x - .08, top + .025, z, .32, .05, .23);
    box(M.metal, x - .08, top + .0675, z, .13, .035, .085);
    for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) {
      box(M.brass, x - .08 + i * .04, top + .056, z + s * .068, .014, .012, .052);
    }
    const sx = x + .22;
    cylinder(f.B ? M.sage : M.brass, sx, top + .065, z, .062, .13, { seg: 10, res: 8 });
    for (const yy of [top + .009, top + .121]) cylinder(M.metal, sx, yy, z, .078, .018, { seg: 10, res: 8 });
    cylinder(M.brass, sx, top + .14, z, .022, .02, { seg: 8, res: 8 });
    if (f.B) {
      box(M.flower, x - .08, top + .0175, z + .14, .23, .035, .035);
      box(M.steel, x + .07, top + .0175, z + .14, .07, .012, .018);
    }
  }
  // Shutter housings meet the wall and sit above the original 1.21 m windows.
  for (const wx of f.wx) {
    box(M.trim, wx, 1.835, f.front + .0375, f.ww + .05, .105, .075);
    box(M.metal, wx, 1.835, f.front + .08, f.ww - .04, .022, .012);
  }
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.63, y = f.B ? 2.88 : 1.91, x = f.cx + .17 * f.bw, back = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .28, y - .25, back - .1, .035, .035, .2);
    box(M.metal, x + s * .28, y - .17, back - .025, .035, .18, .05);
  }
  roundedBox(M.trim, x, y, back - .105, .79, .47, .18, .025, soft);
  cylinder(M.metal, x - .15, y, back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .22, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .222, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .28, back - .03, .04, .54, .06);
  box(M.pipe, f.cx, top - .055, back - .055, f.bw, .07, .1);
  for (const px of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    for (const yy of [.4, 1.5, top - .18]) box(M.metal, px, yy, back - .04, .085, .035, .08);
    box(M.pipe, px, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .4 - i * .36, bz = back - .12;
    roundedBox(i ? M.sage : M.door, bx, .23, bz, .28, .46, .19, .018, soft);
    box(M.metal, bx, .475, bz, .3, .035, .21);
    label(M.labels, [i * 128, 192, 128, 32], bx, .29, bz - .103, .2, .075, '-z');
  }
}

function serviceDetails(M, f, kind) {
  box(M.wood, f.left - .028, 1.39, f.cz + .1, .056, .55, .51);
  label(M.labels, [kind * 128, 128, 128, 64], f.left - .062, 1.46, f.cz + .1, .45, .27, '-x');
  label(M.labels, [kind * 128, 224, 128, 32], f.left - .063, 1.23, f.cz + .1, .45, .09, '-x');
  const mx = f.left + .34, mz = f.back - .04;
  box(M.steel, mx, 1.4, mz, .24, .34, .08);
  cylinder(M.metal, mx, 1.46, f.back - .088, .067, .016, { axis: 'z', seg: 10, res: 8 });
  cylinder(M.glass, mx, 1.46, f.back - .099, .049, .008, { axis: 'z', seg: 10, res: 8 });
  box(M.trim, mx, 1.32, f.back - .085, .12, .038, .01);
  cylinder(M.pipe, mx, .66, f.back - .017, .017, 1.32, { seg: 8, res: 8 });
}

export default async function make(row) {
  const kind = row.short.includes('-07-') ? 1 : 0, B = row.h > 4, f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.64, .58, .46, 1]);
  add('slate', [.12214, .17789, .20156, 1]); add('roof', [.12214, .17789, .20156, 1], { texture: 3 });
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('post', [.61721, .40198, .16513, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('door', kind ? (B ? [.105, .24, .18, 1] : [.10, .205, .29, 1]) : (B ? [.17, .125, .27, 1] : [.13843, .26225, .22697, 1]));
  add('glass', [.346704, .62396, .55834, 1]);
  add('metal', rgba(P.charcoal, .4)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .5));
  add('wood', [1, 1, 1, 1], { texture: 4 }); add('skirt', [1, 1, 1, 1], { texture: 5 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('rooms', [1, 1, 1, 1], { texture: 2 });
  add('pot', rgba(P.clay, .72)); add('soil', rgba(WOODS.walnut.base, .25));
  add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .54));
  add('curtain', rgba(kind ? P.butter : P.lilac)); add('lamp', rgba(P.butter));
  add('sage', rgba(P.sage, .7)); add('lilac', rgba(P.lilac)); add('flower', rgba(B ? P.peach : P.butter));

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (top + .18) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.skirt, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, kind);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front, f.ww, 1.21, 0, kind * 2 + (B ? 1 - i : i));
  for (const z of f.sideZ) window(M, f.right, 1.14, z, .78, .98, 90);
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front, .2 * f.bw + .13, .75);
    flowerBox(M, f.wx[0], f.front, false);
    flowerBox(M, f.wx[1], f.front, true);
  }
  entrance(M, f, row, kind); rearDoor(M, f); utilities(M, f); serviceDetails(M, f, kind);
  shopDisplay(M, f, kind);
  bench(M, f.wx[1], f.front + .43, Math.min(1.05, f.ww * .82), B);
  pavementSign(M, f, kind);
  plant(M, f.left + .22, f.front + .5, B ? 1.02 : .85);
  plant(M, f.right - .21, f.front + .61, .73);

  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  for (let k = 0; k < 3; k++) {
    if (Math.abs(max[k] - min[k] - [row.w, row.h, row.d][k]) > 1e-6 ||
      Math.abs((max[k] + min[k]) / 2 - (k === 1 ? row.h / 2 : 0)) > 1e-6) {
      throw Error(`C10 exact bounds axis ${k}: ${min[k]} .. ${max[k]}`);
    }
  }
  // Comparison 1: the default .55 bake darkened the nested walls and hip slopes.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
