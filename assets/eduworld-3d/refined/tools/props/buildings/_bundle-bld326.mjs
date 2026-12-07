import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld326-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Starting from bld202's row-derived plan, remeasured for the L19 verandas.
// The original A has two gables; B has a hip main roof and the same gabled veranda.
function form(row, B) {
  const bw = row.w - (B ? .5 : .45), bd = row.d - (B ? 1.675 : 1.27);
  const cz = B ? -.5875 : -.39;
  return { B, bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, eave: B ? 3.13 : 2.53,
    ridge: B ? row.h : 3.83, windows: [-.28 * bw, .28 * bw],
    sideZ: [cz - .27 * bd, cz + .27 * bd] };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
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

function veranda(M, f, row, kind) {
  // The original full-width, full-depth gabled canopy, including both original 90 mm posts.
  const w = f.bw + .45, z = f.front + .45;
  box(M.pergola, 0, .115, z, f.bw + .25, .13, .9);
  for (const s of [-1, 1]) box(M.post, s * (f.bw / 2 + .025), 1.13, f.front + .82, .09, 1.9, .09);
  gable(M, z, w, 1.06, 2.08, 2.43, 2.4983);

  // Original upright wall sign and its cream lotus/gold centre remain behind the veranda roof.
  for (const x of [-.65, .65]) box(M.dark, x, 2.075, f.front + .03, .065, .065, .06);
  roundedBox(M.door, 0, 2.075, f.front + .1, 1.8, .75, .09, .018, soft);
  for (const s of [-1, 0, 1]) {
    const p = roundedBox(M.trim, s * .11, 2.08, f.front + .1575, .15, .31, .025, .035, soft);
    transform(p, { rotZ: -s * 28, about: [s * .11, 2.08, f.front + .1575] });
  }
  cylinder(M.brass, 0, 2.07, f.front + .1875, .069, .035, { axis: 'z', seg: 10, res: 8 });
  box(M.leaf, 0, 1.83, f.front + .1575, .027, .21, .025);

  // A readable name on the attached front fascia; the slate canopy keeps its original profile.
  const signZ = f.front + 1.003;
  roundedBox(M.door, 0, 1.805, signZ, 2.6, .3, .04, .012, soft);
  for (const x of [-1, 1]) box(M.brass, x, 1.965, signZ - .01, .025, .04, .025);
  atlas(M.sign, [0, (kind * 2 + (f.B ? 1 : 0)) * 64, 512, 64],
    0, 1.805, signZ + .022, 2.52, .252, '+z', 512, 256);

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
  const z = .102;
  for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .11), .015, z, .055, h - .17, .008);
  if (detailed) {
    box(M.wood, 0, -.19, z + .001, w - .19, .035, .015);
    if (kind === 0) {
      for (let i = 0; i < 3; i++) {
        box(i % 2 ? M.mint : M.cream, -.1 + i % 2 * .018, -.135 + i * .07, z + .004, .26, .06, .016);
      }
      box(M.lilac, .19, -.095, z + .004, .07, .15, .015);
      box(M.brass, .19, -.002, z + .004, .044, .036, .015);
    } else {
      roundedBox(M.lilac, -.12, -.095, z + .003, .25, .15, .018, .035, soft);
      box(M.cream, .2, -.09, z + .003, .105, .16, .018);
      box(M.leaf, .2, .075, z + .004, .018, .18, .01);
      foliage(M.leafLight, .235, .16, z + .004, .065, .1, .008);
    }
  } else {
    box(M.pot, w * .22, -h / 2 + .135, z + .003, .115, .12, .012);
    foliage(M.leaf, w * .22, -h / 2 + .26, z + .003, .085, .12, .008);
  }
}

