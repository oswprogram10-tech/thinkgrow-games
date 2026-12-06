// bld005 bundle (science facilities 287-290): the shared walled-yard research shed. Each original is a floor slab,
// a back wall with three windows, two full-depth side walls, a roof over the back strip only (gable or flat) and an
// open yard in front holding the lab's equipment, with a door frame at the front left. This keeps that massing and
// adds the street detail: front railing fence, door with canopy/light/steps, Korean signboard, number plate,
// back windows with things behind them, grilles, AC unit, gutters and drainpipes, plants, bin, bench, bicycle.
import { box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, glassTexture, concreteTexture, brickTexture, drawing } from '../../style.mjs';

export const rgba = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const ink = (c) => `rgb(${c.map(Math.round).join(',')})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// ---- one 512 px atlas for the whole bundle (signs, window scenes, plates, labels)
export const REG = {
  sign287: [0, 0, 512, 64], sign288: [0, 64, 512, 64], sign289: [0, 128, 512, 64], sign290: [0, 192, 512, 64],
  winInsect: [0, 256, 128, 128], winSea: [128, 256, 128, 128], winFerm: [256, 256, 128, 128], winCryo: [384, 256, 128, 128],
  plate287: [0, 384, 128, 40], plate288: [128, 384, 128, 40], plate289: [256, 384, 128, 40], plate290: [384, 384, 128, 40],
  welcome: [0, 424, 128, 24], staff: [128, 424, 128, 24], tankA: [256, 424, 128, 24], tankB: [384, 424, 128, 24],
  net: [0, 448, 128, 64], ln2: [128, 448, 128, 64], notice: [256, 448, 128, 64], fishPoster: [384, 448, 128, 64],
};
function atlasSvg() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const F = 'WenQuanYi Zen Hei';
  const t = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" font-family="${F}" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${s}</text>`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${c.ivory}"/>`;
  // signboards 512x64: frame, icon, name
  const sign = (y, bg, fg, rim, name, sub, icon) => {
    s += `<rect x="0" y="${y}" width="512" height="64" fill="${rim}"/><rect x="5" y="${y + 5}" width="502" height="54" rx="6" fill="${bg}"/>`;
    s += icon(46, y + 32) + t(286, y + 41, name, 34, fg, 'font-weight="bold"') + t(286, y + 58, sub, 11, fg, 'opacity=".85"');
  };
  const leafBug = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="22" fill="${c.ivory}"/><path d="M${x - 14} ${y + 8}q14-30 30-14q-12 18-30 14z" fill="${c.sage}"/><ellipse cx="${x - 2}" cy="${y - 4}" rx="6" ry="9" fill="${c.clay}"/><path d="M${x - 2} ${y - 13}l-6-7m6 7 6-7" stroke="${c.charcoal}" stroke-width="2"/>`;
  const fish = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="22" fill="${c.ivory}"/><path d="M${x - 14} ${y}q12-12 24 0q-12 12-24 0zm24 0 8-7v14z" fill="${c.peach}"/><circle cx="${x - 7}" cy="${y - 2}" r="2" fill="${c.navy}"/>`;
  const flask = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="22" fill="${c.ivory}"/><path d="M${x - 5} ${y - 15}h10v9l9 16q2 5-4 5h-20q-6 0-4-5l9-16z" fill="${c.butter}" stroke="${c.clay}" stroke-width="2"/><circle cx="${x - 3}" cy="${y + 7}" r="3" fill="${c.ivory}"/><circle cx="${x + 4}" cy="${y + 2}" r="2" fill="${c.ivory}"/>`;
  const flake = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="22" fill="${c.ivory}"/><path d="M${x} ${y - 15}v30M${x - 13} ${y - 8}l26 16M${x - 13} ${y + 8}l26-16" stroke="${c.sky}" stroke-width="4" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="4" fill="${c.navy}"/>`;
  sign(0, c.sage, ink(mix(P.navy, P.charcoal, 0.4)), c.ivory, '곤충 사육 연구동', 'INSECT REARING LAB · 과학마을', leafBug);
  sign(64, c.teal, c.ivory, c.sky, '해양 생물 배양 연구동', 'MARINE CULTURE LAB · 과학마을', fish);
  sign(128, c.clay, c.ivory, c.butter, '미생물 발효 파일럿동', 'FERMENTATION PILOT PLANT · 과학마을', flask);
  sign(192, c.navy, c.ivory, c.sky, '유전자원 냉동보존동', 'GENE BANK CRYO STORE · 과학마을', flake);
  // window scenes 128x128: room behind the glass, curtains at the sides, a reflection streak
  const win = (x, wall, inner) => {
    s += `<rect x="${x}" y="256" width="128" height="128" fill="${wall}"/>` + inner;
    s += `<rect x="${x}" y="256" width="14" height="128" fill="${c.ivory}"/><rect x="${x + 114}" y="256" width="14" height="128" fill="${c.ivory}"/>`;
    s += `<path d="M${x + 24} 256h22l-40 128h-6z" fill="#fff" opacity=".22"/><rect x="${x}" y="256" width="128" height="10" fill="${c.sky}" opacity=".5"/>`;
  };
  let a = '';
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const X = 20 + i * 30, Y = 286 + r * 44; a += `<rect x="${X}" y="${Y}" width="24" height="30" fill="${c.sky}" stroke="${c.steel}" stroke-width="2"/><path d="M${X + 4} ${Y + 28}q6-18 8-4q4-16 8 4z" fill="${c.sage}"/><circle cx="${X + 12}" cy="${Y + 10}" r="3" fill="${c.clay}"/>`; }
  a += `<rect x="14" y="316" width="100" height="4" fill="${c.oak || ink(WOODS.oak.base)}"/><rect x="14" y="360" width="100" height="4" fill="${ink(WOODS.oak.base)}"/>`;
  win(0, ink(mix(P.butter, P.ivory, 0.4)), a);
  a = '';
  for (let r = 0; r < 2; r++) { const Y = 280 + r * 48; a += `<rect x="16" y="${Y}" width="96" height="38" fill="${c.teal}" stroke="${c.steel}" stroke-width="3"/>`; for (let k = 0; k < 3; k++) a += `<path d="M${26 + k * 28} ${Y + 14 + (k % 2) * 10}q8-7 16 0q-8 7-16 0zm16 0 6-5v10z" fill="${k % 2 ? c.butter : c.peach}"/>`; a += `<path d="M20 ${Y + 34}q20-6 40 0t48 0" stroke="${c.sage}" stroke-width="3" fill="none"/>`; }
  win(128, ink(mix(P.sky, P.ivory, 0.5)), a);
  a = '';
  for (let i = 0; i < 4; i++) { const X = 278 + i * 22; a += `<path d="M${X} 300h8v10l7 14q2 6-3 6h-16q-5 0-3-6l7-14z" fill="${[c.butter, c.peach, c.mint, c.blush][i]}" stroke="${c.steel}" stroke-width="2"/>`; }
  a += `<rect x="270" y="330" width="100" height="5" fill="${ink(WOODS.oak.base)}"/><rect x="282" y="342" width="36" height="34" rx="4" fill="${c.steel}"/><rect x="288" y="348" width="24" height="12" fill="${c.mint}"/><circle cx="345" cy="358" r="14" fill="${c.clay}"/><rect x="337" y="340" width="16" height="6" fill="${ink(WOODS.walnut.base)}"/>`;
  win(256, ink(mix(P.peach, P.ivory, 0.5)), a);
  a = '';
  for (let i = 0; i < 3; i++) { const X = 400 + i * 32; a += `<rect x="${X}" y="276" width="26" height="100" fill="${c.white}" stroke="${c.steel}" stroke-width="2"/>`; for (let k = 0; k < 5; k++) a += `<rect x="${X + 4}" y="${282 + k * 19}" width="18" height="12" fill="${[c.sky, c.mint, c.lilac, c.butter, c.blush][(k + i) % 5]}"/>`; }
  win(384, ink(mix(P.mint, P.ivory, 0.5)), a);
  // road-name plates (blue, white text) 128x40
  const plate = (x, name, no) => { s += `<rect x="${x}" y="384" width="128" height="40" rx="5" fill="${c.navy}"/><rect x="${x + 3}" y="387" width="122" height="34" rx="4" fill="none" stroke="${c.ivory}" stroke-width="2"/>` + t(x + 50, 412, name, 17, c.ivory) + t(x + 103, 413, no, 20, c.ivory, 'font-weight="bold"'); };
  plate(0, '과학길', '21'); plate(128, '과학길', '23'); plate(256, '과학길', '25'); plate(384, '과학길', '27');
  const strip = (x, bg, fg, txt) => { s += `<rect x="${x}" y="424" width="128" height="24" fill="${bg}"/>` + t(x + 64, 442, txt, 16, fg); };
  strip(0, c.butter, c.navy, '견학 환영 · 영업중'); strip(128, c.clay, c.ivory, '관계자 외 출입금지'); strip(256, c.ivory, c.navy, '발효조 A · 37℃'); strip(384, c.ivory, c.navy, '발효조 B · 30℃');
  // insect netting with leaves behind
  s += `<rect x="0" y="448" width="128" height="64" fill="${ink(mix(P.sage, P.ivory, 0.25))}"/>`;
  for (let i = 0; i < 6; i++) s += `<path d="M${8 + i * 21} ${506 - (i % 2) * 8}q8-30 18-38q-2 26-18 38z" fill="${ink(mix(P.sage, P.teal, 0.35))}"/>`;
  s += `<circle cx="30" cy="466" r="4" fill="${c.peach}"/><circle cx="95" cy="472" r="4" fill="${c.lilac}"/>`;
  for (let i = 0; i <= 128; i += 6) s += `<path d="M${i} 448v64" stroke="${c.ivory}" stroke-width="1" opacity=".55"/>`;
  for (let j = 448; j <= 512; j += 6) s += `<path d="M0 ${j}h128" stroke="${c.ivory}" stroke-width="1" opacity=".55"/>`;
  // LN2 caution
  s += `<rect x="128" y="448" width="128" height="64" fill="${c.butter}"/><path d="M152 500l16-32 16 32z" fill="none" stroke="${c.charcoal}" stroke-width="4"/>` + t(168, 496, '!', 18, c.charcoal, 'font-weight="bold"') + t(220, 474, '액체질소', 17, c.charcoal, 'font-weight="bold"') + t(220, 497, '-196℃ 주의', 14, c.charcoal);
  // notice board poster
  s += `<rect x="256" y="448" width="128" height="64" fill="${c.ivory}" stroke="${c.teal}" stroke-width="4"/>` + t(320, 470, '견학 안내', 17, c.navy, 'font-weight="bold"') + t(320, 488, '평일 10:00-17:00', 12, c.navy) + t(320, 504, '☎ 031-123-4567', 11, c.navy);
  // marine poster
  s += `<rect x="384" y="448" width="128" height="64" fill="${c.sky}"/><path d="M398 488q20-22 44 0q-24 20-44 0zm44 0 12-10v20z" fill="${c.peach}"/><path d="M462 470q14-10 28 0q-14 10-28 0zm28 0 7-6v12z" fill="${c.butter}"/>` + t(448, 506, '바다 친구들', 14, c.navy);
  return s + '</svg>';
}

