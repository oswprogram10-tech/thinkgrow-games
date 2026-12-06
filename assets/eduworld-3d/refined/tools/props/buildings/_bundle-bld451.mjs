import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, NAME_RECTS, LABEL_RECTS, ROOM_RECTS } from './_bundle-bld451-art.mjs';

const soft = { seg: 1, res: 10 };
const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    min[i % 3] = Math.min(min[i % 3], positions[i]);
    max[i % 3] = Math.max(max[i % 3], positions[i]);
  }
  return { min, max };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...cross), positions = vertices.flat(), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions, normals: vertices.flatMap(() => cross.map(v => v / length)),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? rh : rw)) / 256);
  return p;
}

function tube(mat, x, y, z, radius, length, axis = 'y', seg = 8) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg, res: 10 });
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const v = [[0, ry, 0], [0, -ry, 0], [-rx, 0, 0], [0, 0, rz], [rx, 0, 0], [0, 0, -rz]];
  const positions = v.flatMap(p => [x + p[0], y + p[1], z + p[2]]);
  allParts().push({ material: mat, positions,
    normals: [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat(),
    uvs: Array(12).fill(0), indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2],
    box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.96, .885, .70, 1], [.95, .87, .69, 1]][kind - 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('plinth', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('door', [[.13843, .26225, .22697, 1], [.08, .18, .29, 1], [.16, .255, .165, 1]][kind - 1]);
  add('accent', [[.065, .23, .17, 1], [.07, .16, .28, 1], [.32, .14, .065, 1]][kind - 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('timber', [.61721, .40198, .16513, 1]);
  add('court', [.70838, .57112, .36625, 1]);
  add('steel', rgba(P.steel, .54));
  add('iron', rgba(P.charcoal, .36));
  add('pipe', rgba(P.brass, .64));
  add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72));
  add('soil', rgba(WOODS.walnut.base, .22));
  add('leaf', [.14, .31, .095, 1]);
  add('leafLight', rgba(P.sage, .62));
  add('flower', rgba([P.blush, P.butter, P.peach][kind - 1]));
  add('cloth', rgba([P.mint, P.sky, P.peach][kind - 1]));
  add('names', [1, 1, 1, 1], { texture: 0 });
  add('room', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

// The original plans are measured at their wall faces, not the larger sills,
// roof edges or canopy. In particular, all three entrance markers project
// 640 mm from their ground-floor wall, under the original post-supported slab.
export function form(row, kind) {
  const front = row.entrance.z - .64;
  if (kind === 1) return { kind, x: 0, z: front - (row.d - .915) / 2,
    w: row.w - .36, d: row.d - .915, front, groundX: 0, groundFront: front };
  if (kind === 2) return { kind, x: row.entrance.x - .3, z: front - .65 - 3.7 / 2,
    w: row.w - .8, d: row.d - 1.62, front: front - .65,
    groundX: row.entrance.x, groundZ: front - 4.4 / 2, groundFront: front };
  return { kind, x: row.entrance.x - 1.05, z: front - 1.25 - 3.8 / 2,
    w: row.w - .625, d: row.d - 2.17, front: front - 1.25,
    groundX: row.entrance.x, groundZ: front - .85, groundFront: front };
}

function slabAndParapet(M, x, z, w, d, eave) {
  box(M.roof, x, eave + .065, z, w + .30, .13, d + .30);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 + .15), eave + .14, z, .10, .28, d + .30);
    box(M.trim, x, eave + .14, z + s * (d / 2 + .15), w + .30, .28, .10);
  }
}

function gable(M, row, f) {
  const hw = (f.w + .30) / 2, hd = (f.d + .30) / 2;
  const bottom = 5.01, eave = 5.11, peak = 5.81;
  const fl = [-hw, eave, f.z + hd], fr = [hw, eave, f.z + hd];
  const bl = [-hw, eave, f.z - hd], br = [hw, eave, f.z - hd];
  const rl = [-hw, peak, f.z], rr = [hw, peak, f.z];
  face(M.roof, [fl, fr, rr, rl]);
  face(M.roof, [br, bl, rl, rr]);
  // The original gable ends are slate, including the 100 mm eave thickness.
  face(M.roof, [[-hw, bottom, f.z - hd], [-hw, bottom, f.z + hd], fl, rl, bl]);
  face(M.roof, [[hw, bottom, f.z + hd], [hw, bottom, f.z - hd], br, rr, fr]);
  face(M.roof, [[-hw, bottom, f.z - hd], [hw, bottom, f.z - hd], [hw, bottom, f.z + hd], [-hw, bottom, f.z + hd]]);
  for (const s of [-1, 1]) box(M.roof, 0, 5.06, f.z + s * hd, f.w + .30, .12, .09);
  // The hexagonal ridge cap is already present on the original.
  const cy = row.h - .05 * Math.sin(Math.PI / 3);
  transform(tube(M.roof, 0, cy, f.z, .05, f.w + .30, 'x', 6), { rotX: 30, about: [0, cy, f.z] });
}

