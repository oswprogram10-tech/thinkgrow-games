import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld369-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

function form(row) {
  const B = row.short.includes('-b-v1'), kind = row.short.includes('t15-03');
  const cx = B ? .075 : 0;
  const front = row.entrance.z - 2.105;
  const back = -row.d / 2 + (B ? .425 : .225);
  const bw = row.w - (B ? 1 : .85), bd = front - back;
  return { row, B, kind, cx, front, back, bw, bd, cz: (front + back) / 2,
    left: cx - bw / 2, right: cx + bw / 2, edge: row.d / 2,
    canopyCx: 0, bodyTop: 2.72,
    unitW: bw * .587, unitD: bd * .827,
    wx: [cx - bw * .252, cx + bw * .252], ww: bw * .34 };
}

function face(material, points, normal = null) {
  const a = points[1].map((v, i) => v - points[0][i]);
  const b = points[2].map((v, i) => v - points[0][i]);
  const n0 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n0) || 1, n = normal || n0.map(v => v / length), indices = [];
  const reverse = n0.reduce((sum, v, i) => sum + v * n[i], 0) < 0;
  for (let i = 1; i < points.length - 1; i++) indices.push(...(reverse ? [0, i + 1, i] : [0, i, i + 1]));
  allParts().push({ material, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } });
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z', tw = 512, th = 512) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function frontWall(M, f) {
  const z = f.front - .09, bottom = .18, sill = .76, lintel = 2.16;
  const [lx, rx] = f.wx, w = f.ww, dx = f.row.entrance.x, dw = .98;
  const slots = [[lx - w / 2, lx + w / 2], [dx - dw / 2, dx + dw / 2], [rx - w / 2, rx + w / 2]]
    .sort((a, b) => a[0] - b[0]);
  box(M.wall, f.cx, (bottom + sill) / 2, z, f.bw, sill - bottom, .18);
  box(M.wall, f.cx, (lintel + f.bodyTop) / 2, z, f.bw, f.bodyTop - lintel, .18);
  let at = f.left;
  for (const [left, right] of slots) {
    const l = Math.max(f.left, left), r = Math.min(f.right, right);
    if (l > at) box(M.wall, (at + l) / 2, (sill + lintel) / 2, z, l - at, lintel - sill, .18);
    at = Math.max(at, r);
  }
  if (at < f.right) box(M.wall, (at + f.right) / 2, (sill + lintel) / 2, z, f.right - at, lintel - sill, .18);
  // A narrow cream sill line ties the glazing back to the warm masonry facade.
  for (const x of f.wx) box(M.trim, x, sill - .035, f.front + .025, w + .12, .07, .20);
}

function windowDisplay(M, f, x, index) {
  const y = 1.46, h = 1.40, w = f.ww, z = f.front;
  // Flat jade glazing is behind the projecting cream frame; display objects sit well inside the room.
  box(M.glass, x, y, z + .012, w - .12, h - .12, .018);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - .035), y, z + .045, .07, h + .03, .075);
    box(M.trim, x, y + s * (h / 2 - .035), z + .045, w, .07, .075);
  }
  box(M.trim, x, y, z + .078, .035, h - .10, .025);
  box(M.trim, x, y - .045, z + .079, w - .10, .035, .025);
  box(M.wood, x, .98, z - .18, w - .22, .045, .26);
  if ((index + Number(f.B)) % 2 === 0) {
    box(M.dark, x + .22, 1.29, z - .17, .28, .24, .035);
    box(M.screen, x + .22, 1.30, z - .147, .23, .17, .012);
    for (let i = 0; i < 3; i++) {
      const xx = x - .38 + i * .15;
      box([M.gold, M.clay, M.paper][i], xx, 1.18 + (i % 2) * .035, z - .16, .11, .23, .09);
      box(M.accent, xx, 1.24 + (i % 2) * .035, z - .108, .055, .035, .012);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const xx = x - .36 + i * .24;
      box([M.accent, M.clay, M.gold, M.paper][i], xx, 1.16 + (i % 2) * .045, z - .16, .16, .22, .09);
      box(M.paper, xx, 1.21 + (i % 2) * .045, z - .108, .10, .025, .012);
    }
  }
}

