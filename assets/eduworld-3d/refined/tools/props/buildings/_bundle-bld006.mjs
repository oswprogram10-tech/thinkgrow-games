// bld006 bundle (atmospheric science facilities 291-294): the shared open research shed. Each original is a floor
// slab, a back wall with three windows, two full-depth side walls, a roof over the back strip only (flat with a
// rooftop plant room, or a shallow barrel vault) and NO front wall: an open diorama showing the lab's equipment, with
// a free-standing door at the front left. This keeps that massing open and adds the street life: door bay with
// canopy/light/steps, Korean signboard, number plate, mailbox, back windows with things behind them and awnings,
// AC units, gutters and drainpipes, vents, plants, bin, bench, bicycle; inside a floor finish, lighter inner walls,
// ceiling lamps and refined equipment.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, tileTexture, glassTexture, concreteTexture, brickTexture, drawing } from '../../style.mjs';

export const rgba = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const ink = (c) => `rgb(${c.map(Math.round).join(',')})`;
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// ---- one 512 px atlas for the whole bundle
export const REG = {
  sign291: [0, 0, 512, 64], sign292: [0, 64, 512, 64], sign293: [0, 128, 512, 64], sign294: [0, 192, 512, 64],
  winChem: [0, 256, 128, 128], winSun: [128, 256, 128, 128], winCloud: [256, 256, 128, 128], winPlant: [384, 256, 128, 128],
  plate291: [0, 384, 128, 40], plate292: [128, 384, 128, 40], plate293: [256, 384, 128, 40], plate294: [384, 384, 128, 40],
  welcome: [0, 424, 128, 24], staff: [128, 424, 128, 24], chamber: [256, 424, 128, 24], mast: [384, 424, 128, 24],
  graph: [0, 448, 128, 64], cloudScreen: [128, 448, 128, 64], notice: [256, 448, 128, 64], panel: [384, 448, 128, 64],
};
function atlasSvg() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const F = 'WenQuanYi Zen Hei', oak = ink(WOODS.oak.base);
  const t = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" font-family="${F}" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${s}</text>`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${c.ivory}"/>`;
  const sign = (y, bg, fg, rim, name, sub, icon) => {
    s += `<rect x="0" y="${y}" width="512" height="64" fill="${rim}"/><rect x="5" y="${y + 5}" width="502" height="54" rx="6" fill="${bg}"/>`;
    s += icon(46, y + 32) + t(286, y + 41, name, 34, fg, 'font-weight="bold"') + t(286, y + 58, sub, 11, fg, 'opacity=".85"');
  };
  const disc = (x, y) => `<circle cx="${x}" cy="${y}" r="22" fill="${c.ivory}"/>`;
  const tower = (x, y) => disc(x, y) + `<path d="M${x} ${y - 17}v32M${x - 9} ${y - 9}h18" stroke="${c.navy}" stroke-width="3"/><circle cx="${x + 9}" cy="${y - 11}" r="3" fill="${c.clay}"/><circle cx="${x - 9}" cy="${y - 11}" r="3" fill="${c.clay}"/><path d="M${x - 12} ${y + 15}l12-14 12 14" stroke="${c.teal}" stroke-width="2" fill="none"/>`;
  const sun = (x, y) => disc(x, y) + `<circle cx="${x}" cy="${y}" r="8" fill="${c.butter}" stroke="${c.clay}" stroke-width="2"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return `<path d="M${x + Math.cos(a) * 12} ${y + Math.sin(a) * 12}L${x + Math.cos(a) * 17} ${y + Math.sin(a) * 17}" stroke="${c.clay}" stroke-width="3" stroke-linecap="round"/>`; }).join('');
  const cloud = (x, y) => disc(x, y) + `<path d="M${x - 14} ${y + 6}a7 7 0 0 1 3-13a9 9 0 0 1 17-2a7 7 0 0 1 8 15z" fill="${c.sky}" stroke="${c.navy}" stroke-width="2"/><path d="M${x - 6} ${y + 11}l-2 5M${x + 2} ${y + 11}l-2 5M${x + 10} ${y + 11}l-2 5" stroke="${c.teal}" stroke-width="2"/>`;
  const leafTherm = (x, y) => disc(x, y) + `<rect x="${x + 4}" y="${y - 16}" width="7" height="24" rx="3" fill="${c.white}" stroke="${c.navy}" stroke-width="2"/><circle cx="${x + 7.5}" cy="${y + 11}" r="6" fill="${c.clay}"/><path d="M${x - 16} ${y + 10}q2-20 16-20q0 18-16 20z" fill="${c.sage}" stroke="${c.teal}" stroke-width="1.5"/>`;
  sign(0, c.teal, c.ivory, c.peach, '대기화학 관측탑', 'ATMOSPHERIC CHEMISTRY TOWER · 과학마을', tower);
  sign(64, c.navy, c.ivory, c.butter, '대기복사 관측장', 'SOLAR RADIATION FIELD · 과학마을', sun);
  sign(128, c.sky, ink(mix(P.navy, P.charcoal, 0.3)), c.lilac, '구름 물리 실험동', 'CLOUD PHYSICS LAB · 과학마을', cloud);
  sign(192, c.sage, ink(mix(P.navy, P.charcoal, 0.4)), c.ivory, '기후환경 챔버동', 'CLIMATE CHAMBER HALL · 과학마을', leafTherm);
  // window scenes 128x128: the room behind the glass, curtains, a streak
  const win = (x, wall, inner) => {
    s += `<rect x="${x}" y="256" width="128" height="128" fill="${wall}"/>` + inner;
    s += `<rect x="${x}" y="256" width="14" height="128" fill="${c.ivory}"/><rect x="${x + 114}" y="256" width="14" height="128" fill="${c.ivory}"/>`;
    s += `<path d="M${x + 24} 256h22l-40 128h-6z" fill="#fff" opacity=".22"/><rect x="${x}" y="256" width="128" height="10" fill="${c.sky}" opacity=".5"/>`;
  };
  let a = '';
  for (let i = 0; i < 5; i++) { const X = 20 + i * 18; a += `<rect x="${X}" y="${296 - (i % 2) * 6}" width="12" height="${24 + (i % 2) * 6}" rx="3" fill="${[c.sky, c.peach, c.mint, c.butter, c.lilac][i]}" stroke="${c.steel}" stroke-width="1.5"/>`; }
  a += `<rect x="14" y="320" width="100" height="5" fill="${oak}"/><rect x="22" y="334" width="44" height="34" rx="3" fill="${c.white}" stroke="${c.steel}" stroke-width="2"/><rect x="28" y="340" width="32" height="12" fill="${c.mint}"/><circle cx="90" cy="352" r="12" fill="${c.white}" stroke="${c.steel}" stroke-width="2"/><path d="M90 352l6-6" stroke="${c.clay}" stroke-width="2"/><rect x="14" y="368" width="100" height="5" fill="${oak}"/>`;
  win(0, ink(mix(P.peach, P.ivory, 0.55)), a);
  a = `<rect x="22" y="278" width="84" height="50" rx="3" fill="${c.navy}"/><path d="M28 320q16-40 36-30t36-10" stroke="${c.butter}" stroke-width="3" fill="none"/><path d="M28 322h72" stroke="${c.steel}" stroke-width="1"/>`;
  a += `<rect x="14" y="342" width="100" height="5" fill="${oak}"/><circle cx="40" cy="336" r="6" fill="${c.white}" stroke="${c.steel}" stroke-width="2"/><circle cx="64" cy="336" r="6" fill="${c.white}" stroke="${c.steel}" stroke-width="2"/><path d="M84 352v24M96 352v24" stroke="${c.steel}" stroke-width="3"/><rect x="78" y="347" width="24" height="8" fill="${c.butter}"/>`;
  win(128, ink(mix(P.butter, P.ivory, 0.5)), a);
  a = `<rect x="276" y="280" width="88" height="56" fill="${c.ivory}" stroke="${c.navy}" stroke-width="3"/><path d="M290 318a9 9 0 0 1 4-17a12 12 0 0 1 22-3a9 9 0 0 1 10 20z" fill="${c.sky}" stroke="${c.navy}" stroke-width="2"/><path d="M330 314a7 7 0 0 1 10-12a8 8 0 0 1 14 8z" fill="${c.white}" stroke="${c.steel}" stroke-width="2"/>`;
  a += `<rect x="270" y="346" width="100" height="5" fill="${oak}"/><path d="M286 346v-14h10v14M312 346v-18h10v18M338 346v-10h10v10" fill="${c.mint}" stroke="${c.steel}" stroke-width="1.5"/>`;
  win(256, ink(mix(P.lilac, P.ivory, 0.55)), a);
  a = '';
  for (let r = 0; r < 2; r++) { const Y = 300 + r * 40; a += `<rect x="398" y="${Y}" width="100" height="5" fill="${c.steel}"/>`; for (let k = 0; k < 5; k++) a += `<rect x="${404 + k * 19}" y="${Y - 12}" width="12" height="12" fill="${c.clay}"/><path d="M${410 + k * 19} ${Y - 12}q-7-10 0-18q7 8 0 18z" fill="${c.sage}"/>`; }
  a += `<rect x="404" y="270" width="88" height="6" fill="${c.butter}"/><rect x="404" y="348" width="88" height="22" rx="3" fill="${c.white}" stroke="${c.steel}" stroke-width="2"/>` + t(448, 364, '25℃ 60%', 12, c.teal);
  win(384, ink(mix(P.mint, P.ivory, 0.5)), a);
  // road-name plates 128x40
  const plate = (x, no) => { s += `<rect x="${x}" y="384" width="128" height="40" rx="5" fill="${c.navy}"/><rect x="${x + 3}" y="387" width="122" height="34" rx="4" fill="none" stroke="${c.ivory}" stroke-width="2"/>` + t(x + 50, 412, '하늘길', 17, c.ivory) + t(x + 103, 413, no, 20, c.ivory, 'font-weight="bold"'); };
  plate(0, '31'); plate(128, '33'); plate(256, '35'); plate(384, '37');
  const strip = (x, bg, fg, txt) => { s += `<rect x="${x}" y="424" width="128" height="24" fill="${bg}"/>` + t(x + 64, 442, txt, 15, fg); };
  strip(0, c.butter, c.navy, '견학 환영 · 관측중'); strip(128, c.clay, c.ivory, '관계자 외 출입금지'); strip(256, c.ivory, c.navy, '챔버 1 · 25℃ 60%'); strip(384, c.ivory, c.navy, '풍향 · 풍속 · CO₂');
  // screens and boards 128x64
  s += `<rect x="0" y="448" width="128" height="64" fill="${c.navy}"/><path d="M8 500l14-10 12 4 14-18 14 8 14-20 14 12 14-6 16-10" stroke="${c.butter}" stroke-width="3" fill="none"/><path d="M8 504l20-4 20 2 20-8 20 3 20-6 12 2" stroke="${c.mint}" stroke-width="2" fill="none"/>` + t(30, 464, 'O₃ CO₂', 11, c.ivory);
  s += `<rect x="128" y="448" width="128" height="64" fill="${ink(mix(P.sky, P.navy, 0.35))}"/><path d="M150 492a10 10 0 0 1 4-19a14 14 0 0 1 26-3a10 10 0 0 1 11 22z" fill="${c.white}"/><path d="M196 486a7 7 0 0 1 9-11a9 9 0 0 1 17 6z" fill="${c.ivory}" opacity=".8"/>` + [0, 1, 2, 3, 4].map((i) => `<circle cx="${156 + i * 18}" cy="${502 - (i % 2) * 3}" r="2" fill="${c.sky}"/>`).join('');
  s += `<rect x="256" y="448" width="128" height="64" fill="${c.ivory}" stroke="${c.teal}" stroke-width="4"/>` + t(320, 470, '견학 안내', 17, c.navy, 'font-weight="bold"') + t(320, 488, '평일 10:00-17:00', 12, c.navy) + t(320, 504, '☎ 031-246-1234', 11, c.navy);
  s += `<rect x="384" y="448" width="128" height="64" fill="${c.white}"/><rect x="392" y="454" width="60" height="30" rx="3" fill="${c.navy}"/>` + t(422, 474, '25.0℃', 14, c.mint) + `<circle cx="470" cy="462" r="6" fill="${c.sage}"/><circle cx="490" cy="462" r="6" fill="${c.clay}"/><circle cx="470" cy="482" r="6" fill="${c.butter}"/><circle cx="490" cy="482" r="6" fill="${c.sky}"/><rect x="392" y="492" width="112" height="12" rx="3" fill="${c.steel}"/><rect x="394" y="494" width="70" height="8" rx="2" fill="${c.teal}"/>`;
  return s + '</svg>';
}

