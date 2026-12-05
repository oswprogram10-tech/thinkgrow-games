import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld294-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 20 };

// Measured on the originals. A has a low x-ridge gable; B has a 16-panel
// elliptical barrel and a broader, left-shifted lobby. The catalog envelope
// includes the right window sills, rear gutter, and full-depth olive canopy.
export function form(row) {
  const B = row.short.includes('-b-'), cx = B ? -.0225 : -.06, cz = B ? -.775 : -.615;
  const bw = row.w - (B ? .345 : .27), bd = row.d - (B ? 1.85 : 1.62);
  const lw = bw * (B ? .6 : .45), ld = B ? 1.5 : .95;
  const ex = row.entrance.x, ez = row.entrance.z, lf = ez - .2;
  return { B, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: B ? 3.98 : 3.53,
    rw: bw + (B ? .3 : .1), rd: bd + .3,
    ex, ez, lw, ld, lf, lx: ex - lw / 2, lr: ex + lw / 2,
    lz: lf - ld / 2, ww: lw * .23 + .13,
    wx: [ex - lw * .30, ex + lw * .30],
    sw: bd * .17 + .13, sz: [-.3, 0, .3].map(t => cz + bd * t) };
}

function face(material, vertices) {
  const u = vertices[1].map((p, k) => p - vertices[0][k]);
  const v = vertices[2].map((p, k) => p - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), normal = n.map(t => t / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((q, i) => i % 2 ? (v + q * rh) / th : (u + q * rw) / tw);
  return part;
}

// Build a masonry face around real apertures, in its own local +z plane.
function wall(material, x, z, w, top, angle, openings = []) {
  local(x, 0, z, angle, () => {
    let cursor = -w / 2;
    for (const hole of openings.sort((a, b) => a.x - b.x)) {
      const left = hole.x - hole.w / 2, right = hole.x + hole.w / 2;
      if (left > cursor) box(material, (left + cursor) / 2, (top + .18) / 2, -.09, left - cursor, top - .18, .18);
      if (hole.low > .18) box(material, hole.x, (.18 + hole.low) / 2, -.09, hole.w, hole.low - .18, .18);
      if (hole.high < top) box(material, hole.x, (top + hole.high) / 2, -.09, hole.w, top - hole.high, .18);
      cursor = right;
    }
    if (cursor < w / 2) box(material, (cursor + w / 2) / 2, (top + .18) / 2, -.09, w / 2 - cursor, top - .18, .18);
  });
}

function shell(M, f) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  wall(M.wall, f.cx, f.front, f.bw, f.top, 0,
    [{ x: f.ex - f.cx, w: f.lw - .36, low: .18, high: 2.20 }]);
  wall(M.wall, f.cx, f.back, f.bw, f.top, 180,
    [{ x: f.bw * .21, w: .91, low: .18, high: 1.94 }]);
  wall(M.wall, f.left, f.cz, f.bd - .36, f.top, -90);
  wall(M.wall, f.right, f.cz, f.bd - .36, f.top, 90,
    f.sz.map(z => ({ x: f.cz - z, w: f.sw, low: 2, high: 2.78 })));
  box(M.inner, f.cx, .192, f.cz, f.bw - .36, .024, f.bd - .36);
  box(M.lobbyStone, f.ex, .1, f.lz, f.lw + .15, .16, f.ld + .15);
  wall(M.trim, f.ex, f.lf, f.lw, 2.28, 0,
    [{ x: 0, w: .88, low: .18, high: 1.7 },
      ...f.wx.map(x => ({ x: x - f.ex, w: f.ww, low: .55, high: 1.78 }))]);
  const sideDepth = f.lf - f.front;
  for (const s of [-1, 1]) box(M.trim, f.ex + s * (f.lw / 2 - .09), 1.23,
    (f.lf + f.front) / 2, .18, 2.10, sideDepth);
  // Original lobby roof and its 10 cm parapets, clear of the slab top.
  const pw = f.lw + .4, pd = f.ld + .4;
  box(M.slate, f.ex, 2.345, f.lz, pw, .13, pd);
  for (const s of [-1, 1]) {
    box(M.wall, f.ex + s * (pw / 2), 2.42, f.lz, .10, .28, pd);
    box(M.wall, f.ex, 2.42, f.lz + s * pd / 2, pw - .10, .28, .10);
  }
  // Thin base courses leave the main cream render uninterrupted.
  box(M.trim, f.cx, .35, f.front + .015, f.bw, .10, .03);
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 - .012), .35, f.cz, .024, .10, f.bd);
}

