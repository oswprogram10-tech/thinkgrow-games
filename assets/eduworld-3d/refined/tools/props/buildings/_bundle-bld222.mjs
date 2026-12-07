import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld222-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const normal = a => { const l = Math.hypot(...a); return a.map(v => v / l); };

// Measured source proportions, including the offset hall under B's long entrance roof.
function form(row) {
  const B = row.h > 5, bw = row.w - .5;
  const back = -row.d / 2 + .25;
  const front = B ? row.entrance.z - 1.05 : row.d / 2 - .875;
  const bd = front - back, cz = (front + back) / 2;
  return { B, bw, bd, cz, back, front, eave: B ? 3.68 : 3.38,
    pw: bw * .78, columnX: [-.3, -.1, .1, .3].map(k => k * bw),
    upper: { x: -.23 * bw, z: cz - .12 * bd, w: .42 * bw, d: .62 * bd } };
}

function face(material, vertices, uv = 1) {
  const [a, b, c] = vertices, ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
  const n = normal([ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function print(M, rect, x, y, z, w, h, facing = '+z', sign = false) {
  const p = decal(sign ? M.signs : M.labels, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, k) => k % 2 ? (v + n * rh) / 256 : (u + n * rw) / (sign ? 512 : 256));
  return p;
}

function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing], move: [x, y, z] });
}

function hipRoof(M, x, e, z, w, d, h) {
  const fl = [x - w / 2, e, z + d / 2], fr = [x + w / 2, e, z + d / 2];
  const bl = [x - w / 2, e, z - d / 2], br = [x + w / 2, e, z - d / 2];
  const rl = [x - w / 4, e + h, z], rr = [x + w / 4, e + h, z];
  face(M.roof, [fl, fr, rr, rl], 2); face(M.roof, [br, bl, rl, rr], 2);
  face(M.roof, [bl, fl, rl], 2); face(M.roof, [fr, br, rr], 2);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, e, z + s * d / 2, w + .10, .12, .10);
    box(M.roofEdge, x + s * w / 2, e, z, .10, .12, d - .10);
  }
  // A fine ridge cap terminates below the original ridge's exact height.
  box(M.roofEdge, x, e + h - .012, z, w / 2, .024, .045);
}

function windowAt(M, x, y, z, w, h, facing = '+z', scene = 0) {
  local(x, y, z, facing, () => {
    box(M.glass, 0, 0, .045, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .035, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .035, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .103, .035, h - .13, .022);
    box(M.trim, 0, -.0475, .106, w - .13, .035, .022);
    box(M.trim, 0, -h / 2 - .005, .090, w + .09, .07, .19);
    if (h < .6) return;
    // Small exhibit objects read against the original flat green glass, under the crossbars.
    const floor = -h / 2 + .12;
    box(M.wood, 0, floor, .088, w - .21, .028, .025);
    if (scene === 0) {
      for (let i = 0; i < 3; i++) {
        box([M.peach, M.butter, M.blue][i], (i - 1) * w * .18, floor + .13, .09, w * .13, .23, .022);
        box(M.trim, (i - 1) * w * .18, floor + .15, .106, w * .09, .018, .008);
      }
    } else if (scene === 1) {
      box(M.butter, -.19 * w, floor + .15, .091, .18, .27, .026);
      box(M.accent, .17 * w, floor + .13, .091, .22, .22, .026);
      box(M.trim, .17 * w, floor + .25, .092, .10, .12, .025);
    } else {
      box(M.blue, -.16 * w, floor + .14, .09, .21, .23, .025);
      box(M.butter, -.16 * w, floor + .29, .09, .16, .12, .025);
      for (const s of [-1, 1]) box(M.dark, -.16 * w + s * .045, floor + .30, .109, .026, .028, .012);
      box(M.peach, .20 * w, floor + .19, .09, .15, .34, .025);
    }
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .105), .04, .09, .055, h - .18, .012);
  });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .15 * scale, z, .17 * scale, .30 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, .29 * scale, z, .184 * scale, .045 * scale, { seg: 8, res: 8 });
  cylinder(M.dark, x, .316 * scale, z, .148 * scale, .01 * scale, { seg: 8, res: 8 });
  for (const [dx, dz, h] of [[-.065, 0, .23], [.07, .035, .30], [0, -.06, .38]]) {
    const p = roundedBox(M.leaf, x + dx * scale, (.31 + h / 2) * scale, z + dz * scale,
      .16 * scale, h * scale, .13 * scale, .06 * scale, { seg: 1, res: 8 });
    transform(p, { rotZ: dx * 95, about: [x + dx * scale, .31 * scale, z + dz * scale] });
  }
}

