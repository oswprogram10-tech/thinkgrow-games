import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, RECTS } from './_bundle-bld459-art.mjs';

const PITCH = 1.65;
const soft = { seg: 1, res: 30 };
const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  positions.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
  return { min, max };
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(M, rect, x, y, z, w, h, facing = '+z') {
  const part = decal(M.labels, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? rh : rw)) / 256);
}

function foliage(M, x, y, z, rx, ry, rz, light = false) {
  const vertices = [[0, ry, 0], [0, -ry, 0], [-rx, 0, 0], [0, 0, rz], [rx, 0, 0], [0, 0, -rz]];
  const positions = vertices.flatMap(p => [x + p[0], y + p[1], z + p[2]]);
  allParts().push({ material: light ? M.leafLight : M.leaf, positions,
    normals: [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat(),
    uvs: Array(12).fill(0), indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2],
    box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94731, .87137, .70838, 1], [.96, .885, .70, 1], [.95, .865, .68, 1]][kind - 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('parapet', [.94, .86, .68, 1]);
  add('plinth', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('glass', [.34670, .62396, .55834, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('door', [[.138, .262, .227, 1], [.10, .20, .29, 1], [.30, .115, .060, 1]][kind - 1]);
  add('accent', [[.10, .29, .22, 1], [.12, .235, .34, 1], [.38, .16, .08, 1]][kind - 1]);
  add('brass', [.61721, .40198, .16513, 1]);
  add('iron', rgba(P.charcoal, .38)); add('steel', rgba(P.steel, .52));
  add('pipe', rgba(P.teal, .58)); add('lamp', rgba(P.butter));
  add('curtain', rgba(P.ivory, .92)); add('cloth', rgba([P.blush, P.sky, P.peach][kind - 1], .80));
  add('pot', rgba(P.clay, .80)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .57));
  add('wood', [1, 1, 1, 1], { texture: 1 }); add('labels', [1, 1, 1, 1], { texture: 0 });
  return { materials, M };
}

// Measured source modules. The 1.65 m storeys and 1.30 m door are deliberately
// miniature; stretching them would change the catalog silhouettes.
export function form(row, kind) {
  let blocks;
  if (kind === 1) {
    const w = (row.w - .36) / 3, dx = (row.w - w - .4) / 2;
    blocks = [-dx, 0, dx].map((x, i) => ({ x, z: -.26, w, d: row.d - .92, bottom: .16, floors: 2, column: i, outerLeft: i === 0, outerRight: i === 2 }));
  } else if (kind === 2) {
    const w = (row.w - .82) / 2, d = row.d - 1.32;
    blocks = [];
    for (let level = 0; level < 3; level++) for (let column = 0; column < 2; column++) {
      const x = row.entrance.x + column * 2.4 + (level % 2 ? .45 : 0);
      blocks.push({ x, z: -.06 - level * .2, w, d, bottom: .16 + level * PITCH, floors: 1, level, column,
        outerLeft: column === 0, outerRight: column === 1 });
    }
  } else {
    const w = (row.w - 1.7) / 2, dx = (row.w - w - .4) / 2;
    blocks = [-dx, dx].map((x, i) => ({ x, z: -.31, w, d: row.d - 1.02, bottom: .16, floors: 3, column: i,
      outerLeft: i === 0, outerRight: i === 1 }));
    blocks.push({ x: 0, z: -.11, w: 1.4, d: 4, bottom: .16, floors: 2, common: true });
  }
  const front = kind === 3 ? 1.89 : blocks[0].z + blocks[0].d / 2;
  return { kind, blocks, front, benchX: kind === 1 ? -2.3 : kind === 2 ? .975 : -2 };
}

function flatRoof(M, b) {
  const y = b.bottom + b.floors * PITCH, w = b.w + .3, d = b.d + .3;
  box(M.roof, b.x, y + .065, b.z, w, .13, d);
  // Keep the source's separate paired cream parapets between adjacent modules.
  for (const s of [-1, 1]) {
    box(M.parapet, b.x + s * w / 2, y + .14, b.z, .1, .28, d);
    box(M.parapet, b.x, y + .14, b.z + s * d / 2, w, .28, .1);
  }
  // This blue common-block roof panel already exists in the third original.
  if (b.common) box(M.canopy, b.x, y + .13, b.z, 1.65, .16, 4.25);
}

function solid(M, b, kind) {
  const height = b.floors * PITCH;
  box(M.plinth, b.x, b.bottom - .08, b.z, b.w + .08, .16, b.d + .08);
  box(M.wall, b.x, b.bottom + height / 2, b.z, b.w, height, b.d);
  for (let floor = 1; floor < b.floors; floor++) {
    box(M.trim, b.x, b.bottom + floor * PITCH + .0025, b.z, b.w + .09, .075, b.d + .09);
  }
  if (kind === 1) box(M.canopy, b.x, .06, b.z + b.d / 2 + .09, b.w + .03, .12, .13);
  flatRoof(M, b);
}

function frame(M, w, h) {
  const gw = w - .13, gh = h - .13;
  const corners = (ww, hh, zz) => [[-ww / 2, -hh / 2, zz], [ww / 2, -hh / 2, zz], [ww / 2, hh / 2, zz], [-ww / 2, hh / 2, zz]];
  const positions = [...corners(w, h, .0625), ...corners(gw, gh, .0625),
    ...corners(w, h, -.0125), ...corners(gw, gh, -.0125)].flat();
  const indices = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    indices.push(i, j, j + 4, i, j + 4, i + 4, j, i, i + 8, j, i + 8, j + 8,
      i + 4, j + 4, j + 12, i + 4, j + 12, i + 12);
  }
  allParts().push({ material: M.trim, positions, normals: Array.from({ length: 16 }, () => [0, 0, 1]).flat(),
    uvs: Array(32).fill(0), indices, box: bounds(positions) });
}

function pane(M, x, y, z, w, angle, index, h = .9) {
  local(x, y, z, angle, () => {
    frame(M, w, h);
    // The originals use opaque, clean green glazing, not a glass texture.
    decal(M.glass, 0, 0, .09, w - .13, h - .13, '+z');
    box(M.trim, 0, 0, .098, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .098, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
    if (index % 3 === 0) {
      for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .10), .015, .096, .055, h - .18, '+z');
    }
    if (index % 5 === 1) {
      for (let i = 0; i < 3; i++) decal(i === 1 ? M.cloth : M.wood,
        -.16 + i * .075, -h / 2 + .17 + i % 2 * .02, .10, .05, .17 + i % 2 * .04, '+z');
    }
    if (index % 7 === 2) {
      decal(M.pot, w * .23, -h / 2 + .14, .099, .11, .13, '+z');
      foliage(M, w * .23, -h / 2 + .28, .102, .085, .095, .012, true);
    }
    if (index % 5 === 3) {
      // A drawn-back coloured curtain and a little table make occupied rooms
      // legible without texturing or tinting the clean source-green glazing.
      decal(M.cloth, -w / 2 + .115, .025, .097, .08, h - .19, '+z');
      decal(M.wood, w * .18, -h / 2 + .17, .101, .19, .035, '+z');
      decal(M.lamp, w * .18, -h / 2 + .25, .102, .085, .10, '+z');
    }
  });
}

function windows(M, b, kind, counter) {
  if (b.common) {
    for (const s of [-1, 1]) pane(M, s * .49, .955, 1.89, .81, 0, counter.value++, 1.15);
    return;
  }
  const paired = kind !== 1, nx = paired ? 2 : 1, nz = kind === 3 ? 3 : 2;
  const ww = paired ? b.w * 7 / 30 + .13 : .79;
  for (let floor = 0; floor < b.floors; floor++) {
    const y = b.bottom + .88 + floor * PITCH;
    for (const s of [-1, 1]) {
      for (let i = 0; i < nx; i++) {
        const dx = (i - (nx - 1) / 2) * b.w / 3;
        pane(M, b.x + dx, y, b.z + s * b.d / 2, ww, s === 1 ? 0 : 180, counter.value++);
      }
      const outside = s < 0 ? b.outerLeft : b.outerRight;
      if (!outside && !(kind === 3 && floor === 2)) continue;
      for (let i = 0; i < nz; i++) {
        const dz = (i - (nz - 1) / 2) * b.d / (nz + 1);
        pane(M, b.x + s * b.w / 2, y, b.z + dz, .73, s * 90, counter.value++);
      }
    }
  }
}

function porch(M, f, row) {
  const x = row.entrance.x, wall = f.front, door = wall + .155;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(row.entrance.z - wall - .64) > 1e-6)
    throw Error('Expected the original +z interaction marker beneath the open porch');
  box(M.canopy, x, 1.69, wall + .36, 1.42, .1, .72);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .53, .82, wall + .59, .065, 1.64, .065);
    box(M.trim, x + s * .455, .87, wall + .06, .07, 1.42, .08);
    box(M.door, x + s * .419, .81, wall + .0775, .02, 1.3, .155);
  }
  box(M.trim, x, 1.545, wall + .06, .84, .07, .08);
  // The door stays in the house wall behind the open canopy and its two posts.
  box(M.door, x, .81, door - .03, .82, 1.3, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, door + .009, .018, 1.1, .012);
  box(M.brass, x + .24, .83, door + .065, .027, .19, .035);
  for (const y of [.77, .89]) box(M.brass, x + .24, y, door + .037, .027, .018, .06);
  box(M.plinth, x, .04, wall + .28, 1.34, .08, .5);
  box(M.trim, x, .105, wall + .18, 1.10, .05, .30);
  box(M.trim, x, .145, wall + .11, .85, .03, .16);
  box(M.iron, x, .134, wall + .28, .62, .008, .14);
  const signZ = f.kind === 2 ? wall + .22 : wall + .03;
  const signW = f.kind === 3 ? 1.36 : 1.90;
  const signY = f.kind === 2 ? 1.95 : 1.975, signH = f.kind === 2 ? .26 : .34;
  roundedBox(M.accent, x, signY, signZ, signW, signH, .06, .012, soft);
  label(M, RECTS.names[f.kind - 1], x, signY, signZ + .034, signW - .055, signH - .04);
  for (const s of [-1, 1]) {
    box(M.iron, x + s * .61, 1.34, wall + .027, .09, .17, .054);
    roundedBox(M.lamp, x + s * .61, 1.34, wall + .066, .065, .12, .03, .006, soft);
    box(M.accent, x + s * .61, 1.438, wall + .04, .13, .025, .10);
  }
  const numberX = x - (f.kind === 2 ? .96 : f.kind === 3 ? 1.03 : .80);
  const numberZ = f.kind === 3 ? 1.79 : wall;
  box(M.accent, numberX, 1.36, numberZ + .025, .30, .15, .05);
  label(M, RECTS.numbers[f.kind - 1], numberX, 1.36, numberZ + .054, .275, .12);
  label(M, RECTS.entry, x, 1.525, door + .007, .38, .09);
  const mx = x + (f.kind === 2 ? .90 : f.kind === 3 ? 1.06 : .86);
  const mz = f.kind === 3 ? 1.79 : wall;
  for (let i = 0; i < 2; i++) {
    box(M.accent, mx, 1.02 - i * .22, mz + .065, .22, .19, .13);
    box(M.brass, mx, 1.065 - i * .22, mz + .137, .14, .018, .014);
  }
  label(M, RECTS.mail, mx, .65, mz + .008, .30, .09);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .13 * scale, .26 * scale, { seg: 8, res: 30 });
  cylinder(M.trim, x, .255 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 30 });
  box(M.wood, x, .36 * scale, z, .025, .24 * scale, .025);
  for (let i = 0; i < 4; i++) foliage(M, x + Math.sin(i * 2.4) * .06 * scale,
    (.35 + i * .06) * scale, z + Math.cos(i * 2.4) * .045 * scale, .12 * scale, .12 * scale, .095 * scale, i % 2 === 0);
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * .37, .14, z, .05, .28, .27);
    box(M.iron, x + s * .37, .37, z - .12, .035, .36, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .305, z - .09 + i * .09, 1.05, .05, .072);
  for (let i = 0; i < 2; i++) box(M.wood, x, .435 + i * .085, z - .125, 1.05, .065, .03);
}

