// Shared parts for bundle bld009: four environmental-science stations (야생조류 충돌 재활동, 생태 시료 장기보관동,
// 환경독성 시험소, 환경 방사능 감시소). The originals are open dioramas: a floor slab, a back wall with three windows,
// two full side walls, a flat teal roof over the back strip only (with a raised clerestory), no front wall and a
// free door frame at the front left. These helpers keep that open shell and dress it: one material table, one glass
// atlas and one sign atlas for all four (6 textures).
import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, woodTexture, tileTexture, drawing } from '../../style.mjs';

export { P, box, cylinder, decal, transform, allParts };
const lin = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const ink = (c) => `rgb(${c.map(Math.round).join(',')})`;
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
const FONT = 'WenQuanYi Zen Hei';

// ---- materials (indices shared by the four scripts)
export const WALL = 0, WALL2 = 1, CONC = 2, GLASS = 3, SIGN = 4, WOOD = 5, ROOF = 6;
export const IVORY = 7, TEAL = 8, NAVY = 9, MINT = 10, SAGE = 11, CLAY = 12, STEEL = 13, DARK = 14, BUTTER = 15;
export const ACCENT = 16, LEAF = 17, BLUSH = 18, PEACH = 19, SKY = 20, LILAC = 21, WHITE = 22, SAND = 23, TRIM = 24;
export const INNER = 25, FLOOR = 26, TURF = 27, DOOR = 28, BAND = 29;

/** look: {wall, wall2, accent, trim, inner, floor, door} */
export async function finish(look) {
  const textures = [
    await plasterTexture([250, 248, 242], { size: 256 }), await concreteTexture([242, 238, 230], { size: 128, joint: 0.5 }),
    await glassAtlas(), await signAtlas(), await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture([250, 250, 246], { count: 4, grout: [222, 220, 212], size: 128 }),
  ];
  const tex = (name, t, c) => ({ name, texture: t, color: lin(c) });
  const col = (name, c) => ({ name, color: lin(c) });
  const materials = [
    tex('Walls (painted render)', 0, look.wall), tex('Base band render', 0, look.wall2),
    tex('Concrete slab, steps and sills', 1, P.sand), { name: 'Opaque glass with rooms behind', texture: 2 }, { name: 'Korean signs and plates', texture: 3 },
    tex('Oak boards', 4, [255, 255, 255]), tex('Flat roof (teal membrane)', 1, look.roof || [112, 170, 172]),
    col('Ivory trim', P.ivory), col('Teal', P.teal), col('Navy', P.navy), col('Mint', P.mint), col('Sage', P.sage), col('Terracotta', P.clay),
    col('Steel', P.steel), col('Charcoal', P.charcoal), col('Butter light', P.butter), col('Accent', look.accent), col('Leaf green', [124, 172, 112]),
    col('Blush', P.blush), col('Peach', P.peach), col('Sky', P.sky), col('Lilac', P.lilac), col('White', P.white), col('Sand', P.sand), col('Trim', look.trim || P.teal),
    tex('Inner walls (paint)', 0, look.inner || [252, 248, 238]), tex('Floor tiles', 5, look.floor || [214, 224, 214]),
    tex('Artificial turf', 1, [150, 196, 128]), col('Door paint', look.door || [96, 150, 128]), col('Clerestory glass band', [128, 196, 184]),
  ];
  return { materials, textures };
}

// ---- atlases
async function glassAtlas() {
  // 256 x 256: four 128 px panes with a room behind (curtain edges, sky streak from glassTexture)
  const g = await glassTexture({ tint: [176, 206, 222], curtain: P.ivory, size: 128 });
  const bg = `data:${g.mime};base64,${g.data.toString('base64')}`;
  const cell = (x, y, body) => `<g transform="translate(${x},${y})"><image href="${bg}" width="128" height="128"/>${body}<path d="M14 40L60 0H76L14 56Z" fill="#fff" opacity=".22"/></g>`;
  const bird = (x, y, c) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="7" fill="${c}"/><circle cx="${x + 8}" cy="${y - 6}" r="5" fill="${c}"/><path d="M${x + 12} ${y - 6}l5 1-5 2z" fill="#e0a040"/><circle cx="${x + 9}" cy="${y - 7}" r="1.3" fill="#333"/><path d="M${x - 9} ${y}l-8 4 9-1z" fill="${c}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  ${cell(0, 0, `<rect x="13" y="14" width="102" height="102" fill="${C.butter}" opacity=".45"/>
    ${[52, 100].map((y) => `<rect x="16" y="${y}" width="96" height="5" fill="${C.ivory}"/>${[20, 66].map((x) => `<rect x="${x}" y="${y - 34}" width="40" height="34" fill="none" stroke="${C.steel}" stroke-width="2"/>${[8, 16, 24, 32].map((d) => `<path d="M${x + d} ${y - 34}v34" stroke="${C.steel}" stroke-width="1.2"/>`).join('')}`).join('')}`).join('')}
    ${bird(38, 44, '#8b9fb8')}${bird(84, 92, '#c9a27a')}${bird(84, 44, '#e0d070')}
    ${[0, 1, 2, 3, 4, 5].map((i) => [0, 1, 2, 3, 4, 5].map((j) => `<circle cx="${20 + i * 18}" cy="${16 + j * 20}" r="2.2" fill="#fff" opacity=".8"/>`).join('')).join('')}`)}
  ${cell(128, 0, `<rect x="13" y="18" width="102" height="98" fill="${C.sky}" opacity=".45"/>
    ${[46, 80, 114].map((y) => `<rect x="16" y="${y}" width="96" height="5" fill="${C.ivory}"/>${[20, 38, 56, 74, 92].map((x, i) => `<rect x="${x}" y="${y - 22}" width="15" height="22" rx="2" fill="${[C.white, C.mint, C.blush, C.butter, C.white][(i + y) % 5]}" stroke="${C.navy}" stroke-width="1.5"/><rect x="${x + 3}" y="${y - 16}" width="9" height="5" fill="${C.navy}" opacity=".5"/>`).join('')}`).join('')}`)}
  ${cell(0, 128, `<rect x="13" y="20" width="102" height="96" fill="${C.cream}" opacity=".6"/><rect x="14" y="86" width="100" height="8" fill="${C.ivory}"/>
    <path d="M30 84h18l-4-16v-14h-10v14z" fill="${C.mint}" stroke="${C.navy}" stroke-width="2"/><path d="M56 84h14v-30h-14z" fill="${C.blush}" stroke="${C.navy}" stroke-width="2"/>
    <rect x="78" y="58" width="30" height="26" fill="#9ccbe0" stroke="${C.navy}" stroke-width="2"/><path d="M84 72q4-4 8 0t8 0" stroke="#e08050" stroke-width="3" fill="none"/>
    <rect x="26" y="26" width="52" height="22" rx="3" fill="${C.navy}"/><path d="M30 42l8-8 8 5 10-10 9 6 9-4" stroke="${C.mint}" stroke-width="3" fill="none"/>`)}
  ${cell(128, 128, `<rect x="13" y="16" width="102" height="100" fill="${C.lilac}" opacity=".35"/>
    <rect x="22" y="26" width="84" height="54" rx="4" fill="${C.navy}"/><path d="M28 66l10-4 8 6 10-18 10 12 10-6 10 8 10-4" stroke="#9fe0b8" stroke-width="3" fill="none"/>
    <circle cx="44" cy="44" r="10" fill="${C.butter}"/><path d="M44 44l-8-6a10 10 0 0 1 16 0zM44 44l9 5a10 10 0 0 1-9 5zM44 44l-9 5a10 10 0 0 0 9 5z" fill="#333"/>
    <rect x="16" y="88" width="96" height="6" fill="${C.ivory}"/><rect x="26" y="94" width="20" height="22" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/><rect x="80" y="94" width="20" height="22" fill="${C.white}" stroke="${C.navy}" stroke-width="2"/>`)}
  </svg>`;
  return drawing(svg, 256, 256);
}
export const CELL = { bird: [0, 0], store: [1, 0], lab: [0, 1], screen: [1, 1] };

