import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld289-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// The reviewed bld202 form(row, B), measured again on all four C10 originals.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: { x: cx - .25 * bw, z: cz - .2 * bd, w: .36 * bw, d: .55 * bd } };
}

function face(material, vertices, repeat = 1.6) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / len)),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[2] + p[1]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p); return p;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...nn);
      normals.push(...nn.map(v => v / len)); uvs.push(j / seg, r / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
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
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, H - .016, z, hw, .032, .065);
  const vz = z - .8, vy = e + (H - e) * (1 - .8 / hd);
  cylinder(M.steel, x + f.bw * .24, vy + .085, vz, .075, .25, { seg: 8, res: 8 });
  cylinder(M.slate, x + f.bw * .24, vy + .22, vz, .125, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Thin cream parapet and a full-height rooftop room with a left-right ridge.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const r = f.room;
  box(M.stone, r.x, 4.22, r.z, r.w + .15, .16, r.d + .15);
  box(M.wall, r.x, 4.625, r.z, r.w, .65, r.d);
  prism(M.roof, M.slate, r.x, 4.95, r.z, r.w + .4, r.d + .4, .7,
    { ridge: 'x', slab: .11, uv: 1.6, res: 0 });
  for (const s of [-1, 1]) box(M.slate, r.x, 4.9, r.z + s * (r.d / 2 + .2), r.w + .4, .12, .09);
  cylinder(M.slate, r.x, H - .05, r.z, .05, r.w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, r.x, 4.615, r.z + r.d / 2 + .015, .48, .43, .03);
  for (let i = 0; i < 4; i++) box(M.trim, r.x, 4.49 + i * .075, r.z + r.d / 2 + .038, .39, .023, .016);
  const tx = f.right - .63, tz = f.cz - .42;
  for (const s of [-1, 1]) box(M.metal, tx + s * .16, 4.31, tz, .05, .1, .38);
  cylinder(M.steel, tx, 4.62, tz, .24, .52, { seg: 10, res: 8 });
  for (const yy of [4.4, 4.83]) cylinder(M.pipe, tx, yy, tz, .253, .03, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.91, tz, .26, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .28, 4.48, tz, .1, .04, .04);
  box(M.pipe, tx + .32, 4.39, tz, .04, .22, .04);
}

function computerDisplay(M, width, alternate, B) {
  const accent = B ? M.lilac : M.sky;
  for (const y of [-.32, .16]) box(M.wood, 0, y, .082, width, .035, .045);
  if (!alternate) {
    const x = -width * .16;
    box(M.dark, x, -.1, .077, width * .53, .31, .026);
    box(accent, x, -.085, .097, width * .45, .23, .012);
    box(M.mint, x + width * .1, -.06, .106, width * .18, .08, .006);
    box(M.dark, x, -.29, .082, .045, .07, .028);
    box(M.dark, x, -.299, .09, width * .3, .022, .035);
    box(M.steel, width * .34, -.12, .078, width * .2, .37, .028);
    for (const y of [-.22, -.07]) {
      cylinder(M.dark, width * .34, y, .1, .06, .015, { axis: 'z', seg: 8, res: 8 });
      cylinder(accent, width * .34, y, .111, .034, .01, { axis: 'z', seg: 8, res: 8 });
    }
    for (let i = 0; i < 3; i++) {
      const xx = (i - 1) * width * .28;
      box([M.mint, accent, M.butter][i], xx, .29, .077, width * .21, .22, .025);
      box(M.cream, xx, .3, .095, width * .12, .032, .009);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .29;
      box(i % 2 ? accent : M.mint, x, .3, .077, width * .22, .23, .026);
      box(M.dark, x, .3, .096, width * .15, .12, .01);
      cylinder(M.steel, x, .3, .107, .044, .01, { axis: 'z', seg: 8, res: 8 });
    }
    box(M.dark, 0, -.13, .08, width * .77, .16, .03);
    for (let i = 0; i < 7; i++) box(M.cream, (i - 3) * width * .085, -.12, .103, .045, .025, .01);
    box(M.steel, width * .35, -.27, .082, width * .14, .07, .028);
  }
}

