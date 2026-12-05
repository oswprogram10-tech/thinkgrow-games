import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld239-art.mjs';

const rgb = (c, k = 1) => [...c.map(n => n / 255 * k), 1];
const normal = a => {
  const len = Math.hypot(...a);
  if (len < 1e-9) throw new Error('Degenerate architectural face');
  return a.map(n => n / len);
};

// Dimensions measured from both originals. All overall extents derive from the catalog row.
export function form(row, B) {
  const cx = B ? -.06 : 0, cz = B ? -.7525 : -.6125;
  const bw = row.w - (B ? .27 : .4), bd = row.d - (B ? 1.895 : 1.625);
  const entryW = bw * (B ? .6 : .45), entryD = B ? 1.5 : .95;
  const x = row.entrance.x, wallZ = row.entrance.z - .2;
  return { cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2, front: cz + bd / 2, back: cz - bd / 2,
    top: B ? 3.98 : 3.53, x, wallZ, entryW, entryD, entryZ: wallZ - entryD / 2,
    windowX: [x - entryW * .3, x + entryW * .3], glassW: entryW * .23,
    sideZ: [-.3, 0, .3].map(v => cz + v * bd), sideW: bd * .17 };
}

function face(material, vertices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((n, i) => n - a[i]), v = c.map((n, i) => n - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(v => [v[0], v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p); return p;
}

function atlas(m, x, y, z, w, h, facing, rect) {
  const p = decal(m, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function localAt(x, y, z, facing, callback) {
  const first = allParts().length;
  callback();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(first)) transform(p, { rotY, move: [x, y, z] });
}

function pane(M, x, y, z, gw, gh, facing, B, display = false) {
  localAt(x, y, z, facing, () => {
    // Flat original green glass; the independent 65 mm rails and 35 mm mullions sit ahead of it.
    box(M.glass, 0, 0, .087, gw, gh, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (gw / 2 + .0325), 0, .04, .065, gh + .13, .075);
      box(M.trim, 0, s * (gh / 2 + .0325), .04, gw, .065, .075);
    }
    box(M.trim, 0, 0, .113, .035, gh, .024);
    box(M.trim, 0, -.0475, .113, gw, .035, .024);
    box(M.trim, 0, -gh / 2 - .07, .1, gw + .22, .07, .19);
    if (display) {
      for (const s of [-1, 1]) {
        const xx = s * gw * .245, width = gw * .35;
        box(s < 0 ? M.accent : M.blue, xx, -.12, .113, width, .55, .014);
        box(M.dark, xx, .006, .124, width * .85, .23, .008);
        box(s < 0 ? M.screen : M.gold, xx, .018, .131, width * .66, .12, .006);
        box(M.dark, xx - width * .12, .033, .139, width * .18, .026, .006);
        box(M.trim, xx + width * .14, .001, .139, width * .12, .025, .006);
        box(M.gold, xx - width * .14, -.155, .131, .022, .07, .008);
        box(M.trim, xx, -.20, .13, width * .85, .027, .01);
        box(M.dark, xx, -.30, .126, width * .72, .025, .008);
      }
      box(M.wood, 0, -gh / 2 + .05, .112, gw - .07, .033, .018);
    } else {
      for (const s of [-1, 1]) box(B ? M.accent : M.gold, s * (gw / 2 - .045), 0, .11, .055, gh - .08, .008);
      box(M.dark, -.16, -.14, .114, .25, .20, .01);
      box(M.screen, -.16, -.13, .124, .17, .11, .006);
      box(M.wood, 0, -gh / 2 + .035, .111, gw - .10, .035, .018);
    }
  });
}

function roof(M, f, row, B) {
  if (!B) {
    box(M.roof, f.cx, 3.595, f.cz, f.bw + .3, .13, f.bd + .3);
    for (const s of [-1, 1]) {
      box(M.wall, f.cx + s * (f.bw / 2 + .15), (3.53 + row.h) / 2, f.cz, .1, row.h - 3.53, f.bd + .3);
      box(M.wall, f.cx, (3.53 + row.h) / 2, f.cz + s * (f.bd / 2 + .15), f.bw + .3, row.h - 3.53, .1);
    }
    const vx = f.cx - 1.9, vz = f.cz - .85;
    box(M.dark, vx, 3.68, vz, .72, .04, .52);
    box(M.steel, vx, 3.735, vz, .62, .07, .42);
    for (let i = 0; i < 4; i++) box(M.dark, vx - .21 + i * .14, 3.774, vz, .05, .008, .29);
    return;
  }
  const w = row.w - .17, d = row.d - 1.595, x0 = f.cx - w / 2, x1 = f.cx + w / 2;
  const z0 = f.cz - d / 2, z1 = f.cz + d / 2, e = 3.98, ridge = 4.83;
  // Both roof slopes and the dark triangular ends retain the original low gable and x-axis ridge.
  face(M.roof, [[x0, e, z1], [x1, e, z1], [x1, ridge, f.cz], [x0, ridge, f.cz]]);
  face(M.roof, [[x1, e, z0], [x0, e, z0], [x0, ridge, f.cz], [x1, ridge, f.cz]]);
  face(M.roof, [[x0, 3.88, z0], [x0, 3.88, z1], [x0, e, z1], [x0, ridge, f.cz], [x0, e, z0]]);
  face(M.roof, [[x1, 3.88, z1], [x1, 3.88, z0], [x1, e, z0], [x1, ridge, f.cz], [x1, e, z1]]);
  for (const s of [-1, 1]) box(M.roof, f.cx, 3.93, f.cz + s * d / 2, w, .12, .09);
  cylinder(M.roof, f.cx, row.h - .05, f.cz, .05, w, { axis: 'x', seg: 12, res: 20 });
  // Preserve only the original vent's visible low hood above the sloping roof.
  // Its leading edge meets the roof, instead of raising the box above the ridge silhouette.
  const vx = f.cx - f.bw * .32, vz = f.cz - f.bd * .22, vd = .585;
  const roofY = z => ridge - Math.abs(z - f.cz) * (ridge - e) / (d / 2);
  const b = vz - vd / 2, upper = 4.5;
  const fr = f.cz - (ridge - upper) * (d / 2) / (ridge - e);
  face(M.trim, [[vx + .45, roofY(b), b], [vx - .45, roofY(b), b], [vx - .45, upper, b], [vx + .45, upper, b]]);
  for (const s of [-1, 1]) {
    const vertices = [[vx + s * .45, roofY(b), b], [vx + s * .45, upper, fr], [vx + s * .45, upper, b]];
    face(M.trim, s < 0 ? vertices : vertices.reverse());
  }
  box(M.trim, vx, upper, (b + fr) / 2, .9, .02, fr - b);
  for (let i = 0; i < 2; i++) box(M.dark, vx, upper - .04 - .035 * i, b - .004, .71, .018, .008);
}

function door(M, f, row, B) {
  const { x, z } = row.entrance, fw = .88, fh = 1.52, bottom = .18;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (fw / 2 - .0325), bottom + fh / 2, z - .035, .065, fh, .14);
  }
  box(M.trim, x, bottom + fh - .0325, z - .035, fw - .13, .065, .14);
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const dx of [-.216, 0, .216]) box(M.gold, x + dx, .88, z + .009, .018, 1.2, .012);
  box(M.gold, x + .22, .9, z + .04, .027, .18, .035);
  for (const yy of [.84, .96]) box(M.gold, x + .22, yy, z + .022, .025, .02, .044);
  box(M.plinth, x, .04, z - .02, .9, .08, .28);
  box(M.plinth, x, .1, z + .1, .9, .08, .28);
  box(M.trim, x, .155, z + .035, .82, .03, .15);
  box(M.dark, x, .145, z + .125, .59, .009, .18);
  atlas(M.labels, x - .1, 1.21, z + .018, .31, .10, '+z', [0, 40, 128, 40]);
  const lx = x + .56, ly = 1.8;
  box(M.dark, lx, ly, f.wallZ + .07, .16, .24, .14);
  box(M.lamp, lx, ly, f.wallZ + .147, .105, .17, .018);
  box(M.gold, lx, ly + .13, f.wallZ + .085, .19, .035, .18);
  atlas(M.labels, x - .58, 1.85, f.wallZ + .012, .31, .105, '+z', [B ? 128 : 0, 0, 128, 40]);
}

