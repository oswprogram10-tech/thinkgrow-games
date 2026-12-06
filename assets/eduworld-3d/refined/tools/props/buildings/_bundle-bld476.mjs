import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';

// Measured from the original: an x-ridge gable joined to a smaller hipped wing.
// All measurements below are metres in its 5.43 x 4.895 x 2.5783 catalog envelope.
const rgb = c => [...c.map(v => v / 255), 1];

function face(material, vertices, grid) {
  const [a, b, c] = vertices, u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const n = cross.map(x => x / Math.hypot(...cross)), indices = [];
  if (grid) {
    const corners = vertices, [nx, ny] = grid;
    vertices = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny;
      vertices.push([0, 1, 2].map(k => corners[0][k] * (1 - u) * (1 - v)
        + corners[1][k] * u * (1 - v) + corners[2][k] * u * v + corners[3][k] * (1 - u) * v));
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * (nx + 1) + i;
      indices.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1);
    }
  } else for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function leaf(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [0, 0], indices = [], seg = 6;
  for (let r = 1; r <= 3; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...nn);
      positions.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]);
      normals.push(...nn.map(v => v / len)); uvs.push(j / seg, r / 4);
    }
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(0, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, 1 + j, 2 + j);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(material, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
}

function window(M, x, z, facing, w = .79, interior = 'curtain') {
  const start = allParts().length, h = .9, innerW = w - .13;
  // The pane remains the original clean, opaque green. Frames are individual rails,
  // retaining the original 6.5 cm border and 3.5 cm crossbars.
  box(M.glass, 0, 0, .072, innerW, .77, .036);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .025, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .025, innerW, .065, .075);
  }
  box(M.trim, 0, 0, .098, .035, .77, .024);
  box(M.trim, 0, -.0475, .098, innerW, .035, .024);
  box(M.trim, 0, -.455, .085, w + .09, .07, .19);
  // Shallow interior silhouettes sit behind the crossbars, clear of the pane plane.
  for (const s of [-1, 1]) box(M.curtain, s * (innerW / 2 - .034), .012, .094, .056, .726, .006);
  if (interior === 'books') {
    box(M.wood, .04, -.276, .097, innerW - .18, .025, .009);
    for (let i = 0; i < 3; i++) box([M.clay, M.navy, M.sage][i], -.105 + i * .078,
      -.2 + i * .01, .098, .055, .13 + i * .02, .008);
  } else if (interior === 'plant') {
    box(M.pot, .15, -.292, .098, .108, .092, .01);
    leaf(M.leaf, .15, -.19, .101, .083, .087, .006);
  }
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, 1.04, z] });
}

function roofs(M) {
  const xl = -2.685, xr = .915, b = -2.4025, f = 1.4975, z = -.4525, e = 1.81, ridge = 2.51;
  // Interior vertices keep contact shade at the eaves instead of tinting a whole
  // slope dark. These are still smooth, untextured, flat-colour roof surfaces.
  face(M.roof, [[xl, e, f], [xr, e, f], [xr, ridge, z], [xl, ridge, z]], [6, 3]);
  face(M.roof, [[xr, e, b], [xl, e, b], [xl, ridge, z], [xr, ridge, z]], [6, 3]);
  // Both gable ends are slate, as on the original, down to its low fascia.
  face(M.roof, [[xl, 1.71, b], [xl, 1.71, f], [xl, e, f], [xl, ridge, z], [xl, e, b]]);
  face(M.roof, [[xr, 1.71, f], [xr, 1.71, b], [xr, e, b], [xr, ridge, z], [xr, e, f]]);
  for (const zz of [-2.4025, 1.4975]) box(M.roof, -.885, 1.76, zz, 3.6, .12, .09);
  // The hexagonal ridge cap already exists on the original; its top fixes catalog height.
  const r = (2.5783 - 2.535) / Math.cos(Math.PI / 6);
  const cap = cylinder(M.roof, -.885, 2.535, z, r, 3.6, { axis: 'x', seg: 6, res: 10 });
  transform(cap, { rotX: 30, about: [-.885, 2.535, z] });

  const fl = [.165, e, 1.8475], fr = [2.665, e, 1.8475];
  const bl = [.165, e, -.8525], br = [2.665, e, -.8525];
  const rl = [.79, ridge, .4975], rr = [2.04, ridge, .4975];
  face(M.roof, [fl, fr, rr, rl], [4, 3]); face(M.roof, [br, bl, rl, rr], [4, 3]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const zz of [-.8525, 1.8475]) box(M.roof, 1.415, 1.81, zz, 2.5, .12, .1);
  for (const xx of [.165, 2.665]) box(M.roof, xx, 1.81, .4975, .1, .12, 2.7);
}

