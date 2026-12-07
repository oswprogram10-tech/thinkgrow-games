import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld460-art.mjs';

const rgba = (color, scale = 1) => [...color.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

// Measured from all three originals, including their wheel positions and roof ridge endpoints.
function form(row) {
  const kind = Number(row.short.match(/home-(\d+)/)[1]) - 1;
  const bw = row.w - .4, bd = row.d - (kind === 2 ? 1.595 : .93);
  const back = -row.d / 2 + .2, front = back + bd;
  return { kind, bw, bd, back, front, cz: (back + front) / 2,
    left: -bw / 2, right: bw / 2, eave: row.h - .38, ridge: row.h,
    doorFront: front + (kind === 1 ? .275 : 0),
    extLeft: -1.55, extRight: 2.25, extX: .35, extW: 3.8 };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const normal = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...normal), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal.map(v => v / length)),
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

function atlas(material, rect, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((n, i) => (i % 2 ? v + n * rh : u + n * rw) / 256);
  return part;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...normal);
      normals.push(...normal.map(v => v / length)); uvs.push(j / seg, ring / 4);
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
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, f) {
  const hw = (f.bw + .3) / 2, hd = (f.bd + .3) / 2;
  const fl = [-hw, f.eave, f.cz + hd], fr = [hw, f.eave, f.cz + hd];
  const bl = [-hw, f.eave, f.cz - hd], br = [hw, f.eave, f.cz - hd];
  const rl = [-hw / 2, f.ridge, f.cz], rr = [hw / 2, f.ridge, f.cz];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  // Original 100 mm wide, 120 mm deep eave edges, without any added rooftop equipment.
  for (const s of [-1, 1]) {
    box(M.roof, 0, f.eave, f.cz + s * hd, 2 * hw, .12, .1);
    box(M.roof, s * hw, f.eave, f.cz, .1, .12, 2 * hd);
  }
}

function chassis(M, f) {
  box(M.stone, 0, .38, f.cz, f.bw + .08, .16, f.bd + .08);
  box(M.accent, 0, .32, f.cz, f.bw, .08, f.bd);
  for (const x of [-f.bw * .27, f.bw * .27]) {
    box(M.dark, x, .275, f.cz, .1, .09, f.bd - .3);
    for (const s of [-1, 1]) {
      const z = f.cz + s * (f.bd / 2 - .25);
      cylinder(M.tyre, x, .22, z, .22, .18, { axis: 'z', seg: 12, res: 8 });
      cylinder(M.steel, x, .22, z + s * .096, .105, .02, { axis: 'z', seg: 10, res: 8 });
      cylinder(M.dark, x, .22, z + s * .109, .04, .01, { axis: 'z', seg: 8, res: 8 });
    }
  }
}

function walls(M, f) {
  box(M.wall, 0, (f.eave + .46) / 2, f.cz, f.bw, f.eave - .46, f.bd);
  if (f.kind === 1) {
    // Only the exposed part of the slide-out is built, avoiding nested opaque wall boxes.
    box(M.extension, f.extX, (f.eave + .46) / 2, (f.front + f.doorFront) / 2,
      f.extW, f.eave - .46, f.doorFront - f.front);
    box(M.stone, f.extX, .38, (f.front + .04 + f.doorFront + .04) / 2,
      f.extW + .08, .16, f.doorFront - f.front);
    const z = f.front - .35, left = f.extLeft - .15, right = f.extRight + .15;
    // The full-size original flat extension roof and its thin cream parapet remain in place.
    box(M.roof, f.extX, f.eave + .065, z, f.extW + .3, .13, 1.55);
    for (const x of [left, right]) box(M.extension, x, f.eave + .14, z, .1, .28, 1.55);
    for (const zz of [z - .775, z + .775]) box(M.extension, f.extX, f.eave + .14, zz, f.extW + .3, .28, .1);
  }

  // Shallow, solid-colour lap-siding joints; no noisy wall or roof textures.
  for (const y of [.68, .96, 1.24, 1.52, 1.80]) {
    box(M.seam, 0, y, f.back - .004, f.bw, .008, .008);
    if (f.kind === 1) {
      box(M.seam, (f.left + f.extLeft) / 2, y, f.front + .004, f.extLeft - f.left, .008, .008);
      box(M.seam, (f.right + f.extRight) / 2, y, f.front + .004, f.right - f.extRight, .008, .008);
      box(M.seam, f.extX, y, f.doorFront + .004, f.extW, .008, .008);
    } else box(M.seam, 0, y, f.front + .004, f.bw, .008, .008);
    for (const s of [-1, 1]) box(M.seam, s * (f.bw / 2 + .004), y, f.cz, .008, .008, f.bd);
  }
  for (const s of [-1, 1]) for (const z of [f.back + .028, f.front - .028]) {
    box(M.trim, s * (f.bw / 2 + .009), 1.285, z, .018, 1.65, .056);
  }
}

