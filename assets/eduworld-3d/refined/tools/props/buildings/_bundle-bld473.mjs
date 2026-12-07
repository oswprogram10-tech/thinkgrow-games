import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld473-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const angle = facing => ({ '+z': 0, '-z': 180, '+x': 90, '-x': -90 })[facing];

// Original measured plans, not a rescaled generic apartment. Roof strips retain their separate parapets.
function form(row) {
  const B = row.short.includes('-003-'), W = row.w - .4, D = row.d - .4;
  const blocks = B ? [
    { x: 0, z: -D / 2 + 1.55 / 2, w: W, d: 1.55 },
    { x: -W / 2 + 1.55 / 2, z: .775, w: 1.55, d: D - 1.55 },
    { x: W / 2 - 1.55 / 2, z: .775, w: 1.55, d: D - 1.55 },
  ] : [
    { x: -.75, z: -1.2, w: W - 1.5, d: 3 },
    { x: W / 2 - 1, z: 0, w: 2, d: D },
  ];
  return { B, W, D, blocks, roof: row.h - .28, back: -D / 2,
    front: B ? -D / 2 + 1.55 : .3, side: B ? W / 2 - 1.55 : 1.25 };
}

// Keep the actual section of small bars; remove only end/back faces hidden against other parts.
function section(mat, x, y, z, w, h, d, faces) {
  const p = box(mat, x, y, z, w, h, d), P0 = p.positions, N0 = p.normals, U0 = p.uvs;
  p.positions = []; p.normals = []; p.uvs = []; p.indices = [];
  for (const f of faces) {
    const b = p.positions.length / 3;
    p.positions.push(...P0.slice(f * 12, f * 12 + 12));
    p.normals.push(...N0.slice(f * 12, f * 12 + 12));
    p.uvs.push(...U0.slice(f * 8, f * 8 + 8));
    p.indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // Match kit.box's winding for the selected faces.
  for (let i = 0; i < faces.length; i++) if ([0, 3, 4].includes(faces[i])) {
    const j = i * 6;
    [p.indices[j + 1], p.indices[j + 2]] = [p.indices[j + 2], p.indices[j + 1]];
    [p.indices[j + 4], p.indices[j + 5]] = [p.indices[j + 5], p.indices[j + 4]];
  }
  return p;
}

function group(start, x, y, z, facing = '+z') {
  for (const p of allParts().slice(start)) transform(p, { rotY: angle(facing), move: [x, y, z] });
}

function atlas(mat, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function oval(mat, x, y, z, rx, ry, rz) {
  const P0 = [x, y - ry, z], N = [0, -1, 0], U = [.5, 0], I = [], S = 6;
  for (let r = 1; r <= 3; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let s = 0; s <= S; s++) {
      const b = s / S * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      const q = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...q);
      P0.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]);
      N.push(...q.map(v => v / len)); U.push(s / S, r / 4);
    }
  }
  const top = P0.length / 3;
  P0.push(x, y + ry, z); N.push(0, 1, 0); U.push(.5, 1);
  for (let s = 0; s < S; s++) {
    I.push(0, 1 + s, 2 + s);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (S + 1) + s;
      I.push(k, k + S + 2, k + 1, k, k + S + 1, k + S + 2);
    }
    const k = 1 + 2 * (S + 1) + s;
    I.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions: P0, normals: N, uvs: U, indices: I,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function masonry(M, f, row) {
  if (f.B) {
    // This small courtyard paving is present in the original; no surrounding base is added.
    box(M.court, 0, .03, 0, f.W, .06, f.D);
    box(M.trim, 0, .0825, 0, 1.08, .025, f.D - .2);
  }
  for (const b of f.blocks) {
    box(M.plinth, b.x, .08, b.z, b.w + .08, .16, b.d + .08);
    box(M.wall, b.x, (.16 + f.roof) / 2, b.z, b.w, f.roof - .16, b.d);
    for (const y of [1.8125, 3.4625]) box(M.trim, b.x, y, b.z, b.w + .09, .075, b.d + .09);
    box(M.roof, b.x, f.roof + .065, b.z, b.w + .3, .13, b.d + .3);
    for (const s of [-1, 1]) {
      box(M.wall, b.x + s * (b.w + .3) / 2, row.h - .14, b.z, .1, .28, b.d + .3);
      box(M.wall, b.x, row.h - .14, b.z + s * (b.d + .3) / 2, b.w + .3, .28, .1);
    }
  }
}

