import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld327-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// bld202's row-derived plan, measured again against all four L19 source GLBs.
// A: one storey and two gables. B: two storeys, a hip roof, and a left pergola.
function form(row) {
  const B = row.short.includes('-b-');
  const bw = row.w - (B ? .5 : .45), bd = row.d - (B ? 1.675 : 1.27);
  const cz = B ? -.5875 : -.39;
  return { B, bw, bd, cz, left: -bw / 2, right: bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, eave: B ? 3.13 : 2.53,
    ridge: B ? row.h : 3.83, windows: [-.28 * bw, .28 * bw],
    sideZ: [cz - .27 * bd, cz + .27 * bd] };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...normal);
      normals.push(...normal.map(v => v / len)); uvs.push(j / seg, ring / 4);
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

function gable(M, z, w, d, eave, ridge, capTop) {
  const xl = -w / 2, xr = w / 2, back = z - d / 2, front = z + d / 2;
  // Flat slate planes and solid end profiles preserve both slopes, without noisy roof textures.
  face(M.roof, [[xl, eave, front], [xr, eave, front], [xr, ridge, z], [xl, ridge, z]]);
  face(M.roof, [[xr, eave, back], [xl, eave, back], [xl, ridge, z], [xr, ridge, z]]);
  face(M.roof, [[xl, eave, back], [xl, eave - .1, back], [xl, eave - .1, front], [xl, eave, front], [xl, ridge, z]]);
  face(M.roof, [[xr, eave, front], [xr, eave - .1, front], [xr, eave - .1, back], [xr, eave, back], [xr, ridge, z]]);
  for (const zz of [back, front]) box(M.roof, 0, eave - .05, zz, w, .12, .09);
  cylinder(M.roof, 0, capTop - .05, z, .05, w, { axis: 'x', seg: 8, res: 8 });
}

function hipRoof(M, f) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, z = f.cz, e = f.eave;
  const fl = [-hw, e, z + hd], fr = [hw, e, z + hd];
  const bl = [-hw, e, z - hd], br = [hw, e, z - hd];
  const rl = [-hw / 2, f.ridge, z], rr = [hw / 2, f.ridge, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, 0, e, z + s * hd, 2 * hw, .12, .1);
    box(M.roof, s * hw, e, z, .1, .12, 2 * hd);
  }
}

function veranda(M, f, kind) {
  const w = f.bw + .45, z = f.front + .45;
  box(M.deck, 0, .115, z, f.bw + .25, .13, .9);
  for (const s of [-1, 1]) box(M.post, s * (f.bw / 2 + .025), 1.13, f.front + .82, .09, 1.9, .09);
  gable(M, z, w, 1.06, 2.08, 2.43, 2.4983);

  // Keep the original green upright panel and the cream flower/gold centre in their place.
  roundedBox(M.signPanel, 0, 2.075, f.front + .1, 1.8, .75, .09, .018, soft);
  for (const s of [-1, 0, 1]) {
    const petal = roundedBox(M.trim, s * .11, 2.08, f.front + .164, .15, .31, .025, .035, soft);
    transform(petal, { rotZ: -s * 28, about: [s * .11, 2.08, f.front + .164] });
  }
  cylinder(M.brass, 0, 2.07, f.front + .225, .069, .035, { axis: 'z', seg: 10, res: 8 });
  box(M.leaf, 0, 1.83, f.front + .175, .027, .21, .025);

  const signZ = f.front + 1.003;
  roundedBox(M.signPanel, 0, 1.79, signZ, 3.12, .34, .04, .012, soft);
  for (const x of [-1.05, 1.05]) box(M.brass, x, 1.965, signZ - .01, .025, .04, .025);
  atlas(M.sign, [0, (kind * 2 + (f.B ? 1 : 0)) * 64, 512, 64],
    0, 1.79, signZ + .021, 3.04, .3, '+z', 512, 256);

  if (f.B) {
    const left = f.left, right = -.1 * f.bw;
    for (const x of [left, right]) for (const zz of [f.front + .05, f.front + 1.35]) {
      box(M.pergola, x, 1.075, zz, .09, 2.15, .09);
    }
    for (let i = 0; i < 7; i++) box(M.post, left + (right - left) * i / 6, 2.195, f.front + .7, .065, .09, 1.45);
    for (const zz of [f.front + .05, f.front + 1.35]) {
      box(M.post, (left + right) / 2, 2.13, zz, right - left + .09, .08, .065);
    }
  }
}

