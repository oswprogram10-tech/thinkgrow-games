import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld336-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 10 };

// Row-derived plan, following the reviewed bld202 approach. Dimensions below
// are measured from these C19 originals, including their asymmetric overhangs.
function form(row) {
  const B = row.short.includes('-b-'), cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const pw = bw * (B ? .60 : .45), pd = B ? 1.50 : .95, px = cx - (B ? .16 * bw : 0);
  const front = cz + bd / 2, pback = front - (B ? .45 : .175), pfront = pback + pd;
  return { B, cx, cz, bw, bd, pw, pd, px, pback, pfront, front, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, top: B ? 3.98 : 3.53,
    edge: row.d / 2, roofW: bw + (B ? .1 : .3), roofD: bd + .3,
    wx: [px - pw * .30, px + pw * .30], ww: pw * .23 + .13,
    sideZ: [-.30, 0, .30].map(t => cz + t * bd) };
}

function face(material, vertices, suppliedNormal) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...cross), normal = suppliedNormal || cross.map(v => v / len), indices = [];
  if (!len) throw Error('Degenerate C19 face');
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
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

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function roofHeight(f, x, z) {
  return f.B ? f.top + .85 * (1 - Math.abs(z - f.cz) / (f.roofD / 2))
    : f.top + 1.15 * Math.sqrt(Math.max(0, 1 - ((x - f.cx) / (f.roofW / 2)) ** 2));
}

function roof(M, f, H) {
  const x0 = f.cx - f.roofW / 2, x1 = f.cx + f.roofW / 2;
  const z0 = f.cz - f.roofD / 2, z1 = f.cz + f.roofD / 2;
  if (!f.B) {
    // The A roofs are elliptical barrels, not hips or gables. Keep all 16
    // original arc segments, the full cream end walls, and the untextured slate.
    const arc = Array.from({ length: 17 }, (_, i) => {
      const a = i / 16 * Math.PI;
      return [f.cx + Math.cos(a) * f.roofW / 2, f.top + Math.sin(a) * 1.15];
    });
    for (let i = 0; i < 16; i++) {
      const [ax, ay] = arc[i], [bx, by] = arc[i + 1];
      face(M.slate, [[ax, ay, z1], [ax, ay, z0], [bx, by, z0], [bx, by, z1]]);
      face(M.trim, [[f.cx, f.top, z1], [ax, ay, z1], [bx, by, z1]], [0, 0, 1]);
      face(M.trim, [[f.cx, f.top, z0], [bx, by, z0], [ax, ay, z0]], [0, 0, -1]);
    }
    for (const x of [x0 + .035, x1 - .035]) box(M.slate, x, f.top - .035, f.cz, .07, .07, f.roofD);
  } else {
    const ridge = 4.83;
    face(M.slate, [[x0, f.top, z1], [x1, f.top, z1], [x1, ridge, f.cz], [x0, ridge, f.cz]]);
    face(M.slate, [[x1, f.top, z0], [x0, f.top, z0], [x0, ridge, f.cz], [x1, ridge, f.cz]]);
    face(M.slate, [[x0, f.top, z0], [x0, f.top - .10, z0], [x0, f.top - .10, z1], [x0, f.top, z1], [x0, ridge, f.cz]]);
    face(M.slate, [[x1, f.top, z1], [x1, f.top - .10, z1], [x1, f.top - .10, z0], [x1, f.top, z0], [x1, ridge, f.cz]]);
    for (const z of [z0, z1]) box(M.slate, f.cx, 3.93, z, f.roofW, .12, .09);
    cylinder(M.slate, f.cx, H - .05, f.cz, .05, f.roofW, { axis: 'x', seg: 6, res: 20 });
    const hx = f.cx - f.bw * .32, hz = f.cz - f.bd * .22, hy = roofHeight(f, hx, hz) + .031;
    const hatch = box(M.trim, hx, hy, hz, .90, .05, .585);
    transform(hatch, { rotX: -Math.atan2(.85, f.roofD / 2) * 180 / Math.PI, about: [hx, hy, hz] });
  }
  // Small, broad ventilator seated into the rear roof slope, below the skyline.
  const vx = f.cx + f.bw * .30, vz = f.cz - f.bd * .30;
  const vy = roofHeight(f, vx, vz);
  box(M.steel, vx, vy + .015, vz, .62, .25, .38);
  box(M.slate, vx, vy + .16, vz, .69, .04, .45);
  for (let i = 0; i < 4; i++) box(M.metal, vx - .21 + i * .14, vy + .05, vz - .198, .065, .075, .016);
}

