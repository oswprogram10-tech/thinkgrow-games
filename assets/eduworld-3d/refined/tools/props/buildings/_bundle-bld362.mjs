import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld362-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 10 };

// These proportions are measured from the L09-06/07 originals, not from their names.
// Catalog interaction markers sit 0.2 m beyond the canopy, rather than on a door leaf.
export function form(row, B) {
  const bw = row.w - .5, bd = row.d - 1.2, cz = -.35;
  return { B, bw, bd, cz, left: -bw / 2, right: bw / 2, front: cz + bd / 2, back: cz - bd / 2,
    wallTop: B ? 3.08 : 3.28, wx: [-.30 * bw, .30 * bw], ww: .25 * bw + .13,
    room: [-.2 * bw, cz - .15 * bd, .55 * bw, .6 * bd] };
}

function face(material, vv) {
  const u = vv[1].map((n, k) => n - vv[0][k]), v = vv[2].map((n, k) => n - vv[0][k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross), n = cross.map(c => c / length), indices = [];
  for (let i = 1; i < vv.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vv.flat(), normals: vv.flatMap(() => n),
    uvs: vv.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vv.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vv.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function hipRoof(M, x, z, w, d, eave, ridge) {
  const hw = w / 2, hd = d / 2, fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd];
  const bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - hw / 2, ridge, z], rr = [x + hw / 2, ridge, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, x, eave, z + s * hd, w, .12, .1);
    box(M.roof, x + s * hw, eave, z, .1, .12, d);
  }
  box(M.roof, x, ridge - .016, z, hw, .032, .065);
}

function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 512, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function leaf(M, x, y, z, scale, i = 0) {
  const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x, y, z, .18 * scale, .15 * scale, .15 * scale, .045 * scale, soft);
  transform(p, { rotY: i * 47, about: [x, y, z] });
}

function plant(M, x, z, scale = 1, base = 0) {
  cylinder(M.pot, x, base + .125 * scale, z, .14 * scale, .25 * scale, { seg: 8, res: 10 });
  cylinder(M.cream, x, base + .235 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 10 });
  box(M.wood, x, base + .34 * scale, z, .025, .25 * scale, .025);
  for (let i = 0; i < 3; i++) leaf(M, x + Math.cos(i * 2.4) * .065 * scale, base + (.38 + i % 2 * .1) * scale, z + Math.sin(i * 2.4) * .065 * scale, scale, i);
}

function books(M, width, alternate) {
  const cc = [M.clay, M.sky, M.butter, M.lilac, M.mint];
  for (let shelf = 0; shelf < 2; shelf++) {
    const yy = -.42 + shelf * .57;
    box(M.wood, 0, yy, .142, width * .88, .045, .06);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * width * .155, h = .25 + ((i + shelf) % 3) * .055;
      box(cc[(i + shelf + (alternate ? 2 : 0)) % 5], x, yy + .025 + h / 2, .139, width * .112, h, .027);
      box(M.cream, x, yy + .09, .156, width * .08, .015, .008);
    }
  }
}

function globe(M, width) {
  const x = width * .10;
  box(M.wood, 0, -.39, .139, width * .84, .045, .06);
  box(M.brass, x, -.31, .15, .35, .09, .035);
  cylinder(M.sky, x, -.06, .138, .215, .035, { seg: 16, axis: 'z', res: 10 });
  for (let i = -1; i <= 1; i++) box(M.mint, x + i * .095, -.06 + i * .025, .16, .065, .18 + (i === 0 ? .14 : 0), .012);
  box(M.cream, x, -.06, .171, .4, .012, .008);
  box(M.cream, x, -.06, .171, .012, .4, .008);
  for (const s of [-1, 1]) {
    box(s < 0 ? M.lilac : M.clay, s * width * .31, .35, .14, width * .2, .25, .025);
    box(M.cream, s * width * .31, .38, .157, width * .14, .025, .008);
  }
}

function window(M, x, y, z, w, h, angle = 0, display) {
  local(x, y, z, angle, () => {
    // Independent 6.5 cm rails, original 3.5 cm mullions, and a clean, opaque mint pane.
    box(M.cream, 0, 0, .00625, w, h, .0125);
    box(M.glass, 0, 0, .097, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.cream, s * (w / 2 - .0325), 0, .05, .065, h, .075);
      box(M.cream, 0, s * (h / 2 - .0325), .05, w - .13, .065, .075);
    }
    if (display) {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .015, .128, .06, h - .18, .016);
      display(w - .22);
    }
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .025, .128, .065, h - .18, .016);
      box(M.pot, w * .22, -h / 2 + .14, .134, .14, .15, .025);
      box(M.leaf, w * .22, -h / 2 + .27, .135, .16, .17, .03);
    }
    box(M.cream, 0, 0, .19, .035, h - .13, .024);
    box(M.cream, 0, -.0475, .19, w - .13, .035, .024);
    box(M.cream, 0, -h / 2 - .005, .11, w + .09, .07, .19);
  });
}

