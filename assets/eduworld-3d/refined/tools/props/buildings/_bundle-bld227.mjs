import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld227-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((v, k) => v - a[k]);
  const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p); return p;
}

function atlas(mat, x, y, z, w, h, facing, crop) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = crop;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

// Measured original plans. A keeps the four-column portico; B keeps its
// terrace, offset upper room, and either the round foyer or the long roof spine.
function form(row, observatory) {
  const B = /-b-v1$/.test(row.short), bw = row.w - .5;
  const back = -row.d / 2 + .25;
  const front = B ? (observatory ? row.entrance.z - 2.4668 : row.entrance.z - 1.05) : row.d / 2 - .875;
  const bd = front - back, cz = (front + back) / 2;
  return { B, observatory, bw, bd, cz, front, back, left: -bw / 2, right: bw / 2,
    top: B ? 3.68 : 3.38, upper: B ? { x: -.23 * bw, z: cz - .12 * bd, w: .42 * bw, d: .62 * bd } : null };
}

function hip(M, x, z, w, d, e, ridge) {
  const a = w / 2, b = d / 2, l = x - a / 2, r = x + a / 2;
  face(M.roof, [[x - a, e, z + b], [x + a, e, z + b], [r, ridge, z], [l, ridge, z]]);
  face(M.roof, [[x + a, e, z - b], [x - a, e, z - b], [l, ridge, z], [r, ridge, z]]);
  face(M.roof, [[x - a, e, z - b], [x - a, e, z + b], [l, ridge, z]]);
  face(M.roof, [[x + a, e, z + b], [x + a, e, z - b], [r, ridge, z]]);
  for (const s of [-1, 1]) {
    box(M.roof, x, e, z + s * b, w, .12, .1);
    box(M.roof, x + s * a, e, z, .1, .12, d);
  }
  // A narrow ridge cap follows the original ridge, without raising its height.
  box(M.roof, x, ridge - .018, z, a, .036, .065);
}

function dome(M, mat, x, y, z, r, h, slit = false) {
  const at = (a, t, offset = 0) => [x + Math.cos(a) * Math.cos(t) * (r + offset),
    y + Math.sin(t) * h + .004 * Math.cos(t) * (offset ? 1 : 0), z + Math.sin(a) * Math.cos(t) * (r + offset)];
  for (let j = 0; j < 6; j++) for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12, t = j * Math.PI / 12, u = (j + 1) * Math.PI / 12;
    if (j === 5) face(mat, [at(b, t), at(a, t), [x, y + h, z]]);
    else face(mat, [at(b, t), at(a, t), at(a, u), at(b, u)]);
  }
  cylinder(mat, x, y + .025, z, r + .015, .05, { seg: 24, res: 10 });
  if (slit) {
    // The shell remains a full hemisphere; a recessed-looking shutter strip
    // follows its meridian, separated from the cream shell to avoid z-fighting.
    for (let j = 1; j < 6; j++) {
      const t = j * Math.PI / 12, u = Math.min((j + 1) * Math.PI / 12, Math.PI / 2 - .025);
      face(M.dark, [at(Math.PI / 2 + .055, t, .009), at(Math.PI / 2 - .055, t, .009),
        at(Math.PI / 2 - .055, u, .009), at(Math.PI / 2 + .055, u, .009)]);
    }
  }
}

// Native wall openings keep the newly added display pieces genuinely behind
// the new glazing; original rear panes retain their opaque green material.
function wall(M, axis, fixed, lo, hi, y0, y1, holes = [], material = M.wall) {
  const cuts = [...new Set([y0, y1, ...holes.flatMap(v => [Math.max(y0, v.y0), Math.min(y1, v.y1)])])].sort((a, b) => a - b);
  for (let j = 1; j < cuts.length; j++) {
    const a = cuts[j - 1], b = cuts[j]; if (b <= a) continue;
    const gaps = holes.filter(h => h.y0 < b && h.y1 > a).sort((a, b) => a.lo - b.lo);
    let start = lo;
    for (const h of [...gaps, { lo: hi, hi }]) {
      const end = Math.min(hi, h.lo);
      if (end > start) {
        if (axis === 'z') box(material, (start + end) / 2, (a + b) / 2, fixed, end - start, b - a, .16);
        else box(material, fixed, (a + b) / 2, (start + end) / 2, .16, b - a, end - start);
      }
      start = Math.max(start, h.hi);
    }
  }
}

