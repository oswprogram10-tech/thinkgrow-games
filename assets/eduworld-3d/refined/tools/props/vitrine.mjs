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

// Glass display cabinet (유리문 장식장): a wood carcass and cornice top, glazed doors in painted frames (the glass is an
// opaque pale panel with a light streak and the shelf contents drawn behind it), pulls, hinges, a key lock with a tag,
// a base of drawers or doors, a name plate, a recessed toe-kick, trophies, books and plants on top.
// Variants: 0 mint two doors over two drawers, 1 blush three narrow doors, 2 butter two doors with a divided transom.
const LOOKS = [
  { wood: 'birch', frame: P.mint, base: P.cream, doors: 2, baseKind: 'drawers', plate: 0, top: 'trophy', shelves: 3 },
  { wood: 'walnut', frame: P.blush, base: P.ivory, doors: 3, baseKind: 'doors', plate: 1, top: 'frames', shelves: 4 },
  { wood: 'oak', frame: P.butter, base: P.sage, doors: 2, baseKind: 'doors', plate: 2, top: 'vase', shelves: 3, transom: true },
];
const PLATES = ['우리 반 자랑', '작품 전시', '상장 · 트로피', '열쇠'];

function glassTexture(pw, ph, shelves, seed) {
  const rnd = rng(seed), H = 320, Wd = Math.round(Math.max(96, Math.min(256, (pw / ph) * H))), cols = ['#e9c8c4', '#c9dfd0', '#efe0b0', '#c6d6e8', '#d9cfe8', '#f0d2b8'];
  const band = H / shelves; let g = '';
  for (let s = 0; s < shelves; s++) {
    const base = (s + 1) * band - 8; let x = 10;
    while (x < Wd - 36) {
      const k = Math.floor(rnd() * 5), c = cols[Math.floor(rnd() * cols.length)], w = 26 + rnd() * 18, h = band * (0.35 + rnd() * 0.35);
      if (k === 0) g += `<path d="M${x + 4} ${base} h${w - 8} l-4 -${h * 0.35} q${w * 0.55} -${h * 0.2} ${w * 0.1} -${h * 0.65} h-${w * 1.2} q-${w * 0.45} ${h * 0.45} ${w * 0.1} ${h * 0.65} z" fill="${c}"/>`;
      else if (k === 1) g += `<ellipse cx="${x + w / 2}" cy="${base - h * 0.35}" rx="${w / 2}" ry="${h * 0.35}" fill="${c}"/><rect x="${x + w / 2 - 5}" y="${base - h}" width="10" height="${h * 0.4}" fill="${c}"/>`;
      else if (k === 2) { for (let b = 0; b < 3; b++) g += `<rect x="${x}" y="${base - (b + 1) * 11}" width="${w}" height="10" rx="2" fill="${cols[(b + Math.floor(rnd() * 6)) % 6]}"/>`; }
      else if (k === 3) g += `<circle cx="${x + w / 2}" cy="${base - w / 2}" r="${w / 2}" fill="${c}"/><circle cx="${x + w / 2 - 5}" cy="${base - w / 2 - 5}" r="${w / 7}" fill="#fff" opacity=".55"/>`;
      else g += `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" rx="3" fill="${c}" stroke="#b79d7a" stroke-width="3"/><rect x="${x + 6}" y="${base - h + 6}" width="${w - 12}" height="${h - 12}" fill="#f6efe0"/>`;
      x += w + 8 + rnd() * 10;
    }
    g += `<rect x="0" y="${base}" width="${Wd}" height="9" fill="#b9a98c"/><rect x="0" y="${base + 9}" width="${Wd}" height="6" fill="#a89878" opacity=".5"/>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${H}"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dbe9ec"/><stop offset="1" stop-color="#c4d6da"/></linearGradient></defs><rect width="${Wd}" height="${H}" fill="url(#b)"/>${g}` +
    `<polygon points="${Wd * 0.12},${H} ${Wd * 0.34},${H} ${Wd * 0.88},0 ${Wd * 0.66},0" fill="#ffffff" opacity=".34"/><polygon points="${Wd * 0.42},${H} ${Wd * 0.5},${H} ${Wd * 1.04},0 ${Wd * 0.96},0" fill="#ffffff" opacity=".24"/></svg>`, Wd, H);
}

