import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, NAME_RECTS, NUMBER_RECTS, FAN_RECT, MAIL_RECT, BIN_RECT } from './_bundle-bld464-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 20 };

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((v, i) => (rect[i % 2] + v * rect[2 + i % 2]) / 256);
  return p;
}

// The back face is hidden against a solid wall. Keep all visible frame faces,
// including the original 65 mm surround and 35 x 24 mm mullions.
function wallBox(mat, x, y, z, w, h, d) {
  const p = box(mat, x, y, z, w, h, d), ids = new Map(), positions = [], normals = [], uvs = [];
  for (let i = 0; i < p.positions.length / 3; i++) {
    if (p.normals[i * 3 + 2] < -.5) continue;
    ids.set(i, positions.length / 3);
    positions.push(...p.positions.slice(i * 3, i * 3 + 3));
    normals.push(...p.normals.slice(i * 3, i * 3 + 3));
    uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
  }
  const indices = [];
  for (let i = 0; i < p.indices.length; i += 3) {
    const tri = p.indices.slice(i, i + 3);
    if (tri.every(v => ids.has(v))) indices.push(...tri.map(v => ids.get(v)));
  }
  return Object.assign(p, { positions, normals, uvs, indices });
}

function tube(mat, x, y, z, radius, length, axis = 'y') {
  return cylinder(mat, x, y, z, radius, length, { axis, seg: 8, res: 20 });
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]); max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max };
}