function windowContents(M, w, h, kind, detailed) {
  // The source panes are opaque jade. Small interior silhouettes sit inside the same shallow recess.
  for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .11), .015, .102, .055, h - .17, .008);
  if (detailed) {
    box(M.wood, 0, -.21, .105, w - .19, .03, .018);
    if (kind === 0) {
      for (let i = 0; i < 3; i++) {
        box([M.mint, M.butter, M.clay][i], -.18 + i * .14, -.105, .111, .095, .18 + i % 2 * .04, .018);
        box(M.trim, -.18 + i * .14, -.06, .124, .072, .022, .006);
      }
    } else {
      for (let i = 0; i < 3; i++) roundedBox(i % 2 ? M.mint : M.cream,
        -.09 + i % 2 * .015, -.165 + i * .063, .11, .26, .06, .025, .014, soft);
      box(M.sky, .2, -.105, .111, .065, .18, .02);
      box(M.brass, .2, -.005, .111, .04, .025, .02);
    }
  } else {
    box(M.pot, w * .22, -h / 2 + .135, .108, .115, .12, .016);
    foliage(M.leaf, w * .22, -h / 2 + .26, .111, .085, .12, .009);
  }
}

function window(M, x, y, z, w, h, angle, kind, detailed = false) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    // Separate 65 mm perimeter rails and 35 mm mullions retain the source thickness.
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    windowContents(M, w, h, kind, detailed);
    box(M.trim, 0, 0, .139, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .139, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function entrance(M, f, row, kind) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('L19 entrance must face +z');
  const x = row.entrance.x;
  // A's marker is 175 mm outside its bounds. Keep the threshold inside the exact catalog footprint.
  const z = Math.min(row.entrance.z, row.d / 2 - .045), end = z - .04;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, .94, (f.front + end) / 2, .07, 1.52, end - f.front);
    box(M.trim, x + s * .405, .94, z - .027, .07, 1.52, .054);
  }
  box(M.trim, x, 1.66, (f.front + z) / 2, .88, .08, z - f.front);
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .225, .88, z + .008, .018, 1.2, .012);
  box(M.brass, x + .25, .88, z + .027, .03, .2, .026);
  for (const yy of [.8, .96]) box(M.brass, x + .25, yy, z + .009, .03, .025, .04);
  const edge = Math.min(row.d / 2, z + .18);
  box(M.stone, x, .04, edge - .18, .94, .08, .36);
  box(M.trim, x, .115, edge - .22, .86, .07, .28);
  box(M.dark, x, .155, edge - .21, .64, .012, .19);
  box(M.trim, x, .173, z - .035, .76, .014, .07);
  atlas(M.labels, [0, 64, 256, 32], x, 1.32, z + .003, .54, .078);
  box(M.dark, x + .47, 1.42, z - .055, .14, .19, .11);
  box(M.lamp, x + .47, 1.42, z + .006, .09, .12, .012);
  box(M.dark, x + .47, 1.53, z - .045, .18, .03, .14);
  box(M.signPanel, x - .47, 1.41, z - .02, .26, .13, .04);
  atlas(M.labels, [(f.B ? 128 : 0), kind * 32, 128, 32], x - .47, 1.41, z + .003, .24, .105);
}