function frontDoor(M, f) {
  const x = f.row.entrance.x, facade = f.front, doorZ = f.row.entrance.z - .15;
  // A covered vestibule carries the entrance from the original front-wall opening to the catalog threshold.
  const run = doorZ - facade;
  for (const s of [-1, 1]) {
    const sideX = x + s * .55, centerZ = (facade + doorZ) / 2;
    box(M.glass, sideX, .98, centerZ, .025, 1.48, run - .12);
    box(M.trim, sideX, .91, centerZ, .065, 1.82, .07);
    for (const zz of [facade + .06, doorZ - .06]) box(M.trim, sideX, .98, zz, .07, 1.48, .07);
    box(M.trim, sideX, .08, centerZ, .075, .12, run);
    box(M.trim, sideX, 1.89, centerZ, .075, .12, run);
  }
  for (const s of [-1, 1]) box(M.trim, x + s * .515, 1.08, doorZ - .06, .075, 1.86, .12);
  box(M.trim, x, 2.025, doorZ - .06, 1.10, .075, .12);
  box(M.door, x, 1.065, doorZ - .06, .90, 1.78, .10);
  box(M.glass, x - .18, 1.48, doorZ - .019, .25, .48, .018);
  box(M.doorLine, x + .10, 1.08, doorZ - .019, .026, 1.38, .018);
  box(M.brass, x + .29, 1.08, doorZ - .025, .03, .17, .025);
  for (const y of [1.00, 1.16]) cylinder(M.brass, x + .29, y, doorZ - .022, .022, .014, { axis: 'z', seg: 8, res: 8 });
  // A shallow stone sill sits just inside the threshold to stay within the exact catalog outline.
  box(M.stone, x, .06, doorZ - .11, 1.18, .12, .22);
  box(M.stoneLight, x, .13, doorZ - .14, 1.05, .08, .16);
  box(M.mat, x, .175, doorZ - .14, .70, .012, .10);
  box(M.signBase, x - .73, 1.80, facade + .045, .44, .22, .07);
  atlas(M.labels, [0, 0, 128, 32], x - .73, 1.80, facade + .083, .38, .16, '+z', 256, 128);
  box(M.dark, x + .72, 1.77, facade + .04, .13, .20, .12);
  box(M.lamp, x + .72, 1.77, facade + .108, .09, .14, .025);
}

function sign(M, f) {
  const sw = f.B ? 2.75 : 2.55, sh = .48, y = 3.08, z = f.edge - .001;
  // The Korean station panel stands on the canopy's front lip, above its olive slab.
  box(M.signBase, f.row.entrance.x, y, f.edge - .057, sw, sh, .11);
  atlas(M.sign, [0, (f.kind * 2 + Number(f.B)) * 128, 512, 128],
    f.row.entrance.x, y, z, sw - .11, sh - .08, '+z');
  for (const s of [-1, 1]) box(M.gold, f.row.entrance.x + s * (sw / 2 - .06), y, z - .012, .024, sh - .12, .015);
}