export const NAMES = [
  { name: '야생조류 충돌 재활동', bg: P.butter, fg: P.navy, icon: 'bird' },
  { name: '생태 시료 장기보관동', bg: P.mint, fg: P.navy, icon: 'tube' },
  { name: '환경독성 시험소', bg: P.peach, fg: P.navy, icon: 'flask' },
  { name: '환경 방사능 감시소', bg: P.sky, fg: P.navy, icon: 'rad' },
];
const PLATES = ['32-3', '32-4', '32-5', '32-6'];
const SMALL = [['관계자외 출입금지', P.butter], ['-80℃ 초저온', P.sky], ['0.11 μSv/h', P.mint], ['분리수거', P.sage]];
const NOTES = [['조류충돌 방지', P.butter], ['시료 보관 수칙', P.mint], ['시험 안전수칙', P.peach], ['실시간 선량', P.sky]];

async function signAtlas() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`;
  NAMES.forEach((n, i) => {
    const y = i * 80;
    s += `<rect x="0" y="${y}" width="512" height="80" fill="${ink(n.bg)}"/><rect x="4" y="${y + 4}" width="504" height="72" rx="10" fill="none" stroke="${ink(n.fg)}" stroke-width="4" opacity=".7"/>`;
    s += `<circle cx="44" cy="${y + 40}" r="27" fill="${C.ivory}"/>`;
    if (n.icon === 'bird') s += `<ellipse cx="40" cy="${y + 46}" rx="14" ry="10" fill="#7aa0c8"/><circle cx="52" cy="${y + 34}" r="8" fill="#7aa0c8"/><path d="M59 ${y + 33}l8 2-8 3z" fill="#e0a040"/><circle cx="54" cy="${y + 32}" r="2" fill="#333"/><path d="M28 ${y + 44}l-10 6 12-1z" fill="#7aa0c8"/><path d="M36 ${y + 42}q6-10 14 0" stroke="#fff" stroke-width="2.5" fill="none"/>`;
    if (n.icon === 'tube') s += `<rect x="34" y="${y + 18}" width="20" height="40" rx="9" fill="#fff" stroke="${C.navy}" stroke-width="3"/><rect x="36" y="${y + 38}" width="16" height="18" rx="7" fill="#7cac70"/><rect x="31" y="${y + 16}" width="26" height="7" fill="${C.navy}"/>`;
    if (n.icon === 'flask') s += `<path d="M38 ${y + 16}h12v14l12 22q2 6-4 6H30q-6 0-4-6l12-22z" fill="#fff" stroke="${C.navy}" stroke-width="3"/><path d="M30 ${y + 50}l6-10h16l6 10q1 4-3 4H33q-4 0-3-4z" fill="#e8946a"/>`;
    if (n.icon === 'rad') s += `<circle cx="44" cy="${y + 40}" r="22" fill="#f6d860"/><path d="M44 ${y + 40}l-15-8a17 17 0 0 1 30 0zM44 ${y + 40}l15 8a17 17 0 0 1-15 9zM44 ${y + 40}l-15 8a17 17 0 0 0 15 9z" fill="#333"/><circle cx="44" cy="${y + 40}" r="4" fill="#f6d860" stroke="#333" stroke-width="2"/>`;
    s += `<text x="288" y="${y + 53}" text-anchor="middle" font-family="${FONT}" font-size="${n.name.length > 9 ? 40 : 44}" font-weight="bold" fill="${ink(n.fg)}">${n.name}</text>`;
  });
  PLATES.forEach((t, i) => { const x = i * 128; s += `<rect x="${x}" y="320" width="128" height="64" fill="${C.navy}"/><rect x="${x + 4}" y="324" width="120" height="56" rx="6" fill="none" stroke="${C.ivory}" stroke-width="2"/><text x="${x + 64}" y="344" text-anchor="middle" font-family="${FONT}" font-size="13" fill="${C.ivory}">환경로</text><text x="${x + 64}" y="373" text-anchor="middle" font-family="${FONT}" font-size="26" fill="${C.ivory}">${t}</text>`; });
  SMALL.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="384" width="128" height="64" fill="${ink(c)}"/><rect x="${x + 3}" y="387" width="122" height="58" rx="8" fill="none" stroke="${C.navy}" stroke-width="3"/><text x="${x + 64}" y="${426}" text-anchor="middle" font-family="${FONT}" font-size="${t.length > 6 ? 16 : 22}" fill="${C.navy}">${t}</text>`; });
  NOTES.forEach(([t, c], i) => { const x = i * 128; s += `<rect x="${x}" y="448" width="128" height="64" fill="${C.ivory}"/><rect x="${x}" y="448" width="128" height="22" fill="${ink(c)}"/><text x="${x + 64}" y="465" text-anchor="middle" font-family="${FONT}" font-size="15" fill="${C.navy}">${t}</text><path d="M${x + 12} 480H${x + 116}M${x + 12} 490H${x + 100}M${x + 12} 500H${x + 108}" stroke="${C.warmGrey}" stroke-width="4"/><rect x="${x + 1}" y="449" width="126" height="62" fill="none" stroke="${C.navy}" stroke-width="2"/>`; });
  return drawing(s + '</svg>', 512, 512);
}

