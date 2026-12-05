import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { REGIONS, bundleTextures } from './_bundle-bld260-art.mjs';

const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const color = (c, k = 1) => [...c.map(v => linear(v * k / 255)), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const soft = { seg: 1, res: 10 };

// The reviewed bld202 form(row, B), with the original C08 plan and offsets.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  const f = { B, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: B ? 4.13 : 2.63,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd] };
  if (B) Object.assign(f, { uw: .2 * bw + .13, room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] });
  return f;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, key, x, y, z, w, h, facing = '+z', sheetW = 256, sheetH = 256) {
  const [u, v, rw, rh] = Array.isArray(key) ? key : REGIONS[key];
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = [u / sheetW, (v + rh) / sheetH, (u + rw) / sheetW, (v + rh) / sheetH,
    (u + rw) / sheetW, v / sheetH, u / sheetW, v / sheetH];
  return p;
}

function face(mat, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]), v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), normal = n.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] / 1.8, p[2] / 1.8]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function leaf(mat, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let r = 1; r < 4; r++) for (let j = 0; j <= seg; j++) {
    const a = -Math.PI / 2 + r * Math.PI / 4, b = j / seg * Math.PI * 2;
    const n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
    positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
    const nn = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...nn);
    normals.push(...nn.map(v => v / length)); uvs.push(j / seg, r / 4);
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, 1 + j, 2 + j);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

// Real window/door openings avoid nested solid boxes darkening the glazing.
function wall(mat, center, width, top, holes, side = false) {
  const lo = center[0] - width / 2, hi = center[0] + width / 2;
  const levels = [...new Set([.18, top, ...holes.flatMap(o => [o.y - o.h / 2, o.y + o.h / 2])])].sort((a, b) => a - b);
  const strip = (a, b, y0, y1) => {
    if (b - a < .001 || y1 - y0 < .001) return;
    if (side) box(mat, center[1], (y0 + y1) / 2, (a + b) / 2, .16, y1 - y0, b - a);
    else box(mat, (a + b) / 2, (y0 + y1) / 2, center[1], b - a, y1 - y0, .16);
  };
  for (let i = 0; i < levels.length - 1; i++) {
    const y0 = levels[i], y1 = levels[i + 1], mid = (y0 + y1) / 2;
    if (y0 < .18 - 1e-6 || y1 > top + 1e-6) continue;
    const open = holes.filter(o => Math.abs(mid - o.y) < o.h / 2).sort((a, b) => a.x - b.x);
    let cursor = lo;
    for (const o of open) { strip(cursor, o.x - o.w / 2, y0, y1); cursor = Math.max(cursor, o.x + o.w / 2); }
    strip(cursor, hi, y0, y1);
  }
}

function hipRoof(m, f, row) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63;
  const fl = [f.cx - hw, e, f.cz + hd], fr = [f.cx + hw, e, f.cz + hd];
  const bl = [f.cx - hw, e, f.cz - hd], br = [f.cx + hw, e, f.cz - hd];
  const rl = [f.cx - hw / 2, row.h, f.cz], rr = [f.cx + hw / 2, row.h, f.cz];
  for (const points of [[fl, fr, rr, rl], [br, bl, rl, rr], [bl, fl, rl], [fr, br, rr]]) face(m.roof, points);
  for (const s of [-1, 1]) {
    box(m.slate, f.cx, e, f.cz + s * hd, hw * 2, .12, .10);
    box(m.slate, f.cx + s * hw, e, f.cz, .10, .12, hd * 2);
  }
  box(m.slate, f.cx, row.h - .018, f.cz, hw, .036, .065);
  const vz = f.back + .8, vx = f.cx + .7;
  const surface = e + (row.h - e) * (1 - Math.abs(vz - f.cz) / hd);
  box(m.metal, vx, surface + .05, vz, .28, .18, .24);
  box(m.slate, vx, surface + .155, vz, .34, .03, .29);
}

