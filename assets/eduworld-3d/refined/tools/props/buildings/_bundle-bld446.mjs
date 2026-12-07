import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, NAMES, LABELS } from './_bundle-bld446-art.mjs';

const soft = { seg: 1, res: 10 };
const rgba = (color, scale = 1) => [...color.map(v => v / 255 * scale), 1];

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  positions.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
  return { min, max };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), positions = vertices.flat(), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions, normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices, box: bounds(positions) };
  allParts().push(p); return p;
}

function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? rh : rw)) / 256);
  return p;
}

function tube(material, x, y, z, radius, length, axis = 'y', seg = 8) {
  return cylinder(material, x, y, z, radius, length, { axis, seg, res: 10 });
}

function foliage(material, x, y, z, rx, ry, rz) {
  const vertices = [[0, ry, 0], [0, -ry, 0], [-rx, 0, 0], [0, 0, rz], [rx, 0, 0], [0, 0, -rz]];
  const positions = vertices.flatMap(v => [x + v[0], y + v[1], z + v[2]]);
  allParts().push({ material, positions, normals: [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat(),
    uvs: Array(12).fill(0), indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2], box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.96, .885, .70, 1], [.945, .87, .705, 1]][kind - 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('hall', [.94731, .87137, .70838, 1]);
  add('slate', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('accent', [[.14413, .28744, .34191, 1], [.135, .235, .36, 1], [.16, .32, .255, 1]][kind - 1]);
  add('cloth', rgba([P.sky, P.lilac, P.mint][kind - 1]));
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', [.13843, .26225, .22697, 1]);
  add('timber', [.61721, .40198, .16513, 1]);
  add('plinth', [.57758, .521, .41254, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('iron', rgba(P.charcoal, .38));
  add('steel', rgba(P.steel, .55));
  add('curtain', rgba(P.cream));
  add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .73));
  add('soil', rgba(WOODS.walnut.base, .22));
  add('leaf', [.115, .29, .095, 1]);
  add('leafLight', rgba(P.sage, .72));
  add('flower', rgba(kind === 2 ? P.butter : P.blush));
  add('names', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

// All original floor heights and projections are shared across the bundle.
// The catalog bounds include roof edges and the existing 720 mm porch canopy.
export function form(row, kind) {
  const x = kind === 2 ? -.4 : 0, front = row.entrance.z - (kind === 1 ? 1.64 : kind === 2 ? .64 : .84);
  const top = row.h - .28, floor = .16, storey = (top - floor) / 5;
  return { kind, x, w: row.w - (kind === 2 ? 1.2 : .4), d: 4.4, front, back: front - 4.4,
    cz: front - 2.2, left: x - 3.1, right: x + 3.1, floor, top, storey,
    entryX: row.entrance.x, entryZ: row.entrance.z, doorWall: row.entrance.z - .64,
    limit: row.d / 2, coreX: kind === 2 ? row.entrance.x : 0,
    coreFront: kind === 1 ? front + .2 : kind === 2 ? front : front + .2 };
}

function flatRoof(M, x, y, z, w, d) {
  box(M.slate, x, y + .065, z, w + .30, .13, d + .30);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (w / 2 + .15), y + .14, z, .10, .28, d + .30);
    box(M.wall, x, y + .14, z + s * (d / 2 + .15), w + .30, .28, .10);
  }
}

function structure(M, row, f) {
  box(M.plinth, f.x, .08, f.cz, 6.28, .16, 4.48);
  box(M.wall, f.x, (f.top + f.floor) / 2, f.cz, f.w, f.top - f.floor, f.d);
  for (let i = 1; i < 5; i++) box(M.trim, f.x, f.floor + i * f.storey + .0025, f.cz, 6.29, .075, 4.49);
  flatRoof(M, f.x, f.top, f.cz, f.w, f.d);
  if (f.kind === 1) {
    box(M.plinth, 0, .08, f.front + .25, 2.68, .16, 1.58);
    box(M.hall, 0, .985, f.front + .25, 2.6, 1.65, 1.5);
    flatRoof(M, 0, 1.81, f.front + .25, 2.6, 1.5);
    box(M.canopy, 0, 1.94, f.front + .25, 2.85, .16, 1.75);
    box(M.plinth, 0, .08, f.front - .3, 1.08, .16, 1.08);
    box(M.accent, 0, (f.top + f.floor) / 2, f.front - .3, 1, f.top - f.floor, 1);
    for (let i = 1; i < 5; i++) box(M.trim, 0, f.floor + i * f.storey + .0025, f.front - .3, 1.09, .075, 1.09);
    flatRoof(M, 0, f.top, f.front - .3, 1, 1);
    // This pale cap already exists on the original stair core.
    box(M.trim, 0, row.h - .09, f.front - .3, 1.10, .18, 1.10);
  } else if (f.kind === 2) {
    box(M.plinth, f.coreX, .08, f.front - 1.5, 1.28, .16, 3.08);
    box(M.accent, f.coreX, (f.top + f.floor) / 2, f.front - 1.5, 1.2, f.top - f.floor, 3);
    for (let i = 1; i < 5; i++) box(M.trim, f.coreX, f.floor + i * f.storey + .0025, f.front - 1.5, 1.29, .075, 3.09);
    flatRoof(M, f.coreX, f.top, f.front - 1.5, 1.2, 3);
    box(M.trim, f.coreX, row.h - .09, f.front - 1.5, 1.30, .18, 3.10);
  } else {
    box(M.plinth, 0, .08, f.cz, 2.68, .16, 4.88);
    box(M.hall, 0, (f.top + f.floor) / 2, f.cz, 2.6, f.top - f.floor, 4.8);
    for (let i = 1; i < 5; i++) box(M.trim, 0, f.floor + i * f.storey + .0025, f.cz, 2.69, .075, 4.89);
    flatRoof(M, 0, f.top, f.cz, 2.6, 4.8);
  }
}

// A true 65 mm surround, with open centre and the original 75 mm outer depth.
// Shared coplanar vertices keep repeated windows inexpensive.
function surround(material, w, h) {
  const rect = (hw, hh, z) => [[-hw, -hh, z], [hw, -hh, z], [hw, hh, z], [-hw, hh, z]];
  const outer = rect(w / 2 + .065, h / 2 + .065, .0625), inner = rect(w / 2, h / 2, .0625);
  const positions = [...outer, ...inner].flat(), indices = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; indices.push(i, j, j + 4, i, j + 4, i + 4); }
  allParts().push({ material, positions, normals: Array.from({ length: 8 }, () => [0, 0, 1]).flat(),
    uvs: Array(16).fill(0), indices, box: bounds(positions) });
  const back = rect(w / 2 + .065, h / 2 + .065, -.0125);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    if (i !== 0) face(material, [outer[i], back[i], back[j], outer[j]]);
  }
}