function roofs(M, f, row) {
  if (!f.B) {
    hipRoof(M, 0, f.cz, f.bw + .4, f.bd + .4, 3.28, row.h);
    const z = f.cz - .9, y = 3.28 + (row.h - 3.28) * (1 - .9 / ((f.bd + .4) / 2));
    box(M.roof, f.bw * .20, y + .01, z, .27, .12, .27);
    cylinder(M.steel, f.bw * .20, y + .15, z, .065, .21, { seg: 8, res: 10 });
    cylinder(M.roof, f.bw * .20, y + .265, z, .12, .04, { seg: 8, res: 10 });
    return;
  }
  box(M.roof, 0, 3.145, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.upper, s * (f.bw / 2 + .2), 3.22, f.cz, .1, .28, f.bd + .4);
    box(M.upper, 0, 3.22, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 3.14, z, w + .15, .16, d + .15);
  box(M.upper, x, 3.845, z, w, 1.25, d);
  hipRoof(M, x, z, w + .4, d + .4, 4.47, row.h);
  for (const s of [-1, 1]) window(M, x + s * w * .25, 3.87, z + d / 2, .83, .63, 0,
    f.kind === 'learning' ? width => {
      box(M.wood, 0, -.2, .139, width * .92, .035, .05);
      for (let i = 0; i < 4; i++) {
        const xx = (i - 1.5) * width * .21, hh = .23 + i % 2 * .04;
        box([M.clay, M.sky, M.butter, M.lilac][i], xx, -.18 + hh / 2, .139, width * .16, hh, .025);
        box(M.cream, xx, -.11, .156, width * .11, .014, .008);
      }
    } : undefined);
  if (f.kind === 'exchange') {
    const zz = z + d / 2;
    for (const s of [-1, 1]) box(M.brass, x + s * .59, 4.33, zz + .027, .025, .055, .054);
    box(M.brass, x, 4.36, zz + .049, 1.25, .025, .025);
    for (let i = 0; i < 5; i++) {
      const xx = x + (i - 2) * .22, mat = [M.clay, M.sky, M.butter, M.lilac, M.mint][i];
      face(mat, [[xx - .075, 4.3475, zz + .06], [xx - .075, 4.235, zz + .06], [xx, 4.195, zz + .06], [xx + .075, 4.235, zz + .06], [xx + .075, 4.3475, zz + .06]]);
    }
  }
  const tx = f.bw * .27, tz = f.cz - .55;
  for (const s of [-1, 1]) box(M.dark, tx + s * .16, 3.255, tz, .05, .09, .44);
  cylinder(M.steel, tx, 3.58, tz, .255, .57, { seg: 10, res: 10 });
  for (const yy of [3.35, 3.79]) cylinder(M.pipe, tx, yy, tz, .267, .03, { seg: 10, res: 10 });
  cylinder(M.steel, tx, 3.895, tz, .28, .06, { seg: 10, res: 10 });
  box(M.pipe, tx + .3, 3.41, tz, .12, .045, .045);
  box(M.pipe, tx + .34, 3.31, tz, .045, .23, .045);
}

function entrance(M, f, row, kind) {
  const x = row.entrance.x, z = f.front, w = .9;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected entrance normal');
  for (const s of [-1, 1]) box(M.cream, x + s * .49, 1.065, z + .09, .08, 1.77, .08);
  box(M.cream, x, 1.91, z + .09, 1.06, .08, .08);
  box(M.door, x, 1.005, z + .165, w, 1.65, .06);
  for (const dx of [-.27, 0, .27]) box(M.brass, x + dx, 1.005, z + .207, .018, 1.45, .012);
  box(M.brass, x + .27, 1.02, z + .252, .026, .19, .035);
  for (const yy of [.94, 1.1]) box(M.brass, x + .27, yy, z + .232, .027, .025, .045);
  label(M.signs, [0, 225, 128, 31], x - .04, .62, z + .201, .48, .095);
  box(M.stone, x, .04, z + .39, 1.1, .08, .58);
  box(M.cream, x, .11, z + .29, 1, .06, .38);
  box(M.cream, x, .16, z + .2, .93, .04, .2);
  box(M.dark, x, .184, z + .22, .67, .008, .12);
  const lx = x + .7;
  box(M.dark, lx, 1.85, z + .08, .17, .24, .16);
  box(M.lamp, lx, 1.85, z + .169, .115, .16, .018);
  box(M.dark, lx, 1.99, z + .1, .23, .04, .21);
  const labelIndex = (kind === 'exchange' ? 2 : 0) + (f.B ? 1 : 0);
  box(M.door, x - .78, 1.84, z + .04, .37, .16, .08);
  label(M.signs, [labelIndex * 128, 192, 128, 33], x - .78, 1.84, z + .085, .35, .12);
  box(M.door, x - .80, 1.27, z + .06, .28, .26, .12);
  box(M.brass, x - .80, 1.325, z + .126, .20, .025, .012);
  box(M.cream, x - .80, 1.23, z + .126, .115, .055, .012);
}

