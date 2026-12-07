import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { source, bounds, emitRaw, trimFaces } from './_bundle-bld441-source.mjs';
import { bundleTextures } from './_bundle-bld441-art.mjs';

const near = (a, b) => Math.abs(a - b) < .001;
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 20 };

export function form(row) {
  const kind = +row.short.match(/highrise-(\d+)/)[1], shift = kind === 2 ? -.0275 : 0;
  return { kind, index: kind - 1, shift, front: 2.84 + shift, back: -3.36 + shift,
    towerX: kind === 3 ? -1 : 0, towerZ: -.76 + shift,
    floors: kind === 2 ? 15 : 12, entrance: row.entrance };
}

function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function atlas(m, rect, x, y, z, w, h, facing = '+z', tw = 512, th = 512) {
  const part = decal(m, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

function materialsFor(f) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.kind === 2 ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('podium', [.50, .425, .295, 1]);
  add('stone', [.57758, .521, .41254, 1]);
  add('glass', [.34670, .62396, .55834, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('door', [.13843, .26225, .22697, 1]);
  add('accent', [[.055, .235, .29, 1], [.43, .11, .055, 1], [.065, .27, .18, 1]][f.index]);
  add('iron', rgb(P.charcoal, .38)); add('steel', rgb(P.steel, .62));
  add('brass', rgb(P.brass, .72)); add('lamp', rgb(P.butter));
  add('curtain', rgb(f.kind === 2 ? P.peach : f.kind === 3 ? P.mint : P.ivory));
  add('pot', rgb(P.clay, .68)); add('leaf', rgb(P.sage, .40)); add('leafLight', rgb(P.mint, .60));
  add('soil', [.13, .075, .035, 1]);
  for (const c of ['blush', 'mint', 'lilac', 'butter', 'sky', 'navy']) add(c, rgb(P[c]));
  add('names', [1, 1, 1, 1], { texture: 0 }); add('shops', [1, 1, 1, 1], { texture: 1 });
  add('labels', [1, 1, 1, 1], { texture: 2 }); add('wood', [1, 1, 1, 1], { texture: 3 });
  return { materials, M };
}

function direction(p, f) {
  if (p.d[2] < p.d[0]) return [0, 0, p.c[2] > (p.c[1] > 3.4 ? f.towerZ : -.26 + f.shift) ? 1 : -1];
  return [p.c[0] > (p.c[1] > 3.4 ? f.towerX : 0) ? 1 : -1, 0, 0];
}

function shell(row, f, M, materials) {
  const original = source(row.short), windows = original.solids.filter(p => p.sourceMaterial === 2);
  const replaced = new Set(), panes = [];
  const sourceMaterials = new Map();
  function materialFor(p) {
    if (p.sourceMaterial === 0) {
      if (near(p.color[0], .94731)) return M.trim;
      if (near(p.color[0], .86316)) return M.wall;
      if (near(p.color[0], .41254)) return M.podium;
      if (near(p.color[0], .57758)) return M.stone;
    }
    if (p.sourceMaterial === 1 && near(p.color[0], .12214)) return M.roof;
    if (p.sourceMaterial === 1 && near(p.color[0], .14413)) return M.canopy;
    const key = `${p.sourceMaterial}:${p.color.join(',')}`;
    if (!sourceMaterials.has(key)) sourceMaterials.set(key, materials.push({ name: `Original ${key}`,
      color: p.color.map((v, k) => k < 3 && p.metallic > .3 ? v * (1 - p.metallic) : v),
      ...(p.alpha === 'BLEND' ? { alpha: 'blend' } : {}) }) - 1);
    return sourceMaterials.get(key);
  }
  for (const glass of windows) {
    const n = direction(glass, f), axis = n[0] ? 0 : 2, horizontal = axis === 0 ? 2 : 0;
    const frame = original.solids.find(p => p.sourceMaterial === 0 && near(p.color[0], .94731) &&
      near(p.c[1], glass.c[1]) && near(p.c[horizontal], glass.c[horizontal]) &&
      near(p.c[axis], glass.c[axis] - n[axis] * .047) &&
      near(p.d[horizontal], glass.d[horizontal] + .13) && near(p.d[1], glass.d[1] + .13) &&
      near(p.d[axis], .075));
    if (!frame) throw Error(`Missing measured window frame ${glass.sourceIndex}`);
    const members = [frame, ...[1, 2, 3].map(i => original.solids.find(p =>
      p.sourceMaterial === 0 && near(p.sourceIndex, frame.sourceIndex + i)))];
    if (members.some(p => !p)) throw Error('Incomplete source window');
    const outward = normal => normal[axis] * n[axis] > .5;
    members.forEach((p, i) => {
      replaced.add(p);
      const part = box(M.trim, ...p.c, ...[p.d[0], p.d[1], p.d[2]]);
      if (i === 0) trimFaces(part, normal => outward(normal) || normal[1] > .5 || Math.abs(normal[horizontal]) > .5);
      else if (i === 1 || i === 2) trimFaces(part, normal => outward(normal));
      else trimFaces(part, normal => outward(normal) || normal[1] > .5 || Math.abs(normal[horizontal]) > .5);
    });
    replaced.add(glass);
    const facing = axis === 0 ? n[0] > 0 ? '+x' : '-x' : n[2] > 0 ? '+z' : '-z';
    const center = [...glass.c]; center[axis] += n[axis] * glass.d[axis] / 2;
    decal(M.glass, ...center, glass.d[horizontal], glass.d[1], facing);
    panes.push({ ...glass, center, facing, axis, horizontal, normal: n });
  }
  for (const p of original.solids) {
    if (replaced.has(p)) continue;
    const entry = p.c[1] < 1.6 && p.min[2] > f.front - .01 && p.c[0] > 1.2 && p.c[0] < 2.8;
    // Replace only the old leaf, frame, threshold and handles. The original
    // 6.5 cm posts and the full-depth blue entrance canopy remain in place.
    if (entry && ((p.sourceMaterial === 0 && p.d[0] > .9) ||
      (p.sourceMaterial === 1 && p.color[0] !== .14413 && p.color[0] !== .48515))) continue;
    box(materialFor(p), ...p.c, ...p.d);
  }
  for (const p of original.raw) {
    if (p.sourceMaterial === 1 && p.color[0] > .6 && p.box.max[1] < 1.4 && p.box.min[2] > f.front) continue;
    emitRaw(p, materialFor(p));
  }
  return panes;
}

function windowLife(M, panes, f) {
  for (let i = 0; i < panes.length; i++) {
    const p = panes[i], w = p.d[p.horizontal], h = p.d[1];
    const shop = p.c[1] < 1.5 && p.facing === '+z' && p.c[2] > f.front;
    const column = Math.round(p.c[0] / 1.7) + 2;
    if (shop && column === 3) continue;
    if (!shop && i % 3 !== f.index) continue;
    const angle = p.facing === '+x' ? 90 : p.facing === '-x' ? -90 : p.facing === '-z' ? 180 : 0;
    local(...p.center, angle, () => {
      if (shop) {
        decal(M.wood, 0, -h * .22, .004, w * .85, .045, '+z');
        shopDisplay(M, f, column, w, h);
        atlas(M.labels, [0, 96, 256, 78], w * .23, h * .30, .006, w * .36, .12);
      } else {
        decal(M.curtain, -w * .405, .01, .003, w * .13, h * .94, '+z');
        if (i % 2) decal(M.curtain, w * .405, .01, .004, w * .13, h * .94, '+z');
        else {
          decal(M.pot, w * .22, -h * .36, .006, .09, .11, '+z');
          decal(M.leaf, w * .22, -h * .21, .009, .15, .16, '+z');
        }
      }
    });
  }
}

function shopDisplay(M, f, column, w, h) {
  const shelf = -h * .22 + .025;
  if (column === 4 && f.kind !== 3) {
    for (const s of [-1, 0, 1]) {
      decal(s ? M.pot : M.blush, s * w * .23, shelf + .055, .007, .14, .11, '+z');
      foliage(s ? M.leaf : M.leafLight, s * w * .23, shelf + .23, .008, .22, .29, .016);
      if (s) decal(M.butter, s * w * .23, shelf + .36, .012, .075, .075, '+z');
    }
  } else if (column === 0 && f.kind === 1) {
    decal(M.iron, -w * .13, shelf + .15, .007, .36, .30, '+z');
    decal(M.steel, -w * .13, shelf + .225, .010, .28, .09, '+z');
    decal(M.brass, -w * .13, shelf + .10, .013, .023, .11, '+z');
    for (const s of [-1, 0, 1]) {
      const x = w * (.12 + (s + 1) * .12);
      decal(M.trim, x, shelf + .05, .008, .08, .10, '+z');
      decal(M.brass, x + .050, shelf + .056, .011, .025, .04, '+z');
    }
  } else if (column === 0 && f.kind === 2) {
    decal(M.pot, 0, shelf + .035, .006, w * .76, .07, '+z');
    for (const s of [-1, 0, 1]) {
      foliage(M.butter, s * w * .23, shelf + .11, .008, .21, .16, .014);
      for (const dx of [-.04, .025]) decal(M.brass, s * w * .23 + dx, shelf + .13, .017, .015, .07, '+z');
    }
  } else if (f.kind === 3 && column >= 2) {
    for (const s of [-1, 1]) {
      const x = s * w * .26;
      decal(M.sky, x, shelf + .15, .007, .24, .20, '+z');
      decal(M.accent, x, shelf + .055, .010, .25, .055, '+z');
      for (const dx of [-.075, .075]) decal(M.iron, x + dx, shelf - .015, .012, .022, .10, '+z');
    }
    decal(M.wood, 0, shelf + .19, .013, .24, .035, '+z');
    decal(M.iron, 0, shelf + .08, .015, .025, .20, '+z');
  } else {
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * w * .17, height = .13 + (j + f.index) % 3 * .035;
      decal([M.blush, M.butter, M.sky, M.lilac][(j + f.index) % 4], x, shelf + height / 2,
        .007, w * .12, height, '+z');
      decal(M.trim, x, shelf + height * .8, .010, w * .085, .018, '+z');
    }
  }
}

function entrance(M, row, f) {
  const { x, z } = f.entrance, y = .81, back = f.front, front = z;
  for (const s of [-1, 1]) {
    box(M.door, x + s * .455, .87, (front + back) / 2, .07, 1.42, front - back);
    box(M.trim, x + s * .455, .87, z + .003, .07, 1.42, .065);
  }
  box(M.door, x, 1.535, (front + back) / 2, .91, .09, front - back);
  box(M.trim, x, 1.545, z + .003, .91, .07, .065);
  box(M.door, x, y, z - .03, .82, 1.30, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .246, y, z + .012, .018, 1.10, .016);
  box(M.brass, x + .24, .81, z + .046, .025, .19, .026);
  for (const yy of [.73, .89]) box(M.brass, x + .24, yy, z + .028, .025, .018, .046);
  const end = row.d / 2;
  box(M.stone, x, .04, end - .16, 1.34, .08, .32);
  box(M.trim, x, .12, z - .055, 1.04, .08, .16);
  box(M.iron, x, .164, z - .035, .65, .008, .09);
  atlas(M.labels, [256, 96, 256, 78], x - .10, 1.24, z + .004, .43, .13);
  const px = x - .53;
  box(M.accent, px, 1.21, 3.438 + f.shift, .13, .16, .055);
  atlas(M.labels, [f.index * 128, 0, 124, 92], px, 1.21, 3.469 + f.shift, .119, .108);
  box(M.iron, x + .53, 1.40, 3.433 + f.shift, .12, .17, .071);
  roundedBox(M.lamp, x + .53, 1.40, 3.486 + f.shift, .10, .12, .04, .01, soft);
  box(M.canopy, x + .53, 1.48, 3.485 + f.shift, .16, .025, .11);
}

function signs(M, f) {
  const z = f.front + .018;
  box(M.accent, -.64, 3.305, z, 4.30, .255, .036);
  atlas(M.names, [0, f.index * 40, 512, 32], -.64, 3.305, z + .022, 4.22, .235, '+z', 512, 128);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.7, zz = 3.045 + f.shift;
    atlas(M.shops, [i % 2 * 256, (f.index * 3 + Math.floor(i / 2)) * 56, 256, 54],
      x, 1.50, zz + .004, 1.49, .177);
  }
  if (f.kind === 2) {
    // Stripes sit on the front edge of the original five terracotta awnings.
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++)
      box(M.trim, (i - 2) * 1.7 + (j - 1.5) * .32, 1.342, 3.586, .055, .065, .003);
  }
}

