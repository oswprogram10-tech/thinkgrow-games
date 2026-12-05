import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld299-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const norm = v => { const l = Math.hypot(...v); return v.map(n => n / l); };

// Original measured dimensions: the floor is inset 20 cm from the roof, with 9 cm posts.
// B adds 4.5 cm eave gutters and a 50 cm rise to its left-right gable ridge.
function form(row) {
  const B = row.short.includes('-10-b-');
  const bw = row.w - .4, bd = row.d - (B ? .49 : .4);
  return { B, bw, bd, back: -bd / 2, front: bd / 2, px: bw / 2 - .08, pz: bd / 2 - .08,
    bays: [-.32, -.32 / 3, .32 / 3, .32].map(k => k * bw) };
}

function face(material, vertices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
  const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function atlas(mat, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function leaf(mat, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [], normals = [], uvs = [], indices = [];
  for (let r = 0; r <= 4; r++) for (let i = 0; i <= seg; i++) {
    const a = -Math.PI / 2 + r * Math.PI / 4, b = i / seg * Math.PI * 2;
    const n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
    positions.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]);
    normals.push(...norm([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(i / seg, r / 4);
  }
  for (let r = 0; r < 4; r++) for (let i = 0; i < seg; i++) {
    const k = r * (seg + 1) + i;
    indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function roof(M, row, f) {
  if (!f.B) {
    // The full-size, solid flat olive slab stays flat. Seams and the inset grille finish at catalog height.
    const t = row.h, vx = row.w * .28, vz = -row.d * .28, vw = .66, vd = .46;
    const xl = -row.w / 2;
    box(M.roof, 0, (2.6 + t - .012) / 2, 0, row.w - .1, t - .012 - 2.6, row.d - .1);
    for (const s of [-1, 1]) {
      box(M.roof, s * (row.w / 2 - .025), (2.6 + t) / 2, 0, .05, t - 2.6, row.d);
      box(M.roof, 0, (2.6 + t) / 2, s * (row.d / 2 - .025), row.w - .1, t - 2.6, .05);
    }
    for (let i = 1; i < 12; i++) {
      const x = xl + i * row.w / 12;
      const ends = Math.abs(x - vx) < vw / 2 + .02
        ? [[-row.d / 2 + .05, vz - vd / 2 - .015], [vz + vd / 2 + .015, row.d / 2 - .05]]
        : [[-row.d / 2 + .05, row.d / 2 - .05]];
      for (const [a, b] of ends) box(M.roofSeam, x, t - .006, (a + b) / 2, .016, .012, b - a);
    }
    box(M.dark, vx, t - .009, vz, vw, .006, vd);
    for (const s of [-1, 1]) {
      box(M.roofSeam, vx + s * (vw / 2 - .022), t - .006, vz, .044, .012, vd);
      box(M.roofSeam, vx, t - .006, vz + s * (vd / 2 - .022), vw - .088, .012, .044);
    }
    for (let i = 0; i < 5; i++) box(M.steel, vx, t - .003, vz - .15 + i * .075, vw - .1, .006, .028);
  } else {
    const hw = row.w / 2, run = row.d / 2 - .045, peak = 3.11, eave = 2.61;
    // Two slopes, two full triangular end cheeks, and the original high ridge cap.
    face(M.roof, [[-hw, eave, run], [hw, eave, run], [hw, peak, 0], [-hw, peak, 0]]);
    face(M.roof, [[hw, eave, -run], [-hw, eave, -run], [-hw, peak, 0], [hw, peak, 0]]);
    face(M.roof, [[hw, eave - .1, run], [-hw, eave - .1, run], [-hw, peak - .1, 0], [hw, peak - .1, 0]]);
    face(M.roof, [[-hw, eave - .1, -run], [hw, eave - .1, -run], [hw, peak - .1, 0], [-hw, peak - .1, 0]]);
    face(M.roof, [[-hw, eave - .1, -run], [-hw, eave - .1, run], [-hw, eave, run], [-hw, peak, 0], [-hw, eave, -run]]);
    face(M.roof, [[hw, eave - .1, run], [hw, eave - .1, -run], [hw, eave, -run], [hw, peak, 0], [hw, eave, run]]);
    for (const s of [-1, 1]) box(M.roof, 0, 2.56, s * run, row.w, .12, .09);
    face(M.roofSeam, [[-hw, row.h - .0866, .05], [hw, row.h - .0866, .05], [hw, row.h, 0], [-hw, row.h, 0]]);
    face(M.roofSeam, [[hw, row.h - .0866, -.05], [-hw, row.h - .0866, -.05], [-hw, row.h, 0], [hw, row.h, 0]]);
    for (const s of [-1, 1]) face(M.roofSeam, [[s * hw, row.h - .0866, s * .05], [s * hw, row.h - .0866, -s * .05], [s * hw, row.h, 0]]);
    const angle = Math.atan2(.5, run) * 180 / Math.PI;
    for (let i = 1; i < 13; i++) for (const s of [-1, 1]) {
      const x = -hw + i * row.w / 13;
      const p = box(M.roofSeam, 0, 0, 0, .014, .012, Math.hypot(run - .1, .5));
      transform(p, { rotX: s * angle, move: [x, 2.866, s * run / 2] });
    }
    const start = allParts().length, x = row.w * .28, z = -.95;
    box(M.roofSeam, 0, .054, 0, .74, .108, .46);
    box(M.dark, 0, .11, 0, .61, .016, .34);
    for (let i = 0; i < 5; i++) box(M.steel, 0, .124, -.13 + i * .065, .57, .012, .023);
    for (const p of allParts().slice(start)) transform(p, { rotX: -angle, move: [x, peak - .5 * Math.abs(z) / run, z] });
  }
}

function backWall(M, f) {
  const windowW = 1.18, lo = 1.3, hi = 2.02, centers = [-.30 * f.bw, .30 * f.bw];
  const wall = (x, y, w, h) => {
    box(M.wall, x, y, f.back - .015, w, h, .05);
    box(M.inner, x, y, f.back + .025, w, h, .03);
  };
  wall(0, (.12 + lo) / 2, f.bw, lo - .12);
  wall(0, (hi + 2.57) / 2, f.bw, 2.57 - hi);
  let left = -f.bw / 2;
  for (const x of centers) {
    wall((left + x - windowW / 2) / 2, (lo + hi) / 2, x - windowW / 2 - left, hi - lo);
    left = x + windowW / 2;
  }
  wall((left + f.bw / 2) / 2, (lo + hi) / 2, f.bw / 2 - left, hi - lo);
  for (const x of centers) {
    box(M.glass, x, (lo + hi) / 2, f.back, windowW - .1, hi - lo - .1, .018);
    for (const s of [-1, 1]) {
      box(M.trim, x + s * (windowW / 2 - .025), (lo + hi) / 2, f.back, .05, hi - lo, .11);
      box(M.trim, x, (lo + hi) / 2 + s * ((hi - lo) / 2 - .025), f.back, windowW - .1, .05, .11);
    }
    box(M.trim, x, (lo + hi) / 2, f.back - .012, .035, hi - lo - .1, .105);
    box(M.trim, x, lo - .025, f.back, windowW + .1, .05, .19);
    // A little shelf and helmet stand visibly behind each clean, translucent pane.
    box(M.wood, x, 1.385, f.back + .19, .89, .045, .18);
    for (const s of [-1, 1]) {
      box(M.dark, x + s * .31, 1.32, f.back + .115, .035, .13, .15);
      leaf(s < 0 ? M.scooter : M.butter, x + s * .24, 1.52, f.back + .18, .13, .12, .09);
      box(M.dark, x + s * .24, 1.52, f.back + .274, .15, .043, .016);
    }
  }
  // The original rear P plaque retains its measured 1.5 x .75 m size and position.
  roundedBox(M.door, 0, 2.175, f.back + .085, 1.5, .75, .09, .018, { seg: 1, res: 5 });
  atlas(M.sign, 0, 2.175, f.back + .136, 1.44, .68, '+z', [0, 160, 256, 96], 512);
  box(M.door, .99, 1.96, f.back + .073, .49, .6, .066);
  atlas(M.labels, .99, 1.96, f.back + .11, .45, .55, '+z', [0, 128, 128, 128]);
}

function structure(M, row, f) {
  box(M.floor, 0, .06, 0, f.bw, .12, f.bd);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(M.trim, sx * f.px, 1.345, sz * f.pz, .09, 2.45, .09);
    box(M.steel, sx * f.px, .145, sz * f.pz, .12, .05, .12);
    box(M.trim, sx * f.px, 2.555, sz * f.pz, .14, .03, .14);
  }
  for (const s of [-1, 1]) {
    box(M.trim, 0, 2.555, s * f.pz, f.bw - .07, .09, .09);
    box(M.trim, s * f.px, 2.555, 0, .09, .09, f.bd - .07);
  }
  backWall(M, f);
  // Only narrow expansion joints on the original floor, never a surrounding paved plate.
  for (const x of [-f.bw / 4, 0, f.bw / 4]) box(M.joint, x, .121, 0, .008, .002, f.bd - .02);
  for (const z of [-f.bd / 4, f.bd / 4]) box(M.joint, 0, .121, z, f.bw - .02, .002, .008);
  for (const x of [-f.bw * .22, f.bw * .22]) {
    box(M.trim, x, 2.565, 0, .06, .07, f.bd - .16);
    box(M.dark, x, 2.5, .1, 1.45, .06, .16);
    box(M.lamp, x, 2.462, .1, 1.34, .016, .1);
  }
  const sy = 2.25, sz = row.entrance.z - .025, sw = f.B ? 4.15 : 3.9;
  for (const s of [-1, 1]) {
    box(M.steel, s * sw * .37, 2.54, (f.pz + sz) / 2, .04, .035, sz - f.pz + .06);
    box(M.steel, s * sw * .37, 2.50, sz - .015, .04, .13, .04);
  }
  roundedBox(M.door, 0, sy, sz, sw, .46, .075, .018, { seg: 1, res: 5 });
  atlas(M.sign, 0, sy, sz + .042, sw - .06, .41, '+z', [0, f.B ? 80 : 0, 512, 80], 512);
  // Entrance remains open like the original. A pair of low gates is latched fully open, parallel to the aisle.
  const { x, z } = row.entrance;
  box(M.floor, x, .03, f.front + .1, 1.38, .06, .18);
  box(M.trim, x, .09, f.front + .035, 1.26, .06, .1);
  for (const s of [-1, 1]) {
    box(M.door, x + s * .59, .48, z, .055, .84, .055);
    box(M.steel, x + s * .59, .075, z, .1, .03, .1);
    for (const zz of [z - .015, z - .535]) box(M.door, x + s * .59, .52, zz, .035, .67, .035);
    for (const yy of [.2, .53, .84]) box(M.door, x + s * .59, yy, z - .275, .035, .035, .555);
    box(M.brass, x + s * .59, .72, z - .528, .055, .14, .025);
  }
  atlas(M.sign, x, .065, z - .02, .55, .1, 'up', [384, 160, 128, 48], 512);
  box(M.door, -f.px, 1.82, f.pz + .057, .32, .16, .025);
  atlas(M.sign, -f.px, 1.82, f.pz + .073, .29, .13, '+z', [256, 160, 128, 48], 512);
  const cx = f.px - .19;
  box(M.steel, cx + .12, 2.38, f.pz - .04, .29, .035, .035);
  const camera = roundedBox(M.trim, cx, 2.36, f.pz + .04, .11, .1, .22, .016, { seg: 1, res: 5 });
  transform(camera, { rotX: 13, about: [cx, 2.36, f.pz + .04] });
  box(M.dark, cx, 2.345, f.pz + .155, .065, .06, .012);
}

function parking(M, f) {
  for (const [i, x] of f.bays.entries()) {
    box(M.channel, x, .15, 0, .32, .06, f.bd / 2);
    for (const s of [-1, 1]) box(M.steel, x + s * .145, .183, 0, .025, .018, f.bd / 2);
    box(M.trim, x, .14, -f.bd * .28, .5, .04, .3);
    roundedBox(M.door, x, .48, -f.bd * .28, .45, .64, .25, .02, { seg: 1, res: 5 });
    atlas(M.labels, x, .57, -f.bd * .28 + .129, .24, .24, '+z', [i * 64, 0, 64, 64]);
    box(M.dark, x, .325, -f.bd * .28 + .132, .16, .055, .018);
    box(M.lamp, x + .135, .755, -f.bd * .28 + .134, .04, .025, .02);
    atlas(M.labels, x, .125, f.bd * .34, .28, .27, 'up', [i * 64, 0, 64, 64]);
    if (f.B) {
      atlas(M.labels, x, .375, -f.bd * .28 + .144, .31, .12, '+z', [128, 64, 128, 64]);
      box(M.brass, x + .24, .44, -f.bd * .28, .04, .18, .065);
    }
  }
  // All ten original thin anchoring posts remain separate, with bolted feet and reflective caps.
  for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) {
    const x = i * f.bw * .175, z = s * f.bd * .17;
    cylinder(M.dark, x, .3425, z, .028, .445, { seg: 8, res: 5 });
    box(M.steel, x, .135, z, .09, .03, .09);
    cylinder(M.brass, x, .5825, z, .029, .035, { seg: 8, res: 5 });
  }
  for (const x of [f.bays[0], f.bays[3]]) {
    const z = -f.bd * .18, w = f.bw * .22;
    for (const s of [-1, 1]) box(M.dark, x + s * w * .36, .31, z, .065, .38, .29);
    for (let i = 0; i < 3; i++) box(M.wood, x, .545, z - .135 + i * .135, w, .09, .11);
    for (const s of [-1, 1]) box(M.brass, x + s * w * .36, .592, z, .024, .004, .024);
  }
}

function scooter(M, x, z, mat) {
  const start = allParts().length;
  for (const zz of [-.57, .63]) {
    cylinder(M.tyre, 0, .42, zz, .24, .16, { axis: 'x', seg: 12, res: 5 });
    for (const s of [-1, 1]) {
      cylinder(M.steel, s * .087, .42, zz, .135, .016, { axis: 'x', seg: 10, res: 5 });
      cylinder(M.dark, s * .099, .42, zz, .042, .015, { axis: 'x', seg: 8, res: 5 });
    }
  }
  roundedBox(mat, 0, .66, -.36, .46, .38, .65, .075, { seg: 1, res: 5 });
  roundedBox(M.tyre, 0, .89, -.36, .41, .12, .65, .04, { seg: 1, res: 5 });
  box(M.dark, 0, .46, .16, .39, .07, .84);
  box(M.steel, 0, .505, .12, .27, .02, .49);
  const front = roundedBox(mat, 0, .79, .53, .42, .56, .19, .035, { seg: 1, res: 5 });
  transform(front, { rotX: -12, about: [0, .79, .53] });
  for (const s of [-1, 1]) box(M.steel, s * .095, .61, .63, .035, .38, .035);
  box(mat, 0, .66, .72, .29, .065, .36);
  const stem = box(M.dark, 0, 1.015, .445, .04, .33, .045);
  transform(stem, { rotX: -12, about: [0, 1.015, .445] });
  cylinder(M.dark, 0, 1.16, .415, .023, .58, { axis: 'x', seg: 8, res: 5 });
  for (const s of [-1, 1]) {
    box(M.tyre, s * .245, 1.16, .415, .12, .055, .055);
    const mirror = box(M.steel, s * .235, 1.265, .405, .018, .2, .018);
    transform(mirror, { rotZ: -s * 18, about: [s * .235, 1.265, .405] });
    leaf(M.steel, s * .267, 1.36, .41, .065, .042, .025);
  }
  roundedBox(M.trim, 0, 1.075, .497, .26, .15, .065, .025, { seg: 1, res: 5 });
  box(M.lamp, 0, 1.075, .534, .19, .088, .014);
  box(M.clay, 0, .7, -.696, .19, .075, .02);
  box(M.trim, 0, .58, -.703, .17, .1, .022);
  box(M.steel, .255, .33, -.12, .028, .42, .035);
  for (const p of allParts().slice(start)) transform(p, { move: [x, 0, z] });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 + .14 * scale, z, .16 * scale, .28 * scale, { seg: 8, res: 5 });
  cylinder(M.trim, x, .12 + .28 * scale, z, .17 * scale, .04 * scale, { seg: 8, res: 5 });
  box(M.wood, x, .12 + .44 * scale, z, .025, .34 * scale, .025);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .09 * scale, .12 + (.4 + i * .035) * scale,
      z + Math.sin(a) * .09 * scale, .13 * scale, .12 * scale, .095 * scale);
  }
}

