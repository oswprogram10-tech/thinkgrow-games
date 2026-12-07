import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld297-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), normal = n.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function foliage(material, x, y, z, rx, ry, rz) {
  // An eight-triangle, softly faceted leaf cluster.
  const v = [[x, y + ry, z], [x + rx, y, z], [x, y, z + rz], [x - rx, y, z], [x, y, z - rz], [x, y - ry, z]];
  for (let i = 0; i < 4; i++) {
    const a = 1 + i, b = 1 + (i + 1) % 4;
    face(material, [v[0], v[b], v[a]]); face(material, [v[5], v[a], v[b]]);
  }
}

function palette(B) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('inside', [.98, .94, .82, 1]);
  add('stone', [.63, .565, .445, 1]); add('floor', [.69, .62, .49, 1]);
  add('slate', [.12214, .17789, .20156, 1]); add('seam', [.15, .208, .228, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('door', B ? [.105, .19, .29, 1] : [.13843, .26225, .22697, 1]);
  add('canopy', [.28315, .36625, .18116, 1]); add('gold', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .42)); add('steel', rgba(P.steel, .5)); add('pipe', rgba(P.teal, .5));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('brick', [1, 1, 1, 1], { texture: 3 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('pot', rgba(P.clay, .8)); add('soil', rgba(WOODS.walnut.base, .28));
  add('leaf', rgba(P.sage, .44)); add('leafLight', rgba(P.mint, .58));
  add('curtain', rgba(B ? P.sky : P.butter)); add('lamp', rgba(P.butter));
  add('red', rgba(P.clay, .78)); add('blue', rgba(P.navy, .7)); add('sage', rgba(P.sage, .68));
  add('white', rgba(P.ivory)); add('dark', rgba(P.charcoal, .28));
  return { materials, M };
}

function window(M, x, y, z, w, h, angle = 0, scene = 0) {
  local(x, y, z, angle, () => {
    // Original 65 mm border and 35 mm glazing bars. The flat jade pane is never textured.
    box(M.glass, 0, 0, .066, w - .13, h - .13, .022);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
      box(M.curtain, s * (w / 2 - .105), .012, .081, .055, h - .16, .006);
    }
    box(M.trim, 0, 0, .102, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .102, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    if (scene % 2 === 0) {
      box(M.pot, w * .22, -h / 2 + .12, .084, .1, .11, .007);
      foliage(M.leaf, w * .22, -h / 2 + .235, .084, .075, .09, .004);
    } else {
      box(M.wood, 0, -h / 2 + .145, .084, w * .65, .025, .009);
      box(M.blue, -.12, -h / 2 + .24, .084, .13, .16, .009);
      box(M.gold, .06, -h / 2 + .23, .084, .1, .14, .009);
    }
  });
}

function entry(M, row, front, { width = .72, height = 1.4, number = 0, lightSide = 1 } = {}) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('T06 entrance must face +z');
  const bottom = .18, top = bottom + height;
  // Short jamb returns connect the original facade to the exact catalog interaction plane.
  const depth = z - front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (width / 2 + .045), (top + bottom) / 2, front + depth / 2,
      .09, height + .12, Math.max(.06, depth));
    box(M.trim, x + s * (width / 2 + .035), (top + bottom) / 2, z - .045, .07, height + .12, .09);
  }
  box(M.trim, x, top + .025, z - .045, width + .14, .07, .09);
  box(M.door, x, bottom + height / 2, z - .03, width, height, .06);
  for (const s of [-1, 0, 1]) box(M.gold, x + s * width * .3, bottom + height / 2, z + .008, .018, height - .2, .012);
  const hz = Math.min(z + .035, row.d / 2 - .012);
  box(M.gold, x + width * .3, .9, hz, .025, .18, .024);
  for (const yy of [.83, .97]) box(M.gold, x + width * .3, yy, (z + hz) / 2, .025, .025, hz - z + .012);
  const stepZ = Math.min(z + .16, row.d / 2 - .14), upperZ = Math.min(z + .04, row.d / 2 - .11);
  box(M.stone, x, .04, stepZ, width + .18, .08, .28);
  box(M.trim, x, .12, upperZ, width + .12, .08, .22);
  box(M.dark, x, .165, Math.min(z + .025, row.d / 2 - .075), width * .78, .01, .15);
  atlas(M.labels, x, 1.25, z + .016, width * .82, .077, '+z', [0, 72, 256, 34]);
  const lx = x + lightSide * (width / 2 + .22), ly = top - .025;
  box(M.metal, lx, ly, front + .06, .13, .2, .12);
  box(M.lamp, lx, ly, front + .127, .09, .135, .014);
  box(M.metal, lx, ly + .112, Math.min(front + .085, row.d / 2 - .085), .17, .025, .17);
  box(M.door, lx, ly - .29, front + .022, .27, .145, .044);
  atlas(M.labels, lx, ly - .29, front + .048, .25, .115, '+z', [number % 2 * 128, Math.floor(number / 2) * 36, 128, 36]);
}