function rearDoor(M, f) {
  local(0, 0, f.back, 180, () => {
    box(M.door, 0, .9, .055, .63, 1.44, .06);
    for (const s of [-1, 1]) box(M.trim, s * .36, .94, .03, .07, 1.52, .075);
    box(M.trim, 0, 1.665, .03, .79, .07, .075);
    for (const s of [-1, 0, 1]) box(M.brass, s * .2, .91, .093, .016, 1.23, .012);
    box(M.brass, .21, .92, .116, .028, .18, .03);
    box(M.stone, 0, .04, .12, .87, .08, .24);
    box(M.trim, 0, .125, .075, .75, .09, .15);
    atlas(M.labels, [0, 96, 256, 32], 0, 1.87, .009, .6, .13);
    box(M.dark, -.52, 1.58, .055, .14, .19, .11);
    box(M.lamp, -.52, 1.58, .116, .085, .12, .012);
  });
}

function plant(M, x, z, scale = 1, floor = .18) {
  cylinder(M.pot, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .24 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .26 * scale, z, .12 * scale, .008, { seg: 8, res: 8 });
  box(M.post, x, floor + .4 * scale, z, .025, .28 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .055 * scale,
      floor + (.46 + i * .055) * scale, z + Math.sin(a) * .05 * scale, .13 * scale, .145 * scale, .1 * scale);
  }
}

function bench(M, x, z, width = 1.08) {
  const floor = .18;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, floor + .19, z, .055, .38, .28);
    box(M.dark, x + s * width * .36, floor + .55, z - .12, .035, .4, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .405, z - .1 + i * .095, width, .05, .08);
  for (const y of [.59, .7]) box(M.wood, x, floor + y, z - .12, width, .075, .035);
}

function streetDetails(M, f, kind) {
  const x = f.windows[0], z = f.front + .4;
  bench(M, f.windows[1], z + .03);
  plant(M, f.left + .24, f.front + .58, f.B ? 1.05 : .87);
  plant(M, f.right - .24, f.front + .58, .76);
  if (kind === 0) {
    // A camp kitchen trolley with a low sink, tap and washing-up bottles.
    for (const s of [-1, 1]) box(M.post, x + s * .31, .48, z, .055, .6, .35);
    box(M.wood, x, .31, z, .67, .045, .36);
    box(M.steel, x, .8, z, .76, .065, .39);
    box(M.dark, x - .05, .835, z, .37, .013, .27);
    box(M.steel, x - .05, .84, z, .28, .012, .2);
    box(M.pipe, x - .18, .96, z - .13, .026, .26, .026);
    box(M.pipe, x - .11, 1.08, z - .13, .16, .026, .026);
    cylinder(M.mint, x + .24, .9175, z, .045, .17, { seg: 8, res: 8 });
    box(M.brass, x + .24, 1.0175, z, .045, .03, .045);
    roundedBox(M.clay, x, .4175, z, .4, .17, .26, .025, soft);
  } else {
    // Towel and sunscreen shelves belong to the beach facilities.
    for (const s of [-1, 1]) box(M.post, x + s * .3, .53, z, .05, .7, .34);
    for (const yy of [.3, .58, .9]) box(M.wood, x, yy, z, .68, .045, .36);
    for (let i = 0; i < 3; i++) roundedBox(i % 2 ? M.sky : M.cream,
      x - .1, .9525 + i * .06, z, .33, .06, .24, .016, soft);
    cylinder(M.butter, x + .23, 1.0125, z, .047, .18, { seg: 8, res: 8 });
    box(M.brass, x + .23, 1.1175, z, .045, .03, .045);
    roundedBox(M.mint, x, .4075, z, .43, .17, .27, .025, soft);
  }
}