function utilities(M, row, f) {
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .13), z = f.back - .085;
    cylinder(M.pipe, x, 1.36, z, .032, 2.4, { seg: 8, res: 5 });
    for (const yy of [.42, 1.4, 2.4]) box(M.steel, x, yy, f.back - .063, .095, .035, .096);
    cylinder(M.pipe, x, .16, z - .03, .032, .12, { axis: 'z', seg: 8, res: 5 });
  }
  // AC feet and conduit physically connect the unit to the rear wall.
  const x = -.12 * f.bw, z = f.back;
  for (const s of [-1, 1]) box(M.steel, x + s * .26, .425, z - .085, .035, .05, .17);
  roundedBox(M.trim, x, .685, z - .1, .73, .47, .12, .025, { seg: 1, res: 5 });
  cylinder(M.dark, x - .13, .685, z - .167, .157, .012, { axis: 'z', seg: 12, res: 5 });
  cylinder(M.steel, x - .13, .685, z - .177, .054, .014, { axis: 'z', seg: 8, res: 5 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .13, .685 + i * .052, z - .181, .27, .013, .013);
  for (let i = 0; i < 5; i++) box(M.steel, x + .235, .54 + i * .065, z - .167, .15, .025, .014);
  box(M.trim, x + .415, .715, z - .07, .04, .62, .05);
  // A low rear utility grille, with a hood rather than an invented chimney.
  const gx = f.bw * .30;
  box(M.dark, gx, 2.3, z - .048, .85, .25, .016);
  for (let i = 0; i < 4; i++) box(M.steel, gx, 2.215 + i * .055, z - .065, .8, .025, .024);
  box(M.trim, gx, 2.45, z - .07, .95, .04, .14);
  for (let i = 0; i < 2; i++) {
    const bx = f.bw * .32 + i * .34;
    roundedBox(i ? M.door : M.scooter, bx, .26, z - .1, .28, .52, .16, .015, { seg: 1, res: 5 });
    box(M.dark, bx, .53, z - .1, .3, .035, .18);
    atlas(M.labels, bx, .34, z - .186, .22, .1, '-z', [128, 192, 128, 64]);
  }
  // Shelving, safety supplies, and the original benches furnish the exposed room.
  for (const yy of [.71, 1.07]) box(M.wood, -.35, yy, f.back + .35, 1.45, .055, .36);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.dark, -.35 + sx * .64, .61, f.back + .35 + sz * .13, .035, .98, .035);
  for (let i = 0; i < 3; i++) {
    box(i % 2 ? M.butter : M.clay, -.84 + i * .4, .865, f.back + .34, .27, .25, .25);
    box(M.trim, -.84 + i * .4, .865, f.back + .473, .12, .07, .012);
  }
  box(M.butter, -.6, 1.24, f.back + .34, .23, .28, .2);
  cylinder(M.dark, -.6, 1.405, f.back + .34, .04, .05, { seg: 8, res: 5 });
  box(M.door, f.bw * .435, .6, f.back + .24, .22, .96, .22);
  atlas(M.labels, f.bw * .435, .85, f.back + .357, .2, .12, '+z', [128, 128, 128, 64]);
  cylinder(M.steel, f.bw * .435, .64, f.back + .365, .07, .025, { axis: 'z', seg: 10, res: 5 });
  box(M.dark, f.bw * .435 - .11, .39, f.back + .28, .04, .42, .04);
  plant(M, -f.px + .28, f.front - .34, f.B ? .94 : .8);
  plant(M, f.px - .28, f.front - .34, f.B ? .75 : 1);
}

