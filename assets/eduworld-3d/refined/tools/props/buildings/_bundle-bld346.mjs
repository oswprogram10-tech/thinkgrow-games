import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld346-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

// The reviewed bld202 form(row, B) approach, measured for these T02 originals.
// Their canopy, rather than a ground plate, determines the front of the bounds.
function form(row, B) {
  const cx = 0, cz = -.375, bw = row.w - .5, bd = row.d - 1.25;
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, top: B ? 4.48 : 2.98,
    wx: [-.28 * bw, .28 * bw], sideZ: [cz - .27 * bd, cz + .27 * bd],
    floorH: (B ? 4.3 : 2.8) / (B ? 3 : 2), canopyW: .6 * bw };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / len)),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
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
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...normal);
      normals.push(...normal.map(v => v / length)); uvs.push(j / seg, r / 4);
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
    // The original cream parapet is only 10 cm thick and 28 cm high.
    for (const s of [-1, 1]) {
      box(M.wall, s * hw, 4.62, f.cz, .1, .28, f.bd + .4);
      box(M.wall, 0, 4.62, f.cz + s * hd, f.bw + .4, .28, .1);
    }
    const x = .3 * f.bw, z = f.cz - .2 * f.bd;
    for (const dx of [-.3, .3]) box(M.metal, x + dx, 4.655, z, .065, .09, .39);
    // Keep the original low, wide cream rooftop equipment at its full height.
    box(M.trim, x, 4.95, z, .9, .5, .585);
    for (let i = 0; i < 4; i++) box(M.slate, x, 4.81 + i * .10, z + .301, .72, .035, .03);
    box(M.metal, x + .475, 4.83, z, .05, .045, .06);
    box(M.pipe, x + .495, 4.72, z, .035, .22, .035);
    const vx = -.28 * f.bw, vz = f.cz - .13;
    cylinder(M.steel, vx, 4.755, vz, .095, .29, { seg: 8, res: 8 });
    cylinder(M.slate, vx, 4.92, vz, .15, .04, { seg: 8, res: 8 });
  } else {
    const e = f.top, fl = [-hw, e, f.cz + hd], fr = [hw, e, f.cz + hd];
    const bl = [-hw, e, f.cz - hd], br = [hw, e, f.cz - hd];
    const rl = [-hw / 2, row.h, f.cz], rr = [hw / 2, row.h, f.cz];
    // Four untextured hip slopes, including the original left-right ridge.
    face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
    face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
    for (const s of [-1, 1]) {
      box(M.slate, 0, e, f.cz + s * hd, hw * 2, .12, .1);
      box(M.slate, s * hw, e, f.cz, .1, .12, hd * 2);
    }
    const vz = f.cz - .72, vy = e + .7 * (1 - .72 / hd), vx = .25 * f.bw;
    cylinder(M.steel, vx, vy + .065, vz, .075, .25, { seg: 8, res: 8 });
    cylinder(M.slate, vx, vy + .21, vz, .125, .04, { seg: 8, res: 8 });
  }
}

function window(M, x, y, z, w, h, angle, scene, B) {
  local(x, y, z, angle, () => {
    // Separate original-size 65 mm rails and 35 mm glazing bars.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .038, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .038, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .103, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .103, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    // Shallow room details read through the original opaque, flat jade glass.
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .105), .02, .101, .055, h - .17, .008);
    if (scene === 'office') {
      box(M.wood, 0, -.22, .106, w - .22, .025, .025);
      box(M.metal, .055, -.10, .104, .25, .18, .012);
      box(M.sky, .055, -.087, .113, .20, .125, .008);
      box(M.metal, .055, -.2, .107, .035, .045, .016);
    } else if (scene === 'rest') {
      box(M.wood, 0, -.21, .106, w - .22, .028, .025);
      box(M.accent, -.10, -.115, .105, .20, .14, .012);
      box(M.trim, -.10, -.035, .106, .21, .022, .012);
      box(M.butter, .16, -.13, .106, .07, .12, .016);
    } else if (scene === 'plant') {
      box(M.pot, .15, -h / 2 + .13, .102, .12, .12, .014);
      foliage(M.leaf, .15, -h / 2 + .24, .106, .09, .105, .008);
    } else if (B) {
      box(M.wood, -.1, -h / 2 + .10, .103, .21, .024, .012);
      box(M.accent, -.14, -h / 2 + .18, .104, .04, .14, .01);
      box(M.butter, -.07, -h / 2 + .17, .104, .05, .12, .01);
    }
  });
}

