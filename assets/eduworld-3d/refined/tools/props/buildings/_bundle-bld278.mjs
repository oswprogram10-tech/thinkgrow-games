import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld278-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// bld202's reviewed plan rule, measured against all four C21 original meshes.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.3225;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.145);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd],
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices, repeat = 1.6) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((n, i) => n - vertices[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / length)),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[2] + p[1]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p); return p;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...nn);
      normals.push(...nn.map(v => v / len)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, f, H) {
  const x = f.cx, z = f.cz, hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, H - .016, z, hw, .032, .065);
  // Vent penetrates the back slope; its cap remains below the original ridge.
  const vz = z - .8, vy = e + (H - e) * (1 - .8 / hd);
  cylinder(M.steel, x + f.bw * .24, vy + .08, vz, .075, .25, { seg: 8, res: 8 });
  cylinder(M.slate, x + f.bw * .24, vy + .222, vz, .13, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Retain the original 10 cm cream parapet around the dark slate terrace.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.roof, M.slate, x, 4.95, z, w + .4, d + .4, .7,
    { ridge: 'x', slab: .11, uv: 1.6, res: 0 });
  for (const s of [-1, 1]) box(M.slate, x, 4.895, z + s * (d / 2 + .2), w + .4, .11, .09);
  cylinder(M.slate, x, 5.65, z, H - 5.65, w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.615, z + d / 2 + .015, .48, .43, .03);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.49 + i * .075, z + d / 2 + .038, .39, .023, .016);
  const tx = f.cx + f.bw * .27, tz = f.cz - .48;
  for (const dx of [-.16, .16]) box(M.dark, tx + dx, 4.3, tz, .055, .08, .39);
  cylinder(M.steel, tx, 4.61, tz, .24, .54, { seg: 10, res: 8 });
  for (const yy of [4.38, 4.84]) cylinder(M.pipe, tx, yy, tz, .252, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.91, tz, .26, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .27, 4.45, tz, .08, .04, .04);
  box(M.pipe, tx + .3, 4.36, tz, .04, .2, .04);
}

function window(M, x, y, z, w, h, angle = 0, scene = -1) {
  local(x, y, z, angle, () => {
    // Flat opaque original jade glass, 65 mm border, 35 mm glazing bars.
    box(M.glass, 0, 0, .092, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .0325, .065, h, .1);
      box(M.trim, 0, s * (h / 2 - .0325), .0325, w - .13, .065, .1);
    }
    if (scene >= 0) {
      atlas(M.rooms, [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128],
        0, 0, .116, w - .13, h - .13);
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .02, .117, .06, h - .17, .01);
      box(M.pot, w * .23, -h / 2 + .13, .118, .12, .12, .012);
      foliage(M.leaf, w * .23, -h / 2 + .24, .118, .08, .095, .009);
    }
    box(M.trim, 0, 0, .143, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .143, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .095, w + .09, .07, .21);
  });
}

