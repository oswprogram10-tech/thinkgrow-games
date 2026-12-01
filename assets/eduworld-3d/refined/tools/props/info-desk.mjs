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

// Information / reception desk (안내 데스크). Variants 0-2 are the curved desk (a crescent: convex customer side toward +z, the staff stand
// in the hollow), 3-5 the straight desk. Both have a wood ledge toward the customer with a panelled front, a sign, and the staff side behind.
// Curved: swept arc top with rounded edge, flutes along the front, a brass inlay line, a plinth, a shelf under the top, name plate, bell,
// leaflet holder, sign-in clipboard, pen cup, plant. Straight: a raised ledge and a lower stone work top with monitor, keyboard, phone, files,
// lamp, drawers on the staff side. 0/3 sky, 1/4 lilac (stepped / butter curved), 2/5 sage or blush with extra fluting.
const LOOKS = [
  { wood: 'oak', body: P.sky, stone: P.cream, kind: 'plain', sign: 5 },
  { wood: 'walnut', body: P.butter, stone: P.ivory, kind: 'step', sign: 1 },
  { wood: 'birch', body: P.blush, stone: P.white, kind: 'fluted', sign: 6 },
  { wood: 'oak', body: P.sky, stone: P.cream, kind: 'plain', sign: 5 },
  { wood: 'walnut', body: P.lilac, stone: P.ivory, kind: 'step', sign: 1 },
  { wood: 'pine', body: P.sage, stone: P.white, kind: 'fluted', sign: 6 },
];
const SIGNS = ['안내', '어서오세요', '방명록', '방문증', 'i', '무엇이든 물어보세요', '1번 창구', '문의 환영'];

// a closed rounded-rectangle ring (r across, y up): [r, y, normal r, normal y], going counter-clockwise
function ring(r0, r1, y0, y1, rad, steps = 3) {
  const out = [], rr = Math.min(rad, (r1 - r0) / 2 - 1e-4, (y1 - y0) / 2 - 1e-4);
  for (const [cr, cy, a0] of [[r1 - rr, y0 + rr, -90], [r1 - rr, y1 - rr, 0], [r0 + rr, y1 - rr, 90], [r0 + rr, y0 + rr, 180]])
    for (let i = 0; i <= steps; i++) { const a = ((a0 + (90 * i) / steps) * Math.PI) / 180; out.push([cr + rr * Math.cos(a), cy + rr * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  return out;
}
/** A profile swept around the arc centre (0, zc) from angle a0 to a1 (radians from +z towards +x), in n parts (each its own box, so shade stays local). */
function sweep(mat, prof, zc, a0, a1, n, uv = 0.4) {
  const per = prof.length; let acc = 0; const vs = prof.map((p, i) => { if (i) acc += Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]); return acc; });
  const at = (p, a) => [p[0] * Math.sin(a), p[1], zc + p[0] * Math.cos(a)];
  const parts = [];
  for (let s = 0; s < n; s++) {
    const A = a0 + ((a1 - a0) * s) / n, B = a0 + ((a1 - a0) * (s + 1)) / n, Pp = [], N = [], U = [], I = [];
    for (const a of [A, B]) for (let j = 0; j < per; j++) { const p = prof[j]; Pp.push(...at(p, a)); N.push(p[2] * Math.sin(a), p[3], p[2] * Math.cos(a)); U.push((p[0] * a) / uv, vs[j] / uv); }
    for (let j = 0; j < per; j++) { const k = (j + 1) % per, q = [j, per + j, per + k, k]; I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    // flip any triangle that faces against its vertex normals
    for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]].map((i) => Pp.slice(i * 3, i * 3 + 3)); const e1 = b.map((v, i) => v - a[i]), e2 = c.map((v, i) => v - a[i]);
      const nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0], vn = N.slice(I[t] * 3, I[t] * 3 + 3);
      if (nx * vn[0] + ny * vn[1] + nz * vn[2] < 0) [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]]; }
    if (s === 0 || s === n - 1) { // end caps: a fan over the profile
      for (const [a, sgn] of s === 0 && n > 1 ? [[A, -1]] : s === n - 1 ? [[B, 1]] : []) { const base = Pp.length / 3, cx = prof.reduce((m, p) => m + p[0], 0) / per, cy = prof.reduce((m, p) => m + p[1], 0) / per, tn = [sgn * Math.cos(a), 0, -sgn * Math.sin(a)];
        for (const p of [[cx, cy], ...prof]) { Pp.push(...at(p, a)); N.push(...tn); U.push(p[0] / uv, p[1] / uv); }
        for (let j = 0; j < per; j++) { const k = (j + 1) % per; const t3 = [base, base + 1 + j, base + 1 + k]; const [pa, pb, pc] = t3.map((i) => Pp.slice(i * 3, i * 3 + 3)); const e1 = pb.map((v, i) => v - pa[i]), e2 = pc.map((v, i) => v - pa[i]);
          const d = (e1[1] * e2[2] - e1[2] * e2[1]) * tn[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * tn[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * tn[2]; I.push(...(d >= 0 ? t3 : [t3[0], t3[2], t3[1]])); } }
    }
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < Pp.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], Pp[i + k]); max[k] = Math.max(max[k], Pp[i + k]); }
    const part = { material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: { min, max } }; allParts().push(part); parts.push(part);
  }
  return parts;
}
/** Solves the half-angle of a crescent whose outer arc spans w, depth d, band thickness T. */
function crescent(w, d, T) {
  let lo = 0.3, hi = 1.5; const f = (A) => { const Rr = w / (2 * Math.sin(A)); return Rr - (Rr - T) * Math.cos(A) - d; };
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } const A = (lo + hi) / 2, Rr = w / (2 * Math.sin(A));
  return { A, R: Rr, zc: -(Rr + (Rr - T) * Math.cos(A)) / 2 };
}