function leaf(mat, x, y, z, w, h, d) {
  const positions = [[0, h / 2, 0], [0, -h / 2, 0], [-w / 2, 0, 0], [0, 0, d / 2], [w / 2, 0, 0], [0, 0, -d / 2]]
    .flatMap(p => [x + p[0], y + p[1], z + p[2]]);
  allParts().push({ material: mat, positions, normals: [0, 1, 0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, -1],
    uvs: Array(12).fill(0), indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2], box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Clear original pale cream rendered walls', [[.94, .86, .68, 1], [.96, .885, .7, 1], [.945, .87, .69, 1]][kind - 1]);
  add('trim', 'Original warm cream frames and thin parapets', [.94731, .87137, .70838, 1]);
  add('stone', 'Original taupe plinths and entrance steps', [.57758, .521, .41254, 1]);
  add('court', 'Original warm courtyard floor', [.70838, .57112, .36625, 1]);
  add('roof', 'Original smooth dark slate roofs', [.12214, .17789, .20156, 1]);
  add('glass', 'Original clean flat opaque jade glass', [.34670, .62396, .55834, 1]);
  add('door', 'Individual saturated entrance doors', [[.075, .23, .17, 1], [.075, .16, .27, 1], [.20, .265, .085, 1]][kind - 1]);
  add('doorPanel', 'Dark saturated raised door panels', [[.105, .285, .215, 1], [.105, .22, .33, 1], [.245, .315, .12, 1]][kind - 1]);
  add('accent', 'Individual household enamel paint', [rgba(P.teal, .56), rgba(P.navy, .61), rgba(P.sage, .53)][kind - 1]);
  add('cloth', 'Small canvas window awnings', rgba([P.mint, P.sky, P.sage][kind - 1], .88));
  add('curtain', 'Household curtains and crockery', rgba([P.cream, P.peach, P.butter][kind - 1], .94));
  add('iron', 'Dark grey brackets and bench legs', rgba(P.charcoal, .38));
  add('steel', 'Grey wall mounted AC casing', rgba(P.steel, .62));
  add('pipe', 'Cream painted wall drainpipes', rgba(P.sand, .86));
  add('brass', 'Warm brass handles and fittings', rgba(P.brass, .72));
  add('lamp', 'Warm entry lantern glass', rgba(P.butter));
  add('pot', 'Original terracotta courtyard planters', [.48515, .15896, .08866, 1]);
  add('leaf', 'Original saturated courtyard shrubs', [.28315, .36625, .18116, 1]);
  add('leafLight', 'Fresh green household foliage', rgba(P.sage, .57));
  add('flower', 'Seasonal courtyard flowers', rgba(kind === 2 ? P.butter : P.blush, .95));
  add('soil', 'Potting soil', rgba(WOODS.walnut.base, .19));
  add('book', 'Small books and household objects', rgba(P.sky, .75));
  add('art', 'Shared Korean name address and service atlas', [1, 1, 1, 1], { texture: 0 });
  add('wood', 'Shared warm oak benches and shelves', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

const rect = (x, z, w, d) => ({ x, z, w, d });
const edges = r => [r.x - r.w / 2, r.z - r.d / 2, r.x + r.w / 2, r.z + r.d / 2];
function subtract(r, other) {
  const [a, b, c, d] = edges(r), [e, f, g, h] = edges(other);
  const x0 = Math.max(a, e), z0 = Math.max(b, f), x1 = Math.min(c, g), z1 = Math.min(d, h);
  if (x1 <= x0 + 1e-7 || z1 <= z0 + 1e-7) return [r];
  return [[a, b, x0, d], [x1, b, c, d], [x0, b, x1, z0], [x0, z1, x1, d]]
    .filter(([a, b, c, d]) => c - a > 1e-7 && d - b > 1e-7)
    .map(([a, b, c, d]) => rect((a + c) / 2, (b + d) / 2, c - a, d - b));
}

// Touching solids are trimmed rather than layered: no coincident roof surfaces
// or doubled parapet tops, while every original roof division is retained.
function solids(mat, rectangles, bottom, top) {
  const occupied = [];
  for (const r of rectangles) {
    let remaining = [r];
    for (const other of occupied) remaining = remaining.flatMap(p => subtract(p, other));
    for (const p of remaining) box(mat, p.x, (bottom + top) / 2, p.z, p.w, top - bottom, p.d);
    occupied.push(r);
  }
}

export function form(row, kind) {
  const W = row.w - .4, D = row.d - .4;
  const volumes = [
    { ...rect(0, -D / 2 + .775, W, 1.55), nx: 5, nz: 1, role: 'back' },
    { ...rect(-W / 2 + .775, .775, 1.55, D - 1.55), nx: 1, nz: kind === 1 ? 2 : 3, role: 'left' },
    { ...rect(W / 2 - .775, .775, 1.55, D - 1.55), nx: 1, nz: kind === 1 ? 2 : 3, role: 'right' },
  ];
  if (kind === 2) for (const s of [-1, 1]) volumes.push({ ...rect(s * (W / 2 - 1.275), D / 2 - .775, 2.55, 1.55), nx: 2, nz: 1, role: 'front' });
  if (kind === 3) volumes.push({ ...rect(-1.32, D / 2 - .6, 3.96, 1.2), nx: 3, nz: 1, role: 'front' });
  return { kind, W, D, volumes, courtLeft: -W / 2 + 1.55, courtRight: W / 2 - 1.55,
    front: D / 2, back: -D / 2, courtBack: -D / 2 + 1.55,
    mainDoor: { x: row.entrance?.x ?? 0, z: kind === 3 ? D / 2 : -D / 2 + 1.55, angle: 0 },
    rearDoor: { x: 0, z: -D / 2, angle: 180 } };
}

function hip(M, f, h) {
  // 001's original shallow hip: ridge runs left-right, and is only over the
  // narrow rear range. The two long courtyard wings remain completely flat.
  const x = (f.W + .3) / 2, z0 = -f.D / 2 - .15, z1 = f.courtBack + .1;
  const ridgeZ = (z0 + z1) / 2, eave = 1.81, ridgeX = x / 2;
  const A = [-x, eave, z0], B = [x, eave, z0], C = [x, eave, z1], D = [-x, eave, z1];
  const L = [-ridgeX, h, ridgeZ], R = [ridgeX, h, ridgeZ];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let face of [[A, B, R, L], [D, L, R, C], [A, L, D], [B, C, R]]) {
    const normal = p => {
      const a = p[1].map((v, k) => v - p[0][k]), b = p[2].map((v, k) => v - p[0][k]);
      const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const l = Math.hypot(...n); return n.map(v => v / l);
    };
    let n = normal(face);
    if (n[1] < 0) { face = [...face].reverse(); n = normal(face); }
    const start = positions.length / 3;
    for (const p of face) { positions.push(...p); normals.push(...n); uvs.push(0, 0); }
    for (let i = 1; i < face.length - 1; i++) indices.push(start, start + i, start + i + 1);
  }
  allParts().push({ material: M.roof, positions, normals, uvs, indices, box: bounds(positions) });
  box(M.roof, 0, 1.81, z0, f.W + .3, .12, .1);
  box(M.roof, 0, 1.81, z1, f.W + .3, .12, .1);
  for (const s of [-1, 1]) box(M.roof, s * x, 1.81, ridgeZ, .1, .12, z1 - z0);
}

function structure(M, f, row) {
  box(M.court, 0, .03, 0, f.W, .06, f.D);
  box(M.trim, 0, .0825, 0, 1.08, .025, f.D - .2);
  solids(M.stone, f.volumes.map(v => rect(v.x, v.z, v.w + .08, v.d + .08)), 0, .16);
  solids(M.wall, f.volumes, .16, 1.81);
  const roofs = f.volumes.map(v => rect(v.x, v.z, v.w + .3, v.d + .3));
  solids(M.roof, roofs, 1.81, 1.94);
  const rails = [];
  for (const v of roofs) {
    for (const s of [-1, 1]) {
      rails.push(rect(v.x + s * v.w / 2, v.z, .1, v.d));
      rails.push(rect(v.x, v.z + s * v.d / 2, v.w, .1));
    }
  }
  solids(M.trim, rails, 1.81, 2.09);
  if (f.kind === 1) hip(M, f, row.h);
  if (f.kind === 2) arch(M, f.front + .06);
}

function arch(M, z) {
  // Exactly the original open elliptical arch: radius .60, 80 mm ring,
  // springing at 1.20 m and rising to 1.78 m. Never close its passage.
  const positions = [], normals = [], uvs = [], indices = [];
  const point = (angle, outer, depth) => [Math.cos(angle) * (outer ? .68 : .60), 1.2 + Math.sin(angle) * (outer ? .58 : .50), z + depth];
  const quad = (ps, n) => {
    const start = positions.length / 3;
    for (const p of ps) { positions.push(...p); normals.push(...n); uvs.push(0, 0); }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  };
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 10, b = (i + 1) * Math.PI / 10, m = (a + b) / 2;
    quad([point(a, true, .09), point(b, true, .09), point(b, false, .09), point(a, false, .09)], [0, 0, 1]);
    quad([point(a, false, -.09), point(b, false, -.09), point(b, true, -.09), point(a, true, -.09)], [0, 0, -1]);
    quad([point(a, true, -.09), point(b, true, -.09), point(b, true, .09), point(a, true, .09)], [Math.cos(m), Math.sin(m), 0]);
    quad([point(a, false, .09), point(b, false, .09), point(b, false, -.09), point(a, false, -.09)], [-Math.cos(m), -Math.sin(m), 0]);
  }
  allParts().push({ material: M.trim, positions, normals, uvs, indices, box: bounds(positions) });
}

function inside(v, x, z) {
  return x > v.x - v.w / 2 + .001 && x < v.x + v.w / 2 - .001 && z > v.z - v.d / 2 + .001 && z < v.z + v.d / 2 - .001;
}

function windowPlaces(f) {
  const candidates = [];
  const add = (v, x, z, w, angle) => {
    const a = angle * Math.PI / 180, nx = Math.sin(a), nz = Math.cos(a);
    if (f.volumes.some(other => other !== v && inside(other, x + nx * .11, z + nz * .11))) return;
    candidates.push({ x, z, w, angle, role: v.role, priority: v.role === 'front' ? 2 : 1 });
  };
  for (const v of f.volumes) {
    for (const s of [-1, 1]) {
      for (let i = 1; i <= v.nx; i++) add(v, v.x - v.w / 2 + v.w * i / (v.nx + 1), v.z + s * v.d / 2, Math.min(.66, v.w * .35), s > 0 ? 0 : 180);
      for (let i = 1; i <= v.nz; i++) add(v, v.x + s * v.w / 2, v.z - v.d / 2 + v.d * i / (v.nz + 1), .60, s > 0 ? 90 : -90);
    }
  }
  const result = [];
  for (const p of candidates.sort((a, b) => b.priority - a.priority)) {
    if ([f.mainDoor].some(d => d.angle === p.angle && Math.hypot(d.x - p.x, d.z - p.z) < .75)) continue;
    if (result.some(q => q.angle === p.angle && Math.abs(p.angle) % 180 === 0 && Math.abs(q.z - p.z) < .01 && Math.abs(q.x - p.x) < (q.w + p.w) / 2 + .14)) continue;
    if (result.some(q => q.angle === p.angle && Math.abs(p.angle) % 180 === 90 && Math.abs(q.x - p.x) < .01 && Math.abs(q.z - p.z) < (q.w + p.w) / 2 + .14)) continue;
    result.push(p);
  }
  return result;
}

function room(M, w, h, index) {
  // Clean jade remains the main pane colour. Small flat room silhouettes and
  // curtains sit 4 mm forward, suggesting life without reflection/noise layers.
  for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .035), .01, .094, .05, h - .035, '+z');
  if (index % 3 === 0) {
    decal(M.wood, 0, -h / 2 + .09, .095, w - .15, .032, '+z');
    for (let j = 0; j < 3; j++) decal(j === 1 ? M.accent : M.book, -.12 + j * .09, -h / 2 + .17, .098, .055, .13 + j * .015, '+z');
  } else if (index % 3 === 1) {
    decal(M.pot, w * .23, -h / 2 + .08, .095, .09, .09, '+z');
    decal(M.leafLight, w * .23, -h / 2 + .18, .098, .14, .14, '+z');
  } else {
    decal(M.wood, 0, -h / 2 + .13, .095, w - .16, .03, '+z');
    for (const s of [-1, 1]) decal(M.wood, s * w * .28, -h / 2 + .07, .096, .025, .11, '+z');
    decal(M.curtain, w * .14, -h / 2 + .19, .098, .075, .08, '+z');
  }
}

