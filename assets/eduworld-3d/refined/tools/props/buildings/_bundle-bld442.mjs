import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bounds } from './_bundle-bld442-source.mjs';
import { bundleTextures } from './_bundle-bld442-art.mjs';

const soft = { seg: 1, res: 20 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, a, b] = rect;
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? b : a)) / 256);
  return p;
}

function compact(p, smooth = false) {
  const seen = new Map(), map = [], positions = [], normals = [], uvs = [];
  for (let i = 0; i < p.positions.length / 3; i++) {
    const pos = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
    const key = [...pos, ...(smooth ? [] : n)].map(v => v.toFixed(6)).join(',');
    if (!seen.has(key)) {
      seen.set(key, positions.length / 3); positions.push(...pos); normals.push(0, 0, 0); uvs.push(0, 0);
    }
    const v = seen.get(key); map.push(v);
    for (let k = 0; k < 3; k++) normals[v * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(...normals.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) normals[i + k] /= length;
  }
  p.indices = p.indices.map(i => map[i]);
  Object.assign(p, { positions, normals, uvs });
}

// Omit only faces that are hidden against the wall or inside the surrounding
// frame. Visible 65 mm frames and 35 x 24 mm crossbars retain source thickness.
function wallBox(mat, x, y, z, w, h, d, barAxis) {
  const p = box(mat, x, y, z, w, h, d), ids = new Map(), positions = [], normals = [], uvs = [];
  for (let i = 0; i < p.positions.length / 3; i++) {
    const n = p.normals.slice(i * 3, i * 3 + 3);
    if (n[2] < -.5 || (barAxis !== undefined && Math.abs(n[barAxis]) > .5)) continue;
    ids.set(i, positions.length / 3); positions.push(...p.positions.slice(i * 3, i * 3 + 3));
    normals.push(...n); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
  }
  const indices = [];
  for (let i = 0; i < p.indices.length; i += 3) {
    const tri = p.indices.slice(i, i + 3);
    if (tri.every(j => ids.has(j))) indices.push(...tri.map(j => ids.get(j)));
  }
  Object.assign(p, { positions, normals, uvs, indices });
  if (barAxis !== undefined) compact(p, true);
  return p;
}

function tube(mat, x, y, z, radius, length, axis = 'y') {
  return cylinder(mat, x, y, z, radius, length, { axis, seg: 8, res: 20 });
}

function leaf(mat, x, y, z, w, h, d) {
  const positions = [[0, h / 2, 0], [0, -h / 2, 0], [-w / 2, 0, 0], [0, 0, d / 2], [w / 2, 0, 0], [0, 0, -d / 2]]
    .flatMap(p => [x + p[0], y + p[1], z + p[2]]);
  allParts().push({ material: mat, positions, normals: [0, 1, 0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, -1],
    uvs: Array(12).fill(0), indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2], box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Clear pale cream original rendered walls', [.94, .86, .68, 1]);
  add('trim', 'Original warm cream frames and floor bands', [.94731, .87137, .70838, 1]);
  add('stone', 'Original taupe foundations and small steps', [.57758, .521, .41254, 1]);
  add('court', 'Original warm courtyard ground', [.70838, .57112, .36625, 1]);
  add('roof', 'Original smooth slate flat roofs', [.12214, .17789, .20156, 1]);
  add('canopy', 'Original blue slate entrance and annex canopy', [.14413, .28744, .34191, 1]);
  add('door', 'Dark saturated individual entrance doors', [[.13843, .26225, .22697, 1], [.085, .19, .28, 1], [.20, .285, .12, 1]][kind - 1]);
  add('glass', 'Original clean flat opaque jade glass', [.34670, .62396, .55834, 1]);
  add('brass', 'Original warm door inlays and pulls', [.65837, .43966, .14703, 1]);
  add('accent', 'Individual dwelling enamel', [rgba(P.teal, .63), rgba(P.navy, .63), rgba(P.sage, .54)][kind - 1]);
  add('cloth', 'Small canvas awning accents', rgba([P.mint, P.sky, P.sage][kind - 1]));
  add('curtain', 'Warm household curtains behind the jade panes', rgba([P.cream, P.peach, P.butter][kind - 1], .94));
  add('iron', 'Dark grey brackets and bench supports', rgba(P.charcoal, .38));
  add('steel', 'Grey wall mounted AC casing', rgba(P.steel, .62));
  add('pipe', 'Cream painted rainwater pipes', rgba(P.sand, .80));
  add('lamp', 'Warm entry lanterns', rgba(P.butter));
  add('pot', 'Warm terracotta planting pots', [.48515, .15896, .08866, 1]);
  add('leaf', 'Saturated courtyard foliage', [.15, .32, .105, 1]);
  add('leafLight', 'Fresh soft green leaf tips', rgba(P.sage, .65));
  add('flower', 'Small seasonal flowers', rgba(kind === 2 ? P.butter : P.blush));
  add('soil', 'Potting soil', rgba(WOODS.walnut.base, .19));
  add('sky', 'Books and household items', rgba(P.sky, .82));
  add('sign', 'Shared Korean worker dormitory name atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared address notices and AC grille atlas', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'Shared warm oak benches and shelves', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

// Plans are measured from every original. The catalog envelope includes the
// narrow parapets and, on 001/002, the entrance canopy and its 65 mm posts.
export function form(row, kind) {
  const top = row.h - .28;
  const volume = (x, z, w, d, floors, extra = {}) => ({ x, z, w, d, floors, top: .16 + floors * 1.65, ...extra });
  if (kind === 1) return { kind, volumes: [
    volume(-.05, -.6, row.w - .5, row.d - 1.6, 3, { nx: 6, nz: 2 }),
    volume(row.w / 2 - 1.95, .6, 3.5, 3.6, 2, { nx: 2, nz: 2 }),
  ], mainTop: top, door: { x: row.entrance.x, z: row.entrance.z, wall: 1.2, canopy: 1.56, ground: 0 } };
  if (kind === 2) return { kind, volumes: [
    volume(-.475, -1.36, row.w - 1.35, row.d - 3.12, 4, { nx: 5, nz: 2 }),
    volume(1.625, 1.04, 4.5, 2.8, 1, { annex: true }),
  ], mainTop: top, door: { x: row.entrance.x, z: row.entrance.z, wall: 2.44, canopy: 2.8, ground: 0 } };
  return { kind, volumes: [
    volume(0, -2.325, row.w - .4, 1.55, 3, { nx: 6, nz: 1 }),
    volume(-2.925, .775, 1.55, row.d - 1.95, 3, { nx: 1, nz: 3 }),
    volume(2.925, .775, 1.55, row.d - 1.95, 3, { nx: 1, nz: 3 }),
    volume(0, -2.2, 3, 1.8, 2, { annex: true }),
  ], mainTop: top, door: { x: 0, z: -1.16, wall: -1.3, canopy: -1.07, ground: .07 } };
}

function flatRoof(M, v, roofMaterial = M.roof) {
  const w = v.w + .3, d = v.d + .3;
  box(roofMaterial, v.x, v.top + .065, v.z, w, .13, d);
  for (const s of [-1, 1]) {
    box(M.wall, v.x + s * w / 2, v.top + .14, v.z, .1, .28, d + .1);
    box(M.wall, v.x, v.top + .14, v.z + s * d / 2, w - .1, .28, .1);
  }
}

function structure(M, f) {
  if (f.kind === 3) {
    // Only the original courtyard plate and its narrow ivory path are retained.
    box(M.court, 0, .03, 0, 7.4, .06, 6.2);
    box(M.trim, 0, .0825, 0, 1.08, .025, 6);
  }
  for (const v of f.volumes) {
    box(M.stone, v.x, .08, v.z, v.w + .08, .16, v.d + .08);
    box(v.annex ? M.trim : M.wall, v.x, (v.top + .16) / 2, v.z, v.w, v.top - .16, v.d);
    for (let i = 1; i < v.floors; i++)
      box(M.trim, v.x, .1625 + i * 1.65, v.z, v.w + .09, .075, v.d + .09);
    flatRoof(M, v);
    if (v.annex) {
      // The original dining/lounge roof is a broad blue slab between cream rails.
      box(M.canopy, v.x, v.top + .13, v.z, v.w + .25, .16, v.d + .25);
    }
  }
}

function inside(v, x, y, z, margin = .002) {
  return x > v.x - v.w / 2 + margin && x < v.x + v.w / 2 - margin &&
    z > v.z - v.d / 2 + margin && z < v.z + v.d / 2 - margin && y > .16 && y < v.top;
}

function room(M, w, h, index, scene) {
  for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .025), .015, .093, .035, h - .04, '+z');
  // Restrained flat silhouettes suggest rooms; most glass stays the exact
  // original jade. No reflection streaks, noise, or coplanar surface layers.
  if (scene === 'dining') {
    const bottom = -h / 2;
    decal(M.wood, 0, bottom + .20, .094, w - .12, .04, '+z');
    for (const s of [-1, 1]) {
      decal(M.wood, s * w * .28, bottom + .11, .094, .025, .16, '+z');
      decal(M.accent, s * w * .28, bottom + .29, .095, .09, .15, '+z');
      decal(M.curtain, s * w * .15, bottom + .26, .097, .055, .065, '+z');
    }
  } else if (scene === 'lounge') {
    const bottom = -h / 2;
    decal(M.wood, 0, bottom + .105, .094, w - .12, .035, '+z');
    decal(M.accent, -w * .18, bottom + .21, .095, .11, .18, '+z');
    decal(M.sky, -.005, bottom + .19, .095, .07, .14, '+z');
    decal(M.pot, w * .25, bottom + .17, .095, .08, .10, '+z');
    decal(M.leafLight, w * .25, bottom + .28, .097, .13, .14, '+z');
  } else if (index % 4 === 0) {
    decal(M.wood, 0, -h / 2 + .065, .094, w - .12, .026, '+z');
    for (let j = -1; j <= 1; j++) decal(j ? M.sky : M.accent, j * .10, -h / 2 + .14, .096, .06, .13, '+z');
  } else if (index % 4 === 1) {
    decal(M.pot, w * .24, -h / 2 + .08, .094, .08, .08, '+z');
    decal(M.leafLight, w * .24, -h / 2 + .175, .096, .13, .13, '+z');
  }
}

function window(M, x, y, z, w, h, angle, index, scene) {
  local(x, y, z, angle, () => {
    wallBox(M.trim, 0, 0, .025, w + .13, h + .13, .075);
    decal(M.glass, 0, 0, .09, w, h, '+z');
    room(M, w, h, index, scene);
    wallBox(M.trim, 0, 0, .098, .035, h, .024, 1);
    wallBox(M.trim, 0, -.0475, .098, w, .035, .024, 0);
    wallBox(M.trim, 0, -h / 2 - .07, .085, w + .22, .07, .19);
  });
}

function windows(M, f) {
  let index = 0;
  const visible = [];
  const add = (v, x, y, z, w, h, angle) => {
    const rad = angle * Math.PI / 180, nx = Math.sin(rad), nz = Math.cos(rad);
    if (f.volumes.some(other => other !== v && inside(other, x + nx * .105, y, z + nz * .105))) return;
    const door = f.door;
    if (angle === 0 && Math.abs(z - door.wall) < .001 && y < 1.5 && Math.abs(x - door.x) < (w + 1.02) / 2) return;
    window(M, x, y, z, w, h, angle, index++, v.annex ? (f.kind === 2 ? 'dining' : 'lounge') : undefined);
    visible.push({ x, y, z, w, h, angle });
  };
  for (const v of f.volumes) {
    if (v.annex) {
      const count = f.kind === 2 ? 4 : 3;
      for (let i = 0; i < count; i++) add(v, v.x + (i - (count - 1) / 2) * 1.05, .955,
        v.z + v.d / 2, .68, 1.02, 0);
      continue;
    }
    for (let floor = 0; floor < v.floors; floor++) {
      const y = 1.04 + floor * 1.65;
      const wx = v.nx === 1 ? .543333333 : .66;
      for (const s of [-1, 1]) {
        for (let i = 0; i < v.nx; i++) add(v,
          v.x - v.w / 2 + v.w * (i + 1) / (v.nx + 1), y, v.z + s * v.d / 2, wx, .77, s > 0 ? 0 : 180);
        for (let i = 0; i < v.nz; i++) add(v,
          v.x + s * v.w / 2, y, v.z - v.d / 2 + v.d * (i + 1) / (v.nz + 1), .60, .77, s * 90);
      }
    }
  }
  return visible;
}

function lantern(M, x, y, z) {
  wallBox(M.iron, x, y, z + .025, .12, .19, .05);
  roundedBox(M.lamp, x, y - .015, z + .067, .09, .12, .055, .008, soft);
  box(M.door, x, y + .09, z + .065, .16, .025, .12);
}

function entrance(M, f, row) {
  const { x, z, wall, canopy, ground } = f.door;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(x - row.entrance.x) > .001)
    throw Error('Unexpected worker dormitory entrance axis');
  // 003 has an approach marker beyond its envelope, without an original front
  // wall or doorway. Keep its U open and put the real door at the lounge wall.
  const deep = z - wall;
  for (const s of [-1, 1]) {
    box(M.door, x + s * .45, ground + .87, wall + deep / 2, .08, 1.42, deep);
    wallBox(M.trim, x + s * .45, ground + .87, z - .025, .08, 1.42, .05);
  }
  box(M.door, x, ground + 1.54, wall + deep / 2, .82, .08, deep);
  wallBox(M.trim, x, ground + 1.54, z - .025, .82, .08, .05);
  box(M.door, x, ground + .81, z - .03, .82, 1.30, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .246, ground + .81, z + .009, .018, 1.1, .012);
  box(M.brass, x + .246, ground + .82, z + .035, .024, .15, .035);
  atlas(M.labels, [0, 225, 256, 31], x, ground + 1.23, z + .018, .48, .058);
  box(M.stone, x, ground + .04, z - .10, 1.05, .08, .36);
  box(M.trim, x, ground + .12, z - .11, .98, .08, .28);
  if (f.kind !== 3) {
    box(M.canopy, x, 1.69, canopy, 1.42, .10, .72);
    for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, canopy + .23, .065, 1.64, .065);
  } else {
    box(M.canopy, x, 1.77, canopy, 1.42, .08, .46);
    for (const s of [-1, 1]) box(M.iron, x + s * .53, 1.66, wall + .09, .03, .18, .18);
  }
  const sy = f.kind === 2 ? 1.95 : 2.02, sh = f.kind === 2 ? .25 : .36;
  const signBack = f.kind === 2 ? 2.63 : wall;
  wallBox(M.door, x, sy, signBack + .04, 2.12, sh, .08);
  atlas(M.sign, [0, (f.kind - 1) * 80, 256, f.kind === 2 ? 30 : 44], x, sy, signBack + .086, 2.08, sh - .025);
  lantern(M, x + .70, 1.51, wall);
  wallBox(M.door, x - .72, 1.58, wall + .022, .34, .15, .044);
  atlas(M.labels, [(f.kind - 1) * 85, 0, 85, 32], x - .72, 1.58, wall + .048, .31, .127);
  roundedBox(M.accent, x + .70, 1.12, wall + .055, .26, .27, .11, .015, soft);
  box(M.iron, x + .70, 1.20, wall + .116, .19, .014, .012);
  atlas(M.labels, [0, 32, 85, 32], x + .70, 1.09, wall + .115, .23, .085);
  const notice = f.kind === 3 ? [-2.15, 1.88, 1.10, 90] : [x + .49, .94, (wall + z) / 2, 90];
  local(...notice, () => {
    wallBox(M.wood, 0, 0, .018, f.kind === 3 ? .49 : deep * .8, .46, .036);
    atlas(M.labels, [f.kind === 2 ? 128 : 0, 64, 128, 88], 0, 0, .041, f.kind === 3 ? .44 : deep * .72, .41);
  });
}

