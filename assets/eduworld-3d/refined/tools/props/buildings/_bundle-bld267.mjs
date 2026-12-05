import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld267-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

function face(material, vertices, uv = 1.3) {
  const [a, b, c] = vertices, u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = []; for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n), uvs: vertices.flatMap(q => [q[axes[0]] / uv, q[axes[1]] / uv]), indices };
  p.box = { min: [0, 1, 2].map(k => Math.min(...vertices.map(q => q[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(q => q[k]))) };
  allParts().push(p); return p;
}

function atlas(mat, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th]; return p;
}

function form(row, B) {
  const bw = row.w - (B ? .775 : .5), bd = row.d - 1.75;
  const cx = B ? -.1375 : 0, cz = -.625;
  return { B, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2, front: cz + bd / 2, back: cz - bd / 2,
    windows: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13, uw: .2 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: { x: cx - .25 * bw, z: cz - .2 * bd, w: .36 * bw, d: .55 * bd } };
}

function hipRoof(M, f, H) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63, x = f.cx, z = f.cz, rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.roof, [[x - hw, e, z + hd], [x + hw, e, z + hd], rr, rl]);
  face(M.roof, [[x + hw, e, z - hd], [x - hw, e, z - hd], rl, rr]);
  face(M.roof, [[x - hw, e, z - hd], [x - hw, e, z + hd], rl]);
  face(M.roof, [[x + hw, e, z + hd], [x + hw, e, z - hd], rr]);
  for (const s of [-1, 1]) { box(M.roofEdge, x, e, z + s * hd, hw * 2, .12, .1); box(M.roofEdge, x + s * hw, e, z, .1, .12, hd * 2); }
  box(M.roofEdge, x, H - .018, z, hw, .036, .07);
}

function rooftopRoom(M, f, H) {
  const { x, z, w, d } = f.room, rw = w + .4, rd = d + .4;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.roof, M.wall, x, 4.95, z, rw, rd, .7, { ridge: 'x', slab: .11, res: 0, uv: 1.5 });
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * rd / 2, rw, .11, .08);
  cylinder(M.roofEdge, x, 5.65, z, H - 5.65, rw, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.58, z + d / 2 + .015, .43, .43, .03);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.45 + i * .075, z + d / 2 + .034, .34, .024, .016);
}

function pane(M, x, y, z, w, h, facing, kind, upper = false) {
  const start = allParts().length;
  box(M.glass, 0, 0, .06, w - .13, h - .13, .032);
  for (const s of [-1, 1]) { box(M.trim, s * (w / 2 - .0325), 0, .045, .065, h, .075); box(M.trim, 0, s * (h / 2 - .0325), .045, w - .13, .065, .075); }
  box(M.trim, 0, 0, .09, .035, h - .13, .024); box(M.trim, 0, -.0475, .09, w - .13, .035, .024); box(M.trim, 0, -h / 2 - .005, .11, w + .09, .07, .19);
  if (upper) {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .14), .02, .025, .1, h - .18, .016);
    box(M.wood, .18 * w, -h / 2 + .14, .03, .2, .14, .04); cylinder(M.leaf, .18 * w, -.1, .03, .06, .13, { seg: 8, res: 5 });
  } else {
    for (let level = 0; level < 2; level++) { const base = -h / 2 + .16 + level * h * .4; box(M.wood, 0, base, .025, w - .23, .035, .05); for (let i = 0; i < 3; i++) { const xx = (i - 1) * (w - .23) / 3; box([M.blush, M.lilac, M.mint][(i + level + (kind === 'child' ? 1 : 0)) % 3], xx, base + .11, .025, .11, .19, .04); box(M.cream, xx, base + .18, .047, .08, .03, .008); } }
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : 0; for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function entry(M, f, row) {
  const x = row.entrance.x, edge = Math.min(row.d / 2, row.entrance.z), leaf = edge - .075;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('C16 entrance must face +z');
  // The original has a deep covered approach; short returned walls lead to the door at its catalog entrance.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, .99, (f.front + edge - .1) / 2, .07, 1.62, edge - .1 - f.front);
    box(M.trim, x + s * .405, .99, edge - .06, .07, 1.7, .12);
  }
  box(M.trim, x, 1.8, (f.front + edge) / 2, .88, .08, edge - f.front);
  box(M.door, x, .955, leaf - .03, .74, 1.59, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .23, .965, leaf + .008, .018, 1.34, .016);
  box(M.brass, x + .255, .95, leaf + .034, .027, .19, .04);
  for (const y of [.88, 1.02]) box(M.brass, x + .255, y, leaf + .016, .027, .025, .045);
  box(M.plinth, x, .04, edge - .19, 1, .08, .38);
  box(M.trim, x, .12, edge - .23, .91, .08, .3);
  box(M.dark, x, .166, edge - .22, .63, .012, .21);
  atlas(M.labels, x, 1.38, leaf + .017, .53, .075, '+z', [0, 0, 256, 112]);
  box(M.metal, x + .47, 1.64, edge - .09, .13, .2, .14);
  box(M.lamp, x + .47, 1.64, edge - .014, .087, .135, .012);
  box(M.signEdge, x + .58, 1.7, f.front + .024, .3, .16, .048);
  atlas(M.labels, x + .58, 1.7, f.front + .054, .28, .12, '+z', [0, 0, 256, 112]);
  box(M.wood, f.cx - .58, 1.48, f.front + .035, .27, .34, .07);
  atlas(M.labels, f.cx - .58, 1.48, f.front + .076, .235, .28, '+z', [0, 0, 256, 112]);
}