function entry(M, x, markerZ) {
  const front = markerZ - .57, doorZ = markerZ - .515;
  // A short house-wall nib backs the original offset door. The porch beyond stays
  // open on every side, with the original 65 mm posts well in front of the leaf.
  box(M.wall, x, .9, 1.57, .98, 1.48, .455);
  for (const s of [-1, 1]) box(M.trim, x + s * .45, .87, front - .01, .08, 1.42, .08);
  box(M.trim, x, 1.54, front - .01, .98, .08, .08);
  box(M.door, x, .81, doorZ, .82, 1.3, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, doorZ + .039, .018, 1.1, .012);
  box(M.brass, x + .24, .825, doorZ + .078, .025, .18, .025);
  for (const yy of [.755, .895]) box(M.brass, x + .24, yy, doorZ + .052, .025, .025, .055);
  box(M.trim, x, .151, doorZ - .015, .88, .018, .095);
  box(M.plinth, x, .04, 2.0075, 1.34, .08, .5);
  box(M.trim, x, .12, 1.9275, 1.02, .08, .32);
  box(M.mat, x, .083, 2.1175, .67, .006, .23);
  for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, markerZ - .05, .065, 1.64, .065);
  box(M.canopy, x, 1.69, markerZ - .28, 1.42, .1, .72);
  atlas(M.labels, x, 1.527, front + .034, .39, .09, [0, 80, 128, 40]);

  // Door light, bell and a small wall-mounted letterbox, all touching their walls.
  box(M.dark, .914, 1.365, 1.751, .105, .205, .107);
  box(M.lamp, .914, 1.365, 1.811, .075, .14, .018);
  box(M.dark, .914, 1.4775, 1.764, .14, .025, .15);
  box(M.brass, x - .47, .94, front + .037, .054, .095, .023);
  roundedBox(M.canopy, -.36, .34, 1.4225, .31, .245, .15, .012, { seg: 1, res: 5 });
  box(M.brass, -.36, .404, 1.504, .22, .016, .012);
  atlas(M.labels, -.36, .315, 1.505, .18, .052, [128, 80, 128, 40]);

  // A small hanging nameplate fits between the posts, directly against the
  // underside of the canopy. Its back is open air, not a porch wall.
  box(M.door, x, 1.56, markerZ + .056, .96, .16, .028);
  atlas(M.labels, x, 1.56, markerZ + .073, .93, .146, [0, 0, 256, 80]);
  box(M.door, 2.26, 1.31, 1.7165, .28, .13, .038);
  atlas(M.labels, 2.26, 1.31, 1.7385, .25, .102, [0, 80, 128, 40]);
}

