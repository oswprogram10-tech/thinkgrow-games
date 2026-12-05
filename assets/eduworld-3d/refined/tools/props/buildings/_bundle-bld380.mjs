import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld380-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 0.08 };

function face(material, vertices, repeat = 1.4) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const n0 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n0) || 1, n = n0.map(vv => vv / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[2] + p[1]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 512, th = 512) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, angle, make) {
  const start = allParts().length; make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function hipRoof(M, x, z, w, d, eave, top) {
  const hw = w / 2, hd = d / 2, ridge = w * .48 / 2;
  const fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd];
  const bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - ridge, top, z], rr = [x + ridge, top, z];
  face(M.roof, [fl, fr, rr, rl], 1.55); face(M.roof, [br, bl, rl, rr], 1.55);
  face(M.roof, [bl, fl, rl], 1.55); face(M.roof, [fr, br, rr], 1.55);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, eave, z + s * (hd - .055), w, .11, .11);
    box(M.roofEdge, x + s * (hw - .055), eave, z, .11, .11, d);
  }
  box(M.roofEdge, x, top - .018, z, ridge * 2, .036, .08);
}

function gableRoof(M, x, z, w, d, eave, top) {
  const hw = w / 2, hd = d / 2;
  face(M.roof, [[x - hw, eave, z + hd], [x + hw, eave, z + hd], [x + hw, top, z], [x - hw, top, z]], 1.5);
  face(M.roof, [[x + hw, eave, z - hd], [x - hw, eave, z - hd], [x - hw, top, z], [x + hw, top, z]], 1.5);
  face(M.wall, [[x - hw, eave, z - hd], [x - hw, eave, z + hd], [x - hw, top, z]], 1.5);
  face(M.wall, [[x + hw, eave, z + hd], [x + hw, eave, z - hd], [x + hw, top, z]], 1.5);
  for (const s of [-1, 1]) box(M.roofEdge, x, eave, z + s * (hd - .045), w, .09, .09);
  box(M.roofEdge, x, top - .018, z, .08, .036, .08);
}

function window(M, x, y, z, w, h, facing, scene = [0, 260, 128, 112]) {
  const angle = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  local(x, y, z, angle, () => {
    box(M.dark, 0, 0, .025, w + .14, h + .14, .06);
    decal(M.glass, 0, 0, .066, w - .04, h - .04, '+z');
    atlas(M.art, 0, 0, .071, w - .10, h - .10, '+z', scene);
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 + .015), 0, .105, .065, h + .10, .08);
    for (const s of [-1, 1]) box(M.trim, 0, s * (h / 2 + .015), .105, w + .10, .065, .08);
    box(M.trim, 0, 0, .112, .035, h - .08, .035);
    box(M.trim, 0, -.047, .115, w - .08, .035, .035);
    box(M.sill, 0, -h / 2 - .11, .115, w + .20, .07, .20);
    box(M.wood, 0, -h / 2 - .075, .136, w * .42, .035, .07);
    box(M.wood, 0, -h / 2 - .015, .136, w * .42, .035, .07);
  });
}

