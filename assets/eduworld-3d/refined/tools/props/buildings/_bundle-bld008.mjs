// Shared parts for bundle bld008 (four science field stations: 화산 가스 관측소, 토석류 실험 수로장,
// 야생동물 치료 재활동, 해양동물 구조 재활센터). The originals are open dioramas (floor slab, back wall, two side walls,
// a roof over the back strip only, no front wall), so the rooms and their equipment show. One material table, one
// glass atlas and one sign atlas for all four (6 textures each: render, concrete, glass, signs, wood, roof).
import { box, roundedBox, cylinder, decal, transform, prism } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, woodTexture, roofTexture, drawing } from '../../style.mjs';

export { P, box, roundedBox, cylinder, decal, transform, prism };
const lin = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const ink = (c) => `rgb(${c.map(Math.round).join(',')})`;
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
const FONT = 'WenQuanYi Zen Hei';

// ---- materials (indices shared by every script of the bundle)
export const WALL = 0, WALL2 = 1, CONC = 2, GLASS = 3, SIGN = 4, WOOD = 5, ROOF = 6;
export const IVORY = 7, TEAL = 8, NAVY = 9, MINT = 10, SAGE = 11, CLAY = 12, STEEL = 13, DARK = 14, BUTTER = 15;
export const ACCENT = 16, LEAF = 17, BLUSH = 18, PEACH = 19, SKY = 20, LILAC = 21, WHITE = 22, SAND = 23, TRIM = 24;
export const INNER = 25, FLOOR = 26, WATER = 27, ROCK = 28, MUD = 29, RED = 30, ORANGE = 31;

/** The material table and textures. look: {wall, wall2, roof, accent, trim, inner, floor, conc}. */
export async function finish(look) {
  const textures = [
    await plasterTexture([248, 246, 240], { size: 256 }), await concreteTexture([240, 236, 228], { size: 128, joint: 0.5 }),
    await glassAtlas(), await signAtlas(), await woodTexture('oak', { size: 128, marks: false }), await roofTexture([246, 246, 242], { rows: 8, size: 128 }),
  ];
  const tex = (name, t, c) => ({ name, texture: t, color: lin(c) });
  const col = (name, c) => ({ name, color: lin(c) });
  const materials = [
    tex('Walls (painted render)', 0, look.wall), tex('Base band render', 0, look.wall2),
    tex('Concrete steps and slabs', 1, look.conc || [226, 214, 190]), { name: 'Opaque glass with rooms behind', texture: 2 }, { name: 'Korean signs and plates', texture: 3 },
    tex('Oak boards', 4, [255, 255, 255]), tex('Roof tiles', 5, look.roof),
    col('Ivory trim', P.ivory), col('Teal', P.teal), col('Navy', P.navy), col('Mint', P.mint), col('Sage', P.sage), col('Terracotta', P.clay),
    col('Steel', P.steel), col('Charcoal', P.charcoal), col('Butter light', P.butter), col('Accent', look.accent), col('Leaf green', [118, 170, 106]),
    col('Blush', P.blush), col('Peach', P.peach), col('Sky', P.sky), col('Lilac', P.lilac), col('White', P.white), col('Sand', P.sand), col('Trim', look.trim || P.teal),
    tex('Inner walls (paint)', 0, look.inner || [250, 246, 236]), tex('Floor finish', 1, look.floor || [214, 220, 210]),
    col('Water', [120, 212, 232]), col('Volcanic rock', [124, 104, 96]), col('Mud and sediment', [178, 140, 100]), col('Signal red', [222, 98, 84]), col('Hazard orange', [240, 160, 80]),
  ];
  return { materials, textures };
}

