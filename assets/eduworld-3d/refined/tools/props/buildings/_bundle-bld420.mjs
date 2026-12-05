import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld420-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 12 };

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p);
  return p;
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...nn);
      normals.push(...nn.map(v => v / length));
      uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let ring = 0; ring < 2; ring++) {
      const k = 1 + ring * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

// A 65 mm border with the original 75 mm frame depth. An extruded ring avoids
// spending four whole boxes on every window of these densely glazed residences.
function frame(mat, w, h) {
  const outer = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const inner = outer.map(([x, y]) => [x - Math.sign(x) * .065, y - Math.sign(y) * .065]);
  const front = .1075, back = .0325;
  const positions = [...outer, ...inner].flatMap(([x, y]) => [x, y, front]);
  const normals = Array.from({ length: 8 }, () => [0, 0, 1]).flat();
  const uvs = [...outer, ...inner].flat();
  const indices = [];
  for (let i = 0; i < 4; i++) {
    const k = (i + 1) % 4;
    indices.push(i, k, k + 4, i, k + 4, i + 4);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [-w / 2, -h / 2, back], max: [w / 2, h / 2, front] } });
  // Share the side-edge vertices: softly blended corner normals preserve the
  // source dimensions while saving sixteen points on each repeated frame.
  for (const [ring, sign] of [[outer, 1], [inner, -1]]) {
    const sidePositions = [back, front].flatMap(z => ring.flatMap(([x, y]) => [x, y, z]));
    const sideNormals = [back, front].flatMap(() => ring.flatMap(([x, y]) =>
      [Math.sign(x) * Math.SQRT1_2 * sign, Math.sign(y) * Math.SQRT1_2 * sign, 0]));
    const sideIndices = [];
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4;
      sideIndices.push(...(sign > 0 ? [k, i, i + 4, k, i + 4, k + 4] : [i, k, k + 4, i, k + 4, i + 4]));
    }
    allParts().push({ material: mat, positions: sidePositions, normals: sideNormals,
      uvs: [back, front].flatMap(() => ring.flat()), indices: sideIndices,
      box: { min: [-w / 2, -h / 2, back], max: [w / 2, h / 2, front] } });
  }
}

function roomHint(M, w, h, style) {
  // The source panes are opaque jade, not translucent or reflective. Small room
  // silhouettes occupy only their bottom edge, leaving the glass a clean flat hue.
  for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .025), .02, .098, .043, h - .025, '+z');
  if (style === 0) {
    decal(M.wood, 0, -h / 2 + .12, .099, w - .09, .033, '+z');
    for (let i = 0; i < 3; i++) decal([M.accent, M.butter, M.sky][i], -.13 + i * .095,
      -h / 2 + .2, .101, .065, .13 + i * .012, '+z');
  } else if (style === 1) {
    decal(M.pot, w * .24, -h / 2 + .115, .1, .085, .105, '+z');
    decal(M.leaf, w * .24, -h / 2 + .205, .102, .14, .1, '+z');
    decal(M.wood, -w * .12, -h / 2 + .095, .099, w * .36, .04, '+z');
  } else {
    decal(M.accent, 0, -h / 2 + .12, .1, w * .62, .18, '+z');
    decal(M.butter, -w * .18, -h / 2 + .155, .103, w * .17, .11, '+z');
  }
}

function windowBar(mat, x, y, z, w, h, d) {
  const p = box(mat, x, y, z, w, h, d);
  // The pane hides the rear face. Keep the two bars as separate, full-depth
  // parts, while omitting that invisible face to leave room for street detail.
  p.positions.splice(36, 12); p.normals.splice(36, 12); p.uvs.splice(24, 8);
  p.indices = p.indices.filter(i => i < 12 || i > 15).map(i => i > 15 ? i - 4 : i);
}

