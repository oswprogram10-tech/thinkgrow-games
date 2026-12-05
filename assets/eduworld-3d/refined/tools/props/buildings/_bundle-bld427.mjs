import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { textures } from './_bundle-bld427-art.mjs';
import { local, atlas, bar, relief, union, gable, hip, leaf, exactBounds } from './_bundle-bld427-geometry.mjs';

const soft = { seg: 1, res: 20 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const tube = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Clear original warm cream render', [[.94, .86, .68, 1], [.96, .885, .70, 1], [.94, .87, .70, 1], [.955, .865, .685, 1], [.95, .88, .715, 1]][kind]);
  add('trim', 'Original cream window frames, belts and parapets', [.94731, .87137, .70838, 1]);
  add('stone', 'Original warm taupe foundations', [.57758, .52100, .41254, 1]);
  add('slate', 'Original smooth dark slate roof and gable ends', [.12214, .17789, .20156, 1]);
  add('ridge', 'Original separate slate ridge caps', [.11786, .17166, .19450, 1]);
  add('blue', 'Original solid blue entrance canopy', [.14413, .28744, .34191, 1]);
  add('glass', 'Original clean opaque flat jade glass', [.34670, .62396, .55834, 1]);
  add('door', 'Dark saturated green door leaves and entrance jambs', [.13843, .26225, .22697, 1]);
  add('brass', 'Original narrow brass door fittings', [.61721, .40198, .16513, 1]);
  add('accent', 'Individual neighbourhood colour', [[.12, .31, .22, 1], [.46, .205, .12, 1], [.12, .28, .40, 1], [.37, .21, .18, 1], [.19, .36, .29, 1]][kind]);
  add('steel', 'Matte grey utility fittings', rgba(P.steel, .50));
  add('iron', 'Dark painted hardware and rack', rgba(P.charcoal, .43));
  add('pipe', 'Blue grey rainwater goods', rgba(P.teal, .48));
  add('curtain', 'Ivory curtains inside the window frames', rgba(P.cream, .91));
  add('linen', 'Linen towels and books', rgba(kind % 2 ? P.blush : P.sky, .9));
  add('lamp', 'Warm entrance lantern glazing', rgba(P.butter));
  add('pot', 'Terracotta window boxes and pots', rgba(P.clay, .68));
  add('soil', 'Potting soil and deep ventilation openings', rgba(WOODS.walnut.base, .20));
  add('leaf', 'Fresh deep green foliage', [.15, .36, .12, 1]);
  add('leafLight', 'Sunlit sage foliage', [.28, .48, .17, 1]);
  add('flower', 'Small neighbourhood flowers', rgba(kind % 2 ? P.peach : P.blush, .95));
  add('sign', 'Shared Korean building name atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared Korean address and recycling labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'Shared warm oak bench timber', [1, .91, .75, 1], { texture: 2 });
  return { materials, M };
}

// Original stylised modules: 1.88 m wide, 1.65 m storeys. Derive their placement
// from the actual row/entrance; neither the door nor any roof is recentered.
function form(row, kind) {
  const count = kind === 0 || kind === 2 ? 3 : 4, flat = kind === 4;
  const pitch = (row.w - (flat ? 2.28 : 2.24)) / (count - 1), depth = kind === 2 ? 4.30 : 3.25;
  const firstFront = row.entrance.z - .64;
  const modules = Array.from({ length: count }, (_, i) => {
    const x = row.entrance.x + i * pitch;
    const front = firstFront + (kind === 2 && i === 2 ? -1.10 : flat && i % 2 ? .45 : 0);
    const floors = kind === 3 && i % 2 ? 3 : 2;
    return { x, z: front - depth / 2, w: 1.88, d: depth, floors, top: .16 + floors * 1.65, front, back: front - depth };
  });
  const towers = kind === 1 ? [0, 3].map(i => ({ x: modules[i].x, z: modules[i].front - 1.075, w: 1.45, d: 2.30,
    top: 5.11, floors: 3, front: modules[i].front + .075, back: modules[i].front - 2.225 })) : [];
  return { modules, towers, flat, pitch };
}

function structure(M, row, f, kind) {
  union(M.stone, [...f.modules, ...f.towers].map(m => ({ ...m, w: m.w + .08, d: m.d + .08, top: .16 })), 0, .16);
  union(M.wall, [...f.modules, ...f.towers], .16, 3.46);
  const levels = Math.max(...f.modules.map(m => m.floors), ...f.towers.map(m => m.floors));
  for (let level = 1; level < levels; level++) {
    const blocks = [...f.modules, ...f.towers].filter(m => m.floors > level).map(m => ({ ...m, w: m.w + .09, d: m.d + .09, top: .16 + level * 1.65 + .04 }));
    union(M.trim, blocks, .16 + level * 1.65 - .035, .16 + level * 1.65 + .04);
  }

  if (f.flat) {
    // Exactly the original four staggered roof slabs and 10 cm cream parapets.
    union(M.slate, f.modules.map(m => ({ ...m, w: 2.18, d: 3.55, top: 3.59 })), 3.46, 3.59);
    const rails = [];
    for (const m of f.modules) for (const s of [-1, 1]) {
      rails.push({ x: m.x + s * 1.09, z: m.z, w: .10, d: 3.55, top: row.h });
      rails.push({ x: m.x, z: m.z + s * 1.775, w: 2.18, d: .10, top: row.h });
    }
    union(M.trim, rails, 3.46, row.h);
    return;
  }

  const groups = [];
  for (const m of f.modules) {
    const previous = groups.at(-1);
    if (previous && Math.abs(previous.z - m.z) < 1e-7 && previous.top === m.top) previous.last = m;
    else groups.push({ first: m, last: m, z: m.z, top: m.top });
  }
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i], left = groups[i - 1], right = groups[i + 1];
    // The offset roofs meet at a valley; the larger source eaves stay outside.
    const x0 = kind === 2 && left ? (left.last.x + g.first.x) / 2 + .003 : g.first.x - 1.09;
    const x1 = kind === 2 && right ? (g.last.x + right.first.x) / 2 - .003 : g.last.x + 1.09;
    gable(M.slate, x0, x1, g.z, g.first.d + .30, g.top);
    for (const s of [-1, 1]) box(M.ridge, (x0 + x1) / 2, g.top - .05, g.z + s * (g.first.d / 2 + .15), x1 - x0, .12, .09);
    const centerY = g.top + .675, radius = (kind === 1 ? .05 : (row.h - (kind === 3 && g.top < 5 ? 1.65 : 0) - centerY) / Math.sin(Math.PI / 3));
    const cap = tube(M.ridge, (x0 + x1) / 2, centerY, g.z, radius, x1 - x0, 'x', 6);
    transform(cap, { rotX: 30, about: [(x0 + x1) / 2, centerY, g.z] });
  }
  for (const t of f.towers) {
    hip(M.slate, t.x, t.z, 1.75, 2.60, t.top, row.h - t.top);
    for (const s of [-1, 1]) {
      box(M.ridge, t.x, t.top, t.z + s * 1.30, 1.75, .12, .10);
      box(M.ridge, t.x + s * .875, t.top, t.z, .10, .12, 2.60);
    }
  }
}