function plant(M, x, z, ground = 0, scale = 1) {
  tube(M.pot, x, ground + .115 * scale, z, .14 * scale, .23 * scale);
  tube(M.pot, x, ground + .239 * scale, z, .15 * scale, .035 * scale);
  tube(M.soil, x, ground + .259 * scale, z, .124 * scale, .008);
  for (const s of [-1, 0, 1]) {
    leaf(s ? M.leaf : M.leafLight, x + s * .08 * scale, ground + .42 * scale, z, .24 * scale, .32 * scale, .23 * scale);
    box(M.flower, x + s * .07 * scale, ground + .56 * scale, z + .015, .05 * scale, .04 * scale, .05 * scale);
  }
}

function bench(M, x, z, width = 1, ground = 0) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * width * .34, ground + .18, z, .045, .36, .25);
    box(M.iron, x + s * width * .34, ground + .47, z - .10, .035, .30, .035);
  }
  for (const s of [-1, 0, 1]) box(M.wood, x, ground + .37, z + s * .09, width, .045, .075, { uv: .8 });
  for (const y of [.48, .58]) box(M.wood, x, ground + y, z - .12, width, .075, .04, { uv: .8 });
}

function bin(M, x, z, ground = 0) {
  roundedBox(M.accent, x, ground + .22, z, .24, .44, .23, .012, soft);
  box(M.door, x, ground + .452, z, .26, .024, .25);
  wallBox(M.iron, x, ground + .36, z + .121, .15, .04, .015);
  atlas(M.labels, [85, 32, 85, 32], x, ground + .21, z + .121, .21, .082);
}

