// Shared parts for bundle bld018 (four science facilities: 자기 청정 관측실, 미세중력 낙하탑, 환경 시료 소각분석실,
// 미세플라스틱 분석실). One material table, one glass atlas and one sign atlas for all four.
// (Started from a copy of the bld015 helpers; the atlases and names are this bundle's own.)
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, concreteTexture, glassTexture, woodTexture, roofTexture, sidingTexture, brickTexture, drawing,
} from '../../style.mjs';

export { P };
const lin = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const ink = (c) => `rgb(${c.map(Math.round).join(',')})`;
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
const FONT = 'WenQuanYi Zen Hei';

// ---- materials (indices shared by every script of the bundle)
export const WALL = 0, WALL2 = 1, CONC = 2, GLASS = 3, SIGN = 4, WOOD = 5, ROOF = 6;
export const IVORY = 7, TEAL = 8, NAVY = 9, MINT = 10, SAGE = 11, CLAY = 12, STEEL = 13, DARK = 14, BUTTER = 15;
export const ACCENT = 16, LEAF = 17, BLUSH = 18, PEACH = 19, SKY = 20, LILAC = 21, WHITE = 22, SAND = 23, TRIM = 24;
export const INNER = 25, FLOOR = 26; // the rooms' inner walls (lighter) and floor finish
export const BRASS = 27, HAZARD = 28; // conductors and bushing caps; the safety yellow of test areas

/** The material table and textures. look: {wall, wall2, roof, accent, trim, roofKind: 'flat' (default: the flat
 * slabs reuse the concrete texture)|'roof'|'siding'|'brick', wallKind}. */
export async function finish(look) {
  const kind = look.roofKind ?? 'flat';
  const roofTex = kind === 'flat' ? null : kind === 'siding' ? await sidingTexture([246, 246, 242], { boards: 8, size: 128 })
    : kind === 'brick' ? await brickTexture([240, 236, 228], { rows: 12, mortar: [252, 250, 246], size: 256 })
      : await roofTexture([246, 246, 242], { rows: 8, size: 128 });
  const textures = [
    await plasterTexture([248, 246, 240], { size: 256 }), await concreteTexture([240, 236, 228], { size: 128, joint: 0.5 }),
    await glassAtlas(), await signAtlas(), await woodTexture('oak', { size: 128, marks: false }), ...(roofTex ? [roofTex] : []),
  ];
  const tex = (name, t, c) => ({ name, texture: t, color: lin(c) });
  const col = (name, c) => ({ name, color: lin(c) });
  const materials = [
    tex('Walls (painted render)', look.wallKind === 'brick' ? 5 : 0, look.wall), tex('Base and wing render', 0, look.wall2),
    tex('Concrete steps and sills', 1, look.conc || P.sand), { name: 'Opaque glass with rooms behind', texture: 2 }, { name: 'Korean signs and plates', texture: 3 },
    tex('Oak boards', 4, [255, 255, 255]), tex('Roof', roofTex ? 5 : 1, look.roof),
    col('Ivory trim', P.ivory), col('Teal', P.teal), col('Navy', P.navy), col('Mint', P.mint), col('Sage', P.sage), col('Terracotta', P.clay),
    col('Steel', P.steel), col('Charcoal', P.charcoal), col('Butter light', P.butter), col('Accent', look.accent), col('Leaf green', [124, 172, 112]),
    col('Blush', P.blush), col('Peach', P.peach), col('Sky', P.sky), col('Lilac', P.lilac), col('White', P.white), col('Sand', P.sand), col('Trim', look.trim || P.teal),
    tex('Inner walls (paint)', 0, look.inner || [250, 246, 236]), tex('Floor finish', 1, look.floor || [214, 220, 210]),
    col('Brass', P.brass), col('Safety yellow', [246, 206, 92]),
  ];
  // a lighter bake keeps the pastels as clear as the originals' flat colours
  return { materials, textures, bake: { strength: 0.45 } };
}