// ---- materials and textures (neutral textures tinted per material, so the 6 textures serve every colour)
export async function setup() {
  const textures = [
    await plasterTexture([250, 250, 248], { size: 128, seed: 505 }),
    await roofTexture([250, 250, 250], { size: 128, rows: 8, seed: 506 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 507 }),
    await concreteTexture([250, 250, 246], { size: 128, joint: 0.5, seed: 508 }),
    await brickTexture([238, 236, 232], { size: 128, rows: 12, mortar: [255, 255, 255], seed: 509 }),
    await drawing(atlasSvg(), 512, 512),
  ];
  const materials = [];
  const tex = (name, t, color = [255, 255, 255]) => materials.push({ name, texture: t, color: rgba(color) }) - 1;
  const solid = (name, color) => materials.push({ name, color: rgba(color) }) - 1;
  const M = { tex, solid };
  M.GLASS = tex('Window glass', 2);
  M.ATLAS = tex('Signs, plates and window scenes', 5);
  M.PAVE = tex('Concrete paving', 3, [226, 220, 208]);
  M.STEP = tex('Concrete steps', 3, [214, 208, 198]);
  M.IVORY = solid('Ivory trim', P.ivory);
  M.WHITE = solid('White', P.white);
  M.CREAM = solid('Cream', P.cream);
  M.STEEL = solid('Galvanised steel', P.steel);
  M.CHAR = solid('Charcoal', P.charcoal);
  M.NAVY = solid('Navy', P.navy);
  M.TEAL = solid('Teal', P.teal);
  M.MINT = solid('Mint', P.mint);
  M.SAGE = solid('Sage', P.sage);
  M.LEAF = solid('Leaf green', mix(P.sage, P.teal, 0.35).map((v) => v * 0.86));
  M.BUTTER = solid('Butter / lamp', P.butter);
  M.PEACH = solid('Peach', P.peach);
  M.BLUSH = solid('Blush', P.blush);
  M.LILAC = solid('Lilac', P.lilac);
  M.SKY = solid('Sky', P.sky);
  M.CLAY = solid('Terracotta', P.clay);
  M.BRASS = solid('Brass', P.brass);
  M.OAK = solid('Oak', WOODS.oak.base);
  M.WALNUT = solid('Walnut / onggi', WOODS.walnut.base);
  M.WATER = solid('Water', mix(P.teal, P.sky, 0.35));
  return { textures, materials, M };
}

