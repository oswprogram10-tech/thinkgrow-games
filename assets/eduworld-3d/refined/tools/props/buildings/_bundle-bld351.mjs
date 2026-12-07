import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld351-art.mjs';

const rgba = (color, scale = 1) => [...color.map(c => c / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

// bld202's row-derived plan, remeasured against all four C14 originals.
// The overall depth includes the 1 m entrance canopy and the 25 cm rear eave.
function form(row, B) {
  const bw = row.w - .5, bd = row.d - 1.25, cz = -.375;
  return { B, bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, top: B ? 4.48 : 2.98,
    floors: B ? 3 : 2, storey: B ? 4.3 / 3 : 1.4,
    wx: [-.28 * bw, .28 * bw], sideZ: [cz - .27 * bd, cz + .27 * bd] };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / len)),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...normal);
      normals.push(...normal.map(v => v / length)); uvs.push(j / seg, ring / 4);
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

function hipRoof(M, f, H) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = f.top, z = f.cz;
  const fl = [-hw, e, z + hd], fr = [hw, e, z + hd];
  const bl = [-hw, e, z - hd], br = [hw, e, z - hd];
  const rl = [-hw / 2, H, z], rr = [hw / 2, H, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, 0, e, z + s * hd, hw * 2, .12, .1);
    box(M.roof, s * hw, e, z, .1, .12, hd * 2);
  }
  // A small seated vent does not alter the original ridge or smooth roof finish.
  const vz = z - .8, vy = e + (H - e) * (1 - .8 / hd);
  cylinder(M.steel, f.bw * .25, vy + .07, vz, .065, .2, { seg: 8, res: 8 });
  cylinder(M.roof, f.bw * .25, vy + .18, vz, .11, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.roof, 0, 4.545, f.cz, f.bw + .4, .13, f.bd + .4);
  // Original 10 cm cream parapet, with disjoint corners to avoid overlapping faces.
  for (const s of [-1, 1]) {
    box(M.wall, s * (f.bw / 2 + .2), 4.62, f.cz, .1, .28, f.bd + .5);
    box(M.wall, 0, 4.62, f.cz + s * (f.bd / 2 + .2), f.bw + .3, .28, .1);
  }
  const x = .3 * f.bw, z = f.cz - .2 * f.bd;
  // Retain the full low, wide 0.90 x 0.50 x 0.585 rooftop unit at its measured height.
  for (const s of [-1, 1]) box(M.metal, x + s * .3, 4.655, z, .06, .09, .42);
  roundedBox(M.trim, x, H - .25, z, .9, .5, .585, .012, soft);
  for (let i = 0; i < 4; i++) box(M.roof, x, 4.8 + i * .1066667, z + .306, .72, .04, .03);
  box(M.pipe, x - .47, 4.78, z, .04, .32, .04);
  box(M.pipe, x - .32, 4.63, z, .3, .04, .04);
}

function officeScene(M, w, h, kind, style) {
  // The source glass is opaque jade. Shallow silhouettes suggest rooms while most of
  // each original pane stays a single clean colour, without reflection/noise textures.
  for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .04), .02, .103, .055, h - .04, '+z');
  const bottom = -h / 2;
  if (style === 0) {
    box(M.wood, 0, bottom + .14, .099, w - .12, .035, .008);
    box(M.metal, -.08, bottom + .265, .102, .22, .17, .008);
    box(M.screen, -.08, bottom + .27, .109, .175, .115, .006);
    box(M.metal, -.08, bottom + .175, .102, .028, .05, .008);
    box(M.pot, w * .26, bottom + .19, .103, .075, .085, .009);
    foliage(M.leaf, w * .26, bottom + .29, .105, .065, .08, .008);
  } else if (style === 1) {
    box(M.wood, 0, bottom + .1, .101, w - .12, .025, .008);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * w * .22;
      box([M.accent, M.butter, M.sky][i], x, bottom + .22, .101, w * .17, .21 - i * .025, .008);
      box(M.trim, x, bottom + .245, .108, w * .12, .016, .004);
    }
    if (kind) box(M.screen, 0, bottom + .36, .102, w * .58, .035, .006);
  } else {
    box(M.pot, w * .2, bottom + .1, .102, .1, .1, .008);
    foliage(M.leaf, w * .2, bottom + .22, .105, .08, .1, .007);
    box(M.accent, -w * .22, bottom + .12, .102, .08, .15, .008);
  }
}