function flowerBox(M, win) {
  local(win.x, win.y, win.z, win.angle, () => {
    const y = -win.h / 2 - .19, w = win.w + .12;
    for (const s of [-1, 1]) box(M.iron, s * w * .32, y - .045, .10, .025, .15, .18);
    wallBox(M.accent, 0, y, .115, w, .14, .15);
    decal(M.soil, 0, y + .073, .115, w - .04, .10, 'up');
    for (const s of [-1, 0, 1]) {
      leaf(s ? M.leaf : M.leafLight, s * w * .30, y + .16, .13, .18, .18, .13);
      box(M.flower, s * w * .30, y + .24, .13, .045, .035, .045);
    }
  });
}

function awning(M, win) {
  local(win.x, win.y, win.z, win.angle, () => {
    const y = win.h / 2 + .18;
    transform(box(M.accent, 0, y, .16, win.w + .24, .032, .32), { rotX: 12, about: [0, y, 0] });
    for (const s of [-1, 0, 1]) transform(box(M.cloth, s * .18, y + .019, .16, .085, .006, .316), { rotX: 12, about: [0, y, 0] });
    box(M.accent, 0, y - .065, .31, win.w + .24, .075, .022);
    for (const s of [-1, 1]) box(M.iron, s * (win.w / 2 + .07), y - .045, .065, .025, .12, .13);
  });
}

