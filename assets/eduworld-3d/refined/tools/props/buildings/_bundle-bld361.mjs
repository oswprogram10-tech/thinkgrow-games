import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld361-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

// Measured on all four originals: the facade is recessed behind the canopy.
// The interaction point is 20 cm beyond the complete catalog footprint.
function form(row) {
  const B = row.short.includes('-b-'), bw = row.w - .5, bd = row.d - 1.2;
  return { B, bw, bd, cx: 0, cz: -.35, front: -.35 + bd / 2, back: -.35 - bd / 2,
    left: -bw / 2, right: bw / 2, top: B ? 3.08 : 3.28,
    wx: [-.3 * bw, .3 * bw], ww: .25 * bw + .13,
    room: [-.2 * bw, -.35 - .15 * bd, .55 * bw, .6 * bd] };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...cross), n = cross.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
}

function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function hip(M, x, z, w, d, eave, height) {
  const hw = w / 2, hd = d / 2;
  const fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd];
  const bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - hw / 2, height, z], rr = [x + hw / 2, height, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, x, eave, z + s * hd, w, .12, .1);
    box(M.roof, x + s * hw, eave, z, .1, .12, d);
  }
  box(M.roof, x, height - .012, z, hw, .024, .045);
}

function roof(M, f, row) {
  if (!f.B) {
    hip(M, 0, f.cz, f.bw + .4, f.bd + .4, 3.28, row.h);
    const x = f.bw * .27, z = f.cz - .92;
    const slope = 3.28 + (row.h - 3.28) * (1 - .92 / ((f.bd + .4) / 2));
    cylinder(M.pipe, x, slope + .045, z, .075, .24, { seg: 8, res: 8 });
    cylinder(M.roof, x, slope + .175, z, .125, .035, { seg: 8, res: 8 });
    return;
  }
  box(M.roof, 0, 3.145, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, s * (f.bw / 2 + .2), 3.22, f.cz, .1, .28, f.bd + .4);
    box(M.wall, 0, 3.22, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 3.14, z, w + .15, .16, d + .15);
  box(M.upper, x, 3.845, z, w, 1.25, d);
  hip(M, x, z, w + .4, d + .4, 4.47, row.h);
  pane(M, x - w * .19, 3.83, z + d / 2, .85, .65, '+z');
  pane(M, x + w * .19, 3.83, z + d / 2, .85, .65, '+z');
  pane(M, x, 3.83, z - d / 2, 1.1, .61, '-z');
  for (const side of [-1, 1]) {
    const px = x + side * w * .19, pz = z + d / 2 + .13;
    for (const dx of [-.21, .21]) {
      box(M.dark, px + dx, 3.335, z + d / 2 + .07, .035, .035, .14);
      box(M.dark, px + dx, 3.385, z + d / 2 + .02, .035, .13, .04);
    }
    box(side < 0 ? M.door : M.pot, px, 3.42, pz, .66, .15, .2);
    box(M.dark, px, 3.502, pz, .61, .014, .15);
    for (const i of [-1, 0, 1]) {
      box(M.leaf, px + i * .19, 3.565, pz, .018, .12, .018);
      roundedBox(M.leafLight, px + i * .19, 3.56, pz, .14, .08, .11, .025, soft);
      roundedBox(i ? M.lilac : M.butter, px + i * .19, 3.645, pz, .085, .07, .08, .02, soft);
    }
  }
  // A low water tank stands on the terrace, clear of the original rooftop room.
  const tx = f.bw * .31, tz = f.cz - .65;
  for (const dx of [-.16, .16]) box(M.dark, tx + dx, 3.25, tz, .055, .08, .43);
  cylinder(M.steel, tx, 3.57, tz, .255, .56, { seg: 10, res: 8 });
  for (const yy of [3.33, 3.81]) cylinder(M.pipe, tx, yy, tz, .266, .028, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 3.875, tz, .276, .05, { seg: 10, res: 8 });
  box(M.pipe, tx + .29, 3.45, tz, .1, .045, .045);
  box(M.pipe, tx + .33, 3.345, tz, .045, .25, .045);
}