export default async function make({ w: W, d: D, h: H, variant }) {
  const L = LOOKS[variant % LOOKS.length], R = registry(), rnd = rng(3 + variant * 7);
  const Hc = H - 0.14, zf = D / 2 - 0.02, kick = 0.07, baseTop = 0.5, iw = W - 0.04, dn = L.doors, dw = iw / dn;
  const gy0 = baseTop + 0.012, gy1 = Hc - 0.045;
  await R.tex('wood', woodTexture(L.wood, { size: 256, seed: 9 + variant }));
  await R.tex('frame', paintTexture(L.frame, { seed: 15 + variant }));
  await R.tex('base', paintTexture(L.base, { seed: 25 + variant }));
  await R.tex('glass', glassTexture(dw - 0.07, gy1 - gy0 - 0.07, L.shelves, 40 + variant * 7));
  await R.tex('labels', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="96">` + PLATES.map((t, i) => { const x = i * 128;
    return i === 3 ? `<rect x="${x + 36}" y="14" width="58" height="68" rx="8" fill="#e7a3a3" stroke="#c98080" stroke-width="3"/><circle cx="${x + 65}" cy="30" r="6" fill="#fffaf0"/><text x="${x + 65}" y="68" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fffaf0" text-anchor="middle">${t}</text>`
      : `<rect x="${x + 3}" y="14" width="122" height="68" rx="8" fill="#e3c88a"/><rect x="${x + 8}" y="19" width="112" height="58" rx="5" fill="#f4e6bd"/><text x="${x + 64}" y="${t.length > 4 ? 44 : 55}" font-family="WenQuanYi Zen Hei" font-size="${t.length > 4 ? 20 : 25}" fill="#6a5a3a" text-anchor="middle">${t.length > 4 ? t.slice(0, 3) : t}</text>${t.length > 4 ? `<text x="${x + 64}" y="68" font-family="WenQuanYi Zen Hei" font-size="20" fill="#6a5a3a" text-anchor="middle">${t.slice(3)}</text>` : ''}`; }).join('') + '</svg>', 512, 96));
  R.color('steel', P.steel); R.color('rubber', [82, 80, 78]); R.color('kick', P.charcoal, 0.9); R.color('pane', [210, 224, 226]); R.color('inner', P.sand, 0.92);
  R.color('gold', P.brass); R.color('cream', P.cream); R.color('green', P.sage, 0.95); R.color('pot', P.peach); R.color('blue', P.sky); R.color('rose', P.blush); R.color('lilac', P.lilac); R.color('mint', P.mint); R.color('white', P.white);
  const WD = R.id.wood, FR = R.id.frame, BS = R.id.base, ST = R.id.steel;
  // carcass
  for (const sx of [-1, 1]) roundedBox(WD, sx * (W / 2 - 0.0125 - 0.004), kick + (Hc - 0.03 - kick) / 2, -0.01, 0.025, Hc - 0.03 - kick, D - 0.03, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
  roundedBox(WD, 0, Hc - 0.015, 0, W, 0.03, D - 0.01, 0.012, { uv: 0.5, res: 0.18, seg: 2 });                   // top with a rounded edge
  roundedBox(WD, 0, Hc - 0.045, zf - 0.015, iw, 0.03, 0.022, 0.006, { uv: 0.4, res: 0.3, seg: 1 });                   // cornice rail behind the doors
  roundedBox(R.id.kick, 0, kick / 2, -0.01, iw - 0.02, kick, D - 0.075, 0.008, { res: 0.3, seg: 1 });
  roundedBox(R.id.inner, 0, kick + (Hc - 0.03 - kick) / 2, -D / 2 + 0.012, iw, Hc - 0.03 - kick, 0.014, 0.003, { res: 0.3, seg: 1 });
  roundedBox(WD, 0, baseTop - 0.006, -0.01, iw - 0.01, 0.02, D - 0.04, 0.004, { res: 0.3, seg: 1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(R.id.rubber, sx * (W / 2 - 0.05), 0.006, sz * (D / 2 - 0.07), 0.018, 0.012, 8);
  // base: drawers or doors in painted fronts
  const bw = iw / 2, by0 = kick + 0.014, bh = baseTop - 0.016 - by0;
  for (let i = 0; i < 2; i++) { const cx = -iw / 2 + bw * (i + 0.5);
    roundedBox(BS, cx, by0 + bh / 2, zf - 0.009, bw - 0.006, bh, 0.018, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
    roundedBox(BS, cx, by0 + bh / 2, zf + 0.0005, bw - 0.08, bh - 0.07, 0.006, 0.0025, { uv: 0.4, res: 0.3, seg: 1 });
    if (L.baseKind === 'drawers') { handle(ST, cx, by0 + bh * 0.7, zf + 0.003, 0.18, 'x'); roundedBox(ST, cx, by0 + bh * 0.3, zf + 0.0075, 0.116, 0.049, 0.003, 0.0012, { res: 1, seg: 1 }); cell(R.id.labels, cx, by0 + bh * 0.3, zf + 0.0095, 0.108, 0.041, '+z', 1 + i, 4, 1); }
    else { handle(ST, cx + (i ? -1 : 1) * (bw / 2 - 0.04), by0 + bh * 0.62, zf + 0.003, 0.2, 'y'); box(ST, cx + (i ? 1 : -1) * (bw / 2 - 0.004), by0 + bh * 0.8, zf - 0.003, 0.012, 0.05, 0.008); box(ST, cx + (i ? 1 : -1) * (bw / 2 - 0.004), by0 + bh * 0.2, zf - 0.003, 0.012, 0.05, 0.008); }
  }
  if (L.baseKind === 'drawers') roundedBox(BS, 0, by0 + bh / 2, zf - 0.009, 0.006, bh, 0.016, 0.002, { res: 1, seg: 1 });
  // glazed doors
  for (let i = 0; i < dn; i++) {
    const cx = -iw / 2 + dw * (i + 0.5), w = dw - 0.006, y0 = gy0, dh = gy1 - gy0, cy = y0 + dh / 2, st = 0.035, hs = i % 2 === 0 ? -1 : 1;
    for (const sx of [-1, 1]) roundedBox(FR, cx + sx * (w / 2 - st / 2), cy, zf - 0.012, st, dh, 0.024, 0.008, { uv: 0.4, res: 0.3, seg: 1 });
    for (const sy of [-1, 1]) roundedBox(FR, cx, cy + sy * (dh / 2 - st / 2), zf - 0.012, w - 2 * st + 0.012, st, 0.024, 0.008, { uv: 0.4, res: 0.3, seg: 1 });
    box(R.id.pane, cx, cy, zf - 0.0165, w - 2 * st + 0.012, dh - 2 * st + 0.012, 0.006);
    cell(R.id.glass, cx, cy, zf - 0.0135, w - 2 * st, dh - 2 * st, '+z', 0);
    if (L.transom) { const ty = y0 + dh * 0.72; roundedBox(FR, cx, ty, zf - 0.009, w - 2 * st, 0.026, 0.02, 0.007, { res: 0.3, seg: 1 }); }
    if (dn === 3 && i === 1) { /* centre door: slim */ }
    box(ST, cx + hs * (w / 2 - 0.002), y0 + 0.1, zf - 0.003, 0.012, 0.055, 0.008); box(ST, cx + hs * (w / 2 - 0.002), y0 + dh - 0.1, zf - 0.003, 0.012, 0.055, 0.008);
    handle(ST, cx - hs * (w / 2 - st / 2), cy - dh * 0.05, zf + 0.006, 0.17, 'y');
    if (i === dn - 1 || (dn === 3 && i === 1)) { const lx = cx - hs * (w / 2 - st / 2), ly = cy - dh * 0.05 - 0.15; cylinder(ST, lx, ly, zf + 0.0, 0.013, 0.012, { axis: 'z', seg: 12, res: 1 }); box(R.id.kick, lx, ly - 0.002, zf + 0.0062, 0.003, 0.012, 0.003); cell(R.id.labels, lx + 0.02, ly - 0.04, zf + 0.0125, 0.03, 0.035, '+z', 3, 4, 1); }
  }
  // name plate on the cornice, a screw at each end
  roundedBox(ST, 0, Hc - 0.052, zf + 0.004 - 0.0, 0.2, 0.05, 0.004, 0.0015, { res: 1, seg: 1 });
  cell(R.id.labels, 0, Hc - 0.052, zf + 0.0062, 0.19, 0.04, '+z', L.plate, 4, 1);
  // on top
  const ty = Hc;
  if (L.top === 'trophy') {
    const tx = -W / 2 + 0.17; cyl(R.id.gold, tx, ty + 0.012, 0, 0.055, 0.024, 12); cyl(R.id.gold, tx, ty + 0.06, 0, 0.012, 0.075, 8); cyl(R.id.gold, tx, ty + 0.12, 0, 0.045, 0.06, 12); box(R.id.gold, tx + 0.06, ty + 0.125, 0, 0.012, 0.035, 0.012); box(R.id.gold, tx - 0.06, ty + 0.125, 0, 0.012, 0.035, 0.012);
    for (let i = 0; i < 4; i++) box([R.id.rose, R.id.blue, R.id.mint, R.id.cream][i], 0.05 + i * 0.026, ty + 0.06 + (i % 2) * 0.01, 0.0, 0.022, 0.12 - (i % 2) * 0.02, 0.15);
    box(R.id.gold, 0.15, ty + 0.01, 0, 0.026, 0.02, 0.15); cyl(R.id.pot, W / 2 - 0.12, ty + 0.045, 0, 0.045, 0.09, 10); for (let k = 0; k < 5; k++) { const lf = box(R.id.green, W / 2 - 0.12, ty + 0.12, 0, 0.012, 0.07, 0.03); transform(lf, { rotZ: -50 + k * 25, rotY: k * 40, about: [W / 2 - 0.12, ty + 0.09, 0] }); }
  } else if (L.top === 'frames') {
    for (let i = 0; i < 3; i++) { const fx = -W / 2 + 0.18 + i * 0.3, fh = 0.1 + (i % 2) * 0.03; const f = box(R.id.gold, fx, ty + fh / 2 + 0.002, -0.05, 0.19, fh, 0.012); transform(f, { rotX: -12, about: [fx, ty, -0.05] });
      const f2 = box(R.id[['cream', 'rose', 'blue'][i]], fx, ty + fh / 2 + 0.002, -0.0425, 0.16, fh - 0.03, 0.004); transform(f2, { rotX: -12, about: [fx, ty, -0.05] }); }
    cyl(R.id.white, W / 2 - 0.1, ty + 0.035, 0.0, 0.05, 0.07, 10); cyl(R.id.lilac, W / 2 - 0.1, ty + 0.09, 0, 0.012, 0.04, 8); cyl(R.id.lilac, W / 2 - 0.1, ty + 0.12, 0, 0.055, 0.03, 12);
  } else {
    cyl(R.id.blue, -W / 2 + 0.15, ty + 0.045, 0, 0.05, 0.09, 10); cyl(R.id.blue, -W / 2 + 0.15, ty + 0.1, 0, 0.022, 0.02, 8);
    for (let k = 0; k < 4; k++) { const br = box(R.id.green, -W / 2 + 0.15 + (k - 1.5) * 0.02, ty + 0.14, 0, 0.006, 0.09, 0.006); transform(br, { rotZ: (k - 1.5) * 14, about: [-W / 2 + 0.15, ty + 0.1, 0] }); }
    for (let i = 0; i < 4; i++) box([R.id.rose, R.id.mint, R.id.cream, R.id.lilac][i], W / 2 - 0.18, ty + 0.012 + i * 0.024, -0.02, 0.2 - i * 0.02, 0.022, 0.15);
  }
  // back: two battens, hanging cleats and screw heads (the side against the wall)
  for (const yy of [0.35, Hc - 0.3]) { box(WD, 0, yy, -D / 2 + 0.002, iw - 0.04, 0.05, 0.012); for (const sx of [-1, 1]) cylinder(R.id.steel, sx * (iw / 2 - 0.05), yy, -D / 2 - 0.0045, 0.007, 0.004, { axis: 'z', seg: 8, res: 1 }); }
  box(R.id.kick, 0, Hc - 0.13, -D / 2 + 0.002, 0.14, 0.04, 0.012);
  return R.out();
}