function canopyAndSign(M, f, kind) {
  box(M.canopy, 0, 2.165, f.front + .5, f.canopyW, .13, 1);
  // Solid original canopy, a metre deep. Brackets are fixed to its wall edge.
  for (const s of [-1, 1]) {
    box(M.metal, s * (f.canopyW / 2 - .20), 1.985, f.front + .045, .04, .24, .09);
    const p = box(M.metal, s * (f.canopyW / 2 - .20), 2.02, f.front + .14, .035, .035, .32);
    transform(p, { rotX: -32, about: [s * (f.canopyW / 2 - .20), 2.02, f.front + .14] });
  }
  box(M.canopyEdge, 0, 2.126, f.front + .998, f.canopyW, .045, .004);
  box(M.metal, 0, 2.08, f.front + .53, .48, .04, .07);
  box(M.lamp, 0, 2.065, f.front + .53, .42, .012, .05);
  roundedBox(M.door, 0, 2.225, f.front + .1, 1.8, .75, .09, .018, soft);
  // The name and original bus emblem occupy the exposed area above the canopy.
  label(M.sign, [0, (kind * 2 + Number(f.B)) * 64, 512, 64], 0, 2.418, f.front + .151,
    1.71, .325, '+z', 512, 256);
}

function door(M, f, row, kind) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('T02 entrance must face +z');
  const { x, z } = row.entrance;
  // The finished door leaf lies exactly on the catalog entrance plane.
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .4075, .94, f.front + .06, .065, 1.52, .12);
    box(M.wood, x + s * .225, .88, z + .009, .018, 1.2, .018);
  }
  box(M.trim, x, 1.6675, f.front + .06, .88, .065, .12);
  box(M.brass, x, .88, z + .01, .018, 1.2, .02);
  box(M.brass, x + .24, .91, z + .047, .025, .20, .025);
  for (const y of [.83, .99]) box(M.brass, x + .24, y, z + .028, .025, .022, .05);
  label(M.labels, [kind * 128, 32, 128, 32], x - .04, 1.34, z + .023, .49, .12);
  box(M.stone, x, .04, z + .04, .9, .08, .28);
  box(M.trim, x, .11, z + .16, .9, .06, .28);
  box(M.metal, x, .144, z + .13, .60, .008, .18);
  const lx = x + .60;
  box(M.metal, lx, 1.70, f.front + .06, .15, .22, .12);
  box(M.lamp, lx, 1.70, f.front + .129, .10, .15, .018);
  box(M.metal, lx, 1.83, f.front + .08, .2, .035, .17);
  box(M.door, x - .60, 1.70, f.front + .028, .32, .15, .056);
  label(M.labels, [(kind * 2 + Number(f.B)) * 64, 0, 64, 32], x - .60, 1.70, f.front + .062, .28, .12);
  box(M.wood, x - .61, 1.38, f.front + .028, .31, .36, .056);
  label(M.labels, [kind * 128, 64, 128, 48], x - .61, 1.38, f.front + .062, .265, .30);
}

function bench(M, x, z, width = 1.05) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, .20, z, .06, .4, .32);
    box(M.metal, x + s * width * .35, .56, z - .12, .04, .44, .04);
    box(M.metal, x + s * width * .43, .50, z + .10, .035, .16, .035);
    box(M.wood, x + s * width * .43, .5925, z - .015, .055, .035, .29);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .11 + i * .105, width, .05, .085);
  for (const y of [.59, .73]) box(M.wood, x, y, z - .12, width, .09, .035);
}

