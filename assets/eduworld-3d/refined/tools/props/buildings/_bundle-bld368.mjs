import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld368-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 10 };

// Measured originals, following the row-derived reviewed terminal plan.
export function form(row) {
  const B = row.short.includes('-b-'), bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.55 : 2.35);
  const cx = B ? .075 : 0, cz = B ? -.775 : -.875;
  return { B, bw, bd, cx, cz, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, edge: row.d / 2,
    top: B ? 3.13 : 2.78, ridge: B ? 4.03 : 3.23, rw: bw + .5, rd: bd + .5,
    wx: [-.37, -.185, .185, .37].map(t => cx + bw * t), ww: bw * .115 + .13 };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]), v = vertices[2].map((n, k) => n - vertices[0][k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross), n = cross.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
}

function roofHeight(f, x, z) {
  const a = 1 - Math.abs(z - f.cz) / (f.rd / 2);
  const b = f.B ? 1 : (f.rw / 2 - Math.abs(x - f.cx)) / (f.rw / 4);
  return f.top + (f.ridge - f.top) * Math.max(0, Math.min(1, a, b));
}

function roof(M, f, H) {
  const x = f.cx, z = f.cz, hw = f.rw / 2, hd = f.rd / 2;
  const fl = [x - hw, f.top, z + hd], fr = [x + hw, f.top, z + hd];
  const bl = [x - hw, f.top, z - hd], br = [x + hw, f.top, z - hd];
  const rl = [x - hw * (f.B ? 1 : .5), f.ridge, z], rr = [x + hw * (f.B ? 1 : .5), f.ridge, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  if (f.B) {
    face(M.slate, [[x - hw, f.top - .1, z - hd], [x - hw, f.top - .1, z + hd], fl, rl, bl]);
    face(M.slate, [[x + hw, f.top - .1, z + hd], [x + hw, f.top - .1, z - hd], br, rr, fr]);
    cylinder(M.slate, x, H - .05, z, .05, f.rw, { axis: 'x', seg: 8, res: 20 });
  } else {
    face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
    for (const s of [-1, 1]) box(M.slate, x + s * hw, f.top, z, .10, .12, f.rd);
  }
  for (const s of [-1, 1]) box(M.slate, x, f.top - (f.B ? .05 : 0), z + s * hd, f.rw, .12, f.B ? .09 : .10);
  const vx = f.cx - f.bw * .25, vz = f.cz - f.bd * .32, vy = roofHeight(f, vx, vz);
  box(M.steel, vx, vy + .025, vz, .57, .16, .36);
  box(M.slate, vx, vy + .12, vz, .64, .04, .43);
  for (let i = 0; i < 5; i++) box(M.metal, vx - .20 + i * .10, vy + .025, vz - .187, .035, .09, .014);
}

function wallWithOpenings(M, f, rear, holes) {
  const t = .20, z = rear ? f.back + t / 2 : f.front - t / 2;
  let start = f.left + t;
  for (const h of [...holes].sort((a, b) => a.x - b.x)) {
    const left = h.x - h.w / 2, right = h.x + h.w / 2;
    if (left > start) box(M.wall, (start + left) / 2, (.18 + f.top) / 2, z, left - start, f.top - .18, t);
    if (h.low > .18) box(M.wall, h.x, (.18 + h.low) / 2, z, h.w, h.low - .18, t);
    if (h.high < f.top) box(M.wall, h.x, (h.high + f.top) / 2, z, h.w, f.top - h.high, t);
    start = right;
  }
  if (start < f.right - t) box(M.wall, (start + f.right - t) / 2, (.18 + f.top) / 2, z, f.right - t - start, f.top - .18, t);
}

function shell(M, f) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - .10), (.18 + f.top) / 2, f.cz, .20, f.top - .18, f.bd);
  const holes = f.wx.map(x => ({ x, w: f.ww, low: .73, high: 2.21 }));
  holes.push({ x: f.cx, w: 1.11, low: .18, high: 2.21 });
  wallWithOpenings(M, f, false, holes);
  wallWithOpenings(M, f, true, [{ x: f.cx - .29 * f.bw, w: .86, low: .18, high: 1.96 },
    { x: f.cx, w: 1.15, low: 1.18, high: 2.24 }]);
  box(M.floor, f.cx, .193, f.cz, f.bw - .4, .025, f.bd - .4);
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 + .008), .29, f.cz, .016, .13, f.bd);
  box(M.trim, f.cx, .29, f.back - .008, f.bw, .13, .016);
}

