// Insect life cycle exhibit (곤충 한살이 전시대), cabbage white butterfly (배추흰나비): a low birch-top table (sky rim,
// shelf with a tool box) with four round pastel stations in order from the left, 알 -> 애벌레 -> 번데기 -> 어른벌레:
// 1 eggs standing upright on a cabbage leaf, 2 a segmented caterpillar eating a leaf (bite in the margin),
// 3 a chrysalis head-up on a twig, fixed with a silk girdle and a dorsal ridge, 4 a white butterfly with black
// wing tips and spots drinking from a four-petal (cross-shaped) rape flower with its proboscis.
// Name signs with a caption stand in front of each station; a title board stands behind; a hand lens and a notebook.
import { roundedBox, cylinder, decal, box, transform, allParts } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, drawing } from '../../style.mjs';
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
  const WOOD = 0, TABLE = 1, P_EGG = 2, P_LARVA = 3, P_PUPA = 4, P_ADULT = 5, P_WHITE = 6, LEAF = 7, FORE = 8, HIND = 9, ATLAS = 10, TWIG = 11,
    EGG = 12, SAGE = 13, BUTTER = 14, DARK = 15, CHAR = 16, GREY = 17, SILK = 18, BRASS = 19, GLASS = 20, STEEL = 21, RUBBER = 22, PAPER = 23, STEM = 24, EYE = 25, PEACH = 26;
  const yt = 0.31, wt = yt + 0.0015, o1 = { seg: 1, res: 0.5, uv: 0.4 }, rad = (d) => (d * Math.PI) / 180;
  const xs = [-0.39, -0.13, 0.13, 0.39], zs = -0.02, pt = wt + 0.036;
  const group = () => { const s = allParts().length; return () => allParts().slice(s); };
  const move = (ps, o) => ps.forEach((p) => transform(p, o));
  const share = (ps) => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of ps) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.box.min[k]); mx[k] = Math.max(mx[k], p.box.max[k]); } const b = { min: mn, max: mx }; ps.forEach((p) => (p.box = b)); };
  const chaikin = (pts, n = 2) => { for (let k = 0; k < n; k++) { const out = [], m = pts.length; for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % m]; out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]); } pts = out; } return pts; };
  const uvIn = (d, x, y, w, h, S = 512) => { d.uvs = [x / S, (y + h) / S, (x + w) / S, (y + h) / S, (x + w) / S, y / S, x / S, y / S]; };
  // ---- table: legs, feet, aprons, sky rim, birch inlay, a lower shelf with a tool box
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(TABLE, sx * 0.5, 0.016 + 0.132, sz * 0.31, 0.05, 0.264, 0.05, 0.01, { seg: 1, res: 0.5, uv: 0.3 });
    cylinder(RUBBER, sx * 0.5, 0.008, sz * 0.31, 0.03, 0.016, { seg: 10, caps: false, res: 1 });
  }
  for (const sz of [-1, 1]) roundedBox(TABLE, 0, 0.255, sz * 0.31, 0.95, 0.05, 0.02, 0.006, o1);
  for (const sx of [-1, 1]) roundedBox(TABLE, sx * 0.5, 0.255, 0, 0.02, 0.05, 0.57, 0.006, o1);
  roundedBox(TABLE, 0, 0.295, 0, W, 0.03, D, 0.012, { seg: 2, res: 0.2, uv: 0.5 });
  roundedBox(WOOD, 0, yt - 0.0005, 0, W - 0.032, 0.003, D - 0.032, 0.0015, { seg: 1, res: 0.3, uv: 0.9 });
  roundedBox(WOOD, 0, 0.1, 0, 0.95, 0.02, 0.6, 0.006, { seg: 1, res: 0.3, uv: 0.7 });
  roundedBox(PEACH, -0.2, 0.17, 0.0, 0.3, 0.12, 0.2, 0.012, { seg: 1, res: 0.4 });
  roundedBox(PEACH, -0.2, 0.236, 0.0, 0.31, 0.014, 0.21, 0.006, { seg: 1, res: 0.4 });
  const tl = decal(ATLAS, -0.2, 0.17, 0.1012, 0.2, 0.06, '+z'); uvIn(tl, 232, 210, 200, 60);
  roundedBox(WOOD, 0.22, 0.14, 0.05, 0.26, 0.06, 0.18, 0.006, { seg: 1, res: 0.4, uv: 0.5 });
  // ---- four round stations in stage colours
  const stage = [P_EGG, P_LARVA, P_PUPA, P_ADULT];
  xs.forEach((x, i) => {
    cylinder(stage[i], x, wt + 0.012, zs, 0.112, 0.024, { seg: 24, bevel: 0.006, res: 1, uv: 0.4 });
    cylinder(P_WHITE, x, wt + 0.03, zs, 0.098, 0.012, { seg: 24, bevel: 0.003, res: 1, uv: 0.4 });
  });
  // ---- leaves (slabs with veins); `bite` (angle) cuts a notch out of the margin
  const leaf = (cx, y, cz, a, b, { bite = null, rot = 0, rotZ = 0, ph = 0 } = {}) => {
    const done = group(), pts = [];
    for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; let r = 1 + 0.045 * Math.sin(5 * t + ph) + 0.03 * Math.sin(9 * t + ph);
      if (bite !== null) { const d = Math.atan2(Math.sin(t - bite), Math.cos(t - bite)); r *= 1 - 0.36 * Math.exp(-(d * d) / 0.05); }
      pts.push([cx + a * r * Math.cos(t), cz + b * r * Math.sin(t)]); }
    slab(LEAF, pts, y, 0.004, [cx - a * 1.05, cz - b * 1.05, cx + a * 1.05, cz + b * 1.05], { sides: false });
    const ps = done(); if (rot) move(ps, { rotY: rot, about: [cx, y, cz] }); if (rotZ) move(ps, { rotZ, about: [cx, y, cz] }); share(ps); return ps;
  };
  // ---- 1. eggs: upright spindles scattered on a leaf
  leaf(xs[0], pt + 0.003, zs, 0.094, 0.076);
  for (const [dx, dz] of [[-0.05, -0.02], [-0.02, 0.03], [0.0, -0.035], [0.03, 0.01], [0.055, -0.025], [0.045, 0.04], [-0.04, 0.045], [-0.07, 0.012], [0.008, 0.002]]) {
    ellipsoid(EGG, xs[0] + dx, pt + 0.007 + 0.0125, zs + dz, 0.0072, 0.0125, 0.0072, { seg: 7, rings: 4 });
  }
  // ---- 2. caterpillar on a leaf with a bite out of it
  leaf(xs[1], pt + 0.003, zs, 0.094, 0.078, { bite: rad(-40), ph: 1.3 });
  {
    const bx = xs[1], ly = pt + 0.007, n = 12, done = group(), spine = [];
    for (let i = 0; i < n; i++) { const t = i / (n - 1); spine.push([bx - 0.062 + 0.118 * t, ly + 0.0125 + Math.sin(Math.PI * t) * 0.007, zs + 0.012 * Math.sin(t * Math.PI * 1.7) - 0.006]); }
    spine.forEach((p, i) => {
      const t = i / (n - 1), r = i === n - 1 ? 0.0148 : 0.0118 + 0.0022 * Math.sin(Math.PI * t);
      ellipsoid(SAGE, p[0], p[1], p[2], r * 1.0, r * 0.98, r * 1.02, { seg: 7, rings: 4 });
      if (i < n - 1 && i > 0) for (const sz of [-1, 1]) { ellipsoid(BUTTER, p[0], p[1] + r * 0.2, p[2] + sz * r * 0.97, 0.0028, 0.0028, 0.0018, { seg: 4, rings: 2 }); ellipsoid(CHAR, p[0] + 0.0045, p[1] + r * 0.12, p[2] + sz * r * 0.93, 0.0016, 0.0016, 0.0013, { seg: 4, rings: 2 }); }
      if (i > 0 && i < n - 1) ellipsoid(BUTTER, p[0], p[1] + r * 0.98, p[2], 0.0035, 0.0012, 0.0035, { seg: 4, rings: 2 });                 // dorsal stripe dots
      if ((i >= 1 && i <= 3) || (i >= 6 && i <= 9)) for (const sz of [-1, 1]) ellipsoid(SAGE, p[0], ly + 0.0015, p[2] + sz * r * 0.5, 0.004, 0.0035, 0.004, { seg: 5, rings: 2 }); // prolegs
    });
    const hd = spine[n - 1];
    for (const sz of [-1, 1]) ellipsoid(EYE, hd[0] + 0.011, hd[1] + 0.004, hd[2] + sz * 0.0075, 0.0026, 0.0026, 0.0026, { seg: 5, rings: 3 });
    ellipsoid(CHAR, hd[0] + 0.0135, hd[1] - 0.004, hd[2], 0.0022, 0.0016, 0.0035, { seg: 5, rings: 3 });
    for (const sz of [-1, 1]) for (const k of [0, 1, 2]) box(SAGE, spine[k + 6][0], ly + 0.004, spine[k + 6][2] + sz * 0.009, 0.0016, 0.0035, 0.0045);
    share(done());
  }
  // a few frass pellets on the leaf
  for (const [dx, dz] of [[-0.075, 0.05], [-0.05, 0.062], [0.07, 0.05]]) ellipsoid(DARK, xs[1] + dx, pt + 0.0075, zs + dz, 0.0035, 0.0025, 0.0028, { seg: 5, rings: 3 });
  // ---- 3. chrysalis on a twig
  {
    const tx = xs[2] - 0.02, tz = zs - 0.012, th = 0.13, P = (h, z = 0) => [tx + h * 0.08, pt + 0.004 + h, tz + z];
    const tw = []; for (let i = 0; i <= 8; i++) { const h = (i / 8) * th; tw.push(P(h, Math.sin(h * 30) * 0.0012)); }
    tube(TWIG, tw, (i, t) => 0.0078 - 0.0035 * t, { seg: 8, chunk: 4, uv: 0.05 });
    // two small leaves on short stalks
    bar(STEM, P(0.095), P(0.1, -0.0), 0.002, { seg: 5 });
    leaf(tx + 0.095 * 0.08 + 0.03, pt + 0.004 + 0.098, tz, 0.032, 0.02, { rotZ: 14, ph: 2.1 });
    leaf(tx + 0.05 * 0.08 - 0.032, pt + 0.004 + 0.058, tz, 0.03, 0.019, { rotZ: -14, ph: 0.4 });
    // chrysalis: head up along the twig, in front of it
    const profile = [0.0035, 0.0085, 0.0125, 0.0158, 0.0162, 0.0145, 0.0112, 0.0072, 0.0042], hs = [], fz = 0.0148, h0 = 0.026, len = 0.07;
    profile.forEach((r, i) => { const h = h0 + len * (1 - i / (profile.length - 1)), p = P(h, fz); hs.push(p); ellipsoid(SAGE, p[0], p[1], p[2], r, len / profile.length * 0.82, r * 0.95, { seg: 8, rings: 4 }); });
    const ridge = hs.map((p, i) => [p[0], p[1], p[2] + profile[i] * 0.98]); tube(BUTTER, ridge, 0.0018, { seg: 4, chunk: 3, caps: false, uv: 0.05 });
    [[3, 1], [3, -1], [5, 1], [5, -1], [4, 1], [4, -1]].forEach(([k, sg]) => ellipsoid(CHAR, hs[k][0] + sg * profile[k] * 0.96, hs[k][1] + 0.002, hs[k][2] + 0.003, 0.0016, 0.0016, 0.0016, { seg: 4, rings: 3 }));
    const girdle = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, c = hs[3]; girdle.push([c[0] + Math.cos(a) * (profile[3] + 0.0012), c[1] + Math.cos(a) * 0.0, c[2] + Math.sin(a) * (profile[3] + 0.0012)]); }
    tube(SILK, girdle, 0.0016, { seg: 4, chunk: 16, caps: false, uv: 0.05 });
    for (const sg of [-1, 1]) bar(SILK, [hs[3][0] + sg * (profile[3] + 0.001), hs[3][1], hs[3][2] - 0.002], P(h0 + len * 0.62 - 0.0, 0.0), 0.0014, { seg: 4, caps: false });
    ellipsoid(SILK, ...P(h0 - 0.002, 0.007), 0.0045, 0.0045, 0.0045, { seg: 6, rings: 4 });                            // silk pad at the tail
  }
  // ---- 4. rape flower (4 petals in a cross) and the butterfly feeding on it
  const fc = [xs[3] + 0.002, pt + 0.066, zs + 0.02];
  const flower = (c, s = 1, rot = 0) => {
    const done = group();
    ellipsoid(BRASS, c[0], c[1] + 0.003 * s, c[2], 0.0065 * s, 0.0045 * s, 0.0065 * s, { seg: 7, rings: 4 });
    for (let k = 0; k < 4; k++) {
      const pe = ellipsoid(BUTTER, c[0] + 0.0175 * s, c[1], c[2], 0.0165 * s, 0.0028 * s, 0.0125 * s, { seg: 8, rings: 4 });
      transform(pe, { rotZ: 14, about: c }); transform(pe, { rotY: k * 90 + rot, about: c });
      const se = ellipsoid(STEM, c[0] + 0.008 * s, c[1] - 0.005 * s, c[2], 0.0075 * s, 0.0022 * s, 0.0032 * s, { seg: 5, rings: 3 }); transform(se, { rotY: k * 90 + 45 + rot, about: c });
    }
    for (let k = 0; k < 4; k++) { const a = rad(k * 90 + 45 + rot); ellipsoid(BRASS, c[0] + Math.cos(a) * 0.0085 * s, c[1] + 0.007 * s, c[2] + Math.sin(a) * 0.0085 * s, 0.0016, 0.0035 * s, 0.0016, { seg: 4, rings: 3 }); }
    share(done());
  };
  flower(fc, 1, 20);
  const stem1 = []; for (let i = 0; i <= 10; i++) { const t = i / 10; stem1.push([xs[3] + 0.05 + (fc[0] - 0.003 - xs[3] - 0.05) * t + Math.sin(t * Math.PI) * 0.012, pt + 0.004 + (fc[1] - 0.008 - pt - 0.004) * t, zs - 0.01 + (fc[2] + 0.0 - zs + 0.01) * t]); }
  tube(STEM, stem1, 0.0045, { seg: 6, chunk: 5, uv: 0.05 });
  const fc2 = [xs[3] - 0.07, pt + 0.045, zs - 0.045];
  flower(fc2, 0.75, 5);
  const stem2 = []; for (let i = 0; i <= 8; i++) { const t = i / 8; stem2.push([xs[3] - 0.045 + (fc2[0] - xs[3] + 0.045) * t, pt + 0.004 + (fc2[1] - 0.006 - pt - 0.004) * t, zs - 0.05 + (fc2[2] - zs + 0.05) * t]); }
  tube(STEM, stem2, 0.0038, { seg: 6, chunk: 4, uv: 0.05 });
  for (const [dx, dy, dz] of [[0.045, 0.03, -0.065], [0.06, 0.04, -0.06], [0.03, 0.025, -0.07]]) ellipsoid(SAGE, xs[3] + dx, pt + 0.004 + dy + 0.025, zs + dz, 0.0045, 0.0055, 0.0045, { seg: 6, rings: 4 }); // buds
  leaf(xs[3] + 0.045, pt + 0.007, zs + 0.03, 0.036, 0.024, { rot: 25, ph: 0.9 });
  leaf(xs[3] - 0.06, pt + 0.007, zs + 0.045, 0.034, 0.022, { rot: -30, ph: 2.6 });
  // butterfly (local: body along z, head to +z, flower centre at (0, -0.024, 0.04)), then turned and moved
  {
    const done = group(), wing = (mat, ctrl, y0, side, map) => { const pts = chaikin(ctrl.map(([x, z]) => [side * x, z]), 2); return slab(mat, pts, y0, 0.0016, map, { sides: false }); };
    ellipsoid(CHAR, 0, 0, 0.012, 0.0095, 0.009, 0.0145, { seg: 8, rings: 5 });                     // thorax
    ellipsoid(GREY, 0, -0.001, -0.02, 0.0068, 0.0064, 0.027, { seg: 8, rings: 5 });                // abdomen
    ellipsoid(CHAR, 0, 0.001, 0.031, 0.0078, 0.0075, 0.0072, { seg: 8, rings: 5 });                // head
    for (const sx of [-1, 1]) { ellipsoid(EYE, sx * 0.0055, 0.003, 0.033, 0.0032, 0.0032, 0.0032, { seg: 5, rings: 3 });
      const an = [[sx * 0.0035, 0.007, 0.034], [sx * 0.011, 0.02, 0.058], [sx * 0.019, 0.03, 0.078]]; tube(CHAR, an, 0.0012, { seg: 4, caps: false, uv: 0.05 }); ellipsoid(CHAR, an[2][0], an[2][1] + 0.001, an[2][2] + 0.002, 0.0028, 0.0028, 0.0045, { seg: 5, rings: 3 });
      for (const [dz, ex, ey, ez] of [[0.004, 0.017, -0.019, 0.03], [0.012, 0.014, -0.022, 0.046], [0.02, 0.012, -0.02, 0.012]]) tube(CHAR, [[sx * 0.004, -0.006, dz], [sx * ex * 0.7, -0.012, (dz + ez) / 2], [sx * ex, ey, ez]], 0.0011, { seg: 4, caps: false, uv: 0.05 }); }   // legs
    tube(DARK, [[0, -0.002, 0.0375], [0, -0.012, 0.043], [0, -0.024, 0.04]], 0.0009, { seg: 4, caps: false, uv: 0.05 });  // proboscis
    const fore = [[0.003, 0.022], [0.06, 0.046], [0.098, 0.052], [0.1, 0.03], [0.088, -0.015], [0.05, -0.03], [0.003, -0.012]], hind = [[0.003, 0.005], [0.045, 0.012], [0.075, 0.0], [0.085, -0.025], [0.06, -0.055], [0.025, -0.06], [0.003, -0.035]];
    for (const side of [-1, 1]) {
      const mf = side > 0 ? [0.003, -0.03, 0.1, 0.052] : [-0.003, -0.03, -0.1, 0.052], mh = side > 0 ? [0.003, -0.06, 0.085, 0.012] : [-0.003, -0.06, -0.085, 0.012];
      const f = wing(FORE, fore, 0.0012, side, mf), h = wing(HIND, hind, -0.0004, side, mh);
      for (const ps of [f, h]) { move(ps, { rotZ: side * 48, about: [0, 0, 0] }); share(ps); }
    }
    const ps = done(); move(ps, { rotY: -20, about: [0, 0, 0] }); move(ps, { move: [fc[0] + 0.01368, fc[1] + 0.024, fc[2] - 0.03759] });
  }
  // ---- name signs in front of each station (tent cards), title board behind, hand lens, notebook
  const caps = [0, 1, 2, 3];
  xs.forEach((x, i) => {
    const z = zs + 0.172, c = [x, wt, z], b = roundedBox(WOOD, x, wt + 0.0335, z, 0.2, 0.066, 0.009, 0.004, { seg: 1, res: 0.5, uv: 0.5 });
    transform(b, { rotX: -14, about: c }); const bx = b.box;
    const d = decal(ATLAS, x, wt + 0.0335, z + 0.0051, 0.19, 0.056, '+z'); transform(d, { rotX: -14, about: c }); d.box = bx;
    uvIn(d, (i % 2) * 256, Math.floor(i / 2) * 100, 256, 96);
  });
  roundedBox(TABLE, 0, wt + 0.06, -0.31, 0.6, 0.12, 0.014, 0.007, { seg: 1, res: 0.5, uv: 0.5 });
  for (const sx of [-1, 1]) roundedBox(TABLE, sx * 0.25, wt + 0.012, -0.28, 0.07, 0.024, 0.06, 0.006, o1);
  const ban = decal(ATLAS, 0, wt + 0.06, -0.31 + 0.0072, 0.58, 0.108, '+z'); uvIn(ban, 0, 404, 512, 95);
  const ban2 = decal(ATLAS, 0, wt + 0.06, -0.31 - 0.0072, 0.58, 0.108, '-z'); uvIn(ban2, 0, 404, 512, 95);
  // hand lens lying on the table
  { const lx = -0.42, lz = 0.25, r = 0.042, ring = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; ring.push([lx + Math.cos(a) * r, wt + 0.004, lz + Math.sin(a) * r]); }
    tube(STEEL, ring, 0.0042, { seg: 6, chunk: 24, caps: false, uv: 0.05 });
    cylinder(GLASS, lx, wt + 0.0038, lz, r, 0.0035, { seg: 20, res: 1 });
    const hd = cylinder(PEACH, lx - 0.085, wt + 0.0075, lz + 0.0, 0.0085, 0.085, { axis: 'x', seg: 8, bevel: 0.003, res: 1 }); transform(hd, { rotY: 20, about: [lx, wt, lz] }); }
  // observation notebook
  { const nx = 0.42, nz = 0.255, nb = roundedBox(PAPER, nx, wt + 0.007, nz, 0.11, 0.014, 0.08, 0.004, { seg: 1, res: 0.5 }); transform(nb, { rotY: 10, about: [nx, wt, nz] });
    const cv = decal(ATLAS, nx, wt + 0.0145, nz, 0.104, 0.074, 'up'); uvIn(cv, 0, 210, 220, 160); transform(cv, { rotY: 10, about: [nx, wt, nz] }); cv.box = nb.box; }
  // ---- textures
  const wingSvg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#cfcfc6"/><stop offset="0.45" stop-color="#fbfaf2"/></linearGradient></defs><rect width="${w}" height="${h}" fill="#fbfaf2"/><rect width="${w * 0.5}" height="${h}" fill="url(#g)"/>${body}</svg>`;
  const foreSvg = wingSvg(256, 216, `<g stroke="#d6d4c8" stroke-width="2">${[0.2, 0.4, 0.6, 0.8].map((k) => `<line x1="0" y1="${108}" x2="256" y2="${216 * k}"/>`).join('')}</g><path d="M176 216 Q214 190 238 130 Q250 92 256 40 L256 216Z" fill="#3a3a40"/><circle cx="150" cy="150" r="17" fill="#3a3a40"/><circle cx="104" cy="84" r="14" fill="#3a3a40"/>`);
  const hindSvg = wingSvg(256, 224, `<g stroke="#d6d4c8" stroke-width="2">${[0.2, 0.45, 0.7, 0.9].map((k) => `<line x1="0" y1="${150}" x2="256" y2="${224 * k}"/>`).join('')}</g><circle cx="140" cy="196" r="14" fill="#3a3a40"/><path d="M256 140 Q246 190 236 224 L256 224Z" fill="#e8dfa8"/>`);
  const leafSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#9eb58c"/><g stroke="#e4ecd0" stroke-width="3" fill="none"><path d="M10 128 L246 128" stroke-width="9"/>${[0.15, 0.3, 0.45, 0.6, 0.75].map((k) => `<path d="M${256 * k} 128 Q${256 * k + 30} ${128 - 50} ${256 * k + 60} ${128 - 96}"/><path d="M${256 * k} 128 Q${256 * k + 30} ${128 + 50} ${256 * k + 60} ${128 + 96}"/>`).join('')}</g></svg>`;
  const plate = (n, t, s, c) => `<rect x="2" y="2" width="252" height="92" rx="14" fill="#fffaf0" stroke="${c}" stroke-width="5"/><circle cx="34" cy="36" r="19" fill="${c}"/><text x="34" y="44" font-size="24" font-family="WenQuanYi Zen Hei" fill="#fffaf0" text-anchor="middle">${n}</text><text x="68" y="46" font-size="34" font-family="WenQuanYi Zen Hei" fill="#5d5144">${t}</text><text x="128" y="78" font-size="19" font-family="WenQuanYi Zen Hei" fill="#7a6a5a" text-anchor="middle">${s}</text>`;
  const place = (x, y, inner) => `<g transform="translate(${x} ${y})">${inner}</g>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fffaf0"/>
    ${place(0, 0, plate(1, '알 ▶', '잎에 붙어 있어요', '#e8c968'))}${place(256, 0, plate(2, '애벌레 ▶', '허물을 벗으며 자라요', '#8cc9ab'))}${place(0, 100, plate(3, '번데기 ▶', '움직이지 않아요', '#b5a6d6'))}${place(256, 100, plate(4, '어른벌레 ↺', '꿀을 먹고 알을 낳아요', '#e6a0aa'))}
    <rect x="2" y="212" width="216" height="156" rx="14" fill="#b2decd" stroke="#6fae92" stroke-width="5"/><text x="110" y="270" font-size="34" font-family="WenQuanYi Zen Hei" fill="#2f5f4c" text-anchor="middle">관찰 일지</text><text x="110" y="316" font-size="22" font-family="WenQuanYi Zen Hei" fill="#2f5f4c" text-anchor="middle">배추흰나비</text><circle cx="110" cy="346" r="6" fill="#fffaf0"/>
    <rect x="232" y="212" width="198" height="56" rx="10" fill="#fffaf0" stroke="#e7a98a" stroke-width="4"/><text x="331" y="251" font-size="27" font-family="WenQuanYi Zen Hei" fill="#6a5a4a" text-anchor="middle">관찰 도구</text>
    <rect x="2" y="406" width="508" height="98" rx="16" fill="#fffaf0" stroke="#b0d0e0" stroke-width="6"/><text x="256" y="454" font-size="46" font-family="WenQuanYi Zen Hei" fill="#4a6a82" text-anchor="middle">배추흰나비의 한살이</text><text x="256" y="488" font-size="24" font-family="WenQuanYi Zen Hei" fill="#7a6a5a" text-anchor="middle">알 → 애벌레 → 번데기 → 어른벌레</text></svg>`;
  const tintPaint = (name, c, t = 1) => ({ name, texture: 1, color: lin(c) });
  return {
    materials: [{ name: 'Birch', texture: 0 }, tintPaint('Sky', PALETTE.sky), tintPaint('PlatEgg', PALETTE.butter), tintPaint('PlatLarva', PALETTE.mint), tintPaint('PlatPupa', PALETTE.lilac), tintPaint('PlatAdult', PALETTE.blush), tintPaint('PlatWhite', PALETTE.ivory),
      { name: 'Leaf', texture: 2 }, { name: 'ForeWing', texture: 3 }, { name: 'HindWing', texture: 4 }, { name: 'Labels', texture: 5 }, { name: 'Twig', texture: 6 },
      { name: 'Egg', color: lin(PALETTE.butter) }, { name: 'Sage', color: lin(PALETTE.sage) }, { name: 'Butter', color: lin(PALETTE.butter) }, { name: 'Dark', color: [0.16, 0.16, 0.18, 1] }, { name: 'Charcoal', color: lin(PALETTE.charcoal) }, { name: 'Grey', color: lin(PALETTE.warmGrey) },
      { name: 'Silk', color: lin(PALETTE.ivory) }, { name: 'Brass', color: lin(PALETTE.brass) }, { name: 'LensGlass', color: [0.74, 0.82, 0.86, 1] }, { name: 'Steel', color: [0.72, 0.73, 0.74, 1] }, { name: 'Rubber', color: [0.3, 0.3, 0.29, 1] }, { name: 'Paper', color: lin(PALETTE.cream) },
      { name: 'Stem', color: lin(PALETTE.sage) }, { name: 'Eye', color: [0.1, 0.1, 0.12, 1] }, { name: 'Peach', color: lin(PALETTE.peach) }],
    textures: [await woodTexture('birch', { size: 256 }), await paintTexture(PALETTE.white, { size: 128 }), await drawing(leafSvg, 256, 256), await drawing(foreSvg, 256, 216), await drawing(hindSvg, 256, 224), await drawing(atlas, 512, 512), await woodTexture('walnut', { size: 128 })],
  };
}
