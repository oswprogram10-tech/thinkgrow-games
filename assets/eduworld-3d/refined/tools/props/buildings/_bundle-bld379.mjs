import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld379-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// The reviewed bld202 plan, checked against all four T09 original meshes.
// The asymmetric B canopy and parapet, rather than an added base, define its bounds.
export function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices) {
  const a = vertices[1].map((v, i) => v - vertices[0][i]);
  const b = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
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
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const vertices = [[x, y - ry, z]], normals = [[0, -1, 0]], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      vertices.push([x + n[0] * rx, y + n[1] * ry, z + n[2] * rz]);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...nn);
      normals.push(nn.map(v => v / len)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = vertices.length;
  vertices.push([x, y + ry, z]); normals.push([0, 1, 0]); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions: vertices.flat(), normals: normals.flat(), uvs, indices,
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
    box(M.roof, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.roof, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.roof, x, H - .016, z, hw, .032, .065);
  const vz = z - .8, vy = e + (H - e) * (1 - .8 / hd);
  cylinder(M.steel, x + f.bw * .26, vy + .075, vz, .075, .24, { seg: 8, res: 8 });
  cylinder(M.roof, x + f.bw * .26, vy + .21, vz, .12, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.roof, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Keep the original thin cream parapet and the full solid rooftop block.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.roof, M.roof, x, 4.95, z, w + .4, d + .4, .7, { ridge: 'x', slab: .11, res: 0 });
  for (const s of [-1, 1]) box(M.roof, x, 4.895, z + s * (d / 2 + .2), w + .4, .11, .09);
  cylinder(M.roof, x, 5.65, z, H - 5.65, w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.615, z + d / 2 + .018, .48, .43, .036);
  for (const s of [-1, 1]) box(M.trim, x + s * .26, 4.615, z + d / 2 + .024, .04, .49, .048);
  for (let i = 0; i < 4; i++) box(M.steel, x, 4.49 + i * .075, z + d / 2 + .044, .39, .024, .016);
  const tx = f.cx + f.bw * .27, tz = f.cz - .48;
  for (const dx of [-.16, .16]) box(M.dark, tx + dx, 4.3, tz, .055, .08, .39);
  cylinder(M.steel, tx, 4.64, tz, .24, .6, { seg: 10, res: 8 });
  for (const yy of [4.39, 4.87]) cylinder(M.pipe, tx, yy, tz, .252, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.97, tz, .26, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .27, 4.46, tz, .08, .04, .04);
  box(M.pipe, tx + .3, 4.36, tz, .04, .2, .04);
}