function plant(M, x, z, size = 1, y0 = 0, flower = false) {
  cylinder(M.pot, x, y0 + .12 * size, z, .14 * size, .24 * size, { seg: 8, res: 10 });
  cylinder(M.trim, x, y0 + .24 * size, z, .15 * size, .035 * size, { seg: 8, res: 10 });
  box(M.leaf, x, y0 + .39 * size, z, .025 * size, .3 * size, .025 * size);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, yy = y0 + (.36 + i * .035) * size;
    const p = box(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .085 * size, yy, z + Math.sin(a) * .08 * size,
      .19 * size, .07 * size, .10 * size);
    transform(p, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 25 : -25, about: [x, yy, z] });
  }
  if (flower) for (let i = -1; i <= 1; i++) cylinder(M.flower, x + i * .07 * size, y0 + .57 * size, z,
    .055 * size, .05 * size, { seg: 6, res: 10 });
}

function mountParts(start, x, y, z, facing) {
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function display(M, w, h, observatory, B) {
  box(M.inside, 0, 0, -.24, w, h, .025);
  box(M.wood, 0, -h / 2 + .1, -.1, w, .045, .32);
  if (observatory) {
    for (const s of [-1, 1]) {
      const leg = box(M.steel, s * .16, -h / 2 + .25, -.07, .035, .33, .04);
      transform(leg, { rotZ: -s * 26, about: [s * .16, -h / 2 + .25, -.07] });
    }
    const tube = cylinder(B ? M.clay : M.navy, -.03, -.02, -.08, .09, .47, { axis: 'x', seg: 10, res: 10 });
    transform(tube, { rotZ: 25, about: [-.03, -.02, -.08] });
    cylinder(M.brass, .19, .08, -.08, .095, .035, { axis: 'x', seg: 10, res: 10 });
    for (let i = 0; i < 4; i++) box([M.navy, M.flower, M.teal, M.butter][i], w * .31 + i * .045,
      -h / 2 + .21 + (i % 2) * .02, -.1, .035, .19 + (i % 2) * .04, .14);
  } else {
    for (let i = -1; i <= 1; i++) {
      const x = i * w * .27;
      box(M.wood, x, .02, -.11, w * .23, h * .58, .055);
      box(M.paper, x, .02, -.075, w * .19, h * .51, .016);
      for (const s of [-1, 1]) {
        const wing = box(i === 0 ? M.flower : M.clay, x + s * .045, .035, -.057, .075, .12, .014);
        transform(wing, { rotZ: -s * 24, about: [x + s * .045, .035, -.057] });
      }
      box(M.leaf, x, .035, -.046, .018, .13, .012);
    }
  }
}

function window(M, x, y, z, w, h, facing, observatory, B, original = false) {
  const start = allParts().length, t = .065;
  if (!original) display(M, w - .13, h - .13, observatory, B);
  else {
    box(M.inside, 0, 0, -.15, w - .13, h - .13, .025);
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), 0, .035, .10, h - .16, .018);
  }
  box(original ? M.glass : M.clearGlass, 0, 0, .055, w - .13, h - .13, .018);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - t / 2), 0, .043, t, h, .075);
    box(M.trim, 0, s * (h / 2 - t / 2), .043, w - .13, t, .075);
  }
  box(M.trim, 0, 0, .102, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .102, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .105, w + .09, .07, .19);
  mountParts(start, x, y, z, facing);
}

function door(M, x, z, sourceZ, back = false, big = false, stepFront = .16) {
  const start = allParts().length, w = big ? .9 : .72, h = big ? 1.92 : 1.72, base = .18;
  // Offset leaf, glazing, stiles and handle all occupy separate depth planes.
  box(M.door, 0, base + h / 2, -.029, w, h, .058);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 + .04), base + h / 2, -.04, .08, h + .12, .12);
    box(M.brass, s * w * .29, base + h / 2, .011, .018, h - .2, .018);
    box(M.glass, s * w * .24, base + h * .73, .012, w * .29, h * .29, .012);
  }
  box(M.trim, 0, base + h + .025, -.04, w + .16, .07, .12);
  box(M.brass, w * .27, .98, .041, .026, .23, .034);
  for (const yy of [.88, 1.08]) box(M.brass, w * .27, yy, .022, .026, .025, .06);
  box(M.stone, 0, .04, (stepFront - .11) / 2, w + .26, .08, stepFront + .11);
  box(M.trim, 0, .11, -.035, w + .16, .06, .23);
  box(M.dark, 0, .145, -.02, w * .85, .01, .17);
  atlas(M.labels, -.04, .63, .005, .37, .095, '+z', [128, 32, 128, 32]);
  mountParts(start, x, 0, z, back ? '-z' : '+z');
  const length = back ? 0 : z - sourceZ;
  if (length > .05) {
    for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + .04), .18 + h / 2,
      (z + sourceZ) / 2 - .04, .08, h, length);
    box(M.trim, x, .18 + h + .025, (z + sourceZ) / 2 - .04, w + .16, .07, length);
  }
}

