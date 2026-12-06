import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld466-art.mjs';

const rgba = (color, scale = 1) => [...color.map(c => c / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

function local(x, y, z, angle, draw) {
  const start = allParts().length;
  draw();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...normal), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal.map(c => c / length)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function label(M, rect, x, y, z, w, h, facing = '+z') {
  const part = decal(M.labels, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return part;
}

// A mullion retains its 35 mm section and 24 mm projection. Its back is buried
// against the pane and its ends meet the frame, so only its three exposed faces
// need vertices. This keeps the five-storey block within its 10k-point budget.
function mullion(material, x, y, z, w, h) {
  const part = box(material, x, y, z, w, h, .024);
  const faces = w < h ? [2, 4, 5] : [2, 0, 1];
  keepFaces(part, faces);
}

function keepFaces(part, faces) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const f of faces) {
    const base = positions.length / 3;
    positions.push(...part.positions.slice(f * 12, f * 12 + 12));
    normals.push(...part.normals.slice(f * 12, f * 12 + 12));
    uvs.push(...part.uvs.slice(f * 8, f * 8 + 8));
    indices.push(...part.indices.slice(f * 6, f * 6 + 6).map(i => i - f * 4 + base));
  }
  Object.assign(part, { positions, normals, uvs, indices });
  return part;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const q = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...q);
      normals.push(...q.map(v => v / length)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function window(M, x, y, z, w, h, angle, scene = 0) {
  local(x, y, z, angle, () => {
    // Original 65 mm frame, flat opaque jade glass and 70 x 190 mm sill.
    // Each visible layer has a different depth; no glass/frame coplanar faces.
    keepFaces(box(M.trim, 0, 0, .025, w, h, .075), [0, 1, 2, 4, 5]);
    decal(M.glass, 0, 0, .09, w - .13, h - .13, '+z');
    for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .095), .01, .096, .048, h - .16, '+z');
    if (scene % 3 === 0) {
      decal(M.pot, w * .22, -h / 2 + .14, .097, .09, .11, '+z');
      decal(M.leaf, w * .22, -h / 2 + .24, .098, .15, .12, '+z');
    } else if (scene % 3 === 1) {
      for (let i = 0; i < 3; i++) decal([M.clay, M.sky, M.butter][i], -w * .22 + i * .075,
        -h / 2 + .145 + i * .01, .097, .052, .15 + i * .02, '+z');
    }
    mullion(M.trim, 0, 0, .11, .035, h - .13);
    mullion(M.trim, 0, -.0475, .1125, w - .13, .035);
    keepFaces(box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19), [0, 1, 2, 4, 5]);
  });
}

function block(M, x, z, w, d, floors, material = M.wall) {
  const top = .16 + floors * 1.65;
  box(M.stone, x, .08, z, w + .08, .16, d + .08);
  box(material, x, (.16 + top) / 2, z, w, top - .16, d);
  for (let i = 1; i < floors; i++) box(M.trim, x, .1625 + i * 1.65, z, w + .09, .075, d + .09);
  return top;
}

function windows(M, x, z, w, d, floors, nx) {
  for (let floor = 0; floor < floors; floor++) {
    const y = 1.04 + floor * 1.65;
    for (let i = 0; i < nx; i++) {
      const wx = x - w / 2 + (i + 1) * w / (nx + 1);
      window(M, wx, y, z - d / 2, .79, .9, 180, i + floor);
      window(M, wx, y, z + d / 2, .79, .9, 0, i + floor + 1);
    }
    for (let i = 0; i < 3; i++) {
      const wz = z - d / 2 + (i + 1) * d / 4;
      window(M, x - w / 2, y, wz, .73, .9, -90, floor + i);
      window(M, x + w / 2, y, wz, .73, .9, 90, floor + i + 1);
    }
  }
}

function hipRoof(M, row) {
  const e = row.h - .7, z = -.26, hw = (row.w - .1) / 2, hd = 2.3;
  const fl = [-hw, e, z + hd], fr = [hw, e, z + hd], bl = [-hw, e, z - hd], br = [hw, e, z - hd];
  const rl = [-hw / 2, row.h, z], rr = [hw / 2, row.h, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, 0, e, z + s * hd, hw * 2, .12, .1);
    box(M.roof, s * hw, e, z, .1, .12, hd * 2);
  }
}

