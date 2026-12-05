import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { original, components, planes, bounds } from './_bundle-bld433-source.mjs';
import { patioTextures } from './_bundle-bld433-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const middle = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
const size = p => p.box.max.map((v, k) => v - p.box.min[k]);
const soft = { seg: 1, res: 20 };
const tube = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });

function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(m, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing), [u, v, a, b] = rect;
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? b : a)) / 256);
  return p;
}

function wallBox(m, x, y, z, w, h, d) {
  const p = box(m, x, y, z, w, h, d), map = new Map(), positions = [], normals = [], uvs = [];
  for (let i = 0; i < p.positions.length / 3; i++) if (p.normals[i * 3 + 2] > -.5) {
    map.set(i, positions.length / 3); positions.push(...p.positions.slice(i * 3, i * 3 + 3));
    normals.push(...p.normals.slice(i * 3, i * 3 + 3)); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
  }
  p.indices = p.indices.filter(i => map.has(i)).map(i => map.get(i));
  Object.assign(p, { positions, normals, uvs });
  return p;
}

function foliage(m, x, y, z, w, h, d) {
  const points = [[0, h / 2, 0], [0, -h / 2, 0], [-w / 2, 0, 0], [0, 0, d / 2], [w / 2, 0, 0], [0, 0, -d / 2]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const [a, b, c] of [[0, 3, 2], [0, 4, 3], [0, 5, 4], [0, 2, 5], [1, 2, 3], [1, 3, 4], [1, 4, 5], [1, 5, 2]]) {
    const A = points[a], B = points[b], C = points[c], ab = B.map((q, k) => q - A[k]), ac = C.map((q, k) => q - A[k]);
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], length = Math.hypot(...n);
    for (const p of [A, B, C]) { indices.push(indices.length); positions.push(x + p[0], y + p[1], z + p[2]); normals.push(...n.map(q => q / length)); uvs.push(0, 0); }
  }
  allParts().push({ material: m, positions, normals, uvs, indices, box: { min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2] } });
}