function barrelRoof(M, f) {
  const cx = f.cx, cz = f.cz, radius = f.unitW / 2, halfD = f.unitD / 2;
  const eave = 4.40, rise = f.row.h - eave, bottom = 3.50, steps = 16;
  const arch = [];
  for (let i = 0; i <= steps; i++) {
    const x = -radius + 2 * radius * i / steps;
    const y = eave + rise * Math.sqrt(Math.max(0, 1 - (x * x) / (radius * radius)));
    arch.push({ x: cx + x, y });
  }
  // Cream barrel room: separate end infill and side walls preserve its distinctive arched silhouette.
  for (const s of [-1, 1]) box(M.upper, cx + s * (radius - .07), (bottom + eave) / 2,
    cz, .14, eave - bottom, f.unitD);
  // Four stout cream supports close the short gap between the rooftop room and flat roof deck.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(M.upper, cx + sx * (radius - .07), (2.84 + bottom) / 2,
      cz + sz * (halfD - .13), .14, bottom - 2.84, .16);
  }
  for (const s of [-1, 1]) {
    const z = cz + s * halfD;
    const outline = [
      [cx - radius, bottom, z], [cx + radius, bottom, z],
      ...arch.slice().reverse().map(p => [p.x, p.y, z]),
    ];
    face(M.upper, outline, [0, 0, s]);
  }
  // Smooth, single-piece curved slate skin. Its axis is front-to-back, exactly like the source.
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= steps; i++) {
    const x = -radius + 2 * radius * i / steps;
    const y = arch[i].y;
    const slope = -rise * x / (radius * radius * Math.sqrt(Math.max(.0001, 1 - (x * x) / (radius * radius))));
    const n = [-slope, 1, 0], len = Math.hypot(...n);
    for (const z of [cz + halfD, cz - halfD]) {
      positions.push(cx + x, y, z); normals.push(n[0] / len, n[1] / len, 0);
      uvs.push((i / steps) * f.unitW, (z - (cz - halfD)) / 1.5);
    }
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 2;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  allParts().push({ material: M.slate, positions, normals, uvs, indices,
    box: { min: [cx - radius, eave, cz - halfD], max: [cx + radius, f.row.h, cz + halfD] } });
  // A thin slate edge follows the two end curves without changing the barrel's height or footprint.
  for (const s of [-1, 1]) for (let i = 0; i < steps; i++) {
    const a = arch[i], b = arch[i + 1];
    const midX = (a.x + b.x) / 2, midY = (a.y + b.y) / 2 - .015;
    const z = cz + s * (halfD + .006);
    const edge = box(M.slateEdge, midX, midY, z, Math.hypot(b.x - a.x, b.y - a.y), .012, .035);
    const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    transform(edge, { rotZ: angle, about: [midX, midY, z] });
  }
}

function roofAndUnit(M, f) {
  const roofBack = -f.row.d / 2, roofFront = f.front + .205;
  const roofW = f.row.w - .4, roofD = roofFront - roofBack;
  box(M.slate, 0, 2.78, (roofFront + roofBack) / 2, roofW, .12, roofD);
  box(M.slateEdge, 0, 2.725, roofBack + .04, roofW, .08, .08);
  box(M.slateEdge, 0, 2.725, roofFront - .015, roofW, .08, .07);
  // Modest exposed eaves and seam lines keep the broad flat slate roof plain, not tiled.
  for (const x of [-roofW / 2 + .045, roofW / 2 - .045]) box(M.slateEdge, x, 2.725,
    (roofFront + roofBack) / 2, .075, .08, roofD - .1);
  barrelRoof(M, f);
  // A low rooftop service box and short vent stacks stay well below the original roof crest.
  const z = f.back + .48, x = f.B ? -2.65 : -2.35;
  box(M.dark, x, 2.875, z, .82, .07, .62);
  box(M.acUnit, x, 3.08, z, .72, .36, .52);
  box(M.slateEdge, x, 3.275, z, .77, .035, .56);
  for (let i = 0; i < 5; i++) box(M.dark, x - .22 + i * .11, 3.08, z + .267, .035, .20, .018);
  for (const dx of [.75, 1.18]) {
    const vx = f.B ? 2.35 + dx - .75 : 2.25 + dx - .75;
    box(M.dark, vx, 2.91, f.back + .45, .14, .12, .14);
    cylinder(M.vent, vx, 3.06, f.back + .45, .085, .18, { seg: 8, res: 8 });
    cylinder(M.slateEdge, vx, 3.16, f.back + .45, .12, .035, { seg: 8, res: 8 });
  }
}

