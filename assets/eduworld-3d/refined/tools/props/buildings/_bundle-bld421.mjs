import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { textures } from './_bundle-bld421-art.mjs';

const soft = { seg: 1, res: 20 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Measured source plans. Storeys are intentionally the original stylised 1.65 m.
// Each module is [cx, cz, width, depth, floors, body material key].
function form(row, kind) {
  const back = -row.d / 2 + .2, front = row.entrance.z - .64;
  if (kind === 0) {
    const w = row.w / 2, d = row.d - 2.57, x = (w - .4) / 2, z = back + d / 2;
    return { modules: [[-x, z, w, d, 4, 'wall'], [x, z + 1.2, w, d, 4, 'wall'],
      [row.entrance.x, front - 1.35, 2.3, 2.7, 2, 'trim']], core: 2, blueRoof: true };
  }
  if (kind === 1) {
    const d = row.d - 2.67;
    return { modules: [[0, back + d / 2, row.w - .4, d, 5, 'wall'],
      [row.entrance.x, front - 1.1, 3, 2.2, 3, 'trim']], core: 1, blueRoof: true };
  }
  const w = (row.w - 1) / 2, d = row.d - 1.12, x = (w + .6) / 2, z = back + d / 2;
  return { modules: [[-x, z, w, d, 4, 'wall'], [x, z, w, d, 3, 'wall'],
    [row.entrance.x, front - d / 2, 1.1, d, 4, 'blue']], core: 2, blueRoof: false };
}

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'flat warm cream render', [[.94, .86, .68, 1], [.96, .885, .70, 1], [.95, .87, .70, 1]][kind]);
  add('trim', 'original warm cream frames and belts', [.94731, .87137, .70838, 1]);
  add('slate', 'original smooth dark slate roof', [.12214, .17789, .20156, 1]);
  add('blue', 'original blue canopy and stairwell', [.14413, .28744, .34191, 1]);
  add('glass', 'original clean flat jade glazing', [.34670, .62396, .55834, 1]);
  add('stone', 'original warm taupe foundations', [.57758, .52100, .41254, 1]);
  add('door', 'door leaf at catalog entrance', [.13843, .26225, .22697, 1]);
  add('jamb', 'solid dark entrance passage', [.13843, .26225, .22697, 1]);
  add('accent', 'student residence accent', [[.12, .31, .22, 1], [.43, .18, .10, 1], [.11, .26, .38, 1]][kind]);
  add('metal', 'dark painted hardware', rgba(P.charcoal, .44));
  add('steel', 'matte grey service fittings', rgba(P.steel, .50));
  add('pipe', 'blue grey rainwater pipes', rgba(P.teal, .48));
  add('dark', 'vent grille and potting soil', rgba(WOODS.walnut.base, .21));
  add('brass', 'original warm brass door fittings', [.61721, .40198, .16513, 1]);
  add('lamp', 'warm entry lantern', rgba(P.butter));
  add('curtain', 'cream curtains behind window bars', rgba(P.cream, .92));
  add('linen', 'student linen and books', rgba(kind === 2 ? P.lilac : P.sky, .85));
  add('pot', 'terracotta plant pots', rgba(P.clay, .68));
  add('leaf', 'fresh plant foliage', [.15, .36, .12, 1]);
  add('leafLight', 'sunlit plant foliage', [.27, .48, .17, 1]);
  add('flower', 'balcony flowers', rgba(kind === 1 ? P.blush : P.peach, .95));
  add('sign', 'shared Korean residence sign atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'shared residence labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'oak bench and planter timber', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, tw = 256, th = 256, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

// A relief has the same thickness and face normals as a box. Drop only the
// invisible back face, keeping repeated windows comfortably within the budget.
function relief(mat, x, y, z, w, h, d) {
  const p = box(mat, x, y, z, w, h, d), remove = 12;
  p.positions.splice(remove * 3, 12); p.normals.splice(remove * 3, 12); p.uvs.splice(remove * 2, 8);
  const indices = [];
  for (let i = 0; i < p.indices.length; i += 3) {
    const tri = p.indices.slice(i, i + 3);
    if (tri.some(v => v >= remove && v < remove + 4)) continue;
    indices.push(...tri.map(v => v >= remove + 4 ? v - 4 : v));
  }
  p.indices = indices;
  return p;
}

// Small crossbars keep their source dimensions. Share their eight corners with
// soft averaged edge normals, rather than spending 24 vertices per tiny bar.
function bar(mat, x, y, z, w, h, d) {
  const p = box(mat, x, y, z, w, h, d), map = new Map(), P = [], N = [], U = [], I = [];
  const remap = [];
  for (let i = 0; i < p.positions.length / 3; i++) {
    const at = p.positions.slice(i * 3, i * 3 + 3), key = at.join(',');
    if (!map.has(key)) { map.set(key, P.length / 3); P.push(...at); N.push(0, 0, 0); U.push(...p.uvs.slice(i * 2, i * 2 + 2)); }
    const to = map.get(key); remap.push(to);
    for (let k = 0; k < 3; k++) N[to * 3 + k] += p.normals[i * 3 + k];
  }
  for (let i = 0; i < N.length; i += 3) {
    const len = Math.hypot(...N.slice(i, i + 3));
    for (let k = 0; k < 3; k++) N[i + k] /= len;
  }
  I.push(...p.indices.map(i => remap[i]));
  Object.assign(p, { positions: P, normals: N, uvs: U, indices: I });
  return p;
}

// Rectangular unions eliminate source roof/belt overdraw at adjoining modules.
// Their visible staggered perimeter, inner roof strips and parapets are retained.
function unionRects(rects) {
  const accepted = [];
  for (const [x, z, w, d] of rects) {
    let remaining = [[x - w / 2, z - d / 2, x + w / 2, z + d / 2]];
    for (const cut of accepted) remaining = remaining.flatMap(r => {
      const a = Math.max(r[0], cut[0]), b = Math.max(r[1], cut[1]);
      const c = Math.min(r[2], cut[2]), e = Math.min(r[3], cut[3]);
      if (c - a < 1e-7 || e - b < 1e-7) return [r];
      return [[r[0], r[1], a, r[3]], [c, r[1], r[2], r[3]],
        [a, r[1], c, b], [a, e, c, r[3]]].filter(p => p[2] - p[0] > 1e-7 && p[3] - p[1] > 1e-7);
    });
    accepted.push(...remaining);
  }
  return accepted.map(([a, b, c, e]) => [(a + c) / 2, (b + e) / 2, c - a, e - b]);
}

function slabs(mat, rects, y, h, expand = 0) {
  for (const [x, z, w, d] of unionRects(rects.map(r => [r[0], r[1], r[2] + expand, r[3] + expand]))) {
    box(mat, x, y, z, w, h, d);
  }
}

function structure(M, f, kind) {
  slabs(M.stone, f.modules, .08, .16, .08);
  for (const [x, z, w, d, floors, mat] of f.modules) box(M[mat], x, .16 + floors * 1.65 / 2, z, w, floors * 1.65, d);
  const maximum = Math.max(...f.modules.map(m => m[4]));
  for (let level = 1; level < maximum; level++) {
    const modules = f.modules.filter(m => m[4] > level);
    slabs(M.trim, modules, .1625 + level * 1.65, .075, .09);
  }
  for (const floors of new Set(f.modules.map(m => m[4]))) {
    const modules = f.modules.filter(m => m[4] === floors), top = .16 + floors * 1.65, rails = [];
    slabs(M.slate, modules, top + .065, .13, .30);
    for (const [x, z, w, d] of modules) for (const s of [-1, 1]) {
      rails.push([x + s * (w / 2 + .15), z, .1, d + .3]);
      rails.push([x, z + s * (d / 2 + .15), w + .3, .1]);
    }
    slabs(M.wall, rails, top + .14, .28);
  }
  const [x, z, w, d, floors] = f.modules[f.core], top = .16 + floors * 1.65;
  if (f.blueRoof) box(M.blue, x, top + .13, z, w + .25, .16, d + .25);
  if (kind === 2) box(M.trim, x, top + .19, z, w + .1, .18, d + .1);
}

function window(M, x, y, z, w = .79, h = .90, angle = 0, scene = 0) {
  local(x, y, z, angle, () => {
    // Source borders: 65 mm; crossbars: 35 x 24 mm; sill: 70 x 190 mm.
    relief(M.trim, 0, 0, .025, w, h, .075);
    decal(M.glass, 0, 0, .09, w - .13, h - .13, '+z');
    for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .09), .015, .096, .035, h - .17, '+z');
    if (scene) {
      decal(M.wood, 0, -h / 2 + .13, .099, w - .21, .027, '+z');
      if (scene === 1) {
        for (let i = 0; i < 3; i++) decal(i === 1 ? M.linen : M.flower, -.12 + i * .10, -h / 2 + .23, .102, .065, .16 - i * .02, '+z');
      } else {
        decal(M.pot, .15, -h / 2 + .20, .101, .09, .11, '+z');
        decal(M.leaf, .15, -h / 2 + .33, .104, .12, .16, '+z');
      }
    }
    bar(M.trim, 0, 0, .098, .035, h - .13, .024);
    bar(M.trim, 0, -.0475, .101, w - .13, .035, .024);
    relief(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
  });
}