function window(M, x, y, z, w, h, angle, kind, detailed = false) {
  local(x, y, z, angle, () => {
    // Same jade opaque glazing and 65 mm / 35 mm rails as the originals. No noise or reflection texture.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    windowContents(M, w, h, kind, detailed);
    box(M.trim, 0, 0, .119, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .122, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function entrance(M, f, row, kind) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('L19 entrance must face +z');
  const x = row.entrance.x;
  // A's interaction marker is 175 mm beyond its exact footprint; put the physical threshold at its edge.
  const z = Math.min(row.entrance.z, row.d / 2 - .045), end = z - .04;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, .94, (f.front + end) / 2, .07, 1.52, end - f.front);
    box(M.trim, x + s * .405, .94, z - .027, .07, 1.52, .054);
  }
  box(M.trim, x, 1.66, (f.front + z) / 2, .88, .08, z - f.front);
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .225, .88, z + .005, .018, 1.2, .012);
  box(M.brass, x + .25, .88, z + .027, .03, .2, .026);
  for (const yy of [.8, .96]) box(M.brass, x + .25, yy, z + .009, .03, .025, .04);
  const edge = row.d / 2;
  box(M.stone, x, .04, edge - .18, .94, .08, .36);
  box(M.trim, x, .115, edge - .22, .86, .07, .28);
  box(M.dark, x, .155, edge - .21, .64, .012, .19);
  box(M.trim, x, .173, z - .035, .76, .014, .07);
  atlas(M.labels, [0, 64, 256, 32], x, 1.32, z + .003, .54, .078);
  // A supported lantern and numbered plate on the outer returned jamb.
  box(M.dark, x + .47, 1.42, z - .055, .14, .19, .11);
  box(M.lamp, x + .47, 1.42, z + .006, .09, .12, .012);
  box(M.dark, x + .47, 1.53, z - .045, .18, .03, .14);
  box(M.door, x - .47, 1.41, z - .02, .26, .13, .04);
  atlas(M.labels, [(f.B ? 128 : 0), kind * 32, 128, 32], x - .47, 1.41, z + .003, .24, .105);
}

function rearDoor(M, f) {
  local(0, 0, f.back, 180, () => {
    box(M.door, 0, .9, .055, .63, 1.44, .06);
    for (const s of [-1, 1]) box(M.trim, s * .36, .94, .03, .07, 1.52, .075);
    box(M.trim, 0, 1.665, .03, .79, .07, .075);
    for (const s of [-1, 0, 1]) box(M.brass, s * .2, .91, .09, .016, 1.23, .012);
    box(M.brass, .21, .92, .116, .028, .18, .03);
    for (const y of [.85, .99]) box(M.brass, .21, y, .095, .028, .024, .04);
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

function bench(M, x, z, width = 1.08, floor = .18) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, floor + .19, z, .055, .38, .28);
    box(M.dark, x + s * width * .36, floor + .55, z - .12, .035, .4, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .405, z - .1 + i * .095, width, .05, .08);
  for (const y of [.59, .7]) box(M.wood, x, floor + y, z - .095, width, .075, .035);
}

function streetDetails(M, f, kind) {
  const x = f.windows[0], z = f.front + .4;
  bench(M, f.windows[1], z + .03);
  plant(M, f.left + .22, f.front + .58, f.B ? 1.07 : .9);
  plant(M, f.right - .22, f.front + .58, .82);
  if (kind === 0) {
    // A wooden towel trolley belongs to the spa, supported on four feet on the original veranda.
    for (const s of [-1, 1]) box(M.dark, x + s * .29, .27, z, .045, .18, .3);
    box(M.wood, x, .36, z, .69, .045, .34);
    box(M.wood, x, .67, z, .69, .045, .34);
    for (const s of [-1, 1]) box(M.wood, x + s * .32, .535, z, .045, .39, .34);
    for (let i = 0; i < 3; i++) {
      roundedBox(i % 2 ? M.mint : M.cream, x - .13, .72 + i * .07, z, .35, .065, .25, .018, soft);
    }
    cylinder(M.lilac, x + .21, .79, z, .065, .2, { seg: 8, res: 8 });
    box(M.brass, x + .21, .91, z, .05, .04, .05);
    roundedBox(M.mint, x, .45, z, .44, .13, .26, .024, soft);
  } else {
    // Low tea table and cushions make the meditation veranda different from the spa.
    for (const s of [-1, 1]) box(M.post, x + s * .27, .33, z, .045, .3, .28);
    box(M.wood, x, .5, z, .76, .045, .36);
    cylinder(M.cream, x + .1, .565, z, .075, .09, { seg: 8, res: 8 });
    cylinder(M.brass, x - .14, .565, z, .09, .09, { seg: 10, res: 8 });
    cylinder(M.dark, x - .14, .612, z, .064, .006, { seg: 10, res: 8 });
    roundedBox(M.lilac, x, .27, z + .34, .47, .18, .3, .04, soft);
  }
  // A small programme board sits on the wall, rather than in the doorway.
  box(M.post, -.65, 1.22, f.front + .026, .31, .47, .052);
  atlas(M.labels, [kind * 128, 128, 128, 80], -.65, 1.22, f.front + .055, .27, .41);
}

function sideDetails(M, f, kind) {
  for (const s of [-1, 1]) local(s * f.bw / 2, 0, f.cz, s * 90, () => {
    // The information panel is attached to the wall between the original windows.
    roundedBox(M.door, 0, 1.32, .025, .62, .4, .05, .014, soft);
    atlas(M.labels, [kind * 128, 128, 128, 80], 0, 1.32, .053, .57, .35);
  });
  if (!f.B) return;
  // Front flower boxes would intersect the original veranda roof. These sit on its clear side walls.
  for (const s of [-1, 1]) local(s * f.bw / 2, 0, f.sideZ[s > 0 ? 1 : 0], s * 90, () => {
    for (const x of [-.19, .19]) box(M.dark, x, 2.035, .065, .033, .17, .13);
    box(M.pot, 0, 2.06, .14, .56, .14, .18);
    box(M.soil, 0, 2.134, .14, .51, .008, .135);
    for (let i = -1; i <= 1; i++) {
      foliage(M.leaf, i * .17, 2.205, .14, .09, .08, .065);
      cylinder(M.flower, i * .17, 2.29, .14, .041, .045, { seg: 6, res: 8 });
    }
  });
}

function utilities(M, f, kind) {
  const z = f.cz, y = 1.9;
  local(f.left, y, z, -90, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .25, -.245, .085, .035, .035, .17);
      box(M.dark, s * .25, -.16, .018, .035, .2, .036);
    }
    roundedBox(M.trim, 0, 0, .085, .69, .44, .17, .022, soft);
    cylinder(M.dark, -.12, 0, .178, .145, .018, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.12, 0, .19, .05, .01, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.12, i * .047, .201, .235, .012, .012);
    for (let i = 0; i < 5; i++) box(M.pipe, .21, -.13 + i * .065, .175, .13, .014, .012);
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
    roundedBox(i ? M.mint : M.door, x, .22, z, .27, .44, .18, .02, soft);
    box(M.dark, x, .458, z, .29, .036, .2);
    atlas(M.labels, [i * 128, 208, 128, 24], x, .29, z - .103, .22, .075, '-z');
  }
  // The short exhaust penetrates the back slope and remains below the original ridge.
  const vz = f.cz - .85, vy = f.ridge - 1.3 * .85 / ((f.bd + .4) / 2);
  for (let i = 0; i < (kind === 0 ? 2 : 1); i++) {
    const x = .2 * f.bw + i * .28;
    cylinder(M.steel, x, vy + .055, vz, .065, .23, { seg: 8, res: 8 });
    cylinder(M.roof, x, vy + .19, vz, .115, .045, { seg: 8, res: 8 });
  }
}

