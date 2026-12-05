import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const soft = { seg: 1, res: 6 };
const rgba = (c) => [...c, 1];
let art;

function signArt() {
  return art ??= drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f4ead1"/>
    <rect x="5" y="5" width="502" height="102" rx="8" fill="#3d594f" stroke="#dfc88e" stroke-width="5"/>
    <text x="256" y="56" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="43" fill="#fff3d3">산마루 돌집</text>
    <text x="256" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#e9dcb8">따뜻한 산골 이야기</text>
    <rect x="5" y="113" width="502" height="102" rx="8" fill="#76503a" stroke="#e4ca8a" stroke-width="5"/>
    <text x="256" y="164" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="42" fill="#fff1cf">눈꽃마을 주택</text>
    <text x="256" y="196" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#efdbad">포근한 겨울집</text>
    <rect x="8" y="222" width="148" height="29" rx="5" fill="#344c57"/><text x="82" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0c8">12-09</text>
    <rect x="180" y="222" width="148" height="29" rx="5" fill="#344c57"/><text x="254" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0c8">12-10</text>
  </svg>`, 512, 256);
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n) || 1;
  n = n.map(v => v / length);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function roofFace(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const ny = a[2] * b[0] - a[0] * b[2];
  return face(material, ny < 0 ? [...vertices].reverse() : vertices);
}

function atlas(M, rect, x, y, z, w, h) {
  const p = decal(M.sign, x, y, z, w, h, '+z'), [u, v, rw, rh] = rect;
  p.uvs = [u / 512, (v + rh) / 256, (u + rw) / 512, (v + rh) / 256,
    (u + rw) / 512, v / 256, u / 512, v / 256];
  return p;
}

function materialsFor(kind) {
  const materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: `bld414 ${key}`, color: rgba(color), ...extra }) - 1;
  // The stone house keeps its warm mineral taupe; the second house stays pale cream with a russet entry.
  add('wall', kind === 9 ? [.60, .51, .37] : [.93, .84, .66]);
  add('wallLight', kind === 9 ? [.72, .63, .47] : [.98, .91, .76]);
  add('entry', kind === 9 ? [.44, .28, .16] : [.48, .22, .12]);
  add('foundation', kind === 9 ? [.38, .34, .27] : [.62, .52, .37]);
  add('slate', [.105, .155, .175]);
  add('slateEdge', [.075, .115, .13]);
  add('trim', [.96, .88, .69]);
  add('glass', [.28, .59, .53]);
  add('curtain', kind === 9 ? [.88, .75, .53] : [.76, .76, .60]);
  add('door', kind === 9 ? [.075, .23, .17] : [.075, .16, .25]);
  add('doorInset', kind === 9 ? [.12, .34, .24] : [.12, .25, .36]);
  add('wood', [.58, .34, .15]);
  add('balcony', [.69, .43, .19]);
  add('metal', [.30, .36, .34]);
  add('pipe', [.18, .28, .25]);
  add('dark', [.105, .12, .115]);
  add('brass', [.70, .48, .16]);
  add('lamp', [1, .70, .27]);
  add('pot', [.62, .27, .15]);
  add('leaf', [.25, .48, .22]);
  add('leafLight', [.43, .65, .28]);
  add('sign', [1, 1, 1], { texture: 0 });
  return { materials, M };
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function windowAt(M, x, y, z, w, h, side = '+z', contents = false) {
  const angle = side === '+x' ? 90 : side === '-x' ? -90 : side === '-z' ? 180 : 0;
  local(x, y, z, angle, () => {
    // A flat jade pane sits behind the cream rails; curtain edges and small room objects read through the glazing.
    box(M.glass, 0, 0, .022, w - .14, h - .14, .022);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .035), 0, .055, .07, h, .07);
      box(M.trim, 0, s * (h / 2 - .035), .055, w - .10, .07, .07);
      box(M.curtain, s * (w / 2 - .115), .015, .042, .075, h - .19, .012);
    }
    box(M.trim, 0, 0, .074, .035, h - .12, .026);
    box(M.trim, 0, -.045, .077, w - .10, .035, .026);
    box(M.wallLight, 0, -h / 2 - .055, .035, w + .13, .09, .16);
    if (contents) {
      box(M.wood, 0, -.20, .046, w - .23, .035, .018);
      box(M.pot, w * .22, -.11, .058, .12, .12, .025);
      box(M.leaf, w * .22, .015, .06, .035, .17, .03);
      box(M.leafLight, w * .22 + .065, .045, .06, .07, .12, .025);
    }
  });
}

function doorFront(M, row, y0, height, width, zface) {
  const { x } = row.entrance, cy = y0 + height / 2;
  box(M.trim, x, cy, zface + .025, width + .15, height + .12, .07);
  box(M.door, x, cy, zface + .066, width, height, .052);
  for (const s of [-1, 1]) box(M.doorInset, x + s * width * .24, cy, zface + .096, width * .32, height * .73, .012);
  for (const xx of [-.22, 0, .22]) box(M.brass, x + xx, cy, zface + .108, .018, height * .78, .012);
  box(M.brass, x + width * .32, cy, zface + .125, .025, .15, .022);
  box(M.brass, x + width * .34, cy - .10, zface + .115, .035, .025, .035);
  box(M.trim, x, y0 + height + .12, zface + .035, width + .23, .07, .09);
  box(M.dark, x + .58, 1.72, zface + .09, .16, .20, .10);
  roundedBox(M.lamp, x + .58, 1.72, zface + .15, .09, .13, .04, .015, soft);
  atlas(M, [8, 222, 148, 29], x - .55, 1.76, zface + .105, .31, .13);
}

function step(M, x, z, count = 2) {
  for (let i = 0; i < count; i++) {
    box(M.foundation, x, .055 + i * .075, z + (count - i - 1) * .12, .92 - i * .08, .11, .22);
    box(M.trim, x, .112 + i * .075, z + (count - i - 1) * .12, .86 - i * .08, .025, .20);
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .15 * scale, z, .13 * scale, .28 * scale, { seg: 8, res: 6 });
  cylinder(M.trim, x, .30 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 6 });
  for (const [dx, dy, dz, mat] of [[-.07, .44, 0, M.leaf], [.07, .49, .025, M.leafLight], [0, .58, -.02, M.leaf]]) {
    const p = roundedBox(mat, x + dx * scale, dy * scale, z + dz * scale,
      .15 * scale, .22 * scale, .13 * scale, .025 * scale, soft);
    transform(p, { rotZ: dx < 0 ? -13 : 13, about: [x + dx * scale, dy * scale, z + dz * scale] });
  }
}

function bench(M, x, z, width = .95) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .21, z, .055, .40, .22);
    box(M.dark, x + s * width * .36, .48, z - .09, .035, .37, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .40, z - .08 + i * .07, width, .05, .06);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .09, z - .09, width, .065, .035);
}

function acUnit(M, side, xwall, y, z) {
  local(xwall, y, z, side === '+x' ? 90 : -90, () => {
    box(M.dark, 0, -.245, .08, .72, .045, .20);
    box(M.metal, 0, 0, .10, .70, .45, .18);
    cylinder(M.dark, 0, 0, .20, .145, .018, { axis: 'z', seg: 12, res: 6 });
    cylinder(M.trim, 0, 0, .215, .045, .012, { axis: 'z', seg: 8, res: 6 });
    for (let i = -2; i <= 2; i++) box(M.trim, 0, i * .045, .228, .24, .012, .012);
  });
}

function drains(M, xPositions, front, back, eave) {
  for (const x of xPositions) {
    for (const z of [front, back]) {
      box(M.slateEdge, x, eave - .03, z, .10, .085, .08);
      cylinder(M.pipe, x, (eave + .14) / 2, z, .032, eave - .14, { seg: 8, res: 6 });
      for (const y of [.42, 1.42, eave - .24]) box(M.dark, x, y, z, .075, .025, .065);
    }
  }
}

function house009(M, row) {
  const w = row.w, d = row.d, x0 = -w / 2, x1 = w / 2;
  const front = row.entrance.z - .045, back = -d / 2 + .15, cz = (front + back) / 2;
  const wallW = w - .24, wallH = 3.70, eave = wallH, ridge = row.h;
  const halfD = d / 2, zFront = halfD, zBack = -halfD;

  box(M.foundation, 0, .09, cz, wallW + .10, .18, front - back + .10);
  box(M.wall, 0, (wallH + .18) / 2, cz, wallW, wallH - .18, front - back);
  box(M.foundation, 0, 1.93, cz, wallW + .015, .09, front - back + .015);

  // The original two-storey stone home keeps its broad left-right ridge and slate gable ends.
  const peakZ = (zFront + zBack) / 2;
  roofFace(M.slate, [[x0, eave, zFront], [x1, eave, zFront], [x1, ridge, peakZ], [x0, ridge, peakZ]]);
  roofFace(M.slate, [[x1, eave, zBack], [x0, eave, zBack], [x0, ridge, peakZ], [x1, ridge, peakZ]]);
  face(M.slate, [[x1, eave, zFront], [x1, eave, zBack], [x1, ridge, peakZ]]);
  face(M.slate, [[x0, eave, zBack], [x0, eave, zFront], [x0, ridge, peakZ]]);
  for (const z of [zFront, zBack]) {
    box(M.slateEdge, 0, eave - .055, z, w, .11, .075);
    box(M.slateEdge, 0, ridge - .025, peakZ, w, .05, .07);
  }

  // Full-width timber balcony at the original upper-floor level, with closely spaced balusters.
  const deckFront = Math.min(zFront - .035, front + .73), deckBack = front - .12;
  const deckD = deckFront - deckBack, deckZ = (deckFront + deckBack) / 2;
  box(M.balcony, 0, 1.80, deckZ, wallW - .20, .13, deckD);
  box(M.wood, 0, 1.875, deckFront - .025, wallW - .22, .035, .055);
  for (const x of [-wallW / 2 + .12, wallW / 2 - .12]) {
    box(M.balcony, x, 2.22, deckFront - .025, .085, .82, .085);
    box(M.balcony, x, 2.22, deckBack + .035, .085, .82, .085);
  }
  for (let i = 0; i <= 15; i++) {
    const x = -wallW / 2 + .15 + i * (wallW - .30) / 15;
    box(M.balcony, x, 2.19, deckFront - .025, .045, .68, .045);
  }
  box(M.balcony, 0, 2.61, deckFront - .025, wallW - .16, .095, .095);
  box(M.balcony, 0, 1.92, deckFront - .025, wallW - .18, .065, .065);

  // Four front windows preserve the two-storey rhythm; the balcony remains in front of the upper sill line.
  for (const x of [-1.38, 1.38]) {
    windowAt(M, x, .94, front, .79, .97, '+z', x > 0);
    windowAt(M, x, 3.00, front, .82, 1.03, '+z', x < 0);
  }
  // Door opening and its landing are at the catalog entrance, not at the outer balcony edge.
  doorFront(M, row, .12, 1.70, .78, row.entrance.z);
  step(M, row.entrance.x, row.entrance.z + .38, 2);
  for (const side of [-1, 1]) {
    const wx = side * wallW / 2;
    for (const y of [.98, 3.00]) for (const z of [cz - .88, cz + .93]) {
      windowAt(M, wx, y, z, .75, .91, side < 0 ? '-x' : '+x', z > 0 && y > 2);
    }
    for (const x of [-1.37, 1.37]) windowAt(M, x, .99, back, .72, .86, '-z', false);
    for (const x of [-1.37, 1.37]) windowAt(M, x, 3.00, back, .72, .86, '-z', false);
  }

  // House name above the entrance, safely clear of the deck and its railing.
  box(M.wood, 0, 3.48, front + .045, 1.72, .39, .08);
  atlas(M, [8, 5, 496, 102], 0, 3.48, front + .09, 1.62, .30);
  box(M.trim, -.68, 1.60, row.entrance.z + .045, .38, .23, .065);
  atlas(M, [8, 222, 148, 29], -.68, 1.60, row.entrance.z + .082, .34, .17);

  // Gutter, restrained roof vents, rain pipes, side AC, and a small seated garden corner.
  for (const z of [zFront, zBack]) box(M.slateEdge, 0, eave - .13, z - Math.sign(z) * .035, w - .16, .07, .07);
  drains(M, [-w / 2 + .16, w / 2 - .16], zFront - .04, zBack + .04, eave - .10);
  acUnit(M, '-x', -wallW / 2, 2.35, cz - .20);
  for (const x of [-.62, .62]) {
    const z = 1.08, y = eave + (1 - Math.abs(z - peakZ) / (d / 2)) * (ridge - eave);
    cylinder(M.metal, x, y + .10, z, .06, .30, { seg: 8, res: 6 });
    cylinder(M.slateEdge, x, y + .26, z, .10, .035, { seg: 8, res: 6 });
  }
  plant(M, -1.86, zFront - .22, .72);
  bench(M, 1.52, zFront - .28, .78);
}

function house010(M, row) {
  const w = row.w, d = row.d, eave = 2.70, peak = 3.48;
  const front = row.entrance.z - .06 * d, back = -d / 2 + .155;
  const wallW = w - .30, cz = (front + back) / 2, wallD = front - back;
  const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;

  box(M.foundation, 0, .09, cz, wallW + .10, .18, wallD + .10);
  box(M.wall, 0, (eave + .18) / 2, cz, wallW, eave - .18, wallD);
  box(M.foundation, 0, .27, cz, wallW + .012, .18, wallD + .012);

  // Original low hipped slate roof, with a short central ridge and four clean roof planes.
  const ridgeHalf = .78, rz0 = cz;
  roofFace(M.slate, [[x0, eave, z1], [x1, eave, z1], [ridgeHalf, peak, rz0], [-ridgeHalf, peak, rz0]]);
  roofFace(M.slate, [[x1, eave, z0], [x0, eave, z0], [-ridgeHalf, peak, rz0], [ridgeHalf, peak, rz0]]);
  face(M.slate, [[x0, eave, z0], [x0, eave, z1], [-ridgeHalf, peak, rz0]]);
  face(M.slate, [[x1, eave, z1], [x1, eave, z0], [ridgeHalf, peak, rz0]]);
  for (const z of [z0, z1]) box(M.slateEdge, 0, eave - .045, z, w, .09, .075);
  for (const x of [x0, x1]) box(M.slateEdge, x, eave - .045, cz, .075, .09, wallD + .30);

  // The small projecting entrance block retains its own forward-facing gable and brown masonry cheeks.
  const entryW = 1.48, entryBack = front - .02, entryFront = row.entrance.z;
  const entryZ = (entryBack + entryFront) / 2, entryD = entryFront - entryBack;
  box(M.entry, 0, 1.34, entryZ, entryW, 2.30, entryD);
  // Gabled roof runs front-to-back; its triangular front end remains slate, not a flat canopy.
  const ex0 = -entryW / 2 - .08, ex1 = entryW / 2 + .08, roofBack = entryBack - .12, roofFront = Math.min(z1 - .10, entryFront + .12);
  const entryEave = 2.68, entryPeak = 3.10;
  roofFace(M.slate, [[ex0, entryEave, roofFront], [0, entryPeak, roofFront], [0, entryPeak, roofBack], [ex0, entryEave, roofBack]]);
  roofFace(M.slate, [[0, entryPeak, roofFront], [ex1, entryEave, roofFront], [ex1, entryEave, roofBack], [0, entryPeak, roofBack]]);
  face(M.slate, [[ex0, entryEave, roofFront], [ex1, entryEave, roofFront], [0, entryPeak, roofFront]]);
  face(M.slate, [[ex1, entryEave, roofBack], [ex0, entryEave, roofBack], [0, entryPeak, roofBack]]);
  for (const x of [ex0, ex1]) box(M.slateEdge, x, entryEave - .035, entryZ, .065, .07, entryD + .20);

  // Door is centred exactly on the entrance marker; slender sidelights brighten the deep entry.
  const doorW = .78, doorH = 1.91, zdoor = row.entrance.z;
  doorFront(M, row, .12, doorH, doorW, zdoor);
  for (const x of [-.59, .59]) {
    box(M.trim, x, 1.07, zdoor + .023, .18, 1.67, .065);
    box(M.glass, x, 1.08, zdoor + .063, .105, 1.52, .024);
    box(M.wood, x, 1.08, zdoor + .081, .018, 1.48, .014);
  }
  step(M, row.entrance.x, z1 - .23, 2);

  // Main front wall windows sit on either side of the projecting doorway.
  for (const x of [-1.30, 1.30]) windowAt(M, x, 1.30, front, .78, .88, '+z', x > 0);
  for (const side of [-1, 1]) {
    const wx = side * wallW / 2;
    for (const z of [cz - .90, cz + .82]) windowAt(M, wx, 1.33, z, .74, .84, side < 0 ? '-x' : '+x', z > 0);
  }
  for (const x of [-1.15, 1.15]) windowAt(M, x, 1.30, back, .72, .82, '-z', false);

  // Korean house plaque and a number sign mounted just to the right of the door.
  box(M.wood, 1.13, 2.32, front + .055, 1.35, .39, .08);
  atlas(M, [8, 113, 496, 102], 1.13, 2.32, front + .101, 1.25, .30);
  box(M.trim, .59, 1.77, zdoor + .045, .36, .22, .06);
  atlas(M, [180, 222, 148, 29], .59, 1.77, zdoor + .081, .32, .16);

  // Original chimney remains low and warm-toned, rising to the exact catalog crown height.
  const chimneyX = -.72, chimneyZ = cz - .55;
  box(M.entry, chimneyX, 3.12, chimneyZ, .30, .78, .32);
  box(M.trim, chimneyX, 3.54, chimneyZ, .42, .10, .42);
  box(M.slateEdge, chimneyX, 3.60, chimneyZ, .34, .025, .34);
  box(M.trim, chimneyX, row.h - .04, chimneyZ, .48, .08, .46);

  for (const x of [-1.82, 1.82]) {
    box(M.slateEdge, x, eave - .12, 0, .07, .07, d - .18);
    cylinder(M.pipe, x, (eave + .14) / 2, z1 - .05, .03, eave - .14, { seg: 8, res: 6 });
    for (const y of [.4, 1.4, eave - .24]) box(M.dark, x, y, z1 - .05, .065, .025, .06);
  }
  acUnit(M, '-x', -wallW / 2, 1.91, cz - .22);
  plant(M, -1.60, z1 - .24, .72);
  bench(M, 1.48, z1 - .26, .78);
}

function checkBounds(row) {
  const parts = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k]));
    const max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-5 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-5) {
      throw Error(`bld414 exact bounds axis ${k}: ${min} .. ${max}, target ${target[k]}`);
    }
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`bld414 point budget: ${points}`);
}

export async function make009(row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('bld414 entrance must face +z');
  const { materials, M } = materialsFor(9);
  house009(M, row);
  checkBounds(row);
  return { materials, textures: [await signArt()], bake: { strength: .15 } };
}

export async function make010(row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('bld414 entrance must face +z');
  const { materials, M } = materialsFor(10);
  house010(M, row);
  checkBounds(row);
  return { materials, textures: [await signArt()], bake: { strength: .15 } };
}