export default async function make({ w: W, d: D, h: H, variant }) {
  const L = LOOKS[variant % 6], curved = variant < 3, R = registry(), rnd = rng(47 + variant * 11);
  await R.tex('wood', woodTexture(L.wood, { size: 256, seed: 6 + variant }));
  await R.tex('body', paintTexture(L.body, { seed: 23 + variant }));
  await R.tex('stone', paintTexture(L.stone, { seed: 61 + variant, chips: 0.9, under: [236, 232, 222] }));
  await R.tex('signs', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="96">` + SIGNS.map((t, i) => { const x = (i % 4) * 128, y = Math.floor(i / 4) * 48;
    if (t === 'i') return `<rect x="${x}" y="${y}" width="128" height="48" fill="#fffaf0"/><circle cx="${x + 64}" cy="${y + 24}" r="21" fill="#9db8d6" stroke="#fffaf0" stroke-width="3"/><text x="${x + 64}" y="${y + 34}" font-family="WenQuanYi Zen Hei" font-size="30" font-weight="bold" fill="#fffaf0" text-anchor="middle">i</text>`;
    const small = t.length > 4 ? 17 : t.length > 3 ? 22 : 28;
    return `<rect x="${x + 3}" y="${y + 3}" width="122" height="42" rx="8" fill="#fffaf0" stroke="${['#e7a3a3', '#8cc3b4', '#e8c775', '#9db8d6'][i % 4]}" stroke-width="4"/><text x="${x + 64}" y="${y + 24 + small * 0.35}" font-family="WenQuanYi Zen Hei" font-size="${small}" fill="#5d5144" text-anchor="middle">${t}</text>`; }).join('') + '</svg>', 512, 96));
  await R.tex('ui', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="80"><rect width="128" height="80" fill="#eaf3f0"/><rect width="128" height="14" fill="#8cc3b4"/><text x="6" y="11" font-family="WenQuanYi Zen Hei" font-size="10" fill="#fff">방문 안내</text>${[0, 1, 2].map((i) => `<rect x="${8 + i * 38}" y="22" width="34" height="26" rx="5" fill="${['#f2c4aa', '#f0dea0', '#b0d0e0'][i]}"/>`).join('')}<rect x="8" y="54" width="112" height="16" rx="4" fill="#fffaf0"/><text x="64" y="66" font-family="WenQuanYi Zen Hei" font-size="10" fill="#5d5144" text-anchor="middle">어서오세요</text></svg>`, 128, 80));
  R.color('steel', P.steel); R.color('rubber', [82, 80, 78]); R.color('kick', P.charcoal, 0.9); R.color('dark', P.charcoal, 0.62); R.color('brass', P.brass); R.color('white', P.white); R.color('cream', P.cream); R.color('inner', P.sand, 0.92);
  R.color('c0', P.peach); R.color('c1', P.blush); R.color('c2', P.lilac); R.color('c3', P.butter); R.color('c4', P.mint); R.color('c5', P.sky); R.color('green', P.sage, 0.95); R.color('pot', P.peach); R.color('acrylic', [222, 232, 232]);
  const WD = R.id.wood, BD = R.id.body, ST = R.id.stone, BR = R.id.brass;
  const start = () => allParts().length;
  // small things shared by both desks; (x, y, z) is the base centre, facing +z
  const bell = (x, y, z) => { cyl(BR, x, y + 0.012, z, 0.045, 0.024, 12); cyl(BR, x, y + 0.033, z, 0.032, 0.02, 12); cyl(R.id.steel, x, y + 0.049, z, 0.006, 0.012, 6); };
  const plate = (x, y, z, w) => { const p = box(R.id.white, x, y + 0.035, z, w, 0.07, 0.008); const d = cell(R.id.signs, x, y + 0.035, z + 0.0045, w * 0.92, w * 0.92 * 0.375 * 0.8, '+z', 0, 4, 2); for (const q of [p, d]) transform(q, { rotX: -12, about: [x, y, z] }); box(R.id.white, x, y + 0.008, z - 0.012, w, 0.016, 0.034); };
  const holder = (x, y, z) => { roundedBox(R.id.acrylic, x, y + 0.012, z, 0.17, 0.024, 0.07, 0.006, { res: 0.4, seg: 1 }); for (let i = 0; i < 3; i++) { const lf = box(R.id['c' + [4, 0, 3][i]], x - 0.05 + i * 0.05, y + 0.06, z - 0.005, 0.042, 0.07, 0.003); transform(lf, { rotX: -8, about: [x, y, z] }); } roundedBox(R.id.acrylic, x, y + 0.03, z + 0.034, 0.17, 0.04, 0.004, 0.0015, { res: 0.4, seg: 1 }); };
  const clip = (x, y, z) => { const b = box(R.id.wood, x, y + 0.006, z, 0.2, 0.012, 0.14); transform(b, { rotY: 0 }); box(R.id.white, x, y + 0.014, z + 0.005, 0.17, 0.004, 0.12); cyl(R.id.steel, x, y + 0.02, z - 0.062, 0.012, 0.01, 6); cell(R.id.signs, x, y + 0.0165, z + 0.03, 0.12, 0.03, 'up', 2, 4, 2); cylinder(R.id.c1, x + 0.09, y + 0.019, z + 0.02, 0.004, 0.12, { axis: 'z', seg: 6, res: 1 }); };
  const penCup = (x, y, z) => { cyl(R.id.c4, x, y + 0.035, z, 0.032, 0.07, 9); for (let j = 0; j < 4; j++) { const pc = box(R.id['c' + (j + 1)], x + (j - 1.5) * 0.009, y + 0.085, z + (j % 2) * 0.008, 0.007, 0.07, 0.007); transform(pc, { rotZ: (j - 1.5) * 7, about: [x, y + 0.06, z] }); } };
  const plant = (x, y, z) => { cyl(R.id.pot, x, y + 0.025, z, 0.036, 0.05, 9); for (let k = 0; k < 5; k++) { const lf = box(R.id.green, x, y + 0.075, z, 0.012, 0.045, 0.03); transform(lf, { rotZ: -50 + k * 25, rotY: k * 40, about: [x, y + 0.05, z] }); } };
  const ledgeItems = [];
  if (curved) {
    const T = 0.36, { A, R: Rr, zc } = crescent(W, D, T), Hc = H - 0.11, n = 14, kick = 0.08;
    const arcR = (r0, r1, y0, y1, rad, mat, nn = n, uv = 0.4, a = A) => sweep(mat, ring(r0, r1, y0, y1, rad), zc, -a, a, nn, uv);
    arcR(Rr - T, Rr, Hc - 0.035, Hc, 0.014, WD, n, 0.5);                        // the top band
    arcR(Rr - 0.055, Rr - 0.03, kick, Hc - 0.035, 0.006, BD, n);                // the front wall
    arcR(Rr - T + 0.02, Rr - T + 0.04, Hc - 0.17, Hc - 0.035, 0.006, BD, n);   // inner apron under the top
    arcR(Rr - 0.085, Rr - 0.03, 0.0, kick, 0.008, R.id.kick, n);                // plinth
    arcR(Rr - T + 0.03, Rr - 0.04, 0.42, 0.445, 0.006, BD, n);                  // a shelf under the top
    const placeArc = (fn, r, th) => { const k0 = start(); fn(0, zc + r); for (const p of allParts().slice(k0)) transform(p, { rotY: th, about: [0, 0, zc] }); };
    for (const s of [-1, 1]) placeArc((x, z) => roundedBox(BD, x, (kick + Hc - 0.035) / 2, z, 0.022, Hc - 0.035 - kick, T - 0.07, 0.006, { res: 0.3, seg: 1 }), Rr - T / 2 - 0.01, s * (A * 180 / Math.PI - 1.0));
    // the front: flutes (narrow slats) along the arc, a brass inlay, the sign
    const fl = L.kind === 'fluted' ? 22 : L.kind === 'step' ? 0 : 0;
    for (let i = 0; i < fl; i++) { const th = (-A * 0.88 + (i * A * 1.76) / (fl - 1)) * 180 / Math.PI; placeArc((x, z) => roundedBox(WD, x, (kick + Hc - 0.035) / 2 - 0.02, z, 0.028, Hc - 0.035 - kick - 0.12, 0.012, 0.004, { res: 0.5, seg: 1 }), Rr - 0.026, th); }
    arcR(Rr - 0.036, Rr - 0.026, Hc - 0.09, Hc - 0.077, 0.003, BR, n, 0.4);
    arcR(Rr - 0.036, Rr - 0.026, kick + 0.03, kick + 0.043, 0.003, BR, n, 0.4);
    placeArc((x, z) => { roundedBox(R.id.steel, x, Hc - 0.43, z, 0.34, 0.12, 0.008, 0.004, { res: 0.4, seg: 1 }); cell(R.id.signs, x, Hc - 0.43, z + 0.0045, 0.32, 0.1, '+z', L.sign, 4, 2); }, Rr - 0.024, 0);
    placeArc((x, z) => { const d = cell(R.id.signs, x, Hc - 0.43, z + 0.0045, 0.1, 0.1, '+z', 4, 4, 2); }, Rr - 0.0245, -26);
    placeArc((x, z) => { const d = cell(R.id.signs, x, Hc - 0.43, z + 0.0045, 0.1, 0.1, '+z', 4, 4, 2); }, Rr - 0.0245, 26);
    // items on the top band (r centre of the band, facing outwards), and under the shelf
    const rm = Rr - T / 2, ty = Hc;
    placeArc((x, z) => plate(x, ty, z, 0.22), rm + 0.05, 0);
    placeArc((x, z) => bell(x, ty, z), rm + 0.02, 22);
    placeArc((x, z) => holder(x, ty, z), rm + 0.02, -24);
    placeArc((x, z) => clip(x, ty, z), rm + 0.0, 46);
    placeArc((x, z) => penCup(x, ty, z), rm - 0.06, -42);
    placeArc((x, z) => plant(x, ty, z), rm - 0.03, 58);
    if (L.kind === 'step') placeArc((x, z) => { roundedBox(R.id.white, x, ty + 0.045, z, 0.16, 0.09, 0.012, 0.005, { res: 0.4, seg: 1 }); }, rm + 0.1, -60);
    placeArc((x, z) => { for (let i = 0; i < 3; i++) box(R.id['c' + (i + 2)], x, 0.445 + 0.012 + i * 0.026, z, 0.26 - i * 0.03, 0.024, 0.18); }, rm - 0.02, -18);
    placeArc((x, z) => { roundedBox(R.id.cream, x, 0.545, z, 0.24, 0.16, 0.2, 0.01, { res: 0.4, seg: 1 }); cell(R.id.signs, x, 0.545, z - 0.1005, 0.12, 0.04, '-z', 2, 4, 2); }, rm - 0.02, 30);
    placeArc((x, z) => { for (let i = 0; i < 4; i++) cyl(R.id.white, x + (i - 1.5) * 0.06, 0.52, z, 0.027, 0.15, 8); }, rm - 0.02, -52);
    placeArc((x, z) => { roundedBox(WD, x, ty - 0.0, z, 0.0001, 0.0001, 0.0001, 0, { res: 1, seg: 1 }); }, rm, 0);
  } else {
    const Hl = H - 0.09, Hw = 0.78, ld = 0.3, kick = 0.08, iw = W - 0.1, fz = D / 2 - 0.06, zl = D / 2 - ld / 2;
    const step = L.kind === 'step', sx0 = -W / 2 + W * 0.3; // a lower module on the left for the stepped version
    roundedBox(WD, step ? (sx0 + W / 2) / 2 : 0, Hl - 0.0175, zl, step ? W / 2 - sx0 : W, 0.035, ld, 0.014, { uv: 0.5, res: 0.18, seg: 2 });
    if (step) roundedBox(WD, (sx0 - W / 2) / 2, Hw + 0.03 - 0.0175 + 0.0, zl, sx0 + W / 2, 0.035, ld, 0.014, { uv: 0.5, res: 0.18, seg: 2 });
    roundedBox(ST, 0, Hw - 0.02, -ld / 2, W - 0.04, 0.04, D - ld, 0.01, { uv: 0.4, res: 0.18, seg: 2 });
    for (const sx of [-1, 1]) roundedBox(BD, sx * (iw / 2 - 0.0125), kick + (Hw - 0.04 - kick) / 2, -0.02, 0.025, Hw - 0.04 - kick, D - 0.1, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
    roundedBox(BD, 0, kick + (Hl - 0.035 - kick) / 2, fz - 0.011, iw, Hl - 0.035 - kick, 0.022, 0.005, { uv: 0.4, res: 0.3, seg: 1 });
    roundedBox(R.id.kick, 0, kick / 2, -0.012, iw - 0.02, kick, D - 0.15, 0.008, { res: 0.3, seg: 1 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(R.id.rubber, sx * (W / 2 - 0.06), 0.006, sz * (D / 2 - 0.08), 0.02, 0.012, 8);
    const y0 = kick + 0.015, y1 = Hl - 0.035 - 0.012, fh = y1 - y0;
    // the front: three panels (or fluting), brass inlay, the sign and an info disc
    const m = L.kind === 'fluted' ? 4 : 3, pw = (iw - 0.03) / m;
    for (let i = 0; i < m; i++) { const cx = -iw / 2 + 0.015 + pw * (i + 0.5);
      roundedBox(BD, cx, y0 + fh / 2, fz + 0.01, pw - 0.014, fh - 0.01, 0.012, 0.005, { uv: 0.4, res: 0.4, seg: 1 });
      if (L.kind === 'fluted') for (let k = 0; k < 5; k++) roundedBox(WD, cx - (pw - 0.12) / 2 + k * ((pw - 0.12) / 4), y0 + fh / 2, fz + 0.0175, 0.026, fh - 0.09, 0.008, 0.003, { uv: 0.4, res: 0.4, seg: 1 });
      else { roundedBox(BD, cx, y0 + fh / 2, fz + 0.0165, pw - 0.1, fh - 0.1, 0.006, 0.0025, { uv: 0.4, res: 0.4, seg: 1 }); }
      roundedBox(BR, cx, y0 + fh - 0.035, fz + 0.019, pw - 0.1, 0.006, 0.004, 0.0015, { res: 1, seg: 1 }); }
    roundedBox(R.id.steel, 0, y0 + fh * 0.5, fz + 0.0205, 0.34, 0.12, 0.008, 0.004, { res: 0.4, seg: 1 }); cell(R.id.signs, 0, y0 + fh * 0.5, fz + 0.0255, 0.32, 0.1, '+z', L.sign, 4, 2);
    for (const sx of [-1, 1]) cell(R.id.signs, sx * (iw / 2 - 0.2), y0 + fh * 0.5, fz + 0.0255, 0.1, 0.1, '+z', 4, 4, 2);
    // ledge items
    const ty = Hl, lz = D / 2 - 0.13, hx = step ? (sx0 + W / 2) / 2 : 0, hw = step ? W / 2 - sx0 : W;
    plate(hx, ty, lz + 0.02, 0.22); bell(hx + hw * 0.22, ty, lz + 0.03); holder(hx - hw * 0.25, ty, lz); clip(hx + hw * 0.36 - 0.0, ty, lz); penCup(hx - hw * 0.4 + 0.05, ty, lz - 0.02); plant(hx + hw * 0.5 - 0.08, ty, lz - 0.02);
    if (step) { const ly = Hw + 0.03; clip(-W / 2 + 0.3, ly, lz); plate(-W / 2 + 0.6, ly, lz + 0.02, 0.2); bell(-W / 2 + 0.22, ly, lz - 0.1); roundedBox(R.id.white, -W / 2 + 0.55, ly + 0.0, lz - 0.1, 0.0001, 0.0001, 0.0001, 0, { res: 1, seg: 1 }); }
    if (L.kind === 'fluted') { // a leaflet rack at the right end of the ledge
      const rx = W / 2 - 0.16; roundedBox(R.id.acrylic, rx, ty + 0.012, lz - 0.05, 0.16, 0.024, 0.08, 0.006, { res: 0.4, seg: 1 }); for (let i = 0; i < 3; i++) { const lf = box(R.id['c' + [3, 4, 1][i]], rx, ty + 0.05, lz - 0.05 + (i - 1) * 0.02, 0.12, 0.05, 0.003); transform(lf, { rotX: -10, about: [rx, ty, lz - 0.05] }); } }
    // staff side: monitor, keyboard, mouse, phone, files, lamp, drawers, pen tray, cable tray
    const wy = Hw, mx = 0.1, mz = -0.1;
    roundedBox(R.id.white, mx, wy + 0.008, mz, 0.18, 0.016, 0.14, 0.006, { res: 0.4, seg: 1 }); cyl(R.id.white, mx, wy + 0.06, mz - 0.01, 0.02, 0.09, 8);
    { const b = roundedBox(R.id.dark, mx, wy + 0.13, mz - 0.01, 0.3, 0.17, 0.024, 0.008, { res: 0.4, seg: 1 }); const d = decal(R.id.ui, mx, wy + 0.13, mz - 0.0227, 0.275, 0.145, '-z'); for (const q of [b, d]) transform(q, { rotX: 7, about: [mx, wy + 0.06, mz] }); }
    roundedBox(R.id.white, mx, wy + 0.008, mz + 0.18 + 0.02, 0.28, 0.014, 0.09, 0.005, { res: 0.4, seg: 1 }); for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) box(R.id.cream, mx - 0.11 + c * 0.0275, wy + 0.0165, mz + 0.2 - 0.025 + r * 0.022, 0.02, 0.004, 0.017);
    roundedBox(R.id.white, mx + 0.22, wy + 0.01, mz + 0.2, 0.04, 0.02, 0.065, 0.01, { res: 0.4, seg: 1 });
    { const p = roundedBox(R.id.white, -0.3, wy + 0.025, mz + 0.1, 0.11, 0.05, 0.16, 0.012, { res: 0.4, seg: 1 }); const q = box(R.id.dark, -0.3, wy + 0.06, mz + 0.1, 0.05, 0.012, 0.1); transform(q, { rotX: 0 }); cylinder(R.id.dark, -0.3, wy + 0.03, mz + 0.185, 0.004, 0.0001, { axis: 'z', seg: 4, res: 1 }); box(R.id.c1, -0.3 - 0.07, wy + 0.04, mz + 0.1, 0.012, 0.01, 0.1); }
    for (let i = 0; i < 4; i++) box(R.id['c' + (i % 5)], W / 2 - 0.28, wy + 0.013 + i * 0.025, mz + 0.02, 0.24 - (i % 2) * 0.02, 0.024, 0.18);
    cyl(R.id.dark, -0.62, wy + 0.01, mz, 0.05, 0.02, 10); cyl(R.id.dark, -0.62, wy + 0.075, mz, 0.008, 0.13, 6); { const sh = cyl(R.id.white, -0.62, wy + 0.16, mz + 0.03, 0.05, 0.03, 10); transform(sh, { rotX: 25, about: [-0.62, wy + 0.14, mz] }); }
    cyl(R.id.c4, -0.8, wy + 0.04, mz, 0.03, 0.08, 9); for (let j = 0; j < 3; j++) { const pc = box(R.id['c' + (j + 1)], -0.8 + (j - 1) * 0.01, wy + 0.1, mz, 0.007, 0.07, 0.007); transform(pc, { rotZ: (j - 1) * 8, about: [-0.8, wy + 0.08, mz] }); }
    for (const sx of [0]) { const dx = W / 2 - 0.35, dz = -D / 2 + 0.07; roundedBox(BD, dx, wy - 0.12, -D / 2 + 0.3, 0.4, 0.2, 0.46, 0.012, { res: 0.3, seg: 1 }); for (let i = 0; i < 2; i++) { roundedBox(R.id.cream, dx, wy - 0.075 - i * 0.09, -D / 2 + 0.0705, 0.36, 0.075, 0.008, 0.003, { res: 0.4, seg: 1 }); handle(R.id.steel, dx, wy - 0.075 - i * 0.09, -D / 2 + 0.07, 0.12, 'x', -1); } }
    roundedBox(R.id.kick, -W / 2 + 0.6, 0.12, -D / 2 + 0.3, 0.4, 0.02, 0.3, 0.008, { res: 0.4, seg: 1 });
  }
  return R.out();
}