function shell(M, f) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  box(M.stone, f.px, .10, (f.pback + f.pfront) / 2, f.pw + .15, .16, f.pd + .15);
  box(M.trim, f.px, 1.23, (f.pback + f.pfront) / 2, f.pw, 2.10, f.pd);
  // The existing flat porch roof keeps its thin, cream, 10 cm parapet.
  box(M.slate, f.px, 2.345, (f.pback + f.pfront) / 2, f.pw + .40, .13, f.pd + .40);
  for (const s of [-1, 1]) {
    box(M.wall, f.px + s * (f.pw / 2 + .20), 2.42, (f.pback + f.pfront) / 2, .10, .28, f.pd + .40);
    box(M.wall, f.px, 2.42, (f.pback + f.pfront) / 2 + s * (f.pd / 2 + .20), f.pw + .40, .28, .10);
  }
  // Restrained ceramic skirting on the little office, with flat upper walls.
  box(M.wall, f.px, .31, f.pfront + .008, f.pw, .24, .016);
  for (const side of [-1, 1]) box(M.trim, f.cx + side * (f.bw / 2 - .07), 1.83, f.front + .014, .14, 3.30, .028);
}

function window(M, x, y, z, w, h, angle, scene = -1, kind = 0) {
  local(x, y, z, angle, () => {
    // Original opaque jade glazing, 65 mm borders and 35 mm mullions. The
    // display vignettes sit inside the raised outer bars; no coplanar faces.
    box(M.glass, 0, 0, .084, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .040, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .040, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .137, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .137, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .0975, w + .09, .07, .195);
    if (scene >= 0) {
      box(M.trim, 0, h / 2 + .070, .045, w + .05, .11, .09);
      box(M.steel, 0, -.32, .113, w - .24, .045, .045);
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * (w - .30) * .28;
        box(kind ? M.paper : M.blue, xx, -.235, .116, (w - .30) * .24, .12, .020);
        box(kind ? M.rose : M.ice, xx, -.165, .119, (w - .30) * .21, .025, .023);
      }
      for (let i = 0; i < 2; i++) {
        box(scene % 2 ? M.paper : M.accent, (i - .5) * w * .35, .23, .115, w * .22, .22, .022);
        box(M.gold, (i - .5) * w * .35, .23, .131, w * .14, .035, .008);
      }
    } else {
      box(M.curtain, -w / 2 + .12, .02, .111, .055, h - .20, .012);
      box(M.paper, w * .22, -h / 2 + .12, .116, .17, .11, .022);
    }
  });
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .046, .13, .21, .092);
    box(M.lamp, 0, 0, .100, .085, .14, .016);
    box(M.metal, 0, .12, .060, .18, .03, .14);
  });
}

function doorLeaf(M, x, z, h = 1.80, angle = 0) {
  local(x, 0, z, angle, () => {
    box(M.door, 0, .18 + h / 2, -.033, .76, h, .066);
    for (const s of [-1, 1]) {
      box(M.trim, s * .4175, .18 + h / 2 + .03, -.018, .065, h + .06, .10);
      box(M.glass, s * .17, 1.43, .011, .22, .51, .020);
    }
    box(M.trim, 0, .18 + h + .0275, -.018, .90, .065, .10);
    for (const dx of [-.23, 0, .23]) box(M.post, dx, .18 + h / 2, .009, .018, h - .20, .012);
    box(M.gold, .26, 1.02, .040, .024, .24, .025);
    for (const y of [.92, 1.12]) box(M.gold, .26, y, .021, .024, .023, .048);
    atlas(M.labels, [0, 224, 128, 32], -.03, .66, .008, .48, .12);
  });
}