function roofY(f, x, z) {
  if (f.B) return 3.98 + 1.5 * Math.sqrt(Math.max(0, 1 - ((x - f.cx) / (f.rw / 2)) ** 2));
  return 3.49 + .7 * (1 - Math.abs(z - f.cz) / (f.rd / 2)) + .04;
}

function roof(M, f) {
  if (!f.B) {
    prism(M.slate, M.slate, f.cx, 3.49, f.cz, f.rw, f.rd, .7,
      { ridge: 'x', slab: .08, res: 0 });
    cylinder(M.slate, f.cx, 4.255, f.cz, .05, f.rw, { axis: 'x', seg: 6, res: 20 });
    for (const s of [-1, 1]) box(M.slate, f.cx, 3.48, f.cz + s * (f.rd / 2), f.rw, .12, .09);
    const length = Math.hypot(f.rd / 2, .7), angle = Math.atan2(.7, f.rd / 2) * 180 / Math.PI;
    for (const x of [-1 / 3, 0, 1 / 3]) for (const s of [-1, 1]) {
      const p = box(M.seam, 0, 0, 0, .025, .018, length);
      transform(p, { rotX: s * angle, move: [f.cx + x * f.rw, 3.889, f.cz + s * f.rd / 4] });
    }
  } else {
    const profile = Array.from({ length: 17 }, (_, i) => {
      const a = Math.PI - i * Math.PI / 16;
      return [f.cx + Math.cos(a) * f.rw / 2, 3.98 + Math.sin(a) * 1.5];
    });
    const front = f.cz + f.rd / 2, back = f.cz - f.rd / 2;
    for (let i = 0; i < 16; i++) {
      const [x, y] = profile[i], [xx, yy] = profile[i + 1];
      face(M.slate, [[x, y, back], [x, y, front], [xx, yy, front], [xx, yy, back]]);
      face(M.trim, [[f.cx, 3.98, front], [xx, yy, front], [x, y, front]]);
      face(M.trim, [[f.cx, 3.98, back], [x, y, back], [xx, yy, back]]);
      // Fine raised sheet-metal joints follow the barrel; its outline stays unchanged.
      for (const t of [-.25, 0, .25]) {
        const z = f.cz + t * f.rd;
        face(M.seam, [[x, y + .009, z - .012], [x, y + .009, z + .012],
          [xx, yy + .009, z + .012], [xx, yy + .009, z - .012]]);
      }
    }
  }
  // Antenna retains its original 70 mm mast, 600 mm arms, and 6.3 m tip.
  const ax = f.cx - f.bw * .32, az = f.cz - f.bd * .2, base = roofY(f, ax, az);
  box(M.metal, ax, base + .015, az, .13, .06, .13);
  cylinder(M.slate, ax, (base + 6.3) / 2, az, .035, 6.3 - base, { seg: 6, res: 20 });
  for (const y of [5, 5.3, 5.6]) if (y > base + .05) cylinder(M.slate, ax, y, az, .025, .6, { axis: 'x', seg: 6, res: 20 });
  // A low, wide ventilator sits on a pair of brackets, rather than in the roof.
  const vx = f.cx + f.bw * .23, vz = f.cz - f.bd * .25;
  const by = Math.max(roofY(f, vx - .4, vz - .24), roofY(f, vx + .4, vz + .24));
  for (const s of [-1, 1]) {
    const x = vx + s * .3, sy = roofY(f, x, vz);
    box(M.metal, x, (sy + by + .04) / 2, vz, .045, by + .04 - sy, .42);
  }
  box(M.trim, vx, by + .15, vz, .8, .22, .48);
  box(M.slate, vx, by + .28, vz, .87, .04, .54);
  for (let i = 0; i < 4; i++) box(M.metal, vx, by + .08 + i * .045, vz + .249, .65, .018, .012);
}

function window(M, x, y, z, w, h, angle, scene = -1) {
  local(x, y, z, angle, () => {
    // Original 65 mm borders and 35 mm glazing bars. Each surface has its own depth.
    box(M.glass, 0, 0, .087, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
    }
    if (scene >= 0) label(M.rooms, [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128],
      0, 0, .109, w - .13, h - .13);
    box(M.trim, 0, 0, .118, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .118, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .1, w + .09, .07, .19);
  });
}

