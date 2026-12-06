// Shared parts for bundle bld017 (four marine and underground science buildings: 선박 캐비테이션 터널동, 빙해 선박
// 시험수조동, 지하 암반 연구갱도 입구동, 심부 지하수 관측정). One material table, one glass atlas and one sign atlas for all four.
// (Started from a copy of the bld015 helpers; the atlases, names and plates are this bundle's own.)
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
export const BRASS = 27, HAZARD = 28, WATER = 29; // brass fittings; the safety yellow of test areas; clear water

/** The material table and textures. look: {wall, wall2, roof, accent, trim, roofKind: 'roof'|'siding'|'brick', wallKind}. */
export async function finish(look) {
  const roofTex = look.roofKind === 'siding' ? await sidingTexture([246, 246, 242], { boards: 8, size: 128 })
    : look.roofKind === 'brick' ? await brickTexture([240, 236, 228], { rows: 12, mortar: [252, 250, 246], size: 256 })
      : await roofTexture([246, 246, 242], { rows: 8, size: 128 });
  const textures = [
    await plasterTexture([248, 246, 240], { size: 256 }), await concreteTexture([240, 236, 228], { size: 128, joint: 0.5 }),
    await glassAtlas(), await signAtlas(), await woodTexture('oak', { size: 128, marks: false }), roofTex,
  ];
  const tex = (name, t, c) => ({ name, texture: t, color: lin(c) });
  const col = (name, c) => ({ name, color: lin(c) });
  const materials = [
    tex('Walls (painted render)', look.wallKind === 'brick' ? 5 : 0, look.wall), tex('Base and wing render', 0, look.wall2),
    tex('Concrete steps and sills', 1, look.conc || P.sand), { name: 'Opaque glass with rooms behind', texture: 2 }, { name: 'Korean signs and plates', texture: 3 },
    tex('Oak boards', 4, [255, 255, 255]), tex('Roof', 5, look.roof),
    col('Ivory trim', P.ivory), col('Teal', P.teal), col('Navy', P.navy), col('Mint', P.mint), col('Sage', P.sage), col('Terracotta', P.clay),
    col('Steel', P.steel), col('Charcoal', P.charcoal), col('Butter light', P.butter), col('Accent', look.accent), col('Leaf green', [124, 172, 112]),
    col('Blush', P.blush), col('Peach', P.peach), col('Sky', P.sky), col('Lilac', P.lilac), col('White', P.white), col('Sand', P.sand), col('Trim', look.trim || P.teal),
    tex('Inner walls (paint)', 0, look.inner || [250, 246, 236]), tex('Floor finish', 1, look.floor || [214, 220, 210]),
    col('Brass', P.brass), col('Safety yellow', [246, 206, 92]),
    col('Water', look.water || [104, 196, 204]),
  ];
  return { materials, textures };
}