// ---- small tools
const ROT = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 };
/** Places parts built in a local frame (facing +z at the origin). */
export function place(parts, x, y, z, facing = '+z') { for (const p of parts.flat(3)) transform(p, { rotY: ROT[facing] ?? facing, move: [x, y, z] }); return parts; }
export function crop(part, [sx, sy, sw, sh], W, H) { part.uvs = part.uvs.map((v, i) => (i % 2 ? (sy + v * sh) / H : (sx + v * sw) / W)); return part; }
export const cellCrop = (cell) => [CELL[cell][0] * 128 + 2, CELL[cell][1] * 128 + 2, 124, 124];
export const signCrop = (i) => [0, i * 80, 512, 80];
export const plateCrop = (i) => [i * 128, 320, 128, 64];
export const smallCrop = (i) => [i * 128, 384, 128, 64];
export const noteCrop = (i) => [i * 128, 448, 128, 64];
export function sticker(mat, x, y, z, w, h, facing, rect, W = 512, H = 512) { return crop(decal(mat, x, y, z, w, h, facing), rect, W, H); }
export const glassPane = (x, y, z, w, h, facing, cell) => crop(decal(GLASS, x, y, z, w, h, facing), cellCrop(cell), 256, 256);

/** A straight bar between two points. */
export function bar(material, a, b, width = 0.035) {
  const d = b.map((n, i) => n - a[i]), length = Math.hypot(...d);
  const part = box(material, 0, 0, 0, width, length, width);
  transform(part, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI });
  transform(part, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI, move: a.map((n, i) => (n + b[i]) / 2) });
  return part;
}
/** A cylinder along z. */
export function cylZ(material, cx, cy, cz, radius, length, opts = {}) {
  return transform(cylinder(material, 0, 0, 0, radius, length, { ...opts, axis: 'y' }), { rotX: 90, move: [cx, cy, cz] });
}
/** A ring (torus-like) of `n` box segments around the z axis at (cx, cy, cz). */
export function ring(material, cx, cy, cz, R, thick, depth, n = 16) {
  const p = [], seg = 2 * R * Math.sin(Math.PI / n) + 0.01;
  for (let i = 0; i < n; i++) { const a = (i / n) * 360; p.push(transform(box(material, 0, R, 0, seg, thick, depth), { rotZ: a, move: [cx, cy, cz] })); }
  return p;
}

/** A framed window on a wall face at (x, y, z) facing out. opts: cell, frame, trim, mull, hood (material), flowers, out (sill depth) */
export function win(x, y, z, w, h, facing = '+z', { cell = 'lab', frame = NAVY, trim = IVORY, mull = 1, hood = null, flowers = false, grille = false, sill = 0.14, dots = false } = {}) {
  const p = [];
  p.push(box(trim, 0, 0, 0.025, w + 0.16, h + 0.14, 0.05), box(frame, 0, 0, 0.04, w + 0.04, h + 0.04, 0.03));
  p.push(glassPane(0, 0, 0.057, w, h, '+z', cell));
  for (let i = 1; i <= mull; i++) p.push(box(trim, -w / 2 + (i * w) / (mull + 1), 0, 0.06, 0.035, h, 0.025));
  p.push(box(CONC, 0, -h / 2 - 0.05, sill / 2, w + 0.22, 0.06, sill));
  if (hood !== null) { const a = box(hood, 0, 0, 0, w + 0.26, 0.04, 0.34); transform(a, { rotX: 16, move: [0, h / 2 + 0.16, 0.17] }); p.push(a); p.push(box(hood, 0, h / 2 + 0.05, 0.33, w + 0.26, 0.1, 0.02)); }
  if (flowers) {
    p.push(box(WOOD, 0, -h / 2 - 0.17, 0.13, w * 0.9, 0.16, 0.18));
    for (let k = 0; k < 3; k++) { const fx = -w * 0.3 + (k * w * 0.6) / 2; p.push(box(LEAF, fx, -h / 2 - 0.05, 0.13, 0.2, 0.11, 0.13), box([BLUSH, BUTTER, PEACH][k], fx + 0.02, -h / 2 + 0.02, 0.15, 0.08, 0.05, 0.07)); }
  }
  if (grille) { for (let k = 0; k < Math.round(w / 0.15); k++) p.push(box(STEEL, -w / 2 + 0.075 + k * 0.15, -h * 0.22, 0.1, 0.02, h * 0.56, 0.02)); p.push(box(STEEL, 0, h * 0.06, 0.1, w, 0.025, 0.025)); }
  return place(p, x, y, z, facing);
}
/** The inside face of a wall window (frame, glass, sill) facing into the room. */
export function innerWin(x, y, z, w, h, facing, cell = 'lab') {
  return place([box(WHITE, 0, 0, 0.012, w + 0.12, h + 0.12, 0.024), glassPane(0, 0, 0.026, w, h, '+z', cell), box(IVORY, 0, -h / 2 - 0.05, 0.05, w + 0.2, 0.04, 0.1), box(WHITE, 0, 0, 0.032, 0.03, h, 0.012)], x, y, z, facing);
}