function lamp(M, x, y, z, facing = '+z') {
  const start = allParts().length;
  box(M.dark, 0, 0, .035, .16, .25, .07);
  box(M.brass, 0, 0, .10, .18, .21, .12);
  box(M.lamp, 0, 0, .165, .12, .135, .02);
  box(M.dark, 0, .13, .095, .23, .04, .21);
  mountParts(start, x, y, z, facing);
}

function bench(M, x, z, w = 1.25) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .35, .19, z, .055, .38, .32);
    box(M.dark, x + s * w * .35, .54, z - .12, .035, .43, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .11 + i * .10, w, .055, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .11, z - .135, w, .08, .035);
}

function canopy(M, f) {
  if (f.B && f.observatory) return;
  for (const k of [-.3, -.1, .1, .3]) {
    // Original 15 x 16 cm columns, exactly as slim as their source.
    box(M.trim, f.bw * k, 1.55, f.front + .55, .15, 2.8, .16);
    box(M.stone, f.bw * k, .09, f.front + .55, .22, .18, .23);
    box(M.trim, f.bw * k, 2.90, f.front + .55, .22, .10, .22);
  }
  // Recess only the fascia by 12 mm so its sign has a separate surface while
  // both cornice trims retain the original full 1.05 m canopy depth.
  box(M.wall, 0, 3.05, f.front + .344, f.bw * .78, .2, 1.038);
  box(M.trim, 0, 2.965, f.front + .35, f.bw * .78, .03, 1.05);
  box(M.trim, 0, 3.13, f.front + .35, f.bw * .78 + .015, .035, 1.05);
  for (const x of [-f.bw * .2, f.bw * .2]) {
    box(M.dark, x, 2.942, f.front + .39, .26, .018, .19);
    box(M.lamp, x, 2.93, f.front + .39, .2, .012, .13);
  }
}

function signage(M, f, row) {
  const kind = f.observatory ? 0 : 2, index = kind + (f.B ? 1 : 0);
  const y = f.B && f.observatory ? 2.325 : 2.575;
  const z = f.B && f.observatory ? row.d / 2 - .11 : f.front + .10;
  const width = f.B && f.observatory ? 1.3 : 1.7;
  roundedBox(M.door, 0, y, z, width, .75, .09, .018, { seg: 1, res: 10 });
  atlas(M.signs, 0, y, z + .051, width - .06, .65, '+z', [0, index * 64, 256, 64]);
  const dx = f.B && f.observatory ? .78 : .65;
  const dz = f.B && f.observatory ? row.entrance.z - .13 : f.front + .023;
  box(M.door, -dx, 1.71, dz, .33, .2, .045);
  atlas(M.labels, -dx, 1.71, dz + .029, .30, .15, '+z', [index * 64, 0, 64, 32]);
  lamp(M, dx, 1.92, dz);
}

function poster(M, x, y, z, observatory, facing = '+z') {
  const start = allParts().length;
  box(M.wood, 0, 0, .027, .65, .91, .054);
  atlas(M.labels, 0, 0, .06, .58, .83, '+z', [observatory ? 0 : 128, 64, 128, 144]);
  mountParts(start, x, y, z, facing);
}

function sideAwning(M, x, z, facing) {
  const first = allParts().length, y = 2.29;
  box(M.door, 0, y, .10, 1.34, .055, .20);
  box(M.door, 0, y - .045, .19, 1.34, .055, .025);
  for (let i = 0; i < 4; i++) box(M.trim, -.48 + i * .32, y - .045, .207, .095, .047, .008);
  mountParts(first, x, 0, z, facing);
}