function terrace(m, f, row) {
  box(m.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(m.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(m.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(m.stone, x, 4.28, z, w + .15, .04, d + .15);
  box(m.wall, x, 4.625, z, w, .65, d);
  prism(m.roof, m.slate, x, 4.95, z, w + .4, d + .4, .7, { ridge: 'x', slab: .08, uv: 1.8, res: 0 });
  for (const s of [-1, 1]) box(m.slate, x, 4.90, z + s * (d / 2 + .2), w + .4, .12, .09);
  cylinder(m.slate, x, 5.65, z, row.h - 5.65, w + .4, { axis: 'x', seg: 8, res: 10 });
  box(m.door, x + .21, 4.575, z + d / 2 + .014, .4, .5, .028);
  for (const s of [-1, 1]) box(m.trim, x + .21 + s * .222, 4.575, z + d / 2 + .022, .044, .55, .044);
  box(m.trim, x + .21, 4.84, z + d / 2 + .022, .488, .04, .044);
  box(m.brass, x + .33, 4.58, z + d / 2 + .044, .025, .09, .025);
  for (let i = 0; i < 4; i++) box(m.metal, x - .4, 4.45 + i * .075, z + d / 2 + .022, .3, .025, .044);
  const tx = f.cx + .27 * f.bw, tz = f.cz - .18 * f.bd;
  box(m.metal, tx, 4.30, tz, .55, .08, .5);
  cylinder(m.steel, tx, 4.555, tz, .225, .43, { seg: 10, res: 10 });
  for (const y of [4.39, 4.72]) cylinder(m.metal, tx, y, tz, .23, .025, { seg: 10, res: 10 });
  cylinder(m.steel, tx, 4.795, tz, .245, .05, { seg: 10, res: 10 });
  box(m.pipe, tx + .25, 4.41, tz, .065, .035, .045);
  box(m.pipe, tx + .275, 4.345, tz, .035, .13, .045);
}

function window(m, x, y, z, w, h, angle = 0, display = -1, nail = false) {
  local(x, y, z, angle, () => {
    const iw = w - .13, ih = h - .13;
    box(m.glass, 0, 0, .098, iw, ih, .024);
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 - .0325), 0, .095, .065, h, .075);
      box(m.trim, 0, s * (h / 2 - .0325), .095, iw, .065, .075);
    }
    if (display >= 0) label(m.display, [(display % 2) * 128, nail ? 128 : 0, 128, 128], 0, 0, .115, iw, ih);
    else {
      for (const s of [-1, 1]) box(m.curtain, s * (iw / 2 - .035), .01, .115, .055, ih - .05, .006);
      box(m.pot, iw * .25, -ih / 2 + .075, .119, .12, .13, .018);
      leaf(m.leaf, iw * .25, -ih / 2 + .20, .122, .09, .10, .014);
    }
    box(m.trim, 0, 0, .145, .035, ih, .024);
    box(m.trim, 0, -.0475, .145, iw, .035, .024);
    box(m.trim, 0, -h / 2 - .005, .105, w + .09, .07, .19);
  });
}

function canopy(m, f, row, nail) {
  const cy = f.B ? 2.215 : 2.015, cw = f.bw + (f.B ? .45 : .2), front = row.d / 2;
  if (f.B) {
    // Three abutting rectangles retain the solid L without coplanar overlap.
    box(m.canopy, f.cx, cy, f.front + .725, cw, .13, 1.20);
    box(m.canopy, f.cx - .175, cy, f.front + .05, f.bw + .10, .13, .15);
    box(m.canopy, f.right + .20, cy, f.cz, .65, .13, f.bd + .25);
    for (const s of [-1, 1]) box(m.post, f.cx + s * (cw / 2 - .1), 1.075, front - .10, .10, 2.15, .10);
  } else box(m.canopy, f.cx, cy, f.front + .43, cw, .13, .90);
  box(m.canopy, f.cx, cy - .105, front - .017, cw, .08, .026);
  const stripes = Math.floor(cw / .34);
  for (let i = 0; i < stripes; i += 2) decal(m.trim, f.cx - cw / 2 + (i + .5) * cw / stripes,
    cy - .105, front - .002, cw / stripes, .072, '+z');
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395, bottom = sy - .375, support = cy + .065;
  for (const s of [-1, 1]) box(m.metal, f.cx + s * .55, (bottom + support) / 2, sz - .015, .04, bottom - support, .05);
  roundedBox(m.signBase, f.cx, sy, sz, 1.65, .75, .09, .018, soft);
  label(m.signs, `${nail ? 'nail' : 'barber'}${f.B ? 'B' : 'A'}`, f.cx, sy, sz + .051, 1.58, .67, '+z', 512, 256);
}