function moduleWindows(M, row, f, kind) {
  const blocks = f.modules.filter((_, i) => i !== f.core);
  for (let index = 0; index < blocks.length; index++) {
    const [x, z, w, d, floors] = blocks[index], count = kind === 0 ? 3 : kind === 1 ? 5 : 2;
    const ww = kind === 0 ? .76 : .79;
    for (let floor = 0; floor < floors; floor++) {
      const y = 1.04 + floor * 1.65;
      for (let i = 0; i < count; i++) {
        const xx = x - w / 2 + (i + 1) * w / (count + 1);
        window(M, xx, y, z - d / 2, ww, .9, 180, floor === 0 && i === 0 ? 1 : 0);
        const core = f.modules[f.core], hidden = floor < core[4] && xx > core[0] - core[2] / 2 && xx < core[0] + core[2] / 2;
        if (!hidden) window(M, xx, y, z + d / 2, ww, .9, 0, floor < 2 && i === 0 ? 2 : 0);
      }
      const sideCount = kind === 1 ? 2 : 3;
      for (let i = 0; i < sideCount; i++) {
        const zz = z - d / 2 + (i + 1) * d / (sideCount + 1);
        if (kind === 1 || index === 0) window(M, x - w / 2, y, zz, .73, .9, -90);
        if (kind === 1 || index === 1) window(M, x + w / 2, y, zz, .73, .9, 90, floor === 0 && i === 1 ? 1 : 0);
        if (kind === 0 && index === 0 && i === 0) window(M, x + w / 2, y, zz, .73, .9, 90);
        if (kind === 0 && index === 1 && i === sideCount - 1 && floor >= 2) window(M, x - w / 2, y, zz, .73, .9, -90);
      }
    }
  }
  const [x, z, w, d, floors] = f.modules[f.core], front = z + d / 2;
  if (kind === 0) for (const s of [-1, 1]) window(M, x + s * .805, .955, front + .015, .81, 1.15, 0, s < 0 ? 1 : 2);
  if (kind === 1) for (const s of [-1, 1]) window(M, x + s * 1.05, .955, front + .015, .81, 1.15, 0, s < 0 ? 1 : 2);
  if (kind === 2) for (let floor = 1; floor < floors; floor++) window(M, x, 1.015 + floor * 1.65, front + .005, .48, 1.03, 0);
}