function disk(m, x, y, z, radius, seg = 9) {
  const positions = [x, y, z], normals = [0, 1, 0], uvs = [.5, .5], indices = [];
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    positions.push(x + c * radius, y, z + s * radius); normals.push(0, 1, 0); uvs.push(.5 + c * .5, .5 + s * .5);
    indices.push(0, (i + 1) % seg + 1, i + 1);
  }
  allParts().push({ material: m, positions, normals, uvs, indices, box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Original warm pale cream solid plaster', [.94731, .87137, .70838, 1]);
  add('trim', 'Ivory arcade stone and original window frame thickness', [.98, .925, .79, 1]);
  add('stone', 'Original taupe footings and real door steps', [.57758, .521, .41254, 1]);
  add('floor', 'Original sandy open courtyard floor', [.70838, .57112, .36625, 1]);
  add('roof', 'Original smooth saturated terracotta roofs and gable ends', [.48515, .15896, .08866, 1]);
  add('glass', 'Original clean flat opaque mint panes', [.34670, .62396, .55834, 1]);
  add('door', 'Original dark saturated green inner entrance doors', [.13843, .26225, .22697, 1]);
  add('brass', 'Original warm brass fittings', [.61721, .40198, .16513, 1]);
  add('rail', 'Original warm timber gallery balusters', [.31399, .13563, .06301, 1]);
  add('leaf', 'Original saturated courtyard foliage', [.28315, .36625, .18116, 1]);
  add('leafLight', 'Fresh leaves at the tips', rgba(P.sage, .62));
  add('accent', 'Individual patio shutter and furnishing colour', [[.08, .29, .28, 1], [.40, .15, .09, 1], [.12, .24, .35, 1], [.23, .31, .095, 1]][kind - 1]);
  add('cloth', 'Individual household linen', rgba([P.mint, P.peach, P.sky, P.sage][kind - 1]));
  add('linen', 'Warm curtain hems', rgba(P.cream));
  add('iron', 'Matte dark gate, light and equipment brackets', rgba(P.charcoal, .35));
  add('steel', 'Grey outdoor equipment and vent metal', rgba(P.steel, .52));
  add('pipe', 'Warm copper rainwater pipes', rgba(P.clay, .48));
  add('lamp', 'Warm lit glass lanterns', rgba(P.butter));
  add('pot', 'Terracotta flower pots', rgba(P.clay, .69));
  add('soil', 'Potting soil and vent openings', rgba(WOODS.walnut.base, .20));
  add('flower', 'Small clear flowers', rgba(kind % 2 ? P.blush : P.butter));
  add('water', 'Original teal ceramic courtyard inset', [.19120, .53328, .50289, 1]);
  add('names', 'Shared Korean building-name atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared address plates and painted ceramic tiles', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'Shared warm oak bench and household timber', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

function copy(p, material, flat = false) {
  for (const piece of flat ? planes(p) : [p]) allParts().push({ ...piece, material });
}

export function form(row, kind) {
  const w = row.w - .40, d = row.d - .49, floors = kind === 1 ? 1 : 2;
  const wing = kind === 4 ? 1.18 : 1.40, inner = w / 2 - wing;
  return { w, d, floors, top: .15 + floors * 1.90 + (floors === 1 ? .10 : 0), front: d / 2, back: -d / 2,
    inner, courtBack: -d / 2 + wing, courtFront: d / 2 - wing, wing, open: kind === 3 };
}

function structure(M, groups) {
  const cream = groups.find(g => g.sourceMaterial === 0 && g.color[0] > .9), cs = components(cream);
  for (const p of cs) {
    const dims = size(p);
    // Windows are replaced below at their measured positions. All walls,
    // columns, arches, the front lintel and the small ceramic inset remain.
    if (p.positions.length / 3 !== 24 || dims[1] > .92 || (dims[1] < .12 && dims[0] > .70 && dims[2] > .70))
      copy(p, p === cs[0] ? M.wall : M.trim, p === cs[0]);
  }
  for (const g of groups) {
    const c = g.color;
    if (g === cream || g.sourceMaterial === 2) continue;
    if (g.sourceMaterial === 0) copy(g, c[0] > .65 ? M.floor : M.stone, true);
    else if (c[0] < .16) copy(g, M.door);
    else if (c[0] > .60) copy(g, M.brass);
    else if (c[0] > .46 && c[0] < .48) copy(g, M.roof);
    else if (c[0] > .47) for (const p of components(g)) { if (p.box.min[1] > 1) copy(p, M.roof); }
    else if (c[0] > .30) copy(g, M.rail);
  }
  return cs;
}

function window(M, pane, frames, scene) {
  const c = middle(pane), dims = size(pane), axis = dims[0] < dims[2] ? 0 : 2, across = axis === 0 ? 2 : 0;
  const w = dims[across], h = dims[1];
  const frame = frames.find(p => {
    const pc = middle(p), ps = size(p);
    return Math.abs(pc[across] - c[across]) < .001 && Math.abs(pc[1] - c[1]) < .001 && Math.abs(ps[1] - h - .13) < .001 && Math.abs(ps[across] - w - .13) < .001;
  });
  if (!frame) throw Error('Original window reveal was not found');
  const sign = Math.sign(c[axis] - middle(frame)[axis]);
  const angle = axis === 0 ? sign * 90 : sign > 0 ? 0 : 180;
  c[axis] += sign * dims[axis] / 2;
  local(...c, angle, () => {
    wallBox(M.trim, 0, 0, -.0655, w + .13, h + .13, .075);
    decal(M.glass, 0, 0, .001, w, h, '+z');
    for (const s of [-1, 1]) decal(M.linen, s * (w / 2 - .016), .010, .005, .022, h - .025, '+z');
    if (scene === 1 && w > .38) {
      decal(M.wood, 0, -h / 2 + .048, .007, w - .07, .026, '+z');
      for (let i = 0; i < 3; i++) decal(i % 2 ? M.cloth : M.accent, -.09 + i * .09, -h / 2 + .13, .010, .047, .14, '+z');
    } else if (scene === 2 && w > .38) {
      decal(M.pot, w * .20, -h / 2 + .07, .007, .08, .105, '+z');
      decal(M.leaf, w * .20, -h / 2 + .17, .010, .13, .13, '+z');
    }
    decal(M.trim, 0, 0, .016, .035, h, '+z');
    decal(M.trim, 0, -h * .061, .019, w, .035, '+z');
    wallBox(M.trim, 0, -h / 2 - .07, -.005, w + .22, .07, .19);
  });
  return { c, axis, sign, angle, w, h };
}

function flowerBox(M, win) {
  local(...win.c, win.angle, () => {
    const y = -win.h / 2 - .15, w = win.w + .12;
    wallBox(M.accent, 0, y, -.010, w, .15, .16);
    box(M.soil, 0, y + .081, -.005, w - .045, .012, .12);
    for (const s of [-1, 0, 1]) {
      foliage(M.leaf, s * w * .29, y + .14, .008, .18, .18, .17);
      box(M.flower, s * w * .29, y + .235, .008, .065, .050, .065);
    }
  });
}

function livedInFront(M, windows, f, kind) {
  // These attach to existing reveals, never to the open entrance or court.
  const front = windows.filter(w => w.axis === 2 && w.sign === 1 && Math.abs(w.c[2] - f.front - .095) < .005).sort((a, b) => a.c[0] - b.c[0] || a.c[1] - b.c[1]);
  const street = front.length ? front : windows.filter(w => w.axis === 0 && w.sign === 1 && Math.abs(w.c[0] - f.w / 2 - .095) < .005 && w.c[2] > 0).sort((a, b) => a.c[2] - b.c[2] || a.c[1] - b.c[1]);
  const upper = street.filter(w => w.c[1] > 2 && (kind !== 4 || w.c[2] < f.front - .50));
  for (const win of [...new Set([kind === 1 ? street[0] : upper[0], kind === 1 ? street.at(-1) : upper.at(-1)])].filter(Boolean)) {
    local(...win.c, win.angle, () => {
      for (const s of [-1, 1]) {
        wallBox(M.accent, s * (win.w / 2 + .13), 0, -.055, .13, win.h + .09, .035);
        decal(M.brass, s * (win.w / 2 + .13), -win.h * .29, -.034, .075, .018, '+z');
      }
    });
  }
  const flowers = street.filter(w => w.c[1] < 2).slice(kind < 3 ? -2 : -1);
  for (const win of flowers) local(...win.c, win.angle, () => {
    const y = -win.h / 2 - .17, w = win.w + .10;
    // A shallow wall-hung trough remains behind the original sill's tip.
    wallBox(M.accent, 0, y, -.005, w, .14, .13);
    for (const side of [-1, 0, 1]) {
      decal(M.leaf, side * w * .29, y + .11, .065, .17, .13, '+z');
      decal(M.flower, side * w * .29, y + .17, .069, .055, .055, '+z');
    }
  });
  const awning = street.find(w => w.c[0] > 0 && w.c[1] < 2);
  if (awning) local(...awning.c, awning.angle, () => {
    const y = awning.h / 2 + .12;
    // The fabric touches the wall; its modest slope is independent of the
    // original terracotta roofs and stays within their footprint.
    transform(box(M.accent, 0, y, -.015, awning.w + .27, .035, .21), { rotX: 12, about: [0, y, -.11] });
    for (const side of [-1, 1]) transform(box(M.cloth, side * .15, y + .021, -.015, .085, .008, .205), { rotX: 12, about: [0, y, -.11] });
  });
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    wallBox(M.iron, 0, 0, .018, .085, .22, .036);
    box(M.iron, 0, .055, .085, .035, .035, .15);
    box(M.lamp, 0, -.030, .135, .10, .17, .10);
    for (const s of [-1, 1]) box(M.iron, 0, -.030 + s * .10, .135, .15, .032, .15);
  });
}

function entrance(M, row, f, kind) {
  const x = row.entrance.x, z = row.entrance.z;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected patio entrance direction');
  const half = f.open ? .57 : .43;
  // The courtyard remains open: two actual dark gate leaves are swung inward,
  // with their hinge line exactly on the catalog entrance marker.
  for (const side of [-1, 1]) {
    box(M.iron, x + side * half, .70, z - .022, .040, 1.26, .045);
    local(x + side * half, 0, z, -side * 82, () => {
      const cx = -side * .185;
      box(M.accent, cx, .43, -.024, .37, .56, .042);
      for (const s of [-1, 1]) box(M.iron, cx + s * .175, .74, -.024, .025, 1.18, .045);
      box(M.iron, cx, 1.30, -.024, .37, .035, .045);
      for (let i = 0; i < 3; i++) box(M.iron, cx - .12 + i * .12, 1.00, -.024, .018, .57, .025);
      box(M.brass, -side * .31, .80, .004, .025, .11, .028);
    });
  }
  box(M.stone, x, .035, z - .15, half * 2 + .09, .07, .30);
  box(M.trim, x, .09, z - .21, half * 2, .04, .18);
  const signX = kind === 1 ? -(f.w / 2 + .50) / 2 : f.open ? -(f.w / 2 - .70) : 0;
  const signY = kind === 1 ? 1.88 : f.open ? 2.67 : 2.35;
  const signW = kind === 4 ? 1.63 : 1.77;
  wallBox(M.accent, signX, signY, f.front + .024, signW, .30, .048);
  atlas(M.names, [0, (kind - 1) * 64, 256, 64], signX, signY, f.front + .052, signW - .05, .26);
  const plateX = f.open ? signX : -.77;
  wallBox(M.accent, plateX, 1.50, f.front + .025, .52, .15, .05);
  atlas(M.labels, [0, (kind - 1) * 32, 256, 32], plateX, 1.50, f.front + .054, .50, .12);
  lamp(M, f.open ? signX : .76, 1.73, f.front);
  const mailX = f.open ? signX : -.77;
  roundedBox(M.accent, mailX, .83, f.front + .075, .23, .27, .15, .012, soft);
  box(M.brass, mailX, .91, f.front + .156, .17, .015, .012);
  box(M.brass, mailX, .80, f.front + .158, .045, .025, .012);
  // Retain the original recessed, framed inner door and its two real steps.
  lamp(M, .55, 1.72, f.courtBack + .10);
  box(M.brass, -.28, 1.37, f.courtBack + .163, .045, .03, .018);
}

function pot(M, x, z, scale = 1, flowers = false) {
  const y = .07, h = .23 * scale, r = .18 * scale;
  cylinder(M.pot, x, y + h / 2, z, r, h, { seg: 9, caps: false, res: 20 });
  cylinder(M.pot, x, y + h - .02, z, r * 1.10, .05 * scale, { seg: 9, caps: false, res: 20 });
  disk(M.soil, x, y + h + .008, z, r * .87);
  foliage(M.leaf, x, y + h + .19 * scale, z, .40 * scale, .42 * scale, .38 * scale);
  foliage(M.leafLight, x + .06 * scale, y + h + .29 * scale, z, .22 * scale, .24 * scale, .23 * scale);
  if (flowers) for (const side of [-1, 1]) box(M.flower, x + side * .10 * scale, y + h + .34 * scale, z + .02, .075, .065, .075);
}

function bench(M, x, z, angle, length = 1.05) {
  local(x, 0, z, angle, () => {
    for (const s of [-1, 1]) box(M.iron, s * (length / 2 - .14), .24, 0, .055, .34, .30);
    for (const s of [-1, 0, 1]) box(M.wood, 0, .425, s * .10, length, .055, .085);
    for (const s of [-1, 1]) box(M.iron, s * (length / 2 - .14), .62, -.13, .035, .40, .035);
    for (const y of [.62, .77]) box(M.wood, 0, y, -.15, length, .10, .04);
  });
}

function courtyard(M, f, kind, groups) {
  const foliageGroup = groups.find(g => g.sourceMaterial === 1 && g.color[0] > .27 && g.color[0] < .30);
  for (const [i, p] of components(foliageGroup).entries()) {
    const c = middle(p); pot(M, c[0], c[2], 1, i === 1 || i === 2);
  }
  if (kind === 2) {
    box(M.water, 0, .178, 0, .55, .015, .55);
    atlas(M.labels, [0, 128, 256, 128], 0, .187, 0, .52, .52, 'up');
  }
  if (kind !== 4) bench(M, -f.inner + .40, .30, 90, kind === 3 ? 1.22 : .95);
  else bench(M, -.42, .13, 90, .72);
  const binX = f.inner - .28, binZ = f.courtFront - .20;
  roundedBox(M.accent, binX, .25, binZ, .25, .36, .24, .02, soft);
  box(M.iron, binX, .445, binZ, .27, .035, .26);
  box(M.linen, binX, .28, binZ + .125, .11, .075, .008);
  // Small azulejo panels on the existing inner wall, clear of the doorway.
  const panelX = Math.min(f.w * .23, 1.38);
  wallBox(M.trim, panelX, .39, f.courtBack + .018, .64, .36, .036);
  atlas(M.labels, [0, 128, 256, 128], panelX, .39, f.courtBack + .041, .60, .32);
  if (kind > 1 && kind !== 4) {
    const y = 2.86, x = -f.inner - .10;
    for (const s of [-1, 1]) box(M.iron, x + s * .17, y, .22, .018, .018, 1.15);
    box(M.linen, x, y - .21, .03, .32, .42, .020);
    box(M.cloth, x, y - .17, .43, .28, .34, .020);
    for (const zz of [.03, .43]) box(M.brass, x, y + .015, zz, .045, .045, .045);
  }
}

function ac(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    wallBox(M.steel, 0, 0, .10, .49, .31, .20);
    tube(M.iron, -.10, 0, .208, .105, .015, 'z', 10);
    tube(M.steel, -.10, 0, .220, .033, .012, 'z', 8);
    for (let i = 0; i < 4; i++) box(M.linen, .135, -.09 + i * .06, .212, .12, .014, .014);
    for (const side of [-1, 1]) box(M.iron, side * .18, -.19, .08, .025, .06, .24);
    box(M.pipe, .27, -.20, .027, .025, .38, .04);
    box(M.pipe, .23, -.385, .027, .10, .025, .04);
  });
}