function rearDoor(M, x, z, width = .62, projection = .18) {
  local(x, 0, z, 180, () => {
    box(M.door, 0, .89, .035, width, 1.42, .07);
    for (const s of [-1, 1]) box(M.trim, s * (width / 2 + .03), .92, .03, .06, 1.48, .06);
    box(M.trim, 0, 1.69, .03, width + .12, .06, .06);
    box(M.gold, width * .3, .9, .087, .025, .16, .035);
    box(M.stone, 0, .04, projection / 2, width + .18, .08, projection);
    const upper = Math.min(.15, projection);
    box(M.trim, 0, .12, upper / 2, width + .1, .08, upper);
    atlas(M.labels, 0, 1.82, .007, .55, .115, '+z', [0, 106, 256, 32]);
  });
}

function sign(M, x, y, z, w, h, index) {
  roundedBox(M.door, x, y, z, w, h, .09, .018, soft);
  atlas(M.sign, x, y, z + .051, w - .055, h - .065, '+z', [index % 2 * 256, Math.floor(index / 2) * 128, 256, 128], 512, 256);
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .13 * scale, z, .13 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .255 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .277 * scale, z, .117 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, floor + .37 * scale, z, .025, .23 * scale, .025);
  for (let i = 0; i < 3; i++) foliage(i % 2 ? M.leafLight : M.leaf,
    x + (i - 1) * .055 * scale, floor + (.41 + i * .07) * scale, z, .13 * scale, .14 * scale, .095 * scale);
}

function bench(M, x, z, width = 1.05, floor = 0) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, floor + .19, z, .05, .38, .28);
    box(M.metal, x + s * width * .36, floor + .53, z - .115, .04, .42, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .405, z - .1 + i * .1, width, .05, .08);
  for (const y of [.57, .69]) box(M.wood, x, floor + y, z - .12, width, .085, .035);
}

function bins(M, x, z, angle = 0, floor = 0) {
  local(x, floor, z, angle, () => {
    for (let i = 0; i < 2; i++) {
      box(i ? M.sage : M.blue, i * .34, .23, 0, .27, .46, .2);
      box(M.metal, i * .34, .475, 0, .29, .03, .22);
      atlas(M.labels, i * .34, .29, .106, .21, .065, '+z', [i * 128, 234, 128, 22]);
    }
  });
}

function ac(M, x, y, z, angle = 0, depth = .18) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .24, -.25, depth / 2, .04, .04, depth);
      box(M.metal, s * .24, -.16, .02, .04, .2, .04);
    }
    roundedBox(M.trim, 0, 0, depth / 2, .67, .45, depth, .022, soft);
    cylinder(M.metal, -.13, 0, depth + .009, .155, .014, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.13, 0, depth + .019, .05, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.13, i * .05, depth + .02, .25, .012, .009);
    for (let i = 0; i < 5; i++) box(M.metal, .23, -.14 + i * .07, depth + .009, .11, .015, .008);
    box(M.pipe, .29, -.43, .025, .04, .36, .05);
  });
}