function sign(M, kind, x, y, z, w, h) {
  roundedBox(M.accent, x, y, z + .032, w + .07, h + .055, .064, .009, soft);
  label(M.sign, [0, kind * 64, 512, 64], x, y, z + .071, w, h, 512, 256);
}

function entry(M, row, f, kind) {
  const [x, z, , d] = f.modules[f.core], front = z + d / 2, marker = row.entrance.z, depth = marker - front;
  assertEntrance(row, x, front);
  // Source solid blue canopy, at its full original 1.42 x .72 m and height.
  box(M.blue, x, 1.69, front + .36, 1.42, .10, .72);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .53, .82, front + .59, .065, 1.64, .065);
    box(M.brass, x + s * .53, .045, front + .59, .10, .09, .10);
    // Bring the leaf to the marker with short solid, door-coloured side jambs.
    box(M.jamb, x + s * .45, .87, front + depth / 2, .08, 1.42, depth);
    box(M.trim, x + s * .45, .87, marker - .025, .08, 1.42, .08);
  }
  box(M.jamb, x, 1.55, front + depth / 2, .82, .06, depth);
  box(M.trim, x, 1.54, marker - .025, .82, .08, .08);
  box(M.door, x, .81, marker - .03, .82, 1.30, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, marker + .009, .018, 1.10, .012);
  box(M.brass, x + .24, .82, marker + .037, .025, .19, .024);
  for (const y of [.74, .90]) box(M.brass, x + .24, y, marker + .02, .025, .022, .04);
  box(M.stone, x, .04, marker - .17, 1.34, .08, .50);
  box(M.trim, x, .12, marker - .07, 1.10, .08, .28);
  box(M.metal, x, .164, marker - .05, .67, .008, .16);
  const lx = x + .66;
  box(M.metal, lx, 1.43, front + .045, .12, .19, .09);
  box(M.lamp, lx, 1.43, front + .098, .08, .12, .016);
  box(M.metal, lx, 1.54, front + .067, .17, .03, .13);
  box(M.accent, x - .66, 1.53, front + .028, .33, .15, .056);
  label(M.labels, [0, kind * 28, 256, 28], x - .66, 1.53, front + .061, .31, .11);
  box(M.steel, x + .61, .93, front + .029, .11, .23, .058);
  cylinder(M.brass, x + .61, .90, front + .069, .022, .018, { axis: 'z', seg: 8, res: 20 });
  label(M.labels, [0, 192, 256, 24], x, 1.34, marker + .005, .52, .065);
}

