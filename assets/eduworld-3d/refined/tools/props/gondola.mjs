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
  const r = 0.007, out = 0.026;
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

// Gondola shelf (곤돌라 진열대): a two-sided shop island. Painted end panels, a pegboard spine with hooks and hung packs,
// slotted shelves with a lip and price tags, stock on both sides (boxes, cans, bottles, notebooks), a header sign,
// a toe-kick, rubber feet, shelf clips, an end sticker. Front +z; the back (-z) is stocked too.
// Variants: 0 mint snack shelf, 1 butter stationery shelf with five levels, 2 sky drinks shelf with a centre divider.
const LOOKS = [
  { frame: P.mint, shelf: P.cream, peg: P.ivory, shelves: [0.15, 0.46, 0.77, 1.08], header: '과자 · 음료', stock: ['box', 'can', 'box', 'bag'], sticker: ['특가!', '2개 1000원'] },
  { frame: P.butter, shelf: P.ivory, peg: P.cream, shelves: [0.15, 0.39, 0.63, 0.87, 1.11], header: '문구 코너', stock: ['book', 'cup', 'book', 'box', 'pad'], sticker: ['신학기', '문구 세일'] },
  { frame: P.sky, shelf: P.white, peg: P.ivory, shelves: [0.16, 0.5, 0.84], header: '음료 · 생활', stock: ['bottle', 'jar', 'bottle', 'can'], divider: true, sticker: ['시원한', '음료수'] },
];
const COLS = [P.mint, P.peach, P.butter, P.blush, P.sky, P.lilac, P.sage, P.cream, P.clay, P.teal];

