import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, NAME_ROWS, PLATES } from './_bundle-bld369-art.mjs';

const rgba = rgb => [...rgb.map(v => v / 255), 1];
const soft = { seg: 1, res: 20 };

// Derived from every source mesh, rather than stretching a single catalogue plan.
export function form(row) {
  const B = row.short.includes('-b-'), lift = true, gondola = row.short.includes('-03-');
  const cx = row.entrance?.x || 0, frontEdge = row.d / 2;
  const bodyW = row.w - (B ? 1.15 : 1), front = frontEdge - 2.05;
  const back = -row.d / 2 + (B ? .5 : .3), bodyD = front - back;
  return {
    B, lift, gondola, cx, frontEdge, front, back, bodyW, bodyD, cz: (front + back) / 2,
    left: cx - bodyW / 2, right: cx + bodyW / 2,
    top: B ? 3.13 : 2.78, ridge: B ? 4.03 : 3.23,
    roofW: bodyW + .5, roofD: bodyD + .5,
  };
}

function face(material, vertices, normal) {
  const [a, b, c] = vertices;
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross) || 1, n = normal || cross.map(q => q / length);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function hipRoof(m, cx, cz, w, d, eave, ridge, ridgeHalf = w * .25) {
  const x = w / 2, z = d / 2;
  const fl = [cx - x, eave, cz + z], fr = [cx + x, eave, cz + z];
  const bl = [cx - x, eave, cz - z], br = [cx + x, eave, cz - z];
  const rl = [cx - ridgeHalf, ridge, cz], rr = [cx + ridgeHalf, ridge, cz];
  face(m.roof, [fl, fr, rr, rl]); face(m.roof, [br, bl, rl, rr]);
  face(m.roof, [bl, fl, rl]); face(m.roof, [fr, br, rr]);
  for (const s of [-1, 1]) box(m.roof, cx, eave, cz + s * z, w, .12, .1);
  for (const s of [-1, 1]) box(m.roof, cx + s * x, eave, cz, .1, .12, d);
}

function gableRoof(m, f) {
  const l = f.cx - f.roofW / 2, r = f.cx + f.roofW / 2;
  const b = f.cz - f.roofD / 2, z = f.cz + f.roofD / 2;
  face(m.roof, [[l, f.top, z], [r, f.top, z], [r, f.ridge, f.cz], [l, f.ridge, f.cz]]);
  face(m.roof, [[r, f.top, b], [l, f.top, b], [l, f.ridge, f.cz], [r, f.ridge, f.cz]]);
  // Straight triangular end walls and both full-depth slopes: the source B roof is a gable.
  face(m.roof, [[l, f.top - .1, b], [l, f.top - .1, z], [l, f.top, z], [l, f.ridge, f.cz], [l, f.top, b]]);
  face(m.roof, [[r, f.top - .1, z], [r, f.top - .1, b], [r, f.top, b], [r, f.ridge, f.cz], [r, f.top, z]]);
  for (const zz of [b, z]) box(m.roof, f.cx, f.top - .05, zz, f.roofW, .12, .09);
  cylinder(m.roof, f.cx, f.ridge + .025, f.cz, .05, f.roofW, { axis: 'x', seg: 6, res: 20 });
}