function assertEntrance(row, x, front) {
  if (Math.abs(x - row.entrance.x) > 1e-7 || Math.abs(front + .64 - row.entrance.z) > 1e-7 || row.entrance.nx !== 0 || row.entrance.nz !== 1) {
    throw Error(`Unexpected student residence entrance: ${row.short}`);
  }
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * scale, z, .17 * scale, .24 * scale, { seg: 8, res: 20 });
  cylinder(M.pot, x, floor + .24 * scale, z, .185 * scale, .035 * scale, { seg: 8, res: 20 });
  cylinder(M.dark, x, floor + .261 * scale, z, .155 * scale, .007, { seg: 8, res: 20 });
  box(M.wood, x, floor + .38 * scale, z, .025, .27 * scale, .025);
  for (let i = 0; i < 2; i++) roundedBox(i ? M.leafLight : M.leaf, x + (i ? .07 : -.05) * scale,
    floor + (.45 + i * .12) * scale, z, .28 * scale, .27 * scale, .24 * scale, .065 * scale, soft);
}

function bench(M, x, z, width = 1.10, angle = 0, floor = 0) {
  local(x, floor, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * width * .34, .18, 0, .05, .36, .28);
      box(M.metal, s * width * .34, .47, -.11, .035, .37, .035);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .385, -.10 + i * .095, width, .05, .075, { uv: .7 });
    for (const y of [.50, .61]) box(M.wood, 0, y, -.12, width, .075, .035, { uv: .7 });
  });
}

