import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld295-art.mjs';

const soft = { seg: 1, res: 20 };
const tube = { seg: 8, res: 20 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Measurements of the four originals, expressed from each catalog footprint.
function form(row) {
  const B = row.short.includes('-b-'), tower = row.short.includes('-02-');
  if (tower) {
    const bw = row.w - .5, bd = row.d - .69, cz = -.095;
    return { B, tower, bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2,
      left: -bw / 2, right: bw / 2, top: row.h - .28, edge: row.d / 2 };
  }
  const bw = row.w - .4, bd = row.d - (B ? .49 : .4);
  return { B, tower, bw, bd, cz: 0, front: bd / 2, back: -bd / 2 - .04,
    left: -bw / 2, right: bw / 2, top: 2.77, edge: row.d / 2 };
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  // Half-pixel gutters keep adjacent atlas cells from bleeding at street distance.
  const a = (u + .5) / tw, b = (v + .5) / th, c = (u + rw - .5) / tw, d = (v + rh - .5) / th;
  p.uvs = [a, d, c, d, c, b, a, b];
  return p;
}

function face(material, points) {
  const u = points[1].map((v, i) => v - points[0][i]), v = points[2].map((q, i) => q - points[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: points.flat(), normals: points.flatMap(() => n.map(q => q / len)),
    uvs: points.flatMap(q => [q[0], q[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(q => q[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(q => q[k]))) } };
  allParts().push(p);
  return p;
}

function leaf(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 8;
  for (let ring = 1; ring <= 3; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j * Math.PI / 4, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...normal);
      normals.push(...normal.map(q => q / len)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * 9 + j;
      indices.push(k, k + 10, k + 1, k, k + 9, k + 10);
    }
    const k = 19 + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function plant(M, x, z, floor = .18, scale = 1) {
  cylinder(M.pot, x, floor + .12 * scale, z, .14 * scale, .24 * scale, tube);
  cylinder(M.gold, x, floor + .24 * scale, z, .15 * scale, .035 * scale, tube);
  box(M.wood, x, floor + .35 * scale, z, .025, .23 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .075 * scale,
      floor + (.43 + i % 2 * .1) * scale, z + Math.sin(a) * .07 * scale, .14 * scale, .15 * scale, .11 * scale);
  }
}

function bench(M, x, z, floor, width, back = true) {
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(M.dark,
    x + s * width * .36, (floor + .5) / 2, z + t * .12, .045, .5 - floor, .045);
  for (let i = 0; i < 3; i++) box(M.wood, x, .545, z - .127 + i * .127, width, .09, .115, { uv: .7 });
  if (back) {
    for (const s of [-1, 1]) box(M.dark, x + s * width * .36, .68, z - .15, .035, .40, .035);
    for (const y of [.68, .81]) box(M.wood, x, y, z - .15, width, .09, .035, { uv: .7 });
  }
}

function parkingSign(M, f, z) {
  const wall = f.tower ? f.front : -f.bd / 2 + .04;
  const reach = z - .045 - wall;
  for (const s of [-1, 1]) box(M.steel, s * .57, 2.375, wall + reach / 2,
    .10, .19, Math.max(.012, reach + .012));
  box(M.accent, 0, 2.375, z, 1.5, .75, .09);
  label(M.labels, [f.B ? 64 : 0, 0, 64, 64], 0, 2.375, z + .052, .59, .59);
  for (const s of [-1, 1]) box(M.gold, s * .69, 2.375, z + .051, .018, .61, .015);
}

function serviceDoor(M, x, z, floor = .18, height = 1.60, angle = 180, width = .64) {
  local(x, 0, z, angle, () => {
    // Independent leaf and 6 cm frame, with the leaf sitting clear of the backing wall.
    box(M.door, 0, floor + height / 2, .031, width, height, .05);
    for (const s of [-1, 1]) box(M.trim, s * (width / 2 + .03), floor + height / 2, .025, .06, height + .08, .08);
    box(M.trim, 0, floor + height + .03, .025, width, .06, .08);
    for (let i = 0; i < 3; i++) box(M.gold, (i - 1) * width * .27,
      floor + height / 2, .065, .018, height - .20, .012);
    box(M.gold, width * .29, floor + height * .52, .085, .027, .19, .035);
    for (const y of [floor + height * .52 - .065, floor + height * .52 + .065])
      box(M.gold, width * .29, y, .063, .027, .022, .065);
    box(M.stone, 0, .045, .04, width + .18, .09, .24);
    box(M.trim, 0, .135, .02, width + .14, .09, .18);
  });
}

function window(M, x, y, z, angle, w = .94, h = .66, alternate = false) {
  local(x, y, z, angle, () => {
    // Clean, flat jade panes retain the original glazing colour; no reflection/noise overlay.
    box(M.glass, 0, 0, .021, w - .12, h - .12, .022);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .03), 0, .035, .06, h, .07);
      box(M.trim, 0, s * (h / 2 - .03), .035, w - .12, .06, .07);
    }
    box(M.trim, 0, -h / 2 - .015, .045, w + .08, .07, .14);
    box(M.gold, 0, 0, .064, .028, h - .12, .02);
    box(M.wood, 0, -h * .24, .042, w - .17, .025, .025);
    if (alternate) {
      for (let i = 0; i < 3; i++) box([M.accent, M.clay, M.gold][i], -.24 + i * .12,
        -h * .24 + .10, .044, .075, .18, .018);
    } else {
      box(M.dark, -.15, -.015, .045, .27, .20, .018);
      box(M.screen, -.15, .005, .058, .22, .13, .008);
      box(M.dark, -.15, -.13, .045, .025, .045, .018);
      box(M.pot, .25, -.11, .045, .11, .12, .018);
      leaf(M.leaf, .25, -.005, .045, .075, .09, .015);
    }
  });
}

function acUnit(M, x, y, z) {
  local(x, y, z, 180, () => {
    for (const s of [-1, 1]) {
      box(M.steel, s * .25, -.22, .075, .035, .035, .15);
      box(M.steel, s * .25, -.15, .018, .035, .17, .035);
    }
    roundedBox(M.paper, 0, 0, .063, .70, .40, .12, .018, soft);
    cylinder(M.dark, -.14, 0, .132, .13, .016, { ...tube, axis: 'z', seg: 12 });
    cylinder(M.steel, -.14, 0, .146, .045, .012, { ...tube, axis: 'z' });
    for (let i = -2; i <= 2; i++) box(M.steel, -.14, i * .042, .150, .22, .01, .012);
    for (let i = 0; i < 4; i++) box(M.pipe, .21, -.10 + i * .06, .131, .15, .016, .012);
    box(M.paper, .39, -.12, .016, .026, .47, .032);
  });
}

function bins(M, x, z, floor, angle = 0) {
  local(x, floor, z, angle, () => {
    for (let i = 0; i < 2; i++) {
      const bx = (i - .5) * .32;
      box(i ? M.accent : M.canopy, bx, .23, 0, .27, .46, .25);
      box(M.dark, bx, .47, 0, .29, .04, .27);
      box(M.paper, bx, .39, .132, .14, .04, .012);
      label(M.labels, [128 + i * 64, 192, 64, 24], bx, .27, .133, .23, .085);
    }
  });
}

function kiosk(M, f, x, z, floor) {
  box(M.dark, x, floor + .025, z, .42, .05, .39);
  roundedBox(M.accent, x, floor + .57, z, .34, 1.08, .30, .022, soft);
  box(M.dark, x, floor + .84, z + .159, .26, .24, .018);
  label(M.labels, [0, 216, 128, 40], x, floor + .84, z + .173, .23, .17);
  label(M.labels, [f.B ? 128 : 0, 112, 128, 80], x, floor + .46, z + .159, .27, .28);
  box(M.gold, x + .07, floor + .65, z + .171, .10, .018, .018);
  box(M.dark, x, floor + .22, z + .159, .23, .035, .018);
  box(M.gold, x, floor + .19, z + .184, .25, .023, .07);
}

function tower(M, row, f) {
  const t = .16, low = .18, dh = 1.52;
  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  // Closed original tower envelope; the front wall has a real door recess.
  for (const s of [-1, 1]) {
    const l = s < 0 ? f.left : .44, r = s < 0 ? -.44 : f.right;
    box(M.wall, (l + r) / 2, low + dh / 2, f.front - t / 2, r - l, dh, t, { res: .55 });
  }
  // One continuous upper face avoids shade seams and sample rows coinciding with every band.
  box(M.wall, 0, (low + dh + f.top) / 2, f.front - t / 2, f.bw, f.top - low - dh, t, { res: .55 });
  box(M.wall, 0, (low + f.top) / 2, f.back + t / 2, f.bw, f.top - low, t, { res: .9 });
  for (const s of [-1, 1]) box(M.wall, s * (f.bw / 2 - t / 2),
    (low + f.top) / 2, f.cz, t, f.top - low, f.bd - t * 2, { res: .9 });
  box(M.roof, 0, f.top + .065, f.cz, row.w - .1, .13, row.d - .29);
  // Original flat dark slate roof and the same 10 cm cream parapet, 28 cm tall.
  for (const s of [-1, 1]) {
    box(M.trim, s * (row.w / 2 - .05), row.h - .14, f.cz, .1, .28, row.d - .29);
    box(M.trim, 0, row.h - .14, f.cz + s * (row.d / 2 - .145), row.w - .1, .28, .1);
  }
  const bandW = f.bw * .8727, count = f.B ? 9 : 7;
  for (let i = 1; i <= count; i++) box(M.roof, 0, .8 * i + .035,
    f.front + .03, bandW, .07, .055);
  // Slim, quiet metal panel seams, leaving the cream wall faces flat and uninterrupted.
  for (const s of [-1, 1]) {
    box(M.joint, s * f.bw * .31, (2.9 + f.top - .4) / 2,
      f.front + .002, .012, f.top - 3.3, .004);
    box(M.trim, s * (f.bw / 2 - .035), (low + f.top) / 2, f.front + .014, .07, f.top - low, .028);
  }
  const ex = row.entrance.x, ez = row.entrance.z;
  // The door's outside face lies exactly on the catalog entrance plane.
  const depth = ez - f.front;
  for (const s of [-1, 1]) box(M.trim, ex + s * .40, .94,
    f.front + depth / 2, .08, 1.52, depth);
  box(M.trim, ex, 1.64, f.front + depth / 2, .72, .12, depth);
  box(M.door, ex, .88, ez - .03, .72, 1.4, .06);
  for (let i = 0; i < 3; i++) box(M.gold, ex + (i - 1) * .216, .88, ez + .01, .018, 1.20, .012);
  box(M.gold, ex + .208, .90, ez + .052, .028, .20, .03);
  for (const y of [.835, .965]) box(M.gold, ex + .208, y, ez + .029, .028, .024, .06);
  box(M.stone, ex, .04, f.edge - .14, .90, .08, .28);
  box(M.trim, ex, .11, f.edge - .24, .90, .06, .28);
  box(M.trim, ex, .16, ez - .02, .72, .04, .17);
  box(M.dark, ex, .147, f.edge - .24, .65, .014, .18);
  parkingSign(M, f, f.front + .12);
  // Korean name plate stays on the tower wall, well below the existing roof edge.
  const sy = f.top - .60;
  box(M.accent, 0, sy, f.front + .025, f.bw * .79, .44, .05);
  label(M.names, [0, f.B ? 64 : 0, 512, 64], 0, sy, f.front + .058,
    f.bw * .77, .39, '+z', 512, 256);
  window(M, f.right, 1.83, .59, 90, 1.08, .72, f.B);
  if (f.B) window(M, f.right, 3.77, .59, 90, .78, .54, false);
  // A wall-supported small rain hood and a warm door light.
  box(M.canopy, ex, 1.78, f.front + .135, 1.06, .07, .27);
  for (const s of [-1, 1]) box(M.steel, ex + s * .39, 1.725, f.front + .07, .025, .07, .14);
  box(M.dark, .58, 1.63, f.front + .055, .13, .18, .11);
  box(M.lamp, .58, 1.63, f.front + .118, .09, .13, .018);
  box(M.accent, -.69, 1.48, f.front + .02, .43, .18, .04);
  label(M.labels, [f.B ? 128 : 0, 64, 128, 24], -.69, 1.48, f.front + .047, .40, .145);
  kiosk(M, f, -.99, f.front + .22, 0);
  plant(M, f.right - .25, f.front + .02, .18, .83);
  serviceDoor(M, -.55, f.back, .18, 1.60, 180, .68);
  acUnit(M, f.bw * .25, 2.15, f.back);
  bins(M, f.right + .11, f.back + .62, 0, 90);
  local(f.left, 0, .45, -90, () => {
    for (const z of [.075, .18]) {
      for (const x of [-.34, .34]) cylinder(M.steel, x, .34, z, .025, .68, tube);
      box(M.steel, 0, .68, z, .73, .05, .05);
    }
  });
  // Low wide rooftop exhaust boxes fit entirely below the retained parapet height.
  for (const x of [-.85, .75]) {
    box(M.steel, x, f.top + .18, f.cz - .6, .64, .10, .48);
    box(M.dark, x, f.top + .24, f.cz - .6, .70, .025, .54);
    for (let i = 0; i < 4; i++) box(M.pipe, x - .23 + i * .15, f.top + .258, f.cz - .6, .065, .012, .40);
  }
  drainage(M, f, f.top + .02, f.back - .075);
}

function drainage(M, f, top, z) {
  box(M.pipe, 0, top, z + .02, f.bw, .06, .07);
  for (const x of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, x, (.18 + top) / 2, z, .028, top - .18, tube);
    for (const y of [.42, top / 2, top - .18]) box(M.dark, x, y, z + .027, .075, .025, .06);
    box(M.pipe, x, .16, z - .025, .056, .08, .11);
  }
}