function window(M, x, z, w, angle, detailed = false, flower = false) {
  local(x, 1.34, z, angle, () => {
    const h = .90;
    box(M.glass, 0, 0, .072, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .0375, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .0375, w - .13, .065, .075);
      box(M.curtain, s * (w / 2 - .105), 0, .097, .045, h - .17, .01);
    }
    // Tiny room silhouettes sit just inside the projecting sash; the jade glass stays a flat colour.
    box(M.wood, 0, -.285, .104, w - .20, .026, .016);
    if (detailed) {
      for (let i = 0; i < 3; i++) box(i % 2 ? M.book : M.cream, -.17 + i * .058, -.21 + i * .012, .104, .045, .12 + i * .024, .012);
      box(M.pot, .18, -.225, .105, .09, .09, .014);
      foliage(M.leaf, .18, -.105, .108, .065, .09, .01);
    } else {
      box(M.pot, .15, -.22, .105, .10, .10, .014);
      foliage(M.leaf, .15, -.10, .108, .064, .09, .01);
    }
    box(M.trim, 0, 0, .113, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .113, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .17);
    if (flower) flowerBox(M, w - .14);
  });
}

function flowerBox(M, width) {
  for (const s of [-1, 1]) {
    box(M.dark, s * width * .33, -.65, .09, .028, .22, .18);
  }
  box(M.pot, 0, -.635, .175, width, .15, .20);
  box(M.soil, 0, -.554, .175, width - .04, .012, .16);
  for (const i of [-1, 0, 1]) {
    foliage(i ? M.leaf : M.leafLight, i * width * .29, -.48, .185, .10, .11, .065);
    cylinder(M.flower, i * width * .29, -.365, .185, .037, .033, { seg: 6, res: 8 });
  }
}

function windows(M, f) {
  const count = f.kind === 1 ? 5 : 4;
  for (let i = 0; i < count; i++) {
    const x = -f.bw / 2 + f.bw * (i + 1) / (count + 1);
    window(M, x, f.back, .79, 180, i % 2 === 0);
    if (f.kind !== 1 && Math.abs(x + .6) > .4) window(M, x, f.front, .79, 0, true, i === 0);
  }
  if (f.kind === 1) {
    window(M, -f.bw / 3, f.front, .79, 0, true, true);
    window(M, 2.66, f.front, .59, 0, false);
    for (const x of [.35, 1.30]) window(M, x, f.doorFront, .79, 0, true, x === .35);
  }
  for (const s of [-1, 1]) window(M, s * f.bw / 2, f.cz, .73, s * 90, false);
}

