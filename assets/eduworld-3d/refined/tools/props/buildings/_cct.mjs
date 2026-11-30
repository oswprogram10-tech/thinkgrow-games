// Shared helper for the small one-storey neighbourhood buildings (shops, clinics, canteen, laundry house).
// One hipped-roof box with an awning, a roof sign, a door with push bar, windows with goods, a drainpipe, an AC unit,
// plants, crates and signs. Each building script passes its own colours, names, window drawings and extras.
import { box, cylinder, decal, transform, prism, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [(c[0] / 255) * k, (c[1] / 255) * k, (c[2] / 255) * k, 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const FONT = 'WenQuanYi Zen Hei';

/** A hipped roof (four faces, flat shaded) over a w x d eave rectangle; the ridge is h above the eave. */
function hipRoof(mat, cx, eaveY, cz, w, d, h, uv = 1.2) {
  const hx = w / 2, hz = d / 2, A = [-hx, 0, -hz], B = [hx, 0, -hz], C = [hx, 0, hz], D = [-hx, 0, hz];
  const xr = w >= d, rl = Math.abs(w - d) / 2, R1 = xr ? [-rl, h, 0] : [0, h, -rl], R2 = xr ? [rl, h, 0] : [0, h, rl];
  const faces = xr ? [[D, C, R2, R1], [B, A, R1, R2], [C, B, R2], [A, D, R1]] : [[D, C, R2], [B, A, R1], [C, B, R1, R2], [A, D, R2, R1]];
  const Pp = [], N = [], U = [], I = [];
  for (const f of faces) {
    const e1 = f[1].map((v, k) => v - f[0][k]), e2 = f[2].map((v, k) => v - f[0][k]);
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(...n); n = n.map((v) => v / l);
    const flip = n[1] < 0; if (flip) n = n.map((v) => -v);
    const t = (() => { const a = e1, m = Math.hypot(...a); return a.map((v) => v / m); })(), s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
    const base = Pp.length / 3;
    for (const v of f) { Pp.push(cx + v[0], eaveY + v[1], cz + v[2]); N.push(...n); U.push((v[0] * t[0] + v[1] * t[1] + v[2] * t[2]) / uv, (v[0] * s[0] + v[1] * s[1] + v[2] * s[2]) / uv); }
    const idx = f.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    for (let i = 0; i < idx.length; i += 3) { const tri = idx.slice(i, i + 3).map((k) => base + k); I.push(...(flip ? [tri[0], tri[2], tri[1]] : tri)); }
  }
  const part = { material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: { min: [cx - hx, eaveY, cz - hz], max: [cx + hx, eaveY + h, cz + hz] } };
  allParts().push(part); return part;
}

/** A decal showing cell i of a cols x rows atlas. */
function cell(mat, cx, cy, cz, w, h, facing, i, cols = 4, rows = 2) {
  const p = decal(mat, cx, cy, cz, w, h, facing), c = i % cols, r = Math.floor(i / cols), u0 = c / cols, u1 = (c + 1) / cols, v0 = r / rows, v1 = (r + 1) / rows;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return p;
}

const T = (x, y, s, size, fill, text, extra = '') => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}" stroke="${fill}" stroke-width="${size > 40 ? 2.5 : 0.8}" text-anchor="middle" ${extra}>${text}</text>`;
/** A shop window picture in a 128 x 128 cell: pale glass, a reflection, a shelf, then `inner` (goods). */
export const windowPic = (inner, { bg = '#cfe3ea', shelf = '#d9c7a8' } = {}) =>
  `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4f0f4"/><stop offset="1" stop-color="${bg}"/></linearGradient></defs>
   <rect width="128" height="128" fill="url(#g)"/><rect x="0" y="104" width="128" height="24" fill="#e9dcc4"/>${inner}<rect x="0" y="100" width="128" height="6" fill="${shelf}"/>
   <path d="M20 0 L44 0 L8 128 L-16 128Z" fill="#fff" opacity="0.22"/>`;

export async function shop(row, o) {
  const materials = [], textures = [], M = {};
  const color = (k, c, m) => { M[k] = materials.push({ name: k, color: rgb(c, m) }) - 1; };
  const tex = async (k, t) => { textures.push(await t); M[k] = materials.push({ name: k, texture: textures.length - 1 }) - 1; };
  const wallC = o.wall || P.cream, trimC = o.trim || P.ivory, roofC = o.roof || P.clay, doorC = o.door || P.teal;
  await tex('wall', plasterTexture(wallC, { seed: o.seed || 91 }));
  await tex('roof', roofTexture(roofC, { rows: 7 }));
  await tex('glass', glassTexture({ curtain: o.curtain || P.ivory }));
  const [a1, a2] = o.awning || [P.sage, P.ivory];
  const stripes = Array.from({ length: 8 }, (_, i) => `<rect x="${i * 16}" y="0" width="16" height="64" fill="${hex(i % 2 ? a2 : a1)}"/>`).join('');
  await tex('awning', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64">${stripes}</svg>`, 128, 64));
  const sbg = (o.signBg || P.teal).map((v) => v * 0.66), signBg = hex(sbg), signFg = '#fffaf0';
  const nameSize = Math.min(86, Math.floor(((o.icon ? 400 : 470) / o.name.replace(/ /g, '  ').length) * 1.0));
  await tex('sign', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" rx="10" fill="${signBg}"/><rect x="6" y="6" width="500" height="116" rx="8" fill="none" stroke="${signFg}" stroke-width="4" opacity="0.8"/>
    <g transform="translate(24,14) scale(1)">${o.icon || ''}</g>${T(o.icon ? 300 : 256, 88, 0, nameSize, signFg, o.name)}${o.sub ? T(o.icon ? 300 : 256, 119, 0, 22, signFg, o.sub, 'opacity="0.95"') : ''}</svg>`, 512, 128));
  // atlas 4 x 2 cells of 128 px: 0 open, 1 board, 2 goods left, 3 goods right, 4 number plate, 5 notice, 6 poster, 7 hanging sign
  const cells = {
    0: `<rect x="4" y="30" width="120" height="68" rx="14" fill="#fffaf0" stroke="#d98a82" stroke-width="5"/>${T(64, 74, 0, 32, '#c0615b', '영업중')}`,
    1: `<rect width="128" height="128" fill="#5f7a69"/><rect x="4" y="4" width="120" height="120" fill="none" stroke="#d9b98a" stroke-width="5"/>${(o.board || ['오늘의', '추천']).map((t, i, a) => T(64, 44 + i * (64 / a.length) + 14, 0, 26, '#f7f2e4', t)).join('')}`,
    2: windowPic(o.goodsL || ''), 3: windowPic(o.goodsR || o.goodsL || ''),
    4: `<rect x="6" y="30" width="116" height="68" rx="6" fill="#f6f2e6" stroke="#6d8fa6" stroke-width="5"/>${T(64, 76, 0, 34, '#41586b', o.plate || '12-3')}`,
    5: `<rect x="14" y="8" width="100" height="112" fill="#fffaf0" stroke="#d8cdb6" stroke-width="3"/>${T(64, 40, 0, 17, '#6a5b4b', '영업시간')}${T(64, 66, 0, 19, '#6a5b4b', o.hours || '09:00~21:00')}${T(64, 92, 0, 15, '#a07c64', o.note || '일요일 휴무')}`,
    6: o.poster || `<rect x="12" y="6" width="104" height="116" fill="#f4e3c3"/><rect x="20" y="14" width="88" height="56" fill="#a9cbd6"/>${T(64, 96, 0, 18, '#7a6552', o.posterText || '이번 주')}${T(64, 114, 0, 14, '#7a6552', '새 소식')}`,
    7: o.hang || '',
  };
  const atlas = Object.entries(cells).map(([i, s]) => `<g transform="translate(${(i % 4) * 128},${Math.floor(i / 4) * 128})"><svg width="128" height="128" viewBox="0 0 128 128">${s}</svg></g>`).join('');
  await tex('atlas', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f4eee0"/>${atlas}</svg>`, 512, 256));
  for (const [k, c] of Object.entries({ trim: trimC, door: doorC, glassDark: P.navy, metal: P.steel, dark: P.charcoal, base: P.warmGrey, step: [210, 204, 194], wood: P.sand, pot: P.clay, leaf: P.sage, leaf2: [150, 190, 140], stall: o.stall || P.mint, grey: [214, 214, 210], lamp: P.butter, shutter: o.shutter || P.sky, crate: [226, 190, 140], red: P.blush, tank: P.sky, white: P.white }))
    color(k, c);
  color('signc', sbg);

  // ---- geometry
  const { w, d, h } = row, ex = row.entrance?.x ?? 0, oh = Math.max(0.2, Math.min(0.26, d / 2 - (row.entrance?.z ?? d / 2 - 0.23))), zf = d / 2 - oh, W = w - 2 * oh, hx = W / 2, zb = zf;
  const A = o.annex || 0, ha = 2.25, wallSign = (o.flat && !o.roofSign) || o.gable, rh = o.flat ? (o.roofSign ? 0.66 : 0.16) : 0.7, wh = h - rh, mw = W - A, mx = -A / 2, mW = w - A;
  box(M.wall, mx, wh / 2, 0, mw, wh, 2 * zf, { uv: 2, res: 0.8 });
  if (A) { box(M.wall, hx - A / 2, ha / 2, 0, A, ha, 2 * zf, { uv: 2, res: 0.8 }); const ax = (hx - A + w / 2) / 2; box(M.trim, ax, ha - 0.02, 0, A + oh, 0.1, d); box(M.roof, ax, ha + 0.04, 0, A + oh - 0.08, 0.08, d - 0.1, { uv: 1.2 }); for (const q of [-1, 1]) box(M.trim, ax, ha + 0.1, q * (d / 2 - 0.04), A + oh, 0.12, 0.08); box(M.trim, w / 2 - 0.04, ha + 0.1, 0, 0.08, 0.12, d - 0.16); }
  box(M.base, 0, 0.09, 0, W + 0.04, 0.18, 2 * zf + 0.04, { uv: 1, res: 1 }); // plinth
  // roof
  if (o.flat) {
    box(M.roof, mx, wh + 0.04, 0, mW - 0.1, 0.08, d - 0.1, { uv: 1.2 }); box(M.trim, mx, wh - 0.02, 0, mW, 0.1, d);
    for (const s of [-1, 1]) { box(M.trim, mx, wh + 0.08, s * (d / 2 - 0.04), mW, 0.16, 0.08); box(M.trim, mx + s * (mW / 2 - 0.04), wh + 0.08, 0, 0.08, 0.16, d - 0.16); }
  } else {
    hipRoof(M.roof, mx, wh + 0.06, 0, mW, d, h - wh - 0.06);
    box(M.trim, mx, wh + 0.0, 0, mW - 0.02, 0.12, d - 0.02);
    if (o.gable) { prism(M.roof, M.wall, ex, wh + 0.06, d / 2 - 0.8, 2.3, 1.6, 0.6, { ridge: 'z', slab: 0.06, res: 1 }); box(M.trim, ex, wh + 0.31, d / 2 - 0.03, 0.4, 0.4, 0.05); decal(M.glass, ex, wh + 0.31, d / 2 + 0.0, 0.3, 0.3, '+z'); }
  }
  // face helper: boxes and decals placed by (u along the face as seen from outside, y, off from the wall)
  const FACES = { '+z': { r: [1, 0, 0], n: [0, 0, 1], at: zf }, '-z': { r: [-1, 0, 0], n: [0, 0, -1], at: zb }, '+x': { r: [0, 0, -1], n: [1, 0, 0], at: hx }, '-x': { r: [0, 0, 1], n: [-1, 0, 0], at: hx } };
  const F = (f) => {
    const { r, n, at } = FACES[f], pos = (u, y, off) => [r[0] * u + n[0] * (at + off), y, r[2] * u + n[2] * (at + off)], alongX = f.endsWith('z');
    return {
      pos,
      box: (mat, u, y, off, wd, ht, t, op) => { const p = pos(u, y, off); return box(mat, p[0], p[1], p[2], alongX ? wd : t, ht, alongX ? t : wd, op); },
      cyl: (mat, u, y, off, rad, len, op = {}) => { const p = pos(u, y, off); return cylinder(mat, p[0], p[1], p[2], rad, len, op); },
      dec: (mat, u, y, off, wd, ht) => { const p = pos(u, y, off); return decal(mat, p[0], p[1], p[2], wd, ht, f); },
      cel: (u, y, off, wd, ht, i) => { const p = pos(u, y, off); return cell(M.atlas, p[0], p[1], p[2], wd, ht, f, i); },
    };
  };
  const fr = F('+z');
  /** A window: frame, glass or picture, mullion, sill; `pic`: atlas cell or null for glass; `shutters`; `flowers`. */
  const windowAt = (f, u, y, ww, wt, { pic = null, shutters = false, flowers = false, grille = false } = {}) => {
    const g = F(f), t = 0.06;
    if (pic !== null) g.cel(u, y, 0.012, ww, wt, pic); else g.dec(M.glass, u, y, 0.012, ww, wt);
    g.box(M.trim, u - ww / 2 - t / 2, y, 0.03, t, wt + 0.1, 0.06); g.box(M.trim, u + ww / 2 + t / 2, y, 0.03, t, wt + 0.1, 0.06);
    g.box(M.trim, u, y + wt / 2 + t / 2, 0.03, ww + 2 * t, t, 0.06); g.box(M.trim, u, y - wt / 2 - t / 2, 0.03, ww + 2 * t, t, 0.06);
    g.box(M.trim, u, y, 0.02, 0.035, wt, 0.035); if (pic === null) g.box(M.trim, u, y + wt * 0.08, 0.02, ww, 0.03, 0.035);
    g.box(M.base, u, y - wt / 2 - 0.09, 0.07, ww + 0.2, 0.04, 0.13); // sill
    if (grille) for (let i = 1; i < 6; i++) g.box(M.dark, u - ww / 2 + (ww * i) / 6, y, 0.05, 0.015, wt, 0.015);
    if (shutters) for (const s of [-1, 1]) { g.box(M.shutter, u + s * (ww / 2 + 0.2), y, 0.03, 0.26, wt + 0.1, 0.04); for (let i = 0; i < 4; i++) g.box(M.trim, u + s * (ww / 2 + 0.2), y - wt / 2 + 0.1 + i * (wt / 4), 0.055, 0.2, 0.018, 0.012); }
    if (flowers) { g.box(M.wood, u, y - wt / 2 - 0.22, 0.09, ww * 0.8, 0.13, 0.14); g.box(M.leaf2, u, y - wt / 2 - 0.13, 0.09, ww * 0.78, 0.07, 0.12); for (let i = 0; i < 5; i++) g.box(i % 2 ? M.red : M.lamp, u - ww * 0.32 + i * ww * 0.16, y - wt / 2 - 0.09, 0.09, 0.07, 0.06, 0.07); }
  };

  // ---- front: door
  const dw = 0.92, dh = 2.0;
  fr.box(M.trim, ex - dw / 2 - 0.05, dh / 2 + 0.18, 0.025, 0.1, dh + 0.1, 0.05); fr.box(M.trim, ex + dw / 2 + 0.05, dh / 2 + 0.18, 0.025, 0.1, dh + 0.1, 0.05); fr.box(M.trim, ex, dh + 0.2, 0.025, dw + 0.2, 0.1, 0.05);
  fr.box(M.door, ex, dh / 2 + 0.18, 0.03, dw, dh, 0.05);
  fr.dec(M.glass, ex, 1.55, 0.0565, 0.62, 0.9); fr.box(M.trim, ex, 1.55, 0.04, 0.035, 0.94, 0.03); fr.box(M.trim, ex, 1.55, 0.04, 0.66, 0.035, 0.03);
  fr.box(M.metal, ex, 0.38, 0.06, dw - 0.1, 0.18, 0.012); // kick plate
  fr.cyl(M.metal, ex + 0.26, 1.02, 0.1, 0.014, 0.42, { axis: 'x', seg: 8, res: 1 }); fr.box(M.metal, ex + 0.06, 1.02, 0.075, 0.02, 0.02, 0.04); fr.box(M.metal, ex + 0.46, 1.02, 0.075, 0.02, 0.02, 0.04); // push bar
  fr.box(M.step, ex, 0.04, 0.12, dw + 0.4, 0.08, 0.22); // step
  fr.cel(ex - 0.2, 1.62, 0.07, 0.3, 0.2, 0); // 영업중
  fr.cel(ex - dw / 2 - 0.3, 1.7, 0.012, 0.15, 0.1, 4); // number plate
  fr.box(M.metal, ex + dw / 2 + 0.3, 1.78, 0.04, 0.03, 0.03, 0.08); fr.box(M.lamp, ex + dw / 2 + 0.3, 1.7, 0.08, 0.07, 0.1, 0.07); // door light
  // windows either side
  const spaces = [[-hx, ex - dw / 2 - 0.1], [ex + dw / 2 + 0.1, hx - A]], winU = [];
  spaces.forEach(([a, b], si) => {
    const avail = b - a - 0.4; if (avail < 0.7) return;
    const ww = Math.min(1.5, avail), u = (a + b) / 2, wt = 1.15, yc = 1.35;
    windowAt('+z', u, yc, ww, wt, { pic: si === 0 ? 2 : 3 });
    fr.box(M.stall, u, 0.38, 0.015, ww + 0.2, 0.36, 0.03); // stall riser under the shop window
    fr.box(M.grey, u, yc + wt / 2 + 0.17, 0.06, ww + 0.16, 0.11, 0.1); // shutter box
    winU.push({ u, ww });
  });
  // awning: sloped, striped, with a valance
  const aw = mw - 0.08, ay = wallSign ? 2.0 : 2.22, ad = 0.3, ang = 22;
  const awn = box(M.awning, 0, 0, 0, aw, 0.03, ad, { uv: 0.8 }); transform(awn, { rotX: ang, move: [mx, ay, zf + ad / 2 - 0.02] });
  const vy = ay - Math.sin(ang * Math.PI / 180) * ad / 2 - 0.07, vz = zf + ad / 2 - 0.02 + Math.cos(ang * Math.PI / 180) * ad / 2;
  box(M.awning, mx, vy, vz, aw, 0.12, 0.02, { uv: 0.8 });
  if (A) windowAt('+z', hx - A / 2, 1.35, A - 0.4, 1.0, { pic: 3, shutters: false });
  for (const s of [-1, 1]) box(M.metal, mx + s * (aw / 2 - 0.05), ay - 0.07, zf + 0.12, 0.02, 0.02, 0.26);
  // roof sign board, standing on the roof's front edge, with a frame, two struts and a small spot light
  const sw = Math.min(2.9, mw - 0.9), sh = wallSign ? 0.36 : 0.46, sz = wallSign ? zf + 0.04 : d / 2 - 0.14, sy = wallSign ? wh - 0.32 : (o.flat ? wh + 0.16 + sh / 2 - 0.02 : wh + 0.06 + sh / 2 + 0.02);
  const sx = wallSign ? mx : ex;
  box(M.signc, sx, sy, sz, sw + 0.1, sh + 0.1, 0.06); decal(M.sign, sx, sy, sz + 0.032, sw, sh, '+z');
  if (!wallSign) for (const q of [-1, 1]) { // painted back, two tilted brackets, bolts
    const br = box(M.metal, 0, 0, 0, 0.05, 0.4, 0.03); transform(br, { rotX: 32, move: [sx + q * sw * 0.34, sy - 0.12, sz - 0.2] });
    for (const bq of [-1, 1]) box(M.dark, sx + q * sw * 0.34, sy + bq * 0.1, sz - 0.04, 0.035, 0.035, 0.02);
    box(M.dark, sx + q * sw * 0.34, sy - 0.2, sz - 0.04, 0.12, 0.03, 0.03);
  }
  // drainpipe at the front-right corner, down from the fascia, with a bend at the foot
  const px = hx + 0.03, pz = zf + 0.03, hp = A ? ha : wh;
  cylinder(M.metal, px, (hp - 0.1) / 2 + 0.1, pz, 0.026, hp - 0.2, { seg: 8, res: 5 }); cylinder(M.metal, px, 0.12, pz, 0.034, 0.05, { seg: 8, res: 5 });
  for (let i = 0; i < 3; i++) box(M.metal, px, 0.5 + i * 0.9, pz - 0.0, 0.06, 0.03, 0.06);
  // clutter in front (within the roof's overhang): plants, crate, A-frame board
  const side = ex > 0 ? -1 : 1, bx = side * (hx - 0.42);
  const bd = box(M.dark, 0, 0, 0, 0.42, 0.62, 0.025); transform(bd, { rotX: -10, move: [bx, 0.36, zf + 0.12] });
  const pic = cell(M.atlas, 0, 0, 0, 0.38, 0.58, '+z', 1); transform(pic, { rotX: -10, move: [bx, 0.36, zf + 0.12 + 0.016] });
  const pot = (x, z, k = 1) => { cylinder(M.pot, x, 0.12 * k, z, 0.1 * k, 0.24 * k, { seg: 8, res: 5 }); box(M.leaf, x, 0.34 * k, z, 0.2 * k, 0.2 * k, 0.2 * k); const q = box(M.leaf2, x, 0.36 * k, z, 0.2 * k, 0.18 * k, 0.2 * k); transform(q, { rotY: 45, about: [x, 0, z] }); };
  pot(-side * (hx - 0.22), zf + 0.13); pot(ex + side * 0.72, zf + 0.12, 0.8);
  box(M.crate, -side * (hx - 0.7), 0.14, zf + 0.12, 0.34, 0.2, 0.2); box(M.crate, -side * (hx - 0.7), 0.34, zf + 0.12, 0.3, 0.18, 0.18);
  // ---- side walls (both): a window, a flower box or shutters, an AC unit on a bracket on the right
  const gR = F('+x'), gL = F('-x');
  windowAt('+x', 0.2, 1.4, 1.0, 1.05, { shutters: true });
  windowAt('-x', -0.2, 1.4, 1.0, 1.05, { flowers: true });
  // AC outdoor unit on a bracket (right wall, towards the back)
  gR.box(M.white, -1.2, 1.9, 0.12, 0.6, 0.42, 0.2); gR.cyl(M.dark, -1.2, 1.9, 0.226, 0.15, 0.02, { axis: 'z', seg: 10, res: 5 }); for (const z of [-0.2, 0.2]) gR.box(M.metal, -1.2 + z, 1.66, 0.07, 0.03, 0.04, 0.12);
  gR.box(M.metal, -1.2, 1.64, 0.1, 0.7, 0.03, 0.03);
  // mailbox and meter box on the left wall
  gL.box(M.red, 1.2, 1.35, 0.04, 0.22, 0.28, 0.08); gL.box(M.metal, 1.2, 1.24, 0.085, 0.1, 0.02, 0.01); gL.box(M.grey, 0.95, 1.6, 0.04, 0.3, 0.4, 0.07);
  // ---- back: door, small window, vent, light
  const gB = F('-z');
  gB.box(M.trim, 1.0, 1.1, 0.02, 1.05, 2.1, 0.04); gB.box(M.metal, 1.0, 1.05, 0.04, 0.85, 1.95, 0.03); gB.box(M.metal, 0.72, 1.0, 0.07, 0.03, 0.08, 0.03); gB.box(M.step, 1.0, 0.04, 0.12, 1.2, 0.08, 0.2);
  windowAt('-z', -1.1, 1.5, 0.9, 0.7, { grille: true });
  gB.box(M.grey, -0.1, 2.15, 0.05, 0.3, 0.3, 0.1); gB.cyl(M.dark, -0.1, 2.15, 0.105, 0.1, 0.02, { axis: 'z', seg: 10, res: 5 });
  // roof: vent pipe and a small hood
  if (!o.flat) { cylinder(M.metal, -W * 0.22, wh + 0.45, -zb * 0.2, 0.045, 0.3, { seg: 8, res: 5 }); box(M.metal, -W * 0.22, wh + 0.62, -zb * 0.2, 0.13, 0.03, 0.13); }
  // notice and poster beside the door on the window glass
  if (winU[1]) { fr.cel(winU[1].u + winU[1].ww / 2 - 0.2, 1.2, 0.015, 0.22, 0.28, 5); }
  if (winU[0]) { fr.cel(winU[0].u - winU[0].ww / 2 + 0.2, 1.2, 0.015, 0.2, 0.26, 6); }
  const ctx = { M, box, cylinder, decal, cell, transform, F, fr, windowAt, pot, W, hx, zf, zb, ex, wh, h, w, d, oh, winU, side, rh, color };
  if (o.extra) o.extra(ctx);
  return { materials, textures, bake: { rays: 48, far: 0.6, strength: 0.4 } };
}