function mullions(material, w, h) {
  const x = .0175, z0 = .086, z1 = .11, low = -h / 2, high = h / 2;
  face(material, [[-x, low, z1], [x, low, z1], [x, high, z1], [-x, high, z1]]);
  face(material, [[-x, low, z0], [-x, low, z1], [-x, high, z1], [-x, high, z0]]);
  face(material, [[x, low, z1], [x, low, z0], [x, high, z0], [x, high, z1]]);
  const l = -w / 2, r = w / 2, b = -.065, t = -.03, back = .089, front = .113;
  face(material, [[l, b, front], [r, b, front], [r, t, front], [l, t, front]]);
  face(material, [[l, t, back], [l, t, front], [r, t, front], [r, t, back]]);
  face(material, [[l, b, front], [l, b, back], [r, b, back], [r, b, front]]);
}

function sill(material, w, h) {
  const x = w / 2 + .11, y = -h / 2 - .035, z0 = -.01, z1 = .18;
  face(material, [[-x, y, z0], [-x, y, z1], [x, y, z1], [x, y, z0]]);
  face(material, [[-x, y - .07, z1], [x, y - .07, z1], [x, y, z1], [-x, y, z1]]);
  face(material, [[-x, y - .07, z0], [-x, y - .07, z1], [-x, y, z1], [-x, y, z0]]);
  face(material, [[x, y - .07, z1], [x, y - .07, z0], [x, y, z0], [x, y, z1]]);
}