function window(M, p, index) {
  local(p.x, 1.04, p.z, p.angle, () => {
    const h = .77, w = p.w;
    wallBox(M.trim, 0, 0, .025, w + .13, h + .13, .075);
    decal(M.glass, 0, 0, .09, w, h, '+z');
    room(M, w, h, index);
    wallBox(M.trim, 0, 0, .098, .035, h, .024);
    wallBox(M.trim, 0, -.0475, .098, w, .035, .024);
    wallBox(M.trim, 0, -.455, .085, w + .22, .07, .19);
  });
}

function awning(M, x, z, angle, w, shallow = false) {
  local(x, 0, z, angle, () => {
    const canopy = box(M.cloth, 0, 1.65, shallow ? .075 : .115, w, .04, shallow ? .18 : .26);
    transform(canopy, { rotX: 9, about: [0, 1.65, 0] });
    box(M.accent, 0, 1.598, shallow ? .165 : .245, w, .055, .04);
    for (const s of [-1, 1]) box(M.iron, s * (w / 2 - .08), 1.59, shallow ? .06 : .09, .022, .095, shallow ? .12 : .18);
  });
}

function lantern(M, x, y, z) {
  wallBox(M.iron, x, y, z + .018, .095, .16, .036);
  box(M.iron, x, y + .045, z + .08, .025, .025, .10);
  roundedBox(M.lamp, x, y - .005, z + .12, .09, .12, .075, .012, soft);
  for (const s of [-1, 1]) box(M.iron, x, y + s * .075, z + .12, .125, .025, .10);
}

