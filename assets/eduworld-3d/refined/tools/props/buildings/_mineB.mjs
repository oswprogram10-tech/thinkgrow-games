// Two-storey town shop (flat roof, parapet, rooftop penthouse and tank, terracotta canopy on posts). Own file.
import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';
import { windowPic } from './_cct.mjs';

const rgb = (c, k = 1) => [(c[0] / 255) * k, (c[1] / 255) * k, (c[2] / 255) * k, 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const FONT = 'WenQuanYi Zen Hei';
const T = (x, y, size, fill, text, extra = '') => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${text}</text>`;
function cell(mat, cx, cy, cz, w, h, facing, i) {
  const p = decal(mat, cx, cy, cz, w, h, facing), c = i % 4, r = Math.floor(i / 4); p.uvs = [c / 4, (r + 1) / 2, (c + 1) / 4, (r + 1) / 2, (c + 1) / 4, r / 2, c / 4, r / 2]; return p;
}
function hip(mat, cx, y0, cz, w, d, h, uv = 1.2) {
  const hx = w / 2, hz = d / 2, rl = Math.max(0.1, (w - d) / 2), A = [-hx, 0, -hz], B = [hx, 0, -hz], C = [hx, 0, hz], D = [-hx, 0, hz], R1 = [-rl, h, 0], R2 = [rl, h, 0];
  const faces = [[D, C, R2, R1], [B, A, R1, R2], [C, B, R2], [A, D, R1]], Pp = [], N = [], U = [], I = [];
  for (const f of faces) {
    const e1 = f[1].map((v, k) => v - f[0][k]), e2 = f[2].map((v, k) => v - f[0][k]);
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n); n = n.map((v) => v / l);
    const flip = n[1] < 0; if (flip) n = n.map((v) => -v);
    const m = Math.hypot(...e1), t = e1.map((v) => v / m), s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], base = Pp.length / 3;
    for (const v of f) { Pp.push(cx + v[0], y0 + v[1], cz + v[2]); N.push(...n); U.push((v[0] * t[0] + v[1] * t[1] + v[2] * t[2]) / uv, (v[0] * s[0] + v[1] * s[1] + v[2] * s[2]) / uv); }
    const idx = f.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    for (let i = 0; i < idx.length; i += 3) { const tri = idx.slice(i, i + 3).map((k) => base + k); I.push(...(flip ? [tri[0], tri[2], tri[1]] : tri)); }
  }
  const part = { material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: { min: [cx - hx, y0, cz - hz], max: [cx + hx, y0 + h, cz + hz] } }; allParts().push(part);
}

export async function shopB(row, o) {
  const materials = [], textures = [], M = {};
  const color = (k, c) => { M[k] = materials.push({ name: k, color: rgb(c) }) - 1; };
  const tex = async (k, t) => { textures.push(await t); M[k] = materials.push({ name: k, texture: textures.length - 1 }) - 1; };
  await tex('wall', plasterTexture(o.wall, { seed: o.seed || 91 })); await tex('roof', roofTexture(o.roof || P.navy, { rows: 7 })); await tex('glass', glassTexture({ curtain: o.curtain || P.ivory }));
  const sbg = hex(o.signBg), sfg = '#fffaf0', nl = o.name.length, ns = nl > 7 ? 64 : nl > 5 ? 74 : 86;
  await tex('sign', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" rx="10" fill="${sbg}"/><rect x="6" y="6" width="500" height="116" rx="8" fill="none" stroke="${sfg}" stroke-width="4" opacity="0.8"/><g transform="translate(24,14)">${o.icon || ''}</g>${T(o.icon ? 290 : 256, 88, ns, sfg, o.name)}${o.sub ? T(o.icon ? 290 : 256, 118, 20, sfg, o.sub, 'opacity="0.85"') : ''}</svg>`, 512, 128));
  const cells = {
    0: `<rect x="4" y="30" width="120" height="68" rx="14" fill="#fffaf0" stroke="#d98a82" stroke-width="5"/>${T(64, 74, 32, '#c0615b', '영업중')}`,
    1: `<rect width="128" height="128" fill="#5f7a69"/><rect x="4" y="4" width="120" height="120" fill="none" stroke="#d9b98a" stroke-width="5"/>${(o.board || ['오늘의', '추천']).map((t, i, a) => T(64, 44 + i * (64 / a.length) + 14, 26, '#f7f2e4', t)).join('')}`,
    2: windowPic(o.goodsL || ''), 3: windowPic(o.goodsR || o.goodsL || ''),
    4: `<rect x="6" y="30" width="116" height="68" rx="6" fill="#f6f2e6" stroke="#6d8fa6" stroke-width="5"/>${T(64, 76, 34, '#41586b', o.plate || '12-3')}`,
    5: `<rect x="14" y="8" width="100" height="112" fill="#fffaf0" stroke="#d8cdb6" stroke-width="3"/>${T(64, 40, 17, '#6a5b4b', '영업시간')}${T(64, 66, 19, '#6a5b4b', o.hours || '09:00~21:00')}${T(64, 92, 15, '#a07c64', o.note || '일요일 휴무')}`,
    6: o.poster || `<rect x="12" y="6" width="104" height="116" fill="#f4e3c3"/><rect x="20" y="14" width="88" height="56" fill="#a9cbd6"/>${T(64, 96, 18, '#7a6552', '이번 주')}${T(64, 114, 14, '#7a6552', '새 소식')}`,
    7: o.hang || '',
  };
  const atl = Object.entries(cells).map(([i, s]) => `<g transform="translate(${(i % 4) * 128},${Math.floor(i / 4) * 128})"><svg width="128" height="128" viewBox="0 0 128 128">${s}</svg></g>`).join('');
  await tex('atlas', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f4eee0"/>${atl}</svg>`, 512, 256));
  for (const [k, c] of Object.entries({ trim: o.trim || P.ivory, door: o.door || P.teal, metal: P.steel, dark: P.charcoal, base: P.warmGrey, step: [210, 204, 194], wood: P.sand, pot: P.clay, leaf: P.sage, leaf2: [150, 190, 140], canopy: o.canopy || [200, 120, 96], grey: [214, 214, 210], lamp: P.butter, shutter: o.shutter || P.sky, crate: [226, 190, 140], red: P.blush, tank: P.sky, white: P.white, post: [196, 160, 120], roofmem: [150, 156, 160], stall: o.stall || P.mint })) color(k, c);

  const { w: W, d: D, h: H } = row, ex = row.entrance?.x ?? 0, zf = D / 2 - 0.85, zb = -D / 2 + 0.04, xl = -W / 2 + 0.25, xr = W / 2 - 0.3, bw = xr - xl, bx = (xl + xr) / 2, bd = zf - zb, bz = (zf + zb) / 2;
  const wallTop = 4.85;
  box(M.wall, bx, wallTop / 2, bz, bw, wallTop, bd, { uv: 2, res: 0.75 });
  box(M.base, bx, 0.09, bz, bw + 0.05, 0.18, bd + 0.05, { res: 1 });
  box(M.roofmem, bx, wallTop + 0.01, bz, bw - 0.1, 0.03, bd - 0.1);
  // parapet cap ring
  const cy = wallTop + 0.06; box(M.trim, bx, cy, zf - 0.02, bw + 0.1, 0.13, 0.2); box(M.trim, bx, cy, zb + 0.02, bw + 0.1, 0.13, 0.2); box(M.trim, xl + 0.02, cy, bz, 0.2, 0.13, bd); box(M.trim, xr - 0.02, cy, bz, 0.2, 0.13, bd);
  // floor-slab band between the floors
  box(M.trim, bx, 2.98, bz, bw + 0.06, 0.1, bd + 0.06, { res: 1 });
  // canopy: slab, front fascia, posts, lamps
  box(M.canopy, 0, 2.7, (zf + D / 2) / 2, W, 0.1, D / 2 - zf, { uv: 1, res: 1 }); box(M.canopy, 0, 2.62, D / 2 - 0.04, W, 0.14, 0.08);
  for (const sx of [-1, 1]) { box(M.post, sx * (W / 2 - 0.1), 1.33, D / 2 - 0.1, 0.1, 2.66, 0.1); box(M.base, sx * (W / 2 - 0.1), 0.04, D / 2 - 0.1, 0.16, 0.08, 0.16); }
  const fz = zf; // front wall plane
  const FACES = { '+z': { r: [1, 0, 0], n: [0, 0, 1], at: zf }, '-z': { r: [-1, 0, 0], n: [0, 0, -1], at: -zb }, '+x': { r: [0, 0, -1], n: [1, 0, 0], at: xr }, '-x': { r: [0, 0, 1], n: [-1, 0, 0], at: -xl } };
  const F = (f) => {
    const { r, n, at } = FACES[f], pos = (u, y, off) => [r[0] * u + n[0] * (at + off), y, r[2] * u + n[2] * (at + off)], ax = f.endsWith('z');
    return { pos,
      box: (m, u, y, off, wd, ht, t, op) => { const p = pos(u, y, off); return box(m, p[0], p[1], p[2], ax ? wd : t, ht, ax ? t : wd, op); },
      cyl: (m, u, y, off, rad, len, op = {}) => { const p = pos(u, y, off); return cylinder(m, p[0], p[1], p[2], rad, len, op); },
      dec: (m, u, y, off, wd, ht) => { const p = pos(u, y, off); return decal(m, p[0], p[1], p[2], wd, ht, f); },
      cel: (u, y, off, wd, ht, i) => { const p = pos(u, y, off); return cell(M.atlas, p[0], p[1], p[2], wd, ht, f, i); } };
  };
  const fr = F('+z');
  const windowAt = (f, u, y, ww, wt, { pic = null, shutters = false, flowers = false, grille = false, blinds = false } = {}) => {
    const g = F(f), t = 0.06;
    if (pic !== null) g.cel(u, y, 0.012, ww, wt, pic); else g.dec(M.glass, u, y, 0.012, ww, wt);
    g.box(M.trim, u - ww / 2 - t / 2, y, 0.03, t, wt + 0.1, 0.06); g.box(M.trim, u + ww / 2 + t / 2, y, 0.03, t, wt + 0.1, 0.06);
    g.box(M.trim, u, y + wt / 2 + t / 2, 0.03, ww + 2 * t, t, 0.06); g.box(M.trim, u, y - wt / 2 - t / 2, 0.03, ww + 2 * t, t, 0.06);
    g.box(M.trim, u, y, 0.02, 0.035, wt, 0.035); if (pic === null) g.box(M.trim, u, y + wt * 0.08, 0.02, ww, 0.03, 0.035);
    g.box(M.base, u, y - wt / 2 - 0.09, 0.07, ww + 0.2, 0.04, 0.13);
    if (grille) for (let i = 1; i < 6; i++) g.box(M.dark, u - ww / 2 + (ww * i) / 6, y, 0.05, 0.015, wt, 0.015);
    if (blinds) for (let i = 0; i < 4; i++) g.box(M.trim, u, y + wt / 2 - 0.12 - i * 0.07, 0.022, ww - 0.05, 0.02, 0.01);
    if (shutters) for (const s of [-1, 1]) { g.box(M.shutter, u + s * (ww / 2 + 0.2), y, 0.03, 0.26, wt + 0.1, 0.04); for (let i = 0; i < 4; i++) g.box(M.trim, u + s * (ww / 2 + 0.2), y - wt / 2 + 0.1 + i * (wt / 4), 0.055, 0.2, 0.018, 0.012); }
    if (flowers) { g.box(M.wood, u, y - wt / 2 - 0.22, 0.09, ww * 0.8, 0.13, 0.14); g.box(M.leaf2, u, y - wt / 2 - 0.13, 0.09, ww * 0.78, 0.07, 0.12); for (let i = 0; i < 5; i++) g.box(i % 2 ? M.red : M.lamp, u - ww * 0.32 + i * ww * 0.16, y - wt / 2 - 0.09, 0.09, 0.07, 0.06, 0.07); }
  };
  // ---- door
  const dw = 0.92, dh = 2.0;
  fr.box(M.trim, ex - dw / 2 - 0.05, dh / 2 + 0.1, 0.025, 0.1, dh + 0.1, 0.05); fr.box(M.trim, ex + dw / 2 + 0.05, dh / 2 + 0.1, 0.025, 0.1, dh + 0.1, 0.05); fr.box(M.trim, ex, dh + 0.12, 0.025, dw + 0.2, 0.1, 0.05);
  fr.box(M.door, ex, dh / 2 + 0.1, 0.03, dw, dh, 0.05); fr.dec(M.glass, ex, 1.5, 0.0565, 0.62, 0.9); fr.box(M.trim, ex, 1.5, 0.04, 0.035, 0.94, 0.03); fr.box(M.trim, ex, 1.5, 0.04, 0.66, 0.035, 0.03);
  fr.box(M.metal, ex, 0.3, 0.06, dw - 0.1, 0.18, 0.012);
  fr.cyl(M.metal, ex + 0.26, 1.0, 0.1, 0.014, 0.42, { axis: 'x', seg: 8, res: 1 }); fr.box(M.metal, ex + 0.06, 1.0, 0.075, 0.02, 0.02, 0.04); fr.box(M.metal, ex + 0.46, 1.0, 0.075, 0.02, 0.02, 0.04);
  fr.box(M.step, ex, 0.04, 0.2, dw + 0.5, 0.08, 0.36); fr.box(M.dark, ex, 0.09, 0.28, 0.8, 0.012, 0.3);
  fr.cel(ex - 0.2, 1.6, 0.07, 0.3, 0.2, 0); fr.cel(ex + dw / 2 + 0.32, 1.7, 0.012, 0.16, 0.1, 4);
  fr.box(M.metal, ex - dw / 2 - 0.3, 2.28, 0.04, 0.03, 0.03, 0.08); fr.box(M.lamp, ex - dw / 2 - 0.3, 2.2, 0.08, 0.07, 0.1, 0.07);
  // shop windows (left, right of the door)
  const wl = [xl + 0.3, ex - dw / 2 - 0.18], wr = [ex + dw / 2 + 0.18, xr - 0.3], winU = [];
  [wl, wr].forEach(([a, b], si) => { const ww = Math.min(1.55, b - a), u = (a + b) / 2, wt = 1.15, yc = 1.38; windowAt('+z', u, yc, ww, wt, { pic: si === 0 ? 2 : 3 }); fr.box(M.stall, u, 0.38, 0.015, ww + 0.2, 0.36, 0.03); fr.box(M.grey, u, yc + wt / 2 + 0.17, 0.06, ww + 0.16, 0.11, 0.1); winU.push({ u, ww }); });
  if (winU[1]) fr.cel(winU[1].u + winU[1].ww / 2 - 0.2, 1.2, 0.015, 0.22, 0.28, 5); if (winU[0]) fr.cel(winU[0].u - winU[0].ww / 2 + 0.2, 1.2, 0.015, 0.2, 0.26, 6);
  // ---- signboard above the canopy, with frame, brackets and a spot lamp each side
  const sw = Math.min(2.8, bw - 1.4), sh = 0.5, sy = 3.2, sux = ex;
  box(M.trim, sux, sy, zf + 0.04, sw + 0.12, sh + 0.12, 0.08); decal(M.sign, sux, sy, zf + 0.085, sw, sh, '+z');
  for (const s of [-1, 1]) { fr.box(M.metal, sux + s * (sw / 2 - 0.2), sy + sh / 2 + 0.14, 0.12, 0.03, 0.03, 0.2); fr.box(M.lamp, sux + s * (sw / 2 - 0.2), sy + sh / 2 + 0.13, 0.22, 0.09, 0.07, 0.09); }
  // ---- 2nd floor: three windows with blinds, flower boxes, shutters; a little balcony rail on the middle one
  const wy = 4.17, wH = 0.95, wW = 1.2;
  [[ex - 1.95, { flowers: true, shutters: true }], [ex, { blinds: true }], [ex + 1.95, { flowers: true }]].forEach(([u, op]) => windowAt('+z', Math.max(xl + 0.9, Math.min(xr - 0.9, u)), wy, wW, wH, op));
  { const u = ex, ry = wy - wH / 2 - 0.03; fr.box(M.metal, u, ry + 0.3, 0.32, wW + 0.5, 0.03, 0.03); fr.box(M.metal, u, ry, 0.32, wW + 0.5, 0.03, 0.03); for (let i = 0; i <= 8; i++) fr.box(M.metal, u - (wW + 0.5) / 2 + ((wW + 0.5) * i) / 8, ry + 0.15, 0.32, 0.02, 0.3, 0.02); fr.box(M.base, u, ry - 0.04, 0.17, wW + 0.5, 0.06, 0.34); }
  // ---- side walls: windows both floors, AC units, drainpipe, meter
  for (const f of ['+x', '-x']) { const g = F(f), s = f === '+x' ? 1 : -1; windowAt(f, -0.1 * s, 1.5, 1.0, 1.0, { shutters: f === '+x', grille: f === '-x' }); windowAt(f, 0.5 * s, 4.17, 1.0, 0.95, { flowers: f === '-x' }); windowAt(f, -1.35 * s, 4.17, 0.9, 0.95, { blinds: true }); }
  const gR = F('+x'), gL = F('-x');
  gR.box(M.white, 1.1, 3.6, 0.12, 0.62, 0.42, 0.2); gR.cyl(M.dark, 1.1, 3.6, 0.226, 0.15, 0.02, { axis: 'z', seg: 10, res: 5 }); gR.box(M.metal, 1.1, 3.35, 0.1, 0.7, 0.03, 0.03); for (const z of [-0.2, 0.2]) gR.box(M.metal, 1.1 + z, 3.4, 0.07, 0.03, 0.04, 0.12);
  gL.box(M.white, -1.2, 3.55, 0.12, 0.62, 0.42, 0.2); gL.cyl(M.dark, -1.2, 3.55, 0.226, 0.15, 0.02, { axis: 'z', seg: 10, res: 5 }); gL.box(M.metal, -1.2, 3.3, 0.1, 0.7, 0.03, 0.03);
  gL.box(M.red, 1.4, 1.35, 0.04, 0.22, 0.28, 0.08); gL.box(M.grey, 1.1, 1.7, 0.04, 0.3, 0.4, 0.07);
  cylinder(M.metal, xr + 0.03, 2.4, zf + 0.03 - 0.0, 0.026, 4.8, { seg: 8, res: 5 }); for (let i = 0; i < 4; i++) box(M.metal, xr + 0.03, 0.5 + i * 1.2, zf + 0.03, 0.06, 0.03, 0.06);
  // ---- back: door, window, vent, light
  const gB = F('-z');
  gB.box(M.trim, 1.0, 1.1, 0.02, 1.05, 2.1, 0.04); gB.box(M.metal, 1.0, 1.05, 0.04, 0.85, 1.95, 0.03); gB.box(M.metal, 0.72, 1.0, 0.07, 0.03, 0.08, 0.03); gB.box(M.step, 1.0, 0.04, 0.12, 1.2, 0.08, 0.2);
  windowAt('-z', -1.1, 1.5, 0.9, 0.7, { grille: true }); windowAt("-z", -1.1, 4.17, 1.0, 0.95, { blinds: true }); windowAt("-z", 1.0, 4.17, 1.0, 0.95, { flowers: true });
  gB.box(M.grey, -0.1, 2.3, 0.05, 0.3, 0.3, 0.1);
  // ---- roof: penthouse with hip roof, tank, dish, vents
  const px = bx - bw * 0.22, pz = bz - 0.2, phw = 1.7, phd = 1.5, phy = wallTop + 0.02;
  box(M.wall, px, phy + 0.25, pz, phw, 0.5, phd, { uv: 2 }); box(M.trim, px, phy + 0.5, pz, phw + 0.08, 0.06, phd + 0.08);
  hip(M.roof, px, phy + 0.53, pz, phw + 0.3, phd + 0.3, H - (phy + 0.53) - 0.04);

  box(M.door, px + 0.3, phy + 0.22, pz + phd / 2 + 0.02, 0.5, 0.44, 0.04);
  const tx = bx + bw * 0.25, tz = bz - 0.1, ty = wallTop + 0.03;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.metal, tx + sx * 0.3, ty + 0.12, tz + sz * 0.3, 0.04, 0.24, 0.04);
  box(M.metal, tx, ty + 0.25, tz, 0.72, 0.03, 0.72); cylinder(M.tank, tx, ty + 0.55, tz, 0.36, 0.55, { seg: 12, res: 5 }); cylinder(M.white, tx, ty + 0.84, tz, 0.38, 0.05, { seg: 12, res: 5 }); cylinder(M.metal, tx + 0.34, ty + 0.4, tz + 0.1, 0.025, 0.4, { seg: 6, res: 5 });
  cylinder(M.metal, tx - 0.8, ty + 0.15, tz + 0.6, 0.04, 0.3, { seg: 8, res: 5 }); cylinder(M.dark, tx - 0.8, ty + 0.32, tz + 0.6, 0.09, 0.03, { seg: 8, res: 5 });
  const dish = cylinder(M.white, 0, 0, 0, 0.17, 0.03, { axis: 'z', seg: 10, res: 5 }); transform(dish, { rotX: -20, move: [xl + 0.5, wallTop + 0.45, zb + 0.5] }); cylinder(M.metal, xl + 0.5, wallTop + 0.22, zb + 0.5, 0.015, 0.4, { seg: 6, res: 5 });
  const ctx = { M, box, cylinder, decal, cell, transform, F, fr, windowAt, color, W, D, H, ex, zf, zb, xl, xr, bx, bw, winU, canopyY: 2.62 };
  if (o.extra) o.extra(ctx);
  return { materials, textures };
}