function foliage(m, x, y, z, w, h, d) {
  const positions = [x, y + h / 2, z, x, y - h / 2, z, x - w / 2, y, z,
    x, y, z + d / 2, x + w / 2, y, z, x, y, z - d / 2];
  const normals = [0, 1, 0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, -1];
  allParts().push({ material: m, positions, normals, uvs: Array(12).fill(0),
    indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2], box: bounds(positions) });
}

function plant(M, x, z, size = 1, floor = 0) {
  cylinder(M.pot, x, floor + .13 * size, z, .15 * size, .26 * size, { seg: 8, res: 20 });
  cylinder(M.trim, x, floor + .26 * size, z, .16 * size, .035 * size, { seg: 8, res: 20 });
  cylinder(M.soil, x, floor + .282 * size, z, .14 * size, .008, { seg: 8, res: 20 });
  for (const s of [-1, 0, 1]) foliage(s ? M.leaf : M.leafLight, x + s * .06 * size,
    floor + (.43 + (s ? 0 : .10)) * size, z + s * .025 * size, .23 * size, .36 * size, .22 * size);
}

function bench(M, x, z, angle = 0, width = 1.12) {
  local(x, 0, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * width * .35, .19, 0, .055, .38, .25);
      box(M.iron, s * width * .35, .48, -.10, .04, .42, .04);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .405, (i - 1) * .084, width, .05, .068, { uv: .7 });
    for (const yy of [.54, .65]) box(M.wood, 0, yy, -.12, width, .085, .035, { uv: .7 });
  });
}