// ---- helpers
export function art(mat, region, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, uw, vh] = region.map((n) => n / 512);
  p.uvs = [u, v + vh, u + uw, v + vh, u + uw, v, u, v];
  return p;
}
export const B = box;
export const C = (m, x, y, z, r, len, o = {}) => cylinder(m, x, y, z, r, len, { seg: 12, res: 10, ...o });
export const R = (m, x, y, z, w, h, d, r = 0.03) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 9 });

/** A potted plant (pot, soil, leafy crown). */
export function plant(M, x, z, s = 1, pot = M.CLAY, leaf = M.LEAF) {
  C(pot, x, 0.17 * s, z, 0.16 * s, 0.34 * s, { seg: 10 });
  B(pot, x, 0.33 * s, z, 0.34 * s, 0.04, 0.34 * s);
  C(leaf, x, 0.53 * s, z, 0.21 * s, 0.38 * s, { seg: 8, bevel: 0.15 * s });
  C(M.SAGE, x + 0.07 * s, 0.72 * s, z - 0.03, 0.1 * s, 0.16 * s, { seg: 6, bevel: 0.07 * s });
}
/** A wheelie bin facing +z. */
export function bin(M, x, z, mat) {
  R(mat, x, 0.36, z, 0.42, 0.66, 0.34, 0.03);
  B(mat, x, 0.71, z, 0.46, 0.05, 0.36);
  B(M.WHITE, x, 0.45, z + 0.172, 0.22, 0.12, 0.005);
  C(M.CHAR, x - 0.18, 0.07, z - 0.13, 0.06, 0.05, { axis: 'x', seg: 8 });
  C(M.CHAR, x + 0.18, 0.07, z - 0.13, 0.06, 0.05, { axis: 'x', seg: 8 });
}
/** A slatted bench along x. */
export function bench(M, x, z, len = 1.3) {
  for (const dx of [-len / 2 + 0.12, len / 2 - 0.12]) { B(M.CHAR, x + dx, 0.22, z, 0.05, 0.44, 0.38); B(M.CHAR, x + dx, 0.44, z - 0.16, 0.05, 0.4, 0.05); }
  for (let i = 0; i < 3; i++) B(M.OAK, x, 0.45, z - 0.13 + i * 0.13, len, 0.035, 0.1);
  B(M.OAK, x, 0.64, z - 0.18, len, 0.1, 0.03); B(M.OAK, x, 0.79, z - 0.18, len, 0.1, 0.03);
}
/** A bicycle parked along x (wheels on z axis). */
export function bicycle(M, x, z, frame = M.TEAL) {
  for (const dx of [-0.52, 0.52]) { C(M.CHAR, x + dx, 0.33, z, 0.33, 0.04, { axis: 'z', seg: 12 }); C(M.STEEL, x + dx, 0.33, z, 0.26, 0.05, { axis: 'z', seg: 12 }); C(M.CHAR, x + dx, 0.33, z, 0.05, 0.07, { axis: 'z', seg: 6 }); }
  const bar = (x1, y1, x2, y2, m = frame) => { const L = Math.hypot(x2 - x1, y2 - y1), p = B(m, 0, 0, 0, L, 0.035, 0.035); transform(p, { rotZ: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, move: [x + (x1 + x2) / 2, (y1 + y2) / 2, z] }); };
  bar(-0.52, 0.33, -0.08, 0.36); bar(-0.08, 0.36, 0.42, 0.72); bar(-0.52, 0.33, -0.18, 0.72); bar(-0.18, 0.72, 0.42, 0.72); bar(-0.08, 0.36, -0.2, 0.78); bar(0.52, 0.33, 0.44, 0.86);
  B(M.CHAR, x - 0.21, 0.81, z, 0.22, 0.05, 0.09); B(M.CHAR, x + 0.44, 0.88, z, 0.05, 0.03, 0.34);
  B(M.WHITE, x + 0.58, 0.62, z, 0.22, 0.14, 0.26); // front basket
}
/** AC outdoor unit on wall brackets; face = +1 (+z) or -1 (-z). */
export function acUnit(M, x, y, zWall, face = -1) {
  const z = zWall + face * 0.12;
  R(M.WHITE, x, y, z, 0.74, 0.52, 0.2, 0.025);
  C(M.CHAR, x - 0.1, y, z + face * 0.102, 0.19, 0.01, { axis: 'z', seg: 14 });
  C(M.STEEL, x - 0.1, y, z + face * 0.107, 0.05, 0.01, { axis: 'z', seg: 8 });
  for (let i = 0; i < 3; i++) B(M.STEEL, x + 0.24, y - 0.15 + i * 0.15, z + face * 0.103, 0.18, 0.02, 0.01);
  for (const dx of [-0.28, 0.28]) { B(M.STEEL, x + dx, y - 0.28, zWall + face * 0.11, 0.04, 0.04, 0.22); }
  B(M.WHITE, x + 0.3, y - 0.45, zWall + face * 0.03, 0.03, 0.5, 0.03); // drain hose
}
/** Downpipe from y top to the ground at (x, z), with a shoe. */
export function downpipe(M, x, z, top, mat = M.STEEL) {
  C(mat, x, top / 2, z, 0.045, top, { seg: 8 });
  B(mat, x, 0.06, z, 0.12, 0.08, 0.12);
  B(mat, x, top - 0.3, z, 0.1, 0.03, 0.1); B(mat, x, top * 0.45, z, 0.1, 0.03, 0.1);
}

