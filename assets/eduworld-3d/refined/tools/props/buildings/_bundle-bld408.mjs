import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld408-art.mjs';

const rgb = c => [...c.map(v => v / 255), 1];

function local(x, y, z, facing, draw) {
  const first = allParts().length;
  draw();
  for (const part of allParts().slice(first)) {
    transform(part, { rotY: { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing], move: [x, y, z] });
  }
}

function label(M, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256, (u + rw) / 256, v / 256, u / 256, v / 256];
}

function window(M, x, y, z, w, h, facing, variant = 0) {
  local(x, y, z, facing, () => {
    // Original opaque jade glass, without glass textures or coplanar overlays.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
      // Curtain edges and small interior objects are separate, recessed in the reveal.
      decal(M.curtain, s * (w / 2 - .102), .006, .108, .052, h - .17, '+z');
    }
    box(M.trim, 0, 0, .103, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .103, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    const side = variant % 2 ? -1 : 1;
    box(M.pot, side * .12, -h / 2 + .12, .109, .09, .11, .014);
    box(M.leaf, side * .12, -h / 2 + .22, .111, .035, .14, .012);
    for (const s of [-1, 1]) decal(M.leaf, side * .12 + s * .029, -h / 2 + .23 + s * .015, .118, .058, .027, '+z');
    if (variant % 3 === 0) for (let i = 0; i < 3; i++) {
      box(i === 1 ? M.clay : M.door, -.15 + i * .038, -h / 2 + .11, .11, .026, .1 + i * .025, .014);
    }
  });
}

function plant(M, x, z, scale = 1, floor = 0) {
  const r = .12 * scale;
  cylinder(M.pot, x, floor + .115 * scale, z, r, .23 * scale, { seg: 8, res: 10 });
  cylinder(M.clay, x, floor + .222 * scale, z, r + .012 * scale, .04 * scale, { seg: 8, res: 10 });
  cylinder(M.soil, x, floor + .246 * scale, z, r * .83, .012, { seg: 8, res: 10 });
  roundedBox(M.leaf, x, floor + .4 * scale, z, .09 * scale, .34 * scale, .085 * scale, .025 * scale, { seg: 1, res: 10 });
  for (const s of [-1, 1]) {
    box(M.leaf, x + s * .07 * scale, floor + (.35 + s * .02) * scale, z, .12 * scale, .055 * scale, .055 * scale);
    roundedBox(M.leaf, x + s * .105 * scale, floor + (.4 + s * .02) * scale, z, .06 * scale, .15 * scale, .06 * scale, .018 * scale, { seg: 1, res: 10 });
  }
}

function bench(M, x, z, w = .78, floor = 0) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .34, floor + .16, z, .045, .32, .22);
    box(M.metal, x + s * w * .34, floor + .44, z - .095, .032, .35, .032);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .335, z - .085 + i * .085, w, .035, .065);
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + .47 + i * .085, z - .1, w, .06, .035);
}

function entry(M, row, f, kind) {
  const x = row.entrance.x, z = row.entrance.z, wall = f.front;
  // The outward leaf surface is exactly the catalog entrance, not the roof edge.
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .4, .94, (wall + z) / 2, .08, 1.52, z - wall + .05);
    box(M.brass, x + s * .216, .88, z + .009, .018, 1.2, .012);
  }
  box(M.trim, x, 1.665, (wall + z) / 2, .88, .07, z - wall + .05);
  box(M.brass, x, .88, z + .009, .018, 1.2, .012);
  box(M.brass, x + .235, .91, z + .045, .025, .16, .035);
  for (const y of [.845, .975]) box(M.brass, x + .235, y, z + .025, .025, .022, .04);
  box(M.plinth, x, .04, z + .04, .9, .08, .28);
  box(M.trim, x, .1, z + .16, .9, .08, .28);
  box(M.metal, x, .149, z + .09, .61, .018, .16);
  // A small attached canvas shade fits below the existing parapet.
  box(M.awning, x, 1.78, wall + .17, 1.06, .06, .34);
  box(M.awning, x, 1.731, wall + .326, 1.06, .07, .028);
  for (const s of [-1, 1]) box(M.wood, x + s * .435, 1.7, wall + .08, .035, .15, .16);
  roundedBox(M.wood, x, 1.98, wall + .03, 1.39, .245, .06, .012, { seg: 1, res: 10 });
  label(M, x, 1.98, wall + .063, 1.3, .21, [0, kind * 48, 256, 48]);
  const lx = x + .55;
  box(M.metal, lx, 1.54, wall + .05, .13, .21, .1);
  box(M.light, lx, 1.54, wall + .111, .085, .135, .018);
  box(M.metal, lx, 1.66, wall + .07, .17, .035, .14);
  box(M.trim, x - .56, 1.56, wall + .025, .28, .16, .05);
  label(M, x - .56, 1.56, wall + .053, .25, .135, [kind * 128, 100, 128, 46]);
  box(M.awning, x - .56, 1.04, wall + .065, .22, .27, .13);
  box(M.metal, x - .56, 1.12, wall + .135, .16, .018, .012);
  label(M, x - .56, 1.0, wall + .135, .2, .07, [0, 150, 128, 34]);
}