function potted(M, x, z, s = 1) {
  cylinder(M.pot, x, .125 * s, z, .13 * s, .25 * s, { seg: 8, res: 10 });
  cylinder(M.clay, x, .245 * s, z, .145 * s, .04 * s, { seg: 8, res: 10 });
  cylinder(M.soil, x, .268 * s, z, .12 * s, .008, { seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .065 * s, zz = z + Math.sin(a) * .06 * s;
    box(M.leaf, xx, .37 * s, zz, .014 * s, .22 * s, .014 * s);
    leaf(i % 2 ? M.sage : M.leaf, xx, (.44 + (i % 2) * .05) * s, zz, .105 * s, .12 * s, .075 * s);
  }
}

function bench(M) {
  const x = -1.64, z = 1.9;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .39, .18, z, .045, .36, .28);
    box(M.dark, x + s * .39, .48, z - .12, .035, .4, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .38, z - .105 + i * .1, 1.05, .05, .082, { uv: .7 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .54 + i * .09, z - .125, 1.05, .065, .035, { uv: .7 });
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .45, .455, z + .08, .03, .15, .03);
    box(M.wood, x + s * .45, .54, z, .065, .035, .3, { uv: .7 });
  }
}

function flowerbox(M) {
  for (const x of [1.145, 1.685]) box(M.dark, x, .446, 1.7725, .035, .14, .15);
  box(M.pot, 1.415, .445, 1.835, .7, .14, .16);
  box(M.soil, 1.415, .519, 1.835, .65, .008, .125);
  for (let i = 0; i < 5; i++) {
    const x = 1.155 + i * .13, y = .603 + i % 2 * .04;
    box(M.leaf, x, .565, 1.835, .012, .09, .012);
    leaf(M.leaf, x, .577, 1.835, .07, .052, .045);
    leaf(i % 2 ? M.butter : M.blush, x, y, 1.835, .044, .045, .041);
  }
}

function utilities(M) {
  // Compact condenser between the two original left-side windows. Its brackets
  // reach the wall and every part fits within the existing sill's projection.
  for (const z of [-.5925, -.3125]) box(M.dark, -2.61, .779, z, .15, .032, .035);
  roundedBox(M.trim, -2.615, .97, -.4525, .16, .35, .37, .013, { seg: 1, res: 5 });
  cylinder(M.dark, -2.7, .97, -.49, .113, .008, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, -2.707, .97, -.49, .038, .008, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) box(M.steel, -2.707, .874 + i * .063, -.335, .007, .019, .085);
  for (const yy of [.91, 1.03]) box(M.steel, -2.706, yy, -.49, .008, .012, .19);
  box(M.trim, -2.556, .675, -.2975, .037, .25, .035);

  for (const [x, z, wallZ] of [[-2.43, 1.3975, 1.3475], [.61, -2.3025, -2.2525]]) {
    cylinder(M.pipe, x, .92, z, .025, 1.56, { seg: 8, res: 10 });
    for (const y of [.35, 1.25]) box(M.dark, x, y, (z + wallZ) / 2, .073, .027, .09);
    cylinder(M.pipe, x, 1.7, z + Math.sign(z) * .035, .025, .12, { axis: 'z', seg: 8, res: 10 });
    cylinder(M.pipe, x, .14, z + Math.sign(z) * .018, .025, .08, { axis: 'z', seg: 8, res: 10 });
  }
  box(M.trim, -2.08, .93, -2.2935, .22, .31, .082);
  box(M.canopy, -2.08, .97, -2.3415, .14, .115, .014);
  cylinder(M.pipe, -2.08, .415, -2.2765, .015, .72, { seg: 6, res: 10 });
  for (let i = 0; i < 2; i++) {
    const x = 1.85 + i * .34, z = -.875;
    box(i ? M.sage : M.canopy, x, .18, z, .255, .36, .235);
    box(M.dark, x, .375, z, .28, .03, .255);
    box(M.brass, x, .326, z - .124, .085, .018, .012);
    atlas(M.labels, x, .21, z - .121, .13, .065, [i * 128, 120, 128, 64], '-z');
  }
}

