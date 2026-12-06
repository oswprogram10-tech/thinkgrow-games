import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld453-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Measured from all three originals. Main ridges run left-right; the third
// building has two independent blocks and a very narrow solid side passage.
function form(row, kind) {
  if (kind === 3) {
    const bw = row.w - .4, frontZ = row.d / 2 - .44, backZ = -row.d / 2 + .245;
    return [
      { x: 0, z: frontZ - .825, w: bw, d: 1.65, e: 3.68, r: 4.38, floors: 2 },
      { x: 0, z: backZ + .7, w: bw, d: 1.4, e: 2.38, r: 3.03, floors: 1 },
      { x: bw / 2 - .23, z: -.28, w: .4, d: 1.6, e: 1.98, r: 2.18, floors: 0 },
    ];
  }
  const main = { x: row.entrance.x, z: -.2125, w: 2.8, d: row.d - .915,
    e: 3.68, r: 4.38, floors: 2 };
  return kind === 2 ? [main,
    { x: row.w / 2 - .95, z: .7375, w: 1.5, d: 2.2, e: 3.18, r: 3.88, floors: 2 },
  ] : [main];
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(M, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * rh : u + n * rw) / 256);
}

function foliage(mat, x, y, z, rx, ry, rz) {
  // An inexpensive smooth-normal octahedron, with no overlapping dark boxes.
  const points = [[0, -1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, 1, 0]];
  allParts().push({ material: mat,
    positions: points.flatMap(p => [x + p[0] * rx, y + p[1] * ry, z + p[2] * rz]),
    normals: points.flat(), uvs: points.flatMap(p => [.5 + p[0] / 2, .5 + p[1] / 2]),
    indices: [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 1],
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function roof(M, u, capTop) {
  const w = u.w + .4, d = u.d + .4, xl = u.x - w / 2, xr = u.x + w / 2;
  const back = u.z - d / 2, front = u.z + d / 2, e = u.e;
  // Flat original slate, including both solid dark gable ends and their 10 cm skirt.
  face(M.roof, [[xl, e, front], [xr, e, front], [xr, u.r, u.z], [xl, u.r, u.z]]);
  face(M.roof, [[xr, e, back], [xl, e, back], [xl, u.r, u.z], [xr, u.r, u.z]]);
  face(M.roof, [[xl, e, back], [xl, e - .1, back], [xl, e - .1, front], [xl, e, front], [xl, u.r, u.z]]);
  face(M.roof, [[xr, e, front], [xr, e - .1, front], [xr, e - .1, back], [xr, e, back], [xr, u.r, u.z]]);
  face(M.roof, [[xl, e - .1, back], [xr, e - .1, back], [xr, e - .1, front], [xl, e - .1, front]]);
  for (const z of [back, front]) box(M.roof, u.x, e - .05, z, w, .12, .09);
  cylinder(M.roof, u.x, capTop - .05, u.z, .05, w, { axis: 'x', seg: 8, res: 8 });
}

function shell(M, u, capTop) {
  box(M.stone, u.x, .09, u.z, u.w + .15, .18, u.d + .15);
  box(M.wall, u.x, (.18 + u.e) / 2, u.z, u.w, u.e - .18, u.d);
  roof(M, u, capTop);
  const front = u.z + u.d / 2, back = u.z - u.d / 2;
  for (const s of [-1, 1]) box(M.post, u.x + s * u.w / 2, (.18 + u.e) / 2, front + .014, .07, u.e - .18, .07);
  for (const y of [.21, (.18 + u.e) / 2 + .03, u.e + .03]) box(M.post, u.x, y, front + .025, u.w, .06, .06);
  // Original back-face vertical battens remain individual 25 mm pieces.
  for (let x = u.x - u.w / 2; x < u.x + u.w / 2 - .1; x += .21) {
    local(x, (.18 + u.e) / 2, back, 180, () => {
      rail(M.batten, 0, 0, .015, .025, u.e - .18, .03, true);
    });
  }
}

// Small lattice rails have a visible front and both sides; their ends and backs
// are buried in the existing frame. This retains the original 22 mm thickness
// without spending six box faces on every shoji bar.
function rail(mat, x, y, z, w, h, d, vertical) {
  const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2;
  const back = z - d / 2, front = z + d / 2;
  face(mat, [[l, b, front], [r, b, front], [r, t, front], [l, t, front]]);
  if (vertical) {
    face(mat, [[l, b, back], [l, b, front], [l, t, front], [l, t, back]]);
    face(mat, [[r, b, front], [r, b, back], [r, t, back], [r, t, front]]);
  } else {
    face(mat, [[l, t, front], [r, t, front], [r, t, back], [l, t, back]]);
    face(mat, [[l, b, back], [r, b, back], [r, b, front], [l, b, front]]);
  }
}

function window(M, x, y, z, w, h, angle, contents = 0) {
  local(x, y, z, angle, () => {
    const iw = w - .13, ih = h - .13;
    box(M.trim, 0, 0, .03, w, h, .075);
    // Warm amber glazing is opaque and completely flat, as in the original GLB.
    box(M.glass, 0, 0, .077, iw, ih, .036);
    if (contents) {
      for (const s of [-1, 1]) box(M.curtain, s * (iw / 2 - .027), .01, .099, .043, ih - .05, .008);
      box(M.batten, 0, -ih / 2 + .065, .1, iw - .025, .025, .01);
      if (contents === 1) {
        box(M.clay, -iw * .18, -ih / 2 + .135, .105, .09, .12, .012);
        foliage(M.leaf, -iw * .18, -ih / 2 + .25, .108, .085, .11, .012);
      } else {
        for (let i = 0; i < 3; i++) box(i % 2 ? M.sage : M.blush,
          -iw * .14 + i * .06, -ih / 2 + .13, .107, .045, .12 + i % 2 * .035, .012);
      }
    }
    for (let i = 0; i <= 4; i++) {
      rail(M.batten, -iw / 2 + iw * i / 4, 0, .107, .022, ih, .024, true);
      rail(M.batten, 0, -ih / 2 + ih * i / 4, .110, iw, .022, .024, false);
    }
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function windows(M, u, kind, index) {
  if (!u.floors) return;
  const front = u.z + u.d / 2, back = u.z - u.d / 2, ww = .19 * u.w + .13;
  const sw = Math.min(.6, u.d * .2) + .13;
  for (let floor = 0; floor < u.floors; floor++) {
    const lift = floor * (u.e - .18) / u.floors;
    // The corner wing's front is solid plaster: its windows are only on the
    // sides and back. Keep the original quiet face above its separate door.
    if (!(kind === 2 && index === 1)) for (const s of [-1, 1]) window(M,
      u.x + s * u.w * .28, 1.185 + lift, front, ww, .91, 0,
      index === 0 && floor === 1 ? (s < 0 ? 1 : 2) : 0);
    for (const s of [-1, 1]) for (const q of [-1, 1]) window(M,
      u.x + s * u.w / 2, 1.145 + lift, u.z + q * .27 * u.d, sw, .83, s * 90,
      floor === 0 && q === 1 && (kind === 1 || index === 0) ? 1 : 0);
  }
  for (const s of [-1, 1]) window(M, u.x + s * .25 * u.w, 1.22, back, ww, .78, 180);
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.clay, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.clay, x, floor + .235 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .255 * scale, z, .12 * scale, .012, { seg: 8, res: 8 });
  box(M.post, x, floor + .38 * scale, z, .02, .26 * scale, .02);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .065 * scale,
      floor + (.4 + i * .035) * scale, z + Math.sin(a) * .065 * scale, .13 * scale, .13 * scale, .09 * scale);
  }
}

function bench(M, x, z, w = .72, floor = 0) {
  for (const s of [-1, 1]) box(M.post, x + s * w * .34, floor + .175, z, .055, .35, .22);
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .375, z - .085 + i * .085, w, .05, .07);
}

function lantern(M, x, y, z) {
  box(M.post, x, y, z + .03, .07, .2, .06);
  roundedBox(M.lamp, x, y, z + .105, .12, .2, .13, .017, soft);
  for (const yy of [-.11, .11]) box(M.dark, x, y + yy, z + .105, .17, .03, .17);
  for (const s of [-1, 1]) box(M.post, x + s * .055, y, z + .176, .016, .2, .016);
}

function flowerBox(M, u, kind) {
  const x = u.x + (kind === 2 ? -1 : 1) * .28 * u.w;
  const z = u.z + u.d / 2, y = 2.32;
  // Brackets meet the wall; the shallow trough tucks directly under the
  // original sill without hiding a lattice or increasing the footprint.
  for (const s of [-1, 1]) box(M.post, x + s * .18, y - .025, z + .05, .035, .17, .1);
  box(M.clay, x, y, z + .12, .53, .16, .15);
  box(M.soil, x, y + .083, z + .12, .47, .006, .11);
  for (let i = -1; i <= 1; i++) {
    foliage(i ? M.leaf : M.leafLight, x + i * .17, y + .13, z + .12, .105, .09, .065);
    foliage(kind === 2 ? M.lamp : M.blush, x + i * .17, y + .205, z + .13, .045, .045, .035);
  }
}

function door(M, x, wallZ, end, width = .72, floor = .18, stepEnd = end) {
  const h = 1.4, z = end - .052;
  // A timber-sided doorway reaches the interaction edge under the original
  // canopy, with solid dark jambs instead of a glass vestibule.
  for (const s of [-1, 1]) box(M.door, x + s * (width / 2 + .035), floor + h / 2 + .06,
    (wallZ + z) / 2, .07, h + .12, Math.max(.08, z - wallZ));
  box(M.post, x, floor + h + .085, (wallZ + z) / 2, width + .14, .05, Math.max(.08, z - wallZ));
  box(M.door, x, floor + h / 2, z, width, h, .06);
  for (const s of [-1, 0, 1]) box(M.batten, x + s * width * .3, floor + h / 2, z + .037, .018, h - .2, .012);
  box(M.brass, x + width * .29, floor + .71, z + .068, .025, .17, .025);
  for (const yy of [.65, .77]) box(M.brass, x + width * .29, floor + yy, z + .051, .025, .02, .04);
  box(M.stone, x, .04, stepEnd - .16, width + .2, .08, .32);
  box(M.trim, x, .115, end - .13, width + .12, .07, .26);
  box(M.stone, x, .165, z - .01, width + .08, .03, .1);
}

function frontDetails(M, u, row, kind) {
  const front = u.z + u.d / 2, x = row.entrance.x;
  const canopyFront = kind === 3 ? row.d / 2 - .045 : row.d / 2;
  const canopyW = u.w + .2, canopyZ = canopyFront - .3;
  box(M.roof, u.x, 1.71, canopyZ, canopyW, .12, .6);
  // Original 45 x 70 mm front screen, now connected to its sill and lintel.
  for (let xx = u.x - 1.2; xx < u.x + 1.23; xx += .14) {
    if (Math.abs(xx - x) < .44) continue;
    box(M.door, xx, .925, front + (kind === 3 ? .025 : .3), .045, 1.15, .07);
  }
  for (const s of [-1, 1]) {
    const cx = x + s * .85, z = front + (kind === 3 ? .025 : .3);
    box(M.door, cx, .32, z, .76, .06, .07);
    box(M.door, cx, 1.53, z, .76, .06, .07);
    box(M.post, u.x + s * (u.w / 2 - .035), .915, canopyFront - .32, .07, 1.47, .07);
  }
  door(M, x, front, row.d / 2 - .035, .72, .18, row.d / 2);
  lantern(M, x + .45, 1.365, row.d / 2 - .2);
  box(M.post, x - .50, 1.36, row.d / 2 - .0595, .29, .16, .055);
  atlas(M, [2 + (kind - 1) * 86, 146, 80, 34], x - .50, 1.36, row.d / 2 - .028, .26, .12);
  box(M.post, u.x, 2.035, front + .035, Math.min(2.48, u.w - .22), .32, .07);
  atlas(M, [2, 2 + (kind - 1) * 48, 252, 44], u.x, 2.035, front + .076,
    Math.min(2.40, u.w - .3), .265);
  // Street-life stays in the narrow original eave footprint, off the threshold.
  const pz = row.d / 2 - .17;
  plant(M, u.x - 1.15, pz, .67);
  bench(M, u.x + .93, pz - .005, .69);
  box(M.post, x - .63, .82, front + .055, .24, .26, .11);
  box(M.brass, x - .63, .88, front + .115, .16, .018, .014);
  if (kind === 3) for (const s of [-1, 1]) {
    // Pale lower handrails are distinctive on the courtyard house.
    box(M.trim, u.x + s * .85, .65, front + .09, .76, .07, .08);
  }
}

function utilities(M, u, row, kind) {
  const back = u.z - u.d / 2;
  // Wall-mounted AC on the clear rear face; no new object sits on a roof.
  local(u.x + .06, 2.02, back - .03, 180, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .22, -.225, .075, .035, .035, .15);
      box(M.dark, s * .22, -.15, .02, .035, .17, .04);
    }
    roundedBox(M.trim, 0, 0, .085, .65, .41, .17, .022, soft);
    cylinder(M.dark, -.11, 0, .179, .135, .014, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.11, 0, .19, .045, .014, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.11, i * .045, .205, .22, .012, .012);
    for (let i = 0; i < 4; i++) box(M.pipe, .205, -.12 + i * .075, .178, .12, .016, .012);
    box(M.trim, .355, -.26, .02, .035, .37, .04);
  });
  // Attached gutter and drainpipes stay below the eaves and inside the overhang.
  for (const x of [u.x - u.w / 2 + .10, u.x + u.w / 2 - .10]) {
    cylinder(M.pipe, x, (u.e + .12) / 2, back - .08, .027, u.e - .12, { seg: 8, res: 8 });
    for (const y of [.4, 1.8, u.e - .15]) box(M.dark, x, y, back - .04, .065, .025, .09);
    box(M.pipe, x, u.e - .08, back - .15, .055, .055, .16);
  }
  box(M.roof, u.x, u.e - .1, back - .16, u.w + .17, .06, .08);
  for (let i = 0; i < 2; i++) {
    const x = u.x - .2 + i * .36, z = back - .12;
    roundedBox(i ? M.sage : M.accent, x, .21, z, .28, .42, .20, .018, soft);
    box(M.dark, x, .438, z, .30, .036, .22);
    atlas(M, [i * 128 + 2, 184, 124, 32], x, .25, z - .106, .24, .09, '-z');
  }
  if (kind === 2) {
    const wingX = row.w / 2 - .95, wingFront = 1.8375;
    door(M, wingX, wingFront, wingFront + .21, .45);
    lantern(M, wingX + .36, 1.39, wingFront);
  }
}