function window(M, x, y, z, w, h, angle, scene = -1, B = false) {
  local(x, y, z, angle, () => {
    // Original flat opaque jade pane, 65 mm frame and 35 mm glazing bars.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (scene >= 0) {
      label(M.rooms, [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128], 0, 0, .069, w - .13, h - .13);
    } else {
      for (const s of [-1, 1]) box(B ? M.lilac : M.curtain, s * (w / 2 - .115), .02, .073, .065, h - .17, .012);
      box(M.pot, w * .23, -h / 2 + .115, .074, .12, .1, .018);
      foliage(M.leaf, w * .23, -h / 2 + .21, .082, .085, .09, .015);
    }
    box(M.trim, 0, 0, .097, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .097, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function canopy(M, f, kind) {
  const B = f.B, y = B ? 2.215 : 2.015, d = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  const edge = z + d / 2;
  // Small inlaid edge marks keep the entire original solid canopy colour readable.
  const n = Math.floor(w / .4);
  for (let i = 0; i < n; i += 2) label(M.trim, [0, 0, 256, 256], f.cx - w / 2 + (i + .5) * w / n,
    y + .068, edge - .035, .055, .045, 'up');
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    // The two tops meet edge-to-edge, avoiding a coplanar patch at the corner.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  const bottom = y + .065, top = sy - .28;
  for (const s of [-1, 1]) {
    box(M.dark, f.cx + s * .55, (bottom + top) / 2, sz, .035, top - bottom, .035);
    box(M.dark, f.cx + s * .55, sy - .26, (f.front + sz) / 2, .035, .035, sz - f.front + .04);
  }
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [0, kind * 128, 512, 128], f.cx, sy, sz + .051, 1.57, .67, '+z', 512, 256);
}

function entrance(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('T09 entrance must face +z');
  const bottom = .18, top = f.B ? 2.07 : 1.9, height = top - bottom, depth = z - f.front;
  // The short, dark returned jambs join the closed original wall to the catalog door.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .425, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, bottom + height / 2, z - .01, .07, height, .08);
  }
  box(M.door, x, top - .035, f.front + depth / 2, .92, .07, depth);
  box(M.trim, x, top - .035, z - .01, .92, .07, .08);
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .78, height - .09, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, bottom + height * .68, z + .009, .23, height * .3, .018);
    box(M.brass, x + s * .285, bottom + height / 2, z + .02, .016, height - .28, .016);
  }
  box(M.brass, x + .285, .98, z + .049, .03, .23, .027);
  for (const y of [.88, 1.08]) box(M.brass, x + .285, y, z + .03, .03, .018, .05);
  box(M.stone, x, .04, z + .01, 1.01, .08, .42);
  box(M.trim, x, .115, z - .04, .93, .07, .3);
  box(M.dark, x, .155, z + .015, .66, .012, .17);
  box(M.trim, x, .171, z - .025, .8, .018, .09);
  label(M.labels, [0, 65, 256, 35], x - .055, .63, z + .004, .46, .08);
  const lx = x + .49;
  box(M.dark, lx, 1.62, z - .04, .13, .2, .14);
  box(M.lamp, lx, 1.62, z + .039, .09, .13, .018);
  box(M.dark, lx, 1.735, z - .014, .17, .03, .2);
  box(M.door, x - .6, 1.72, f.front + .018, .31, .12, .036);
  label(M.labels, [f.B ? 128 : 0, kind * 32, 128, 32], x - .6, 1.72, f.front + .041, .29, .095);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .103, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .04, .08, 1.57, .08);
    box(M.trim, 0, 1.71, .04, .82, .08, .08);
    for (const dx of [-.2, 0, .2]) box(M.brass, dx, .905, .144, .016, 1.25, .018);
    box(M.brass, .21, .94, .173, .03, .16, .04);
    box(M.stone, 0, .045, .12, .89, .09, .24);
    box(M.trim, 0, .135, .07, .77, .09, .14);
    label(M.labels, [0, 100, 256, 30], 0, 1.92, .007, .62, .13);
    box(M.dark, -.56, 1.65, .06, .17, .23, .12);
    box(M.lamp, -.56, 1.65, .13, .11, .15, .02);
  });
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .235 * size, z, .142 * size, .035 * size, { seg: 8, res: 8 });
  cylinder(M.dark, x, .259 * size, z, .117 * size, .008, { seg: 8, res: 8 });
  box(M.wood, x, .37 * size, z, .025, .24 * size, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .06 * size, (.41 + i % 2 * .1) * size,
      z + Math.sin(a) * .05 * size, .12 * size, .12 * size, .095 * size);
  }
}

function cabinet(M, f, kind) {
  const x = f.cx - .32 * f.bw, z = f.front + .6;
  // Preserve the original low wooden service counter and its large crossed-tool emblem.
  for (const s of [-1, 1]) box(M.dark, x + s * .34, .075, z, .06, .15, .3);
  box(M.wood, x, .45, z, .9, .6, .4);
  box(M.post, x, .773, z, .94, .046, .43);
  for (const yy of [.3, .47, .64]) {
    box(M.post, x, yy, z + .211, .84, .016, .018);
    box(M.brass, x + .25, yy + .045, z + .226, .13, .018, .024);
  }
  label(M.labels, [kind * 128, 130, 128, 60], x - .07, .47, z + .224, .48, .24);
  const ez = z + .245;
  box(M.post, x, .98, ez - .025, .045, .42, .05);
  box(M.post, x, .78, z + .12, .045, .04, .27);
  for (const angle of [-34, 34]) {
    const part = box(M.trim, x, 1.18, ez, .085, .66, .028);
    transform(part, { rotZ: angle, about: [x, 1.18, ez] });
  }
  cylinder(M.brass, x, 1.18, ez + .022, .045, .018, { axis: 'z', seg: 8, res: 8 });
  box(M.steel, x + .28, .82, z - .055, .19, .05, .15);
  cylinder(M.dark, x + .28, .86, z - .055, .045, .035, { seg: 8, res: 8 });
}

