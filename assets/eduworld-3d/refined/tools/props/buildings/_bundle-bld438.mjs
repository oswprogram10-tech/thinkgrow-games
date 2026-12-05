import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { original, colorGroups, components, planes, bounds } from './_bundle-bld438-source.mjs';
import { bundleTextures } from './_bundle-bld438-art.mjs';

const KINDS = [1, 2, 4, 5];
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const middle = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
const size = p => p.box.max.map((v, k) => v - p.box.min[k]);
const near = (a, b) => Math.abs(a - b) < .001;
const soft = { seg: 1, res: 20 };
function tube(m, x, y, z, r, h, axis = 'y', seg = 8) {
  const p = cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
  const seen = new Map(), map = [], positions = [], normals = [], uvs = [];
  for (let i = 0; i < p.positions.length / 3; i++) {
    const xyz = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
    const key = [...xyz, ...n].map(v => v.toFixed(7)).join(',');
    if (!seen.has(key)) {
      seen.set(key, positions.length / 3); positions.push(...xyz); normals.push(...n); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
    }
    map.push(seen.get(key));
  }
  Object.assign(p, { positions, normals, uvs, indices: p.indices.map(i => map[i]) });
  return p;
}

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

// Omit the buried back face, retaining the original visible frame/sill depth.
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
  const positions = points.flatMap(p => [x + p[0], y + p[1], z + p[2]]);
  const normals = [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat();
  const uvs = Array(12).fill(0), indices = [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2];
  allParts().push({ material: m, positions, normals, uvs, indices, box: bounds(positions) });
}