function window(M, x, y, z, angle, w = .788, scene = 0) {
  local(x, y, z, angle, () => {
    const h = .90, edge = .065;
    for (const s of [-1, 1]) {
      relief(M.trim, s * (w / 2 - edge / 2), 0, .025, edge, h, .075);
      relief(M.trim, 0, s * (h / 2 - edge / 2), .025, w - edge * 2, edge, .075);
    }
    // One complete clean pane. Original opaque jade is never replaced with an
    // edge-only window, a reflection texture, or a transparent material.
    decal(M.glass, 0, 0, .073, w - .13, h - .13, '+z');
    for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .092), .012, .078, .041, h - .16, '+z');
    bar(M.trim, 0, 0, .086, .035, h - .13, .024);
    bar(M.trim, 0, -.0475, .089, w - .13, .035, .024);
    relief(M.trim, 0, -.455, .085, w + .09, .07, .19);
    if (scene) {
      decal(M.wood, 0, -.33, .082, w - .20, .026, '+z');
      if (scene === 1) {
        for (let i = 0; i < 3; i++) decal(i === 1 ? M.linen : M.accent, -.13 + i * .10, -.25 + i % 2 * .02, .087, .055, .15 + i % 2 * .04, '+z');
      } else {
        decal(M.pot, .15, -.27, .083, .10, .115, '+z');
        decal(M.leaf, .15, -.15, .086, .15, .14, '+z');
      }
    }
  });
}