function entrance(M, f, door, rear = false) {
  local(door.x, 0, door.z, door.angle, () => {
    const w = rear ? .61 : .70, h = rear ? 1.25 : 1.38, bottom = .16, top = bottom + h;
    wallBox(M.trim, 0, bottom + h / 2, .025, w + .12, h + .10, .075);
    wallBox(M.door, 0, bottom + h / 2, .077, w, h, .048);
    // Raised recessed panels stay dark and saturated, with no glass vestibule.
    for (let i = 0; i < 3; i++) wallBox(M.doorPanel, -.025, bottom + .22 + i * .30, .107, w - .17, .20, .012);
    box(M.brass, w * .29, bottom + .67, .132, .025, .14, .035);
    box(M.brass, w * .29, bottom + .67, .151, .035, .025, .025);
    box(M.stone, 0, .10, .075, w + .20, .08, .15);
    box(M.trim, 0, .165, .06, w + .07, .05, .12);
    if (!rear) {
      box(M.accent, 0, 1.635, f.kind === 3 ? .09 : .16, 1.0, .065, f.kind === 3 ? .20 : .34);
      for (const s of [-1, 1]) box(M.iron, s * .37, 1.58, f.kind === 3 ? .08 : .11, .025, .11, f.kind === 3 ? .16 : .22);
      atlas(M.art, NUMBER_RECTS[f.kind - 1], -.45, 1.315, .049, .20, .09);
      wallBox(M.accent, -.46, .88, .065, .20, .21, .13);
      box(M.iron, -.46, .932, .135, .14, .018, .014);
      atlas(M.art, MAIL_RECT, -.46, .855, .135, .16, .048);
      wallBox(M.iron, .44, 1.05, .026, .05, .085, .052);
      decal(M.brass, .44, 1.06, .055, .02, .025, '+z');
      lantern(M, .49, 1.45, 0);
    } else lantern(M, .45, 1.48, 0);
    box(M.iron, 0, .143, .143, w - .08, .008, .075);
  });
}