// ---- atlases
async function glassAtlas() {
  // 256 x 256: four 128 px cells, each a pane with a room behind it (curtain edges, sky streak from glassTexture)
  const g = await glassTexture({ tint: [176, 206, 222], curtain: P.ivory, size: 128 });
  const bg = `data:${g.mime};base64,${g.data.toString('base64')}`;
  const cell = (x, y, body, img = true) => `<g transform="translate(${x},${y})">${img ? `<image href="${bg}" width="128" height="128"/>` : ''}${body}<path d="M14 40L60 0H76L14 56Z" fill="#fff" opacity=".2"/></g>`;
  const bottle = (x, y, c) => `<rect x="${x}" y="${y}" width="9" height="16" rx="2" fill="${c}"/><rect x="${x + 2}" y="${y - 4}" width="5" height="4" fill="${C.white}"/>`;
  const fish = (x, y, c, s = 1) => `<path d="M${x} ${y}q${10 * s} ${-8 * s} ${20 * s} 0q${-10 * s} ${8 * s} ${-20 * s} 0zM${x + 20 * s} ${y}l${7 * s} ${-6 * s}v${12 * s}z" fill="${c}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  ${cell(0, 0, `<rect x="13" y="22" width="102" height="94" fill="${C.cream}" opacity=".6"/><rect x="14" y="86" width="100" height="8" fill="${C.ivory}"/><rect x="18" y="94" width="6" height="30" fill="${C.navy}"/><rect x="104" y="94" width="6" height="30" fill="${C.navy}"/>
    <rect x="22" y="34" width="46" height="34" rx="3" fill="${C.navy}"/><rect x="26" y="38" width="38" height="26" fill="#2e5a52"/><path d="M28 58l8-10 7 5 8-12 10 6" stroke="#9fe0c0" stroke-width="3" fill="none"/>
    <rect x="74" y="44" width="34" height="40" rx="3" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/><circle cx="84" cy="58" r="6" fill="${C.clay}"/><rect x="92" y="52" width="12" height="4" fill="${C.teal}"/><rect x="92" y="60" width="12" height="4" fill="${C.butter}"/><rect x="80" y="72" width="22" height="6" fill="${C.navy}"/>`)}
  ${cell(128, 0, `<rect x="13" y="16" width="102" height="100" fill="#e8f2e6" opacity=".7"/>
    ${[48, 84].map((y) => `<rect x="16" y="${y}" width="60" height="5" fill="${C.ivory}"/>${[20, 32, 44, 56].map((x, i) => bottle(x, y - 17, [C.blush, C.sky, C.butter, C.mint][(i + y) % 4])).join('')}`).join('')}
    <rect x="84" y="26" width="26" height="26" rx="4" fill="${C.white}"/><path d="M93 30h8v8h8v8h-8v8h-8v-8h-8v-8h8z" transform="translate(-4 -2) scale(.9)" fill="#de6254"/>
    <rect x="16" y="96" width="96" height="20" fill="${C.sage}" opacity=".7"/><ellipse cx="96" cy="94" rx="14" ry="8" fill="#b88a5c"/><circle cx="106" cy="88" r="5" fill="#b88a5c"/>`)}
  ${cell(0, 128, `<rect x="12" y="10" width="104" height="108" fill="#5fb6cf" opacity=".85"/><rect x="12" y="10" width="104" height="14" fill="#a8e0ec" opacity=".8"/>
    ${fish(24, 50, C.peach)}${fish(70, 40, C.butter, 0.8)}${fish(56, 78, C.blush, 1.1)}${fish(88, 96, C.white, 0.7)}
    <circle cx="40" cy="34" r="3" fill="#e8f8fb"/><circle cx="44" cy="26" r="2" fill="#e8f8fb"/><circle cx="96" cy="62" r="3" fill="#e8f8fb"/>
    <path d="M20 118q6-30 2-44M30 118q-4-24 4-36M104 118q6-26 0-40" stroke="#5c9c68" stroke-width="5" fill="none"/><rect x="12" y="110" width="104" height="8" fill="${C.sand}"/>`)}
  ${cell(128, 128, `<rect x="0" y="0" width="128" height="128" fill="#2f5d57"/><rect x="5" y="5" width="118" height="118" rx="6" fill="none" stroke="#9fe0c0" stroke-width="2"/>
    <text x="64" y="22" text-anchor="middle" font-family="${FONT}" font-size="13" fill="#e9fff4">실시간 가스 농도</text>
    <path d="M12 30V92H118" stroke="#cfeee0" stroke-width="2" fill="none"/>
    <path d="M14 80L30 72 44 76 58 56 72 62 86 40 100 48 116 34" stroke="#ffd27a" stroke-width="3" fill="none"/>
    <path d="M14 88L30 84 44 86 58 78 72 80 86 70 100 74 116 66" stroke="#9fe0c0" stroke-width="3" fill="none"/>
    <text x="10" y="110" font-family="${FONT}" font-size="12" fill="#ffd27a">SO₂ 0.12ppm</text><text x="72" y="110" font-family="${FONT}" font-size="12" fill="#9fe0c0">CO₂ 412</text>
    <circle cx="112" cy="16" r="5" fill="#7fe08a"/>`, false)}
  </svg>`;
  return drawing(svg, 256, 256);
}
export const CELL = { lab: [0, 0], vet: [1, 0], sea: [0, 1], gas: [1, 1] };

/** Building names for the four signboards (row i of the sign atlas). */
export const NAMES = [
  { name: '화산 가스 관측소', bg: [244, 190, 160], fg: P.navy, icon: 'volcano' },
  { name: '토석류 실험 수로장', bg: P.butter, fg: [100, 76, 56], icon: 'flow' },
  { name: '야생동물 치료 재활동', bg: P.mint, fg: P.navy, icon: 'paw' },
  { name: '해양동물 구조 재활센터', bg: P.sky, fg: P.navy, icon: 'wave' },
];
const PLATES = ['41-2', '41-3', '41-5', '41-6'];
const SMALL = [['출입주의', [250, 214, 120]], ['관측중', P.mint], ['재활용', P.sage], ['일반쓰레기', P.sky]];
const NOTES = [['가스 경보 단계', P.peach], ['실험 일정', P.butter], ['치료 일지', P.mint], ['구조 신고 안내', P.sky]];
const STRIPS = [['진료중', P.mint], ['실험중', [250, 214, 120]], ['구조 출동', [244, 170, 160]], ['방문 환영', P.sky]];