function rearDoor(M, f) {
  const x = f.backDoor, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .36, .95, z - .04, .07, 1.55, .08);
  box(M.trim, x, 1.71, z - .04, .79, .07, .08); box(M.door, x, .9, z - .09, .65, 1.45, .06);
  for (const dx of [-.2, 0, .2]) box(M.post, x + dx, .9, z - .13, .018, 1.23, .012); box(M.plinth, x, .04, z - .12, .88, .08, .25);
}

function plant(M, x, z, size = 1, floor = 0, flower = false) {
  cylinder(M.pot, x, floor + .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 }); box(M.wood, x, floor + .36 * size, z, .02, .25 * size, .02);
  for (let i = 0; i < 4; i++) { const a = i * 2.4; cylinder(M.leaf, x + Math.cos(a) * .07 * size, floor + (.42 + i % 2 * .1) * size, z + Math.sin(a) * .06 * size, .07 * size, .12 * size, { seg: 6, res: 8 }); }
  if (flower) for (const s of [-1, 1]) cylinder(M.blush, x + s * .08 * size, floor + .57 * size, z, .045 * size, .04 * size, { seg: 6, res: 8 });
}

function bench(M, x, z, w) {
  for (const s of [-1, 1]) { box(M.dark, x + s * w * .36, .18, z, .06, .36, .3); box(M.dark, x + s * w * .36, .49, z - .12, .04, .42, .04); }
  for (let i = 0; i < 3; i++) box(M.wood, x, .39, z - .105 + i * .105, w, .045, .085); for (const yy of [.53, .64]) box(M.wood, x, yy, z - .12, w, .07, .035);
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.63, z = f.cz + .22, y = f.B ? 2.85 : 1.68;
  for (const s of [-1, 1]) box(M.dark, f.left - .11, y - .24, z + s * .22, .2, .04, .04);
  roundedBox(M.trim, f.left - .12, y, z, .2, .44, .66, .022, { seg: 1, res: 8 }); cylinder(M.dark, f.left - .23, y, z - .1, .15, .018, { axis: 'x', seg: 10, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, f.left - .239, y + i * .05, z + .2, .015, .02, .14);
  for (const s of [-1, 1]) { const x = f.cx + s * (f.bw / 2 - .12); cylinder(M.pipe, x, (top + .15) / 2, f.back - .07, .032, top - .15, { seg: 8, res: 8 }); cylinder(M.pipe, x, top - .02, f.back - .14, .032, .14, { axis: 'z', seg: 8, res: 8 }); }
  for (let i = 0; i < 2; i++) { const x = f.cx + f.bw * .23 + i * .36; box(i ? M.mint : M.door, x, .21, f.back - .12, .28, .42, .19); box(M.dark, x, .435, f.back - .12, .3, .03, .21); }
  if (f.B) { const x = f.cx + f.bw * .24, zz = f.cz - .35; cylinder(M.steel, x, 4.65, zz, .25, .54, { seg: 10, res: 8 }); for (const yy of [4.4, 4.9]) cylinder(M.pipe, x, yy, zz, .26, .026, { seg: 10, res: 8 }); box(M.pipe, x + .32, 4.5, zz, .1, .24, .04); }
  else { box(M.roofEdge, f.cx + .7, 2.98, f.cz - 1.02, .28, .25, .26); box(M.steel, f.cx + .7, 3.13, f.cz - 1.02, .34, .035, .32); }
}

function assertCatalogBounds(row) {
  const solids = allParts().filter(p => !p.decal), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of solids) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const got = [0, 1, 2].map(k => hi[k] - lo[k]), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(got[k] - target[k]) > 1e-4) {
    throw Error(`C16 exact bounds axis ${k}: ${lo[k]} .. ${hi[k]} (expected ${target[k]})`);
  }
  if (Math.abs(lo[0] + hi[0]) > 1e-4 || Math.abs(lo[2] + hi[2]) > 1e-4 || Math.abs(lo[1]) > 1e-4) {
    throw Error(`C16 must be centred and stand at y=0: ${JSON.stringify({ lo, hi })}`);
  }
}