function entrance(m, f, row, nail) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C08 entrance must face +z');
  const top = f.B ? 2.09 : 1.94, height = top - .26, reveal = z - f.front;
  for (const s of [-1, 1]) {
    box(m.wall, x + s * .415, (.18 + top) / 2, f.front + reveal / 2, .07, top - .18, reveal);
    box(m.trim, x + s * .415, (.18 + top) / 2, z - .02, .07, top - .18, .085);
  }
  box(m.trim, x, top - .04, f.front + reveal / 2, .90, .08, reveal + .04);
  // The door leaf's outer plane, before handles, is exactly the interaction point.
  box(m.door, x, .18 + height / 2, z - .03, .76, height, .06);
  for (const s of [-1, 1]) box(m.brass, x + s * .245, .18 + height / 2, z + .009, .018, height - .2, .018);
  box(m.brass, x, .30, z + .012, .64, .055, .018);
  for (const yy of [.82, 1.03]) box(m.brass, x + .245, yy, z + .035, .035, .025, .07);
  box(m.brass, x + .245, .925, z + .072, .025, .235, .026);
  label(m.labels, 'open', x - .015, f.B ? 1.49 : 1.40, z + .019, .40, .12);
  box(m.stone, x, .04, z + .045, .99, .08, .36);
  box(m.trim, x, .115, z - .06, .91, .07, .30);
  box(m.stone, x, .165, f.front + reveal / 2, .83, .03, reveal);
  box(m.dark, x, .155, z - .045, .60, .01, .20);
  box(m.metal, x, top - .005, z - .09, .24, .10, .18);
  box(m.light, x, top - .06, z - .055, .17, .01, .14);
  const number = (nail ? 2 : 0) + (f.B ? 1 : 0);
  box(m.signBase, x + .60, 1.80, f.front + .018, .31, .17, .036);
  label(m.labels, [number * 64, 0, 64, 32], x + .60, 1.80, f.front + .041, .28, .14);
  label(m.labels, 'hours', x - .59, 1.89, f.front + .009, .29, .073);
}

function rearDoor(m, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(m.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(m.trim, s * .365, .965, .045, .08, 1.57, .08);
    box(m.trim, 0, 1.71, .045, .81, .08, .08);
    for (const dx of [-.20, 0, .20]) box(m.brass, dx, .90, .145, .018, 1.20, .014);
    box(m.brass, .21, .92, .17, .025, .20, .06);
    box(m.stone, 0, .06, .10, .87, .12, .22);
    box(m.trim, 0, .15, .06, .75, .06, .14);
    box(m.metal, .56, 1.72, .06, .18, .20, .12);
    box(m.light, .56, 1.72, .128, .12, .13, .016);
    // A small folded drip edge is fixed to the service doorway's head.
    box(m.slate, 0, 1.79, .077, .89, .035, .17);
    label(m.labels, 'rear', 0, 1.91, .008, .57, .14);
  });
}

function plant(m, x, z, scale = 1, flower = false, floor = 0) {
  cylinder(m.pot, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(m.trim, x, floor + .24 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 10 });
  cylinder(m.dark, x, floor + .26 * scale, z, .115 * scale, .012 * scale, { seg: 8, res: 10 });
  box(m.wood, x, floor + .36 * scale, z, .02, .22 * scale, .02);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? m.leaf : m.leafLight, x + Math.cos(a) * .075 * scale,
      floor + (.40 + i % 2 * .10) * scale, z + Math.sin(a) * .065 * scale, .12 * scale, .12 * scale, .085 * scale);
  }
  if (flower) for (const dx of [-.08, .055]) {
    box(m.leaf, x + dx * scale, floor + .55 * scale, z, .018, .16 * scale, .018);
    leaf(m.blush, x + dx * scale, floor + .64 * scale, z, .065 * scale, .045 * scale, .065 * scale);
    cylinder(m.brass, x + dx * scale, floor + .681 * scale, z, .024 * scale, .012, { seg: 6, res: 10 });
  }
}

function bench(m, x, z, w) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * w * .36, .19, z, .055, .38, .28);
    box(m.metal, x + s * w * .36, .54, z - .11, .04, .44, .04);
  }
  for (let i = 0; i < 3; i++) box(m.wood, x, .405, z - .10 + i * .10, w, .05, .08);
  for (const y of [.60, .71]) box(m.wood, x, y, z - .11, w, .08, .035);
}