function ac(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .19, -.07, .018, .03, .26, .036);
      box(M.iron, s * .19, -.20, .075, .03, .026, .15);
    }
    roundedBox(M.steel, 0, -.025, .09, .62, .34, .13, .012, soft);
    atlas(M.labels, [16, 152, 80, 76], -.14, -.025, .160, .285, .28);
    atlas(M.labels, [100, 154, 128, 64], .174, -.025, .161, .20, .23);
    box(M.pipe, .335, -.24, .025, .025, .42, .035);
    box(M.pipe, .275, -.44, .025, .14, .025, .035);
  });
}

function drain(M, x, z, top, angle) {
  local(x, 0, z, angle, () => {
    const bottom = .15;
    tube(M.pipe, 0, (top + bottom) / 2, .065, .027, top - bottom);
    for (const y of [.35, 1.85, top - .13]) box(M.iron, 0, y, .032, .07, .03, .065);
    box(M.pipe, 0, top - .025, .03, .054, .05, .07);
    box(M.pipe, 0, bottom, .10, .054, .055, .10);
  });
}

function street(M, f, wins) {
  const v = f.volumes[0], back = v.z - v.d / 2;
  ac(M, f.kind === 1 ? 1.08 : f.kind === 2 ? .15 : -.78, 1.98, back, 180);
  for (const s of [-1, 1]) drain(M, v.x + s * (v.w / 2 - .12), back, v.top - .035, 180);
  if (f.kind === 1) {
    bench(M, -3.30, 1.66, 1.03);
    plant(M, -.90, 1.72, 0, .88);
    bin(M, -.40, 1.72);
    drain(M, 4.02, 2.40, 3.425, 0);
  } else if (f.kind === 2) {
    bench(M, -.12, 2.88, 1.02);
    plant(M, 3.53, 2.87, 0, .85);
    bin(M, 3.05, 2.88);
    drain(M, 3.79, 2.44, 1.775, 0);
  } else {
    bench(M, -1.35, 1.55, 1.12, .06);
    bench(M, 1.35, 1.55, 1.12, .06);
    plant(M, -.6, -.4, .07, 1.16);
    plant(M, .6, -.4, .07, 1.16);
    plant(M, -1.48, 2.63, .06, .9);
    bin(M, 1.60, 2.65, .06);
    ac(M, -2.15, 1.96, .42, 90);
    for (const s of [-1, 1]) drain(M, s * 2.22, 3.1, 5.075, 0);
  }
  const candidates = wins.filter(w => w.angle === 0 && w.y > 2 && w.y < 3 &&
    (f.kind === 1 ? w.z > 2 : f.kind === 2 ? w.z > 0 : w.z > 3));
  for (const w of candidates.slice(0, 2)) flowerBox(M, w);
  if (f.kind === 3) {
    const side = wins.find(w => w.angle === 90 && w.x < 0 && w.z > 1 && w.y < 1.5);
    if (side) awning(M, side);
  } else {
    const win = wins.find(w => w.angle === 0 && w.y < 1.5 && Math.abs(w.x - f.door.x) > 1.1);
    if (win) awning(M, win);
  }
}

function exactBounds(row) {
  const old = bounds(allParts().flatMap(p => p.positions));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(old.min[k] - lo[k]) > .00001 || Math.abs(old.max[k] - hi[k]) > .00001)
      throw Error(`${row.short} envelope axis ${k}: ${old.min[k]} .. ${old.max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points exceeds 10000`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/dorm-(\d+)/)?.[1]);
  if (![1, 2, 3].includes(kind)) throw Error(`Unknown worker dormitory ${row.short}`);
  const { materials, M } = palette(kind), f = form(row, kind);
  structure(M, f);
  const wins = windows(M, f);
  entrance(M, f, row);
  street(M, f, wins);
  for (const p of allParts()) if (materials[p.material].texture === undefined) compact(p);
  exactBounds(row);
  // The first comparison visibly darkened the nested roof/parapet and cream
  // walls under the default .55 bake. Keep their hues and use the requested .15.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