function plant(M, x, z, size = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .24 * size, z, .14 * size, .04 * size, { seg: 8, res: 8 });
  box(M.wood, x, floor + .36 * size, z, .023, .23 * size, .023);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .065 * size, floor + (.39 + i * .07) * size,
      z + Math.sin(a) * .06 * size, .13 * size, .13 * size, .11 * size);
  }
}

function streetDetails(M, f, kind) {
  bench(M, f.wx[0], f.front + .49, f.B ? 1.18 : 1.02);
  plant(M, f.left + .26, f.front + .51, f.B ? 1.05 : .9);
  plant(M, f.right - .25, f.front + .60, .8);
  const x = f.wx[1], z = f.front + .40;
  if (kind === 0) {
    // A compact drinks cabinet beside the rest-room entrance.
    for (const s of [-1, 1]) box(M.metal, x + s * .2, .06, z, .045, .12, .25);
    roundedBox(M.accent, x, .64, z, .57, 1.16, .35, .025, soft);
    box(M.metal, x, .87, z + .183, .47, .54, .016);
    label(M.labels, [0, 152, 128, 56], x, .91, z + .197, .44, .25);
    box(M.metal, x, .35, z + .184, .36, .13, .018);
    box(M.steel, x + .18, .58, z + .199, .045, .09, .012);
    box(M.brass, x + .18, .72, z + .199, .05, .04, .012);
  } else {
    // The operations building has an exterior dispatch board with a small hood.
    box(M.door, x, 1.23, f.front + .065, .67, .48, .13);
    label(M.labels, [128, 152, 128, 56], x, 1.23, f.front + .137, .60, .40);
    box(M.slate, x, 1.49, f.front + .105, .73, .04, .21);
    box(M.stone, x, .20, z, .48, .4, .32);
    box(M.trim, x, .42, z, .54, .04, .36);
    plant(M, x, z, .60, .44);
  }
}

function finishing(M, f, kind) {
  if (kind) {
    // A small working-day clock sits in an existing blank wall bay.
    const y = f.B ? 3.26 : 2.79, r = f.B ? .205 : .145, z = f.front;
    box(M.metal, 0, y, z + .02, r * 1.3, r * 1.3, .04);
    cylinder(M.brass, 0, y, z + .044, r, .035, { axis: 'z', seg: 12, res: 8 });
    face(M.trim, Array.from({ length: 12 }, (_, i) => {
      const a = i / 12 * Math.PI * 2;
      return [Math.cos(a) * r * .84, y + Math.sin(a) * r * .84, z + .067];
    }));
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, x = Math.sin(a) * r * .67, yy = y + Math.cos(a) * r * .67;
      const tick = decal(M.door, x, yy, z + .070, .012, r * .16, '+z');
      transform(tick, { rotZ: -i * 45, about: [x, yy, z + .070] });
    }
    box(M.door, 0, y + r * .23, z + .071, .014, r * .46, .008);
    box(M.door, r * .20, y, z + .071, r * .40, .014, .008);
    cylinder(M.brass, 0, y, z + .077, .018, .012, { axis: 'z', seg: 8, res: 8 });
  } else if (f.B) {
    const x = f.wx[0], z = f.front;
    for (const s of [-1, 1]) {
      box(M.metal, x + s * .21, 3.425, z + .03, .035, .16, .06);
      box(M.metal, x + s * .21, 3.40, z + .11, .035, .035, .22);
    }
    box(M.accent, x, 3.47, z + .14, .62, .15, .20);
    box(M.soil, x, 3.549, z + .14, .56, .008, .15);
    for (const s of [-1, 1]) foliage(s < 0 ? M.leaf : M.leafLight, x + s * .16, 3.60, z + .14, .14, .10, .10);
  }
}

