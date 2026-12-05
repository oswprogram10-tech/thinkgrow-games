import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld234-art.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 10 };

// Row-derived plans, following _bundle-bld202's form(row, B) approach. All offsets
// were measured on this bundle's original meshes, including the asymmetry of B.
export function form(row, B) {
  const bw = row.w - (B ? .27 : .4), bd = row.d - (B ? 1.895 : 1.625);
  const cx = B ? -.06 : 0, cz = B ? -.7525 : -.6125;
  const aw = bw * (B ? .6 : .45), ad = B ? 1.5 : .95;
  const ax = row.entrance.x, az = row.entrance.z - .2 - ad / 2;
  return { B, bw, bd, cx, cz, aw, ad, ax, az, front: cz + bd / 2,
    back: cz - bd / 2, left: cx - bw / 2, right: cx + bw / 2,
    af: row.entrance.z - .2, top: B ? 3.98 : 3.53,
    windowW: aw * .23 + .13, sideW: bd * .17 + .13,
    wx: [ax - aw * .3, ax + aw * .3], sideZ: [cz - bd * .3, cz, cz + bd * .3] };
}

function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function atlas(mat, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function oval(mat, x, y, z, rx, ry, rz) {
  const p = cylinder(mat, x, y, z, rx, ry * 2, { seg: 8, res: 10, bevel: Math.min(rx * .65, ry * .65) });
  for (let i = 2; i < p.positions.length; i += 3) p.positions[i] = z + (p.positions[i] - z) * rz / rx;
  for (let i = 0; i < p.normals.length; i += 3) {
    const n = [p.normals[i], p.normals[i + 1], p.normals[i + 2] * rx / rz], l = Math.hypot(...n);
    p.normals.splice(i, 3, ...n.map(v => v / l));
  }
  p.box.min[2] = z - rz; p.box.max[2] = z + rz;
}

function ball(m, x, y, z, r, color, bowling = false) {
  cylinder(color, x, y, z, r, .018, { axis: 'z', seg: 10, res: 10 });
  if (bowling) for (const [dx, dy] of [[-.025, .02], [.015, .03], [.005, -.01]]) {
    cylinder(m.dark, x + dx, y + dy, z + .013, .009, .006, { axis: 'z', seg: 6, res: 10 });
  }
}

function display(m, w, bowling, alternate) {
  // The glass stays a single flat jade pane. Small display pieces sit within
  // the projecting frame, leaving most of its original colour unobstructed.
  box(m.wood, 0, -.31, .112, w * .85, .035, .035);
  if (bowling) {
    if (!alternate) {
      for (let i = 0; i < 3; i++) ball(m, (i - 1) * w * .24, -.205, .113, .084, [m.teal, m.clay, m.blue][i], true);
      box(m.wood, 0, .08, .112, w * .85, .025, .035);
      for (let i = 0; i < 2; i++) {
        const x = (i ? 1 : -1) * w * .22;
        box(i ? m.teal : m.clay, x, .16, .112, .17, .11, .018);
        box(m.trim, x + .025, .115, .126, .23, .035, .012);
        for (let j = 0; j < 2; j++) box(m.trim, x - .03 + j * .035, .178, .125, .015, .04, .01);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * w * .24;
        oval(m.trim, x, -.17, .115, .045, .12, .012);
        oval(m.trim, x, .01, .115, .03, .055, .012);
        box(m.clay, x, -.035, .13, .05, .035, .009);
      }
      ball(m, w * .23, .27, .115, .09, m.blue, true);
    }
  } else if (!alternate) {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * w * .19;
      box(m.wood, x, .07, .113, .022, .62, .018);
      box(m.blue, x, .375, .124, .022, .04, .012);
      box(m.brass, x, -.14, .126, .026, .1, .01);
    }
    box(m.wood, 0, .22, .13, w * .82, .03, .015);
  } else {
    box(m.wood, 0, -.105, .112, w * .8, .23, .025);
    box(m.felt, 0, -.04, .13, w * .7, .14, .012);
    for (const s of [-1, 1]) box(m.wood, s * w * .29, -.255, .115, .055, .13, .018);
    for (let i = 0; i < 3; i++) ball(m, (i - 1) * w * .2, -.025, .143, .023, [m.trim, m.clay, m.brass][i]);
    for (let i = 0; i < 3; i++) ball(m, (i - 1) * w * .24, .255, .114, .07, [m.clay, m.trim, m.brass][i]);
  }
}

