// Helpers for the residential / landmark building scripts of this agent (shophouses, walk-ups, gallery, slab, fire station, station).
import { box as kbox, decal as kdecal, cylinder, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';
export { P, transform, cylinder };

export const rgb = (c, k = 1) => [(c[0] / 255) * k, (c[1] / 255) * k, (c[2] / 255) * k, 1];
export const css = (c, k = 1) => `rgb(${c.map((v) => Math.min(255, Math.round(v * k))).join(',')})`;
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function registry() {
  const materials = [], textures = [], id = {};
  return { id, color(key, c, k) { id[key] = materials.push({ name: key, color: rgb(c, k) }) - 1; },
    async tex(key, t) { textures.push(await t); id[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1; },
    out: () => ({ materials, textures }) };
}
/** Common flat colours (soft pastel / natural). */
export function common(R) {
  R.color('white', P.white); R.color('ivory', P.ivory); R.color('cream', P.cream); R.color('frame', [250, 248, 240]);
  R.color('dark', P.charcoal); R.color('ink', [64, 66, 72]); R.color('steel', P.steel); R.color('grey', [200, 200, 198]); R.color('rubber', [82, 80, 78]);
  R.color('mint', P.mint); R.color('sky', P.sky); R.color('butter', P.butter); R.color('peach', P.peach); R.color('blush', P.blush); R.color('lilac', P.lilac);
  R.color('sage', P.sage); R.color('teal', P.teal); R.color('navy', P.navy); R.color('clay', P.clay); R.color('brass', P.brass); R.color('sand', P.sand);
  R.color('leaf', [150, 190, 130]); R.color('leaf2', [120, 168, 118]); R.color('pink', [240, 160, 176]); R.color('yellow', [246, 214, 110]); R.color('red', [214, 110, 104]);
  R.color('soil', [140, 104, 84]); R.color('wood', [214, 184, 144]); R.color('walnut', [160, 118, 88]); R.color('tankgrn', [150, 196, 170]); R.color('blue', [130, 170, 214]);
}
// ---- cheap upright cylinder
export function cyl(mat, cx, cy, cz, r, h, seg = 8, uv = 0.3) {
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
export const box = (mat, cx, cy, cz, w, h, d, o = {}) => kbox(mat, cx, cy, cz, w, h, d, o);
// ---- atlas: one drawn texture holding many signs / goods; items {k,x,y,w,h,svg}
export function atlas(size, items) {
  const body = items.map((it) => `<g transform="translate(${it.x},${it.y})"><svg width="${it.w}" height="${it.h}" viewBox="0 0 ${it.w} ${it.h}">${it.svg}</svg></g>`).join('');
  const rects = {}; for (const it of items) rects[it.k] = { u0: it.x / size, v0: it.y / size, u1: (it.x + it.w) / size, v1: (it.y + it.h) / size };
  return { tex: drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" fill="#f4ecd8"/>${body}</svg>`, size, size), r: rects };
}
const FONT = 'WenQuanYi Zen Hei';
export const sign = (w, h, text, { bg = '#fffaf0', fg = '#5d5144', size, border, sub, subSize = 12, rx = 8 } = {}) => {
  const fs = size || Math.min(h * 0.62, (w * 0.8) / Math.max(1, text.length));
  const ty = sub ? h * 0.48 : h / 2 + fs * 0.35;
  return `<rect width="${w}" height="${h}" rx="${rx}" fill="${bg}"/>` + (border ? `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="${rx - 3}" fill="none" stroke="${border}" stroke-width="3"/>` : '') +
    `<text x="${w / 2}" y="${ty}" font-family="${FONT}" font-size="${fs}" fill="${fg}" text-anchor="middle">${text}</text>` + (sub ? `<text x="${w / 2}" y="${h - 8}" font-family="${FONT}" font-size="${subSize}" fill="${fg}" text-anchor="middle" opacity="0.8">${sub}</text>` : '');
};
export const txt = (x, y, s, size, fill = '#5d5144', anchor = 'middle') => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
/** A shop window seen through the glass: sky tint, shelves and goods, a reflection streak. */
export function goods(w, h, kind, seed = 3) {
  const r = rng(seed), cols = ['#f2a9b4', '#f0d27a', '#9ccdb9', '#a9c4e4', '#d6b8e6', '#f2c4a0', '#e48f86', '#fffaf0'];
  const c = () => cols[Math.floor(r() * cols.length)];
  let s = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9dde6"/><stop offset="1" stop-color="#e9e1cf"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>`;
  const shelf = (y) => `<rect x="4" y="${y}" width="${w - 8}" height="4" fill="#c9a77c"/><rect x="4" y="${y + 4}" width="${w - 8}" height="2" fill="#a88a64" opacity="0.5"/>`;
  if (kind === 'flowers') {
    s += `<rect y="${h * 0.62}" width="${w}" height="${h * 0.38}" fill="#e6d4b4"/>`;
    for (let i = 0; i < 9; i++) { const x = 14 + i * ((w - 28) / 8), y = h * (0.28 + r() * 0.2), col = c();
      s += `<rect x="${x - 1.5}" y="${y}" width="3" height="${h * 0.7 - y}" fill="#7fae7a"/><circle cx="${x}" cy="${y}" r="${9 + r() * 5}" fill="${col}"/><circle cx="${x - 3}" cy="${y - 3}" r="4" fill="#ffffff" opacity="0.4"/>`; }
    for (let i = 0; i < 5; i++) { const x = 8 + i * ((w - 40) / 4); s += `<rect x="${x}" y="${h * 0.7}" width="30" height="${h * 0.26}" rx="4" fill="${i % 2 ? '#9cc3b0' : '#e7b9a0'}"/>`; }
  } else if (kind === 'market' || kind === 'pharmacy') {
    const rows = [0.3, 0.58, 0.86];
    rows.forEach((fy, ri) => { s += shelf(h * fy); let x = 6; while (x < w - 16) { const bw = 10 + r() * 12, bh = 14 + r() * 14;
      s += `<rect x="${x}" y="${h * fy - bh}" width="${bw}" height="${bh}" rx="2" fill="${kind === 'pharmacy' ? (r() < 0.5 ? '#fffaf0' : c()) : c()}"/><rect x="${x + 2}" y="${h * fy - bh * 0.6}" width="${bw - 4}" height="${bh * 0.25}" fill="#ffffff" opacity="0.6"/>`; x += bw + 3 + r() * 4; } });
    if (kind === 'pharmacy') s += `<rect x="${w / 2 - 9}" y="${h * 0.34}" width="18" height="18" rx="3" fill="#8fc6a8" opacity="0.9"/><rect x="${w / 2 - 2.5}" y="${h * 0.34 + 2}" width="5" height="14" fill="#fff"/><rect x="${w / 2 - 7}" y="${h * 0.34 + 6.5}" width="14" height="5" fill="#fff"/>`;
  } else if (kind === 'books') {
    [0.34, 0.68, 0.98].forEach((fy) => { s += shelf(h * fy - 2); let x = 8; while (x < w - 14) { const bw = 5 + r() * 6, bh = h * (0.16 + r() * 0.1); s += `<rect x="${x}" y="${h * fy - 2 - bh}" width="${bw}" height="${bh}" fill="${c()}"/>`; x += bw + 1; } });
  } else if (kind === 'hair') {
    s += `<rect x="${w * 0.08}" y="${h * 0.16}" width="${w * 0.36}" height="${h * 0.6}" rx="${w * 0.18}" fill="#f4f8fa" stroke="#c9a77c" stroke-width="3"/><rect x="${w * 0.56}" y="${h * 0.16}" width="${w * 0.36}" height="${h * 0.6}" rx="${w * 0.18}" fill="#f4f8fa" stroke="#c9a77c" stroke-width="3"/>`;
    s += `<rect x="${w * 0.2}" y="${h * 0.62}" width="${w * 0.12}" height="${h * 0.34}" rx="3" fill="#e48f86"/><rect x="${w * 0.68}" y="${h * 0.62}" width="${w * 0.12}" height="${h * 0.34}" rx="3" fill="#9ccdb9"/>`;
    s += `<circle cx="${w * 0.5}" cy="${h * 0.5}" r="${h * 0.12}" fill="#f2c4a0"/><rect x="${w * 0.44}" y="${h * 0.62}" width="${w * 0.12}" height="${h * 0.3}" fill="#fff"/>`;
  } else if (kind === 'chicken') {
    s += `<rect y="${h * 0.7}" width="${w}" height="${h * 0.3}" fill="#e8c9a0"/><rect x="${w * 0.1}" y="${h * 0.12}" width="${w * 0.8}" height="${h * 0.3}" rx="4" fill="#fffaf0" opacity="0.9"/>${txt(w / 2, h * 0.34, '후라이드 · 양념', h * 0.2, '#c0605a')}`;
    for (let i = 0; i < 5; i++) s += `<ellipse cx="${w * (0.18 + i * 0.16)}" cy="${h * 0.7}" rx="12" ry="9" fill="#e0a053"/><circle cx="${w * (0.18 + i * 0.16) - 4}" cy="${h * 0.7 - 2}" r="3" fill="#f0c27a"/>`;
  } else if (kind === 'bakery') {
    s += shelf(h * 0.5) + shelf(h * 0.86);
    for (let i = 0; i < 6; i++) s += `<ellipse cx="${14 + i * ((w - 28) / 5)}" cy="${h * 0.44}" rx="11" ry="7" fill="${i % 2 ? '#e0a96a' : '#f0c88a'}"/><ellipse cx="${14 + i * ((w - 28) / 5)}" cy="${h * 0.8}" rx="12" ry="8" fill="${i % 2 ? '#f2a9b4' : '#e8c99a'}"/>`;
  }
  // reflection streak
  s += `<polygon points="${w * 0.55},0 ${w * 0.7},0 ${w * 0.4},${h} ${w * 0.25},${h}" fill="#ffffff" opacity="0.16"/><rect x="0" y="0" width="${w}" height="4" fill="#ffffff" opacity="0.25"/>`;
  return s;
}
/** Striped awning cloth: one repeat = one pair of stripes. */
export const awningTex = (c1, c2) => drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${c1}"/><rect x="32" width="32" height="64" fill="${c2}"/></svg>`, 64, 64);
// ---- a wall face: u along the wall (right as you face it), n out of it
export function face(dir, base) {
  const m = { '+z': (u, n) => [u, base + n], '-z': (u, n) => [-u, base - n], '+x': (u, n) => [base + n, -u], '-x': (u, n) => [base - n, u] }[dir], sw = dir[1] === 'x';
  const f = {
    dir, base,
    box: (mat, u, y, n, wu, h, wn, o) => { const [x, z] = m(u, n); return kbox(mat, x, y, z, sw ? wn : wu, h, sw ? wu : wn, o); },
    decal: (mat, u, y, n, w, h) => { const [x, z] = m(u, n); return kdecal(mat, x, y, z, w, h, dir); },
    at: (mat, r, u, y, n, w, h) => { const p = f.decal(mat, u, y, n, w, h); p.uvs = [r.u0, r.v1, r.u1, r.v1, r.u1, r.v0, r.u0, r.v0]; return p; },
    cyl: (mat, u, y, n, r, h, seg = 8) => { const [x, z] = m(u, n); return cyl(mat, x, y, z, r, h, seg); },
    pos: (u, n) => m(u, n),
  };
  return f;
}
/** A window centred at (u, y): frame bars, mullions, glass, sill; options: shut (shutter material), flower, grille, cheap, lintel. M = {glass, frame, sill}. */
export function win(f, M, u, y, w, h, o = {}) {
  const t = 0.045, sillM = M.sill ?? M.frame;
  if (o.cheap) {
    f.box(M.frame, u, y, 0.02, w + 0.1, h + 0.1, 0.04); f.decal(M.glass, u, y, 0.0415, w, h); f.box(M.frame, u, y, 0.05, 0.03, h, 0.02);
  } else {
    f.decal(M.glass, u, y, 0.006, w, h);
    f.box(M.frame, u, y + h / 2 + t / 2, 0.035, w + 2 * t, t, 0.07); f.box(M.frame, u, y - h / 2 - t / 2, 0.035, w + 2 * t, t, 0.07);
    f.box(M.frame, u - w / 2 - t / 2, y, 0.035, t, h, 0.07); f.box(M.frame, u + w / 2 + t / 2, y, 0.035, t, h, 0.07);
    f.box(M.frame, u, y, 0.03, 0.03, h, 0.05); if (!o.noBar) f.box(M.frame, u, y + h * 0.15, 0.03, w, 0.025, 0.05);
  }
  f.box(sillM, u, y - h / 2 - (o.cheap ? 0.075 : 0.07), 0.07, w + 0.2, 0.05, 0.14);
  if (o.lintel) f.box(sillM, u, y + h / 2 + 0.09, 0.05, w + 0.16, 0.06, 0.1);
  if (o.shut) for (const s of [-1, 1]) { f.box(o.shut, u + s * (w / 2 + 0.17), y, 0.035, 0.24, h + 0.1, 0.04); for (let k = 0; k < 2; k++) f.box(M.frame, u + s * (w / 2 + 0.17), y - h * 0.2 + k * h * 0.4, 0.06, 0.2, 0.012, 0.02); }
  if (o.grille) { for (let k = -2; k <= 2; k++) f.box(M.grille ?? M.frame, u + k * w / 5, y, 0.085, 0.014, h + 0.04, 0.014); f.box(M.grille ?? M.frame, u, y + h * 0.3, 0.085, w + 0.04, 0.014, 0.014); f.box(M.grille ?? M.frame, u, y - h * 0.3, 0.085, w + 0.04, 0.014, 0.014); }
  if (o.flower) flowerBox(f, M, u, y - h / 2 - 0.16, w + 0.12, o.flower);
}
export function flowerBox(f, M, u, y, w, seed = 1) {
  const r = rng(seed * 7 + 3); f.box(M.pot ?? M.sill, u, y, 0.12, w, 0.13, 0.16);
  const n = 4;
  for (let i = 0; i < n; i++) { const x = u - w / 2 + 0.09 + i * ((w - 0.18) / (n - 1)), hh = 0.09 + r() * 0.07;
    f.box(r() < 0.5 ? M.leaf : M.leaf2, x, y + 0.065 + hh / 2, 0.12, 0.13, hh, 0.11);
    if (r() < 0.5) f.box([M.pink, M.yellow, M.white][Math.floor(r() * 3)], x + (r() - 0.5) * 0.05, y + 0.07 + hh + 0.015, 0.12 + (r() - 0.5) * 0.05, 0.045, 0.04, 0.045); }
}
/** Sloped striped awning over the front (+z). x0..x1, bottom edge at y, wall at z0, out by depth, dropping `drop`. */
export function awning(M, x0, x1, y, z0, depth, drop = 0.3) {
  const w = x1 - x0, cx = (x0 + x1) / 2, len = Math.hypot(depth, drop), ang = (Math.atan2(drop, depth) * 180) / Math.PI, zc = z0 + depth / 2, yc = y + drop / 2;
  const p = box(M.stripe, cx, yc, zc, w, 0.035, len, { uv: 0.34 }); transform(p, { rotX: ang, about: [cx, yc, zc] });
  box(M.stripe, cx, y - 0.075, z0 + depth + 0.005, w, 0.15, 0.03, { uv: 0.34 });
  for (const s of [-1, 1]) { const q = box(M.steel, cx + s * (w / 2 - 0.05), yc - 0.03, zc, 0.025, 0.025, len * 0.96); transform(q, { rotX: ang, about: [cx + s * (w / 2 - 0.05), yc - 0.03, zc] }); }
}
/** Rooftop water tank (green, round, on legs), pipe and lid. */
export function tank(M, x, y, z, r = 0.3, h = 0.3) {
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(M.steel, x + sx * r * 0.62, y + 0.06, z + sz * r * 0.62, 0.04, 0.12, 0.04);
  cyl(M.tank, x, y + 0.12 + h / 2, z, r, h, 12, 0.5); cyl(M.steel, x, y + 0.12 + h * 0.35, z, r + 0.008, 0.03, 12); cyl(M.steel, x, y + 0.12 + h * 0.7, z, r + 0.008, 0.03, 12);
  cyl(M.ivory, x, y + 0.12 + h + 0.015, z, r * 0.8, 0.03, 12); cyl(M.steel, x + r * 0.2, y + 0.12 + h + 0.05, z, 0.04, 0.05, 8);
}
/** Outdoor air-con unit on a bracket (face f at u, y). */
export function ac(f, M, u, y, w = 0.62, o = {}) {
  const grille = M.acGrille;
  f.box(M.grey, u, y, 0.15, w, 0.46, 0.22); if (grille) f.at(M.glassAtlas ?? 0, grille, u, y, 0.262, w * 0.8, w * 0.8 * 0.72 > 0.4 ? 0.36 : 0.36);
  for (const s of [-1, 1]) { f.box(M.steel, u + s * w * 0.3, y - 0.27, 0.12, 0.025, 0.03, 0.2); }
  f.box(M.steel, u, y + 0.25, 0.15, w + 0.04, 0.02, 0.22);
}
/** A bicycle standing against a wall along x (parked, facing +x) at x, z; angle small. */
export function bicycle(M, x, z, rot = 0) {
  const parts = [];
  for (const dx of [-0.32, 0.32]) { parts.push(cylinder(M.dark, x + dx, 0.29, z, 0.29, 0.03, { axis: 'z', seg: 12, caps: true, res: 5 })); parts.push(cylinder(M.steel, x + dx, 0.29, z, 0.06, 0.04, { axis: 'z', seg: 8, caps: true, res: 5 })); }
  parts.push(box(M.mint, x, 0.42, z, 0.62, 0.025, 0.025)); const a = box(M.mint, x - 0.1, 0.4, z, 0.5, 0.025, 0.025); transform(a, { rotZ: 55, about: [x - 0.1, 0.4, z] });
  parts.push(a, box(M.dark, x - 0.22, 0.68, z, 0.14, 0.03, 0.07), box(M.dark, x + 0.3, 0.68, z, 0.025, 0.025, 0.3), box(M.mint, x + 0.3, 0.5, z, 0.025, 0.4, 0.025), box(M.mint, x - 0.22, 0.55, z, 0.025, 0.28, 0.025));
  box(M.steel, x + 0.0, 0.18, z + 0.14, 0.01, 0.01, 0.01);
  if (rot) for (const p of parts) transform(p, { rotY: rot, about: [x, 0, z] });
  return parts;
}
export function pot(M, x, z, r = 0.12, h = 0.2, y = 0, plant = 'leaf') {
  cyl(M.clay, x, y + h / 2, z, r, h, 8); cyl(M.soil, x, y + h + 0.002, z, r * 0.9, 0.01, 8);
  box(M[plant], x, y + h + 0.1, z, r * 1.5, 0.2, r * 1.5); box(M.leaf2, x + r * 0.2, y + h + 0.24, z - r * 0.1, r, 0.14, r);
}
/** Draws a down pipe (upright) at (x, z) from y0 to y1, with clips. */
export function pipe(M, x, z, y0, y1, r = 0.028) {
  cyl(M.grey, x, (y0 + y1) / 2, z, r, y1 - y0, 6);
  for (let y = y0 + 0.4; y < y1 - 0.1; y += 0.9) cyl(M.steel, x, y, z, r + 0.01, 0.03, 6);
}
/** A cell of atlas rect `r` as a decal on face f. */