function window(M, x, y, z, w, h, angle, scene = -1) {
  local(x, y, z, angle, () => {
    // Preserve the originals' flat, opaque jade glass and 65 / 35 mm frames.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
      box(M.curtain, s * (w / 2 - .12), .025, .102, .055, h - .20, .012);
    }
    box(M.trim, 0, 0, .125, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .125, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    if (scene >= 0) {
      box(M.wood, 0, -.39, .108, w - .24, .045, .045);
      if (scene % 2 === 0) {
        box(M.metal, .15, -.20, .111, .33, .25, .018);
        box(M.screen, .15, -.19, .126, .27, .17, .009);
        box(M.metal, .15, -.345, .111, .035, .07, .022);
        box(M.paper, -.24, -.22, .112, .15, .28, .025);
        box(M.accent, -.24, -.19, .13, .10, .045, .009);
      } else {
        for (let i = 0; i < 3; i++) {
          box([M.accent, M.clay, M.gold][i], -.24 + i * .23, -.22, .111, .15, .28 + i % 2 * .035, .022);
          box(M.paper, -.24 + i * .23, -.20, .128, .095, .06, .008);
        }
      }
    } else {
      box(M.pot, w * .20, -h / 2 + .13, .109, .11, .12, .024);
      box(M.leaf, w * .20, -h / 2 + .24, .116, .15, .16, .018);
    }
  });
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .05, .13, .20, .10);
    box(M.lamp, 0, 0, .109, .085, .13, .018);
    box(M.metal, 0, .115, .07, .18, .03, .15);
  });
}

function entrance(M, f, row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(row.entrance.z - f.edge - .15) > .0001) throw Error('Unexpected entrance approach');
  const x = row.entrance.x, front = f.edge - .052, back = f.front - .02, depth = front - back;
  // The catalog marker is 15 cm outside the geometry: meet its axis at the
  // footprint edge using slim glazed returns beneath the original canopy.
  for (const s of [-1, 1]) {
    for (const py of [.2125, 1.9175]) box(M.trim, x + s * .5225, py, (front + back) / 2, .065, .065, depth);
    box(M.door, x + s * .5225, 1.065, (front + back) / 2, .032, 1.64, depth - .16); // dark returned jambs, not a glass vestibule
    // Rails sit outside the pane, with a 5 mm gap between their front faces.
    box(M.trim, x + s * .5525, 1.065, (front + back) / 2, .018, .035, depth - .16);
    box(M.trim, x + s * .5525, 1.065, (front + back) / 2, .018, 1.64, .035);
    box(M.trim, x + s * .5225, 1.065, back + .04, .065, 1.77, .08);
    box(M.trim, x + s * .5225, 1.065, front - .015, .065, 1.77, .08);
  }
  box(M.trim, x, 1.9175, (front + back) / 2, 1.11, .065, depth + .08);
  box(M.door, x, 1.005, front - .035, .95, 1.65, .07);
  for (const dx of [-.285, 0, .285]) box(M.brass, x + dx, 1.005, front + .012, .018, 1.45, .016);
  for (const s of [-1, 1]) box(M.glass, x + s * .18, 1.41, front + .009, .22, .45, .018);
  box(M.gold, x + .29, 1.01, front + .038, .026, .23, .026);
  for (const y of [.91, 1.11]) box(M.gold, x + .29, y, front + .019, .026, .025, .05);
  box(M.stone, x, .04, f.edge - .20, 1.16, .08, .40);
  box(M.trim, x, .12, f.edge - .27, 1.06, .08, .38);
  box(M.dark, x, .165, f.edge - .19, .76, .01, .22);
  for (let i = 0; i < 6; i++) box(M.gold, x - .34 + i * .136, .087, f.edge - .025, .055, .014, .04);
  atlas(M.labels, [0, 224, 128, 32], x - .08, .66, front + .006, .57, .13);
  lamp(M, x + .65, 1.69, front - .11);
  box(M.trim, x + .584, 1.69, front - .035, .13, .23, .09);
  box(M.glass, f.cx, 2.105, f.front + .077, .98, .08, .036);
  for (const s of [-1, 1]) box(M.trim, f.cx, 2.105 + s * .0725, f.front + .03, 1.11, .065, .075);
}