function canopy(M, f, row) {
  const x = row.entrance.x;
  if (f.kind !== 2) {
    const end = row.d / 2;
    box(M.accent, x, 1.99, (f.doorFront + end) / 2, 1.42, .1, end - f.doorFront);
    // Both original 65 mm posts stay separate; the space on either side of the door stays open.
    for (const s of [-1, 1]) box(M.trim, x + s * .53, .97, f.front + .6, .065, 1.94, .065);
    return;
  }

  const cx = -.5, cz = f.front + .62, hw = 1.45, hd = .73, e = 1.96, ridge = 2.31;
  box(M.deck, cx, .395, cz, 2.7, .13, 1.30);
  for (let i = 1; i < 7; i++) box(M.deckJoint, cx, .462, cz - .65 + i * 1.30 / 7, 2.68, .004, .008);
  // The deck, two 90 mm timber posts, slate gable ends and ridge cap are all original features.
  for (const xx of [-1.75, .75]) box(M.post, xx, 1.21, f.front + 1.19, .09, 1.5, .09);
  box(M.post, cx, 1.91, f.front + 1.19, 2.59, .09, .09);
  for (const s of [-1, 1]) {
    const x = cx + s * 1.15, y = 1.80, z = f.front + 1.19;
    const brace = box(M.post, x, y, z, .045, .31, .045);
    transform(brace, { rotZ: s * 40, about: [x, y, z] });
  }
  face(M.roof, [[cx - hw, e, cz + hd], [cx + hw, e, cz + hd], [cx + hw, ridge, cz], [cx - hw, ridge, cz]]);
  face(M.roof, [[cx + hw, e, cz - hd], [cx - hw, e, cz - hd], [cx - hw, ridge, cz], [cx + hw, ridge, cz]]);
  face(M.roof, [[cx - hw, e - .1, cz - hd], [cx - hw, e - .1, cz + hd], [cx - hw, e, cz + hd], [cx - hw, ridge, cz], [cx - hw, e, cz - hd]]);
  face(M.roof, [[cx + hw, e - .1, cz + hd], [cx + hw, e - .1, cz - hd], [cx + hw, e, cz - hd], [cx + hw, ridge, cz], [cx + hw, e, cz + hd]]);
  face(M.roof, [[cx - hw, e - .1, cz + hd], [cx - hw, e - .1, cz - hd], [cx + hw, e - .1, cz - hd], [cx + hw, e - .1, cz + hd]]);
  for (const s of [-1, 1]) box(M.roof, cx, e - .05, cz + s * hd, 2.9, .12, .09);
  cylinder(M.roof, cx, 2.335, cz, .05, 2.9, { axis: 'x', seg: 6, res: 8 });
  // Side-access steps fit inside the original footprint, without extending the front of the porch.
  for (let i = 0; i < 3; i++) {
    const height = .46 - i * .15;
    box(M.wood, .99 + i * .28, height / 2, cz + .16, .28, height, .64);
    box(M.deck, 1.105 + i * .28, height + .003, cz + .16, .025, .006, .60);
  }
}