function flatRoof(M, x, z, w, d, top, slab = true) {
  if (slab) box(M.roof, x, top + .065, z, w + .3, .13, d + .3);
  // Disjoint parapet corners retain the original 10 cm masonry section.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (w / 2 + .15), top + .14, z, .1, .28, d + .4);
    box(M.wall, x, top + .14, z + s * (d / 2 + .15), w + .2, .28, .1);
  }
}

function porch(M, row, front, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - front - .64) > 1e-7) throw Error('Unexpected staff housing entrance');
  // Keep the source OPEN porch: 65 mm posts and a 720 mm canopy. The door
  // remains on the house wall, with a clear approach to the catalog marker.
  box(M.canopy, x, 1.69, front + .36, 1.42, .1, .72);
  for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, z - .05, .065, 1.64, .065);
  box(M.trim, x, .87, front + .06, .98, 1.42, .08);
  box(M.door, x, .81, front + .125, .82, 1.3, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .246, .81, front + .164, .018, 1.1, .012);
  box(M.brass, x + .238, .83, front + .206, .027, .19, .025);
  for (const y of [.76, .9]) box(M.brass, x + .238, y, front + .183, .027, .025, .05);
  box(M.stone, x, .04, front + .28, 1.34, .08, .5);
  box(M.trim, x, .115, front + .13, .96, .07, .27);
  box(M.dark, x, .155, front + .19, .64, .01, .16);
  box(M.metal, x, 1.6225, front + .32, .29, .035, .17);
  box(M.lamp, x, 1.599, front + .32, .22, .012, .11);
  const signWidth = kind === 1 ? 1.03 : 1.27;
  // Hang from the canopy's underside, clear of the family block's balcony
  // slab. The sides and approach stay open and the door remains on the wall.
  roundedBox(M.door, x, 1.495, front + .672, signWidth + .04, .29, .07, .01, soft);
  label(M, [0, kind * 40, 256, 40], x, 1.495, front + .711, signWidth, .255);
  box(M.brass, x, 1.515, front + .111, .27, .105, .025);
  label(M, [kind * 80, 120, 80, 28], x, 1.515, front + .127, .25, .085);
  box(M.metal, x + .52, 1.25, front + .016, .05, .17, .032);
  box(M.brass, x + .52, 1.22, front + .035, .025, .025, .009);
  decal(M.dark, x + .52, 1.285, front + .037, .028, .03, '+z');
}

function bench(M, x, z, floor = 0, width = 1.1) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, floor + .16, z, .055, .32, .25);
    box(M.metal, x + s * width * .35, floor + .43, z - .1, .035, .32, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .34, z - .09 + i * .09, width, .05, .07);
  for (const y of [.45, .56]) box(M.wood, x, floor + y, z - .11, width, .065, .035);
}

function cycleRack(M, x, z) {
  for (const offset of [-.2, .2]) {
    for (const s of [-1, 1]) box(M.metal, x + offset, .16, z + s * .14, .035, .32, .035);
    box(M.metal, x + offset, .3025, z, .035, .035, .28);
  }
}

function plant(M, x, z, floor = 0, scale = 1) {
  cylinder(M.pot, x, floor + .105 * scale, z, .125 * scale, .21 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .21 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .229 * scale, z, .115 * scale, .004, { seg: 8, res: 8 });
  box(M.wood, x, floor + .3 * scale, z, .02, .16 * scale, .02);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * scale,
      floor + (.34 + i * .045) * scale, z + Math.sin(a) * .05 * scale, .13 * scale, .12 * scale, .1 * scale);
  }
}

function mailbox(M, x, front, kind, count = 2) {
  for (let i = 0; i < count; i++) {
    const bx = x + (i - (count - 1) / 2) * .24;
    roundedBox(i % 2 ? M.canopy : M.door, bx, 1.03, front + .055, .215, .32, .11, .012, soft);
    box(M.dark, bx, 1.115, front + .115, .155, .025, .012);
    box(M.brass, bx + .064, .98, front + .118, .025, .025, .012);
    label(M, [128 + i % 4 * 32, 180, 32, 20], bx, 1.02, front + .117, .1, .06);
  }
  label(M, [0, 224, 128, 28], x, .79, front + .008, count * .23, .095);
}

function notice(M, x, front) {
  box(M.wood, x, 1.13, front + .025, .56, .4, .05);
  label(M, [0, 148, 128, 76], x, 1.13, front + .055, .5, .34);
}