function rack(M, x, z) {
  for (const dx of [-.26, .26]) {
    for (const dz of [-.11, .11]) box(M.metal, x + dx, .26, z + dz, .032, .52, .032);
    box(M.metal, x + dx, .53, z, .032, .035, .25);
    box(M.steel, x + dx, .017, z, .09, .034, .33);
  }
}

function beam(mat, a, b, width, depth = width) {
  const len = Math.hypot(...b.map((v, k) => v - a[k])), dir = b.map((v, k) => (v - a[k]) / len);
  const p = bar(mat, 0, 0, 0, width, len, depth);
  transform(p, { rotZ: -Math.asin(dir[0]) * 180 / Math.PI });
  transform(p, { rotX: Math.atan2(dir[2], dir[1]) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function wheel(M, x, y, z) {
  // An actual open-centred tyre, not a solid cylinder. Twelve arcs put the
  // bottom exactly on y=0 while keeping both wheels to just 130 vertices.
  const n = 12, tube = 4, r = .205, t = .025, positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= tube; j++) {
    const a = i / n * Math.PI * 2, b = j / tube * Math.PI * 2, rho = r + t * Math.cos(b);
    positions.push(x + Math.cos(a) * rho, y + Math.sin(a) * rho, z + Math.sin(b) * t);
    normals.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b));
    uvs.push(i / n, j / tube);
    if (i < n && j < tube) {
      const k = i * (tube + 1) + j;
      indices.push(k, k + tube + 1, k + tube + 2, k, k + tube + 2, k + 1);
    }
  }
  allParts().push({ material: M.metal, positions, normals, uvs, indices,
    box: { min: [x - r - t, y - r - t, z - t], max: [x + r + t, y + r + t, z + t] } });
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3, dx = Math.cos(a) * .19, dy = Math.sin(a) * .19;
    beam(M.steel, [x - dx, y - dy, z], [x + dx, y + dy, z], .009);
  }
  bar(M.steel, x, y, z, .04, .04, .09);
}

function bicycle(M, x, z) {
  local(x, 0, z, 0, () => {
    wheel(M, -.34, .23, 0); wheel(M, .34, .23, 0);
    const rear = [-.34, .23, 0], crank = [-.02, .25, 0], seat = [-.13, .53, 0], head = [.20, .52, 0];
    for (const [a, b] of [[rear, crank], [crank, seat], [seat, rear], [seat, head], [head, crank], [head, [.34, .23, 0]]]) beam(M.accent, a, b, .026);
    beam(M.steel, seat, [-.14, .59, 0], .022);
    bar(M.metal, -.14, .61, 0, .20, .038, .10);
    beam(M.steel, head, [.22, .65, 0], .022);
    bar(M.steel, .22, .65, 0, .035, .025, .24);
    for (const s of [-1, 1]) bar(M.metal, .22, .65, s * .105, .07, .033, .045);
    cylinder(M.brass, -.02, .25, .026, .055, .025, { axis: 'z', seg: 8, res: 20 });
    beam(M.steel, [-.02, .25, .043], [.08, .20, .043], .017);
    bar(M.metal, .08, .20, .061, .07, .022, .055);
  });
}

function sharedBooks(M, x, y, wall) {
  // Wall-mounted open book-swap cabinet; all five boards are separate solid
  // pieces and the books stand on its bottom shelf.
  const w = .45, h = .46, d = .19;
  box(M.wood, x, y, wall + .012, w, h, .024);
  for (const s of [-1, 1]) {
    box(M.wood, x + s * (w / 2 - .018), y, wall + d / 2, .036, h - .036, d - .024);
    box(M.wood, x, y + s * (h / 2 - .018), wall + d / 2, w, .036, d);
  }
  for (let i = 0; i < 5; i++) bar(i % 2 ? M.linen : M.accent, x - .15 + i * .065,
    y - .11 + i % 2 * .02, wall + .105, .042, .16 + i % 2 * .04, .10);
  label(M.labels, [0, 216, 128, 24], x, y + .14, wall + .028, .33, .065);
}