function window(M, x, y, z, w = .79, h = .9, angle = 0, scene = -1) {
  local(x, y, z, angle, () => {
    frame(M.trim, w, h);
    decal(M.glass, 0, 0, .092, w - .13, h - .13, '+z');
    if (scene >= 0) roomHint(M, w - .13, h - .13, scene);
    windowBar(M.trim, 0, 0, .125, .035, h - .13, .024);
    windowBar(M.trim, 0, -.0475, .131, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
  });
}

function cornice(M, x, z, w, d) {
  // Disjoint perimeter strips, rather than a second box sharing the wall faces.
  for (const s of [-1, 1]) {
    box(M.trim, x, 1.8125, z + s * (d / 2 + .0225), w + .09, .075, .045);
    box(M.trim, x + s * (w / 2 + .0225), 1.8125, z, .045, .075, d);
  }
}

function block(M, x, z, w, d, wall = M.wall) {
  box(M.stone, x, .08, z, w + .08, .16, d + .08);
  box(wall, x, 1.81, z, w, 3.3, d);
  cornice(M, x, z, w, d);
}

function flatRoof(M, x, z, w, d, H, panel = false) {
  const rw = w + .3, rd = d + .3;
  box(M.roof, x, 3.525, z, rw, .13, rd);
  // The 10 cm parapets and 28 cm height are retained, including the twin centre
  // parapets on model 002 and the intersecting U/hall roof strips on model 003.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * rw / 2, H - .14, z, .1, .28, rd - .1);
    box(M.wall, x, H - .14, z + s * rd / 2, rw + .1, .28, .1);
  }
  if (panel) box(M.canopy, x, 3.59, z, rw - .05, .16, rd - .05);
}

function hipRoof(M, row, cz) {
  const hw = (row.w - .1) / 2, hd = 2.05, e = 3.46;
  const fl = [-hw, e, cz + hd], fr = [hw, e, cz + hd];
  const bl = [-hw, e, cz - hd], br = [hw, e, cz - hd];
  const rl = [-hw / 2, row.h, cz], rr = [hw / 2, row.h, cz];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, 0, e, cz + s * hd, hw * 2, .12, .1);
    box(M.roof, s * hw, e, cz, .1, .12, hd * 2 - .1);
  }
}

function sign(M, kind, x, y, z, w, h = .29) {
  roundedBox(M.door, x, y, z + .021, w, h, .042, .009, soft);
  label(M.sign, [0, (kind - 1) * 80, 512, 80], x, y, z + .047, w - .025, h - .018, '+z', 512, 256);
}

function lamp(M, x, y, z) {
  box(M.metal, x, y, z + .035, .105, .16, .07);
  box(M.lamp, x, y, z + .078, .07, .105, .016);
  box(M.metal, x, y + .09, z + .055, .15, .025, .11);
}

function plate(M, kind, x, y, z) {
  box(M.door, x, y, z + .018, .29, .15, .036);
  label(M.labels, [(kind - 1) * 80, 0, 80, 40], x, y, z + .042, .275, .132);
}

function mailbox(M, x, y, z) {
  roundedBox(M.accent, x, y, z + .06, .33, .29, .12, .012, soft);
  box(M.dark, x, y + .065, z + .126, .23, .024, .012);
  label(M.labels, [0, 230, 256, 26], x, y - .045, z + .127, .29, .035);
}

function bench(M, x, z, w = 1.1, angle = 0, floor = 0) {
  local(x, floor, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * w * .34, .18, 0, .055, .36, .32);
      box(M.metal, s * w * .34, .475, -.13, .035, .31, .035);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .385, -.11 + i * .11, w, .05, .09);
    for (const y of [.5, .61]) box(M.wood, 0, y, -.13, w, .075, .035);
  });
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * scale, z, .16 * scale, .24 * scale, { seg: 8, res: 12 });
  cylinder(M.soil, x, floor + .246 * scale, z, .142 * scale, .012, { seg: 8, res: 12 });
  foliage(M.leaf, x, floor + .4 * scale, z, .22 * scale, .19 * scale, .2 * scale);
  foliage(M.leafLight, x + .055 * scale, floor + .54 * scale, z - .02, .14 * scale, .15 * scale, .14 * scale);
}

