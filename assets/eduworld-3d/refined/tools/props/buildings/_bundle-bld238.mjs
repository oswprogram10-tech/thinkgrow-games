import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld238-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const cyl = (m, x, y, z, r, h, opts = {}) => cylinder(m, x, y, z, r, h, { seg: 8, res: 10, ...opts });

// Measured against every original, including the asymmetric B plinth and offset vestibule.
function form(row, B) {
  const bw = row.w - (B ? .27 : .4), bd = row.d - (B ? 1.895 : 1.625);
  const cx = B ? -.06 : 0, cz = B ? -.7525 : -.6125;
  const vw = bw * (B ? .6 : .45), vd = B ? 1.5 : .95;
  const ex = row.entrance.x, ez = row.entrance.z, vf = ez - .2;
  return { bw, bd, cx, cz, vw, vd, ex, ez, vf, vz: vf - vd / 2,
    front: cz + bd / 2, back: cz - bd / 2, left: cx - bw / 2, right: cx + bw / 2,
    top: B ? 3.98 : 3.53, ww: .216 * vw + .1764, sw: .17 * bd + .13,
    wx: [ex - .3 * vw, ex + .3 * vw] };
}

function atlas(m, x, y, z, w, h, facing, [u, v, rw, rh]) {
  const p = decal(m, x, y, z, w, h, facing);
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function leaf(m, x, y, z, rx, ry, rz) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 7;
  for (let r = 0; r <= 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let s = 0; s <= seg; s++) {
      const b = s / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const q = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...q);
      normals.push(...q.map(v => v / len)); uvs.push(s / seg, r / 4);
    }
  }
  for (let r = 0; r < 4; r++) for (let s = 0; s < seg; s++) {
    const k = r * (seg + 1) + s;
    indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material: m, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function pot(M, x, z, scale = 1, floor = 0) {
  cyl(M.pot, x, floor + .15 * scale, z, .15 * scale, .3 * scale);
  cyl(M.trim, x, floor + .293 * scale, z, .162 * scale, .045 * scale);
  cyl(M.soil, x, floor + .316 * scale, z, .136 * scale, .007);
  box(M.wood, x, floor + .45 * scale, z, .025, .3 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .085 * scale, floor + (.48 + i % 2 * .12) * scale,
      z + Math.sin(a) * .07 * scale, .145 * scale, .14 * scale, .09 * scale);
  }
}

function roof(M, f, row, B) {
  if (!B) {
    box(M.roof, f.cx, 3.595, f.cz, f.bw + .3, .13, f.bd + .3);
    for (const s of [-1, 1]) {
      box(M.wall, f.cx + s * (f.bw / 2 + .15), 3.67, f.cz, .1, .28, f.bd + .3);
      box(M.wall, f.cx, 3.67, f.cz + s * (f.bd / 2 + .15), f.bw + .3, .28, .1);
    }
    // Low membrane seams and exhausts fit below the original parapet height.
    for (let i = -1; i <= 1; i++) box(M.roofSeam, f.cx + i * 1.65, 3.665, f.cz, .014, .01, f.bd + .12);
    for (const x of [f.cx - 1.25, f.cx + 1.25]) {
      box(M.steel, x, 3.72, f.cz - .8, .64, .12, .38);
      box(M.roofEdge, x, 3.79, f.cz - .8, .72, .035, .44);
    }
  } else {
    prism(M.roof, M.roof, f.cx, 3.98, f.cz, f.bw + .1, f.bd + .3, .85,
      { ridge: 'x', slab: .11, res: 0 });
    cyl(M.roofEdge, f.cx, row.h - .035, f.cz, .035, f.bw + .1, { axis: 'x' });
    const run = (f.bd + .3) / 2, angle = Math.atan2(.85, run) * 180 / Math.PI;
    for (const s of [-1, 1]) {
      box(M.roofEdge, f.cx, 3.955, f.cz + s * (f.bd / 2 + .175), f.bw + .1, .09, .04);
      for (let i = 1; i < 6; i++) {
        const p = box(M.roofSeam, 0, 0, 0, .016, .012, Math.hypot(run, .85));
        transform(p, { rotX: s * angle, move: [f.left - .05 + i * (f.bw + .1) / 6, 4.458, f.cz + s * run / 2] });
      }
    }
    // Retain the original low, wide cream roof unit on the rear slope.
    const x = f.cx - .32 * f.bw, z = f.cz - .22 * f.bd;
    box(M.trim, x, 4.25, z, .9, .5, .585);
    box(M.trim, x, 4.515, z, .98, .05, .65);
    for (let i = 0; i < 4; i++) box(M.roofEdge, x - .27 + i * .18, 4.36, z - .301, .11, .1, .012);
  }
}