function flowerBox(M, x, z, y, w = .60, depth = .20) {
  const offset = .03 + depth / 2;
  for (const s of [-1, 1]) box(M.iron, x + s * w * .36, y - .02, z + .065, .03, .18, .13);
  box(M.pot, x, y, z + offset, w, .13, depth);
  for (let i = 0; i < 4; i++) {
    const xx = x - w * .36 + i * w * .24;
    foliage(M, xx, y + .12 + i % 2 * .025, z + offset, .095, .08, .065, i % 2 === 0);
    decal(M.cloth, xx, y + .20 + i % 2 * .025, z + offset + .07, .035, .035, '+z');
  }
}

function street(M, f) {
  const kind = f.kind, front = kind === 3 ? 1.79 : f.front, z = front + .32;
  bench(M, f.benchX, z);
  plant(M, kind === 1 ? -3.18 : kind === 2 ? -2.43 : -3.10, z, .84);
  plant(M, kind === 1 ? 3.18 : kind === 2 ? .10 : 3.12, z + .06, .76);
  const binX = kind === 1 ? 2.32 : kind === 2 ? 2.10 : 2.31;
  for (let i = 0; i < 2; i++) {
    const x = binX + i * .35;
    roundedBox(i ? M.accent : M.pipe, x, .205, z, .27, .41, .24, .014, soft);
    box(M.iron, x, .425, z, .30, .03, .26);
    label(M, RECTS.recycling, x, .27, z + .124, .24, .07);
  }
  const b = f.blocks.find(b => b.outerRight && (kind !== 2 || b.level === 0));
  const wx = b.x + (kind === 1 ? 0 : b.w / 6);
  flowerBox(M, wx, b.z + b.d / 2, .53, kind === 1 ? .69 : .59);
  // A small wall-supported secondary awning retains the blue source canopy hue.
  const ax = kind === 1 ? -2.3 : kind === 2 ? .975 : -2;
  const ay = kind === 2 ? 1.57 : 3.21;
  for (const s of [-1, 1]) box(M.iron, ax + s * .30, ay - .06, front + .075, .025, .12, .15);
  box(M.canopy, ax, ay, front + .14, kind === 1 ? 1.02 : 1.72, .055, .30);
  box(M.canopy, ax, ay - .045, front + .28, kind === 1 ? 1.02 : 1.72, .065, .02);
  const stripes = kind === 1 ? 5 : 8;
  for (let i = 0; i < stripes; i++) box(M.trim, ax + (i - (stripes - 1) / 2) * .19,
    ay - .045, front + .294, .035, .055, .006);
}