function canopy(M, f, architecture) {
  const B = f.B, y = B ? 2.215 : 2.015, depth = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + depth / 2;
  box(M.canopy, f.cx, y, z, w, .13, depth);
  const edge = z + depth / 2;
  // A keeps the full solid green slab. Its narrow valance reaches the original front bound.
  const clothFront = edge + (B ? 0 : .015);
  box(M.canopy, f.cx, y - .1, clothFront - .018, w, .07, .036);
  const count = Math.floor(w / .4);
  for (let i = 0; i < count; i += 2) {
    box(M.trim, f.cx - w / 2 + (i + .5) * w / count, y - .1, clothFront - .004, w / count * .5, .062, .008);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    // The two full-depth slabs meet without overlapping coplanar top faces.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  const bottom = y + .065, top = sy - .26;
  for (const s of [-1, 1]) {
    box(M.post, f.cx + s * .55, (bottom + top) / 2, sz - .015, .04, top - bottom, .04);
    box(M.post, f.cx + s * .55, sy - .265, (f.front + sz) / 2, .04, .04, sz - f.front + .04);
  }
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  atlas(M.sign, [architecture ? 256 : 0, B ? 128 : 0, 256, 128], f.cx, sy, sz + .05, 1.57, .66, '+z', 512, 256);
}

function entrance(M, f, row, architecture) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C21 entrance must face +z');
  const bottom = .18, top = f.B ? 2.07 : 1.9, height = top - bottom, depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, bottom + height / 2, z - .01, .07, height, .08);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .92, .07, depth + .06);
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .78, height - .09, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, bottom + height * .66, z + .009, .23, height * .34, .018);
    box(M.brass, x + s * .285, bottom + height / 2, z + .02, .016, height - .28, .016);
  }
  box(M.brass, x + .285, .98, z + .049, .03, .23, .027);
  for (const y of [.88, 1.08]) box(M.brass, x + .285, y, z + .03, .03, .018, .05);
  box(M.stone, x, .04, z - .01, 1.01, .08, .42);
  box(M.trim, x, .115, z - .06, .93, .07, .29);
  box(M.dark, x, .155, z - .015, .66, .012, .17);
  box(M.trim, x, .171, z - .025, .8, .018, .09);
  atlas(M.labels, [0, 65, 256, 35], x - .055, .63, z + .004, .46, .08);
  box(M.dark, x + .59, 1.64, f.front + .061, .15, .2, .122);
  box(M.lamp, x + .59, 1.63, f.front + .13, .105, .12, .018);
  box(M.dark, x + .59, 1.755, f.front + .08, .2, .03, .17);
  box(M.door, x - .6, 1.7, f.front + .018, .31, .12, .036);
  atlas(M.labels, [f.B ? 128 : 0, architecture ? 32 : 0, 128, 32], x - .6, 1.7, f.front + .041, .29, .095);
  // Compact drawing-delivery mailbox, fixed directly below the entrance light.
  box(M.door, x + .59, 1.24, f.front + .045, .235, .275, .09);
  box(M.brass, x + .59, 1.305, f.front + .095, .16, .018, .012);
  box(M.trim, x + .59, 1.2, f.front + .096, .14, .046, .012);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .035, .08, 1.57, .1);
    box(M.trim, 0, 1.71, .035, .82, .08, .1);
    for (const dx of [-.2, 0, .2]) box(M.brass, dx, .905, .144, .016, 1.25, .018);
    box(M.brass, .21, .94, .173, .03, .16, .04);
    box(M.stone, 0, .045, .12, .89, .09, .24);
    box(M.trim, 0, .135, .07, .77, .09, .14);
    atlas(M.labels, [0, 100, 256, 30], 0, 1.92, .007, .62, .13);
    box(M.dark, -.6, 1.65, .06, .17, .23, .12);
    box(M.lamp, -.6, 1.65, .13, .11, .15, .02);
  });
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .235 * size, z, .142 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, .36 * size, z, .025, .27 * size, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .06 * size, (.4 + i * .05) * size,
      z + Math.sin(a) * .06 * size, .13 * size, .14 * size, .11 * size);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * width * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, width, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .1, z - .115, width, .075, .035);
}

function cabinet(M, f, architecture) {
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  // Retain the original brown cabinet and crossed cream drafting rulers.
  for (const s of [-1, 1]) box(M.dark, x + s * .37, .065, z, .07, .13, .32);
  box(M.cabinet, x, .43, z, 1, .66, .45);
  box(M.wood, x, .78, z, 1.025, .04, .47);
  for (const s of [-1, 1]) box(M.wood, x + s * .465, .43, z + .233, .035, .59, .02);
  box(M.wood, x, .43, z + .233, .025, .59, .02);
  atlas(M.labels, [architecture ? 128 : 0, 130, 128, 60], x, .49, z + .249, .77, .32);
  for (const s of [-1, 1]) {
    const p = box(M.trim, x - .23, 1.015, z + .19, .055, .51, .025);
    transform(p, { rotZ: s * 29, about: [x - .23, 1.015, z + .19] });
  }
  if (architecture) {
    box(M.sage, x + .23, .818, z, .43, .036, .33);
    box(M.cream, x + .23, .925, z, .3, .18, .22);
    prism(M.slate, M.cream, x + .23, 1.015, z, .34, .28, .12, { ridge: 'x', slab: .025, res: 0 });
    box(M.sky, x + .23, .92, z + .116, .08, .12, .012);
  } else {
    for (let i = 0; i < 3; i++) {
      box([M.clay, M.mint, M.lilac][i], x + .23 + i * .012, .822 + i * .045, z, .36, .043, .28);
      box(M.trim, x + .23 + i * .012, .823 + i * .045, z + .145, .29, .013, .01);
    }
  }
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.63, y = f.B ? 2.75 : 1.9, x = f.cx + .16 * f.bw, back = f.back;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .28, y - .25, back - .1, .035, .035, .2);
    box(M.dark, x + s * .28, y - .17, back - .02, .035, .18, .04);
  }
  roundedBox(M.trim, x, y, back - .105, .79, .47, .18, .028, soft);
  cylinder(M.dark, x - .15, y, back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .219, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .221, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .28, back - .03, .04, .54, .06);
  box(M.pipe, f.cx, top - .055, back - .045, f.bw, .07, .09);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .12);
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    for (let yy = .4; yy < top; yy += 1.1) box(M.dark, px, yy, back - .04, .085, .035, .08);
    box(M.pipe, px, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .42 - i * .38, bz = back - .13;
    roundedBox(i ? M.sage : M.door, bx, .23, bz, .29, .46, .19, .02, soft);
    box(M.dark, bx, .475, bz, .32, .04, .21);
    atlas(M.labels, [i * 128, 192, 128, 32], bx, .3, bz - .103, .21, .08, '-z');
  }
}

