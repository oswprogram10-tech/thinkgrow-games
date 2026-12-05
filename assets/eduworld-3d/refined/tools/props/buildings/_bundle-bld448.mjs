import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { original, components, planes, bounds } from './_bundle-bld448-source.mjs';
import { bundleTextures, NAME_RECTS, LABEL_RECTS } from './_bundle-bld448-art.mjs';

const soft = { seg: 1, res: 10 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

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
  const vertices = [[0, ry, 0], [0, -ry, 0], [-rx, 0, 0], [0, 0, rz], [rx, 0, 0], [0, 0, -rz]];
  const positions = vertices.flatMap(v => [x + v[0], y + v[1], z + v[2]]);
  allParts().push({ material: mat, positions,
    normals: [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat(),
    uvs: Array(12).fill(0), indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2],
    box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94731, .87137, .70838, 1], [.96, .885, .70, 1], [.96, .875, .68, 1]][kind - 1]);
  add('parapet', [.86316, .77582, .60383, 1]);
  add('plinth', [.57758, .521, .41254, 1]);
  add('floor', [.70838, .57112, .36625, 1]);
  add('wood', [.61721, .40198, .16513, 1]);
  add('walnut', [.31399, .13563, .06301, 1]);
  add('sideFrame', [.57758, .31855, .18447, 1]);
  add('dark', [.14996, .13014, .0999, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('accent', [[.055, .235, .165, 1], [.045, .13, .27, 1], [.34, .095, .052, 1]][kind - 1]);
  add('cloth', rgba([P.mint, P.sky, P.peach][kind - 1]));
  add('glass', [.34670, .62396, .55834, 1]);
  add('pane', [.34670, .62396, .55834, .18], { alpha: 'blend' });
  add('water', [.19120, .53328, .50289, 1]);
  add('pot', [.48515, .15896, .08866, 1]);
  add('leaf', [.28315, .36625, .18116, 1]);
  add('leafLight', rgba(P.sage, .67));
  add('flower', rgba(kind === 2 ? P.butter : P.blush));
  add('soil', rgba(WOODS.walnut.base, .19));
  add('linen', rgba(P.cream));
  add('iron', rgba(P.charcoal, .35));
  add('steel', rgba(P.steel, .62));
  add('lamp', rgba(P.butter));
  add('names', [1, 1, 1, 1], { texture: 0 });
  add('mosaic', [1, 1, 1, 1], { texture: 1 });
  add('timber', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

// Plan measured from every original. The front entrance is recessed 110 mm
// from the footprint edge; the central court grows independently of the wings.
export function form(row, kind) {
  return { kind, halfW: row.w / 2 - .25, front: row.d / 2 - .25, back: -row.d / 2 + .25,
    eave: row.h - .28, courtW: row.w / 2 - 1.65, courtD: row.d / 2 - 1.65,
    gallery: row.w / 2 - 1.92, levels: kind === 2 ? 3 : 2,
    floorStep: kind === 2 ? 1.7 : kind === 3 ? 1.75 : 1.8 };
}

function structure(M, row, groups) {
  const colors = [M.floor, M.plinth, M.wall, M.parapet, M.sideFrame, M.accent,
    M.wood, M.brass, M.wall, M.dark, M.walnut, M.pot, M.leaf, M.glass, M.water];
  for (const [i, group] of groups.entries()) for (const component of components(group)) {
    const span = component.box.max.map((v, k) => v - component.box.min[k]);
    const parts = span[0] > 1 && span[2] > 1 && component.positions.length > 72 ? planes(component) : [component];
    for (const p of parts) allParts().push({ ...p, material: colors[i] });
  }
}

function gateLeaf(M, side) {
  // Two hinged leaves stand at the catalog doorway and open into the original
  // passage. Their curved tops follow the original entrance arch.
  const polygon = [[0, .15], [.47, .15], [.47, 1.89]];
  for (let i = 1; i <= 5; i++) {
    const x = .47 * (1 - i / 5), u = .49 - x;
    polygon.push([x, 1.4 + Math.sqrt(Math.max(0, .49 ** 2 - u ** 2))]);
  }
  const positions = [], normals = [], uvs = [], indices = [];
  function face(vertices, normal) {
    const start = positions.length / 3;
    positions.push(...vertices.flat()); normals.push(...vertices.flatMap(() => normal));
    uvs.push(...vertices.flatMap(v => [v[0], v[1]]));
    for (let i = 1; i < vertices.length - 1; i++) indices.push(start, start + i, start + i + 1);
  }
  const front = polygon.map(([x, y]) => [x, y, .025]);
  face(front, [0, 0, 1]); face(polygon.map(([x, y]) => [x, y, -.025]).reverse(), [0, 0, -1]);
  for (let i = 0; i < polygon.length; i++) {
    const j = (i + 1) % polygon.length, a = polygon[i], b = polygon[j];
    const n = [b[1] - a[1], a[0] - b[0], 0], len = Math.hypot(...n);
    face([[...a, -.025], [...b, -.025], [...b, .025], [...a, .025]], n.map(v => v / len));
  }
  const part = { material: M.accent, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  if (side > 0) {
    part.positions = part.positions.map((v, i) => i % 3 === 0 ? -v : v);
    part.normals = part.normals.map((v, i) => i % 3 === 0 ? -v : v);
    for (let i = 0; i < part.indices.length; i += 3) [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
    part.box = bounds(part.positions);
  }
  for (const a of [.10, .235, .37]) box(M.wood, -side * a, .79, .033, .013, 1.1, .014);
  for (const y of [.37, 1.13]) box(M.iron, -side * .055, y, .037, .10, .027, .018);
  box(M.brass, -side * .35, .91, .043, .035, .12, .035);
}

function entrance(M, row, f) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Riad entrance must face +z');
  const x = row.entrance.x, z = row.entrance.z;
  for (const s of [-1, 1]) {
    local(x + s * .49, 0, z, s * -67, () => gateLeaf(M, s));
    box(M.walnut, x + s * .51, .79, f.front + .07, .045, 1.28, .20);
  }
  box(M.plinth, x, .035, row.d / 2 - .105, 1.09, .07, .21);
  box(M.wall, x, .105, f.front + .045, .99, .07, .20);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .605, .78, f.front + .055, .13, 1.26, .11);
    const p = decal(M.mosaic, x + s * .605, .78, f.front + .113, .08, 1.20, '+z');
    p.uvs = [0, 4, .27, 4, .27, 0, 0, 0];
  }

  // Wall-mounted sign and warm lantern, both below the existing roof/parapet.
  const sy = 2.31;
  box(M.accent, x, sy, f.front + .07, 1.66, .32, .14);
  atlas(M.names, NAME_RECTS[f.kind - 1], x, sy, f.front + .143, 1.60, .275);
  for (const s of [-1, 1]) box(M.brass, x + s * .79, sy, f.front + .15, .025, .24, .012);
  box(M.iron, x + .91, 1.82, f.front + .025, .09, .23, .05);
  box(M.iron, x + .91, 1.90, f.front + .105, .035, .035, .17);
  roundedBox(M.lamp, x + .91, 1.77, f.front + .155, .13, .20, .10, .012, soft);
  for (const dy of [-.115, .115]) box(M.accent, x + .91, 1.77 + dy, f.front + .155, .17, .03, .14);
  box(M.accent, x - .94, 1.62, f.front + .032, .30, .17, .064);
  atlas(M.names, LABEL_RECTS.numbers[f.kind - 1], x - .94, 1.62, f.front + .067, .28, .14);
  box(M.accent, x - .94, 1.18, f.front + .045, .25, .29, .09);
  box(M.iron, x - .94, 1.255, f.front + .097, .18, .018, .014);
  atlas(M.names, LABEL_RECTS.mail, x - .94, 1.12, f.front + .094, .20, .08);
}

function window(M, x, y, z, angle, awning = true) {
  local(x, y, z, angle, () => {
    const w = .50, h = .68;
    decal(M.glass, 0, 0, .05, w, h, '+z');
    for (const s of [-1, 1]) {
      box(M.wall, s * .2825, 0, .055, .065, .81, .075);
      box(M.wall, 0, s * .3725, .055, .50, .065, .075);
      decal(M.linen, s * .207, .03, .055, .068, .57, '+z');
    }
    box(M.wood, 0, -.26, .060, .40, .026, .016);
    for (let i = 0; i < 2; i++) decal(i ? M.cloth : M.accent, -.055 + i * .075, -.20, .073, .052, .10, '+z');
    decal(M.pane, 0, 0, .079, w, h, '+z');
    box(M.wall, 0, -.41, .06, .72, .07, .19);
    box(M.accent, 0, 0, .090, .025, .68, .025);
    if (awning) {
      const ay = .50;
      transform(box(M.accent, 0, ay, .068, .78, .025, .22), { rotX: 12, about: [0, ay, -.042] });
      for (const xx of [-.27, -.09, .09, .27]) {
        const p = decal(M.cloth, xx, ay + .014, .068, .075, .214, 'up');
        transform(p, { rotX: 12, about: [0, ay, -.042] });
      }
      box(M.accent, 0, ay - .045, .178, .78, .055, .025);
      for (const s of [-1, 1]) box(M.iron, s * .30, ay - .047, .035, .025, .11, .07);
    }
  });
}

function outerWindows(M, row, f) {
  const x = (f.halfW + .93) / 2;
  for (const s of [-1, 1]) {
    window(M, s * x, 1.12, f.front, 0);
    window(M, s * x, f.kind === 2 ? 3.75 : 1.85, f.back, 180, false);
    if (f.kind === 2) window(M, s * x, 3.47, f.front, 0, false);
  }
  // Retain the original little high side windows, adding just attached sills.
  for (const s of [-1, 1]) local(s * f.halfW, row.h - .885, 0, s * 90, () => {
    box(M.sideFrame, 0, -.28, .065, .40, .045, .13);
    for (const a of [-.055, .055]) box(M.iron, a, 0, .092, .016, .34, .016);
  });
}

function planter(M, x, y, z, scale = 1) {
  tube(M.pot, x, y + .11 * scale, z, .105 * scale, .22 * scale);
  tube(M.wall, x, y + .21 * scale, z, .116 * scale, .028 * scale);
  tube(M.soil, x, y + .228 * scale, z, .093 * scale, .008);
  for (const s of [-1, 0, 1]) foliage(s ? M.leaf : M.leafLight,
    x + s * .06 * scale, y + .37 * scale, z, .085 * scale, .15 * scale, .07 * scale);
}

function bench(M, x, y, z, width = .85) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * width * .35, y + .18, z, .045, .36, .20);
    box(M.iron, x + s * width * .35, y + .46, z - .085, .035, .37, .035);
  }
  for (const a of [-.065, .065]) box(M.timber, x, y + .37, z + a, width, .045, .115);
  box(M.timber, x, y + .55, z - .085, width, .13, .035);
}