function canopyAndSign(M, f, kind) {
  const cw = .55 * f.bw, z = f.front + .45, edge = f.front + .95;
  // The original solid olive canopy is 1 m deep, 13 cm thick, without posts.
  box(M.canopy, 0, 2.215, z, cw, .13, 1);
  for (const s of [-1, 1]) {
    box(M.door, s * cw * .37, 2.075, f.front + .13, .045, .15, .26);
    const bracket = box(M.door, s * cw * .37, 2.04, f.front + .19, .045, .045, .33);
    transform(bracket, { rotX: -26, about: [s * cw * .37, 2.04, f.front + .19] });
  }
  box(M.canopy, 0, 2.135, edge - .025, cw, .05, .035);
  const stripes = Math.floor(cw / .36);
  for (let i = 0; i < stripes; i += 2) box(M.cream, -cw / 2 + (i + .5) * cw / stripes, 2.135, edge - .004, cw / stripes * .55, .045, .008);
  // Keep the sign above the canopy at the original central landmark location.
  for (const s of [-1, 1]) box(M.door, s * .85, 2.795, f.front + .045, .08, .4, .09);
  roundedBox(M.door, 0, 2.795, f.front + .13, 2.32, .75, .09, .025, soft);
  label(M.signs, [f.B ? 256 : 0, kind === 'exchange' ? 96 : 0, 256, 96], .19, 2.795, f.front + .181, 1.84, .66);
  // Refined version of the original triangular emblem and round gold marker.
  face(M.cream, [[-.99, 2.64, f.front + .184], [-.60, 2.64, f.front + .184], [-.795, 3.01, f.front + .184]]);
  cylinder(M.brass, -.72, 2.94, f.front + .193, .06, .028, { axis: 'z', seg: 10, res: 10 });
  for (const s of [-1, 1]) {
    box(M.dark, s * .68, 2.14, f.front + .43, .22, .02, .14);
    box(M.lamp, s * .68, 2.123, f.front + .43, .17, .014, .1);
  }
}

function bench(M, x, z, w = 1.16) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .19, z, .055, .38, .31);
    box(M.dark, x + s * w * .36, .52, z - .12, .04, .46, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .105 + i * .1, w, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .6 + i * .1, z - .13, w, .075, .04);
}

function rearDoor(M, f) {
  const x = -f.bw * .27, z = f.back;
  local(x, 0, z, 180, () => {
    for (const s of [-1, 1]) box(M.cream, s * .405, 1.02, .055, .07, 1.72, .11);
    box(M.cream, 0, 1.845, .055, .88, .07, .11);
    box(M.door, 0, .985, .085, .74, 1.65, .07);
    box(M.brass, .25, 1.0, .147, .025, .17, .04);
    box(M.stone, 0, .04, .125, .95, .08, .25);
    box(M.cream, 0, .12, .09, .86, .08, .18);
    label(M.signs, [384, 225, 128, 31], 0, 2.02, .009, .62, .15);
    box(M.dark, -.58, 1.75, .07, .15, .22, .14);
    box(M.lamp, -.58, 1.75, .151, .1, .14, .018);
  });
}