// ---- materials and textures (neutral textures tinted per material: 6 textures for the whole bundle)
export async function setup() {
  const textures = [
    await plasterTexture([250, 250, 248], { size: 128, seed: 605 }),
    await tileTexture([250, 250, 248], { size: 128, count: 4, grout: [222, 222, 222], seed: 606 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 607 }),
    await concreteTexture([250, 250, 246], { size: 128, joint: 0.5, seed: 608 }),
    await brickTexture([238, 236, 232], { size: 128, rows: 12, mortar: [255, 255, 255], seed: 609 }),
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
  return { textures, materials, M };
}

// ---- small helpers
export function art(mat, region, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, uw, vh] = region.map((n) => n / 512);
  p.uvs = [u, v + vh, u + uw, v + vh, u + uw, v, u, v];
  return p;
}
export const B = box;
export const C = (m, x, y, z, r, len, o = {}) => cylinder(m, x, y, z, r, len, { seg: 10, res: 10, ...o });
export const R = (m, x, y, z, w, h, d, r = 0.03) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 9 });
/** A thin bar (box) between two points. */
export function bar(m, a, b, t = 0.03) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), h = Math.hypot(d[0], d[2]);
  const p = box(m, 0, 0, 0, L, t, t);
  transform(p, { rotZ: (Math.atan2(d[1], h) * 180) / Math.PI });
  transform(p, { rotY: (Math.atan2(-d[2], d[0]) * 180) / Math.PI, move: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] });
  return p;
}
/** A ring of n boxes in the xy plane at z (a flange or porthole rim facing +z). */
export function ring(m, cx, cy, z, r, thick, depth, n = 16) {
  const L = 2 * (r + thick / 2) * Math.sin(Math.PI / n) * 1.04;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, p = box(m, 0, 0, 0, L, thick, depth);
    transform(p, { rotZ: (a * 180) / Math.PI + 90, move: [cx + r * Math.cos(a), cy + r * Math.sin(a), z] });
  }
}
export function plant(M, x, z, s = 1, pot = M.CLAY, y0 = 0) {
  C(pot, x, y0 + 0.17 * s, z, 0.16 * s, 0.34 * s, { seg: 10 });
  B(pot, x, y0 + 0.33 * s, z, 0.34 * s, 0.04, 0.34 * s);
  C(M.LEAF, x, y0 + 0.53 * s, z, 0.21 * s, 0.38 * s, { seg: 8, bevel: 0.15 * s });
  C(M.SAGE, x + 0.07 * s, y0 + 0.72 * s, z - 0.03, 0.1 * s, 0.16 * s, { seg: 6, bevel: 0.07 * s });
}
export function bin(M, x, z, mat) {
  R(mat, x, 0.36, z, 0.42, 0.66, 0.34, 0.03);
  B(mat, x, 0.71, z, 0.46, 0.05, 0.36);
  B(M.WHITE, x, 0.45, z + 0.172, 0.22, 0.12, 0.005);
  for (const s of [-1, 1]) C(M.CHAR, x + s * 0.18, 0.07, z - 0.13, 0.06, 0.05, { axis: 'x', seg: 8 });
}
export function bench(M, x, z, len = 1.3) {
  for (const dx of [-len / 2 + 0.12, len / 2 - 0.12]) { B(M.CHAR, x + dx, 0.22, z, 0.05, 0.44, 0.38); B(M.CHAR, x + dx, 0.44, z - 0.16, 0.05, 0.4, 0.05); }
  for (let i = 0; i < 3; i++) B(M.OAK, x, 0.45, z - 0.13 + i * 0.13, len, 0.035, 0.1);
  B(M.OAK, x, 0.64, z - 0.18, len, 0.1, 0.03); B(M.OAK, x, 0.79, z - 0.18, len, 0.1, 0.03);
}
export function bicycle(M, x, z, frame = M.TEAL) {
  for (const dx of [-0.52, 0.52]) { C(M.CHAR, x + dx, 0.33, z, 0.33, 0.04, { axis: 'z', seg: 12 }); C(M.STEEL, x + dx, 0.33, z, 0.26, 0.05, { axis: 'z', seg: 8 }); }
  const br = (x1, y1, x2, y2) => bar(frame, [x + x1, y1, z], [x + x2, y2, z], 0.035);
  br(-0.52, 0.33, -0.08, 0.36); br(-0.08, 0.36, 0.42, 0.72); br(-0.52, 0.33, -0.18, 0.72); br(-0.18, 0.72, 0.42, 0.72); br(-0.08, 0.36, -0.2, 0.78); br(0.52, 0.33, 0.44, 0.86);
  B(M.CHAR, x - 0.21, 0.81, z, 0.22, 0.05, 0.09); B(M.CHAR, x + 0.44, 0.88, z, 0.05, 0.03, 0.34);
  B(M.WHITE, x + 0.58, 0.62, z, 0.22, 0.14, 0.26);
}
/** AC outdoor unit on wall brackets. axis 'z': on a back/front wall (face ±1 along z); 'x': on a side wall. */
export function acUnit(M, x, y, wall, face = -1, axis = 'z') {
  const off = wall + face * 0.13;
  if (axis === 'z') {
    R(M.WHITE, x, y, off, 0.74, 0.52, 0.22, 0.025);
    C(M.CHAR, x - 0.1, y, off + face * 0.112, 0.19, 0.01, { axis: 'z', seg: 14 });
    for (let i = 0; i < 3; i++) B(M.STEEL, x + 0.24, y - 0.15 + i * 0.15, off + face * 0.113, 0.18, 0.02, 0.01);
    for (const dx of [-0.28, 0.28]) B(M.STEEL, x + dx, y - 0.28, wall + face * 0.12, 0.04, 0.04, 0.24);
    B(M.WHITE, x + 0.3, y - 0.45, wall + face * 0.03, 0.03, 0.5, 0.03);
  } else {
    R(M.WHITE, off, y, x, 0.22, 0.52, 0.74, 0.025);
    C(M.CHAR, off + face * 0.112, y, x - 0.1, 0.19, 0.01, { axis: 'x', seg: 14 });
    for (let i = 0; i < 3; i++) B(M.STEEL, off + face * 0.113, y - 0.15 + i * 0.15, x + 0.24, 0.01, 0.02, 0.18);
    for (const dz of [-0.28, 0.28]) B(M.STEEL, wall + face * 0.12, y - 0.28, x + dz, 0.24, 0.04, 0.04);
    B(M.WHITE, wall + face * 0.03, y - 0.45, x + 0.3, 0.03, 0.5, 0.03);
  }
}
export function downpipe(M, x, z, top, mat = M.STEEL) {
  C(mat, x, top / 2, z, 0.045, top, { seg: 8 });
  B(mat, x, 0.06, z, 0.12, 0.08, 0.12);
  B(mat, x, top - 0.3, z, 0.1, 0.03, 0.1); B(mat, x, top * 0.45, z, 0.1, 0.03, 0.1);
}
/** A framed Korean signboard (decal on a board), centre (x, y, z), facing +z. */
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