/**
 * The walled-yard shell. o: { w, d, h, wall (side/back wall top), roof: 'gable'|'flat', xw (wall outer half width),
 * WALL, TRIM, BASE, ROOF (materials), winY, winX[], winRegion, plate, doorX, doorH, sign, palette accents }.
 * Returns the frame numbers the equipment scripts use.
 */
export function shell(M, o) {
  const { w, d, h, wall } = o, t = 0.18, xw = o.xw ?? w / 2 - 0.09;
  const zb = -d / 2 + 0.23, zf = d / 2 - 0.52, zr = -0.24, xi = xw - t; // back wall outer, side wall front, roof front, inner face
  const F = { zb, zf, zr, xw, xi, t, zbi: zb + t, floor: 0.12 };
  // floor slab and yard paving
  B(M.PAVE, 0, 0.06, (zb + zf) / 2, 2 * xw, 0.12, zf - zb, { uv: 1 });
  B(o.FLOOR ?? M.STEP, 0, 0.125, (zb + t + zr) / 2, 2 * xi, 0.012, zr - zb - t, { uv: 0.6 });
  // back and side walls (plaster) with a brick base band and coping
  B(o.WALL, 0, wall / 2 + 0.06, zb + t / 2, 2 * xw, wall - 0.12, t, { uv: 1.5, res: 1.2 });
  for (const s of [-1, 1]) B(o.WALL, s * (xw - t / 2), wall / 2 + 0.06, (zb + t + zf) / 2, t, wall - 0.12, zf - zb - t, { uv: 1.5, res: 1.2 });
  B(o.BASE, 0, 0.27, zb + t / 2 - 0.015, 2 * xw + 0.03, 0.42, t + 0.03, { uv: 1 });
  for (const s of [-1, 1]) B(o.BASE, s * (xw - t / 2 + 0.008), 0.27, (zb + zf) / 2 + 0.008, t + 0.03, 0.42, zf - zb + 0.015, { uv: 1 });
  for (const s of [-1, 1]) {
    B(o.TRIM, s * (xw - t / 2), wall - 0.03, (zb + zf) / 2 + 0.02, t + 0.06, 0.06, zf - zb + 0.06);
    B(o.TRIM, s * (xw - t / 2), wall / 2, zf - 0.07, t + 0.07, wall - 0.06, 0.16); // front pilaster
  }
  B(o.TRIM, 0, wall - 0.03, zb + t / 2 - 0.02, 2 * xw + 0.06, 0.06, t + 0.06);
  // back windows: frame, picture behind glass, cross bar, sill, grille
  for (const x of o.winX) {
    B(o.TRIM, x, o.winY, zb - 0.02, 0.86, 0.76, 0.06);
    art(M.ATLAS, o.winRegion, x, o.winY, zb - 0.052, 0.7, 0.6, '-z');
    B(o.TRIM, x, o.winY, zb - 0.06, 0.04, 0.6, 0.02);
    B(M.IVORY, x, o.winY - 0.41, zb - 0.07, 0.96, 0.06, 0.14);
    for (let i = 0; i < 4; i++) B(M.STEEL, x - 0.27 + i * 0.18, o.winY, zb - 0.09, 0.022, 0.7, 0.022);
    // inside face of the same window (seen from the yard under the roof)
    B(o.TRIM, x, o.winY, zb + t + 0.02, 0.86, 0.76, 0.04);
    decal(M.GLASS, x, o.winY, zb + t + 0.042, 0.7, 0.6, '+z');
    B(M.IVORY, x, o.winY - 0.4, zb + t + 0.06, 0.92, 0.05, 0.12);
  }
  // roof over the back strip
  const zc = (zb - 0.12 + zr) / 2, rd = zr - (zb - 0.12);
  if (o.roof === 'gable') {
    const eave = wall - 0.05, rise = h - 0.1 - eave;
    prism(o.ROOF, null, 0, eave, zc, w, rd, rise, { ridge: 'x', slab: 0.08, uv: 0.9, res: 1.5 });
    prism(o.WALL, o.WALL, 0, eave - 0.04, zc, 2 * xw, rd - 0.16, rise - 0.04, { ridge: 'x', slab: 0.01, uv: 1.5, res: 0 });
    B(o.TRIM, 0, h - 0.05, zc, w + 0.02, 0.1, 0.14); // ridge cap
    for (const z of [zr + 0.01, zb - 0.11]) B(o.TRIM, 0, eave - 0.02, z, w, 0.12, 0.06); // fascia
    B(M.STEEL, 0, eave - 0.07, zr + 0.07, w - 0.1, 0.08, 0.1); // gutter (front, over the yard)
    B(M.STEEL, 0, eave - 0.07, zb - 0.19, w - 0.1, 0.08, 0.1); // gutter (back)
    for (const s of [-1, 1]) for (const z of [zr - 0.6, zr - 1.4]) B(o.TRIM, s * (w / 2 - 0.03), eave + 0.12, z, 0.06, 0.14, 0.4); // barge brackets
    F.eave = eave; F.roofTop = h;
  } else {
    const slab = o.slab ?? 0.15;
    B(o.ROOF, 0, wall + slab / 2 - 0.005, zc, o.roofW ?? w, slab - 0.01, rd, { uv: 1, res: 1.6 });
    B(o.TRIM, 0, wall + slab / 2, zr + 0.02, o.roofW ?? w, slab, 0.06);
    B(o.TRIM, 0, wall + slab / 2, zb - 0.13, o.roofW ?? w, slab, 0.06);
    B(M.STEEL, 0, wall - 0.04, zr + 0.08, (o.roofW ?? w) - 0.1, 0.07, 0.08);
    F.eave = wall; F.roofTop = wall + slab;
  }
  // beam under the roof edge, across the yard side of the roofed strip
  if (o.beam !== false) B(o.TRIM, 0, (o.roof === 'gable' ? F.eave : wall) - 0.2, zr - 0.06, 2 * xi, o.beamH ?? 0.22, 0.14);
  // downpipes at the back corners, from the back gutter
  for (const s of [-1, 1]) downpipe(M, s * (xw - 0.12), zb - 0.12, F.eave - 0.06);
  // a vent louvre on each side wall, under the roof
  for (const s of [-1, 1]) {
    B(o.TRIM, s * (xw + 0.01), F.eave - 0.55, zb + 1.0, 0.03, 0.4, 0.55);
    for (let i = 0; i < 4; i++) B(M.STEEL, s * (xw + 0.025), F.eave - 0.69 + i * 0.09, zb + 1.0, 0.02, 0.03, 0.47);
  }
  return F;
}