function palette(index) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Clear original pale cream solid plaster', [.94, .86, .68, 1]);
  add('trim', 'Original warm ivory reveals, parapets and slender posts', [.98, .925, .79, 1]);
  add('stone', 'Original taupe podium, steps and balcony slabs', [.57758, .521, .41254, 1]);
  add('roof', 'Original smooth flat dark slate roofs; no rooftop additions', [.12214, .17789, .20156, 1]);
  add('blue', 'Original saturated slate-blue stair projection, canopy and rails', [.14413, .28744, .34191, 1]);
  add('glass', 'Original clean flat opaque mint glazing', [.34670, .62396, .55834, 1]);
  add('door', 'Original saturated dark green entrance leaf and solid jambs', [.13843, .26225, .22697, 1]);
  add('brass', 'Original warm brass entrance details', [.61721, .40198, .16513, 1]);
  add('accent', 'Individual household paint colour', [[.055, .27, .29, 1], [.085, .17, .32, 1], [.39, .15, .08, 1], [.095, .25, .13, 1]][index]);
  add('cloth', 'Clear household awning and linen colour', rgba([P.mint, P.sky, P.peach, P.sage][index]));
  add('linen', 'Warm curtains and pale awning stripes', rgba(P.cream));
  add('iron', 'Dark wall brackets and bench frame', rgba(P.charcoal, .38));
  add('steel', 'Grey outdoor equipment casing', rgba(P.steel, .62));
  add('pipe', 'Painted wall rainwater pipes', rgba(P.sand, .61));
  add('pot', 'Warm terracotta planting pots', rgba(P.clay, .68));
  add('leaf', 'Saturated living foliage', [.18, .35, .13, 1]);
  add('leafLight', 'Fresh leaf tips', rgba(P.sage, .69));
  add('flower', 'Small clear flower heads', rgba(index % 2 ? P.butter : P.blush));
  add('soil', 'Potting soil and narrow openings', rgba(WOODS.walnut.base, .19));
  add('names', 'Shared Korean building nameboards', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared addresses, building numbers and AC equipment faces', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'Shared warm oak bench and interior shelves', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

function copy(part, material, omitCaps = false) {
  // Individual planar shade boxes cannot make one tall facade occlude itself.
  for (const p of planes(part)) {
    if (omitCaps && Math.abs(p.normals[1]) > .5) continue;
    allParts().push({ ...p, material });
  }
}

export function form(row, kind) {
  const stepped = kind === 5, stair = kind < 3, front = stair ? 1.625 : 1.64;
  return { kind, index: KINDS.indexOf(kind), w: row.w - .4, d: 3.8, front, back: front - 3.8,
    mainTop: stepped ? 10.06 : row.h - .28, floors: { 1: 7, 2: 10, 4: 9, 5: 10 }[kind], stair,
    stairX: -(row.w - .4) / 2 + .55, entrance: row.entrance };
}

function structure(M, groups) {
  const frames = groups.find(g => g.sourceMaterial === 0 && g.color[0] > .94);
  for (const g of groups) {
    const c = g.color;
    if (g.sourceMaterial === 2) continue;
    if (g === frames) {
      for (const p of components(g)) {
        const dims = size(p), h = dims[1];
        // Recreate each opaque window in its own measured reveal below.
        if ([.90, 1.03, .77, .035, .07, 1.42].some(v => near(h, v))) continue;
        copy(p, M.trim);
      }
    } else if (g.sourceMaterial === 0) {
      for (const p of components(g)) {
        if (c[0] > .8) {
          // Original boxes, subdivided only to keep shade local at their edges.
          // Four corner vertices would smear a roof/podium joint over a tower.
          const [x, y, z] = middle(p), [w, h, d] = size(p);
          const wall = box(M.wall, x, y, z, w, h, d, { res: 1.8 });
          for (let i = 1; i < wall.positions.length; i += 3) {
            const yy = wall.positions[i];
            // Sampling exactly on every 1.65 m floor band darkens the whole
            // facade; sample the flat plaster between those bands instead.
            if (yy > y - h / 2 + .001 && yy < y + h / 2 - .001) wall.positions[i] += .30;
          }
        } else copy(p, c[0] > .5 ? M.stone : M.blue);
      }
    } else if (c[0] < .13) {
      for (const p of components(g)) copy(p, M.roof);
    } else if (c[0] > .14 && c[0] < .15) {
      // Exact original canopy, plus all original balcony balusters.
      for (const p of components(g)) copy(p, M.blue, near(size(p)[1], .50));
    }
  }
  return components(frames);
}

function window(M, pane, frames, scene) {
  const c = middle(pane), dims = size(pane), axis = dims[0] < dims[2] ? 0 : 2, across = axis === 0 ? 2 : 0;
  const w = dims[across], h = dims[1];
  const frame = frames.find(p => {
    const pc = middle(p), ps = size(p);
    return near(pc[across], c[across]) && near(pc[1], c[1]) && near(ps[1], h + .13) && near(ps[across], w + .13);
  });
  if (!frame) throw Error('Original apartment window reveal was not found');
  const sign = Math.sign(c[axis] - middle(frame)[axis]), angle = axis === 0 ? sign * 90 : sign > 0 ? 0 : 180;
  c[axis] += sign * dims[axis] / 2;
  local(...c, angle, () => {
    wallBox(M.trim, 0, 0, -.0655, w + .13, h + .13, .075);
    decal(M.glass, 0, 0, .001, w, h, '+z');
    for (const s of [-1, 1]) decal(M.linen, s * (w / 2 - .022), .014, .005, .029, h - .025, '+z');
    if (scene === 1 && w > .4) {
      decal(M.wood, 0, -h / 2 + .048, .007, w - .07, .026, '+z');
      for (let i = 0; i < 3; i++) decal(i % 2 ? M.cloth : M.accent, -.10 + i * .10, -h / 2 + .13, .010, .055, .14, '+z');
    } else if (scene === 2 && w > .4) {
      decal(M.pot, w * .20, -h / 2 + .07, .007, .09, .105, '+z');
      decal(M.leaf, w * .20, -h / 2 + .17, .010, .15, .14, '+z');
    }
    // Original 35 mm crossbars; offset layers prevent coplanar streaking.
    decal(M.trim, 0, 0, .016, .035, h, '+z');
    decal(M.trim, 0, -h * .061, .019, w, .035, '+z');
    wallBox(M.trim, 0, -h / 2 - .07, -.005, w + .22, .07, .19);
  });
  return { c, axis, sign, angle, w, h };
}

function light(M, x, z) {
  local(x, 1.62, z, 0, () => {
    wallBox(M.iron, 0, 0, .018, .075, .19, .036);
    box(M.iron, 0, .040, .070, .035, .035, .14);
    box(M.linen, 0, -.030, .113, .09, .13, .085);
    for (const s of [-1, 1]) box(M.accent, 0, -.030 + s * .081, .113, .13, .027, .12);
  });
}

function entrance(M, row, f) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Unexpected apartment entrance direction');
  const front = z, back = f.front + .025, depth = front - back;
  // The door face meets the catalog marker; solid dark side jambs connect it
  // to the original wall under the retained full-depth canopy on its posts.
  for (const s of [-1, 1]) wallBox(M.door, x + s * .45, .87, (front + back) / 2, .08, 1.42, depth);
  wallBox(M.door, x, 1.52, (front + back) / 2, .98, .12, depth);
  wallBox(M.trim, x, .87, front - .065, .98, 1.42, .08);
  box(M.door, x, .81, front - .03, .82, 1.30, .06);
  for (const xx of [-.246, 0, .246]) box(M.brass, x + xx, .81, front + .009, .018, 1.10, .012);
  wallBox(M.brass, x + .24, .83, front + .028, .035, .115, .044);
  wallBox(M.stone, x, .04, (f.front + front + .06) / 2, 1.34, .08, front + .06 - f.front);
  wallBox(M.trim, x, .12, front - .115, 1.05, .08, .30);
  const signY = 1.99, signW = f.kind === 4 ? 1.17 : 1.85;
  wallBox(M.accent, x, signY, f.front + .027, signW, .30, .054);
  atlas(M.names, [0, f.index * 64, 256, 64], x, signY, f.front + .058, signW - .05, .278);
  wallBox(M.accent, x + 1.12, 1.63, f.front + .022, .36, .16, .044);
  atlas(M.labels, [f.index * 64, 66, 64, 28], x + 1.12, 1.63, f.front + .048, .34, .14);
  light(M, x - .84, f.front); light(M, x + .84, f.front);
  // The mailbox hangs from the original left canopy post, clear of the panes.
  const mailX = x - .665, mailZ = (f.stair ? 2.2475 : 2.2625) + .0375;
  roundedBox(M.accent, mailX, .88, mailZ, .25, .25, .075, .012, soft);
  box(M.iron, mailX, .95, mailZ + .046, .19, .018, .012);
  atlas(M.labels, [0, 96, 64, 32], mailX, .84, mailZ + .051, .22, .10);
  local(x + .385, 1.12, front, 0, () => {
    wallBox(M.iron, 0, 0, .012, .040, .10, .024);
    decal(M.brass, 0, -.020, .027, .022, .025, '+z');
  });
}