/**
 * The open shell. o: { X0, X1 (wall outer x), Z0 (back wall outer z), Z1 (front edge of slab and side walls), H (wall
 * top), zr (front of the roofed strip), roof: 'flat'|'barrel', h (catalog height for the barrel top), WALL, INNER,
 * BASE, TRIM, ROOF, FLOOR, CANOPY (window awnings), winY, winX[], winRegion, back (z the back details reach) }.
 */
export function shell(M, o) {
  const { X0, X1, Z0, Z1, H, zr } = o, t = 0.18, cx = (X0 + X1) / 2, W = X1 - X0, zi = Z0 + t, xl = X0 + t, xr = X1 - t;
  const F = { X0, X1, Z0, Z1, H, zr, t, cx, W, zi, xl, xr };
  // slab, floor finish inside, a paler strip under the roof
  B(M.PAVE, cx, 0.06, (Z0 + Z1) / 2, W, 0.12, Z1 - Z0, { uv: 1 });
  B(o.FLOOR, cx, 0.126, (zi + Z1 - 0.06) / 2, xr - xl, 0.012, Z1 - 0.06 - zi, { uv: 1.2 });
  // walls (render), a brick base band outside, lighter inner faces with skirting and a chair rail, coping
  const wy = (0.12 + H) / 2, wh = H - 0.12;
  B(o.WALL, cx, wy, Z0 + t / 2, W, wh, t, { uv: 1.5, res: 1.3 });
  for (const x of [X0 + t / 2, X1 - t / 2]) B(o.WALL, x, wy, (zi + Z1) / 2, t, wh, Z1 - zi, { uv: 1.5, res: 1.3 });
  B(o.BASE, cx, 0.3, Z0 - 0.012, W + 0.05, 0.48, 0.03, { uv: 1 });
  for (const s of [-1, 1]) B(o.BASE, s > 0 ? X1 + 0.012 : X0 - 0.012, 0.3, (Z0 + Z1) / 2, 0.03, 0.48, Z1 - Z0 + 0.02, { uv: 1 });
  const ih = H - 0.14, iy = 0.13 + ih / 2;
  B(o.INNER, cx, iy, zi + 0.006, xr - xl, ih, 0.012, { uv: 1.5 });
  for (const s of [-1, 1]) B(o.INNER, s > 0 ? xr - 0.006 : xl + 0.006, iy, (zi + Z1) / 2, 0.012, ih, Z1 - zi, { uv: 1.5 });
  B(o.TRIM, cx, 0.18, zi + 0.016, xr - xl, 0.1, 0.02);
  for (const s of [-1, 1]) B(o.TRIM, s > 0 ? xr - 0.016 : xl + 0.016, 0.18, (zi + Z1) / 2, 0.02, 0.1, Z1 - zi);
  B(M.IVORY, cx, 1.0, zi + 0.02, xr - xl, 0.04, 0.03);
  for (const s of [-1, 1]) B(M.IVORY, s > 0 ? xr - 0.02 : xl + 0.02, 1.0, (zi + Z1) / 2, 0.03, 0.04, Z1 - zi);
  B(o.TRIM, cx, H + 0.02, Z0 + t / 2, W + 0.06, 0.04, t + 0.06);
  for (const x of [X0 + t / 2, X1 - t / 2]) {
    B(o.TRIM, x, H + 0.02, (Z0 + Z1) / 2 + 0.015, t + 0.06, 0.04, Z1 - Z0 + 0.03);
    B(o.TRIM, x, H / 2, Z1 - 0.03, t + 0.06, H, 0.08); // the cut front edge of the side wall
  }
  // back windows: frame, the room behind the glass, mullion, sill, awning; their inside face too
  const zo = Z0 - 0.04, back = o.back ?? Z0 - 0.23;
  for (const x of o.winX) {
    B(o.TRIM, x, o.winY, Z0 - 0.02, 0.86, 0.76, 0.06);
    art(M.ATLAS, o.winRegion, x, o.winY, zo - 0.012, 0.7, 0.6, '-z');
    B(o.TRIM, x, o.winY, zo - 0.02, 0.04, 0.6, 0.02);
    B(o.TRIM, x, o.winY - 0.04, zo - 0.02, 0.7, 0.03, 0.02);
    B(M.IVORY, x, o.winY - 0.41, (Z0 + back) / 2, 0.96, 0.06, Z0 - back);
    // striped awning (two tones) with side cheeks
    const aw = transform(B(o.CANOPY, 0, 0, 0, 1.0, 0.04, 0.27), { rotX: -24 });
    transform(aw, { move: [x, o.winY + 0.5, Z0 - 0.125] });
    for (const dx of [-0.3, 0, 0.3]) { const st = transform(B(M.WHITE, 0, 0, 0, 0.14, 0.045, 0.28), { rotX: -24 }); transform(st, { move: [x + dx, o.winY + 0.5, Z0 - 0.125] }); }
    B(o.CANOPY, x, o.winY + 0.39, Z0 - 0.24, 1.0, 0.1, 0.02);
    // inside
    B(o.TRIM, x, o.winY, zi + 0.02, 0.86, 0.76, 0.04);
    decal(M.GLASS, x, o.winY, zi + 0.042, 0.7, 0.6, '+z');
    B(M.IVORY, x, o.winY - 0.4, zi + 0.06, 0.92, 0.05, 0.12);
  }
  if (o.planterX != null) { // a flower box under one back window
    const x = o.planterX;
    B(M.CLAY, x, o.winY - 0.55, Z0 - 0.15, 0.8, 0.2, 0.22);
    for (const dx of [-0.25, 0, 0.25]) C(dx === 0 ? M.BLUSH : M.LEAF, x + dx, o.winY - 0.4, Z0 - 0.15, 0.12, 0.16, { seg: 8, bevel: 0.07 });
  }
  // downpipes at the back corners; a vent louvre high on each side wall
  const roofEdge = o.roof === 'flat' ? H : H - 0.1;
  for (const x of [X0 + 0.14, X1 - 0.14]) downpipe(M, x, Z0 - 0.1, roofEdge);
  for (const s of [-1, 1]) {
    const x = s > 0 ? X1 + 0.01 : X0 - 0.01;
    B(o.TRIM, x, H - 0.6, Z0 + 1.0, 0.03, 0.4, 0.55);
    for (let i = 0; i < 4; i++) B(M.STEEL, x + s * 0.015, H - 0.74 + i * 0.09, Z0 + 1.0, 0.02, 0.03, 0.47);
  }
  // roof over the back strip
  if (o.roof === 'flat') {
    const slab = 0.16, rx0 = X0 - 0.09, rx1 = X1 + 0.09, rzc = (Z0 - 0.08 + zr) / 2, rd = zr - (Z0 - 0.08);
    B(o.ROOF, (rx0 + rx1) / 2, H + 0.01 + slab / 2, rzc, rx1 - rx0, slab, rd, { uv: 1.2, res: 1.6 });
    B(o.TRIM, (rx0 + rx1) / 2, H + 0.01 + slab / 2, zr + 0.03, rx1 - rx0 + 0.02, slab + 0.04, 0.06);
    B(o.TRIM, (rx0 + rx1) / 2, H + 0.01 + slab / 2, Z0 - 0.11, rx1 - rx0 + 0.02, slab + 0.04, 0.06);
    B(M.STEEL, cx, H - 0.05, zr + 0.1, W - 0.1, 0.08, 0.1); // gutter at the front edge
    // parapet upstand along the back and the beam under the front edge
    B(o.TRIM, cx, H - 0.14, zr - 0.06, xr - xl, 0.26, 0.14);
    F.roofTop = H + 0.01 + slab;
  } else {
    // shallow barrel vault (semi-ellipse across x), segments of a slab; its back lunette filled, front left open
    const slab = 0.08, yE = H - 0.1, a = W / 2 + 0.06, b = o.h - yE - slab / 2 - 0.005, n = 10, rz0 = Z0 - 0.1, rd = zr - rz0;
    const pt = (k) => { const th = Math.PI * (1 - k / n); return [cx + a * Math.cos(th), yE + b * Math.sin(th)]; };
    for (let k = 0; k < n; k++) {
      const [x1, y1] = pt(k), [x2, y2] = pt(k + 1), L = Math.hypot(x2 - x1, y2 - y1) + 0.02, ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      transform(B(o.ROOF, 0, 0, 0, L, slab, rd, { uv: 1, res: rd > 2 ? 1.3 : 0 }), { rotZ: ang, move: [(x1 + x2) / 2, (y1 + y2) / 2, rz0 + rd / 2] });
      transform(B(o.TRIM, 0, 0, 0, L, slab + 0.05, 0.06), { rotZ: ang, move: [(x1 + x2) / 2, (y1 + y2) / 2, zr + 0.02] }); // front edge band
      transform(B(o.TRIM, 0, 0, 0, L, slab + 0.05, 0.06), { rotZ: ang, move: [(x1 + x2) / 2, (y1 + y2) / 2, rz0 - 0.02] }); // back edge band
      // back lunette: a strip of wall from the wall top up under the arc
      const mx = (x1 + x2) / 2, top = Math.min(y1, y2) - 0.02;
      if (mx > X0 + 0.02 && mx < X1 - 0.02 && top > H + 0.02) B(o.WALL, mx, (H + top) / 2, Z0 + t / 2, Math.abs(x2 - x1) + 0.01, top - H, t, { uv: 1.5 });
    }
    // ridge cap along the crown and two low skylight strips either side of it
    B(o.TRIM, cx, yE + b + slab / 2 + 0.01, rz0 + rd / 2, 0.26, 0.03, rd + 0.04);
    for (const s of [-1, 1]) {
      const sx = cx + s * 0.9, sy = yE + b * Math.sqrt(1 - (0.9 / a) ** 2) + slab / 2;
      const ang = -s * (Math.atan((b / a) * (0.9 / a) / Math.sqrt(1 - (0.9 / a) ** 2)) * 180) / Math.PI;
      transform(B(o.TRIM, 0, 0, 0, 0.62, 0.03, rd * 0.7), { rotZ: ang, move: [sx, sy + 0.005, rz0 + rd / 2] });
      transform(B(M.SKY, 0, 0, 0, 0.5, 0.03, rd * 0.7 - 0.12), { rotZ: ang, move: [sx, sy + 0.012, rz0 + rd / 2] });
    }
    // a round-topped louvre vent in the lunette, and the beam across the front under the arc
    B(o.TRIM, cx, H + 0.25, Z0 - 0.01, 0.9, 0.32, 0.04);
    for (let i = 0; i < 3; i++) B(M.STEEL, cx, H + 0.15 + i * 0.09, Z0 - 0.035, 0.8, 0.03, 0.02);
    B(o.TRIM, cx, H - 0.12, zr - 0.06, xr - xl, 0.24, 0.14);
    B(M.STEEL, cx, yE - 0.02, Z0 - 0.15, W + 0.1, 0.07, 0.1); // gutter along the back
    F.roofTop = o.h; F.arc = pt; F.a = a; F.b = b; F.yE = yE;
  }
  // ceiling lamps under the roofed strip
  for (const x of o.lampX ?? [cx - W / 4, cx + W / 4]) {
    let y = H - 0.015;
    if (o.roof !== 'flat') {
      const ceil = F.yE + F.b * Math.sqrt(Math.max(0, 1 - ((x - cx) / F.a) ** 2)) - 0.04;
      y = Math.min(ceil, H + 0.2) - 0.3;
      B(M.STEEL, x, (y + ceil) / 2, (zi + zr) / 2, 0.02, ceil - y, 0.02);
    }
    B(M.WHITE, x, y, (zi + zr) / 2, 0.9, 0.05, 0.16);
    B(M.BUTTER, x, y - 0.03, (zi + zr) / 2, 0.84, 0.02, 0.1);
  }
  return F;
}