function windows(M, f, kind) {
  const ms = f.modules;
  for (let i = 0; i < ms.length; i++) {
    const m = ms[i], tower = f.towers.find(t => t.x === m.x), front = tower?.front ?? m.front;
    for (let level = 0; level < (tower ? 3 : m.floors); level++) {
      const y = 1.04 + level * 1.65;
      if (level > 0) window(M, m.x, y, front, 0, .788, level === 1 ? (i % 2 ? 1 : 2) : 0);
      if (!tower || level < 2) window(M, m.x, y, m.back, 180, .788, level === 0 ? 1 : 0);
      else window(M, m.x, y, tower.back, 180, .70);
    }
    for (const side of [-1, 1]) {
      const neighbor = ms[i + side];
      for (let level = 0; level < m.floors; level++) {
        const y = 1.04 + level * 1.65;
        for (let n = 0; n < 2; n++) {
          const z = m.back + m.d / 3 + n * m.d / 3;
          if (neighbor && level < neighbor.floors && z > neighbor.back - .36 && z < neighbor.front + .36) continue;
          window(M, m.x + side * .94, y, z, side * 90, .73, level === 0 ? 2 : 0);
        }
      }
      if (tower) window(M, tower.x + side * .725, 4.34, tower.z, side * 90, .66);
    }
  }
  if (kind === 2) {
    // Small exposed return in the original L-shaped join, front and rear.
    window(M, .94, 2.69, 1.91, 90, .56);
    window(M, .91, 1.04, -2.43, -90, .56, 2);
    window(M, .91, 2.69, -2.43, -90, .56);
  }
}

