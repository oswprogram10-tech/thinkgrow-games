import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { apartmentAtlas } from './_bundle-bld470-art.mjs';

const rgba = c => [...c.map(v => v / 255), 1];
const soft = { seg: 1, res: 10 };

// Source measurements are relative to the main 5.60 x 3.50 masonry block.
// The bounding footprint also includes A's exposed stairs / B's left porch.
export function form(row) {
  const twin = row.short.includes('-003-');
  const cx = twin ? row.w / 2 - 3.125 : -row.w / 2 + 3;
  const cz = -row.d / 2 + 1.95;
  return { twin, cx, cz, floors: twin ? 4 : 3, top: row.h - .28,
    left: cx - 2.8, right: cx + 2.8, front: cz + 1.75, back: cz - 1.75,
    wx: [-1.68, -.56, .56, 1.68].map(x => x + cx),
    wz: [cz - 3.5 / 6, cz + 3.5 / 6] };
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  if ([0, 1, 2].some(k => p.box.max[k] === p.box.min[k])) p.decal = true;
  allParts().push(p);
  return p;
}

function label(M, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.labels, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 512, (v + rh) / 256, (u + rw) / 512, (v + rh) / 256,
    (u + rw) / 512, v / 256, u / 512, v / 256];
  return p;
}

// Inexpensive real relief: front ring, outer returns, and 35 mm glazing bars.
// The source's 65 mm borders and 70 x 190 mm projecting sills are retained.
function ring(material, w, h, border, rear, front) {
  const outer = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const inner = outer.map(([x, y]) => [x - Math.sign(x) * border, y - Math.sign(y) * border]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = outer[i], b = outer[j], c = inner[j], d = inner[i];
    face(material, [[...a, front], [...b, front], [...c, front], [...d, front]]);
    face(material, [[...a, rear], [...b, rear], [...b, front], [...a, front]]);
  }
}

function reliefBar(material, x, y, z, w, h, depth = .024) {
  face(material, [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]]);
  if (h > w) {
    for (const s of [-1, 1]) {
      const points = [[x + s * w / 2, y - h / 2, z - depth],
        [x + s * w / 2, y + h / 2, z - depth], [x + s * w / 2, y + h / 2, z],
        [x + s * w / 2, y - h / 2, z]];
      face(material, s > 0 ? points : points.reverse());
    }
  } else {
    for (const s of [-1, 1]) {
      const points = [[x - w / 2, y + s * h / 2, z - depth], [x + w / 2, y + s * h / 2, z - depth],
        [x + w / 2, y + s * h / 2, z], [x - w / 2, y + s * h / 2, z]];
      face(material, s > 0 ? points.reverse() : points);
    }
  }
}

function roomGlimpse(M, w, h, scene) {
  // The original panes are opaque jade, not transparent. Flat, quiet curtain
  // and sill silhouettes leave most of each pane in its original clean colour.
  for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .025), .01, .095, .04, h - .025, '+z');
  if (scene % 4 === 0) {
    decal(M.pot, w * .27, -h / 2 + .06, .098, .075, .085, '+z');
    face(M.leaf, [[w * .27 - .065, -h / 2 + .12, .099], [w * .27, -h / 2 + .23, .099],
      [w * .27 + .06, -h / 2 + .12, .099]]);
  } else if (scene % 4 === 1) {
    for (let i = 0; i < 3; i++) decal([M.wood, M.accent, M.butter][i],
      w * .15 + i * .055, -h / 2 + .07 - i * .008, .098, .042, .12 - i * .016, '+z');
  }
}

function window(M, x, y, z, w, h, angle, scene, stair = false) {
  local(x, y, z, angle, () => {
    ring(M.trim, w, h, .065, .012, .108);
    decal(M.glass, 0, 0, .09, w - .13, h - .13, '+z');
    roomGlimpse(M, w - .13, h - .13, scene);
    reliefBar(M.trim, 0, 0, .127, .035, h - .13);
    reliefBar(M.trim, 0, -.0475, .127, w - .13, .035);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    if (stair) decal(M.butter, w * .22, h * .22, .101, .025, .09, '+z');
  });
}