/** Door frame in the front line at x: posts, lintel, leaf with glass and push bar, canopy, light, steps, plates. */
export function frontDoor(M, F, o) {
  const x = o.doorX, z = F.zf + 0.06, dh = o.doorH, dw = 0.9, d = o.d;
  // pier from the left side wall to the door, full wall height, plaster
  const left = -F.xi, pierR = x - dw / 2 - 0.1;
  if (pierR - left > 0.05) {
    B(o.WALL, (left + pierR) / 2, o.wall / 2 + 0.06, z, pierR - left, o.wall - 0.12, 0.2, { uv: 1.5 });
    B(o.BASE, (left + pierR) / 2, 0.27, z + 0.01, pierR - left, 0.42, 0.22);
    B(o.TRIM, (left + pierR) / 2, o.wall - 0.03, z, pierR - left + 0.02, 0.06, 0.26);
  }
  for (const s of [-1, 1]) B(o.TRIM, x + s * (dw / 2 + 0.05), (dh + 0.12) / 2 + 0.06, z, 0.1, dh + 0.12, 0.2);
  B(o.TRIM, x, dh + 0.18, z, dw + 0.2, 0.14, 0.2);
  // over-door panel, up to the wall top when it is near
  if (o.wall - (dh + 0.25) > 0.15) B(o.WALL, x, (dh + 0.25 + o.wall) / 2, z, dw + 0.2, o.wall - (dh + 0.25), 0.18, { uv: 1.5 });
  // leaf
  B(o.DOOR, x, 0.12 + dh / 2, z, dw, dh, 0.06);
  B(M.STEEL, x, 0.25, z + 0.035, dw - 0.1, 0.2, 0.01); // kick plate
  for (const s of [-1, 1]) B(o.TRIM, x + s * (dw / 2 - 0.05), 0.12 + dh / 2, z + 0.035, 0.04, dh - 0.04, 0.01);
  decal(M.GLASS, x, 0.12 + dh * 0.66, z + 0.042, dw - 0.3, dh * 0.42, '+z');
  B(M.STEEL, x, 0.12 + dh * 0.45, z + 0.07, dw - 0.24, 0.04, 0.04);
  for (const s of [-1, 1]) B(M.STEEL, x + s * (dw / 2 - 0.14), 0.12 + dh * 0.45, z + 0.05, 0.03, 0.03, 0.05);
  // canopy with brackets
  const cy = dh + 0.33;
  B(o.CANOPY, x, cy, z + 0.21, dw + 0.5, 0.07, 0.46);
  B(o.TRIM, x, cy - 0.05, z + 0.42, dw + 0.5, 0.05, 0.03);
  for (const s of [-1, 1]) { const b = B(M.STEEL, 0, 0, 0, 0.03, 0.03, 0.42); transform(b, { rotX: 28, move: [x + s * (dw / 2 + 0.15), cy - 0.12, z + 0.2] }); }
  // door light
  B(M.CHAR, x + dw / 2 + 0.17, dh + 0.02, z + 0.12, 0.08, 0.12, 0.06);
  B(M.BUTTER, x + dw / 2 + 0.17, dh - 0.04, z + 0.17, 0.12, 0.14, 0.1);
  // steps
  B(M.STEP, x, 0.04, (F.zf + d / 2) / 2, dw + 0.6, 0.08, d / 2 - F.zf, { uv: 0.5 });
  B(M.STEP, x, 0.1, F.zf + 0.2, dw + 0.3, 0.06, 0.26, { uv: 0.5 });
  // plates beside the door: road number plate and welcome plate
  const px = x - dw / 2 - 0.1 - 0.2;
  if (px - 0.17 > left) {
    art(M.ATLAS, o.plate, px, 1.55, z + 0.105, 0.34, 0.11);
    art(M.ATLAS, REG.welcome, px, 1.25, z + 0.105, 0.34, 0.065);
    B(M.NAVY, px, 0.95, z + 0.15, 0.24, 0.3, 0.1); B(M.BRASS, px, 1.0, z + 0.205, 0.16, 0.02, 0.01); // mailbox
  } else {
    art(M.ATLAS, o.plate, x + dw / 2 + 0.25, 1.4, z + 0.105, 0.3, 0.1);
  }
  return { x, z, dw, right: x + dw / 2 + 0.1 };
}

