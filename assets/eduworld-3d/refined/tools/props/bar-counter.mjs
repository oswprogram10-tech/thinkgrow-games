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

// Cafe bar counter (바 카운터): a raised wood bar ledge toward the customers (+z) with a brass foot rail and a panelled
// front, and a lower stone-topped work counter behind it for the staff, with an espresso machine (group heads,
// portafilters, steam wand, drip tray, gauge), a grinder, cups, a milk pitcher, a menu board, napkins, a tip jar,
// a bell, and open shelves with crates under the work top.
// Variants: 0 mint, birch slats, espresso station; 1 blush, tiled front, two stations and a cake dome; 2 butter, grooved front, pour-over station.
const LOOKS = [
  { wood: 'birch', body: P.mint, stone: P.cream, front: 'slats', kind: 'espresso' },
  { wood: 'walnut', body: P.blush, stone: P.ivory, front: 'tiles', kind: 'cake' },
  { wood: 'oak', body: P.butter, stone: P.white, front: 'grooves', kind: 'pour' },
];

export default async function make({ w: W, d: D, h: H, variant }) {
  const L = LOOKS[variant % LOOKS.length], R = registry(), rnd = rng(23 + variant * 3);
  const Hl = H - 0.09, Hw = 0.83, ld = 0.36, kick = 0.08, iw = W - 0.1, fz = D / 2 - 0.075, zl = D / 2 - ld / 2;
  await R.tex('wood', woodTexture(L.wood, { size: 256, seed: 4 + variant }));
  await R.tex('body', paintTexture(L.body, { seed: 19 + variant }));
  await R.tex('stone', paintTexture(L.stone, { seed: 29 + variant, chips: 0.9, under: [236, 232, 222] }));
  await R.tex('tile', tileTexture(P.cream, { count: 4, size: 128, seed: 77 + variant }));
  await R.tex('menu', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="160"><rect width="192" height="160" fill="#4f5a56"/><rect x="5" y="5" width="182" height="150" rx="8" fill="none" stroke="#e9dcc0" stroke-width="3"/>
    <text x="96" y="30" font-family="WenQuanYi Zen Hei" font-size="22" fill="#f6e9c8" text-anchor="middle">오늘의 메뉴</text><line x1="20" y1="38" x2="172" y2="38" stroke="#e9dcc0" stroke-width="2"/>
    ${[['아메리카노', '3,000'], ['카페라떼', '3,500'], ['핫초코', '3,500'], ['딸기우유', '3,000'], ['쿠키', '2,000']].map(([n, p], i) => `<text x="20" y="${62 + i * 21}" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fffaf0">${n}</text><text x="172" y="${62 + i * 21}" font-family="WenQuanYi Zen Hei" font-size="15" fill="#f0d49a" text-anchor="end">${p}</text>`).join('')}</svg>`, 192, 160));
  await R.tex('mach', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="#cfd4d6"/><rect x="0" y="0" width="256" height="40" fill="#b9c0c3"/>
    <circle cx="40" cy="20" r="14" fill="#fffaf0" stroke="#8a9094" stroke-width="3"/><line x1="40" y1="20" x2="48" y2="12" stroke="#c0605a" stroke-width="3"/><text x="140" y="26" font-family="WenQuanYi Zen Hei" font-size="16" fill="#5d5144">카페 모아</text>
    ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${40 + i * 44}" cy="76" r="9" fill="${['#e7a3a3', '#8cc3b4', '#e8c775', '#9db8d6', '#ccc0e2'][i]}"/>`).join('')}<rect x="10" y="100" width="236" height="6" fill="#a6adb0"/></svg>`, 256, 128));
  await R.tex('labels', labelTexture([{ text: '카페 모아', size: 44, color: '#8a5d4c' }], { width: 300, height: 100, paper: '#fffaf0', border: '#d9b79a', out: [256, 86] }));
  R.color('steel', P.steel); R.color('rubber', [82, 80, 78]); R.color('kick', P.charcoal, 0.9); R.color('dark', P.charcoal, 0.6); R.color('chrome', [214, 218, 222]); R.color('brass', P.brass);
  R.color('white', P.white); R.color('cream', P.cream); R.color('inner', P.sand, 0.92); R.color('cup', P.ivory);
  R.color('c0', P.peach); R.color('c1', P.blush); R.color('c2', P.lilac); R.color('c3', P.butter); R.color('c4', P.mint); R.color('c5', P.sky); R.color('c6', P.clay); R.color('green', P.sage, 0.95); R.color('pot', P.peach);
  const WD = R.id.wood, BD = R.id.body, ST = R.id.stone, CH = R.id.chrome;
  // ledge, front, work counter, ends, kick, feet
  roundedBox(WD, 0, Hl - 0.0175, zl, W, 0.035, ld, 0.014, { uv: 0.5, res: 0.18, seg: 2 });
  roundedBox(ST, 0, Hw - 0.02, -(ld) / 2 + 0.0, W - 0.04, 0.04, D - ld, 0.01, { uv: 0.4, res: 0.18, seg: 2 });
  for (const sx of [-1, 1]) roundedBox(BD, sx * (iw / 2 - 0.0125), kick + (Hw - 0.04 - kick) / 2, -0.02, 0.025, Hw - 0.04 - kick, D - 0.1, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
  roundedBox(BD, 0, kick + (Hl - 0.035 - kick) / 2, fz - 0.011, iw, Hl - 0.035 - kick, 0.022, 0.005, { uv: 0.4, res: 0.3, seg: 1 });
  roundedBox(R.id.kick, 0, kick / 2, -0.012, iw - 0.02, kick, D - 0.15, 0.008, { res: 0.3, seg: 1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(R.id.rubber, sx * (W / 2 - 0.06), 0.006, sz * (D / 2 - 0.08), 0.02, 0.012, 8);
  // front dressing
  const y0 = kick + 0.015, y1 = Hl - 0.035 - 0.012, fh = y1 - y0;
  if (L.front === 'slats') {
    const n = Math.floor((iw - 0.04) / 0.07); for (let i = 0; i < n; i++) roundedBox(WD, -iw / 2 + 0.03 + 0.035 + i * ((iw - 0.1) / (n - 1)) - 0.0, y0 + fh / 2, fz + 0.01, 0.05, fh, 0.012, 0.004, { uv: 0.4, res: 0.4, seg: 1 });
  } else if (L.front === 'tiles') {
    roundedBox(R.id.tile, 0, y0 + fh * 0.36, fz + 0.008, iw - 0.03, fh * 0.72, 0.012, 0.004, { uv: 0.5, res: 0.4, seg: 1 }); roundedBox(WD, 0, y0 + fh * 0.74, fz + 0.01, iw - 0.02, 0.035, 0.016, 0.006, { uv: 0.4, res: 0.4, seg: 1 });
    roundedBox(BD, 0, y0 + fh * 0.87, fz + 0.008, iw - 0.03, fh * 0.24, 0.012, 0.004, { uv: 0.4, res: 0.4, seg: 1 });
  } else {
    const m = 4, pw = (iw - 0.03) / m; for (let i = 0; i < m; i++) { const cx = -iw / 2 + 0.015 + pw * (i + 0.5); roundedBox(BD, cx, y0 + fh / 2, fz + 0.01, pw - 0.012, fh - 0.01, 0.012, 0.005, { uv: 0.4, res: 0.4, seg: 1 }); roundedBox(WD, cx, y0 + fh * 0.5, fz + 0.0175, pw - 0.1, fh - 0.12, 0.004, 0.002, { uv: 0.4, res: 0.4, seg: 1 }); handle(CH, cx + (i % 2 ? -1 : 1) * (pw / 2 - 0.05), y0 + fh * 0.5, fz + 0.019, 0.18, 'y'); }
  }
  cell(R.id.labels, W / 2 - 0.3, Hl - 0.09, fz + 0.0175, 0.2, 0.07, '+z', 0);
  // brass foot rail with brackets, in front under the ledge
  const rz = D / 2 - 0.02; cylinder(R.id.brass, 0, 0.2, rz, 0.017, W - 0.24, { axis: 'x', seg: 10, res: 0.6 });
  for (const x of [-W / 2 + 0.12, 0, W / 2 - 0.12]) { box(R.id.brass, x, 0.2, rz - 0.025, 0.02, 0.02, 0.05); }
  for (const sx of [-1, 1]) cyl(R.id.brass, sx * (W / 2 - 0.12), 0.2, rz, 0.021, 0.03, 8);
  // staff-side shelves under the work top: crates, a bin, bottles of syrup
  const sy = 0.42; roundedBox(BD, 0, sy, -D / 2 + 0.18, iw - 0.05, 0.02, 0.3, 0.005, { res: 0.3, seg: 1 });
  for (let i = 0; i < 3; i++) { const cx = -iw / 2 + 0.25 + i * 0.42; roundedBox(R.id['c' + (3 + (i % 3))], cx, sy + 0.095, -D / 2 + 0.19, 0.32, 0.17, 0.26, 0.012, { res: 0.4, seg: 1 }); roundedBox(R.id.cream, cx, sy + 0.12, -D / 2 + 0.19 - 0.131, 0.12, 0.05, 0.003, 0.0012, { res: 1, seg: 1 }); cell(R.id.labels, cx, sy + 0.12, -D / 2 + 0.19 - 0.1335, 0.11, 0.038, '-z', 0); }
  for (let i = 0; i < 5; i++) { cyl(R.id['c' + (i % 6)], -iw / 2 + 0.2 + i * 0.07, 0.135, -D / 2 + 0.3, 0.028, 0.14, 8); cyl(R.id.steel, -iw / 2 + 0.2 + i * 0.07, 0.215, -D / 2 + 0.3, 0.012, 0.03, 6); }
  roundedBox(R.id.dark, iw / 2 - 0.16, 0.22, -D / 2 + 0.2, 0.24, 0.3, 0.22, 0.012, { res: 0.4, seg: 1 }); box(R.id.steel, iw / 2 - 0.16, 0.38, -D / 2 + 0.2, 0.25, 0.012, 0.23);
  // ledge: menu, napkins, tip jar, bell, sugar pot, plant
  const ty = Hl, lz = D / 2 - 0.13;
  { const b = roundedBox(R.id.dark, -W / 2 + 0.3, ty + 0.05, lz, 0.2, 0.095, 0.012, 0.005, { res: 0.4, seg: 1 }); const d = decal(R.id.menu, -W / 2 + 0.3, ty + 0.05, lz + 0.0065, 0.18, 0.075, '+z');
    const bk = box(R.id.dark, -W / 2 + 0.3, ty + 0.045, lz - 0.04, 0.012, 0.09, 0.06); for (const p of [b, d]) transform(p, { rotX: -12, about: [-W / 2 + 0.3, ty, lz] }); transform(bk, { rotX: 20, about: [-W / 2 + 0.3, ty, lz - 0.01] }); }
  roundedBox(CH, -W / 2 + 0.75, ty + 0.04, lz, 0.13, 0.08, 0.07, 0.01, { res: 0.4, seg: 1 }); box(R.id.white, -W / 2 + 0.75, ty + 0.085, lz, 0.1, 0.012, 0.05); box(R.id.cream, -W / 2 + 0.75, ty + 0.1, lz + 0.0, 0.1, 0.012, 0.05);
  cyl(R.id.cup, -W / 2 + 1.05, ty + 0.05, lz + 0.03, 0.05, 0.1, 10); cyl(R.id.brass, -W / 2 + 1.05, ty + 0.105, lz + 0.03, 0.052, 0.012, 10); box(R.id.c1, -W / 2 + 1.05, ty + 0.12, lz + 0.03, 0.03, 0.02, 0.003);
  cyl(R.id.brass, W / 2 - 0.35, ty + 0.012, lz + 0.03, 0.05, 0.024, 12); cyl(R.id.brass, W / 2 - 0.35, ty + 0.035, lz + 0.03, 0.036, 0.022, 12); cyl(R.id.steel, W / 2 - 0.35, ty + 0.053, lz + 0.03, 0.007, 0.014, 6);
  cyl(R.id.pot, W / 2 - 0.55, ty + 0.025, lz, 0.036, 0.05, 9); for (let k = 0; k < 5; k++) { const lf = box(R.id.green, W / 2 - 0.55, ty + 0.075, lz, 0.012, 0.045, 0.03); transform(lf, { rotZ: -50 + k * 25, rotY: k * 40, about: [W / 2 - 0.55, ty + 0.05, lz] }); }
  // work counter: the machine and friends (faces toward the staff, -z)
  const wy = Hw, mz = -0.05;
  const machine = (mx) => {
    roundedBox(CH, mx, wy + 0.1, mz, 0.46, 0.2, 0.3, 0.02, { uv: 0.4, res: 0.3, seg: 1 }); roundedBox(R.id.dark, mx, wy + 0.008, mz, 0.48, 0.016, 0.31, 0.006, { res: 0.4, seg: 1 });
    roundedBox(CH, mx, wy + 0.213, mz, 0.4, 0.02, 0.26, 0.008, { res: 0.4, seg: 1 }); for (let k = 0; k < 5; k++) cyl(R.id.cup, mx - 0.12 + k * 0.06, wy + 0.236, mz, 0.025, 0.026, 8);
    const d = decal(R.id.mach, mx, wy + 0.1, mz - 0.1505, 0.44, 0.19, '-z');
    for (const gx of [-0.1, 0.1]) { cyl(R.id.steel, mx + gx, wy + 0.05, mz - 0.17, 0.034, 0.03, 10); box(R.id.dark, mx + gx, wy + 0.045, mz - 0.24, 0.018, 0.02, 0.08); cyl(R.id.dark, mx + gx, wy + 0.045, mz - 0.19, 0.03, 0.018, 8); }
    cyl(R.id.steel, mx + 0.19, wy + 0.075, mz - 0.16, 0.007, 0.12, 6); box(R.id.steel, mx + 0.19, wy + 0.015, mz - 0.19, 0.012, 0.012, 0.06);
    roundedBox(R.id.dark, mx, wy + 0.022, mz - 0.17, 0.3, 0.012, 0.09, 0.004, { res: 0.5, seg: 1 });
  };
  const grinder = (gx) => { roundedBox(R.id.white, gx, wy + 0.08, mz, 0.15, 0.16, 0.18, 0.02, { res: 0.4, seg: 1 }); cyl(R.id.c3, gx, wy + 0.2, mz, 0.062, 0.085, 10); cyl(R.id.dark, gx, wy + 0.26, mz, 0.066, 0.012, 10); box(R.id.dark, gx, wy + 0.03, mz - 0.1, 0.07, 0.04, 0.025); };
  if (L.kind === 'espresso') { machine(-0.1); grinder(0.34); for (let i = 0; i < 4; i++) cyl(R.id.cup, -W / 2 + 0.2, wy + 0.03 + i * 0.026, mz, 0.04, 0.026, 10); cyl(R.id.steel, W / 2 - 0.2, wy + 0.04, mz, 0.04, 0.08, 10); box(R.id.steel, W / 2 - 0.2 + 0.04, wy + 0.05, mz, 0.04, 0.012, 0.012); }
  else if (L.kind === 'cake') {
    machine(-0.55); grinder(-0.1); machine(0.55 + 0.0);
    cyl(R.id.cream, W / 2 - 0.2 - 0.9, wy + 0.012, mz + 0.0, 0.0001, 0.0001, 3);
    const cx = 0.2, cz = 0.0; cyl(R.id.white, cx, wy + 0.04, cz, 0.12, 0.012, 14); cyl(R.id.white, cx, wy + 0.025, cz, 0.014, 0.03, 8); cyl(R.id.c1, cx, wy + 0.07, cz, 0.095, 0.05, 14); cyl(R.id.cream, cx, wy + 0.1, cz, 0.095, 0.01, 14); cyl(R.id.c0, cx, wy + 0.12, cz, 0.012, 0.03, 6);
  } else { machine(0.4);
    const px = -0.45; cyl(R.id.steel, px, wy + 0.06, mz, 0.065, 0.12, 12); cyl(R.id.steel, px + 0.0, wy + 0.128, mz, 0.04, 0.016, 12); box(R.id.dark, px + 0.085, wy + 0.1, mz, 0.05, 0.02, 0.02);
    for (let i = 0; i < 3; i++) cyl(R.id['c' + (i + 3)], px + 0.2 + i * 0.075, wy + 0.06, mz + 0.03, 0.03, 0.12, 8);
    cyl(R.id.cup, -W / 2 + 0.2, wy + 0.04, mz, 0.04, 0.08, 10); cyl(R.id.cup, -W / 2 + 0.2, wy + 0.12, mz, 0.035, 0.07, 10);
  }
  for (let i = 0; i < 3; i++) cyl(R.id.cup, W / 2 - 0.3 + i * 0.0, wy + 0.015 + i * 0.028, mz + 0.12, 0.035 - i * 0.002, 0.026, 9); // a cup stack near the pass
  return R.out();
}