function display(M, w, kind, B, alternate) {
  // Shallow room silhouettes sit behind the raised mullions, against flat jade glazing.
  box(M.wood, 0, -.46, .088, w, .035, .06);
  if (B && kind === 'culture' && !alternate) {
    for (const s of [-1, 1]) {
      box(M.dark, s * w * .29, -.22, .084, .33, .42, .034);
      cylinder(M.dark, s * w * .29, -.19, .109, .105, .022, { axis: 'z', seg: 12, res: 8 });
      cylinder(M.brass, s * w * .29, -.19, .124, .041, .01, { axis: 'z', seg: 8, res: 8 });
    }
    box(M.wood, 0, .105, .086, w * .9, .035, .05);
    for (const s of [-1, 1]) {
      box(M.lilac, s * w * .25, .3, .083, .31, .32, .028);
      box(M.cream, s * w * .25 - .03, .3, .107, .025, .2, .008);
      box(M.cream, s * w * .25 + .05, .35, .107, .13, .025, .008);
    }
  } else if (B && kind === 'training' && !alternate) {
    for (let i = -1; i <= 1; i++) {
      const x = i * w * .28;
      box([M.mint, M.lilac, M.sky][i + 1], x, -.27, .085, .23, .29, .028);
      box(M.cream, x, -.12, .085, .25, .035, .035);
      box(M.dark, x, -.29, .105, .16, .025, .008);
    }
    box(M.wood, 0, .1, .086, w * .9, .032, .05);
    for (const s of [-1, 1]) {
      cylinder(M.sky, s * w * .24, .265, .087, .095, .23, { seg: 8, res: 8 });
      cylinder(M.brass, s * w * .24, .391, .087, .06, .035, { seg: 8, res: 8 });
    }
  } else if (kind === 'culture' && !alternate) {
    for (let i = 0; i < 6; i++) {
      const h = .23 + i % 3 * .05, x = -w * .39 + i * w * .15;
      box([M.mint, M.lilac, M.clay, M.butter][(i + (B ? 1 : 0)) % 4], x, -.44 + h / 2, .085, w * .11, h, .035);
      box(M.cream, x, -.28, .109, w * .085, .018, .009);
    }
    box(M.wood, 0, .12, .086, w * .84, .032, .05);
    for (const s of [-1, 1]) {
      box(M.wood, s * w * .22, .34, .083, .37, .38, .032);
      box(s < 0 ? M.clay : M.lilac, s * w * .22, .34, .107, .31, .32, .012);
      face(M.mint, [[s * w * .22 - .13, .22, .115], [s * w * .22 + .13, .22, .115], [s * w * .22 + .015, .46, .115]]);
    }
  } else if (kind === 'culture') {
    for (const s of [-1, 1]) {
      box(M.dark, s * w * .3, -.21, .082, .25, .44, .034);
      cylinder(M.steel, s * w * .3, -.21, .111, .07, .012, { axis: 'z', seg: 10, res: 8 });
      cylinder(M.dark, s * w * .3, -.21, .12, .035, .01, { axis: 'z', seg: 8, res: 8 });
    }
    box(M.dark, 0, .21, .081, .55, .33, .034);
    box(B ? M.lilac : M.sky, 0, .22, .108, .46, .23, .014);
    box(M.dark, 0, -.015, .086, .045, .12, .04);
    box(M.wood, 0, -.08, .086, .65, .033, .06);
  } else if (!alternate) {
    for (let i = -1; i <= 1; i++) {
      cylinder([M.clay, M.butter, M.mint][i + 1], i * w * .28, -.25, .087, .13, .045, { axis: 'z', seg: 10, res: 8 });
      box(M.cream, i * w * .28, -.25, .12, .2, .016, .008);
    }
    box(M.wood, 0, .1, .087, w * .9, .03, .05);
    for (const s of [-1, 1]) {
      box(M.brass, s * w * .24, .24, .09, .045, .25, .035);
      box(M.brass, s * w * .24, .375, .09, .18, .06, .04);
      box(M.dark, s * w * .24, .14, .09, .15, .05, .05);
    }
  } else {
    box(M.wood, 0, -.07, .086, w * .88, .045, .06);
    for (let i = -1; i <= 1; i++) {
      const x = i * w * .27;
      box(i % 2 ? M.mint : M.sky, x, .12, .084, .28, .32, .034);
      box(M.dark, x, .17, .111, .2, .14, .015);
      for (const s of [-1, 1]) box(M.butter, x + s * .053, .18, .125, .027, .035, .008);
      box(M.dark, x, -.32, .083, .3, .18, .027);
      box(M.lilac, x, -.32, .105, .24, .13, .014);
    }
  }
}

function pane(M, x, y, z, w, h, facing, scene) {
  local(x, y, z, facing, () => {
    box(M.wall, 0, 0, .007, w - .025, h - .025, .014);
    box(M.glass, 0, 0, .07, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .05, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .05, w - .13, .065, .075);
    }
    if (scene) scene(w - .22);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), 0, .09, .065, h - .15, .012);
      box(M.pot, w * .2, -h / 2 + .13, .095, .12, .12, .025);
      box(M.leaf, w * .2, -h / 2 + .24, .097, .12, .15, .028);
    }
    box(M.trim, 0, 0, .15, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .15, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .11, w + .09, .07, .19);
  });
}