function lifeRing(M) {
  // Four shared-vertex quarter strips make a rounded, open life ring in just 80 points.
  for (let q = 0; q < 4; q++) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let i = 0; i <= 3; i++) for (let j = 0; j <= 4; j++) {
      const a = (q * 3 + i) / 12 * Math.PI * 2, b = j / 4 * Math.PI * 2;
      const r = .175 + .045 * Math.cos(b);
      positions.push(Math.cos(a) * r, Math.sin(a) * r, .09 + .045 * Math.sin(b));
      normals.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b));
      uvs.push(i / 3, j / 4);
    }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
      const k = i * 5 + j;
      indices.push(k, k + 5, k + 6, k, k + 6, k + 1);
    }
    allParts().push({ material: q % 2 ? M.clay : M.cream, positions, normals, uvs, indices,
      box: { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
        max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) } });
  }
  box(M.dark, 0, .2, .035, .055, .08, .07);
  box(M.brass, 0, .24, .065, .055, .035, .06);
}

function finishing(M, f, kind) {
  // Comparison pass 2: readable larger names, a shallow valance and attached sign lights.
  const w = f.bw + .45, count = Math.floor(w / .55);
  box(M.signPanel, 0, 1.943, f.front + 1.008, w, .055, .02);
  for (let i = 0; i < count; i += 2) {
    box(M.trim, -w / 2 + (i + .5) * w / count, 1.943, f.front + 1.02,
      w / count * .4, .051, .006);
  }
  for (const x of [-1.76, 1.76]) {
    box(M.dark, x, 1.955, f.front + .98, .18, .045, .07);
    box(M.lamp, x, 1.952, f.front + 1.019, .12, .025, .006);
  }

  // The blank centre of the right side receives a framed local-use notice and the role's equipment.
  local(f.right, 0, f.cz, 90, () => {
    box(M.post, 0, 2.03, .026, .58, .44, .052);
    atlas(M.labels, [kind * 128, 128, 128, 80], 0, 2.03, .055, .52, .38);
    if (kind === 1) {
      local(0, 1.35, 0, 0, () => lifeRing(M));
    } else {
      box(M.dark, 0, 1.64, .026, .075, .2, .052);
      box(M.dark, 0, 1.725, .08, .035, .035, .16);
      box(M.dark, 0, 1.63, .139, .022, .18, .022);
      cylinder(M.lamp, 0, 1.46, .139, .065, .16, { seg: 8, res: 8 });
      box(M.dark, 0, 1.555, .139, .17, .03, .17);
      box(M.dark, 0, 1.365, .139, .15, .03, .15);
    }
  });

  if (f.B) {
    // A climbing vine follows B's existing pergola post, staying within its original outline.
    const x = f.left - .025, z = f.front + 1.388;
    box(M.leaf, x, .96, z, .016, 1.3, .016);
    for (let i = 0; i < 3; i++) foliage(i % 2 ? M.leafLight : M.leaf,
      x + (i % 2 ? .055 : -.035), .63 + i * .34, z, .105, .15, .032);
  }
}

function utilities(M, f) {
  local(f.left, 1.9, f.cz, -90, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .25, -.245, .085, .035, .035, .17);
      box(M.dark, s * .25, -.16, .018, .035, .2, .036);
    }
    roundedBox(M.trim, 0, 0, .085, .69, .44, .17, .022, soft);
    cylinder(M.dark, -.12, 0, .18, .145, .018, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.12, 0, .195, .05, .01, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.12, i * .047, .201, .235, .012, .012);
    for (let i = 0; i < 5; i++) box(M.pipe, .21, -.13 + i * .065, .178, .13, .014, .012);
    box(M.trim, .38, -.31, .02, .04, .42, .04);
  });
  box(M.roof, 0, f.eave - .055, f.back - .19, f.bw + .25, .07, .08);
  for (const x of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, x, (f.eave + .1) / 2, f.back - .09, .032, f.eave - .1, { seg: 8, res: 8 });
    box(M.pipe, x, f.eave - .07, f.back - .145, .064, .065, .15);
    for (const yy of [.4, 1.45, f.eave - .2]) box(M.dark, x, yy, f.back - .05, .08, .035, .1);
    box(M.pipe, x, .1, f.back - .125, .064, .065, .13);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .32 - i * .36, z = f.back - .115;
    roundedBox(i ? M.sky : M.signPanel, x, .22, z, .27, .44, .18, .02, soft);
    box(M.dark, x, .458, z, .29, .036, .2);
    atlas(M.labels, [i * 128, 208, 128, 25], x, .29, z - .103, .22, .075, '-z');
  }
  // A short exhaust is seated in the original rear slope, safely below the ridge.
  const vz = f.cz - .85, vy = f.ridge - 1.3 * .85 / ((f.bd + .4) / 2);
  cylinder(M.steel, .2 * f.bw, vy + .055, vz, .065, .23, { seg: 8, res: 8 });
  cylinder(M.roof, .2 * f.bw, vy + .19, vz, .115, .045, { seg: 8, res: 8 });
}

