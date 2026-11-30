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

// Checkout counter (계산 카운터): wood top with a rounded edge, a tiled lower front, painted door or drawer fronts with
// handles and hinges, a toe-kick and rubber feet, an open staff side with bags and baskets, and on top a POS screen
// (its face toward the staff), a customer display, card reader, receipt printer with a paper tail, barcode scanner, bell, sign tent.
// Variants: 0 mint with a conveyor belt and basket, 1 butter with a candy display and bag hooks, 2 sky with a gift-wrap corner.
const LOOKS = [
  { wood: 'birch', body: P.mint, tile: P.cream, front: 'doors', left: 'belt', sign: 0 },
  { wood: 'oak', body: P.butter, tile: P.sky, front: 'drawers', left: 'candy', sign: 1 },
  { wood: 'walnut', body: P.sky, tile: P.blush, front: 'tambour', left: 'wrap', sign: 3 },
];
const SIGNS = ['계산대', '봉투 50원', '어서오세요', '감사합니다', '카드 OK', '포인트', '선물 포장', '사탕 3개'];

export default async function make({ w: W, d: D, h: H, variant }) {
  const L = LOOKS[variant % LOOKS.length], R = registry(), rnd = rng(13 + variant * 5);
  const Hc = H - 0.2, fz = D / 2 - 0.05, kick = 0.08, iw = W - 0.1;
  await R.tex('wood', woodTexture(L.wood, { size: 256, seed: 2 + variant }));
  await R.tex('body', paintTexture(L.body, { seed: 17 + variant }));
  await R.tex('tile', tileTexture(L.tile, { count: 4, size: 128, seed: 70 + variant }));
  await R.tex('ui', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192">
    <rect width="128" height="96" fill="#e9f2ee"/><rect x="0" y="0" width="128" height="14" fill="#8cc3b4"/><text x="6" y="11" font-family="WenQuanYi Zen Hei" font-size="10" fill="#fff">계산</text>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${6 + (i % 3) * 30}" y="${20 + Math.floor(i / 3) * 24}" width="26" height="20" rx="4" fill="${['#f2c4aa', '#f0dea0', '#b0d0e0', '#ecbec4', '#ccc0e2', '#b2dece'][i]}"/>`).join('')}
    <rect x="98" y="20" width="24" height="44" rx="4" fill="#fffaf0"/><rect x="6" y="70" width="86" height="20" rx="4" fill="#fffaf0"/><text x="12" y="85" font-family="WenQuanYi Zen Hei" font-size="12" fill="#5d5144">4,500원</text><rect x="98" y="70" width="24" height="20" rx="4" fill="#e7a3a3"/>
    <rect x="128" y="0" width="128" height="96" fill="#6e7480"/><rect x="138" y="8" width="108" height="22" rx="3" fill="#cfe5da"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${142 + (i % 3) * 34}" y="${38 + Math.floor(i / 3) * 14}" width="28" height="10" rx="3" fill="#b8bcc4"/>`).join('')}
    <rect y="96" width="128" height="96" fill="#2f3438"/><rect x="14" y="140" width="100" height="10" rx="3" fill="#a24a46" opacity=".85"/><rect x="14" y="110" width="100" height="14" rx="3" fill="#454c52"/>
    <rect x="128" y="96" width="128" height="96" fill="#f6efe0"/><text x="192" y="140" font-family="WenQuanYi Zen Hei" font-size="20" fill="#c0605a" text-anchor="middle">감사합니다</text><text x="192" y="168" font-family="WenQuanYi Zen Hei" font-size="13" fill="#5d5144" text-anchor="middle">또 오세요 ♥</text></svg>`, 256, 192));
  await R.tex('signs', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="96">` + SIGNS.map((t, i) => { const x = (i % 4) * 128, y = Math.floor(i / 4) * 48;
    return `<rect x="${x + 3}" y="${y + 3}" width="122" height="42" rx="8" fill="#fffaf0" stroke="${['#e7a3a3', '#8cc3b4', '#e8c775', '#9db8d6'][i % 4]}" stroke-width="4"/><text x="${x + 64}" y="${y + 31}" font-family="WenQuanYi Zen Hei" font-size="${t.length > 4 ? 19 : 25}" fill="#5d5144" text-anchor="middle">${t}</text>`; }).join('') + '</svg>', 512, 96));
  R.color('steel', P.steel); R.color('rubber', [82, 80, 78]); R.color('kick', P.charcoal, 0.9); R.color('dark', P.charcoal, 0.62); R.color('belt', P.charcoal, 0.78);
  R.color('white', P.white); R.color('gold', P.brass); R.color('inner', P.sand, 0.92); R.color('cream', P.cream);
  R.color('c0', P.peach); R.color('c1', P.blush); R.color('c2', P.lilac); R.color('c3', P.butter); R.color('c4', P.mint); R.color('c5', P.sky); R.color('c6', P.clay);
  const WD = R.id.wood, BD = R.id.body, TL = R.id.tile, ST = R.id.steel, DK = R.id.dark;
  // carcass: top, end panels, front wall, toe-kick, feet, staff-side shelf
  roundedBox(WD, 0, Hc - 0.0175, 0, W, 0.035, D, 0.014, { uv: 0.5, res: 0.18, seg: 2 });
  for (const sx of [-1, 1]) roundedBox(BD, sx * (iw / 2 - 0.0125), kick + (Hc - 0.035 - kick) / 2, 0, 0.025, Hc - 0.035 - kick, D - 0.09, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
  roundedBox(BD, 0, kick + (Hc - 0.035 - kick) / 2, fz - 0.021, iw, Hc - 0.035 - kick, 0.02, 0.005, { uv: 0.4, res: 0.3, seg: 1 });
  roundedBox(R.id.kick, 0, kick / 2, -0.012, iw - 0.02, kick, D - 0.12, 0.008, { res: 0.3, seg: 1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(R.id.rubber, sx * (W / 2 - 0.06), 0.006, sz * (D / 2 - 0.08), 0.02, 0.012, 8);
  roundedBox(BD, 0, 0.4, -0.02, iw - 0.05, 0.022, D - 0.2, 0.005, { res: 0.3, seg: 1 });   // shelf on the staff side
  // staff side: two shallow drawers under the top (a till drawer with a number plate) and open storage below
  for (const sx of [-1, 1]) { const dx = sx * (iw / 4); roundedBox(BD, dx, Hc - 0.105, -D / 2 + 0.067, iw / 2 - 0.08, 0.14, 0.016, 0.005, { res: 0.3, seg: 1 }); handle(ST, dx, Hc - 0.105, -D / 2 + 0.067 - 0.008, 0.16, 'x', -1); }
  cell(R.id.signs, W / 2 - 0.3, Hc - 0.145, -D / 2 + 0.057, 0.05, 0.02, '-z', 4, 4, 2);
  roundedBox(BD, 0, kick + (Hc - 0.035 - kick) / 2 - 0.1, -D / 2 + 0.075, iw - 0.05, 0.02, 0.012, 0.003, { res: 0.3, seg: 1 }); // low back rail
  // the customer front: a tiled band, then doors / drawers / a grooved tambour above
  const ty0 = kick + 0.01, th = 0.27, uy0 = ty0 + th + 0.012, uh = Hc - 0.035 - 0.01 - uy0;
  roundedBox(TL, 0, ty0 + th / 2, fz - 0.002, iw - 0.02, th, 0.012, 0.004, { uv: 0.5, res: 0.3, seg: 1 });
  roundedBox(BD, 0, ty0 + th + 0.006, fz - 0.002, iw - 0.01, 0.014, 0.016, 0.005, { res: 0.4, seg: 1 }); // cap rail over the tiles
  const n = L.front === 'doors' ? 2 : 3, fw = (iw - 0.02) / n;
  for (let i = 0; i < n; i++) {
    const cx = -iw / 2 + 0.01 + fw * (i + 0.5), hs = i % 2 ? -1 : 1;
    if (L.front === 'tambour') {
      roundedBox(BD, cx, uy0 + uh / 2, fz + 0.002, fw - 0.01, uh, 0.014, 0.004, { res: 0.3, seg: 1 });
      for (let k = 0; k < 7; k++) roundedBox(BD, cx - (fw - 0.06) / 2 + k * ((fw - 0.06) / 6), uy0 + uh / 2, fz + 0.011, 0.028, uh - 0.04, 0.008, 0.003, { res: 0.4, seg: 1 });
      handle(ST, cx + hs * 0, uy0 + uh * 0.3, fz + 0.012, 0.16, 'x');
    } else if (L.front === 'drawers') {
      roundedBox(BD, cx, uy0 + uh / 2, fz + 0.002, fw - 0.01, uh, 0.016, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
      roundedBox(BD, cx, uy0 + uh / 2, fz + 0.0105, fw - 0.09, uh - 0.08, 0.006, 0.0025, { res: 0.3, seg: 1 });
      handle(ST, cx, uy0 + uh * 0.72, fz + 0.012, 0.2, 'x'); roundedBox(ST, cx, uy0 + uh * 0.3, fz + 0.0115, 0.04, 0.03, 0.003, 0.0012, { res: 1, seg: 1 }); cell(R.id.signs, cx, uy0 + uh * 0.3, fz + 0.0135, 0.034, 0.024, '+z', 4, 4, 2);
    } else {
      roundedBox(BD, cx, uy0 + uh / 2, fz + 0.002, fw - 0.01, uh, 0.016, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
      roundedBox(BD, cx, uy0 + uh / 2, fz + 0.0105, fw - 0.09, uh - 0.08, 0.006, 0.0025, { res: 0.3, seg: 1 });
      handle(ST, cx - hs * (fw / 2 - 0.05), uy0 + uh * 0.35, fz + 0.012, 0.22, 'y');
      for (const yy of [uy0 + 0.1, uy0 + uh - 0.1]) box(ST, cx + hs * (fw / 2 - 0.004), yy, fz + 0.005, 0.012, 0.055, 0.008);
    }
  }
  cell(R.id.signs, W / 2 - 0.25, ty0 + th / 2, fz + 0.0045, 0.19, 0.05, '+z', 1, 4, 2); cell(R.id.signs, 0, uy0 + uh - 0.0, fz + 0.012 - 0.0, 0.01, 0.01, '+z', 0, 4, 2).uvs;
  // top: positions along x for the till zone (right) and the left zone
  const ty = Hc, tx = W / 2 - 0.4;
  // POS screen (the face towards the staff, -z), on a stand
  roundedBox(R.id.white, tx, ty + 0.007, -0.1, 0.2, 0.014, 0.17, 0.006, { res: 0.4, seg: 1 }); cyl(R.id.white, tx, ty + 0.045, -0.1, 0.02, 0.06, 8);
  { const b = roundedBox(DK, tx, ty + 0.135, -0.09, 0.28, 0.165, 0.026, 0.01, { res: 0.4, seg: 1 }); const d = decal(R.id.ui, tx, ty + 0.135, -0.1033, 0.25, 0.14, '-z'); d.uvs = [0, 0.5, 0.5, 0.5, 0.5, 0, 0, 0];
    transform(b, { rotX: 9, about: [tx, ty + 0.06, -0.1] }); transform(d, { rotX: 9, about: [tx, ty + 0.06, -0.1] }); }
  // customer display on a short pole, facing +z
  { cyl(R.id.white, tx - 0.22, ty + 0.045, 0.09, 0.012, 0.09, 8); cyl(R.id.white, tx - 0.22, ty + 0.006, 0.09, 0.04, 0.012, 10);
    const b = roundedBox(DK, tx - 0.22, ty + 0.12, 0.09, 0.15, 0.085, 0.018, 0.007, { res: 0.4, seg: 1 }); const d = decal(R.id.ui, tx - 0.22, ty + 0.12, 0.0995, 0.13, 0.065, '+z'); d.uvs = [0.5, 1, 1, 1, 1, 0.5, 0.5, 0.5];
    transform(b, { rotX: -8, about: [tx - 0.22, ty + 0.09, 0.09] }); transform(d, { rotX: -8, about: [tx - 0.22, ty + 0.09, 0.09] }); }
  // card reader (keypad) on a tilted stand, barcode scanner with its cable, receipt printer with a paper tail
  { const b = roundedBox(DK, tx + 0.2, ty + 0.03, 0.13, 0.075, 0.024, 0.115, 0.008, { res: 0.4, seg: 1 }); const d = decal(R.id.ui, tx + 0.2, ty + 0.0425, 0.13, 0.06, 0.095, 'up'); d.uvs = [0.5, 0.5, 1, 0.5, 1, 0, 0.5, 0];
    transform(b, { rotX: -14, about: [tx + 0.2, ty, 0.13] }); transform(d, { rotX: -14, about: [tx + 0.2, ty, 0.13] }); roundedBox(R.id.white, tx + 0.2, ty + 0.008, 0.125, 0.09, 0.016, 0.1, 0.006, { res: 0.4, seg: 1 }); }
  roundedBox(DK, tx - 0.02, ty + 0.03, 0.16, 0.11, 0.05, 0.1, 0.018, { res: 0.4, seg: 1 }); { const d = decal(R.id.ui, tx - 0.02, ty + 0.0551, 0.16, 0.085, 0.07, 'up'); d.uvs = [0, 1, 0.5, 1, 0.5, 0.5, 0, 0.5]; d.uvs = [0.02, 0.98, 0.48, 0.98, 0.48, 0.52, 0.02, 0.52]; }
  box(R.id.steel, tx - 0.02, ty + 0.002, 0.2, 0.01, 0.004, 0.14);
  roundedBox(R.id.white, tx + 0.2, ty + 0.045, -0.2, 0.15, 0.09, 0.16, 0.014, { res: 0.4, seg: 1 }); box(R.id.kick, tx + 0.2, ty + 0.0905, -0.2, 0.14, 0.003, 0.012);
  { const r = box(R.id.cream, tx + 0.2, ty + 0.12, -0.13, 0.07, 0.07, 0.003); transform(r, { rotX: -16, about: [tx + 0.2, ty + 0.09, -0.125] }); roundedBox(R.id.steel, tx + 0.2, ty + 0.035, -0.125, 0.15, 0.01, 0.01, 0.004, { res: 1, seg: 1 }); }
  // bell, sign tent, a basket of stickers/candy near the front
  cyl(R.id.gold, tx - 0.35, ty + 0.012, 0.22, 0.05, 0.024, 12); cyl(R.id.gold, tx - 0.35, ty + 0.035, 0.22, 0.036, 0.022, 12); cyl(R.id.steel, tx - 0.35, ty + 0.053, 0.22, 0.007, 0.014, 6);
  { const s1 = box(R.id.white, tx + 0.02, ty + 0.045, 0.255, 0.2, 0.09, 0.006); transform(s1, { rotX: -12, about: [tx + 0.02, ty, 0.25] }); const s2 = cell(R.id.signs, tx + 0.02, ty + 0.045, 0.2595, 0.18, 0.07, '+z', L.sign, 4, 2); transform(s2, { rotX: -12, about: [tx + 0.02, ty, 0.25] }); box(R.id.white, tx + 0.02, ty + 0.01, 0.235, 0.18, 0.016, 0.03); }
  // left zone
  const lx = -W / 2 + (W / 2 - 0.4 - 0.45 + W / 2) / 2 * 0;
  if (L.left === 'belt') {
    const bx = -W / 2 + 0.5, bl = 0.8, bz = 0.02;
    roundedBox(ST, bx, ty + 0.012, bz, bl, 0.024, 0.42, 0.006, { res: 0.3, seg: 1 }); roundedBox(R.id.belt, bx, ty + 0.0255, bz, bl - 0.04, 0.004, 0.34, 0.002, { res: 0.3, seg: 1 });
    for (let k = 0; k < 9; k++) box(R.id.dark, bx - bl / 2 + 0.06 + k * ((bl - 0.12) / 8), ty + 0.0285, bz, 0.01, 0.001, 0.34);
    for (const sz of [-1, 1]) roundedBox(ST, bx, ty + 0.04, bz + sz * 0.195, bl, 0.03, 0.012, 0.004, { res: 0.3, seg: 1 });
    for (const sx of [-1, 1]) cylinder(R.id.dark, bx + sx * (bl / 2 - 0.012), ty + 0.024, bz, 0.016, 0.38, { axis: 'z', seg: 10, res: 1 });
    // a basket with groceries, and a divider bar
    const kx = bx - 0.12, kz = 0.03; for (const sx of [-1, 1]) roundedBox(R.id.c0, kx + sx * 0.14, ty + 0.1, kz, 0.012, 0.1, 0.28, 0.004, { res: 0.4, seg: 1 }); for (const sz of [-1, 1]) roundedBox(R.id.c0, kx, ty + 0.1, kz + sz * 0.14, 0.3, 0.1, 0.012, 0.004, { res: 0.4, seg: 1 });
    roundedBox(R.id.c0, kx, ty + 0.055, kz, 0.28, 0.012, 0.28, 0.004, { res: 0.4, seg: 1 }); box(R.id.c3, kx - 0.06, ty + 0.1, kz, 0.07, 0.11, 0.06); cyl(R.id.c4, kx + 0.05, ty + 0.1, kz - 0.04, 0.035, 0.1, 9); box(R.id.c5, kx + 0.03, ty + 0.1, kz + 0.06, 0.09, 0.06, 0.07);
    box(R.id.c2, bx + 0.22, ty + 0.045, bz, 0.04, 0.03, 0.34); cell(R.id.signs, bx + 0.22, ty + 0.062, bz + 0.18, 0.05, 0.018, '+z', 1, 4, 2);
  } else if (L.left === 'candy') {
    const cxl = -W / 2 + 0.38; roundedBox(BD, cxl, ty + 0.045, 0.2, 0.62, 0.09, 0.2, 0.01, { res: 0.3, seg: 1 }); roundedBox(R.id.cream, cxl, ty + 0.1, 0.205, 0.64, 0.016, 0.22, 0.006, { res: 0.3, seg: 1 });
    for (let i = 0; i < 6; i++) { cyl(R.id['c' + (i % 7)], cxl - 0.24 + i * 0.096, ty + 0.14, 0.2, 0.034, 0.06, 9); for (let k = 0; k < 3; k++) cyl(R.id['c' + ((i + k + 2) % 7)], cxl - 0.24 + i * 0.096 + (k - 1) * 0.016, ty + 0.178, 0.2 + (k % 2) * 0.01, 0.012, 0.012, 6); }
    cell(R.id.signs, cxl, ty + 0.05, 0.3025, 0.2, 0.05, '+z', 7, 4, 2);
    // bag hooks on a rail behind
    roundedBox(ST, -W / 2 + 0.38, ty + 0.14, -0.15, 0.5, 0.012, 0.012, 0.004, { res: 0.4, seg: 1 }); for (const sx of [-0.2, 0, 0.2]) { box(R.id['c' + (sx > 0 ? 1 : sx < 0 ? 5 : 3)], -W / 2 + 0.38 + sx, ty + 0.07, -0.15, 0.12, 0.13, 0.004); cyl(ST, -W / 2 + 0.38 + sx, ty + 0.1, -0.15, 0.004, 0.14, 5); }
    roundedBox(ST, -W / 2 + 0.38, ty + 0.0, -0.15, 0.0001, 0.0001, 0.0001, 0, { res: 1, seg: 1 });
  } else {
    const gx = -W / 2 + 0.4;
    cylinder(R.id.c1, gx, ty + 0.1, -0.05, 0.1, 0.34, { axis: 'x', seg: 14, res: 1 }); cylinder(R.id.cream, gx, ty + 0.1, -0.05, 0.03, 0.4, { axis: 'x', seg: 10, res: 1 });
    for (const sx of [-1, 1]) roundedBox(ST, gx + sx * 0.19, ty + 0.06, -0.05, 0.012, 0.12, 0.012, 0.004, { res: 0.5, seg: 1 });
    cylinder(R.id.c3, gx - 0.0, ty + 0.03, 0.18, 0.04, 0.05, { axis: 'y', seg: 10, res: 1 }); cyl(R.id.white, gx, ty + 0.03, 0.18, 0.018, 0.052, 8);
    for (let i = 0; i < 3; i++) box(R.id['c' + (i + 3)], gx + 0.22, ty + 0.018 + i * 0.036, 0.15, 0.2 - i * 0.03, 0.034, 0.16);
    box(R.id.c0, gx + 0.22, ty + 0.138, 0.15, 0.2 - 0.09, 0.006, 0.07); box(R.id.c2, gx + 0.22, ty + 0.138, 0.15, 0.012, 0.007, 0.16); box(R.id.c2, gx + 0.22, ty + 0.138, 0.15, 0.1, 0.007, 0.012);
    cell(R.id.signs, gx - 0.05, ty + 0.04, 0.275, 0.14, 0.04, '+z', 6, 4, 2);
  }
  // staff-side shelf: stacks of bags and baskets, a box of receipt rolls
  for (let i = 0; i < 4; i++) box(R.id['c' + (i % 4)], -W / 2 + 0.22 + i * 0.02, 0.411 + i * 0.012 + 0.012, -0.09, 0.3, 0.012, 0.22);
  roundedBox(R.id.cream, W / 2 - 0.28, 0.5, -0.09, 0.3, 0.16, 0.26, 0.008, { res: 0.3, seg: 1 }); for (let i = 0; i < 4; i++) cylinder(R.id.white, W / 2 - 0.37 + i * 0.06, 0.6, -0.09, 0.028, 0.12, { axis: 'z', seg: 8, res: 1 });
  return R.out();
}