function structure(M, row, f) {
  if (f.kind === 2) {
    box(M.plinth, f.groundX, .08, f.groundZ, 2.88, .16, 4.48);
    box(M.wall, f.groundX, .985, f.groundZ, 2.8, 1.65, 4.4);
    slabAndParapet(M, f.groundX, f.groundZ, 2.8, 4.4, 1.81);
    box(M.plinth, f.x, 1.73, f.z, f.w + .08, .16, f.d + .08);
    box(M.wall, f.x, 3.46, f.z, f.w, 3.3, f.d);
    box(M.trim, f.x, 3.4625, f.z, f.w + .09, .075, f.d + .09);
    slabAndParapet(M, f.x, f.z, f.w, f.d, 5.11);
    // Retain the original balcony slab, four 35 mm uprights and solid end rails.
    box(M.plinth, 0, 1.905, f.front + .55, 2.25, .11, .70);
    box(M.trim, 0, 2.4575, f.front + .90, 2.25, .055, .055);
    for (const x of [-1.125, -.375, .375, 1.125]) box(M.canopy, x, 2.18, f.front + .90, .035, .50, .035);
    for (const s of [-1, 1]) box(M.trim, s * 1.125, 2.205, f.front + .55, .045, .55, .70);
  } else {
    box(M.plinth, f.x, .08, f.z, f.w + .08, .16, f.d + .08);
    box(M.wall, f.x, 2.635, f.z, f.w, 4.95, f.d);
    for (const y of [1.8125, 3.4625]) box(M.trim, f.x, y, f.z, f.w + .09, .075, f.d + .09);
    if (f.kind === 1) gable(M, row, f);
    else {
      slabAndParapet(M, f.x, f.z, f.w, f.d, 5.11);
      box(M.plinth, f.groundX, .08, f.groundZ, 1.33, .16, 1.78);
      box(M.wall, f.groundX, .985, f.groundZ, 1.25, 1.65, 1.70);
      slabAndParapet(M, f.groundX, f.groundZ, 1.25, 1.70, 1.81);
      box(M.court, f.x - .70, .055, f.groundFront - .50, 1.40, .07, 1.60);
    }
  }
}

function window(M, x, y, z, angle, width, motif) {
  const h = .90, gw = width - .13, gh = .77;
  local(x, y, z, angle, () => {
    // Four actual frame members leave the aperture clear. Their original
    // 65 mm borders, 75 mm depth and 35 mm mullions are kept unchanged.
    for (const s of [-1, 1]) {
      box(M.trim, s * (width / 2 - .0325), 0, .025, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .025, gw, .065, .075);
    }
    atlas(M.room, ROOM_RECTS[motif % 4], 0, 0, .090, gw, gh);
    box(M.trim, 0, 0, .098, .035, gh, .024);
    box(M.trim, 0, -.0475, .098, gw, .035, .024);
    box(M.trim, 0, -.455, .085, width + .09, .07, .19);
  });
}

function flowerBox(M, x, y, z) {
  local(x, y, z, 0, () => {
    // The planter rests on the original sill, and its front stays inside the
    // sill's original 180 mm projection. Its brackets reach the wall below.
    for (const s of [-1, 1]) {
      box(M.iron, s * .19, -.56, .025, .025, .14, .05);
      box(M.iron, s * .19, -.5025, .09, .025, .025, .18);
    }
    box(M.accent, 0, -.36, .11, .54, .12, .13);
    box(M.soil, 0, -.297, .11, .49, .006, .095);
    for (const s of [-1, 0, 1]) {
      foliage(s ? M.leaf : M.leafLight, s * .17, -.235, .12, .077, .065, .052);
      box(M.flower, s * .17, -.165, .12, .043, .035, .035);
    }
  });
}