// Merge the kit's repeated cylinder centres and bevel corners within each part.
// Keep UV boundaries on textured parts, and preserve every original face normal.
function compactParts(materials) {
  for (const p of allParts()) {
    const positions = [], normals = [], uvs = [], indices = [], remap = [], seen = new Map();
    const textured = materials[p.material].texture !== undefined;
    for (let i = 0; i < p.positions.length / 3; i++) {
      const at = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3);
      const uv = p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...at, ...normal, ...(textured ? uv : [])].map(v => Math.round(v * 1e6)).join(',');
      let index = seen.get(key);
      if (index === undefined) {
        index = positions.length / 3; seen.set(key, index);
        positions.push(...at); normals.push(...normal); uvs.push(...uv);
      }
      remap.push(index);
    }
    for (let i = 0; i < p.indices.length; i += 3) {
      const [a, b, c] = p.indices.slice(i, i + 3).map(k => remap[k]);
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    Object.assign(p, { positions, normals, uvs, indices });
  }
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.31, .61, .535, 1] : [.3467, .62396, .55834, 1]);
  add('inner', f.B ? [.40, .685, .60, 1] : [.44, .70, .625, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('floor', [.64, .575, .455, 1]); add('joint', [.50, .46, .36, 1]);
  add('roof', f.B ? [.12214, .17789, .20156, 1] : [.28315, .36625, .18116, 1]);
  add('roofSeam', f.B ? [.103, .151, .174, 1] : [.25, .325, .153, 1]);
  add('door', f.B ? [.105, .205, .28, 1] : [.13843, .26225, .22697, 1]);
  add('glass', [.3467, .62396, .55834, .66], { alpha: 'blend' });
  add('wood', [.74, .57, .28, 1], { texture: 2 });
  add('steel', rgb(P.steel, .45)); add('dark', rgb(P.charcoal, .38));
  add('tyre', [.045, .054, .056, 1]); add('channel', [.41254, .37124, .29177, 1]);
  add('brass', rgb(P.brass, .72)); add('pipe', rgb(P.teal, .55));
  add('scooter', rgb(f.B ? P.clay : P.mint, .85));
  add('butter', rgb(P.butter, .85)); add('clay', rgb(P.clay, .85));
  add('pot', rgb(P.clay, .75)); add('leaf', rgb(P.sage, .40)); add('leafLight', rgb(P.mint, .55));
  add('lamp', rgb(P.butter)); add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  roof(M, row, f); structure(M, row, f); parking(M, f); utilities(M, row, f);
  scooter(M, f.bays[0], .38, M.scooter);
  if (f.B) scooter(M, f.bays[3], .30, M.butter);
  compactParts(materials);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