// ---- atlases
async function glassAtlas() {
  // 256 x 256: four 128 px cells, each a glass pane with a room behind it (curtain edges, sky streak from glassTexture)
  const g = await glassTexture({ tint: [176, 206, 222], curtain: P.ivory, size: 128 });
  const bg = `data:${g.mime};base64,${g.data.toString('base64')}`;
  const cell = (x, y, body) => `<g transform="translate(${x},${y})"><image href="${bg}" width="128" height="128"/>${body}<path d="M14 40L60 0H76L14 56Z" fill="#fff" opacity=".22"/></g>`;
  const plant = (x, y, s = 1, c = '#7cac70') => `<path d="M${x} ${y}q${-9 * s} ${-12 * s} ${-2 * s} ${-18 * s}q${4 * s} ${8 * s} ${2 * s} ${18 * s}zM${x} ${y}q${10 * s} ${-10 * s} ${3 * s} ${-17 * s}q${-6 * s} ${8 * s} ${-3 * s} ${17 * s}z" fill="${c}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  ${cell(0, 0, `<rect x="13" y="20" width="102" height="96" fill="${C.cream}" opacity=".55"/>
    <rect x="16" y="22" width="96" height="60" rx="4" fill="${C.navy}"/><rect x="21" y="27" width="86" height="50" fill="#1d4660"/>
    <path d="M21 52H107" stroke="#3d7890" stroke-width="10" opacity=".6"/>
    <ellipse cx="58" cy="52" rx="6" ry="20" fill="${C.butter}"/><ellipse cx="58" cy="52" rx="16" ry="5" fill="${C.butter}" transform="rotate(40 58 52)"/><ellipse cx="58" cy="52" rx="16" ry="5" fill="${C.butter}" transform="rotate(-40 58 52)"/>
    ${[[78, 44, 3], [86, 56, 4], [94, 48, 2.5], [100, 60, 3.5], [74, 60, 2], [90, 40, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="1.6"/>`).join('')}
    <rect x="22" y="88" width="40" height="26" rx="3" fill="${C.ivory}" stroke="${C.navy}" stroke-width="2"/><path d="M27 108A15 15 0 0 1 57 108" stroke="${C.navy}" stroke-width="2" fill="none"/><path d="M42 108L52 95" stroke="${C.clay}" stroke-width="3"/>
    <rect x="70" y="88" width="38" height="26" rx="2" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/><path d="M74 108l8-10 8 6 8-12 6 4" stroke="${C.navy}" stroke-width="2.4" fill="none"/>`)}
  ${cell(128, 0, `<rect x="13" y="24" width="102" height="92" fill="${C.cream}" opacity=".6"/><rect x="14" y="86" width="100" height="8" fill="${C.ivory}"/><rect x="18" y="94" width="6" height="30" fill="${C.navy}"/><rect x="104" y="94" width="6" height="30" fill="${C.navy}"/>
    <rect x="18" y="28" width="90" height="52" rx="3" fill="${C.navy}"/><rect x="22" y="32" width="82" height="44" fill="#cfe9f2"/>
    <path d="M22 58H104V76H22Z" fill="#7cc0cc"/>${[[26, 54, 14], [46, 56, 10], [80, 55, 16]].map(([x, y, w]) => `<path d="M${x} ${y}h${w}l-2 5h-${w - 3}z" fill="#fff"/>`).join('')}
    <path d="M56 52H86L80 62H60Z" fill="${C.clay}"/><rect x="66" y="44" width="10" height="8" fill="${C.ivory}"/>
    <circle cx="34" cy="100" r="9" fill="${C.ivory}" stroke="${C.navy}" stroke-width="2"/><path d="M34 100v-6" stroke="${C.clay}" stroke-width="2.4"/><text x="64" y="106" font-family="${FONT}" font-size="15" fill="${C.navy}">-20℃</text>`)}
  ${cell(0, 128, `<rect x="13" y="16" width="102" height="100" fill="${C.cream}" opacity=".5"/>
    <rect x="18" y="22" width="92" height="56" rx="3" fill="${C.ivory}" stroke="${C.navy}" stroke-width="2"/>
    <path d="M22 34H106V44H22Z" fill="${C.sand}"/><path d="M22 44H106V56H22Z" fill="#b8a48c"/><path d="M22 56H106V66H22Z" fill="${C.clay}" opacity=".8"/><path d="M22 66H106V74H22Z" fill="#8c8478"/>
    <path d="M64 26V74" stroke="${C.navy}" stroke-width="3"/><rect x="60" y="66" width="8" height="8" fill="${C.teal}"/>
    <rect x="22" y="86" width="84" height="26" rx="3" fill="${C.wood || '#c8a070'}" stroke="${C.navy}" stroke-width="2"/>
    ${[0, 1, 2].map((r) => `<rect x="26" y="${90 + r * 7}" width="76" height="5" rx="2.5" fill="${['#b0a898', '#c8b8a0', '#9c948a'][r]}"/>`).join('')}
    ${plant(110, 116, 0.9, '#6fa065')}`)}
  ${cell(128, 128, `<rect x="13" y="18" width="102" height="98" fill="${C.cream}" opacity=".6"/>
    <rect x="18" y="22" width="92" height="60" rx="3" fill="${C.ivory}" stroke="${C.navy}" stroke-width="3"/>
    <path d="M24 30V76H104" stroke="${C.navy}" stroke-width="1.6" fill="none"/>
    <path d="M24 64Q40 40 56 50T84 44T104 38" stroke="${C.teal}" stroke-width="3.4" fill="none"/><path d="M24 70Q44 66 64 60T104 56" stroke="${C.clay}" stroke-width="2.4" fill="none" stroke-dasharray="4 3"/>
    <rect x="24" y="88" width="26" height="26" rx="3" fill="${C.sky}" stroke="${C.navy}" stroke-width="2"/><path d="M30 106q7-12 14 0" fill="${C.teal}"/><path d="M37 92l-5 9h10z" fill="#3f8fb8"/>
    <rect x="56" y="88" width="50" height="24" rx="3" fill="${C.teal}"/><text x="81" y="106" text-anchor="middle" font-family="${FONT}" font-size="15" fill="${C.ivory}">-152m</text>`)}
  </svg>`;
  return drawing(svg, 256, 256);
}
// prop: a cavitating propeller with bubbles on a monitor and gauges; ice: a model ship in an ice field, a thermometer;
// rock: rock strata with a borehole over a core tray; water: a groundwater level chart, a drop gauge and a depth readout.
// (Other names are aliases used by the shared helpers.)
export const CELL = { prop: [0, 0], ice: [1, 0], rock: [0, 1], water: [1, 1], scope: [0, 0], lab: [0, 0], bolt: [1, 1], coil: [1, 1], grow: [1, 1], green: [0, 1], core: [0, 1] };

/** Building names for the four signboards (row i of the sign atlas). */
export const NAMES = [
  { name: '선박 캐비테이션 터널동', bg: P.sky, fg: P.navy, icon: 'prop' },
  { name: '빙해 선박 시험수조동', bg: [214, 232, 244], fg: P.navy, icon: 'ice' },
  { name: '지하 암반 연구갱도 입구동', bg: P.butter, fg: P.navy, icon: 'rock' },
  { name: '심부 지하수 관측정', bg: P.mint, fg: P.navy, icon: 'well' },
];
const PLATES = ['63-2', '63-5', '64-1', '64-4'];
const SMALL = [['시험중', P.mint], ['안전모 착용', P.butter], ['재활용', P.sage], ['일반쓰레기', P.sky]];
const NOTES = [['견학 안내', P.blush], ['수조 수온표', P.sky], ['갱도 출입대장', P.butter], ['수위 기록', P.lilac]];

async function signAtlas() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`;
  NAMES.forEach((n, i) => {
    const y = i * 80;
    s += `<rect x="0" y="${y}" width="512" height="80" fill="${ink(n.bg)}"/><rect x="4" y="${y + 4}" width="504" height="72" rx="10" fill="none" stroke="${ink(n.fg)}" stroke-width="4" opacity=".7"/>`;
    s += `<circle cx="44" cy="${y + 40}" r="25" fill="${C.ivory}"/>`;
    if (n.icon === 'prop') s += `<ellipse cx="44" cy="${y + 40}" rx="6" ry="19" fill="${C.teal}" stroke="${C.navy}" stroke-width="2"/><ellipse cx="44" cy="${y + 40}" rx="19" ry="6" fill="${C.teal}" stroke="${C.navy}" stroke-width="2" transform="rotate(60 44 ${y + 40})"/><ellipse cx="44" cy="${y + 40}" rx="19" ry="6" fill="${C.teal}" stroke="${C.navy}" stroke-width="2" transform="rotate(-60 44 ${y + 40})"/><circle cx="44" cy="${y + 40}" r="4" fill="${C.navy}"/>`;
    if (n.icon === 'ice') s += `<path d="M24 ${y + 50}h40v10h-40z" fill="#7cc0cc"/><path d="M28 ${y + 48}h12l-2 5h-9zM50 ${y + 49}h12l-2 4h-9z" fill="#fff" stroke="${C.navy}" stroke-width="1.5"/><path d="M30 ${y + 38}h28l-5 10h-18z" fill="${C.clay}" stroke="${C.navy}" stroke-width="2"/><rect x="40" y="${y + 26}" width="8" height="12" fill="${C.navy}"/>`;
    if (n.icon === 'rock') s += `<path d="M20 ${y + 62}V${y + 40}A24 24 0 0 1 68 ${y + 40}V${y + 62}Z" fill="#9c948a"/><path d="M30 ${y + 62}V${y + 42}A14 14 0 0 1 58 ${y + 42}V${y + 62}Z" fill="${C.charcoal}"/><path d="M34 ${y + 62}l6-10h8l6 10" stroke="${C.butter}" stroke-width="3" fill="none"/>`;
    if (n.icon === 'well') s += `<rect x="36" y="${y + 18}" width="16" height="44" fill="${C.teal}" stroke="${C.navy}" stroke-width="2"/><path d="M36 ${y + 46}h16v16h-16z" fill="#3f8fb8"/><path d="M44 ${y + 22}l-6 10h12z" fill="${C.ivory}"/>`;
    s += `<text x="284" y="${y + 53}" text-anchor="middle" font-family="${FONT}" font-size="${n.name.length > 12 ? 32 : n.name.length > 9 ? 38 : 44}" font-weight="bold" fill="${ink(n.fg)}">${n.name}</text>`;
  });
  PLATES.forEach((t, i) => { const x = i * 128; s += `<rect x="${x}" y="320" width="128" height="64" fill="${C.navy}"/><rect x="${x + 4}" y="324" width="120" height="56" rx="6" fill="none" stroke="${C.ivory}" stroke-width="2"/><text x="${x + 64}" y="344" text-anchor="middle" font-family="${FONT}" font-size="13" fill="${C.ivory}">해양지질로</text><text x="${x + 64}" y="373" text-anchor="middle" font-family="${FONT}" font-size="26" fill="${C.ivory}">${t}</text>`; });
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
  if (shutters !== null) for (const s of [-1, 1]) { p.push(box(shutters, s * (w / 2 + 0.2), 0, 0.04, 0.26, h + 0.06, 0.04)); }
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