function entrances(M, f, row, kind) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected C19 entrance normal');
  const approach = f.B ? .300 : .575;
  if (Math.abs(row.entrance.z - f.edge - approach) > .0001) throw Error('Unexpected C19 approach marker');
  // The source approach markers are outside the catalog box. Keep their x
  // axis and +z normal, with the entry entirely under the existing green slab.
  const x = row.entrance.x, z = f.edge - .18, back = f.pfront - .025;
  for (const s of [-1, 1]) box(M.trim, x + s * .4175, 1.105, (back + z) / 2, .065, 1.85, z - back);
  box(M.trim, x, 2.0, (back + z) / 2, .90, .065, z - back + .10);
  doorLeaf(M, x, z);
  box(M.stone, x, .04, f.edge - .20, 1.04, .08, .40);
  box(M.trim, x, .12, f.edge - .28, .94, .08, .34);
  box(M.dark, x, .165, f.edge - .20, .69, .010, .22);
  lamp(M, x + .56, 1.68, f.pfront + .025);
  atlas(M.labels, [Number(f.B) * 128, 64 + kind * 32, 128, 32], x + .58, 1.93, f.pfront + .012, .35, .10);
  if (f.B) {
    // Keep B's displaced original office door as the reception entrance.
    doorLeaf(M, f.px, f.pfront + .15, 1.40);
    box(M.stone, f.px, .04, f.pfront + .22, .90, .08, .28);
    box(M.trim, f.px, .11, f.pfront + .30, .90, .06, .28);
    box(M.accent, f.px, 1.88, f.pfront + .022, .68, .17, .044);
    atlas(M.labels, [128, 160, 128, 32], f.px, 1.88, f.pfront + .051, .61, .12);
  }
  local(f.cx - f.bw * .27, 0, f.back, 180, () => {
    // A real framed service door, leaf, handle, and both steps.
    doorLeaf(M, 0, .067, 1.63);
    box(M.stone, 0, .04, .075, .96, .08, .15);
    box(M.trim, 0, .12, .060, .86, .08, .12);
    atlas(M.labels, [0, 128, 256, 32], 0, 2.07, .008, .89, .13);
  });
  lamp(M, f.cx - f.bw * .27 + .62, 1.80, f.back, 180);
}

function canopyAndSigns(M, f, kind) {
  const cw = .75 * f.bw, cz = f.front + .55;
  box(M.canopy, f.cx, 2.365, cz, cw, .13, 1.10);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (cw / 2 - .10), z = f.front + 1.0;
    box(M.post, x, 1.15, z, .10, 2.30, .10);
    box(M.gold, x, .065, z, .105, .13, .105);
  }
  // Solid low full-width office canopy: original depth .70, original olive.
  box(M.canopy, f.px, 2.115, f.pfront + .30, f.pw + .25, .13, .70);
  for (let i = 0; i < Math.floor((f.pw + .25) / .44); i++) if (i % 2 === 0) {
    box(M.trim, f.px - f.pw / 2 + .15 + i * .44, 2.108, f.edge - .007, .10, .062, .014);
  }
  const index = kind * 2 + Number(f.B), rect = [index % 2 * 256, Math.floor(index / 2) * 128, 256, 128];
  for (const [x, y, z, w] of [[f.cx, 2.975, f.front + .12, 2.0], [f.px, 2.695, f.pfront + .08, 1.8]]) {
    box(M.accent, x, y, z, w, .75, .09);
    atlas(M.names, rect, x, y, z + .051, w - .08, .67, '+z', 512, 256);
  }
  // Readable name repeat, fixed to the lower canopy's leading edge.
  box(M.accent, f.px, 2.105, f.edge - .035, f.pw * .80, .20, .052);
  atlas(M.labels, [0, kind * 32, 256, 32], f.px, 2.105, f.edge - .002, f.pw * .80 - .07, .15);
  for (const x of [f.px - f.pw * .27, f.px + f.pw * .27]) {
    box(M.metal, x, 2.035, f.pfront + .37, .28, .03, .10);
    box(M.lamp, x, 2.014, f.pfront + .37, .23, .012, .07);
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 10 });
  cylinder(M.pot, x, .263 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 10 });
  box(M.post, x, .38 * scale, z, .022, .24 * scale, .022);
  for (let i = 0; i < 3; i++) {
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(i * 2.4) * .05 * scale,
      (.42 + i % 2 * .09) * scale, z + Math.sin(i * 2.4) * .06 * scale,
      .25 * scale, .22 * scale, .16 * scale, .045 * scale, soft);
    transform(p, { rotY: i * 59, about: [x, .45 * scale, z] });
  }
}