function window(M, x, y, z, w, h, facing, display) {
  const start = allParts().length;
  // Separate 6.5 cm rails surround an uninterrupted pane, with 3.5 cm mullions.
  box(M.glass, 0, 0, .087, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
  }
  if (display) display(w - .18, h - .18);
  box(M.trim, 0, 0, .115, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .115, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .1, w + .09, .07, .19);
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function display(M, width, h, golf, side, B) {
  const w = width, k = h / 1.05, base = -h / 2 + .13 * k;
  box(golf ? M.green : M.wood, 0, base, .11, w, .035, .015);
  if (golf) {
    box(M.green, 0, base + .055 * k, .111, w * .93, .08 * k, .015);
    cyl(M.dark, w * .29, base + .1 * k, .124, .04 * k, .012, { axis: 'z' });
    box(M.brass, w * .18, base + .28 * k, .127, .014, .36 * k, .012);
    const flag = box(B ? M.ochre : M.clay, w * .18 + .07, base + .41 * k, .13, .14, .1 * k, .012);
    transform(flag, { rotZ: -8, about: [w * .18, base + .41 * k, .13] });
    for (let i = 0; i < (side ? 2 : 3); i++) {
      cyl(M.ivory, -w * .32 + i * .09, base + .13 * k, .13, .027 * k, .013, { axis: 'z' });
      box(M.brass, -w * .29 + i * .11, base + .32 * k, .12, .012, .28 * k, .014);
    }
  } else {
    box(M.wood, 0, base + .42 * k, .111, w, .03, .016);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * w * .28;
      box([M.ochre, M.accent, M.clay][i], x, base + .15 * k, .122, w * .2, .24 * k, .024);
      box(M.trim, x, base + .17 * k, .138, .028, .07 * k, .008);
      box(i % 2 ? M.wood : M.accent, x, base + .55 * k, .12, w * .17, .2 * k, .02);
    }
  }
}

function entrance(M, f, row, index) {
  const x = f.ex, z = f.ez;
  box(M.trim, x, .99, z - .09, .88, 1.62, .08);
  box(M.door, x, .98, z - .035, .72, 1.6, .07);
  for (const s of [-1, 1]) {
    box(M.brass, x + s * .21, .98, z + .008, .018, 1.37, .016);
    box(M.glass, x + s * .15, 1.35, z + .01, .18, .49, .02);
  }
  box(M.brass, x + .245, .96, z + .042, .025, .23, .028);
  for (const y of [.86, 1.06]) box(M.brass, x + .245, y, z + .023, .03, .025, .04);
  box(M.plinth, x, .04, z - .02, .9, .08, .28);
  box(M.plinth, x, .1, z + .1, .9, .08, .28);
  box(M.trim, x, .147, z + .015, .8, .014, .16);
  box(M.dark, x, .159, z + .015, .59, .009, .13);
  atlas(M.labels, x, .59, z + .012, .37, .095, '+z', [0, 32, 128, 32]);
  atlas(M.labels, x - .57, 1.85, f.vf + .013, .29, .13, '+z', [index * 64, 0, 64, 32]);
  box(M.dark, x + .58, 1.82, f.vf + .055, .15, .22, .11);
  box(M.lamp, x + .58, 1.82, f.vf + .119, .105, .15, .025);
  box(M.dark, x + .58, 1.945, f.vf + .075, .19, .035, .16);
}