function entry(M, row, f, kind) {
  const m = f.modules[0], wall = f.towers[0]?.front ?? m.front, x = row.entrance.x, marker = row.entrance.z;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected row-house entrance normal');
  // The original full-depth 1.24 x .72 m solid blue canopy and 65 mm posts.
  box(M.blue, x, 1.69, m.front + .36, 1.24, .10, .72);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .44, .82, m.front + .59, .065, 1.64, .065);
    bar(M.brass, x + s * .44, .045, m.front + .59, .095, .09, .095);
    box(M.door, x + s * .36, .87, (wall + marker) / 2, .08, 1.42, marker - wall);
  }
  box(M.door, x, 1.55, (wall + marker) / 2, .64, .06, marker - wall);
  door(M, x, marker, true);
  // Steps finish at the catalog footprint, instead of an added pavement base.
  box(M.stone, x, .04, marker - .17, 1.16, .08, .50);
  box(M.trim, x, .12, marker - .09, .94, .08, .30);
  box(M.iron, x, .164, marker - .06, .56, .008, .16);

  roundedBox(M.accent, x, 1.99, wall + .032, 1.38, .29, .064, .009, soft);
  atlas(M.sign, [0, kind * 48, 256, 48], x, 1.99, wall + .068, 1.32, .245);
  box(M.accent, x - .67, 1.48, wall + .026, .38, .14, .052);
  atlas(M.labels, [0, kind * 24, 256, 24], x - .67, 1.48, wall + .056, .35, .10);
  lantern(M, x + .64, 1.39, wall);
  box(M.accent, x - .67, 1.03, wall + .055, .28, .30, .11);
  bar(M.brass, x - .67, 1.10, wall + .116, .21, .017, .015);
  bar(M.iron, x - .67, 1.075, wall + .12, .17, .013, .012);
  bar(M.brass, x - .67, .94, wall + .12, .07, .025, .015);
  box(M.steel, x + .61, .97, wall + .022, .095, .21, .044);
  tube(M.brass, x + .61, .92, wall + .055, .02, .015, 'z');

  for (let i = 1; i < f.modules.length; i++) {
    const a = f.modules[i], t = f.towers.find(t => t.x === a.x), face = t?.front ?? a.front;
    // Solid, dark returns physically connect every projecting leaf/frame to its
    // own wall. The other households retain their original shallow door relief.
    for (const s of [-1, 1]) box(M.door, a.x + s * .35, .85, face + .07, .08, 1.38, .14);
    box(M.door, a.x, 1.50, face + .07, .62, .08, .14);
    door(M, a.x, face + .155, false);
    const depth = Math.min(.34, row.d / 2 - face - .01), upper = Math.min(.21, depth * .72);
    box(M.stone, a.x, .04, face + depth / 2, .90, .08, depth);
    box(M.trim, a.x, .12, face + .01 + upper / 2, .78, .08, upper);
    box(M.accent, a.x, 1.64, face + .024, .30, .13, .048);
    atlas(M.labels, [i * 64, 122, 64, 30], a.x, 1.64, face + .052, .26, .10);
    lantern(M, a.x + .55, 1.34, face);
  }
}

function door(M, x, front, main) {
  const w = main ? .64 : .62, h = main ? 1.30 : 1.26;
  box(M.door, x, .16 + h / 2, front - .03, w, h, .06);
  for (const s of [-1, 1]) relief(M.trim, x + s * (w / 2 + .04), .85, front - .055, .08, 1.38, .08);
  relief(M.trim, x, 1.50, front - .055, w, .08, .08);
  for (const s of [-1, 0, 1]) bar(M.brass, x + s * w * .30, .80, front + .009, .018, h - .20, .012);
  bar(M.brass, x + w * .30, .80, front + .031, .025, .17, .025);
  bar(M.brass, x + w * .30, .80, front + .018, .025, .025, .043);
  if (!main) bar(M.trim, x, .585, front + .038, .78, .045, .045);
}

function lantern(M, x, y, wall) {
  bar(M.iron, x, y + .055, wall + .027, .09, .20, .054);
  bar(M.iron, x, y + .13, wall + .075, .035, .035, .12);
  box(M.lamp, x, y, wall + .104, .095, .14, .07);
  bar(M.iron, x, y + .083, wall + .104, .135, .026, .11);
  bar(M.iron, x, y - .083, wall + .104, .115, .022, .09);
}

function planter(M, x, y, wall, w = .63, projection = 1) {
  const first = allParts().length;
  for (const s of [-1, 1]) bar(M.iron, x + s * w * .34, y - .045, wall + .095, .025, .14, .19);
  box(M.pot, x, y, wall + .15, w, .13, .22);
  box(M.soil, x, y + .069, wall + .15, w - .055, .008, .17);
  for (let i = 0; i < 3; i++) {
    leaf(i % 2 ? M.leafLight : M.leaf, x - w * .32 + i * w * .32, y + .145, wall + .15, .13, .11, .13);
    if (i !== 1) leaf(M.flower, x - w * .32 + i * w * .32, y + .25, wall + .17, .045, .035, .04);
  }
  for (const p of allParts().slice(first)) {
    for (let i = 2; i < p.positions.length; i += 3) p.positions[i] = wall + (p.positions[i] - wall) * projection;
    for (const key of ['min', 'max']) p.box[key][2] = wall + (p.box[key][2] - wall) * projection;
  }
}