function door(M, x, z, front, B, rear = false) {
  const h = B ? 1.86 : 1.72, y = .18 + h / 2;
  if (!rear) {
    // Dark returned jambs connect the catalog entrance marker to the facade.
    const depth = z - front;
    for (const s of [-1, 1]) {
      box(M.wall, x + s * .43, y, front + depth / 2, .07, h, depth);
      box(M.trim, x + s * .43, y, z + .005, .07, h + .08, .09);
    }
    box(M.trim, x, .18 + h - .035, front + depth / 2, .93, .07, depth + .10);
  }
  const dz = rear ? z - .025 : z + .012;
  box(M.dark, x, y, dz, .90, h + .08, .08);
  box(M.door, x, y, dz + (rear ? -.025 : .018), .76, h, .045);
  if (!rear) {
    decal(M.glass, x, y + .28, dz + .045, .56, .53, '+z');
    box(M.trim, x, y + .28, dz + .07, .035, .53, .035);
    box(M.brass, x + .26, y, dz + .065, .025, .25, .025);
    box(M.brass, x, 1.08, dz + .075, .40, .035, .035);
    box(M.step, x, .045, z + .055, 1.12, .09, .34);
    box(M.step, x, .115, z + .005, 1.00, .07, .20);
    atlas(M.labels, x - .10, .69, dz + .055, .40, .10, '+z', [3, 43, 122, 33], 256, 256);
    box(M.dark, x + .64, 1.69, front + .06, .17, .21, .10);
    box(M.lamp, x + .64, 1.69, front + .12, .11, .13, .025);
  } else {
    for (const s of [-1, 1]) box(M.trim, x + s * .43, y, z - .075, .07, h + .10, .08);
    box(M.trim, x, y + h / 2 + .035, z - .075, .93, .07, .08);
    box(M.brass, x - .24, y, z - .115, .025, .28, .025);
    box(M.step, x, .045, z - .04, 1.04, .09, .16);
    atlas(M.labels, x, 1.90, z - .122, .55, .10, '-z', [3, 43, 122, 33], 256, 256);
    box(M.dark, x + .62, 1.65, z - .08, .17, .21, .08);
    box(M.lamp, x + .62, 1.65, z - .12, .11, .13, .02);
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .14 * scale, z, .13 * scale, .28 * scale, { seg: 8, res: .1 });
  cylinder(M.trim, x, .285 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: .1 });
  cylinder(M.leaf, x, .48 * scale, z, .025 * scale, .38 * scale, { seg: 6, res: .1 });
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, leaf = roundedBox(i % 2 ? M.mint : M.sage, x + Math.cos(a) * .08 * scale,
      (.48 + i % 2 * .07) * scale, z + Math.sin(a) * .06 * scale, .16 * scale, .07 * scale, .11 * scale, .02, soft);
    transform(leaf, { rotZ: i % 2 ? -22 : 22, about: [x, .48 * scale, z] });
  }
}

function bins(M, x, z, accent) {
  for (const [i, dx] of [-.22, .22].entries()) {
    roundedBox(i ? M.mint : accent, x + dx, .23, z, .34, .46, .25, .025, soft);
    box(M.dark, x + dx, .475, z, .37, .045, .27);
    atlas(M.labels, x + dx, .30, z + .132, .19, .07, '+z', [131, 84, 120, 46], 256, 256);
  }
}

function ac(M, x, y, z, facing = '+x') {
  const side = facing === '+x' ? 1 : -1;
  roundedBox(M.trim, x, y, z, .22, .48, .66, .025, soft);
  cylinder(M.dark, x + side * .125, y, z, .15, .018, { axis: 'x', seg: 10, res: .1 });
  cylinder(M.steel, x + side * .138, y, z, .06, .012, { axis: 'x', seg: 8, res: .1 });
  for (let i = -2; i <= 2; i++) box(M.steel, x + side * .145, y + i * .055, z + .18, .015, .018, .25);
  for (const dz of [-.24, .24]) box(M.dark, x, y - .27, z + dz, .28, .04, .045);
}

function pipes(M, x, back, top) {
  cylinder(M.pipe, x, (top + .14) / 2, back + .04, .033, top - .14, { seg: 8, res: .1 });
  for (const y of [.44, 1.52, top - .25]) box(M.dark, x, y, back + .045, .085, .035, .08);
  cylinder(M.pipe, x, .15, back + .02, .035, .12, { axis: 'z', seg: 8, res: .1 });
}

function bench(M, x, z, w = 1.05) {
  for (const s of [-1, 1]) box(M.dark, x + s * w * .35, .19, z, .055, .38, .25);
  box(M.wood, x, .40, z, w, .06, .10); box(M.wood, x, .51, z - .105, w, .07, .045);
  box(M.wood, x, .61, z - .105, w, .07, .045);
}