// ---- atlases
async function glassAtlas() {
  // 256 x 256: four 128 px cells, each a glass pane with a room behind it (curtain edges, sky streak from glassTexture)
  const g = await glassTexture({ tint: [176, 206, 222], curtain: P.ivory, size: 128 });
  const bg = `data:${g.mime};base64,${g.data.toString('base64')}`;
  const cell = (x, y, body) => `<g transform="translate(${x},${y})"><image href="${bg}" width="128" height="128"/>${body}<path d="M14 40L60 0H76L14 56Z" fill="#fff" opacity=".22"/></g>`;
  const plant = (x, y, s = 1, c = '#7cac70') => `<path d="M${x} ${y}q${-9 * s} ${-12 * s} ${-2 * s} ${-18 * s}q${4 * s} ${8 * s} ${2 * s} ${18 * s}zM${x} ${y}q${10 * s} ${-10 * s} ${3 * s} ${-17 * s}q${-6 * s} ${8 * s} ${-3 * s} ${17 * s}z" fill="${c}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  ${cell(0, 0, `<rect x="13" y="18" width="102" height="98" fill="${C.cream}" opacity=".55"/>
    <rect x="18" y="22" width="92" height="62" rx="4" fill="${C.navy}"/><rect x="23" y="27" width="82" height="52" fill="#16303f"/>
    <path d="M24 38q10-8 20 0t20 0t20 0t20 0" stroke="#ff9a8a" stroke-width="2.6" fill="none"/>
    <path d="M24 54q6 5 12 0t12 0t12 0t12 0t12 0t12 0t12 0" stroke="#8ef0b0" stroke-width="2.6" fill="none"/>
    <path d="M24 70l14-4 12 6 14-8 14 5 12-3 14 2" stroke="#9cd2ff" stroke-width="2.6" fill="none"/>
    <circle cx="44" cy="100" r="15" fill="${C.ivory}" stroke="${C.navy}" stroke-width="3"/><path d="M44 88L49 100L44 112L39 100Z" fill="${C.clay}"/><circle cx="44" cy="100" r="2.5" fill="${C.navy}"/>
    <rect x="68" y="90" width="40" height="22" rx="3" fill="${C.butter}" stroke="${C.navy}" stroke-width="2"/><text x="88" y="106" text-anchor="middle" font-family="${FONT}" font-size="12" fill="${C.navy}">nT</text>`)}
  ${cell(128, 0, `<rect x="13" y="16" width="102" height="100" fill="${C.cream}" opacity=".55"/>
    <rect x="18" y="20" width="58" height="92" rx="3" fill="${C.navy}"/><rect x="22" y="24" width="50" height="84" fill="#1b2d48"/>
    <rect x="40" y="28" width="14" height="76" rx="7" fill="none" stroke="${C.sky}" stroke-width="2"/><rect x="41" y="56" width="12" height="16" rx="5" fill="${C.butter}"/>
    <path d="M47 76v6M44 80l3 4 3-4" stroke="${C.butter}" stroke-width="2" fill="none"/>
    <rect x="82" y="22" width="30" height="40" rx="3" fill="${C.ivory}" stroke="${C.navy}" stroke-width="2"/><text x="97" y="40" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="bold" fill="${C.clay}">0g</text><text x="97" y="55" text-anchor="middle" font-family="${FONT}" font-size="10" fill="${C.navy}">4.7s</text>
    ${plant(96, 112, 1.1, '#6fa065')}<rect x="88" y="104" width="16" height="12" fill="${C.clay}"/>`)}
  ${cell(0, 128, `<rect x="13" y="16" width="102" height="100" fill="${C.cream}" opacity=".5"/>
    <rect x="18" y="22" width="92" height="58" rx="3" fill="${C.navy}"/><rect x="22" y="26" width="84" height="50" fill="#3a2320"/>
    <path d="M48 74Q34 58 46 44Q48 56 56 50Q52 36 64 28Q66 44 76 48Q80 40 78 34Q92 50 82 74Z" fill="#f2a05a"/><path d="M56 74Q50 64 58 56Q62 64 66 60Q72 66 70 74Z" fill="${C.butter}"/>
    <text x="96" y="40" text-anchor="end" font-family="${FONT}" font-size="11" fill="${C.butter}">850℃</text>
    <rect x="22" y="88" width="84" height="24" rx="3" fill="${C.ivory}" stroke="${C.navy}" stroke-width="2"/><rect x="28" y="96" width="50" height="8" fill="${C.sand}"/><rect x="28" y="96" width="38" height="8" fill="${C.clay}"/><circle cx="92" cy="100" r="6" fill="#7cc47a"/>`)}
  ${cell(128, 128, `<rect x="13" y="16" width="102" height="100" fill="${C.cream}" opacity=".55"/>
    <rect x="18" y="20" width="92" height="66" rx="4" fill="${C.navy}"/><circle cx="64" cy="53" r="28" fill="#e9f4f6"/>
    <rect x="50" y="40" width="9" height="4" fill="#3c8de0" transform="rotate(30 54 42)"/><circle cx="72" cy="46" r="3.5" fill="#e05a8a"/><rect x="62" y="60" width="12" height="3" fill="#f0a040" transform="rotate(-20 68 61)"/><circle cx="52" cy="62" r="2.5" fill="#40b0a0"/><path d="M76 58l6 3-4 4z" fill="#9a70d0"/><circle cx="62" cy="36" r="2" fill="#e05a4a"/>
    <circle cx="64" cy="53" r="28" fill="none" stroke="${C.ivory}" stroke-width="3"/>
    ${[0, 1, 2, 3].map((i) => `<ellipse cx="${32 + i * 21}" cy="104" rx="9" ry="5" fill="#fff" stroke="${C.navy}" stroke-width="2"/><circle cx="${32 + i * 21}" cy="104" r="2" fill="${['#3c8de0', '#e05a8a', '#f0a040', '#40b0a0'][i]}"/>`).join('')}`)}
  </svg>`;
  return drawing(svg, 256, 256);
}
// mag: magnetometer traces (X, Y, Z) and a compass; drop: the drop-tube schematic with the falling capsule and a 0g timer;
// burn: the furnace flame screen with its temperature; micro: a microscope view of plastic fragments and sample dishes.
// (Other names are aliases used by the shared helpers.)
export const CELL = { mag: [0, 0], drop: [1, 0], burn: [0, 1], micro: [1, 1], scope: [0, 0], lab: [1, 1], bolt: [0, 1], coil: [1, 1], grow: [1, 0], green: [1, 1], ice: [0, 0] };