function bench(M, x, z, w = 1.24) {
  for (const s of [-1, 1]) {
    box(M.accent, x + s * w * .35, .21, z, .065, .42, .32);
    box(M.accent, x + s * w * .35, .60, z - .13, .055, .43, .055);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .435, z - .11 + i * .11, w, .055, .09, { uv: 1.3 });
  for (const y of [.62, .77]) box(M.wood, x, y, z - .13, w, .10, .05, { uv: 1.3 });
}

function door(M, f, row, index) {
  // In all three originals the catalog entrance is the approach point, 0.90 m ahead
  // of the leaf. Keeping that offset also avoids adding geometry outside A's footprint.
  const x = row.entrance.x, z = row.entrance.z - .90, bottom = .15, h = 1.90;
  box(M.door, x, bottom + h / 2, z - .028, .75, h - .10, .056);
  for (const s of [-1, 1]) box(M.trim, x + s * .415, bottom + h / 2, z - .080, .075, h, .15);
  box(M.trim, x, bottom + h - .0375, z - .080, .83, .075, .15);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .175, 1.28, z + .014, .22, .86, .016);
    box(M.brass, x + s * .26, 1.13, z + .031, .018, 1.60, .012);
  }
  box(M.door, x, 1.28, z + .032, .035, .92, .018);
  box(M.brass, x + .25, .98, z + .060, .025, .26, .045);
  for (const y of [.87, 1.09]) box(M.brass, x + .25, y, z + .036, .026, .023, .048);
  box(M.plinth, x, .04, z + .17, 1.02, .08, .37);
  box(M.trim, x, .105, z + .07, .93, .05, .30);
  box(M.trim, x, .145, z + .01, .84, .03, .16);
  box(M.dark, x, .157, z + .12, .66, .012, .13);
  // Illuminated wall lantern and number plate have backplates against the masonry.
  box(M.accent, x - .62, 1.93, f.front + .035, .14, .27, .07);
  roundedBox(M.brass, x - .62, 1.93, f.front + .105, .18, .25, .10, .02, { seg: 1, res: 8 });
  box(M.lamp, x - .62, 1.93, f.front + .161, .12, .17, .018);
  box(M.accent, x - .62, 2.08, f.front + .095, .23, .045, .19);
  box(M.accent, x + .64, 1.90, f.front + .019, .34, .22, .038);
  print(M, [index * 80, 0, 80, 48], x + .64, 1.90, f.front + .042, .32, .192);
}

function portico(M, f, row, index) {
  const z = f.front + .55;
  for (const x of f.columnX) {
    // Original posts remain separate and retain their 0.15 x 0.16 m section.
    box(M.trim, x, 1.55, z, .15, 2.80, .16);
    box(M.trim, x, .075, z, .225, .15, .24);
    box(M.trim, x, 2.90, z, .22, .10, .23);
  }
  box(M.wall, 0, 3.05, f.front + .345, f.pw, .20, 1.04);
  box(M.trim, 0, 2.969, f.front + .8575, f.pw, .038, .035);
  box(M.trim, 0, 3.136, f.front + .8575, f.pw + .02, .028, .035);
  const sw = 1.70;
  roundedBox(M.door, 0, 2.565, f.front + .045, sw, .75, .09, .025, { seg: 1, res: 8 });
  // Retain the source's central emblem board; put the readable name on its portico fascia.
  print(M, [index === 2 ? 192 : 128, 48, 64, 80], 0, 2.565, f.front + .094, .53, .63);
  const nameX = f.B ? 1.75 : 0, nameW = f.B ? 2.48 : 3.25;
  box(M.door, nameX, 3.085, f.front + .858, nameW, .49, .020);
  print(M, [0, index * 80, 512, 80], nameX, 3.085, f.front + .872, nameW - .04, .43, '+z', true);
  for (const sx of [-1, 1]) {
    box(M.brass, sx * (sw / 2 - .12), 2.92, f.front + .07, .04, .10, .10);
    box(M.lamp, sx * 1.48, 2.932, f.front + .48, .25, .025, .20);
  }
  door(M, f, row, index);
}