function window(M, x, y, z, w, h, angle, kind, scene) {
  local(x, y, z, angle, () => {
    // Source border 65 mm, bars 35 mm, sill 70 x 190 mm. Every visible layer
    // is separated along the face normal; there are no coplanar frame/glass quads.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    officeScene(M, w - .13, h - .13, kind, scene);
    box(M.trim, 0, 0, .115, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .115, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function canopyAndSign(M, f, kind) {
  const w = f.bw * .6, z = f.front + .5, nose = f.front + 1;
  // Keep the complete, solid green 1 m canopy, at the original 2.165 m height.
  box(M.canopy, 0, 2.165, z, w, .13, 1);
  for (const s of [-1, 1]) {
    box(M.metal, s * .47, 1.99, f.front + .17, .035, .22, .34);
    const brace = box(M.metal, s * .47, 1.97, f.front + .2, .035, .035, .43);
    transform(brace, { rotX: -27, about: [s * .47, 1.97, f.front + .2] });
  }
  // A few small cream seams refine the existing fascia without changing its colour.
  for (let i = 0; i < 7; i++) box(M.trim, (i - 3) * w / 8, 2.151, nose - .005, .025, .055, .008);
  for (const s of [-1, 1]) box(M.metal, s * .62, 2.43, f.front + .034, .045, .27, .068);
  roundedBox(M.door, 0, 2.225, f.front + .1, 1.8, .75, .09, .012, soft);
  label(M.sign, [0, (kind * 2 + Number(f.B)) * 64, 512, 64],
    0, 2.42, f.front + .151, 1.72, .32, '+z', 512, 256);
}

function entrance(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.front - .14) > .00001) throw Error('Unexpected C14 entrance');
  const depth = z - f.front;
  for (const s of [-1, 1]) box(M.trim, x + s * .4, .94, f.front + depth / 2, .08, 1.52, depth);
  box(M.trim, x, 1.66, f.front + depth / 2, .72, .08, depth);
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  box(M.glass, x, 1.61, z - .014, .72, .06, .022);
  for (const dx of [-.216, 0, .216]) box(M.brass, x + dx, .88, z + .009, .018, 1.2, .012);
  box(M.brass, x + .232, .88, z + .044, .025, .19, .025);
  for (const y of [.8, .96]) box(M.brass, x + .232, y, z + .025, .025, .02, .05);
  box(M.stone, x, .04, z + .16, .9, .08, .28);
  box(M.stone, x, .1, z + .04, .9, .08, .28);
  box(M.trim, x, .16, z + .025, .82, .04, .18);
  box(M.dark, x, .184, z + .02, .6, .008, .14);
  label(M.labels, [0, 64, 256, 28], x, 1.27, z + .018, .5, .063);
  const lx = x + .59;
  box(M.metal, lx, 1.65, f.front + .045, .14, .21, .09);
  box(M.lamp, lx, 1.65, f.front + .098, .095, .13, .016);
  box(M.metal, lx, 1.775, f.front + .075, .19, .035, .15);
  box(M.door, x - .59, 1.69, f.front + .02, .3, .15, .04);
  label(M.labels, [Number(f.B) * 128, kind * 32, 128, 32], x - .59, 1.69, f.front + .046, .27, .12);
  box(M.brass, x - .59, 1.41, f.front + .031, .17, .22, .062);
  box(M.dark, x - .59, 1.46, f.front + .067, .1, .04, .01);
  box(M.brass, f.wx[0], 1.8, f.front + .015, .6, .35, .03);
  label(M.labels, [kind * 128, 120, 128, 76], f.wx[0], 1.8, f.front + .036, .56, .31);
}

function serviceBoard(M, x, z, kind) {
  const angle = 11 * Math.PI / 180, h = .66, depth = .035;
  const y = h / 2 * Math.cos(angle) + depth / 2 * Math.sin(angle);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .065, .47, h, depth);
    transform(p, { rotX: -s * 11, about: [x, y, z + s * .065] });
  }
  box(M.brass, x, y + h / 2 * Math.cos(angle) - .012, z, .49, .025, .045);
  const notice = label(M.labels, [kind * 128, 120, 128, 76], x, y + .055, z + .088, .4, .28);
  transform(notice, { rotX: -11, about: [x, y, z + .065] });
}

function flowerBoxes(M, f, kind) {
  // Only B has the third storey: its pair of planters makes that variant distinct.
  const y = .725 + 2 * f.storey - .13;
  for (const x of f.wx) {
    for (const s of [-1, 1]) {
      box(M.metal, x + s * .19, y - .09, f.front + .14, .035, .04, .28);
      box(M.metal, x + s * .19, y - .045, f.front + .018, .035, .09, .036);
    }
    box(kind ? M.pot : M.door, x, y, f.front + .25, .62, .14, .22);
    box(M.soil, x, y + .075, f.front + .25, .57, .008, .17);
    for (const s of [-1, 1]) {
      const xx = x + s * .16;
      box(M.leaf, xx, y + .16, f.front + .28, .016, .17, .016);
      foliage(M.leafLight, xx, y + .17, f.front + .28, .11, .08, .08);
      foliage(kind ? M.butter : M.accent, xx, y + .27, f.front + .28, .055, .045, .048);
    }
  }
}

function bench(M, x, z, width = .94) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, .19, z, .055, .38, .29);
    box(M.metal, x + s * width * .35, .49, z - .12, .035, .33, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .105 + i * .105, width, .05, .085);
  for (const y of [.51, .63]) box(M.wood, x, y, z - .12, width, .085, .035);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .115 * scale, z, .135 * scale, .23 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .235 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .256 * scale, z, .123 * scale, .007, { seg: 8, res: 8 });
  box(M.wood, x, .35 * scale, z, .025, .23 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .055 * scale,
      (.39 + i * .065) * scale, z + Math.sin(a) * .05 * scale, .13 * scale, .15 * scale, .11 * scale);
  }
}