function pane(m, x, y, z, w, h, facing, sport) {
  local(x, y, z, facing, () => {
    const iw = w - .13, ih = h - .13;
    box(m.glass, 0, 0, .083, iw, ih, .036);
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 - .0325), 0, .0825, .065, h, .075);
      box(m.trim, 0, s * (h / 2 - .0325), .0825, iw, .065, .075);
    }
    box(m.trim, 0, 0, .137, .035, ih, .024);
    box(m.trim, 0, -.0475, .137, iw, .035, .024);
    box(m.trim, 0, -h / 2 - .005, .1, w + .09, .07, .19);
    if (sport) display(m, iw, sport.bowling, sport.alternate);
    else {
      for (const s of [-1, 1]) box(m.curtain, s * (iw / 2 - .035), .02, .109, .045, ih - .03, .009);
      box(m.pot, iw * .23, -ih / 2 + .08, .11, .11, .13, .018);
      oval(m.leaf, iw * .23, -ih / 2 + .2, .114, .08, .095, .014);
    }
  });
}

function parapet(m, x, z, w, d, y) {
  box(m.roof, x, y + .065, z, w + .3, .13, d + .3);
  for (const s of [-1, 1]) {
    box(m.trim, x + s * (w / 2 + .15), y + .14, z, .1, .28, d + .3);
    box(m.trim, x, y + .14, z + s * (d / 2 + .15), w + .3, .28, .1);
  }
}

function entry(m, f, row, bowling) {
  const { x, z } = row.entrance, bottom = .14, top = 1.91, height = top - bottom;
  // The wall ends at z - .2; cream reveals carry the actual leaf to the catalog entrance.
  for (const s of [-1, 1]) {
    box(m.annex, x + s * .4075, bottom + height / 2, z - .1, .065, height, .2);
    box(m.trim, x + s * .4075, bottom + height / 2, z + .004, .065, height, .08);
  }
  box(m.trim, x, top - .0325, z - .073, .88, .065, .254);
  box(m.door, x, bottom + (height - .075) / 2, z - .03, .75, height - .075, .06);
  for (const s of [-1, 0, 1]) box(m.brass, x + s * .22, 1.005, z + .009, .017, 1.42, .014);
  for (const yy of [.87, 1.03]) box(m.brass, x + .23, yy, z + .031, .025, .025, .052);
  box(m.brass, x + .23, .95, z + .061, .035, .185, .025);
  atlas(m.labels, x - .045, 1.38, z + .013, .49, .078, [0, 43, 256, 36]);
  box(m.stone, x, .04, z + .04, 1, .08, .4);
  box(m.trim, x, .11, z - .045, .9, .06, .29);
  box(m.dark, x, .145, z + .035, .65, .01, .17);
  const address = bowling ? 0 : f.B ? 2 : 1;
  box(m.door, x + .59, 1.79, f.af + .026, .32, .16, .052);
  atlas(m.labels, x + .59, 1.79, f.af + .057, .29, .13, [address * 85, 0, 85, 40]);
  local(x - .59, 1.74, f.af, '+z', () => {
    box(m.dark, 0, 0, .035, .14, .22, .07);
    roundedBox(m.lamp, 0, 0, .105, .11, .14, .08, .02, soft);
    box(m.brass, 0, .12, .09, .18, .025, .18);
  });
}

