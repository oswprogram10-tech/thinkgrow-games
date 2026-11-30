// 3D printer (3D 프린터 - 개방형 직교 프린터): an open Cartesian cube printer. Mint base with the control screen
// (노즐/베드 온도, 출력 %), a knob and a Korean title; four extrusion posts and a mint top frame; a gantry on two
// Z lead screws (threaded) and smooth rods; two X rods with the hot end carriage (fan, shroud, heat sink, heater
// block, brass nozzle); a Y-moving heated bed on rails with levelling knobs, glass plate with grid and clips;
// a half-printed object (layer lines, infill on top) under the nozzle; a filament spool on the top frame with the
// filament running to the extruder and a teal Bowden tube down to the hot end; finished prints on the base.
import { roundedBox, cylinder, decal, box, transform, allParts } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, labelTexture, drawing } from '../../style.mjs';
import { texture } from '../../kit.mjs';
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
  const BASE = 0, POST = 1, STEEL = 2, DARK = 3, PEACH = 4, SSCREW = 5, PSKY = 6, PBUT = 7, GLASS = 8, GRID = 9, LCD = 10, SIGN = 11, STICK = 12, RUBBER = 13, BRASS = 14, SKYC = 15, TEAL = 16, RED = 17, IVORY = 18, GROOVE = 19;
  const hx = W / 2 - 0.006, zf = D / 2 - 0.026, baseTop = 0.135, px = 0.345, pz = 0.3, sq = 0.036, topY = 0.968;
  const o = { seg: 1, res: 0.5, uv: 0.6 }, o1 = { seg: 1, res: 0.5, uv: 0.4 };
  // ---- base with rubber feet, front screen, knob, buttons, title; vents left, switch right
  roundedBox(BASE, 0, 0.015 + 0.06, -0.013, W - 0.012, 0.12, D - 0.026, 0.022, { seg: 2, res: 0.09, uv: 0.5 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(RUBBER, sx * (hx - 0.055), 0.0075, sz * 0.275 - 0.013, 0.03, 0.015, { seg: 12, caps: false, res: 1 });
  roundedBox(DARK, 0.225, 0.07, zf + 0.004, 0.2, 0.082, 0.012, 0.006, o1);               // screen bezel
  decal(LCD, 0.195, 0.07, zf + 0.0102, 0.118, 0.062, '+z');                               // screen
  cylinder(IVORY, 0.305, 0.07, zf + 0.014, 0.017, 0.02, { axis: 'z', seg: 14, bevel: 0.004, res: 1 }); // knob
  cylinder(DARK, 0.305, 0.07 + 0.012, zf + 0.0245, 0.0025, 0.002, { axis: 'z', seg: 6, res: 1 });
  for (const dy of [-0.016, 0.016]) cylinder(PSKY, 0.267, 0.07 + dy, zf + 0.0118, 0.0065, 0.008, { axis: 'z', seg: 8, bevel: 0.002, res: 1 }); // two buttons
  roundedBox(DARK, 0.27, 0.036, zf + 0.0015, 0.04, 0.007, 0.004, 0.0015, { seg: 1, res: 1 });  // SD card slot
  decal(SIGN, -0.15, 0.072, zf + 0.0008, 0.3, 0.085, '+z');                               // title
  for (let i = 0; i < 5; i++) box(DARK, -hx - 0.0006, 0.07, -0.11 + i * 0.055, 0.002, 0.06, 0.012);  // vent slots (left)
  roundedBox(RED, hx + 0.0035, 0.085, -0.12, 0.009, 0.034, 0.022, 0.003, { seg: 1, res: 1 });  // power switch
  roundedBox(DARK, hx + 0.002, 0.045, -0.12, 0.005, 0.03, 0.044, 0.002, { seg: 1, res: 1 });   // power socket
  for (const dz of [-0.012, 0.012]) box(STEEL, hx + 0.0052, 0.045, -0.12 + dz, 0.002, 0.004, 0.006);
  // ---- four extrusion posts, each with T-slot grooves, bracket plates with screws at the foot
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * px, z = sz * pz, y0 = baseTop - 0.002, y1 = 0.95, c = (y0 + y1) / 2;
    roundedBox(POST, x, c, z, sq, y1 - y0, sq, 0.006, { seg: 1, res: 0.5, uv: 0.3 });
    for (const [gx, gz, w, d] of [[sq / 2, 0, 0.002, 0.008], [-sq / 2, 0, 0.002, 0.008], [0, sq / 2, 0.008, 0.002], [0, -sq / 2, 0.008, 0.002]]) box(GROOVE, x + gx, c, z + gz, w, y1 - y0 - 0.02, d);
    roundedBox(BASE, x + sx * (sq / 2 + 0.004), 0.17, z, 0.008, 0.07, 0.05, 0.003, { seg: 1, res: 0.5 });
    for (const dz of [-0.014, 0.014]) for (const dy of [-0.02, 0.02]) box(STEEL, x + sx * (sq / 2 + 0.0095), 0.17 + dy, z + dz, 0.003, 0.01, 0.01);
  }
  // ---- top frame (front, back, sides) and a cross beam; corner screws; Z top mounts
  roundedBox(BASE, 0, topY, pz, 2 * px + sq, sq, sq, 0.008, o);
  roundedBox(BASE, 0, topY, -pz, 2 * px + sq, sq, sq, 0.008, o);
  for (const sx of [-1, 1]) roundedBox(BASE, sx * px, topY, 0, sq, sq, 2 * pz - sq + 0.01, 0.008, o);
  roundedBox(BASE, 0, topY - 0.003, -0.04, 2 * px - sq + 0.01, 0.03, 0.034, 0.007, o);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(STEEL, sx * px, topY + sq / 2 + 0.0015, sz * pz, 0.014, 0.003, 0.014);
    roundedBox(BASE, sx * (px - 0.04), topY - sq / 2 - 0.007, sz * (pz - 0.04), 0.05, 0.014, 0.05, 0.004, { seg: 1, res: 0.5 });   // corner gussets
  }
  for (const sx of [-1, 1]) roundedBox(BASE, sx * 0.29, 0.93, -0.05, 0.07, 0.04, 0.115, 0.008, o1);
  // ---- Z axis: motors on the base, couplers, threaded lead screws, smooth rods, side carriages, X rods
  const zc = -0.05;
  for (const sx of [-1, 1]) {
    const x = sx * 0.29;
    roundedBox(DARK, x, baseTop + 0.03, -0.01, 0.052, 0.06, 0.052, 0.004, { seg: 1, res: 0.5 });
    cylinder(STEEL, x, baseTop + 0.07, -0.01, 0.0085, 0.02, { seg: 8, res: 1 });
    cylinder(SSCREW, x, (0.205 + 0.93) / 2, -0.01, 0.0065, 0.93 - 0.205, { seg: 6, res: 0.5, uv: 0.03, caps: false });
    cylinder(STEEL, x, (baseTop + 0.93) / 2, -0.09, 0.0055, 0.93 - baseTop, { seg: 6, res: 0.5, caps: false });
    roundedBox(BASE, x, 0.43, zc, 0.075, 0.12, 0.1, 0.01, o1);                                    // side carriage
    cylinder(BRASS, x, 0.43, -0.01 + 0.0, 0.0095, 0.1, { seg: 8, res: 1, caps: false });
        for (const dy of [-0.045, 0.045]) box(STEEL, x, 0.43 + dy, zc + 0.0515, 0.01, 0.01, 0.003);
  }
  for (const y of [0.41, 0.455]) cylinder(STEEL, 0, y, zc, 0.0065, 2 * 0.29, { axis: 'x', seg: 6, res: 0.6, caps: false });
  box(DARK, 0, 0.482, zc + 0.012, 2 * 0.29, 0.007, 0.002);                                        // X belt
  // ---- hot end carriage on the X rods
  const zn = 0.04;
  roundedBox(BASE, 0, 0.43, zc - 0.002, 0.08, 0.1, 0.024, 0.008, o1);
  roundedBox(BASE, 0, 0.425, (zc + zn + 0.012) / 2 - 0.003, 0.05, 0.03, zn - zc + 0.012, 0.006, o1);   // arm toward the nozzle
  cylinder(STEEL, 0, 0.4375 , zn, 0.0068, 0.013, { seg: 8, res: 1 });                           // tube fitting
  cylinder(STEEL, 0, 0.3685, zn, 0.0052, 0.016, { seg: 8, res: 1, caps: false });                // heat break
  for (let i = 0; i < 5; i++) cylinder(STEEL, 0, 0.388 - i * 0.0062 + 0.0, zn, 0.0145, 0.0026, { seg: 12, res: 1 });  // heat-sink fins
  cylinder(STEEL, 0, 0.3735, zn, 0.0065, 0.036, { seg: 8, res: 1, caps: false });
  roundedBox(BRASS, 0, 0.3275, zn, 0.03, 0.019, 0.026, 0.004, { seg: 1, res: 1 });                  // heater block
  cylinder(BRASS, 0, 0.3145, zn, 0.0066, 0.011, { seg: 8, bevel: 0.003, res: 1 });                   // nozzle
  roundedBox(SKYC, 0.025, 0.375, zn, 0.034, 0.05, 0.044, 0.007, { seg: 1, res: 0.5 });                  // fan shroud beside the heat sink
  roundedBox(SKYC, 0.013, 0.338, zn, 0.03, 0.014, 0.034, 0.004, { seg: 1, res: 0.5 });                   // duct to the nozzle
  cylinder(DARK, 0.053, 0.375, zn, 0.0285, 0.012, { axis: 'x', seg: 16, res: 1 });                      // cooling fan
  cylinder(IVORY, 0.0595, 0.375, zn, 0.0085, 0.002, { axis: 'x', seg: 8, res: 1 });
  for (let k = 0; k < 4; k++) { const bl = box(IVORY, 0.0595, 0.375 + 0.0165, zn, 0.0014, 0.0165, 0.0085); transform(bl, { rotX: k * 90 + 18, about: [0.0595, 0.375, zn] }); }
  // ---- Y rails, bed carriage, heated bed, glass plate with grid, levelling knobs, clips
  for (const sx of [-1, 1]) {
    cylinder(STEEL, sx * 0.1, 0.185, 0.0, 0.006, 0.58, { axis: 'z', seg: 6, res: 0.6, caps: false });
    for (const sz of [-1, 1]) roundedBox(BASE, sx * 0.1, baseTop + 0.025, sz * 0.285, 0.034, 0.05, 0.03, 0.006, { seg: 1, res: 0.5 });
    for (const dz of [-0.1, 0.1]) box(DARK, sx * 0.1, 0.1885, zn + dz, 0.032, 0.024, 0.05);
  }
  roundedBox(DARK, 0, 0.2, zn, 0.34, 0.016, 0.34, 0.004, { seg: 1, res: 0.5, uv: 0.4 });
  roundedBox(STEEL, 0, 0.2195, zn, 0.3, 0.011, 0.3, 0.003, { seg: 1, res: 0.5, uv: 0.4 });
  roundedBox(GLASS, 0, 0.2275, zn, 0.27, 0.006, 0.27, 0.002, { seg: 1, res: 0.5 });
  decal(GRID, 0, 0.2307, zn, 0.262, 0.262, 'up');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(BASE, sx * 0.15, 0.172, zn + sz * 0.15, 0.015, 0.02, { seg: 12, bevel: 0.004, res: 1 });  // levelling knob (knurled look = small)
    cylinder(STEEL, sx * 0.15, 0.192, zn + sz * 0.15, 0.004, 0.02, { seg: 6, res: 1 });
  }
  for (const sx of [-1, 1]) for (const dz of [-0.06, 0.06]) { // binder clips on the glass edges
    box(DARK, sx * 0.13, 0.2355, zn + dz, 0.022, 0.016, 0.028);
    box(STEEL, sx * 0.136, 0.2475, zn + dz, 0.003, 0.012, 0.016);
  }
  // ---- half-printed object (rounded block, layer lines, infill lines on top), and finished prints
  roundedBox(PEACH, 0, 0.2305 + 0.0375, zn, 0.1, 0.075, 0.1, 0.007, { seg: 1, res: 0.2, uv: 0.04 });
  decal(PEACH, 0, 0.306 + 0.0008, zn, 0.09, 0.09, 'up');
  // pawn
  const gx = -0.3, gz = 0.255;
  cylinder(PBUT, gx, baseTop + 0.006, gz, 0.03, 0.012, { seg: 14, bevel: 0.004, res: 1, uv: 0.04 });
  cylinder(PBUT, gx, baseTop + 0.03, gz, 0.0125, 0.04, { seg: 12, res: 0.1, uv: 0.04, caps: false });
  cylinder(PBUT, gx, baseTop + 0.0485, gz, 0.02, 0.006, { seg: 14, bevel: 0.002, res: 1, uv: 0.04 });
  ellipsoid(PBUT, gx, baseTop + 0.067, gz, 0.0175, 0.0175, 0.0175, { seg: 10, rings: 6 });
  // gear: disc, teeth, dark centre hole
  const hx2 = -0.205, hz2 = 0.27;
  cylinder(PSKY, hx2, baseTop + 0.008, hz2, 0.03, 0.016, { seg: 16, res: 1, uv: 0.04 });
  for (let k = 0; k < 8; k++) { const t = box(PSKY, hx2 + 0.032, baseTop + 0.008, hz2, 0.01, 0.016, 0.011, { uv: 0.04 }); transform(t, { rotY: k * 45, about: [hx2, 0, hz2] }); }
  cylinder(DARK, hx2, baseTop + 0.0162, hz2, 0.009, 0.002, { seg: 10, res: 1 });
  // scraper lying on the base
  const sp = roundedBox(STEEL, 0.02, baseTop + 0.002, 0.285, 0.09, 0.003, 0.026, 0.001, { seg: 1, res: 1 }); transform(sp, { rotY: 14, about: [0.02, 0, 0.285] });
  const sh = roundedBox(BASE, 0.095, baseTop + 0.007, 0.272, 0.05, 0.012, 0.018, 0.005, { seg: 1, res: 1 }); transform(sh, { rotY: 14, about: [0.02, 0, 0.285] });
  // ---- filament spool on the top frame (rear left), holder, filament, extruder, Bowden tube, cable, warning sticker
  const sxp = -0.2, szp = -0.255, syp = 1.105;
  roundedBox(BASE, sxp, (topY + sq / 2 + syp + 0.03) / 2, -pz, 0.045, syp + 0.03 - topY - sq / 2, 0.036, 0.006, { seg: 1, res: 0.5 });   // holder block on the back beam
  cylinder(STEEL, sxp, syp, (-pz + 0.0 + 0.0) * 0.0 + (-0.30 + -0.195) / 2, 0.0065, 0.105, { axis: 'z', seg: 8, res: 1 });   // spindle
  cylinder(STEEL, sxp, syp, -0.192, 0.013, 0.006, { axis: 'z', seg: 10, bevel: 0.002, res: 1 });
  for (const dz of [-0.033, 0.033]) cylinder(SKYC, sxp, syp, szp + dz, 0.095, 0.004, { axis: 'z', seg: 22, res: 1 });   // flanges
  cylinder(IVORY, sxp, syp, szp, 0.038, 0.066, { axis: 'z', seg: 16, res: 1, caps: false });                                         // core
  cylinder(PEACH, sxp, syp, szp, 0.088, 0.062, { axis: 'z', seg: 22, res: 1, uv: 0.04 });                                            // wound filament
  const fil = []; for (let i = 0; i <= 6; i++) { const t = i / 6; fil.push([sxp + (-0.225 - sxp) * t, 1.016 + 0.002 * t, -0.235 + (-0.065 + 0.235) * t]); }
  tube(PEACH, fil, 0.0038, { seg: 6, chunk: 3, uv: 0.04, caps: false });
  roundedBox(DARK, sxp, 1.0, -0.04, 0.05, 0.05, 0.05, 0.005, { seg: 1, res: 0.5 });                                                   // extruder motor
  roundedBox(BASE, sxp, 1.037, -0.04, 0.052, 0.026, 0.034, 0.005, { seg: 1, res: 0.5 });
  cylinder(STEEL, sxp + 0.0, 1.002, -0.04 + 0.0255, 0.012, 0.004, { axis: 'z', seg: 12, res: 1 });
  cylinder(STEEL, sxp - 0.029, 1.018, -0.04, 0.005, 0.016, { axis: 'x', seg: 8, res: 1 });
  cylinder(STEEL, sxp + 0.029, 1.018, -0.04, 0.005, 0.016, { axis: 'x', seg: 8, res: 1 });
  const bez = (a, b, c, d, t) => [0, 1, 2].map((k) => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k]);
  const ptfe = []; for (let i = 0; i <= 20; i++) ptfe.push(bez([sxp + 0.036, 1.018, -0.04], [sxp + 0.1, 1.04, -0.04], [0.0, 1.12, zn], [0.0, 0.43, zn], i / 20));
  tube(TEAL, ptfe, 0.0048, { seg: 6, chunk: 2, uv: 0.1 });
  const cab = []; for (let i = 0; i <= 14; i++) cab.push(bez([0.012, 0.47, zc - 0.014], [0.03, 0.72, -0.1], [0.14, 0.78, -0.11], [0.13, topY - 0.01, zc - 0.03], i / 14));
  tube(DARK, cab, 0.0055, { seg: 6, chunk: 2, uv: 0.1 });
  decal(STICK, 0.2, topY, pz + sq / 2 + 0.0008, 0.11, 0.032, '+z');
  return {
    materials: [
      { name: 'Base', texture: 0 }, { name: 'Post', texture: 1 }, { name: 'Steel', texture: 2 }, { name: 'Dark', color: [0.14, 0.15, 0.17, 1] },
      { name: 'PLA', texture: 3, color: lin(PALETTE.peach) }, { name: 'Screw', texture: 3, color: lin(PALETTE.steel) }, { name: 'PLASky', texture: 3, color: lin(PALETTE.sky) }, { name: 'PLAButter', texture: 3, color: lin(PALETTE.butter) },
      { name: 'Glass', color: [0.71, 0.78, 0.82, 1] }, { name: 'Grid', texture: 4 }, { name: 'LCD', texture: 5 }, { name: 'Sign', texture: 6 }, { name: 'Sticker', texture: 7 },
      { name: 'Rubber', color: [0.3, 0.3, 0.29, 1] }, { name: 'Brass', color: lin(PALETTE.brass) }, { name: 'Shroud', color: lin(PALETTE.sky) }, { name: 'PTFE', color: lin(PALETTE.teal) },
      { name: 'Rocker', color: lin(PALETTE.clay) }, { name: 'Ivory', color: lin(PALETTE.ivory) }, { name: 'Groove', color: [0.22, 0.23, 0.25, 1] },
    ],
    textures: [
      await paintTexture(PALETTE.mint), await paintTexture(PALETTE.charcoal, { size: 128, chips: 1.1 }), await metalTexture(PALETTE.steel),
      await texture(64, (u, v) => { const k = 1 - Math.pow(Math.abs(Math.sin(v * Math.PI * 8)), 2) * 0.16 + (Math.sin(u * 23) * 0.01); return [255 * k, 255 * k, 255 * k]; }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#c4d6dc"/>${[...Array(11)].map((_, i) => `<line x1="${i * 25.6}" y1="0" x2="${i * 25.6}" y2="256" stroke="#a4bac2" stroke-width="2"/><line x1="0" y1="${i * 25.6}" x2="256" y2="${i * 25.6}" stroke="#a4bac2" stroke-width="2"/>`).join('')}<path d="M0 90 L90 0 L120 0 L0 120Z M0 190 L190 0 L215 0 L0 215Z" fill="#fff" fill-opacity=".28"/><rect x="2" y="2" width="252" height="252" fill="none" stroke="#9fb4bc" stroke-width="4"/></svg>`, 256, 256),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="236" height="124"><rect width="236" height="124" fill="#1f3a4d"/><g font-family="WenQuanYi Zen Hei" fill="#d8f3e6"><text x="12" y="30" font-size="21">노즐 200°C</text><text x="12" y="58" font-size="21">베드 &#160;60°C</text><rect x="12" y="76" width="212" height="14" rx="4" fill="#335a72"/><rect x="12" y="76" width="132" height="14" rx="4" fill="#f2c48a"/><text x="12" y="113" font-size="19" fill="#f2c48a">출력 중 62%</text><circle cx="205" cy="22" r="9" fill="#8fd6a8"/></g></svg>`, 236, 124),
      await labelTexture([{ text: '3D 프린터', size: 44, color: '#3e6f6c' }, { text: '층층이 쌓아 만들어요', size: 25 }], { width: 420, height: 120, border: '#78b2b0', out: [420, 120] }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="76"><rect width="256" height="76" fill="#f2d68a"/><rect x="4" y="4" width="248" height="68" rx="10" fill="none" stroke="#8a5a2a" stroke-width="4"/><path d="M34 60 L62 12 L90 60Z" fill="#8a5a2a"/><rect x="60" y="28" width="4" height="18" fill="#f2d68a"/><circle cx="62" cy="52" r="3" fill="#f2d68a"/><text x="168" y="46" font-family="WenQuanYi Zen Hei" font-size="30" fill="#5d3a1a" text-anchor="middle">뜨거워요!</text></svg>`, 256, 76),
    ],
  };
}
