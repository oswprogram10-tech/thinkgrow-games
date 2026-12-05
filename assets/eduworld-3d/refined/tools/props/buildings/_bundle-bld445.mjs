import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, NAME_RECTS, LABEL_RECTS } from './_bundle-bld445-art.mjs';

const soft = { seg: 1, res: 10 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function bounds(positions) {
  return {
    min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))),
  };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), positions = vertices.flat(), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions, normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices, box: bounds(positions) };
  allParts().push(p);
  return p;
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

function beam(mat, a, b, width, depth = width) {
  const d = b.map((v, k) => v - a[k]), center = a.map((v, k) => (v + b[k]) / 2);
  const p = box(mat, 0, 0, 0, width, Math.hypot(...d), depth);
  transform(p, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI });
  transform(p, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, move: center });
  return p;
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const vertices = [[0, ry, 0], [0, -ry, 0], [-rx, 0, 0], [0, 0, rz], [rx, 0, 0], [0, 0, -rz]];
  const positions = vertices.flatMap(v => [x + v[0], y + v[1], z + v[2]]);
  const normals = [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat();
  allParts().push({ material: mat, positions, normals, uvs: Array(12).fill(0),
    indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2], box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [.61721, .40198, .16513, 1]);
  add('roof', [.62396, .4452, .18116, 1]);
  add('timber', [.31399, .13563, .06301, 1]);
  add('frame', [.18447, .08228, .04231, 1]);
  add('bamboo', [.61721, .40198, .16513, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('plinth', [.57758, .521, .41254, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('accent', [[.055, .23, .135, 1], [.055, .135, .26, 1], [.31, .08, .045, 1]][kind - 1]);
  add('cloth', rgba([P.mint, P.sky, P.peach][kind - 1]));
  add('glass', [.31399, .13563, .06301, 1]);
  add('pane', [.31399, .13563, .06301, .16], { alpha: 'blend' });
  add('linen', rgba(P.cream));
  add('iron', rgba(P.charcoal, .35));
  add('steel', rgba(P.steel, .62));
  add('pipe', rgba(P.brass, .58));
  add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .68));
  add('soil', rgba(WOODS.walnut.base, .2));
  add('leaf', [.13, .30, .075, 1]);
  add('leafLight', rgba(P.sage, .64));
  add('flower', rgba(kind === 2 ? P.butter : P.blush));
  add('names', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

// Measured from all three original meshes. The marker is the raised doorway,
// not the front edge of the stairs. The veranda variant keeps its full deck.
export function form(row, kind) {
  const w = row.w - .5, d = 2.6, floor = row.h - 2.75;
  const front = row.entrance.z - .15, cz = front - d / 2;
  return { kind, w, d, floor, cz, front, back: cz - d / 2,
    left: -w / 2, right: w / 2, eave: floor + 1.35,
    deckFront: front + (kind === 2 ? 1 : .08), limit: row.d / 2 };
}

function structure(M, row, f) {
  const legH = f.floor + .10, legX = .4 * f.w;
  for (const x of [-legX, legX]) for (const z of [f.cz - 1.04, f.cz + 1.04]) {
    box(M.timber, x, legH / 2, z, .13, legH, .13);
    for (const y of [.12, f.floor - .23]) for (const offset of [-.018, .018]) {
      box(M.bamboo, x, y + offset, z, .14, .013, .14);
    }
  }
  for (const z of [f.cz - 1.04, f.cz + 1.04]) {
    beam(M.timber, [-legX, .10, z], [legX, f.floor - .15, z], .06, .07);
    beam(M.timber, [-legX, f.floor - .15, z + .012], [legX, .10, z + .012], .06, .07);
  }
  box(M.plinth, 0, f.floor - .08, f.cz, f.w + .15, .16, 2.75);
  box(M.bamboo, 0, f.floor - .03, f.cz, f.w + .16, .10, 2.76);
  box(M.wall, 0, f.floor + .675, f.cz, f.w, 1.35, f.d);

  // Original back battens, at their original 25 x 30 mm thickness.
  for (let x = f.left; x <= f.right - .02; x += .21) {
    box(M.bamboo, x, f.floor + .675, f.back - .015, .025, 1.35, .03);
  }
  for (const x of [f.left, f.right]) {
    box(M.frame, x, f.floor + .675, f.front + .014, .07, 1.35, .07);
    box(M.frame, x, f.floor + .675, f.back - .012, .07, 1.35, .05);
  }
  for (const h of [.03, .705, 1.38]) {
    box(M.frame, 0, f.floor + h, f.front + .025, f.w, .06, .06);
  }

  // Exact four-face hip: ridge runs left-right, at half the eave width.
  const hw = (f.w + .4) / 2, hd = 1.5, e = f.eave;
  const fl = [-hw, e, f.cz + hd], fr = [hw, e, f.cz + hd];
  const bl = [-hw, e, f.cz - hd], br = [hw, e, f.cz - hd];
  const rl = [-hw / 2, row.h, f.cz], rr = [hw / 2, row.h, f.cz];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [fr, br, rr]);
  face(M.roof, [br, bl, rl, rr]); face(M.roof, [bl, fl, rl]);
  for (const s of [-1, 1]) {
    box(M.roof, 0, e, f.cz + s * hd, f.w + .4, .12, .10);
    box(M.roof, s * hw, e, f.cz, .10, .12, 3);
  }
}

function stairway(M, row, f) {
  const n = f.kind === 3 ? 9 : 5, rise = f.floor / n;
  for (let i = 0; i < n; i++) {
    const z = f.limit - .105 - .18 * i, top = (i + 1) * rise;
    box(M.bamboo, 0, top - rise / 2, z, .75, rise, .21);
    box(M.wood, 0, top + .006, z + .01, .75, .012, .18);
  }
  const lowZ = f.limit - .105, highZ = lowZ - .18 * (n - 1) - .18;
  const lowY = .75;
  const highY = f.floor + .55;
  for (const x of [-.375, .375]) {
    beam(M.timber, [x, lowY, lowZ], [x, highY, highZ], .07);
    for (const t of [0, .5, 1]) {
      const z = lowZ + (highZ - lowZ) * t, y = lowY + (highY - lowY) * t;
      const tread = Math.max(.02, Math.min(f.floor, rise + t * (f.floor - rise)));
      box(M.timber, x, (y + tread) / 2, z, .045, y - tread, .045);
    }
    beam(M.timber, [x * .80, .045, lowZ + .02], [x * .80, f.floor - .05, highZ + .13], .055, .055);
  }
}

function door(M, row, f) {
  const z = row.entrance.z, x = row.entrance.x, h = 1.0125, y = f.floor + h / 2;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Bahay doorway must face +z');
  // Attached, deep jambs join the original 150 mm projection to the wall.
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .40, f.floor + .56625, f.front + .07, .08, 1.1325, .16);
    box(M.timber, x + s * .357, y, f.front + .095, .026, h, .11);
  }
  box(M.trim, x, f.floor + 1.0925, f.front + .07, .72, .08, .16);
  box(M.timber, x, y, z - .03, .72, h, .06);
  for (const s of [-1, 0, 1]) box(M.bamboo, x + s * .216, y, z + .009, .018, .8125, .012);
  box(M.brass, x + .24, y + .02, z + .026, .035, .10, .05);
  for (const yy of [y - .29, y + .29]) box(M.iron, x - .34, yy, z + .009, .06, .025, .014);
  box(M.wood, x, f.floor + .023, z - .025, .75, .03, .12);

  const signY = f.floor + 1.15;
  for (const sx of [-.61, .61]) box(M.timber, sx, signY, f.front + .073, .045, .12, .17);
  roundedBox(M.accent, x, signY, f.front + .167, 1.55, .26, .046, .008, soft);
  atlas(M.names, NAME_RECTS[f.kind - 1], x, signY, f.front + .193, 1.51, .238);
  for (const sx of [-.728, .728]) tube(M.brass, sx, signY, f.front + .195, .012, .012, 'z', 6);
  const lampX = .59;
  box(M.iron, lampX, f.floor + .94, f.front + .035, .065, .18, .07);
  box(M.iron, lampX, f.floor + .98, f.front + .095, .035, .025, .13);
  roundedBox(M.lamp, lampX, f.floor + .90, f.front + .145, .085, .13, .075, .009, soft);
  for (const s of [-1, 1]) box(M.accent, lampX, f.floor + .90 + s * .077, f.front + .145, .12, .025, .10);
  box(M.accent, -.59, f.floor + .91, f.front + .04, .23, .12, .08);
  atlas(M.labels, LABEL_RECTS.numbers[f.kind - 1], -.59, f.floor + .91, f.front + .083, .215, .105);
  roundedBox(M.accent, -.59, f.floor + .55, f.front + .055, .20, .22, .11, .012, soft);
  box(M.iron, -.59, f.floor + .60, f.front + .114, .14, .014, .012);
  atlas(M.labels, LABEL_RECTS.mail, -.59, f.floor + .50, f.front + .114, .16, .073);
}

function window(M, f, x, z, angle, side = false) {
  const w = side ? .57 : .42, h = side ? .48 : .40, cy = f.floor + (side ? .69 : .58);
  local(x, cy, z, angle, () => {
    box(M.glass, 0, 0, .04, w, h, .06);
    // Warm flat capiz infills keep the original walnut colour. Curtains and
    // household objects are individually offset behind the bamboo grille.
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 + .0125), 0, .06, .025, h + .05, .06);
      box(M.trim, 0, s * (h / 2 + .0125), .06, w, .025, .06);
      decal(M.linen, s * (w / 2 - .025), .005, .073, .035, h - .025, '+z');
    }
    box(M.wood, 0, -h / 2 + .07, .076, w - .07, .025, .012);
    for (let j = 0; j < 2; j++) box(j ? M.cloth : M.accent, -.08 + j * .075, -h / 2 + .13, .078, .04, .10, .015);
    // A single clean amber protective pane in front of the objects, with a
    // 3.5 mm separation from their fronts and no coplanar frame or decal.
    decal(M.pane, 0, 0, .089, w, h, '+z');
    const count = side ? 5 : 4;
    for (let j = 0; j < count; j++) box(M.bamboo, -.15 + j * (side ? .075 : .10), -.005, .095, .025, h - .05, .03);
    box(M.accent, 0, -h / 2 - .055, .075, w + .13, .06, .17);
    // Small wall-attached striped fabric sunshade, below the original eaves.
    const ay = h / 2 + .12;
    transform(box(M.accent, 0, ay, .065, w + .15, .024, .20), { rotX: 12, about: [0, ay, -.035] });
    for (const s of [-1, 0, 1]) transform(box(M.cloth, s * .13, ay + .014, .065, .055, .008, .197),
      { rotX: 12, about: [0, ay, -.035] });
    box(M.accent, 0, ay - .045, .161, w + .15, .05, .025);
    for (const s of [-1, 1]) box(M.iron, s * w * .42, ay - .035, .025, .025, .10, .07);
    if (side) {
      for (const s of [-1, 1]) box(M.iron, s * .20, -h / 2 - .13, .04, .025, .17, .08);
      box(M.accent, 0, -h / 2 - .13, .11, w + .08, .11, .16);
      atlas(M.names, [0, 196, 256, 56], 0, -h / 2 - .13, .194, w + .045, .075);
      box(M.soil, 0, -h / 2 - .071, .11, w + .03, .008, .12);
      for (const s of [-1, 0, 1]) {
        foliage(s ? M.leaf : M.leafLight, s * .18, -h / 2 - .025, .12, .10, .075, .065);
        box(M.flower, s * .18, -h / 2 + .055, .12, .043, .035, .04);
      }
    }
  });
}

