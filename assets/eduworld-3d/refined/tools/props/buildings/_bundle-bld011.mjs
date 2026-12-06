// Shared parts for bundle bld011 (four engineering test halls: 저속 풍동 실험동, 초음속 풍동 실험동, 화재 내화 시험동,
// 건축 외피 성능시험동). The originals are open dioramas: floor slab, back wall, two full-depth side walls, a flat roof
// over the back strip only with a glazed clerestory lantern, three back windows, a door at the front left and no front
// wall. One material table, one glass atlas and one sign atlas for all four; `shell()` builds the common hall and
// its street life, each building's script adds its own equipment.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, woodTexture, sidingTexture, drawing } from '../../style.mjs';

export { P };
const lin = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const ink = (c) => `rgb(${c.map(Math.round).join(',')})`;
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
const FONT = 'WenQuanYi Zen Hei';

// ---- materials (indices shared by every script of the bundle)
export const WALL = 0, WALL2 = 1, CONC = 2, GLASS = 3, SIGN = 4, WOOD = 5, ROOF = 6;
export const IVORY = 7, TEAL = 8, NAVY = 9, MINT = 10, SAGE = 11, CLAY = 12, STEEL = 13, DARK = 14, BUTTER = 15;
export const ACCENT = 16, LEAF = 17, BLUSH = 18, PEACH = 19, SKY = 20, LILAC = 21, WHITE = 22, SAND = 23, TRIM = 24;
export const INNER = 25, FLOOR = 26, RED = 27, ACCENT2 = 28;

/** The material table and textures. look: {wall, wall2, roof, accent, accent2, trim, inner, floor, conc}. */
export async function finish(look) {
  const textures = [
    await plasterTexture([248, 246, 240], { size: 256 }), await concreteTexture([240, 236, 228], { size: 128, joint: 0.5 }),
    await glassAtlas(), await signAtlas(), await woodTexture('oak', { size: 128, marks: false }),
    await sidingTexture([246, 246, 242], { boards: 8, size: 128 }),
  ];
  const tex = (name, t, c) => ({ name, texture: t, color: lin(c) });
  const col = (name, c) => ({ name, color: lin(c) });
  const materials = [
    tex('Walls (painted render)', 0, look.wall), tex('Base band and panels (siding)', 5, look.wall2),
    tex('Concrete steps, slab and sills', 1, look.conc || P.sand), { name: 'Opaque glass with rooms behind', texture: 2 }, { name: 'Korean signs and plates', texture: 3 },
    tex('Oak boards', 4, [255, 255, 255]), tex('Flat roof (membrane)', 1, look.roof),
    col('Ivory trim', P.ivory), col('Teal', P.teal), col('Navy', P.navy), col('Mint', P.mint), col('Sage', P.sage), col('Terracotta', P.clay),
    col('Steel', P.steel), col('Charcoal', P.charcoal), col('Butter light', P.butter), col('Accent', look.accent), col('Leaf green', [124, 172, 112]),
    col('Blush', P.blush), col('Peach', P.peach), col('Sky', P.sky), col('Lilac', P.lilac), col('White', P.white), col('Sand', P.sand), col('Trim', look.trim || P.teal),
    tex('Inner walls (paint)', 0, look.inner || [252, 248, 238]), tex('Floor finish', 1, look.floor || [214, 220, 210]),
    col('Signal red', [222, 104, 96]), col('Accent 2', look.accent2 || P.butter),
  ];
  return { materials, textures, bake: { rays: 48, far: 1.0, strength: 0.42 } };
}