function shelterRoof(M, row, f) {
  if (!f.B) {
    // An inset roof ventilator sits inside the original slab thickness, below its exact top.
    const vx = -row.w * .25, vz = -row.d * .23, vw = .60, vd = .42;
    const l = vx - vw / 2, r = vx + vw / 2, b = vz - vd / 2, fr = vz + vd / 2;
    box(M.canopy, (-row.w / 2 + l) / 2, 2.875, 0, l + row.w / 2, .15, row.d);
    box(M.canopy, (r + row.w / 2) / 2, 2.875, 0, row.w / 2 - r, .15, row.d);
    box(M.canopy, vx, 2.875, (-row.d / 2 + b) / 2, vw, .15, b + row.d / 2);
    box(M.canopy, vx, 2.875, (fr + row.d / 2) / 2, vw, .15, row.d / 2 - fr);
    box(M.dark, vx, row.h - .065, vz, vw, .10, vd);
    for (const s of [-1, 1]) {
      box(M.steel, vx + s * (vw / 2 - .012), row.h - .004, vz, .024, .008, vd);
      box(M.steel, vx, row.h - .004, vz + s * (vd / 2 - .012), vw - .048, .008, .024);
    }
    for (let i = 0; i < 7; i++) box(M.steel, vx - .24 + i * .08, row.h - .012, vz, .045, .01, vd - .07);
  } else {
    // A full low gable with both slopes, filled triangular ends, and the original ridge along x.
    const xl = -row.w / 2, xr = row.w / 2, run = row.d / 2 - .045, e = 2.81, ridge = 3.31;
    face(M.roof, [[xl, e, run], [xr, e, run], [xr, ridge, 0], [xl, ridge, 0]]);
    face(M.roof, [[xr, e, -run], [xl, e, -run], [xl, ridge, 0], [xr, ridge, 0]]);
    for (const [x, sign] of [[xl, -1], [xr, 1]]) {
      const points = [[x, 2.71, -run], [x, 2.71, run], [x, e, run], [x, ridge, 0], [x, e, -run]];
      face(M.roof, sign < 0 ? points : points.reverse());
    }
    // Undersides follow the two slopes, rather than a solid box cutting through the open room.
    face(M.roof, [[xl, e - .1, -run], [xr, e - .1, -run], [xr, ridge - .1, 0], [xl, ridge - .1, 0]]);
    face(M.roof, [[xr, e - .1, run], [xl, e - .1, run], [xl, ridge - .1, 0], [xr, ridge - .1, 0]]);
    for (const s of [-1, 1]) box(M.roof, 0, 2.76, s * (row.d / 2 - .045), row.w, .12, .09);
    cylinder(M.roof, 0, row.h - .05, 0, .05, row.w, { ...tube, axis: 'x', seg: 6 });
    const first = allParts().length, vx = -row.w * .25, vz = -.83;
    box(M.roof, 0, .006, 0, .69, .018, .45);
    box(M.steel, 0, .073, 0, .60, .12, .36);
    box(M.dark, 0, .138, 0, .62, .014, .38);
    for (let i = 0; i < 6; i++) box(M.steel, -.25 + i * .10, .151, 0, .045, .012, .32);
    for (const p of allParts().slice(first)) transform(p, {
      rotX: -Math.atan2(.5, run) * 180 / Math.PI,
      move: [vx, ridge + vz * .5 / run, vz],
    });
  }
  const px = f.bw / 2 - .08, pz = f.bd / 2 - .08;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    // The four original posts remain exactly 9 cm square.
    box(M.trim, sx * px, 1.445, sz * pz, .09, 2.65, .09);
    box(M.trim, sx * px, 2.785, sz * pz, .09, .03, .09);
    box(M.gold, sx * px, .17, sz * pz, .094, .10, .094);
  }
  box(M.trim, 0, 2.765, pz, px * 2, .07, .07);
}