async function signAtlas() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`;
  NAMES.forEach((n, i) => {
    const y = i * 72;
    s += `<rect x="0" y="${y}" width="512" height="72" fill="${ink(n.bg)}"/><rect x="4" y="${y + 4}" width="504" height="64" rx="10" fill="none" stroke="${ink(n.fg)}" stroke-width="4" opacity=".7"/>`;
    s += `<circle cx="40" cy="${y + 36}" r="25" fill="${C.ivory}"/>`;
    if (n.icon === 'volcano') s += `<path d="M18 ${y + 54}L34 ${y + 28}H46L62 ${y + 54}Z" fill="#8c6a5a"/><path d="M34 ${y + 28}L38 ${y + 34}L42 ${y + 30}L46 ${y + 28}Z" fill="#e8643c"/><circle cx="36" cy="${y + 20}" r="5" fill="#bbb"/><circle cx="45" cy="${y + 15}" r="6" fill="#ccc"/>`;
    if (n.icon === 'flow') s += `<path d="M16 ${y + 26}Q30 ${y + 26} 40 ${y + 40}T64 ${y + 52}V${y + 58}H16Z" fill="#a67a52"/><circle cx="30" cy="${y + 44}" r="5" fill="#6d5544"/><circle cx="46" cy="${y + 50}" r="4" fill="#6d5544"/><path d="M18 ${y + 20}Q32 ${y + 18} 44 ${y + 32}" stroke="#5fb6cf" stroke-width="4" fill="none"/>`;
    if (n.icon === 'paw') s += `<ellipse cx="40" cy="${y + 44}" rx="11" ry="9" fill="#7a5a44"/>${[[26, 32], [34, 24], [46, 24], [54, 32]].map(([px, py]) => `<circle cx="${px}" cy="${y + py}" r="5" fill="#7a5a44"/>`).join('')}<path d="M54 ${y + 48}h8m-4 -4v8" stroke="#de6254" stroke-width="3"/>`;
    if (n.icon === 'wave') s += `<path d="M16 ${y + 46}q6-6 12 0t12 0 12 0 12 0V${y + 58}H16Z" fill="#5fb6cf"/><path d="M24 ${y + 38}q10-16 26-8q-4 2-4 6q-10-4-22 2z" fill="#6c7f94"/><circle cx="44" cy="${y + 30}" r="2" fill="#fff"/>`;
    s += `<text x="284" y="${y + 48}" text-anchor="middle" font-family="${FONT}" font-size="${n.name.length > 10 ? 38 : 42}" font-weight="bold" fill="${ink(n.fg)}">${n.name}</text>`;
  });
  PLATES.forEach((t, i) => { const x = i * 128; s += `<rect x="${x}" y="288" width="128" height="64" fill="${C.navy}"/><rect x="${x + 4}" y="292" width="120" height="56" rx="6" fill="none" stroke="${C.ivory}" stroke-width="2"/><text x="${x + 64}" y="312" text-anchor="middle" font-family="${FONT}" font-size="13" fill="${C.ivory}">과학로</text><text x="${x + 64}" y="341" text-anchor="middle" font-family="${FONT}" font-size="26" fill="${C.ivory}">${t}</text>`; });
  SMALL.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="352" width="128" height="64" fill="${ink(c)}"/><rect x="${x + 3}" y="355" width="122" height="58" rx="8" fill="none" stroke="${C.navy}" stroke-width="3"/><text x="${x + 64}" y="${395}" text-anchor="middle" font-family="${FONT}" font-size="${t.length > 3 ? 22 : 28}" fill="${C.navy}">${t}</text>`; });
  NOTES.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="416" width="128" height="64" fill="${C.ivory}"/><rect x="${x}" y="416" width="128" height="22" fill="${ink(c)}"/><text x="${x + 64}" y="433" text-anchor="middle" font-family="${FONT}" font-size="${t.length > 5 ? 15 : 17}" fill="${C.navy}">${t}</text><path d="M${x + 12} 448H${x + 116}M${x + 12} 458H${x + 100}M${x + 12} 468H${x + 108}" stroke="${C.warmGrey}" stroke-width="4"/><rect x="${x + 1}" y="417" width="126" height="62" fill="none" stroke="${C.navy}" stroke-width="2"/>`; });
  STRIPS.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="480" width="128" height="32" fill="${ink(c)}"/><rect x="${x + 2}" y="482" width="124" height="28" rx="6" fill="none" stroke="${C.navy}" stroke-width="2"/><text x="${x + 64}" y="503" text-anchor="middle" font-family="${FONT}" font-size="19" fill="${C.navy}">${t}</text>`; });
  return drawing(s + '</svg>', 512, 512);
}

// ---- small tools
const ROT = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 };
/** Places parts built in a local frame (facing +z at the origin) on a wall. */
export function place(parts, x, y, z, facing = '+z') { for (const p of parts.flat(3)) transform(p, { rotY: ROT[facing] ?? facing, move: [x, y, z] }); return parts; }
/** A decal cropped to [sx, sy, sw, sh] px of an atlas (W x H px). */
export function crop(part, [sx, sy, sw, sh], W, H) { part.uvs = part.uvs.map((v, i) => (i % 2 ? (sy + v * sh) / H : (sx + v * sw) / W)); return part; }
export const cellCrop = (cell) => [CELL[cell][0] * 128 + 2, CELL[cell][1] * 128 + 2, 124, 124];
export const signCrop = (i) => [0, i * 72, 512, 72];
export const plateCrop = (i) => [i * 128, 288, 128, 64];
export const smallCrop = (i) => [i * 128, 352, 128, 64];
export const noteCrop = (i) => [i * 128, 416, 128, 64];
export const stripCrop = (i) => [i * 128, 480, 128, 32];
export function sticker(mat, x, y, z, w, h, facing, rect, W = 512, H = 512) { return crop(decal(mat, x, y, z, w, h, facing), rect, W, H); }
export const pane = (x, y, z, w, h, facing, cell) => crop(decal(GLASS, x, y, z, w, h, facing), cellCrop(cell), 256, 256);

/** A straight bar between two points. */
export function bar(material, a, b, width = 0.035) {
  const d = b.map((n, i) => n - a[i]), length = Math.hypot(...d);
  const part = box(material, 0, 0, 0, width, length, width);
  transform(part, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI });
  transform(part, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI, move: a.map((n, i) => (n + b[i]) / 2) });
  return part;
}
/** A cylinder along z (the kit's axis 'z' winds its faces inward: built along y, then turned). */
export function cylZ(material, cx, cy, cz, radius, length, opts = {}) {
  return transform(cylinder(material, 0, 0, 0, radius, length, { res: 10, ...opts, axis: 'y' }), { rotX: 90, move: [cx, cy, cz] });
}
export function cylX(material, cx, cy, cz, radius, length, opts = {}) {
  return transform(cylinder(material, 0, 0, 0, radius, length, { res: 10, ...opts, axis: 'y' }), { rotZ: 90, move: [cx, cy, cz] });
}
/** A small y cylinder (cheap: one band). */
export const cyl = (m, x, y, z, r, h, seg = 10, caps = true) => cylinder(m, x, y, z, r, h, { seg, res: 10, caps });

// ---- the open shell
/** Floor slab, back wall, two side walls, lighter inner skins, skirting, coping, base band and the cut front edges.
 * o: {X0, X1, Z0, Z1, H, t, base, dado}. Returns the room's inner bounds. */