function entrance(M, f, row, kind) {
  const x = f.ex, z = f.ez;
  // The real door leaf meets the catalog entrance plane, with returned jambs
  // connecting it to the projecting lobby instead of floating ahead of it.
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .4, .94, (f.lf + z) / 2, .08, 1.52, z - f.lf + .05);
    box(M.gold, x + s * .37, .91, z + .013, .018, 1.42, .018);
  }
  box(M.trim, x, 1.66, (f.lf + z) / 2, .88, .08, z - f.lf + .05);
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const s of [-1, 0, 1]) box(M.gold, x + s * .216, .88, z + .009, .018, 1.20, .012);
  box(M.gold, x + .23, .94, z + .044, .025, .20, .028);
  for (const yy of [.86, 1.02]) box(M.gold, x + .23, yy, z + .022, .025, .025, .04);
  box(M.stone, x, .04, z + .10, .96, .08, .28);
  box(M.lobbyStone, x, .11, z + .04, .90, .06, .28);
  box(M.dark, x, .147, z + .025, .62, .014, .19);
  const iy = kind * 32, ix = f.B ? 128 : 0;
  box(M.accent, x + .61, 1.91, f.lf + .025, .33, .17, .05);
  label(M.labels, [ix, iy, 128, 32], x + .61, 1.91, f.lf + .056, .30, .13);
  box(M.metal, x - .60, 1.91, f.lf + .045, .16, .20, .09);
  box(M.lamp, x - .60, 1.91, f.lf + .096, .11, .13, .012);
  box(M.metal, x - .60, 2.025, f.lf + .06, .21, .03, .15);
  label(M.labels, [kind * 128, 64, 128, 32], x, 1.36, z + .019, .57, .11);
  // Full original olive slab: same width, 0.7 m depth, and 0.13 m thickness.
  const aw = f.lw + .25;
  box(M.canopy, x, 2.115, z + .10, aw, .13, .70);
  for (const s of [-1, 1]) box(M.gold, x + s * (aw / 2 - .13), 2.025, f.lf + .12, .035, .07, .31);
  box(M.lamp, x, 2.042, z + .07, .52, .012, .095);
  // Original standing sign casing, including the camera emblem, stays above the lobby roof.
  const sy = 2.695, sz = z - .12;
  roundedBox(M.accent, x, sy, sz, 1.8, .75, .09, .018, soft);
  label(M.names, [(f.B ? 256 : 0), kind * 128, 256, 128], x, sy, sz + .051,
    1.71, .65, '+z', 512, 256);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .14 * scale, .24 * scale, { seg: 8, res: 20 });
  cylinder(M.pot, x, .245 * scale, z, .155 * scale, .03 * scale, { seg: 8, res: 20 });
  cylinder(M.dark, x, .263 * scale, z, .127 * scale, .008, { seg: 8, res: 20 });
  box(M.wood, x, .38 * scale, z, .025, .24 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf,
      x + Math.cos(a) * .06 * scale, (.43 + i * .06) * scale, z + Math.sin(a) * .06 * scale,
      .23 * scale, .18 * scale, .16 * scale, .04 * scale, soft);
    transform(p, { rotY: i * 57, about: [x, .5 * scale, z] });
  }
}

function bench(M, x, z, film) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .44, .20, z, .055, .40, .32);
    box(M.metal, x + s * .44, .56, z - .13, .045, .42, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .11 + i * .105, 1.25, .05, .085);
  for (const y of [.59, .72]) box(M.wood, x, y, z - .13, 1.25, .085, .035);
  if (film) {
    // A folded director's slate on the waiting bench.
    box(M.dark, x + .31, .59, z + .01, .23, .28, .045);
    box(M.paper, x + .31, .62, z + .038, .18, .12, .008);
    for (let i = 0; i < 3; i++) box(M.paper, x + .23 + i * .07, .71, z + .039, .033, .035, .009);
  }
}