function awning(M, x, wall, y = 1.60) {
  local(x, 0, wall, 0, () => {
    const p = box(M.accent, 0, y, .12, .92, .035, .24);
    transform(p, { rotX: 12, about: [0, y, .12] });
    for (const s of [-1, 1]) beam(M.metal, [s * .34, y - .14, .008], [s * .34, y - .04, .20], .025);
    bar(M.accent, 0, y - .044, .24, .92, .035, .025);
  });
}

function laundry(M, f) {
  const core = f.modules[f.core], rail = core[1] + core[3] / 2 + .54;
  for (let i = 0; i < 2; i++) {
    const x = -.45 + i * .48, mat = i ? M.curtain : M.linen;
    box(mat, x, 3.94, rail + .042, .34, .30, .015);
    box(mat, x, 4.0875, rail, .34, .025, .085);
    for (const s of [-1, 1]) bar(M.wood, x + s * .11, 4.104, rail + .01, .018, .035, .06);
    decal(i ? M.linen : M.curtain, x, 3.825, rail + .052, .30, .015, '+z');
  }
}

function bins(M, x, z) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * .31;
    box(i ? M.blue : M.accent, xx, .22, z, .26, .44, .25);
    box(M.metal, xx, .46, z, .28, .04, .27);
    box(M.dark, xx, .37, z + .131, .13, .025, .012);
    label(M.labels, [i * 128, 84, 128, 28], xx, .26, z + .132, .23, .07);
  }
}

function aircon(M, x, y, z, angle = 180) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .24, -.25, .12, .035, .04, .24);
      box(M.metal, s * .24, -.12, .02, .035, .25, .04);
    }
    roundedBox(M.trim, 0, 0, .13, .72, .42, .22, .014, soft);
    cylinder(M.dark, -.13, 0, .249, .145, .018, { axis: 'z', seg: 10, res: 20 });
    for (let i = -2; i <= 2; i++) relief(M.steel, -.13, i * .045, .264, .245, .012, .012);
    for (let i = 0; i < 4; i++) relief(M.pipe, .23, -.105 + i * .068, .249, .12, .018, .014);
    box(M.pipe, .38, -.22, .03, .035, .53, .06);
  });
}

function pipe(M, x, back, height) {
  // Back-wall pipe including wall clips and gutter connection, inside roof margin.
  cylinder(M.pipe, x, (.15 + height) / 2, back - .065, .031, height - .15, { seg: 8, res: 20 });
  box(M.pipe, x, height - .025, back - .035, .062, .062, .12);
  box(M.pipe, x, .15, back - .09, .062, .062, .13);
  for (const y of [.39, height / 2, height - .16]) box(M.steel, x, y, back - .03, .078, .032, .10);
}

function roofUtilities(M, x, z, top) {
  // Both are seated on the original roof and below its 28 cm parapet skyline.
  box(M.steel, x, top + .18, z, .76, .10, .45);
  box(M.trim, x, top + .242, z, .80, .024, .49);
  for (let i = 0; i < 3; i++) relief(M.slate, x, top + .152 + i * .026, z + .229, .60, .013, .008);
  box(M.steel, x - 1.0, top + .158, z, .56, .055, .42);
  box(M.trim, x - 1.0, top + .194, z, .59, .018, .45);
}

function notices(M, kind, x, y, z, width = .59) {
  box(M.accent, x, y, z + .028, width, .40, .056);
  label(M.labels, [0, 112, 256, 80], x, y, z + .061, width - .05, .35);
  box(M.steel, x, y + .23, z + .073, width + .07, .04, .16);
}

function balcony(M, f) {
  const [x, z, , d] = f.modules[f.core], front = z + d / 2;
  for (const s of [-1, 1]) box(M.trim, x + s * 1.65, 2.635, front + .45, .08, 4.95, .08);
  for (let floor = 0; floor < 3; floor++) {
    const y = .16 + floor * 1.65, rail = front + .54;
    box(M.stone, x, y + .055, front + .25, 3.3, .11, .58);
    box(M.trim, x, y + .6075, rail, 3.3, .055, .055);
    for (let i = 0; i < 6; i++) box(M.blue, x - 1.65 + i * .66, y + .33, rail, .035, .50, .035);
    for (const s of [-1, 1]) box(M.trim, x + s * 1.65, y + .355, front + .25, .045, .55, .58);
  }
}