function entranceRoof(m, f, row, bowling) {
  parapet(m, f.ax, f.az, f.aw + .1, f.ad + .1, 2.28);
  // A solid green slab retains the full original .70 m projection and .13 m thickness.
  box(m.canopy, f.ax, 2.115, row.entrance.z + .1, f.aw + .25, .13, .7);
  for (const s of [-1, 1]) box(m.brass, f.ax + s * (f.aw / 2 - .12), 2.05, f.af + .18, .045, .07, .36);
  for (let i = 0; i < 9; i++) {
    const x = f.ax - (f.aw + .25) / 2 + (i + .5) * (f.aw + .25) / 9;
    box(m.canopyStripe, x, 2.108, row.entrance.z + .448, .065, .085, .004);
  }
  const sz = row.entrance.z - .12;
  roundedBox(m.door, f.ax, 2.695, sz, 1.8, .75, .09, .022, soft);
  atlas(m.sign, f.ax + .235, 2.705, sz + .05, 1.2, .55, [0, (bowling ? 0 : f.B ? 2 : 1) * 84, 256, 84]);
  for (const s of [-1, 1]) box(m.dark, f.ax + s * .63, 2.405, sz - .025, .045, .25, .045);
  const bx = f.ax - .605;
  cylinder(m.trim, bx, 2.69, sz + .063, .218, .035, { axis: 'z', seg: 16, res: 10 });
  cylinder(m.door, bx, 2.69, sz + .085, .183, .018, { axis: 'z', seg: 16, res: 10 });
  if (bowling) {
    for (const s of [-1, 1]) {
      oval(m.trim, bx + s * .065, 2.66, sz + .103, .035, .09, .013);
      oval(m.trim, bx + s * .065, 2.785, sz + .103, .022, .035, .013);
      box(m.clay, bx + s * .065, 2.735, sz + .12, .038, .022, .008);
    }
    ball(m, bx + .04, 2.6, sz + .122, .075, m.blue, true);
  } else {
    for (const [dx, dy, color] of [[-.07, -.045, m.trim], [.07, -.045, m.clay], [0, .075, m.brass]]) {
      ball(m, bx + dx, 2.69 + dy, sz + .104, .064, color);
    }
  }
}

function planter(m, x, z, scale = 1) {
  cylinder(m.pot, x, .14 * scale, z, .15 * scale, .28 * scale, { seg: 8, res: 10 });
  cylinder(m.trim, x, .275 * scale, z, .16 * scale, .045 * scale, { seg: 8, res: 10 });
  cylinder(m.dark, x, .301 * scale, z, .13 * scale, .009, { seg: 8, res: 10 });
  box(m.wood, x, .43 * scale, z, .022, .27 * scale, .022);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    oval(i % 2 ? m.leafLight : m.leaf, x + Math.cos(a) * .065 * scale, (.45 + i * .08) * scale,
      z + Math.sin(a) * .06 * scale, .14 * scale, .13 * scale, .105 * scale);
  }
}

function bench(m, x, z, w = 1.35) {
  for (const s of [-1, 1]) {
    box(m.dark, x + s * w * .35, .205, z, .055, .41, .29);
    box(m.dark, x + s * w * .35, .59, z - .135, .045, .39, .045);
  }
  for (let i = 0; i < 3; i++) box(m.wood, x, .435, z - .11 + i * .11, w, .05, .09);
  for (const y of [.61, .76]) box(m.wood, x, y, z - .135, w, .1, .045);
  for (const s of [-1, 1]) {
    box(m.dark, x + s * w * .42, .63, z, .04, .035, .33);
    box(m.dark, x + s * w * .42, .535, z + .13, .035, .19, .035);
  }
}

function bin(m, x, z) {
  // Preserve the original pair's .22 m radius and 1.10 m turquoise body.
  cylinder(m.teal, x, .075, z, .22, .15, { seg: 12, res: 10 });
  cylinder(m.teal, x, .7, z, .22, 1.1, { seg: 12, res: 10 });
  cylinder(m.dark, x, 1.255, z, .221, .035, { seg: 12, res: 10 });
  box(m.dark, x, 1.08, z + .216, .18, .065, .018);
  atlas(m.labels, x, .81, z + .227, .26, .06, [0, 227, 128, 29]);
}

function board(m, f, row, bowling) {
  const x = f.wx[0], z = row.entrance.z + .24;
  const cy = .325 * Math.cos(Math.PI / 18) + .014 * Math.sin(Math.PI / 18);
  for (const s of [-1, 1]) {
    const p = box(m.wood, x, cy, z + s * .06, .38, .65, .028);
    transform(p, { rotX: -s * 10, about: [x, cy, z + s * .06] });
  }
  box(m.brass, x, .13, z, .32, .025, .24);
  const p = atlas(m.labels, x, .36, z + .083, .32, .22, [bowling ? 0 : 128, 151, 128, 74]);
  transform(p, { rotX: -10, about: [x, cy, z + .06] });
}