function rearDoor(M, f) {
  local(f.cx - f.bw * .21, 0, f.back, 180, () => {
    box(M.door, 0, 1.02, .015, .75, 1.68, .06);
    for (const s of [-1, 1]) box(M.trim, s * .415, 1.06, .01, .08, 1.76, .07);
    box(M.trim, 0, 1.90, .01, .91, .08, .07);
    box(M.gold, .25, 1.02, .071, .025, .20, .034);
    for (let i = 0; i < 4; i++) box(M.metal, 0, .52 + i * .06, .054, .42, .022, .012);
    box(M.stone, 0, .06, .06, .99, .12, .18);
    box(M.lobbyStone, 0, .15, .025, .88, .06, .13);
    label(M.labels, [0, 160, 256, 32], 0, 2.10, .012, .85, .13);
    box(M.metal, -.62, 1.81, .033, .15, .20, .066);
    box(M.lamp, -.62, 1.81, .073, .10, .12, .012);
  });
}

function utilities(M, f) {
  // All rear equipment fits in the original 15–19.5 cm setback.
  local(f.cx + f.bw * .22, 0, f.back, 180, () => {
    for (const s of [-1, 1]) box(M.metal, s * .27, 1.72, .06, .04, .04, .12);
    roundedBox(M.paper, 0, 1.99, .06, .78, .48, .12, .018, soft);
    cylinder(M.metal, -.15, 1.99, .128, .16, .014, { axis: 'z', seg: 12, res: 20 });
    cylinder(M.paper, -.15, 1.99, .140, .054, .009, { axis: 'z', seg: 8, res: 20 });
    for (let i = 0; i < 4; i++) box(M.metal, .22, 1.85 + i * .08, .128, .17, .018, .012);
    box(M.pipe, .46, 1.80, .022, .045, .40, .044);
    box(M.pipe, .40, 1.98, .04, .12, .045, .045);
  });
  const drainTop = f.B ? 3.93 : 3.44;
  for (const x of [f.left + .15, f.right - .15]) {
    cylinder(M.pipe, x, (drainTop + .14) / 2, f.back - .065, .032, drainTop - .14, { seg: 8, res: 20 });
    box(M.pipe, x, .14, f.back - .085, .064, .07, .11);
    for (const y of [.40, 1.65, drainTop - .18]) box(M.metal, x, y, f.back - .035, .085, .03, .07);
    box(M.pipe, x, drainTop, f.back - .075, .064, .064, .12);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .45 - i * .38;
    box(i ? M.canopy : M.accent, x, .24, f.back - .065, .29, .48, .13);
    box(M.metal, x, .495, f.back - .065, .31, .03, .14);
    label(M.labels, [i * 128, 192, 128, 32], x, .31, f.back - .138, .22, .09, '-z');
  }
}

function studioBadge(M, f, x, kind) {
  const y = f.B ? 3.13 : 2.97, z = f.front;
  if (kind) {
    // A wall-mounted clapperboard makes the film hall legible from the street.
    roundedBox(M.accent, x, y, z + .035, .59, .43, .07, .018, soft);
    box(M.paper, x, y - .045, z + .076, .46, .20, .012);
    box(M.dark, x, y + .14, z + .078, .53, .08, .016);
    for (let i = 0; i < 5; i++) {
      const stripe = box(M.paper, 0, 0, 0, .05, .073, .012);
      transform(stripe, { rotZ: -25, move: [x - .215 + i * .105, y + .14, z + .093] });
    }
    for (let i = 0; i < 2; i++) box(M.accent, x - .045, y - .015 - i * .055, z + .087, .29, .016, .008);
  } else {
    // Capsule, grille, U-shaped yoke and short stand, mounted to a shallow plaque.
    roundedBox(M.accent, x, y, z + .035, .55, .59, .07, .018, soft);
    roundedBox(M.gold, x, y + .075, z + .102, .115, .24, .075, .035, soft);
    for (let i = 0; i < 4; i++) box(M.accent, x, y + .005 + i * .045, z + .145, .075, .012, .009);
    for (const s of [-1, 1]) box(M.paper, x + s * .095, y + .005, z + .105, .02, .19, .025);
    box(M.paper, x, y - .08, z + .105, .21, .025, .025);
    box(M.paper, x, y - .145, z + .105, .025, .12, .025);
    box(M.paper, x, y - .211, z + .105, .17, .025, .025);
  }
}

function flowerBox(M, x, z, w) {
  const width = Math.min(.69, w - .20);
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .33, .37, z + .065, .035, .16, .13);
  }
  box(M.wood, x, .41, z + .13, width, .16, .22);
  box(M.dark, x, .494, z + .13, width - .05, .008, .17);
  for (let i = -1; i <= 1; i++) {
    roundedBox(i ? M.leaf : M.leafLight, x + i * width * .27, .555, z + .13,
      .19, .13, .15, .035, soft);
    cylinder(i % 2 ? M.flower : M.lamp, x + i * width * .27, .63, z + .13,
      .042, .032, { seg: 6, res: 20 });
  }
}