function flowerBox(M, x, front, kind) {
  for (const s of [-1, 1]) box(M.metal, x + s * .23, 2.0225, front + .145, .035, .035, .3);
  box(kind === 1 ? M.pot : M.door, x, 2.12, front + .21, .68, .16, .24);
  decal(M.soil, x, 2.204, front + .21, .62, .18, 'up');
  for (const s of [-1, 1]) {
    foliage(M.leaf, x + s * .18, 2.29, front + .22, .17, .095, .09);
    foliage(kind === 1 ? M.blossom : M.butter, x + s * .18, 2.4, front + .23, .047, .045, .04);
  }
}

function gardenBed(M, x, z) {
  box(M.pot, x, .13, z, 1.05, .14, .52);
  decal(M.soil, x, .205, z, .97, .44, 'up');
  for (let i = -1; i <= 1; i++) {
    foliage(i % 2 ? M.leaf : M.leafLight, x + i * .29, .31, z, .19, .115, .18);
    foliage(i % 2 ? M.butter : M.blossom, x + i * .29, .445, z + .025, .04, .045, .04);
  }
}

function ramp(M, back, front) {
  const l = -.54, r = .54, low = .04, high = .08;
  face(M.stone, [[l, high, back], [l, low, front], [r, low, front], [r, high, back]]);
  face(M.stone, [[l, low, back], [l, low, front], [l, high, back]]);
  face(M.stone, [[r, low, back], [r, high, back], [r, low, front]]);
  face(M.stone, [[l, low, back], [l, high, back], [r, high, back], [r, low, back]]);
}

function vent(M, x, z, roofY, cap = .1) {
  cylinder(M.pipe, x, roofY + .06, z, .055, .12, { seg: 8, res: 12 });
  cylinder(M.roof, x, roofY + .13, z, cap, .04, { seg: 8, res: 12 });
}

function drain(M, x, back, top) {
  cylinder(M.pipe, x, (top + .13) / 2, back - .065, .027, top - .13, { seg: 8, res: 12 });
  for (const y of [.4, 1.75, top - .17]) box(M.metal, x, y, back - .033, .075, .035, .066);
  box(M.pipe, x, top - .02, back - .09, .054, .054, .13);
  box(M.pipe, x, .13, back - .095, .054, .054, .12);
}

function ac(M, x, y, back) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .24, y - .2, back - .09, .035, .04, .18);
    box(M.metal, x + s * .24, y - .12, back - .025, .035, .16, .05);
  }
  roundedBox(M.trim, x, y, back - .069, .69, .36, .18, .018, soft);
  cylinder(M.dark, x - .12, y, back - .168, .13, .018, { axis: 'z', seg: 10, res: 12 });
  cylinder(M.steel, x - .12, y, back - .182, .035, .01, { axis: 'z', seg: 8, res: 12 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .12, y + i * .042, back - .189, .22, .012, .01);
  for (let i = 0; i < 3; i++) box(M.pipe, x + .2, y - .075 + i * .075, back - .166, .14, .018, .012);
  box(M.pipe, x + .38, y - .16, back - .035, .04, .42, .07);
}

function bins(M, x, back) {
  for (let i = 0; i < 2; i++) {
    const bx = x + i * .33;
    box(i ? M.leafLight : M.door, bx, .2, back - .1, .26, .4, .18);
    box(M.metal, bx, .4175, back - .1, .28, .035, .2);
    label(M.labels, [i * 128, 196, 128, 28], bx, .24, back - .196, .21, .064, '-z');
  }
}