function windows(M, f) {
  const floors = [1.04, 2.69, 4.34];
  let motif = 0;
  for (let floor = 0; floor < 3; floor++) {
    const lower = f.kind === 2 && floor === 0;
    const x = lower ? f.groundX : f.x, z = lower ? f.groundZ : f.z;
    const w = lower ? 2.8 : f.w, d = lower ? 4.4 : f.d;
    const fw = Math.min(.66, w * 7 / 30) + .13;
    for (const side of [-1, 1]) {
      if (side === 1 && floor === 0 && f.kind !== 3) continue;
      for (const s of [-1, 1]) window(M, x + s * w / 6, floors[floor], z + side * d / 2,
        side === 1 ? 0 : 180, fw, motif++);
    }
    const count = lower || f.kind === 1 ? 3 : 2;
    for (const side of [-1, 1]) for (let i = 0; i < count; i++) {
      const wz = z + (i - (count - 1) / 2) * d / (count === 3 ? 4 : 3);
      window(M, x + side * w / 2, floors[floor], wz, side * 90, .73, motif++);
    }
  }
  if (f.kind === 3) {
    for (const side of [-1, 1]) {
      window(M, f.groundX + side * .625, 1.04, f.groundZ, side * 90, .73, motif++);
    }
    // The small rear wing window remains visible from its light court. The
    // original front window is behind the door, so it is not layered onto it.
    window(M, f.groundX, 1.04, f.groundZ - .85, 180, .5683333333333334, motif++);
  }
  const plantedFloor = f.kind === 2 ? 4.34 : 2.69;
  for (const s of [-1, 1]) {
    // On the light-court house, only the window over the open garden gets a
    // planter. The entrance roof and the offset house's balcony stay clear.
    if (f.kind === 3 && s === 1) continue;
    flowerBox(M, f.x + s * f.w / 6, plantedFloor, f.front);
  }
}

function doorway(M, row, f) {
  const x = row.entrance.x, z = row.entrance.z, wall = f.groundFront;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Narrow-house entrance must face +z');
  // The original thin posts and solid blue canopy retain their exact extents.
  box(M.canopy, x, 1.69, wall + .36, 1.42, .10, .72);
  for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, wall + .59, .065, 1.64, .065);
  // A short dark doorway joins the wall to the catalog marker. It stays under
  // the canopy and uses solid jambs rather than introducing a glass vestibule.
  const depth = z - wall;
  for (const s of [-1, 1]) {
    box(M.door, x + s * .445, .87, wall + depth / 2, .09, 1.42, depth);
    box(M.trim, x + s * .45, .87, z - .018, .08, 1.42, .06);
  }
  box(M.door, x, 1.54, wall + depth / 2, .89, .08, depth);
  box(M.trim, x, 1.54, z - .018, .82, .08, .06);
  box(M.door, x, .81, z - .03, .82, 1.30, .06);
  for (const s of [-1, 0, 1]) box(M.timber, x + s * .246, .81, z + .009, .018, 1.10, .012);
  for (const y of [.41, 1.23]) box(M.iron, x - .377, y, z + .009, .055, .024, .016);
  box(M.brass, x + .265, .8275, z + .033, .035, .13, .046);
  box(M.plinth, x, .04, wall + .36, 1.34, .08, .72);
  box(M.trim, x, .12, wall + .36, 1.08, .08, .72);
  box(M.iron, x, .166, z + .035, .66, .012, .055);

  const signZ = f.kind === 1 ? wall + .055 : wall + .20;
  const signY = f.kind === 1 ? 1.99 : 1.95;
  roundedBox(M.accent, x, signY, signZ, 1.44, .25, .04, .008, soft);
  atlas(M.names, NAME_RECTS[f.kind - 1], x, signY, signZ + .023, 1.40, .222);
  // These brackets physically join the sign to the plaster or parapet.
  for (const s of [-1, 1]) box(M.brass, x + s * .58, signY, wall + (signZ - wall) / 2,
    .028, .12, signZ - wall);

  const lx = x + (f.kind === 3 ? .53 : .72);
  box(M.iron, lx, 1.32, wall + .035, .09, .19, .07);
  box(M.iron, lx, 1.38, wall + .09, .04, .03, .15);
  roundedBox(M.lamp, lx, 1.29, wall + .151, .105, .16, .085, .01, soft);
  for (const y of [1.19, 1.39]) box(M.accent, lx, y, wall + .151, .14, .025, .12);
  const mailbox = () => {
    box(M.accent, 0, 1.30, .042, .27, .15, .084);
    atlas(M.names, LABEL_RECTS.numbers[f.kind - 1], 0, 1.30, .087, .248, .125);
    roundedBox(M.accent, 0, .86, .055, .25, .29, .11, .012, soft);
    box(M.iron, 0, .94, .117, .18, .014, .012);
    atlas(M.names, LABEL_RECTS.mail, 0, .79, .114, .19, .080);
  };
  if (f.kind === 3) local(x - .625, 0, wall - .29, -90, mailbox);
  else local(x - .78, 0, wall, 0, mailbox);
}

function planter(M, x, floor, z, scale = 1) {
  tube(M.pot, x, floor + .11 * scale, z, .12 * scale, .22 * scale);
  tube(M.trim, x, floor + .217 * scale, z, .13 * scale, .035 * scale);
  tube(M.soil, x, floor + .239 * scale, z, .103 * scale, .008);
  for (const s of [-1, 0, 1]) foliage(s ? M.leaf : M.leafLight,
    x + s * .052 * scale, floor + .35 * scale, z + (s ? .012 : -.025) * scale,
    .078 * scale, .15 * scale, .080 * scale);
  for (const s of [-1, 1]) box(M.flower, x + s * .06 * scale, floor + .495 * scale, z, .04 * scale, .035 * scale, .04 * scale);
}

