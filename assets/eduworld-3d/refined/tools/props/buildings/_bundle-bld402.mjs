import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, deckTint } from './_bundle-bld402-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Original mesh measurements. The flood house has two straight x-ridge gables,
// not the hip used by the coastal house. Neither original is an open cut-away.
function form(row) {
  const flood = row.short.includes('-010-');
  const bw = row.w - (flood ? .4 : .5), bd = flood ? 3.1 : 2.8;
  const rw = flood ? row.w : row.w - .1, rd = bd + .4;
  const cz = -row.d / 2 + rd / 2 + (flood ? .045 : .05);
  const floor = flood ? 2.1 : 1.4, eave = floor + 1.8;
  return { flood, bw, bd, rw, rd, cz, floor, eave,
    front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, edge: row.d / 2,
    deckW: bw + .35, deckFront: cz + bd / 2 + .9,
    steps: flood ? 12 : 8, ridge: flood ? eave + .85 : row.h };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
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

function beam(mat, a, b, w, d = w) {
  const dy = b[1] - a[1], dz = b[2] - a[2];
  const p = box(mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
    w, Math.hypot(dy, dz), d);
  return transform(p, { rotX: Math.atan2(dz, dy) * 180 / Math.PI,
    about: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] });
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2;
      const n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]);
      const q = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...q);
      normals.push(...q.map(v => v / len)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hip(M, f) {
  const hw = f.rw / 2, hd = f.rd / 2, z = f.cz, e = f.eave;
  const fl = [-hw, e, z + hd], fr = [hw, e, z + hd];
  const bl = [-hw, e, z - hd], br = [hw, e, z - hd];
  const rl = [-hw / 2, f.ridge, z], rr = [hw / 2, f.ridge, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, 0, e, z + s * hd, f.rw, .12, .1);
    box(M.roof, s * hw, e, z, .1, .12, f.rd);
  }
}

function gable(M, z, w, d, eave, ridge, capTop) {
  const xl = -w / 2, xr = w / 2, back = z - d / 2, front = z + d / 2;
  face(M.roof, [[xl, eave, front], [xr, eave, front], [xr, ridge, z], [xl, ridge, z]]);
  face(M.roof, [[xr, eave, back], [xl, eave, back], [xl, ridge, z], [xr, ridge, z]]);
  face(M.roof, [[xl, eave - .1, back], [xl, eave - .1, front], [xl, eave, front], [xl, ridge, z], [xl, eave, back]]);
  face(M.roof, [[xr, eave - .1, front], [xr, eave - .1, back], [xr, eave, back], [xr, ridge, z], [xr, eave, front]]);
  for (const zz of [back, front]) box(M.roof, 0, eave - .05, zz, w, .12, .09);
  // Match the source's six-sided cap, including its catalog-defining top.
  const capY = capTop - .05 * Math.sin(Math.PI / 3);
  const cap = cylinder(M.roof, 0, capY, z, .05, w, { axis: 'x', seg: 6, res: 10 });
  transform(cap, { rotX: 30, about: [0, capY, z] });
}

function structure(M, f, row) {
  box(M.stone, 0, f.floor - .08, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, f.floor + .9, f.cz, f.bw, 1.8, f.bd);
  for (const s of [-1, 1]) for (const q of [-1, 1]) {
    const x = s * f.bw * .42, z = f.cz + q * f.bd * .4;
    box(M.post, x, f.floor / 2, z, .18, f.floor, .18);
    box(M.steel, x, .065, z, .184, .13, .184);
  }
  if (!f.flood) hip(M, f);
  else {
    gable(M, f.cz, f.rw, f.rd, f.eave, f.ridge, f.ridge + .0683);
    // The full solid timber room stands through the main roof exactly as in the source.
    const uz = f.cz - .3;
    box(M.stone, 0, 4.07, uz, 2.65, .16, 1.85);
    box(M.upper, 0, 4.55, uz, 2.5, .8, 1.7);
    gable(M, uz, 2.9, 2.1, 4.95, 5.85, row.h);
  }
}