function scooter(M, x, z, B, kind) {
  const paint = kind ? (B ? M.clay : M.sky) : (B ? M.mint : M.canopy);
  for (const dx of [-.28, .28]) {
    cylinder(M.dark, x + dx, .105, z, .105, .065, { axis: 'z', seg: 10, res: 8 });
    cylinder(M.steel, x + dx, .105, z + .039, .042, .018, { axis: 'z', seg: 8, res: 8 });
  }
  box(paint, x, .174, z, .62, .065, .14);
  box(M.dark, x - .04, .212, z, .34, .012, .1);
  box(M.steel, x + .28, .19, z, .035, .18, .04);
  const stem = box(paint, x + .25, .67, z, .045, .94, .045);
  transform(stem, { rotZ: -9, about: [x + .25, .67, z] });
  box(M.dark, x + .325, 1.13, z, .04, .04, .35);
  for (const s of [-1, 1]) box(M.dark, x + .325, 1.13, z + s * .13, .065, .06, .09);
  box(M.lamp, x + .352, .98, z + .005, .035, .045, .055);
  box(M.brass, x - .28, .213, z + .081, .07, .028, .012);
  const rx = x - .05, rz = z - .17;
  for (const dx of [-.4, .4]) {
    box(M.steel, rx + dx, .23, rz, .035, .46, .035);
    box(M.dark, rx + dx, .025, rz, .13, .05, .14);
  }
  box(M.steel, rx, .46, rz, .835, .035, .035);
  // A clamp and two low wheel guides connect the parked vehicle to its rack.
  box(M.steel, x + .215, .46, z - .075, .13, .035, .17);
  for (const s of [-1, 1]) box(M.steel, x - .28, .06, z + s * .065, .24, .035, .025);
}

function serviceGear(M, f, kind) {
  const x = f.left + .16, z = f.front + .52;
  if (!kind) {
    // A public floor pump, complete with pressure dial and a returned air hose.
    box(M.dark, x, .04, z, .24, .08, .2);
    cylinder(M.door, x, .39, z, .038, .62, { seg: 8, res: 8 });
    cylinder(M.steel, x, .715, z, .022, .09, { seg: 8, res: 8 });
    box(M.dark, x, .776, z, .27, .055, .055);
    box(M.steel, x + .035, .58, z + .026, .09, .035, .055);
    cylinder(M.dark, x + .075, .58, z + .059, .065, .034, { axis: 'z', seg: 10, res: 8 });
    cylinder(M.trim, x + .075, .58, z + .079, .05, .009, { axis: 'z', seg: 10, res: 8 });
    const needle = box(M.door, x + .081, .589, z + .088, .008, .056, .008);
    transform(needle, { rotZ: -34, about: [x + .075, .58, z + .088] });
    cylinder(M.dark, x + .12, .355, z - .035, .013, .47, { seg: 6, res: 8 });
    cylinder(M.dark, x + .07, .59, z - .035, .013, .1, { axis: 'x', seg: 6, res: 8 });
    cylinder(M.dark, x + .08, .12, z - .035, .013, .08, { axis: 'x', seg: 6, res: 8 });
    box(M.brass, x + .038, .12, z - .035, .025, .055, .03);
  } else {
    // A narrow charging/return pedestal stands beside the original service counter.
    box(M.dark, x, .055, z, .28, .11, .24);
    roundedBox(M.door, x, .44, z, .26, .66, .23, .015, soft);
    box(M.steel, x, .795, z, .28, .05, .25);
    box(M.dark, x, .65, z + .123, .16, .12, .016);
    for (const s of [-1, 1]) {
      box(M.steel, x + s * .04, .654, z + .136, .027, .044, .01);
      box(M.mint, x + s * .04, .687, z + .136, .018, .012, .01);
    }
    box(M.trim, x, .458, z + .123, .115, .17, .016);
    box(M.trim, x, .552, z + .123, .041, .018, .016);
    const a = box(M.brass, x + .005, .48, z + .137, .017, .075, .01);
    transform(a, { rotZ: -28, about: [x + .005, .48, z + .137] });
    const b = box(M.brass, x - .005, .43, z + .137, .017, .075, .01);
    transform(b, { rotZ: -28, about: [x - .005, .43, z + .137] });
    box(M.brass, x, .455, z + .137, .043, .017, .01);
    label(M.labels, [128, 224, 128, 32], x, .29, z + .138, .215, .061);
    // The cable has a connected top return and a plug clipped to the pedestal.
    cylinder(M.dark, x + .143, .355, z, .012, .43, { seg: 6, res: 8 });
    cylinder(M.dark, x + .12, .57, z, .012, .046, { axis: 'x', seg: 6, res: 8 });
    cylinder(M.dark, x + .12, .14, z, .012, .046, { axis: 'x', seg: 6, res: 8 });
    box(M.steel, x + .104, .16, z, .025, .06, .035);
  }
}