function utilities(M, row, f) {
  // A shallow condenser fits inside the original roof overhang, on brackets.
  local(f.halfW, 2.02, -.68, 90, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .23, -.2325, .10, .035, .035, .20);
      box(M.iron, s * .23, -.16, .018, .035, .18, .036);
    }
    roundedBox(M.wall, 0, 0, .105, .65, .43, .21, .016, soft);
    tube(M.iron, -.12, 0, .219, .15, .018, 'z', 12);
    tube(M.steel, -.12, 0, .233, .037, .01, 'z', 8);
    for (let j = -2; j <= 2; j++) decal(M.steel, -.12, j * .048, .242, .23, .012, '+z');
    for (let j = 0; j < 4; j++) decal(M.iron, .205, -.12 + j * .075, .224, .12, .017, '+z');
    box(M.wall, .37, -.19, .035, .034, .38, .07);
  });
  const px = f.halfW - .18, pz = f.back - .075, top = f.eave - .09;
  tube(M.plinth, px, (top + .10) / 2, pz, .026, top - .10);
  box(M.plinth, px, top, f.back - .035, .052, .052, .12);
  box(M.plinth, px, .10, f.back - .11, .052, .052, .13);
  for (const y of [.28, top - .28]) box(M.iron, px, y, f.back - .035, .075, .025, .075);
  for (let i = 0; i < 2; i++) {
    const x = -f.halfW + .34 + i * .31, z = f.back - .11;
    box(i ? M.cloth : M.accent, x, .20, z, .24, .40, .18);
    box(M.iron, x, .412, z, .26, .025, .20);
    atlas(M.names, LABEL_RECTS.recycle, x, .25, z - .103, .21, .075, '-z');
  }
  box(M.accent, -.25, 1.02, f.back - .031, 1.20, .30, .062);
  atlas(M.names, LABEL_RECTS.court, -.25, 1.02, f.back - .065, 1.15, .26, '-z');
}