function utilities(M, f) {
  // Wall-mounted AC and brackets fit under the original 25 cm roof overhang.
  const x = f.right, z = f.cz - .28, y = 2.30;
  for (const s of [-1, 1]) box(M.dark, x + .1, y - .245, z + s * .25, .2, .04, .045);
  roundedBox(M.cream, x + .115, y, z, .21, .45, .72, .02, soft);
  cylinder(M.dark, x + .226, y, z - .105, .155, .012, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, x + .235, y, z - .105, .057, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(M.pipe, x + .228, y - .14 + i * .07, z + .23, .012, .025, .17);
  box(M.cream, x + .03, y - .43, z + .29, .06, .42, .04);
  const top = f.wallTop;
  for (const s of [-1, 1]) {
    const px = s * (f.bw / 2 - .12), pz = f.back - .075;
    cylinder(M.pipe, px, (top + .15) / 2, pz, .035, top - .15, { seg: 8, res: 10 });
    for (const yy of [.47, 1.6, 2.7]) box(M.dark, px, yy, f.back - .045, .095, .035, .09);
    cylinder(M.pipe, px, .15, f.back - .11, .035, .13, { axis: 'z', seg: 8, res: 10 });
    cylinder(M.pipe, px, top - .035, f.back - .1625, .035, .175, { axis: 'z', seg: 8, res: 10 });
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.bw * .2 + i * .38;
    box(i ? M.canopy : M.door, bx, .245, f.back - .12, .3, .49, .2);
    box(M.dark, bx, .505, f.back - .12, .33, .04, .23);
    label(M.signs, [256, 225, 128, 31], bx, .31, f.back - .226, .25, .075, '-z');
  }
  box(M.cream, f.bw * .38, 1.12, f.back - .06, .24, .33, .12);
  cylinder(M.dark, f.bw * .38, 1.17, f.back - .127, .064, .014, { axis: 'z', seg: 10, res: 10 });
  box(M.pipe, f.bw * .38, .8, f.back - .045, .035, .31, .035);
}

function notice(M, f, kind) {
  const x = f.left, z = f.cz + .66;
  box(M.wood, x - .032, 1.54, z, .064, .86, .72);
  label(M.notices, [kind === 'exchange' ? 128 : 0, 0, 128, 128], x - .07, 1.54, z, .67, .78, '-x', 256, 256);
}

export async function makeCommunity(row, kind) {
  const B = row.short.includes('-b-'), f = { ...form(row, B), kind }, materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('upper', [.96, .885, .70, 1]); add('cream', [.9473, .8714, .7084, 1]);
  add('stone', rgba(P.sand, .84)); add('roof', [.1221, .1779, .2016, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('door', B ? (kind === 'exchange' ? [.10, .13, .29, 1] : [.10, .185, .29, 1]) : [.1384, .2623, .227, 1]);
  add('canopy', B ? [.255, .35, .155, 1] : [.2831, .3663, .1812, 1]);
  add('dark', rgba(P.charcoal, .42)); add('brass', [.6172, .402, .1651, 1]);
  add('steel', rgba(P.steel, .5)); add('pipe', rgba(P.teal, .52));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('pot', rgba(P.clay, .8));
  add('leaf', rgba(P.sage, .45)); add('leafLight', rgba(P.mint, .58));
  add('lamp', rgba(P.butter)); add('curtain', rgba(B ? P.lilac : P.peach));
  for (const key of ['clay', 'sky', 'butter', 'lilac', 'mint']) add(key, rgba(P[key], .85));
  add('signs', [1, 1, 1, 1], { texture: 0 }); add('notices', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.wallTop) / 2, f.cz, f.bw, f.wallTop - .18, f.bd);
  roofs(M, f, row);
  for (let i = 0; i < 2; i++) {
    window(M, f.wx[i], 1.44, f.front, f.ww, 1.78, 0,
      width => kind === 'exchange' && i === 1 ? globe(M, width) : books(M, width, B || i === 1));
  }
  window(M, f.right, 1.38, f.cz + .85, .84, 1.05, 90);
  window(M, .12 * f.bw, 1.65, f.back, 1.05, .85, 180);
  entrance(M, f, row, kind); canopyAndSign(M, f, kind);
  rearDoor(M, f); utilities(M, f); notice(M, f, kind);
  bench(M, f.wx[1], f.front + .5);
  plant(M, f.left + .27, f.front + .49, .92);
  plant(M, f.right - .27, f.front + .49, .75);
  // B's learning hall gains a low, freestanding book-return cabinet below the sill.
  if (B && kind === 'learning') {
    for (const s of [-1, 1]) box(M.dark, f.wx[0] + s * .27, .055, f.front + .20, .05, .11, .24);
    box(M.wood, f.wx[0], .29, f.front + .19, .76, .36, .28);
    box(M.door, f.wx[0], .485, f.front + .20, .8, .03, .31);
    box(M.dark, f.wx[0], .425, f.front + .338, .58, .035, .016);
    box(M.brass, f.wx[0], .45, f.front + .345, .65, .016, .04);
    label(M.notices, [0, 128, 128, 128], f.wx[0], .267, f.front + .336, .58, .25, '+z', 256, 256);
  } else {
    for (const s of [-1, 1]) box(M.brass, f.wx[0] + s * .27, .31, f.front + .06, .04, .25, .12);
    box(M.wood, f.wx[0], .31, f.front + .16, .76, .4, .08);
    label(M.notices, [kind === 'exchange' ? 128 : 0, 128, 128, 128], f.wx[0], .31, f.front + .206, .71, .36, '+z', 256, 256);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