export function openShell(o) {
  const { X0, X1, Z0, Z1, H } = o, t = o.t ?? 0.18, base = o.base ?? 0.45, cx = (X0 + X1) / 2, W = X1 - X0, zi = Z0 + t;
  const lt = o.leftTo ?? Z1, rt = o.rightTo ?? Z1;
  box(CONC, cx, 0.06, (Z0 + Z1) / 2, W, 0.12, Z1 - Z0, { uv: 1 });
  box(FLOOR, cx, 0.126, (zi + Z1) / 2, W - 2 * t, 0.012, Z1 - zi, { uv: 0.8, res: 2 });
  box(WALL, cx, H / 2, Z0 + t / 2, W, H, t, { res: 1.4, uv: 1.5 });
  if (o.left !== false) box(WALL, X0 + t / 2, H / 2, (zi + lt) / 2, t, H, lt - zi, { res: 1.4, uv: 1.5 });
  box(WALL, X1 - t / 2, H / 2, (zi + rt) / 2, t, H, rt - zi, { res: 1.4, uv: 1.5 });
  box(WALL2, cx, base / 2, Z0 - 0.012, W + 0.05, base, 0.03, { uv: 1.5 });
  if (o.left !== false) box(WALL2, X0 - 0.012, base / 2, (Z0 + lt) / 2, 0.03, base, lt - Z0, { uv: 1.5 });
  box(WALL2, X1 + 0.012, base / 2, (Z0 + rt) / 2, 0.03, base, rt - Z0, { uv: 1.5 });
  const ih = H - 0.13, iy = 0.13 + ih / 2;
  box(INNER, cx, iy, zi + 0.006, W - 2 * t, ih, 0.012, { res: 1.4, uv: 1.5 });
  if (o.left !== false) box(INNER, X0 + t + 0.006, iy, (zi + lt) / 2, 0.012, ih, lt - zi, { res: 1.4, uv: 1.5 });
  box(INNER, X1 - t - 0.006, iy, (zi + rt) / 2, 0.012, ih, rt - zi, { res: 1.4, uv: 1.5 });
  if (o.dado != null) {
    box(o.dado, cx, 0.6, zi + 0.014, W - 2 * t, 0.9, 0.006);
    if (o.left !== false) box(o.dado, X0 + t + 0.014, 0.6, (zi + lt) / 2, 0.006, 0.9, lt - zi);
    box(o.dado, X1 - t - 0.014, 0.6, (zi + rt) / 2, 0.006, 0.9, rt - zi);
  }
  box(TRIM, cx, 0.18, zi + 0.016, W - 2 * t, 0.1, 0.02);
  if (o.left !== false) box(TRIM, X0 + t + 0.016, 0.18, (zi + lt) / 2, 0.02, 0.1, lt - zi);
  box(TRIM, X1 - t - 0.016, 0.18, (zi + rt) / 2, 0.02, 0.1, rt - zi);
  const cop = o.coping ?? IVORY;
  box(cop, cx, H + 0.02, Z0 + t / 2, W + 0.06, 0.04, t + 0.06);
  if (o.left !== false) box(cop, X0 + t / 2, H + 0.02, (Z0 + lt) / 2 + 0.015, t + 0.06, 0.04, lt - Z0 + 0.03);
  box(cop, X1 - t / 2, H + 0.02, (Z0 + rt) / 2 + 0.015, t + 0.06, 0.04, rt - Z0 + 0.03);
  if (o.edges !== false) {
    if (o.left !== false) box(TRIM, X0 + t / 2, H / 2, lt - 0.02, t + 0.05, H, 0.06);
    box(TRIM, X1 - t / 2, H / 2, rt - 0.02, t + 0.05, H, 0.06);
  }
  return { X0, X1, Z0, Z1, H, t, zi, xl: X0 + t + 0.012, xr: X1 - t - 0.012, cx, W };
}

/** A gable roof strip along x over the back of the room: eaves at y, ridge h above, from z0 to z1, x span w;
 * a ridge cap and gutters on both eaves. */
export function backRoof(cx, y, z0, z1, w, h, { cap = TRIM, gutter = TRIM, gable = WALL } = {}) {
  const d = z1 - z0, cz = (z0 + z1) / 2;
  prism(ROOF, gable, cx, y, cz, w, d, h, { ridge: 'x', slab: 0.1, uv: 0.8, res: 1.2 });
  box(cap, cx, y + h + 0.03, cz, w + 0.04, 0.08, 0.16);
  for (const s of [-1, 1]) box(gutter, cx, y - 0.04, cz + s * (d / 2 + 0.03), w, 0.08, 0.08);
}

/** The door portal standing in the open front: two piers, a lintel up to `top`, the door (canopy, light, steps). */
export function portal(x, z, { w = 0.95, h = 2.0, floor = 0.12, top = 2.5, t = 0.2, pier = 0.22, mat = WALL, ...opts } = {}) {
  const fw = w + 0.2, p = [];
  for (const s of [-1, 1]) p.push(box(mat, s * (fw / 2 + pier / 2), top / 2, -t / 2, pier, top, t, { uv: 1.5 }), box(INNER, s * (fw / 2 + pier / 2), top / 2, -t - 0.006, pier, top - 0.02, 0.012));
  p.push(box(mat, 0, (floor + h + 0.1 + top) / 2, -t / 2, fw, top - floor - h - 0.1, t, { uv: 1.5 }));
  p.push(box(IVORY, 0, top + 0.02, -t / 2, fw + 2 * pier + 0.06, 0.04, t + 0.06));
  p.push(box(WALL2, 0, 0.22, 0.012, fw + 2 * pier + 0.02, 0.44, 0.02, { uv: 1.5 }));
  place(p, x, 0, z, '+z');
  return door(x, z, '+z', { w, h, floor, ...opts });
}

/** A door in a wall at (x, ., z) facing out, standing on `floor`, with a lit canopy, a push bar, a glass panel and
 * `steps` steps down to the ground in front. */
