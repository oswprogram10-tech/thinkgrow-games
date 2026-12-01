// Shared helpers for the transit buildings (bus shelters, terminals, stations).
import { box, cylinder, decal, transform, allParts, prism } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, concreteTexture, labelTexture, drawing } from '../../style.mjs';

export const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1];
export const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
const bounds = (Pp) => { const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; for (let i = 0; i < Pp.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], Pp[i + k]); max[k] = Math.max(max[k], Pp[i + k]); } return { min, max }; };

export function ctx() {
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: rgb(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  return { materials, textures, col, tex };
}
/** A hipped roof: frustum from (w0 x d0) at y0 up h to (w1 x d1), four sloped faces + a cap. */
export function frustum(mat, cx, y0, cz, w0, d0, w1, d1, h, uv = 1.2) {
  const Pp = [], N = [], U = [], I = [];
  const b = [[-w0 / 2, -d0 / 2], [w0 / 2, -d0 / 2], [w0 / 2, d0 / 2], [-w0 / 2, d0 / 2]], t = [[-w1 / 2, -d1 / 2], [w1 / 2, -d1 / 2], [w1 / 2, d1 / 2], [-w1 / 2, d1 / 2]];
  // corner order (bl, br) per face as seen from outside: front(+z), right(+x), back(-z), left(-x)
  for (const [a, c] of [[3, 2], [2, 1], [1, 0], [0, 3]]) {
    const q = [[b[a], 0], [b[c], 0], [t[c], h], [t[a], h]].map(([p, y]) => [cx + p[0], y0 + y, cz + p[1]]);
    const e1 = q[1].map((v, k) => v - q[0][k]), e2 = q[3].map((v, k) => v - q[0][k]);
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n); n = n.map((v) => v / l);
    const base = Pp.length / 3, wd = Math.hypot(...e1), ht = Math.hypot(...e2);
    for (const p of q) Pp.push(...p); for (let i = 0; i < 4; i++) N.push(...n);
    U.push(0, 0, wd / uv, 0, wd / uv, ht / uv, 0, ht / uv); I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const base = Pp.length / 3; for (const p of t) { Pp.push(cx + p[0], y0 + h, cz + p[1]); N.push(0, 1, 0); U.push(p[0], p[1]); } I.push(base, base + 3, base + 2, base, base + 2, base + 1);
  const part = { material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: bounds(Pp) }; allParts().push(part); return part;
}
/** Window on a wall facing f ('+z','-z','+x','-x'): frame, glass, mullion, sill. (x or z is the wall's position). */
export function windowAt(m, f, a, y, wall, w, h, { frame, glass, sill, mull = true, flower = null }) {
  const alongX = f === '+z' || f === '-z', s = f[0] === '+' ? 1 : -1;
  const put = (mat, off, len, hh, th, yy, aa = a) => alongX ? box(mat, aa, yy, wall + s * off, len, hh, th) : box(mat, wall + s * off, yy, aa, th, hh, len);
  put(frame, 0.02, w + 0.12, h + 0.12, 0.05, y);
  decal(glass, alongX ? a : wall + s * 0.05, y, alongX ? wall + s * 0.05 : a, w, h, f);
  if (mull) put(frame, 0.06, 0.04, h, 0.03, y);
  put(sill, 0.07, w + 0.2, 0.05, 0.16, y - h / 2 - 0.08);
  if (flower) { put(flower[0], 0.13, w + 0.1, 0.12, 0.14, y - h / 2 - 0.17); for (let i = -1; i <= 1; i++) put(flower[1], 0.13, 0.12, 0.1, 0.1, y - h / 2 - 0.06, a + i * w * 0.3); }
}
export const lamp = (m, x, y, z, f = '+z') => { box(m.dark, x, y, z, 0.16, 0.05, 0.1); box(m.glow, x, y - 0.04, z + (f === '+z' ? 0.01 : 0), 0.12, 0.03, 0.08); };
export function bench(m, x, z, w = 1.4, rotY = 0) {
  const ps = [box(m.wood, x, 0.45, z, w, 0.05, 0.4), box(m.wood, x, 0.72, z - 0.19, w, 0.3, 0.04), box(m.metal, x - w / 2 + 0.1, 0.22, z, 0.05, 0.44, 0.36), box(m.metal, x + w / 2 - 0.1, 0.22, z, 0.05, 0.44, 0.36)];
  for (let i = -1; i <= 1; i++) ps.push(box(m.woodD, x + i * w * 0.3, 0.452, z, 0.03, 0.06, 0.4));
  if (rotY) ps.forEach((p) => transform(p, { rotY, about: [x, 0, z] }));
}
export function planter(m, x, z, w = 0.8) {
  box(m.pot, x, 0.2, z, w, 0.4, 0.36); box(m.soil, x, 0.41, z, w - 0.06, 0.04, 0.3);
  for (let i = 0; i < 4; i++) { box(m.leaf, x - w * 0.3 + i * w * 0.2, 0.56 + (i % 2) * 0.08, z, 0.16, 0.26, 0.16); }
  box(m.bloom, x - 0.1, 0.74, z, 0.1, 0.1, 0.1); box(m.bloom2, x + 0.18, 0.72, z + 0.02, 0.09, 0.09, 0.09);
}
export function bin(m, x, z) { cylinder(m.binc, x, 0.35, z, 0.2, 0.7, { seg: 10, res: 1 }); cylinder(m.dark, x, 0.72, z, 0.21, 0.05, { seg: 10, res: 1 }); box(m.dark, x, 0.5, z + 0.2, 0.18, 0.06, 0.01); }
export function bike(m, x, z) {
  for (const dz of [-0.5, 0.5]) cylinder(m.dark, x, 0.3, z + dz, 0.3, 0.03, { axis: 'x', seg: 12, res: 1 });
  const fr = [box(m.bikec, x, 0.55, z, 0.04, 0.04, 0.8), box(m.bikec, x, 0.42, z - 0.12, 0.04, 0.5, 0.04), box(m.dark, x, 0.84, z - 0.2, 0.08, 0.05, 0.2), box(m.dark, x, 0.82, z + 0.5, 0.4, 0.04, 0.04)];
  box(m.dark, x, 0.65, z + 0.5, 0.04, 0.3, 0.04);
}
/** Common palette of plain colours */
export function plain(c) {
  const col = c.col;
  return { wood: col('Wood', P.sand, 0.96), woodD: col('WoodD', P.clay, 0.75), metal: col('Metal', P.steel, 0.85), dark: col('Dark', [84, 86, 90]), glow: col('Glow', [255, 238, 190]),
    pot: col('Pot', P.clay, 0.95), soil: col('Soil', P.clay, 0.5), leaf: col('Leaf', P.sage, 0.85), bloom: col('Bloom', P.blush), bloom2: col('Bloom2', P.butter), binc: col('Bin', P.teal, 0.9), bikec: col('Bike', P.blush, 0.95), white: col('White', P.ivory), red: col('Red', [226, 130, 124]) };
}

const FONT = 'font-family="WenQuanYi Zen Hei"';
const ttBoard = (title, rows, accent, strips = [], map = false) => {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#fbf7ea"/><rect width="256" height="30" fill="${accent}"/><text x="128" y="23" ${FONT} font-size="19" fill="#fff" text-anchor="middle">${title}</text>`;
  if (map) {
    const L = [['#e08a8a', 'M20 60 L90 60 L130 100 L236 100'], ['#6fa7c9', 'M20 130 L80 130 L130 100 L180 60 L236 60'], ['#7fb07f', 'M128 40 L128 156']];
    for (const [c, d] of L) s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>`;
    for (const [x, y] of [[20, 60], [90, 60], [20, 130], [80, 130], [236, 100], [236, 60], [180, 60], [128, 48]]) s += `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="#5d5144" stroke-width="2"/>`;
    s += `<circle cx="130" cy="100" r="11" fill="#fff" stroke="#5d5144" stroke-width="3"/><text x="128" y="148" ${FONT} font-size="13" fill="#5d5144" text-anchor="middle">현재 위치 · 환승센터</text><text x="26" y="52" ${FONT} font-size="12" fill="#5d5144">시청</text><text x="196" y="90" ${FONT} font-size="12" fill="#5d5144">역</text>`;
  } else rows.forEach((r, i) => { const y = 52 + i * 22; s += `<text x="12" y="${y}" ${FONT} font-size="14" fill="#5d5144">${r[0]}</text><text x="120" y="${y}" ${FONT} font-size="14" fill="#5d5144">${r[1]}</text><text x="244" y="${y}" ${FONT} font-size="14" fill="${accent}" text-anchor="end">${r[2]}</text><rect x="8" y="${y + 5}" width="240" height="1.2" fill="#e3dccb"/>`; });
  strips.forEach((t, i) => { const y = 160 + i * 48; s += `<rect x="0" y="${y}" width="256" height="48" fill="#fffaf0"/><rect x="3" y="${y + 3}" width="250" height="42" rx="8" fill="none" stroke="${accent}" stroke-width="3"/><text x="128" y="${y + 31}" ${FONT} font-size="24" fill="#5d5144" text-anchor="middle">${t}</text>`; });
  return s + '</svg>';
};
const sub = (part, u0, v0, u1, v1) => { part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return part; };
const stripA = (mat, x, y, z, w, f, i = 0) => sub(decal(mat, x, y, z, w, w / 5.33, f), 0, 0.625 + i * 0.1875, 1, 0.8125 + i * 0.1875);
const boardD = (mat, x, y, z, w, f) => sub(decal(mat, x, y, z, w, w * 0.625, f), 0, 0, 1, 0.625);

/** A one-storey transit building: hipped roof, front canopy on posts, door, windows, sign, clock, furniture. */
export async function terminal(row, o) {
  const { w: W, d: D, h: H } = row, c = ctx(), m = plain(c);
  const wall = c.tex('Wall', await plasterTexture(o.wall, { seed: o.seed || 91 })), roofM = c.tex('Roof', await roofTexture(o.roof, { rows: 8, seed: 101 }));
  const glass = c.tex('Glass', await glassTexture({ seed: 111 })), conc = c.tex('Conc', await concreteTexture(P.warmGrey, { joint: 1.2 }));
  const sign = o.signSvg ? c.tex('Sign', await drawing(o.signSvg, 512, 120)) : c.tex('Sign', await labelTexture([{ text: o.sign, size: o.signSize || 64, color: hex(o.accent, 0.8) }, ...(o.sign2 ? [{ text: o.sign2, size: 30, color: '#8b7d70' }] : [])], { width: 640, height: 150, border: hex(o.accent), out: [512, 120], paper: '#fffaf0' }));
  const board = c.tex('Board', await drawing(ttBoard(o.boardTitle || '시간표', o.rows || [], hex(o.accent, 0.9), o.strips || [], o.map), 256, 256));
  const trim = c.col('Trim', P.ivory), skirt = c.col('Skirt', P.warmGrey, 0.95), accentC = c.col('Accent', o.accent), canopyC = c.col('Canopy', o.canopy), roofEdge = c.col('Edge', o.roof, 0.8);
  const pipe = c.col('Pipe', P.steel, 0.9), vendC = c.col('Vend', P.sky, 0.95), vendD = c.col('VendD', P.navy, 0.9), clockF = c.col('ClockF', P.ivory), hand = c.col('Hand', [70, 70, 76]), acC = c.col('AC', P.white, 0.97), stripe = c.col('Stripe', o.accent, 1.0);
  const sill = c.col('Sill', P.sand, 1.0), ledT = c.col('LedT', [255, 170, 80]), ledG = c.col('LedG', [150, 230, 160]);
  const wh = o.wh, roofH = H - wh, zf = D / 2 - 1.6, zb = -D / 2 + (o.platform ? 1.9 : 0.3), bw = W - 0.6, hx = bw / 2, cz = (zf + zb) / 2, bd = zf - zb;
  // ground slab, wall skirt, body
  box(conc, 0, 0.05, 0, W, 0.1, D, { uv: 1.2 });
  box(skirt, 0, 0.3, cz, bw + 0.06, 0.4, bd + 0.06); box(wall, 0, 0.1 + (wh - 0.1) / 2 + 0.2 - 0.2 + 0.2, cz, bw, wh - 0.5, bd, { uv: 1.2, res: 0.8 });
  // corner pilasters + accent band
  for (const sx of [-1, 1]) for (const [z, f] of [[zf, 1], [zb, -1]]) box(trim, sx * hx, 0.5 + (wh - 0.5) / 2, z, 0.16, wh - 0.5, 0.16);
  box(stripe, 0, wh - 0.28, zf + 0.025, bw, 0.14, 0.03); box(stripe, 0, wh - 0.28, zb - 0.025, bw, 0.14, 0.03); for (const sx of [-1, 1]) box(stripe, sx * (hx + 0.025), wh - 0.28, cz, 0.03, 0.14, bd);
  // hipped roof, eave gutters, ridge vent
  const rz = (zf + zb) / 2, rd = zf + 0.6 - zb, run = rd / 2;
  frustum(roofM, 0, wh, rz, W, rd, W - rd + 0.2, 0.12, roofH, 1.2);
  box(roofEdge, 0, wh + 0.03, zf + 0.3 - 0.03, W, 0.07, 0.06); box(roofEdge, 0, wh + 0.03, zb - 0.27, W, 0.07, 0.06); for (const sx of [-1, 1]) box(roofEdge, sx * (W / 2 - 0.03), wh + 0.03, rz, 0.06, 0.07, rd);
  box(wall, 0, wh - 0.05, cz, bw - 0.02, 0.1, bd - 0.02);
  for (const sx of [-1, 1]) { const x = sx * (W / 2 - 0.06); cylinder(pipe, x, wh / 2 + 0.05, zb + 0.22, 0.035, wh - 0.1, { seg: 6, res: 1 }); cylinder(pipe, sx * (hx + 0.06), (wh - 0.3) / 2 + 0.1, zf - 0.03, 0.035, wh - 0.4, { seg: 6, res: 1 }); }
  cylinder(roofEdge, o.ventX ?? 1.6, wh + roofH * 0.4, rz - 0.3, 0.12, 0.5, { seg: 8, res: 1 }); cylinder(m.dark, o.ventX ?? 1.6, wh + roofH * 0.4 + 0.27, rz - 0.3, 0.17, 0.05, { seg: 8, res: 1 });
  cylinder(roofEdge, -(o.ventX ?? 1.6), wh + roofH * 0.6, rz - 0.2, 0.09, 0.4, { seg: 8, res: 1 });
  // canopy on posts
  const ct = o.canopyY, cd = D / 2 - 0.05 - (zf - 0.05);
  box(canopyC, 0, ct - 0.07, (zf - 0.05 + D / 2 - 0.05) / 2, W - 0.2, 0.14, cd, { uv: 1.2 });
  box(accentC, 0, ct - 0.2 + 0.2 - 0.14 / 2 - 0.1, D / 2 - 0.07, W - 0.2, 0.32, 0.04);
  box(canopyC, 0, ct + 0.02, (zf - 0.05 + D / 2 - 0.05) / 2, W - 0.1, 0.04, cd + 0.06);
  decal(sign, 0, ct - 0.25, D / 2 - 0.045, 3.0, 0.5, '+z');
  const px = o.posts || [-4.0, -1.6, 1.6, 4.0].map((v) => v * W / 9.6); for (const x of px) { cylinder(trim, x, ct / 2 + 0.05, D / 2 - 0.2, 0.07, ct - 0.1, { seg: 8, res: 1 }); box(skirt, x, 0.14, D / 2 - 0.2, 0.2, 0.08, 0.2); }
  for (const x of [-1, 1]) { lamp(m, x * 1.7, ct - 0.18 - 0.2, zf + 0.12); }
  // door: surround, two glass leaves, push bars, kick plates, step, sign above
  box(accentC, 0, 1.1, zf + 0.025, 2.1, 2.1, 0.05); box(m.dark, 0, 1.1, zf + 0.05, 1.9, 2.0, 0.02);
  for (const sx of [-1, 1]) { decal(glass, sx * 0.47, 1.17, zf + 0.065, 0.86, 1.8, '+z'); box(m.metal, sx * 0.09, 1.05, zf + 0.085, 0.03, 0.03, 0.5 * 0 + 0.03); box(m.metal, sx * 0.12, 1.05, zf + 0.085, 0.04, 0.8, 0.03); box(trim, sx * 0.47, 0.3, zf + 0.07, 0.86, 0.22, 0.02); }
  box(m.dark, 0, 1.1, zf + 0.075, 0.03, 2.0, 0.02);
  box(conc, 0, 0.115, zf + 0.35, 2.3, 0.03, 0.7, { uv: 1.2 });
  // windows (front, sides, back)
  const wf = { frame: trim, glass, sill };
  for (const x of o.frontWin || [-1.9, 1.9]) windowAt(m, '+z', x, 1.35, zf + 0.0, 1.3, 1.1, { ...wf, flower: x < 0 ? [c.col('FB', P.mint, 0.9), m.bloom] : [c.col('FB2', P.butter, 0.9), m.bloom] });
  const nz = Math.max(2, Math.floor(bd / 1.9));
  for (let i = 0; i < nz; i++) { const z = zb + 0.8 + i * ((bd - 1.6) / (nz - 1)); for (const sx of [-1, 1]) windowAt(m, sx > 0 ? '+x' : '-x', z, 1.4, sx * hx, 1.0, 1.0, wf); }
  for (const x of [-3.2, -1.6, 1.6, 3.2]) windowAt(m, '-z', x, 1.5, zb, 1.0, 1.0, { ...wf });
  box(accentC, 0.0, 1.05, zb - 0.03, 1.0, 2.0, 0.05); box(m.dark, 0, 1.05, zb - 0.05, 0.9, 1.9, 0.02); box(m.metal, 0.35, 1.05, zb - 0.08, 0.04, 0.2, 0.04);
  // front wall features: notice board, vending machine, clock
  box(trim, o.boardX ?? -3.6, 1.55, zf + 0.04, (o.bigBoard ? 1.3 : 1.1), (o.bigBoard ? 0.9 : 0.78), 0.06); boardD(board, o.boardX ?? -3.6, 1.55, zf + 0.075, o.bigBoard ? 1.2 : 1.0, '+z');
  const vx = o.vendX ?? 3.6; box(vendC, vx, 0.95, zf + 0.4, 0.8, 1.8, 0.7); box(vendD, vx, 1.2, zf + 0.755, 0.6, 0.9, 0.02); box(m.glow, vx, 0.62, zf + 0.76, 0.5, 0.2, 0.02); box(m.red, vx + 0.22, 1.25, zf + 0.77, 0.12, 0.12, 0.02); box(m.dark, vx - 0.1, 0.22, zf + 0.76, 0.4, 0.08, 0.02);
  const cz0 = o.gable ? zf + 0.3 : zf;
  if (o.clock) { cylinder(clockF, 0, o.clock, cz0 + 0.06, 0.26, 0.05, { axis: 'z', seg: 16, res: 1 }); cylinder(accentC, 0, o.clock, cz0 + 0.04, 0.3, 0.03, { axis: 'z', seg: 16, res: 1 }); box(hand, 0, o.clock + 0.07, cz0 + 0.09, 0.02, 0.15, 0.01); box(hand, 0.06, o.clock, cz0 + 0.09, 0.12, 0.02, 0.01); }
  // street furniture
  bench(m, -3.0, D / 2 - 0.6, 1.5); bench(m, 3.0 * 0 + 0.0 + 2.9, D / 2 - 0.6, 1.5);
  planter(m, -(W / 2 - 0.5), D / 2 - 0.5, 0.9); planter(m, W / 2 - 0.5, D / 2 - 0.5, 0.9); bin(m, -1.5, D / 2 - 0.4); bin(m, 1.5, D / 2 - 0.4);
  bike(m, W / 2 - 0.35, cz - 0.5); bike(m, W / 2 - 0.35, cz + 0.25);
  // ac units on side wall brackets (outdoor unit), cable duct
  for (const z of [zb + 1.0, zb + 2.6]) { box(acC, -hx - 0.14, 0.75, z, 0.22, 0.5, 0.6); cylinder(m.dark, -hx - 0.255, 0.75, z, 0.17, 0.02, { axis: 'x', seg: 10, res: 1 }); box(m.metal, -hx - 0.08, 0.45, z, 0.12, 0.04, 0.5); }
  // bus stop pole sign
  (o.stopSign || []).forEach((ss, i) => { const [x, colr] = ss, cc = colr ? c.col('Rt' + i, colr) : accentC;
    cylinder(m.metal, x, 1.1, D / 2 - 0.3, 0.035, 2.2, { seg: 6, res: 1 }); cylinder(cc, x, 2.0, D / 2 - 0.3 + 0.04, 0.3, 0.04, { axis: 'z', seg: 14, res: 1 }); cylinder(clockF, x, 2.0, D / 2 - 0.27, 0.24, 0.03, { axis: 'z', seg: 14, res: 1 }); box(cc, x, 2.0, D / 2 - 0.24, 0.07, 0.24, 0.02);
    box(sill, x, 1.62, D / 2 - 0.3, 0.8, 0.22, 0.03); stripA(board, x, 1.62, D / 2 - 0.28, 0.76, '+z', i % 2); });
  for (const x of [-W / 2 + 0.2, -W / 2 + 0.2 + 0.0, W / 2 - 0.2]) cylinder(m.red, x, 0.3, D / 2 - 0.15, 0.06, 0.6, { seg: 6, res: 1 });

  // ---- distinctive features
  if (o.gable) { prism(roofM, wall, 0, wh, zf + 0.3 - 1.4, 3.8, 2.8, 0.74, { ridge: 'z', slab: 0.07, uv: 1.2 }); box(roofEdge, 0, wh + 0.02, zf + 0.28, 3.8, 0.05, 0.05); }
  if (o.turret) {
    const tz = zf - 0.5, tw = 1.2, ty = wh + 0.02, th = 3.85 - ty;
    box(wall, 0, ty + th / 2, tz, tw, th, tw, { uv: 1.0 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(trim, sx * tw / 2, ty + th / 2, tz + sz * tw / 2, 0.1, th, 0.1);
    box(accentC, 0, 3.85 - 0.04, tz, tw + 0.12, 0.08, tw + 0.12); frustum(roofM, 0, 3.85, tz, tw + 0.24, tw + 0.24, 0.1, 0.1, H - 3.85, 1.2);
    for (const f of [1, -1]) { const zz = tz + f * (tw / 2 + 0.01); cylinder(accentC, 0, 3.52, zz, 0.32, 0.03, { axis: 'z', seg: 20, res: 1 }); cylinder(clockF, 0, 3.52, zz + f * 0.02, 0.28, 0.03, { axis: 'z', seg: 20, res: 1 });
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; box(hand, Math.sin(a) * 0.23, 3.52 + Math.cos(a) * 0.23, zz + f * 0.045, k % 3 ? 0.025 : 0.05, k % 3 ? 0.025 : 0.05, 0.01); }
      box(hand, 0, 3.52 + 0.11, zz + f * 0.05, 0.03, 0.22, 0.01); box(hand, 0.1, 3.52, zz + f * 0.05, 0.2, 0.03, 0.01); }
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) box(m.dark, sx * (tw / 2 + 0.01), 3.3 + k * 0.1, tz, 0.02, 0.05, 0.6);
  }
  if (o.depBoard) { const by = ct - 0.55; for (const sx of [-0.7, 0.7]) box(m.metal, sx, ct - 0.2, zf + 0.9, 0.03, 0.3, 0.03); box(m.dark, 0, by, zf + 0.9, 2.0, 0.5, 0.1); box(trim, 0, by, zf + 0.9, 2.06, 0.54, 0.08);
    for (let k = 0; k < 3; k++) { box(ledT, -0.45, by + 0.14 - k * 0.14, zf + 0.96, 0.7, 0.05, 0.01); box(ledG, 0.2, by + 0.14 - k * 0.14, zf + 0.96, 0.5, 0.05, 0.01); box(m.white, 0.7, by + 0.14 - k * 0.14, zf + 0.96, 0.2, 0.05, 0.01); } }
  if (o.glassBay) {
    const bz = zf + 0.8, gx = 1.7, gy = 1.22, gh = 2.2; const fr = c.col('BayF', o.accent, 0.9);
    box(fr, 0, 2.45, zf + 0.4, gx * 2 + 0.1, 0.1, 0.86); box(trim, 0, 2.52, zf + 0.4, gx * 2 + 0.2, 0.04, 0.96);
    for (const x of [-gx, -0.0, gx]) box(fr, x, 1.27, bz, 0.07, 2.35, 0.07); for (const x of [-gx]) for (const z of [zf + 0.4]) box(fr, x, 1.27, z, 0.06, 2.35, 0.06); box(fr, gx, 1.27, zf + 0.4, 0.06, 2.35, 0.06);
    for (const sx of [-1, 1]) { decal(glass, sx * gx / 2 - sx * 0.02, gy, bz + 0.01, gx - 0.12, gh, '+z'); for (const f of ['+x', '-x']) decal(glass, sx * gx + (f === '+x' ? 0.01 : -0.01), gy, zf + 0.4, 0.7, gh, f); }
    box(fr, 0, 2.3, bz, gx * 2, 0.06, 0.06); box(fr, 0, 0.18, bz, gx * 2, 0.16, 0.05); box(m.metal, 0.0, 1.1, bz + 0.05, 0.03, 0.9, 0.04);
    box(c.col('Led2', [60, 62, 66]), 0, 2.15, bz + 0.05, 1.3, 0.1, 0.03); box(ledG, 0, 2.15, bz + 0.07, 0.5, 0.04, 0.01);
  }
  if (o.platform) {
    const py = 0.3, e = -D / 2 + 0.95, pz0 = e, pz1 = zb, pd = pz1 - pz0, pw = W; const bed = c.col('Bed', P.warmGrey, 0.7), rail = c.col('Rail', P.steel, 0.8), yel = c.col('Yel', P.butter, 1.0), buf = c.col('Buf', [226, 130, 124]);
    box(conc, 0, 0.2, (pz0 + pz1) / 2, pw, 0.2, pd, { uv: 1.2 }); box(yel, 0, 0.301, pz0 + 0.18, pw - 0.2, 0.005, 0.28); box(trim, 0, 0.25, pz0 - 0.01, pw, 0.1, 0.03);
    box(bed, 0, 0.125, -D / 2 + 0.45, pw, 0.05, 0.9);
    for (const z of [-D / 2 + 0.2, -D / 2 + 0.7]) box(rail, 0, 0.18, z, pw, 0.06, 0.06);
    for (let i = 0; i < 18; i++) box(m.woodD, -pw / 2 + 0.3 + i * (pw - 0.6) / 17, 0.16, -D / 2 + 0.45, 0.14, 0.04, 0.8);
    for (const sx of [-1, 1]) { box(buf, sx * (pw / 2 - 0.12), 0.3, -D / 2 + 0.45, 0.14, 0.26, 0.8); }
    const cy = 2.55, cz1 = pz0 + 0.1, cz2 = zb - 0.3; box(canopyC, 0, cy, (cz1 + cz2) / 2, W - 0.3, 0.1, cz2 - cz1 + 0.0); box(accentC, 0, cy - 0.1, cz1, W - 0.3, 0.12, 0.05);
    for (const x of [-W / 2 + 0.5, -1.6, 1.6, W / 2 - 0.5]) { cylinder(trim, x, 1.4, cz1 + 0.08, 0.05, 2.2, { seg: 8, res: 1 }); box(skirt, x, 0.34, cz1 + 0.08, 0.16, 0.08, 0.16); }
    for (const x of [-3.3, 3.3]) { box(m.metal, x, 2.2, cz1 + 0.05, 0.03, 0.3, 0.03); box(accentC, x, 2.12, cz1 + 0.04, 0.5, 0.25, 0.04); box(clockF, x, 2.12, cz1 + 0.07, 0.3, 0.15, 0.01); }
    bench(m, -2.2, pz1 - 0.35, 1.4); bench(m, 2.2, pz1 - 0.35, 1.4);
    cylinder(m.metal, -1.2, 1.0, cz1 + 1.0 - 0.0 - 0.25 + 0.0, 0.03, 2.0, { seg: 6, res: 1 }); for (const f of [1, -1]) { cylinder(accentC, -1.2, 2.0, cz1 + 0.75 + f * 0.0 + f * 0.04, 0.26, 0.04, { axis: 'z', seg: 16, res: 1 }); cylinder(clockF, -1.2, 2.0, cz1 + 0.75 + f * 0.07, 0.21, 0.03, { axis: 'z', seg: 16, res: 1 }); box(hand, -1.2, 2.08, cz1 + 0.75 + f * 0.1, 0.02, 0.12, 0.01); box(hand, -1.14, 2.0, cz1 + 0.75 + f * 0.1, 0.12, 0.02, 0.01); }
    // line colour band on the platform edge canopy
    box(c.col('LineB', P.butter), 0, cy + 0.01, cz1, W - 0.3, 0.04, 0.06);
  }
  if (o.ticket) { const tx = o.ticketX ?? 1.9, ty = 1.3;
    box(trim, tx, ty, zf + 0.03, 1.5, 1.2, 0.06); box(m.dark, tx, ty, zf + 0.065, 1.3, 1.0, 0.02); decal(glass, tx, ty + 0.05, zf + 0.08, 1.2, 0.8, '+z'); box(m.metal, tx, ty - 0.2, zf + 0.09, 0.4, 0.02, 0.02);
    box(m.wood, tx, ty - 0.52, zf + 0.2, 1.6, 0.06, 0.3); box(accentC, tx, 2.0, zf + 0.06, 1.5, 0.28, 0.06); stripA(board, tx, 2.0, zf + 0.095, 1.35, '+z', 0); box(m.glow, tx - 0.5, 1.95 - 0.35, zf + 0.09, 0.0, 0.0, 0.0); }
  if (o.bays) { const yl = c.col('Yl', P.butter, 1.0), wl = c.col('Wl', P.white);
    box(yl, 0, 0.108, D / 2 - 0.1, W - 0.3, 0.012, 0.1);
    for (let i = 0; i <= 4; i++) { const x = -3.6 + i * 1.8; if (i % 1 === 0) box(wl, x, 0.108, D / 2 - 0.55, 0.08, 0.012, 0.9); }
    for (let k = 0; k < 14; k++) { const x = -W / 2 + 0.45 + k * (W - 0.9) / 13; const p = box(yl, x, 0.108, D / 2 - 0.2, 0.1, 0.012, 0.05); }
  }
  return { materials: c.materials, textures: c.textures };
}