function bench(M, x, z, w = 1.10) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .35, .20, z, .055, .40, .30);
    box(M.metal, x + s * w * .35, .54, z - .12, .045, .42, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .10 + i * .10, w, .05, .08, { uv: .8 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .58 + i * .11, z - .12, w, .08, .035, { uv: .8 });
}

function tradeCrate(M, x, y, z, w, kind, lid = false) {
  box(kind ? M.paper : M.blue, x, y + .14, z, w, .28, .40);
  box(kind ? M.steel : M.ice, x, y + .286, z, w - .07, .018, .33);
  for (const s of [-1, 1]) box(kind ? M.rose : M.accent, x + s * w * .30, y + .20, z + .207, w * .17, .045, .014);
  if (lid) box(kind ? M.rose : M.accent, x, y + .31, z, w + .025, .04, .425);
  else for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * w * .25;
    if (kind) {
      roundedBox(M.rose, xx, y + .325, z, w * .19, .05, .22, .015, soft);
      box(M.paper, xx, y + .355, z, w * .08, .009, .07);
    } else {
      const fish = roundedBox(M.steel, xx, y + .33, z, .085, .05, .24, .02, soft);
      transform(fish, { rotY: i % 2 ? 18 : -18, about: [xx, y + .33, z] });
      box(M.paper, xx, y + .36, z + .10, .12, .012, .05);
    }
  }
}

function marketDetails(M, f, kind) {
  const bx = f.cx + f.bw * .37, bz = f.front + .30;
  // Retain both warm timber delivery crates from the originals.
  for (const s of [-1, 1]) {
    const x = f.cx + s * .37 * f.bw;
    // The source delivery boxes begin 15 cm above grade: add their missing
    // pallet runners instead of leaving the heavy crates suspended in air.
    box(M.wood, x, .11, bz, 1.20, .08, .45, { uv: .8 });
    for (const dx of [-.43, .43]) box(M.post, x + dx, .035, bz, .10, .07, .38);
    box(M.wood, x, .475, bz, 1.20, .65, .45, { uv: .8 });
    for (const yy of [.25, .49, .72]) box(M.post, x, yy, bz + .232, 1.20, .025, .014);
    for (const dx of [-.52, .52]) box(M.post, x + dx, .475, bz + .246, .055, .65, .025);
  }
  tradeCrate(M, bx - (f.B ? 0 : .18), .80, bz, .74, kind, f.B);
  tradeCrate(M, f.cx - f.bw * .37, .80, bz, .74, kind, !f.B);
  // The B hall has a delivery trolley; A has a small countertop scale.
  if (f.B) {
    const x = f.right - .64, z = f.front + .86;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(M.dark, x + sx * .22, .075, z + sz * .18, .065, .045, { axis: 'x', seg: 8, res: 10 });
    box(M.steel, x, .17, z, .55, .05, .47);
    for (const s of [-1, 1]) box(M.steel, x + s * .23, .51, z - .22, .035, .66, .035);
    box(M.accent, x, .85, z - .22, .49, .04, .045);
    tradeCrate(M, x, .195, z + .015, .47, kind, true);
  } else {
    const x = f.cx + f.bw * .37, z = bz;
    box(M.steel, x + .39, .87, z, .28, .14, .29);
    box(M.paper, x + .39, .96, z, .34, .04, .32);
    box(M.metal, x + .39, .93, z + .153, .16, .065, .014);
    box(M.lamp, x + .39, .93, z + .165, .12, .034, .009);
  }
  bench(M, f.cx + f.bw * .32, f.front + .80, f.B ? 1.18 : 1.03);
  plant(M, f.px - f.pw / 2 + .21, f.edge - .30, f.B ? .85 : .76);
  const px = f.right - (f.B ? .25 : .43);
  plant(M, px, f.front + (f.B ? .24 : .72), .70);
  // Wall-mounted auction / cold-chain notice and the original trade emblem.
  local(f.right, 1.15, f.cz + .55, 90, () => {
    box(M.accent, 0, 0, .027, .90, .77, .054);
    atlas(M.market, [kind * 128, 0, 128, 128], 0, 0, .061, .82, .68);
  });
  box(M.accent, f.cx + .32 * f.bw, 2.91, f.front + .027, .65, .49, .054);
  atlas(M.market, [kind * 128, 128, 128, 96], f.cx + .32 * f.bw, 2.91, f.front + .062, .59, .42);
  box(M.accent, f.cx + .32 * f.bw, 2.52, f.front + .022, .43, .17, .044);
  atlas(M.labels, [Number(f.B) * 128, 64 + kind * 32, 128, 32],
    f.cx + .32 * f.bw, 2.52, f.front + .051, .37, .12);
}