function longCanopy(M, f, row) {
  const front = row.d / 2, back = 2 * (row.entrance.z - .75) - front;
  // Same 6.53956 m roof, same 45-degree slopes, same 1.10 m width; gable ends stay triangular.
  face(M.roof, [[-.55, 3.15, front], [0, 3.70, front], [0, 3.70, back], [-.55, 3.15, back]], 1.7);
  face(M.roof, [[0, 3.70, front], [.55, 3.15, front], [.55, 3.15, back], [0, 3.70, back]], 1.7);
  face(M.roofEdge, [[-.55, 3.05, front - .004], [.55, 3.05, front - .004], [.55, 3.15, front - .004], [0, 3.70, front - .004], [-.55, 3.15, front - .004]]);
  face(M.roofEdge, [[.55, 3.05, back + .004], [-.55, 3.05, back + .004], [-.55, 3.15, back + .004], [0, 3.70, back + .004], [.55, 3.15, back + .004]]);
  box(M.roofEdge, 0, 3.075, (front + back) / 2, 1.10, .05, front - back);
  for (const s of [-1, 1]) {
    box(M.roofEdge, s * .55, 3.10, (front + back) / 2, .09, .12, front - back);
    // Fine end supports make the long projecting entrance roof believable.
    box(M.accent, s * .55, 1.52, front - .105, .09, 3.04, .09);
    box(M.plinth, s * .55, .045, front - .105, .18, .09, .19);
  }
  cylinder(M.roofEdge, 0, 3.725, (front + back) / 2, .05, front - back, { axis: 'z', seg: 6, res: 10 });
}

function smallAwning(M, f, side) {
  local(side * f.bw / 2, 0, f.cz + .23 * f.bd, side > 0 ? '+x' : '-x', () => {
    const center = [0, 2.52, .11];
    transform(box(M.accent, ...center, 1.42, .05, .24), { rotX: 12, about: center });
    for (const dx of [-.45, 0, .45]) {
      transform(decal(M.trim, dx, 2.549, .11, .13, .22, 'up'), { rotX: 12, about: center });
    }
    box(M.accent, 0, 2.46, .221, 1.42, .10, .026);
    for (const sx of [-1, 1]) box(M.accent, sx * .52, 2.45, .07, .035, .12, .14);
  });
}