/** The door bay at the open front: a short framed pier with the door, a lit canopy, a number plate, steps to the
 * street (from the floor top `fy` at z to the ground at zOut). */
export function doorBay(x, z, zOut, { w = 0.9, h = 1.95, fy = 0.12, pier = 1.35, top = 2.55, canopy = TEAL, plateIdx = 0, wallMat = WALL } = {}) {
  const p = [], t = 0.18;
  // the pier wall with the door opening (posts + lintel), ivory frame
  const side = (pier - w) / 2 - 0.04;
  for (const s of [-1, 1]) p.push(box(wallMat, s * (w / 2 + 0.04 + side / 2), (fy + top) / 2, 0, side, top - fy, t, { uv: 1.5 }));
  p.push(box(wallMat, 0, (fy + h + 0.06 + top) / 2, 0, w + 0.1, top - fy - h - 0.06, t, { uv: 1.5 }));
  p.push(box(IVORY, 0, top + 0.03, 0, pier + 0.06, 0.06, t + 0.06));
  p.push(box(IVORY, 0, fy + h + 0.04, t / 2 + 0.01, w + 0.14, 0.08, 0.04));
  for (const s of [-1, 1]) p.push(box(IVORY, s * (w / 2 + 0.035), fy + h / 2, t / 2 + 0.01, 0.07, h, 0.04));
  // the door leaf: panel, glass, push bar
  p.push(box(DOOR, 0, fy + h / 2, 0, w - 0.02, h - 0.02, 0.06));
  p.push(glassPane(0, fy + h * 0.64, 0.032, w * 0.56, h * 0.4, '+z', 'lab'));
  p.push(box(STEEL, 0, fy + h * 0.43, 0.06, w * 0.7, 0.035, 0.035));
  for (const s of [-1, 1]) p.push(box(STEEL, s * w * 0.32, fy + h * 0.43, 0.045, 0.025, 0.025, 0.04));
  p.push(box(IVORY, 0, fy + h * 0.18, 0.032, w * 0.7, 0.025, 0.006));
  // canopy with a warm light, wall lamp, plate
  const cd = Math.min(0.7, zOut - z - 0.05);
  p.push(box(canopy, 0, fy + h + 0.3, cd / 2, w + 0.6, 0.08, cd + 0.1), box(IVORY, 0, fy + h + 0.35, cd / 2, w + 0.64, 0.03, cd + 0.12));
  for (const s of [-1, 1]) p.push(bar(STEEL, [s * (w / 2 + 0.2), fy + h + 0.26, cd - 0.05], [s * (w / 2 + 0.2), fy + h - 0.12, t / 2], 0.03));
  p.push(box(BUTTER, 0, fy + h + 0.245, cd * 0.45, 0.24, 0.03, 0.12));
  p.push(box(DARK, -(w / 2 + side / 2 + 0.04), fy + h * 0.75, t / 2 + 0.04, 0.09, 0.14, 0.07), box(BUTTER, -(w / 2 + side / 2 + 0.04), fy + h * 0.75 - 0.02, t / 2 + 0.08, 0.06, 0.07, 0.01));
  p.push(box(NAVY, w / 2 + side / 2 + 0.04, fy + h * 0.72, t / 2 + 0.012, 0.26, 0.15, 0.024), sticker(SIGN, w / 2 + side / 2 + 0.04, fy + h * 0.72, t / 2 + 0.026, 0.24, 0.13, '+z', plateCrop(plateIdx)));
  // steps from the floor to the street
  const run = zOut - z - t / 2;
  p.push(box(CONC, 0, fy * 0.75 / 2 + 0.0, t / 2 + run * 0.35, w + 0.5, fy * 0.75, run * 0.7));
  p.push(box(CONC, 0, fy * 0.35 / 2, t / 2 + run / 2, w + 0.6, fy * 0.35, run));
  // a doormat
  p.push(box(NAVY, 0, fy * 0.75 + 0.006, t / 2 + run * 0.3, w * 0.7, 0.012, run * 0.4));
  return place(p, x, 0, z);
}