function entry(M, f, row, kind) {
  const x = row.entrance.x, z = f.front + .165;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected entrance direction');
  // Keep the original facade and its real door; catalog interaction coordinates are outside the model bounds.
  for (const s of [-1, 1]) box(M.trim, x + s * .4975, 1.065, f.front + .075, .065, 1.77, .15);
  box(M.trim, x, 1.9175, f.front + .075, .93, .065, .15);
  box(M.door, x, 1.005, z, .9, 1.65, .06);
  for (const yy of [.55, 1.5]) box(M.brass, x - .46, yy, z - .015, .075, .075, .035);
  for (const dx of [-.27, 0, .27]) box(M.brass, x + dx, 1.005, z + .039, .018, 1.45, .012);
  box(M.brass, x + .27, 1.02, z + .074, .025, .22, .024);
  for (const yy of [.93, 1.11]) box(M.brass, x + .27, yy, z + .054, .025, .022, .06);
  box(M.stone, x, .04, f.front + .18, .96, .08, .36);
  box(M.trim, x, .105, f.front + .3, .9, .05, .28);
  box(M.trim, x, .155, f.front + .16, .88, .05, .15);
  box(M.dark, x, .134, f.front + .32, .64, .008, .17);
  label(M.labels, [0, 72, 256, 32], x, .57, z + .034, .64, .08);
  const lampX = x + .7;
  box(M.dark, lampX, 1.72, f.front + .07, .16, .24, .14);
  box(M.lamp, lampX, 1.72, f.front + .15, .11, .15, .03);
  box(M.dark, lampX, 1.855, f.front + .095, .21, .035, .2);
  box(M.door, x - .7, 1.71, f.front + .025, .35, .15, .05);
  label(M.labels, [f.B ? 128 : 0, kind === 'culture' ? 0 : 36, 128, 36], x - .7, 1.71, f.front + .054, .33, .125);
  box(M.stone, x - .7, 1.3, f.front + .027, .35, .34, .054);
  label(M.labels, [0, 208, 256, 48], x - .7, 1.3, f.front + .059, .32, .25);
  // Original solid olive canopy: same width, depth, height and wall mounting.
  box(M.canopy, 0, 2.215, f.front + .45, .55 * f.bw, .13, 1);
  const edge = f.front + .95, canopyWidth = .55 * f.bw;
  box(M.canopy, 0, 2.11, edge - .018, canopyWidth, .08, .026);
  const stripes = Math.floor(canopyWidth / .27);
  for (let i = 0; i < stripes; i += 2) {
    const xx = -canopyWidth / 2 + (i + .5) * canopyWidth / stripes;
    box(M.trim, xx, 2.11, edge - .002, canopyWidth / stripes * .62, .066, .004);
  }
  for (const s of [-1, 1]) {
    box(M.door, s * .55 * f.bw * .4, 2.105, f.front + .17, .045, .09, .43);
    const arm = box(M.door, s * .55 * f.bw * .4, 2, f.front + .17, .035, .045, .44);
    transform(arm, { rotX: -28, about: [s * .55 * f.bw * .4, 2, f.front + .17] });
  }
  for (const s of [-1, 1]) box(M.dark, s * .6, 2.795, f.front + .045, .055, .3, .09);
  roundedBox(M.door, 0, 2.795, f.front + .13, 1.95, .75, .09, .022, soft);
  label(M.sign, [f.B ? 256 : 0, kind === 'culture' ? 0 : 128, 256, 128], 0, 2.795, f.front + .18, 1.86, .66, '+z', 512, 256);
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .12 * size, z, .135 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .235 * size, z, .147 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, .38 * size, z, .025, .3 * size, .025);
  for (let i = 0; i < 3; i++) {
    const y = (.4 + i * .085) * size;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x + (i - 1) * .055 * size, y, z, .23 * size, .19 * size, .19 * size, .06 * size, soft);
    transform(p, { rotY: i * 61, about: [x, y, z] });
  }
}

function bench(M, x, z, w = 1.3) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .185, z, .055, .37, .34);
    box(M.dark, x + s * w * .36, .54, z - .14, .04, .45, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .395, z - .12 + i * .12, w, .05, .095);
  for (let i = 0; i < 2; i++) box(M.wood, x, .6 + i * .105, z - .14, w, .08, .04);
}