function emblem(M, f) {
  const first = allParts().length;
  // A flush wall fixing supports the small relief, below the existing eave.
  cylinder(M.door, 0, 0, .0175, .32, .035, { axis: 'z', seg: 16, res: 10 });
  if (f.observatory) {
    const tube = box(M.brass, -.025, .08, .057, .43, .09, .03);
    transform(tube, { rotZ: 24, about: [-.025, .08, .057] });
    const lens = box(M.trim, .17, .166, .058, .04, .13, .032);
    transform(lens, { rotZ: 24, about: [.17, .166, .058] });
    box(M.brass, -.04, -.075, .056, .03, .20, .028);
    for (const s of [-1, 1]) {
      const leg = box(M.brass, -.04 + s * .065, -.16, .056, .025, .19, .025);
      transform(leg, { rotZ: -s * 33, about: [-.04 + s * .065, -.16, .056] });
    }
  } else {
    for (const s of [-1, 1]) {
      const wing = roundedBox(M.brass, s * .105, .015, .058, .185, .27, .026, .02, { seg: 1, res: 10 });
      transform(wing, { rotZ: -s * 22, about: [s * .105, .015, .058] });
      const antenna = box(M.trim, s * .04, .155, .059, .018, .11, .014);
      transform(antenna, { rotZ: -s * 30, about: [s * .04, .155, .059] });
    }
    box(M.trim, 0, 0, .077, .029, .25, .015);
  }
  mountParts(first, f.right + .002, 2.65, f.front - .91, '+x');
}

function utilities(M, f, row) {
  const x = f.left - .1, z = f.cz + .25, y = 2.15;
  for (const s of [-1, 1]) box(M.steel, f.left - .08, y - .26, z + s * .22, .16, .045, .05);
  roundedBox(M.trim, x, y, z, .19, .47, .67, .02, { seg: 1, res: 10 });
  cylinder(M.dark, x - .102, y, z + .09, .17, .014, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, x - .113, y, z + .09, .065, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .116, y + i * .05, z + .09, .015, .013, .28);
  for (let i = 0; i < 4; i++) box(M.steel, x - .103, y - .145 + i * .095, z - .215, .014, .025, .11);
  box(M.pipe, f.left - .04, 1.68, z - .25, .035, .65, .035);
  for (const s of [-1, 1]) {
    const xx = s * (f.bw / 2 - .08), zz = f.back - .075;
    cylinder(M.pipe, xx, (f.top + .18) / 2, zz, .032, f.top - .18, { seg: 8, res: 10 });
    cylinder(M.pipe, xx, f.top - .035, f.back - .1375, .032, .125, { axis: 'z', seg: 8, res: 10 });
    for (const yy of [.4, 1.5, f.top - .15]) box(M.steel, xx, yy, f.back - .03, .09, .035, .09);
    cylinder(M.pipe, xx, .18, f.back - .105, .032, .09, { axis: 'z', seg: 8, res: 10 });
  }
  // Compact bins stay under the original rear overhang.
  for (let i = 0; i < 2; i++) {
    const xx = 1 + i * .4, zz = f.back - .11;
    box(i ? M.teal : M.navy, xx, .23, zz, .3, .46, .20);
    box(M.dark, xx, .475, zz, .32, .035, .22);
    atlas(M.labels, xx, .30, zz - .105, .23, .07, '-z', [0, 208, 128, 24]);
  }
  if (f.B) {
    const tx = f.right - .76, tz = f.back + .85, ty = 3.81;
    for (const s of [-1, 1]) box(M.dark, tx + s * .19, ty + .07, tz, .06, .14, .37);
    cylinder(M.steel, tx, ty + .42, tz, .30, .56, { seg: 12, res: 10 });
    for (const yy of [ty + .17, ty + .64]) cylinder(M.brass, tx, yy, tz, .307, .026, { seg: 12, res: 10 });
    cylinder(M.steel, tx, ty + .72, tz, .32, .045, { seg: 12, res: 10 });
    box(M.pipe, tx + .34, ty + .22, tz, .1, .04, .04);
    box(M.pipe, tx + .37, ty + .12, tz, .04, .20, .04);
    box(M.trim, f.right - 1.0, 3.93, f.cz + .25, .68, .24, .45);
    for (let i = -2; i <= 2; i++) box(M.dark, f.right - 1.0 + i * .11, 4.056, f.cz + .25, .045, .012, .32);
  } else {
    // The vent pierces the existing rear slope, never replacing the roof.
    const vz = f.cz - f.bd * .27, vy = 3.38 + .7 * (1 - (f.bd * .27) / ((f.bd + .4) / 2));
    cylinder(M.steel, f.bw * .28, vy + .08, vz, .09, .24, { seg: 8, res: 10 });
    cylinder(M.roof, f.bw * .28, vy + .215, vz, .14, .045, { seg: 8, res: 10 });
  }
}

