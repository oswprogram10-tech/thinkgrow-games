import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld428-art.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const eps = 1e-5;

// Dimensions measured from all five originals. The 004 street awnings occupy
// the extra 0.40 m at the front; its masonry is consequently 0.20 m behind zero.
function form(row, kind) {
  const w = row.w - .4, d = row.d - (kind === 4 ? .8 : .4), cz = kind === 4 ? -.2 : 0;
  const floors = Math.round((row.h - .44) / 1.65), top = .16 + floors * 1.65;
  const blocks = [
    { x: 0, z: cz - d / 2 + .775, w, d: 1.55, nx: kind >= 3 ? 7 : 6, nz: 1, role: 'back' },
    { x: -w / 2 + .775, z: cz + .775, w: 1.55, d: d - 1.55, nx: 1, nz: 4, role: 'left' },
    { x: w / 2 - .775, z: cz + .775, w: 1.55, d: d - 1.55, nx: 1, nz: 4, role: 'right' },
  ];
  if (kind === 2 || kind === 4) {
    for (const s of [-1, 1]) blocks.push({ x: s * (w + 1.2) / 4, z: cz + d / 2 - .775,
      w: (w - 1.2) / 2, d: 1.55, nx: kind === 2 ? 2 : 3, nz: 1, role: 'front' });
  }
  if (kind === 3) blocks.push({ x: -.2 * w, z: cz + d / 2 - .6, w: .6 * w, d: 1.2,
    nx: 4, nz: 1, role: 'corner' });
  return { w, d, cz, floors, top, blocks, back: cz - d / 2, front: cz + d / 2,
    innerBack: cz - d / 2 + 1.55, innerSide: w / 2 - 1.55 };
}

function face(mat, vertices, indices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross), normal = cross.map(n => n / len), tris = [];
  for (let i = 1; i < vertices.length - 1; i++) tris.push(0, i, i + 1);
  const part = { material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap((_, i) => [i % 2, i > 1 ? 0 : 1]), indices: indices || tris,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlas(mat, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const part = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, y, z] });
}

// The original 6.5 cm frame, flat glass and curtain edges have distinct depths.
// Repeated crossbars share one flat-colour image; sills remain projecting geometry.
function window(M, x, y, z, width, facing, variation) {
  local(x, y, z, facing, () => {
    const w = width / 2, h = .45, a = w - .065, b = h - .065;
    decal(M.trim, 0, 0, .06, width, .9, '+z');
    decal(M.windowGlass, 0, 0, .079, a * 2, b * 2, '+z');
    // Projecting sill: solid top and fascia, with no hidden back or bottom faces.
    face(M.trim, [[-w - .045, -.42, .19], [w + .045, -.42, .19], [w + .045, -.42, -.005], [-w - .045, -.42, -.005]]);
    face(M.trim, [[-w - .045, -.49, .19], [w + .045, -.49, .19], [w + .045, -.42, .19], [-w - .045, -.42, .19]]);
    if (variation % 3 !== 2) {
      const side = variation % 2 ? 1 : -1;
      decal(variation % 4 ? M.curtain : M.curtainWarm, side * (a - .04), .025, .088, .08, b * 2 - .035, '+z');
    }
    if (variation % 11 === 0) {
      decal(M.pot, a * .55, -.3, .091, .13, .14, '+z');
      decal(M.leaf, a * .55, -.185, .093, .16, .12, '+z');
    }
  });
}

function buried(f, owner, x, z, nx, nz) {
  const sample = [x + nx * .14, z + nz * .14];
  return f.blocks.some((b, i) => {
    if (i === owner) return false;
    if (sample[0] > b.x - b.w / 2 + eps && sample[0] < b.x + b.w / 2 - eps &&
      sample[1] > b.z - b.d / 2 + eps && sample[1] < b.z + b.d / 2 - eps) return true;
    // Where two original wings meet on one plane, keep the later wing's windows.
    if (i < owner) return false;
    if (nz && Math.abs(z - (b.z + nz * b.d / 2)) < eps && x > b.x - b.w / 2 && x < b.x + b.w / 2) return true;
    if (nx && Math.abs(x - (b.x + nx * b.w / 2)) < eps && z > b.z - b.d / 2 && z < b.z + b.d / 2) return true;
    return false;
  });
}