function parapet(M, x, z, w, d, top) {
  box(M.roof, x, top + .065, z, w, .13, d);
  // The four original thin cream parapets have disjoint corner faces.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * w / 2, top + .14, z, .1, .28, d - .1);
    box(M.wall, x, top + .14, z + s * d / 2, w + .1, .28, .1);
  }
}

function shell(M, f) {
  box(M.stone, f.cx, .08, f.cz, 5.68, .16, 3.58);
  // Closed, full-height masonry on every original face.
  box(M.wall, f.cx, (.16 + f.top) / 2, f.cz, 5.6, f.top - .16, 3.5);
  for (let floor = 1; floor < f.floors; floor++) box(M.trim, f.cx, .1625 + floor * 1.65, f.cz, 5.69, .075, 3.59);
  parapet(M, f.cx, f.cz, 5.9, 3.8, f.top);
  let scene = 0;
  for (let floor = 0; floor < f.floors; floor++) {
    const y = 1.04 + floor * 1.65;
    for (const x of f.wx) {
      window(M, x, y, f.back, .79, .9, 180, scene++);
      if (!(f.twin && floor === 0 && Math.abs(x - f.cx) < 1)) window(M, x, y, f.front, .79, .9, 0, scene++);
    }
    for (const z of f.wz) {
      window(M, f.left, y, z, .73, .9, -90, scene++);
      window(M, f.right, y, z, .73, .9, 90, scene++);
    }
  }
}

function stairTowers(M, f) {
  for (const side of [-1, 1]) {
    const x = f.cx + side * 2.5, z = f.front + .15;
    box(M.stone, x, .08, z, .93, .16, 1.28);
    box(M.accent, x, (.16 + f.top) / 2, z, .85, f.top - .16, 1.2);
    for (let floor = 1; floor < f.floors; floor++) box(M.trim, x, .1625 + floor * 1.65, z, .94, .075, 1.29);
    parapet(M, x, z, 1.15, 1.5, f.top);
    // Retain the little solid cream caps seen on both original towers.
    box(M.trim, x, f.top + .19, z, .95, .18, 1.3);
    for (let floor = 0; floor < f.floors; floor++) {
      if (side === -1 && floor === 0) continue; // the original porch door covers this pane
      window(M, x, 1.015 + floor * 1.65, z + .6, .48, 1.03, 0, floor + 1, true);
    }
  }
}

function exposedStairs(M, f) {
  const x = f.cx + 3.5, lastZ = f.front - .455;
  // Preserve both original flights, including their different starts and rises.
  for (const [count, rise] of [[10, 1.81 / 10], [18, 3.46 / 18]]) {
    const firstZ = lastZ + (count - 1) * .19;
    for (let i = 0; i < count; i++) {
      const z = firstZ - i * .19, h = rise + .02, y = h / 2 + i * rise;
      box(M.stone, x, y, z, .85, h, .215);
      // Narrow nosings add readable tread edges without a texture.
      box(M.trim, x, y + h / 2 + .003, z + .086, .79, .012, .024);
    }
    const railStart = firstZ + .095, railEnd = lastZ - .095;
    const railRise = count * rise, run = railStart - railEnd;
    const angle = -Math.atan2(run, railRise) * 180 / Math.PI;
    for (const s of [-1, 1]) {
      const rx = x + s * .425;
      const rail = cylinder(M.accent, rx, .6 + railRise / 2, (railStart + railEnd) / 2,
        .025, Math.hypot(railRise, run), { seg: 6, res: 10 });
      transform(rail, { rotX: angle, about: [rx, .6 + railRise / 2, (railStart + railEnd) / 2] });
      for (let i = 0; i < count; i += 3) {
        const z = firstZ - i * .19, base = (i + 1) * rise + .01;
        const head = .6 + (railStart - z) / run * railRise;
        box(M.accent, rx, (base + head) / 2, z, .03, head - base, .03);
      }
      // Slender connected stringers support the existing open stair treads.
      const beamY = .045 + (railRise - .11) / 2, beamRun = firstZ - lastZ;
      const beam = box(M.stone, rx, beamY, (firstZ + lastZ) / 2,
        .045, .065, Math.hypot(railRise - .11, beamRun));
      transform(beam, { rotX: Math.atan2(railRise - .11, beamRun) * 180 / Math.PI,
        about: [rx, beamY, (firstZ + lastZ) / 2] });
    }
    box(M.stone, (f.right + x + .425) / 2, count * rise - .03, lastZ,
      x + .425 - f.right, .1, .215);
  }
}

