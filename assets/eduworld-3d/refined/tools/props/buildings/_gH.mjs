// Shared helpers for group H building scripts (this file only). Front is +z; the body is inset from a full-footprint pad.
import { box as kbox, cylinder as kcyl, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

export { P };
const rgb = (c, k = 1) => [(c[0] / 255) * k, (c[1] / 255) * k, (c[2] / 255) * k, 1];
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function registry() {
  const materials = [], textures = [], id = {};
  return { id, color(key, c, k) { id[key] = materials.push({ name: key, color: rgb(c, k) }) - 1; },
    async tex(key, t) { textures.push(await t); id[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1; }, out: () => ({ materials, textures }) };
}
export const svgText = (t, x, y, size, fill = '#5d5144', extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${t}</text>`;
/** A sign cell: rounded board with text. */
export const signCell = (t, bg, fg, w, h, size, edge = 'rgba(255,255,255,0.7)') => `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="10" fill="${bg}"/><rect x="8" y="8" width="${w - 16}" height="${h - 16}" rx="7" fill="none" stroke="${edge}" stroke-width="3"/>` + svgText(t, w / 2, h / 2 + size * 0.34, size, fg);
/** An atlas texture of cols x rows cells (cw x ch px each). cells: array of svg-fragment strings drawn in cell coordinates. */
export function atlasSvg(cols, rows, cw, ch, cells) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cw}" height="${rows * ch}">` + cells.map((c, i) => `<g transform="translate(${(i % cols) * cw},${Math.floor(i / cols) * ch})">${c}</g>`).join('') + '</svg>';
}
export const stripes = (w, h, a, b, n = 8) => Array.from({ length: n }, (_, i) => `<rect x="${(i * w) / n}" y="0" width="${w / n + 0.5}" height="${h}" fill="${i % 2 ? b : a}"/>`).join('') + `<rect y="${h - 8}" width="${w}" height="8" fill="rgba(0,0,0,0.12)"/>`;
export const css = (c, k = 1) => `rgb(${c.map((v) => Math.round(Math.min(255, v * k)))})`;

/** Base materials. opts: wall, roof colours, uv scales. Registers PALETTE colours and trim helpers. */
export async function base(R, { wall = P.cream, roof = P.navy, roofRows = 8, seed = 1 } = {}) {
  await R.tex('wall', plasterTexture(wall, { seed: 90 + seed }));
  await R.tex('roof', roofTexture(roof, { rows: roofRows, seed: 100 + seed }));
  await R.tex('glass', glassTexture({ seed: 110 + seed }));
  await R.tex('conc', concreteTexture(P.warmGrey, { seed: 120 + seed }));
  for (const [k, v] of Object.entries(P)) R.color(k, v);
  R.color('trim', [250, 246, 236]); R.color('ink', [70, 72, 78]); R.color('leaf', [146, 190, 138]); R.color('leaf2', [120, 168, 120]); R.color('wood', [190, 150, 112]); R.color('door', P.teal, 0.85);
  R.color('red', [226, 130, 124]); R.color('glow', [255, 240, 190]); R.color('dark', [96, 100, 108]); R.color('roofedge', roof, 0.8);
}

/** The drawing context for one building. W D H from the catalog row; ent = row.entrance. */
export function ctx(R, W, D, H, ent, { inset = 0.35, insetX, front = 0.4 } = {}) {
  const M = R.id, zf = Math.min(ent.z, D / 2 - front), B = { xl: -W / 2 + (insetX ?? inset), xr: W / 2 - (insetX ?? inset), zb: -D / 2 + inset, zf, y0: 0.1 };
  const plane = { 'z+': zf, 'z-': B.zb, 'x+': B.xr, 'x-': B.xl }, dcf = { 'z+': '+z', 'z-': '-z', 'x+': '+x', 'x-': '-x' };
  const pos = (f, u, off) => (f === 'z+' ? [u, zf + off] : f === 'z-' ? [u, B.zb - off] : f === 'x+' ? [B.xr + off, u] : [B.xl - off, u]);
  const G = { M, B, W, D, H, zf, ent, plane };
  /** box on a face: u along it, y centre, off = distance out of the wall plane (its inner face), a along-width, h, t thickness. */
  G.fb = (mat, f, u, y, off, a, h, t, o) => { const [x, z] = pos(f, u, off + t / 2); const s = f === 'z-' || f === 'x-' ? -1 : 1; const [x2, z2] = pos(f, u, 0); void x2; void z2; const zc = f[0] === 'z' ? z : z, xc = x;
    return f[0] === 'z' ? kbox(mat, xc, y, zc, a, h, t, o) : kbox(mat, xc, y, zc, t, h, a, o); };
  G.dc = (mat, f, u, y, off, w, h) => { const [x, z] = pos(f, u, off + 0.004); return decal(mat, x, y, z, w, h, dcf[f]); };
  /** a decal showing cell i of a cols x rows atlas */
  G.cell = (mat, f, u, y, off, w, h, i, cols = 1, rows = 1) => { const p = G.dc(mat, f, u, y, off, w, h), c = i % cols, r = Math.floor(i / cols); p.uvs = [c / cols, (r + 1) / rows, (c + 1) / cols, (r + 1) / rows, (c + 1) / cols, r / rows, c / cols, r / rows]; return p; };
  G.pos = pos;
  /** a decal showing a pixel rect [x,y,w,h] of an AW x AH atlas */
  G.px = (mat, f, u, y, off, w, h, r, AW = 512, AH = 512) => { const p = G.dc(mat, f, u, y, off, w, h); p.uvs = [r[0] / AW, (r[1] + r[3]) / AH, (r[0] + r[2]) / AW, (r[1] + r[3]) / AH, (r[0] + r[2]) / AW, r[1] / AH, r[0] / AW, r[1] / AH]; return p; };
  /** wall boxes: the body from y0 up to yTop (walls), with `res` for baked shade variation */
  G.body = (mat, yTop, res = 0.8, uv = 2) => kbox(mat, (B.xl + B.xr) / 2, (B.y0 + yTop) / 2, (B.zb + B.zf) / 2, B.xr - B.xl, yTop - B.y0, B.zf - B.zb, { uv, res });
  /** window with frame, glass, mullions, sill; opts: shutters colour key, flower, grille */
  G.win = (f, u, y, w, h, o = {}) => {
    G.fb(M[o.frame || 'trim'], f, u, y, 0, w + 0.12, h + 0.12, 0.05);
    G.dc(M.glass, f, u, y, 0.05, w, h);
    G.fb(M[o.frame || 'trim'], f, u, y, 0.05, 0.035, h, 0.02);
    if (!o.single) G.fb(M[o.frame || 'trim'], f, u, y + h * 0.1, 0.05, w, 0.03, 0.02);
    G.fb(M.conc, f, u, y - h / 2 - 0.09, 0, w + 0.22, 0.05, 0.13);
    if (o.shutters) for (const s of [-1, 1]) G.fb(M[o.shutters], f, u + s * (w / 2 + 0.2), y, 0, w * 0.3, h + 0.1, 0.04);
    if (o.flower) { G.fb(M.clay, f, u, y - h / 2 - 0.2, 0.05, w * 0.9, 0.13, 0.13); G.fb(M.leaf, f, u, y - h / 2 - 0.11, 0.07, w * 0.86, 0.07, 0.1); G.fb(M.blush, f, u - w * 0.25, y - h / 2 - 0.08, 0.1, 0.1, 0.06, 0.06); G.fb(M.butter, f, u + w * 0.2, y - h / 2 - 0.08, 0.1, 0.1, 0.06, 0.06); }
    if (o.grille) for (let k = -1; k <= 1; k++) G.fb(M.steel, f, u + k * w * 0.3, y, 0.07, 0.02, h, 0.02);
  };
  /** door: frame, leaf, glass pane, push bar, handle, step. u centre. w x h. */
  G.door = (f, u, w = 1.1, h = 2.1, leaf = 'door', o = {}) => {
    const y0 = B.y0;
    G.fb(M.trim, f, u, y0 + h / 2 + 0.05, 0, w + 0.2, h + 0.1, 0.06);
    G.fb(M[leaf], f, u, y0 + h / 2, 0.06, w, h, 0.05);
    G.dc(M.glass, f, u, y0 + h * 0.62, 0.111, w * 0.62, h * 0.5);
    G.fb(M.steel, f, u, y0 + h * 0.46, 0.115, w * 0.6, 0.035, 0.04); // push bar
    G.fb(M.steel, f, u + w * 0.36, y0 + h * 0.2, 0.11, 0.03, 0.2, 0.03);
    if (!o.noStep) { G.fb(M.conc, f, u, y0 + 0.04, 0.06, w + 0.5, 0.08, 0.4); G.fb(M.sand, f, u, y0 + 0.09, 0.1, w * 0.7, 0.01, 0.3); }
  };
  /** AC outdoor unit on a bracket */
  G.ac = (f, u, y) => { G.fb(M.white, f, u, y, 0.12, 0.7, 0.5, 0.25); G.fb(M.steel, f, u, y, 0.37, 0.5, 0.36, 0.015); G.fb(M.steel, f, u, y - 0.3, 0.02, 0.5, 0.03, 0.2); };
  G.pipe = (f, u, y0, y1, off = 0.06) => { const [x, z] = pos(f, u, off); kcyl(M.steel, x, (y0 + y1) / 2, z, 0.04, y1 - y0, { axis: 'y', seg: 6, caps: false, res: 9 }); };
  G.lamp = (f, u, y) => { G.fb(M.dark, f, u, y, 0, 0.1, 0.06, 0.05); G.fb(M.glow, f, u, y - 0.08, 0.02, 0.1, 0.1, 0.08); };
  G.pot = (x, z, s = 1, flower = 'blush') => { kcyl(M.clay, x, 0.1 + 0.15 * s, z, 0.17 * s, 0.3 * s, { seg: 8, res: 9 }); kcyl(M.leaf, x, 0.1 + 0.42 * s, z, 0.2 * s, 0.26 * s, { seg: 8, res: 9, caps: true }); kbox(M[flower], x + 0.05 * s, 0.1 + 0.58 * s, z, 0.1 * s, 0.07 * s, 0.1 * s); };
  G.shrub = (x, z, r = 0.3) => { kcyl(M.leaf2, x, 0.1 + r * 0.7, z, r, r * 1.4, { seg: 8, res: 9, bevel: r * 0.4 }); };
  G.crate = (x, z, col = 'wood', n = 1, rot = 0) => { for (let i = 0; i < n; i++) { const p = kbox(M[col], x, 0.1 + 0.15 + i * 0.3, z, 0.5, 0.3, 0.36, { uv: 0.5 }); if (rot) transform(p, { rotY: rot + i * 8, about: [x, 0, z] }); } };
  G.aframe = (x, z, mat, r, rot = 0, AW = 512, AH = 512) => { for (const s of [-1, 1]) { const p = kbox(M.wood, x, 0.1 + 0.46, z + s * 0.1, 0.5, 0.9, 0.035, { uv: 0.5 }); transform(p, { rotX: s * 9, about: [x, 0.1, z] }); if (rot) transform(p, { rotY: rot, about: [x, 0, z] }); }
    const d = decal(mat, x, 0.1 + 0.46, z + 0.152, 0.42, 0.74, '+z'); d.uvs = [r[0] / AW, (r[1] + r[3]) / AH, (r[0] + r[2]) / AW, (r[1] + r[3]) / AH, (r[0] + r[2]) / AW, r[1] / AH, r[0] / AW, r[1] / AH]; transform(d, { rotX: -9, about: [x, 0.1, z] }); if (rot) transform(d, { rotY: rot, about: [x, 0, z] }); };
  G.bike = (x, z, rot = 0, col = 'mint') => { const ps = [];
    for (const dx of [-0.3, 0.3]) ps.push(kcyl(M.ink, x + dx, 0.1 + 0.28, z, 0.28, 0.04, { axis: 'z', seg: 10, res: 9 }));
    ps.push(kbox(M[col], x, 0.1 + 0.42, z, 0.6, 0.04, 0.04)); ps.push(kbox(M[col], x + 0.3, 0.1 + 0.55, z, 0.04, 0.3, 0.04)); ps.push(kbox(M.ink, x - 0.08, 0.1 + 0.55, z, 0.2, 0.04, 0.1)); ps.push(kbox(M.ink, x + 0.3, 0.1 + 0.7, z, 0.04, 0.04, 0.4));
    if (rot) for (const p of ps) transform(p, { rotY: rot, about: [x, 0, z] }); };
  G.vend = (f, u, col = 'sky', cellMat = null, ci = 0, cols = 1, rows = 1) => { G.fb(M[col], f, u, 0.1 + 0.9, 0.0, 0.8, 1.8, 0.4); if (cellMat !== null) G.cell(cellMat, f, u, 0.1 + 1.05, 0.4, 0.62, 1.1, ci, cols, rows); G.fb(M.ink, f, u, 0.1 + 0.3, 0.4, 0.6, 0.08, 0.02); G.fb(M.glow, f, u, 0.1 + 1.72, 0.4, 0.6, 0.06, 0.02); };
  G.tank = (x, y, z, r = 0.5, h = 0.9) => { kcyl(M.sky, x, y + 0.4 + h / 2, z, r, h, { seg: 10, res: 9, bevel: 0.04 }); kcyl(M.steel, x, y + 0.42 + h, z, r * 0.9, 0.05, { seg: 10, res: 9 }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kbox(M.steel, x + a * r * 0.7, y + 0.2, z + b * r * 0.7, 0.05, 0.4, 0.05); for (const yy of [0.25, 0.65]) kcyl(M.steel, x, y + 0.4 + yy * h, z, r + 0.012, 0.03, { seg: 10, res: 9, caps: false }); };
  G.bench = (x, z, rot = 0) => { const ps = [kbox(M.wood, x, 0.1 + 0.42, z, 1.2, 0.05, 0.4), kbox(M.wood, x, 0.1 + 0.7, z - 0.18, 1.2, 0.3, 0.04), kbox(M.ink, x - 0.5, 0.1 + 0.2, z, 0.05, 0.4, 0.4), kbox(M.ink, x + 0.5, 0.1 + 0.2, z, 0.05, 0.4, 0.4)]; if (rot) for (const p of ps) transform(p, { rotY: rot, about: [x, 0, z] }); };
  /** A striped awning over a face: u centre, y of its wall edge, width, projection, atlas cell for the valance. */
  G.awning = (f, u, y, w, proj, col, cellMat, ci, cols, rows, drop = 0.35) => {
    const [x, z] = pos(f, u, proj / 2 + 0.02), sgn = f === 'z+' || f === 'x+' ? 1 : -1;
    const top = f[0] === 'z' ? kbox(M[col], x, y - drop * 0.4, z, w, 0.05, proj) : kbox(M[col], x, y - drop * 0.4, z, proj, 0.05, w);
    if (f[0] === 'z') transform(top, { rotX: sgn * 14, about: [x, y - drop * 0.4, z] }); else transform(top, { rotZ: -sgn * 14, about: [x, y - drop * 0.4, z] });
    G.fb(M[col], f, u, y - drop - 0.02, proj - 0.02, w, drop * 0.75, 0.03);
    if (cellMat !== null) { if (Array.isArray(ci)) G.px(cellMat, f, u, y - drop - 0.02, proj + 0.012, w, drop * 0.75, ci); else G.cell(cellMat, f, u, y - drop - 0.02, proj + 0.012, w, drop * 0.75, ci, cols, rows); }
    for (const s of [-1, 1]) G.fb(M.steel, f, u + s * (w / 2 - 0.03), y - drop * 0.4 - 0.2, 0.02, 0.03, 0.5, 0.03);
  };
  return G;
}

/** A hipped roof (four tilted faces) over a w x d footprint centred at (cx, cz), eaves at y0, rising h; with a fascia. */
export function hip(mat, fascia, cx, y0, cz, w, d, h, { uv = 1.6, rl } = {}) {
  rl = rl ?? Math.max(0.5, Math.abs(w - d)); const hw = w / 2, hd = d / 2, a = rl / 2;
  const E = [[-hw, y0, hd], [hw, y0, hd], [hw, y0, -hd], [-hw, y0, -hd]].map(([x, y, z]) => [x + cx, y, z + cz]), T = [[-a, y0 + h, 0], [a, y0 + h, 0]].map(([x, y, z]) => [x + cx, y, z + cz]);
  const faces = [[E[0], E[1], T[1], T[0]], [E[2], E[3], T[0], T[1]], [E[1], E[2], T[1]], [E[3], E[0], T[0]]];
  const centre = [cx, y0 - 0.5, cz];
  for (const fp of faces) {
    const n0 = [(fp[1][1] - fp[0][1]) * (fp[2][2] - fp[0][2]) - (fp[1][2] - fp[0][2]) * (fp[2][1] - fp[0][1]), (fp[1][2] - fp[0][2]) * (fp[2][0] - fp[0][0]) - (fp[1][0] - fp[0][0]) * (fp[2][2] - fp[0][2]), (fp[1][0] - fp[0][0]) * (fp[2][1] - fp[0][1]) - (fp[1][1] - fp[0][1]) * (fp[2][0] - fp[0][0])];
    const l = Math.hypot(...n0) || 1; let n = n0.map((v) => v / l); const mid = fp[0].map((v, k) => (v + fp[2][k]) / 2); if (n.reduce((s, v, k) => s + v * (mid[k] - centre[k]), 0) < 0) { n = n.map((v) => -v); fp.reverse(); }
    const t = (() => { const e = fp[1].map((v, k) => v - fp[0][k]); const el = Math.hypot(...e) || 1; return e.map((v) => v / el); })(), s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
    const pos = fp.flat(), idx = fp.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    // winding: counter-clockwise seen from outside
    const ax = [pos[3] - pos[0], pos[4] - pos[1], pos[5] - pos[2]], bx = [pos[6] - pos[0], pos[7] - pos[1], pos[8] - pos[2]];
    const cr = [ax[1] * bx[2] - ax[2] * bx[1], ax[2] * bx[0] - ax[0] * bx[2], ax[0] * bx[1] - ax[1] * bx[0]]; const fl = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0;
    const part = { material: mat, positions: pos, normals: fp.flatMap(() => n), uvs: fp.flatMap((p) => [(p[0] * t[0] + p[1] * t[1] + p[2] * t[2]) / uv, (p[0] * s[0] + p[1] * s[1] + p[2] * s[2]) / uv]), indices: fl ? idx.map((i, k) => (k % 3 === 1 ? idx[k + 1] : k % 3 === 2 ? idx[k - 1] : i)) : idx };
    const mn = [0, 1, 2].map((k) => Math.min(...fp.map((p) => p[k]))), mx = [0, 1, 2].map((k) => Math.max(...fp.map((p) => p[k]))); part.box = { min: mn, max: mx };
    allParts().push(part);
  }
  // fascia ring
  const th = 0.1;
  kbox(fascia, cx, y0 - th / 2 + 0.02, cz + hd - 0.02, w, th, 0.06); kbox(fascia, cx, y0 - th / 2 + 0.02, cz - hd + 0.02, w, th, 0.06);
  kbox(fascia, cx + hw - 0.02, y0 - th / 2 + 0.02, cz, 0.06, th, d); kbox(fascia, cx - hw + 0.02, y0 - th / 2 + 0.02, cz, 0.06, th, d);
}

/** A barrel vault along x over w x d, eaves at y0, crown h higher; ends closed with `wallMat`. */
export function barrel(roofMat, wallMat, cx, y0, cz, w, d, h, { n = 10, uv = 1.6 } = {}) {
  const Pp = [], N = [], U = [], I = [], a = d / 2;
  for (let i = 0; i <= n; i++) { const th = -Math.PI / 2 + (Math.PI * i) / n, zz = a * Math.sin(th), yy = y0 + h * Math.cos(th), nz = Math.sin(th) / a, ny = Math.cos(th) / h, l = Math.hypot(nz, ny);
    for (const sx of [-1, 1]) { Pp.push(cx + sx * w / 2, yy, cz + zz); N.push(0, ny / l, nz / l); U.push((sx * w / 2 + w / 2) / uv, (i / n) * Math.PI * (a + h) / 2 / uv); } }
  for (let i = 0; i < n; i++) { const k = i * 2; I.push(k, k + 3, k + 1, k, k + 2, k + 3); }
  const part = { material: roofMat, positions: Pp, normals: N, uvs: U, indices: I, box: { min: [cx - w / 2, y0, cz - a], max: [cx + w / 2, y0 + h, cz + a] } }; allParts().push(part);
  for (const sx of [-1, 1]) { const P2 = [], N2 = [], U2 = [], I2 = []; P2.push(cx + sx * w / 2, y0, cz); N2.push(sx, 0, 0); U2.push(0.5, 0);
    for (let i = 0; i <= n; i++) { const th = -Math.PI / 2 + (Math.PI * i) / n; P2.push(cx + sx * w / 2, y0 + h * Math.cos(th) * 0.999, cz + a * Math.sin(th)); N2.push(sx, 0, 0); U2.push((a + a * Math.sin(th)) / 2, h * Math.cos(th) / 2); }
    for (let i = 0; i < n; i++) I2.push(...(sx > 0 ? [0, i + 2, i + 1] : [0, i + 1, i + 2]));
    allParts().push({ material: wallMat, positions: P2, normals: N2, uvs: U2, indices: I2, box: { min: [cx + sx * w / 2 - 0.001, y0, cz - a], max: [cx + sx * w / 2 + 0.001, y0 + h, cz + a] } }); }
}
export { kbox as box, kcyl as cylinder, decal, transform };
/** Triangular gable walls at x = +-xr under a ridge-x roof (spanning z +-D/2 at the eaves). */
export function gables(mat, xr, eaveY, D, h, uv = 2) {
  for (const end of [-1, 1]) { const e = end * xr, run = D / 2, tri = [[e, eaveY - 0.05, -run], [e, eaveY - 0.05, run], [e, eaveY + h * 0.97, 0]], Pp = tri.flat();
    allParts().push({ material: mat, positions: Pp, normals: [end, 0, 0, end, 0, 0, end, 0, 0], uvs: tri.flatMap((t) => [t[2] / uv, t[1] / uv]), indices: end > 0 ? [0, 2, 1] : [0, 1, 2],
      box: { min: [e - 0.001, eaveY - 0.05, -run], max: [e + 0.001, eaveY + h, run] } }); }
}