function planter(M, x, y, z, scale = 1) {
  tube(M.pot, x, y + .10 * scale, z, .11 * scale, .20 * scale);
  tube(M.trim, x, y + .194 * scale, z, .12 * scale, .035 * scale);
  tube(M.soil, x, y + .215 * scale, z, .095 * scale, .01);
  for (const s of [-1, 0, 1]) {
    foliage(s ? M.leaf : M.leafLight, x + s * .065 * scale, y + .34 * scale,
      z + (s === 0 ? -.025 : .015) * scale, .10 * scale, .15 * scale, .08 * scale);
  }
  for (const s of [-1, 1]) box(M.flower, x + s * .055 * scale, y + .47 * scale, z, .045 * scale, .035 * scale, .04 * scale);
}

function bench(M, x, y, z, width = .8) {
  for (const s of [-1, 1]) {
    box(M.timber, x + s * width * .35, y + .17, z, .055, .34, .27);
    box(M.timber, x + s * width * .35, y + .46, z - .115, .04, .38, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, y + .355, z - .095 + i * .095, width, .045, .08);
  for (const yy of [.47, .59]) box(M.wood, x, y + yy, z - .125, width, .075, .04);
}

function veranda(M, f) {
  if (f.kind !== 2) return;
  box(M.bamboo, 0, f.floor - .065, f.front + .5, f.w + .20, .13, 1);
  for (let i = 0; i < 9; i++) box(M.wood, 0, f.floor + .006, f.front + .06 + i * .105, f.w + .18, .012, .095);
  const edge = f.deckFront - .035, hw = f.w / 2;
  for (const s of [-1, 1]) {
    box(M.timber, s * hw, f.floor + .625, edge - .025, .09, 1.25, .09);
    const left = s < 0 ? -hw : .43, right = s < 0 ? -.43 : hw;
    box(M.timber, (left + right) / 2, f.floor + .62, edge, right - left, .04, .04);
    for (let x = left; x <= right + .001; x += .255) box(M.timber, x, f.floor + .30, edge, .035, .60, .035);
    box(M.timber, s * .43, f.floor + .32, edge, .045, .64, .045);
    box(M.timber, s * hw, f.floor + .62, f.front + .48, .04, .04, .88);
    for (let j = 0; j < 3; j++) box(M.timber, s * hw, f.floor + .3, f.front + .18 + j * .26, .035, .60, .035);
  }
  bench(M, -1.02, f.floor + .012, f.front + .51, .72);
  roundedBox(M.cloth, -.98, f.floor + .43, f.front + .52, .27, .08, .23, .025, soft);
  for (const x of [.79, 1.04]) box(M.timber, x, f.floor + .177, f.front + .60, .035, .33, .24);
  roundedBox(M.wood, .915, f.floor + .36, f.front + .60, .38, .036, .32, .012, soft);
  for (const x of [.83, 1.0]) {
    tube(M.trim, x, f.floor + .412, f.front + .60, .033, .066);
    tube(M.timber, x, f.floor + .448, f.front + .60, .026, .004);
  }
  planter(M, 1.51, f.floor + .012, f.front + .54, .86);
}

function utilities(M, f) {
  // A small condenser on the left wall, with real wall brackets and fins.
  local(f.left, f.floor + .94, f.cz + .48, -90, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .20, -.20, .075, .035, .035, .15);
      box(M.iron, s * .20, -.135, .018, .035, .16, .036);
    }
    roundedBox(M.trim, 0, 0, .075, .53, .34, .15, .014, soft);
    tube(M.iron, -.10, 0, .159, .118, .018, 'z', 12);
    tube(M.steel, -.10, 0, .173, .036, .01, 'z');
    for (let i = -2; i <= 2; i++) box(M.steel, -.10, i * .038, .179, .19, .011, .012);
    for (let i = 0; i < 4; i++) box(M.pipe, .17, -.10 + i * .059, .156, .10, .014, .014);
    atlas(M.labels, LABEL_RECTS.ac, .16, -.12, .165, .16, .06);
    box(M.trim, .32, -.21, .022, .035, .40, .044);
  });
  // Eave-fed wall drain, never a new rooftop object.
  const px = f.right - .12, pz = f.back - .07;
  tube(M.pipe, px, (f.eave + .12) / 2, pz, .026, f.eave - .12);
  box(M.pipe, px, f.eave - .035, f.back - .135, .052, .052, .18);
  for (const y of [.29, f.floor + .25, f.eave - .25]) box(M.iron, px, y, f.back - .035, .075, .025, .075);
  box(M.pipe, px, .12, f.back - .11, .052, .052, .13);
  // A small learning plaque bridges, and touches, the original rear battens.
  box(M.accent, -.31, f.floor + .72, f.back - .045, .95, .25, .05);
  atlas(M.labels, LABEL_RECTS.bamboo, -.31, f.floor + .72, f.back - .073, .88, .20, '-z');
}