function drain(M, x, back, top) {
  const z = back - .07;
  cylinder(M.pipe, x, (top + .12) / 2, z, .031, top - .12, { seg: 8, res: 8 });
  for (const yy of [.36, 1.5, top - .18]) box(M.metal, x, yy, back - .035, .08, .035, .07);
  box(M.pipe, x, top - .035, back - .07, .062, .06, .1);
  box(M.pipe, x, .12, back - .085, .062, .065, .09);
}

function windowAwning(M, x, y, z, B) {
  const p = box(B ? M.blue : M.canopy, x, y, z + .13, .98, .055, .32);
  transform(p, { rotX: 9, about: [x, y, z + .13] });
  box(B ? M.blue : M.canopy, x, y - .063, z + .285, .98, .1, .035);
  for (let i = 0; i < 7; i++) decal(M.trim, x - .42 + i * .14, y - .065, z + .307, .047, .075, '+z');
  for (const s of [-1, 1]) box(M.metal, x + s * .37, y - .09, z + .07, .025, .17, .14);
}

// The reviewed bld202 form(row, B) method, with the actual T06 office offsets measured from both originals.
function officeForm(row, B) {
  const bw = row.w - .5, bd = row.d - 1.25, cz = -.375;
  return { bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, top: B ? 4.48 : 2.98, floors: B ? 3 : 2 };
}

function officeHip(M, f, row) {
  const hw = row.w / 2 - .05, hd = (f.bd + .4) / 2;
  const fl = [-hw, f.top, f.cz + hd], fr = [hw, f.top, f.cz + hd];
  const bl = [-hw, f.top, f.cz - hd], br = [hw, f.top, f.cz - hd];
  const rl = [-hw / 2, row.h, f.cz], rr = [hw / 2, row.h, f.cz];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, 0, f.top, f.cz + s * hd, hw * 2, .12, .1);
    box(M.slate, s * hw, f.top, f.cz, .1, .12, hd * 2);
  }
}

function officeTerrace(M, f, row) {
  box(M.slate, 0, 4.545, f.cz, f.bw + .4, .13, f.bd + .4);
  // Original 10 cm parapet, with the dark terrace floor clearly visible inside it.
  for (const s of [-1, 1]) {
    box(M.wall, s * (row.w / 2 - .05), 4.62, f.cz, .1, .28, f.bd + .4);
    box(M.wall, 0, 4.62, f.cz + s * (f.bd / 2 + .2), row.w - .1, .28, .1);
  }
  const x = f.bw * .3, z = f.cz - f.bd * .2;
  box(M.trim, x, 4.95, z, .9, .5, .585);
  for (let i = 0; i < 4; i++) box(M.slate, x, 4.8 + i * .105, z + .301, .72, .035, .02);
  box(M.metal, x, 4.72, z, .78, .04, .48);
}