/** Building names for the four signboards (row i of the sign atlas). */
export const NAMES = [
  { name: '자기 청정 관측실', bg: P.sky, fg: P.navy, icon: 'mag' },
  { name: '미세중력 낙하탑', bg: P.lilac, fg: P.navy, icon: 'drop' },
  { name: '환경 시료 소각분석실', bg: P.peach, fg: P.navy, icon: 'burn' },
  { name: '미세플라스틱 분석실', bg: P.mint, fg: P.navy, icon: 'micro' },
];
const PLATES = ['62-1', '62-4', '62-7', '62-9'];
const SMALL = [['측정중', P.mint], ['출입 주의', P.butter], ['재활용', P.sage], ['일반쓰레기', P.sky]];
const NOTES = [['자석 반입 금지', P.blush], ['낙하 실험 일정', P.sky], ['소각 시료 대장', P.butter], ['시료 분석표', P.lilac]];

async function signAtlas() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`;
  NAMES.forEach((n, i) => {
    const y = i * 80;
    s += `<rect x="0" y="${y}" width="512" height="80" fill="${ink(n.bg)}"/><rect x="4" y="${y + 4}" width="504" height="72" rx="10" fill="none" stroke="${ink(n.fg)}" stroke-width="4" opacity=".7"/>`;
    s += `<circle cx="44" cy="${y + 40}" r="25" fill="${C.ivory}"/>`;
    if (n.icon === 'mag') s += `<path d="M30 ${y + 22}v18a14 14 0 0 0 28 0v-18h-8v18a6 6 0 0 1-12 0v-18z" fill="${C.clay}" stroke="${C.navy}" stroke-width="2.5"/><rect x="30" y="${y + 22}" width="8" height="7" fill="${C.ivory}"/><rect x="50" y="${y + 22}" width="8" height="7" fill="${C.ivory}"/>`;
    if (n.icon === 'drop') s += `<rect x="38" y="${y + 16}" width="12" height="48" rx="6" fill="none" stroke="${C.navy}" stroke-width="3"/><circle cx="44" cy="${y + 50}" r="5" fill="${C.clay}"/><path d="M44 ${y + 24}v14M40 ${y + 34}l4 5 4-5" stroke="${C.navy}" stroke-width="2.5" fill="none"/>`;
    if (n.icon === 'burn') s += `<path d="M44 ${y + 64}C30 ${y + 60} 30 ${y + 44} 40 ${y + 34}C40 ${y + 42} 44 ${y + 44} 46 ${y + 40}C44 ${y + 30} 50 ${y + 22} 54 ${y + 18}C54 ${y + 30} 60 ${y + 36} 58 ${y + 48}C58 ${y + 58} 52 ${y + 64} 44 ${y + 64}Z" fill="${C.clay}" stroke="${C.navy}" stroke-width="2.5"/><path d="M45 ${y + 62}C40 ${y + 58} 42 ${y + 52} 46 ${y + 48}C48 ${y + 54} 52 ${y + 56} 45 ${y + 62}Z" fill="${C.butter}"/>`;
    if (n.icon === 'micro') s += `<circle cx="40" cy="${y + 36}" r="12" fill="none" stroke="${C.navy}" stroke-width="3.5"/><path d="M49 ${y + 45}l12 12" stroke="${C.navy}" stroke-width="5"/><rect x="35" y="${y + 32}" width="5" height="3" fill="#3c8de0"/><circle cx="44" cy="${y + 39}" r="2" fill="#e05a8a"/><circle cx="38" cy="${y + 41}" r="1.8" fill="#f0a040"/>`;
    s += `<text x="284" y="${y + 53}" text-anchor="middle" font-family="${FONT}" font-size="${n.name.length > 12 ? 32 : n.name.length > 9 ? 38 : 44}" font-weight="bold" fill="${ink(n.fg)}">${n.name}</text>`;
  });
  PLATES.forEach((t, i) => { const x = i * 128; s += `<rect x="${x}" y="320" width="128" height="64" fill="${C.navy}"/><rect x="${x + 4}" y="324" width="120" height="56" rx="6" fill="none" stroke="${C.ivory}" stroke-width="2"/><text x="${x + 64}" y="344" text-anchor="middle" font-family="${FONT}" font-size="13" fill="${C.ivory}">과학단지길</text><text x="${x + 64}" y="373" text-anchor="middle" font-family="${FONT}" font-size="26" fill="${C.ivory}">${t}</text>`; });
  SMALL.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="384" width="128" height="64" fill="${ink(c)}"/><rect x="${x + 3}" y="387" width="122" height="58" rx="8" fill="none" stroke="${C.navy}" stroke-width="3"/>${i === 1 ? `<path d="M${x + 18} 430L${x + 30} 404L${x + 42} 430Z" fill="${C.navy}"/><path d="M${x + 31} 410l-4 9h5l-4 8" stroke="${C.butter}" stroke-width="2" fill="none"/>` : ''}<text x="${x + (i === 1 ? 82 : 64)}" y="${427}" text-anchor="middle" font-family="${FONT}" font-size="${t.length > 4 ? 18 : t.length > 3 ? 22 : 28}" fill="${C.navy}">${t}</text>`; });
  NOTES.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="448" width="128" height="64" fill="${C.ivory}"/><rect x="${x}" y="448" width="128" height="22" fill="${ink(c)}"/><text x="${x + 64}" y="465" text-anchor="middle" font-family="${FONT}" font-size="${t.length > 5 ? 15 : 17}" fill="${C.navy}">${t}</text><path d="M${x + 12} 480H${x + 116}M${x + 12} 490H${x + 100}M${x + 12} 500H${x + 108}" stroke="${C.warmGrey}" stroke-width="4"/><rect x="${x + 1}" y="449" width="126" height="62" fill="none" stroke="${C.navy}" stroke-width="2"/>`; });
  return drawing(s + '</svg>', 512, 512);
}

// ---- small tools
const ROT = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 };
/** Places parts built in a local frame (facing +z at the origin) on a wall. */
export function place(parts, x, y, z, facing = '+z') { for (const p of parts.flat()) transform(p, { rotY: ROT[facing] ?? facing, move: [x, y, z] }); return parts; }
/** A decal cropped to [sx, sy, sw, sh] px of an atlas (W x H px). */
export function crop(part, [sx, sy, sw, sh], W, H) { part.uvs = part.uvs.map((v, i) => (i % 2 ? (sy + v * sh) / H : (sx + v * sw) / W)); return part; }
export const cellCrop = (cell) => [CELL[cell][0] * 128 + 2, CELL[cell][1] * 128 + 2, 124, 124];
export const signCrop = (i) => [0, i * 80, 512, 80];
export const plateCrop = (i) => [i * 128, 320, 128, 64];
export const smallCrop = (i) => [i * 128, 384, 128, 64];
export const noteCrop = (i) => [i * 128, 448, 128, 64];
export function sticker(mat, x, y, z, w, h, facing, rect, W = 512, H = 512) { return crop(decal(mat, x, y, z, w, h, facing), rect, W, H); }

/** A straight bar between two points. */
export function bar(material, a, b, width = 0.035) {
  const d = b.map((n, i) => n - a[i]), length = Math.hypot(...d);
  const part = box(material, 0, 0, 0, width, length, width);
  transform(part, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI });
  transform(part, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI, move: a.map((n, i) => (n + b[i]) / 2) });
  return part;
}

/** A framed window on a wall face at (x, y, z) facing out: frame, glass with a room, mullion, sill, lintel; options:
 * shutters (colour), box (flower box), grille, awning colour. Returns its parts. */
export function win(x, y, z, w, h, facing = '+z', { cell = 'grow', frame = NAVY, trim = IVORY, mull = 1, transom = false, shutters = null, flowers = false, grille = false, hood = null, sill = 0.16 } = {}) {
  const p = [];
  p.push(box(frame, 0, 0, 0.02, w + 0.1, h + 0.1, 0.06));
  p.push(crop(decal(GLASS, 0, 0, 0.052, w, h, '+z'), cellCrop(cell), 256, 256));
  for (const s of [-1, 1]) p.push(box(trim, s * (w / 2 + 0.03), 0, 0.06, 0.06, h + 0.12, 0.05));
  p.push(box(trim, 0, h / 2 + 0.03, 0.06, w + 0.12, 0.06, 0.05));
  for (let i = 1; i <= mull; i++) p.push(box(trim, -w / 2 + (i * w) / (mull + 1), 0, 0.065, 0.035, h, 0.03));
  if (transom) p.push(box(trim, 0, h * 0.18, 0.066, w, 0.03, 0.03));
  p.push(box(CONC, 0, -h / 2 - 0.05, sill / 2, w + 0.24, 0.06, sill));
  if (shutters !== null) for (const s of [-1, 1]) { p.push(box(shutters, s * (w / 2 + 0.2), 0, 0.04, 0.26, h + 0.06, 0.04)); p.push(box(trim, s * (w / 2 + 0.2), 0, 0.065, 0.2, h * 0.7, 0.012)); }
  if (flowers) {
    p.push(box(WOOD, 0, -h / 2 - 0.2, 0.16, w * 0.9, 0.18, 0.2));
    for (let k = 0; k < 4; k++) {
      const fx = -w * 0.36 + (k * w * 0.72) / 3;
      p.push(box(LEAF, fx, -h / 2 - 0.06, 0.16, 0.16, 0.12, 0.14));
      p.push(box([BLUSH, BUTTER, WHITE, PEACH][k % 4], fx + 0.03, -h / 2 + 0.01, 0.18, 0.07, 0.06, 0.07));
    }
  }
  if (grille) for (let k = 0; k < Math.round(w / 0.14); k++) p.push(box(STEEL, -w / 2 + 0.07 + k * 0.14, -h * 0.25, 0.12, 0.02, h * 0.5, 0.02));
  if (grille) p.push(box(STEEL, 0, -h * 0.02, 0.12, w, 0.025, 0.025));
  if (hood !== null) { const a = box(hood, 0, 0, 0, w + 0.3, 0.05, 0.4); transform(a, { rotX: 14, move: [0, h / 2 + 0.16, 0.2] }); p.push(a); }
  return place(p, x, y, z, facing);
}

/** A door in a wall at (x, ., z) facing out, standing on `floor`, with a lit canopy, a push bar, a glass panel and
 * `steps` steps down to the ground in front. */
export function door(x, z, facing = '+z', { w = 0.95, h = 2.0, floor = 0.32, color = TEAL, frame = IVORY, canopy = TEAL, steps = 2, stepDepth = 0.28, canopyDepth = 0.75, double = false, cell = 'lab' } = {}) {
  const p = [], y0 = floor;
  p.push(box(frame, 0, y0 + h / 2 + 0.04, 0.03, w + 0.2, h + 0.1, 0.08));
  p.push(box(DARK, 0, y0 + h / 2, 0.05, w, h, 0.04));
  const leaves = double ? [-w / 4, w / 4] : [0], lw = double ? w / 2 - 0.02 : w - 0.04;
  for (const lx of leaves) {
    p.push(box(color, lx, y0 + h / 2, 0.075, lw, h - 0.04, 0.05));
    p.push(crop(decal(GLASS, lx, y0 + h * 0.62, 0.102, lw * 0.62, h * 0.42, '+z'), cellCrop(cell), 256, 256));
    p.push(box(STEEL, lx, y0 + h * 0.42, 0.13, lw * 0.7, 0.035, 0.035));
    for (const s of [-1, 1]) p.push(box(STEEL, lx + s * lw * 0.32, y0 + h * 0.42, 0.11, 0.025, 0.025, 0.05));
    p.push(box(frame, lx, y0 + h * 0.2, 0.103, lw * 0.7, 0.025, 0.01));
  }
  // canopy on two brackets, a warm light under it
  p.push(box(canopy, 0, y0 + h + 0.3, canopyDepth / 2, w + 0.7, 0.08, canopyDepth));
  p.push(box(frame, 0, y0 + h + 0.36, canopyDepth / 2, w + 0.74, 0.04, canopyDepth + 0.04));
  for (const s of [-1, 1]) p.push(bar(STEEL, [s * (w / 2 + 0.25), y0 + h + 0.26, canopyDepth - 0.05], [s * (w / 2 + 0.25), y0 + h - 0.15, 0.02], 0.03));
  p.push(box(BUTTER, 0, y0 + h + 0.235, canopyDepth * 0.5, 0.22, 0.04, 0.12));
  p.push(box(DARK, w / 2 + 0.24, y0 + h * 0.55, 0.05, 0.08, 0.12, 0.06));
  // steps down to the ground
  for (let i = 0; i < steps; i++) {
    const top = y0 * (1 - i / steps), depth = stepDepth * (i + 1);
    p.push(box(CONC, 0, top / 2, depth / 2 + 0.02, w + 0.6 + i * 0.1, top, depth + 0.04));
  }
  return place(p, x, 0, z, facing);
}

/** A signboard: backing box and the name decal (row i of the sign atlas). */
export function signboard(i, x, y, z, w, h, facing = '+z', backing = IVORY) {
  return place([box(backing, 0, 0, 0.03, w + 0.08, h + 0.08, 0.06), sticker(SIGN, 0, 0, 0.062, w, h, '+z', signCrop(i))], x, y, z, facing);
}
/** A small plate (number plate etc.) with its rect in the sign atlas. */
export function plate(rect, x, y, z, w, h, facing = '+z', backing = NAVY) {
  return place([box(backing, 0, 0, 0.012, w + 0.03, h + 0.03, 0.024), sticker(SIGN, 0, 0, 0.026, w, h, '+z', rect)], x, y, z, facing);
}

/** An air-conditioner outdoor unit on a wall bracket (or the ground when y = 0). */
export function acUnit(x, y, z, facing = '+z', ground = y <= 0.05) {
  const p = [box(WHITE, 0, 0.3, 0.17, 0.8, 0.56, 0.3), box(DARK, -0.12, 0.3, 0.322, 0.4, 0.4, 0.01),
    cylZ(STEEL, -0.12, 0.3, 0.33, 0.16, 0.02, { seg: 10, res: 10 }), box(STEEL, 0.25, 0.3, 0.323, 0.16, 0.36, 0.01)];
  for (let k = 0; k < 2; k++) p.push(box(STEEL, -0.12, 0.22 + k * 0.16, 0.335, 0.4, 0.014, 0.014));
  if (!ground) for (const s of [-1, 1]) { p.push(box(STEEL, s * 0.3, -0.01, 0.2, 0.04, 0.04, 0.4)); p.push(bar(STEEL, [s * 0.3, -0.01, 0.38], [s * 0.3, -0.3, 0.01], 0.035)); }
  else p.push(box(CONC, 0, 0.02, 0.17, 0.9, 0.04, 0.36));
  p.push(bar(IVORY, [0.36, 0.45, 0.06], [0.36, ground ? 0.6 : 0.95, 0.03], 0.05));
  return place(p, x, y, z, facing);
}

/** A drainpipe down a wall from y1 to the ground, with a shoe; at (x, z) just off the wall facing `facing`. */
export function pipe(x, z, y1, facing = '+z', mat = TRIM) {
  const p = [cylinder(mat, 0, y1 / 2, 0.06, 0.045, y1, { seg: 6, res: 20, caps: false }), box(mat, 0, 0.06, 0.12, 0.1, 0.08, 0.16), box(mat, 0, y1 - 0.02, 0.06, 0.14, 0.06, 0.12)];
  p.push(box(STEEL, 0, y1 * 0.5, 0.03, 0.12, 0.03, 0.06));
  return place(p, x, 0, z, facing);
}

/** A Korean rooftop water tank on a steel stand, standing on `y`. */
export function waterTank(x, y, z, r = 0.42, h = 0.8, mat = SKY) {
  const p = [];
  for (const sx of [-1, 1]) p.push(box(STEEL, x + sx * r * 0.6, y + 0.1, z, 0.08, 0.2, r * 2));
  p.push(box(STEEL, x, y + 0.22, z, r * 2, 0.04, r * 2));
  p.push(cylinder(mat, x, y + 0.24 + h / 2, z, r, h, { seg: 12, res: 0.4, bevel: 0.04 }));
  for (const k of [0.3, 0.7]) p.push(cylinder(WHITE, x, y + 0.24 + h * k, z, r + 0.012, 0.04, { seg: 12, res: 10, caps: false }));
  p.push(cylinder(mat, x, y + 0.27 + h, z, r * 0.35, 0.08, { seg: 8, res: 10 }));
  p.push(bar(STEEL, [x + r * 0.95, y + 0.3, z], [x + r * 0.95 + 0.25, y + 0.05, z], 0.04));
  return p;
}
/** A mushroom roof vent / exhaust. */
export function vent(x, y, z, h = 0.45, mat = STEEL) {
  return [cylinder(mat, x, y + h / 2, z, 0.08, h, { seg: 8, res: 10 }), cylinder(mat, x, y + h + 0.04, z, 0.17, 0.08, { seg: 8, res: 10 }), cylinder(DARK, x, y + h - 0.02, z, 0.1, 0.05, { seg: 8, res: 10, caps: false })];
}
/** A boxy rooftop exhaust fan housing. */
export function fanBox(x, y, z, s = 0.55, mat = STEEL) {
  return [box(mat, x, y + s * 0.35, z, s, s * 0.7, s), box(DARK, x, y + s * 0.7 + 0.01, z, s * 0.75, 0.02, s * 0.75), cylinder(mat, x, y + s * 0.75, z, s * 0.3, 0.06, { seg: 10, res: 10 })];
}

/** A potted plant on the ground (or on `y`). kind: 'bush' | 'tall' | 'flower'. */
export function pot(x, z, { y = 0, r = 0.18, kind = 'bush', flower = BLUSH, potMat = CLAY } = {}) {
  const h = r * 1.4, p = [cylinder(potMat, x, y + h / 2, z, r, h, { seg: 8, res: 10, caps: false }), box(DARK, x, y + h + 0.005, z, r * 1.3, 0.01, r * 1.3)];
  if (kind === 'tall') {
    p.push(bar(WOOD, [x, y + h, z], [x, y + h + r * 4, z], 0.04));
    for (let k = 0; k < 4; k++) { const leaf = box(LEAF, 0, 0, 0, r * 1.3, 0.03, r * 0.6); transform(leaf, { rotZ: (k % 2 ? 30 : -30), rotY: k * 50, move: [x, y + h + r * (1 + k * 0.8), z] }); p.push(leaf); }
  } else {
    const b = box(LEAF, x, y + h + r * 0.6, z, r * 1.9, r * 1.2, r * 1.9); p.push(b);
    p.push(transform(box(SAGE, 0, 0, 0, r * 1.5, r * 1.1, r * 1.5), { rotY: 45, move: [x, y + h + r * 0.95, z] }));
    if (kind === 'flower') for (let k = 0; k < 3; k++) p.push(box(flower, x + (k - 1) * r * 0.55, y + h + r * 1.55, z + (k % 2 ? r * 0.4 : -r * 0.3), r * 0.4, r * 0.3, r * 0.4));
  }
  return p;
}

/** Two wheelie bins (recycling, general) facing +z at (x, z). */
export function bins(x, z, facing = '+z') {
  const p = [];
  [[SAGE, 2], [SKY, 3]].forEach(([m, label], i) => {
    const bx = (i - 0.5) * 0.62;
    p.push(box(m, bx, 0.45, 0, 0.55, 0.86, 0.6), box(m === SAGE ? LEAF : NAVY, bx, 0.91, -0.02, 0.6, 0.07, 0.66));
    p.push(sticker(SIGN, bx, 0.6, 0.302, 0.4, 0.2, '+z', smallCrop(label)));
    p.push(box(DARK, bx, 0.07, -0.27, 0.5, 0.12, 0.1));
  });
  return place(p, x, 0, z, facing);
}
/** An A-frame board on the ground at (x, z) facing `facing`: two tilted boards, the notice (rect) on the front. */
export function aFrame(x, z, rect, facing = '+z', mat = WOOD) {
  const p = [];
  for (const s of [-1, 1]) { const b = box(mat, 0, 0.42, 0, 0.5, 0.8, 0.03); transform(b, { rotX: s * 12, move: [0, 0, s * 0.085] }); p.push(b); }
  const d = sticker(SIGN, 0, 0.46, 0.0, 0.42, 0.3, '+z', rect); transform(d, { rotX: 12, move: [0, 0, 0.105] }); p.push(d);
  p.push(box(STEEL, 0, 0.45, 0, 0.44, 0.02, 0.2));
  return place(p, x, 0, z, facing);
}
/** A wooden slatted bench. */
export function bench(x, z, facing = '+z', len = 1.4) {
  const p = [];
  for (const s of [-1, 1]) { p.push(box(NAVY, s * (len / 2 - 0.12), 0.22, 0, 0.06, 0.44, 0.42)); p.push(box(NAVY, s * (len / 2 - 0.12), 0.62, -0.2, 0.05, 0.4, 0.05)); }
  for (const k of [-0.13, 0, 0.13]) p.push(box(WOOD, 0, 0.45, k, len, 0.05, 0.11));
  for (const k of [0.6, 0.74]) p.push(box(WOOD, 0, k, -0.21, len, 0.1, 0.04));
  return place(p, x, 0, z, facing);
}
/** A bicycle stand with one bicycle, along x. */
export function bikeRack(x, z, facing = '+z', bikeColor = BLUSH) {
  const p = [];
  for (const k of [-0.2, 0.62]) { p.push(box(STEEL, k, 0.4, -0.25, 0.04, 0.8, 0.04), box(STEEL, k, 0.4, 0.25, 0.04, 0.8, 0.04), box(STEEL, k, 0.8, 0, 0.04, 0.04, 0.54)); }
  // a bicycle parked in the middle slot, along z
  for (const s of [-1, 1]) { p.push(cylinder(DARK, 0.22, 0.33, s * 0.5, 0.32, 0.04, { axis: 'x', seg: 12, res: 10 })); p.push(cylinder(STEEL, 0.22, 0.33, s * 0.5, 0.06, 0.06, { axis: 'x', seg: 6, res: 10 })); }
  p.push(bar(bikeColor, [0.22, 0.33, -0.5], [0.22, 0.62, -0.05], 0.05), bar(bikeColor, [0.22, 0.62, -0.05], [0.22, 0.33, 0.5], 0.05));
  p.push(bar(bikeColor, [0.22, 0.33, -0.5], [0.22, 0.33, 0.0], 0.045), bar(bikeColor, [0.22, 0.33, 0.0], [0.22, 0.62, -0.05], 0.045), bar(bikeColor, [0.22, 0.62, -0.05], [0.22, 0.66, 0.4], 0.045));
  p.push(box(DARK, 0.22, 0.72, -0.12, 0.1, 0.05, 0.22), box(DARK, 0.22, 0.85, 0.4, 0.46, 0.035, 0.035), box(WOOD, 0.22, 0.6, 0.6, 0.24, 0.16, 0.2));
  return place(p, x, 0, z, facing);
}
/** A striped awning over a window or a door: alternating stripes, sloping out from the wall. */
export function awning(x, y, z, w, depth, facing = '+z', colors = [ACCENT, WHITE], slope = 22) {
  const p = [], n = Math.max(3, Math.round(w / 0.25)), sw = w / n, len = depth / Math.cos((slope * Math.PI) / 180);
  for (let i = 0; i < n; i++) {
    const s = box(colors[i % 2], -w / 2 + sw * (i + 0.5), 0, len / 2, sw, 0.04, len);
    transform(s, { rotX: slope }); p.push(s);
    p.push(box(colors[i % 2], -w / 2 + sw * (i + 0.5), -Math.sin((slope * Math.PI) / 180) * len - 0.09, depth, sw, 0.16, 0.025));
  }
  p.push(box(STEEL, 0, 0.02, 0.02, w + 0.06, 0.06, 0.05));
  return place(p, x, y, z, facing);
}
/** Planter box with low shrubs along x. */
export function planter(x, z, len, { y = 0, d = 0.4, flowers = [BLUSH, BUTTER], mat = WOOD } = {}) {
  const p = [box(mat, x, y + 0.2, z, len, 0.4, d), box(DARK, x, y + 0.405, z, len - 0.08, 0.01, d - 0.08)];
  const n = Math.max(2, Math.round(len / 0.35));
  for (let i = 0; i < n; i++) {
    const px = x - len / 2 + (len * (i + 0.5)) / n;
    p.push(transform(box(i % 2 ? SAGE : LEAF, 0, 0, 0, 0.3, 0.26, d * 0.8), { rotY: i * 17, move: [px, y + 0.52, z] }));
    if (flowers.length && i % 2 === 0) p.push(box(flowers[(i / 2) % flowers.length], px, y + 0.68, z, 0.12, 0.06, 0.12));
  }
  return p;
}
/** A cylinder along z (the kit's axis 'z' winds its faces inward: built along y, then turned). */
export function cylZ(material, cx, cy, cz, radius, length, opts = {}) {
  return transform(cylinder(material, 0, 0, 0, radius, length, { ...opts, axis: 'y' }), { rotX: 90, move: [cx, cy, cz] });
}
/** A flat convex polygon (points [x, y] in order) in the plane z = `z`, facing +z (sign 1) or -z (-1); uv in metres. */
export function poly(material, pts, z, sign = 1, uv = 1.5, plane = 'z') {
  // plane 'x': points are [z, y] in the plane x = `z`, facing +x (sign 1) or -x
  const P = [], N = [], U = [], I = [];
  for (const [x, y] of pts) { if (plane === 'x') { P.push(z, y, x); N.push(sign, 0, 0); } else { P.push(x, y, z); N.push(0, 0, sign); } U.push(x / uv, -y / uv); }
  const ccw = plane === 'x' ? sign < 0 : sign > 0;
  for (let i = 1; i < pts.length - 1; i++) I.push(...(ccw ? [0, i, i + 1] : [0, i + 1, i]));
  // (counter-clockwise points face +z)
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const box3 = plane === 'x' ? { min: [z - 0.001, Math.min(...ys), Math.min(...xs)], max: [z + 0.001, Math.max(...ys), Math.max(...xs)] }
    : { min: [Math.min(...xs), Math.min(...ys), z - 0.001], max: [Math.max(...xs), Math.max(...ys), z + 0.001] };
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: box3 };
  allParts().push(part); return part;
}
/** A shallow barrel vault: a circular arc across x (crown `crown` at x = cx, eaves at x = cx +- half, height `rise`
 * above them), running along z from z0 to z1; `n` slabs. Returns {parts, yAt(x)} (the top surface). */
export function vault(material, cx, crown, half, rise, z0, z1, { n = 12, slab = 0.1, uv = 1 } = {}) {
  const R = (half * half + rise * rise) / (2 * rise), cy = crown - R, a = Math.asin(half / R), parts = [];
  for (let i = 0; i < n; i++) {
    const t0 = -a + (2 * a * i) / n, t1 = -a + (2 * a * (i + 1)) / n, tm = (t0 + t1) / 2, len = 2 * R * Math.sin((t1 - t0) / 2) + 0.01;
    const s = box(material, 0, -slab / 2, 0, len, slab, z1 - z0, { uv });
    transform(s, { rotZ: (-tm * 180) / Math.PI });
    transform(s, { move: [cx + R * Math.sin(tm), cy + R * Math.cos(tm) * Math.cos((t1 - t0) / 2), (z0 + z1) / 2] });
    parts.push(s);
  }
  return { parts, yAt: (x) => cy + Math.sqrt(Math.max(0, R * R - (x - cx) ** 2)), R, cy };
}
export { box, roundedBox, cylinder, decal, transform };