export default async function make({ w: W, d: D, h: H, variant }) {
  const L = LOOKS[variant % LOOKS.length], R = registry(), rnd = rng(11 + variant * 17);
  await R.tex('frame', paintTexture(L.frame, { seed: 31 + variant }));
  await R.tex('shelf', paintTexture(L.shelf, { seed: 41 + variant }));
  await R.tex('peg', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="rgb(${L.peg})"/>` +
    [[16, 16], [48, 16], [16, 48], [48, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="rgb(${L.peg.map((v) => v * 0.62)})"/><circle cx="${x}" cy="${y - 1.2}" r="3.2" fill="rgb(${L.peg.map((v) => v * 0.8)})"/>`).join('') + '</svg>', 64, 64));
  const tagCols = ['#e7a3a3', '#8cc3b4', '#e8c775', '#9db8d6'], prices = ['1,200', '800', '2,500', '1,500'];
  await R.tex('tags', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="96">` + prices.map((p, i) => { const x = (i % 2) * 128, y = Math.floor(i / 2) * 48; return `<rect x="${x + 2}" y="${y + 3}" width="124" height="42" rx="6" fill="#fffaf0" stroke="#d9cdb4" stroke-width="2"/><rect x="${x + 2}" y="${y + 3}" width="22" height="42" rx="6" fill="${tagCols[i]}"/><text x="${x + 78}" y="${y + 33}" font-family="WenQuanYi Zen Hei" font-size="26" fill="#5d5144" text-anchor="middle">${p}원</text>`; }).join('') + '</svg>', 256, 96));
  const names = ['과자', '초코', '우유', '젤리', '연필', '노트', '주스', '쿠키'];
  await R.tex('pack', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192">` + names.map((n, i) => { const x = (i % 4) * 64, y = Math.floor(i / 4) * 96, c = COLS[i % COLS.length]; return `<rect x="${x}" y="${y}" width="64" height="96" fill="rgb(${c})"/><rect x="${x}" y="${y + 6}" width="64" height="10" fill="rgb(${c.map((v) => v * 0.82)})"/><circle cx="${x + 32}" cy="${y + 42}" r="19" fill="#fffaf0"/><text x="${x + 32}" y="${y + 49}" font-family="WenQuanYi Zen Hei" font-size="19" fill="#5d5144" text-anchor="middle">${n}</text><rect x="${x + 8}" y="${y + 72}" width="48" height="5" rx="2" fill="#fffaf0"/><rect x="${x + 14}" y="${y + 82}" width="36" height="4" rx="2" fill="rgb(${c.map((v) => v * 0.82)})"/>`; }).join('') + '</svg>', 256, 192));
  await R.tex('header', labelTexture([{ text: L.header, size: 52 }], { width: 420, height: 100, paper: '#fffaf0', border: `rgb(${L.frame.map((v) => v * 0.82)})`, out: [384, 92] }));
  await R.tex('sticker', labelTexture([{ text: L.sticker[0], size: 40, color: '#c0605a' }, { text: L.sticker[1], size: 26 }], { width: 260, height: 130, out: [200, 100] }));
  R.color('steel', P.steel); R.color('rubber', [82, 80, 78]); R.color('kick', P.charcoal, 0.9);
  COLS.forEach((c, i) => R.color('c' + i, c));
  const FR = R.id.frame, SH = R.id.shelf, ST = R.id.steel;
  const iw = W - 0.06, ux = W / 2 - 0.015, sd = D / 2 - 0.0125 - 0.012, top = H - 0.12;
  // end panels, base block, feet
  for (const sx of [-1, 1]) {
    roundedBox(FR, sx * ux, 0.013 + (H - 0.013) / 2, 0, 0.03, H - 0.013, D, 0.011, { uv: 0.4, res: 0.25, seg: 1 });
    for (const sz of [-1, 1]) cyl(R.id.rubber, sx * (ux - 0.01), 0.007, sz * (D / 2 - 0.05), 0.02, 0.014, 10);
  }
  roundedBox(R.id.kick, 0, 0.066, 0, iw, 0.106, D - 0.07, 0.008, { res: 0.15, seg: 1 });
  // pegboard spine, with a perforated face on each side
  roundedBox(SH, 0, 0.12 + (top - 0.12) / 2, 0, iw, top - 0.12, 0.025, 0.004, { res: 0.25, seg: 1 });
  for (const s of [-1, 1]) {
    const p = decal(R.id.peg, 0, 0.12 + (top - 0.12) / 2, s * 0.0132, iw - 0.01, top - 0.14, s > 0 ? '+z' : '-z');
    const tu = (iw - 0.01) / 0.05, tv = (top - 0.14) / 0.05; p.uvs = [0, tv, tu, tv, tu, 0, 0, 0];
  }
  // header sign across the top, both faces, with two small corner lamps' screws
  roundedBox(FR, 0, H - 0.06, 0, iw, 0.115, 0.05, 0.015, { res: 0.3, seg: 1 });
  for (const s of [-1, 1]) { decal(R.id.header, 0, H - 0.06, s * 0.0256, 0.5, 0.113 * 0.78, s > 0 ? '+z' : '-z'); for (const sx of [-1, 1]) screw(ST, sx * (iw / 2 - 0.05), H - 0.06, s * 0.0255, s, 'z'); }
  // a divider panel splits the island into two bays
  if (L.divider) roundedBox(FR, 0, 0.13 + (top - 0.13) / 2, 0, 0.022, top - 0.13, D - 0.025, 0.006, { res: 0.15, seg: 1 });
  // sticker on the right end, a diagonal brace across the back of the base
  decal(R.id.sticker, W / 2 + 0.0006, H * 0.62, 0.0, 0.3, 0.15, '+x');
  decal(R.id.sticker, -W / 2 - 0.0006, H * 0.62, 0.0, 0.3, 0.15, '-x');
  // shelves
  const bays = L.divider ? [[-iw / 2, -0.011], [0.011, iw / 2]] : [[-iw / 2, iw / 2]];
  let tagI = 0;
  for (const y of L.shelves) for (const s of [-1, 1]) for (const [x0, x1] of bays) {
    const cx = (x0 + x1) / 2, len = x1 - x0;
    roundedBox(SH, cx, y - 0.011, s * (0.0125 + sd / 2), len, 0.022, sd, 0.005, { res: 0.5, seg: 1, uv: 0.3 });
    roundedBox(FR, cx, y + 0.003, s * (D / 2 - 0.0185), len, 0.054, 0.012, 0.005, { res: 0.4, seg: 1 }); // lip
    for (let x = x0 + 0.08; x < x1 - 0.06; x += 0.15) { cell(R.id.tags, x, y + 0.004, s * (D / 2 - 0.0124), 0.105, 0.04, s > 0 ? '+z' : '-z', tagI++ % 4, 2, 2); }
    for (const sx of [x0, x1]) if (Math.abs(sx) > 0.012) box(ST, sx + (sx < 0 ? 0.012 : -0.012), y - 0.03, s * 0.12, 0.016, 0.05, 0.1);
    // stock on this shelf
    const kind = L.stock[Math.floor(rnd() * L.stock.length)];
    let x = x0 + 0.05; const zf = s * (D / 2 - 0.08), xe = x1 - 0.045, fc = s > 0 ? '+z' : '-z';
    const room = y === L.shelves[0] && variant === 2 ? 0.2 : 0.23;
    while (x < xe - 0.07) {
      const k = rnd() < 0.7 ? kind : L.stock[Math.floor(rnd() * L.stock.length)], c = Math.floor(rnd() * COLS.length), idx = Math.floor(rnd() * 8), M = (i) => R.id['c' + ((c + i) % COLS.length)];
      const n = (wd, max) => Math.max(0, Math.min(max, Math.floor((xe - x) / wd)));
      if (k === 'box') { const bw = 0.075 + rnd() * 0.03, bh = Math.min(room, 0.15 + rnd() * 0.07); if (x + bw > xe) break;
        box(M(0), x + bw / 2, y + bh / 2, zf, bw, bh, 0.11); cell(R.id.pack, x + bw / 2, y + bh / 2, zf + s * 0.0556, bw * 0.94, bh * 0.94, fc, idx, 4, 2); x += bw + 0.012; }
      else if (k === 'can') { const m = n(0.072, 3); if (!m) break; for (let i = 0; i < m; i++) {
        cyl(M(i), x + 0.034, y + 0.0525, zf, 0.032, 0.105, 9); cyl(R.id.c7, x + 0.034, y + 0.0525, zf + s * 0.0001, 0.0335, 0.03, 9);
        box(M(i), x + 0.034, y + 0.05, zf - s * 0.065, 0.062, 0.1, 0.06); x += 0.072; } x += 0.02; }
      else if (k === 'bottle') { const m = n(0.082, 3); if (!m) break; for (let i = 0; i < m; i++) {
        cyl(M(i * 2), x + 0.035, y + 0.0875, zf, 0.035, 0.175, 9); cyl(M(i * 2), x + 0.035, y + 0.2, zf, 0.014, 0.05, 7); cyl(R.id.c7, x + 0.035, y + 0.231, zf, 0.0165, 0.016, 7);
        cyl(R.id.c7, x + 0.035, y + 0.09, zf + s * 0.0001, 0.0355, 0.07, 9); box(M(i * 2), x + 0.035, y + 0.09, zf - s * 0.07, 0.06, 0.18, 0.06); x += 0.082; } x += 0.015; }
      else if (k === 'bag') { const bw = 0.12 + rnd() * 0.03; if (x + bw > xe) break; const p = box(M(0), x + bw / 2, y + 0.1, zf - s * 0.02, bw, 0.18, 0.05); transform(p, { rotX: -s * 9, about: [x + bw / 2, y, zf] });
        const d2 = cell(R.id.pack, x + bw / 2, y + 0.1, zf + s * 0.0262, bw * 0.85, 0.12, fc, idx, 4, 2); transform(d2, { rotX: -s * 9, about: [x + bw / 2, y, zf] }); x += bw + 0.015; }
      else if (k === 'book') { const m = n(0.03, 3 + Math.floor(rnd() * 4)); for (let i = 0; i < m; i++) { const bt = 0.012 + rnd() * 0.012, bh = 0.14 + rnd() * 0.08;
        box(M(i * 3), x + bt / 2, y + bh / 2, zf, bt, bh, 0.15); x += bt + 0.002; } x += 0.02;
        if (x + 0.14 < xe) { for (let i = 0; i < 3; i++) box(M(i * 4), x + 0.07, y + 0.01 + i * 0.019, zf, 0.14, 0.018, 0.1); x += 0.17; } }
      else if (k === 'cup') { if (x + 0.1 > xe) break; cyl(M(0), x + 0.04, y + 0.06, zf, 0.04, 0.12, 9); for (let j = 0; j < 4; j++) { const pc = box(M(j * 3), x + 0.03 + j * 0.0085, y + 0.15, zf + (j - 1.5) * 0.004, 0.007, 0.07, 0.007); transform(pc, { rotZ: (j - 1.5) * 5, about: [x + 0.04, y + 0.12, zf] }); } x += 0.1 + 0.03; }
      else if (k === 'jar') { const m = n(0.095, 3); if (!m) break; for (let i = 0; i < m; i++) { cyl(M(i), x + 0.04, y + 0.06, zf, 0.04, 0.12, 9); cyl(ST, x + 0.04, y + 0.127, zf, 0.042, 0.016, 9); x += 0.095; } x += 0.02; }
      else { const nx = 0.11 + rnd() * 0.02; if (x + nx > xe) break; for (let j = 0; j < 4; j++) box(M(j), x + nx / 2, y + 0.011 + j * 0.021, zf, nx, 0.02, 0.15); x += nx + 0.02; }
    }
  }
  // hooks and hung packs on the pegboard above the top shelf
  const hy = L.shelves[L.shelves.length - 1] + 0.12;
  for (const s of [-1, 1]) for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
    const hx = -iw / 2 + 0.17 + i * ((iw - 0.34) / 4), yy = top - 0.08 - row * 0.17; if (yy < hy + 0.1) continue;
    box(ST, hx, yy, s * 0.04, 0.007, 0.007, 0.06);
    const c = Math.floor(rnd() * COLS.length); box(R.id['c' + c], hx, yy - 0.065, s * 0.043, 0.1, 0.12, 0.012); cell(R.id.pack, hx, yy - 0.065, s * 0.0495, 0.092, 0.112, s > 0 ? '+z' : '-z', Math.floor(rnd() * 8), 4, 2);
  }
  return R.out();
}