function entryWing(M, row, kind, w, d, cz) {
  const front = cz + d / 2;
  box(M.stone, 0, .08, cz, w + .08, .16, d + .08);
  box(M.trim, 0, .985, cz, w, 1.65, d);
  box(M.roof, 0, 1.875, cz, w + .3, .13, d + .3);
  box(M.canopy, 0, 1.94, cz, w + .25, .16, d + .25);
  for (const s of [-1, 1]) {
    box(M.wall, s * (w / 2 + .15), 1.95, cz, .1, .28, d + .2);
    box(M.wall, 0, 1.95, cz + s * (d / 2 + .15), w + .4, .28, .1);
    window(M, s * w * .35, .955, front, .81, 1.15, 0, s < 0 ? 1 : 0);
  }
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(front - 1.93) > 1e-6) throw Error('Unexpected senior entry orientation');
  const depth = z - front;
  // A short solid dark-jamb passage brings the original leaf out to the catalog
  // marker. Its canopy, 65 mm posts and the low roof/parapet stay in place.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .45, .8, front + depth / 2, .08, 1.44, depth);
    box(M.trim, x + s * .53, .82, 2.52, .065, 1.64, .065);
  }
  const doorBottom = kind === 2 ? .08 : .14;
  box(M.door, x, (1.46 + doorBottom) / 2, z - .03, .82, 1.46 - doorBottom, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, z + .009, .018, 1.1, .012);
  box(M.brass, x + .27, .84, z + .048, .026, .18, .03);
  box(M.glass, x, 1.52, z - .022, .82, .09, .022);
  box(M.trim, x, 1.59, front + depth / 2, .98, .08, depth);
  box(M.canopy, 0, 1.69, 2.29, 1.42, .1, .72);
  box(M.stone, 0, .04, 2.21, 1.34, .08, .5);
  box(M.stone, 0, .02, row.d / 2 - .5, 1.8, .04, 1);
  box(M.trim, 0, kind === 2 ? .07 : .13, (front + z) / 2, 1.02, .02, depth);
  if (kind === 2) ramp(M, z, row.d / 2 - .04);
  else {
    box(M.stone, 0, .08, z + .13, 1.08, .08, .24);
    box(M.stone, 0, .05, z + .35, 1.18, .02, .2);
  }
  for (const s of [-1, 1]) {
    box(M.pipe, s * .53, .32, 3.02, .035, .56, .035);
    box(M.pipe, s * .53, .61, 2.78, .035, .035, .52);
  }
  label(M.labels, [0, 44, 256, 32], 0, 1.27, z + .02, .61, .077);
  sign(M, kind, 0, 1.95, front + .2, w + .08, .265);
  lamp(M, .65, 1.49, front + .007);
  plate(M, kind, -.67, 1.64, front + .007);
  mailbox(M, w / 2 + .24, .96, kind === 1 ? .83 : 1.33);
  const noticeX = kind === 1 ? -2.13 : -2.0;
  const wallFront = kind === 1 ? .83 : 1.33;
  box(M.wood, noticeX, 1.75, wallFront + .033, .67, .39, .066);
  label(M.labels, [0, 120, 124, 68], noticeX, 1.75, wallFront + .073, .62, .34);
}

function makeConnected(M, row) {
  const w = row.w - .4, cz = -1.07, d = 3.8;
  block(M, 0, cz, w, d);
  hipRoof(M, row, cz);
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    for (let i = -3; i <= 3; i++) {
      const x = i * w / 8;
      window(M, x, y, cz - d / 2, .79, .9, 180, i % 2 === 0 ? Math.abs(i) % 3 : -1);
      if (floor || Math.abs(x) > 1.5) window(M, x, y, cz + d / 2, .79, .9, 0, (i + 3) % 3);
    }
    for (const s of [-1, 1]) for (const dz of [-d / 6, d / 6]) {
      window(M, s * w / 2, y, cz + dz, .73, .9, s * 90, floor ? 1 : -1);
    }
  }
  entryWing(M, row, 1, 2.5, 2, .93);
  bench(M, 2.3, 1.27, 1.25);
  plant(M, -1.78, 1.35, .9); plant(M, 3.63, 1.28, .8);
  for (const x of [-3.225, 3.225]) flowerBox(M, x, .83, 1);
  ac(M, 1.6, 1.81, -2.97);
  for (const x of [-4.06, 4.06]) drain(M, x, -2.97, 3.4);
  bins(M, -3.85, -2.97);
  const vz = cz - 1, vy = 3.46 + (row.h - 3.46) * (1 - 1 / 2.05);
  vent(M, 2.1, vz, vy);
}