/** The open shell. o: {X0, X1, Z0, Z1, H, t, roofZ, over (roof overhang on x), clere: {w, d, h, cap} | null, sign} */
export function shell(o) {
  const { X0, X1, Z0, Z1, H } = o, t = o.t ?? 0.2, cx = (X0 + X1) / 2, W = X1 - X0, zi = Z0 + t, fy = 0.12;
  const xl = X0 + t, xr = X1 - t;
  // floor slab and the tiled finish
  box(CONC, cx, fy / 2, (Z0 + Z1) / 2, W, fy, Z1 - Z0, { uv: 1 });
  box(FLOOR, cx, fy + 0.006, (zi + Z1 - 0.04) / 2, W - 2 * t, 0.012, Z1 - 0.04 - zi, { uv: 0.8 });
  box(IVORY, cx, fy - 0.01, Z1 + 0.012, W + 0.01, 0.05, 0.03);
  // back wall and the side walls (full depth, full height: their cut front edges show)
  const wy = fy + (H - fy) / 2, wh = H - fy;
  box(WALL, cx, wy, Z0 + t / 2, W, wh, t, { res: 1.6, uv: 1.5 });
  box(WALL, X0 + t / 2, wy, (zi + Z1) / 2, t, wh, Z1 - zi, { res: 1.6, uv: 1.5 });
  box(WALL, X1 - t / 2, wy, (zi + Z1) / 2, t, wh, Z1 - zi, { res: 1.6, uv: 1.5 });
  // base band (outside), and the corner pilasters at the front edges
  const bh = 0.55;
  box(WALL2, cx, bh / 2, Z0 - 0.015, W + 0.06, bh, 0.03, { uv: 1.5 });
  box(WALL2, X0 - 0.015, bh / 2, (Z0 + Z1) / 2, 0.03, bh, Z1 - Z0 + 0.03, { uv: 1.5 });
  box(WALL2, X1 + 0.015, bh / 2, (Z0 + Z1) / 2, 0.03, bh, Z1 - Z0 + 0.03, { uv: 1.5 });
  for (const ex of [X0 + t / 2, X1 - t / 2]) box(TRIM, ex, wy, Z1 - 0.03, t + 0.06, wh, 0.07);
  // inner walls (lighter), skirting, a dado line
  const ih = H - fy - 0.02, iy = fy + ih / 2;
  box(INNER, cx, iy, zi + 0.006, W - 2 * t, ih, 0.012, { res: 1.6, uv: 1.5 });
  box(INNER, xl + 0.006, iy, (zi + Z1 - 0.07) / 2, 0.012, ih, Z1 - 0.07 - zi, { res: 1.6, uv: 1.5 });
  box(INNER, xr - 0.006, iy, (zi + Z1 - 0.07) / 2, 0.012, ih, Z1 - 0.07 - zi, { res: 1.6, uv: 1.5 });
  box(TRIM, cx, fy + 0.06, zi + 0.016, W - 2 * t, 0.1, 0.02);
  box(TRIM, xl + 0.016, fy + 0.06, (zi + Z1) / 2, 0.02, 0.1, Z1 - zi - 0.08);
  box(TRIM, xr - 0.016, fy + 0.06, (zi + Z1) / 2, 0.02, 0.1, Z1 - zi - 0.08);
  if (o.dado) {
    box(o.dado, cx, fy + 0.5, zi + 0.014, W - 2 * t, 0.8, 0.006);
    box(o.dado, xl + 0.014, fy + 0.5, (zi + Z1) / 2, 0.006, 0.8, Z1 - zi - 0.08);
    box(o.dado, xr - 0.014, fy + 0.5, (zi + Z1) / 2, 0.006, 0.8, Z1 - zi - 0.08);
  }
  // wall-top coping where no roof covers it (the sides, ahead of the roof strip)
  const rz = o.roofZ;
  for (const ex of [X0 + t / 2, X1 - t / 2]) box(IVORY, ex, H + 0.025, (rz + Z1) / 2, t + 0.06, 0.05, Z1 - rz + 0.03);
  // the flat roof over the back strip: slab, parapet edge, fascia beam at its front edge (the signboard's place)
  const over = o.over ?? 0.09, rx0 = X0 - over, rx1 = X1 + over, rd = rz - Z0, rcz = (Z0 + rz) / 2;
  box(ROOF, (rx0 + rx1) / 2, H + 0.075, rcz, rx1 - rx0, 0.15, rd, { uv: 1.5, res: 1.6 });
  box(IVORY, (rx0 + rx1) / 2, H + 0.155, rz - 0.03, rx1 - rx0, 0.04, 0.06);
  box(IVORY, (rx0 + rx1) / 2, H + 0.155, Z0 + 0.03, rx1 - rx0, 0.04, 0.06);
  for (const ex of [rx0 + 0.03, rx1 - 0.03]) box(IVORY, ex, H + 0.155, rcz, 0.06, 0.04, rd);
  box(INNER, cx, H - 0.004, (zi + rz) / 2, W - 2 * t, 0.008, rz - zi); // ceiling
  const fb = o.fascia ?? 0.42;
  box(ROOF, cx, H - fb / 2, rz - 0.1, W - 2 * t, fb, 0.2, { uv: 1.5 });
  // clerestory: a glazed band on the roof under a light cap
  if (o.clere) {
    const { w, d, h, cap = 0.12, x = cx, z = rcz } = o.clere, y0 = H + 0.15;
    box(IVORY, x, y0 + 0.04, z, w + 0.06, 0.08, d + 0.06);
    box(BAND, x, y0 + h / 2, z, w, h, d);
    const n = Math.max(3, Math.round(w / 0.65));
    for (let i = 0; i <= n; i++) { const gx = x - w / 2 + (w * i) / n; box(WHITE, gx, y0 + h / 2, z, 0.04, h, d + 0.03); }
    box(WHITE, x, y0 + h * 0.55, z, w + 0.02, 0.03, d + 0.03);
    for (const s of [-1, 1]) box(WHITE, x + s * w / 2, y0 + h * 0.55, z, 0.03, 0.03, d);
    box(IVORY, x, y0 + h + cap / 2, z, w + 0.3, cap, d + 0.22);
  }
  return { X0, X1, Z0, Z1, H, t, zi, xl, xr, cx, W, fy, rz, rx0, rx1, top: H + 0.15 };
}

/** The signboard on the roof's fascia, facing +z (row i of the sign atlas). */
export function signboard(i, x, y, z, w, h, facing = '+z', backing = IVORY) {
  return place([box(backing, 0, 0, 0.03, w + 0.1, h + 0.1, 0.06), sticker(SIGN, 0, 0, 0.062, w, h, '+z', signCrop(i))], x, y, z, facing);
}
/** A plate on a wall, rect from the sign atlas. */
export function plate(rect, x, y, z, w, h, facing = '+z', backing = NAVY) {
  return place([box(backing, 0, 0, 0.012, w + 0.03, h + 0.03, 0.024), sticker(SIGN, 0, 0, 0.026, w, h, '+z', rect)], x, y, z, facing);
}
/** A pinned notice on an inner wall. */
export function notice(x, y, z, facing, i = 0, w = 0.5) {
  return place([box(WOOD, 0, 0, 0.01, w + 0.06, w * 0.5 + 0.06, 0.02), sticker(SIGN, 0, 0, 0.022, w, w * 0.5, '+z', i < 4 ? noteCrop(i) : smallCrop(i - 4))], x, y, z, facing);
}
/** A ceiling tube light along x under a ceiling at y. */
export function tube(x, y, z, len = 1.1) {
  return [box(WHITE, x, y - 0.03, z, len, 0.05, 0.16), box(BUTTER, x, y - 0.062, z, len - 0.08, 0.02, 0.09)];
}