function window(M, x, y, z, w, facing, variant) {
  const start = allParts().length, h = .9, iw = w - .13;
  box(M.trim, 0, 0, .025, w, h, .075);
  decal(M.glass, 0, 0, .086, iw, h - .13, '+z');
  atlas(M.rooms, 0, 0, .091, iw, h - .13,
    [(variant % 2) * 128, Math.floor(variant % 4 / 2) * 128, 128, 128]);
  section(M.trim, 0, 0, .098, .035, .77, .024, [2, 4, 5]);
  section(M.trim, 0, -.0475, .098, iw, .035, .024, [0, 1, 2]);
  box(M.trim, 0, -.455, .085, w + .09, .07, .19);
  group(start, x, y, z, facing);
}

function windows(M, f) {
  let i = 0;
  for (let floor = 0; floor < 3; floor++) {
    const y = 1.04 + floor * 1.65;
    if (f.B) {
      for (let k = 0; k < 6; k++) window(M, -2.75 + k * 1.1, y, f.back, .79, '-z', i++);
      for (const s of [-1, 1]) window(M, s * f.W / 2, y, -2.325, .73, s > 0 ? '+x' : '-x', i++);
      for (const x of [-1.65, -.55, .55, 1.65]) {
        if (floor === 0 && Math.abs(x) < 1) continue; // the communal front door occupies this bay
        window(M, x, y, f.front, .79, '+z', i++);
      }
      for (const s of [-1, 1]) {
        window(M, s * 3.075, y, f.D / 2, .6725, '+z', i++);
        for (const z of [-.3875, .775, 1.9375]) {
          window(M, s * f.W / 2, y, z, .73, s > 0 ? '+x' : '-x', i++);
          window(M, s * f.side, y, z, .73, s > 0 ? '-x' : '+x', i++);
        }
      }
    } else {
      for (const x of [-2.25, -1.25, -.25, .75]) window(M, x, y, f.back, .79, '-z', i++);
      for (const z of [-1.7, -.7]) window(M, -3.25, y, z, .73, '-x', i++);
      for (const x of [-2.25, -1.25, -.25, .75]) {
        if (floor === 0 && x === -2.25) continue;
        window(M, floor === 0 && x === -1.25 ? -1.15 : x, y, .3, .79, '+z', i++);
      }
      window(M, 2.25, y, f.back, .79, '-z', i++);
      window(M, 2.25, y, f.D / 2, .79, '+z', i++);
      for (const z of [-1.35, 0, 1.35]) window(M, 3.25, y, z, .73, '+x', i++);
      window(M, 1.25, y, 1.35, .73, '-x', i++);
    }
  }
}