function menuBoard(m, f, nail) {
  const x = f.wx[0], z = f.front + .57, first = allParts().length;
  const cy = .35 * Math.cos(Math.PI / 15) + .02 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const p = box(m.wood, x, cy, z + s * .075, .46, .70, .04);
    transform(p, { rotX: -s * 12, about: [x, cy, z + s * .075] });
  }
  box(m.brass, x, .10, z, .36, .022, .29);
  cylinder(m.brass, x, cy + .345, z, .014, .48, { axis: 'x', seg: 8, res: 10 });
  const key = `${nail ? 'nail' : 'barber'}Menu${f.B ? 'B' : 'A'}`;
  const p = label(m.labels, key, x, cy + .04, z + .102, .40, .46);
  transform(p, { rotX: -12, about: [x, cy, z + .075] });
  // Account for the tilted board thickness so both panels rest on y = 0.
  const ground = Math.min(...allParts().slice(first).map(p => Math.min(...p.positions.filter((_, i) => i % 3 === 1))));
  for (const part of allParts().slice(first)) transform(part, { move: [0, -ground, 0] });
}

function shopDetail(m, f, row, nail) {
  if (!nail) {
    const x = row.entrance.x - .60, z = row.entrance.z - .07;
    const arm = z - f.front;
    for (const y of [1.05, 1.64]) {
      box(m.metal, x, y, f.front + arm / 2, .04, .04, arm);
      box(m.metal, x, y, f.front + .012, .09, .12, .024);
    }
    cylinder(m.pole, x, 1.345, z, .083, .55, { seg: 12, res: 10, uv: Math.PI * .166 });
    for (const y of [1.045, 1.645]) cylinder(m.brass, x, y, z, .095, .05, { seg: 12, res: 10 });
    cylinder(m.trim, x, 1.695, z, .065, .05, { seg: 10, res: 10 });
  } else {
    const x = row.entrance.x - .62, z = f.front + .025;
    box(m.signBase, x, 1.36, z, .25, .48, .05);
    label(m.labels, f.B ? 'nailMenuB' : 'nailMenuA', x, 1.36, z + .03, .21, .40);
  }
  bench(m, f.wx[1], f.front + .47, Math.min(1.05, f.ww * .85));
  plant(m, f.right - .12, f.front + .69, nail ? 1 : .86, nail);
  plant(m, f.left + .17, f.front + .65, f.B ? .95 : .8, false);
  menuBoard(m, f, nail);
  if (f.B) {
    const x = f.wx[1], z = f.front + .12;
    for (const s of [-1, 1]) {
      box(m.metal, x + s * .22, 2.98, f.front + .07, .035, .035, .18);
      box(m.metal, x + s * .22, 3.025, f.front + .01, .035, .12, .035);
    }
    box(m.pot, x, 3.055, z, .62, .13, .21);
    box(m.dark, x, 3.126, z, .57, .012, .16);
    for (const dx of [-.20, 0, .20]) {
      leaf(m.leaf, x + dx, 3.20, z + .02, .12, .10, .07);
      if (nail) leaf(m.blush, x + dx, 3.28, z + .02, .055, .035, .05);
    }
  }
}

function utilities(m, f) {
  local(f.cx + .24 * f.bw, 0, f.back, 180, () => {
    const y = f.B ? 2.90 : 1.98;
    for (const dx of [-.27, .27]) {
      box(m.metal, dx, y - .27, .10, .04, .04, .22);
      box(m.metal, dx, y - .16, .025, .04, .25, .05);
    }
    roundedBox(m.trim, 0, y, .115, .76, .46, .18, .025, soft);
    cylinder(m.dark, -.16, y, .215, .16, .014, { axis: 'z', seg: 12, res: 10 });
    cylinder(m.steel, -.16, y, .226, .055, .008, { axis: 'z', seg: 8, res: 10 });
    for (let i = -2; i <= 2; i++) box(m.steel, -.16, y + i * .05, .229, .27, .012, .012);
    for (let i = 0; i < 4; i++) box(m.metal, .23, y - .12 + i * .08, .21, .16, .018, .01);
    box(m.trim, .42, y - .34, .035, .035, .60, .04);
  });
  box(m.pipe, f.cx, f.top - .035, f.back - .16, f.bw + .15, .065, .08);
  for (const x of [f.left + .09, f.right - .09]) {
    const top = f.top - .015;
    cylinder(m.pipe, x, (top + .15) / 2, f.back - .06, .028, top - .15, { seg: 8, res: 10 });
    box(m.pipe, x, top - .015, f.back - .12, .056, .055, .16);
    cylinder(m.pipe, x, .15, f.back - .11, .028, .14, { axis: 'z', seg: 8, res: 10 });
    for (const y of [.48, 1.62, ...(f.B ? [3.15] : [])]) box(m.steel, x, y, f.back - .035, .075, .035, .07);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .27 - i * .39, z = f.back - .11;
    roundedBox(i ? m.sage : m.signBase, x, .23, z, .29, .46, .18, .02, soft);
    box(m.metal, x, .475, z, .32, .03, .20);
    box(m.dark, x, .40, z - .097, .12, .025, .012);
    label(m.labels, 'recycle', x, .25, z - .097, .22, .08, '-z');
  }
}