export function door(x, z, facing = '+z', { w = 0.95, h = 2.0, floor = 0.12, color = TEAL, frame = IVORY, canopy = TEAL, steps = 1, stepDepth = 0.4, canopyDepth = 0.7, cell = 'lab', light = true } = {}) {
  const p = [], y0 = floor;
  p.push(box(frame, 0, y0 + h / 2 + 0.04, 0.03, w + 0.2, h + 0.1, 0.08));
  p.push(box(color, 0, y0 + h / 2, 0.075, w - 0.04, h - 0.04, 0.05));
  p.push(pane(0, y0 + h * 0.64, 0.102, (w - 0.04) * 0.6, h * 0.4, '+z', cell));
  p.push(box(STEEL, 0, y0 + h * 0.42, 0.13, (w - 0.04) * 0.7, 0.035, 0.035));
  for (const s of [-1, 1]) p.push(box(STEEL, s * w * 0.3, y0 + h * 0.42, 0.11, 0.025, 0.025, 0.05));
  p.push(box(frame, 0, y0 + h * 0.2, 0.103, (w - 0.04) * 0.7, 0.025, 0.01));
  p.push(box(canopy, 0, y0 + h + 0.3, canopyDepth / 2, w + 0.7, 0.08, canopyDepth));
  p.push(box(frame, 0, y0 + h + 0.36, canopyDepth / 2, w + 0.74, 0.04, canopyDepth + 0.04));
  for (const s of [-1, 1]) p.push(bar(STEEL, [s * (w / 2 + 0.25), y0 + h + 0.26, canopyDepth - 0.05], [s * (w / 2 + 0.25), y0 + h - 0.15, 0.02], 0.03));
  if (light) p.push(box(BUTTER, 0, y0 + h + 0.235, canopyDepth * 0.5, 0.22, 0.04, 0.12), box(DARK, w / 2 + 0.24, y0 + h * 0.62, 0.05, 0.1, 0.14, 0.06), box(BUTTER, w / 2 + 0.24, y0 + h * 0.62, 0.085, 0.07, 0.09, 0.02));
  for (let i = 0; i < steps; i++) {
    const top = y0 * (1 - i / steps) + 0.02 * (steps - i), depth = stepDepth * (i + 1);
    p.push(box(CONC, 0, top / 2, depth / 2 + 0.02, w + 0.6 + i * 0.1, top, depth + 0.04));
  }
  return place(p, x, 0, z, facing);
}

/** A signboard: backing box and the name decal (row i of the sign atlas). */
export function signboard(i, x, y, z, w, h, facing = '+z', backing = IVORY) {
  return place([box(backing, 0, 0, 0.03, w + 0.1, h + 0.1, 0.06), sticker(SIGN, 0, 0, 0.062, w, h, '+z', signCrop(i))], x, y, z, facing);
}
/** A small plate (number plate etc.) with its rect in the sign atlas. */
export function plate(rect, x, y, z, w, h, facing = '+z', backing = NAVY) {
  return place([box(backing, 0, 0, 0.012, w + 0.03, h + 0.03, 0.024), sticker(SIGN, 0, 0, 0.026, w, h, '+z', rect)], x, y, z, facing);
}
/** A window on a wall face at (x, y, z) facing out: frame, glass with a room, mullion, sill; hood: awning colour. */
export function win(x, y, z, w, h, facing = '+z', { cell = 'lab', frame = NAVY, trim = IVORY, mull = 1, sill = 0.14, hood = null, grille = false, box: flowers = false } = {}) {
  const p = [box(frame, 0, 0, 0.02, w + 0.1, h + 0.1, 0.06), pane(0, 0, 0.052, w, h, '+z', cell)];
  for (const s of [-1, 1]) p.push(box(trim, s * (w / 2 + 0.03), 0, 0.06, 0.06, h + 0.12, 0.05));
  p.push(box(trim, 0, h / 2 + 0.03, 0.06, w + 0.12, 0.06, 0.05));
  for (let i = 1; i <= mull; i++) p.push(box(trim, -w / 2 + (i * w) / (mull + 1), 0, 0.065, 0.035, h, 0.03));
  p.push(box(trim, 0, h * 0.12, 0.066, w, 0.03, 0.03));
  p.push(box(CONC, 0, -h / 2 - 0.05, sill / 2, w + 0.24, 0.06, sill));
  if (grille) { for (let k = 0; k < Math.round(w / 0.16); k++) p.push(box(STEEL, -w / 2 + 0.08 + k * 0.16, -h * 0.2, 0.12, 0.02, h * 0.55, 0.02)); p.push(box(STEEL, 0, h * 0.07, 0.12, w, 0.025, 0.025)); }
  if (flowers) {
    p.push(box(WOOD, 0, -h / 2 - 0.18, 0.15, w * 0.9, 0.16, 0.18));
    for (let k = 0; k < 3; k++) p.push(box(k % 2 ? SAGE : LEAF, -w * 0.3 + k * w * 0.3, -h / 2 - 0.06, 0.15, 0.2, 0.12, 0.14), box([BLUSH, BUTTER, WHITE][k], -w * 0.3 + k * w * 0.3 + 0.03, -h / 2 + 0.01, 0.17, 0.07, 0.06, 0.07));
  }
  if (hood !== null) for (let i = 0; i < 4; i++) { const a = box(i % 2 ? WHITE : hood, -w / 2 - 0.1 + (w + 0.2) * (i + 0.5) / 4, 0, 0, (w + 0.2) / 4, 0.04, 0.2); transform(a, { rotX: 30, move: [0, h / 2 + 0.14, 0.1] }); p.push(a); }
  return place(p, x, y, z, facing);
}