function homeDisplay(M, width, alternate, B) {
  const accent = B ? M.clay : M.mint;
  for (const y of [-.32, .16]) box(M.wood, 0, y, .082, width, .035, .045);
  if (!alternate) {
    // A thermostat, connected door lock, and a video doorbell on the upper shelf.
    box(M.cream, -width * .3, .3, .078, width * .22, .22, .026);
    box(M.dark, -width * .3, .31, .097, width * .15, .11, .009);
    box(M.sky, -width * .3, .31, .105, width * .1, .045, .006);
    box(M.dark, 0, .3, .078, .1, .25, .026);
    box(M.brass, .055, .25, .099, .14, .023, .018);
    box(accent, width * .31, .3, .078, .12, .24, .026);
    cylinder(M.dark, width * .31, .35, .1, .032, .013, { axis: 'z', seg: 8, res: 8 });
    box(M.cream, width * .31, .25, .1, .04, .04, .012);
    for (const s of [-1, 1]) {
      box(s < 0 ? accent : M.cream, s * width * .24, -.14, .078, width * .29, .28, .027);
      cylinder(M.steel, s * width * .24, -.12, .099, .067, .014, { axis: 'z', seg: 8, res: 8 });
      box(M.butter, s * width * .24, -.25, .105, .028, .014, .01);
    }
  } else {
    for (const s of [-1, 1]) {
      box(M.steel, s * width * .26, .235, .078, .07, .11, .027);
      foliage(M.lamp, s * width * .26, .34, .081, .072, .082, .02);
      box(M.cream, s * width * .26, -.16, .078, width * .27, .28, .027);
      for (let i = 0; i < 4; i++) box(M.metal, s * width * .26, -.24 + i * .048, .099, width * .18, .013, .012);
      box(accent, s * width * .26, -.045, .101, width * .2, .02, .01);
    }
    box(accent, 0, .27, .078, .12, .19, .026);
    cylinder(M.dark, 0, .3, .098, .032, .014, { axis: 'z', seg: 8, res: 8 });
  }
}

function window(M, x, y, z, w, h, angle = 0, display) {
  local(x, y, z, angle, () => {
    // Flat original opaque jade glass. Furnishings read as shallow interior displays.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (display) display(w - .2);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .11), .015, .072, .06, h - .17, .012);
      box(M.pot, w * .22, -h / 2 + .13, .077, .12, .12, .025);
      foliage(M.leaf, w * .22, -h / 2 + .24, .079, .09, .095, .018);
    }
    box(M.trim, 0, 0, .126, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .126, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function canopy(M, f, kind) {
  const B = f.B, y = B ? 2.215 : 2.015, d = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  // The original canopy stays a solid slab, with a small striped face below it.
  box(M.canopy, f.cx, y - .1, z + d / 2 - .02, w, .07, .028);
  const n = Math.floor(w / .4);
  for (let i = 0; i < n; i += 2) {
    decal(M.trim, f.cx - w / 2 + (i + .5) * w / n, y - .1, z + d / 2 - .003, w / n * .5, .06, '+z');
  }
  for (const s of [-1, 1]) {
    box(M.metal, f.cx + s * w * .28, y - .076, f.front + .23, .29, .022, .26);
    box(M.lamp, f.cx + s * w * .28, y - .093, f.front + .23, .23, .012, .2);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + d / 2 - .1, .1, 2.15, .1);
    // L-shaped canopy pieces meet at their edges, avoiding overlapping top faces.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) {
    const lo = y + .065, hi = sy - .28;
    box(M.metal, f.cx + s * .57, (lo + hi) / 2, sz - .015, .035, hi - lo, .035);
    box(M.metal, f.cx + s * .57, sy - .26, (f.front + sz) / 2, .035, .035, sz - f.front + .04);
  }
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [kind * 256, B ? 128 : 0, 256, 128], f.cx, sy, sz + .051, 1.57, .67, '+z', 512, 256);
}

function entrance(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C10 entrance must face +z');
  const bottom = .18, top = f.B ? 2.02 : 1.84, height = top - bottom, depth = z - f.front;
  // Returned jambs connect the shop wall to the exact catalog interaction point.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .405, bottom + height / 2, z - .015, .07, height, .09);
  }
  box(M.trim, x, top - .035, (f.front + z) / 2, .88, .07, depth + .06);
  box(M.door, x, bottom + (height - .1) / 2, z - .03, .74, height - .1, .06);
  for (const yy of [.43, 1.49]) box(M.brass, x - .365, yy, z + .007, .026, .11, .022);
  for (const s of [-1, 0, 1]) box(M.post, x + s * .216, .98, z + .009, .018, 1.28, .018);
  box(M.brass, x + .255, .95, z + .04, .028, .21, .035);
  for (const yy of [.86, 1.04]) box(M.brass, x + .255, yy, z + .021, .028, .023, .045);
  box(M.stone, x, .04, z - .02, 1.0, .08, .38);
  box(M.trim, x, .12, z - .065, .91, .08, .29);
  box(M.dark, x, .166, z - .015, .62, .012, .17);
  label(M.labels, [0, 64, 256, 36], x, 1.35, z + .023, .56, .078);
  box(M.metal, x + .5, 1.61, z - .052, .13, .2, .14);
  box(M.lamp, x + .5, 1.61, z + .025, .088, .13, .014);
  box(M.metal, x + .5, 1.725, z - .035, .18, .03, .19);
  box(M.door, f.cx - .62, 1.7, f.front + .018, .31, .13, .036);
  label(M.labels, [f.B ? 128 : 0, kind * 32, 128, 32], f.cx - .62, 1.7, f.front + .043, .285, .1);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .035, .08, 1.57, .1);
    box(M.trim, 0, 1.71, .035, .82, .08, .1);
    for (const yy of [.43, 1.4]) box(M.brass, -.325, yy, .083, .025, .1, .04);
    for (const s of [-1, 0, 1]) box(M.post, s * .2, .905, .145, .018, 1.25, .012);
    box(M.brass, .21, .93, .18, .028, .17, .04);
    box(M.stone, 0, .045, .12, .88, .09, .24);
    box(M.trim, 0, .135, .08, .76, .09, .16);
    label(M.labels, [0, 100, 256, 30], 0, 1.92, .007, .6, .13);
    box(M.metal, -.57, 1.7, .055, .16, .22, .11);
    box(M.lamp, -.57, 1.7, .117, .1, .14, .014);
  });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .125 * scale, z, .135 * scale, .25 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .25 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .27 * scale, z, .123 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .39 * scale, z, .025, .26 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * scale, (.44 + i * .06) * scale,
      z + Math.sin(a) * .05 * scale, .13 * scale, .14 * scale, .11 * scale);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, .205, z, .055, .41, .3);
    box(M.metal, x + s * width * .36, .57, z - .115, .04, .35, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .435, z - .1 + i * .095, width, .05, .08);
  for (const y of [.58, .7]) box(M.wood, x, y, z - .115, width, .085, .035);
}