// ---- atlases
async function glassAtlas() {
  // 256 x 256: four 128 px cells, each a glass pane with a room behind it (curtain edges, sky streak from glassTexture)
  const g = await glassTexture({ tint: [176, 206, 222], curtain: P.ivory, size: 128 });
  const bg = `data:${g.mime};base64,${g.data.toString('base64')}`;
  const cell = (x, y, body) => `<g transform="translate(${x},${y})"><image href="${bg}" width="128" height="128"/>${body}<path d="M14 40L60 0H76L14 56Z" fill="#fff" opacity=".22"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  ${cell(0, 0, `<rect x="13" y="20" width="102" height="96" fill="#d8ecf4" opacity=".8"/>
    ${[40, 54, 68, 82, 96].map((y, i) => `<path d="M16 ${y}C40 ${y - 6 + i} 60 ${y + 8 - 2 * i} 112 ${y}" stroke="${C.sky}" stroke-width="3" fill="none"/>`).join('')}
    <path d="M36 66C52 56 82 56 96 66C82 72 52 72 36 66Z" fill="${C.navy}"/><path d="M60 64l8-14h6l-4 14z" fill="${C.teal}"/>`)}
  ${cell(128, 0, `<rect x="13" y="24" width="102" height="92" fill="${C.cream}" opacity=".6"/><rect x="14" y="86" width="100" height="8" fill="${C.ivory}"/><rect x="18" y="94" width="6" height="30" fill="${C.navy}"/><rect x="104" y="94" width="6" height="30" fill="${C.navy}"/>
    <rect x="26" y="30" width="54" height="40" rx="3" fill="${C.navy}"/><rect x="30" y="34" width="46" height="32" fill="#e6f4ee"/><path d="M32 60l9-10 8 6 10-14 13 6" stroke="${C.clay}" stroke-width="3" fill="none"/>
    <rect x="88" y="44" width="20" height="42" fill="${C.sky}"/><rect x="92" y="50" width="12" height="4" fill="${C.white}"/><rect x="92" y="58" width="12" height="4" fill="${C.white}"/><circle cx="98" cy="74" r="5" fill="${C.butter}"/>`)}
  ${cell(0, 128, `<rect x="13" y="18" width="102" height="98" fill="#f3dccb" opacity=".7"/>
    <rect x="22" y="30" width="60" height="64" rx="4" fill="#8e8a86"/><rect x="30" y="40" width="44" height="44" fill="#4a4542"/>
    <path d="M38 84c0-14 8-16 8-28 6 8 4 14 8 18 2-6 6-8 6-14 6 10 8 16 8 24z" fill="#f0a060"/><path d="M46 84c0-8 4-10 6-16 2 6 6 8 6 16z" fill="${C.butter}"/>
    <rect x="90" y="30" width="18" height="60" fill="${C.ivory}"/><path d="M94 80v-${40}" stroke="${C.clay}" stroke-width="6"/><circle cx="99" cy="84" r="6" fill="${C.clay}"/>`)}
  ${cell(128, 128, `<rect x="13" y="18" width="102" height="98" fill="${C.cream}" opacity=".6"/>
    ${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${20 + c * 32}" y="${26 + r * 30}" width="28" height="26" fill="${['#bcdde6', '#e8d2b8', '#c8dcc0', '#d8c8e0'][(r + c) % 4]}" stroke="${C.navy}" stroke-width="2"/>`).join('')).join('')}
    <path d="M24 112h80" stroke="${C.teal}" stroke-width="5"/>`)}
  </svg>`;
  return drawing(svg, 256, 256);
}
// flow: smoke lines over a wing; ctrl: a control desk with a monitor; fire: a furnace and a thermometer; panel: facade samples
export const CELL = { flow: [0, 0], ctrl: [1, 0], fire: [0, 1], panel: [1, 1] };

/** Building names for the four signboards (row i of the sign atlas). */
export const NAMES = [
  { name: '저속 풍동 실험동', bg: P.sky, fg: P.navy, icon: 'fan' },
  { name: '초음속 풍동 실험동', bg: P.lilac, fg: P.navy, icon: 'jet' },
  { name: '화재 내화 시험동', bg: P.peach, fg: P.navy, icon: 'fire' },
  { name: '건축 외피 성능시험동', bg: P.mint, fg: P.navy, icon: 'wall' },
];
const PLATES = ['과학로 41-1', '과학로 41-3', '과학로 41-5', '과학로 41-7'];
const SMALL = [['시험중', P.butter], ['출입주의', P.peach], ['재활용', P.sage], ['일반쓰레기', P.sky]];
const NOTES = [['풍속 기록표', P.sky], ['마하수 기록', P.lilac], ['소화기', [222, 104, 96]], ['샘플 목록', P.mint]];

async function signAtlas() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`;
  NAMES.forEach((n, i) => {
    const y = i * 80;
    s += `<rect x="0" y="${y}" width="512" height="80" fill="${ink(n.bg)}"/><rect x="4" y="${y + 4}" width="504" height="72" rx="10" fill="none" stroke="${ink(n.fg)}" stroke-width="4" opacity=".7"/>`;
    s += `<circle cx="44" cy="${y + 40}" r="27" fill="${C.ivory}"/>`;
    if (n.icon === 'fan') s += `<g transform="translate(44 ${y + 40})">${[0, 120, 240].map((a) => `<path d="M0 0C-4-8-2-18 6-20C10-12 6-4 0 0z" fill="${C.teal}" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="${C.navy}"/></g>`;
    if (n.icon === 'jet') s += `<path d="M22 ${y + 44}L58 ${y + 40}L66 ${y + 40}L58 ${y + 36}L22 ${y + 36}Z" fill="${C.navy}"/><path d="M40 ${y + 36}l8-12h4l-4 12zM40 ${y + 44}l8 12h4l-4-12z" fill="${C.navy}"/><path d="M66 ${y + 40}l-14-16M66 ${y + 40}l-14 16" stroke="${C.clay}" stroke-width="2.5"/>`;
    if (n.icon === 'fire') s += `<path d="M44 ${y + 64}c-12 0-16-10-12-20 2 6 6 6 6 6-2-12 6-20 10-26 0 8 12 14 12 26 0 8-6 14-16 14z" fill="#e8805c"/><path d="M44 ${y + 62}c-5 0-7-5-5-10 4 2 5-4 6-8 4 6 6 10 4 14-1 3-3 4-5 4z" fill="${C.butter}"/>`;
    if (n.icon === 'wall') s += `${[0, 1, 2].map((r) => `<rect x="${26 + (r % 2) * 6}" y="${y + 24 + r * 11}" width="30" height="9" fill="${C.clay}"/>`).join('')}<path d="M62 ${y + 22}v36" stroke="${C.teal}" stroke-width="4"/><path d="M58 ${y + 30}l6 4-6 4" stroke="${C.navy}" stroke-width="2" fill="none"/>`;
    s += `<text x="284" y="${y + 53}" text-anchor="middle" font-family="${FONT}" font-size="${n.name.length > 9 ? 38 : 44}" font-weight="bold" fill="${ink(n.fg)}">${n.name}</text>`;
  });
  PLATES.forEach((t, i) => { const x = i * 128, [a, b] = t.split(' '); s += `<rect x="${x}" y="320" width="128" height="64" fill="${C.navy}"/><rect x="${x + 4}" y="324" width="120" height="56" rx="6" fill="none" stroke="${C.ivory}" stroke-width="2"/><text x="${x + 64}" y="344" text-anchor="middle" font-family="${FONT}" font-size="14" fill="${C.ivory}">${a}</text><text x="${x + 64}" y="373" text-anchor="middle" font-family="${FONT}" font-size="26" fill="${C.ivory}">${b}</text>`; });
  SMALL.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="384" width="128" height="64" fill="${ink(c)}"/><rect x="${x + 3}" y="387" width="122" height="58" rx="8" fill="none" stroke="${C.navy}" stroke-width="3"/><text x="${x + 64}" y="${427}" text-anchor="middle" font-family="${FONT}" font-size="${t.length > 3 ? 22 : 28}" fill="${C.navy}">${t}</text>`; });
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
/** A cylinder along z (built along y, then turned so its faces wind outward). */
export function cylZ(material, cx, cy, cz, radius, length, opts = {}) {
  return transform(cylinder(material, 0, 0, 0, radius, length, { ...opts, axis: 'y' }), { rotX: 90, move: [cx, cy, cz] });
}
/** A cylinder along x. */
export function cylX(material, cx, cy, cz, radius, length, opts = {}) {
  return transform(cylinder(material, 0, 0, 0, radius, length, { ...opts, axis: 'y' }), { rotZ: 90, move: [cx, cy, cz] });
}

/** A framed window on a wall face at (x, y, z) facing out: frame, glass with a room, mullion, sill, lintel. */
export function win(x, y, z, w, h, facing = '+z', { cell = 'ctrl', frame = NAVY, trim = IVORY, mull = 1, transom = true, hood = null, grille = false, sill = 0.18 } = {}) {
  const p = [];
  p.push(box(frame, 0, 0, 0.02, w + 0.1, h + 0.1, 0.06));
  p.push(crop(decal(GLASS, 0, 0, 0.052, w, h, '+z'), cellCrop(cell), 256, 256));
  for (const s of [-1, 1]) p.push(box(trim, s * (w / 2 + 0.03), 0, 0.06, 0.06, h + 0.12, 0.05));
  p.push(box(trim, 0, h / 2 + 0.03, 0.06, w + 0.12, 0.06, 0.05));
  for (let i = 1; i <= mull; i++) p.push(box(trim, -w / 2 + (i * w) / (mull + 1), 0, 0.065, 0.035, h, 0.03));
  if (transom) p.push(box(trim, 0, h * 0.2, 0.066, w, 0.03, 0.03));
  p.push(box(CONC, 0, -h / 2 - 0.05, sill / 2, w + 0.24, 0.06, sill));
  if (grille) { for (let k = 0; k < Math.round(w / 0.14); k++) p.push(box(STEEL, -w / 2 + 0.07 + k * 0.14, -h * 0.25, 0.12, 0.02, h * 0.5, 0.02)); p.push(box(STEEL, 0, -h * 0.02, 0.12, w, 0.025, 0.025)); }
  if (hood !== null) p.push(transform(box(hood, 0, 0, 0, w + 0.3, 0.05, 0.36), { rotX: 14, move: [0, h / 2 + 0.16, 0.18] }));
  return place(p, x, y, z, facing);
}
/** The inside face of a wall window on an inner wall, facing into the room. */
export function innerWindow(x, y, z, w, h, facing, cell = 'flow') {
  return place([box(WHITE, 0, 0, 0.015, w + 0.12, h + 0.12, 0.03), crop(decal(GLASS, 0, 0, 0.032, w, h, '+z'), cellCrop(cell), 256, 256),
    box(IVORY, 0, -h / 2 - 0.05, 0.06, w + 0.2, 0.04, 0.12), box(WHITE, 0, 0, 0.04, 0.03, h, 0.02)], x, y, z, facing);
}

/** A door at (x, ., z) facing out on `floor`: frame, leaf with a glass panel and a push bar, lit canopy, steps. */
export function door(x, z, facing = '+z', { w = 0.95, h = 2.0, floor = 0.12, color = TEAL, frame = IVORY, canopy = TEAL, steps = 1, stepDepth = 0.36, canopyDepth = 0.6, cell = 'ctrl' } = {}) {
  const p = [], y0 = floor;
  p.push(box(frame, 0, y0 + h / 2 + 0.04, 0.03, w + 0.2, h + 0.1, 0.08));
  p.push(box(color, 0, y0 + h / 2, 0.075, w - 0.04, h - 0.04, 0.05));
  p.push(crop(decal(GLASS, 0, y0 + h * 0.64, 0.102, (w - 0.04) * 0.6, h * 0.4, '+z'), cellCrop(cell), 256, 256));
  p.push(box(STEEL, 0, y0 + h * 0.42, 0.13, w * 0.66, 0.035, 0.035));
  for (const s of [-1, 1]) p.push(box(STEEL, s * w * 0.3, y0 + h * 0.42, 0.11, 0.025, 0.025, 0.05));
  p.push(box(frame, 0, y0 + h * 0.2, 0.103, w * 0.66, 0.025, 0.01));
  p.push(box(canopy, 0, y0 + h + 0.3, canopyDepth / 2, w + 0.6, 0.08, canopyDepth));
  p.push(box(frame, 0, y0 + h + 0.36, canopyDepth / 2, w + 0.64, 0.04, canopyDepth + 0.04));
  for (const s of [-1, 1]) p.push(bar(STEEL, [s * (w / 2 + 0.2), y0 + h + 0.26, canopyDepth - 0.05], [s * (w / 2 + 0.2), y0 + h - 0.15, 0.02], 0.03));
  p.push(box(BUTTER, 0, y0 + h + 0.235, canopyDepth * 0.5, 0.22, 0.04, 0.12));
  for (let i = 0; i < steps; i++) { const top = y0 * (1 - i / steps), depth = stepDepth * (i + 1); p.push(box(CONC, 0, top / 2, depth / 2 + 0.02, w + 0.5 + i * 0.1, top, depth + 0.04)); }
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
/** A drainpipe down a wall from y1 to the ground, with a shoe and a hopper head. */
export function pipe(x, z, y1, facing = '+z', mat = TRIM) {
  const p = [cylinder(mat, 0, y1 / 2, 0.06, 0.045, y1, { seg: 6, res: 20, caps: false }), box(mat, 0, 0.06, 0.12, 0.1, 0.08, 0.16), box(mat, 0, y1 - 0.02, 0.06, 0.14, 0.08, 0.12), box(STEEL, 0, y1 * 0.5, 0.03, 0.12, 0.03, 0.06)];
  return place(p, x, 0, z, facing);
}
/** A low Korean rooftop water tank on a steel stand, standing on `y`, `top` its highest point. */
export function waterTank(x, y, z, r, top, mat = SKY) {
  const h = top - y - 0.14, p = [];
  for (const sx of [-1, 1]) p.push(box(STEEL, x + sx * r * 0.6, y + 0.03, z, 0.08, 0.06, r * 2));
  p.push(box(STEEL, x, y + 0.07, z, r * 2, 0.02, r * 2));
  p.push(cylinder(mat, x, y + 0.08 + h / 2, z, r, h, { seg: 12, res: 1, bevel: 0.04 }));
  p.push(cylinder(WHITE, x, y + 0.08 + h * 0.5, z, r + 0.012, 0.04, { seg: 12, res: 10, caps: false }));
  p.push(cylinder(mat, x, top - 0.03, z, r * 0.35, 0.06, { seg: 8, res: 10 }));
  p.push(bar(STEEL, [x + r * 0.95, y + 0.2, z], [x + r * 0.95 + 0.2, y + 0.02, z], 0.04));
  return p;
}
/** A mushroom roof vent. */
export function vent(x, y, z, h = 0.35, mat = STEEL) {
  return [cylinder(mat, x, y + h / 2, z, 0.07, h, { seg: 8, res: 10 }), cylinder(mat, x, y + h + 0.03, z, 0.15, 0.06, { seg: 8, res: 10 })];
}
/** A potted plant on the ground (or on `y`). */
export function pot(x, z, { y = 0, r = 0.18, flower = BLUSH, potMat = CLAY } = {}) {
  const h = r * 1.4;
  return [cylinder(potMat, x, y + h / 2, z, r, h, { seg: 8, res: 10, caps: false }), box(LEAF, x, y + h + r * 0.6, z, r * 1.9, r * 1.2, r * 1.9),
    transform(box(SAGE, 0, 0, 0, r * 1.5, r * 1.1, r * 1.5), { rotY: 45, move: [x, y + h + r * 0.95, z] }),
    box(flower, x - r * 0.4, y + h + r * 1.4, z + r * 0.3, r * 0.4, r * 0.3, r * 0.4), box(flower, x + r * 0.45, y + h + r * 1.35, z - r * 0.2, r * 0.4, r * 0.3, r * 0.4)];
}
/** Two wheelie bins (recycling, general). */
export function bins(x, z, facing = '+z') {
  const p = [];
  [[SAGE, 2], [SKY, 3]].forEach(([m, label], i) => {
    const bx = (i - 0.5) * 0.5;
    p.push(box(m, bx, 0.38, 0, 0.44, 0.72, 0.5), box(m === SAGE ? LEAF : NAVY, bx, 0.76, -0.02, 0.48, 0.06, 0.56));
    p.push(sticker(SIGN, bx, 0.5, 0.252, 0.36, 0.18, '+z', smallCrop(label)));
  });
  return place(p, x, 0, z, facing);
}
/** A wooden slatted bench. */
export function bench(x, z, facing = '+z', len = 1.2) {
  const p = [];
  for (const s of [-1, 1]) { p.push(box(NAVY, s * (len / 2 - 0.12), 0.22, 0, 0.06, 0.44, 0.4)); p.push(box(NAVY, s * (len / 2 - 0.12), 0.62, -0.19, 0.05, 0.4, 0.05)); }
  for (const k of [-0.12, 0.01, 0.13]) p.push(box(WOOD, 0, 0.45, k, len, 0.05, 0.11));
  for (const k of [0.6, 0.74]) p.push(box(WOOD, 0, k, -0.2, len, 0.1, 0.04));
  return place(p, x, 0, z, facing);
}
/** A bicycle stand with one bicycle along local z. */
export function bikeRack(x, z, facing = '+z', bikeColor = BLUSH) {
  const p = [];
  for (const k of [-0.2]) { p.push(box(STEEL, k, 0.4, -0.25, 0.04, 0.8, 0.04), box(STEEL, k, 0.4, 0.25, 0.04, 0.8, 0.04), box(STEEL, k, 0.8, 0, 0.04, 0.04, 0.54)); }
  for (const s of [-1, 1]) p.push(cylinder(DARK, 0.05, 0.3, s * 0.45, 0.29, 0.04, { axis: 'x', seg: 12, res: 10 }));
  p.push(bar(bikeColor, [0.05, 0.3, -0.45], [0.05, 0.58, -0.05], 0.05), bar(bikeColor, [0.05, 0.58, -0.05], [0.05, 0.3, 0.45], 0.05));
  p.push(bar(bikeColor, [0.05, 0.3, -0.45], [0.05, 0.3, 0.0], 0.045), bar(bikeColor, [0.05, 0.3, 0.0], [0.05, 0.58, -0.05], 0.045), bar(bikeColor, [0.05, 0.58, -0.05], [0.05, 0.62, 0.36], 0.045));
  p.push(box(DARK, 0.05, 0.67, -0.12, 0.1, 0.05, 0.22), box(DARK, 0.05, 0.8, 0.36, 0.42, 0.035, 0.035), box(WOOD, 0.05, 0.56, 0.55, 0.22, 0.14, 0.18));
  return place(p, x, 0, z, facing);
}
/** A striped awning over a window, sloping out from the wall. */
export function awning(x, y, z, w, depth, facing = '+z', colors = [ACCENT, WHITE], slope = 22) {
  const p = [], n = Math.max(3, Math.round(w / 0.25)), sw = w / n, len = depth / Math.cos((slope * Math.PI) / 180);
  for (let i = 0; i < n; i++) {
    p.push(transform(box(colors[i % 2], -w / 2 + sw * (i + 0.5), 0, len / 2, sw, 0.04, len), { rotX: slope }));
    p.push(box(colors[i % 2], -w / 2 + sw * (i + 0.5), -Math.sin((slope * Math.PI) / 180) * len - 0.07, depth, sw, 0.12, 0.025));
  }
  p.push(box(STEEL, 0, 0.02, 0.02, w + 0.06, 0.06, 0.05));
  return place(p, x, y, z, facing);
}
/** A hanging pendant lamp from a ceiling at y0. */
export function lamp(x, y0, z, drop = 0.35, shade = TEAL) {
  return [box(DARK, x, y0 - drop / 2, z, 0.015, drop, 0.015), cylinder(shade, x, y0 - drop - 0.06, z, 0.16, 0.12, { seg: 8, res: 10, caps: false }), box(BUTTER, x, y0 - drop - 0.1, z, 0.12, 0.05, 0.12)];
}
/** A ceiling tube light along x under a ceiling at y. */
export function tube(x, y, z, len = 1.1) { return [box(WHITE, x, y - 0.03, z, len, 0.05, 0.14), box(BUTTER, x, y - 0.065, z, len - 0.08, 0.025, 0.08)]; }
/** A swivel chair at (x, z) on the floor `y`, seat towards rotY. */
export function chair(x, z, rotY = 0, seat = NAVY, y = 0.12) {
  const p = [box(DARK, 0, 0.03, 0, 0.44, 0.04, 0.06), box(DARK, 0, 0.03, 0, 0.06, 0.04, 0.44), box(STEEL, 0, 0.25, 0, 0.05, 0.42, 0.05),
    box(seat, 0, 0.48, 0, 0.42, 0.07, 0.42), box(seat, 0, 0.78, -0.2, 0.4, 0.42, 0.06)];
  for (const q of p) transform(q, { rotY, move: [x, y, z] });
  return p;
}
/** A stack of cardboard boxes. */
export function boxes(x, z, rotY = 0, y = 0.12) {
  const p = [box(SAND, 0, 0.16, 0, 0.5, 0.32, 0.4), box(SAND, 0.04, 0.44, 0.02, 0.4, 0.24, 0.34), box(TEAL, 0.04, 0.44, 0.19, 0.4, 0.04, 0.005)];
  for (const q of p) transform(q, { rotY, move: [x, y, z] });
  return p;
}
/** A floor-standing plant. */
export function bigPlant(x, z, s = 1, y = 0.12) {
  const p = [cylinder(WHITE, x, y + 0.17 * s, z, 0.16 * s, 0.34 * s, { seg: 8, res: 10, caps: false }), bar(WOOD, [x, y + 0.3 * s, z], [x, y + 0.9 * s, z], 0.035)];
  for (let k = 0; k < 5; k++) p.push(transform(box(k % 2 ? LEAF : SAGE, 0, 0, 0, 0.36 * s, 0.03, 0.15 * s), { rotZ: k % 2 ? 28 : -28, rotY: k * 72, move: [x + Math.cos(k * 1.26) * 0.12 * s, y + (0.55 + k * 0.1) * s, z + Math.sin(k * 1.26) * 0.12 * s] }));
  return p;
}
/** A pinned notice on a wall. */
export function notice(x, y, z, facing, i = 0, w = 0.44) {
  return place([box(WOOD, 0, 0, 0.01, w + 0.06, w * 0.55 + 0.06, 0.02), sticker(SIGN, 0, 0, 0.022, w, w * 0.5, '+z', i < 4 ? noteCrop(i) : smallCrop(i - 4))], x, y, z, facing);
}
/** A control desk along local x against a wall: worktop, drawers, a monitor with `cell` on it, keyboard. */
export function desk(x, z, len, facing = '+z', { cell = 'ctrl', top = WHITE, body = IVORY, monitors = 1, y = 0.12 } = {}) {
  const h = 0.76, p = [box(top, 0, y + h - 0.02, 0, len, 0.05, 0.6), box(body, -len / 2 + 0.25, y + (h - 0.05) / 2, 0, 0.46, h - 0.05, 0.55), box(STEEL, len / 2 - 0.04, y + (h - 0.05) / 2, 0, 0.05, h - 0.05, 0.52)];
  p.push(box(ACCENT, -len / 2 + 0.25, y + h * 0.62, 0.28, 0.4, 0.02, 0.01), box(ACCENT, -len / 2 + 0.25, y + h * 0.32, 0.28, 0.4, 0.02, 0.01));
  for (let i = 0; i < monitors; i++) {
    const mx = (monitors === 1 ? 0.1 : -0.3 + i * 0.62) + (len > 1.4 ? 0.1 : 0);
    p.push(box(NAVY, mx, y + h + 0.33, -0.15, 0.56, 0.38, 0.04), crop(decal(GLASS, mx, y + h + 0.33, -0.128, 0.5, 0.32, '+z'), cellCrop(cell), 256, 256), box(STEEL, mx, y + h + 0.08, -0.17, 0.05, 0.16, 0.04));
  }
  p.push(box(WHITE, 0.1, y + h + 0.015, 0.1, 0.44, 0.02, 0.14), box(BLUSH, len / 2 - 0.2, y + h + 0.06, 0.05, 0.08, 0.1, 0.08));
  return place(p, x, 0, z, facing);
}
/** A fire extinguisher (red) standing at (x, z) on y. */
export function extinguisher(x, z, y = 0.12) {
  return [cylinder(RED, x, y + 0.24, z, 0.08, 0.48, { seg: 8, res: 10, bevel: 0.03 }), box(DARK, x, y + 0.52, z, 0.06, 0.08, 0.06), box(DARK, x + 0.06, y + 0.4, z, 0.03, 0.2, 0.03)];
}

/**
 * The common hall. o: {row, cx (the shell's centre x), equipment-free zones..., look keys}. Builds the floor slab,
 * back and side walls (open front), the roof strip over the back with its clerestory lantern, the back windows, the
 * door bay at the entrance with its signboard, and the street life. Returns the shell's numbers.
 * opts: { leftWin, rightWin (windows in the side walls: false to leave out), rightAc, leftAc, tankX, ventX, extras }.
 */
export function shell(row, o = {}) {
  const cx = o.cx ?? 0, W = 7.0, X0 = cx - W / 2, X1 = cx + W / 2, Z0 = -2.89, Z1 = 2.61, H = 3.12, t = 0.18, zi = Z0 + t, i = o.sign ?? 0;
  const xl = X0 + t, xr = X1 - t, ex = row.entrance.x;
  // floor slab and the floor finish
  box(CONC, cx, 0.06, (Z0 + Z1) / 2, W, 0.12, Z1 - Z0, { uv: 1 });
  box(FLOOR, cx, 0.126, (zi + Z1) / 2 - 0.02, W - 2 * t, 0.012, Z1 - zi - 0.04, { uv: 0.8 });
  box(o.stripe ?? BUTTER, cx + 0.6, 0.134, Z1 - 0.32, W - 2 * t - 2.2, 0.006, 0.08);
  // back and side walls (full depth), outer base band
  box(WALL, cx, 0.12 + (H - 0.12) / 2, Z0 + t / 2, W, H - 0.12, t, { res: 1.6, uv: 1.5 });
  box(WALL, X0 + t / 2, 0.12 + (H - 0.12) / 2, (zi + Z1) / 2, t, H - 0.12, Z1 - zi, { res: 1.6, uv: 1.5 });
  box(WALL, X1 - t / 2, 0.12 + (H - 0.12) / 2, (zi + Z1) / 2, t, H - 0.12, Z1 - zi, { res: 1.6, uv: 1.5 });
  box(WALL2, cx, 0.3, Z0 - 0.012, W + 0.05, 0.6, 0.03, { uv: 1.5 });
  box(WALL2, X0 - 0.012, 0.3, (Z0 + Z1) / 2, 0.03, 0.6, Z1 - Z0 + 0.05, { uv: 1.5 });
  box(WALL2, X1 + 0.012, 0.3, (Z0 + Z1) / 2, 0.03, 0.6, Z1 - Z0 + 0.05, { uv: 1.5 });
  // lighter inner walls, skirting, a coloured dado band
  const ih = H - 0.13, iy = 0.13 + ih / 2;
  box(INNER, cx, iy, zi + 0.006, W - 2 * t, ih, 0.012, { res: 1.6, uv: 1.5 });
  box(INNER, xl + 0.006, iy, (zi + Z1) / 2, 0.012, ih, Z1 - zi, { res: 1.6, uv: 1.5 });
  box(INNER, xr - 0.006, iy, (zi + Z1) / 2, 0.012, ih, Z1 - zi, { res: 1.6, uv: 1.5 });
  box(ACCENT2, cx, 0.2, zi + 0.014, W - 2 * t, 0.14, 0.008);
  box(ACCENT2, xl + 0.014, 0.2, (zi + Z1) / 2, 0.008, 0.14, Z1 - zi);
  box(ACCENT2, xr - 0.014, 0.2, (zi + Z1) / 2, 0.008, 0.14, Z1 - zi);
  // wall top coping and the cut front edges (their thickness shows)
  box(IVORY, cx, H + 0.02, Z0 + t / 2, W + 0.06, 0.04, t + 0.06);
  box(IVORY, X0 + t / 2, H + 0.02, (Z0 + Z1) / 2 + 0.015, t + 0.06, 0.04, Z1 - Z0 + 0.03);
  box(IVORY, X1 - t / 2, H + 0.02, (Z0 + Z1) / 2 + 0.015, t + 0.06, 0.04, Z1 - Z0 + 0.03);
  box(TRIM, X1 - t / 2, H / 2, Z1 - 0.02, t + 0.05, H, 0.06);
  // the roof strip over the back (as the original) with a coping rim, and its underside ceiling
  const RZ0 = Z0, RZ1 = -0.25, RW = 7.18, RY = 3.195;
  box(ROOF, cx, RY, (RZ0 + RZ1) / 2, RW, 0.15, RZ1 - RZ0, { uv: 1.5 });
  box(TRIM, cx, RY, RZ1 + 0.02, RW, 0.17, 0.05);
  box(TRIM, cx, RY + 0.1, RZ1 + 0.02, RW, 0.05, 0.06);
  box(INNER, cx, RY - 0.08, (zi + RZ1) / 2, W - 2 * t, 0.012, RZ1 - zi);
  // clerestory lantern: mint core, glazed bands between teal posts, ivory cap (as the original)
  const LX = 1.575, LZ0 = -2.57, LZ1 = -0.59, LY0 = 3.27, LY1 = 3.72;
  box(o.lanternCore ?? MINT, cx, (LY0 + LY1) / 2, (LZ0 + LZ1) / 2, LX * 2 - 0.04, LY1 - LY0, LZ1 - LZ0 - 0.04);
  for (let k = 0; k < 4; k++) {
    const x = cx - LX + 0.06 + ((2 * LX - 0.12) * (k + 0.5)) / 4;
    crop(decal(GLASS, x, (LY0 + LY1) / 2 + 0.02, LZ1 + 0.003, (2 * LX - 0.12) / 4 - 0.08, LY1 - LY0 - 0.14, '+z'), cellCrop(o.cell ?? 'flow'), 256, 256);
    crop(decal(GLASS, x, (LY0 + LY1) / 2 + 0.02, LZ0 - 0.003, (2 * LX - 0.12) / 4 - 0.08, LY1 - LY0 - 0.14, '-z'), cellCrop('ctrl'), 256, 256);
  }
  for (const x of [-LX, -LX / 2, 0, LX / 2, LX]) for (const z of [LZ0, LZ1]) box(TEAL, cx + x, (LY0 + LY1) / 2, z, 0.07, LY1 - LY0, 0.07);
  box(IVORY, cx, 3.78, -1.58, 3.5, 0.12, 2.24);
  box(TRIM, cx, 3.705, -1.58, 3.42, 0.03, 2.16);
  // rooftop: a low water tank (left) and vents (right)
  if (o.tank !== false) waterTank(o.tankX ?? cx - 2.55, 3.27, -1.6, 0.36, 3.8, o.tankMat ?? SKY);
  vent(cx + 2.3, 3.27, -2.2); vent(cx + 2.9, 3.27, -1.0, 0.3);
  box(STEEL, cx + 2.6, 3.33, -1.6, 0.5, 0.12, 0.36);
  // back windows (as the original: three at y 2.02), inside faces too, drainpipes at the back corners
  for (const dx of [-1.61, 0, 1.61]) { win(cx + dx, 2.02, Z0, 0.7, 0.6, '-z', { cell: 'ctrl', frame: o.frame ?? NAVY }); innerWindow(cx + dx, 2.02, zi, 0.7, 0.6, '+z', o.cell ?? 'flow'); }
  pipe(X0 + 0.25, Z0, 3.2, '-z'); pipe(X1 - 0.25, Z0, 3.2, '-z');
  box(TRIM, cx, 3.1, Z0 - 0.06, W, 0.08, 0.1);
  plate(plateCrop(i), cx + 2.6, 1.4, Z0, 0.36, 0.18, '-z');
  // ceiling lights under the roof strip, a pendant over the open bay
  tube(cx - 1.4, RY - 0.08, -1.2); tube(cx + 1.4, RY - 0.08, -1.2);
  // the door bay at the entrance: a pier from the left wall to the door, a short return, the panel over the door
  const dw = 0.95, dh = 1.95, fl = ex - dw / 2 - 0.1, fr = ex + dw / 2 + 0.1, ret = 0.2, zb = Z1 - t / 2, top = 0.12 + dh + 0.1;
  box(WALL, (xl + fl) / 2, H / 2 + 0.06, zb, fl - xl, H - 0.12, t, { uv: 1.5 });
  box(INNER, (xl + fl) / 2, iy, Z1 - t - 0.006, fl - xl, ih, 0.012);
  box(WALL, fr + ret / 2, H / 2 + 0.06, zb, ret, H - 0.12, t, { uv: 1.5 });
  box(TRIM, fr + ret + 0.025, H / 2, zb, 0.05, H, t + 0.05);
  box(WALL, ex, (top + H) / 2, zb, fr - fl, H - top, t, { uv: 1.5 });
  box(INNER, ex, (top + H) / 2, Z1 - t - 0.006, fr - fl, H - top, 0.012);
  box(WALL2, (X0 + fr + ret) / 2, 0.3, Z1 + 0.012, fr + ret - X0, 0.6, 0.03, { uv: 1.5 });
  box(IVORY, (X0 + fr + ret) / 2 + 0.02, H + 0.02, zb, fr + ret - X0 + 0.04, 0.04, t + 0.06);
  door(ex, Z1, '+z', { w: dw, h: dh, floor: 0.12, color: o.doorColor ?? TEAL, canopy: o.canopy ?? TEAL, steps: 1, stepDepth: 0.44, canopyDepth: 0.5 });
  // a rooftop signboard on two posts at the roof strip's front edge, left of the lantern
  if (o.roofSign !== false) {
    const rx0 = X0 + 0.08, rx1 = o.roofSignTo ?? cx - LX - 0.12, rw = rx1 - rx0, rh = rw / 6.4, ry = 3.3 + rh / 2 + 0.06;
    for (const x of [rx0 + 0.25, rx1 - 0.25]) { box(STEEL, x, (3.27 + ry) / 2, RZ1 - 0.2, 0.05, ry - 3.27, 0.05); bar(STEEL, [x, 3.27, RZ1 - 0.55], [x, ry, RZ1 - 0.22], 0.035); }
    signboard(i, (rx0 + rx1) / 2, ry, RZ1 - 0.18, rw - 0.08, rh - 0.02, '+z', o.signBack ?? IVORY);
    sticker(SIGN, (rx0 + rx1) / 2, ry, RZ1 - 0.182, rw - 0.08, rh - 0.02, '-z', signCrop(i));
  }
  // the signboard across the bay, above the canopy, a number plate and a door light beside the door
  const sw = fr + ret - X0 + 0.02;
  signboard(i, (X0 + fr + ret) / 2, 2.78, Z1, sw - 0.12, (sw - 0.12) / 6.4, '+z', o.signBack ?? IVORY);
  plate(plateCrop(i), fr + ret + 0.0, 1.55, Z1 + 0.0, 0.3, 0.15, '+z');
  box(BUTTER, fl - 0.12, 1.7, Z1 + 0.05, 0.1, 0.14, 0.08); box(DARK, fl - 0.12, 1.79, Z1 + 0.04, 0.12, 0.04, 0.1);
  sticker(SIGN, ex, 1.68, Z1 + 0.11, 0.3, 0.15, '+z', smallCrop(0));
  // street life along the front: a planter by the door, bins at the right corner, a bench
  pot(X0 - 0.0 + 0.32, Z1 + 0.32, { r: 0.17, flower: o.flower ?? BLUSH });
  return { cx, W, X0, X1, Z0, Z1, H, t, zi, xl, xr, ex, fl, fr: fr + ret + 0.05, RY, RZ1, iy, ih };
}
/** The blower fan unit (as the originals of 341 and 344): teal base, ivory motor tower, sand fan box with a fan
 * ring facing the open front; dx shifts it along x. */
export function blower(dx = 0) {
  box(TEAL, dx + 2.54, 0.37, 0.49, 2.17, 0.5, 1.71);
  box(TRIM, dx + 2.54, 0.635, 0.49, 2.21, 0.03, 1.75);
  for (const x of [dx + 1.6, dx + 3.48]) for (const z of [-0.26, 1.24]) box(STEEL, x, 0.66, z, 0.06, 0.03, 0.06);
  roundedBox(IVORY, dx + 1.84, 1.47, 0.49, 0.46, 1.68, 1.24, 0.05, { seg: 1, res: 4 });
  for (const y of [1.0, 1.25, 1.5]) box(STEEL, dx + 1.84, y, 1.115, 0.34, 0.03, 0.02);
  box(NAVY, dx + 1.84, 1.95, 1.115, 0.28, 0.2, 0.02); box(BUTTER, dx + 1.78, 1.97, 1.13, 0.05, 0.05, 0.02); box(MINT, dx + 1.9, 1.97, 1.13, 0.05, 0.05, 0.02);
  box(SAND, dx + 3.0, 1.13, 0.49, 1.09, 1.0, 1.01);
  box(IVORY, dx + 3.0, 1.645, 0.49, 1.13, 0.04, 1.05);
  cylZ(TEAL, dx + 3.0, 1.18, 1.03, 0.36, 0.09, { seg: 16, res: 3 });
  cylZ(DARK, dx + 3.0, 1.18, 1.078, 0.29, 0.01, { seg: 16, res: 3 });
  for (let k = 0; k < 4; k++) transform(box(WHITE, 0, 0.13, 0, 0.09, 0.24, 0.015), { rotZ: k * 90 + 20, move: [dx + 3.0, 1.18, 1.09] });
  cylZ(STEEL, dx + 3.0, 1.18, 1.1, 0.06, 0.04, { seg: 8, res: 3 });
  for (const k of [-0.18, 0, 0.18]) box(STEEL, dx + 3.0, 1.18 + k, 1.105, 0.62, 0.015, 0.012);
  // a flexible duct from the motor to the fan box
  cylX(STEEL, dx + 2.24, 1.45, 0.49, 0.14, 0.36, { seg: 8, res: 0.12 });

}
export { box, roundedBox, cylinder, decal, transform };