function rear(M, f) {
  const x = -.27 * f.bw, z = f.back;
  box(M.door, x, 1.02, z - .05, .78, 1.68, .1);
  for (const s of [-1, 1]) box(M.trim, x + s * .42, 1.05, z - .045, .06, 1.74, .09);
  box(M.trim, x, 1.95, z - .045, .9, .06, .09);
  for (const dx of [-.24, 0, .24]) box(M.brass, x + dx, 1, z - .109, .018, 1.4, .018);
  box(M.brass, x - .25, 1.04, z - .14, .026, .17, .036);
  box(M.stone, x, .05, z - .1, .97, .1, .28);
  box(M.trim, x, .14, z - .065, .86, .08, .2);
  label(M.labels, [0, 104, 256, 32], x, 2.1, z - .006, .72, .12, '-z');
  pane(M, f.bw * .12, 1.65, z, 1.15, .9, '-z');
  box(M.dark, x - .64, 1.8, z - .05, .17, .24, .1);
  box(M.lamp, x - .64, 1.8, z - .111, .11, .16, .022);
  const acx = f.bw * .34, acy = 2.19;
  for (const s of [-1, 1]) {
    box(M.dark, acx + s * .29, acy - .26, z - .11, .04, .04, .22);
    box(M.dark, acx + s * .29, acy - .18, z - .027, .04, .18, .054);
  }
  roundedBox(M.trim, acx, acy, z - .1, .8, .47, .18, .025, soft);
  cylinder(M.dark, acx - .16, acy, z - .20, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, acx - .16, acy, z - .213, .052, .01, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, acx - .16, acy + i * .05, z - .22, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, acx + .23, acy - .14 + i * .067, z - .20, .18, .016, .012);
  box(M.trim, acx + .46, 1.96, z - .04, .04, .63, .08);
  box(M.pipe, 0, f.top - .07, z - .06, f.bw, .08, .1);
  for (const s of [-1, 1]) {
    const px = s * (f.bw / 2 - .13);
    cylinder(M.pipe, px, (f.top + .14) / 2, z - .075, .035, f.top - .14, { seg: 8, res: 8 });
    for (const yy of [.4, 1.5, 2.6]) box(M.dark, px, yy, z - .04, .095, .04, .08);
    box(M.pipe, px, .115, z - .13, .07, .07, .18);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .5 - i * .4, bz = z - .115;
    roundedBox(i ? M.door : M.canopy, bx, .25, bz, .31, .5, .2, .018, soft);
    box(M.dark, bx, .515, bz, .34, .03, .22);
    label(M.labels, [i * 128, 136, 128, 32], bx, .33, bz - .105, .25, .08, '-z');
  }
}

function neighborhood(M, f, kind) {
  const z = f.front + .5;
  bench(M, f.wx[1], z, 1.25);
  plant(M, f.left + .35, z + .12, .98);
  plant(M, f.right - .31, z + .12, .78);
  const poster = kind === 'culture' ? 0 : 128;
  // Side notice board is flush-mounted to the wall, with real shallow trim.
  box(M.wood, f.left - .035, 1.59, f.cz + .3, .07, 1.1, .91);
  label(M.posters, [f.B ? 128 : 0, poster, 128, 128], f.left - .076, 1.63, f.cz + .3, .78, .83, '-x');
  label(M.labels, [0, 168, 256, 40], f.left - .077, 1.145, f.cz + .3, .78, .12, '-x');
  for (const zz of [f.cz - .85, f.cz + .9]) pane(M, f.right, 1.55, zz, 1.05, 1.1, '+x');
  // Small door-side club notice, separate from the clean glass panes.
  const x = f.wx[0];
  box(M.wood, x, .35, f.front + .04, .7, .3, .08);
  label(M.labels, [0, 168, 256, 40], x, .35, f.front + .086, .63, .17);
}

export default async function make(row) {
  const f = form(row), kind = row.short.includes('-04-') ? 'culture' : 'training';
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('upper', [.96, .885, .7, 1]); add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]); add('roof', [.12214, .17789, .20156, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', f.B ? [.10, .17, .29, 1] : [.13843, .26225, .22697, 1]);
  add('canopy', [.28315, .36625, .18116, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('dark', rgba(P.charcoal, .38)); add('steel', rgba(P.steel, .45)); add('pipe', rgba(P.teal, .43));
  add('curtain', rgba(f.B ? P.lilac : P.peach)); add('pot', rgba(P.clay, .76));
  add('leaf', rgba(P.sage, .36)); add('leafLight', rgba(P.mint, .49));
  add('cream', rgba(P.cream)); add('lamp', rgba(P.butter));
  for (const c of ['mint', 'lilac', 'clay', 'butter', 'sky']) add(c, rgba(P[c], .83));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('posters', [1, 1, 1, 1], { texture: 2 }); add('wood', [1, 1, 1, 1], { texture: 3 });
  box(M.stone, 0, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  roof(M, f, row);
  for (let i = 0; i < 2; i++) pane(M, f.wx[i], 1.44, f.front, f.ww, 1.78, '+z', w => display(M, w, kind, f.B, i === 1));
  entry(M, f, row, kind); rear(M, f); neighborhood(M, f, kind);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