function sportPlaque(m, f, bowling) {
  const x = f.B ? f.right - .98 : f.cx - f.bw * .35, y = f.B ? 2.85 : 2.45;
  local(x, y, f.front, '+z', () => {
    roundedBox(m.trim, 0, 0, .03, 1.04, .72, .06, .025, soft);
    box(m.door, 0, 0, .067, .95, .63, .014);
    atlas(m.labels, 0, .15, .082, .85, .25, [bowling ? 0 : 128, 153, 128, 70]);
    if (bowling) {
      oval(m.trim, -.14, -.18, .084, .045, .085, .01);
      oval(m.trim, -.14, -.055, .084, .027, .035, .01);
      box(m.clay, -.14, -.1, .098, .044, .022, .008);
      ball(m, .115, -.17, .083, .095, m.blue, true);
    } else {
      for (const [dx, dy, color] of [[-.14, -.19, m.trim], [.14, -.19, m.clay], [0, -.075, m.brass]]) {
        ball(m, dx, dy, .083, .073, color);
      }
    }
  });
}

function rear(m, f) {
  local(f.cx - f.bw * .21, 0, f.back, '-z', () => {
    box(m.door, 0, 1.05, .055, .78, 1.78, .07);
    for (const s of [-1, 1]) box(m.trim, s * .4275, 1.075, .065, .075, 1.83, .08);
    box(m.trim, 0, 1.955, .065, .93, .07, .08);
    box(m.brass, -.26, 1.04, .119, .027, .2, .045);
    box(m.stone, 0, .045, .09, 1.04, .09, .18);
    box(m.trim, 0, .125, .055, .92, .07, .11);
    atlas(m.labels, 0, 1.53, .096, .56, .071, [0, 84, 256, 32]);
    box(m.dark, 0, 2.1, .052, .29, .11, .104);
    box(m.lamp, 0, 2.085, .112, .2, .055, .02);
  });
  pane(m, f.cx - f.bw * .21, 2.68, f.back, 1.65, .49, '-z');
  local(f.cx + f.bw * .23, 1.65, f.back + .02, '-z', () => {
    for (const s of [-1, 1]) {
      box(m.dark, s * .31, -.29, .09, .04, .04, .18);
      box(m.dark, s * .31, -.16, .023, .04, .27, .046);
    }
    roundedBox(m.trim, 0, 0, .095, .94, .54, .18, .025, soft);
    cylinder(m.dark, -.18, 0, .19, .184, .014, { axis: 'z', seg: 12, res: 10 });
    cylinder(m.steel, -.18, 0, .201, .06, .008, { axis: 'z', seg: 8, res: 10 });
    for (let i = -2; i <= 2; i++) box(m.steel, -.18, i * .06, .207, .31, .012, .008);
    for (let i = 0; i < 5; i++) box(m.dark, .26, -.15 + i * .075, .191, .21, .018, .012);
    box(m.trim, .5, -.35, .045, .035, .65, .06);
    box(m.trim, .38, -.04, .045, .27, .035, .06);
  });
  for (const x of [f.left + .12, f.right - .12]) {
    const y0 = .14, y1 = f.top - .02;
    cylinder(m.pipe, x, (y0 + y1) / 2, f.back - .068, .033, y1 - y0, { seg: 8, res: 10 });
    for (const y of [.55, 1.85, f.top - .25]) box(m.steel, x, y, f.back - .043, .085, .035, .086);
    box(m.pipe, x, .11, f.back - .105, .066, .1, .15);
    box(m.pipe, x, f.top - .08, f.back - .035, .066, .065, .07);
  }
  box(m.pipe, f.cx, f.top - .1, f.back - .025, f.bw - .12, .065, .05);
}