function utilities(M, f) {
  // Everything stays in the old roof overhang, including the AC support brackets.
  const x = .03 * f.bw, y = f.B ? 2.81 : 2.15, z = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .25, y - .24, z - .08, .035, .04, .16);
    box(M.metal, x + s * .25, y - .16, z - .02, .035, .20, .04);
  }
  roundedBox(M.trim, x, y, z - .08, .74, .44, .16, .022, soft);
  cylinder(M.metal, x - .14, y, z - .168, .145, .016, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .14, y, z - .182, .047, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .14, y + i * .047, z - .184, .245, .012, .01);
  for (let i = 0; i < 4; i++) box(M.pipe, x + .22, y - .11 + i * .066, z - .168, .14, .016, .014);
  box(M.pipe, x + .42, y - .24, z - .027, .04, .49, .054);
  for (const xx of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, xx, (f.top + .14) / 2, z - .075, .032, f.top - .14, { seg: 8, res: 8 });
    box(M.pipe, xx, f.top - .035, z - .14, .064, .064, .22);
    for (const yy of [.42, 1.65, f.top - .18]) box(M.metal, xx, yy, z - .038, .084, .035, .076);
    box(M.pipe, xx, .14, z - .10, .064, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .46 - i * .36, bz = f.back - .12;
    box(i ? M.door : M.accent, bx, .23, bz, .28, .46, .18);
    box(M.metal, bx, .475, bz, .30, .03, .20);
    label(M.labels, [i * 128, 112, 128, 40], bx, .30, bz - .098, .20, .09, '-z');
  }
  // A real service door fills the original blank central bay on the rear wall.
  local(-.08 * f.bw, 0, f.back, 180, () => {
    box(M.door, 0, .85, .055, .60, 1.34, .11);
    for (const s of [-1, 1]) box(M.trim, s * .33, .88, .045, .06, 1.46, .09);
    box(M.trim, 0, 1.58, .045, .72, .06, .09);
    box(M.brass, .20, .91, .138, .025, .15, .035);
    box(M.trim, 0, .09, .125, .79, .18, .25);
    label(M.labels, [0, 208, 128, 48], 0, 1.37, .119, .48, .14);
  });
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - target[k]) > 1e-6) {
    throw Error(`T02 exact bounds axis ${k}: ${min[k]} .. ${max[k]} (expected ${target[k]})`);
  }
  if (Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error('T02 must be centred and grounded');
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`T02 point budget: ${points}`);
}

export default async function make(row) {
  const kind = row.short.includes('-05-') ? 1 : 0, B = row.h > 4, f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('skirt', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.34670, .62396, .55834, 1]);
  add('canopy', [.28315, .36625, .18116, 1]); add('canopyEdge', [.23, .30, .14, 1]);
  add('door', B ? [.085, .16, .25, 1] : [.13843, .26225, .22697, 1]);
  add('accent', rgba(B ? P.teal : (kind ? P.navy : P.clay), B ? .68 : .64));
  add('curtain', rgba(B ? P.lilac : (kind ? P.sky : P.peach), .88));
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .40)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .46));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('pot', rgba(P.clay, .75)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  add('soil', rgba(WOODS.walnut.base, .30)); add('butter', rgba(P.butter)); add('sky', rgba(P.sky, .84));
  add('lamp', rgba(P.butter)); add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  // Restrict masonry texture to the low plinth; walls and roof stay flat colours.
  box(M.skirt, 0, .26, f.cz, f.bw + .012, .16, f.bd + .012, { uv: 1.4 });
  roof(M, f, row);
  for (let floor = 0; floor < (B ? 3 : 2); floor++) {
    const fy = .18 + f.floorH * floor;
    f.wx.forEach((x, i) => window(M, x, fy + .615 + .25 * f.floorH, f.front,
      .77, .5 * f.floorH + .13, 0, floor === 0 ? (kind ? 'office' : 'rest') : (i ? 'plant' : 'plain'), B));
    for (const angle of [-90, 90]) for (let i = 0; i < f.sideZ.length; i++) {
      window(M, angle > 0 ? f.right : f.left, fy + .965, f.sideZ[i],
        .73, .83, angle, floor === 0 && i ? (kind ? 'office' : 'rest') : 'plant', B);
    }
  }
  for (const x of [-.25 * f.bw, .25 * f.bw]) window(M, x, 1.22, f.back, .73, .78, 180, 'plain', B);
  canopyAndSign(M, f, kind); door(M, f, row, kind);
  streetDetails(M, f, kind); utilities(M, f); finishing(M, f, kind);
  exactBounds(row);
  // First comparison: the default .55 bake darkened the nested cream walls.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