function menu(M, f, kind) {
  const x = f.wx[0], z = f.front + .46, y = .35 * Math.cos(Math.PI / 15) + .0175 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .075, .5, .7, .035);
    transform(p, { rotX: -s * 12, about: [x, y, z + s * .075] });
  }
  box(M.brass, x, .1, z, .41, .025, .27);
  cylinder(M.brass, x, y + .35 * Math.cos(Math.PI / 15), z, .015, .52, { axis: 'x', seg: 8, res: 8 });
  const p = label(M.labels, [kind * 128, 130, 128, 62], x, y + .055, z + .098, .44, .28);
  transform(p, { rotX: -12, about: [x, y, z + .075] });
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.63, y = f.B ? 2.78 : 1.95, x = f.cx + .16 * f.bw, back = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .28, y - .255, back - .1, .035, .035, .2);
    box(M.metal, x + s * .28, y - .17, back - .025, .035, .18, .05);
  }
  roundedBox(M.trim, x, y, back - .105, .79, .47, .18, .028, soft);
  cylinder(M.dark, x - .15, y, back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .219, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .224, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .29, back - .025, .04, .55, .05);
  // Surface-mounted electricity meter and conduit connect directly to the AC feed.
  const mx = x + .45, meterTop = 1.36, feedTop = y - .55;
  roundedBox(M.steel, mx, 1.2, back - .055, .24, .32, .11, .018, soft);
  box(M.dark, mx, 1.25, back - .116, .15, .085, .014);
  for (let i = 0; i < 3; i++) box(M.mint, mx - .042 + i * .042, 1.25, back - .127, .02, .039, .008);
  box(M.brass, mx + .065, 1.105, back - .116, .025, .025, .014);
  box(M.trim, mx, (meterTop + feedTop) / 2, back - .025, .04, feedTop - meterTop, .05);
  box(M.slate, f.cx, top - .035, back - .18, f.bw + .2, .07, .08);
  for (const px of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    box(M.pipe, px, top - .055, back - .13, .066, .066, .18);
    for (let yy = .4; yy < top; yy += 1.1) box(M.metal, px, yy, back - .039, .085, .035, .078);
    box(M.pipe, px, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .42 - i * .38, bz = back - .125;
    roundedBox(i ? M.leafLight : M.door, bx, .23, bz, .29, .46, .19, .02, soft);
    box(M.metal, bx, .475, bz, .32, .04, .21);
    label(M.labels, [i * 128, 192, 128, 32], bx, .3, bz - .102, .21, .075, '-z');
  }
}