function neighborhood(M, f) {
  // Small facade-mounted plates articulate the original repeated modules.
  // All plates remain below the roof line, including on the stepped stack.
  for (const b of f.blocks) {
    const index = b.common ? 2 : f.kind === 2 ? b.level : b.column;
    const y = b.bottom + b.floors * PITCH - (f.kind === 2 ? .10 : .18);
    for (const s of [-1, 1]) {
      if (f.kind === 2 && b.level === 0 && b.column === 0 && s === 1) continue;
      const z = b.z + s * b.d / 2;
      box(M.accent, b.x, y, z + s * .016, .27, .16, .032);
      label(M, RECTS.units[index], b.x, y, z + s * .036, .235, .135, s === 1 ? '+z' : '-z');
    }
  }
  const nx = f.kind === 1 ? 2.3 : f.kind === 2 ? 2.0 : 0;
  const ny = f.kind === 1 ? 1.995 : f.kind === 2 ? 1.12 : 2.65;
  const nz = f.front, nw = f.kind === 3 ? .62 : f.kind === 2 ? .29 : .57;
  const nh = f.kind === 3 ? .36 : f.kind === 2 ? .29 : .19;
  box(M.wood, nx, ny, nz + .025, nw, nh, .05);
  label(M, RECTS.notice, nx, ny, nz + .054, nw - .035, nh - .035);

  const b = f.kind === 1 ? f.blocks[2] : f.kind === 2 ? f.blocks[1] : f.blocks[0];
  const px = f.kind === 1 ? b.x : b.x - b.w / 6;
  local(px, 0, b.z - b.d / 2, 180, () => flowerBox(M, 0, 0, .53, .58, .12));

  const meterX = f.kind === 1 ? 1.12 : f.kind === 2 ? 1.97 : 0;
  const meterZ = f.kind === 3 ? -2.11 : f.blocks[0].z - f.blocks[0].d / 2;
  local(meterX, .99, meterZ, 180, () => {
    box(M.iron, 0, 0, .014, .32, .42, .028);
    roundedBox(M.steel, 0, 0, .07, .28, .36, .11, .012, soft);
    decal(M.iron, 0, .055, .13, .18, .12, '+z');
    cylinder(M.trim, 0, -.085, .139, .052, .012, { axis: 'z', seg: 8, res: 30 });
    for (let i = 0; i < 3; i++) decal(M.brass, -.047 + i * .047, .055, .135, .028, .055, '+z');
    box(M.pipe, 0, .32, .0125, .025, .28, .025);
  });
}