function rearDoor(M, f) {
  local(f.cx - f.bw * .29, 0, f.back, 180, () => {
    box(M.door, 0, 1.02, .065, .72, 1.68, .06);
    for (const s of [-1, 1]) box(M.trim, s * .395, 1.07, .035, .07, 1.78, .09);
    box(M.trim, 0, 1.925, .035, .86, .07, .09);
    for (const dx of [-.21, 0, .21]) box(M.brass, dx, 1.02, .106, .018, 1.46, .012);
    for (let i = 0; i < 3; i++) box(M.steel, 0, 1.60 + i * .055, .107, .43, .018, .016);
    box(M.gold, .23, 1.0, .132, .026, .20, .026);
    box(M.stone, 0, .045, .12, .96, .09, .24);
    box(M.trim, 0, .135, .095, .86, .09, .19);
    atlas(M.labels, [0, 96, 256, 32], 0, 2.17, .008, .95, .13);
  });
  lamp(M, f.cx - .29 * f.bw + .62, 1.83, f.back, 180);
}

function canopies(M, f, kind) {
  const w = f.bw + 1;
  box(M.canopy, f.cx, 2.445, f.front + 1.05, w, .13, 2);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (w / 2 - .10), z = f.edge - .10;
    box(M.post, x, 1.19, z, .10, 2.38, .10);
    box(M.brass, x, .055, z, .105, .11, .105);
    box(M.post, x, 2.345, z - .09, .10, .07, .28);
  }
  if (f.B) {
    const sideBack = f.cz - (f.bd + 1) / 2, sideFront = f.front + .05;
    box(M.canopy, f.left - .10, 2.445, (sideBack + sideFront) / 2, 1.10, .13, sideFront - sideBack);
    box(M.canopy, f.left - .575, 2.445, f.front + .275, .15, .13, .45);
    for (const x of [f.left - .55, f.left + .35]) box(M.post, x, 1.19, f.front + .40, .10, 2.38, .10);
  }
  const index = kind * 2 + Number(f.B);
  box(M.accent, f.cx, 2.425, f.front + .12, 1.8, .75, .09);
  atlas(M.mainSign, [index % 2 * 256, Math.floor(index / 2) * 96, 256, 96], f.cx, 2.425, f.front + .171, 1.72, .66, '+z', 512, 192);
  for (const s of [-1, 1]) box(M.brass, f.cx + s * .70, 2.61, f.front + .055, .045, .12, .11);
  // The repeat meets the canopy underside and stays inside its front edge.
  // Its face is 6 mm ahead of its case, never coplanar with the green slab.
  box(M.accent, f.cx, 2.215, f.edge - .0445, 3.72, .33, .075);
  atlas(M.names, [0, index * 64, 512, 64], f.cx, 2.215, f.edge - .0008, 3.63, .285, '+z', 512, 256);
  const count = Math.floor(w / .46);
  for (let i = 0; i < count; i++) if (i % 2 === 0) box(M.trim, f.cx - w / 2 + (i + .5) * w / count, 2.435, f.edge - .007, w / count * .48, .055, .014);
  for (const x of [f.cx - f.bw * .25, f.cx + f.bw * .25]) {
    box(M.metal, x, 2.36, f.front + 1.30, .39, .04, .11);
    box(M.lamp, x, 2.333, f.front + 1.30, .32, .014, .075);
  }
  for (const s of [-1, 1]) {
    const x = f.cx + s * f.bw * .31, z = f.edge - .05;
    box(M.metal, x, 2.29, z, .025, .18, .025);
    box(M.accent, x, 2.105, z, .80, .22, .06);
    atlas(M.labels, [s < 0 ? 0 : 128, 64, 128, 32], x, 2.105, z + .037, .73, .17);
  }
}