function ac(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .21, -.12, .015, .034, .26, .03);
      box(M.iron, s * .21, -.24, .075, .034, .035, .15);
    }
    roundedBox(M.steel, 0, -.025, .09, .62, .40, .15, .018, soft);
    atlas(M.labels, [0, 264, 256, 240], -.12, -.025, .169, .32, .32);
    atlas(M.labels, [256, 264, 256, 240], .205, -.025, .170, .17, .32);
    box(M.trim, .34, -.22, .018, .035, .35, .035);
  });
}

function drain(M, x, z, top) {
  cylinder(M.steel, x, (top + .10) / 2, z, .025, top - .10, { seg: 8, res: 30 });
  for (let y = .35; y < top; y += 1.65) box(M.iron, x, y, z + .020, .07, .036, .055);
  box(M.steel, x, .125, z - .025, .05, .05, .10);
}

function streetDetails(M, f) {
  const z = 3.29 + f.shift;
  bench(M, -2.52, z, 0, 1.18);
  plant(M, -4.01, z, .90);
  plant(M, 3.94, z, .80);
  for (const i of [0, 1]) {
    const x = -.66 + i * .38;
    roundedBox(i ? M.accent : M.navy, x, .245, z, .30, .49, .27, .02, soft);
    box(M.iron, x, .505, z, .32, .035, .29);
    box(M.iron, x, .405, z + .139, .17, .045, .012);
    atlas(M.labels, [0, 180, 256, 78], x, .275, z + .144, .27, .083);
  }
  ac(M, -4.25, 1.27, -2.75 + f.shift, -90);
  ac(M, f.towerX - 2.25, 5.20, f.towerZ - .18, -90);
  for (const x of [-4.10, 4.10]) drain(M, x, f.back - .075, 3.40);
  // Service door leaf, three-dimensional jambs, pull and threshold on the
  // solid rear wall, entirely inside the original footprint/parapet envelope.
  local(1.95, 0, f.back, 180, () => {
    box(M.door, 0, .87, .026, .74, 1.42, .052);
    for (const s of [-1, 1]) box(M.trim, s * .405, .87, .037, .065, 1.55, .074);
    box(M.trim, 0, 1.6125, .037, .745, .065, .074);
    box(M.brass, .24, .88, .068, .025, .15, .035);
    box(M.stone, 0, .055, .074, 1.00, .11, .15);
    box(M.trim, 0, .135, .060, .84, .05, .12);
    atlas(M.labels, [256, 180, 256, 78], 0, 1.37, .055, .48, .145);
    box(M.iron, -.54, 1.37, .035, .11, .16, .07);
    box(M.lamp, -.54, 1.37, .083, .085, .11, .035);
    box(M.iron, 1.18, .98, .027, .70, .44, .054);
    for (let i = 0; i < 5; i++) box(M.steel, 1.18, .81 + i * .083, .064, .62, .035, .028);
  });
}

function exactEnvelope(row) {
  const b = bounds(allParts().flatMap(p => p.positions));
  const min = [-row.w / 2, 0, -row.d / 2], max = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(b.min[k] - min[k]) > .0001 || Math.abs(b.max[k] - max[k]) > .0001)
    throw Error(`Envelope axis ${k}: ${b.min[k]} .. ${b.max[k]}, expected ${min[k]} .. ${max[k]}`);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 15000) throw Error(`${points} points exceeds the 15000 point budget`);
  console.log(`${row.short}: ${points} points; door (${row.entrance.x}, ${row.entrance.z}) facing +z`);
}

export default async function make(row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected entrance orientation');
  const f = form(row), { materials, M } = materialsFor(f);
  const panes = shell(row, f, M, materials);
  windowLife(M, panes, f); entrance(M, row, f); signs(M, f); streetDetails(M, f);
  exactEnvelope(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