function shelter(M, row, f) {
  box(M.stone, 0, .06, 0, f.bw, .12, f.bd);
  box(M.floor, 0, .125, 0, f.bw - .06, .01, f.bd - .06, { uv: 2 });
  // The source's only wall is the mint rear screen: the front and both sides stay open.
  box(M.glass, 0, 1.445, -f.bd / 2, f.bw, 2.65, .08, { res: .9 });
  shelterRoof(M, row, f);
  const r0 = f.front, r1 = -f.bd * .30, half = .85;
  face(M.ramp, [[-half, .14, r0], [half, .14, r0], [half, .95, r1], [-half, .95, r1]]);
  for (const s of [-1, 1]) face(M.stone, s < 0
    ? [[-half, .13, r1], [-half, .13, r0], [-half, .14, r0], [-half, .95, r1]]
    : [[half, .13, r0], [half, .13, r1], [half, .95, r1], [half, .14, r0]]);
  for (const s of [-1, 1]) {
    const x = s * (half - .045);
    face(M.gold, [[x - .018, .145, r0], [x + .018, .145, r0],
      [x + .018, .955, r1], [x - .018, .955, r1]]);
  }
  for (const s of [-1, 1]) {
    const x = s * f.bw * .32, width = f.bw * .22;
    bench(M, x, -f.bd * .18, .13, width, f.B);
    for (const dx of [-width / 2 - .06, width / 2 + .06])
      box(M.paper, x + dx, .136, .30, .035, .012, 1.22);
  }
  parkingSign(M, f, -f.bd / 2 + .09);
  // A separate fascia sign is supported from the front header without enclosing the opening.
  const sz = f.front - .08;
  for (const s of [-1, 1]) box(M.dark, s * 1.18, 2.70, sz, .025, .13, .025);
  box(M.accent, 0, 2.48, sz, 2.92, .38, .065);
  label(M.names, [0, f.B ? 192 : 128, 512, 64], 0, 2.48, sz + .04, 2.82, .33, '+z', 512, 256);
  for (const x of [-1.82, 1.82]) {
    const ceiling = f.B ? 3.21 - .5 * .37 / (row.d / 2 - .045) : 2.8;
    box(M.steel, x, (2.76 + ceiling) / 2, .37, .026, ceiling - 2.76, .026);
    box(M.dark, x, 2.754, .37, .64, .035, .12);
    box(M.lamp, x, 2.73, .37, .55, .016, .085);
  }
  kiosk(M, f, -1.20, f.front - .52, .13);
  // A working boom gate is the entrance leaf, centred on the catalog interaction point.
  const ex = row.entrance.x, ez = row.entrance.z;
  box(M.stone, ex, .045, (f.front + ez + .035) / 2, 1.98, .09, ez + .035 - f.front);
  box(M.stone, ex - 1.01, .045, ez - .075, .28, .09, .16);
  box(M.accent, ex - 1.01, .63, ez - .075, .24, 1.08, .15);
  box(M.gold, ex - 1.01, 1.19, ez - .075, .25, .05, .15);
  box(M.door, ex, 1.03, ez - .0225, 1.76, .075, .045);
  box(M.steel, ex - .90, 1.03, ez - .04, .06, .13, .09);
  for (let i = 0; i < 5; i++) box(M.gold, ex - .68 + i * .34, 1.03, ez + .005, .14, .068, .012);
  box(M.dark, ex + .96, .52, ez - .02, .055, .80, .055);
  box(M.gold, ex + .96, .95, ez - .02, .085, .06, .085);
  box(M.steel, ex + .96, 1.00, ez - .02, .17, .03, .07);
  label(M.labels, [128, 32, 128, 32], ex - 1.01, .72, ez + .008, .20, .12);
  for (const s of [-1, 1]) {
    plant(M, s * (f.bw / 2 - .42), f.front - .48, .13, f.B ? .92 : .80);
    box(M.accent, s * (f.bw / 2 - .08), 2.25, f.front - .025, .32, .15, .042);
  }
  label(M.labels, [f.B ? 128 : 0, 88, 128, 24], f.bw / 2 - .08,
    2.25, f.front + .003, .29, .115);
  window(M, f.bw * .25, 1.86, f.back, 180, 1.02, .64, f.B);
  serviceDoor(M, -f.bw * .31, f.back, .13, 1.56, 180, .66);
  acUnit(M, f.bw * .25, .95, f.back);
  bins(M, f.bw / 2 - .52, -f.bd / 2 + .40, .13, 0);
  drainage(M, f, 2.78, f.back - .055);
  box(M.accent, f.bw * .07, 1.85, f.back - .015, .82, .26, .03);
  label(M.labels, [128, 216, 128, 40], f.bw * .07, 1.85, f.back - .039, .74, .22, '-z');
  // An interior service cabinet and compact camera make the open cut-away useful and lived-in.
  box(M.paper, f.bw * .34, 1.04, -f.bd / 2 + .14, .55, .76, .20);
  box(M.dark, f.bw * .34, 1.04, -f.bd / 2 + .249, .015, .63, .012);
  for (let i = 0; i < 3; i++) box(M.steel, f.bw * .34 - .13, .89 + i * .08,
    -f.bd / 2 + .249, .15, .018, .012);
  box(M.steel, f.bw / 2 - .13, 2.56, -f.bd / 2 + .10, .20, .05, .15);
  box(M.paper, f.bw / 2 - .23, 2.53, -f.bd / 2 + .22, .16, .10, .27);
  box(M.dark, f.bw / 2 - .23, 2.53, -f.bd / 2 + .361, .09, .065, .012);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected parking entrance direction');
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('ramp', [.4125, .3712, .2918, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('roof', [.1221, .1779, .2016, 1]);
  add('canopy', f.B ? [.245, .345, .17, 1] : [.2831, .3663, .1812, 1]);
  add('door', f.B ? [.075, .16, .245, 1] : [.1384, .2623, .227, 1]);
  add('accent', f.B ? [.075, .16, .245, 1] : [.10, .25, .18, 1]);
  add('gold', [.6584, .4397, .147, 1]);
  add('joint', [.78, .70, .54, 1]);
  add('dark', rgba(P.charcoal, .38)); add('steel', rgba(P.steel, .48));
  add('pipe', rgba(P.teal, .49)); add('paper', rgba(P.cream));
  add('lamp', rgba(P.butter)); add('screen', rgba(P.mint, .72));
  add('clay', rgba(P.clay, .74)); add('pot', rgba(f.B ? P.clay : P.teal, .65));
  add('leaf', rgba(P.sage, .39)); add('leafLight', rgba(P.mint, .47));
  add('names', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('floor', [1, 1, 1, 1], { texture: 3 });
  if (f.tower) tower(M, row, f); else shelter(M, row, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