function flowerBoxes(M, f, kind) {
  for (const x of f.wx) {
    const z = f.front + .14, w = .7;
    for (const s of [-1, 1]) {
      box(M.dark, x + s * .22, 3.015, f.front + .022, .03, .17, .044);
      box(M.dark, x + s * .22, 2.98, f.front + .12, .03, .04, .24);
    }
    box(kind ? M.door : M.pot, x, 3.075, z, w, .15, .22);
    box(M.dark, x, 3.157, z, w - .04, .014, .18);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * .19;
      box(M.leaf, xx, 3.22, z, .017, .12, .017);
      foliage(i ? M.leaf : M.leafLight, xx, 3.235, z, .1, .067, .075);
      cylinder(kind ? M.lilac : M.clay, xx, 3.31, z, .039, .035, { seg: 6, res: 8 });
    }
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .32, .205, z, .05, .41, .24);
    box(M.dark, x + s * .32, .53, z + .1, .035, .32, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .435, z - .085 + i * .085, .89, .05, .065);
  for (const yy of [.55, .66]) box(M.wood, x, yy, z + .1, .89, .08, .035);
}

function utilities(M, f, kind) {
  const top = f.B ? 4.13 : 2.63, y = f.B ? 2.85 : 1.91, x = f.cx + .17 * f.bw, back = f.back;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .27, y - .255, back - .1, .035, .035, .2);
    box(M.dark, x + s * .27, y - .17, back - .025, .035, .18, .04);
  }
  roundedBox(M.trim, x, y, back - .105, .79, .47, .18, .028, soft);
  cylinder(M.dark, x - .15, y, back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .219, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .221, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .202, .17, .015, .012);
  box(M.trim, x + .43, y - .28, back - .03, .04, .54, .06);
  box(M.pipe, f.cx, top - .055, back - .05, f.bw, .07, .09);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .12);
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    box(M.pipe, px, top - .055, back - .125, .066, .065, .16);
    for (let yy = .4; yy < top; yy += 1.1) box(M.dark, px, yy, back - .04, .085, .035, .08);
    box(M.pipe, px, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .35 - i * .35, bz = back - .12;
    roundedBox(i ? M.sage : M.door, bx, .23, bz, .27, .46, .19, .02, soft);
    box(M.dark, bx, .4775, bz, .3, .035, .21);
    label(M.labels, [i * 128, 192, 128, 32], bx, .3, bz - .103, .2, .07, '-z');
  }
  bench(M, f.cx + .025 * f.bw, back - .11);
  // A small, wall-mounted service notice fills the original blank left side.
  box(M.door, f.left - .026, 1.4, f.cz + .15, .052, .58, .5);
  label(M.labels, [kind * 128, 130, 128, 60], f.left - .058, 1.46, f.cz + .15, .45, .27, '-x');
  label(M.labels, [0, 65, 256, 35], f.left - .059, 1.21, f.cz + .15, .45, .075, '-x');
}

export default async function make(row) {
  const kind = row.short.includes('-07-') ? 1 : 0, B = row.h > 4, f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  // Reviewed cream inputs stay bright under the game's lighting. Roof and glass remain flat.
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('skirt', [1, 1, 1, 1], { texture: 4 });
  add('roof', [.1221, .1779, .2016, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('door', kind ? (B ? [.105, .14, .235, 1] : [.10, .205, .28, 1]) : (B ? [.105, .23, .145, 1] : [.1384, .2623, .227, 1]));
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.6584, .4397, .147, 1]);
  add('wood', [1, 1, 1, 1], { texture: 3 });
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('curtain', rgba(P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  for (const c of ['sage', 'mint', 'sky', 'lilac', 'clay']) add(c, rgba(P[c], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('rooms', [1, 1, 1, 1], { texture: 2 });

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.skirt, f.cx, .265, f.cz, f.bw + .012, .17, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, kind);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, 0, kind * 2 + i, B);
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, 90, -1, B);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75, 0, -1, B);
  entrance(M, f, row, kind); rearDoor(M, f); cabinet(M, f, kind);
  scooter(M, f.wx[1], f.front + .54, B, kind);
  serviceGear(M, f, kind);
  if (B) flowerBoxes(M, f, kind);
  plant(M, f.right - .16, f.front + .75, B ? .88 : .76);
  utilities(M, f, kind);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