function hoopRack(M, x, z, count = 2) {
  for (let i = 0; i < count; i++) {
    const xx = x + i * .34;
    cylinder(M.steel, xx, .28, z, .022, .56, { seg: 8, res: .1 });
    cylinder(M.steel, xx, .55, z, .022, .34, { axis: 'z', seg: 8, res: .1 });
    box(M.steel, xx, .018, z, .10, .035, .13);
  }
  if (count > 1) cylinder(M.steel, x + .17, .56, z, .022, .34, { axis: 'x', seg: 8, res: .1 });
}

function displayBike(M, cx, z) {
  const wheelY = .28, r = .22, rear = cx - .33, front = cx + .33;
  const ring = (x) => {
    const P0 = [], N = [], U = [], I = [], seg = 10, sides = 3, t = .018;
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) {
      const a = i / seg * Math.PI * 2, b = j / sides * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      P0.push(x + (r + t * cb) * ca, wheelY + (r + t * cb) * sa, z + t * sb); N.push(ca * cb, sa * cb, sb); U.push(i / seg, j / sides);
      if (i < seg && j < sides) { const k = i * (sides + 1) + j; I.push(k, k + sides + 1, k + sides + 2, k, k + sides + 2, k + 1); }
    }
    allParts().push({ material: M.tyre, positions: P0, normals: N, uvs: U, indices: I, box: { min: [x - r - t, wheelY - r - t, z - t], max: [x + r + t, wheelY + r + t, z + t] } });
  };
  for (const x of [rear, front]) ring(x);
  const beam = (x1, y1, x2, y2, mat = M.teal) => {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, p = box(mat, mx, my, z + .035, Math.hypot(x2 - x1, y2 - y1), .035, .035);
    transform(p, { rotZ: Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, about: [mx, my, z + .035] });
  };
  beam(rear, wheelY, cx - .08, .64); beam(cx - .08, .64, cx + .21, .64, M.mint); beam(cx + .21, .64, front, wheelY);
  beam(front, wheelY, cx + .21, .64); beam(cx - .08, .64, cx, .33);
  box(M.dark, cx - .17, .76, z + .035, .20, .035, .07); beam(cx - .08, .64, cx - .14, .78, M.steel);
  box(M.dark, cx + .30, .78, z + .035, .23, .035, .035); beam(cx + .21, .64, cx + .24, .81, M.steel);
  cylinder(M.brass, cx + .24, .86, z + .035, .025, .025, { axis: 'z', seg: 8, res: .1 });
}

function utilities(M, f, B) {
  ac(M, f.left - .02, B ? 2.55 : 1.75, f.cz + .28, '-x');
  pipes(M, f.right - .08, f.back + .05, B ? 4.10 : 2.60);
  pipes(M, f.left + .08, f.back + .05, B ? 4.10 : 2.60);
  bins(M, f.right - .52, f.back + .18, B ? M.clay : M.sage);
  if (B) {
    for (const x of [2.00, 2.46]) {
      cylinder(M.steel, x, 4.31, f.cz - .83, .07, .18, { seg: 8, res: .1 });
      cylinder(M.roofEdge, x, 4.41, f.cz - .83, .12, .035, { seg: 8, res: .1 });
    }
    box(M.roofEdge, 2.22, 4.23, f.cz - .83, .70, .08, .36);
  } else {
    for (const x of [-1.35, -.90]) {
      cylinder(M.steel, x, 2.77, f.cz - .82, .06, .14, { seg: 8, res: .1 });
      cylinder(M.roofEdge, x, 2.85, f.cz - .82, .10, .03, { seg: 8, res: .1 });
    }
  }
}