function bench(M, x, floor, z, width) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * width * .35, floor + .17, z, .045, .34, .24);
    box(M.iron, x + s * width * .35, floor + .44, z - .12, .035, .39, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .35, z - .10 + i * .10, width, .045, .082);
  for (const y of [.46, .59]) box(M.wood, x, floor + y, z - .12, width, .072, .035);
}

function bin(M, x, z) {
  roundedBox(M.accent, x, .19, z, .24, .38, .24, .014, soft);
  box(M.iron, x, .39, z, .26, .035, .26);
  atlas(M.names, LABEL_RECTS.recycle, x, .24, z + .123, .215, .075);
  box(M.steel, x, .30, z + .128, .085, .025, .018);
}

function utilities(M, f) {
  const right = f.x + f.w / 2;
  const acY = f.kind === 2 ? 3.16 : 1.02;
  const acZ = f.kind === 1 ? f.front - .50 : f.front - .44;
  local(right, acY, acZ, 90, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .18, -.16, .075, .03, .03, .15);
      box(M.iron, s * .18, -.10, .014, .03, .15, .028);
    }
    roundedBox(M.trim, 0, 0, .079, .47, .30, .15, .013, soft);
    tube(M.iron, -.09, 0, .158, .105, .012, 'z', 12);
    tube(M.steel, -.09, 0, .168, .028, .012, 'z', 8);
    for (let i = -2; i <= 2; i++) box(M.steel, -.09, i * .034, .170, .165, .009, .008);
    for (let i = 0; i < 4; i++) box(M.pipe, .15, -.07 + i * .043, .159, .095, .012, .012);
    atlas(M.names, LABEL_RECTS.ac, .15, -.115, .166, .10, .035);
    box(M.trim, .267, -.24, .025, .028, .48, .05);
    box(M.trim, .245, -.13, .025, .055, .028, .05);
  });
  // All pipes stop below the existing eave: nothing is added to a roof.
  const px = f.x - f.w / 2 + .12, back = f.z - f.d / 2;
  tube(M.pipe, px, 2.59, back - .082, .024, 4.82);
  box(M.pipe, px, 4.99, back - .045, .048, .048, .09);
  box(M.pipe, px, .18, back - .10, .048, .048, .14);
  for (const y of [.32, 1.65, 3.30, 4.80]) box(M.iron, px, y, back - .043, .072, .025, .09);
  const gx = f.kind === 2 ? f.groundX + 1.16 : right - .24;
  const gz = f.kind === 2 ? f.groundZ - 2.2 : back;
  local(gx, .35, gz, 180, () => {
    box(M.iron, 0, 0, .016, .21, .26, .032);
    roundedBox(M.trim, 0, 0, .072, .19, .23, .09, .009, soft);
    tube(M.iron, 0, .025, .123, .048, .012, 'z');
    box(M.lamp, 0, .025, .133, .055, .022, .008);
    box(M.brass, .045, -.075, .124, .027, .025, .018);
    box(M.pipe, 0, -.15, .043, .028, .07, .035);
  });
}

function street(M, row, f) {
  if (f.kind === 3) {
    bench(M, f.x - .70, .09, f.front + .39, .86);
    planter(M, f.x - 1.08, .09, f.groundFront - .08, 1.03);
    planter(M, f.x + .02, .09, f.groundFront - .03, .78);
    bin(M, row.entrance.x + .63, f.groundFront + .21);
    box(M.accent, f.x - .70, .36, f.front + .04, .64, .15, .08);
    atlas(M.names, LABEL_RECTS.court, f.x - .70, .36, f.front + .083, .60, .115);
  } else {
    bench(M, row.entrance.x - .98, 0, f.groundFront + .30, .48);
    planter(M, row.entrance.x - 1.02, 0, row.d / 2 - .17, .85);
    bin(M, row.entrance.x + .98, f.groundFront + .40);
  }
}

function check(row) {
  const ps = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...ps.map(p => p.box.min[k])), max = Math.max(...ps.map(p => p.box.max[k]));
    const expected = k === 1 ? 0 : -target[k] / 2;
    if (Math.abs(min - expected) > 1e-6 || Math.abs(max - min - target[k]) > 1e-6)
      throw Error(`Narrow-house bounds axis ${k}: ${min} .. ${max}, catalog ${target[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Narrow-house point budget: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/narrow-(\d+)/)[1]);
  const f = form(row, kind), { materials, M } = palette(kind);
  structure(M, row, f); windows(M, f); doorway(M, row, f);
  utilities(M, f); street(M, row, f); check(row);
  // The first comparison showed the default .55 bake making the cream render,
  // slate roof and overlapping window members darker than their originals.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
