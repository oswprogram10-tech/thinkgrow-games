// Shared parts for bundle bld012 (four science test halls: 강우 재현 실험동, 염수분무 부식시험동, 수리모형 실험홀,
// 해양파랑 수조동). The originals are open dioramas: a floor slab, a back wall with three small windows, two side walls,
// a roof over the back strip only and no front wall, so the test rigs show from the street. One material table, one
// glass atlas and one sign atlas for all four (6 textures each: render, concrete, glass, signs, floor tiles, roof metal).
import { box, roundedBox, cylinder, decal, transform, prism } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, tileTexture, metalTexture, drawing } from '../../style.mjs';

export { P, box, roundedBox, cylinder, decal, transform, prism };
const lin = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const ink = (c) => `rgb(${c.map(Math.round).join(',')})`;
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
const FONT = 'WenQuanYi Zen Hei';

// ---- materials (indices shared by every script of the bundle)
export const WALL = 0, WALL2 = 1, CONC = 2, GLASS = 3, SIGN = 4, TILE = 5, ROOF = 6;
export const IVORY = 7, TEAL = 8, NAVY = 9, MINT = 10, SAGE = 11, CLAY = 12, STEEL = 13, DARK = 14, BUTTER = 15;
export const ACCENT = 16, LEAF = 17, BLUSH = 18, PEACH = 19, SKY = 20, LILAC = 21, WHITE = 22, SAND = 23, TRIM = 24;
export const INNER = 25, FLOOR = 26, WATER = 27, SOIL = 28, RUST = 29, RED = 30, ORANGE = 31, RAIN = 32, DEEP = 33, WOOD = 34, POOL = 35;

/** The material table and textures. look: {wall, wall2, roof, accent, trim, inner, floor, conc, water}. */
export async function finish(look) {
  const textures = [
    await plasterTexture([248, 246, 240], { size: 256 }), await concreteTexture([240, 236, 228], { size: 128, joint: 0.5 }),
    await glassAtlas(), await signAtlas(), await tileTexture([250, 250, 246], { count: 4, grout: [206, 204, 196], size: 128 }),
    await metalTexture([246, 246, 244], { size: 128 }),
  ];
  const tex = (name, t, c) => ({ name, texture: t, color: lin(c) });
  const col = (name, c) => ({ name, color: lin(c) });
  const materials = [
    tex('Walls (painted render)', 0, look.wall), tex('Base band render', 0, look.wall2),
    tex('Concrete steps and slabs', 1, look.conc || [226, 214, 190]), { name: 'Opaque glass with rooms behind', texture: 2 }, { name: 'Korean signs and plates', texture: 3 },
    tex('Floor tiles', 4, look.tile || [236, 238, 232]), tex('Roof (painted metal)', 5, look.roof),
    col('Ivory trim', P.ivory), col('Teal', P.teal), col('Navy', P.navy), col('Mint', P.mint), col('Sage', P.sage), col('Terracotta', P.clay),
    col('Steel', P.steel), col('Charcoal', P.charcoal), col('Butter light', P.butter), col('Accent', look.accent), col('Leaf green', [118, 170, 106]),
    col('Blush', P.blush), col('Peach', P.peach), col('Sky', P.sky), col('Lilac', P.lilac), col('White', P.white), col('Sand', P.sand), col('Trim', look.trim || P.teal),
    tex('Inner walls (paint)', 0, look.inner || [250, 246, 236]), tex('Floor finish', 1, look.floor || [214, 220, 210]),
    col('Water', look.water || [104, 196, 204]), col('Soil and model clay', [196, 140, 98]), col('Rust', [196, 112, 70]), col('Signal red', [222, 98, 84]),
    col('Hazard orange', [240, 160, 80]), col('Rain streaks', [206, 236, 246]), col('Deep water', [72, 160, 184]), tex('Oak boards', 1, [214, 180, 138]),
    tex('Pool tiles', 4, [150, 214, 218]),
  ];
  return { materials, textures };
}