function flowerBox(M, x, z, kind) {
  const width = .65, y = 3.055;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .22, y - .065, z + .08, .035, .035, .16);
    box(M.metal, x + s * .22, y - .02, z + .025, .035, .15, .05);
  }
  box(M.pot, x, y, z + .13, width, .15, .23);
  box(M.soil, x, y + .079, z + .13, width - .045, .008, .18);
  for (let i = -1; i <= 1; i++) {
    foliage(M.leaf, x + i * .18, y + .145, z + .13, .095, .095, .075);
    cylinder(kind ? M.lilac : M.butter, x + i * .18, y + .245, z + .13, .042, .035, { seg: 6, res: 8 });
  }
}

function shopDetails(M, f, row, kind) {
  // A shallow notice cabinet is screwed to the previously blank left wall.
  box(M.wood, f.left - .027, 1.49, f.cz + .15, .054, .62, .51);
  label(M.labels, [kind * 128, 130, 128, 62], f.left - .059, 1.56, f.cz + .15, .46, .27, '-x');
  label(M.labels, [0, 64, 256, 36], f.left - .06, 1.29, f.cz + .15, .46, .075, '-x');
  if (kind) {
    // A working-height demo keypad sits on the returned entrance jamb.
    const x = row.entrance.x + .5, z = row.entrance.z;
    roundedBox(M.door, x, 1.24, z - .035, .13, .24, .07, .012, soft);
    box(M.sky, x, 1.28, z + .006, .083, .09, .012);
    for (let i = 0; i < 3; i++) box(M.brass, x - .028 + i * .028, 1.19, z + .007, .012, .012, .012);
    box(M.metal, x - .064, 1.24, z - .03, .022, .17, .05);
  }
  if (f.B) for (const x of f.wx) flowerBox(M, x, f.front, kind);
}

export async function makeShop(row, kind = 0) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.12214, .17789, .20156, 1]); add('roof', [.12214, .17789, .20156, 1], { texture: 2 });
  add('glass', [.346704, .62396, .55834, 1]);
  add('door', kind ? (B ? [.115, .245, .14, 1] : [.13843, .26225, .22697, 1]) : (B ? [.14, .135, .255, 1] : [.10, .205, .28, 1]));
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('wood', [1, 1, 1, 1], { texture: 4 });
  add('metal', rgba(P.charcoal, .43)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .5));
  add('cream', rgba(P.cream)); add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('soil', rgba(WOODS.walnut.base, .27));
  add('leaf', rgba(P.sage, .4)); add('leafLight', rgba(P.mint, .58)); add('dark', rgba(P.charcoal, .32));
  for (const c of ['mint', 'sky', 'lilac', 'clay', 'butter']) add(c, rgba(P[c], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  const top = B ? 4.13 : 2.63;
  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, kind);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, 0,
    w => kind ? homeDisplay(M, w, i === 1, B) : computerDisplay(M, w, i === 1, B));
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75);
  entrance(M, f, row, kind); rearDoor(M, f); utilities(M, f);
  shopDetails(M, f, row, kind);
  menu(M, f, kind);
  bench(M, f.wx[1], f.front + .42, Math.min(1.0, f.ww * .8));
  plant(M, f.left + .22, f.front + .55, B ? 1.0 : .85);
  plant(M, f.right - .22, f.front + .63, .75);

  // Include every decal vertex: the kit's normal size check excludes decals.
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of allParts()) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], p.positions[i]); max[k] = Math.max(max[k], p.positions[i]);
  }
  for (const [k, target] of [row.w, row.h, row.d].entries()) {
    const expectedMin = k === 1 ? 0 : -target / 2;
    if (Math.abs(min[k] - expectedMin) > 1e-6 || Math.abs(max[k] - (expectedMin + target)) > 1e-6) {
      throw Error(`C10 exact bounds axis ${k}: ${min[k]} .. ${max[k]} (expected ${expectedMin} .. ${expectedMin + target})`);
    }
  }
  // Reviewed cream-shop comparisons establish the lighter bake for nested frames.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