function plant(M, x, z, s = 1) {
  cylinder(M.pot, x, .13 * s, z, .14 * s, .26 * s, { seg: 8, res: 10 });
  cylinder(M.pot, x, .26 * s, z, .155 * s, .04 * s, { seg: 8, res: 10 });
  cylinder(M.dark, x, .284 * s, z, .13 * s, .008, { seg: 8, res: 10 });
  box(M.wood, x, .39 * s, z, .022, .25 * s, .022);
  for (let i = 0; i < 3; i++) {
    const y = (.42 + i % 2 * .10) * s;
    transform(roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(i * 2.4) * .06 * s, y,
      z + Math.sin(i * 2.4) * .06 * s, .24 * s, .23 * s, .16 * s, .05 * s, soft), { rotY: i * 63, about: [x, y, z] });
  }
}

function bench(M, x, z, w = 1.25) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .36, .205, z, .055, .41, .30);
    box(M.metal, x + s * w * .36, .56, z - .12, .045, .40, .045);
    box(M.metal, x + s * w * .43, .57, z, .045, .035, .30);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .435, z - .10 + i * .10, w, .05, .08, { uv: .8 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .60 + i * .12, z - .12, w, .08, .035, { uv: .8 });
}

function passengerDetails(M, f, kind) {
  const x = f.left + .43, z = f.front + .53;
  box(M.metal, x, .025, z, .47, .05, .36);
  roundedBox(M.accent, x, .68, z, .40, 1.26, .30, .025, soft);
  box(M.metal, x, .94, z + .16, .32, .27, .024);
  box(M.screen, x, .95, z + .177, .26, .19, .012);
  atlas(M.labels, [kind * 128, 128, 128, 32], x, 1.23, z + .158, .36, .085);
  if (kind) {
    box(M.dark, x, .68, z + .16, .25, .03, .018);
    box(M.gold, x, .63, z + .20, .28, .025, .09);
    box(M.paper, x + .05, .64, z + .235, .12, .012, .12);
  } else {
    cylinder(M.gold, x, .69, z + .172, .065, .025, { axis: 'z', seg: 10, res: 10 });
    for (let i = 0; i < 4; i++) box(M.metal, x - .09 + i * .06, .48, z + .16, .018, .11, .014);
  }
  for (const side of [-1, 1]) bench(M, f.cx + side * f.bw * .265, f.edge - .73, kind ? 1.16 : 1.34);
  for (const side of [-1, 1]) plant(M, f.cx + side * (f.bw / 2 - .28), f.edge - .56, f.B ? .95 : .85);
  local(f.right, 1.68, f.cz + .75, 90, () => {
    box(M.accent, 0, 0, .035, 1.20, .79, .07);
    atlas(M.travel, [0, kind * 128, 256, 128], 0, 0, .077, 1.11, .68);
  });
  box(M.accent, f.right - .24, f.B ? 2.81 : 2.19, f.front + .025, .38, .17, .05);
  atlas(M.labels, [Number(f.B) * 128, kind * 32, 128, 32], f.right - .24, f.B ? 2.81 : 2.19, f.front + .056, .34, .13);
  if (f.B) {
    const bx = f.right - .91, bz = f.front + .57;
    for (const s of [-1, 1]) {
      box(M.metal, bx + s * .32, .23, bz, .035, .46, .42);
      box(M.metal, bx + s * .32, .57, bz - .19, .035, .46, .035);
    }
    for (let i = 0; i < 4; i++) box(M.steel, bx, .46, bz - .15 + i * .10, .70, .035, .025);
    roundedBox(kind ? M.clay : M.accent, bx + .08, .66, bz, .26, .35, .25, .02, soft);
    box(M.gold, bx + .08, .845, bz, .14, .025, .05);
  }
}