function entrance(M, f, row, B) {
  box(M.plinth, f.x, .1, f.entryZ, f.entryW + .15, .16, f.entryD + .15);
  box(M.trim, f.x, 1.23, f.entryZ, f.entryW, 2.1, f.entryD);
  box(M.roof, f.x, 2.345, f.entryZ, f.entryW + .4, .13, f.entryD + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.x + s * (f.entryW / 2 + .2), 2.42, f.entryZ, .1, .28, f.entryD + .4);
    box(M.wall, f.x, 2.42, f.entryZ + s * (f.entryD / 2 + .2), f.entryW + .4, .28, .1);
  }
  const canopyW = f.entryW + .25, canopyFront = row.d / 2;
  box(M.canopy, f.x, 2.115, canopyFront - .35, canopyW, .13, .7);
  for (let i = 0; i < Math.floor(canopyW / .25); i++) {
    box(M.gold, f.x - canopyW / 2 + .13 + i * .25, 2.094, canopyFront - .006, .055, .065, .012);
  }
  // The standing green sign and its original central cream roundel stay above the entrance roof.
  for (const s of [-1, 1]) box(M.dark, f.x + s * .68, 2.63, row.entrance.z - .13, .035, .69, .035);
  box(M.door, f.x, 2.695, row.entrance.z - .12, 1.8, .75, .09);
  cylinder(M.trim, f.x, 2.69, row.entrance.z - .0275, .2279, .035, { axis: 'z', seg: 16, res: 20 });
  box(M.door, f.x, 2.69, row.entrance.z - .005, .24, .12, .014);
  box(M.trim, f.x - .066, 2.69, row.entrance.z + .006, .07, .022, .01);
  box(M.trim, f.x - .066, 2.69, row.entrance.z + .007, .022, .07, .01);
  for (const s of [-1, 1]) cylinder(M.accent, f.x + .058 + (s + 1) * .025, 2.69 + s * .024, row.entrance.z + .006, .016, .012, { axis: 'z', seg: 8, res: 20 });
  const invader = ['0100010', '0011100', '0111110', '1101011', '1111111', '1010101', '0010100'];
  for (const s of [-1, 1]) for (let j = 0; j < invader.length; j++) {
    // Join consecutive lit pixels into one cheap box. The back touches the standing sign.
    const pattern = invader[j];
    for (let i = 0; i < pattern.length;) {
      if (pattern[i] === '0') { i++; continue; }
      const start = i;
      while (i < pattern.length && pattern[i] === '1') i++;
      box(s < 0 ? M.gold : M.accent, f.x + s * .56 + ((start + i - 1) / 2 - 3) * .039,
        2.79 - j * .039, row.entrance.z - .069, (i - start) * .039, .039, .012);
    }
  }
  decal(M.sign, f.x, 2.425, f.wallZ + .255, Math.min(f.entryW + .16, 3.5), .23, '+z');
  for (const wx of f.windowX) pane(M, wx, 1.165, f.wallZ, f.glassW, 1.1, '+z', B, true);
  door(M, f, row, B);
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .205, z, .06, .41, .31);
    box(M.dark, x + s * width * .36, .54, z - .14, .045, .53, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .435, z - .12 + i * .105, width, .055, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, .65 + i * .11, z - .15, width, .075, .035);
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .15 * size, z, .16 * size, .3 * size, { seg: 8, res: 20 });
  cylinder(M.gold, x, .285 * size, z, .17 * size, .035 * size, { seg: 8, res: 20 });
  box(M.dark, x, .46 * size, z, .027, .35 * size, .027);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, yy = (.4 + i * .055) * size;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .09 * size, yy, z + Math.sin(a) * .07 * size,
      .20 * size, .09 * size, .12 * size, .035 * size, { seg: 1, res: 10 });
    transform(p, { rotY: a * 180 / Math.PI, rotZ: i % 2 ? 22 : -22, about: [x, yy, z] });
  }
}