function utilities(M, f) {
  // The right-hand sill sets the catalog's positive x bound. Keep the AC
  // shallower than that sill, with brackets reaching all the way to the wall.
  const acz = f.cz - .24 * f.bd, acy = 1.13;
  local(f.right, acy, acz, 90, () => {
    for (const s of [-1, 1]) box(M.metal, s * .26, -.26, .075, .04, .04, .15);
    roundedBox(M.trim, 0, 0, .085, .78, .48, .16, .025, soft);
    cylinder(M.dark, -.15, 0, .170, .16, .012, { axis: 'z', seg: 12, res: 10 });
    cylinder(M.steel, -.15, 0, .179, .052, .008, { axis: 'z', seg: 8, res: 10 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.15, i * .048, .180, .26, .012, .008);
    for (let i = 0; i < 4; i++) box(M.metal, .23, -.13 + i * .08, .171, .16, .018, .012);
    box(M.pipe, .44, -.23, .027, .035, .52, .054);
  });
  // A compact wash-down reel, fixed under the frontmost high side window.
  // Flat annular faces make a legible coil without expensive torus geometry.
  local(f.right, .90, f.front - .62, 90, () => {
    box(M.metal, 0, 0, .035, .14, .24, .07);
    cylinder(M.steel, 0, 0, .09, .22, .04, { axis: 'z', seg: 12, res: 10 });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2;
      face(M.canopy, [[.13 * Math.cos(a), .13 * Math.sin(a), .114],
        [.193 * Math.cos(a), .193 * Math.sin(a), .114],
        [.193 * Math.cos(b), .193 * Math.sin(b), .114],
        [.13 * Math.cos(b), .13 * Math.sin(b), .114]]);
    }
    cylinder(M.metal, 0, 0, .117, .055, .014, { axis: 'z', seg: 8, res: 10 });
    box(M.canopy, .145, -.25, .114, .035, .39, .035);
    box(M.gold, .145, -.455, .114, .055, .08, .045);
  });
  for (const x of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, x, (f.top + .12) / 2, f.back - .058, .030, f.top - .12, { seg: 8, res: 10 });
    for (const y of [.42, 1.70, f.top - .17]) box(M.metal, x, y, f.back - .029, .08, .03, .058);
    box(M.pipe, x, f.top - .025, f.back - .10, .06, .065, .10);
    box(M.pipe, x, .12, f.back - .09, .06, .06, .11);
  }
  if (!f.B) for (const side of [-1, 1]) {
    const edgeX = f.cx + side * (f.roofW / 2 - .045);
    const pipeX = side < 0 ? f.left + .13 : f.right - .13;
    box(M.slate, edgeX, f.top - .05, f.cz, .075, .075, f.roofD - .035);
    box(M.pipe, (edgeX + pipeX) / 2, f.top - .05, f.back - .058, Math.abs(edgeX - pipeX), .060, .060);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .42 - i * .37, z = f.back - .065;
    roundedBox(i ? M.accent : M.canopy, x, .25, z, .29, .50, .13, .025, soft);
    box(M.metal, x, .515, z, .31, .03, .15);
    atlas(M.labels, [i * 128, 192, 128, 32], x, .31, z - .072, .25, .09, '-z');
  }
  box(M.steel, f.left + .47, 1.40, f.back - .037, .40, .54, .074);
  box(M.gold, f.left + .59, 1.40, f.back - .082, .018, .08, .014);
  box(M.pipe, f.left + .47, .72, f.back - .024, .035, .82, .048);
  // Cold-store ventilation is mounted against the rear wall with separate
  // shallow blades, keeping the broad cream wall and original skyline clear.
  local(f.cx + f.bw * .23, 2.64, f.back, 180, () => {
    box(M.metal, 0, 0, .025, 1.18, .43, .05);
    for (let i = 0; i < 5; i++) box(M.steel, 0, -.15 + i * .075, .061, 1.08, .035, .028);
  });
}