function utilities(M, f, row) {
  for (const x of [-f.bw / 2 + .12, f.bw / 2 - .12]) {
    const z = f.back - .07;
    cylinder(M.pipe, x, (f.eave + .14) / 2, z, .035, f.eave - .14, { seg: 8, res: 10 });
    for (const y of [.48, 1.64, 2.80]) box(M.brass, x, y, f.back - .04, .09, .035, .08);
    cylinder(M.pipe, x, .14, f.back - .11, .035, .12, { axis: 'z', seg: 8, res: 10 });
    box(M.pipe, x, f.eave - .03, f.back - .11, .09, .12, .16);
  }
  local(f.bw / 2, 1.02, f.cz - .04 * f.bd, '+x', () => {
    for (const s of [-1, 1]) box(M.metal, s * .25, -.26, .10, .055, .05, .20);
    roundedBox(M.trim, 0, 0, .105, .74, .47, .18, .025, { seg: 1, res: 8 });
    cylinder(M.dark, -.12, 0, .203, .155, .015, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.metal, -.12, 0, .224, .055, .012, { axis: 'z', seg: 8, res: 8 });
    for (const a of [0, 45, 90, 135]) transform(box(M.metal, -.12, 0, .218, .29, .012, .012), { rotZ: a, about: [-.12, 0, .218] });
    for (let i = 0; i < 4; i++) box(M.pipe, .22, -.12 + i * .075, .204, .16, .018, .012);
    box(M.trim, .42, -.23, .035, .04, .70, .07);
  });
  // Compact rear bins fit entirely under the original roof overhang.
  for (const [i, mat] of [[0, M.accent], [1, M.blue]]) {
    const x = -.45 + i * .43, z = f.back - .105;
    roundedBox(mat, x, .25, z, .33, .50, .19, .025, { seg: 1, res: 8 });
    box(M.dark, x, .512, z, .36, .035, .21);
    box(M.trim, x, .32, z - .103, .15, .07, .012);
  }
  if (f.B) {
    const x = 2.32, z = f.cz - .22 * f.bd;
    for (const s of [-1, 1]) box(M.metal, x + s * .23, 3.87, z, .07, .12, .55);
    cylinder(M.metal, x, 4.21, z, .35, .56, { seg: 12, res: 10 });
    for (const y of [3.96, 4.44]) cylinder(M.pipe, x, y, z, .36, .03, { seg: 12, res: 10 });
    cylinder(M.metal, x, 4.515, z, .37, .05, { seg: 12, res: 10 });
    box(M.pipe, x + .36, 4.02, z, .04, .42, .04);
    for (const xx of [1.1, 3.27]) {
      box(M.metal, xx, 3.94, f.cz + .25, .36, .26, .34);
      box(M.roofEdge, xx, 4.09, f.cz + .25, .43, .04, .41);
    }
  } else {
    // A squat ventilator follows the rear roof slope and remains below the hip ridge.
    const x = .90, z = f.cz - 1.18, hw = .22, hd = .19;
    const roofY = zz => 3.38 + .70 * (1 - Math.abs(zz - f.cz) / ((f.bd + .40) / 2));
    const t = Math.min(4.00, roofY(z + hd) + .13);
    const bl = [x - hw, roofY(z - hd), z - hd], br = [x + hw, roofY(z - hd), z - hd];
    const fl = [x - hw, roofY(z + hd), z + hd], fr = [x + hw, roofY(z + hd), z + hd];
    face(M.metal, [fl, fr, [x + hw, t, z + hd], [x - hw, t, z + hd]]);
    face(M.metal, [br, bl, [x - hw, t, z - hd], [x + hw, t, z - hd]]);
    face(M.metal, [bl, fl, [x - hw, t, z + hd], [x - hw, t, z - hd]]);
    face(M.metal, [fr, br, [x + hw, t, z - hd], [x + hw, t, z + hd]]);
    box(M.roofEdge, x, t + .02, z, .51, .04, .45);
    for (let i = 0; i < 3; i++) box(M.dark, x, t - .025 - i * .025, z + hd + .006, .29, .012, .012);
  }
}