function entrance(M, f, x, wallZ, primary) {
  local(x, 0, wallZ, 0, () => {
    // Keep the leaf in the house wall. Only two 65 mm posts occupy the porch.
    box(M.trim, 0, .87, .06, .98, 1.42, .08);
    box(M.door, 0, .81, .125, .82, 1.3, .06);
    for (const s of [-1, 0, 1]) box(M.brass, s * .246, .81, .164, .018, 1.1, .012);
    box(M.brass, .246, .8275, .205, .032, .035, .07);
    decal(M.glass, -.12, 1.175, .175, .16, .28, '+z');
    box(M.stone, 0, .04, .28, 1.34, .08, .5);
    box(M.trim, 0, .115, .16, 1.05, .07, .28);
    box(M.dark, 0, .154, .19, .67, .008, .18);
    for (const s of [-1, 1]) box(M.trim, s * .53, .82, .59, .065, 1.64, .065);
    const canopy = box(M.canopy, 0, 1.69, .36, 1.42, .1, .72);
    // Replace the front face with a disjoint fascia and its printed inset.
    // B's canopy nose is the catalog boundary: no decal may project beyond it.
    canopy.indices = canopy.indices.filter((_, i) => i < 12 || i >= 18);
    const fascia = (mat, l, r, b, t) => face(mat,
      [[l, b, .72], [r, b, .72], [r, t, .72], [l, t, .72]]);
    fascia(M.trim, -.71, .71, 1.64, 1.658);
    fascia(M.canopy, -.71, -.585, 1.658, 1.74);
    fascia(M.canopy, .585, .71, 1.658, 1.74);
    fascia(M.canopy, -.585, .585, 1.658, 1.6615);
    fascia(M.canopy, -.585, .585, 1.7325, 1.74);
    label(M, [256, f.twin ? 154 : 128, 256, 24], 0, 1.697, .72, 1.17, .071);
    label(M, [384, 180, 128, 36], 0, 1.495, .105, .52, .11);
    // Wall mounted: connected backplate, warm diffuser, little rain cap.
    const lampX = primary && f.twin ? .34 : -.62;
    box(M.metal, lampX, 1.41, .049, .11, .16, .098);
    box(M.lamp, lampX, 1.41, .105, .075, .105, .014);
    box(M.metal, lampX, 1.5, .073, .16, .025, .146);
    if (primary) {
      box(M.accent, -.37, 1.31, .12, .2, .14, .04);
      label(M, [f.twin ? 128 : 0, 128, 128, 48], -.37, 1.31, .145, .19, .115);
    }
  });
}