function roof(m, f, row) {
  if (!f.B) {
    parapet(m, f.cx, f.cz, f.bw, f.bd, f.top);
    for (const x of [f.cx - 1.1, f.cx + 1.1]) {
      box(m.dark, x, 3.6825, f.cz - .3, .86, .045, .55);
      box(m.steel, x, 3.735, f.cz - .3, .73, .06, .45);
      for (let i = 0; i < 4; i++) box(m.dark, x, 3.769, f.cz - .465 + i * .11, .65, .008, .028);
    }
    return;
  }
  const rw = f.bw + .1, rd = f.bd + .3, rise = .85;
  prism(m.roof, m.roof, f.cx, f.top, f.cz, rw, rd, rise, { ridge: 'x', slab: .11, res: 0, uv: 2 });
  for (const s of [-1, 1]) box(m.roof, f.cx, f.top - .055, f.cz + s * rd / 2, rw, .11, .09);
  cylinder(m.roof, f.cx, 4.83, f.cz, row.h - 4.83, rw, { axis: 'x', seg: 12, res: 10 });
  // Fine standing seams follow both original slopes without changing their outline.
  const angle = Math.atan2(rise, rd / 2) * 180 / Math.PI;
  for (let i = 1; i < 5; i++) for (const s of [-1, 1]) {
    const x = f.cx - rw / 2 + i * rw / 5;
    const p = box(m.roofSeam, x, f.top + rise / 2 + .061, f.cz + s * rd / 4,
      .014, .012, Math.hypot(rd / 2, rise));
    transform(p, { rotX: s * angle, about: [x, f.top + rise / 2 + .061, f.cz + s * rd / 4] });
  }
  // Keep the original rear-left ventilator a low, wide unit on the rear slope.
  const vx = f.cx - f.bw * .32, vz = f.cz - f.bd * .22;
  const vy = 4.83 - rise * Math.abs(vz - f.cz) / (rd / 2);
  const start = allParts().length;
  box(m.roof, vx, vy + .052, vz, .98, .055, .66);
  box(m.trim, vx, vy + .13, vz, .9, .1, .585);
  box(m.trim, vx, vy + .193, vz, .94, .026, .62);
  for (let i = 0; i < 5; i++) box(m.dark, vx - .3 + i * .15, vy + .17, vz + .298, .045, .05, .018);
  for (const p of allParts().slice(start)) transform(p, { rotX: -angle, about: [vx, vy, vz] });
}

export async function makeHall(row, kind) {
  const bowling = kind === 'bowling', f = form(row, row.h > 4), materials = [], m = {};
  const add = (name, color, extra = {}) => m[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.87, .735, .465, 1] : bowling ? [.9, .82, .63, 1] : [.92, .845, .66, 1]);
  add('annex', [.9473, .8714, .7084, 1]); add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('door', f.B ? [.065, .14, .24, 1] : [.1384, .2623, .227, 1]);
  add('roof', [.1221, .1779, .2016, 1]); add('roofSeam', [.105, .155, .176, 1]);
  add('canopy', [.2831, .3663, .1812, 1]); add('canopyStripe', rgb(P.butter, .65));
  add('teal', [.1912, .5333, .5029, 1]); add('blue', rgb(P.navy, .38));
  add('clay', rgb(P.clay, .64)); add('brass', [.6172, .402, .1651, 1]);
  add('dark', rgb(P.charcoal, .22)); add('steel', rgb(P.steel, .44));
  add('pipe', rgb(P.teal, .45)); add('lamp', rgb(P.butter));
  add('curtain', rgb(f.B ? P.peach : P.butter, .84));
  add('pot', rgb(P.clay, .67)); add('leaf', rgb(P.sage, .38)); add('leafLight', rgb(P.mint, .49));
  add('felt', rgb(P.teal, .4));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('brick', [1, 1, 1, 1], { texture: 3 });

  box(m.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(m.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  box(m.brick, f.cx, .3, f.cz, f.bw + .014, .24, f.bd + .014, { uv: 1.5 });
  box(m.stone, f.ax, .1, f.az, f.aw + .15, .16, f.ad + .15);
  box(m.annex, f.ax, 1.23, f.az, f.aw, 2.1, f.ad);
  roof(m, f, row); entranceRoof(m, f, row, bowling);
  for (let i = 0; i < 2; i++) pane(m, f.wx[i], 1.165, f.af, f.windowW, 1.23, '+z', { bowling, alternate: i === 1 });
  for (const z of f.sideZ) pane(m, f.right, 2.39, z, f.sideW, .78, '+x');
  entry(m, f, row, bowling); rear(m, f); sportPlaque(m, f, bowling);

  bench(m, f.right - .85, row.entrance.z + .015, f.B ? 1.45 : 1.25);
  bin(m, f.cx + f.bw * .35, f.front + .3);
  bin(m, f.B ? f.left + .2 : f.cx - f.bw * .35, f.B ? row.entrance.z + .1 : f.front + .3);
  planter(m, f.B ? f.right - .28 : f.left + .4, f.B ? row.entrance.z - .5 : row.entrance.z - .1, .9);
  planter(m, f.ax + f.aw * .43, row.entrance.z + .12, .72);
  board(m, f, row, bowling);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