function window(M, x, y, z, w, h, angle, contents = false, shutter = false) {
  local(x, y, z, angle, () => {
    // Original jade pane, 65 mm borders, 35 mm crossbars. All front surfaces have distinct depths.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
      if (!shutter) box(M.curtain, s * (w / 2 - .108), .012, .103, .045, h - .19, .01);
    }
    box(M.trim, 0, 0, .119, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .122, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    if (contents && !shutter) {
      box(M.deck, 0, -h / 2 + .19, .112, w - .22, .025, .02);
      box(M.clay, -.12, -h / 2 + .27, .112, .09, .14, .014);
      box(M.paper, -.02, -h / 2 + .29, .112, .08, .18, .014);
      box(M.pot, .14, -h / 2 + .27, .112, .105, .13, .014);
      foliage(M.leaf, .14, -h / 2 + .4, .115, .085, .1, .012);
    }
    if (shutter) {
      // These are the source's closed blue storm shutters, separate from the glazing behind them.
      box(M.shutter, 0, -.005, .16, .65, .8, .09);
      for (const s of [-1, 1]) {
        box(M.shutterBrace, 0, s * .25, .208, .58, .045, .012);
        for (const q of [-1, 1]) box(M.steel, s * .29, q * .25, .209, .07, .04, .014);
      }
      box(M.brass, .12, -.005, .211, .065, .035, .018);
    }
  });
}

function windows(M, f) {
  for (const x of [-.28 * f.bw, .28 * f.bw]) {
    window(M, x, f.floor + 1.005, f.front, .77, .91, 0, true, !f.flood);
  }
  for (const s of [-1, 1]) for (const q of [-1, 1]) {
    window(M, s * f.bw / 2, f.floor + .965, f.cz + q * f.bd * .27,
      f.flood ? .73 : .69, .83, s * 90, q === 1);
  }
  for (const x of [-f.bw * .25, f.bw * .25]) window(M, x, f.floor + 1.04, f.back, .73, .78, 180, true);
  if (!f.flood) return;
  const uz = f.cz - .3;
  for (const x of [-.7, .7]) window(M, x, 4.965, uz + .85, .605, .53, 0);
  for (const s of [-1, 1]) for (const q of [-1, 1]) window(M, s * 1.25, 4.965, uz + q * .459, .47, .53, s * 90);
  for (const x of [-.625, .625]) window(M, x, 5.19, uz - .85, .605, .78, 180);
}