function flatRoof(M, x, z, w, d, eave, upper = false) {
  box(upper ? M.upperRoof : M.roof, x, eave + .065, z, w + .4, .13, d + .4);
  for (const s of [-1, 1]) {
    box(M.parapet, x + s * (w / 2 + .2), eave + .14, z, .1, .28, d + .4);
    box(M.parapet, x, eave + .14, z + s * (d / 2 + .2), w + .4, .28, .1);
  }
}

function drain(M, x, back, top, bottom = .18) {
  cylinder(M.pipe, x, (top + bottom) / 2, back - .055, .025, top - bottom, { seg: 8, res: 10 });
  for (const y of [bottom + .26, top - .2]) box(M.metal, x, y, back - .028, .07, .032, .056);
  cylinder(M.pipe, x, top - .015, back - .025, .025, .1, { axis: 'z', seg: 8, res: 10 });
  cylinder(M.pipe, x, bottom, back - .085, .025, .11, { axis: 'z', seg: 8, res: 10 });
}

function utilities(M, f, kind) {
  // The back-mounted unit fits the existing rear projection, between the windows.
  const z = f.back, y = 1.7;
  for (const x of [-.22, .22]) box(M.metal, x, y - .2, z - .08, .04, .035, .16);
  roundedBox(M.trim, 0, y, z - .085, .66, .36, .17, .018, { seg: 1, res: 10 });
  cylinder(M.metal, .13, y, z - .181, .127, .014, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.pipe, .13, y, z - .191, .043, .014, { axis: 'z', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(M.pipe, -.21, y - .11 + i * .055, z - .178, .15, .016, .014);
  box(M.trim, -.39, y + .1, z - .035, .035, .48, .07);
  for (const s of [-1, 1]) drain(M, s * (f.w / 2 - .32), z, 2.25);
  for (let i = 0; i < 2; i++) {
    const x = -.21 + i * .42;
    box(i ? M.awning : M.door, x, .2, z - .09, .3, .4, .18);
    box(M.metal, x, .417, z - .09, .32, .035, .2);
    label(M, x, .28, z - .185, .25, .085, [128, 150, 128, 34], '-z');
  }
  if (kind === 0) {
    // A compact water tank is on the lower roof, well below the upper parapet.
    const x = 1.8, zz = -.96;
    for (const dx of [-.14, .14]) box(M.metal, x + dx, 2.35, zz, .045, .08, .3);
    cylinder(M.tank, x, 2.65, zz, .24, .52, { seg: 12, res: 10 });
    for (const yy of [2.43, 2.86]) cylinder(M.pipe, x, yy, zz, .249, .028, { seg: 12, res: 10 });
    cylinder(M.tank, x, 2.926, zz, .11, .032, { seg: 12, res: 10 });
    cylinder(M.pipe, x + .18, 2.48, zz + .12, .025, .35, { seg: 8, res: 10 });
    box(M.trim, x, 2.65, zz + .239, .19, .11, .018);
    label(M, x, 2.65, zz + .251, .17, .075, [128, 190, 128, 36]);
    cylinder(M.brass, x + .18, 2.39, zz + .2, .022, .16, { axis: 'z', seg: 8, res: 10 });
    box(M.door, x + .18, 2.415, zz + .23, .09, .018, .025);
    for (const x of [-1.0, -.45]) {
      box(M.pipe, x, 4.155, -1.15, .18, .05, .18);
      box(M.trim, x, 4.198, -1.15, .25, .035, .25);
    }
  } else {
    // Retain the original 0.3 x 0.35 chimney, including its exact 3.05 m top.
    box(M.wall, -1, 2.625, -.67, .3, .63, .35);
    box(M.metal, -1, 2.965, -.67, .265, .05, .315);
    box(M.wall, -1, 3.02, -.67, .3, .06, .35);
    for (const xx of [-1.13, -.87]) box(M.wall, xx, 2.965, -.67, .04, .05, .35);
    for (const x of [.45, .88]) {
      box(M.pipe, x, 2.345, -.85, .16, .07, .18);
      box(M.trim, x, 2.4, -.85, .23, .04, .25);
    }
  }
}

function terrace(M) {
  // These are the source pergola's four 10 cm posts and eight separate 7.5 cm slats.
  for (const x of [.15, 1.85]) for (const z of [.755, 1.455]) box(M.timber, x, 2.48, z, .1, .34, .1);
  // Comparison pass 2: the intermediate slats need continuous supporting crossbeams.
  for (const z of [.755, 1.455]) box(M.timber, 1, 2.625, z, 1.8, .05, .1);
  for (let i = 0; i < 8; i++) box(M.wood, .15 + i * 1.7 / 7, 2.7, 1.105, .075, .1, .88);
  for (const x of [.15, 1.85]) for (const z of [.755, 1.455]) box(M.brass, x, 2.455, z + .054, .035, .035, .012);
  plant(M, 1.1, -.55, .7, 2.31);
  bench(M, 1.53, .04, .73, 2.31);
}

function earthBankDetails(M) {
  // The bank copings and inset courses remain inside the original bank envelope.
  for (const s of [-1, 1]) {
    box(M.earthCap, s * 2.15, 1.38, -.32, .65, .04, 3.3);
    for (const y of [.36, .7, 1.04]) box(M.earthJoint, s * 2.15, y, 1.332, .61, .012, .004);
  }
  // A tap fixed to the left bank, with its pipe meeting the bank face.
  cylinder(M.brass, -2.15, .55, 1.38, .024, .1, { axis: 'z', seg: 8, res: 10 });
  cylinder(M.brass, -2.15, .519, 1.425, .024, .08, { seg: 8, res: 10 });
  box(M.door, -2.15, .58, 1.385, .1, .018, .027);
  plant(M, -2.15, 1.45, .65);
}

function form(row, kind) {
  // Source wall-to-roof offsets also recover the unusual inset catalog entrances.
  const w = kind === 0 ? row.w - .5 : row.w - .85, d = row.d - (kind === 0 ? .69 : .74);
  const front = row.entrance.z - .14, z = front - d / 2;
  return { w, d, z, front, back: z - d / 2 };
}

export async function makeDry(row, kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 0 ? [.80, .64, .40, 1] : [.82, .66, .42, 1]); // warm tan, as in the original (main review)
  add('trim', [.9473, .8714, .7084, 1]);
  add('parapet', [.96, .885, .7, 1]);
  add('plinth', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]);
  add('upperRoof', [.7084, .5711, .3663, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('door', kind === 0 ? [.1384, .2623, .227, 1] : [.11, .285, .255, 1]);
  add('brass', [.6172, .402, .1651, 1]);
  add('timber', [.314, .1356, .063, 1]);
  add('earth', [.5776, .3185, .1845, 1]);
  add('earthCap', [.63, .36, .22, 1]);
  add('earthJoint', [.49, .265, .15, 1]);
  add('wood', [1, 1, 1, 1], { texture: 1 });
  add('art', [1, 1, 1, 1], { texture: 0 });
  add('curtain', rgb(P.cream)); add('pot', rgb(P.clay)); add('clay', rgb(P.peach));
  add('leaf', [.19, .36, .19, 1]); add('soil', [.15, .09, .04, 1]);
  add('metal', [.14, .17, .16, 1]); add('pipe', [.31, .36, .34, 1]);
  add('light', rgb(P.butter)); add('tank', [.28, .4, .38, 1]);
  add('awning', kind === 0 ? [.24, .37, .28, 1] : [.55, .26, .13, 1]);
  const f = form(row, kind);
  box(M.plinth, 0, .1, f.z, f.w + .15, .16, f.d + .15);
  box(M.wall, 0, 1.18, f.z, f.w, 2, f.d);
  for (const s of [-1, 1]) {
    window(M, s * f.w * .28, 1.185, f.front, .77, .91, '+z', s + 1);
    window(M, s * f.w * .25, 1.22, f.back, .73, .78, '-z', s + 2);
    for (const [i, z] of [f.z - f.d * .27, f.z + f.d * .27].entries()) window(M, s * f.w / 2, 1.145, z, .73, .83, s > 0 ? '+x' : '-x', i);
  }
  flatRoof(M, 0, f.z, f.w, f.d, 2.18);
  entry(M, row, f, kind);
  if (kind === 0) {
    const w = f.w - 2, d = f.d - 1.1, x = -.7, z = f.z - .5;
    box(M.plinth, x, 2.27, z, w + .15, .16, d + .15);
    box(M.wall, x, 3.175, z, w, 1.65, d);
    for (const s of [-1, 1]) {
      window(M, x + s * w * .28, 3.355, z + d / 2, .662, .91, '+z', s + 2);
      window(M, x + s * w * .25, 3.39, z - d / 2, .662, .78, '-z', s + 3);
      for (const [i, zz] of [z - d * .27, z + d * .27].entries()) window(M, x + s * w / 2, 3.315, zz, .55, .83, s > 0 ? '+x' : '-x', i + 1);
    }
    flatRoof(M, x, z, w, d, 4, true);
    terrace(M);
  } else {
    // Preserve both complete, warm earth-insulation banks; the lower side windows stay occluded.
    for (const s of [-1, 1]) box(M.earth, s * (row.w / 2 - .325), .68, -.32, .65, 1.36, 3.3);
    earthBankDetails(M);
  }
  utilities(M, f, kind);
  plant(M, -.72, row.entrance.z + .13, .72);
  plant(M, kind === 0 ? 2.06 : 1.73, row.entrance.z + .1, .82);
  bench(M, -1.55, f.front + .22, kind === 0 ? .86 : .72);
  // Comparison pass 1: the default .55 bake darkened the cream walls and slate roofs.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
