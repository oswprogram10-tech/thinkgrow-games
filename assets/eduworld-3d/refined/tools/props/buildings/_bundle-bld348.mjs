import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld348-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Measured from every original. As in reviewed bld202, derive the plan from
// each row, retaining the unequal front/back margin instead of scaling a box.
function form(row, B) {
  const bw = row.w - .5, bd = row.d - 1.25, cz = -.375;
  return { B, bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, top: B ? 4.48 : 2.98,
    floorH: (B ? 4.3 : 2.8) / (B ? 3 : 2),
    wx: [-.28 * bw, .28 * bw], sideZ: [cz - .27 * bd, cz + .27 * bd], canopyW: .6 * bw };
}

function face(material, points) {
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: points.flat(), normals: points.flatMap(() => n.map(c => c / l)),
    uvs: points.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const q = [n[0] / rx, n[1] / ry, n[2] / rz], l = Math.hypot(...q);
      normals.push(...q.map(v => v / l)); uvs.push(j / seg, r / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function roof(M, f, row) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2;
  if (f.B) {
    box(M.slate, 0, 4.545, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.wall, s * hw, 4.62, f.cz, .1, .28, f.bd + .4);
      box(M.wall, 0, 4.62, f.cz + s * hd, f.bw + .4, .28, .1);
    }
    // Original low equipment: 0.9 x 0.585 x 0.5, top exactly at 5.2.
    const x = .3 * f.bw, z = f.cz - .2 * f.bd;
    for (const s of [-1, 1]) box(M.metal, x + s * .30, 4.655, z, .06, .09, .39);
    box(M.trim, x, 4.95, z, .9, .5, .585);
    for (let i = 0; i < 4; i++) box(M.slate, x, 4.8 + i * (.32 / 3), z + .301, .72, .04, .03);
    box(M.pipe, x + .475, 4.83, z, .05, .045, .06);
    box(M.pipe, x + .495, 4.72, z, .035, .22, .035);
    const vx = -.28 * f.bw, vz = f.cz - .32;
    cylinder(M.steel, vx, 4.755, vz, .085, .29, { seg: 8, res: 8 });
    cylinder(M.slate, vx, 4.915, vz, .14, .04, { seg: 8, res: 8 });
  } else {
    const fl = [-hw, f.top, f.cz + hd], fr = [hw, f.top, f.cz + hd];
    const bl = [-hw, f.top, f.cz - hd], br = [hw, f.top, f.cz - hd];
    const rl = [-hw / 2, row.h, f.cz], rr = [hw / 2, row.h, f.cz];
    face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
    face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
    for (const s of [-1, 1]) {
      box(M.slate, 0, f.top, f.cz + s * hd, hw * 2, .12, .1);
      box(M.slate, s * hw, f.top, f.cz, .1, .12, hd * 2);
    }
    const vz = f.cz - .8, vy = f.top + .7 * (1 - .8 / hd), vx = .25 * f.bw;
    cylinder(M.steel, vx, vy + .07, vz, .075, .24, { seg: 8, res: 8 });
    cylinder(M.slate, vx, vy + .205, vz, .125, .04, { seg: 8, res: 8 });
  }
}

function pane(M, x, y, z, w, h, angle, scene, alternate) {
  local(x, y, z, angle, () => {
    // Original clean, opaque jade glass. Rails remain 65 mm and bars 35 mm.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .119, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .119, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    // Small room silhouettes sit inside the frame, over the flat opaque backing.
    for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .095), .01, .100, .055, h - .16, '+z');
    if (scene === 'screen') {
      box(M.wood, 0, -.22, .104, w - .22, .025, .025);
      box(M.metal, alternate ? -.08 : .08, -.08, .104, .27, .19, .012);
      decal(M.sky, alternate ? -.08 : .08, -.07, .114, .22, .13, '+z');
      box(M.metal, alternate ? -.08 : .08, -.19, .105, .035, .055, .018);
      decal(M.accent, -.19, -.15, .113, .055, .12, '+z');
    } else if (scene === 'files') {
      box(M.wood, 0, -.22, .105, w - .22, .025, .025);
      for (let i = 0; i < 3; i++) decal(i % 2 ? M.butter : M.accent, -.14 + i * .09, -.12 + i % 2 * .015, .112, .065, .17, '+z');
    } else {
      decal(M.pot, alternate ? -.15 : .15, -h / 2 + .14, .102, .13, .13, '+z');
      foliage(alternate ? M.leafLight : M.leaf, alternate ? -.15 : .15, -h / 2 + .26, .107, .10, .11, .007);
    }
  });
}