export default async function make(row) {
  const f = form(row), index = row.short.includes('-01-') ? 0 : f.B ? 2 : 1;
  const materials = [], M = {};
  const add = (name, color, extra = {}) => { M[name] = materials.push({ name, color, ...extra }) - 1; };
  add('wall', [[.885, .790, .605, 1], [.915, .817, .621, 1], [.866, .752, .548, 1]][index]);
  add('trim', [.9473, .8714, .7084, 1]); add('plinth', [.5776, .5210, .4125, 1]);
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('roof', [.1221, .1779, .2016, 1], { texture: 2 }); add('roofEdge', [.1221, .1779, .2016, 1]);
  add('glass', [.3467, .6240, .5583, 1]);
  add('door', index === 2 ? [.105, .185, .285, 1] : [.1384, .2623, .2270, 1]);
  add('accent', index === 2 ? [.185, .283, .411, 1] : index === 1 ? [.195, .411, .365, 1] : [.14, .30, .25, 1]);
  add('pipe', rgb(P.teal, .54)); add('metal', rgb(P.steel, .52));
  add('brass', [.6172, .4020, .1651, 1]); add('dark', rgb(P.charcoal, .40));
  add('wood', [1, 1, 1, 1], { texture: 4 }); add('signs', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 }); add('pot', rgb(P.clay, .84));
  add('leaf', rgb(P.sage, .52)); add('lamp', rgb(P.butter)); add('curtain', rgb(index === 2 ? P.peach : P.cream));
  add('peach', rgb(P.peach)); add('butter', rgb(P.butter)); add('blue', rgb(P.sky, .80));

  box(M.plinth, 0, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(M.wall, 0, (.18 + f.eave) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  box(M.brick, 0, .305, f.cz, f.bw + .012, .25, f.bd + .012, { uv: 1.5 });
  box(M.trim, 0, .445, f.cz, f.bw + .035, .03, f.bd + .035);
  if (f.B) {
    box(M.roofEdge, 0, 3.745, f.cz, f.bw + .40, .13, f.bd + .40);
    for (const s of [-1, 1]) {
      box(M.wall, s * (f.bw / 2 + .20), 3.82, f.cz, .10, .28, f.bd + .30);
      box(M.wall, 0, 3.82, f.cz + s * (f.bd / 2 + .20), f.bw + .50, .28, .10);
    }
    const u = f.upper;
    box(M.wall, u.x, 4.23, u.z, u.w, .84, u.d);
    hipRoof(M, u.x, 4.65, u.z, u.w + .40, u.d + .40, row.h - 4.65);
    for (const s of [-1, 1]) {
      windowAt(M, u.x, 4.22, u.z + s * u.d / 2, u.w * .70, .42, s > 0 ? '+z' : '-z');
      windowAt(M, u.x + s * u.w / 2, 4.22, u.z, u.d * .68, .42, s > 0 ? '+x' : '-x');
    }
  } else hipRoof(M, 0, 3.38, f.cz, f.bw + .40, f.bd + .40, row.h - 3.38);

  portico(M, f, row, index);
  if (f.B) longCanopy(M, f, row);
  for (const s of [-1, 1]) {
    windowAt(M, s * .20 * f.bw, 1.51, f.front + .003, .15 * f.bw, 1.28, '+z', index === 2 ? 2 : s < 0 ? 1 : 0);
    windowAt(M, s * .34 * f.bw, 1.34, f.back - .003, .93, 1.28, '-z', s < 0 ? 1 : 0);
    for (const [zz, scene] of [[f.cz + .23 * f.bd, 1], [f.cz - .25 * f.bd, f.B ? 2 : 0]]) {
      windowAt(M, s * f.bw / 2, 1.52, zz, 1.18, 1.30, s > 0 ? '+x' : '-x', scene);
    }
    smallAwning(M, f, s);
    // Science banners are framed and offset from the wall to avoid coplanar surfaces.
    const x = s * .414 * f.bw;
    box(M.accent, x, 2.05, f.front + .025, .72, .82, .05);
    print(M, [s < 0 ? 0 : 128, 128, 128, 128], x, 2.09, f.front + .055, .66, .66);
    box(M.brass, x, 1.70, f.front + .055, .58, .07, .05);
  }
  local(0, 1.97, f.back, '-z', () => {
    box(M.accent, 0, 0, .019, 1.30, .76, .038);
    print(M, [128, 48, 64, 80], -.31, 0, .043, .58, .69);
    print(M, [192, 48, 64, 80], .31, 0, .043, .58, .69);
  });
  utilities(M, f, row);
  bench(M, .405 * f.bw, f.front + .48, 1.18);
  plant(M, -.455 * f.bw, f.front + .60, 1.0);
  plant(M, .455 * f.bw, f.front + .70, .78);
  // A two-foot visitor board leaves the central approach and all four columns clear.
  const bx = -.20 * f.bw, bz = f.front + .67;
  for (const dx of [-.20, .20]) box(M.accent, bx + dx, .32, bz, .055, .64, .20);
  roundedBox(M.accent, bx, .86, bz, .62, .62, .10, .025, { seg: 1, res: 8 });
  print(M, [0, 48, 128, 80], bx, .86, bz + .055, .54, .50);
  if (f.B) {
    plant(M, -.98, row.d / 2 - .50, .90);
    plant(M, .98, row.d / 2 - .50, .90);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