export async function makeOffice(row) {
  const B = row.short.includes('-b-'), f = officeForm(row, B), { materials, M } = palette(B);
  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (f.top + .18) / 2, f.cz, f.bw, f.top - .18, f.bd);
  box(M.brick, 0, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.5 });
  if (B) officeTerrace(M, f, row); else officeHip(M, f, row);
  const fh = (f.top - .18) / f.floors;
  for (let floor = 0; floor < f.floors; floor++) {
    const y = .18 + floor * fh + .965;
    for (const s of [-1, 1]) {
      window(M, s * f.bw * .28, y, f.front, .77, fh * .5 + .13, 0, floor + (s + 1) / 2);
      for (const z of [f.cz - f.bd * .27, f.cz + f.bd * .27]) {
        window(M, s * f.bw / 2, .18 + floor * fh + .965, z, .73, .83, s * 90, floor);
      }
    }
  }
  for (const s of [-1, 1]) window(M, s * f.bw * .25, 1.22, f.back, .73, .78, 180, s === 1 ? 0 : 1);
  // Keep the solid olive canopy's original width, 1 m projection and 13 cm slab.
  // Its raised cream lip sits 3 mm in front of the solid nose, entirely inside that 1 m extent.
  const cw = f.bw * .6;
  box(M.canopy, 0, 2.165, f.front + .4985, cw, .13, .997);
  for (let i = 0; i < Math.floor(cw / .3); i++) {
    box(M.trim, -cw / 2 + .15 + i * .3, 2.16, f.front + .997, .045, .075, .006);
  }
  sign(M, 0, 2.225, f.front + .1, 1.8, .75, B ? 1 : 0);
  entry(M, row, f.front, { number: B ? 1 : 0 });
  rearDoor(M, 0, f.back);
  ac(M, f.left, 1.96, f.cz + .12, -90, .17);
  for (const x of [f.left + .14, f.right - .14]) drain(M, x, f.back, f.top - .04);
  box(M.slate, 0, f.top - .04, f.back - .15, f.bw + .12, .06, .085);
  if (!B) {
    box(M.steel, .76, 3.335, f.cz - .95, .42, .18, .32);
    box(M.slate, .76, 3.44, f.cz - .95, .47, .03, .37);
  }
  bench(M, f.bw * .28, f.front + .52, 1.05);
  for (const s of [-1, 1]) windowAwning(M, s * f.bw * .28, 1.78, f.front, B);
  plant(M, f.left + .3, f.front + .52, .93);
  plant(M, f.right - .25, f.front + .6, .72);
  bins(M, f.right - .82, f.back - .12, 180);
  box(M.wood, -.7, 1.29, f.front + .035, .3, .37, .07);
  atlas(M.labels, -.7, 1.29, f.front + .075, .26, .3, '+z', [0, 138, 128, 60]);
  exactBounds(row);
  // First comparison: the default .55 bake darkened the nested cream walls and hip slopes.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

function storageForm(row, B) {
  const cx = B ? -.7 : 0, cz = B ? -.03625 : -.046;
  const bw = row.w - (B ? 1.7 : .3), bd = row.d - (B ? .3725 : .482);
  return { cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    back: cz - bd / 2 - .015, front: cz + bd / 2, top: B ? 3.83 : 3.33 };
}

function gableStorage(M, f, row) {
  const hw = row.w / 2, hd = (f.bd + .3) / 2, ridge = 4.13;
  const z0 = f.cz - hd, z1 = f.cz + hd;
  face(M.slate, [[-hw, f.top, z1], [hw, f.top, z1], [hw, ridge, f.cz], [-hw, ridge, f.cz]]);
  face(M.slate, [[hw, f.top, z0], [-hw, f.top, z0], [-hw, ridge, f.cz], [hw, ridge, f.cz]]);
  // Fine standing seams follow the same two slopes, separated from them by 4 mm.
  for (let x = -hw + .47; x < hw - .2; x += .86) {
    face(M.seam, [[x - .008, f.top + .004, z1], [x + .008, f.top + .004, z1],
      [x + .008, ridge + .004, f.cz], [x - .008, ridge + .004, f.cz]]);
    face(M.seam, [[x + .008, f.top + .004, z0], [x - .008, f.top + .004, z0],
      [x - .008, ridge + .004, f.cz], [x + .008, ridge + .004, f.cz]]);
  }
  for (const s of [-1, 1]) {
    const x = s * hw;
    const v = [[x, f.top - .1, z0], [x, f.top - .1, z1], [x, f.top, z1], [x, ridge, f.cz], [x, f.top, z0]];
    face(M.slate, s < 0 ? v : v.toReversed());
    box(M.slate, 0, f.top - .05, f.cz + s * hd, row.w, .12, .09);
  }
  cylinder(M.slate, 0, ridge, f.cz, row.h - ridge, row.w, { axis: 'x', seg: 12, res: 12 });
}