function signAndMail(M, f) {
  const x = f.twin ? f.cx : f.cx - .4;
  const signY = f.twin ? 1.97 : 1.625;
  roundedBox(M.accent, x, signY, f.front + .034, 2.12, .235, .068, .013, soft);
  label(M, [0, f.twin ? 64 : 0, 512, 64], x, signY, f.front + .074, 2.03, .202);
  const mailX = f.twin ? f.cx - 1.05 : f.cx + .8;
  roundedBox(M.wood, mailX, .68, f.front + .075, .27, .33, .15, .012, soft);
  box(M.dark, mailX, .757, f.front + .157, .205, .027, .014);
  label(M, [0, 180, 128, 36], mailX, .652, f.front + .158, .235, .07);
  box(M.brass, mailX + .075, .57, f.front + .16, .027, .027, .014);
  box(M.metal, mailX + .27, 1.28, f.front + .025, .1, .22, .05);
  decal(M.dark, mailX + .27, 1.33, f.front + .055, .065, .065, '+z');
  for (let i = 0; i < 3; i++) box(M.brass, mailX + .27, 1.21 + i * .027, f.front + .06, .035, .012, .012);
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const points = [[x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(mat, [points[i], points[j], [x, y + ry, z]]);
    face(mat, [points[j], points[i], [x, y - ry, z]]);
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .14 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.pot, x, .245 * scale, z, .155 * scale, .03 * scale, { seg: 8, res: 10 });
  cylinder(M.soil, x, .265 * scale, z, .125 * scale, .007, { seg: 8, res: 10 });
  box(M.wood, x, .39 * scale, z, .025, .26 * scale, .025);
  foliage(M.leaf, x, .5 * scale, z, .18 * scale, .23 * scale, .17 * scale);
  foliage(M.leafLight, x + .08 * scale, .61 * scale, z - .02, .12 * scale, .15 * scale, .13 * scale);
}

function flowerBox(M, x, y, z, twin) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .19, y - .07, z + .13, .025, .035, .26);
    box(M.metal, x + s * .19, y - .045, z + .02, .025, .1, .04);
  }
  box(twin ? M.pot : M.accent, x, y, z + .23, .58, .14, .2);
  box(M.soil, x, y + .073, z + .23, .53, .006, .15);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * .17;
    foliage(i % 2 ? M.leafLight : M.leaf, xx, y + .16, z + .23, .1, .095, .075);
    foliage(twin ? M.butter : M.flower, xx, y + .25, z + .23, .045, .045, .04);
  }
}

function windowAwning(M, x, y, z, w, twin) {
  local(x, y, z, 0, () => {
    const depth = .31, drop = .085;
    const angle = Math.atan2(drop, depth) * 180 / Math.PI;
    const panel = box(twin ? M.pot : M.canopy, 0, -drop / 2, depth / 2 + .01,
      w, .025, Math.hypot(depth, drop));
    transform(panel, { rotX: angle, about: [0, -drop / 2, depth / 2 + .01] });
    // Thin cream cloth stripes sit above the solid tilted awning, not in its plane.
    for (let i = 0; i < 4; i++) {
      const xx = (i - 1.5) * w / 4, sw = w / 10;
      face(M.trim, [[xx - sw / 2, .016, .014], [xx - sw / 2, -drop + .016, depth + .014],
        [xx + sw / 2, -drop + .016, depth + .014], [xx + sw / 2, .016, .014]]);
    }
    box(twin ? M.pot : M.canopy, 0, -drop - .025, depth + .013, w, .065, .025);
    for (const s of [-1, 1]) {
      box(M.metal, s * w * .35, -.055, .02, .025, .11, .04);
      const arm = box(M.metal, s * w * .35, -.066, .16, .025, .025, .3);
      transform(arm, { rotX: angle, about: [s * w * .35, -.066, .16] });
    }
  });
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, .19, z, .045, .38, .26);
    box(M.metal, x + s * width * .35, .49, z - .115, .035, .3, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .39, z - .09 + i * .09, width, .045, .072);
  for (const y of [.5, .61]) box(M.wood, x, y, z - .115, width, .07, .03);
}

function bins(M, x, z) {
  for (let i = 0; i < 2; i++) {
    const bx = x + i * .3;
    roundedBox(i ? M.accent : M.leaf, bx, .21, z, .26, .42, .25, .02, soft);
    box(M.metal, bx, .43, z, .28, .04, .27);
    box(M.dark, bx, .454, z + .015, .105, .008, .07);
    label(M, [128 + i * 128, 180, 128, 36], bx, .27, z + .13, .23, .075);
  }
}