function door(M, f, row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || row.entrance.x !== 0) throw Error('Unexpected water-house entrance');
  // Catalog interaction markers are 59.5 mm beyond the footprint, at the stair foot.
  // Keep the house door at the original elevated stair head, on that same approach axis.
  const y = f.floor;
  box(M.trim, 0, y + .735, f.front + .06, .88, 1.47, .08);
  box(M.door, 0, y + .675, f.front + .125, .72, 1.35, .06);
  for (const s of [-1, 0, 1]) box(M.brass, s * .216, y + .675, f.front + .164, .018, 1.15, .012);
  for (const yy of [y + .59, y + .77]) box(M.brass, .235, yy, f.front + .186, .03, .026, .055);
  box(M.brass, .235, y + .68, f.front + .216, .027, .22, .026);
  box(M.trim, 0, y + .014, f.front + .17, .78, .028, .16);
  box(M.dark, 0, y + .009, f.front + .33, .57, .018, .22);

  // The small nameboard rests on the door hood, ahead of the eave's shadow.
  roundedBox(M.accent, 0, y + 1.6, f.front + .285, 1.9, .22, .062, .012, soft);
  label(M.names, [0, (f.flood ? 64 : 0) + 16, 256, 32], 0, y + 1.6, f.front + .323, 1.83, .185, '+z', 256, 128);
  box(M.accent, -.595, y + 1.2, f.front + .022, .25, .16, .044);
  label(M.labels, [f.flood ? 128 : 0, 0, 128, 40], -.595, y + 1.2, f.front + .05, .23, .125);
  roundedBox(M.accent, -.595, y + .79, f.front + .052, .25, .24, .104, .012, soft);
  label(M.labels, [f.flood ? 128 : 0, 40, 128, 40], -.595, y + .8, f.front + .11, .215, .105);
  box(M.brass, -.595, y + .86, f.front + .119, .14, .018, .012);

  box(M.dark, .595, y + 1.21, f.front + .045, .12, .19, .09);
  box(M.lamp, .595, y + 1.21, f.front + .098, .075, .125, .016);
  box(M.dark, .595, y + 1.325, f.front + .066, .16, .035, .13);
  // A modest wall-fixed fabric hood, below the eaves; no new porch or roof block.
  const hood = box(M.accent, 0, y + 1.51, f.front + .135, .94, .035, .27);
  transform(hood, { rotX: 9, about: [0, y + 1.51, f.front + .135] });
  for (const x of [-.4, 0, .4]) {
    const stripe = box(M.trim, x, y + 1.532, f.front + .135, .07, .007, .27);
    transform(stripe, { rotX: 9, about: [0, y + 1.51, f.front + .135] });
  }
  for (const x of [-.39, .39]) beam(M.dark, [x, y + 1.38, f.front + .025], [x, y + 1.49, f.front + .22], .028);
}

function deckAndStairs(M, f) {
  box(M.deck, 0, f.floor - .06, f.front + .45, f.deckW, .12, .9, { uv: .7 });
  const n = Math.ceil(f.deckW / .28);
  for (let i = 0; i < n; i++) box(M.deck, -f.deckW / 2 + (i + .5) * f.deckW / n,
    f.floor - .004, f.front + .45, f.deckW / n - .009, .008, .892, { uv: .7 });
  for (const s of [-1, 1]) {
    const left = s < 0 ? -f.deckW / 2 : .475, right = s < 0 ? -.475 : f.deckW / 2;
    box(M.trim, (left + right) / 2, f.floor + .6775, f.deckFront, right - left, .055, .065);
    const count = f.flood ? 7 : 8;
    for (let i = 0; i < count; i++) box(M.rail, s * (.475 + i * .25), f.floor + .325, f.deckFront, .045, .65, .045);
    // The full deck and the original posts stay separate. A pair of braces joins their front overhang.
    beam(M.post, [s * f.bw * .42, f.floor - .46, f.cz + f.bd * .4],
      [s * f.bw * .42, f.floor - .12, f.deckFront - .08], .065);
  }
  for (let i = 0; i < f.steps; i++) {
    const y = .095 + i * .175, z = f.deckFront + .115 + (f.steps - 1 - i) * .19;
    box(M.stone, 0, y, z, 1, .19, .215);
    box(M.trim, 0, y + .098, z + .076, .94, .006, .04);
  }
  const run = f.steps * .19, length = Math.hypot(f.floor, run);
  const z0 = f.edge - .035 * f.floor / length, z1 = z0 - run;
  for (const s of [-1, 1]) {
    beam(M.post, [s * .5, .65, z0], [s * .5, f.floor + .65, z1], .07);
    beam(M.post, [s * .37, .10, z0 - .06], [s * .37, f.floor - .12, z1 + .03], .075, .12);
    for (const i of [1, Math.floor(f.steps / 2), f.steps - 1]) {
      const t = i / f.steps, z = z0 - run * t, top = .65 + f.floor * t;
      const bottom = .19 + Math.min(f.steps - 1, i) * .175;
      box(M.post, s * .5, (bottom + top) / 2, z, .045, top - bottom, .045);
    }
  }
}