function ac(M, wallX, y, z) {
  local(wallX, y, z, 90, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .21, -.18, .085, .03, .03, .17);
      box(M.iron, s * .21, -.11, .016, .03, .16, .032);
    }
    roundedBox(M.trim, 0, 0, .09, .56, .33, .17, .014, soft);
    cylinder(M.iron, -.11, 0, .181, .116, .012, { axis: 'z', seg: 10, res: 30 });
    cylinder(M.steel, -.11, 0, .192, .037, .01, { axis: 'z', seg: 8, res: 30 });
    for (let i = 0; i < 4; i++) box(M.steel, .17, -.085 + i * .055, .181, .13, .016, .012);
    box(M.pipe, .29, -.10, .032, .03, .35, .045);
  });
}

function drain(M, x, back, bottom, top) {
  cylinder(M.pipe, x, (bottom + top) / 2, back - .045, .027, top - bottom, { seg: 8, res: 30 });
  for (const y of [bottom + .18, top - .18]) box(M.iron, x, y, back - .024, .065, .025, .06);
}

function utilities(M, f) {
  const kind = f.kind;
  const b = f.blocks.find(b => b.outerRight && (kind !== 2 || b.level === 1));
  ac(M, b.x + b.w / 2, kind === 2 ? 2.025 : 1.98, b.z);
  if (kind === 2) {
    for (let level = 0; level < 3; level++) {
      const block = f.blocks.find(b => b.level === level), back = block.z - block.d / 2;
      const bottom = .15 + level * PITCH, top = 1.80 + level * PITCH;
      drain(M, .10, back, bottom, top);
      if (level > 0) cylinder(M.pipe, .10, bottom, back + .055, .027, .20, { axis: 'z', seg: 8, res: 30 });
    }
  } else {
    const outer = kind === 1 ? 3.24 : 3.08;
    for (const s of [-1, 1]) {
      const wing = f.blocks.find(b => s < 0 ? b.outerLeft : b.outerRight);
      drain(M, s * outer, wing.z - wing.d / 2, .15, wing.bottom + wing.floors * PITCH - .06);
      box(M.pipe, s * outer, .15, wing.z - wing.d / 2 - .07, .054, .054, .10);
    }
  }
}

function check(row) {
  const target = [row.w, row.h, row.d], positions = allParts().flatMap(p => p.positions), b = bounds(positions);
  for (let k = 0; k < 3; k++) {
    const expected = k === 1 ? 0 : -target[k] / 2;
    if (Math.abs(b.min[k] - expected) > 1e-6 || Math.abs(b.max[k] - b.min[k] - target[k]) > 1e-6)
      throw Error(`Exposed-module exact bounds axis ${k}: ${b.min[k]} .. ${b.max[k]}, target ${target[k]}`);
  }
  if (positions.length / 3 > 10000) throw Error(`Exposed-module point budget: ${positions.length / 3}`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/module-(\d+)/)[1]), f = form(row, kind), { materials, M } = palette(kind);
  for (const b of f.blocks) solid(M, b, kind);
  const counter = { value: 0 };
  for (const b of f.blocks) windows(M, b, kind, counter);
  porch(M, f, row); street(M, f); utilities(M, f); neighborhood(M, f);
  check(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