function awning(M, x, front, width = .88) {
  box(M.canopy, x, 1.575, front + .15, width, .065, .3);
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .37, 1.535, front + .075, .024, .05, .15);
    box(M.trim, x + s * width * .24, 1.572, front + .302, .055, .045, .01);
  }
}

function ac(M, x, y, back) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .22, y - .21, back - .075, .035, .035, .15);
    box(M.metal, x + s * .22, y - .14, back - .018, .035, .14, .036);
  }
  roundedBox(M.trim, x, y, back - .065, .63, .34, .13, .016, soft);
  cylinder(M.dark, x - .13, y, back - .139, .12, .014, { axis: 'z', seg: 10, res: 8 });
  cylinder(M.steel, x - .13, y, back - .15, .045, .008, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .13, y + i * .04, back - .153, .2, .01, .009);
  for (let i = 0; i < 4; i++) box(M.pipe, x + .185, y - .105 + i * .07, back - .139, .15, .018, .012);
  box(M.pipe, x + .34, y - .2, back - .027, .035, .4, .054);
}

function services(M, x, z, w, d, top, kind) {
  const back = z - d / 2;
  for (const s of [-1, 1]) {
    const px = x + s * (w / 2 - .105), pz = back - .105;
    cylinder(M.pipe, px, (top - .02 + .12) / 2, pz, .026, top - .14, { seg: 8, res: 8 });
    for (let y = .43; y < top - .2; y += 1.65) box(M.metal, px, y, back - .052, .075, .03, .11);
    box(M.pipe, px, top - .04, back - .05, .052, .052, .1);
    box(M.pipe, px, .12, back - .12, .052, .052, .09);
  }
  ac(M, x - .12 * w, 1.79, back);
  if (kind === 1) ac(M, x + .18 * w, 5.09, back);
  const bx = x + w * .17;
  for (let i = 0; i < 2; i++) {
    box(i ? M.door : M.leafLight, bx + i * .32, .19, back - .102, .25, .38, .17);
    box(M.metal, bx + i * .32, .392, back - .102, .27, .024, .18);
    label(M, [128 + i * 64, 148, 64, 24], bx + i * .32, .23, back - .193, .21, .075, '-z');
  }
}