function rearDoor(M, f) {
  local(0, 0, f.back, 180, () => {
    box(M.door, 0, .89, .065, .65, 1.42, .08);
    for (const s of [-1, 1]) box(M.trim, s * .365, .93, .05, .08, 1.5, .1);
    box(M.trim, 0, 1.64, .05, .65, .08, .1);
    box(M.brass, .22, .9, .133, .03, .16, .04);
    box(M.stone, 0, .055, .12, .85, .11, .24);
    box(M.trim, 0, .145, .08, .73, .07, .16);
    label(M.labels, [0, 92, 256, 28], 0, 1.82, .008, .57, .12);
  });
}

function utilities(M, f) {
  const y = f.B ? 2.85 : 2.15, x = .22 * f.bw, back = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .28, y - .24, back - .09, .035, .04, .18);
    box(M.metal, x + s * .28, y - .14, back - .025, .035, .2, .05);
  }
  roundedBox(M.trim, x, y, back - .105, .8, .44, .18, .02, soft);
  cylinder(M.dark, x - .15, y, back - .204, .15, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .218, .048, .01, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .047, back - .22, .25, .012, .01);
  for (let i = 0; i < 4; i++) box(M.pipe, x + .22, y - .11 + i * .072, back - .204, .17, .018, .012);
  box(M.pipe, x + .44, y - .3, back - .03, .04, .6, .06);
  const top = f.top - .04;
  box(M.roof, 0, top, back - .21, f.bw + .22, .06, .06);
  for (const px of [f.left + .14, f.right - .14]) {
    cylinder(M.pipe, px, (top + .12) / 2, back - .07, .032, top - .12, { seg: 8, res: 8 });
    box(M.pipe, px, top - .025, back - .13, .064, .064, .18);
    for (const yy of [.4, 1.7, top - .2]) box(M.metal, px, yy, back - .035, .08, .035, .07);
    box(M.pipe, px, .12, back - .1, .064, .065, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .35 - i * .35, bz = back - .12;
    box(i ? M.leafLight : M.door, bx, .21, bz, .27, .42, .19);
    box(M.metal, bx, .435, bz, .29, .035, .21);
    label(M.labels, [i * 128, 196, 128, 28], bx, .27, bz - .102, .21, .065, '-z');
  }
  // The little rear service footing is present in the source models.
  box(M.stone, -.34 * f.bw, .16, back + .12, .16, .32, .2);
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6) {
    throw Error(`C14 exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
}

async function makeOffice(row, kind) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.9473, .8714, .7084, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.28315, .36625, .18116, 1]);
  add('door', kind ? (B ? [.065, .115, .205, 1] : [.085, .19, .27, 1])
    : (B ? [.085, .2, .225, 1] : [.13843, .26225, .22697, 1]));
  add('glass', [.346704, .62396, .55834, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .42)); add('dark', rgba(P.charcoal, .3));
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('curtain', rgba(B ? P.lilac : P.cream, .92));
  add('pot', rgba(B ? (kind ? P.clay : P.sky) : P.peach, .72));
  add('soil', rgba(WOODS.walnut.base, .25));
  add('leaf', rgba(P.sage, .36)); add('leafLight', rgba(P.mint, .52));
  add('screen', rgba(kind ? P.sky : P.mint, .67));
  add('accent', rgba(B ? P.lilac : P.clay, .8)); add('sky', rgba(P.sky, .8));
  add('butter', rgba(P.butter, .85)); add('lamp', rgba(P.butter));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  // Large plaster walls and the slate roof are deliberately flat, untextured colours.
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopyAndSign(M, f, kind);
  for (let floor = 0; floor < f.floors; floor++) {
    const fh = B ? .8466667 : .83, fy = .73 + floor * f.storey + fh / 2;
    for (let i = 0; i < 2; i++) window(M, f.wx[i], fy, f.front, .77, fh, 0, kind, floor ? 2 : i);
    const sy = 1.145 + floor * f.storey;
    for (const z of f.sideZ) {
      window(M, f.right, sy, z, .73, .83, 90, kind, 2);
      window(M, f.left, sy, z, .73, .83, -90, kind, 2);
    }
  }
  for (const x of [-.25 * f.bw, .25 * f.bw]) window(M, x, 1.22, f.back, .73, .78, 180, kind, 2);
  entrance(M, f, row, kind); rearDoor(M, f); utilities(M, f);
  bench(M, f.wx[1], f.front + .49, B ? 1.04 : .94);
  serviceBoard(M, f.wx[0], f.front + .58, kind);
  if (B) flowerBoxes(M, f, kind);
  plant(M, f.left + .25, f.front + .49, B ? 1.05 : .88);
  plant(M, f.right - .23, f.front + .53, .75);
  exactBounds(row);
  // The first comparison showed the default .55 bake greying both the cream walls
  // and the nested slate/parapet. Retain their hues and use the requested light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export async function makeInsurance(row) { return makeOffice(row, 0); }
export async function makeSecurities(row) { return makeOffice(row, 1); }