function canopyAndSign(M, f, kind) {
  box(M.canopy, 0, 2.165, f.front + .5, f.canopyW, .13, 1);
  // A shallow striped valance touches the original solid olive canopy.
  box(M.canopy, 0, 2.065, f.front + .986, f.canopyW, .07, .024);
  const stripes = Math.floor(f.canopyW / .31);
  for (let i = 0; i < stripes; i++) decal(M.trim, -f.canopyW / 2 + (i + .5) * f.canopyW / stripes,
    2.066, f.front + 1, .065, .058, '+z');
  for (const s of [-1, 1]) {
    const x = s * (f.canopyW / 2 - .18);
    box(M.metal, x, 1.985, f.front + .035, .04, .24, .07);
    const p = box(M.metal, x, 2.02, f.front + .14, .035, .035, .32);
    transform(p, { rotX: -32, about: [x, 2.02, f.front + .14] });
  }
  roundedBox(M.door, 0, 2.225, f.front + .1, 1.8, .75, .09, .018, soft);
  label(M.sign, [0, (kind * 2 + Number(f.B)) * 64, 512, 64], 0, 2.416, f.front + .152, 1.72, .328, '+z', 512, 256);
}

function entry(M, f, row, kind) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(row.entrance.z - f.front - .14) > 1e-6) throw Error('Unexpected T02 entrance');
  const { x, z } = row.entrance;
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .4075, .94, f.front + .06, .065, 1.52, .12);
    box(M.brass, x + s * .216, .88, z + .009, .018, 1.2, .018);
  }
  box(M.trim, x, 1.6675, f.front + .06, .88, .065, .12);
  box(M.brass, x, .88, z + .009, .018, 1.2, .018);
  box(M.brass, x + .24, .91, z + .041, .025, .20, .025);
  for (const y of [.83, .99]) box(M.brass, x + .24, y, z + .024, .025, .022, .048);
  label(M.labels, [kind * 128, 32, 128, 32], x - .04, 1.34, z + .021, .49, .12);
  box(M.stone, x, .04, z + .04, .9, .08, .28);
  box(M.trim, x, .10, z + .16, .9, .08, .28);
  box(M.metal, x, .145, z + .13, .60, .01, .17);
  box(M.metal, x + .60, 1.70, f.front + .06, .15, .22, .12);
  box(M.lamp, x + .60, 1.70, f.front + .129, .10, .15, .018);
  box(M.metal, x + .60, 1.83, f.front + .08, .20, .035, .17);
  box(M.door, x - .60, 1.70, f.front + .027, .32, .15, .054);
  label(M.labels, [(kind * 2 + Number(f.B)) * 64, 0, 64, 32], x - .60, 1.70, f.front + .06, .28, .12);
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, .20, z, .055, .4, .30);
    box(M.metal, x + s * width * .35, .55, z - .12, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .11 + i * .105, width, .05, .085);
  for (const y of [.59, .72]) box(M.wood, x, y, z - .12, width, .085, .035);
}

function plant(M, x, z, s) {
  cylinder(M.pot, x, .12 * s, z, .13 * s, .24 * s, { seg: 8, res: 8 });
  cylinder(M.trim, x, .24 * s, z, .14 * s, .04 * s, { seg: 8, res: 8 });
  box(M.wood, x, .36 * s, z, .022, .24 * s, .022);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .065 * s, (.38 + i * .07) * s,
      z + Math.sin(a) * .06 * s, .13 * s, .13 * s, .10 * s);
  }
}