function galleries(M, f) {
  for (let floor = 0; floor < 3; floor++) {
    const y = floor * 1.65;
    if (f.B) {
      // The originals' side galleries were partly buried in the masonry. The same 58 cm slabs now meet
      // the courtyard face, with their original 3.5 cm posts and 5.5 cm handrails exposed to the open court.
      for (const s of [-1, 1]) {
        const x = s * (f.side - .29), rail = s * (f.side - .58);
        box(M.plinth, x, y + .215, .3, .58, .11, 3.9);
        box(M.trim, rail, y + .7675, .3, .055, .055, 3.9);
        for (let k = 0; k < 7; k++) section(M.rail, rail, y + .49, -1.65 + k * .65,
          .035, .5, .035, [2, 3, 4, 5]);
        for (const z of [-1.65, 2.25]) box(M.trim, x, y + .515, z, .58, .55, .045);
      }
    } else {
      box(M.plinth, -.75, y + .215, .655, 4.7, .11, .71);
      const spans = floor === 0 ? [[-3.1, -2.63], [-1.47, 1.6]] : [[-3.1, 1.6]];
      for (const [a, b] of spans) box(M.trim, (a + b) / 2, y + .7675, 1.01, b - a, .055, .055);
      for (let k = 0; k < 9; k++) {
        const x = -3.1 + k * 4.7 / 8;
        if (floor === 0 && x > -2.63 && x < -1.47) continue;
        section(M.rail, x, y + .49, 1.01, .035, .5, .035, [2, 3, 4, 5]);
      }
      for (const x of [-3.1, 1.6]) {
        box(M.trim, x, y + .515, .655, .045, .55, .71);
        box(M.trim, x, y + .985, .92, .08, 1.65, .08);
      }
    }
  }
}

function lamp(M, x, y, z) {
  box(M.metal, x, y, z + .04, .11, .17, .08);
  decal(M.light, x, y, z + .083, .065, .11, '+z');
  box(M.metal, x, y + .1, z + .06, .145, .03, .12);
}

function entry(M, f, row) {
  const x = row.entrance.x, z = f.front, bottom = f.B ? .16 : .27;
  // A's entrance marker is under its OPEN porch. B's marker is an approach waypoint beyond the footprint;
  // its leaf belongs to the courtyard's rear wall, on the same x axis, never across the open courtyard.
  box(M.door, x, bottom + .65, z + .14, .82, 1.3, .06);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .455, bottom + .67, z + .075, .07, 1.34, .15);
    box(M.brass, x + s * .246, bottom + .65, z + .177, .018, 1.1, .012);
  }
  box(M.trim, x, bottom + 1.335, z + .075, .98, .07, .15);
  box(M.brass, x, bottom + .3, z + .178, .62, .025, .014);
  box(M.brass, x + .24, bottom + .65, z + .195, .027, .15, .03);
  if (!f.B) {
    box(M.rail, x, 1.69, .68, 1.42, .1, .72);
    for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, .91, .065, 1.64, .065);
    box(M.plinth, x, .045, 1.24, 1.34, .09, .4);
    box(M.trim, x, .135, 1.1, 1.19, .09, .33);
    box(M.trim, x, .225, .94, 1.08, .09, .28);
  } else {
    box(M.plinth, x, .065, z + .3, 1.12, .13, .45);
    box(M.trim, x, .145, z + .18, 1.02, .03, .25);
  }
  // The name is legible on the front wing's masonry band, clear of the open gallery railings.
  const sx = f.B ? -3.075 : 2.25, sz = f.D / 2, sw = f.B ? 1.4 : 1.72;
  roundedBox(M.rail, sx, 1.64, sz + .025, sw, .235, .05, .012, { seg: 1, res: 10 });
  atlas(M.labels, sx, 1.64, sz + .054, sw - .04, .205, [0, f.B ? 64 : 0, 256, 64]);
  atlas(M.labels, x - .09, bottom + 1.085, z + .176, .34, .085, [0, 192, 128, 32]);
  box(M.trim, x - .62, bottom + 1.1, z + .035, .27, .15, .07);
  atlas(M.labels, x - .62, bottom + 1.1, z + .074, .25, .125, [f.B ? 192 : 128, 128, 64, 32]);
  lamp(M, x + .61, bottom + 1.1, z);
  box(M.rail, x - .67, bottom + .65, z + .065, .24, .26, .13);
  box(M.metal, x - .67, bottom + .73, z + .138, .17, .018, .014);
  atlas(M.labels, x - .67, bottom + .62, z + .134, .2, .065, [128, 192, 128, 32]);
  section(M.metal, x + .61, bottom + .69, z + .03, .08, .16, .06, [2, 4, 5]);
  decal(M.light, x + .61, bottom + .735, z + .064, .045, .032, '+z');
}