function utilities(M, f, kind) {
  // Everything mounts on existing walls and stays within the roof's bounds.
  ac(M, f.w * .27, f.floors === 1 ? .54 : 2.04, f.back, 180);
  for (const side of [-1, 1]) {
    const x = side * (f.w / 2 - .10), z = f.back - .055;
    tube(M.pipe, x, f.top / 2 + .015, z, .032, f.top - .07);
    for (const y of [.38, f.top - .22]) box(M.iron, x, y, z + .03, .09, .025, .07);
    box(M.pipe, x - side * .065, .10, z, .14, .055, .06);
  }
  const roofY = f.top + .26, vx = f.w * .32, vz = f.back + .30;
  box(M.steel, vx, roofY, vz, .36, .13, .32);
  box(M.iron, vx, roofY + .08, vz, .40, .035, .35);
  for (let i = 0; i < 3; i++) box(M.iron, vx - .11 + i * .11, roofY, vz - .168, .05, .065, .012);
}

function removeHiddenFaces() {
  // The viewer looks down on these buildings. Remove flat undersides while
  // retaining the original silhouettes and curved arch soffits.
  for (const p of allParts()) {
    if (p.decal) continue;
    const keep = [], positions = [], normals = [], uvs = [], map = new Map();
    for (let t = 0; t < p.indices.length; t += 3) {
      const triangle = p.indices.slice(t, t + 3);
      if (triangle.every(i => p.normals[i * 3 + 1] < -.999)) continue;
      keep.push(...triangle);
    }
    for (const i of keep) if (!map.has(i)) {
      map.set(i, positions.length / 3); positions.push(...p.positions.slice(i * 3, i * 3 + 3));
      normals.push(...p.normals.slice(i * 3, i * 3 + 3)); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
    }
    Object.assign(p, { positions, normals, uvs, indices: keep.map(i => map.get(i)) });
  }
  for (let i = allParts().length - 1; i >= 0; i--) if (!allParts()[i].positions.length) allParts().splice(i, 1);
}