function street(M, f, kind) {
  bench(M, f.wx[0], f.front + .49, f.B ? 1.18 : 1.02);
  plant(M, f.left + .26, f.front + .51, f.B ? 1.05 : .90);
  plant(M, f.right - .25, f.front + .61, .80);
  const x = f.wx[1], z = f.front + .41;
  if (kind === 0) {
    // Dispatch information and a low driver's document/drop-box cabinet.
    box(M.door, x, 1.83, f.front + .035, .80, .35, .07);
    label(M.labels, [0, 64, 128, 80], x, 1.83, f.front + .077, .73, .28);
    for (const s of [-1, 1]) box(M.metal, x + s * .20, .055, z, .045, .11, .25);
    roundedBox(M.accent, x, .425, z, .56, .74, .32, .02, soft);
    box(M.trim, x, .81, z, .60, .03, .35);
    box(M.metal, x, .61, z + .17, .37, .045, .02);
    label(M.labels, [0, 148, 128, 44], x, .39, z + .17, .46, .15);
    if (f.B) {
      // A driver's radio and its antenna sit on B's document cabinet.
      roundedBox(M.door, x - .07, .925, z, .31, .20, .20, .015, soft);
      box(M.metal, x - .07, .82, z, .20, .02, .14);
      for (let i = 0; i < 4; i++) box(M.steel, x - .15 + i * .045, .935, z + .107, .012, .09, .012);
      box(M.brass, x + .035, .90, z + .112, .026, .026, .02);
      box(M.metal, x - .16, 1.08, z - .04, .018, .13, .018);
    }
  } else {
    // Wall-fixed charging control panel, with its own mounting feet and cable.
    box(M.door, x, 1.83, f.front + .035, .84, .35, .07);
    label(M.labels, [128, 64, 128, 80], x, 1.83, f.front + .077, .77, .28);
    for (const s of [-1, 1]) box(M.metal, x + s * .16, .10, z, .055, .20, .24);
    roundedBox(M.accent, x, .68, z, .48, .96, .30, .022, soft);
    box(M.metal, x, .91, z + .159, .34, .22, .018);
    decal(M.sky, x, .93, z + .173, .27, .14, '+z');
    for (let i = 0; i < 3; i++) box(i ? M.lamp : M.leafLight, x - .10 + i * .10, .74, z + .169, .038, .038, .012);
    label(M.labels, [128, 224, 128, 32], x, .49, z + .159, .39, .10);
    box(M.metal, x + .27, .51, z, .06, .08, .08);
    box(M.pipe, x + .29, .35, z, .035, .30, .035);
    box(M.pipe, x + .13, .19, z, .35, .035, .035);
  }
}

function finishing(M, f, kind) {
  // A readable service-room plate occupies the blank band between side windows.
  local(f.right, 1.84, f.cz, 90, () => {
    roundedBox(M.door, 0, 0, .03, .76, .30, .06, .015, soft);
    label(M.labels, [kind * 128, 148, 128, 44], 0, 0, .068, .69, .235);
  });
  if (!f.B) return;
  for (let j = 0; j < f.wx.length; j++) {
    const x = f.wx[j], y = 3.455, z = f.front + .19, width = .65;
    // Brackets meet the wall, the box, and its full soil tray.
    for (const s of [-1, 1]) {
      box(M.metal, x + s * .22, 3.365, f.front + .135, .035, .035, .27);
      box(M.metal, x + s * .22, 3.415, f.front + .02, .035, .15, .04);
    }
    box(j ? M.pot : M.door, x, y, z, width, .15, .22);
    decal(M.soil, x, 3.535, z, width - .04, .18, 'up');
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * .19;
      box(M.leaf, xx, 3.62, z, .016, .18, .016);
      foliage(i % 2 ? M.leafLight : M.leaf, xx, 3.61, z, .09, .055, .075);
      foliage(kind ? M.blush : M.butter, xx, 3.71 + (i === 0 ? .025 : 0), z, .045, .045, .045);
    }
  }
}