function plant(M, x, z, y = 0, scale = 1) {
  cylinder(M.pot, x, y + .115 * scale, z, .18 * scale, .23 * scale, { seg: 8, res: 10 });
  decal(M.soil, x, y + .233 * scale, z, .25 * scale, .25 * scale, 'up');
  box(M.wood, x, y + .33 * scale, z, .03 * scale, .25 * scale, .03 * scale);
  oval(M.leaf, x, y + .48 * scale, z, .23 * scale, .22 * scale, .21 * scale);
  oval(M.leafLight, x + .12 * scale, y + .48 * scale, z + .02 * scale, .16 * scale, .17 * scale, .16 * scale);
  oval(M.leaf, x - .1 * scale, y + .42 * scale, z + .07 * scale, .17 * scale, .17 * scale, .17 * scale);
}

function bench(M, x, z, bottom = 0) {
  for (const s of [-1, 1]) {
    section(M.metal, x + s * .36, bottom + .18, z, .045, .36, .28, [2, 3, 4, 5]);
    section(M.metal, x + s * .36, bottom + .47, z - .12, .035, .43, .035, [2, 3, 4, 5]);
  }
  for (let k = 0; k < 3; k++) box(M.wood, x, bottom + .385, z - .09 + k * .09, 1.05, .045, .07, { uv: .7 });
  for (let k = 0; k < 2; k++) box(M.wood, x, bottom + .53 + k * .105, z - .12, 1.05, .075, .035, { uv: .7 });
}

function bins(M, x, z, y = 0) {
  for (let k = 0; k < 2; k++) {
    const xx = x + k * .35;
    box(k ? M.plinth : M.leafLight, xx, y + .19, z, .28, .38, .25);
    box(M.rail, xx, y + .393, z, .31, .035, .28);
    atlas(M.labels, xx, y + .24, z + .13, .24, .065, [k * 128, 160, 128, 32]);
  }
}

function ac(M, x, y, z, facing) {
  const start = allParts().length;
  box(M.trim, 0, 0, .09, .48, .31, .18);
  atlas(M.labels, -.065, 0, .184, .255, .255, [0, 224, 32, 32]);
  for (let k = 0; k < 4; k++) section(M.metal, .16, -.09 + k * .055, .186, .075, .012, .012, [2]);
  for (const s of [-1, 1]) section(M.metal, s * .17, -.178, .09, .035, .045, .18, [0, 2, 4, 5]);
  section(M.pipe, .285, -.29, .035, .025, .58, .05, [2, 4, 5]);
  group(start, x, y, z, facing);
}

function flowerbox(M, x, railTop, z, facing) {
  const start = allParts().length;
  box(M.pot, 0, -.12, .07, .45, .13, .16);
  decal(M.soil, 0, -.052, .07, .4, .115, 'up');
  for (const s of [-1, 1]) {
    section(M.metal, s * .14, -.085, .027, .018, .17, .035, [2, 4, 5]);
    oval(s > 0 ? M.leafLight : M.leaf, s * .12, .005, .07, .125, .09, .09);
  }
  group(start, x, railTop, z, facing);
}

function laundry(M, x, z, facing) {
  const start = allParts().length;
  for (const s of [-1, 1]) section(M.rail, s * .5, 3.16, .26, .025, .025, .52, [0, 4, 5]);
  section(M.rail, 0, 3.16, .52, 1.025, .025, .025, [0, 2, 3]);
  for (let k = 0; k < 3; k++) {
    const h = k === 1 ? .35 : .29;
    box([M.laundryA, M.trim, M.laundryB][k], -.33 + k * .33, 3.16 - h / 2, .526, .21, h, .012);
  }
  group(start, x, 0, z, facing);
}