function roofSpine(M, f, row) {
  const back = f.cz - .4, front = row.d / 2, z = (front + back) / 2, d = front - back;
  face(M.roof, [[-.55, 3.15, front], [0, 3.7, front], [0, 3.7, back], [-.55, 3.15, back]]);
  face(M.roof, [[0, 3.7, front], [.55, 3.15, front], [.55, 3.15, back], [0, 3.7, back]]);
  face(M.roof, [[-.55, 3.05, front], [.55, 3.05, front], [.55, 3.15, front], [0, 3.7, front], [-.55, 3.15, front]]);
  face(M.roof, [[.55, 3.05, back], [-.55, 3.05, back], [-.55, 3.15, back], [0, 3.7, back], [.55, 3.15, back]]);
  for (const s of [-1, 1]) box(M.roof, s * .55, 3.1, z, .09, .12, d);
  cylinder(M.roof, 0, 3.725, z, .05, d, { axis: 'z', seg: 6, res: 20 });
}

export default async function make(row) {
  const observatory = row.short.includes('-11-'), f = form(row, observatory), { B } = f;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Expected original +z entrance');
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.855, .747, .532, 1] : [.89, .80, .605, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('inside', rgba(P.cream));
  add('stone', [.5776, .521, .4125, 1]); add('roof', [.1221, .1779, .2016, 1]);
  add('door', observatory ? (B ? [.10, .245, .19, 1] : [.095, .20, .27, 1]) : (B ? [.30, .12, .055, 1] : [.1384, .2623, .227, 1]));
  add('glass', [.3467, .624, .5583, 1]);
  add('clearGlass', [.3467, .624, .5583, .43], { alpha: 'blend' });
  add('dome', B ? [.9473, .8714, .7084, 1] : [1, .95, .78, 1]);
  add('brass', [.6584, .4397, .147, 1]); add('steel', [.30, .34, .36, 1]);
  add('dark', [.055, .085, .10, 1]); add('pipe', [.16, .24, .25, 1]);
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('brick', [1, 1, 1, 1], { texture: 3 });
  add('signs', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .36)); add('leafLight', rgba(P.mint, .5));
  add('curtain', rgba(B ? P.peach : P.lilac)); add('paper', rgba(P.cream));
  add('lamp', rgba(P.butter)); add('navy', rgba(P.navy, .55)); add('teal', rgba(P.teal, .6));
  add('clay', rgba(P.clay, .67)); add('flower', rgba(B ? P.peach : P.lilac, .72)); add('butter', rgba(P.butter, .8));

  const rw = .93, rh = 1.28, rearX = .34 * f.bw;
  const fw = B && observatory ? 1.15 : 1.42, fy = 1.53, fh = 1.25;
  const frontWindows = [-1, 1].map(s => ({ x: s * f.bw * .355, y: fy, w: fw, h: fh }));
  const hole = v => ({ lo: v.x - v.w / 2 + .065, hi: v.x + v.w / 2 - .065, y0: v.y - v.h / 2 + .065, y1: v.y + v.h / 2 - .065 });
  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.inside, 0, .20, f.cz, f.bw - .25, .04, f.bd - .25);
  wall(M, 'z', f.front - .08, f.left, f.right, .18, f.top,
    [...frontWindows.map(hole), { lo: -.44, hi: .44, y0: .18, y1: 2.15 }]);
  wall(M, 'z', f.back + .08, f.left, f.right, .18, f.top,
    [-1, 1].map(s => hole({ x: s * rearX, y: 1.34, w: rw, h: rh })).concat([{ lo: -.39, hi: .39, y0: .18, y1: 2.0 }]));
  const sideZ = f.cz - .12 * f.bd;
  for (const s of [-1, 1]) wall(M, 'x', s * (f.bw / 2 - .08), f.back + .16, f.front - .16, .18, f.top,
    [hole({ x: sideZ, y: 1.53, w: 1.20, h: 1.32 })]);
  box(M.inside, 0, f.top - .04, f.cz, f.bw - .25, .08, f.bd - .25);
  // The brick course is restricted to the low skirt, leaving broad walls flat.
  box(M.brick, 0, .315, f.cz, f.bw + .012, .23, f.bd + .012, { uv: 1.5 });

  if (B) {
    box(M.roof, 0, 3.745, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.trim, s * (f.bw / 2 + .2), 3.82, f.cz, .1, .28, f.bd + .4);
      box(M.trim, 0, 3.82, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
    }
    const u = f.upper;
    box(M.stone, u.x, 3.57, u.z, u.w + .15, .16, u.d + .15);
    box(M.wall, u.x, 4.15, u.z, u.w, 1, u.d);
    hip(M, u.x, u.z, u.w + .4, u.d + .4, 4.65, row.h);
    box(M.door, u.x, 4.20, u.z + u.d / 2 + .015, .50, .64, .03);
    for (let i = 0; i < 5; i++) box(M.trim, u.x, 3.98 + i * .085, u.z + u.d / 2 + .035, .39, .035, .018);
  } else hip(M, 0, f.cz, f.bw + .4, f.bd + .4, 3.38, observatory ? 4.08 : row.h);

  if (observatory) dome(M, M.dome, 0, 3.6, f.cz, .32 * f.bd, 1.45, true);
  if (B && observatory) {
    const r = .23 * f.bw, z = f.front + .2;
    cylinder(M.trim, 0, 1.485, z, r, 2.65, { seg: 24, res: 10 });
    dome(M, M.roof, 0, 2.81, z, r + .12, .75);
    door(M, row.entrance.x, row.entrance.z, z + r, false, true, .075);
    for (const s of [-1, 1]) {
      const a = 52.5 * Math.PI / 180, apothem = r * Math.cos(Math.PI / 24);
      const xx = s * apothem * Math.sin(a), zz = z + apothem * Math.cos(a), first = allParts().length;
      poster(M, xx, 1.58, zz, true, '+z');
      for (const p of allParts().slice(first)) {
        for (let i = 0; i < p.positions.length; i += 3) p.positions[i] = xx + (p.positions[i] - xx) * .75;
        transform(p, { rotY: s * 52.5, about: [xx, 1.58, zz] });
      }
    }
  } else {
    canopy(M, f);
    // A's supplied interaction point is 17.5 cm outside the centered catalog
    // bounds. Preserve the original recessed doorway rather than enlarge it.
    const z = B ? row.entrance.z : f.front + .155;
    door(M, row.entrance.x, z, f.front, false, B);
  }
  if (B && !observatory) roofSpine(M, f, row);

  for (const v of frontWindows) window(M, v.x, v.y, f.front + .005, v.w, v.h, '+z', observatory, B);
  for (const s of [-1, 1]) {
    window(M, s * rearX, 1.34, f.back - .005, rw, rh, '-z', observatory, B, true);
    window(M, s * (f.bw / 2 + .005), 1.53, sideZ, 1.2, 1.32, s > 0 ? '+x' : '-x', observatory, B);
    sideAwning(M, s * (f.bw / 2 + .005), sideZ, s > 0 ? '+x' : '-x');
  }
  door(M, 0, f.back - .085, f.back, true);
  lamp(M, .59, 1.91, f.back - .007, '-z');
  atlas(M.labels, 0, 2.12, f.back - .009, .63, .13, '-z', [128, 208, 128, 24]);
  signage(M, f, row); utilities(M, f, row); emblem(M, f);
  if (!(B && observatory)) {
    const index = (observatory ? 0 : 2) + (B ? 1 : 0);
    box(M.door, 0, 3.05, f.front + .866, 2.13, .175, .012);
    atlas(M.signs, 0, 3.05, f.front + .874, 2.06, .16, '+z', [49, index * 64 + 9, 158, 29]);
  }
  for (const s of [-1, 1]) {
    if (!(B && observatory)) poster(M, s * f.bw * .205, 1.70, f.front + .006, observatory);
    plant(M, s * (f.bw / 2 - .25), f.front + .46, .84, 0, !observatory);
  }
  bench(M, f.bw * .32, f.front + .36, B && observatory ? 1.03 : 1.28);
  // A slim visitor information board is attached to the wall under the canopy.
  atlas(M.labels, -f.bw * .205, .99, f.front + .011, .63, .17, '+z', [0, 232, 256, 24]);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