/** Low brick wall with a steel railing from x0 to x1 along the front line. */
export function fence(M, F, o, x0, x1) {
  const z = F.zf + 0.06, L = x1 - x0, cx = (x0 + x1) / 2;
  B(o.BASE, cx, 0.3, z, L, 0.48, 0.16, { uv: 1 });
  B(o.TRIM, cx, 0.57, z, L + 0.02, 0.05, 0.2);
  B(o.RAIL, cx, 1.08, z, L, 0.04, 0.05);
  B(o.RAIL, cx, 0.68, z, L, 0.03, 0.03);
  const n = Math.max(2, Math.round(L / 0.28));
  for (let i = 1; i < n; i++) B(i % 4 === 0 ? o.RAIL : M.STEEL, x0 + (L * i) / n, 0.84, z, i % 4 === 0 ? 0.05 : 0.025, 0.5, i % 4 === 0 ? 0.05 : 0.025);
}

/** A free-standing Korean signboard with lamps (decal on a framed board), centre (x, y, z), facing +z. */
export function signboard(M, region, x, y, z, w, h, frame, back, lamps = true) {
  B(back ?? M.NAVY, x, y, z, w + 0.1, h + 0.1, 0.08);
  B(frame, x, y + h / 2 + 0.06, z + 0.01, w + 0.16, 0.04, 0.1);
  B(frame, x, y - h / 2 - 0.06, z + 0.01, w + 0.16, 0.04, 0.1);
  art(M.ATLAS, region, x, y, z + 0.042, w, h);
  if (lamps) for (const dx of [-w / 3, w / 3]) {
    B(M.CHAR, x + dx, y + h / 2 + 0.12, z + 0.08, 0.02, 0.02, 0.18);
    B(M.CHAR, x + dx, y + h / 2 + 0.1, z + 0.18, 0.1, 0.04, 0.06);
  }
}
