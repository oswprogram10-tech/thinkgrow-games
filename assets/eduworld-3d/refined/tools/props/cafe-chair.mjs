import { roundedBox, cylinder, decal, transform, allParts } from '../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, paintTexture, fabricTexture, metalTexture, tileTexture, labelTexture, drawing } from '../style.mjs';

// ---- helpers (this file only) -------------------------------------------------------------------------------------
const rgb = (c, k = 1) => [(c[0] / 255) * k, (c[1] / 255) * k, (c[2] / 255) * k, 1];
/** Materials and textures in the order the GLB wants them; R.id.<key> is the material index. */
function registry() {
  const materials = [], textures = [], id = {};
  return {
    id,
    color(key, c, k) { id[key] = materials.push({ name: key, color: rgb(c, k) }) - 1; },
    async tex(key, t) { textures.push(await t); id[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1; },
    out: () => ({ materials, textures }),
  };
}
/** Small seeded random. */
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A plain box with 24 vertices, for books, packs and other small things where a bevel would not show. */
function box(mat, cx, cy, cz, w, h, d, uv = 0.3) {
  const Pp = [], N = [], U = [], I = [], half = [w / 2, h / 2, d / 2], c = [cx, cy, cz];
  for (let axis = 0; axis < 3; axis++) for (const sign of [1, -1]) {
    const a = (axis + 1) % 3, b = (axis + 2) % 3, base = Pp.length / 3;
    for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = [0, 0, 0]; p[axis] = sign * half[axis]; p[a] = sa * half[a]; p[b] = sb * half[b];
      Pp.push(c[0] + p[0], c[1] + p[1], c[2] + p[2]); const n = [0, 0, 0]; n[axis] = sign; N.push(...n); U.push((c[a] + p[a]) / uv, (c[b] + p[b]) / uv);
    }
    I.push(...(sign > 0 ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2]));
  }
  const part = { material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: { min: [cx - half[0], cy - half[1], cz - half[2]], max: [cx + half[0], cy + half[1], cz + half[2]] } };
  allParts().push(part); return part;
}
/** A decal showing cell `i` of a texture laid out as cols x rows cells. */
function cell(mat, cx, cy, cz, w, h, facing, i, cols = 1, rows = 1) {
  const p = decal(mat, cx, cy, cz, w, h, facing), col = i % cols, row = Math.floor(i / cols), u0 = col / cols, u1 = (col + 1) / cols, v0 = row / rows, v1 = (row + 1) / rows;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return p;
}
/** A tube handle: two posts and a bar. dir 'y' (vertical) or 'x' (horizontal), on the face at z (pointing +z, or -z with s = -1). */
function handle(mat, x, y, z, len, dir = 'y', s = 1) {
  const r = 0.007, out = 0.02;
  cylinder(mat, x, y, z + s * out, r, len, { axis: dir, seg: 8, bevel: 0.003, res: 5 });
  for (const k of [-1, 1]) cylinder(mat, dir === 'y' ? x : x + k * (len / 2 - 0.012), dir === 'y' ? y + k * (len / 2 - 0.012) : y, z + s * out / 2, 0.0055, out, { axis: 'z', seg: 8, res: 5 });
}
/** A screw head (a small flat disc) on a face. */
const screw = (mat, x, y, z, s = 1, face = 'z') => cylinder(mat, x, y, z, 0.006, 0.004, { axis: face, seg: 8, res: 5 });
/** A cheap upright cylinder (no bottom face): mat, centre, radius, height. About 28 vertices at seg 8. */
function cyl(mat, cx, cy, cz, r, h, seg = 8, uv = 0.3) {
  const Pp = [], N = [], U = [], I = [];
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    Pp.push(cx + r * c, cy - h / 2, cz + r * s, cx + r * c, cy + h / 2, cz + r * s); N.push(c, 0, s, c, 0, s); U.push(i / seg * 2 * Math.PI * r / uv, 0, i / seg * 2 * Math.PI * r / uv, h / uv); }
  for (let i = 0; i < seg; i++) { const k = i * 2; I.push(k, k + 3, k + 1, k, k + 2, k + 3); }
  const base = Pp.length / 3; Pp.push(cx, cy + h / 2, cz); N.push(0, 1, 0); U.push(0.5, 0.5);
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; Pp.push(cx + r * Math.cos(a), cy + h / 2, cz + r * Math.sin(a)); N.push(0, 1, 0); U.push(0.5 + Math.cos(a) * r / uv, 0.5 + Math.sin(a) * r / uv); }
  for (let i = 0; i < seg; i++) I.push(base, base + 2 + i, base + 1 + i);
  const part = { material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: { min: [cx - r, cy - h / 2, cz - r], max: [cx + r, cy + h / 2, cz + r] } };
  allParts().push(part); return part;
}