function makeLevel(M, row) {
  const w = (row.w - .4) / 2, d = 4.3, cz = -.82;
  for (const s of [-1, 1]) {
    block(M, s * w / 2, cz, w, d);
    flatRoof(M, s * w / 2, cz, w, d, row.h);
    for (let floor = 0; floor < 2; floor++) {
      const y = 1.04 + floor * 1.65;
      for (let i = -1; i <= 1; i++) {
        const x = s * w / 2 + i;
        window(M, x, y, cz - d / 2, .79, .9, 180, floor ? -1 : (i + 1) % 3);
        window(M, x, y, cz + d / 2, .79, .9, 0, (i + 1 + floor) % 3);
      }
      for (let i = -1; i <= 1; i++) window(M, s * w, y, cz + i * d / 4, .73, .9, s * 90, floor ? 1 : -1);
    }
  }
  entryWing(M, row, 2, 2, 3, .43);
  bench(M, 2.4, 1.77, 1.13);
  plant(M, -1.65, 1.83, .95); plant(M, 3.54, 1.74, .8);
  for (const x of [-3, 3]) flowerBox(M, x, 1.33, 2);
  ac(M, 1.65, 1.81, -2.97);
  for (const x of [-3.76, 3.76]) drain(M, x, -2.97, 3.5);
  bins(M, -3.55, -2.97);
  vent(M, -2.7, -1.9, 3.59); vent(M, 2.7, -1.9, 3.59);
}

function courtyardGate(M, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Unexpected courtyard entrance');
  // A slim garden door on the entrance marker leaves the U-shaped court open.
  // It is a gate, not a new front wall or an extra entrance building.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .6, .69, z - .02, .075, 1.38, .075);
    box(M.brass, x + s * .6, 1.4, z - .02, .095, .04, .095);
    const leafX = x + s * .277;
    for (const y of [.14, .68]) box(M.door, leafX, y, z - .025, .514, .06, .05);
    for (const dx of [-.16, 0, .16]) box(M.door, leafX + dx, .41, z - .025, .055, .48, .05);
    box(M.glass, leafX, .915, z - .014, .446, .41, .022);
    for (const dx of [-.24, .24]) box(M.door, leafX + dx, .645, z - .025, .034, 1.07, .05);
    box(M.door, leafX, 1.145, z - .025, .514, .06, .05);
    for (const y of [.3, 1.05]) box(M.brass, x + s * .552, y, z - .025, .065, .045, .06);
    box(M.brass, x + s * .047, .78, z + .014, .024, .16, .028);
  }
  box(M.stone, 0, .02, row.d / 2 - .5, 1.8, .04, 1);
  plate(M, 3, -.83, 1.15, z - .02);
  box(M.door, -.83, .55, z - .02, .06, 1.1, .06);
  box(M.door, .83, .61, z - .02, .06, 1.22, .06);
  lamp(M, .83, 1.29, z - .058);
}