function balconies(M, row) {
  const width = row.w - .8, half = width / 2, front = 1.89;
  for (let floor = 0; floor < 3; floor++) {
    const bottom = .16 + floor * 1.65;
    box(M.stone, 0, bottom + .055, 2.14, width, .11, .58);
    const rail = bottom + .6075;
    if (floor === 0) {
      // The small ground-floor gate opens onto the original entrance approach.
      box(M.trim, (-half - 2.61) / 2, rail, 2.43, half - 2.61, .055, .055);
      box(M.trim, (-1.39 + half) / 2, rail, 2.43, half + 1.39, .055, .055);
    } else box(M.trim, 0, rail, 2.43, width, .055, .055);
    for (let i = 0; i < 12; i++) {
      const x = -half + i * width / 11;
      if (floor === 0 && Math.abs(x - row.entrance.x) < .61) continue;
      box(M.canopy, x, bottom + .33, 2.43, .035, .5, .035);
    }
    for (const s of [-1, 1]) {
      box(M.trim, s * half, bottom + .355, 2.14, .045, .55, .58);
      box(M.trim, s * half, bottom + .825, 2.34, .08, 1.65, .08);
    }
  }
  bench(M, 1.6, front + .29, .27, 1.1);
  plant(M, 2.65, 2.17, .27, .8);
  plant(M, .85, 2.18, 1.92, .67);
  plant(M, -2.65, 2.18, 3.57, .67);
  // A short laundry line sits within the middle balcony, below its ceiling.
  // It does not add any item to a roof or change the source balcony structure.
  for (const x of [-.45, .6]) {
    box(M.metal, x, 2.67, 2.035, .026, .43, .026);
    box(M.metal, x, 2.47, 1.97, .026, .035, .16);
  }
  box(M.metal, .075, 2.875, 2.035, 1.08, .018, .018);
  for (let i = 0; i < 3; i++) {
    const x = -.29 + i * .35;
    box([M.clay, M.sky, M.butter][i], x, 2.7 - i * .025, 2.043, .24, .33 + i * .05, .012);
    box(M.wood, x - .075, 2.873, 2.053, .025, .05, .025);
  }
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6) {
    throw Error(`Staff housing bounds ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 10000) throw Error(`Staff housing exceeds point budget: ${points}`);
}

export async function makeStaff(row, kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 1 ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.12214, .17789, .20156, 1]); add('canopy', [.14387, .28744, .342, 1]);
  add('door', kind === 1 ? [.085, .19, .27, 1] : [.13843, .26225, .22697, 1]);
  add('glass', [.346704, .62396, .55834, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .43)); add('dark', rgba(P.charcoal, .29));
  add('steel', rgba(P.steel, .5)); add('pipe', rgba(P.teal, .52));
  add('curtain', rgba(kind === 1 ? P.sky : P.cream, .9));
  add('pot', rgba(kind === 1 ? P.sky : P.clay, .65)); add('soil', rgba(WOODS.walnut.base, .25));
  add('leaf', rgba(P.sage, .35)); add('leafLight', rgba(P.mint, .49));
  add('clay', rgba(P.clay, .65)); add('sky', rgba(P.sky, .7)); add('butter', rgba(P.butter, .82));
  add('lamp', rgba(P.butter)); add('wood', [1, 1, 1, 1], { texture: 1 });
  add('labels', [1, 1, 1, 1], { texture: 0 });

  if (kind === 0) {
    const w = row.w - .4, d = row.d - .92, z = -.26;
    const top = block(M, 0, z, w, d, 3);
    hipRoof(M, row); windows(M, 0, z, w, d, 3, 5);
    balconies(M, row); porch(M, row, z + d / 2, kind);
    mailbox(M, -.85, z + d / 2, kind, 2);
    awning(M, 1.1, z + d / 2);
    services(M, 0, z, w, d, top, kind);
  } else if (kind === 1) {
    const w = row.w - 1.15, d = row.d - 1.02, x = -.375, z = -.31;
    const top = block(M, x, z, w, d, 5);
    flatRoof(M, x, z, w, d, top, false);
    // Tile the two original roof slabs into a union, avoiding coplanar overlap.
    box(M.roof, -.375, top + .065, -1.81, 5.1, .13, 1.5);
    box(M.roof, -.7, top + .065, .44, 4.45, .13, 3);
    windows(M, x, z, w, d, 5, 4);
    block(M, 2.225, .49, 1.1, 2.8, 5, M.canopy);
    flatRoof(M, 2.225, .49, 1.1, 2.8, top);
    // The original stair tower has a full, thin cream cap inside its parapet.
    box(M.trim, 2.225, row.h - .09, .49, 1.2, .18, 2.9);
    for (let floor = 1; floor < 5; floor++) window(M, 2.225, 1.015 + floor * 1.65, 1.89, .48, 1.03, 0, 2);
    porch(M, row, 1.89, kind);
    mailbox(M, .97, 1.79, kind, 2); notice(M, -.83, 1.79);
    awning(M, -1.815, 1.79);
    bench(M, -.63, 2.2, 0, 1.15); plant(M, -2.47, 2.2, 0, .95);
    cycleRack(M, .76, 2.3);
    services(M, x, z, w, d, top, kind);
  } else {
    const w = (row.w - .8) / 2, d = row.d - 1.92, z = -.76;
    for (const s of [-1, 1]) {
      const x = s * 1.8, top = block(M, x, z, w, d, 3);
      flatRoof(M, x, z, w, d, top);
      windows(M, x, z, w, d, 3, 2);
      services(M, x, z, w, d, top, kind);
      awning(M, x + s * w / 6, 1.44);
    }
    const top = block(M, 0, 1.04, 1.4, 2.8, 2, M.trim);
    flatRoof(M, 0, 1.04, 1.4, 2.8, top);
    // Preserve the source's teal insert, flush within the lower lobby roof.
    box(M.canopy, 0, 3.59, 1.04, 1.65, .16, 3.05);
    porch(M, row, 2.44, kind);
    mailbox(M, -1.265, 1.44, kind, 2); notice(M, 1.27, 1.44);
    bench(M, 2.15, 1.91, 0, 1.15); plant(M, -2.85, 1.99, 0, 1.05);
    plant(M, .97, 2.51, 0, .85);
    label(M, [128, 224, 128, 28], 0, 2.67, 2.445, .95, .18);
  }
  exactBounds(row);
  // The first comparison showed the default .55 bake greying the large walls
  // and nested roof/parapet edges. Keep their original hues with a light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