/** An air-conditioner outdoor unit on a wall bracket (or the ground when ground). */
export function acUnit(x, y, z, facing = '+z', ground = y <= 0.05) {
  const p = [box(WHITE, 0, 0.3, 0.17, 0.8, 0.56, 0.3), box(DARK, -0.12, 0.3, 0.322, 0.4, 0.4, 0.01),
    cylZ(STEEL, -0.12, 0.3, 0.33, 0.16, 0.02, { seg: 10 }), box(STEEL, 0.25, 0.3, 0.323, 0.16, 0.36, 0.01)];
  for (let k = 0; k < 2; k++) p.push(box(STEEL, -0.12, 0.22 + k * 0.16, 0.335, 0.4, 0.014, 0.014));
  if (!ground) for (const s of [-1, 1]) { p.push(box(STEEL, s * 0.3, -0.01, 0.2, 0.04, 0.04, 0.4)); p.push(bar(STEEL, [s * 0.3, -0.01, 0.38], [s * 0.3, -0.3, 0.01], 0.035)); }
  else p.push(box(CONC, 0, 0.02, 0.17, 0.9, 0.04, 0.36));
  p.push(bar(IVORY, [0.36, 0.45, 0.06], [0.36, ground ? 0.6 : 0.95, 0.03], 0.05));
  return place(p, x, y, z, facing);
}
/** A drainpipe down a wall from y1 to the ground, with a shoe and a hopper head. */
export function pipe(x, z, y1, facing = '+z', mat = TRIM) {
  const p = [cyl(mat, 0, y1 / 2, 0.06, 0.045, y1, 6, false), box(mat, 0, 0.06, 0.12, 0.1, 0.08, 0.16), box(mat, 0, y1 - 0.02, 0.06, 0.14, 0.08, 0.12)];
  for (const k of [0.3, 0.7]) p.push(box(STEEL, 0, y1 * k, 0.03, 0.12, 0.03, 0.06));
  return place(p, x, 0, z, facing);
}
/** A Korean rooftop water tank on a steel stand, standing on y. */
export function waterTank(x, y, z, r = 0.38, h = 0.7, mat = SKY) {
  const p = [];
  for (const sx of [-1, 1]) p.push(box(STEEL, x + sx * r * 0.6, y + 0.1, z, 0.08, 0.2, r * 2));
  p.push(box(STEEL, x, y + 0.22, z, r * 2, 0.04, r * 2));
  p.push(cylinder(mat, x, y + 0.24 + h / 2, z, r, h, { seg: 12, res: 0.5, bevel: 0.04 }));
  for (const k of [0.3, 0.7]) p.push(cylinder(WHITE, x, y + 0.24 + h * k, z, r + 0.012, 0.04, { seg: 12, res: 10, caps: false }));
  p.push(cyl(mat, x, y + 0.27 + h, z, r * 0.35, 0.08, 8));
  return p;
}
/** A mushroom roof vent. */
export function vent(x, y, z, h = 0.4, mat = STEEL) {
  return [cyl(mat, x, y + h / 2, z, 0.07, h, 8), cyl(mat, x, y + h + 0.04, z, 0.15, 0.08, 8), cyl(DARK, x, y + h - 0.02, z, 0.09, 0.05, 8, false)];
}
/** A potted plant on the ground (or on y). kind: 'bush' | 'tall' | 'flower'. */
export function pot(x, z, { y = 0, r = 0.18, kind = 'bush', flower = BLUSH, potMat = CLAY } = {}) {
  const h = r * 1.4, p = [cyl(potMat, x, y + h / 2, z, r, h, 8, false), box(DARK, x, y + h + 0.005, z, r * 1.3, 0.01, r * 1.3)];
  if (kind === 'tall') {
    p.push(bar(WOOD, [x, y + h, z], [x, y + h + r * 4, z], 0.04));
    for (let k = 0; k < 4; k++) p.push(transform(box(LEAF, 0, 0, 0, r * 1.4, 0.03, r * 0.6), { rotZ: (k % 2 ? 30 : -30), rotY: k * 50, move: [x, y + h + r * (1 + k * 0.8), z] }));
  } else {
    p.push(box(LEAF, x, y + h + r * 0.6, z, r * 1.9, r * 1.2, r * 1.9));
    p.push(transform(box(SAGE, 0, 0, 0, r * 1.5, r * 1.1, r * 1.5), { rotY: 45, move: [x, y + h + r * 0.95, z] }));
    if (kind === 'flower') for (let k = 0; k < 3; k++) p.push(box(flower, x + (k - 1) * r * 0.55, y + h + r * 1.55, z + (k % 2 ? r * 0.4 : -r * 0.3), r * 0.4, r * 0.3, r * 0.4));
  }
  return p;
}
/** Two wheelie bins (recycling, general) facing `facing` at (x, z). */
export function bins(x, z, facing = '+z') {
  const p = [];
  [[SAGE, 2], [SKY, 3]].forEach(([m, label], i) => {
    const bx = (i - 0.5) * 0.6;
    p.push(box(m, bx, 0.43, 0, 0.52, 0.82, 0.56), box(m === SAGE ? LEAF : NAVY, bx, 0.87, -0.02, 0.56, 0.07, 0.62));
    p.push(sticker(SIGN, bx, 0.58, 0.282, 0.38, 0.19, '+z', smallCrop(label)));
    p.push(box(DARK, bx, 0.07, -0.25, 0.48, 0.12, 0.1));
  });
  return place(p, x, 0, z, facing);
}
/** A wooden slatted bench. */
export function bench(x, z, facing = '+z', len = 1.3) {
  const p = [];
  for (const s of [-1, 1]) { p.push(box(NAVY, s * (len / 2 - 0.12), 0.22, 0, 0.06, 0.44, 0.42)); p.push(box(NAVY, s * (len / 2 - 0.12), 0.62, -0.2, 0.05, 0.4, 0.05)); }
  for (const k of [-0.13, 0, 0.13]) p.push(box(WOOD, 0, 0.45, k, len, 0.05, 0.11));
  for (const k of [0.6, 0.74]) p.push(box(WOOD, 0, k, -0.21, len, 0.1, 0.04));
  return place(p, x, 0, z, facing);
}
/** A bicycle stand with one bicycle, the bike along local z. */
export function bikeRack(x, z, facing = '+z', bikeColor = BLUSH) {
  const p = [];
  for (const k of [-0.2, 0.62]) p.push(box(STEEL, k, 0.4, -0.25, 0.04, 0.8, 0.04), box(STEEL, k, 0.4, 0.25, 0.04, 0.8, 0.04), box(STEEL, k, 0.8, 0, 0.04, 0.04, 0.54));
  for (const s of [-1, 1]) { p.push(cylX(DARK, 0.22, 0.33, s * 0.5, 0.32, 0.04, { seg: 12 })); p.push(cylX(STEEL, 0.22, 0.33, s * 0.5, 0.06, 0.06, { seg: 6 })); }
  p.push(bar(bikeColor, [0.22, 0.33, -0.5], [0.22, 0.62, -0.05], 0.05), bar(bikeColor, [0.22, 0.62, -0.05], [0.22, 0.33, 0.5], 0.05));
  p.push(bar(bikeColor, [0.22, 0.33, -0.5], [0.22, 0.33, 0.0], 0.045), bar(bikeColor, [0.22, 0.33, 0.0], [0.22, 0.62, -0.05], 0.045), bar(bikeColor, [0.22, 0.62, -0.05], [0.22, 0.66, 0.4], 0.045));
  p.push(box(DARK, 0.22, 0.72, -0.12, 0.1, 0.05, 0.22), box(DARK, 0.22, 0.85, 0.4, 0.46, 0.035, 0.035), box(WOOD, 0.22, 0.6, 0.6, 0.24, 0.16, 0.2));
  return place(p, x, 0, z, facing);
}
/** A striped awning sloping out from a wall. */
export function awning(x, y, z, w, depth, facing = '+z', colors = [ACCENT, WHITE], slope = 22) {
  const p = [], n = Math.max(3, Math.round(w / 0.3)), sw = w / n, len = depth / Math.cos((slope * Math.PI) / 180);
  for (let i = 0; i < n; i++) {
    p.push(transform(box(colors[i % 2], -w / 2 + sw * (i + 0.5), 0, len / 2, sw, 0.04, len), { rotX: slope }));
    p.push(box(colors[i % 2], -w / 2 + sw * (i + 0.5), -Math.sin((slope * Math.PI) / 180) * len - 0.08, depth, sw, 0.14, 0.025));
  }
  p.push(box(STEEL, 0, 0.02, 0.02, w + 0.06, 0.06, 0.05));
  return place(p, x, y, z, facing);
}
/** A planter box with low shrubs along x. */
export function planter(x, z, len, { y = 0, d = 0.4, flowers = [BLUSH, BUTTER], mat = WOOD } = {}) {
  const p = [box(mat, x, y + 0.2, z, len, 0.4, d), box(DARK, x, y + 0.405, z, len - 0.08, 0.01, d - 0.08)];
  const n = Math.max(2, Math.round(len / 0.38));
  for (let i = 0; i < n; i++) {
    const px = x - len / 2 + (len * (i + 0.5)) / n;
    p.push(transform(box(i % 2 ? SAGE : LEAF, 0, 0, 0, 0.3, 0.26, d * 0.8), { rotY: i * 17, move: [px, y + 0.52, z] }));
    if (flowers.length && i % 2 === 0) p.push(box(flowers[(i / 2) % flowers.length], px, y + 0.68, z, 0.12, 0.06, 0.12));
  }
  return p;
}
/** A ceiling tube light along x under a ceiling at y. */
export function tube(x, y, z, len = 1.1) { return [box(WHITE, x, y - 0.03, z, len, 0.05, 0.14), box(BUTTER, x, y - 0.065, z, len - 0.08, 0.025, 0.08)]; }
/** A pinned notice on a wall. */
export function notice(x, y, z, facing, i = 0, w = 0.44) {
  return place([box(WOOD, 0, 0, 0.01, w + 0.06, w * 0.5 + 0.06, 0.02), sticker(SIGN, 0, 0, 0.022, w, w * 0.5, '+z', noteCrop(i))], x, y, z, facing);
}
/** A work bench along local x (depth 0.6) with its back to the wall; items: 'monitor', 'analyzer', 'jars', 'sink', 'meds', 'boxes'. */
export function workBench(x, z, len, facing = '+z', items = [], { top = WHITE, body = IVORY, door: dm = ACCENT, h = 0.9, y0 = 0.12 } = {}) {
  const p = [box(body, 0, y0 + h / 2 - 0.02, 0, len, h - 0.04, 0.56), box(top, 0, y0 + h - 0.02, 0.02, len + 0.04, 0.05, 0.62)];
  const n = Math.max(1, Math.round(len / 0.6));
  for (let i = 0; i < n; i++) {
    const dx = -len / 2 + (len * (i + 0.5)) / n;
    p.push(box(dm, dx, y0 + h / 2, 0.285, len / n - 0.06, h - 0.24, 0.02), box(STEEL, dx + (i % 2 ? -1 : 1) * (len / n / 2 - 0.1), y0 + h * 0.6, 0.3, 0.03, 0.12, 0.025));
  }
  const y = y0 + h + 0.005, at = (i) => -len / 2 + (len * (i + 0.5)) / items.length;
  items.forEach((it, i) => {
    const ix = at(i);
    if (it === 'monitor') p.push(box(NAVY, ix, y + 0.33, -0.12, 0.6, 0.4, 0.04), pane(ix, y + 0.33, -0.098, 0.52, 0.32, '+z', 'gas'), box(STEEL, ix, y + 0.07, -0.15, 0.05, 0.14, 0.05), box(STEEL, ix, y + 0.01, -0.12, 0.24, 0.02, 0.16), box(WHITE, ix, y + 0.015, 0.13, 0.42, 0.02, 0.14));
    else if (it === 'analyzer') p.push(box(WHITE, ix, y + 0.2, -0.04, 0.48, 0.4, 0.42), box(NAVY, ix - 0.06, y + 0.24, 0.175, 0.26, 0.18, 0.02), box(LEAF, ix + 0.15, y + 0.3, 0.175, 0.05, 0.05, 0.02), box(RED, ix + 0.15, y + 0.2, 0.175, 0.05, 0.05, 0.02));
    else if (it === 'jars') for (let k = 0; k < 4; k++) { const jx = ix - 0.21 + k * 0.14; p.push(box(WHITE, jx, y + 0.09, -0.05, 0.1, 0.18, 0.1), box([MUD, SAND, ROCK, MUD][k], jx, y + 0.05, -0.04, 0.09, 0.09, 0.09)); }
    else if (it === 'sink') p.push(box(STEEL, ix, y, 0.02, 0.5, 0.02, 0.4), box(DARK, ix, y + 0.012, 0.02, 0.4, 0.01, 0.3), box(STEEL, ix, y + 0.15, -0.2, 0.04, 0.3, 0.04), box(STEEL, ix, y + 0.29, -0.11, 0.04, 0.04, 0.2));
    else if (it === 'meds') for (let k = 0; k < 3; k++) p.push(box([BLUSH, SKY, BUTTER][k], ix - 0.16 + k * 0.16, y + 0.08, -0.06, 0.1, 0.16, 0.1), box(WHITE, ix - 0.16 + k * 0.16, y + 0.18, -0.06, 0.05, 0.04, 0.05));
    else if (it === 'boxes') p.push(box(SAND, ix, y + 0.12, -0.05, 0.4, 0.24, 0.34), box(WHITE, ix, y + 0.14, 0.123, 0.16, 0.07, 0.005));
  });
  return place(p, x, 0, z, facing);
}
/** An open steel shelf unit along local x, backed to the wall, with boxes, jars and binders. */
export function shelfUnit(x, z, w, h, facing = '+z', { rows = 4, d = 0.36, frame = STEEL, fill = ['box', 'jar', 'binder'], y0 = 0.12 } = {}) {
  const p = [];
  for (const s of [-1, 1]) p.push(box(frame, s * (w / 2 - 0.02), y0 + h / 2, 0, 0.04, h, d));
  for (let r = 0; r < rows; r++) {
    const y = y0 + 0.1 + (r * (h - 0.14)) / (rows - 1);
    p.push(box(IVORY, 0, y, 0, w - 0.04, 0.03, d));
    if (r === rows - 1) break;
    const kind = fill[r % fill.length], n = Math.max(2, Math.floor((w - 0.1) / 0.26));
    for (let i = 0; i < n; i++) {
      const ix = -w / 2 + 0.1 + ((w - 0.2) * (i + 0.5)) / n;
      if (kind === 'box') p.push(box(i % 3 === 1 ? SKY : SAND, ix, y + 0.1, 0, 0.2, 0.17, d - 0.08));
      else if (kind === 'jar') p.push(box(WHITE, ix, y + 0.1, 0, 0.12, 0.17, 0.12), box([MUD, LEAF, BLUSH][i % 3], ix, y + 0.07, 0, 0.11, 0.1, 0.11));
      else if (kind === 'binder') p.push(box([TEAL, BLUSH, BUTTER, NAVY, MINT][i % 5], ix, y + 0.14, 0, 0.18, 0.25, d - 0.12));
      else if (kind === 'towel') p.push(box([WHITE, SKY, BLUSH, MINT][i % 4], ix, y + 0.07, 0, 0.22, 0.11, d - 0.06));
    }
  }
  return place(p, x, 0, z, facing);
}
/** A stool / swivel chair. */
export function chair(x, z, rotY = 0, seat = NAVY, y0 = 0.12) {
  const p = [box(DARK, 0, 0.03, 0, 0.42, 0.04, 0.06), box(DARK, 0, 0.03, 0, 0.06, 0.04, 0.42), box(STEEL, 0, 0.25, 0, 0.05, 0.42, 0.05),
    box(seat, 0, 0.48, 0, 0.42, 0.07, 0.42), box(seat, 0, 0.78, -0.2, 0.4, 0.4, 0.06)];
  for (const q of p) transform(q, { rotY, move: [x, y0, z] });
  return p;
}
/** A few rocks on the ground (rotated boxes). */
export function rocks(list, mat = ROCK) {
  return list.map(([x, y, z, s, r = 0]) => transform(box(mat, 0, 0, 0, s, s * 0.7, s * 0.85), { rotY: r + 20, rotZ: 8, move: [x, y + s * 0.46, z] }));
}
/** The sign fascia across the open front's top: a render band between the side walls with the name board on it
 * (the board keeps the atlas row's 512:72 shape). */