// ---- atlases
async function glassAtlas() {
  // 256 x 256: four 128 px cells (lab room, rain screen, sample cabinet, wave screen)
  const g = await glassTexture({ tint: [176, 206, 222], curtain: P.ivory, size: 128 });
  const bg = `data:${g.mime};base64,${g.data.toString('base64')}`;
  const cell = (x, y, body, img = true) => `<g transform="translate(${x},${y})">${img ? `<image href="${bg}" width="128" height="128"/>` : ''}${body}<path d="M14 40L60 0H76L14 56Z" fill="#fff" opacity=".2"/></g>`;
  const screen = (title, lines, label) => `<rect x="0" y="0" width="128" height="128" fill="#2c4f63"/><rect x="5" y="5" width="118" height="118" rx="6" fill="none" stroke="#9fd8f0" stroke-width="2"/>
    <text x="64" y="22" text-anchor="middle" font-family="${FONT}" font-size="13" fill="#eaf7ff">${title}</text><path d="M12 30V92H118" stroke="#cfe6ee" stroke-width="2" fill="none"/>${lines}
    <text x="10" y="112" font-family="${FONT}" font-size="12" fill="#ffd27a">${label}</text><circle cx="112" cy="16" r="5" fill="#7fe08a"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  ${cell(0, 0, `<rect x="13" y="22" width="102" height="94" fill="${C.cream}" opacity=".6"/><rect x="14" y="86" width="100" height="8" fill="${C.ivory}"/><rect x="18" y="94" width="6" height="30" fill="${C.navy}"/><rect x="104" y="94" width="6" height="30" fill="${C.navy}"/>
    <rect x="22" y="34" width="46" height="34" rx="3" fill="${C.navy}"/><rect x="26" y="38" width="38" height="26" fill="#2e5a6a"/><path d="M28 58l8-10 7 5 8-12 10 6" stroke="#9fd8f0" stroke-width="3" fill="none"/>
    <rect x="74" y="50" width="12" height="36" rx="3" fill="${C.sky}"/><rect x="90" y="44" width="16" height="42" rx="3" fill="${C.mint}"/><circle cx="98" cy="40" r="7" fill="${C.sage}"/><circle cx="80" cy="46" r="5" fill="${C.blush}"/>`)}
  ${cell(128, 0, screen('강우강도 mm/h', `<rect x="20" y="70" width="10" height="22" fill="#7fc8f0"/><rect x="36" y="56" width="10" height="36" fill="#7fc8f0"/><rect x="52" y="44" width="10" height="48" fill="#7fc8f0"/><rect x="68" y="60" width="10" height="32" fill="#7fc8f0"/><rect x="84" y="38" width="10" height="54" fill="#ffd27a"/><rect x="100" y="66" width="10" height="26" fill="#7fc8f0"/>`, '현재 48 mm/h'), false)}
  ${cell(0, 128, `<rect x="12" y="10" width="104" height="108" fill="${C.ivory}" opacity=".7"/>
    ${[36, 70, 104].map((y) => `<rect x="14" y="${y}" width="100" height="4" fill="${C.navy}"/>${[20, 42, 64, 86].map((x, i) => `<rect x="${x}" y="${y - 24}" width="16" height="22" fill="${['#b8c4cc', '#d49a6a', '#c97b4e', '#9eaab2'][(i + y) % 4]}"/><circle cx="${x + 8}" cy="${y - 20}" r="2" fill="${C.navy}"/>`).join('')}`).join('')}`)}
  ${cell(128, 128, screen('파고 측정 (cm)', `<path d="M14 62Q22 40 30 62T46 62T62 62T78 62T94 62T110 62" stroke="#9fe0f0" stroke-width="3" fill="none"/><path d="M14 80Q22 70 30 80T46 80T62 80T78 80T94 80T110 80" stroke="#ffd27a" stroke-width="3" fill="none"/>`, '주기 1.2초'), false)}
  </svg>`;
  return drawing(svg, 256, 256);
}
export const CELL = { lab: [0, 0], rain: [1, 0], salt: [0, 1], wave: [1, 1] };