function windowBox(M, win) {
  local(...win.c, win.angle, () => {
    const y = -win.h / 2 - .18, w = win.w + .10;
    wallBox(M.accent, 0, y, -.035, w, .14, .12);
    decal(M.soil, 0, y + .073, -.033, w - .04, .09, 'up');
    for (const side of [-1, 1]) wallBox(M.iron, side * w * .32, y - .045, -.061, .025, .14, .07);
    for (const side of [-1, 0, 1]) {
      foliage(side ? M.leaf : M.leafLight, side * w * .30, y + .12, -.010, .18, .15, .12);
      box(M.flower, side * w * .30, y + .20, -.010, .055, .035, .055);
    }
  });
}

function awning(M, win) {
  local(...win.c, win.angle, () => {
    const y = win.h / 2 + .14, z = .030;
    transform(box(M.accent, 0, y, z, win.w + .30, .035, .23), { rotX: 12, about: [0, y, -.080] });
    for (const s of [-1, 0, 1]) transform(box(M.cloth, s * .22, y + .021, z, .085, .008, .225), { rotX: 12, about: [0, y, -.080] });
    box(M.accent, 0, y - .036, .143, win.w + .30, .07, .025);
    for (const s of [-1, 1]) box(M.iron, s * (win.w / 2 + .09), y - .05, -.042, .025, .09, .10);
  });
}

function planter(M, x, z, scale = 1, base = 0) {
  const s = scale;
  tube(M.pot, x, base + .12 * s, z, .13 * s, .24 * s);
  tube(M.soil, x, base + .243 * s, z, .112 * s, .012 * s);
  for (const a of [-1, 0, 1]) foliage(a ? M.leaf : M.leafLight, x + a * .065 * s, base + .35 * s, z, .19 * s, .23 * s, .18 * s);
  for (const a of [-1, 1]) box(M.flower, x + a * .055 * s, base + .47 * s, z, .055 * s, .035 * s, .05 * s);
}

function bench(M, f) {
  const x = f.w / 2 - 1.16, z = f.front + .30, w = .96;
  for (const side of [-1, 1]) {
    box(M.iron, x + side * .34, .145, z, .055, .29, .25);
    box(M.iron, x + side * .34, .36, z - .12, .045, .34, .045);
  }
  for (const zz of [-1, 0, 1]) box(M.wood, x, .30, z + zz * .085, w, .055, .072, { uv: .7 });
  for (const yy of [.40, .50]) box(M.wood, x, yy, z - .13, w, .075, .045, { uv: .7 });
}

function bin(M, f) {
  const x = f.w / 2 - .31, z = f.front + .32;
  roundedBox(M.accent, x, .24, z, .29, .48, .26, .018, soft);
  box(M.cloth, x, .493, z, .31, .035, .28);
  wallBox(M.iron, x, .40, z + .132, .18, .055, .016);
  atlas(M.labels, [64, 96, 64, 32], x, .24, z + .143, .25, .12);
}