function nameboard(M, f) {
  const x = f.kind === 3 ? -1.32 : -f.W / 2 + .775;
  local(x, 0, f.front, 0, () => {
    for (const s of [-1, 1]) box(M.iron, s * .43, 1.62, .075, .035, .08, .15);
    wallBox(M.wood, 0, 1.62, .16, 1.29, .255, .035);
    atlas(M.art, NAME_RECTS[f.kind - 1], 0, 1.62, .181, 1.235, .225);
  });
}

function courtyardAddress(M, f) {
  // The number and lantern mark the original open passage, independently of
  // the house door. 003 retains its deliberately offset right-hand approach.
  const x = f.kind === 2 ? .83 : f.courtRight + .20;
  local(x, 0, f.front, 0, () => {
    wallBox(M.trim, 0, 1.31, .028, .255, .13, .056);
    atlas(M.art, NUMBER_RECTS[f.kind - 1], 0, 1.31, .060, .225, .101);
    lantern(M, 0, 1.60, 0);
  });
}

function ac(M, f) {
  local(f.courtLeft, 0, .15, 90, () => {
    wallBox(M.steel, 0, 1.60, .095, .61, .28, .19);
    atlas(M.art, FAN_RECT, -.10, 1.60, .194, .235, .235);
    for (let i = 0; i < 4; i++) box(M.iron, .185, 1.53 + i * .045, .195, .13, .012, .012);
    for (const s of [-1, 1]) {
      box(M.iron, s * .22, 1.43, .105, .035, .055, .21);
      box(M.iron, s * .22, 1.51, .017, .035, .18, .034);
    }
    tube(M.pipe, .33, 1.28, .034, .023, .55);
    tube(M.pipe, .25, 1.55, .034, .023, .16, 'x');
  });
}

function drainpipe(M, x, z, angle) {
  local(x, 0, z, angle, () => {
    tube(M.pipe, 0, .93, .034, .034, 1.68);
    for (const y of [.34, 1.28]) box(M.brass, 0, y, .035, .09, .028, .075);
    tube(M.pipe, 0, .10, .075, .034, .15, 'z');
  });
}