function barrelStorage(M, f) {
  const hw = (f.bw + .3) / 2, z0 = f.back - .135, z1 = f.front + .15;
  // The exact original half ellipse: 16 segments, 0.90 m rise; its axis runs front to back.
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI, b = (i + 1) / 16 * Math.PI;
    const x0 = f.cx + hw * Math.cos(a), x1 = f.cx + hw * Math.cos(b);
    const y0 = f.top + .9 * Math.sin(a), y1 = f.top + .9 * Math.sin(b);
    face(M.slate, [[x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]]);
    if (i < 8) {
      const nx = f.cx - hw * Math.cos(a), ny = y0;
      const mx = f.cx - hw * Math.cos(b), my = y1;
      for (const z of [z0, z1]) {
        const v = [[nx, ny, z], [x0, y0, z], [x1, y1, z], [mx, my, z]];
        face(M.trim, z === z1 ? v : v.toReversed());
      }
    }
  }
  for (const i of [2, 4, 6, 10, 12, 14]) {
    const a = i / 16 * Math.PI - .002, b = i / 16 * Math.PI + .002;
    const x0 = f.cx + hw * Math.cos(a), x1 = f.cx + hw * Math.cos(b);
    const y0 = f.top + .9 * Math.sin(a) + .004, y1 = f.top + .9 * Math.sin(b) + .004;
    face(M.seam, [[x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]]);
  }
}

function annex(M, f, row) {
  const x = row.entrance.x, w = 1.4, d = f.bd * .75, z = f.cz;
  const front = z + d / 2, back = z - d / 2;
  box(M.stone, x, .1, z, w + .15, .16, d + .15);
  box(M.wall, x, 1.28, z, w, 2.2, d);
  box(M.brick, x, .285, z, w + .012, .21, d + .012, { uv: 1.5 });
  box(M.slate, x, 2.445, z, w + .4, .13, d + .4);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .9, 2.52, z, .1, .28, d + .4);
    box(M.wall, x, 2.52, z + s * (d / 2 + .2), w + .4, .28, .1);
  }
  for (const zz of [z - d * .27, z + d * .27]) window(M, x + w / 2, 1.145, zz, .73, .83, 90, zz < 0 ? 1 : 0);
  for (const dx of [-.35, .35]) window(M, x + dx, 1.22, back, .396, .78, 180, 1);
  entry(M, row, front, { width: .42, number: 3, lightSide: -1 });
  ac(M, x + w / 2, 1.9, z, 90, .17);
  // A low roof vent keeps the original side office's flat silhouette.
  box(M.steel, x, 2.64, z - .6, .52, .26, .5);
  box(M.slate, x, 2.79, z - .6, .57, .04, .55);
  drain(M, x + .5, back, 2.36);
  bench(M, x + .52, front + .57, .55);
  plant(M, x + .58, front + .19, .63);
}