function masonry(M, f, kind) {
  // The original's thin courtyard floor remains within the building; no plaza.
  box(M.court, 0, .03, f.cz, f.w, .06, f.d);
  box(M.path, 0, .075, f.cz, 1.08, .025, f.d - .2);
  for (const [i, b] of f.blocks.entries()) {
    box(M.plinth, b.x, .08, b.z, b.w + .08, .16, b.d + .08);
    box(M.wall, b.x, (f.top + .16) / 2, b.z, b.w, f.top - .16, b.d);
    for (let floor = 1; floor < f.floors; floor++) box(M.trim, b.x, .1625 + 1.65 * floor, b.z, b.w + .09, .075, b.d + .09);
    box(M.roof, b.x, f.top + .065, b.z, b.w + .3, .13, b.d + .3);
    for (const s of [-1, 1]) {
      box(M.wall, b.x + s * (b.w / 2 + .15), f.top + .14, b.z, .1, .28, b.d + .3);
      box(M.wall, b.x, f.top + .14, b.z + s * (b.d / 2 + .15), b.w + .3, .28, .1);
    }
    let sequence = i * 53;
    for (let floor = 0; floor < f.floors; floor++) {
      const y = 1.04 + 1.65 * floor;
      for (const s of [-1, 1]) {
        for (let n = 0; n < b.nx; n++) {
          const x = b.x + b.w * ((n + 1) / (b.nx + 1) - .5), z = b.z + s * b.d / 2;
          if (buried(f, i, x, z, 0, s)) continue;
          if (floor === 0 && b.role === 'back' && s === 1 && Math.abs(x) < .56) continue;
          if (floor === 0 && kind === 3 && b.role === 'corner' && s === 1 && Math.abs(x) < .6) continue;
          if (floor === 0 && kind === 4 && b.role === 'front' && s === 1) continue;
          window(M, x, y, z, b.nx === 1 ? .6725 : .79, s === 1 ? '+z' : '-z', sequence++);
        }
        for (let n = 0; n < b.nz; n++) {
          const x = b.x + s * b.w / 2, z = b.z + b.d * ((n + 1) / (b.nz + 1) - .5);
          if (!buried(f, i, x, z, s, 0)) window(M, x, y, z, .73, s === 1 ? '+x' : '-x', sequence++);
        }
      }
    }
  }
  if (kind === 2 || kind === 4) arch(M, f);
}

function arch(M, f) {
  const z = f.front - .775, bottom = 1.8;
  box(M.wall, 0, (bottom + f.top) / 2, z, 1.2, f.top - bottom, 1.55);
  // A masonry arch in the open passage, with the original 1.2 m opening.
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI, b = (i + 1) / 10 * Math.PI;
    const x1 = Math.cos(a) * .6, x2 = Math.cos(b) * .6;
    const y1 = 1.2 + Math.sin(a) * .6, y2 = 1.2 + Math.sin(b) * .6;
    for (const side of [-1, 1]) {
      const front = z + side * .775;
      const verts = [[x1, y1, front], [x1, 1.8, front], [x2, 1.8, front], [x2, y2, front]];
      face(M.wall, side > 0 ? verts.reverse() : verts);
    }
    face(M.wall, [[x1, y1, z - .775], [x1, y1, z + .775], [x2, y2, z + .775], [x2, y2, z - .775]]);
    const trim = box(M.trim, (x1 + x2) / 2, (y1 + y2) / 2, f.front + .06, Math.hypot(x2 - x1, y2 - y1) + .008, .085, .18);
    transform(trim, { rotZ: Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, about: [(x1 + x2) / 2, (y1 + y2) / 2, f.front + .06] });
  }
}

function sign(M, kind, x, y, z, w = 1.65) {
  box(M.door, x, y, z, w + .065, .29, .06);
  atlas(M.signs, x, y, z + .035, w, .235, '+z', [0, (kind - 1) * 48, 512, 48], 512, 256);
}