export async function makeMarket(row, kind) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld336-${name}`, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .5210, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('glass', [.3467, .6240, .5583, 1]);
  add('canopy', f.B ? [.268, .353, .163, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .4020, .1651, 1]); add('gold', [.6584, .4397, .1470, 1]);
  const accent = kind ? (f.B ? [.22, .105, .235, 1] : [.30, .105, .075, 1])
    : (f.B ? [.095, .18, .31, 1] : [.1384, .2623, .2270, 1]);
  add('accent', accent); add('door', accent); add('metal', rgb(P.charcoal, .52));
  add('dark', rgb(P.charcoal, .35)); add('steel', rgb(P.steel, .51));
  add('pipe', rgb(P.teal, .54)); add('paper', rgb(P.cream));
  add('blue', rgb(f.B ? P.navy : P.teal, .67)); add('ice', rgb(P.sky));
  add('rose', rgb(f.B ? P.blush : P.clay, .80)); add('curtain', rgb(f.B ? P.peach : P.ivory));
  add('pot', rgb(f.B ? P.teal : P.clay, .72)); add('leaf', rgb(P.sage, .43));
  add('leafLight', rgb(P.mint, .57)); add('lamp', rgb(P.butter));
  for (const [name, texture] of [['names', 0], ['labels', 1], ['market', 2], ['wood', 3]]) add(name, [1, 1, 1, 1], { texture });

  shell(M, f); roof(M, f, row.h);
  for (let i = 0; i < f.wx.length; i++) {
    // On B the second display becomes the entrance on the catalog x axis;
    // the original left display and displaced reception door remain visible.
    if (!f.B || i === 0) window(M, f.wx[i], 1.165, f.pfront + .003, f.ww, 1.23, 0, i, kind);
  }
  if (f.B) {
    // Retain a second glazed display beyond the entry return, leaving the
    // original enlarged office legible without intersecting the door jambs.
    const w = Math.min(.70, f.px + f.pw / 2 - row.entrance.x - .62);
    window(M, f.px + f.pw / 2 - w / 2 - .07, 1.165, f.pfront + .003, w, 1.23, 0, 1, kind);
  }
  for (const z of f.sideZ) window(M, f.right, 2.39, z, f.bd * .17 + .13, .78, 90);
  canopyAndSigns(M, f, kind); entrances(M, f, row, kind);
  marketDetails(M, f, kind); utilities(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