/** Building names for the four signboards (row i of the sign atlas). */
export const NAMES = [
  { name: '강우 재현 실험동', bg: P.sky, fg: P.navy, icon: 'rain' },
  { name: '염수분무 부식시험동', bg: [248, 206, 170], fg: [96, 70, 60], icon: 'salt' },
  { name: '수리모형 실험홀', bg: P.mint, fg: P.navy, icon: 'river' },
  { name: '해양파랑 수조동', bg: [168, 214, 236], fg: [40, 76, 110], icon: 'wave' },
];
const PLATES = ['27-1', '27-3', '27-5', '27-7'];
const SMALL = [['실험중', [250, 214, 120]], ['미끄럼주의', P.peach], ['재활용', P.sage], ['일반쓰레기', P.sky]];
const NOTES = [['강우 실험 일정', P.sky], ['시편 점검표', P.peach], ['모형 실험 기록', P.mint], ['파랑 실험 안내', P.butter]];
const STRIPS = [['방문 환영', P.mint], ['보호구 착용', [250, 214, 120]], ['물 조심', P.sky], ['관계자 외 출입', P.blush]];

async function signAtlas() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`;
  NAMES.forEach((n, i) => {
    const y = i * 72;
    s += `<rect x="0" y="${y}" width="512" height="72" fill="${ink(n.bg)}"/><rect x="4" y="${y + 4}" width="504" height="64" rx="10" fill="none" stroke="${ink(n.fg)}" stroke-width="4" opacity=".7"/>`;
    s += `<circle cx="40" cy="${y + 36}" r="25" fill="${C.ivory}"/>`;
    if (n.icon === 'rain') s += `<ellipse cx="40" cy="${y + 26}" rx="18" ry="9" fill="#8fa8bc"/><circle cx="32" cy="${y + 22}" r="8" fill="#8fa8bc"/><circle cx="46" cy="${y + 20}" r="9" fill="#8fa8bc"/>${[28, 38, 48].map((x) => `<path d="M${x} ${y + 38}l-3 9" stroke="#3f9fd0" stroke-width="4" stroke-linecap="round"/>`).join('')}`;
    if (n.icon === 'salt') s += `<path d="M30 ${y + 14}q-12 16 0 24q12-8 0-24z" fill="#5fb6cf"/><rect x="38" y="${y + 34}" width="22" height="20" rx="3" fill="#c97b4e"/><circle cx="44" cy="${y + 42}" r="3" fill="#8a4a2a"/><circle cx="53" cy="${y + 47}" r="2" fill="#8a4a2a"/>`;
    if (n.icon === 'river') s += `<path d="M16 ${y + 50}Q30 ${y + 22} 44 ${y + 36}T64 ${y + 22}" stroke="#5fb6cf" stroke-width="7" fill="none"/><path d="M20 ${y + 56}h40" stroke="#a67a52" stroke-width="4"/><rect x="34" y="${y + 40}" width="10" height="8" fill="#de6254"/>`;
    if (n.icon === 'wave') s += `<path d="M16 ${y + 46}q6-10 12 0t12 0 12 0 12 0V${y + 58}H16Z" fill="#3f9fd0"/><path d="M18 ${y + 34}q8-14 20-6q-8 0-8 8z" fill="#5fb6cf"/><path d="M40 ${y + 32}q8-14 20-6q-8 0-8 8z" fill="#8fd0e6"/>`;
    s += `<text x="284" y="${y + 48}" text-anchor="middle" font-family="${FONT}" font-size="${n.name.length > 8 ? 38 : 42}" font-weight="bold" fill="${ink(n.fg)}">${n.name}</text>`;
  });
  PLATES.forEach((t, i) => { const x = i * 128; s += `<rect x="${x}" y="288" width="128" height="64" fill="${C.navy}"/><rect x="${x + 4}" y="292" width="120" height="56" rx="6" fill="none" stroke="${C.ivory}" stroke-width="2"/><text x="${x + 64}" y="312" text-anchor="middle" font-family="${FONT}" font-size="13" fill="${C.ivory}">과학로</text><text x="${x + 64}" y="341" text-anchor="middle" font-family="${FONT}" font-size="26" fill="${C.ivory}">${t}</text>`; });
  SMALL.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="352" width="128" height="64" fill="${ink(c)}"/><rect x="${x + 3}" y="355" width="122" height="58" rx="8" fill="none" stroke="${C.navy}" stroke-width="3"/><text x="${x + 64}" y="${395}" text-anchor="middle" font-family="${FONT}" font-size="${t.length > 3 ? 22 : 28}" fill="${C.navy}">${t}</text>`; });
  NOTES.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="416" width="128" height="64" fill="${C.ivory}"/><rect x="${x}" y="416" width="128" height="22" fill="${ink(c)}"/><text x="${x + 64}" y="433" text-anchor="middle" font-family="${FONT}" font-size="${t.length > 5 ? 15 : 17}" fill="${C.navy}">${t}</text><path d="M${x + 12} 448H${x + 116}M${x + 12} 458H${x + 100}M${x + 12} 468H${x + 108}" stroke="${C.warmGrey}" stroke-width="4"/><rect x="${x + 1}" y="417" width="126" height="62" fill="none" stroke="${C.navy}" stroke-width="2"/>`; });
  STRIPS.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="480" width="128" height="32" fill="${ink(c)}"/><rect x="${x + 2}" y="482" width="124" height="28" rx="6" fill="none" stroke="${C.navy}" stroke-width="2"/><text x="${x + 64}" y="503" text-anchor="middle" font-family="${FONT}" font-size="${t.length > 5 ? 16 : 19}" fill="${C.navy}">${t}</text>`; });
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
/** A cylinder along z / x (built along y, then turned). */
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
  const lt = o.leftTo ?? Z1, rt = o.rightTo ?? Z1, fl = o.floorTo ?? Z1;
  box(CONC, cx, 0.06, (Z0 + fl) / 2, W, 0.12, fl - Z0, { uv: 1 });
  box(FLOOR, cx, 0.126, (zi + fl) / 2, W - 2 * t, 0.012, fl - zi, { uv: 0.8, res: 2 });
  box(WALL, cx, H / 2, Z0 + t / 2, W, H, t, { res: 1.4, uv: 1.5 });
  box(WALL, X0 + t / 2, H / 2, (zi + lt) / 2, t, H, lt - zi, { res: 1.4, uv: 1.5 });
  box(WALL, X1 - t / 2, H / 2, (zi + rt) / 2, t, H, rt - zi, { res: 1.4, uv: 1.5 });
  box(WALL2, cx, base / 2, Z0 - 0.012, W + 0.05, base, 0.03, { uv: 1.5 });
  box(WALL2, X0 - 0.012, base / 2, (Z0 + lt) / 2, 0.03, base, lt - Z0, { uv: 1.5 });
  box(WALL2, X1 + 0.012, base / 2, (Z0 + rt) / 2, 0.03, base, rt - Z0, { uv: 1.5 });
  const ih = H - 0.13, iy = 0.13 + ih / 2;
  box(INNER, cx, iy, zi + 0.006, W - 2 * t, ih, 0.012, { res: 1.4, uv: 1.5 });
  box(INNER, X0 + t + 0.006, iy, (zi + lt) / 2, 0.012, ih, lt - zi, { res: 1.4, uv: 1.5 });
  box(INNER, X1 - t - 0.006, iy, (zi + rt) / 2, 0.012, ih, rt - zi, { res: 1.4, uv: 1.5 });
  if (o.dado != null) {
    const dh = o.dadoH ?? 0.9;
    box(o.dado, cx, 0.13 + dh / 2, zi + 0.014, W - 2 * t, dh, 0.006);
    box(o.dado, X0 + t + 0.014, 0.13 + dh / 2, (zi + lt) / 2, 0.006, dh, lt - zi);
    box(o.dado, X1 - t - 0.014, 0.13 + dh / 2, (zi + rt) / 2, 0.006, dh, rt - zi);
  }
  box(TRIM, cx, 0.18, zi + 0.016, W - 2 * t, 0.1, 0.02);
  box(TRIM, X0 + t + 0.016, 0.18, (zi + lt) / 2, 0.02, 0.1, lt - zi);
  box(TRIM, X1 - t - 0.016, 0.18, (zi + rt) / 2, 0.02, 0.1, rt - zi);
  const cop = o.coping ?? IVORY;
  if (o.copeBack !== false) box(cop, cx, H + 0.02, Z0 + t / 2, W + 0.06, 0.04, t + 0.06);
  box(cop, X0 + t / 2, H + 0.02, (Z0 + lt) / 2 + 0.015, t + 0.06, 0.04, lt - Z0 + 0.03);
  box(cop, X1 - t / 2, H + 0.02, (Z0 + rt) / 2 + 0.015, t + 0.06, 0.04, rt - Z0 + 0.03);
  if (o.edges !== false) {
    box(TRIM, X0 + t / 2, H / 2, lt - 0.02, t + 0.05, H, 0.06);
    box(TRIM, X1 - t / 2, H / 2, rt - 0.02, t + 0.05, H, 0.06);
  }
  return { X0, X1, Z0, Z1, H, t, zi, xl: X0 + t + 0.012, xr: X1 - t - 0.012, cx, W };
}