/** Door bay at the open front: a wall pier from the left side wall to the door, the frame, leaf, canopy, light,
 * steps, number plate, welcome strip and mailbox. o: { x, d, DOOR, CANOPY, WALL, INNER, BASE, TRIM, plate, doorH } */
export function doorBay(M, F, o) {
  const x = o.x, dw = 0.9, dh = o.doorH ?? 1.9, z = F.Z1 + 0.04, t = 0.18, H = F.H, top = 0.12 + dh + 0.12;
  const fl = x - dw / 2 - 0.1, fr = x + dw / 2 + 0.1;
  // pier from the side wall's inner face to the frame, and a short return pier on the right
  if (fl - F.xl > 0.02) {
    B(o.WALL, (F.xl + fl) / 2, (0.12 + H) / 2, z - t / 2 + 0.04, fl - F.xl, H - 0.12, t, { uv: 1.5 });
    B(o.INNER, (F.xl + fl) / 2, (0.13 + H) / 2, z - t + 0.034, fl - F.xl, H - 0.14, 0.012, { uv: 1.5 });
    B(o.BASE, (F.xl + fl) / 2, 0.3, z + 0.055, fl - F.xl, 0.48, 0.03, { uv: 1 });
  }
  B(o.WALL, fr + 0.1, (0.12 + H) / 2, z - t / 2 + 0.04, 0.2, H - 0.12, t, { uv: 1.5 });
  B(o.BASE, fr + 0.1, 0.3, z + 0.055, 0.2, 0.48, 0.03, { uv: 1 });
  B(o.TRIM, fr + 0.21, H / 2, z - t / 2 + 0.04, 0.05, H, t + 0.05);
  B(o.WALL, x, (top + H) / 2, z - t / 2 + 0.04, fr - fl, H - top, t, { uv: 1.5 });
  B(o.TRIM, (F.X0 + fr + 0.23) / 2, H + 0.02, z - t / 2 + 0.04, fr + 0.23 - F.X0, 0.04, t + 0.06);
  // frame and leaf (glass upper panel, push bar, kick plate)
  for (const s of [-1, 1]) B(o.TRIM, x + s * (dw / 2 + 0.05), (dh + 0.12) / 2 + 0.06, z + 0.02, 0.1, dh + 0.12, 0.12);
  B(o.TRIM, x, dh + 0.18, z + 0.02, dw + 0.2, 0.12, 0.12);
  B(o.DOOR, x, 0.12 + dh / 2, z, dw, dh, 0.06);
  B(M.STEEL, x, 0.25, z + 0.035, dw - 0.1, 0.2, 0.01);
  decal(M.GLASS, x, 0.12 + dh * 0.68, z + 0.032, dw - 0.3, dh * 0.4, '+z');
  B(o.TRIM, x, 0.12 + dh * 0.68, z + 0.036, 0.03, dh * 0.4, 0.01);
  B(M.STEEL, x, 0.12 + dh * 0.45, z + 0.07, dw - 0.24, 0.04, 0.04);
  for (const s of [-1, 1]) B(M.STEEL, x + s * (dw / 2 - 0.14), 0.12 + dh * 0.45, z + 0.05, 0.03, 0.03, 0.05);
  // canopy on brackets, its front band; door light
  const cy = dh + 0.36;
  B(o.CANOPY, x, cy, z + 0.25, dw + 0.5, 0.07, 0.5);
  B(M.WHITE, x, cy - 0.05, z + 0.49, dw + 0.5, 0.06, 0.03);
  for (const s of [-1, 1]) bar(M.STEEL, [x + s * (dw / 2 + 0.15), cy - 0.32, z + 0.06], [x + s * (dw / 2 + 0.15), cy - 0.03, z + 0.44], 0.03);
  B(M.CHAR, x + dw / 2 + 0.22, dh + 0.02, z + 0.08, 0.08, 0.12, 0.06);
  B(M.BUTTER, x + dw / 2 + 0.22, dh - 0.05, z + 0.13, 0.12, 0.14, 0.1);
  // steps out to the catalog's front line
  const front = o.d / 2;
  B(M.STEP, x, 0.04, (F.Z1 + front) / 2, dw + 0.6, 0.08, front - F.Z1, { uv: 0.5 });
  B(M.STEP, x, 0.1, F.Z1 + 0.19, dw + 0.3, 0.06, 0.22, { uv: 0.5 });
  // plates and mailbox on the pier (or beside the door on the return pier)
  const px = fl - 0.22;
  if (px - 0.18 > F.xl) {
    art(M.ATLAS, o.plate, px, 1.6, z + 0.045, 0.34, 0.11);
    art(M.ATLAS, REG.welcome, px, 1.32, z + 0.045, 0.34, 0.065);
    B(M.NAVY, px, 0.95, z + 0.09, 0.24, 0.3, 0.1); B(M.BRASS, px, 1.0, z + 0.142, 0.16, 0.02, 0.01);
  } else {
    art(M.ATLAS, o.plate, x, H - 0.25 > top + 0.2 ? (top + H) / 2 : dh + 0.6, z + 0.045, 0.34, 0.11);
  }
  return { x, z, dw, left: fl, right: fr + 0.24 };
}