function checkBounds(row) {
  const parts = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6) {
      throw Error(`L19 exact bounds axis ${k}: ${min} .. ${max}, target ${target[k]}`);
    }
  }
  const count = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 10000) throw Error(`L19 point budget: ${count}`);
}

export default async function make(row) {
  const B = row.short.includes('-b-'), kind = row.short.includes('-05-') ? 1 : 0;
  const f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', rgba(B ? [175, 114, 34] : [166, 104, 30]));
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('post', [.31399, .13563, .06301, 1]); add('pergola', [.61721, .40198, .16513, 1]);
  add('door', kind ? (B ? [.24, .095, .135, 1] : [.10, .245, .17, 1]) : (B ? [.075, .16, .25, 1] : [.10, .26, .21, 1]));
  add('brass', [.65837, .43966, .14703, 1]); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .46));
  add('cream', rgba(P.cream)); add('curtain', rgba(B ? P.lilac : P.butter)); add('lamp', rgba(P.butter));
  add('pot', rgba(B ? P.clay : WOODS.walnut.base, .7)); add('soil', rgba(WOODS.walnut.base, .24));
  add('leaf', rgba(P.sage, .37)); add('leafLight', rgba(P.mint, .52));
  add('lilac', rgba(B ? P.blush : P.lilac, .85)); add('mint', rgba(B ? P.sky : P.mint, .85));
  add('flower', rgba(kind ? P.butter : P.peach));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.eave) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  if (B) hipRoof(M, f);
  else gable(M, f.cz, f.bw + .4, f.bd + .4, f.eave, f.ridge, row.h);
  veranda(M, f, row, kind);

  const wh = B ? .8675 : .91;
  for (const x of f.windows) window(M, x, .73 + wh / 2, f.front, .77, wh, 0, kind, true);
  for (const z of f.sideZ) for (const s of [-1, 1]) window(M, s * f.bw / 2, 1.145, z, .73, .83, s * 90, kind);
  if (B) {
    for (const x of f.windows) window(M, x, 2.205 + wh / 2, f.front, .77, wh, 0, kind);
    for (const z of f.sideZ) for (const s of [-1, 1]) window(M, s * f.bw / 2, 2.62, z, .73, .83, s * 90, kind);
  }
  for (const x of [-.25 * f.bw, .25 * f.bw]) window(M, x, 1.22, f.back, .73, .78, 180, kind);
  entrance(M, f, row, kind); rearDoor(M, f);
  streetDetails(M, f, kind); sideDetails(M, f, kind); utilities(M, f, kind);
  checkBounds(row);
  // The first comparison showed the .55 default darkening intersecting roof bounds and window details.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