function planter(M, x, z, ground = .06, small = false) {
  const k = small ? .68 : 1;
  cylinder(M.pot, x, ground + .115 * k, z, .18 * k, .23 * k, { seg: 10, res: 20 });
  cylinder(M.pot, x, ground + .235 * k, z, .192 * k, .035 * k, { seg: 10, res: 20 });
  decal(M.soil, x, ground + .254 * k, z, .28 * k, .28 * k, 'up');
  tube(M.wood, x, ground + .30 * k, z, .025 * k, .20 * k);
  leaf(M.leaf, x, ground + .44 * k, z, .56 * k, .40 * k, .56 * k);
  leaf(M.leafLight, x + .11 * k, ground + .48 * k, z + .055 * k, .25 * k, .27 * k, .30 * k);
  if (small) for (const s of [-1, 1]) leaf(M.flower, x + s * .075, ground + .42, z + .045, .08, .075, .075);
}

function flowerbox(M, x, z, angle) {
  local(x, 0, z, angle, () => {
    box(M.wood, 0, .47, .095, .54, .12, .18);
    box(M.soil, 0, .535, .095, .48, .012, .14);
    for (let i = -1; i <= 1; i++) {
      leaf(M.leafLight, i * .16, .59, .13, .19, .15, .14);
      leaf(M.flower, i * .16, .67, .14, .07, .07, .07);
    }
    for (const s of [-1, 1]) box(M.iron, s * .19, .395, .095, .026, .10, .19);
  });
}

function bench(M, f) {
  local(f.courtLeft + .07, 0, f.kind === 1 ? 1.10 : .65, 90, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .42, .20, .22, .045, .28, .045);
      box(M.iron, s * .42, .22, .43, .045, .32, .045);
      box(M.iron, s * .42, .32, .32, .05, .04, .31);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .365, .20 + i * .10, 1.06, .055, .085);
    for (const s of [-1, 1]) box(M.iron, s * .42, .43, .16, .035, .26, .035);
    box(M.wood, 0, .46, .16, 1.06, .09, .04);
    box(M.wood, 0, .565, .16, 1.06, .085, .04);
  });
}

function bins(M, f) {
  local(f.courtRight, 0, f.kind === 1 ? 2.15 : 1.0, -90, () => {
    for (const s of [-1, 1]) {
      roundedBox(s < 0 ? M.accent : M.cloth, s * .16, .225, .15, .26, .33, .28, .02, soft);
      box(M.iron, s * .16, .403, .15, .28, .04, .30);
      box(M.iron, s * .16, .432, .15, .085, .025, .035);
      atlas(M.art, BIN_RECT, s * .16, .25, .294, .21, .063);
    }
  });
}

export default async function make(row) {
  const kind = Number(row.short?.match(/home-00(\d)-/)?.[1] ?? row.id?.match(/home-00(\d)-/)?.[1] ?? 1);
  const { materials, M } = palette(kind), f = form(row, kind);
  structure(M, f, row);
  const windows = windowPlaces(f);
  windows.forEach((p, i) => window(M, p, i));
  entrance(M, f, f.mainDoor);
  nameboard(M, f);
  courtyardAddress(M, f);
  ac(M, f);
  for (const s of [-1, 1]) drainpipe(M, s * (f.W / 2 - .13), f.back, 180);
  drainpipe(M, f.courtRight, f.front - .18, -90);
  planter(M, -.6, -.4);
  planter(M, .6, -.4);
  planter(M, f.courtLeft + .24, f.kind === 1 ? 2.25 : -.85, .06, true);
  bench(M, f);
  bins(M, f);
  const frontWindows = windows.filter(p => p.angle === 0 && Math.abs(p.z - f.front) < .01);
  if (frontWindows.length) flowerbox(M, frontWindows[0].x, f.front, 0);
  const courtWindow = windows.find(p => p.angle === 0 && Math.abs(p.z - f.courtBack) < .01 && p.x < -.5);
  if (courtWindow) awning(M, courtWindow.x, courtWindow.z, 0, courtWindow.w + .25);
  if (kind === 2) {
    const right = frontWindows.find(p => p.x > 0);
    if (right) awning(M, right.x, right.z, 0, right.w + .20, true);
  }
  if (kind === 3) for (const z of [1.50, 2.12, 2.74]) box(M.trim, 1.20, .083, z, .56, .046, .42);
  // First visual comparison: the default .55 bake greyed the nested frames,
  // cream shells and smooth slate. Keep the hues with the requested light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