function entrance(M, f, row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Mobile-home entrance must face +z');
  const x = row.entrance.x, z = f.doorFront;
  local(x, 0, z, 0, () => {
    // The original marker is in front of the canopy/deck. The leaf belongs in the house wall.
    for (const s of [-1, 1]) box(M.trim, s * .45, 1.17, .055, .08, 1.42, .11);
    box(M.trim, 0, 1.82, .055, .82, .12, .11);
    box(M.door, 0, 1.11, .13, .82, 1.30, .06);
    box(M.doorPanel, 0, 1.11, .166, .66, 1.10, .012);
    for (const s of [-1, 0, 1]) box(M.deck, s * .246, 1.11, .181, .018, 1.1, .018);
    for (const yy of [1.035, 1.19]) box(M.brass, .25, yy, .195, .03, .025, .058);
    box(M.brass, .25, 1.1125, .222, .028, .18, .025);
    box(M.brass, .25, .97, .182, .025, .042, .018);
    roundedBox(M.accent, 0, 1.415, .20, .58, .14, .02, .006, soft);
    atlas(M.labels, [128, f.kind * 32, 128, 32], 0, 1.415, .213, .54, .112);
    const side = f.kind === 1 ? -.68 : .64;
    roundedBox(M.accent, side, 1.815, .025, .25, .135, .05, .01, soft);
    atlas(M.labels, [0, f.kind * 32, 128, 32], side, 1.815, .052, .225, .105);
    box(M.dark, side, 1.54, .045, .13, .19, .09);
    box(M.lamp, side, 1.54, .095, .08, .12, .014);
    box(M.dark, side, 1.647, .055, .17, .025, .11);
    roundedBox(M.accent, side, .94, .055, .24, .26, .11, .012, soft);
    box(M.dark, side, 1.015, .116, .16, .019, .008);
    atlas(M.labels, [0, 96, 128, 32], side, .905, .113, .19, .065);
    box(M.brass, side + .083, .94, .118, .018, .018, .012);
  });
  if (f.kind !== 2) {
    const maxDepth = f.kind === 1 ? .39 : .50;
    for (let i = 0; i < 4; i++) {
      const height = [.08, .22, .36, .46][i], depth = maxDepth * [1, .74, .48, .26][i];
      box(i === 3 ? M.trim : M.stone, x, height / 2, z + .015 + depth / 2,
        (f.kind === 1 ? 1.0 : 1.34) - i * .12, height, depth);
      if (i < 3) box(M.trim, x, height + .003, z + .015 + depth - .026,
        (f.kind === 1 ? .9 : 1.24) - i * .12, .006, .023);
    }
  }
  const signX = f.kind === 2 ? 1.72 : 1.26;
  roundedBox(M.deck, signX, 1.92, z + .022, 1.78, .22, .044, .012, soft);
  atlas(M.sign, [0, f.kind * 32, 256, 32], signX, 1.92, z + .047, 1.72, .194);
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .105 * scale, z, .125 * scale, .21 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .21 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .23 * scale, z, .118 * scale, .009, { seg: 8, res: 8 });
  box(M.post, x, floor + .33 * scale, z, .022, .22 * scale, .022);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .052 * scale,
      floor + (.36 + i * .06) * scale, z + Math.sin(a) * .05 * scale, .12 * scale, .14 * scale, .1 * scale);
  }
}

function bench(M, x, z, width = 1, floor = 0, angle = 0) {
  local(x, floor, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * width * .35, .18375, 0, .04, .3675, .28);
      box(M.dark, s * width * .35, .51, -.12, .035, .36, .035);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .39, -.1 + i * .095, width, .045, .08);
    for (const y of [.52, .64]) box(M.wood, 0, y, -.12, width, .08, .035);
  });
}

function streetDetails(M, f) {
  const front = f.front;
  if (f.kind === 2) {
    bench(M, -1.53, front + .49, .72, .46, 90);
    plant(M, -1.58, front + 1.10, .83, .46);
    plant(M, 2.34, front + .42, 1.04);
  } else {
    bench(M, f.kind === 1 ? 1.20 : 1.63, f.doorFront + (f.kind === 1 ? .25 : .39), .96);
    plant(M, f.right - .24, front + .39, .87);
    plant(M, f.left + .24, front + .39, .96);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.left + .65 + i * .30, z = front + .42;
    roundedBox(i ? M.bin : M.accent, x, .20, z, .245, .40, .245, .012, soft);
    box(M.dark, x, .414, z, .265, .028, .265);
    box(M.dark, x, .32, z + .128, .15, .026, .009);
    atlas(M.labels, [i ? 128 : 0, i ? 96 : 128, 128, 32], x, .235, z + .128, .19, .07);
  }
}