// Cafe chair (일체형 쉘 의자 and cousins): the sitter faces +z. Seat height 0.45.
// Variants: 0 pastel moulded shell chair (three-panel wrap-around back with a handle slot, arm pads, a piped seat pad, splayed wooden legs with
// brass caps), 1 wooden slat-back chair (crest rail, three slats, stretchers, tie-on cushion, number tag), 2 steel-tube chair (splayed tubes with
// rubber feet, plywood seat with a pad, two wooden back slats, bolt heads, stacking bumpers).
const SEAT_H = 0.45;

export default async function make({ w: W, d: D, h: H, variant }) {
  const R = registry(), v = variant % 3, rnd = rng(31 + variant);
  const sh = SEAT_H, z0 = 0.0;
  R.color('rubber', [82, 80, 78]); R.color('brass', P.brass); R.color('steel', P.steel, 0.98); R.color('dark', P.charcoal, 0.62); R.color('cream', P.cream); R.color('screw', P.steel);
  const start = () => allParts().length, move = (from, o) => { for (const p of allParts().slice(from)) transform(p, o); };
  /** a leg: a box hanging from (tx, ty, tz) splayed by ax (about z) and az (about x); returns its foot position */
  const leg = (mat, tx, ty, tz, w, L, ax, az, capMat, capR = 0.018) => {
    const rx = (az * Math.PI) / 180, rz = (ax * Math.PI) / 180, p = box(mat, tx, ty - L / 2, tz, w, L, w, 0.3);
    transform(p, { rotX: az, rotZ: ax, about: [tx, ty, tz] });
    const fx = tx + L * Math.cos(rx) * Math.sin(rz), fy = ty - L * Math.cos(rx) * Math.cos(rz), fz = tz - L * Math.sin(rx);
    if (capMat !== undefined) cyl(capMat, fx, 0.012, fz, capR, 0.024, 8);
    return [fx, fy, fz];
  };
  if (v === 0) {
    await R.tex('shell', paintTexture(P.sky, { seed: 33, chips: 0.95 }));
    await R.tex('wood', woodTexture('oak', { size: 256, seed: 8 }));
    await R.tex('seat', fabricTexture(P.butter, { seed: 53 }));
    await R.tex('tag', labelTexture([{ text: '카페 모아', size: 40, color: '#8a5d4c' }], { width: 300, height: 90, border: '#d9b79a', out: [192, 58] }));
    const SHELL = R.id.shell, WD = R.id.wood, SEAT = R.id.seat, sw = W - 0.065, sd = D - 0.03;
    const sy = sh - 0.02, zs = 0.0; // seat shell
    roundedBox(SHELL, 0, sy, zs, sw, 0.04, sd, 0.016, { uv: 0.4, res: 0.2, seg: 2 });
    roundedBox(SHELL, 0, sy + 0.02, zs + sd / 2 - 0.012, sw - 0.02, 0.022, 0.024, 0.01, { uv: 0.4, res: 0.3, seg: 1 }); // a raised front lip
    // seat pad with piping
    roundedBox(SEAT, 0, sy + 0.03, zs + 0.01, sw - 0.07, 0.03, sd - 0.09, 0.012, { uv: 0.3, res: 0.2, seg: 2 });
    for (const sz of [-1, 1]) roundedBox(R.id.cream, 0, sy + 0.036, zs + 0.01 + sz * (sd - 0.09) / 2 * 0.99, sw - 0.09, 0.008, 0.008, 0.003, { res: 0.4, seg: 1 });
    for (const sx of [-1, 1]) roundedBox(R.id.cream, sx * (sw - 0.07) / 2 * 0.99, sy + 0.036, zs + 0.01, 0.008, 0.008, sd - 0.1, 0.003, { res: 0.4, seg: 1 });
    // wrap-around back shell: centre and two wings, tilted back, with a handle slot, rubber bumpers and a tag
    const bz = -sd / 2 + 0.03, by = sy + 0.02 + 0.03, bh = H - by - 0.015, k0 = start();
    roundedBox(SHELL, 0, by + bh / 2, bz, 0.25, bh, 0.028, 0.012, { uv: 0.4, res: 0.2, seg: 2 });
    for (const sx of [-1, 1]) { const wcx = sx * (0.125 + 0.055 * Math.cos(0.26)), p = roundedBox(SHELL, wcx, by + bh / 2 - 0.02, bz, 0.11, bh - 0.04, 0.028, 0.012, { uv: 0.4, res: 0.2, seg: 2 }); transform(p, { rotY: -sx * 15, about: [wcx, 0, bz] }); transform(p, { move: [0, 0, 0.0] }); }
    roundedBox(R.id.dark, 0, by + bh * 0.8, bz + 0.0145, 0.11, 0.022, 0.004, 0.0015, { res: 1, seg: 1 });
    cell(R.id.tag, 0, by + bh * 0.3, bz - 0.0155, 0.09, 0.028, '-z', 0);
    for (const sx of [-1, 1]) for (const yy of [by + 0.06, by + bh - 0.06]) cylinder(R.id.screw, sx * 0.095, yy, bz + 0.0145, 0.006, 0.004, { axis: 'z', seg: 8, res: 1 });
    cyl(R.id.rubber, -0.1, by + bh + 0.002, bz, 0.016, 0.01, 8); cyl(R.id.rubber, 0.1, by + bh + 0.002, bz, 0.016, 0.01, 8);
    move(k0, { rotX: -7, about: [0, by, bz] });
    // arm pads on short posts
    for (const sx of [-1, 1]) { const ax = sx * (sw / 2 - 0.012); box(WD, ax, sy + 0.1, 0.01, 0.026, 0.14, 0.03); roundedBox(WD, ax, sy + 0.18, 0.03, 0.045, 0.024, 0.21, 0.01, { uv: 0.3, res: 0.2, seg: 2 }); }
    // under-seat plates and four splayed legs with brass caps, a front-to-back rail each side
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lx = sx * (sw / 2 - 0.05), lz = zs + sz * (sd / 2 - 0.06);
      roundedBox(R.id.dark, lx, sy - 0.026, lz, 0.07, 0.012, 0.07, 0.004, { res: 1, seg: 1 }); for (const q of [-1, 1]) screw(R.id.screw, lx + q * 0.022, sy - 0.034, lz + q * 0.022, 1, 'y');
      leg(WD, lx, sy - 0.02, lz, 0.036, sy - 0.02 - 0.012, sx * 6, -sz * 5, R.id.brass); }
    for (const sx of [-1, 1]) box(WD, sx * (sw / 2 - 0.075), 0.2, 0, 0.018, 0.022, sd - 0.12);
  } else if (v === 1) {
    await R.tex('wood', woodTexture('walnut', { size: 256, seed: 12 }));
    await R.tex('seat', fabricTexture(P.blush, { seed: 57 }));
    await R.tex('tag', labelTexture([{ text: '7', size: 56, color: '#6a5a3a' }], { width: 120, height: 90, paper: '#ecd9a6', border: '#d8bf84', out: [64, 48] }));
    const WD = R.id.wood, SEAT = R.id.seat, sy = sh - 0.02;
    roundedBox(WD, 0, sy, 0.0, W - 0.05, 0.04, D - 0.02, 0.014, { uv: 0.4, res: 0.2, seg: 2 });
    roundedBox(SEAT, 0, sy + 0.036, 0.015, W - 0.1, 0.034, D - 0.1, 0.015, { uv: 0.3, res: 0.2, seg: 2 });
    for (const sx of [-1, 1]) { box(R.id.cream, sx * (W - 0.1) / 2, sy + 0.03, -0.085, 0.004, 0.006, 0.12); box(R.id.cream, sx * (W - 0.1) / 2, sy + 0.025, -0.085, 0.004, 0.036, 0.007); } // tie-on straps around the back posts
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lx = sx * (W / 2 - 0.06), lz = sz * (D / 2 - 0.06); leg(WD, lx, sy - 0.02, lz, 0.042, sy - 0.02 - 0.012, sx * 4, -sz * 3.5, R.id.brass, 0.02); }
    for (const sx of [-1, 1]) box(WD, sx * (W / 2 - 0.085), 0.19, 0, 0.02, 0.026, D - 0.14);
    box(WD, 0, 0.19, 0, W - 0.17, 0.02, 0.02);
    // back: two posts, a crest rail and three slats
    const bz = -D / 2 + 0.04, k0 = start();
    for (const sx of [-1, 1]) roundedBox(WD, sx * (W / 2 - 0.045), sy + 0.02 + (H - sy - 0.02) / 2, bz, 0.04, H - sy - 0.02, 0.034, 0.012, { uv: 0.4, res: 0.3, seg: 1 });
    roundedBox(WD, 0, H - 0.04, bz, W - 0.06, 0.08, 0.03, 0.012, { uv: 0.4, res: 0.2, seg: 2 });
    for (let i = 0; i < 3; i++) roundedBox(WD, (i - 1) * 0.12, sy + 0.12 + 0.0, bz, 0.07, 0.18, 0.02, 0.008, { uv: 0.3, res: 0.2, seg: 1 });
    for (const sx of [-1, 1]) cyl(R.id.brass, sx * (W / 2 - 0.045), H - 0.04, bz + 0.0, 0.01, 0.002, 8).positions.length;
    cell(R.id.tag, 0, H - 0.04, bz - 0.0155, 0.05, 0.036, '-z', 0);
    for (const sx of [-1, 1]) cylinder(R.id.brass, sx * (W / 2 - 0.07), H - 0.04, bz + 0.0155, 0.007, 0.004, { axis: 'z', seg: 8, res: 1 });
    move(k0, { rotX: -5, about: [0, sy + 0.02, bz] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) roundedBox(R.id.dark, sx * (W / 2 - 0.06), sy - 0.03, sz * (D / 2 - 0.06), 0.08, 0.012, 0.08, 0.004, { res: 1, seg: 1 });
  } else {
    await R.tex('seat', paintTexture(P.sage, { seed: 37 }));
    await R.tex('wood', woodTexture('pine', { size: 256, seed: 16 }));
    await R.tex('metal', metalTexture(P.steel, { size: 128 }));
    await R.tex('pad', fabricTexture(P.cream, { seed: 59 }));
    const SEAT = R.id.seat, WD = R.id.wood, MT = R.id.metal, sy = sh - 0.03, sw = W - 0.06, sd = D - 0.02;
    roundedBox(WD, 0, sy, 0.01, sw, 0.03, sd, 0.012, { uv: 0.4, res: 0.2, seg: 2 });
    roundedBox(R.id.pad, 0, sy + 0.025, 0.012, sw - 0.04, 0.026, sd - 0.04, 0.012, { uv: 0.3, res: 0.2, seg: 2 });
    roundedBox(SEAT, 0, sy + 0.04, 0.012, sw - 0.08, 0.008, sd - 0.08, 0.004, { uv: 0.3, res: 0.2, seg: 1 });
    // steel tubes: front legs, rear legs that rise into the back posts, a ring under the seat, foot rails
    const tube = (x, y, z, len, axis = 'y', r = 0.0095) => cylinder(MT, x, y, z, r, len, { axis, seg: 8, res: 0.5, uv: 0.2 });
    for (const sx of [-1, 1]) {
      const fx = sx * (sw / 2 - 0.03), fz = 0.01 + sd / 2 - 0.03, rz = 0.01 - sd / 2 + 0.03, a = sx * 5;
      const Lf = sy - 0.015 - 0.012, pf = tube(fx, sy - 0.015 - Lf / 2, fz, Lf); transform(pf, { rotZ: a, rotX: -4, about: [fx, sy - 0.015, fz] });
      const fx2 = fx + Lf * Math.sin((a * Math.PI) / 180), fz2 = fz + Lf * Math.sin((4 * Math.PI) / 180), fy = sy - 0.015 - Lf * Math.cos((a * Math.PI) / 180) * Math.cos((4 * Math.PI) / 180);
      cyl(R.id.rubber, fx2, 0.012, fz2, 0.0135, 0.024, 8);
      const Lr = sy - 0.015 - 0.012, pr = tube(fx, sy - 0.015 - Lr / 2, rz, Lr); transform(pr, { rotZ: a, rotX: 6, about: [fx, sy - 0.015, rz] });
      const rx2 = fx + Lr * Math.sin((a * Math.PI) / 180), rz2 = rz - Lr * Math.sin((6 * Math.PI) / 180), ry = sy - 0.015 - Lr * Math.cos((a * Math.PI) / 180) * Math.cos((6 * Math.PI) / 180);
      cyl(R.id.rubber, rx2, 0.012, rz2, 0.0135, 0.024, 8);
      const hh = H - sy - 0.02; const k0 = start(); tube(fx, sy - 0.02 + hh / 2 + 0.0, rz, hh + 0.04); move(k0, { rotX: -6, about: [fx, sy, rz] });
      tube(fx, sy - 0.04, 0.01, sd - 0.06, 'z'); tube(fx + sx * 0.0, 0.17, 0.0, sd - 0.12, 'z', 0.007);
      for (const z of [fz - 0.0, rz]) cyl(MT, fx, sy - 0.04, z, 0.014, 0.022, 8);
    }
    tube(0, sy - 0.04, 0.01 + sd / 2 - 0.03, sw - 0.06, 'x'); tube(0, sy - 0.04, 0.01 - sd / 2 + 0.03, sw - 0.06, 'x'); tube(0, 0.17, 0.0 - 0.0, sw - 0.1, 'x', 0.007);
    // back: two wooden slats on the posts, bolt heads, stacking bumpers
    const bz = 0.01 - sd / 2 + 0.03, k0 = start();
    for (let i = 0; i < 2; i++) { const yy = sy + 0.12 + i * 0.11; roundedBox(WD, 0, yy, bz - 0.0, sw - 0.02, 0.07, 0.016, 0.006, { uv: 0.4, res: 0.3, seg: 1 }); for (const sx of [-1, 1]) cylinder(R.id.screw, sx * (sw / 2 - 0.03), yy, bz + 0.0095, 0.0065, 0.004, { axis: 'z', seg: 8, res: 1 }); }
    for (const sx of [-1, 1]) cyl(R.id.rubber, sx * (sw / 2 - 0.03), H - 0.002, bz, 0.013, 0.012, 8);
    move(k0, { rotX: -6, about: [0, sy, bz] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(R.id.dark, sx * (sw / 2 - 0.03), sy - 0.026, 0.01 + sz * (sd / 2 - 0.03), 0.05, 0.01, 0.05); }
  }
  return R.out();
}