function courtyard(M) {
  // The original open court, its floor, plant and solid right-hand connector.
  box(M.court, 0, .03, -.31, 2.6, .06, 1);
  cylinder(M.clay, .6, .185, -.31, .18, .23, { seg: 8, res: 8 });
  cylinder(M.clay, .6, .285, -.31, .19, .035, { seg: 8, res: 8 });
  cylinder(M.soil, .6, .307, -.31, .16, .008, { seg: 8, res: 8 });
  foliage(M.leaf, .6, .5, -.31, .32, .2, .32);
  foliage(M.leafLight, .48, .53, -.27, .17, .14, .18);
  foliage(M.leaf, .73, .52, -.4, .17, .16, .17);
  bench(M, -.62, -.08, .82, .06);
  for (const z of [-.58, -.28, .02]) box(M.trim, -.15, .073, z, .33, .026, .22);
  local(0, 0, -.91, 0, () => {
    door(M, 0, 0, .16);
    lantern(M, .52, 1.46, 0);
  });
}

function verify(row) {
  const target = [row.w, row.h, row.d], parts = allParts().filter(p => !p.decal);
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6) {
      throw Error(`Machiya exact axis ${k}: ${min} .. ${max}; target ${target[k]}`);
    }
  }
  const count = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (count > 10000) throw Error(`Machiya point budget ${count}`);
}