function bin(M, x, z, B) {
  // The two original turquoise cylinders keep their 22 cm radius and 1.1 m body height.
  cylinder(M.dark, x, .075, z, .20, .15, { seg: 10, res: 20 });
  cylinder(M.teal, x, .7, z, .22, 1.1, { seg: 12, res: 20 });
  cylinder(M.door, x, 1.26, z, .22, .035, { seg: 12, res: 20 });
  box(M.dark, x, 1.09, z + .215, .21, .065, .016);
  atlas(M.labels, x, .72, z + .223, .22, .08, '+z', [128, 40, 128, 40]);
}

function rear(M, f, row, B) {
  const x = f.cx + f.bw * .18, z = f.back;
  localAt(x, 0, z, '-z', () => {
    for (const s of [-1, 1]) box(M.trim, s * .39, 1.02, .04, .065, 1.75, .08);
    box(M.trim, 0, 1.865, .04, .845, .065, .08);
    box(M.door, 0, .98, .064, .71, 1.66, .05);
    box(M.steel, -.23, 1.04, .102, .026, .15, .035);
    box(M.plinth, 0, .06, .07, .93, .12, .14);
    box(M.trim, 0, .135, .04, .81, .03, .08);
    for (let i = 0; i < 4; i++) box(M.dark, 0, .41 + i * .045, .095, .4, .02, .01);
    atlas(M.labels, 0, 2.075, .009, .55, .1375, '+z', [0, 80, 256, 40]);
    box(M.dark, .62, 1.79, .055, .14, .2, .11);
    box(M.lamp, .62, 1.79, .117, .095, .13, .014);
  });
  for (const sx of [-1, 1]) {
    const xx = f.cx + sx * (f.bw / 2 - .12), zz = f.back - .06, top = B ? 3.91 : 3.65;
    cylinder(M.pipe, xx, (top + .13) / 2, zz, .03, top - .13, { seg: 8, res: 20 });
    for (const yy of [.45, 1.7, 2.95]) box(M.dark, xx, yy, f.back - .029, .085, .04, .058);
    cylinder(M.pipe, xx, .13, f.back - .085, .03, .11, { axis: 'z', seg: 8, res: 20 });
  }
}