function courtyard(M, row, f, groups) {
  // The original opaque turquoise panes stay flat and full, with small linen
  // edges offset in front of the backing, behind their existing thick frames.
  for (const p of components(groups[13])) {
    const min = p.box.min, max = p.box.max, cy = (min[1] + max[1]) / 2;
    if (max[2] - min[2] < .05) {
      const x = (min[0] + max[0]) / 2, z = max[2] + .003;
      for (const s of [-1, 1]) decal(M.linen, x + s * .207, cy + .02, z, .055, .61, '+z');
    }
  }
  // Only the existing basin and courtyard floor receive ceramic edging.
  const poolW = f.kind === 3 ? .90 : .65, poolD = f.kind === 3 ? 2.50 : 1;
  for (const s of [-1, 1]) {
    const p = decal(M.mosaic, s * (poolW / 2 + .052), .167, 0, .10, poolD + .20, 'up');
    p.uvs = [0, 0, 1, 0, 1, (poolD + .20) / .25, 0, (poolD + .20) / .25];
    decal(M.mosaic, 0, .167, s * (poolD / 2 + .05), poolW, .10, 'up');
  }
  // Refine the original four planted pots rather than placing anything above.
  for (const x of [-.85, .85]) for (const z of [-.85, .85]) {
    for (const s of [-1, 1]) foliage(M.leafLight, x + s * .13, .57, z, .11, .16, .10);
    box(M.flower, x + .07, .695, z + .025, .07, .035, .07);
  }
  // Small lanterns attach to existing arcade columns, below the galleries.
  const pillarZ = f.kind === 2 ? .075 : f.kind === 3 ? -.55 : -.70;
  for (const s of [-1, 1]) local(s * (f.gallery - .06), 1.42, pillarZ, -s * 90, () => {
    box(M.iron, 0, 0, .015, .09, .18, .03);
    box(M.lamp, 0, 0, .06, .075, .12, .08);
    for (const yy of [-.07, .07]) box(M.accent, 0, yy, .055, .10, .02, .11);
  });
  if (f.kind === 3) {
    bench(M, -1.35, .07, .40, .85);
    roundedBox(M.cloth, -1.35, .49, .43, .43, .08, .18, .016, soft);
    for (const s of [-1, 1]) box(M.walnut, 1.24 + s * .16, .24, .27, .04, .34, .28);
    box(M.timber, 1.24, .43, .27, .45, .05, .34);
    for (const s of [-1, 1]) tube(M.wall, 1.24 + s * .09, .49, .27, .036, .07);
  }
}