function pot(M, x, z, scale = 1) {
  tube(M.pot, x, .105 * scale, z, .13 * scale, .21 * scale);
  tube(M.pot, x, .218 * scale, z, .145 * scale, .03 * scale);
  bar(M.wood, x, .34 * scale, z, .018, .24 * scale, .018);
  leaf(M.leaf, x, .40 * scale, z, .19 * scale, .18 * scale, .18 * scale);
  leaf(M.leafLight, x + .06 * scale, .53 * scale, z, .13 * scale, .13 * scale, .12 * scale);
}

function bench(M, x, wall, w = .83) {
  const z = wall + .16;
  for (const s of [-1, 1]) {
    bar(M.iron, x + s * w * .34, .18, z, .04, .36, .24);
    bar(M.iron, x + s * w * .34, .43, z - .095, .035, .37, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .365, z - .08 + i * .08, w, .045, .06, { uv: .7 });
  for (const y of [.48, .58]) box(M.wood, x, y, z - .10, w, .07, .03, { uv: .7 });
}

function bins(M, x, wall) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * .28, z = wall + .14;
    box(i ? M.blue : M.accent, xx, .21, z, .24, .42, .24);
    bar(M.iron, xx, .44, z, .26, .04, .26);
    bar(M.iron, xx, .35, z + .127, .12, .024, .014);
    atlas(M.labels, [i * 128, 154, 128, 32], xx, .23, z + .123, .21, .075);
  }
}

function rack(M, x, wall) {
  for (const dx of [-.22, .22]) {
    for (const dz of [.07, .25]) bar(M.iron, x + dx, .25, wall + dz, .025, .50, .025);
    bar(M.iron, x + dx, .51, wall + .16, .025, .025, .205);
    bar(M.steel, x + dx, .014, wall + .16, .085, .028, .30);
  }
}

function aircon(M, x, y, wall) {
  local(x, y, wall, 180, () => {
    const first = allParts().length;
    for (const s of [-1, 1]) {
      bar(M.iron, s * .22, -.19, .11, .03, .03, .22);
      bar(M.iron, s * .22, -.10, .02, .03, .20, .04);
    }
    roundedBox(M.trim, 0, 0, .12, .64, .30, .21, .012, soft);
    tube(M.soil, -.12, 0, .234, .112, .014, 'z', 10);
    for (let i = -2; i <= 2; i++) bar(M.steel, -.12, i * .039, .246, .21, .012, .012);
    for (let i = 0; i < 3; i++) bar(M.pipe, .205, -.08 + i * .075, .235, .10, .015, .014);
    bar(M.pipe, .34, -.15, .025, .028, .44, .05);
    // The catalog has only a 19.5 cm service margin behind the wall.
    for (const p of allParts().slice(first)) {
      for (let i = 2; i < p.positions.length; i += 3) p.positions[i] *= .66;
      p.box.min[2] *= .66; p.box.max[2] *= .66;
    }
  });
}

function drainpipe(M, x, back, top) {
  tube(M.pipe, x, (top + .15) / 2, back - .065, .027, top - .15);
  tube(M.pipe, x, top, back - .0925, .027, .185, 'z');
  for (const y of [.36, 1.9, top - .12]) bar(M.steel, x, y, back - .034, .075, .028, .09);
  bar(M.pipe, x, .15, back - .09, .054, .054, .12);
}

function laundry(M, x, back) {
  local(x, 2.17, back, 180, () => {
    // A compact rail below the existing upper sill, with two towel folds and
    // four clips. Both wall brackets meet the rail and the rear solid wall.
    for (const s of [-1, 1]) bar(M.iron, s * .27, 0, .065, .026, .035, .13);
    bar(M.steel, 0, 0, .12, .65, .025, .025);
    for (const s of [-1, 1]) {
      const xx = s * .135, mat = s < 0 ? M.curtain : M.linen;
      bar(mat, xx, -.125, .151, .19, .24, .012);
      bar(mat, xx, -.0125, .12, .19, .025, .074);
      for (const dx of [-.055, .055]) bar(M.wood, xx + dx, .002, .125, .014, .035, .06);
      decal(s < 0 ? M.linen : M.curtain, xx, -.222, .160, .17, .013, '+z');
    }
  });
}

