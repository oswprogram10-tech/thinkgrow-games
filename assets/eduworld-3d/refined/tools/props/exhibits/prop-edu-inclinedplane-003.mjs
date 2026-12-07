// Inclined plane experiment bench (경사면·구슬 굴리기 실험대 - 각도 조절 급경사 트랙): a low birch-top table (sky frame,
// drawer, rubber feet); a ramp hinged at the low end (steel hinge rod, brackets) with two steel rails the marbles
// ride on, side guards with a cm ruler, a release gate at the top and a soft bumper at the bottom; two uprights with
// numbered holes (10-30 deg) and a steel peg under the ramp that sets the angle (25 deg here); a protractor
// backboard with the scale and the ramp's angle; marbles on the track and in a dish; a digital timer, a clipboard
// with a record sheet and a pencil, a tent title sign.
import { roundedBox, cylinder, decal, box, transform, allParts } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
// ---- local helpers (own copy; the kit has no spheres, swept tubes or extruded outlines)
const addPart = (material, P, N, U, I) => {
  for (let i = 0; i < I.length; i += 3) { // wind every triangle to face along its vertex normal
    const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
    const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * N[a] + n[1] * N[a + 1] + n[2] * N[a + 2] < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  }
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } };
  allParts().push(part); return part;
};
/** An ellipsoid (a sphere when rx = ry = rz), u around, v pole to pole (0..1 over the whole surface). */
function ellipsoid(material, cx, cy, cz, rx, ry, rz, { seg = 10, rings = 6 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) for (let s = 0; s <= seg; s++) {
    const t = (j / rings) * Math.PI, a = (s / seg) * Math.PI * 2, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a);
    P.push(cx + rx * x, cy + ry * y, cz + rz * z);
    const n = [x / rx, y / ry, z / rz], l = Math.hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); U.push(s / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let s = 0; s < seg; s++) { const k = j * (seg + 1) + s; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
  return addPart(material, P, N, U, I);
}
/** A tube swept along points `pts` (radius a number or r(i, t01)); one part per `chunk` segments so baked shade stays local. */
function tube(material, pts, radius, { seg = 8, chunk = 1, caps = true, uv = 0.1 } = {}) {
  const n = pts.length, rad = typeof radius === 'function' ? radius : () => radius, T = [], Nn = [], B = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(...a) || 1, unit = (a) => a.map((v) => v / len(a));
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let i = 0; i < n; i++) T.push(unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])));
  let ref = Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], nrm = unit(crs(crs(T[0], ref), T[0]));
  for (let i = 0; i < n; i++) { // parallel transport
    if (i) { nrm = nrm.map((v, k) => v - T[i][k] * (nrm[0] * T[i][0] + nrm[1] * T[i][1] + nrm[2] * T[i][2])); nrm = unit(nrm); }
    Nn.push(nrm); B.push(crs(T[i], nrm));
  }
  const ring = (i, P, N, U, v) => {
    const r = rad(i, i / (n - 1));
    for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), d = [0, 1, 2].map((k) => Nn[i][k] * c + B[i][k] * sn);
      P.push(pts[i][0] + d[0] * r, pts[i][1] + d[1] * r, pts[i][2] + d[2] * r); N.push(...d); U.push((s / seg) * 2 * Math.PI * r / uv, v); }
  };
  let along = 0;
  for (let i0 = 0; i0 < n - 1; i0 += chunk) {
    const i1 = Math.min(n - 1, i0 + chunk), P = [], N = [], U = [], I = []; let v = along;
    for (let i = i0; i <= i1; i++) { if (i > i0) v += len(sub(pts[i], pts[i - 1])) / uv; ring(i, P, N, U, v); }
    along = v; const rows = i1 - i0 + 1;
    for (let j = 0; j < rows - 1; j++) for (let s = 0; s < seg; s++) { const k = j * (seg + 1) + s; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
    const cap = (i, sgn) => { const base = P.length / 3, c = pts[i]; P.push(...c); N.push(...T[i].map((x) => x * sgn)); U.push(0.5, 0.5);
      for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2, d = [0, 1, 2].map((k) => Nn[i][k] * Math.cos(a) + B[i][k] * Math.sin(a)), r = rad(i, i / (n - 1));
        P.push(c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r); N.push(...T[i].map((x) => x * sgn)); U.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5); }
      for (let s = 0; s < seg; s++) I.push(base, base + 1 + s, base + 2 + s); };
    if (caps && i0 === 0) cap(0, -1); if (caps && i1 === n - 1) cap(n - 1, 1);
    addPart(material, P, N, U, I);
  }
}
/** A straight round bar from a to b. */
const bar = (material, a, b, r, o = {}) => tube(material, [a, b], r, { seg: 8, ...o });
/** A flat extruded outline (x, z points around a centre that sees them all: a fan) `thick` tall from y0; `map` = [minX, minZ, maxX, maxZ] for the texture. */
function slab(material, outline, y0, thick, map, { sideMaterial = material, sides = true } = {}) {
  const [x0, z0, x1, z1] = map, uvOf = (x, z) => [(x - x0) / (x1 - x0), (z - z0) / (z1 - z0)];
  const cx = outline.reduce((a, p) => a + p[0], 0) / outline.length, cz = outline.reduce((a, p) => a + p[1], 0) / outline.length;
  const mk = (y, ny, flip) => { const P = [cx, y, cz], N = [0, ny, 0], U = [...uvOf(cx, cz)], I = [];
    outline.forEach((p) => { P.push(p[0], y, p[1]); N.push(0, ny, 0); U.push(...uvOf(p[0], p[1])); });
    for (let i = 0; i < outline.length; i++) { const a = 1 + i, b = 1 + ((i + 1) % outline.length); I.push(0, flip ? b : a, flip ? a : b); }
    return [P, N, U, I]; };
  const top = mk(y0 + thick, 1, true), bot = mk(y0, -1, false);
  const made = [addPart(material, ...top), addPart(material, ...bot)];
  if (!sides) return made;
  const P = [], N = [], U = [], I = [], m = outline.length;
  outline.forEach((p, i) => { const q = outline[(i + 1) % m], e = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...e) || 1, nn = [e[1] / l, 0, -e[0] / l], k = P.length / 3;
    P.push(p[0], y0, p[1], q[0], y0, q[1], q[0], y0 + thick, q[1], p[0], y0 + thick, p[1]); for (let t = 0; t < 4; t++) { N.push(...nn); U.push(0.5, 0.5); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
  made.push(addPart(sideMaterial, P, N, U, I)); return made;
}
const lin = (c) => [...c.map((v) => Math.pow(v / 255, 2.2)), 1];   // sRGB palette colour as a linear factor


export default async function make({ w: W, d: D, h: H }) {
  const WOOD = 0, SKY = 1, PEACH = 2, STEEL = 3, BACK = 4, RULER = 5, STRIP = 6, ATLAS = 7, MPINK = 8, MSKY = 9, MBUT = 10, MMINT = 11, RUBBER = 12, DARK = 13, PENCIL = 14, ERASER = 15, WHITE = 16;
  const hx = W / 2, hz = D / 2, topY = 0.17, rad = (d) => (d * Math.PI) / 180;
  const o1 = { seg: 1, res: 0.5, uv: 0.4 };
  // ---- table: legs with rubber feet, aprons, a drawer, a sky rim around a birch top
  const lx = hx - 0.04, lz = hz - 0.048;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(SKY, sx * lx, 0.016 + (0.14 - 0.016) / 2, sz * lz, 0.04, 0.124, 0.04, 0.008, { seg: 1, res: 0.5, uv: 0.3 });
    cylinder(RUBBER, sx * lx, 0.008, sz * lz, 0.024, 0.016, { seg: 10, caps: false, res: 1 });
  }
  for (const sz of [-1, 1]) roundedBox(SKY, 0, 0.1175, sz * lz, 2 * lx - 0.02, 0.045, 0.018, 0.005, o1);
  for (const sx of [-1, 1]) roundedBox(SKY, sx * lx, 0.1175, 0, 0.018, 0.045, 2 * lz - 0.02, 0.005, o1);
  roundedBox(SKY, 0, topY - 0.015, 0, W, 0.03, D, 0.01, { seg: 2, res: 0.2, uv: 0.4 });
  roundedBox(WOOD, 0, topY - 0.001, 0, W - 0.026, 0.004, D - 0.026, 0.002, { seg: 1, res: 0.2, uv: 0.8 });
  const wt = topY + 0.001;
  roundedBox(WOOD, 0.2, 0.1175, lz + 0.012, 0.27, 0.036, 0.012, 0.004, o1);                                  // drawer front
  cylinder(STEEL, 0.2, 0.1175, lz + 0.026, 0.007, 0.016, { axis: 'z', seg: 8, bevel: 0.002, res: 1 });
  // ---- the ramp (built flat about the hinge, then tilted); chunks so the baked shade stays local
  const ANG = 25, xp = -0.37, yp = 0.205, zc = 0.02, N = 6, x0 = xp - 0.012, LEN = 0.562, cl = LEN / N, parts = Array.from({ length: N }, () => []), at = (i, p) => { parts[i].push(p); return p; };
  const chunkOf = (x) => Math.max(0, Math.min(N - 1, Math.floor((x - x0) / cl)));
  for (let i = 0; i < N; i++) {
    const cx = x0 + (i + 0.5) * cl;
    at(i, roundedBox(WOOD, cx, yp + 0.004 - 0.0, zc, cl, 0.016, 0.17, 0.003, { seg: 1, res: 0.5, uv: 0.6 }));
    for (const sz of [-1, 1]) at(i, roundedBox(PEACH, cx, yp + 0.012 + 0.012, zc + sz * 0.074, cl, 0.024, 0.022, 0.004, { seg: 1, res: 0.5, uv: 0.3 }));
    for (const sz of [-1, 1]) at(i, cylinder(STEEL, cx, yp + 0.018, zc + sz * 0.011, 0.006, cl, { axis: 'x', seg: 6, caps: false, res: 1 }));   // the two rails the marble rides on
    const d = at(i, decal(RULER, cx, yp + 0.036 + 0.0008, zc + 0.074, cl, 0.018, 'up')); d.uvs = [i / N, 1, (i + 1) / N, 1, (i + 1) / N, 0, i / N, 0];
  }
  const my = yp + 0.036, mr = 0.015;                                                                              // marble centre height over the board
  const marble = (mat, s, zOff = 0) => at(chunkOf(xp + s), ellipsoid(mat, xp + s, my, zc + zOff, mr, mr, mr, { seg: 9, rings: 6 }));
  marble(MSKY, 0.28); marble(MBUT, 0.1);
  at(0, roundedBox(SKY, xp + 0.038, yp + 0.036, zc, 0.034, 0.04, 0.126, 0.012, { seg: 2, res: 0.5 }));          // soft bumper at the low end
  // release gate at the top: two posts on the guards, a flat plate across the track and a lever with a knob
  const gx = xp + 0.54, gi = chunkOf(gx);
  for (const sz of [-1, 1]) at(gi, roundedBox(STEEL, gx, yp + 0.06, zc + sz * 0.074, 0.016, 0.06, 0.016, 0.004, { seg: 1, res: 1, uv: 0.3 }));
  at(gi, roundedBox(PEACH, gx, yp + 0.045, zc, 0.007, 0.034, 0.126, 0.002, { seg: 1, res: 1 }));
  at(gi, cylinder(STEEL, gx, yp + 0.078, zc, 0.004, 0.17, { axis: 'z', seg: 6, res: 1 }));
  at(gi, roundedBox(SKY, gx, yp + 0.092, zc + 0.09, 0.012, 0.032, 0.012, 0.004, { seg: 1, res: 1 }));
  at(gi, ellipsoid(PEACH, gx, yp + 0.11, zc + 0.09, 0.012, 0.012, 0.012, { seg: 8, rings: 5 }));
  marble(MPINK, 0.5);                                                                                              // (the pink marble waits against the gate)
  for (let i = 0; i < N; i++) {
    for (const p of parts[i]) transform(p, { rotZ: ANG, about: [xp, yp, 0] });
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; // one shared box per chunk (its parts never shade each other)
    for (const p of parts[i]) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.box.min[k]); mx[k] = Math.max(mx[k], p.box.max[k]); }
    const shared = { min: mn, max: mx }; for (const p of parts[i]) p.box = shared;
  }
  const ux = 0.09, uz = 0.115, holes = [[10, 0.2755], [15, 0.3177], [20, 0.3618], [25, 0.409], [30, 0.46]];
  // hinge at the low end: a rod through the lugs, two brackets on the table, nuts
  cylinder(STEEL, xp, yp, zc, 0.0065, 0.215, { axis: 'z', seg: 8, res: 1 });
  for (const sz of [-1, 1]) {
    roundedBox(SKY, xp, (topY + yp) / 2 - 0.003, zc + sz * 0.1, 0.05, yp - topY + 0.012, 0.016, 0.005, { seg: 1, res: 0.5 });
    cylinder(STEEL, xp, yp, zc + sz * 0.113, 0.0105, 0.008, { axis: 'z', seg: 8, bevel: 0.002, res: 1 });
    for (const dx of [-0.014, 0.014]) box(STEEL, xp + dx, topY + 0.012, zc + sz * 0.1085, 0.008, 0.008, 0.002);
    for (const dy of [0.04, 0.16]) box(STEEL, ux, topY + dy, zc + sz * (uz + 0.0105), 0.01, 0.01, 0.002);
  }
  // ---- two uprights with numbered holes and the peg that sets the angle, a knob on each end
  for (const sz of [-1, 1]) roundedBox(SKY, ux, (topY + 0.55) / 2, zc + sz * uz, 0.05, 0.55 - topY, 0.02, 0.006, { seg: 1, res: 0.5, uv: 0.3 });
  roundedBox(SKY, ux, topY + 0.02, zc, 0.05, 0.02, 2 * uz, 0.005, o1);                                             // foot bar between the uprights
  decal(STRIP, ux, 0.36, zc + uz + 0.0105, 0.04, 0.37, '+z');
  cylinder(STEEL, ux, 0.409, zc, 0.0065, 2 * uz + 0.03, { axis: 'z', seg: 8, res: 1 });
  for (const sz of [-1, 1]) cylinder(PEACH, ux, 0.409, zc + sz * (uz + 0.018), 0.014, 0.014, { axis: 'z', seg: 12, bevel: 0.003, res: 1 });
  const uvIn = (d, x, y, w, h, S = 512) => { d.uvs = [x / S, (y + h) / S, (x + w) / S, (y + h) / S, (x + w) / S, y / S, x / S, y / S]; };
  // ---- protractor backboard
  const bw = 0.56, bh = 0.38, bcx = -0.15, bcy = (topY + 0.55) / 2, bz = -0.17;
  roundedBox(SKY, bcx, bcy, bz, bw, bh, 0.014, 0.006, { seg: 1, res: 0.5, uv: 0.4 });
  for (const sx of [-0.2, 0.2]) roundedBox(SKY, bcx + sx, topY + 0.02, bz + 0.03, 0.05, 0.04, 0.05, 0.005, o1);   // feet
  decal(BACK, bcx, bcy, bz + 0.0072, bw - 0.016, bh - 0.016, '+z');
  const steps = decal(ATLAS, bcx, bcy, bz - 0.0072, 0.2, 0.298, '-z'); uvIn(steps, 270, 128, 242, 360);
  // ---- things on the table: tent sign, marble dish, timer, clipboard, pencil
  const tent = roundedBox(WOOD, -0.03, wt + 0.032, 0.172, 0.2, 0.062, 0.009, 0.004, { seg: 1, res: 0.5, uv: 0.5 });
  transform(tent, { rotX: -14, about: [-0.03, wt, 0.172] }); const tbox = tent.box;
  const sign = decal(ATLAS, -0.03, wt + 0.032, 0.172 + 0.0051, 0.19, 0.052, '+z'); transform(sign, { rotX: -14, about: [-0.03, wt, 0.172] }); sign.box = tbox;
  uvIn(sign, 0, 0, 320, 87);
  cylinder(WOOD, 0.1, wt + 0.006, 0.185, 0.052, 0.012, { seg: 18, bevel: 0.004, res: 1, uv: 0.5 });                // marble dish
  for (const [dx, dz, m] of [[-0.02, -0.01, MMINT], [0.02, -0.012, MPINK], [0.0, 0.022, MSKY], [-0.026, 0.02, MBUT]]) ellipsoid(m, 0.1 + dx, wt + 0.012 + mr * 0.9, 0.185 + dz, mr, mr, mr, { seg: 9, rings: 6 });
  roundedBox(WHITE, 0.3, wt + 0.011, 0.185, 0.085, 0.022, 0.06, 0.006, { seg: 1, res: 0.5 });                       // timer
  const lcd = decal(ATLAS, 0.3, wt + 0.0222, 0.185 - 0.008, 0.06, 0.026, 'up'); uvIn(lcd, 336, 0, 176, 87);
  for (const dx of [-0.02, 0.02]) cylinder(PEACH, 0.3 + dx, wt + 0.0235, 0.185 + 0.02, 0.0085, 0.005, { seg: 10, bevel: 0.0015, res: 1 });
  roundedBox(WOOD, -0.29, wt + 0.0045, 0.17, 0.11, 0.008, 0.15, 0.003, { seg: 1, res: 0.5, uv: 0.5 });             // clipboard
  const sheet = decal(ATLAS, -0.29, wt + 0.0092, 0.17 + 0.008, 0.092, 0.118, 'up'); uvIn(sheet, 0, 128, 256, 360);
  roundedBox(STEEL, -0.29, wt + 0.0105, 0.17 - 0.066, 0.05, 0.005, 0.014, 0.002, { seg: 1, res: 1 });
  const pen = cylinder(PENCIL, -0.2, wt + 0.004, 0.16, 0.0042, 0.1, { axis: 'z', seg: 6, res: 1 }); transform(pen, { rotY: 16, about: [-0.2, wt, 0.16] });
  const tip = cylinder(DARK, -0.2, wt + 0.004, 0.16 + 0.056, 0.0028, 0.012, { axis: 'z', seg: 6, res: 1 }); transform(tip, { rotY: 16, about: [-0.2, wt, 0.16] });
  const er = cylinder(ERASER, -0.2, wt + 0.004, 0.16 - 0.053, 0.0044, 0.012, { axis: 'z', seg: 6, res: 1 }); transform(er, { rotY: 16, about: [-0.2, wt, 0.16] });
  // ---- textures
  const rulerSvg = (() => { let t = ''; for (let k = 0; k <= 60; k += 2) { const x = 8 + (k / 66.2) * 496, long = k % 10 === 0; t += `<line x1="${x}" y1="${long ? 6 : 14}" x2="${x}" y2="26" stroke="#5d5144" stroke-width="2"/>`; if (long) t += `<text x="${x + 3}" y="14" font-size="11" font-family="WenQuanYi Zen Hei" fill="#5d5144">${k}</text>`; } return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="28"><rect width="512" height="28" fill="#fbf2d8"/>${t}</svg>`; })();
  const stripSvg = (() => { let t = ''; for (const [a, y] of holes) { const py = (0.545 - y) * 1000; t += `<circle cx="64" cy="${py}" r="9" fill="#7a8a96"/><text x="12" y="${py + 6}" font-size="17" font-family="WenQuanYi Zen Hei" fill="${a === ANG ? '#c0605a' : '#5d5144'}">${a}°</text>`; } return `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="370"><rect width="80" height="370" fill="#f6efe0"/>${t}</svg>`; })();
  // protractor: centre at the hinge, 0 deg along the table, degrees every 5, number every 10; the ramp's angle in red
  const dw = bw - 0.016, dh = bh - 0.016, sx0 = bcx - dw / 2, sy0 = bcy + dh / 2, P = (x, y) => [(x - sx0) * 1000, (sy0 - y) * 1000], [cx, cy] = P(xp, yp), Rr = 225;
  let prot = ''; for (let a = 0; a <= 80; a += 5) { const r1 = a % 10 === 0 ? Rr - 22 : Rr - 12, c = Math.cos(rad(a)), s = Math.sin(rad(a));
    prot += `<line x1="${cx + c * r1}" y1="${cy - s * r1}" x2="${cx + c * Rr}" y2="${cy - s * Rr}" stroke="#5d5144" stroke-width="2"/>`; if (a % 10 === 0) prot += `<text x="${cx + c * (Rr + 22) - 10}" y="${cy - s * (Rr + 22) + 6}" font-size="17" font-family="WenQuanYi Zen Hei" fill="#5d5144">${a}°</text>`; }
  const backSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${dw * 1000}" height="${dh * 1000}"><rect width="${dw * 1000}" height="${dh * 1000}" fill="#fffaf0"/>
    <path d="M${cx} ${cy} L${cx + Rr} ${cy} A${Rr} ${Rr} 0 0 0 ${cx + Math.cos(rad(80)) * Rr} ${cy - Math.sin(rad(80)) * Rr} Z" fill="#eef5f8" stroke="#8fb1c4" stroke-width="3"/>${prot}
    <line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(rad(ANG)) * (Rr - 4)}" y2="${cy - Math.sin(rad(ANG)) * (Rr - 4)}" stroke="#d8736c" stroke-width="4" stroke-dasharray="10 6"/>
    <g font-family="WenQuanYi Zen Hei" fill="#5d5144"><text x="28" y="40" font-size="28">기울기 <tspan fill="#c0605a">${ANG}°</tspan></text><text x="28" y="72" font-size="19">경사각이 클수록 구슬이 더 빨리 굴러요</text></g>
    <circle cx="${cx}" cy="${cy}" r="7" fill="#7a8a96"/></svg>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fffaf0"/>
    <rect x="3" y="3" width="314" height="81" rx="12" fill="#fffaf0" stroke="#b0d0e0" stroke-width="4"/><text x="160" y="42" font-size="32" font-family="WenQuanYi Zen Hei" fill="#4a6a82" text-anchor="middle">경사면 실험대</text><text x="160" y="72" font-size="20" font-family="WenQuanYi Zen Hei" fill="#7a6a5a" text-anchor="middle">각도를 바꿔 굴려 보아요</text>
    <rect x="336" y="0" width="176" height="87" fill="#9fb59a"/><text x="424" y="52" font-size="40" font-family="monospace" fill="#2c3a2a" text-anchor="middle">03.2</text><text x="486" y="78" font-size="16" font-family="WenQuanYi Zen Hei" fill="#2c3a2a" text-anchor="middle">초</text>
    <rect x="0" y="128" width="256" height="360" fill="#fffef8" stroke="#d6cdb8" stroke-width="2"/><text x="128" y="164" font-size="22" font-family="WenQuanYi Zen Hei" fill="#5d5144" text-anchor="middle">실험 기록</text>
    ${[['각도', '시간(초)'], ['15°', '2.4'], ['25°', '1.8'], ['35°', '1.3']].map((r, i) => `<line x1="16" y1="${190 + i * 48}" x2="240" y2="${190 + i * 48}" stroke="#a8bccb" stroke-width="2"/><text x="60" y="${224 + i * 48}" font-size="21" font-family="WenQuanYi Zen Hei" fill="${i ? '#5d5144' : '#c0605a'}" text-anchor="middle">${r[0]}</text><text x="170" y="${224 + i * 48}" font-size="21" font-family="WenQuanYi Zen Hei" fill="${i ? '#5d5144' : '#c0605a'}" text-anchor="middle">${r[1]}</text>`).join('')}
    <line x1="112" y1="190" x2="112" y2="382" stroke="#a8bccb" stroke-width="2"/>
    <rect x="270" y="128" width="242" height="360" rx="14" fill="#fffaf0" stroke="#b2decd" stroke-width="5"/><g font-family="WenQuanYi Zen Hei" fill="#5d5144"><text x="391" y="176" font-size="30" text-anchor="middle">실험 방법</text>
    ${['각도를 정해요', '구슬을 놓아요', '굴러가는 시간을 재요', '기록표에 써요'].map((t, i) => `<circle cx="302" cy="${230 + i * 62}" r="15" fill="#f2c4aa"/><text x="302" y="${237 + i * 62}" font-size="20" text-anchor="middle">${i + 1}</text><text x="326" y="${237 + i * 62}" font-size="19">${t}</text>`).join('')}</g></svg>`;
  return {
    materials: [{ name: 'Birch', texture: 0 }, { name: 'Sky', texture: 1 }, { name: 'Peach', texture: 2 }, { name: 'Steel', texture: 3 }, { name: 'Protractor', texture: 4 }, { name: 'Ruler', texture: 5 }, { name: 'HoleStrip', texture: 6 }, { name: 'Labels', texture: 7 },
      { name: 'MarblePink', color: [0.93, 0.5, 0.52, 1] }, { name: 'MarbleSky', color: [0.42, 0.62, 0.86, 1] }, { name: 'MarbleButter', color: [0.95, 0.8, 0.35, 1] }, { name: 'MarbleMint', color: [0.4, 0.78, 0.6, 1] },
      { name: 'Rubber', color: [0.3, 0.3, 0.29, 1] }, { name: 'Dark', color: [0.2, 0.2, 0.22, 1] }, { name: 'Pencil', color: [0.95, 0.8, 0.4, 1] }, { name: 'Eraser', color: [0.92, 0.6, 0.62, 1] }, { name: 'Timer', color: [0.95, 0.94, 0.9, 1] }],
    textures: [await woodTexture('birch', { size: 256 }), await paintTexture(PALETTE.sky), await paintTexture(PALETTE.peach), await metalTexture(PALETTE.steel),
      await drawing(backSvg, Math.round(dw * 1000), Math.round(dh * 1000)), await drawing(rulerSvg, 512, 28), await drawing(stripSvg, 80, 370), await drawing(atlas, 512, 512)],
  };
}