function houseDoor(M, kind, x, z, width = .86, exterior = false) {
  for (const s of [-1, 1]) box(M.trim, x + s * (width / 2 + .03), .87, z + .045, .065, 1.45, .09);
  box(M.trim, x, 1.585, z + .045, width + .12, .07, .09);
  box(M.door, x, .86, z + .049, width, 1.38, .065);
  for (const s of [-1, 1]) box(M.glass, x + s * width * .23, 1.08, z + .087, width * .33, .54, .012);
  box(M.brass, x + width * .34, .83, z + .106, .025, .22, .03);
  box(M.path, x, .105, z + (exterior ? .085 : .115), width + .2, .09, exterior ? .18 : .33);
  box(M.dark, x, .154, z + (exterior ? .115 : .16), width * .72, .008, exterior ? .1 : .16);
  box(M.accent, x, 1.68, z + (exterior ? .085 : .19), width + .29, .09, exterior ? .18 : .4);
  for (const s of [-1, 1]) box(M.dark, x + s * width * .4, 1.58, z + .085, .035, .14, .17);
  sign(M, kind, x, 1.98, z + .055);
  box(M.dark, x + width / 2 + .24, 1.39, z + .065, .12, .2, .13);
  box(M.lamp, x + width / 2 + .24, 1.39, z + .137, .085, .135, .021);
  atlas(M.labels, x - width / 2 - .25, 1.4, z + .008, .24, .19, '+z', [(kind - 1) * 48, 0, 48, 40]);
  box(M.mail, x - width / 2 - .25, .92, z + .08, .27, .25, .16);
  box(M.dark, x - width / 2 - .25, .98, z + .167, .19, .018, .012);
}

function gate(M, f, row, kind) {
  const margin = kind === 1 || kind === 5 ? .075 : .035;
  const z = Math.min(row.entrance.z, row.d / 2 - margin), x = row.entrance.x;
  // A low garden door leaves the U-shaped courtyard open above it. The two
  // closed blocks keep their original full-height arched pedestrian passage.
  const height = kind === 2 || kind === 4 ? 1.12 : .88;
  for (const s of [-1, 1]) {
    box(M.door, x + s * .53, height / 2 + .09, z - .015, .055, height + .06, .055);
    box(M.door, x + s * .25, .29, z - .0175, .47, .34, .035);
    box(M.door, x + s * .25, height + .06, z - .02, .47, .045, .04);
    for (let i = 0; i < 4; i++) box(M.door, x + s * (.07 + .12 * i), (height + .47) / 2, z - .02, .022, height - .41, .025);
    box(M.brass, x + s * .06, .66, z + .006, .025, .13, .025);
  }
  box(M.path, x, .04, z - .115, 1.16, .08, .3);
  if (kind === 1 || kind === 5) {
    for (const s of [-1, 1]) {
      box(M.trim, x + s * .67, .57, z - .02, .16, 1.14, .15);
      box(M.door, x + s * .67, 1.17, z - .02, .2, .07, .19);
      box(M.lamp, x + s * .67, 1.26, z - .02, .1, .12, .1);
    }
  }
}

function foliage(M, x, y, z, rx, ry, rz, light = false) {
  const verts = [[x, y + ry, z], [x, y - ry, z]];
  for (let i = 0; i < 8; i++) verts.push([x + Math.cos(i / 8 * Math.PI * 2) * rx, y, z + Math.sin(i / 8 * Math.PI * 2) * rz]);
  const indices = [];
  for (let i = 0; i < 8; i++) indices.push(0, 2 + (i + 1) % 8, 2 + i, 1, 2 + i, 2 + (i + 1) % 8);
  const part = face(light ? M.leafLight : M.leaf, verts, indices);
  part.normals = verts.flatMap(p => {
    const n = [(p[0] - x) / rx, (p[1] - y) / ry, (p[2] - z) / rz], len = Math.hypot(...n);
    return n.map(v => v / len);
  });
}

function plant(M, x, z, scale = 1, floor = .06) {
  cylinder(M.pot, x, floor + .12 * scale, z, .16 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, floor + .25 * scale, z, .17 * scale, .035 * scale, { seg: 8, res: 10 });
  box(M.wood, x, floor + .39 * scale, z, .035, .32 * scale, .035);
  foliage(M, x, floor + .56 * scale, z, .26 * scale, .3 * scale, .24 * scale);
  foliage(M, x + .1 * scale, floor + .62 * scale, z + .02, .17 * scale, .18 * scale, .16 * scale, true);
}

function bench(M, x, z, width = 1.35) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .25, z, .055, .38, .35);
    box(M.dark, x + s * width * .36, .58, z - .14, .04, .42, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .46, z - .13 + i * .12, width, .06, .09);
  for (let i = 0; i < 2; i++) box(M.wood, x, .65 + i * .11, z - .155, width, .085, .04);
}