function ac(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    const start = allParts().length;
    for (const side of [-1, 1]) {
      wallBox(M.iron, side * .20, -.10, .026, .035, .28, .052);
      box(M.iron, side * .20, -.1975, .14, .035, .035, .28);
    }
    wallBox(M.steel, 0, -.040, .145, .55, .28, .23);
    atlas(M.labels, [0, 128, 128, 128], -.105, -.040, .264, .25, .25);
    atlas(M.labels, [128, 128, 128, 128], .157, -.040, .266, .22, .25);
    tube(M.pipe, .305, -.19, .035, .013, .30);
    box(M.pipe, .267, -.33, .035, .09, .026, .026);
    // Narrow casings and their brackets fit inside the original roof overhang.
    for (const p of allParts().slice(start)) {
      for (let i = 2; i < p.positions.length; i += 3) p.positions[i] *= .65;
      p.box = bounds(p.positions);
    }
  });
}

function street(M, f, row, windows) {
  bench(M, f); bin(M, f);
  planter(M, -.99, f.front + .36, .87);
  if (f.w > 6 && !f.stair) planter(M, -f.w / 2 + .40, f.front + .30, .95);
  const frontWindows = windows.filter(w => w.axis === 2 && w.sign === 1 && near(w.c[2], f.front + .09));
  const aw = frontWindows.filter(w => w.c[1] < 1.2 && w.c[0] > .8).sort((a, b) => b.c[0] - a.c[0])[0];
  if (aw) awning(M, aw);
  const flowerWindows = f.kind === 4
    ? frontWindows.filter(w => w.c[1] < 1.2).slice(0, 2)
    : frontWindows.filter(w => w.c[1] > 2.4 && w.c[1] < 4.5 && w.c[0] > .7).slice(0, 2);
  for (const win of flowerWindows) windowBox(M, win);
  ac(M, f.w / 2 - .82, 3.65, f.front, 0);
  ac(M, -f.w * .22, 5.30, f.back, 180);
  ac(M, f.w / 2, 2.15, -.26, 90);
  for (const side of [-1, 1]) {
    const x = side * (f.w / 2 + .026), z = f.back + .13, bottom = .10, top = f.mainTop - .15;
    tube(M.pipe, x, (bottom + top) / 2, z, .026, top - bottom);
    for (const y of [.35, 3.8, top - .22]) box(M.pipe, side * (f.w / 2 + .018), y, z, .060, .040, .072);
  }
  // A number plate occupies the clear gap between the two side-window bays.
  const sideY = Math.min(row.h - 2.75, f.mainTop - 1.10);
  local(f.w / 2, sideY, -.26, 90, () => {
    wallBox(M.accent, 0, 0, .024, .48, .66, .048);
    atlas(M.labels, [f.index * 64, 0, 64, 64], 0, 0, .052, .45, .63);
  });
}

function balconyLife(M, groups) {
  const stone = groups.find(g => g.sourceMaterial === 0 && g.color[0] > .57 && g.color[0] < .59);
  const slabs = components(stone).filter(p => near(size(p)[1], .11));
  const selected = [slabs[0], slabs[5], slabs[10], slabs[15]].filter(Boolean);
  for (const [i, p] of selected.entries()) {
    const c = middle(p), top = p.box.max[1], x = c[0] + (i % 2 ? -.65 : .65);
    planter(M, x, 1.91, .61, top);
    if (i % 2 === 0) {
      for (const xx of [c[0] - .44, c[0] + .33]) box(M.iron, xx, top + .32, 1.81, .025, .64, .025);
      box(M.iron, c[0] - .055, top + .64, 1.81, .80, .025, .025);
      for (const s of [-1, 1]) {
        box(s < 0 ? M.cloth : M.linen, c[0] - .055 + s * .19, top + .47, 1.814, .25, .33, .014);
        box(M.brass, c[0] - .055 + s * .19, top + .64, 1.83, .025, .050, .018);
      }
    }
  }
  // Small bridges repair the source slabs' six-centimetre wall gap.
  for (const slab of slabs) {
    const c = middle(slab), dims = size(slab);
    box(M.stone, c[0], c[1], 1.67, dims[0], dims[1], .06);
  }
}

export default async function make(row) {
  const kind = +row.short.match(/slab-(\d+)/)[1], f = form(row, kind);
  if (f.index < 0) throw Error(`Unrecognised slab apartment ${row.short}`);
  const { materials, M } = palette(f.index), textures = await bundleTextures();
  const groups = colorGroups(original(row.short)), frames = structure(M, groups), windows = [];
  const glazing = groups.find(g => g.sourceMaterial === 2);
  for (const [i, p] of components(glazing).entries()) windows.push(window(M, p, frames, i % 11 === 0 ? 1 : i % 9 === 0 ? 2 : 0));
  entrance(M, row, f);
  street(M, f, row, windows);
  if (kind === 4) balconyLife(M, groups);
  return { materials, textures, bake: { strength: .15 } };
}