function makeGarden(M, row) {
  // All source wings are solid; the space BETWEEN them is an open garden.
  // Divide the rear wall at the hall edges so no coincident hall facades remain.
  const backW = row.w - .4, wingW = 1.55, wingD = 4.75, wingX = 3.125;
  const sideW = (backW - 3.5) / 2;
  for (const s of [-1, 1]) block(M, s * (1.75 + sideW / 2), -2.825, sideW, 1.55);
  block(M, 0, -2.85, 3.5, 1.6, M.trim);
  flatRoof(M, 0, -2.825, backW, 1.55, row.h);
  flatRoof(M, 0, -2.85, 3.5, 1.6, row.h, true);
  for (const s of [-1, 1]) {
    block(M, s * wingX, .325, wingW, wingD);
    flatRoof(M, s * wingX, .325, wingW, wingD, row.h);
  }
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * backW / 7;
      window(M, x, y, Math.abs(x) < 1.75 ? -3.65 : -3.6, .79, .9, 180, i % 2 ? -1 : 0);
      if (floor && Math.abs(x) < 2.1) window(M, x, y, -2.05, .79, .9, 0, i % 3);
    }
    for (const s of [-1, 1]) {
      window(M, s * backW / 2, y, -2.825, .73, .9, s * 90);
      window(M, s * wingX, y, 2.7, .6726, .9, 0, floor ? 1 : 2);
      for (let i = -1; i <= 1; i++) {
        const z = .325 + i * wingD / 4;
        window(M, s * 3.9, y, z, .73, .9, s * 90);
        window(M, s * 2.35, y, z, .73, .9, -s * 90, i === 0 ? 1 : -1);
      }
    }
  }
  for (const x of [-1.225, 0, 1.225]) window(M, x, .955, -2.05, .81, 1.15, 0, x ? 0 : 2);
  // Preserve the original warm garden ground and its narrow cream centre path.
  box(M.ground, 0, .03, -.45, 7.8, .06, 6.3);
  box(M.trim, 0, .0825, -.45, 1.08, .025, 6.1);
  box(M.trim, 0, .055, 2.75, 1.08, .03, .3);
  for (const s of [-1, 1]) plant(M, s * .6, -.85, 1.05, .07);
  bench(M, -1.78, .8, 1.1, 90, .06);
  bench(M, 1.78, .8, 1.1, -90, .06);
  for (const x of [-1.45, 1.45]) gardenBed(M, x, 1.93);
  sign(M, 3, 0, 1.92, -2.045, 2.8, .3);
  mailbox(M, 1.95, 1.05, -2.05);
  courtyardGate(M, row);
  ac(M, 2.75, 1.81, -3.6);
  for (const x of [-3.7, 3.7]) drain(M, x, -3.6, 3.5);
  bins(M, -3.65, -3.6);
  vent(M, -3.1, .35, 3.59); vent(M, 3.1, .35, 3.59);
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...bounds.map(b => b.min[k])), max = Math.max(...bounds.map(b => b.max[k]));
    if (Math.abs(min - lo[k]) > 1e-6 || Math.abs(max - hi[k]) > 1e-6) {
      throw Error(`Senior bounds axis ${k}: ${min} .. ${max}; expected ${lo[k]} .. ${hi[k]}`);
    }
  }
}

export async function makeSenior(row, kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 2 ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]); add('ground', [.70838, .57112, .36625, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('door', kind === 2 ? [.08, .17, .27, 1] : kind === 3 ? [.1, .25, .19, 1] : [.13843, .26225, .22697, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .42)); add('dark', rgba(P.charcoal, .27));
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('curtain', rgba(kind === 2 ? P.lilac : P.cream, .92));
  add('accent', rgba(kind === 1 ? P.clay : kind === 2 ? P.sky : P.sage, .75));
  add('butter', rgba(P.butter, .85)); add('sky', rgba(P.sky, .8));
  add('blossom', rgba(P.blush, .82));
  add('pot', [.48515, .15896, .08866, 1]);
  add('leaf', [.28315, .36625, .18116, 1]); add('leafLight', rgba(P.mint, .5));
  add('soil', rgba(WOODS.walnut.base, .2)); add('lamp', rgba(P.butter));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  if (kind === 1) makeConnected(M, row);
  else if (kind === 2) makeLevel(M, row);
  else makeGarden(M, row);
  exactBounds(row);
  // Pass one showed the default .55 bake darkening the nested windows, roof
  // edges and cream walls. Preserve the original colours with a light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