function plant(M, x, z, floor, scale = 1) {
  cylinder(M.pot, x, floor + .105 * scale, z, .115 * scale, .21 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .21 * scale, z, .13 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .231 * scale, z, .108 * scale, .008, { seg: 8, res: 8 });
  box(M.post, x, floor + .35 * scale, z, .022, .24 * scale, .022);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .05 * scale,
      floor + (.4 + i * .055) * scale, z + Math.sin(a) * .05 * scale, .115 * scale, .13 * scale, .09 * scale);
  }
}

function bench(M, x, z, floor) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .31, floor + .18, z, .045, .36, .27);
    box(M.dark, x + s * .31, floor + .43, z - .12, .035, .3, .035);
  }
  for (let i = 0; i < 3; i++) box(M.deck, x, floor + .38, z - .09 + i * .09, .88, .04, .075, { uv: .7 });
  for (let i = 0; i < 2; i++) box(M.deck, x, floor + .49 + i * .09, z - .12, .88, .065, .03, { uv: .7 });
}

function rescueRing(M, f) {
  const x = -1.725, y = f.floor + .4, z = f.deckFront + .052;
  const outer = .2, inner = .12, depth = .05, seg = 12;
  for (const dy of [-.13, .13]) box(M.dark, x, y + dy, f.deckFront + .03, .035, .045, .08);
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
    const mat = i % 3 === 0 ? M.paper : M.rescue;
    const at = (r, angle, d) => [x + r * Math.cos(angle), y + r * Math.sin(angle), z + d];
    face(mat, [at(inner, a, depth / 2), at(outer, a, depth / 2), at(outer, b, depth / 2), at(inner, b, depth / 2)]);
    face(mat, [at(inner, b, -depth / 2), at(outer, b, -depth / 2), at(outer, a, -depth / 2), at(inner, a, -depth / 2)]);
    face(mat, [at(outer, a, -depth / 2), at(outer, b, -depth / 2), at(outer, b, depth / 2), at(outer, a, depth / 2)]);
    face(mat, [at(inner, b, -depth / 2), at(inner, a, -depth / 2), at(inner, a, depth / 2), at(inner, b, depth / 2)]);
  }
}

function utilities(M, f) {
  // The condenser is on wall brackets between the two rear windows, within the roof overhang.
  local(0, f.floor + .9, f.back, 180, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .24, -.25, .105, .035, .035, .21);
      box(M.dark, s * .24, -.16, .019, .035, .2, .038);
    }
    roundedBox(M.trim, 0, 0, .095, .65, .43, .19, .019, soft);
    cylinder(M.dark, -.11, 0, .197, .143, .014, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.11, 0, .211, .052, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.11, i * .045, .222, .23, .012, .01);
    for (let i = 0; i < 4; i++) box(M.pipe, .205, -.11 + i * .065, .196, .12, .014, .012);
    box(M.trim, .37, -.22, .025, .035, .4, .05);
  });
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .12), z = f.back - .09;
    cylinder(M.pipe, x, (f.eave - .07) / 2, z, .025, f.eave - .07, { seg: 8, res: 10 });
    box(M.pipe, x, f.eave - .08, f.back - .15, .05, .05, .15);
    box(M.pipe, x, .06, f.back - .125, .05, .07, .13);
    for (const y of [.35, f.floor, f.eave - .2]) box(M.dark, x, y, f.back - .045, .065, .025, .09);
  }
  // A compact vent penetrates the original back roof slope and remains below its ridge.
  const z = f.flood ? f.cz - .9 : f.cz - .55;
  const roofY = f.flood ? 5.85 - .9 * .6 / 1.05 : f.ridge - .85 * .55 / (f.rd / 2);
  const x = f.flood ? 0 : .65;
  cylinder(M.steel, x, roofY + .035, z, .055, .19, { seg: 8, res: 8 });
  cylinder(M.roof, x, roofY + .135, z, .092, .04, { seg: 8, res: 8 });

  // Small bins stand on their own feet; the ground is left open, with no added paved plate.
  for (let i = 0; i < 2; i++) {
    const bx = f.left + .35 + i * .33, bz = f.front + .54;
    roundedBox(i ? M.accent : M.bin, bx, .205, bz, .25, .41, .26, .018, soft);
    box(M.dark, bx, .426, bz, .27, .032, .28);
    box(M.steel, bx, .451, bz - .01, .09, .018, .045);
    label(M.labels, [i * 128, 80, 128, 40], bx, .27, bz + .138, .21, .09);
  }
}