export function fascia(i, X0, X1, z, y0, y1, { t = 0.18, sign = IVORY, signX = null } = {}) {
  const cx = (X0 + X1) / 2, h = y1 - y0, sh = h - 0.16, sw = (sh * 512) / 72;
  box(WALL, cx, (y0 + y1) / 2, z - t / 2, X1 - X0, h, t, { uv: 1.5 });
  box(INNER, cx, (y0 + y1) / 2, z - t - 0.006, X1 - X0, h, 0.012, { uv: 1.5 });
  box(TRIM, cx, y0 + 0.03, z + 0.01, X1 - X0, 0.06, 0.04);
  box(IVORY, cx, y1 + 0.02, z - t / 2, X1 - X0 + 0.06, 0.04, t + 0.06);
  signboard(i, signX ?? cx, (y0 + y1) / 2 + 0.01, z, sw, sh, '+z', sign);
}

/** A gable roof strip along x over the back of the room whose gable ends sit on the side walls (wallW apart) while
 * the slopes overhang to w. */
export function gableStrip(cx, y, z0, z1, w, wallW, h, { cap = TRIM, gutter = TRIM } = {}) {
  const d = z1 - z0, cz = (z0 + z1) / 2;
  prism(ROOF, null, cx, y, cz, w, d, h, { ridge: 'x', slab: 0.1, uv: 0.8, res: 1.2 });
  prism(WALL, WALL, cx, y - 0.06, cz, wallW, d - 0.12, h - 0.03, { ridge: 'x', slab: 0.02, uv: 1.5, res: 10 });
  box(cap, cx, y + h + 0.03, cz, w + 0.04, 0.08, 0.16);
  for (const s of [-1, 1]) box(gutter, cx, y - 0.04, cz + s * (d / 2 + 0.03), w, 0.08, 0.08);
}