function utilities(M, f) {
  const x = f.cx + .30 * f.bw, y = f.B ? 2.09 : 1.91, z = f.back - .12;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .26, y - .26, f.back - .12, .045, .04, .27);
    box(M.metal, x + s * .26, y - .18, f.back - .025, .045, .20, .05);
  }
  roundedBox(M.trim, x, y, z, .78, .48, .22, .025, soft);
  cylinder(M.dark, x - .15, y, z - .12, .16, .02, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, x - .15, y, z - .136, .055, .012, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .048, z - .14, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.metal, x + .23, y - .14 + i * .07, z - .118, .16, .018, .012);
  box(M.pipe, x + .44, y - .35, f.back - .025, .045, .57, .05);
  const gutterZ = f.cz - f.rd / 2, gutterY = f.top - (f.B ? .05 : 0);
  for (const px of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, px, (gutterY + .12) / 2, f.back - .065, .032, gutterY - .12, { seg: 8, res: 10 });
    box(M.pipe, px, gutterY - .035, (gutterZ + f.back - .065) / 2, .064, .07, f.back - .065 - gutterZ);
    for (const py of [.40, 1.45, gutterY - .18]) box(M.metal, px, py, f.back - .034, .085, .03, .068);
    box(M.pipe, px, .12, f.back - .095, .064, .07, .12);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .46 - i * .39;
    roundedBox(i ? M.accent : M.canopy, bx, .25, f.back - .12, .30, .50, .20, .025, soft);
    box(M.metal, bx, .515, f.back - .12, .32, .03, .22);
    atlas(M.labels, [i * 128, 160, 128, 32], bx, .31, f.back - .227, .25, .09, '-z');
  }
  const ex = f.left + .40;
  box(M.metal, ex, 1.40, f.back - .012, .43, .60, .024);
  box(M.steel, ex, 1.40, f.back - .055, .38, .54, .07);
  box(M.brass, ex + .12, 1.39, f.back - .097, .018, .08, .014);
  box(M.pipe, ex, .75, f.back - .035, .035, .75, .035);
}

export async function makeWaitingHall(row, kind) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld368-${name}`, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('canopy', f.B ? [.255, .35, .15, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.6172, .402, .1651, 1]);
  add('gold', [.6584, .4397, .147, 1]);
  const accent = kind ? (f.B ? [.10, .25, .27, 1] : [.29, .15, .10, 1]) : (f.B ? [.09, .16, .27, 1] : [.1384, .2623, .227, 1]);
  add('door', accent); add('accent', accent); add('metal', rgb(P.charcoal, .52));
  add('dark', rgb(P.charcoal, .37)); add('steel', rgb(P.steel, .51)); add('pipe', rgb(P.teal, .54));
  add('paper', rgb(P.cream)); add('curtain', rgb(f.B ? P.peach : P.ivory));
  add('floor', rgb(P.sand)); add('screen', rgb(P.sky, .80)); add('clay', rgb(P.clay, .75));
  add('lamp', rgb(P.butter)); add('pot', rgb(f.B ? P.teal : P.clay, .72));
  add('leaf', rgb(P.sage, .43)); add('leafLight', rgb(P.mint, .57));
  for (const [key, texture] of [['names', 0], ['labels', 1], ['travel', 2], ['wood', 3], ['mainSign', 4]]) add(key, [1, 1, 1, 1], { texture });
  shell(M, f); roof(M, f, row.h);
  for (let i = 0; i < f.wx.length; i++) window(M, f.wx[i], 1.47, f.front, f.ww, 1.48, 0, i + kind);
  window(M, f.cx, 1.71, f.back, 1.15, 1.06, 180);
  canopies(M, f, kind); entrance(M, f, row); rearDoor(M, f);
  passengerDetails(M, f, kind); utilities(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