/** A flat roof slab (x0..x1, z0..z1, top at y) with a fascia band, a drip edge and a gutter on the front edge. */
export function flatRoof(x0, x1, z0, z1, y, { thick = 0.16, fascia = TRIM, edge = IVORY } = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  box(ROOF, cx, y - thick / 2, cz, w, thick, d, { uv: 1.2, res: 1.4 });
  box(edge, cx, y + 0.015, cz, w + 0.02, 0.03, d + 0.02);
  box(ROOF, cx, y + 0.032, cz, w - 0.14, 0.006, d - 0.14, { uv: 1.2 });
  box(fascia, cx, y - thick / 2, z1 + 0.02, w + 0.04, thick + 0.02, 0.04);
  box(fascia, cx, y - thick - 0.03, z1 + 0.06, w - 0.1, 0.07, 0.08);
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
  if (hood !== null) for (let i = 0; i < 4; i++) { const a = box(i % 2 ? WHITE : hood, -w / 2 - 0.1 + (w + 0.2) * (i + 0.5) / 4, 0, 0, (w + 0.2) / 4, 0.04, 0.36); transform(a, { rotX: 22, move: [0, h / 2 + 0.16, 0.17] }); p.push(a); }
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
export function waterTank(x, y, z, r = 0.38, h = 0.7, mat = SKY, stand = 0.22) {
  const p = [];
  for (const sx of [-1, 1]) p.push(box(STEEL, x + sx * r * 0.6, y + stand / 2 - 0.01, z, 0.08, stand - 0.02, r * 2));
  p.push(box(STEEL, x, y + stand, z, r * 2, 0.04, r * 2));
  p.push(cylinder(mat, x, y + stand + 0.02 + h / 2, z, r, h, { seg: 12, res: 0.5, bevel: 0.04 }));
  for (const k of [0.3, 0.7]) p.push(cylinder(WHITE, x, y + stand + 0.02 + h * k, z, r + 0.012, 0.04, { seg: 12, res: 10, caps: false }));
  p.push(cyl(mat, x, y + stand + 0.05 + h, z, r * 0.35, 0.06, 8));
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
export function bins(x, z, facing = '+z', y = 0) {
  const p = [];
  [[SAGE, 2], [SKY, 3]].forEach(([m, label], i) => {
    const bx = (i - 0.5) * 0.6;
    p.push(box(m, bx, 0.43, 0, 0.52, 0.82, 0.56), box(m === SAGE ? LEAF : NAVY, bx, 0.87, -0.02, 0.56, 0.07, 0.62));
    p.push(sticker(SIGN, bx, 0.58, 0.282, 0.38, 0.19, '+z', smallCrop(label)));
    p.push(box(DARK, bx, 0.07, -0.25, 0.48, 0.12, 0.1));
  });
  return place(p, x, y, z, facing);
}
/** A wooden slatted bench. */
export function bench(x, z, facing = '+z', len = 1.3, leg = NAVY, y = 0) {
  const p = [];
  for (const s of [-1, 1]) { p.push(box(leg, s * (len / 2 - 0.12), 0.22, 0, 0.06, 0.44, 0.42)); p.push(box(leg, s * (len / 2 - 0.12), 0.62, -0.2, 0.05, 0.4, 0.05)); }
  for (const k of [-0.13, 0, 0.13]) p.push(box(WOOD, 0, 0.45, k, len, 0.05, 0.11));
  for (const k of [0.6, 0.74]) p.push(box(WOOD, 0, k, -0.21, len, 0.1, 0.04));
  return place(p, x, y, z, facing);
}
/** A bicycle stand with one bicycle, the bike along local z. */
export function bikeRack(x, z, facing = '+z', bikeColor = BLUSH, y = 0) {
  const p = [];
  for (const k of [-0.2, 0.62]) p.push(box(STEEL, k, 0.4, -0.25, 0.04, 0.8, 0.04), box(STEEL, k, 0.4, 0.25, 0.04, 0.8, 0.04), box(STEEL, k, 0.8, 0, 0.04, 0.04, 0.54));
  for (const s of [-1, 1]) { p.push(cylX(DARK, 0.22, 0.33, s * 0.5, 0.32, 0.04, { seg: 12 })); p.push(cylX(STEEL, 0.22, 0.33, s * 0.5, 0.06, 0.06, { seg: 6 })); }
  p.push(bar(bikeColor, [0.22, 0.33, -0.5], [0.22, 0.62, -0.05], 0.05), bar(bikeColor, [0.22, 0.62, -0.05], [0.22, 0.33, 0.5], 0.05));
  p.push(bar(bikeColor, [0.22, 0.33, -0.5], [0.22, 0.33, 0.0], 0.045), bar(bikeColor, [0.22, 0.33, 0.0], [0.22, 0.62, -0.05], 0.045), bar(bikeColor, [0.22, 0.62, -0.05], [0.22, 0.66, 0.4], 0.045));
  p.push(box(DARK, 0.22, 0.72, -0.12, 0.1, 0.05, 0.22), box(DARK, 0.22, 0.85, 0.4, 0.46, 0.035, 0.035), box(WOOD, 0.22, 0.6, 0.6, 0.24, 0.16, 0.2));
  return place(p, x, y, z, facing);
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
/** A wall-mounted screen showing a glass-atlas cell. */
export function screen(x, y, z, w, h, facing, cell) {
  return place([box(NAVY, 0, 0, 0.02, w + 0.08, h + 0.08, 0.04), pane(0, 0, 0.042, w, h, '+z', cell)], x, y, z, facing);
}
/** A work bench along local x (depth 0.6) with its back to the wall; items: 'monitor', 'analyzer', 'jars', 'sink', 'boxes', 'laptop'. */
export function workBench(x, z, len, facing = '+z', items = [], { top = WHITE, body = IVORY, door: dm = ACCENT, h = 0.9, y0 = 0.12, cell = 'rain' } = {}) {
  const p = [box(body, 0, y0 + h / 2 - 0.02, 0, len, h - 0.04, 0.56), box(top, 0, y0 + h - 0.02, 0.02, len + 0.04, 0.05, 0.62)];
  const n = Math.max(1, Math.round(len / 0.6));
  for (let i = 0; i < n; i++) {
    const dx = -len / 2 + (len * (i + 0.5)) / n;
    p.push(box(dm, dx, y0 + h / 2, 0.285, len / n - 0.06, h - 0.24, 0.02), box(STEEL, dx + (i % 2 ? -1 : 1) * (len / n / 2 - 0.1), y0 + h * 0.6, 0.3, 0.03, 0.12, 0.025));
  }
  const y = y0 + h + 0.005, at = (i) => -len / 2 + (len * (i + 0.5)) / items.length;
  items.forEach((it, i) => {
    const ix = at(i);
    if (it === 'monitor') p.push(box(NAVY, ix, y + 0.33, -0.12, 0.6, 0.4, 0.04), pane(ix, y + 0.33, -0.098, 0.52, 0.32, '+z', cell), box(STEEL, ix, y + 0.07, -0.15, 0.05, 0.14, 0.05), box(STEEL, ix, y + 0.01, -0.12, 0.24, 0.02, 0.16), box(WHITE, ix, y + 0.015, 0.13, 0.42, 0.02, 0.14));
    else if (it === 'analyzer') p.push(box(WHITE, ix, y + 0.2, -0.04, 0.48, 0.4, 0.42), box(NAVY, ix - 0.06, y + 0.24, 0.175, 0.26, 0.18, 0.02), box(LEAF, ix + 0.15, y + 0.3, 0.175, 0.05, 0.05, 0.02), box(RED, ix + 0.15, y + 0.2, 0.175, 0.05, 0.05, 0.02));
    else if (it === 'jars') for (let k = 0; k < 4; k++) { const jx = ix - 0.21 + k * 0.14; p.push(box(WHITE, jx, y + 0.09, -0.05, 0.1, 0.18, 0.1), box([SKY, WATER, SOIL, SKY][k], jx, y + 0.05, -0.04, 0.09, 0.09, 0.09)); }
    else if (it === 'sink') p.push(box(STEEL, ix, y, 0.02, 0.5, 0.02, 0.4), box(DARK, ix, y + 0.012, 0.02, 0.4, 0.01, 0.3), box(STEEL, ix, y + 0.15, -0.2, 0.04, 0.3, 0.04), box(STEEL, ix, y + 0.29, -0.11, 0.04, 0.04, 0.2));
    else if (it === 'boxes') p.push(box(SAND, ix, y + 0.12, -0.05, 0.4, 0.24, 0.34), box(WHITE, ix, y + 0.14, 0.123, 0.16, 0.07, 0.005));
    else if (it === 'laptop') p.push(box(DARK, ix, y + 0.012, 0.02, 0.4, 0.02, 0.28), transform(box(DARK, 0, 0, 0, 0.4, 0.26, 0.015), { rotX: -12, move: [ix, y + 0.14, -0.13] }), pane(ix, y + 0.14, -0.115, 0.34, 0.2, '+z', cell));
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
      else if (kind === 'jar') p.push(box(WHITE, ix, y + 0.1, 0, 0.12, 0.17, 0.12), box([SKY, LEAF, BLUSH][i % 3], ix, y + 0.07, 0, 0.11, 0.1, 0.11));
      else if (kind === 'binder') p.push(box([TEAL, BLUSH, BUTTER, NAVY, MINT][i % 5], ix, y + 0.14, 0, 0.18, 0.25, d - 0.12));
      else if (kind === 'boot') p.push(box([BUTTER, NAVY][i % 2], ix, y + 0.1, 0, 0.12, 0.2, d - 0.1));
    }
  }
  return place(p, x, 0, z, facing);
}
/** A swivel chair. */
export function chair(x, z, rotY = 0, seat = NAVY, y0 = 0.12) {
  const p = [box(DARK, 0, 0.03, 0, 0.42, 0.04, 0.06), box(DARK, 0, 0.03, 0, 0.06, 0.04, 0.42), box(STEEL, 0, 0.25, 0, 0.05, 0.42, 0.05),
    box(seat, 0, 0.48, 0, 0.42, 0.07, 0.42), box(seat, 0, 0.78, -0.2, 0.4, 0.4, 0.06)];
  for (const q of p) transform(q, { rotY, move: [x, y0, z] });
  return p;
}
/** A yellow safety cone. */
export function cone(x, z, y = 0) {
  return [box(ORANGE, x, y + 0.02, z, 0.3, 0.04, 0.3), cylinder(ORANGE, x, y + 0.22, z, 0.09, 0.36, { seg: 8, res: 10 }), cylinder(WHITE, x, y + 0.25, z, 0.08, 0.06, { seg: 8, res: 10, caps: false })];
}
/** A lab person-height first-aid / eyewash station on a wall. */
export function firstAid(x, y, z, facing) {
  return place([box(WHITE, 0, 0, 0.06, 0.36, 0.3, 0.12), box(RED, 0, 0, 0.122, 0.16, 0.05, 0.005), box(RED, 0, 0, 0.123, 0.05, 0.16, 0.005)], x, y, z, facing);
}
/** A wall clock. */
export function clock(x, y, z, facing) {
  return place([transform(cylinder(WHITE, 0, 0, 0, 0.16, 0.04, { seg: 12, res: 10 }), { rotX: 90, move: [0, 0, 0.02] }), box(DARK, 0, 0.04, 0.045, 0.02, 0.1, 0.005), box(DARK, 0.03, 0, 0.045, 0.08, 0.02, 0.005)], x, y, z, facing);
}