export default async function make(row) {
  const textures = [await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#245747"/>
    <rect x="3" y="3" width="250" height="74" rx="4" fill="none" stroke="#e9c997" stroke-width="3"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff2d6">
      <text x="128" y="36" font-size="29">일반 단독주택</text><text x="128" y="63" font-size="20">ㄱ자 연결 날개</text>
      <text x="64" y="108" font-size="29">12-3</text><text x="192" y="106" font-size="23">우편함</text>
      <text x="64" y="162" font-size="23">분리배출</text><text x="192" y="162" font-size="23">일반쓰레기</text>
    </g></svg>`, 256, 256), await woodTexture('oak', { size: 128, seed: 476, marks: false })];
  const materials = [], M = {};
  const mat = (name, color, texture) => { M[name] = materials.length; materials.push({ name, color,
    ...(texture === undefined ? {} : { texture }) }); };
  mat('wall', [.94, .86, .68, 1]);
  mat('trim', [.9473, .8714, .7084, 1]);
  mat('plinth', [.5776, .521, .4125, 1]);
  mat('roof', [.1221, .1779, .2016, 1]);
  mat('glass', [.3467, .624, .5583, 1]);
  mat('door', [.1384, .2623, .227, 1]);
  mat('canopy', [.1441, .2874, .3419, 1]);
  mat('brass', [.6172, .402, .1651, 1]);
  for (const [name, color] of Object.entries({ curtain: P.ivory, clay: P.clay, navy: P.navy,
    sage: P.sage, pot: P.clay, leaf: [72, 131, 76], dark: P.charcoal,
    lamp: P.butter, mat: P.sand, soil: [86, 66, 45], steel: P.warmGrey,
    pipe: P.sand, blush: P.blush, butter: P.butter })) mat(name, rgb(color));
  mat('labels', [1, 1, 1, 1], 0); mat('wood', [1, 1, 1, 1], 1);

  box(M.plinth, -.885, .08, -.4525, 3.38, .16, 3.68);
  box(M.wall, -.885, .985, -.4525, 3.3, 1.65, 3.6, { res: .65 });
  box(M.plinth, 1.415, .08, .4975, 2.28, .16, 2.48);
  box(M.wall, 1.415, .985, .4975, 2.2, 1.65, 2.4, { res: .65 });
  roofs(M);

  // Only the two completely buried windows at the original intersecting walls
  // are omitted. Every exterior window remains at its measured original location.
  window(M, -1.435, -2.2525, '-z', .79, 'books');
  window(M, -.335, -2.2525, '-z', .79, 'curtain');
  window(M, -2.535, -1.0525, '-x', .73, 'curtain');
  window(M, -2.535, .1475, '-x', .73, 'plant');
  window(M, -1.435, 1.3475, '+z', .79, 'plant');
  window(M, -.335, 1.3475, '+z', .79, 'books');
  window(M, .765, -1.0525, '+x', .73, 'books');
  window(M, 1.415, -.7025, '-z', .79, 'plant');
  window(M, 1.415, 1.6975, '+z', .79, 'curtain');
  window(M, 2.515, .4975, '+x', .73, 'books');

  const sx = row.w / 5.43, sy = row.h / 2.5783, sz = row.d / 4.895;
  entry(M, row.entrance.x / sx, row.entrance.z / sz);
  bench(M); flowerbox(M); utilities(M);
  potted(M, -2.35, 1.965, .9); potted(M, 2.21, 2.04, 1.05);

  // Keep the entire asset centred, grounded and exactly at the catalog dimensions.
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] *= sx; p.positions[i + 1] *= sy; p.positions[i + 2] *= sz;
      const n = [p.normals[i] / sx, p.normals[i + 1] / sy, p.normals[i + 2] / sz], length = Math.hypot(...n);
      p.normals.splice(i, 3, ...n.map(v => v / length));
    }
    p.box = { min: p.box.min.map((v, k) => v * [sx, sy, sz][k]), max: p.box.max.map((v, k) => v * [sx, sy, sz][k]) };
  }
  return { materials, textures, bake: { strength: .15 } };
}