function projectNotice(M, f, architecture) {
  // A shallow framed consultation board is attached to the previously blank side wall.
  const z = f.cz + .16;
  box(M.cabinet, f.left - .025, 1.43, z, .05, .67, .56);
  atlas(M.labels, [architecture ? 128 : 0, 130, 128, 60], f.left - .056, 1.53, z, .5, .27, '-x');
  atlas(M.labels, [0, 226, 256, 28], f.left - .057, 1.27, z, .5, .075, '-x');
  for (const dz of [-.245, .245]) box(M.brass, f.left - .058, 1.43, z + dz, .012, .58, .018);
}

function flowerBoxes(M, f, architecture) {
  for (let side = 0; side < 2; side++) {
    const x = f.wx[side], width = .72, y = 3.055, z = f.front + .19;
    for (const s of [-1, 1]) {
      box(M.dark, x + s * width * .32, y - .07, f.front + .115, .035, .035, .23);
      box(M.dark, x + s * width * .32, y - .005, f.front + .025, .035, .15, .05);
    }
    box(side ? M.pot : M.door, x, y, z, width, .15, .23);
    box(M.dark, x, y + .08, z, width - .045, .012, .18);
    for (let i = -1; i <= 1; i++) {
      foliage(M.leaf, x + i * .21, y + .14, z, .105, .09, .075);
      cylinder((side === 0) === architecture ? M.lilac : M.butter,
        x + i * .21, y + .23, z, .044, .035, { seg: 6, res: 8 });
    }
  }
}

export default async function make(row) {
  const architecture = row.short.includes('-09-'), B = row.h > 4, f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('skirt', [1, 1, 1, 1], { texture: 5 });
  add('slate', [.1221, .1779, .2016, 1]); add('roof', [.1221, .1779, .2016, 1], { texture: 3 });
  add('glass', [.3467, .624, .5583, 1]); add('rooms', [.3467, .624, .5583, 1], { texture: 2 });
  add('door', B ? (architecture ? [.095, .18, .25, 1] : [.115, .175, .27, 1]) : (architecture ? [.12, .25, .205, 1] : [.1384, .2623, .227, 1]));
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.6584, .4397, .147, 1]);
  add('cabinet', [.314, .1356, .063, 1]); add('wood', [1, 1, 1, 1], { texture: 4 });
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('cream', rgba(P.cream)); add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72));
  add('leaf', [P.sage[0] / 255 * .25, P.sage[1] / 255 * .38, P.sage[2] / 255 * .14, 1]);
  add('leafLight', [P.mint[0] / 255 * .3, P.mint[1] / 255 * .5, P.mint[2] / 255 * .25, 1]);
  for (const c of ['sage', 'mint', 'sky', 'lilac', 'clay', 'butter']) add(c, rgba(P[c], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.skirt, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, architecture);
  for (let i = 0; i < 2; i++) {
    const scene = architecture ? (i === 0 ? 1 : 3) : (B ? 2 - i * 2 : i * 2);
    window(M, f.wx[i], 1.155, f.front, f.ww, 1.21, 0, scene);
  }
  for (const z of f.sideZ) window(M, f.right, 1.14, z, .78, .98, 90);
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front, .2 * f.bw + .13, .75);
    flowerBoxes(M, f, architecture);
  }
  entrance(M, f, row, architecture); rearDoor(M, f); utilities(M, f);
  projectNotice(M, f, architecture);
  cabinet(M, f, architecture);
  bench(M, f.wx[1], f.front + .39, Math.min(.99, f.ww * .8));
  plant(M, f.right - .22, f.front + .64, B ? 1.18 : 1.05);
  plant(M, f.left + .16, f.front + .42, B ? .92 : .85);

  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const target = [row.w, row.h, row.d];
  if (Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6 || target.some((n, k) => Math.abs(max[k] - min[k] - n) > 1e-6)) {
    throw Error('C21 exact bounds: ' + JSON.stringify({ min, max, target }));
  }
  // First comparison: the default .55 bake darkened cream walls and nested details.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
