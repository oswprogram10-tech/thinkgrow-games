import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { original, components, emit, planes, bounds } from './_bundle-bld440-source.mjs';
import { bundleTextures } from './_bundle-bld440-art.mjs';

const soft = { seg: 1, res: 20 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const span = p => p.box.max.map((v, k) => v - p.box.min[k]);
const middle = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
const near = (a, b) => Math.abs(a - b) < .001;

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

// Small wall-mounted parts omit the hidden back face; all visible original
// frame dimensions and pane/mullion offsets are retained.
function wallBox(m, x, y, z, w, h, d) {
  const p = box(m, x, y, z, w, h, d), ids = new Map(), positions = [], normals = [], uvs = [];
  for (let i = 0; i < p.positions.length / 3; i++) if (p.normals[i * 3 + 2] > -.5) {
    ids.set(i, positions.length / 3); positions.push(...p.positions.slice(i * 3, i * 3 + 3));
    normals.push(...p.normals.slice(i * 3, i * 3 + 3)); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
  }
  p.indices = p.indices.filter(i => ids.has(i)).map(i => ids.get(i));
  Object.assign(p, { positions, normals, uvs });
  return p;
}

function tube(m, x, y, z, radius, length, axis = 'y', seg = 8) {
  return cylinder(m, x, y, z, radius, length, { axis, seg, res: 20 });
}

function foliage(m, x, y, z, w, h, d) {
  const points = [[0, h / 2, 0], [0, -h / 2, 0], [-w / 2, 0, 0], [0, 0, d / 2], [w / 2, 0, 0], [0, 0, -d / 2]];
  const positions = points.flatMap(p => [x + p[0], y + p[1], z + p[2]]);
  const normals = [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat();
  allParts().push({ material: m, positions, normals, uvs: Array(12).fill(0),
    indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2], box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Original clear warm walnut log walls', [.31399, .13563, .06301, 1]);
  add('gold', 'Original warm golden alternating logs', [.61721, .40198, .16513, 1]);
  add('trim', 'Original rich warm ivory window and doorway trim', [.94731, .87137, .70838, 1]);
  add('stone', 'Original small taupe foundations and real door steps', [.57758, .521, .41254, 1]);
  add('roof', 'Original flat-colour slate roofs, gable ends and ridge caps', [.12214, .17789, .20156, 1]);
  add('glass', 'Original clean flat opaque jade glass', [.34670, .62396, .55834, 1]);
  add('accent', 'Individual saturated household enamel', [[.13843, .26225, .22697, 1], [.075, .205, .29, 1], [.31, .105, .055, 1]][kind - 1]);
  add('cloth', 'Clear individual household awning fabric', rgba([P.mint, P.sky, P.peach][kind - 1]));
  add('linen', 'Small warm curtains behind the glazing', rgba(P.cream));
  add('brass', 'Original warm brass door inlays and handles', [.65837, .43966, .14703, 1]);
  add('iron', 'Dark grey small brackets and bench supports', rgba(P.charcoal, .38));
  add('steel', 'Grey outdoor AC casing', rgba(P.steel, .62));
  add('pipe', 'Warm painted wall rainwater pipes', rgba(P.brass, .62));
  add('lamp', 'Warm porch lantern panes', rgba(P.butter));
  add('pot', 'Warm terracotta planting pots', rgba(P.clay, .68));
  add('leaf', 'Saturated green household planting', [.15, .32, .105, 1]);
  add('leafLight', 'Fresh light leaf tips', rgba(P.sage, .68));
  add('flower', 'Clear small seasonal flowers', rgba(kind === 2 ? P.butter : P.blush));
  add('soil', 'Potting soil', rgba(WOODS.walnut.base, .19));
  add('names', 'Shared Korean izba names and painted timber motif atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared household numbers, mailbox and equipment atlas', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'Shared warm oak bench and shelf timber', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

export function form(row, kind) {
  const cx = kind === 3 ? -.275 : 0, cz = kind === 1 ? -.0975 : -.44;
  const w = [3.3, 4, 4.5][kind - 1], d = [3, 3.2, 3.6][kind - 1];
  return { kind, cx, cz, w, d, front: cz + d / 2, back: cz - d / 2,
    eave: [2.13, 2.38, 3.93][kind - 1], entrance: row.entrance, limit: row.d / 2 };
}

function structure(M, row, f, groups) {
  for (const g of groups) {
    if (g.sourceMaterial === 2) continue;
    if (g.sourceMaterial === 0) {
      if (g.color[0] > .9) {
        // All windows and duplicate door layers are rebuilt in their own
        // measured reveals. The original decorative eave fringe stays.
        for (const p of components(g)) if (near(span(p)[1], .16)) emit(p, M.trim);
      } else for (const p of components(g)) {
        const material = g.color[0] > .5 ? M.stone : M.wall;
        for (const face of planes(p)) emit(face, material);
      }
      continue;
    }
    if (g.color[0] > .13 && g.color[0] < .14) {
      // Preserve the original separate shutters. Door leaves are rebuilt once.
      for (const p of components(g)) if (span(p)[1] < 1) emit(p, M.accent);
    } else if (g.color[0] > .61 && g.color[0] < .63) {
      for (const p of components(g)) {
        const d = span(p);
        if (d[0] < .025 && d[1] > 1) continue;
        emit(p, M.gold, near(d[1], .21));
      }
    } else if (g.color[0] > .65) {
      // Original duplicated knobs are replaced by one attached handle per door.
    } else if (g.color[0] > .3) {
      for (const p of components(g)) emit(p, M.wall, near(span(p)[1], .21));
    } else if (g.color[0] > .11) {
      for (const p of components(g)) {
        const d = span(p), c = middle(p);
        const signFascia = f.kind > 1 && near(d[1], .12) && near(p.box.max[2], f.limit);
        for (const face of planes(p)) {
          if (signFascia && face.normals[2] > .5) continue;
          emit(face, M.roof);
        }
        if (signFascia) for (const s of [-1, 1])
          box(M.roof, c[0] + s * .825, c[1], c[2], .15, .12, .09);
      }
    }
    // Alternating source roof colours are separate slope segments, so retain
    // every segment and give them the same clean slate colour.
  }
}

function windows(M, f, groups) {
  const glass = groups.find(g => g.sourceMaterial === 2), unique = new Map();
  for (const p of components(glass)) {
    const d = span(p), c = middle(p), axis = d[0] < d[2] ? 0 : 2, across = axis === 0 ? 2 : 0;
    const sign = Math.sign(c[axis] - (axis === 0 ? f.cx : f.cz));
    const key = `${axis}:${sign}:${c[across].toFixed(3)}:${c[1].toFixed(1)}`;
    if (!unique.has(key) || sign * c[axis] > sign * middle(unique.get(key))[axis]) unique.set(key, p);
  }
  const result = [];
  for (const [i, pane] of [...unique.values()].entries()) {
    const d = span(pane), c = middle(pane), axis = d[0] < d[2] ? 0 : 2, across = axis === 0 ? 2 : 0;
    const sign = Math.sign(c[axis] - (axis === 0 ? f.cx : f.cz));
    const angle = axis === 0 ? sign * 90 : sign > 0 ? 0 : 180, w = d[across], h = d[1];
    c[axis] += sign * d[axis] / 2;
    local(...c, angle, () => {
      wallBox(M.trim, 0, 0, -.065, w + .13, h + .13, .075);
      decal(M.glass, 0, 0, 0, w, h, '+z');
      for (const s of [-1, 1]) decal(M.linen, s * (w / 2 - .025), .015, .003, .032, h - .03, '+z');
      if (i % 4 === 0) {
        decal(M.wood, 0, -h / 2 + .055, .004, w - .10, .025, '+z');
        for (let j = -1; j <= 1; j++) {
          decal(j ? M.cloth : M.accent, .10 * j, -h / 2 + .13, .006, .055, .13 + (j ? 0 : .025), '+z');
        }
      } else if (i % 4 === 1) {
        decal(M.pot, w * .22, -h / 2 + .08, .004, .09, .09, '+z');
        decal(M.leafLight, w * .22, -h / 2 + .17, .006, .15, .14, '+z');
      }
      box(M.trim, 0, 0, .008, .035, h, .024);
      box(M.trim, 0, -.0475, .009, w, .035, .024);
      wallBox(M.trim, 0, -h / 2 - .07, -.005, w + .22, .07, .19);
      if (f.kind > 1) atlas(M.names, [0, 199, 256, 30], 0, h / 2 + .033, -.023,
        w + .10, .048);
    });
    result.push({ c, axis, sign, angle, w, h });
  }
  return result;
}

function doors(M, groups, f) {
  const cream = groups.find(g => g.sourceMaterial === 0 && g.color[0] > .9);
  const green = groups.find(g => g.sourceMaterial === 1 && g.color[0] > .13 && g.color[0] < .14);
  const frames = new Map(), leaves = new Map();
  for (const p of components(cream)) if (span(p)[1] > 1.4 && span(p)[1] < 1.6) {
    const key = middle(p)[0].toFixed(3);
    if (!frames.has(key) || p.box.max[2] > frames.get(key).box.max[2]) frames.set(key, p);
  }
  for (const p of components(green)) if (span(p)[1] > 1) {
    const key = middle(p)[0].toFixed(3);
    if (!leaves.has(key) || p.box.max[2] > leaves.get(key).box.max[2]) leaves.set(key, p);
  }
  for (const [key, p] of leaves) {
    emit(frames.get(key), M.trim);
    emit(p, M.accent);
    const c = middle(p), d = span(p), front = p.box.max[2];
    for (const s of [-1, 0, 1]) box(M.brass, c[0] + s * d[0] * .30, c[1], front + .009, .018, d[1] - .20, .012);
    box(M.brass, c[0] + d[0] * .29, c[1] + .02, front + .031, .025, .095, .05);
    if (!near(c[0], f.entrance.x)) {
      box(M.accent, c[0], 1.82, front - .02, .38, .16, .055);
      atlas(M.labels, [160, 40, 96, 32], c[0], 1.82, front + .012, .35, .13);
    }
  }
}

function lantern(M, x, y, z) {
  local(x, y, z, 0, () => {
    wallBox(M.iron, 0, 0, .013, .055, .16, .055);
    box(M.iron, 0, .035, .075, .025, .025, .12);
    roundedBox(M.lamp, 0, -.025, .115, .085, .12, .075, .008, soft);
    for (const s of [-1, 1]) box(M.accent, 0, -.025 + s * .072, .115, .12, .025, .10);
  });
}

function nameplate(M, row, f) {
  const signZ = f.kind === 1 ? f.front + .142 : f.limit - .045;
  const signY = f.kind === 1 ? 1.84 : 1.95, signW = f.kind === 1 ? 1.36 : 1.48;
  wallBox(M.accent, f.cx, signY, signZ, signW, .23, .08);
  atlas(M.names, [0, (f.kind - 1) * 64, 256, 64], f.cx, signY, signZ + .044, signW - .035, .207);
  const x = f.cx + (f.kind === 1 ? .48 : .56), z = f.front + .105;
  lantern(M, x, 1.62, z);
  wallBox(M.accent, x, 1.36, z + .021, .22, .13, .042);
  atlas(M.labels, [(f.kind - 1) * 80, 0, 80, 36], x, 1.36, z + .046, .205, .108);
  const mailX = f.kind === 1 ? f.cx - .47 : f.cx - .665;
  const mailZ = f.kind === 1 ? z + .03 : f.limit - .15;
  roundedBox(M.accent, mailX, .88, mailZ, .20, .20, .065, .01, soft);
  box(M.iron, mailX, .934, mailZ + .038, .15, .015, .013);
  atlas(M.labels, [0, 40, 64, 32], mailX, .85, mailZ + .039, .175, .073);
  // Catalog entrances are approach markers 0.1 m beyond the stated envelope.
  // Keep the measured doorway, its real steps and the open porch beneath its
  // original roof; its axis and facing match the marker exactly.
  if (!near(row.entrance.x, f.cx) || row.entrance.nx !== 0 || row.entrance.nz !== 1)
    throw Error('Unexpected izba entrance axis');
}

function flowerBox(M, win) {
  local(...win.c, win.angle, () => {
    const y = -win.h / 2 - .18, w = win.w + .09;
    wallBox(M.accent, 0, y, .012, w, .13, .15);
    decal(M.soil, 0, y + .067, .015, w - .04, .11, 'up');
    for (const s of [-1, 1]) wallBox(M.iron, s * w * .31, y - .025, -.030, .025, .17, .07);
    for (const s of [-1, 0, 1]) {
      foliage(s ? M.leaf : M.leafLight, s * w * .30, y + .12, .025, .18, .16, .13);
      box(M.flower, s * w * .30, y + .21, .035, .048, .035, .047);
    }
  });
}

function awning(M, win) {
  local(...win.c, win.angle, () => {
    const y = win.h / 2 + .14;
    transform(box(M.accent, 0, y, .045, win.w + .25, .035, .22), { rotX: 12, about: [0, y, -.065] });
    for (const s of [-1, 0, 1]) transform(box(M.cloth, s * .20, y + .021, .045, .082, .008, .216),
      { rotX: 12, about: [0, y, -.065] });
    box(M.accent, 0, y - .035, .150, win.w + .25, .065, .025);
    for (const s of [-1, 1]) wallBox(M.iron, s * (win.w / 2 + .085), y - .04, -.04, .025, .12, .09);
  });
}

function planter(M, x, z, base = 0, scale = 1) {
  tube(M.pot, x, base + .12 * scale, z, .112 * scale, .24 * scale);
  tube(M.trim, x, base + .231 * scale, z, .12 * scale, .035 * scale);
  tube(M.soil, x, base + .254 * scale, z, .099 * scale, .01 * scale);
  for (const s of [-1, 0, 1]) foliage(s ? M.leaf : M.leafLight, x + s * .055 * scale,
    base + .37 * scale, z, .18 * scale, .25 * scale, .17 * scale);
  for (const s of [-1, 1]) box(M.flower, x + s * .052 * scale, base + .48 * scale,
    z + .015 * scale, .047 * scale, .035 * scale, .043 * scale);
}

function porchFinish(M, f, groups) {
  const enamel = groups.find(g => g.sourceMaterial === 1 && g.color[0] > .13 && g.color[0] < .14);
  for (const p of components(enamel)) if (span(p)[1] < 1) {
    const c = middle(p), z = p.box.max[2];
    for (const s of [-1, 1]) wallBox(M.iron, c[0], c[1] + s * .29, z + .006, .14, .025, .012);
  }
  if (f.kind === 1) return;
  const gold = groups.find(g => g.sourceMaterial === 1 && g.color[0] > .61 && g.color[0] < .63);
  const deck = components(gold).find(p => near(span(p)[1], .13));
  if (!deck) throw Error('Original porch deck was not found');
  const top = deck.box.max[1], c = middle(deck), d = span(deck);
  for (let i = -3; i <= 3; i++) decal(M.wall, c[0] + i * .20, top + .003, c[2], .007, d[2] - .025, 'up');
  box(M.accent, f.cx, top + .006, f.limit - .30, .59, .012, .30);
  atlas(M.labels, [0, 208, 256, 48], f.cx, top + .015, f.limit - .30, .55, .22, 'up');
}

function bench(M, x, z, width = .80, base = 0) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * width * .34, base + .145, z, .045, .29, .21);
    box(M.iron, x + s * width * .34, base + .37, z - .105, .035, .32, .035);
  }
  for (const s of [-1, 0, 1]) box(M.wood, x, base + .30, z + s * .08, width, .045, .067, { uv: .7 });
  for (const y of [.40, .50]) box(M.wood, x, base + y, z - .12, width, .075, .04, { uv: .7 });
}

function bin(M, x, z) {
  roundedBox(M.accent, x, .22, z, .24, .44, .23, .014, soft);
  box(M.cloth, x, .447, z, .26, .032, .25);
  wallBox(M.iron, x, .37, z + .119, .16, .046, .015);
  atlas(M.labels, [64, 40, 96, 32], x, .22, z + .124, .205, .079);
}

function ac(M, f) {
  local(f.cx, 1.37, f.back - .105, 180, () => {
    for (const s of [-1, 1]) {
      wallBox(M.iron, s * .17, -.08, .008, .03, .27, .036);
      box(M.iron, s * .17, -.20, .065, .03, .028, .13);
    }
    wallBox(M.steel, 0, -.035, .072, .52, .30, .11);
    atlas(M.labels, [0, 80, 128, 128], -.105, -.035, .131, .258, .258);
    atlas(M.labels, [128, 80, 128, 128], .157, -.035, .132, .19, .258);
    tube(M.pipe, .285, -.28, .018, .013, .47);
    box(M.pipe, .25, -.505, .018, .09, .026, .026);
  });
}

function drain(M, f, back = false) {
  const x = f.cx + (back ? -1 : 1) * (f.w / 2 - .10);
  const z = back ? f.back - .20 : f.front + .20, top = f.eave, bottom = .16;
  tube(M.pipe, x, (top + bottom) / 2, z, .024, top - bottom);
  for (const y of [.35, 1.71, top - .12])
    box(M.iron, x, y, z + (back ? .045 : -.045), .060, .035, .12);
  box(M.pipe, x, bottom + .025, z + (back ? -.005 : .035), .048, .05, back ? .06 : .09);
}

function street(M, f, windows) {
  const frontWindows = windows.filter(w => w.axis === 2 && w.sign === 1 && w.c[1] < 1.5);
  const left = frontWindows.filter(w => w.c[0] < f.cx).sort((a, b) => a.c[0] - b.c[0])[0];
  const right = frontWindows.filter(w => w.c[0] > f.cx).sort((a, b) => a.c[0] - b.c[0])[0];
  if (f.kind === 1 && left) awning(M, left);
  if (right) flowerBox(M, right);
  const z = f.kind === 1 ? f.limit - .17 : f.front + .52;
  bench(M, f.cx - (f.kind === 1 ? 1.00 : 1.30), z, f.kind === 1 ? .78 : .90);
  bin(M, f.cx + (f.kind === 1 ? .87 : 1.42), f.kind === 1 ? f.limit - .15 : f.front + .52);
  planter(M, f.cx + (f.kind === 1 ? 1.40 : 1.90), f.kind === 1 ? f.limit - .16 : f.front + .44, 0, .86);
  if (f.kind > 1) planter(M, f.cx - .98, f.limit - .28, 0, .94);
  if (f.kind === 3) {
    const upper = windows.find(w => w.axis === 2 && w.sign === 1 && w.c[1] > 2.5 && w.c[0] < f.cx);
    if (upper) flowerBox(M, upper);
  }
  ac(M, f); drain(M, f); drain(M, f, true);
}

function exactBounds(row) {
  const old = bounds(allParts().flatMap(p => p.positions));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(old.min[k] - lo[k]) > .0001 || Math.abs(old.max[k] - hi[k]) > .0001)
    throw Error(`${row.short}: part outside original envelope on axis ${k}: ${old.min[k]} .. ${old.max[k]}`);
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3;
      p.positions[i] = lo[k] + (p.positions[i] - old.min[k]) * (hi[k] - lo[k]) / (old.max[k] - old.min[k]);
    }
    p.box = bounds(p.positions);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points exceeds 10000`);
}

export default async function make(row) {
  const kind = +row.short.match(/izba-(\d+)/)[1];
  if (![1, 2, 3].includes(kind)) throw Error(`Unrecognised izba: ${row.short}`);
  const f = form(row, kind), { materials, M } = palette(kind), groups = original(row.short);
  structure(M, row, f, groups);
  const wins = windows(M, f, groups);
  doors(M, groups, f);
  nameplate(M, row, f);
  street(M, f, wins);
  porchFinish(M, f, groups);
  exactBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15, far: .32 } };
}