export default async function make(row) {
  const kind = Number(row.short.match(/(\d+)$/)[1]), { materials, M } = palette(kind), groups = original(row.short), f = form(row, kind);
  const frames = structure(M, groups);
  const panes = components(groups.find(g => g.sourceMaterial === 2 && g.color[0] > .30));
  const windows = panes.map((pane, i) => window(M, pane, frames, i % 7 === 0 ? 1 : i % 5 === 0 ? 2 : 0));
  // Only courtyard flower boxes project out from windows. Exterior sills keep
  // the original tight footprint underneath the terracotta eaves.
  windows.filter(w => w.axis === 0 && w.sign * w.c[0] < f.w / 2 - .40 && w.w > .45 && w.c[1] > (kind === 1 ? 0 : 2)).slice(0, 2).forEach(w => flowerBox(M, w));
  livedInFront(M, windows, f, kind);
  entrance(M, row, f, kind);
  courtyard(M, f, kind, groups);
  utilities(M, f, kind);
  // Preserve the measured catalog extents to floating-point precision.
  const b = bounds(allParts().flatMap(p => p.positions)), scale = [row.w / (b.max[0] - b.min[0]), row.h / (b.max[1] - b.min[1]), row.d / (b.max[2] - b.min[2])];
  if (scale.some(s => Math.abs(s - 1) > .002)) throw Error(`Detail exceeds the original footprint: ${scale}`);
  for (const p of allParts()) {
    p.positions = p.positions.map((v, i) => (v - (i % 3 === 1 ? b.min[1] : (b.max[i % 3] + b.min[i % 3]) / 2)) * scale[i % 3]);
    p.box = bounds(p.positions);
  }
  removeHiddenFaces();
  return { materials, textures: await patioTextures(), bake: { strength: .15 } };
}