function canopy(M, f, row, index) {
  const w = f.vw + .25, zfront = row.d / 2;
  // Solid original 70 cm deep canopy, including a narrow alternating fabric valance.
  box(M.canopy, f.ex, 2.115, zfront - .357, w, .13, .686);
  const n = Math.ceil(w / .35), sw = w / n;
  for (let i = 0; i < n; i++) box(i % 2 ? M.canopy : M.trim, f.ex - w / 2 + (i + .5) * sw,
    2.1, zfront - .007, sw, .1, .014);
  for (const s of [-1, 1]) {
    box(M.dark, f.ex + s * (w / 2 - .13), 2.035, f.vf + .15, .04, .065, .49);
    const bracket = box(M.dark, f.ex + s * (w / 2 - .13), 1.96, f.vf + .15, .035, .035, .32);
    transform(bracket, { rotX: -25, about: [f.ex, 1.96, f.vf + .15] });
  }
  box(M.accent, f.ex, 2.695, f.ez - .12, 1.8, .75, .09);
  atlas(M.signs, f.ex, 2.695, f.ez - .069, 1.77, .72, '+z', [0, index * 64, 256, 64]);
  for (const s of [-1, 1]) {
    box(M.brass, f.ex + s * .66, 3.1, f.ez - .12, .025, .1, .025);
    box(M.brass, f.ex + s * .66, 3.14, f.ez - .06, .025, .025, .12);
    box(M.accent, f.ex + s * .66, 3.115, f.ez, .12, .06, .09);
    box(M.lamp, f.ex + s * .66, 3.08, f.ez, .085, .012, .055);
  }
}

function vestibule(M, f) {
  box(M.plinth, f.ex, .1, f.vz, f.vw + .15, .16, f.vd + .15);
  box(M.trim, f.ex, 1.23, f.vz, f.vw, 2.1, f.vd);
  box(M.roof, f.ex, 2.345, f.vz, f.vw + .4, .13, f.vd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.ex + s * (f.vw / 2 + .2), 2.42, f.vz, .1, .28, f.vd + .4);
    box(M.wall, f.ex, 2.42, f.vz + s * (f.vd / 2 + .2), f.vw + .4, .28, .1);
  }
}

function bench(M, x, z, w = 1.05) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .35, .19, z, .055, .38, .28);
    box(M.dark, x + s * w * .35, .52, z - .11, .04, .42, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .4, z - .09 + i * .09, w, .055, .07);
  for (const y of [.57, .68]) box(M.wood, x, y, z - .12, w, .07, .035);
}

function board(M, x, z, golf) {
  for (const s of [-1, 1]) {
    const a = box(M.wood, x + s * .29, .48, z, .045, .96, .045);
    const b = box(M.wood, x + s * .29, .48, z - .21, .045, .96, .045);
    transform(a, { rotX: 8, about: [x, .48, z] });
    transform(b, { rotX: -8, about: [x, .48, z - .21] });
  }
  box(M.wood, x, .62, z, .64, .65, .055);
  atlas(M.labels, x, .62, z + .032, .56, .56, '+z', [golf ? 128 : 0, 96, 128, 128]);
}