function first(M, row, f) {
  const core = f.modules[f.core], front = core[1] + core[3] / 2;
  sign(M, 0, core[0], 2.71, front, 2.04, .47);
  notices(M, 0, .80, 2.05, front);
  sharedBooks(M, -.78, 2.10, front);
  awning(M, -2.50, f.modules[0][1] + 2.1);
  bench(M, -2.37, 1.60);
  plant(M, -3.08, 1.59, .78);
  bins(M, 2.12, 2.56);
  rack(M, 1.42, 3.05);
  bicycle(M, 1.55, 3.05);
  pipe(M, -3.18, f.modules[0][1] - 2.1, 6.76);
  pipe(M, 3.18, f.modules[1][1] - 2.1, 6.76);
  aircon(M, 1.62, 1.98, f.modules[1][1] - 2.1);
  roofUtilities(M, -1.55, -1.80, 6.76);
}

function second(M, row, f) {
  const core = f.modules[f.core], front = core[1] + core[3] / 2;
  balcony(M, f);
  sign(M, 1, core[0], 4.55, front, 2.47, .48);
  notices(M, 1, -.94, 2.57, front);
  label(M.sign, [0, 213, 512, 21], .42, 2.94, front + .012, 1.56, .10, 512, 256);
  plant(M, 1.19, front + .25, .58, 1.92);
  bench(M, -2.42, 1.02, 1.08);
  plant(M, -3.12, 1.06, .74);
  bins(M, 2.14, 1.08);
  rack(M, 2.43, 2.31);
  bicycle(M, 2.43, 2.31);
  sharedBooks(M, .96, 2.53, front);
  awning(M, 2.2333333333, f.modules[0][1] + 1.65);
  laundry(M, f);
  pipe(M, -3.14, f.modules[0][1] - 1.65, 8.41);
  pipe(M, 3.14, f.modules[0][1] - 1.65, 8.41);
  aircon(M, 2.58, 2.00, f.modules[0][1] + 1.65, 0);
  roofUtilities(M, -.25, -1.39, 8.41);
}

function third(M, row, f) {
  const core = f.modules[f.core], front = core[1] + core[3] / 2;
  sign(M, 2, -1.90, 2.03, 1.74, 2.20, .36);
  notices(M, 2, 1.91, 1.72, 1.74);
  bench(M, -2.32, 2.20, 1.16);
  plant(M, -3.17, 2.19, .75);
  bins(M, 2.22, 2.17);
  rack(M, 1.21, 2.28);
  bicycle(M, 1.29, 2.28);
  sharedBooks(M, 3.12, 1.73, 1.74);
  awning(M, -2.4333333333, f.modules[0][1] + 2.1);
  pipe(M, -3.25, f.modules[0][1] - 2.1, 6.76);
  pipe(M, 3.24, f.modules[1][1] - 2.1, 5.11);
  aircon(M, 2.50, 3.61, f.modules[1][1] + 2.1, 0);
  roofUtilities(M, 1.95, -.81, 5.11);
}

function exactBounds(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6) {
    throw Error(`${row.short}: exact bounds ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points exceeds the 10000 point budget`);
}

export default async function make(row) {
  const match = row.short.match(/student-cluster-00([123])-v1$/);
  if (!match) throw Error(`Unexpected bld421 row: ${row.short}`);
  const kind = Number(match[1]) - 1, f = form(row, kind), { materials, M } = palette(kind);
  structure(M, f, kind);
  moduleWindows(M, row, f, kind);
  entry(M, row, f, kind);
  [first, second, third][kind](M, row, f);
  exactBounds(row);
  return { materials, textures: await textures(), bake: { strength: .15 } };
}