/** A low planter sill along the open front from x0 to x1 (keeps the front open; flowers on it). */
export function planterSill(M, F, o, x0, x1, gaps = []) {
  const z = F.Z1 - 0.2, L = x1 - x0, cx = (x0 + x1) / 2;
  B(o.BASE, cx, 0.32, z, L, 0.4, 0.3, { uv: 1 });
  B(o.TRIM, cx, 0.54, z, L + 0.02, 0.04, 0.34);
  B(M.LEAF, cx, 0.6, z, L - 0.1, 0.08, 0.2);
  const n = Math.max(2, Math.round(L / 0.45));
  for (let i = 0; i < n; i++) C([M.BLUSH, M.BUTTER, M.LILAC, M.PEACH][i % 4], x0 + (L * (i + 0.5)) / n, 0.68, z + ((i % 2) - 0.5) * 0.08, 0.09, 0.1, { seg: 6, bevel: 0.05 });
}

/** A lab desk (bench top on panel legs) with a big screen on a stand behind and three sample jars. */
export function labDesk(M, x, z, o = {}) {
  const w = o.w ?? 2.3, d = 1.0, top = o.top ?? 1.22, leg = o.LEG ?? M.TEAL;
  B(M.WHITE, x, top, z, w, 0.06, d);
  B(o.EDGE ?? M.OAK, x, top - 0.045, z + d / 2 - 0.01, w, 0.03, 0.02);
  for (const s of [-1, 1]) B(leg, x + s * (w / 2 - 0.08), (0.12 + top - 0.03) / 2, z, 0.1, top - 0.15, d - 0.1);
  B(leg, x - w / 4, top - 0.2, z + 0.02, w / 2 - 0.2, 0.3, d - 0.2); // drawer bank
  for (const dy of [-0.07, 0.07]) B(M.STEEL, x - w / 4, top - 0.2 + dy, z + d / 2 - 0.08, 0.2, 0.025, 0.02);
  B(leg, x, 0.3, z - 0.1, w - 0.2, 0.04, 0.05); // foot rail
  // the big screen on its stand (the original's board behind the desk)
  const sz = z - d / 2 + 0.06, sy = top + 0.6;
  B(M.CHAR, x, top + 0.12, sz, 0.3, 0.2, 0.06);
  B(M.CHAR, x, sy, sz, 1.1, 0.72, 0.06);
  art(M.ATLAS, o.screen ?? REG.graph, x, sy, sz + 0.032, 1.0, 0.62);
  // jars on the bench (mint glass, caps), a keyboard, a notebook, a stool
  for (const [i, dx] of [-0.7, 0, 0.7].entries()) {
    const jx = x + dx * (w / 2.3);
    if (Math.abs(dx) < 0.1) { B(M.CHAR, jx, top + 0.04, z + 0.22, 0.5, 0.02, 0.16); continue; }
    C(o.JAR ?? M.MINT, jx, top + 0.2, z + 0.05, 0.13, 0.34, { seg: 8, bevel: 0.03 });
    C(M.WHITE, jx, top + 0.39, z + 0.05, 0.08, 0.06, { seg: 8 });
    C([M.CLAY, M.NAVY][i % 2], jx, top + 0.43, z + 0.05, 0.085, 0.03, { seg: 8 });
  }
  B(o.NOTE ?? M.BUTTER, x + w / 2 - 0.35, top + 0.04, z + 0.25, 0.3, 0.02, 0.22);
  C(o.STOOL ?? M.CLAY, x + 0.25, 0.72, z + 0.75, 0.2, 0.06, { seg: 10 });
  C(M.STEEL, x + 0.25, 0.42, z + 0.75, 0.03, 0.56, { seg: 6 });
  C(M.STEEL, x + 0.25, 0.14, z + 0.75, 0.18, 0.03, { seg: 10 });
}