function airConditioner(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .18, -.18, .085, .032, .035, .17);
      box(M.metal, s * .18, -.13, .017, .032, .13, .034);
    }
    roundedBox(M.trim, 0, 0, .095, .55, .3, .15, .012, soft);
    cylinder(M.metal, -.105, 0, .177, .108, .012, { axis: 'z', seg: 10, res: 10 });
    cylinder(M.dark, -.105, 0, .185, .081, .012, { axis: 'z', seg: 10, res: 10 });
    for (let i = 0; i < 3; i++) reliefBar(M.metal, .145, -.07 + i * .07, .177, .15, .018, .006);
    box(M.trim, .3, -.15, .065, .025, .45, .05);
    box(M.trim, .25, -.36, .035, .125, .025, .07);
  });
}

function downpipe(M, x, z, height, angle) {
  local(x, 0, z, angle, () => {
    cylinder(M.pipe, 0, (height + .15) / 2, .1, .026, height - .15, { seg: 6, res: 10 });
    for (const y of [.35, height * .48, height - .25]) box(M.metal, 0, y, .056, .075, .045, .112);
    box(M.pipe, 0, .14, .125, .052, .052, .1);
    box(M.pipe, 0, height - .025, .055, .052, .052, .11);
  });
}

function neighbourhood(M, f) {
  if (f.twin) {
    bench(M, f.cx + 1.28, f.front + .47, .82);
    plant(M, f.cx - 1.14, f.front + .51, .9);
    plant(M, f.cx + 1.83, f.front + .76, .68);
    bins(M, f.cx - 1.36, f.front + .94);
    flowerBox(M, f.wx[1], 3.8, f.front, true);
    flowerBox(M, f.wx[2], 5.45, f.front, true);
    windowAwning(M, f.cx + 2.5, 1.635, f.front + .75, .61, true);
    airConditioner(M, f.left, 2.75, f.cz, -90);
  } else {
    bench(M, f.cx - .8, f.front + .63, 1.18);
    plant(M, f.cx - 2.36, f.front + .43, 1.03);
    plant(M, f.cx + 1.08, f.front + .92, .7);
    bins(M, f.cx - 2.05, f.front + 1.04);
    flowerBox(M, f.wx[0], 2.15, f.front, false);
    flowerBox(M, f.wx[2], 3.8, f.front, false);
    for (const x of [f.wx[0], f.wx[3]]) windowAwning(M, x, 4.89, f.front, .88, false);
    airConditioner(M, f.cx + .56, 1.6, f.back, 180);
  }
  downpipe(M, f.cx - 2.58, f.back, f.top - .08, 180);
  downpipe(M, f.cx + 2.58, f.back, f.top - .08, 180);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color) => { M[name] = materials.length; materials.push({ name, color }); };
  add('wall', f.twin ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.97, .905, .755, 1]);
  add('stone', [.64, .575, .455, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('accent', f.twin ? [.13, .305, .38, 1] : [.14413, .28744, .34191, 1]);
  add('canopy', f.twin ? [.14, .28, .37, 1] : [.14413, .28744, .34191, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', [.13843, .26225, .22697, 1]);
  add('brass', rgba(P.brass));
  add('metal', [.2, .265, .28, 1]);
  add('pipe', [.4, .49, .47, 1]);
  add('wood', rgba(WOODS.oak.base));
  add('pot', rgba(P.clay));
  add('leaf', [.25, .46, .22, 1]);
  add('leafLight', rgba(P.sage));
  add('soil', [.16, .12, .075, 1]);
  add('curtain', [.86, .85, .68, 1]);
  add('butter', rgba(P.butter));
  add('flower', rgba(P.blush));
  add('lamp', [1, .84, .46, 1]);
  add('dark', [.1, .14, .14, 1]);
  M.labels = materials.length;
  materials.push({ name: 'Shared Korean apartment signs and labels', texture: 0 });
  shell(M, f);
  if (f.twin) {
    stairTowers(M, f);
    entrance(M, f, f.cx, f.front, false);
    entrance(M, f, row.entrance.x, f.front + .75, true);
  } else {
    exposedStairs(M, f);
    entrance(M, f, row.entrance.x, f.front, true);
  }
  signAndMail(M, f);
  neighbourhood(M, f);
  return { materials, textures: [await apartmentAtlas()], bake: { strength: .15 } };
}