function checkBounds(row) {
  const target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...allParts().map(p => Math.min(...p.positions.filter((_, i) => i % 3 === k))));
    const max = Math.max(...allParts().map(p => Math.max(...p.positions.filter((_, i) => i % 3 === k))));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6) {
      throw Error(`bld327 exact bounds axis ${k}: ${min} .. ${max}, target ${target[k]}`);
    }
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`bld327 point budget: ${points}`);
}

export default async function make(row) {
  const f = form(row), kind = row.short.includes('-07-') ? 1 : 0;
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', rgba(f.B ? [175, 114, 34] : [166, 104, 30]));
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('post', [.31399, .13563, .06301, 1]); add('pergola', [.61721, .40198, .16513, 1]);
  add('door', kind ? (f.B ? [.055, .24, .24, 1] : [.065, .15, .26, 1])
    : (f.B ? [.27, .09, .055, 1] : [.075, .255, .14, 1]));
  add('signPanel', kind ? (f.B ? [.07, .27, .24, 1] : [.065, .18, .28, 1])
    : (f.B ? [.3, .105, .06, 1] : [.085, .25, .145, 1]));
  add('brass', [.65837, .43966, .14703, 1]);
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('deck', [.84, .73, .52, 1], { texture: 2 });
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .46));
  add('cream', rgba(P.cream)); add('curtain', rgba(f.B ? P.blush : P.butter)); add('lamp', rgba(P.butter));
  add('pot', rgba(f.B ? P.clay : WOODS.walnut.base, .7)); add('soil', rgba(WOODS.walnut.base, .24));
  add('leaf', rgba(P.sage, .37)); add('leafLight', rgba(P.mint, .52));
  for (const c of ['clay', 'mint', 'sky', 'butter']) add(c, rgba(P[c], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.eave) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  if (f.B) hipRoof(M, f);
  else gable(M, f.cz, f.bw + .4, f.bd + .4, f.eave, f.ridge, row.h);
  veranda(M, f, kind);

  const wh = f.B ? .8675 : .91;
  for (const x of f.windows) window(M, x, .73 + wh / 2, f.front, .77, wh, 0, kind, true);
  for (const z of f.sideZ) for (const s of [-1, 1]) window(M, s * f.bw / 2, 1.145, z, .73, .83, s * 90, kind);
  if (f.B) {
    for (const x of f.windows) window(M, x, 2.205 + wh / 2, f.front, .77, wh, 0, kind);
    for (const z of f.sideZ) for (const s of [-1, 1]) window(M, s * f.bw / 2, 2.62, z, .73, .83, s * 90, kind);
  }
  for (const x of [-.25 * f.bw, .25 * f.bw]) window(M, x, 1.22, f.back, .73, .78, 180, kind);
  entrance(M, f, row, kind); rearDoor(M, f);
  streetDetails(M, f, kind); utilities(M, f); finishing(M, f, kind);
  checkBounds(row);
  // Comparison pass 1: overlapping roof bounds darken the default .55 bake substantially.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