function storageEquipment(M, f, B) {
  const y = .18, back = f.back + .1;
  // Preserve all three original parking lines and their position in the open shed.
  for (let i = 0; i < 3; i++) {
    const x = f.cx + (i - 1) * f.bw / 3;
    box(M.gold, x, .2, f.cz, .06, .02, f.bd - .35);
    box(M.stone, x, .28, back + .1, .16, .2, .2);
    atlas(M.labels, x, f.top - .56, f.front + .111, .28, .145, '+z', [i * 64, 200, 64, 32]);
    // Simple attached linear ceiling lights and visible cross beams above the bays.
    const lightZ = f.cz + f.bd * .22;
    box(M.metal, x, f.top - .14, lightZ, .8, .06, .16);
    box(M.lamp, x, f.top - .177, lightZ, .7, .014, .1);
  }
  for (const z of [f.cz - f.bd * .22, f.cz + f.bd * .22]) {
    box(M.trim, f.cx, f.top - .09, z, f.bw - .3, .14, .12);
  }
  // A service corner leaves the original open bays and their vehicle approach unobstructed.
  const sx = f.left + .75, sz = back + .35;
  for (const dx of [-.38, .38]) box(M.metal, sx + dx, y + .44, sz, .045, .88, .4);
  box(M.wood, sx, y + .9, sz, .95, .06, .48);
  box(M.blue, sx - .2, y + 1.07, sz, .27, .28, .24);
  box(M.gold, sx + .23, y + 1.005, sz, .24, .14, .19);
  box(M.trim, sx + .23, y + 1.095, sz, .14, .04, .07);
  box(M.wood, sx, y + 1.53, f.back + .087, .98, .68, .035);
  for (let i = 0; i < 4; i++) {
    box(M.steel, sx - .3 + i * .19, y + 1.52 + i % 2 * .04, f.back + .113, .025, .32, .012);
    box(M.steel, sx - .3 + i * .19, y + 1.7 + i % 2 * .04, f.back + .114, .09, .04, .014);
  }
  const rx = f.right - .72;
  for (const s of [-1, 1]) box(M.metal, rx + s * .43, y + .78, sz, .045, 1.56, .43);
  for (const yy of [.4, .93, 1.48]) box(M.wood, rx, y + yy, sz, .9, .045, .46);
  for (let i = 0; i < 3; i++) {
    const xx = rx - .26 + i * .26;
    box(i % 2 ? M.sage : M.blue, xx, y + .58, sz, .21, .31, .29);
    box(M.trim, xx, y + .58, sz + .151, .12, .075, .012);
  }
  cylinder(M.metal, rx - .2, y + 1.12, sz, .15, .14, { axis: 'z', seg: 10, res: 8 });
  cylinder(M.pipe, rx - .2, y + 1.12, sz + .079, .1, .014, { axis: 'z', seg: 10, res: 8 });
  box(M.red, rx + .23, y + 1.13, sz, .25, .34, .26);
  box(M.gold, rx + .23, y + 1.34, sz, .11, .08, .04);
  atlas(M.labels, f.cx + .7, 1.85, f.back + .084, .62, .34, '+z', [128, 138, 128, 60]);
  // A wall-mounted extinguisher with hose and retaining strap, rather than loose decoration.
  box(M.metal, f.right - .3, .6, f.back + .09, .15, .5, .03);
  cylinder(M.red, f.right - .3, .62, f.back + .18, .075, .43, { seg: 8, res: 8 });
  box(M.dark, f.right - .3, .875, f.back + .18, .14, .05, .045);
  box(M.dark, f.right - .21, .7, f.back + .2, .02, .3, .02);
  bins(M, f.right - .82, f.front - .45, 0, .18);
  if (!B) bench(M, f.left + 1.55, f.front - .36, .85, .18);
  // The ladder stands on the floor, with its hooks fixed to the inside of the left wall.
  local(f.left + .162, .18, f.front - 1.25, 90, () => {
    for (const s of [-1, 1]) {
      box(M.blue, s * .22, .725, .11, .045, 1.45, .045);
      box(M.metal, s * .22, 1.34, .06, .055, .045, .12);
    }
    for (let i = 0; i < 6; i++) box(M.steel, 0, .16 + i * .23, .11, .48, .035, .035);
  });
  for (let i = 1; i < 4; i++) {
    const x = f.left + i * f.bw / 3;
    box(M.gold, x, .43, f.front + .004, .14, .48, .012);
    for (const yy of [.31, .48]) box(M.metal, x, yy, f.front + .014, .14, .035, .008);
  }
  const coneX = f.right - .47, coneZ = f.front - 1.02;
  box(M.dark, coneX, .2, coneZ, .27, .04, .27);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, b = (i + 1) / 8 * Math.PI * 2;
    face(M.pot, [[coneX + .105 * Math.cos(a), .22, coneZ + .105 * Math.sin(a)],
      [coneX + .024 * Math.cos(a), .6, coneZ + .024 * Math.sin(a)],
      [coneX + .024 * Math.cos(b), .6, coneZ + .024 * Math.sin(b)],
      [coneX + .105 * Math.cos(b), .22, coneZ + .105 * Math.sin(b)]]);
  }
  cylinder(M.white, coneX, .43, coneZ, .061, .065, { seg: 8, res: 8 });
}