function street(M, row, f) {
  const x = -(f.halfW + .94) / 2, z = f.front + .122;
  bench(M, x, 0, z, .86);
  planter(M, 1.10, 0, f.front + .13, 1);
  for (const s of [-1, 1]) foliage(M.flower, 1.10 + s * .045, .51, f.front + .13, .035, .035, .03);
  // A quiet zellige ribbon below the sills keeps the large walls a flat cream.
  const width = f.halfW - .69;
  for (const s of [-1, 1]) {
    const cx = s * (.69 + width / 2);
    const p = decal(M.mosaic, cx, .52, f.front + .004, width, .15, '+z');
    p.uvs = [0, .5, width / .30, .5, width / .30, 0, 0, 0];
    for (const yy of [.435, .605]) box(M.wall, cx, yy, f.front + .008, width, .018, .016);
  }
}

function check(row) {
  const parts = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6)
      throw Error(`Riad exact bounds axis ${k}: ${min} .. ${max}; catalog ${target[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Riad point budget: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.slice(-3)), f = form(row, kind), groups = original(row);
  const { materials, M } = palette(kind);
  structure(M, row, groups); entrance(M, row, f); outerWindows(M, row, f);
  utilities(M, row, f); courtyard(M, row, f, groups); street(M, row, f);
  check(row);
  // The first comparison's .55 bake made overlapping plaster and roof slabs
  // much darker than the originals. Preserve their colours with a lighter bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