function domesticDetails(M, f) {
  bench(M, f.bw * .28, f.front + .43, f.floor);
  plant(M, f.left + .28, f.front + .55, f.floor, .9);
  plant(M, f.right - .26, f.front + .58, f.floor, .67);
  if (!f.flood) {
    // A slim weather board belongs to the coastal house, attached beside a side window.
    local(f.left, f.floor + .77, f.cz, -90, () => {
      box(M.accent, 0, 0, .02, .38, .22, .04);
      label(M.labels, [0, 120, 128, 40], 0, 0, .047, .34, .17);
    });
  } else {
    // Flood-adapted utilities are deliberately above the open lower level.
    local(f.right, f.floor + .55, f.cz, 90, () => {
      roundedBox(M.accent, 0, 0, .05, .36, .49, .1, .014, soft);
      label(M.labels, [128, 40, 128, 40], 0, .03, .107, .3, .115);
      box(M.brass, -.115, -.1, .115, .022, .09, .02);
      box(M.pipe, 0, -.38, .025, .035, .27, .05);
    });
    box(M.trim, f.bw * .42, .94, f.cz + f.bd * .4 + .097, .12, 1.35, .014);
    label(M.labels, [0, 208, 40, 48], f.bw * .42, .94, f.cz + f.bd * .4 + .108, .10, 1.31);
    box(M.accent, -1.12, f.floor + .39, f.deckFront + .04, .83, .20, .04);
    label(M.labels, [0, 164, 256, 36], -1.12, f.floor + .39, f.deckFront + .067, .77, .13);
    rescueRing(M, f);
  }
}

function checkBounds(row) {
  const parts = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6) {
      throw Error(`bld402 exact bounds axis ${k}: ${min} .. ${max}, target ${target[k]}`);
    }
  }
  const count = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 10000) throw Error(`bld402 point budget: ${count}`);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.flood ? [.94, .86, .68, 1] : [.94731, .87137, .70838, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('post', [.31399, .13563, .06301, 1]); add('upper', [.61721, .40198, .16513, 1]);
  add('rail', [.61721, .40198, .16513, 1]); add('deck', [...deckTint, 1], { texture: 2 });
  add('shutter', [.14413, .28744, .34191, 1]);
  add('shutterBrace', [.175, .32, .37, 1]);
  add('door', f.flood ? [.09, .17, .27, 1] : [.13843, .26225, .22697, 1]);
  add('accent', f.flood ? [.09, .17, .27, 1] : [.10, .25, .21, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('dark', rgba(P.charcoal, .35)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('paper', rgba(P.cream)); add('curtain', rgba(f.flood ? P.peach : P.butter, .85));
  add('clay', rgba(f.flood ? P.lilac : P.clay, .68)); add('lamp', rgba(P.butter));
  add('pot', rgba(f.flood ? P.clay : P.teal, .7)); add('soil', rgba(WOODS.walnut.base, .23));
  add('leaf', rgba(P.sage, .37)); add('leafLight', rgba(P.mint, .52)); add('bin', rgba(P.teal, .57));
  add('rescue', [...P.clay.map((v, i) => v / 255 * [.95, .45, .2][i]), 1]);
  add('names', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  structure(M, f, row); windows(M, f); door(M, f, row); deckAndStairs(M, f);
  utilities(M, f); domesticDetails(M, f);
  checkBounds(row);
  // First comparison: default .55 AO darkens the closed wall boxes and both roof slopes too much.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