function canopy(M, f) {
  const y = 2.78, slab = .12, frontZ = f.edge, depth = frontZ - f.front;
  box(M.canopy, 0, y, (frontZ + f.front) / 2, f.row.w, slab, depth);
  const postXs = [-f.row.w / 2 + .05, f.row.w / 2 - .05];
  if (f.B) postXs.push(-1.55, 1.55);
  for (const x of postXs) {
    const z = frontZ - .055;
    box(M.post, x, 1.36, z, .10, 2.72, .10);
    box(M.gold, x, .055, z, .10, .11, .10);
    box(M.post, x, 2.67, z - .11, .10, .07, .31);
  }
  // Expanded B keeps the original one-sided return canopy, with slim posts under its outer edge.
  if (f.B) {
    const x = f.row.w / 2 - .425, z0 = -f.row.d / 2, z1 = f.front;
    box(M.canopy, x, y, (z0 + z1) / 2, .85, slab, z1 - z0);
    for (const z of [z0 + .12, (z0 + z1) / 2, z1 - .16]) {
      box(M.post, f.row.w / 2 - .05, 1.36, z, .10, 2.72, .10);
      box(M.gold, f.row.w / 2 - .05, .055, z, .10, .11, .10);
    }
  }
  // Three small warm recessed luminaires under the broad, solid olive slab.
  for (const x of [-f.row.w * .28, 0, f.row.w * .28]) {
    box(M.dark, x, 2.713, f.front + depth * .56, .38, .025, .21);
    box(M.lamp, x, 2.694, f.front + depth * .56, .28, .012, .14);
  }
}

function bench(M, x, z, width = 1.15) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .20, z, .055, .40, .27);
    box(M.dark, x + s * width * .36, .53, z - .10, .04, .40, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .41, z - .09 + i * .09, width, .05, .075);
  box(M.wood, x, .61, z - .10, width, .07, .035);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.gold, x, .265 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 8 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, xx = x + Math.cos(a) * .07 * scale, zz = z + Math.sin(a) * .06 * scale;
    box(M.stem, xx, .41 * scale, zz, .02, .23 * scale, .02);
    const leaf = roundedBox(i % 2 ? M.leafLight : M.leaf, xx, .52 * scale, zz,
      .18 * scale, .14 * scale, .13 * scale, .035 * scale, soft);
    void leaf;
  }
}

function sideDetails(M, f) {
  // AC case and fan on the right masonry wall; short brackets visibly meet the shell.
  const ax = f.right + .16, az = f.cz + .38, ay = 1.82;
  for (const s of [-1, 1]) box(M.dark, f.right + .04, ay - .18, az + s * .22, .13, .045, .055);
  roundedBox(M.acUnit, ax, ay, az, .30, .52, .68, .025, soft);
  cylinder(M.dark, ax + .158, ay, az - .08, .16, .018, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.steel, ax + .17, ay, az - .08, .055, .015, { axis: 'x', seg: 8, res: 8 });
  for (let i = 0; i < 5; i++) box(M.steel, ax + .158, ay - .16 + i * .08, az + .20, .018, .025, .36);
  // Rain leaders hug the back corners; their elbows meet the ground without widening the footprint.
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .12), z = f.back + .025;
    cylinder(M.pipe, x, 1.40, z, .035, 2.65, { seg: 8, res: 8 });
    cylinder(M.pipe, x, .11, z + .10, .035, .20, { axis: 'z', seg: 8, res: 8 });
    for (const y of [.48, 1.5, 2.55]) box(M.dark, x, y, z + .025, .085, .03, .05);
  }
  // One compact timetable panel on the left end wall, turned toward the street.
  box(M.signBase, f.left - .018, 1.62, f.cz + .43, .09, .78, 1.02);
  atlas(M.labels, [128, 64, 128, 32], f.left - .067, 1.62, f.cz + .43, .69, .50, '+x', 256, 128);
  // A small equipment identification plate sits flush on the otherwise solid rear wall.
  box(M.signBase, f.cx, 1.80, f.back - .035, .86, .28, .06);
  atlas(M.labels, [128, 32, 128, 32], f.cx, 1.80, f.back - .068, .76, .20, '-z', 256, 128);
}