function awning(M, x, wall, y) {
  local(x, y, wall, 0, () => {
    const slab = box(M.accent, 0, 0, .095, .88, .032, .22);
    transform(slab, { rotX: 12, about: [0, 0, .095] });
    for (const dx of [-.29, 0, .29]) {
      const stripe = box(M.curtain, dx, .019, .095, .095, .004, .218);
      transform(stripe, { rotX: 12, about: [0, 0, .095] });
    }
    for (const s of [-1, 1]) bar(M.iron, s * .32, -.07, .07, .025, .14, .14);
    bar(M.accent, 0, -.027, .207, .88, .045, .022);
  });
}

function details(M, row, f, kind) {
  const ms = f.modules, first = ms[0], last = ms.at(-1);
  for (let i = 1; i < ms.length; i += 2) {
    const m = ms[i], wall = f.towers.find(t => t.x === m.x)?.front ?? m.front;
    planter(M, m.x, 2.12, wall, .63, f.flat ? .92 : 1);
  }
  awning(M, ms[1].x, ms[1].front, 3.25);
  // Street furniture occupies the existing narrow frontage, never a new base.
  bench(M, first.x + .90, first.front, .70);
  pot(M, first.x - .73, first.front + .37, .82);
  pot(M, last.x + .65, last.front + (f.flat ? .12 : .37), .75);
  bins(M, ms[1].x + .69, ms[1].front - .012);
  rack(M, f.flat ? ms[2].x - .60 : (last.x + ms.at(-2).x) / 2,
    f.flat ? ms[2].front + .39 : ms.length === 3 ? ms[1].front + .39 : last.front + .32);
  for (const m of [first, last]) drainpipe(M, m.x + (m === first ? -.67 : .67), m.back, m.top - .08);
  aircon(M, last.x - .35, 2.0, last.back);
  if (ms.length === 4) aircon(M, ms[1].x, 2.0, ms[1].back);
  laundry(M, first.x, first.back);
  // Compact vents are seated on a roof slope, below the original ridge height.
  for (const m of [ms[1], last]) {
    const z = m.back + .60, top = f.flat ? 3.59 : m.top + .65 * (1 - Math.abs(z - m.z) / ((m.d + .30) / 2));
    const h = f.flat ? .075 : .14;
    tube(M.steel, m.x - .37, top + h / 2 - .01, z, .055, h + .02);
    tube(M.iron, m.x - .37, top + h, z, .095, .025);
  }
  if (f.flat) {
    box(M.steel, ms[2].x, 3.635, ms[2].z - .35, .62, .09, .43);
    box(M.trim, ms[2].x, 3.690, ms[2].z - .35, .66, .02, .47);
  }
  // The small neighbour-notice board is attached to the end return, clear of
  // window sills and doors, with its own narrow rain cap.
  local(last.x + .94, 1.78, last.z, 90, () => {
    box(M.accent, 0, 0, .028, .46, .32, .056);
    atlas(M.labels, [0, 190, 256, 66], 0, 0, .061, .42, .28);
    bar(M.steel, 0, .19, .062, .51, .025, .16);
  });
}

export default async function make(row) {
  const match = row.short.match(/row-townhouse-00([1-5])-v1$/);
  if (!match) throw Error(`Unexpected bld427 model: ${row.short}`);
  const kind = +match[1] - 1, f = form(row, kind), { materials, M } = palette(kind);
  structure(M, row, f, kind);
  windows(M, f, kind);
  entry(M, row, f, kind);
  details(M, row, f, kind);
  exactBounds(row);
  return { materials, textures: await textures(), bake: { strength: .15 } };
}