export async function makeStorage(row) {
  const B = row.short.includes('-b-'), f = storageForm(row, B), { materials, M } = palette(B);
  box(M.stone, f.cx, .09, f.cz, f.bw, .18, f.bd);
  // Three real walls only. There is deliberately no facade across the open front.
  box(M.wall, f.cx, (.18 + f.top) / 2, f.back + .075, f.bw, f.top - .18, .15);
  box(M.inside, f.cx, (.18 + f.top) / 2, f.back + .152, f.bw - .3, f.top - .18, .004);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 - .08), (.18 + f.top) / 2, f.cz, .16, f.top - .18, f.bd);
    box(M.inside, f.cx + s * (f.bw / 2 - .162), (.18 + f.top) / 2, f.cz, .004, f.top - .18, f.bd - .2);
  }
  for (let i = 0; i <= 3; i++) box(M.trim, f.left + i * f.bw / 3, (.18 + f.top) / 2, f.front - .07, .14, f.top - .18, .14);
  box(M.wall, f.cx, f.top - .105, f.front - .05, f.bw, .45, .15);
  for (let i = 0; i < 3; i++) {
    const x = f.cx + (i - 1) * f.bw / 3;
    for (let j = 0; j < 3; j++) box(M.slate, x, f.top - .155 - j * .12, f.front + .03, f.bw / 3 - .25, .07, .07);
  }
  if (B) {
    barrelStorage(M, f);
    annex(M, f, row);
  } else {
    gableStorage(M, f, row);
    const front = f.front + .05;
    box(M.wall, row.entrance.x, 1.53, front, 1.06, 2.7, .18);
    entry(M, row, front + .09, { width: .65, height: 1.6, number: 2, lightSide: 1 });
    plant(M, f.right - .26, f.front - .26, .84, .18);
    ac(M, f.right, 2.15, f.cz - .65, 90, .11);
  }
  const sy = f.top + .025, sz = f.front + .13;
  sign(M, f.cx, sy, sz, 1.7, .75, B ? 3 : 2);
  if (B) {
    // Retain the original raised parking emblem, which also fixes the forward extent of the model.
    const z = row.d / 2 - .0075, x = f.cx - .64;
    box(M.trim, x, sy, z, .045, .31, .015);
    box(M.trim, x + .065, sy + .13, z, .13, .045, .015);
    box(M.trim, x + .065, sy + .005, z, .13, .045, .015);
    box(M.trim, x + .13, sy + .068, z, .04, .17, .015);
  }
  storageEquipment(M, f, B);
  rearDoor(M, f.cx + .3, f.back, .67, B ? .13 : .18);
  for (const x of [f.left + .17, f.right - .17]) drain(M, x, f.back, f.top - .06);
  box(M.slate, f.cx, f.top - .04, f.back - .095, f.bw + .15, .07, .075);
  exactBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

function exactBounds(row) {
  const ps = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of ps) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  for (let k = 0; k < 3; k++) {
    const lo = k === 1 ? 0 : -[row.w, row.h, row.d][k] / 2;
    const hi = k === 1 ? row.h : -lo;
    if (Math.abs(min[k] - lo) > 1e-6 || Math.abs(max[k] - hi) > 1e-6) {
      throw Error(`${row.short} exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${lo} .. ${hi}`);
    }
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points exceeds 10000`);
}