function streetDetails(M, f) {
  const z = f.edge - .57;
  // A narrow covered approach links the recessed door steps to the catalog entrance edge.
  const pathStart = f.front + .60, pathEnd = f.edge - .12;
  box(M.stoneLight, f.row.entrance.x, .035, (pathStart + pathEnd) / 2,
    1.20, .07, pathEnd - pathStart);
  const stairStart = f.row.entrance.z - .79;
  for (let i = 0; i < 3; i++) {
    const h = .08 * (i + 1), zz = stairStart + i * .20;
    box(i === 1 ? M.stone : M.stoneLight, f.row.entrance.x, h / 2, zz,
      .96, h, .20);
  }
  for (const zz of [pathStart + .18, pathEnd - .18]) {
    box(M.stone, f.row.entrance.x, .074, zz, .84, .012, .035);
  }
  bench(M, f.B ? -2.35 : -2.15, z, f.B ? 1.28 : 1.16);
  plant(M, -f.row.w * .39, f.edge - .42, .84);
  plant(M, f.row.w * .39, f.edge - .42, .84);
  // Route leaflet stand near the door, kept clear of the step and canopy posts.
  const x = f.kind ? f.row.entrance.x + 1.18 : f.row.entrance.x - 1.22;
  box(M.dark, x, .39, f.edge - .62, .36, .78, .25);
  box(M.signBase, x, .94, f.edge - .62, .40, .34, .08);
  atlas(M.labels, [0, f.kind ? 64 : 32, 128, 32], x, .94, f.edge - .572, .35, .26, '+z', 256, 128);
  for (let i = 0; i < 3; i++) box([M.gold, M.clay, M.accent][i],
    f.cx - .58 + i * .18, .23, f.edge - .28, .14, .22 + (i % 2) * .04, .15);
}

function materialsFor(f) {
  const materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: `bld369-${key}`, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('upper', f.B ? [.97, .90, .73, 1] : [.95, .88, .70, 1]);
  add('trim', f.B ? [.96, .91, .78, 1] : [.96, .91, .76, 1]);
  add('stone', [.59, .52, .41, 1]); add('stoneLight', [.75, .68, .54, 1]);
  add('floor', [.69, .59, .43, 1]); add('slate', [.1221, .1779, .2016, 1]);
  add('slateEdge', [.105, .15, .17, 1]);
  add('canopy', f.B ? [.20, .34, .14, 1] : [.30, .40, .17, 1]);
  add('post', f.B ? [.57, .35, .16, 1] : [.62, .40, .17, 1]);
  add('door', f.B ? [.055, .17, .29, 1] : (f.kind ? [.09, .23, .18, 1] : [.08, .22, .30, 1]));
  add('doorLine', [.64, .40, .15, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('signBase', f.B ? [.10, .24, .30, 1] : (f.kind ? [.15, .30, .22, 1] : [.13, .27, .20, 1]));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [.48, .30, .17, 1]); add('dark', rgba(P.charcoal, .43));
  add('brass', rgba(P.brass, .78)); add('gold', [.70, .49, .20, 1]);
  add('steel', rgba(P.steel, .52)); add('acUnit', [.65, .72, .68, 1]);
  add('pipe', [.31, .43, .37, 1]); add('vent', [.31, .37, .36, 1]);
  add('lamp', rgba(P.butter)); add('mat', [.18, .26, .22, 1]);
  add('screen', [.28, .57, .69, 1]); add('paper', rgba(P.cream));
  add('accent', f.B ? [.30, .20, .14, 1] : (f.kind ? [.42, .23, .15, 1] : [.73, .47, .20, 1]));
  add('clay', [.70, .34, .20, 1]); add('leaf', [.16, .34, .15, 1]);
  add('leafLight', [.30, .49, .20, 1]); add('stem', [.26, .36, .17, 1]);
  add('pot', f.B ? [.25, .35, .44, 1] : [.68, .34, .22, 1]);
  return { materials, M };
}

export async function makeStation(row) {
  const f = form(row), { materials, M } = materialsFor(f);
  // Shallow foundation and a continuous finished floor; the original's four enclosed walls remain closed.
  box(M.stone, f.cx, .08, f.cz, f.bw + .10, .16, f.bd + .10);
  box(M.floor, f.cx, .185, f.cz, f.bw - .34, .025, f.bd - .34);
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - .09), (f.bodyTop + .18) / 2,
    f.cz, .18, f.bodyTop - .18, f.bd);
  box(M.wall, f.cx, (f.bodyTop + .18) / 2, f.back + .09, f.bw, f.bodyTop - .18, .18);
  frontWall(M, f);
  for (let i = 0; i < f.wx.length; i++) windowDisplay(M, f, f.wx[i], i);
  frontDoor(M, f);
  roofAndUnit(M, f);
  canopy(M, f);
  sign(M, f);
  sideDetails(M, f);
  streetDetails(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