function atlas(m, x, y, z, w, h, facing, rect, tw, th) {
  const part = decal(m, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}
const plate = (m, key, x, y, z, w, h, facing = '+z') => atlas(m.plates, x, y, z, w, h, facing, PLATES[key], 256, 256);

function acrossWall(m, x0, x1, plane, top, openings, back = false) {
  const t = .20, z = plane + (back ? t / 2 : -t / 2);
  let edge = x0;
  for (const o of [...openings].sort((a, b) => a.x - b.x)) {
    const left = o.x - o.w / 2, right = o.x + o.w / 2;
    if (left > edge) box(m.wall, (edge + left) / 2, (top + .18) / 2, z, left - edge, top - .18, t);
    if (o.bottom > .18) box(m.wall, o.x, (.18 + o.bottom) / 2, z, o.w, o.bottom - .18, t);
    if (o.top < top) box(m.wall, o.x, (o.top + top) / 2, z, o.w, top - o.top, t);
    edge = right;
  }
  if (edge < x1) box(m.wall, (edge + x1) / 2, (top + .18) / 2, z, x1 - edge, top - .18, t);
}

function window(m, x, y, z, w, h, rear = false) {
  const s = rear ? -1 : 1, frameZ = z + s * .075;
  box(m.glass, x, y, z + s * .025, w - .13, h - .13, .025);
  for (const side of [-1, 1]) box(m.trim, x + side * (w / 2 - .0325), y, frameZ, .065, h, .075);
  for (const side of [-1, 1]) box(m.trim, x, y + side * (h / 2 - .0325), frameZ, w - .13, .065, .075);
  box(m.trim, x, y - .05, frameZ + s * .047, w - .13, .035, .025);
  box(m.trim, x, y, frameZ + s * .047, .035, h - .13, .025);
  box(m.trim, x, y - h / 2 - .035, z + s * .095, w + .09, .07, .19);
  // Actual shallow shelves and equipment remain behind the original opaque jade panes.
  box(m.wood, x, y - .31, z - s * .11, w - .17, .045, .18);
  for (let i = 0; i < 3; i++) box(i % 2 ? m.gold : m.accent, x - .22 + i * .22, y - .16, z - s * .12, .12, .24, .12);
  for (const side of [-1, 1]) box(m.curtain, x + side * (w / 2 - .13), y + .04, z - s * .025, .08, h - .20, .02);
}

function sideWall(m, f, side) {
  const x = side < 0 ? f.left : f.right, t = .20, insideX = x - side * t / 2;
  const z = f.cz + .18, w = 1.22, low = 1.03, high = 2.20;
  for (const [a, b] of [[f.back, z - w / 2], [z + w / 2, f.front]])
    box(m.wall, insideX, (f.top + .18) / 2, (a + b) / 2, t, f.top - .18, b - a);
  box(m.wall, insideX, (low + .18) / 2, z, t, low - .18, w);
  box(m.wall, insideX, (high + f.top) / 2, z, t, f.top - high, w);
  box(m.glass, x + side * .025, (low + high) / 2, z, .025, high - low - .13, w - .13);
  for (const s of [-1, 1]) box(m.trim, x + side * .075, (low + high) / 2, z + s * (w / 2 - .0325), .075, high - low, .065);
  for (const yy of [low + .0325, high - .0325]) box(m.trim, x + side * .075, yy, z, .075, .065, w - .13);
  box(m.trim, x + side * .12, (low + high) / 2, z, .035, high - low - .13, .035);
  box(m.trim, x + side * .08, low - .035, z, .18, .07, w + .08);
  box(m.wood, x - side * .12, low + .22, z, .18, .045, w - .16);
  box(m.accent, x - side * .13, low + .38, z, .12, .28, .35);
}

function entry(m, row, f) {
  // Catalog entrance markers are 0.15 m ahead of the footprint. The door's outer face
  // is on that boundary and faces the marker, under the source's existing canopy.
  const ex = row.entrance.x, doorFace = row.entrance.z - .15;
  if (Math.abs(doorFace - f.frontEdge) > 1e-5) throw Error('Unexpected entrance offset');
  const depth = doorFace - f.front, mid = (doorFace + f.front) / 2;
  for (const s of [-1, 1]) {
    const x = ex + s * .55;
    box(m.accent, x, .28, mid, .07, .20, depth);
    box(m.door, x, 1.29, mid, .025, 1.82, depth - .08); // dark returned jambs, not a glass vestibule
    box(m.trim, x + s * .024, 1.29, mid, .035, 1.82, .045);
    box(m.trim, x + s * .024, 1.03, mid, .035, .035, depth - .08);
    box(m.metal, x, 2.22, mid, .07, .065, depth);
    box(m.trim, x, 1.29, doorFace - .06, .10, 2.18, .12);
    box(m.trim, x, 1.29, f.front + .035, .10, 2.18, .07);
  }
  box(m.trim, ex, 2.31, doorFace - .065, 1.20, .13, .13);
  for (const s of [-1, 1]) {
    const x = ex + s * .25;
    box(m.door, x, 1.23, doorFace - .065, .47, 2.10, .09);
    box(m.glass, x, 1.67, doorFace - .012, .32, .76, .008);
    box(m.gold, x, 1.05, doorFace - .004, .32, .03, .008);
    box(m.gold, ex + s * .05, 1.11, doorFace - .004, .025, .21, .008);
    box(m.gold, x, .49, doorFace - .004, .36, .035, .008);
  }
  box(m.stone, ex, .06, doorFace - .10, 1.34, .12, .20);
  box(m.trim, ex, .155, doorFace - .22, 1.20, .05, .24);
  box(m.stone, ex, .04, doorFace - .40, 1.45, .08, .23);
  box(m.dark, ex, .188, doorFace - .26, .8, .016, .22);
  for (const s of [-1, 1]) {
    box(m.metal, ex + s * .62, 2.16, doorFace - .13, .11, .18, .10);
    box(m.light, ex + s * .62, 2.16, doorFace - .068, .08, .12, .025);
  }
  // A recessed passage connects the outer doors to the original facade opening.
  box(m.trim, ex, .1675, mid - .05, 1.02, .025, depth - .3);
  // The source facade's own doorway remains a distinct, closed inner entrance.
  box(m.door, ex, 1.24, f.front + .015, 1.04, 2.12, .05);
  for (const s of [-1, 1]) {
    box(m.trim, ex + s * .555, 1.24, f.front + .03, .07, 2.12, .08);
    box(m.glass, ex + s * .25, 1.65, f.front + .052, .34, .72, .016);
  }
  box(m.trim, ex, 2.265, f.front + .03, 1.18, .07, .08);
  box(m.gold, ex + .14, 1.12, f.front + .075, .025, .22, .025);
}

function canopy(m, row, f) {
  const frontW = row.w - (f.B ? .15 : 0), cz = f.frontEdge - 1;
  box(m.canopy, f.cx, 2.445, cz, frontW, .13, 2);
  // Slender 0.10 m timber posts retain the source thickness and positions.
  for (const x of [f.cx - frontW / 2 + .1, f.cx + frontW / 2 - .1]) {
    box(m.post, x, 1.19, f.frontEdge - .1, .10, 2.38, .10);
    box(m.gold, x, 2.32, f.frontEdge - .1, .115, .06, .115);
  }
  box(m.canopyEdge, f.cx, 2.405, f.frontEdge - .024, frontW, .08, .048);
  if (f.B) {
    const x = -row.w / 2 + .55, back = -row.d / 2, front = f.front + .5;
    box(m.canopy, x, 2.445, (back + front) / 2, 1.10, .13, front - back);
    for (const px of [-row.w / 2 + .1, -row.w / 2 + 1]) box(m.post, px, 1.19, front - .1, .10, 2.38, .10);
  }
  // Light fixtures attach to the underside, away from the glass or door planes.
  for (const s of [-1, 1]) {
    box(m.metal, f.cx + s * f.bodyW * .3, 2.365, f.frontEdge - .72, .46, .035, .12);
    box(m.light, f.cx + s * f.bodyW * .3, 2.34, f.frontEdge - .72, .38, .025, .085);
  }
}

function signage(m, row, f) {
  const key = `${!f.gondola ? 'lift' : 'rail'}${f.B ? 'B' : 'A'}`, z = f.front + .15;
  box(m.accent, f.cx, 2.77, z, 2.80, .49, .10);
  atlas(m.names, f.cx, 2.77, z + .056, 2.70, .425, '+z', [0, NAME_ROWS[key], 512, 64], 512, 256);
  for (const s of [-1, 1]) box(m.gold, f.cx + s * 1.23, 2.56, z - .075, .045, .20, .10);
  const nx = f.right - .28;
  box(m.accent, nx, 2.1, f.front + .025, .42, .23, .04);
  plate(m, !f.gondola ? 'liftNumber' : 'railNumber', nx, 2.1, f.front + .052, .38, .20);
  // Information cases are fixed to wall piers between the original windows.
  const ix = f.cx - f.bodyW * .278;
  box(m.accent, ix, 1.64, f.front + .045, .46, .64, .07);
  plate(m, 'timetable', ix, 1.64, f.front + .087, .40, .55);
  const tx = f.cx + f.bodyW * .278;
  box(m.accent, tx, 1.65, f.front + .045, .46, .64, .07);
  plate(m, 'safety', tx, 1.65, f.front + .087, .40, .55);
}

function rearDetails(m, f) {
  const dx = f.cx - f.bodyW * .31, back = f.back;
  box(m.door, dx, 1.15, back - .035, .80, 1.94, .07);
  for (const s of [-1, 1]) box(m.trim, dx + s * .445, 1.18, back - .025, .09, 2.00, .10);
  box(m.trim, dx, 2.16, back - .025, .98, .08, .10);
  box(m.gold, dx - .25, 1.13, back - .083, .045, .18, .025);
  box(m.stone, dx, .08, back - .13, 1.05, .16, .25);
  box(m.accent, dx, 2.35, back - .025, .66, .25, .04);
  plate(m, 'service', dx, 2.35, back - .052, .60, .21, '-z');
  const ax = f.cx + f.bodyW * .28, ay = 1.75, az = back - .14;
  for (const s of [-1, 1]) box(m.metal, ax + s * .3, ay - .30, back - .13, .05, .05, .25);
  roundedBox(m.equipment, ax, ay, az, .84, .52, .23, .035, soft);
  cylinder(m.dark, ax - .16, ay, back - .267, .173, .02, { axis: 'z', seg: 12, res: 20 });
  cylinder(m.equipment, ax - .16, ay, back - .281, .06, .012, { axis: 'z', seg: 10, res: 20 });
  for (const angle of [0, 45, 90, 135]) transform(box(m.metal, ax - .16, ay, back - .291, .30, .014, .007), { rotZ: angle, about: [ax - .16, ay, back - .291] });
  for (let i = 0; i < 5; i++) box(m.metal, ax + .245, ay - .15 + i * .075, back - .267, .18, .018, .02);
  box(m.pipe, ax + .39, 1.15, back - .065, .035, 1.20, .035);
  for (const x of [f.left + .08, f.right - .08]) {
    cylinder(m.pipe, x, f.top / 2, back - .045, .035, f.top, { seg: 8, res: 20 });
    for (const y of [.38, 1.45, f.top - .22]) box(m.metal, x, y, back - .015, .105, .035, .10);
    box(m.pipe, x, .045, back - .09, .07, .09, .16);
  }
}

function streetDetails(m, row, f) {
  const bz = f.frontEdge - .72, bx = f.cx - f.bodyW * .30;
  for (const s of [-1, 1]) {
    box(m.metal, bx + s * .47, .25, bz, .065, .50, .32);
    box(m.metal, bx + s * .47, .59, bz - .12, .055, .42, .055);
  }
  for (let i = 0; i < 3; i++) box(m.wood, bx, .48, bz - .10 + i * .10, 1.20, .055, .085);
  for (const y of [.66, .80]) box(m.wood, bx, y, bz - .14, 1.20, .10, .055);
  for (const side of [-1, 1]) {
    const x = f.cx + side * (f.bodyW / 2 - .16), z = f.frontEdge - .60;
    cylinder(m.pot, x, .18, z, .205, .36, { seg: 8, res: 20 });
    cylinder(m.gold, x, .36, z, .214, .04, { seg: 8, res: 20 });
    cylinder(m.dark, x, .382, z, .175, .016, { seg: 8, res: 20 });
    for (let i = 0; i < 3; i++) roundedBox(m.leaf, x + (i - 1) * .11, .59 + (i % 2) * .17, z + (i % 2) * .05, .19, .31, .19, .065, soft);
  }
  const rx = f.cx + f.bodyW * .28;
  for (const s of [-1, 1]) {
    const x = rx + s * .26;
    box(m.metal, x, .27, bz, .035, .54, .035);
    box(m.metal, x, .52, bz - .10, .035, .035, .23);
    box(m.metal, x, .27, bz - .20, .035, .54, .035);
  }
  const x = f.cx + f.bodyW * .39, z = f.front + .60;
  roundedBox(m.accent, x, .32, z, .38, .64, .36, .035, soft);
  box(m.dark, x, .66, z, .40, .06, .38);
  plate(m, 'recycle', x, .37, z + .186, .32, .20);
  // Original fascia icon is repeated at readable scale on the canopy's outside edge.
  box(m.accent, f.cx, 2.385, f.frontEdge - .028, 1.12, .18, .05);
  plate(m, !f.gondola ? 'lift' : 'rail', f.cx, 2.385, f.frontEdge - .0005, 1.02, .15);
  void row;
}

function barrelRoom(m, row, f) {
  const w = f.bodyW * .50, d = f.bodyD * .80;
  // The full original machinery-room box is kept at y=3.5..4.4.
  box(m.trim, f.cx, 3.95, f.cz, w, .90, d);
  if (!f.B) {
    // Small saddles close the source's unsupported gap without altering the roof outline.
    for (const side of [-1, 1]) box(m.roof, f.cx + side * w * .32, 3.36, f.cz, .13, .34, d * .72);
  }
  const rw = f.bodyW * .60, rd = f.bodyD * .85, low = 4.4, rise = row.h - low, steps = 18;
  for (let i = 0; i < steps; i++) {
    const a = i * Math.PI / steps, b = (i + 1) * Math.PI / steps;
    const x1 = f.cx - rw / 2 * Math.cos(a), x2 = f.cx - rw / 2 * Math.cos(b);
    const y1 = low + rise * Math.sin(a), y2 = low + rise * Math.sin(b);
    face(m.roof, [[x1, y1, f.cz - rd / 2], [x1, y1, f.cz + rd / 2], [x2, y2, f.cz + rd / 2], [x2, y2, f.cz - rd / 2]]);
  }
  const curve = Array.from({ length: steps + 1 }, (_, i) => [f.cx - rw / 2 * Math.cos(i * Math.PI / steps), low + rise * Math.sin(i * Math.PI / steps)]);
  face(m.trim, curve.map(([x, y]) => [x, y, f.cz + rd / 2]).reverse());
  face(m.trim, curve.map(([x, y]) => [x, y, f.cz - rd / 2]));
  for (const side of [-1, 1]) box(m.roof, f.cx + side * rw / 2, low - .025, f.cz, .07, .07, rd);
  // Mechanical louvers and a route emblem refine, rather than replace, the barrel end.
  const z = f.cz + d / 2;
  box(m.accent, f.cx, 3.96, z + .025, 1.02, .40, .04);
  for (let i = 0; i < 5; i++) box(m.equipment, f.cx, 3.82 + i * .07, z + .052, .87, .025, .018);
  box(m.accent, f.cx, 4.58, f.cz + rd / 2 + .018, .90, .25, .035);
  plate(m, 'lift', f.cx, 4.58, f.cz + rd / 2 + .040, .82, .21);
  // Two original cable rails retain their 0.035 radius, span and height.
  const railBack = f.cz - f.roofD / 2, railFront = f.frontEdge - .55;
  for (const side of [-1, 1]) cylinder(m.roof, f.cx + side * .35, 3.60, (railBack + railFront) / 2, .035, railFront - railBack, { axis: 'z', seg: 6, res: 20 });
  // Comparison pass 2: anchored guide rollers explain how the original thin rails
  // are supported above the front roof, instead of leaving floating cable ends.
  const rz = f.front + .14;
  const roofY = f.top + (f.ridge - f.top) * (1 - (rz - f.cz) / (f.roofD / 2));
  for (const side of [-1, 1]) {
    const x = f.cx + side * .35, postTop = 3.49;
    box(m.roof, x, roofY + .018, rz, .18, .045, .20);
    box(m.metal, x, (roofY + postTop) / 2, rz, .065, postTop - roofY, .065);
    cylinder(m.equipment, x, 3.53, rz, .07, .12, { axis: 'x', seg: 8, res: 20 });
  }
  // A small side inspection light and a framed rear access panel leave the full
  // cream machinery-room box intact, with all equipment attached to its faces.
  const sideX = f.cx + w / 2;
  box(m.glass, sideX + .016, 3.95, f.cz - .25, .025, .36, .88);
  for (const yy of [3.75, 4.15]) box(m.trim, sideX + .045, yy, f.cz - .25, .065, .055, .98);
  for (const zz of [f.cz - .71, f.cz + .21]) box(m.trim, sideX + .045, 3.95, zz, .065, .36, .055);
  box(m.trim, sideX + .060, 3.95, f.cz - .25, .035, .36, .035);
  const rearZ = f.cz - d / 2;
  box(m.accent, f.cx, 3.94, rearZ - .023, .62, .57, .045);
  for (const s of [-1, 1]) box(m.gold, f.cx + s * .23, 3.94, rearZ - .052, .018, .40, .012);
  box(m.gold, f.cx + .16, 3.94, rearZ - .067, .04, .10, .02);
}

function roofVent(m, row, f) {
  const z = f.cz - .4;
  const l = f.cx - .38, r = f.cx + .38, b = z - .23, a = z + .23;
  const by = f.top + (f.ridge - f.top) * (1 - Math.abs(b - f.cz) / (f.roofD / 2));
  const ay = f.top + (f.ridge - f.top) * (1 - Math.abs(a - f.cz) / (f.roofD / 2));
  // The leveling curb meets the actual sloping roof; its top supports the original low vent.
  face(m.roof, [[l, ay, a], [r, ay, a], [r, 3.5, a], [l, 3.5, a]]);
  face(m.roof, [[r, by, b], [l, by, b], [l, 3.5, b], [r, 3.5, b]]);
  face(m.roof, [[l, by, b], [l, ay, a], [l, 3.5, a], [l, 3.5, b]]);
  face(m.roof, [[r, ay, a], [r, by, b], [r, 3.5, b], [r, 3.5, a]]);
  face(m.roof, [[l, 3.5, a], [r, 3.5, a], [r, 3.5, b], [l, 3.5, b]]);
  box(m.trim, f.cx, 3.75, z, .90, .50, .585);
  for (let i = 0; i < 4; i++) box(m.roof, f.cx, 3.60 + i * .1066667, z + .312, .72, .04, .03);
  // The original unit, not an extra chimney, establishes the exact 4.00 m height.
  void row;
}

function clockTower(m, row, f) {
  const x = f.cx - f.bodyW * .30, z = -.575;
  box(m.stone, x, 3.82, z, 1.30, .16, 1.30);
  box(m.wall, x, 4.575, z, 1.15, 1.35, 1.15);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(m.trim, x + sx * .535, 4.575, z + sz * .535, .08, 1.35, .08);
  box(m.trim, x, 5.17, z, 1.25, .12, 1.25);
  hipRoof(m, x, z, 1.55, 1.55, 5.25, row.h, .24);
  const cz = z + .575;
  cylinder(m.accent, x, 4.60, cz + .052, .39, .055, { axis: 'z', seg: 24, res: 20 });
  cylinder(m.light, x, 4.60, cz + .088, .345, .025, { axis: 'z', seg: 24, res: 20 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, px = x + Math.sin(a) * .286, py = 4.60 + Math.cos(a) * .286;
    transform(box(m.dark, px, py, cz + .106, .015, i % 3 === 0 ? .065 : .038, .01), { rotZ: -i * 30, about: [px, py, cz + .106] });
  }
  box(m.dark, x, 4.68, cz + .118, .025, .19, .012);
  box(m.dark, x + .085, 4.60, cz + .120, .19, .027, .012);
  cylinder(m.gold, x, 4.60, cz + .133, .032, .015, { axis: 'z', seg: 8, res: 20 });
  // A second clock dial is visible from the rear approach.
  cylinder(m.accent, x, 4.60, z - .603, .32, .05, { axis: 'z', seg: 20, res: 20 });
  cylinder(m.light, x, 4.60, z - .637, .28, .02, { axis: 'z', seg: 20, res: 20 });
  box(m.dark, x, 4.68, z - .654, .024, .18, .012);
  box(m.dark, x - .07, 4.60, z - .655, .16, .025, .012);
  for (const side of [-1, 1]) {
    box(m.accent, x + side * .587, 4.55, z, .025, .53, .46);
    for (let i = 0; i < 4; i++) box(m.trim, x + side * .610, 4.37 + i * .12, z, .025, .035, .38);
  }
}

async function make(row) {
  const f = form(row), materials = [], m = {};
  const add = (key, name, color, extra = {}) => { m[key] = materials.push({ name, color, ...extra }) - 1; };
  add('wall', 'Original pale cream mineral render', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', 'Warm cream frames and machinery-room plaster', [.947, .871, .708, 1]);
  add('roof', 'Original smooth dark slate roof and cable rails', [.122, .178, .202, 1]);
  add('canopy', 'Full-depth original olive green platform canopy', f.B ? [.265, .365, .165, 1] : [.29, .39, .185, 1]);
  add('canopyEdge', 'Olive painted canopy fascia', [.24, .33, .14, 1]);
  add('post', 'Original slender warm wood canopy posts', [.617, .402, .165, 1]);
  add('stone', 'Warm stone plinth and access steps', [.578, .521, .413, 1]);
  add('glass', 'Original clean flat opaque jade glass', [.347, .624, .558, 1]);
  add('accent', 'Station enamel and sign casing', rgba(f.B ? (f.gondola ? [121, 68, 47] : [41, 74, 100]) : [33, 91, 76]));
  add('door', 'Deep saturated entry and service door enamel', rgba(f.B ? [23, 53, 72] : [25, 65, 48]));
  add('metal', 'Matte dark steel brackets and frames', rgba(P.charcoal));
  add('dark', 'Deep green shadows in mechanical equipment', rgba([42, 60, 52]));
  add('gold', 'Warm brass handles and post collars', [.658, .440, .147, 1]);
  add('light', 'Warm ivory lamps and clock face', rgba([248, 236, 187]));
  add('equipment', 'Soft sage service equipment', rgba([153, 173, 155]));
  add('pipe', 'Sage painted rainwater and condensate pipes', rgba([115, 139, 111]));
  add('pot', 'Glazed terracotta planters', rgba(f.B ? P.clay : [178, 101, 66]));
  add('leaf', 'Fresh neighbourhood foliage', rgba([88, 143, 61]));
  add('curtain', 'Pale interior curtain edges', rgba(P.ivory));
  add('wood', 'Shared oiled oak bench and interior shelf grain', [.82, .71, .52, 1], { texture: 2 });
  add('names', 'Shared Korean station-name sign atlas', [1, 1, 1, 1], { texture: 0 });
  add('plates', 'Shared Korean timetable address and wayfinding atlas', [1, 1, 1, 1], { texture: 1 });

  // Closed shells remain closed on every side. Only genuine framed windows and doors interrupt them.
  box(m.stone, f.cx, .09, f.cz, f.bodyW + .15, .18, f.bodyD + .15);
  const ww = f.bodyW * .135, xs = [-.37, -.185, .185, .37].map(v => f.cx + f.bodyW * v);
  const frontOpenings = xs.map(x => ({ x, w: ww, bottom: .73, top: 2.21 }));
  frontOpenings.push({ x: f.cx, w: 1.18, bottom: .18, top: 2.30 });
  acrossWall(m, f.left, f.right, f.front, f.top, frontOpenings);
  for (const x of xs) window(m, x, 1.47, f.front, ww, 1.48);
  acrossWall(m, f.left, f.right, f.back, f.top, [
    { x: f.cx - f.bodyW * .31, w: .89, bottom: .18, top: 2.20 },
    { x: f.cx, w: 1.18, bottom: 1.02, top: 2.20 },
  ], true);
  window(m, f.cx, 1.61, f.back, 1.18, 1.18, true);
  sideWall(m, f, -1); sideWall(m, f, 1);
  // Restrained corner quoins touch the render; large wall and roof faces remain flat, noise-free colour.
  for (const x of [f.left + .04, f.right - .04]) box(m.trim, x, (f.top + .18) / 2, f.front + .018, .08, f.top - .18, .035);
  if (f.B) gableRoof(m, f); else hipRoof(m, f.cx, f.cz, f.roofW, f.roofD, f.top, f.ridge);
  canopy(m, row, f);
  entry(m, row, f);
  signage(m, row, f);
  rearDetails(m, f);
  streetDetails(m, row, f);
  if (f.lift) barrelRoom(m, row, f);
  else if (f.B) clockTower(m, row, f);
  else roofVent(m, row, f);
  // Comparison pass 1: the default .55 bake darkened the smooth slate roofs and
  // nested station frames. Preserve their source hues with the specified lighter bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export const makeLift = make;
export const makeMonorail = make;
export default make;