export async function make(row, kind = row.name.includes('아동') ? 'child' : 'family') {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [.86316, .77582, .60383, 1]); add('upper', [.86316, .77582, .60383, 1]); add('trim', [.9473, .8714, .7084, 1]); add('cream', rgb(P.cream)); add('plinth', [.5776, .521, .4125, 1]);
  add('roof', [1, 1, 1, 1], { texture: 2 }); add('roofEdge', [.12214, .17789, .20156, 1]);
  add('canopy', B ? rgb([196, 98, 64]) : [.28315, .36625, .18116, 1]); add('green', [.28315, .36625, .18116, 1]);
  add('post', rgb(B ? [166, 104, 55] : [124, 94, 57])); add('door', kind === 'child' ? [.08, .24, .23, 1] : [.10, .20, .27, 1]); add('glass', [.346704, .62396, .55834, 1]);
  add('signEdge', rgb([49, 95, 85])); add('metal', rgb(P.charcoal, .43)); add('brass', rgb(P.brass, .8)); add('steel', rgb(P.steel, .6)); add('dark', rgb(P.charcoal, .42)); add('pipe', rgb(P.teal, .56)); add('wood', [1, 1, 1, 1], { texture: 3 }); add('pot', rgb(kind === 'child' ? P.blush : P.clay, .85)); add('leaf', rgb(P.sage, .5)); add('curtain', rgb(kind === 'child' ? P.sky : P.lilac)); add('blush', rgb(P.blush)); add('lilac', rgb(P.lilac)); add('mint', rgb(P.mint)); add('lamp', rgb(P.butter)); add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  if (B) {
    box(M.wall, f.cx, 2.155, f.cz, f.bw, 3.95, f.bd);
    box(M.roof, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.upper, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
      box(M.upper, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
    }
    rooftopRoom(M, f, row.h);
  } else {
    box(M.wall, f.cx, 1.405, f.cz, f.bw, 2.45, f.bd);
    hipRoof(M, f, row.h);
  }
  const cy = B ? 2.215 : 2.015, cd = B ? 1.35 : .9, cw = f.bw + (B ? .45 : .2), cz = f.front - (B ? .025 : .02) + cd / 2;
  box(M.canopy, f.cx, cy, cz, cw, .13, cd); for (let i = 0; i < Math.ceil(cw / .45); i++) box(M.trim, f.cx - cw / 2 + (i + .5) * cw / Math.ceil(cw / .45), cy - .012, cz + cd / 2 + .006, .06, .09, .012);
  box(M.green, f.cx, 1.965, f.front + .8, 1.35, .13, 1.4);
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (cw / 2 - .1), 1.075, cz + cd / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, cy, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, cy, f.front + .05, .3, .13, .15);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + (B ? .35 : .20); for (const s of [-1, 1]) box(M.post, f.cx + s * .59, (cy + .065 + sy) / 2, sz - .02, .035, sy - cy - .065, .035); roundedBox(M.signEdge, f.cx, sy, sz, 1.65, .75, .09, .02, { seg: 1, res: 8 }); atlas(M.sign, f.cx, sy, sz + .051, 1.57, .65, '+z', [0, kind === 'child' ? 128 : 0, 512, 128], 512, 256);
  for (let i = 0; i < 2; i++) pane(M, f.windows[i], 1.155, f.front + .012, f.ww, 1.21, '+z', kind); for (const z of f.sideZ) pane(M, f.right + .012, 1.14, z, .78, .98, '+x', kind);
  if (B) for (const x of [f.windows[0], f.cx, f.windows[1]]) pane(M, x, 3.555, f.front + .012, f.uw, .75, '+z', kind, true);
  entry(M, f, row); rearDoor(M, f); utilities(M, f); bench(M, f.windows[1], f.front + .42, B ? 1.12 : 1.02); plant(M, f.left + .23, f.front + .43, B ? .95 : .84, 0, kind === 'child'); plant(M, f.right - .18, f.front + .57, .7, 0, kind === 'child');
  // A small number plaque and a freestanding welcome board make the two centres read as occupied civic spaces.
  atlas(M.labels, f.left + .55, .76, f.front + .035, .38, .12, '+z', [0, 0, 256, 112]); const bx = f.windows[0], bz = f.front + .52; box(M.wood, bx, .38, bz, .5, .06, .06); box(M.wood, bx, .7, bz, .04, .68, .04); box(M.signEdge, bx, .72, bz + .04, .48, .36, .03); atlas(M.labels, bx, .72, bz + .06, .42, .28, '+z', [0, 0, 256, 112]);
  assertCatalogBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