function window(M, x, y, z, angle, w = .66, h = .77, detail = 0) {
  local(x, y, z, angle, () => {
    surround(M.trim, w, h);
    decal(M.glass, 0, 0, .09, w, h, '+z');
    mullions(M.trim, w, h);
    sill(M.trim, w, h);
    if (detail % 3 !== 1) for (const s of [-1, 1]) {
      decal(M.curtain, s * (w / 2 - .04), .01, .093, .075, h - .035, '+z');
    }
    if (detail % 7 === 0 && w > .5) {
      decal(M.timber, .14, -h / 2 + .065, .095, .10, .10, '+z');
      decal(M.leaf, .14, -h / 2 + .15, .097, .135, .09, '+z');
    }
    if (w > 1) {
      decal(M.timber, -.29, -h / 2 + .17, .095, .47, .028, '+z');
      for (let i = 0; i < 3; i++) decal(i === 1 ? M.accent : M.cloth,
        -.43 + i * .13, -h / 2 + .26, .098, .075, .15 + (i % 2) * .03, '+z');
    }
  });
}

function windows(M, f) {
  for (let floor = 0; floor < 5; floor++) {
    const y = f.floor + .88 + floor * f.storey;
    for (let col = 0; col < 5; col++) {
      const x = f.x + (col - 2) * 6.2 / 6, hiddenHall = f.kind === 3 && col === 2;
      if (!hiddenHall) window(M, x, y, f.back, 180, .66, .77, floor * 5 + col);
      const hiddenFront = hiddenHall || (f.kind === 1 && col === 2);
      if (!hiddenFront) window(M, x, y, f.front, 0, .66, .77, floor * 5 + col + 2);
    }
    for (let col = 0; col < 3; col++) {
      const z = f.cz + (col - 1) * 1.1;
      window(M, f.left, y, z, -90, .60, .77, floor * 3 + col);
      if (!(f.kind === 2 && col > 0)) window(M, f.right, y, z, 90, .60, .77, floor * 3 + col + 3);
    }
    if (floor > 0) {
      const h = f.kind === 3 ? 1.04 : .9, w = f.kind === 3 ? 1.4 : .35;
      const cy = f.floor + (f.kind === 3 ? .875 : .855) + floor * f.storey;
      window(M, f.coreX, cy, f.coreFront + (f.kind === 3 ? .035 : .005), 0, w, h, floor + 1);
    }
  }
  if (f.kind === 1) for (const x of [-.91, .91]) window(M, x, .955, f.doorWall + .015, 0, .68, 1.02, 2);
  // Original hall glazing remains visible beside the deeper entrance jambs.
  if (f.kind === 3) window(M, 0, f.floor + .875, f.coreFront + .035, 0, 1.4, 1.04, 2);
}

function entry(M, row, f) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Corridor entrance must face +z');
  const x = f.entryX, z = f.entryZ, depth = z - f.doorWall, centerZ = (z + f.doorWall) / 2;
  // The catalog marker is under the original canopy, 640 mm beyond the wall.
  // Dark solid jambs connect it to the wall, with the actual leaf at the marker.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .45, .87, centerZ, .08, 1.42, depth);
    box(M.trim, x + s * .45, .87, z - .035, .065, 1.42, .07);
    box(M.trim, x + s * .53, .82, z - .05, .065, 1.64, .065);
  }
  box(M.door, x, 1.535, centerZ, .82, .09, depth);
  box(M.trim, x, 1.535, z - .035, .82, .065, .07);
  box(M.door, x, .81, z - .025, .82, 1.30, .05);
  for (const dx of [-.24, 0, .24]) box(M.timber, x + dx, .81, z + .006, .03, 1.1, .012);
  tube(M.brass, x + .25, .82, z + .028, .018, .16, 'y', 6);
  for (const y of [.76, .88]) box(M.brass, x + .25, y, z + .014, .025, .02, .04);
  box(M.plinth, x, .04, z - .19, 1.34, .08, .54);
  box(M.trim, x, .12, centerZ, .98, .08, depth + .02);
  box(M.canopy, x, 1.69, f.doorWall + .36, 1.42, .10, .72);
  const signY = 1.79;
  roundedBox(M.accent, x, signY, f.limit - .034, 1.40, .26, .044, .009, soft);
  atlas(M.names, NAMES[f.kind - 1], x, signY, f.limit - .006, 1.37, .235);
  // A lamp fixed to the underside of the original porch slab.
  roundedBox(M.lamp, x, 1.605, z - .25, .24, .04, .14, .007, soft);
  box(M.iron, x, 1.63, z - .25, .28, .02, .18);
  local(x - .53, 1.23, z - .04, 0, () => {
    box(M.accent, 0, 0, .035, .27, .15, .04);
    atlas(M.labels, LABELS.numbers[f.kind - 1], 0, 0, .060, .25, .13);
  });
  box(M.steel, x + .53, .98, z - .005, .17, .27, .07);
  atlas(M.labels, LABELS.intercom, x + .53, .98, z + .035, .155, .24);
}