function utilities(M, f) {
  for (const x of (f.B ? [-3.71, 3.71] : [-3.11, 3.11])) {
    cylinder(M.pipe, x, 2.56, f.back - .063, .025, 4.8, { seg: 6, res: 10 });
    for (const y of [.42, 2.5, 4.82]) box(M.metal, x, y, f.back - .035, .063, .032, .07);
    cylinder(M.pipe, x, .18, f.back - .093, .025, .09, { axis: 'z', seg: 6, res: 10 });
  }
  ac(M, f.W / 2, 2.73, f.B ? 2.65 : 2.2, '+x');
  // Small canvas window awnings touch courtyard walls below the upper gallery, never the roofs.
  const awx = f.B ? -1.65 : .75, awz = f.front;
  const awning = box(M.rail, 0, 0, 0, .84, .045, .27);
  transform(awning, { rotX: 12, move: [awx, 3.18, awz + .13] });
  box(M.rail, awx, 3.14, awz + .255, .84, .09, .025);
  for (const s of [-1, 1]) section(M.brass, awx + s * .32, 3.135, awz + .13, .018, .035, .26, [1, 4, 5]);
  if (f.B) {
    plant(M, -.6, -.4, .07);
    plant(M, .6, -.4, .07);
    bench(M, 1.17, 1.25, .06);
    bins(M, -1.55, 2.7, .06);
    flowerbox(M, -1.72, 2.445, 1.56, '+x');
    flowerbox(M, -1.72, 4.095, .34, '+x');
    laundry(M, -f.side, .775, '+x');
  } else {
    plant(M, -2.96, 1.39, 0, .8);
    plant(M, .9, 1.38, 0, .8);
    bench(M, -.45, 1.5);
    bins(M, .15, .66, .27);
    flowerbox(M, -2.52, 2.445, 1.01, '+z');
    flowerbox(M, -.7, 4.095, 1.01, '+z');
    laundry(M, -.25, f.front, '+z');
  }
  atlas(M.labels, f.B ? 3.075 : 2.25, 3.29, f.D / 2 + .006, .21, .105, [64, 128, 64, 32]);
}

export default async function make(row) {
  const f = form(row), textures = await bundleTextures(), materials = [], M = {};
  function mat(key, color, extra = {}) { M[key] = materials.length; materials.push({ name: key, color, ...extra }); }
  mat('wall', f.B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  mat('trim', [.985, .94, .79, 1]);
  mat('roof', [.122, .178, .202, 1]);
  mat('plinth', [.578, .521, .413, 1]);
  mat('court', [.708, .571, .366, 1]);
  mat('glass', [.347, .624, .558, 1]);
  mat('rail', f.B ? [.12, .29, .205, 1] : [.144, .287, .342, 1]);
  mat('door', f.B ? [.075, .17, .24, 1] : [.138, .262, .227, 1]);
  mat('metal', [.18, .235, .235, 1]);
  mat('pipe', rgba(P.sand, .8));
  mat('brass', [.617, .402, .165, 1]);
  mat('light', [1, .85, .44, 1]);
  mat('pot', [.485, .159, .089, 1]);
  mat('soil', [.16, .105, .055, 1]);
  mat('leaf', [.21, .37, .15, 1]);
  mat('leafLight', [.35, .49, .23, 1]);
  mat('laundryA', rgba(P.sky));
  mat('laundryB', rgba(P.blush));
  mat('wood', [1, 1, 1, 1], { texture: 2 });
  mat('labels', [1, 1, 1, 1], { texture: 0 });
  mat('rooms', [1, 1, 1, 1], { texture: 1, alpha: 'mask' });
  masonry(M, f, row);
  windows(M, f);
  galleries(M, f);
  entry(M, f, row);
  utilities(M, f);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  console.log(`${row.short}: ${points} points, ${textures.length} shared textures`);
  if (points > 10000) throw Error(`Gallery apartment exceeds point budget: ${points}`);
  return { materials, textures, bake: { strength: .15 } };
}
