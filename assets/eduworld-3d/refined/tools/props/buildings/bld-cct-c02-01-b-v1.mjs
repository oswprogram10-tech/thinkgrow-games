// 동네 슈퍼마켓 · B · 확장·구조변형
// Retain the original two-storey shop, rooftop gable and wraparound awning while
// giving the storefront the stocked, cared-for character of a Korean corner market.
import { box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const FONT = 'WenQuanYi Zen Hei';
const rgb = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

function cell(material, x, y, z, w, h, facing, col, row, cols, rows) {
  const p = decal(material, x, y, z, w, h, facing);
  const u0 = col / cols, u1 = (col + 1) / cols, v0 = row / rows, v1 = (row + 1) / rows;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

const storefrontArt = `
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e9f1ec"/><stop offset="1" stop-color="#c5dfe0"/></linearGradient></defs>
  <g transform="translate(0 0)">
    <rect width="128" height="128" fill="url(#sky)"/><rect y="91" width="128" height="37" fill="#e8dbc0"/>
    <rect x="5" y="66" width="118" height="6" fill="#aa835d"/><rect x="5" y="99" width="118" height="5" fill="#aa835d"/>
    <rect x="12" y="41" width="20" height="24" rx="3" fill="#d99b73"/><rect x="15" y="36" width="14" height="8" fill="#9e7057"/>
    <circle cx="47" cy="57" r="15" fill="#e7ba63"/><circle cx="74" cy="55" r="16" fill="#8ead72"/><circle cx="101" cy="57" r="14" fill="#d98270"/>
    <circle cx="42" cy="54" r="4" fill="#f5d88b"/><circle cx="80" cy="50" r="4" fill="#c7d69a"/><circle cx="106" cy="52" r="4" fill="#f2b594"/>
    <rect x="10" y="8" width="32" height="20" rx="3" fill="#f8eed4"/><text x="26" y="23" font-family="${FONT}" font-size="12" fill="#795f47" text-anchor="middle">과일</text>
    <path d="M18 0 L34 0 L3 99 L-7 99Z" fill="#fff" opacity=".30"/>
  </g>
  <g transform="translate(128 0)">
    <rect width="128" height="128" fill="url(#sky)"/><rect y="91" width="128" height="37" fill="#e8dbc0"/>
    <rect x="5" y="38" width="118" height="6" fill="#aa835d"/><rect x="5" y="69" width="118" height="6" fill="#aa835d"/><rect x="5" y="99" width="118" height="5" fill="#aa835d"/>
    <rect x="12" y="12" width="23" height="23" rx="3" fill="#f4d8a2"/><rect x="39" y="10" width="22" height="25" rx="3" fill="#d5e4d1"/><rect x="67" y="14" width="18" height="21" rx="3" fill="#e5bec0"/><rect x="91" y="8" width="24" height="27" rx="3" fill="#e8d18e"/>
    <path d="M13 12l10-8 11 8 M40 10l10-8 10 8 M92 8l11-7 11 7" fill="#f8f4e8"/>
    <rect x="16" y="17" width="16" height="12" rx="2" fill="#fff9e9"/><text x="24" y="26" font-family="${FONT}" font-size="7" text-anchor="middle" fill="#728b95">우유</text>
    <path d="M70 11h11v5H70 M94 9h17v3H94" fill="#f7f2df"/>
    <rect x="13" y="47" width="18" height="18" rx="3" fill="#dce7e0"/><rect x="38" y="47" width="20" height="18" rx="3" fill="#e7c69e"/><rect x="65" y="47" width="18" height="18" rx="3" fill="#b8d1dc"/><rect x="90" y="47" width="24" height="18" rx="3" fill="#d9b8a7"/>
    <rect x="11" y="78" width="26" height="18" rx="3" fill="#d98f74"/><rect x="43" y="78" width="20" height="18" rx="3" fill="#8eac78"/><rect x="69" y="78" width="22" height="18" rx="3" fill="#e2bd66"/><rect x="97" y="78" width="19" height="18" rx="3" fill="#9cb8c5"/>
    <path d="M18 0 L34 0 L3 99 L-7 99Z" fill="#fff" opacity=".30"/>
  </g>`;

const signArtwork = `
  <rect width="512" height="128" rx="13" fill="#577f78"/><rect x="7" y="7" width="498" height="114" rx="10" fill="none" stroke="#f8f0dd" stroke-width="5"/>
  <path d="M32 42h58l-7 13H39z M39 58h44v35H39z M45 61v29 M57 61v29 M70 61v29" fill="#f8f0dd" stroke="#f8f0dd" stroke-width="3"/>
  <text x="296" y="73" font-family="${FONT}" font-size="58" font-weight="bold" fill="#fff8e9" text-anchor="middle">동네 슈퍼</text>
  <text x="296" y="106" font-family="${FONT}" font-size="21" fill="#f4dfb8" text-anchor="middle">식품 · 과일 · 생활용품</text>
  <g transform="translate(0 128)"><rect width="128" height="128" fill="#f6f0dc"/><rect x="5" y="5" width="118" height="118" rx="12" fill="none" stroke="#739b7a" stroke-width="5"/><text x="64" y="70" font-family="${FONT}" font-size="31" fill="#547958" text-anchor="middle">영업중</text><text x="64" y="100" font-family="${FONT}" font-size="14" fill="#547958" text-anchor="middle">08:00~22:00</text></g>
  <g transform="translate(128 128)"><rect width="128" height="128" fill="#fbf5e8"/><rect x="5" y="5" width="118" height="118" rx="9" fill="none" stroke="#91a8ad" stroke-width="5"/><text x="64" y="79" font-family="${FONT}" font-size="36" fill="#526979" text-anchor="middle">12-3</text></g>
  <g transform="translate(256 128)"><rect width="128" height="128" fill="#e9c56c"/><rect x="5" y="5" width="118" height="118" rx="9" fill="none" stroke="#fff5d8" stroke-width="5"/><text x="64" y="57" font-family="${FONT}" font-size="22" fill="#725a3c" text-anchor="middle">오늘</text><text x="64" y="88" font-family="${FONT}" font-size="27" font-weight="bold" fill="#725a3c" text-anchor="middle">특가</text></g>
  ${[['사과', 384, 128], ['과일', 448, 128], ['재활용', 384, 192], ['우유', 448, 192]].map(([text, x, y]) => `<g transform="translate(${x} ${y})"><rect width="64" height="64" fill="${hex(P.cream)}"/><rect x="3" y="3" width="58" height="58" rx="6" fill="none" stroke="${hex(P.teal)}" stroke-width="3"/><text x="32" y="40" font-family="${FONT}" font-size="${text.length > 2 ? 17 : 22}" fill="${hex(P.charcoal)}" text-anchor="middle">${text}</text></g>`).join('')}`;

export default async function make(row) {
  const { w, d, h } = row, ex = row.entrance?.x ?? -0.1375, ez = row.entrance?.z ?? 1.9156;
  const materials = [], textures = [], M = {};
  const solid = (name, c) => { M[name] = materials.push({ name, color: rgb(c) }) - 1; };
  const textured = (name, tex) => { textures.push(tex); M[name] = materials.push({ name, texture: textures.length - 1 }) - 1; };

  textured('plaster', await plasterTexture(P.cream, { seed: 204, size: 256 }));
  textured('roofTile', await roofTexture(P.navy, { rows: 6, seed: 207, size: 256 }));
  textured('glass', await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 208, size: 128 }));
  const awningSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="64">${Array.from({ length: 8 }, (_, i) => `<rect x="${i * 32}" y="0" width="33" height="64" fill="${hex(i % 2 ? P.ivory : P.clay)}"/>`).join('')}</svg>`;
  textured('awningCloth', await drawing(awningSvg, 256, 64));
  textured('signs', await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signArtwork}</svg>`, 512, 256));
  textured('shopWindows', await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">${storefrontArt}</svg>`, 256, 128));

  for (const [name, c] of Object.entries({
    ivory: P.ivory, trim: P.cream, base: P.warmGrey, concrete: P.sand,
    terracotta: P.clay, clayLight: P.peach, teal: P.teal.map((v) => v * 0.68), tealLight: P.teal,
    wood: WOODS.oak.base, woodLight: WOODS.pine.base, metal: P.steel, darkMetal: P.charcoal,
    dark: P.charcoal.map((v) => v * 0.8), cream: P.cream, lamp: P.butter, leaf: P.sage.map((v) => v * 0.70),
    leafLight: P.sage, pot: P.clay, red: P.blush, orange: P.peach,
    fruitGreen: P.sage.map((v) => v * 0.85), fruitYellow: P.butter, fruitRed: P.clay,
    carton: P.sand, blue: P.sky, bin: P.teal.map((v) => v * 0.72), white: P.white,
    roofDeck: P.teal.map((v) => v * 0.76),
    mint: P.mint,
  })) solid(name, c);

  const B = (m, x, y, z, bw, bh, bd, opt) => box(M[m] ?? m, x, y, z, bw, bh, bd, opt);
  const R = (m, x, y, z, bw, bh, bd, r = 0.018) => roundedBox(M[m] ?? m, x, y, z, bw, bh, bd, r, { seg: 1, res: 10, uv: 1 });
  const C = (m, x, y, z, r, len, opt = {}) => cylinder(M[m] ?? m, x, y, z, r, len, { seg: 8, res: 0.25, ...opt });
  const F = (m, x, y, z, fw, fh, face = '+z') => decal(M[m] ?? m, x, y, z, fw, fh, face);
  const zf = ez, zb = -ez, wallW = w - 0.44;

  // Main cream two-storey block and stone foundation.
  B('plaster', 0, 2.31, 0, wallW, 4.18, 2 * ez, { uv: 2.4, res: 0.95 });
  B('base', 0, 0.13, 0, wallW + 0.12, 0.26, 2 * ez + 0.12, { uv: 1.4 });
  B('concrete', 0, 0.025, 0, wallW + 0.18, 0.05, 2 * ez + 0.18, { uv: 1 });
  // A light floor-line belt and corner trims make the two-storey massing legible.
  B('trim', 0, 2.76, 0, wallW + 0.08, 0.12, 2 * ez + 0.08);
  for (const x of [-wallW / 2 + 0.08, wallW / 2 - 0.08]) {
    B('ivory', x, 3.58, zf + 0.018, 0.08, 1.56, 0.06);
    B('ivory', x, 3.58, zb - 0.018, 0.08, 1.56, 0.06);
  }

  // Broad terracotta shop canopy around the first-floor line, matching the original wrap.
  const awY = 2.61, awD = d / 2 - zf, awAngle = 10 * Math.PI / 180;
  const slopedDepth = (awD - 0.05 * Math.sin(awAngle)) / Math.cos(awAngle);
  const awning = B('awningCloth', 0, 0, 0, w, 0.05, slopedDepth, { uv: 2.2 });
  transform(awning, { rotX: 10, move: [0, awY, zf + awD / 2] });
  B('terracotta', 0, awY - 0.13, d / 2 - 0.035, w, 0.20, 0.07);
  // Striped fabric on the fascia; its image gives the long, readable shop awning edge.
  B('awningCloth', 0, awY - 0.13, d / 2 - 0.008, w - 0.04, 0.16, 0.012, { uv: 2.2 });
  for (const s of [-1, 1]) {
    B('awningCloth', s * (w / 2 - 0.10), awY, 0, 0.20, 0.06, 2 * ez, { uv: 2.2 });
    B('terracotta', s * (w / 2 - 0.06), awY - 0.13, 0, 0.12, 0.20, 2 * ez - 0.06);
    B('wood', s * (w / 2 - 0.30), 1.265, zf + 0.32, 0.10, 2.53, 0.10);
    B('woodLight', s * (w / 2 - 0.30), 2.55, zf + 0.32, 0.16, 0.12, 0.16);
    B('woodLight', s * (w / 2 - 0.30), 0.06, zf + 0.32, 0.17, 0.12, 0.17);
  }

  // Flat roof deck and low cream parapet preserve the rooftop silhouette.
  B('roofDeck', 0, 4.43, 0, w - 0.20, 0.12, d - 0.20);
  const parapetY = 4.53, parapetH = 0.18, edge = 0.12;
  for (const s of [-1, 1]) {
    B('trim', 0, parapetY, s * (d / 2 - edge / 2), w, parapetH, edge);
    B('trim', s * (w / 2 - edge / 2), parapetY, 0, edge, parapetH, d - 2 * edge);
    B('base', 0, parapetY + 0.10, s * (d / 2 - edge / 2), w, 0.035, edge);
    B('base', s * (w / 2 - edge / 2), parapetY + 0.10, 0, edge, 0.035, d - 2 * edge);
  }

  // Raised rooftop room with its original side gables, kept within the catalog height.
  const shedW = 2.35, shedD = 1.58, shedZ = -0.10, eaveY = 4.94, slab = 0.05;
  B('plaster', 0, (4.49 + eaveY) / 2, shedZ, shedW, eaveY - 4.49, shedD, { uv: 1.2 });
  const roofRun = shedD / 2;
  let rise = h - eaveY;
  for (let i = 0; i < 5; i++) rise = h - eaveY - (slab / 2) * (roofRun / Math.hypot(roofRun, rise));
  prism(M.roofTile, M.plaster, 0, eaveY, shedZ, shedW, shedD, rise, { ridge: 'x', slab, uv: 0.8, res: 0.55 });
  R('darkMetal', 0, h - 0.02, shedZ, shedW + 0.05, 0.04, 0.08, 0.016);
  // Louver vent mounted directly on the right gable end.
  F('glass', shedW / 2 + 0.003, 5.20, shedZ, 0.35, 0.24, '+x');
  for (const z of [shedZ - 0.20, shedZ + 0.20]) B('ivory', shedW / 2 + 0.015, 5.20, z, 0.035, 0.29, 0.045);
  for (const y of [5.07, 5.20, 5.33]) B('ivory', shedW / 2 + 0.025, y, shedZ, 0.035, 0.035, 0.42);

  // Roof water tank on a short service stand and two compact exhaust vents.
  const tankX = 2.18, tankZ = -1.55, tankBase = 4.49;
  B('metal', tankX, tankBase + 0.12, tankZ, 0.62, 0.06, 0.58);
  for (const x of [tankX - 0.24, tankX + 0.24]) B('metal', x, tankBase + 0.05, tankZ, 0.04, 0.10, 0.48);
  C('blue', tankX, tankBase + 0.49, tankZ, 0.30, 0.68, { seg: 10, res: 0.2, bevel: 0.018 });
  C('white', tankX, tankBase + 0.855, tankZ, 0.31, 0.05, { seg: 10, res: 0.2 });
  C('metal', tankX, tankBase + 0.93, tankZ, 0.055, 0.10, { seg: 8, res: 0.05 });
  for (const y of [tankBase + 0.35, tankBase + 0.66]) C('metal', tankX, y, tankZ, 0.301, 0.025, { seg: 10, res: 1, caps: false });
  C('metal', tankX + 0.27, tankBase + 0.12, tankZ + 0.13, 0.025, 0.24, { seg: 8, res: 1 });
  for (const [x, z, ht] of [[-1.75, -1.48, 0.38], [1.40, -0.85, 0.30]]) {
    C('darkMetal', x, 4.49 + ht / 2, z, 0.055, ht, { seg: 8, res: 0.1 });
    B('metal', x, 4.49 + ht, z, 0.17, 0.035, 0.17);
  }

  // Front ground-floor shop window bays with vivid stocked displays, frames and deep sills.
  function frontWindow(x, index, ww = 1.50, wh = 1.18, cy = 1.38) {
    const zPane = zf + 0.025, zFrame = zf + 0.065, t = 0.075;
    cell(M.shopWindows, x, cy, zPane, ww, wh, '+z', index, 0, 2, 1);
    B('ivory', x - ww / 2 - t / 2, cy, zFrame, t, wh + 0.13, 0.15);
    B('ivory', x + ww / 2 + t / 2, cy, zFrame, t, wh + 0.13, 0.15);
    B('ivory', x, cy + wh / 2 + t / 2, zFrame, ww + 2 * t, t, 0.15);
    B('ivory', x, cy - wh / 2 - t / 2, zFrame, ww + 2 * t, t, 0.15);
    B('trim', x, cy, zFrame + 0.035, 0.045, wh, 0.04);
    B('ivory', x, cy + wh / 2 + 0.17, zf + 0.09, ww + 0.20, 0.12, 0.20);
    B('base', x, cy - wh / 2 - t - 0.0175, zf + 0.075, ww + 0.24, 0.035, 0.20);
    B('mint', x, 0.47, zf + 0.025, ww + 0.09, 0.30, 0.07);
    B('ivory', x, 0.30, zf + 0.035, ww + 0.16, 0.035, 0.09);
    for (const dx of [-ww / 3, ww / 3]) B('tealLight', x + dx, 0.47, zf + 0.068, 0.025, 0.27, 0.015);
    B('metal', x, cy + wh / 2 + 0.27, zf + 0.045, ww + 0.12, 0.13, 0.13);
    for (let i = 0; i < 5; i++) B('metal', x - ww / 2 + 0.12 + i * (ww - 0.24) / 4, cy + wh / 2 + 0.27, zf + 0.12, 0.018, 0.09, 0.02);
  }
  frontWindow(-2.00, 0, 1.48);
  frontWindow(1.78, 1, 1.62);

  // Main entrance exactly at the catalog point, with glazed door, push bar, light and two shallow steps.
  const doorW = 0.94, doorH = 2.08, doorBottom = 0.13, doorY = doorBottom + doorH / 2, doorZ = zf + 0.085;
  B('ivory', ex - doorW / 2 - 0.075, doorY + 0.025, zf + 0.045, 0.12, doorH + 0.15, 0.10);
  B('ivory', ex + doorW / 2 + 0.075, doorY + 0.025, zf + 0.045, 0.12, doorH + 0.15, 0.10);
  B('ivory', ex, doorBottom + doorH + 0.10, zf + 0.045, doorW + 0.27, 0.12, 0.10);
  B('teal', ex, doorY, doorZ, doorW, doorH, 0.10);
  F('glass', ex, 1.63, doorZ + 0.055, 0.58, 0.78);
  B('ivory', ex, 1.63, doorZ + 0.075, 0.04, 0.82, 0.035);
  B('ivory', ex, 1.63, doorZ + 0.075, 0.62, 0.04, 0.035);
  B('darkMetal', ex, 0.42, doorZ + 0.06, doorW - 0.12, 0.20, 0.025);
  C('metal', ex + 0.25, 1.04, doorZ + 0.105, 0.018, 0.43, { axis: 'x', seg: 8, res: 1 });
  B('metal', ex + 0.08, 1.04, doorZ + 0.095, 0.025, 0.03, 0.045);
  B('metal', ex + 0.43, 1.04, doorZ + 0.095, 0.025, 0.03, 0.045);
  R('concrete', ex, 0.12, zf + 0.20, 1.25, 0.16, 0.27, 0.015);
  R('ivory', ex, 0.04, zf + 0.34, 1.38, 0.08, 0.17, 0.01);
  cell(M.signs, ex - 0.29, 1.78, zf + 0.143, 0.30, 0.27, '+z', 0, 1, 4, 2);
  B('ivory', ex - doorW / 2 - 0.30, 2.20, zf + 0.015, 0.29, 0.23, 0.10);
  cell(M.signs, ex - doorW / 2 - 0.30, 2.20, zf + 0.067, 0.25, 0.19, '+z', 1, 1, 4, 2);
  B('darkMetal', ex + doorW / 2 + 0.25, 1.96, zf + 0.06, 0.035, 0.04, 0.08);
  B('lamp', ex + doorW / 2 + 0.25, 1.84, zf + 0.12, 0.12, 0.16, 0.12);

  // Tall upper-floor windows keep the original three-window rhythm.
  function upperWindow(x, width = 1.08, height = 0.84, cy = 3.79) {
    const zPane = zf + 0.024, zFrame = zf + 0.058, t = 0.065;
    F('glass', x, cy, zPane, width, height);
    B('ivory', x - width / 2 - t / 2, cy, zFrame, t, height + 0.12, 0.13);
    B('ivory', x + width / 2 + t / 2, cy, zFrame, t, height + 0.12, 0.13);
    B('ivory', x, cy + height / 2 + t / 2, zFrame, width + 2 * t, t, 0.13);
    B('ivory', x, cy - height / 2 - t / 2, zFrame, width + 2 * t, t, 0.13);
    B('trim', x, cy, zFrame + 0.03, 0.035, height, 0.035);
    B('ivory', x, cy + height / 2 + 0.15, zf + 0.09, width + 0.17, 0.10, 0.20);
    B('base', x, cy - height / 2 - t - 0.016, zf + 0.07, width + 0.20, 0.032, 0.18);
  }
  for (const x of [-2.00, 0.00, 2.00]) upperWindow(x);

  // An upstairs resident's flower box, mounted to the wall beneath the left sill.
  R('wood', -2.00, 3.15, zf + 0.16, 0.98, 0.18, 0.24, 0.025);
  for (const x of [-2.35, -1.65]) B('darkMetal', x, 3.04, zf + 0.09, 0.045, 0.22, 0.23);
  for (const [i, x] of [-2.30, -2.00, -1.70].entries()) {
    R('leaf', x, 3.28, zf + 0.16, 0.30, 0.20, 0.23, 0.075);
    C(i % 2 ? 'red' : 'lamp', x, 3.40, zf + 0.18, 0.055, 0.035, { seg: 8, res: 1 });
  }

  // Signboard follows the original central position between the shop awning and upper windows.
  const signX = ex, signY = 3.00, signW = 2.88, signH = 0.66, signZ = zf + 0.11;
  R('wood', signX, signY, signZ, signW + 0.16, signH + 0.15, 0.13, 0.035);
  R('teal', signX, signY, signZ + 0.075, signW + 0.07, signH + 0.06, 0.04, 0.015);
  cell(M.signs, signX, signY, signZ + 0.101, signW, signH, '+z', 0, 0, 1, 2);
  for (const x of [signX - signW * 0.36, signX + signW * 0.36]) {
    B('darkMetal', x, signY, zf + 0.025, 0.07, 0.09, 0.18);
    B('metal', x, signY - 0.43, signZ - 0.035, 0.045, 0.38, 0.035);
    C('lamp', x, signY - 0.22, signZ + 0.10, 0.045, 0.08, { axis: 'z', seg: 8, res: 0.05 });
  }

  // Side elevations: framed windows, a practical AC condenser and utility pipework.
  function sideWindow(side, z, cy, ww, hh) {
    const xPane = side * (wallW / 2 + 0.025), xFrame = side * (wallW / 2 + 0.065), t = 0.065;
    F('glass', xPane, cy, z, ww, hh, side > 0 ? '+x' : '-x');
    for (const sz of [-1, 1]) B('ivory', xFrame, cy, z + sz * (ww / 2 + t / 2), 0.15, hh + 0.12, t);
    for (const sy of [-1, 1]) B('ivory', xFrame, cy + sy * (hh / 2 + t / 2), z, 0.15, t, ww + 2 * t);
    B('trim', side * (wallW / 2 + 0.08), cy, z, 0.035, hh, 0.035);
    B('ivory', side * (wallW / 2 + 0.10), cy - hh / 2 - 0.10, z, 0.20, 0.07, ww + 0.18);
  }
  sideWindow(1, -0.75, 1.43, 0.92, 0.91);
  sideWindow(-1, -0.55, 1.43, 0.92, 0.91);
  sideWindow(1, -0.35, 3.65, 0.90, 0.78);
  sideWindow(-1, -0.35, 3.65, 0.90, 0.78);
  // Bracket-mounted outdoor unit on the right wall.
  R('metal', wallW / 2 + 0.08, 1.91, 0.65, 0.16, 0.46, 0.68, 0.018);
  B('white', wallW / 2 + 0.15, 1.91, 0.65, 0.02, 0.42, 0.62);
  C('darkMetal', wallW / 2 + 0.175, 1.91, 0.65, 0.15, 0.03, { axis: 'x', seg: 10, res: 0.2 });
  for (let i = 0; i < 4; i++) B('metal', wallW / 2 + 0.20, 1.73 + i * 0.12, 0.65, 0.018, 0.018, 0.47);
  B('metal', wallW / 2 + 0.10, 1.64, 0.65, 0.22, 0.04, 0.76);
  // A narrow two-plank bench sits under the side awning, beside the shop window.
  for (const x of [wallW / 2 + 0.065, wallW / 2 + 0.15]) R('wood', x, 0.45, 0.66, 0.07, 0.055, 1.0, 0.012);
  for (const z of [0.25, 1.07]) {
    B('darkMetal', wallW / 2 + 0.11, 0.21, z, 0.06, 0.42, 0.07);
    B('darkMetal', wallW / 2 + 0.11, 0.025, z, 0.16, 0.05, 0.10);
  }
  for (const y of [0.65, 0.80]) B('woodLight', wallW / 2 + 0.025, y, 0.66, 0.05, 0.11, 0.98);
  // A long downpipe follows the front-right corner and bends into the paving.
  C('darkMetal', wallW / 2 + 0.02, 1.36, zf - 0.06, 0.035, 2.55, { seg: 8, res: 0.25 });
  C('darkMetal', wallW / 2 - 0.04, 0.10, zf - 0.14, 0.035, 0.23, { axis: 'x', seg: 8, res: 0.08 });
  for (const y of [0.65, 1.45, 2.25]) B('metal', wallW / 2 + 0.02, y, zf - 0.06, 0.10, 0.035, 0.045);

  // Back service door, two high windows and an alley tap/meter make the rear feel finished.
  const backX = 1.05, backZ = zb - 0.055;
  B('ivory', backX - 0.48, 1.13, zb - 0.04, 0.10, 2.18, 0.08);
  B('ivory', backX + 0.48, 1.13, zb - 0.04, 0.10, 2.18, 0.08);
  B('ivory', backX, 2.17, zb - 0.04, 1.06, 0.10, 0.08);
  B('teal', backX, 1.12, backZ, 0.86, 1.96, 0.07);
  F('glass', backX, 1.64, backZ - 0.039, 0.43, 0.48, '-z');
  B('metal', backX - 0.25, 1.05, backZ - 0.045, 0.025, 0.08, 0.025);
  B('concrete', backX, 0.06, zb - 0.16, 1.12, 0.12, 0.24);
  function rearWindow(x, y, ww, hh) {
    const zp = zb - 0.025, zf2 = zb - 0.07, t = 0.06;
    F('glass', x, y, zp, ww, hh, '-z');
    B('ivory', x - ww / 2 - t / 2, y, zf2, t, hh + 0.11, 0.15);
    B('ivory', x + ww / 2 + t / 2, y, zf2, t, hh + 0.11, 0.15);
    B('ivory', x, y - hh / 2 - t / 2, zf2, ww + 2 * t, t, 0.15);
    B('ivory', x, y + hh / 2 + t / 2, zf2, ww + 2 * t, t, 0.15);
    B('trim', x, y, zf2 - 0.035, 0.035, hh, 0.035);
  }
  rearWindow(-1.40, 3.65, 1.05, 0.80);
  rearWindow(0.30, 3.65, 1.05, 0.80);
  R('bin', -1.75, 0.37, zb - 0.13, 0.48, 0.74, 0.38, 0.022);
  B('metal', -1.75, 0.77, zb - 0.13, 0.51, 0.06, 0.41);
  B('white', -1.75, 0.80, zb - 0.10, 0.29, 0.025, 0.025);
  C('metal', -0.85, 1.05, zb - 0.055, 0.11, 0.06, { axis: 'z', seg: 8, res: 0.05 });
  B('metal', -0.85, 1.05, zb - 0.015, 0.14, 0.14, 0.04);

  // Numbered drain collars, roof gutter corners and small service details.
  for (const x of [-w / 2 + 0.18, w / 2 - 0.18]) {
    B('base', x, 4.62, 0, 0.16, 0.08, 0.16);
    C('metal', x, 3.50, x > 0 ? 1.70 : -1.70, 0.028, 2.05, { seg: 8, res: 0.25 });
    C('metal', x + (x > 0 ? 0.055 : -0.055), 4.50, x > 0 ? 1.70 : -1.70, 0.028, 0.17, { axis: 'x', seg: 8, res: 1 });
  }

  // Street furniture: produce crates and apples, a little sale board, recycling bin and leafy pots.
  const crateZ = zf + 0.19;
  B('wood', -2.57, 0.20, crateZ, 0.52, 0.40, 0.37);
  B('woodLight', -2.57, 0.43, crateZ, 0.56, 0.06, 0.41);
  B('wood', -1.99, 0.16, crateZ + 0.04, 0.42, 0.32, 0.34);
  B('woodLight', -1.99, 0.345, crateZ + 0.04, 0.46, 0.05, 0.38);
  for (const y of [0.10, 0.23, 0.36]) B('woodLight', -2.57, y, crateZ + 0.19, 0.52, 0.035, 0.025);
  for (const y of [0.08, 0.18, 0.28]) B('woodLight', -1.99, y, crateZ + 0.215, 0.42, 0.025, 0.025);
  cell(M.signs, -2.57, 0.25, crateZ + 0.207, 0.23, 0.16, '+z', 6, 2, 8, 4);
  cell(M.signs, -1.99, 0.20, crateZ + 0.232, 0.21, 0.15, '+z', 7, 2, 8, 4);
  for (const [x, m] of [[-2.75, 'fruitRed'], [-2.57, 'fruitYellow'], [-2.39, 'fruitGreen'], [-2.20, 'fruitRed'], [-2.02, 'fruitGreen'], [-1.86, 'fruitYellow']]) {
    C(m, x, x < -2.3 ? 0.50 : 0.41, crateZ, 0.075, 0.09, { seg: 8, res: 0.08 });
  }
  // Sidewalk sale easel uses the third tile of the sign atlas.
  B('wood', 0.67, 0.49, zf + 0.32, 0.47, 0.66, 0.09);
  B('ivory', 0.67, 0.55, zf + 0.377, 0.40, 0.47, 0.025);
  cell(M.signs, 0.67, 0.55, zf + 0.393, 0.40, 0.47, '+z', 2, 1, 4, 2);
  for (const x of [0.49, 0.85]) B('wood', x, 0.25, zf + 0.34, 0.055, 0.50, 0.08);
  R('bin', 2.28, 0.29, zf + 0.20, 0.44, 0.58, 0.40, 0.018);
  B('metal', 2.28, 0.60, zf + 0.20, 0.46, 0.07, 0.42);
  B('darkMetal', 2.28, 0.60, zf + 0.41, 0.26, 0.025, 0.015);
  cell(M.signs, 2.28, 0.31, zf + 0.402, 0.28, 0.22, '+z', 6, 3, 8, 4);
  function potPlant(x, z, scale = 1) {
    C('pot', x, 0.14 * scale, z, 0.13 * scale, 0.28 * scale, { seg: 8, res: 0.08 });
    B('wood', x, 0.285 * scale, z, 0.26 * scale, 0.035 * scale, 0.26 * scale);
    for (const [dx, dy, dz, s] of [[0, 0.48, 0, 0.26], [-0.10, 0.41, 0.02, 0.20], [0.10, 0.40, -0.02, 0.21], [0, 0.57, 0.03, 0.18]]) {
      R(s > 0.22 ? 'leaf' : 'leafLight', x + dx * scale, dy * scale, z + dz * scale, s * scale, 0.23 * scale, s * scale, 0.06 * scale);
    }
  }
  potPlant(2.78, zf + 0.29, 0.92);
  potPlant(-2.88, zf + 0.29, 0.78);

  return { materials, textures, bake: { rays: 48, far: 0.7, strength: 0.42 } };
}