function planter(M, x, z, scale = 1) {
  tube(M.pot, x, .14 * scale, z, .15 * scale, .28 * scale);
  tube(M.trim, x, .275 * scale, z, .16 * scale, .035 * scale);
  tube(M.soil, x, .296 * scale, z, .132 * scale, .012);
  for (const s of [-1, 0, 1]) foliage(s ? M.leaf : M.leafLight, x + s * .08 * scale,
    .46 * scale, z + (s === 0 ? -.03 : .025) * scale, .12 * scale, .20 * scale, .10 * scale);
  for (const s of [-1, 1]) box(M.flower, x + s * .065 * scale, .655 * scale, z, .05 * scale, .04 * scale, .05 * scale);
}

function bench(M, x, z, width = 1.05) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * width * .34, .20, z, .045, .40, .31);
    box(M.iron, x + s * width * .34, .49, z - .14, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .42, z - .11 + i * .11, width, .045, .095);
  for (const y of [.55, .67]) box(M.wood, x, y, z - .14, width, .085, .035);
}

function street(M, f) {
  const x = f.kind === 2 ? -.75 : -2.02, z = f.front + .34;
  bench(M, x, z, 1.1);
  planter(M, f.kind === 2 ? -2.22 : 2.06, f.front + .40, 1.15);
  planter(M, f.kind === 2 ? 1.60 : -2.80, f.front + .35, .73);
  // Mount on solid wall: the central lobby's side walls, the low front band
  // of the end-stair building, or the broad hall's unglazed outer piers.
  const mailAt = f.kind === 1 ? [1.3, .92, f.doorWall - .58, 90] :
    f.kind === 2 ? [1.2, .34, f.front, 0] : [-1.04, .99, f.doorWall, 0];
  local(...mailAt, () => {
    box(M.accent, 0, 0, .065, .40, .28, .13);
    for (const dx of [-.10, .10]) {
      box(M.trim, dx, 0, .137, .015, .23, .013);
      box(M.iron, dx, .06, .141, .13, .015, .02);
    }
    atlas(M.labels, LABELS.mail, 0, -.07, .146, .32, .10);
  });
  const noticeAt = f.kind === 1 ? [-1.3, 1.12, f.doorWall - .58, -90] :
    f.kind === 2 ? [.20, .34, f.front, 0] : [1.02, 1.12, f.doorWall, 0];
  local(...noticeAt, () => {
    const w = f.kind === 3 ? .40 : .52, h = f.kind === 2 ? .34 : .48;
    box(M.timber, 0, 0, .035, w, h, .07);
    atlas(M.labels, LABELS.notice, 0, 0, .075, w - .045, h - .045);
  });
  for (let i = 0; i < 2; i++) {
    const bx = f.x - 2.1 + i * .42, bz = f.back - .09;
    roundedBox(i ? M.accent : M.cloth, bx, .22, bz, .32, .44, .15, .012, soft);
    box(M.iron, bx, .458, bz, .35, .036, .18);
    atlas(M.labels, i ? LABELS.recycling : LABELS.waste, bx, .29, bz - .081, .28, .115, '-z');
  }
}