function materialsFor(B) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.947, .871, .708, 1]); add('step', rgba(P.sand, .92)); add('sill', rgba(P.ivory, .96));
  add('roof', [.122, .178, .202, 1]); add('roofEdge', [.105, .15, .17, 1]);
  add('glass', [1, 1, 1, 1], { texture: 2 }); add('dark', rgba(P.charcoal, .42));
  add('door', B ? [.09, .16, .26, 1] : [.08, .22, .18, 1]);
  add('canopy', B ? [.48, .19, .11, 1] : [.28, .39, .20, 1]);
  add('post', B ? rgba(P.clay, .93) : rgba(WOODS.oak.base, .88));
  add('brass', rgba(P.brass, .78)); add('steel', rgba(P.steel, .50)); add('pipe', rgba(P.teal, .52));
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('pot', rgba(P.clay, .80));
  add('sage', rgba(P.sage, .46)); add('mint', rgba(P.mint, .63)); add('lamp', rgba(P.butter, .90));
  add('tyre', rgba(P.charcoal, .66)); add('teal', rgba(P.teal, .78)); add('clay', rgba(P.clay, .86));
  add('art', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

function buildA(row, M) {
  const W = row.w, D = row.d, H = row.h, front = 2.145, back = -2.415;
  const f = { cx: 0, cz: -.135, bw: 5.41, bd: 4.56, front, back, left: -2.705, right: 2.705 };
  box(M.step, 0, .08, 0, W, .16, D);
  box(M.wall, 0, (0.16 + 2.63) / 2, f.cz, f.bw, 2.47, f.bd, { res: .85 });
  box(M.trim, 0, .30, f.cz, f.bw + .03, .18, f.bd + .03);
  hipRoof(M, 0, 0, W, D, 2.63, H);
  box(M.canopy, 0, 2.03, 2.225, W, .14, .72);
  box(M.canopy, 0, 1.94, 2.555, W, .08, .05);
  for (let i = 0; i < 12; i++) box(i % 2 ? M.trim : M.step, -W / 2 + (i + .5) * W / 12, 1.94, 2.579, .22, .065, .012);
  roundedBox(M.teal, -1.12, 2.51, 2.535, 1.58, .60, .08, .025, soft);
  atlas(M.art, -1.12, 2.51, 2.583, 1.50, .50, '+z', [0, 0, 512, 120]);
  window(M, -1.88, 1.30, front, 1.03, .98, '+z', [0, 260, 128, 112]);
  window(M, 1.18, 1.30, front, 1.34, .98, '+z', [128, 260, 128, 112]);
  window(M, f.right - .05, 1.27, -.82, .88, .92, '+x', [256, 260, 128, 112]);
  window(M, f.right - .05, 1.27, .63, .88, .92, '+x', [384, 260, 128, 112]);
  window(M, -.70, 1.30, back + .12, .86, .90, '-z', [128, 260, 128, 112]);
  door(M, row.entrance.x, row.entrance.z, front, false);
  door(M, 1.45, back - .02, front, false, true);
  hoopRack(M, .92, 2.415, 2); displayBike(M, -1.76, 2.42);
  bench(M, .42, 2.04, .92); plant(M, 2.18, 2.34, .82);
  const boardX = 1.92, boardZ = 2.40;
  box(M.wood, boardX, .40, boardZ, .48, .62, .045);
  atlas(M.labels, boardX, .40, boardZ + .028, .40, .50, '+z', [3, 202, 250, 50], 256, 256);
  utilities(M, f, false);
}

function buildB(row, M) {
  const W = row.w, D = row.d, H = row.h, front = 1.7811, back = -2.52, cz = (front + back) / 2;
  const f = { cx: 0, cz, bw: 6.1162, bd: front - back, front, back, left: -3.0581, right: 3.0581 };
  box(M.step, 0, .08, 0, W, .16, D);
  box(M.wall, 0, (0.16 + 4.13) / 2, cz, f.bw, 3.97, f.bd, { res: .95 });
  box(M.trim, 0, .30, cz, f.bw + .03, .18, f.bd + .03);
  box(M.roof, 0, 4.165, cz, W - .30, .07, f.bd);
  for (const s of [-1, 1]) box(M.wall, s * (W / 2 - .075), 4.30, cz, .15, .28, f.bd);
  for (const s of [-1, 1]) box(M.wall, 0, 4.30, s === 1 ? front - .05 : back + .05, W - .30, .28, .10);
  const capX = -.55, capZ = -.30, capW = 2.80, capD = 2.20;
  box(M.step, capX, 4.22, capZ, capW + .14, .12, capD + .14);
  box(M.wall, capX, 4.585, capZ, capW, .73, capD);
  gableRoof(M, capX, capZ, capW + .34, capD + .34, 4.95, H);
  window(M, capX, 4.62, capZ + capD / 2 + .13, .72, .36, '+z', [256, 260, 128, 112]);
  box(M.door, capX, 4.60, capZ - capD / 2 - .13, .48, .50, .05);
  box(M.brass, capX + .15, 4.60, capZ - capD / 2 - .17, .025, .07, .025);
  // The original's full terracotta porch and right-hand return remain distinct slabs.
  box(M.canopy, 0, 2.20, (front + D / 2) / 2, W, .14, D / 2 - front);
  box(M.canopy, W / 2 - .275, 2.20, cz, .55, .14, front - back - .14);
  for (const x of [-W / 2 + .13, W / 2 - .13]) {
    box(M.post, x, 1.08, D / 2 - .13, .10, 2.16, .10);
    box(M.step, x, .05, D / 2 - .13, .16, .10, .16);
  }
  for (const z of [back + .12, front - .28]) { box(M.post, W / 2 - .13, 1.08, z, .10, 2.16, .10); box(M.step, W / 2 - .13, .05, z, .16, .10, .16); }
  box(M.canopy, 0, 2.105, D / 2 - .035, W, .07, .05);
  for (let i = 0; i < 14; i++) box(i % 2 ? M.trim : M.step, -W / 2 + (i + .5) * W / 14, 2.105, D / 2 - .005, .22, .06, .012);
  roundedBox(M.navy, -1.35, 2.79, D / 2 - .04, 2.32, .68, .08, .025, soft);
  atlas(M.art, -1.35, 2.79, D / 2 + .006, 2.24, .56, '+z', [0, 128, 512, 116]);
  window(M, -2.15, 1.32, front, 1.12, 1.02, '+z', [0, 260, 128, 112]);
  window(M, 1.25, 1.32, front, 1.28, 1.02, '+z', [128, 260, 128, 112]);
  for (const x of [-2.18, 0, 2.18]) window(M, x, 3.34, front, .96, .72, '+z', [256, 260, 128, 112]);
  window(M, f.right, 1.30, .65, .88, .90, '+x', [384, 260, 128, 112]);
  window(M, f.right, 1.30, -1.05, .88, .90, '+x', [0, 260, 128, 112]);
  window(M, f.right, 3.34, -.55, .82, .70, '+x', [128, 260, 128, 112]);
  door(M, row.entrance.x, row.entrance.z, front, true);
  door(M, 1.45, back - .02, front, true, true);
  hoopRack(M, 1.73, 2.47, 2); bench(M, .72, 1.98, 1.00); plant(M, 2.22, 2.40, .92); plant(M, -2.48, 2.35, .78);
  const boardX = -2.05, boardZ = 2.42;
  box(M.wood, boardX, .40, boardZ, .48, .62, .045);
  atlas(M.labels, boardX, .40, boardZ + .028, .40, .50, '+z', [131, 138, 122, 56], 256, 256);
  utilities(M, f, true);
}

export default async function make(row) {
  const B = row.h > 4, { materials, M } = materialsFor(B);
  if (B) buildB(row, M); else buildA(row, M);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