/** An AC outdoor unit on a wall bracket (or the ground when y = 0). */
export function acUnit(x, y, z, facing = '+z', ground = y <= 0.05) {
  const p = [box(WHITE, 0, 0.29, 0.16, 0.78, 0.54, 0.28), box(DARK, -0.12, 0.29, 0.302, 0.4, 0.4, 0.01), box(STEEL, 0.25, 0.29, 0.303, 0.16, 0.36, 0.01)];
  for (let k = 0; k < 3; k++) p.push(box(STEEL, -0.12, 0.17 + k * 0.12, 0.31, 0.4, 0.014, 0.014));
  if (!ground) for (const s of [-1, 1]) { p.push(box(STEEL, s * 0.3, -0.01, 0.18, 0.04, 0.04, 0.36)); p.push(bar(STEEL, [s * 0.3, -0.01, 0.34], [s * 0.3, -0.28, 0.01], 0.035)); }
  else p.push(box(CONC, 0, 0.02, 0.16, 0.9, 0.04, 0.34));
  p.push(bar(IVORY, [0.35, 0.44, 0.05], [0.35, ground ? 0.5 : 0.9, 0.03], 0.05));
  return place(p, x, y, z, facing);
}
/** A drainpipe down a wall from y1, with a shoe and a gutter head. */
export function pipe(x, z, y1, facing = '+z', mat = TRIM) {
  const p = [cylinder(mat, 0, y1 / 2, 0.06, 0.045, y1, { seg: 6, res: 20, caps: false }), box(mat, 0, 0.06, 0.11, 0.1, 0.08, 0.14), box(mat, 0, y1 - 0.03, 0.06, 0.16, 0.07, 0.12)];
  for (const k of [0.3, 0.7]) p.push(box(STEEL, 0, y1 * k, 0.03, 0.12, 0.03, 0.06));
  return place(p, x, 0, z, facing);
}
/** A rooftop water tank on a stand. */
export function waterTank(x, y, z, r = 0.3, h = 0.4, mat = SKY) {
  const p = [];
  for (const sx of [-1, 1]) p.push(box(STEEL, x + sx * r * 0.6, y + 0.04, z, 0.07, 0.08, r * 2));
  p.push(cylinder(mat, x, y + 0.08 + h / 2, z, r, h, { seg: 12, res: 0.4, bevel: 0.03 }));
  p.push(cylinder(WHITE, x, y + 0.08 + h * 0.5, z, r + 0.01, 0.03, { seg: 12, res: 10, caps: false }));
  p.push(cylinder(mat, x, y + 0.1 + h, z, r * 0.35, 0.04, { seg: 8, res: 10 }));
  return p;
}
/** A mushroom roof vent. */
export function vent(x, y, z, h = 0.3, mat = STEEL) {
  return [cylinder(mat, x, y + h / 2, z, 0.07, h, { seg: 8, res: 10 }), cylinder(mat, x, y + h + 0.03, z, 0.14, 0.06, { seg: 8, res: 10 })];
}
/** A potted plant. kind: 'bush' | 'flower' */
export function pot(x, z, { y = 0, r = 0.16, kind = 'bush', flower = BLUSH, potMat = CLAY } = {}) {
  const h = r * 1.4, p = [cylinder(potMat, x, y + h / 2, z, r, h, { seg: 8, res: 10, caps: false }), box(DARK, x, y + h + 0.005, z, r * 1.3, 0.01, r * 1.3)];
  p.push(box(LEAF, x, y + h + r * 0.6, z, r * 1.9, r * 1.2, r * 1.9), transform(box(SAGE, 0, 0, 0, r * 1.5, r * 1.1, r * 1.5), { rotY: 45, move: [x, y + h + r * 0.95, z] }));
  if (kind === 'flower') for (let k = 0; k < 3; k++) p.push(box(flower, x + (k - 1) * r * 0.55, y + h + r * 1.5, z + (k % 2 ? r * 0.4 : -r * 0.3), r * 0.4, r * 0.3, r * 0.4));
  return p;
}
/** Two wheelie bins (recycling) facing `facing`. */
export function bins(x, z, facing = '+z') {
  const p = [];
  [SAGE, SKY].forEach((m, i) => {
    const bx = (i - 0.5) * 0.5;
    p.push(box(m, bx, 0.38, 0, 0.44, 0.72, 0.46), box(m === SAGE ? LEAF : NAVY, bx, 0.76, -0.02, 0.48, 0.06, 0.52));
    p.push(sticker(SIGN, bx, 0.5, 0.232, 0.34, 0.17, '+z', smallCrop(3)));
  });
  return place(p, x, 0, z, facing);
}
/** A wooden slatted bench. */
export function bench(x, z, facing = '+z', len = 1.2) {
  const p = [];
  for (const s of [-1, 1]) { p.push(box(NAVY, s * (len / 2 - 0.1), 0.2, 0, 0.05, 0.4, 0.38)); p.push(box(NAVY, s * (len / 2 - 0.1), 0.58, -0.17, 0.05, 0.36, 0.04)); }
  for (const k of [-0.11, 0, 0.11]) p.push(box(WOOD, 0, 0.42, k, len, 0.045, 0.1));
  for (const k of [0.56, 0.7]) p.push(box(WOOD, 0, k, -0.19, len, 0.09, 0.035));
  return place(p, x, 0, z, facing);
}
/** A bicycle along x leaning on a simple hoop stand. */
export function bike(x, z, facing = '+z', color = BLUSH) {
  const p = [];
  p.push(box(STEEL, -0.2, 0.36, -0.18, 0.04, 0.72, 0.04), box(STEEL, 0.2, 0.36, -0.18, 0.04, 0.72, 0.04), box(STEEL, 0, 0.72, -0.18, 0.44, 0.04, 0.04));
  for (const s of [-1, 1]) p.push(transform(cylinder(DARK, 0, 0, 0, 0.3, 0.04, { seg: 12, res: 10 }), { rotX: 90, move: [s * 0.48, 0.3, 0] }));
  p.push(bar(color, [-0.48, 0.3, 0], [-0.05, 0.3, 0], 0.045), bar(color, [-0.05, 0.3, 0], [0.32, 0.62, 0], 0.045), bar(color, [-0.48, 0.3, 0], [-0.16, 0.62, 0], 0.045));
  p.push(bar(color, [-0.16, 0.62, 0], [0.32, 0.62, 0], 0.045), bar(color, [-0.05, 0.3, 0], [-0.16, 0.66, 0], 0.045), bar(color, [0.32, 0.62, 0], [0.48, 0.3, 0], 0.045));
  p.push(box(DARK, -0.17, 0.7, 0, 0.2, 0.05, 0.09), box(DARK, 0.34, 0.8, 0, 0.04, 0.04, 0.4), box(WOOD, 0.4, 0.62, 0, 0.18, 0.12, 0.22));
  return place(p, x, 0, z, facing);
}
/** A chair (lab stool) at (x, z), back towards -z turned by rotY. */
export function chair(x, z, rotY = 0, seat = NAVY, y = 0.12) {
  const p = [box(DARK, 0, 0.03, 0, 0.42, 0.04, 0.06), box(DARK, 0, 0.03, 0, 0.06, 0.04, 0.42), box(STEEL, 0, 0.24, 0, 0.05, 0.4, 0.05),
    box(seat, 0, 0.47, 0, 0.42, 0.07, 0.42), box(seat, 0, 0.76, -0.19, 0.4, 0.4, 0.06)];
  for (const q of p) transform(q, { rotY, move: [x, y, z] });
  return p;
}
/** A desk with a monitor, keyboard and a mug; its back to -z (rotate with facing). */
export function desk(x, z, len = 1.2, facing = '+z', y = 0.12, screen = 'screen') {
  const p = [box(WOOD, 0, 0.74, 0, len, 0.04, 0.62), box(WHITE, -len / 2 + 0.04, 0.37, 0, 0.04, 0.72, 0.58), box(WHITE, len / 2 - 0.22, 0.37, 0, 0.4, 0.72, 0.58),
    box(STEEL, len / 2 - 0.22, 0.55, 0.292, 0.32, 0.02, 0.01), box(STEEL, len / 2 - 0.22, 0.3, 0.292, 0.32, 0.02, 0.01)];
  p.push(box(NAVY, -0.1, 1.04, -0.17, 0.58, 0.38, 0.04), glassPane(-0.1, 1.04, -0.148, 0.52, 0.32, '+z', screen), box(STEEL, -0.1, 0.83, -0.2, 0.05, 0.14, 0.05), box(STEEL, -0.1, 0.765, -0.18, 0.24, 0.01, 0.14));
  p.push(box(WHITE, -0.1, 0.768, 0.1, 0.42, 0.016, 0.13), box(BLUSH, len / 2 - 0.14, 0.8, 0.08, 0.08, 0.1, 0.08));
  return place(p, x, y, z, facing);
}
/** A pinned stack of cardboard boxes on the floor. */
export function boxes(x, z, rotY = 0, y = 0.12) {
  const p = [box(SAND, 0, 0.15, 0, 0.48, 0.3, 0.4), box(SAND, 0.03, 0.42, 0.02, 0.4, 0.24, 0.34), box(WHITE, 0, 0.2, 0.202, 0.18, 0.08, 0.005), box(TEAL, 0.03, 0.42, 0.19, 0.4, 0.04, 0.005)];
  for (const q of p) transform(q, { rotY, move: [x, y, z] });
  return p;
}
/** A floor plant with big leaves. */
export function bigPlant(x, z, s = 1, y = 0.12) {
  const p = [cylinder(WHITE, x, y + 0.16 * s, z, 0.15 * s, 0.32 * s, { seg: 8, res: 10, caps: false }), box(DARK, x, y + 0.32 * s, z, 0.24 * s, 0.02, 0.24 * s), bar(WOOD, [x, y + 0.3 * s, z], [x, y + 0.9 * s, z], 0.035)];
  for (let k = 0; k < 5; k++) p.push(transform(box(k % 2 ? LEAF : SAGE, 0, 0, 0, 0.36 * s, 0.03, 0.15 * s), { rotZ: k % 2 ? 28 : -28, rotY: k * 72, move: [x + Math.cos(k * 1.26) * 0.12 * s, y + (0.52 + k * 0.1) * s, z + Math.sin(k * 1.26) * 0.12 * s] }));
  return p;
}
/** A shrub clump on the ground. */
export function shrub(x, z, s = 0.4, y = 0) {
  return [box(LEAF, x, y + s * 0.4, z, s * 1.2, s * 0.8, s), transform(box(SAGE, 0, 0, 0, s * 0.9, s * 0.7, s * 0.8), { rotY: 35, move: [x + s * 0.2, y + s * 0.75, z] })];
}
/** A sample / storage shelf unit along local x, backed to -z. fill per shelf: 'box' | 'jar' | 'binder' | 'tube' */
export function shelf(x, z, w, h, facing = '+z', { rows = 4, d = 0.4, frame = STEEL, fill = ['box', 'jar', 'binder'], y = 0.12, ends = null } = {}) {
  const p = [];
  for (const s of [-1, 1]) p.push(box(ends ?? frame, s * (w / 2 - 0.02), h / 2, 0, ends ? 0.06 : 0.04, h, d));
  for (let r = 0; r < rows; r++) {
    const sy = 0.1 + (r * (h - 0.14)) / (rows - 1);
    p.push(box(IVORY, 0, sy, 0, w - 0.04, 0.03, d));
    if (r === rows - 1) break;
    const kind = fill[r % fill.length], n = Math.max(2, Math.floor((w - 0.1) / 0.26));
    for (let i = 0; i < n; i++) {
      const ix = -w / 2 + 0.1 + ((w - 0.2) * (i + 0.5)) / n;
      if (kind === 'box') p.push(box(i % 3 === 1 ? SKY : SAND, ix, sy + 0.11, 0, 0.22, 0.19, d - 0.08), box(WHITE, ix, sy + 0.13, (d - 0.08) / 2 + 0.003, 0.1, 0.05, 0.006));
      else if (kind === 'jar') p.push(box(WHITE, ix, sy + 0.1, 0, 0.12, 0.17, 0.12), box([CLAY, LEAF, SAND][i % 3], ix, sy + 0.07, 0, 0.11, 0.1, 0.11));
      else if (kind === 'binder') p.push(box([TEAL, BLUSH, BUTTER, NAVY, MINT][i % 5], ix, sy + 0.14, 0, 0.2, 0.25, d - 0.12));
      else if (kind === 'tube') p.push(box([MINT, BLUSH, BUTTER, SKY, LILAC][i % 5], ix, sy + 0.08, 0, 0.22, 0.12, d - 0.1), box(WHITE, ix, sy + 0.15, 0, 0.2, 0.03, d - 0.12));
    }
  }
  return place(p, x, y, z, facing);
}
/** A lab bench along local x, back to -z: cabinet doors, worktop and items ('flasks' | 'tank' | 'scope' | 'sink' | 'cups'). */
export function labBench(x, z, len, facing = '+z', items = [], { top = WHITE, body = IVORY, doors = ACCENT, h = 0.88, y = 0.12 } = {}) {
  const p = [box(body, 0, h / 2 - 0.02, 0, len, h - 0.04, 0.58), box(top, 0, h - 0.02, 0.02, len + 0.04, 0.05, 0.64), box(DARK, 0, 0.05, 0.03, len - 0.04, 0.1, 0.54)];
  const n = Math.max(1, Math.round(len / 0.55));
  for (let i = 0; i < n; i++) { const dx = -len / 2 + (len * (i + 0.5)) / n; p.push(box(doors, dx, h / 2 + 0.02, 0.292, len / n - 0.06, h - 0.3, 0.02), box(STEEL, dx + 0.1 - len / n / 2 + 0.06, h * 0.62, 0.31, 0.03, 0.12, 0.025)); }
  const ty = h + 0.005, at = (i) => -len / 2 + (len * (i + 0.5)) / items.length;
  items.forEach((it, i) => {
    const ix = at(i);
    if (it === 'flasks') { [[-0.16, MINT, 0.2], [0, BLUSH, 0.26], [0.16, BUTTER, 0.18]].forEach(([dx, m, hh]) => p.push(cylinder(m, ix + dx, ty + hh / 2, 0.02, 0.06, hh, { seg: 6, res: 10, caps: false }), box(WHITE, ix + dx, ty + hh + 0.03, 0.02, 0.035, 0.06, 0.035))); }
    else if (it === 'tank') { p.push(box(SKY, ix, ty + 0.16, -0.02, 0.5, 0.3, 0.3), box(TEAL, ix, ty + 0.05, -0.02, 0.48, 0.08, 0.28), box(PEACH, ix - 0.08, ty + 0.18, 0.135, 0.07, 0.035, 0.005)); }
    else if (it === 'scope') { p.push(box(WHITE, ix, ty + 0.03, 0, 0.24, 0.06, 0.28), box(WHITE, ix, ty + 0.2, -0.09, 0.07, 0.34, 0.08), transform(box(NAVY, 0, 0, 0, 0.07, 0.26, 0.07), { rotX: 30, move: [ix, ty + 0.36, 0.0] }), box(STEEL, ix, ty + 0.13, 0.03, 0.18, 0.02, 0.14)); }
    else if (it === 'sink') { p.push(box(STEEL, ix, ty + 0.0, 0.02, 0.5, 0.02, 0.4), box(DARK, ix, ty + 0.012, 0.02, 0.4, 0.01, 0.3), box(STEEL, ix, ty + 0.15, -0.2, 0.04, 0.3, 0.04), box(STEEL, ix, ty + 0.29, -0.11, 0.04, 0.04, 0.2)); }
    else if (it === 'cups') { for (let k = 0; k < 3; k++) p.push(cylinder([MINT, SKY, MINT][k], ix - 0.17 + k * 0.17, ty + 0.09, 0, 0.065, 0.18, { seg: 8, res: 10 }), box(WHITE, ix - 0.17 + k * 0.17, ty + 0.19, 0, 0.1, 0.02, 0.1)); }
  });
  return place(p, x, y, z, facing);
}

/** A small striped awning over a window: `n` slanted stripes in two colours, `depth` out from the wall. */
export function awning(x, y, z, w, depth, facing = '+z', colors = [ACCENT, WHITE], n = 3) {
  const p = [], sw = w / n, slope = 24, len = depth / Math.cos((slope * Math.PI) / 180);
  for (let i = 0; i < n; i++) p.push(transform(box(colors[i % 2], -w / 2 + sw * (i + 0.5), 0, len / 2, sw, 0.035, len), { rotX: slope }));
  p.push(box(colors[0], 0, -Math.sin((slope * Math.PI) / 180) * len - 0.05, depth - 0.012, w, 0.1, 0.02));
  return place(p, x, y, z, facing);
}