export async function makeShop(row, kind) {
  const B = row.h > 4, nail = kind === 'nail', f = form(row, B), materials = [], m = {};
  const add = (name, c, extra = {}) => m[name] = materials.push({ name, color: c, ...extra }) - 1;
  const cream = B ? mix(P.cream, P.sand, nail ? .17 : .24) : mix(P.cream, P.sand, nail ? .27 : .34);
  add('wall', B ? [.96, .885, .7, 1] : [.97, .9, .72, 1]); add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1], { texture: 3 }); add('slate', [.1221, .1779, .2016, 1]);
  add('canopy', B ? [.4851, .1590, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]);
  add('door', B ? color(nail ? mix(P.blush, P.navy, .55) : P.navy, .68) : [.1384, .2623, .227, 1]);
  add('signBase', B ? color(nail ? mix(P.blush, P.navy, .55) : P.navy, .68) : [.1384, .2623, .227, 1]);
  add('glass', [.3467, .6240, .5583, 1]); add('curtain', color(nail ? P.blush : P.butter));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('brass', [.6584, .4397, .1470, 1]);
  add('metal', color(P.charcoal, .85)); add('steel', color(P.steel, .70)); add('pipe', color(P.teal, .67));
  add('pot', color(nail ? P.peach : P.clay, .9)); add('leaf', color(P.sage, .67)); add('leafLight', color(P.mint, .78));
  add('dark', color(WOODS.walnut.base, .4)); add('light', color(P.ivory)); add('blush', color(P.blush)); add('sage', color(P.sage, .8));
  add('signs', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('display', [1, 1, 1, 1], { texture: 4 }); add('pole', [1, 1, 1, 1], { texture: 5 });

  const low = f.wx.map(x => ({ x, y: 1.155, w: f.ww - .13, h: 1.08 }));
  const upper = B ? [f.wx[0], f.cx, f.wx[1]].map(x => ({ x, y: 3.555, w: f.uw - .13, h: .62 })) : [];
  const side = f.sideZ.map(x => ({ x, y: 1.14, w: .65, h: .85 }));
  box(m.stone, f.cx, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  wall(m.wall, [f.cx, f.front - .08], f.bw, f.top, [...low, ...upper, { x: row.entrance.x, y: 1.10, w: .76, h: 1.84 }]);
  // The opaque service leaf sits outside the original solid rear wall. One
  // continuous plaster surface prevents an artificial horizontal shading band.
  box(m.wall, f.cx, (f.top + .18) / 2, f.back + .08, f.bw, f.top - .18, .16);
  wall(m.wall, [f.cz, f.right - .08], f.bd - .16, f.top, side, true);
  wall(m.wall, [f.cz, f.left + .08], f.bd - .16, f.top, [], true);
  box(m.trim, f.cx, f.top - .04, f.cz, f.bw - .32, .08, f.bd - .32);
  if (B) terrace(m, f, row); else hipRoof(m, f, row);
  low.forEach((o, i) => window(m, o.x, o.y, f.front, o.w + .13, o.h + .13, 0, i, nail));
  upper.forEach(o => window(m, o.x, o.y, f.front, o.w + .13, o.h + .13, 0, -1, nail));
  side.forEach(o => window(m, f.right, o.y, o.x, o.w + .13, o.h + .13, 90, -1, nail));
  canopy(m, f, row, nail); entrance(m, f, row, nail); rearDoor(m, f);
  shopDetail(m, f, row, nail); utilities(m, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