function utilities(M, f, kind) {
  // Courtyard AC units and their brackets meet the original solid wing wall.
  const wall = f.innerSide, z = .3;
  for (const floor of [0, Math.min(2, f.floors - 1)]) {
    const y = 1.84 + floor * 1.65;
    for (const s of [-1, 1]) box(M.dark, wall - .115, y - .205, z + s * .23, .23, .035, .045);
    roundedBox(M.trim, wall - .13, y, z, .26, .36, .66, .018, { seg: 1, res: 10 });
    atlas(M.labels, wall - .266, y, z, .6, .29, '-x', [8, 168, 240, 80]);
    box(M.pipe, wall - .026, y - .37, z + .29, .05, .42, .035);
  }
  for (const s of [-1, 1]) {
    const x = s * (f.w / 2 - .12), z = f.back - .072;
    cylinder(M.pipe, x, f.top / 2, z, .027, f.top - .12, { seg: 6, res: 20 });
    for (let y = .45; y < f.top; y += 1.65) box(M.dark, x, y, f.back - .035, .075, .035, .075);
  }
  // Vents remain lower than the original parapets, preserving catalog height.
  for (const x of [-f.w * .26, f.w * .26]) {
    box(M.dark, x, f.top + .165, f.back + .62, .7, .07, .55);
    box(M.steel, x, f.top + .215, f.back + .62, .77, .03, .62);
    for (let i = 0; i < 3; i++) box(M.pipe, x + (i - 1) * .17, f.top + .235, f.back + .62, .055, .012, .4);
  }
  const bz = f.innerBack + .22;
  for (let i = 0; i < 2; i++) {
    const x = 1.16 + i * .37;
    box(i ? M.accent : M.door, x, .29, bz, .3, .46, .27);
    box(M.dark, x, .535, bz, .33, .04, .29);
    atlas(M.labels, x, .34, bz + .142, .25, .08, '+z', [128, 120, 128, 36]);
  }
  // A small side-wall number stays out of the repeating apartment windows.
  const first = f.blocks[2];
  const numberZ = first.z + first.d / 2 - .35;
  box(M.door, f.w / 2 + .04, 1.7, numberZ, .08, .24, .32);
  atlas(M.labels, f.w / 2 + .084, 1.7, numberZ, .28, .2, '+x', [(kind - 1) * 48, 0, 48, 40]);
}

function gallery(M, f) {
  for (let i = 1; i < f.floors; i++) {
    const floor = .16 + i * 1.65, front = -1.6;
    const back = f.innerBack - .025;
    box(M.plinth, 0, floor + .055, (front + back) / 2, 4.8, .11, front - back);
    box(M.trim, 0, floor + .6075, front, 4.8, .055, .055);
    for (let n = 0; n < 9; n++) box(M.rail, -2.4 + n * .6, floor + .33, front, .035, .5, .035);
    for (const s of [-1, 1]) box(M.trim, s * 2.4, floor + .355, (front + back) / 2, .045, .55, front - back);
  }
  // A few pieces of laundry sit inside the existing rail, below its top bar.
  for (let i = 0; i < 3; i++) {
    box([M.curtainWarm, M.curtain, M.lamp][i], -.9 + i * .45, 3.66, -1.62, .29, .34, .022);
  }
}

function shops(M, f) {
  for (const [i, x] of [-3.3, -1.7, 1.7, 3.3].entries()) {
    const wall = f.front;
    local(x, .835, wall, '+z', () => {
      box(M.trim, 0, 0, .045, 1.15, 1.11, .09);
      decal(M.glass, 0, 0, .101, 1.024, .98, '+z');
      decal(M.trim, 0, 0, .118, .035, .98, '+z');
      for (let n = 0; n < 3; n++) {
        decal(i < 2 ? M.wood : M.pot, (n - 1) * .28, -.24, .108, .16, .2, '+z');
        if (i >= 2) decal(M.leaf, (n - 1) * .28, -.07, .11, .19, .15, '+z');
      }
    });
    box(M.rail, x, 1.5, wall - .045, 1.48, .2, .15);
    atlas(M.labels, x, 1.5, wall + .034, 1.42, .165, '+z', [i < 2 ? 0 : 128, 88, 128, 32]);
    // Original full-depth terracotta shop canopies retain their 0.75 m slab.
    box(M.pot, x, 1.345, 4, 1.5, .09, .75);
    for (let n = 0; n < 5; n++) box(M.trim, x - .59 + n * .295, 1.32, 4.371, .06, .065, .008);
  }
}

function windowGarden(M, f, kind) {
  const y = 2.69 - .52;
  const xs = kind === 2 || kind === 4 ? f.blocks.filter(b => b.role === 'front').map(b =>
    b.x + (kind === 2 ? Math.sign(b.x) * b.w / 6 : 0)) : kind === 3 ? [-2.236, -.172] : [f.blocks[1].x, f.blocks[2].x];
  for (const [i, x] of xs.entries()) {
    const z = f.front + .15;
    box(i % 2 ? M.accent : M.pot, x, y, z, .46, .135, .09);
    for (const s of [-1, 1]) foliage(M, x + s * .12, y + .14, z, .11, .1, .05, i % 2);
  }
}