function utilities(M, f) {
  const x = .03 * f.bw, y = f.B ? 2.81 : 2.15, z = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .25, y - .24, z - .08, .035, .04, .16);
    box(M.metal, x + s * .25, y - .16, z - .02, .035, .20, .04);
  }
  roundedBox(M.trim, x, y, z - .08, .74, .44, .16, .022, soft);
  cylinder(M.metal, x - .14, y, z - .168, .145, .016, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .14, y, z - .181, .047, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .14, y + i * .047, z - .183, .245, .012, .01);
  for (let i = 0; i < 4; i++) box(M.pipe, x + .22, y - .11 + i * .066, z - .168, .14, .016, .014);
  box(M.pipe, x + .42, y - .24, z - .027, .04, .49, .054);
  box(M.pipe, 0, f.top - .035, z - .145, f.bw, .07, .09);
  for (const xx of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, xx, (f.top + .14) / 2, z - .075, .032, f.top - .14, { seg: 8, res: 8 });
    box(M.pipe, xx, f.top - .035, z - .14, .064, .064, .22);
    for (const yy of [.42, 1.65, f.top - .18]) box(M.metal, xx, yy, z - .038, .084, .035, .076);
    box(M.pipe, xx, .14, z - .10, .064, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .46 - i * .36, bz = z - .12;
    box(i ? M.door : M.accent, bx, .23, bz, .28, .46, .18);
    box(M.metal, bx, .475, bz, .30, .03, .20);
    label(M.labels, [i * 128, 192, 128, 32], bx, .30, bz - .106, .21, .09, '-z');
  }
  local(0, 0, z, 180, () => {
    box(M.door, 0, .85, .055, .60, 1.34, .11);
    for (const s of [-1, 1]) box(M.trim, s * .33, .88, .045, .06, 1.46, .09);
    box(M.trim, 0, 1.58, .045, .72, .06, .09);
    box(M.brass, .20, .91, .136, .025, .15, .035);
    for (const y of [.85, .97]) box(M.brass, .20, y, .127, .025, .02, .034);
    box(M.trim, 0, .09, .125, .79, .18, .25);
    label(M.labels, [0, 224, 128, 32], 0, 1.37, .119, .48, .14);
  });
}

function exactBounds(row) {
  const b = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...b.map(p => p.min[k]))), max = [0, 1, 2].map(k => Math.max(...b.map(p => p.max[k])));
  const target = [row.w, row.h, row.d];
  if (target.some((v, k) => Math.abs(max[k] - min[k] - v) > 1e-6) || Math.abs(min[1]) > 1e-6
    || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error('Bundle 348 exact bounds failed: ' + JSON.stringify({ min, max, target }));
  const count = allParts().reduce((s, p) => s + p.positions.length / 3, 0);
  if (count > 10000) throw Error('Bundle 348 point budget exceeded: ' + count);
}

export default async function make(row) {
  const kind = row.short.includes('-09-') ? 1 : 0, B = row.h > 4, f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('skirt', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.34670, .62396, .55834, 1]);
  add('canopy', [.28315, .36625, .18116, 1]);
  add('door', kind ? (B ? [.22, .105, .085, 1] : [.10, .25, .22, 1]) : (B ? [.085, .15, .26, 1] : [.13843, .26225, .22697, 1]));
  add('accent', rgba(kind ? (B ? P.clay : P.teal) : (B ? P.clay : P.butter), .75));
  add('curtain', rgba(B ? P.lilac : (kind ? P.sky : P.peach), .87));
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .40)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .46));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('pot', rgba(P.clay, .75)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  add('soil', rgba(WOODS.walnut.base, .30)); add('butter', rgba(P.butter)); add('blush', rgba(P.blush, .88)); add('sky', rgba(P.sky, .78));
  add('lamp', rgba(P.butter)); add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  // Let shade fall off near the eaves/plinth instead of stretching the dark
  // corner samples over the whole wall. The material itself stays flat.
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: .8 });
  box(M.skirt, 0, .26, f.cz, f.bw + .012, .16, f.bd + .012, { uv: 1.4 });
  roof(M, f, row);
  for (let floor = 0; floor < (B ? 3 : 2); floor++) {
    const fy = .18 + f.floorH * floor;
    f.wx.forEach((x, i) => pane(M, x, fy + .55 + (.5 * f.floorH + .13) / 2, f.front,
      .77, .5 * f.floorH + .13, 0, floor === 0 ? 'screen' : (B && floor === 1 ? 'files' : 'plant'), Boolean(i)));
    for (const angle of [-90, 90]) for (let i = 0; i < f.sideZ.length; i++) {
      pane(M, angle > 0 ? f.right : f.left, fy + .965, f.sideZ[i], .73, .83,
        angle, floor === 0 && i ? 'files' : 'plant', Boolean((floor + i) % 2));
    }
  }
  for (const x of [-.25 * f.bw, .25 * f.bw]) pane(M, x, 1.22, f.back, .73, .78, 180, 'plant', x > 0);
  canopyAndSign(M, f, kind); entry(M, f, row, kind); street(M, f, kind); utilities(M, f);
  finishing(M, f, kind);
  exactBounds(row);
  // Comparison pass one: nested facade parts were too dark at the default .55.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