function condenser(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .21, -.245, .075, .035, .035, .15);
      box(M.iron, s * .21, -.16, .018, .035, .20, .036);
    }
    roundedBox(M.trim, 0, 0, .075, .60, .39, .15, .018, soft);
    atlas(M.labels, LABELS.fan, -.11, 0, .156, .29, .29);
    atlas(M.labels, LABELS.fins, .185, .015, .157, .13, .18);
    atlas(M.labels, LABELS.ac, .17, -.14, .161, .18, .064);
    box(M.trim, .36, -.22, .025, .04, .48, .05);
  });
}

function windowLife(M, f) {
  for (const x of [f.x - 6.2 / 3, f.x + 6.2 / 3]) {
    // Solid cloth-coloured shades fixed above two ground-floor windows.
    // These are wall awnings; the measured roof and porch canopy stay intact.
    local(x, 1.65, f.front, 0, () => {
      const start = allParts().length;
      box(M.canopy, 0, 0, .13, .92, .035, .26);
      for (const dx of [-.28, 0, .28]) decal(M.cloth, dx, .021, .13, .075, .255, 'up');
      box(M.canopy, 0, -.034, .253, .92, .07, .024);
      for (const p of allParts().slice(start)) transform(p, { rotX: 10 });
      for (const dx of [-.34, .34]) box(M.iron, dx, -.055, .04, .035, .10, .08);
    });
    // Flowers rest in a soil-filled box on real L brackets under the sill.
    const cy = f.floor + .88 + f.storey - .77 / 2 - .19;
    local(x, cy, f.front, 0, () => {
      for (const dx of [-.25, .25]) {
        box(M.iron, dx, .02, .015, .035, .24, .03);
        box(M.iron, dx, -.09, .12, .035, .03, .24);
      }
      box(M.pot, 0, 0, .13, .68, .15, .20);
      decal(M.soil, 0, .079, .13, .63, .16, 'up');
      for (const dx of [-.22, 0, .22]) {
        foliage(dx ? M.leaf : M.leafLight, dx, .11, .13, .13, .08, .08);
        decal(M.flower, dx, .19, .155, .065, .055, '+z');
      }
    });
  }
}

function utilities(M, f) {
  condenser(M, f.x + 2.72, 2.0, f.back, 180);
  condenser(M, f.x - 2.72, 5.30, f.back, 180);
  // Wall drainpipes stop below the existing parapet; nothing is added above it.
  for (const side of [-1, 1]) {
    const x = f.x + side * 2.94, z = f.back - .065;
    tube(M.steel, x, 4.18, z, .026, 8.04);
    for (const y of [.40, 3.30, 6.60, 8.15]) box(M.iron, x, y, f.back - .022, .072, .025, .09);
    box(M.steel, x, .16, f.back - .115, .052, .052, .15);
  }
  for (let i = 1; i < 5; i++) {
    const y = f.floor + i * f.storey + .45, x = f.coreX + (f.kind === 3 ? .99 : -.36);
    box(M.accent, x, y, f.coreFront + .024, .18, .19, .048);
    atlas(M.labels, LABELS.floors[i], x, y, f.coreFront + .052, .16, .17);
  }
}

function check(row) {
  const parts = allParts().filter(p => !p.decal), targets = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    const targetMin = k === 1 ? 0 : -targets[k] / 2;
    if (Math.abs(min - targetMin) > 1e-6 || Math.abs(max - min - targets[k]) > 1e-6)
      throw Error(`Corridor exact bounds axis ${k}: ${min} .. ${max}; catalog ${targets[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Corridor point budget: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/corridor-(\d+)/)[1]);
  const f = form(row, kind), { materials, M } = palette(kind);
  structure(M, row, f); windows(M, f); entry(M, row, f); street(M, f); utilities(M, f); windowLife(M, f);
  check(row);
  // The first game-light comparison showed the default .55 bake turning
  // the cream walls grey, particularly beneath the closely nested roof strips.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