/** The environmental chamber unit (both 292 and 294): plinth with louvres, a tall control cabinet on its left and the
 * cube chamber with a round porthole door on its right, piped together. x, z: the plinth's centre. */
export function chamberUnit(M, x, z, o = {}) {
  const BASE = o.BASE ?? M.TEAL, BODY = o.BODY ?? M.WHITE;
  // plinth
  R(BASE, x, 0.36, z, 2.17, 0.5, 1.7, 0.04);
  for (let i = 0; i < 5; i++) B(M.STEEL, x - 0.8 + i * 0.13, 0.36, z + 0.852, 0.08, 0.3, 0.01);
  B(M.CHAR, x, 0.14, z, 2.05, 0.06, 1.6);
  // tall control cabinet with display, buttons, door seam and handle
  const cx = x - 0.7;
  R(BODY, cx, 1.47, z, 0.46, 1.71, 1.24, 0.04);
  art(M.ATLAS, REG.panel, cx + 0.232, 1.85, z + 0.15, 0.62, 0.31, '+x');
  art(M.ATLAS, REG.panel, cx, 1.95, z + 0.622, 0.4, 0.2);
  B(M.STEEL, cx, 1.47, z + 0.625, 0.01, 1.5, 0.01);
  B(M.STEEL, cx + 0.08, 1.3, z + 0.64, 0.03, 0.3, 0.03);
  B(o.ACCENT ?? M.CLAY, cx, 2.37, z, 0.5, 0.08, 1.28);
  // the cube chamber, rounded, with its porthole door: rim, glass, hinge, latch, status lamp
  const qx = x + 0.47, qy = 1.12, qz = z;
  R(BODY, qx, qy, qz, 1.08, 1.01, 1.01, 0.06);
  B(o.ACCENT ?? M.CLAY, qx, qy + 0.52, qz, 1.0, 0.04, 0.95);
  ring(BASE, qx, qy, qz + 0.53, 0.3, 0.07, 0.07, 14);
  C(M.GLASS, qx, qy, qz + 0.515, 0.27, 0.02, { axis: 'z', seg: 16 });
  if (o.inside) art(M.ATLAS, o.inside, qx, qy, qz + 0.528, 0.34, 0.34);
  B(M.STEEL, qx - 0.38, qy, qz + 0.52, 0.06, 0.2, 0.04);
  B(M.STEEL, qx + 0.38, qy, qz + 0.53, 0.05, 0.12, 0.06);
  C(o.LAMP ?? M.SAGE, qx + 0.4, qy + 0.38, qz + 0.51, 0.04, 0.03, { axis: 'z', seg: 8 });
  art(M.ATLAS, REG.chamber, qx, qy - 0.4, qz + 0.507, 0.5, 0.09);
  // pipes from the cabinet over to the chamber
  for (const dz of [-0.25, 0.25]) C(M.STEEL, (cx + 0.23 + qx - 0.54) / 2, 1.5, z + dz, 0.04, qx - 0.54 - cx - 0.23 + 0.04, { axis: 'x', seg: 8 });
}