function equipmentCabinet(M, f, kind) {
  const x = f.lr + .40, z = f.front + .17;
  box(M.metal, x, .04, z, .56, .08, .34);
  roundedBox(M.accent, x, .47, z, .52, .78, .34, .02, soft);
  box(M.paper, x, .49, z + .176, .42, .62, .012);
  for (const s of [-1, 1]) box(M.metal, x + s * .22, .49, z + .187, .025, .58, .012);
  for (let i = 0; i < 4; i++) box(M.metal, x, .27 + i * .055, z + .187, .29, .015, .012);
  box(M.gold, x + .15, .55, z + .20, .024, .13, .025);
  label(M.labels, [kind * 128, 64, 128, 32], x, .70, z + .19, .35, .10);
  // The expanded studios have a small tally light on the original front wall.
  box(M.metal, f.ex + 1.13, 3.28, f.front + .04, .24, .14, .08);
  box(M.flower, f.ex + 1.13, 3.28, f.front + .088, .17, .075, .016);
}

export default async function make(row) {
  const f = form(row), kind = 1 // a video production centre: clapperboard badge, camera in the windows;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Expected +z studio entrance');
  const materials = [], M = {};
  const add = (name, value) => { M[name] = materials.length; materials.push({ name, ...value }); };
  add('wall', { color: f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1] });
  add('trim', { color: [1, .94, .79, 1] });
  add('inner', { color: rgba(P.cream) });
  add('stone', { color: [.64, .57, .43, 1] });
  add('lobbyStone', { color: [.79, .71, .53, 1] });
  add('slate', { color: [.122, .178, .202, 1] });
  add('seam', { color: [.16, .224, .24, 1] });
  add('canopy', { color: f.B ? [.29, .39, .17, 1] : [.283, .366, .181, 1] });
  const accents = [[.08, .23, .16, 1], [.065, .21, .28, 1], [.11, .14, .23, 1], [.25, .12, .20, 1]];
  add('accent', { color: accents[kind * 2 + Number(f.B)] });
  add('door', { color: f.B ? [.085, .22, .26, 1] : [.138, .262, .227, 1] });
  add('glass', { color: [.347, .624, .558, 1] });
  add('paper', { color: rgba(P.ivory) });
  add('metal', { color: [.17, .22, .22, 1] });
  add('dark', { color: [.075, .11, .105, 1] });
  add('pipe', { color: [.48, .51, .40, 1] });
  add('gold', { color: [.62, .40, .165, 1] });
  add('lamp', { color: [1, .89, .58, 1] });
  add('pot', { color: rgba(P.clay) });
  add('leaf', { color: [.20, .36, .13, 1] });
  add('leafLight', { color: [.36, .50, .22, 1] });
  add('flower', { color: rgba(P.blush) });
  add('wood', { texture: 2 });
  add('names', { texture: 0 });
  add('labels', { texture: 1 });
  add('rooms', { texture: 3 });
  shell(M, f); roof(M, f);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.165, f.lf, f.ww, 1.23, 0, kind * 2 + i);
  for (let i = 0; i < 3; i++) {
    window(M, f.right, 2.39, f.sz[i], f.sw, .78, 90, kind * 2 + i % 2);
    box(M.canopy, f.right + .073, 2.825, f.sz[i], .146, .055, f.sw + .08);
  }
  entrance(M, f, row, kind); rearDoor(M, f); utilities(M, f);
  const bx = (f.lr + f.right) / 2, bz = f.front + .48;
  bench(M, bx, bz, kind);
  plant(M, f.lx - .26, f.ez - .08, .92);
  plant(M, bx + .88, bz + .05, .8);
  const px = bx, pz = f.front + .032;
  box(M.wood, px, 2.03, pz, .92, .63, .064);
  label(M.labels, [kind * 128, 96, 128, 64], px, 2.03, pz + .039, .84, .54);
  studioBadge(M, f, bx, kind);
  if (f.B) equipmentCabinet(M, f, kind);
  else flowerBox(M, f.wx[0], f.lf, f.ww);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