function utilities(M, f) {
  // Small painted shutters make the quiet side elevation feel inhabited, without covering its glass.
  local(f.left, 1.34, f.cz, -90, () => {
    for (const s of [-1, 1]) {
      box(M.accent, s * .44, 0, .0175, .11, .74, .035);
      for (const y of [-.22, 0, .22]) box(M.pipe, s * .44, y, .04, .11, .018, .012);
    }
  });
  // Compact wall-mounted AC, supported by brackets, clear of the original side window.
  local(f.right, 1.63, f.cz + .74, 90, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .23, -.2225, .09, .028, .035, .18);
      box(M.dark, s * .23, -.16, .018, .028, .19, .036);
    }
    roundedBox(M.trim, 0, 0, .085, .64, .41, .17, .018, soft);
    cylinder(M.dark, -.11, 0, .177, .145, .014, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.11, 0, .187, .045, .008, { axis: 'z', seg: 8, res: 8 });
    for (const s of [-1, 1]) box(M.steel, -.11 + s * .125, 0, .19, .012, .26, .016);
    for (let i = -2; i <= 2; i++) box(M.steel, -.11, i * .046, .194, .24, .011, .008);
    for (let i = 0; i < 5; i++) box(M.pipe, .205, -.13 + i * .063, .178, .12, .014, .012);
    box(M.trim, .34, -.34, .018, .034, .37, .036);
  });
  // Drainpipes stay on the walls below the eaves; neither penetrates or sits on the roof.
  for (const x of [f.left + .11, f.right - .11]) {
    cylinder(M.pipe, x, 1.15, f.back - .054, .024, 1.70, { seg: 8, res: 8 });
    box(M.pipe, x, 2.012, f.back - .11, .048, .076, .16);
    box(M.pipe, x, .30, f.back - .082, .048, .048, .105);
    for (const y of [.51, 1.43, 1.94]) box(M.dark, x, y, f.back - .03, .067, .024, .06);
  }
}

function checkBounds(row) {
  const parts = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6) {
      throw Error(`Mobile-home exact bounds axis ${k}: ${min} .. ${max}, target ${target[k]}`);
    }
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Mobile-home point budget: ${points}`);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [.94731, .87137, .70838, 1]); add('trim', [.94731, .87137, .70838, 1]);
  add('extension', [.94, .86, .68, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('accent', [[.14413, .28744, .34191, 1], [.11, .205, .32, 1], [.18, .28, .16, 1]][f.kind]);
  add('door', [[.13843, .26225, .22697, 1], [.085, .165, .285, 1], [.10, .235, .16, 1]][f.kind]);
  add('doorPanel', [[.12, .24, .20, 1], [.075, .15, .26, 1], [.085, .21, .135, 1]][f.kind]);
  add('post', [.31399, .13563, .06301, 1]); add('deck', [.61721, .40198, .16513, 1]);
  add('deckJoint', [.54, .34, .135, 1]);
  add('brass', [.65837, .43966, .14703, 1]); add('tyre', [.14996, .13014, .0999, 1]);
  add('seam', [.905, .831, .67, 1]); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('dark', rgba(P.charcoal, .35)); add('steel', rgba(P.steel, .44)); add('pipe', rgba(P.teal, .48));
  add('curtain', rgba([P.butter, P.lilac, P.peach][f.kind], .9)); add('cream', rgba(P.cream));
  add('lamp', rgba(P.butter)); add('pot', rgba(f.kind === 1 ? P.clay : WOODS.walnut.base, .72));
  add('soil', rgba(WOODS.walnut.base, .23)); add('leaf', rgba(P.sage, .36)); add('leafLight', rgba(P.mint, .46));
  add('flower', rgba([P.peach, P.blush, P.butter][f.kind])); add('book', rgba([P.sky, P.blush, P.lilac][f.kind], .8));
  add('bin', rgba(P.sage, .61)); add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  chassis(M, f); walls(M, f); hipRoof(M, f);
  windows(M, f); canopy(M, f, row); entrance(M, f, row);
  streetDetails(M, f); utilities(M, f);
  checkBounds(row);
  // The initial comparison showed .55 shading darkening the original cream and slate surfaces.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