function utilities(M, f, row, B, golf) {
  // Rear access is a proper door, with a frame, leaf, handle, threshold, and light.
  const x = f.cx - f.bw * .22, z = f.back;
  box(M.trim, x, 1.08, z - .04, .92, 1.8, .08);
  box(M.door, x, 1.05, z - .096, .78, 1.72, .05);
  for (const dx of [-.24, 0, .24]) box(M.accent, x + dx, 1.05, z - .128, .025, 1.49, .012);
  box(M.brass, x - .25, 1.01, z - .16, .035, .19, .04);
  box(M.plinth, x, .06, z - .11, 1.02, .12, .16);
  box(M.trim, x, .145, z - .075, .86, .05, .14);
  atlas(M.labels, x, 2.1, z - .006, .66, .16, '-z', [128, 32, 128, 32]);
  box(M.dark, x + .65, 1.8, z - .045, .14, .21, .09);
  box(M.lamp, x + .65, 1.8, z - .1, .1, .13, .025);
  // Drainpipes are within the existing 20 cm roof/plinth envelope.
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .12), pz = f.back - .068;
    cyl(M.pipe, px, (f.top + .15) / 2, pz, .032, f.top - .15);
    for (const y of [.45, 1.5, 2.7]) box(M.dark, px, y, f.back - .035, .08, .035, .07);
    cyl(M.pipe, px, .15, f.back - .096, .032, .09, { axis: 'z' });
  }
  const side = B ? 1 : -1;
  const ax = B ? f.right + .088 : f.left - .09, ay = B ? 1.15 : 2.35, az = f.cz + .45;
  for (const s of [-1, 1]) box(M.dark, ax, ay - .265, az + s * .27, .19, .045, .045);
  roundedBox(M.trim, ax, ay, az, .17, .5, .8, .02, { seg: 1, res: 5 });
  cyl(M.dark, ax + side * .091, ay, az - .13, .16, .012, { axis: 'x', seg: 12 });
  cyl(M.steel, ax + side * .102, ay, az - .13, .08, .01, { axis: 'x' });
  for (let i = 0; i < 5; i++) box(M.steel, ax + side * .093, ay - .16 + i * .075, az + .23, .012, .018, .18);
  box(M.pipe, (B ? f.right : f.left) + side * .025, ay - .46, az + .32, .045, .45, .035);
  // Both original teal cylinders remain separate; B's formerly embedded bin moves in front of the corner.
  for (let i = 0; i < 2; i++) {
    const bx = i ? f.cx + .35 * f.bw : B ? f.ex - f.vw / 2 - .07 : f.cx - .35 * f.bw;
    const bz = !i && B ? f.ez + .14 : f.front + .3;
    cyl(M.bin, bx, .625, bz, .22, 1.25, { seg: 12 });
    cyl(M.accent, bx, 1.235, bz, .225, .035, { seg: 12 });
    box(M.dark, bx, 1.04, bz + .213, .22, .105, .018);
    atlas(M.labels, bx, .67, bz + .225, .27, .09, '+z', [i * 128, 64, 128, 32]);
  }
  bench(M, B ? f.right - 2.1 : f.left + .72, f.front + (B ? .28 : .83), B ? 1.15 : 1.03);
  const px = B ? f.ex + .67 : f.ex - f.vw / 2 - .34;
  pot(M, px, f.ez + .19, .8);
  pot(M, f.right - .5, f.front + .52, .8);
  board(M, B ? f.ex + f.vw / 2 + .45 : f.ex + f.vw / 2 + .38, f.ez + .04, golf);
  // Wall-mounted opening hours and a connected shutter box under the canopy.
  atlas(M.labels, f.ex + .65, 1.42, f.vf + .014, .34, .14, '+z', [0, 224, 128, 32]);
  box(M.trim, f.ex, 1.985, f.vf + .04, .94, .09, .08);
}

export default async function make(row) {
  const B = row.h > 4, golf = (row.short ?? '').includes('-11-') || row.name.includes('미니골프');
  const index = (golf ? 2 : 0) + Number(B);
  const f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', golf ? (B ? [.86, .75, .49, 1] : [.90, .81, .60, 1]) : (B ? [.82, .71, .49, 1] : [.8632, .7758, .6038, 1]));
  add('trim', [.9473, .8714, .7084, 1]); add('ivory', rgb(P.ivory));
  add('plinth', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]); add('roofEdge', [.102, .146, .162, 1]);
  add('roofSeam', [.15, .205, .224, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('accent', B ? (golf ? [.075, .27, .30, 1] : [.09, .15, .28, 1]) : (golf ? [.09, .29, .13, 1] : [.1384, .2623, .227, 1]));
  add('door', B ? (golf ? [.065, .23, .25, 1] : [.075, .13, .23, 1]) : [.1384, .2623, .227, 1]);
  add('canopy', B ? [.26, .36, .16, 1] : [.2831, .3663, .1812, 1]);
  add('bin', [.1912, .5333, .5029, 1]); add('brass', [.6172, .402, .1651, 1]);
  add('dark', rgb(P.charcoal, .4)); add('steel', rgb(P.steel, .5)); add('pipe', rgb(P.teal, .54));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('pot', rgb(P.clay, .83));
  add('leaf', rgb(P.sage, .39)); add('leafLight', rgb(P.mint, .57)); add('soil', rgb(WOODS.walnut.base, .45));
  add('ochre', [.69, .40, .11, 1]); add('clay', rgb(P.clay, .82)); add('green', [.16, .39, .19, 1]);
  add('lamp', rgb(P.butter)); add('signs', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  // Flat-colour render walls preserve the originals' uninterrupted surface.
  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  roof(M, f, row, B);
  vestibule(M, f);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.165, f.vf, f.ww, 1.23, '+z',
    (w, h) => display(M, w, h, golf, false, B));
  for (let i = -1; i <= 1; i++) window(M, f.right, 2.39, f.cz + i * .3 * f.bd, f.sw, .78, '+x',
    (w, h) => display(M, w, h, golf, true, B));
  entrance(M, f, row, index);
  canopy(M, f, row, index);
  utilities(M, f, row, B, golf);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