export default async function make(row) {
  const kind = Number(row.short.slice(-3)), units = form(row, kind), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 2 ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('glass', [.89627, .80695, .5972, 1]);
  add('post', [.18447, .08228, .04231, 1]); add('batten', [.61721, .40198, .16513, 1]);
  add('door', kind === 2 ? [.33, .12, .055, 1] : [.31399, .13563, .06301, 1]);
  add('brass', [.65837, .43966, .14703, 1]); add('court', [.70838, .57112, .36625, 1]);
  add('dark', rgba(P.charcoal, .28)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .38));
  add('accent', kind === 2 ? [.27, .10, .075, 1] : [.09, .23, .17, 1]);
  add('sage', rgba(P.sage, .58)); add('blush', rgba(P.blush, .8));
  add('curtain', rgba(kind === 2 ? P.blush : P.cream)); add('lamp', rgba(P.butter));
  add('clay', [.48515, .15896, .08866, 1]); add('soil', rgba(WOODS.walnut.base, .19));
  add('leaf', [.28315, .36625, .18116, 1]); add('leafLight', rgba(P.mint, .55));
  add('wood', [1, 1, 1, 1], { texture: 1 }); add('art', [1, 1, 1, 1], { texture: 0 });

  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Expected front-facing machiya entrance');
  units.forEach((u, i) => {
    shell(M, u, i === 0 ? row.h : u.r + .0683);
    windows(M, u, kind, i);
  });
  frontDetails(M, units[0], row, kind);
  flowerBox(M, units[0], kind);
  utilities(M, kind === 3 ? units[1] : units[0], row, kind);
  if (kind === 3) courtyard(M);
  verify(row);
  // First comparison: the default .55 bake made the nested roofs and shoji
  // much darker than the originals. Preserve their colours with a light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