function utilities(M, f, row, B) {
  const x = f.right - .53, y = B ? 3.2 : 1.58, z = f.front;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .27, y - .25, z + .12, .045, .04, .24);
    box(M.dark, x + s * .27, y - .2, z + .025, .045, .16, .05);
  }
  roundedBox(M.trim, x, y, z + .15, .78, .46, .26, .025, { seg: 1, res: 10 });
  cylinder(M.dark, x - .14, y, z + .287, .16, .015, { axis: 'z', seg: 12, res: 20 });
  cylinder(M.steel, x - .14, y, z + .299, .06, .012, { axis: 'z', seg: 8, res: 20 });
  for (let i = 0; i < 5; i++) box(M.steel, x + .23, y - .13 + i * .065, z + .287, .19, .023, .016);
  box(M.pipe, x + .39, y - .27, z + .06, .035, .59, .04);
  box(M.pipe, x + .2, y - .55, z + .06, .4, .035, .04);
  rear(M, f, row, B);
}

function tokenCabinet(M, x, z) {
  roundedBox(M.accent, x, .59, z, .46, 1.18, .32, .035, { seg: 1, res: 10 });
  box(M.dark, x, .76, z + .168, .35, .62, .016);
  atlas(M.labels, x, .91, z + .18, .32, .18, '+z', [0, 120, 128, 72]);
  box(M.gold, x + .09, .65, z + .183, .023, .13, .012);
  box(M.steel, x, .46, z + .188, .23, .07, .025);
  box(M.dark, x, .15, z + .17, .34, .08, .015);
  for (const s of [-1, 1]) box(M.dark, x + s * .16, .04, z, .05, .08, .22);
}

export default async function make(row) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.90, .754, .49, 1] : [.8632, .7758, .6038, 1]);
  add('trim', B ? [.96, .846, .644, 1] : [.9473, .8714, .7084, 1]);
  add('plinth', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]);
  add('canopy', B ? [.22, .395, .235, 1] : [.2831, .3663, .1812, 1]);
  add('door', B ? [.075, .17, .285, 1] : [.1384, .2623, .227, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('teal', [.1912, .5333, .5029, 1]);
  add('gold', [.66, .44, .147, 1]);
  add('accent', rgb(B ? [211, 94, 57] : [222, 164, 51]));
  add('blue', rgb(B ? [62, 105, 157] : [66, 145, 137]));
  add('screen', rgb([91, 207, 173])); add('dark', rgb(P.charcoal, .38));
  add('steel', rgb(P.steel, .48)); add('pipe', rgb(P.teal, .56));
  add('lamp', rgb(P.butter)); add('pot', rgb(P.clay, .82));
  add('leaf', rgb(P.sage.map((v, i) => v * [.30, .60, .28][i])));
  add('leafLight', rgb(P.mint.map((v, i) => v * [.39, .64, .34][i])));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('brick', [1, 1, 1, 1], { texture: 3 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  // Only the low skirt uses brick: the large original cream walls stay flat and clean.
  box(M.brick, f.cx, .29, f.cz, f.bw + .014, .22, f.bd + .014, { uv: 1.8 });
  roof(M, f, row, B);
  entrance(M, f, row, B);
  for (const z of f.sideZ) pane(M, f.right, 2.39, z, f.sideW, .65, '+x', B);
  box(M.door, f.right + .016, 1.44, f.cz, .032, .45, 1.8);
  atlas(M.labels, f.right + .038, 1.44, f.cz, 1.72, .39, '+x', [0, 192, 256, 64]);
  const binZ = f.front + .3;
  const binX = f.bw * .35;
  if (!B) bin(M, f.cx - binX, binZ, B);
  bin(M, f.cx + binX, binZ, B);
  utilities(M, f, row, B);
  if (B) {
    bench(M, f.right - .7, 2.77, 1.05);
    tokenCabinet(M, 1.46, f.front + .25);
    plant(M, .51, 3.01, .8);
  } else {
    bench(M, 2.34, 2.88, 1.12);
    plant(M, -2.38, 2.91, 1.1);
    plant(M, 3.08, 2.90, .7);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