function bicycleRack(M, f, kind) {
  const x = -f.innerSide + .33;
  const z = f.front - (kind === 2 || kind === 4 ? 2.1 : 1.05);
  for (const dz of [-.19, .19]) {
    for (const s of [-1, 1]) box(M.rail, x + s * .16, .38, z + dz, .035, .64, .035);
    box(M.rail, x, .7, z + dz, .35, .035, .035);
  }
}

function removeHiddenBoxFaces() {
  const parts = allParts(), solids = parts.filter(p => p.positions.length === 72 && !p.decal);
  for (const part of solids) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let i = 0; i < 6; i++) {
      const points = Array.from({ length: 4 }, (_, j) => part.positions.slice((i * 4 + j) * 3, (i * 4 + j + 1) * 3));
      const n = part.normals.slice(i * 12, i * 12 + 3);
      const hidden = points.every(p => p[1] < .001) || solids.some(other => other !== part && points.every(p =>
        p.every((v, k) => v + n[k] * .002 > other.box.min[k] + eps && v + n[k] * .002 < other.box.max[k] - eps)));
      if (hidden) continue;
      const start = positions.length / 3;
      positions.push(...points.flat()); normals.push(...part.normals.slice(i * 12, i * 12 + 12));
      uvs.push(...part.uvs.slice(i * 8, i * 8 + 8));
      indices.push(...part.indices.slice(i * 6, i * 6 + 6).map(k => k - i * 4 + start));
    }
    part.positions = positions; part.normals = normals; part.uvs = uvs; part.indices = indices;
  }
}

export async function makeCourt(row, kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  const walls = [[.94, .86, .68, 1], [.96, .885, .70, 1], [.93, .84, .655, 1], [.95, .865, .69, 1], [.955, .88, .705, 1]];
  add('wall', walls[kind - 1]); add('trim', [.97, .91, .77, 1]);
  add('roof', [.122, .178, .202, 1]); add('glass', [.347, .624, .558, 1]);
  add('windowGlass', [1, 1, 1, 1], { texture: 3 });
  add('plinth', [.73, .65, .49, 1]); add('court', [.708, .571, .366, 1]);
  add('path', [.947, .871, .708, 1]);
  add('door', [[.09, .235, .20, 1], [.12, .19, .28, 1], [.24, .12, .075, 1], [.09, .24, .245, 1], [.105, .24, .16, 1]][kind - 1]);
  add('accent', [rgb(P.teal, .55), rgb(P.clay, .63), rgb(P.navy, .55), rgb(P.sage, .57), rgb(P.clay, .7)][kind - 1]);
  add('curtain', rgb(P.ivory)); add('curtainWarm', rgb(P.peach));
  add('brass', rgb(P.brass, .7)); add('dark', rgb(P.charcoal, .4));
  add('pipe', rgb(P.teal, .5)); add('steel', rgb(P.steel, .5));
  add('rail', [.144, .287, .342, 1]); add('pot', [.485, .159, .089, 1]);
  add('leaf', [.22, .36, .11, 1]); add('leafLight', [.34, .48, .18, 1]);
  add('lamp', rgb(P.butter)); add('mail', rgb(P.teal, .65));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('signs', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  const f = form(row, kind);
  masonry(M, f, kind);
  houseDoor(M, kind, 0, f.innerBack + .005);
  if (kind === 3) houseDoor(M, kind, 0, f.front + .006, .86, true);
  else gate(M, f, row, kind);
  plant(M, -.6, f.cz - .4, 1);
  plant(M, .6, f.cz - .4, .9);
  bench(M, -f.innerSide + .85, f.innerBack + .7, 1.25);
  plant(M, f.innerSide - .35, f.front - (kind === 2 || kind === 4 ? 1.88 : .48), .88);
  utilities(M, f, kind);
  if (kind === 5) gallery(M, f);
  if (kind === 4) shops(M, f);
  windowGarden(M, f, kind);
  bicycleRack(M, f, kind);
  // Street-facing wing fascias identify the open courtyard from its approach.
  if (kind === 1 || kind === 5) sign(M, kind, f.blocks[1].x, 1.72, f.front + .055, 1.28);
  if (kind === 2 || kind === 4) sign(M, kind, 0, 2.02, f.front + .055, 1.46);
  removeHiddenBoxFaces();
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