function street(M, f) {
  if (f.kind !== 2) bench(M, -.99, 0, f.front + .66, .78);
  const pz = f.kind === 2 ? f.deckFront + .30 : f.front + .62;
  planter(M, 1.02, 0, pz, f.kind === 3 ? 1.15 : 1);
  planter(M, f.kind === 1 ? -1.46 : -1.38, 0, f.limit - (f.kind === 1 ? .20 : .38), .72);
  if (f.kind === 1) {
    const x = -.99, z = f.limit - .14;
    box(M.wood, x, .025, z, .29, .05, .18);
    for (const s of [-1, 1]) {
      box(M.bamboo, x + s * .14, .10, z, .025, .16, .18);
      box(M.bamboo, x, .10, z + s * .085, .255, .16, .025);
    }
    box(M.soil, x, .13, z, .245, .04, .135);
    for (const s of [-1, 0, 1]) foliage(M.leafLight, x + s * .075, .205, z, .045, .075, .045);
  }
  if (f.kind === 3) {
    for (let i = 0; i < 2; i++) {
      const x = f.left + .40 + i * .30, z = f.front - .18;
      tube(M.bamboo, x, .12, z, .115, .24);
      tube(M.trim, x, .24, z, .125, .025);
      tube(M.soil, x, .255, z, .095, .005);
      for (const y of [.055, .15]) tube(M.timber, x, y, z, .118, .014);
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .24 - i * .32, z = f.back - .10;
    roundedBox(i ? M.cloth : M.accent, x, .19, z, .24, .38, .18, .012, soft);
    box(M.iron, x, .392, z, .26, .025, .20);
    atlas(M.labels, i ? LABEL_RECTS.recycling : LABEL_RECTS.waste, x, .24, z - .104, .21, .085, '-z');
  }
}

function check(row) {
  const parts = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6)
      throw Error(`Bahay exact bounds axis ${k}: ${min} .. ${max}; catalog ${target[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Bahay point budget: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.slice(-3)), f = form(row, kind), { materials, M } = palette(kind);
  structure(M, row, f); stairway(M, row, f); door(M, row, f);
  for (const x of [-.28 * f.w, .28 * f.w]) window(M, f, x, f.front, 0);
  for (const s of [-1, 1]) window(M, f, s * f.w / 2, f.cz - .18, s * 90, true);
  veranda(M, f); utilities(M, f); street(M, f);
  check(row);
  // First comparison: the default .55 bake dulled the original honey roof,
  // especially where the hip faces' bounding boxes overlap at the ridge.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
