import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => v * k / 255), 1];
const ink = (c, k = 1) => `rgb(${c.map((v) => Math.round(v * k)).join(',')})`;
const FONT = 'WenQuanYi Zen Hei';

function crop(mat, x, y, z, w, h, facing, rect, size = 512) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = [u / size, (v + rh) / size, (u + rw) / size, (v + rh) / size,
    (u + rw) / size, v / size, u / size, v / size];
  return p;
}

function hipRoof(mat, cx, eaveY, cz, w, d, h) {
  const hx = w / 2, hz = d / 2, ridge = Math.min(0.34, w * 0.18);
  const A = [-hx, 0, -hz], B = [hx, 0, -hz], C = [hx, 0, hz], D = [-hx, 0, hz];
  const L = [-ridge, h, 0], R = [ridge, h, 0];
  const faces = [[D, C, R, L], [B, A, L, R], [C, B, R], [A, D, L]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const f of faces) {
    const e1 = f[1].map((v, i) => v - f[0][i]), e2 = f[2].map((v, i) => v - f[0][i]);
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const len = Math.hypot(...n); n = n.map((v) => v / len);
    const flip = n[1] < 0; if (flip) n = n.map((v) => -v);
    const start = positions.length / 3;
    for (const v of f) { positions.push(cx + v[0], eaveY + v[1], cz + v[2]); normals.push(...n); uvs.push(v[0] / 1.2, v[2] / 1.2); }
    const ix = f.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix.slice(i, i + 3).map((v) => start + v);
      indices.push(...(flip ? [t[0], t[2], t[1]] : t));
    }
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [cx - hx, eaveY, cz - hz], max: [cx + hx, eaveY + h, cz + hz] } });
}

function signSheet() {
  const teal = ink(P.teal, 0.78), sage = ink(P.sage), cream = ink(P.cream), clay = ink(P.clay), navy = ink(P.navy, 0.85);
  const t = (x, y, size, fill, value, weight = 'bold') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}">${value}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="128" rx="10" fill="${teal}"/><rect x="7" y="7" width="498" height="114" rx="7" fill="none" stroke="${cream}" stroke-width="4" opacity=".9"/>
    <path d="M27 86q4-35 31-55 28 20 32 55z" fill="${sage}"/><path d="M31 84q27-12 54 0M58 39v45" fill="none" stroke="${cream}" stroke-width="4"/>
    ${t(294, 67, 58, cream, '채소가게')}${t(299, 101, 20, ink(P.ivory), '신선한 동네 채소 · 매일 08:00—20:00', 'normal')}
    <g transform="translate(0 128)"><rect width="128" height="128" fill="${cream}"/><rect x="9" y="18" width="110" height="82" rx="12" fill="${sage}" stroke="${teal}" stroke-width="5"/>${t(64, 69, 31, ink(P.ivory), '영업중')}${t(64, 89, 14, ink(P.ivory), '08:00—20:00', 'normal')}</g>
    <g transform="translate(128 128)"><rect width="128" height="128" fill="${navy}"/><rect x="10" y="17" width="108" height="84" rx="7" fill="${cream}"/>${t(64, 74, 39, navy, '12-3')}</g>
    <g transform="translate(256 128)"><rect width="128" height="128" fill="${clay}"/><rect x="9" y="10" width="110" height="108" rx="8" fill="${cream}"/>${t(64, 43, 20, navy, '오늘의 채소')}${t(64, 72, 18, teal, '배추 · 당근')}${t(64, 101, 18, clay, '한 봉 2,000원', 'normal')}</g>
    <g transform="translate(384 128)"><rect width="128" height="128" fill="${sage}"/><rect x="10" y="12" width="108" height="104" fill="${cream}"/>${t(64, 52, 30, teal, 'B')}${t(64, 79, 16, navy, '확장 · 구조변형', 'normal')}${t(64, 104, 14, clay, '장바구니 환영', 'normal')}</g>
  </svg>`, 512, 256);
}

function produceSheet() {
  const sky = ink(P.sky, 0.83), ivory = ink(P.ivory), wood = ink(WOODS.oak.base), teal = ink(P.teal, 0.72);
  const cabbage = (x, y, c) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="13" fill="${c}"/><path d="M${x - 11} ${y + 2}q11-18 22 0M${x} ${y - 11}v23" fill="none" stroke="${teal}" stroke-width="2"/>`;
  const carrot = (x, y) => `<path d="M${x - 8} ${y - 15}l16 1-8 28z" fill="${ink(P.clay, 0.9)}"/><path d="M${x} ${y - 13}q-9-11-11-3m11 3q7-11 11-3" fill="none" stroke="${ink(P.sage)}" stroke-width="4"/>`;
  const apple = (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="${ink(P.blush, 0.95)}"/><path d="M${x} ${y - 11}q3-8 8-8" fill="none" stroke="${ink(P.sage)}" stroke-width="3"/>`;
  const window = (right = false) => `<rect width="256" height="256" fill="${sky}"/><rect x="8" y="160" width="240" height="84" fill="${wood}"/><rect x="8" y="154" width="240" height="8" fill="${ivory}"/>
    <path d="M12 40h232M20 46L4 150M77 25L26 232M232 21l-54 219" stroke="#fff" stroke-width="10" opacity=".22"/>
    ${right ? `${[38, 80, 122, 164, 206].map((x, i) => carrot(x, 132 - (i % 2) * 5)).join('')}${[56, 112, 168, 220].map((x, i) => apple(x, 190 - (i % 2) * 4)).join('')}` : `${[44, 91, 138, 185, 232].map((x, i) => cabbage(x, 132, [ink(P.sage), ink(P.mint), ink(P.sage, 0.88)][i % 3])).join('')}${[44, 91, 138, 185, 232].map((x, i) => apple(x, 190 - (i % 2) * 4)).join('')}`}
    <rect x="18" y="211" width="220" height="25" rx="4" fill="${ivory}"/>${`<text x="128" y="230" text-anchor="middle" font-family="${FONT}" font-size="18" fill="${teal}">${right ? '당근 · 사과 · 오늘 입고' : '배추 · 상추 · 싱싱한 채소'}</text>`}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${`<g>${window(false)}</g><g transform="translate(256 0)">${window(true)}</g>`}</svg>`, 512, 256);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => { M[name] = materials.push({ name, color: rgb(c, k) }) - 1; };
  const tex = async (name, promise) => { textures.push(await promise); M[name] = materials.push({ name, texture: textures.length - 1 }) - 1; };

  await tex('warm plaster', plasterTexture(P.cream, { size: 128, seed: 1401 }));
  await tex('slate roof', roofTexture(P.navy, { size: 128, rows: 7, seed: 1403 }));
  await tex('opaque glass', glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 1405 }));
  await tex('Korean sign atlas', signSheet());
  await tex('stocked produce windows', produceSheet());

  color('ivory trim', P.ivory); color('teal joinery', P.teal, 0.82); color('clay awning', P.clay, 0.92); color('awning stripe', P.ivory);
  color('roof edge', P.navy, 0.78); color('foundation', P.sand, 0.9); color('shadow', P.navy, 0.6); color('steel', P.steel, 0.92);
  color('dark grille', P.charcoal, 0.82); color('lamp', P.butter, 1.02); color('brass', P.brass, 0.95); color('wood', WOODS.oak.base, 1);
  color('leaf', P.sage, 0.9); color('leaf light', P.mint, 0.9); color('pot', P.clay, 0.9); color('bin', P.teal, 0.68); color('produce', P.sage, 0.9);
  color('carrot', P.clay, 0.9); color('basket', P.blush, 0.85); color('bench', WOODS.birch.base, 0.95);

  const WALL = M['warm plaster'], ROOF = M['slate roof'], GLASS = M['opaque glass'], SIGN = M['Korean sign atlas'], GOODS = M['stocked produce windows'];
  const IV = M['ivory trim'], TEAL = M['teal joinery'], AWN = M['clay awning'], AWN2 = M['awning stripe'], EDGE = M['roof edge'];
  const SHADOW = M.shadow, STEEL = M.steel, LAMP = M.lamp, BRASS = M.brass, WOOD = M.wood, LEAF = M.leaf, LEAF2 = M['leaf light'];
  const FRONT = row.d / 2, REAR = -row.d / 2, DOOR_X = row.entrance.x, DOOR_Z = row.entrance.z;
  const bodyW = 5.92, bodyD = 4.40, bodyFront = 2.19;
  const soft = (mat, x, y, z, w, h, d, r = 0.03) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10 });
  const post = (mat, x, y, z, w, h, d) => soft(mat, x, y, z, w, h, d, 0.018);

  // The original two-storey rectangular mass, broad flat eaves, and small rooftop hipped room.
  box(M.foundation, 0, 0.09, 0, bodyW + 0.12, 0.18, bodyD + 0.12, { uv: 1, res: 0.8 });
  box(WALL, 0, 2.12, 0, bodyW, 4.24, bodyD, { uv: 1.7, res: 0.85 });
  box(EDGE, 0, 4.30, 0, row.w, 0.12, row.d, { uv: 1.3 });
  box(IV, 0, 4.39, FRONT - 0.06, row.w - 0.08, 0.09, 0.08);
  box(IV, 0, 4.39, REAR + 0.06, row.w - 0.08, 0.09, 0.08);
  for (const s of [-1, 1]) box(IV, s * (row.w / 2 - 0.06), 4.39, 0, 0.08, 0.09, row.d - 0.12);

  // Stair hut and dark Korean-style roof silhouette retained above the flat roof.
  const hutX = -0.46, hutZ = -0.28, hutW = 2.55, hutD = 1.78;
  box(WALL, hutX, 4.665, hutZ, hutW, 0.65, hutD, { uv: 1.1 });
  box(EDGE, hutX, 5.005, hutZ, hutW + 0.12, 0.09, hutD + 0.12);
  hipRoof(ROOF, hutX, 5.04, hutZ, hutW + 0.24, hutD + 0.24, row.h - 5.04);
  box(EDGE, hutX, 5.035, hutZ + (hutD + 0.24) / 2, hutW + 0.22, 0.08, 0.07);
  box(EDGE, hutX, 5.035, hutZ - (hutD + 0.24) / 2, hutW + 0.22, 0.08, 0.07);
  crop(SIGN, hutX, 4.72, hutZ + hutD / 2 + 0.015, 1.30, 0.25, '+z', [384, 128, 128, 128]);

  // Roof utilities are planted on the deck, with a low tank and a capped vent.
  box(STEEL, 2.15, 4.40, -1.65, 0.74, 0.08, 0.66);
  for (const x of [1.88, 2.42]) box(STEEL, x, 4.58, -1.65, 0.06, 0.36, 0.06);
  cylinder(TEAL, 2.15, 4.78, -1.65, 0.30, 0.48, { seg: 12, res: 0.25, bevel: 0.02 });
  cylinder(IV, 2.15, 5.035, -1.65, 0.33, 0.045, { seg: 12, res: 0.1 });
  cylinder(STEEL, -2.28, 4.62, -1.48, 0.075, 0.32, { seg: 10, res: 0.1 });
  cylinder(EDGE, -2.28, 4.80, -1.48, 0.12, 0.035, { seg: 10, res: 0.08 });

  // Front upper windows, all with deep trim, mullions, projecting sills, and soft reflected glass.
  function frontWindow(x, y, ww, wh, mat = GLASS) {
    box(SHADOW, x, y, bodyFront + 0.005, ww + 0.14, wh + 0.14, 0.08);
    if (mat === GOODS) crop(GOODS, x, y, bodyFront + 0.065, ww, wh, '+z', x < 0 ? [0, 0, 256, 256] : [256, 0, 256, 256], 512);
    else decal(GLASS, x, y, bodyFront + 0.065, ww, wh, '+z');
    for (const sx of [-1, 1]) box(IV, x + sx * (ww / 2 + 0.045), y, bodyFront + 0.10, 0.075, wh + 0.16, 0.10);
    for (const sy of [-1, 1]) box(IV, x, y + sy * (wh / 2 + 0.045), bodyFront + 0.10, ww + 0.16, 0.075, 0.10);
    box(IV, x, y, bodyFront + 0.11, 0.04, wh, 0.055);
    box(IV, x, y + 0.05, bodyFront + 0.11, ww, 0.035, 0.055);
    box(M.foundation, x, y - wh / 2 - 0.13, bodyFront + 0.12, ww + 0.25, 0.09, 0.20);
  }
  frontWindow(-2.02, 3.50, 1.24, 0.88);
  frontWindow(0.02, 3.50, 1.24, 0.88);
  frontWindow(2.06, 3.50, 1.24, 0.88);

  // Storefront glazing and shallow display risers put actual vegetables behind the glass.
  frontWindow(-1.82, 1.30, 1.42, 1.26, GOODS);
  frontWindow(1.44, 1.30, 1.78, 1.26, GOODS);
  for (const [x, ww] of [[-1.82, 1.32], [1.44, 1.68]]) {
    for (const y of [0.94, 1.48]) box(WOOD, x, y, bodyFront + 0.15, ww, 0.05, 0.045);
  }
  for (const x of [-1.82, 1.44]) {
    box(WOOD, x, 0.61, bodyFront + 0.16, x < 0 ? 1.48 : 1.82, 0.07, 0.12);
    for (const dx of [-0.38, 0, 0.38]) box(M.produce, x + dx, 0.72, bodyFront + 0.18, 0.17, 0.18, 0.13);
    box(M.shadow, x, 2.03, bodyFront + 0.13, x < 0 ? 1.40 : 1.76, 0.08, 0.12);
  }

  // Main door: its exterior face lands exactly at the catalog entrance and looks toward +z.
  box(IV, DOOR_X, 1.18, DOOR_Z - 0.035, 1.06, 2.18, 0.10);
  box(TEAL, DOOR_X, 1.16, DOOR_Z - 0.045, 0.84, 2.06, 0.055);
  decal(GLASS, DOOR_X, 1.54, DOOR_Z + 0.006, 0.66, 1.20, '+z');
  box(IV, DOOR_X - 0.45, 1.19, DOOR_Z + 0.032, 0.08, 2.20, 0.10);
  box(IV, DOOR_X + 0.45, 1.19, DOOR_Z + 0.032, 0.08, 2.20, 0.10);
  box(IV, DOOR_X, 2.29, DOOR_Z + 0.032, 1.00, 0.09, 0.10);
  box(TEAL, DOOR_X, 0.31, DOOR_Z + 0.022, 0.77, 0.22, 0.025);
  cylinder(BRASS, DOOR_X + 0.27, 1.03, DOOR_Z + 0.075, 0.014, 0.38, { axis: 'x', seg: 8, res: 0.04 });
  box(BRASS, DOOR_X, 1.03, DOOR_Z + 0.065, 0.04, 0.035, 0.045);
  box(BRASS, DOOR_X + 0.54, 1.03, DOOR_Z + 0.065, 0.04, 0.035, 0.045);
  crop(SIGN, DOOR_X - 0.22, 1.72, DOOR_Z + 0.073, 0.34, 0.18, '+z', [0, 128, 128, 128]);
  crop(SIGN, DOOR_X - 0.58, 1.73, DOOR_Z + 0.073, 0.20, 0.16, '+z', [128, 128, 128, 128]);
  soft(M.foundation, DOOR_X, 0.055, 2.38, 1.12, 0.11, 0.32, 0.02);
  soft(IV, DOOR_X, 0.13, 2.47, 1.02, 0.07, 0.26, 0.018);
  box(STEEL, DOOR_X + 0.63, 1.91, DOOR_Z + 0.062, 0.05, 0.22, 0.08);
  soft(LAMP, DOOR_X + 0.63, 1.78, DOOR_Z + 0.10, 0.10, 0.13, 0.045, 0.018);

  // The original red wraparound canopy, striped at the valance and carried by real posts.
  box(AWN, 0, 2.44, 2.39, row.w, 0.12, 0.42);
  for (let i = 0; i < 12; i++) {
    const x = -row.w / 2 + (i + 0.5) * row.w / 12;
    box(i % 2 ? AWN2 : AWN, x, 2.505, 2.39, row.w / 12 - 0.012, 0.018, 0.39);
    box(i % 2 ? AWN2 : AWN, x, 2.365, 2.584, row.w / 12 - 0.012, 0.15, 0.035);
  }
  for (const s of [-1, 1]) {
    box(AWN, s * 3.00, 2.44, 0, 0.3974, 0.12, bodyD - 0.04);
    for (let i = 0; i < 9; i++) box(i % 2 ? AWN2 : AWN, s * 3.00, 2.505, -1.96 + i * 0.49, 0.385, 0.018, 0.32);
  }
  for (const x of [-2.86, 2.86]) {
    post(WOOD, x, 1.18, 2.51, 0.095, 2.36, 0.095);
    box(STEEL, x, 0.10, 2.51, 0.19, 0.08, 0.18);
    const brace = box(TEAL, x, 2.26, 2.26, 0.035, 0.36, 0.035);
    transform(brace, { rotX: -32, about: [x, 2.26, 2.26] });
  }

  // The sign sits just above the canopy, with a small number plaque and sign brackets.
  box(TEAL, 0.62, 2.94, bodyFront + 0.075, 2.82, 0.48, 0.07);
  crop(SIGN, 0.62, 2.94, bodyFront + 0.12, 2.70, 0.40, '+z', [0, 0, 512, 128]);
  for (const x of [-0.48, 1.72]) box(STEEL, x, 2.64, bodyFront + 0.02, 0.045, 0.36, 0.035);

  // Side windows make the deep original box read as occupied, with flower boxes on the quiet side.
  function sideWindow(side, z, y, ww, wh, flowers = false) {
    const x = side * 2.985, face = side > 0 ? '+x' : '-x';
    box(SHADOW, x, y, z, 0.09, wh + 0.14, ww + 0.14);
    decal(GLASS, side * 3.035, y, z, ww, wh, face);
    for (const dz of [-1, 1]) box(IV, side * 3.07, y, z + dz * (ww / 2 + 0.04), 0.10, wh + 0.16, 0.075);
    for (const dy of [-1, 1]) box(IV, side * 3.07, y + dy * (wh / 2 + 0.04), z, 0.10, 0.075, ww + 0.16);
    box(IV, side * 3.075, y, z, 0.11, wh, 0.04);
    box(IV, side * 3.08, y + 0.04, z, 0.11, 0.035, ww);
    soft(M.foundation, side * 3.06, y - wh / 2 - 0.12, z, 0.18, 0.09, ww + 0.22, 0.018);
    if (flowers) {
      box(WOOD, side * 3.08, y - wh / 2 - 0.24, z, 0.18, 0.14, ww * 0.72);
      for (let i = 0; i < 4; i++) box(i % 2 ? LEAF2 : LEAF, side * 3.09, y - wh / 2 - 0.15, z - ww * 0.28 + i * ww * 0.19, 0.10, 0.12, 0.09);
    }
  }
  sideWindow(1, 1.18, 3.48, 0.92, 0.88);
  sideWindow(1, -0.86, 3.48, 0.92, 0.88);
  sideWindow(-1, 0.75, 3.48, 1.02, 0.88, true);
  sideWindow(-1, -1.10, 3.48, 1.02, 0.88, true);
  sideWindow(1, 0.90, 1.28, 0.92, 1.15);
  sideWindow(-1, -0.55, 1.28, 0.92, 1.15);

  // Outdoor AC on the +x wall, with brackets, fan grille, and a conduit that meets the eave.
  box(STEEL, 2.98, 2.96, -1.68, 0.34, 0.06, 0.08);
  box(STEEL, 3.00, 3.10, -1.68, 0.08, 0.28, 0.72);
  soft(IV, 3.06, 3.34, -1.68, 0.20, 0.47, 0.78, 0.035);
  cylinder(SHADOW, 3.17, 3.34, -1.68, 0.145, 0.025, { axis: 'x', seg: 12, res: 0.06 });
  cylinder(STEEL, 3.18, 3.34, -1.68, 0.055, 0.035, { axis: 'x', seg: 10, res: 0.05 });
  for (const z of [-1.98, -1.38]) box(STEEL, 2.99, 3.00, z, 0.07, 0.05, 0.07);
  box(IV, 2.99, 2.42, -1.68, 0.05, 1.18, 0.055);
  box(IV, 2.99, 3.00, -1.77, 0.05, 0.055, 0.22);

  // Rear service door, small upper window, meter box, and a lidded recycling bin.
  const backZ = -bodyD / 2 - 0.04;
  box(IV, 1.05, 1.12, backZ, 1.05, 2.06, 0.09);
  box(TEAL, 1.05, 1.10, backZ - 0.025, 0.82, 1.94, 0.045);
  decal(GLASS, 1.05, 1.52, backZ - 0.055, 0.62, 0.78, '-z');
  box(IV, 1.05, 2.15, backZ - 0.055, 0.95, 0.08, 0.08);
  box(BRASS, 0.77, 1.04, backZ - 0.08, 0.035, 0.20, 0.04);
  soft(M.foundation, 1.05, 0.07, REAR + 0.16, 1.16, 0.14, 0.30, 0.02);
  box(M.shadow, -1.00, 3.48, backZ, 1.06, 0.88, 0.08);
  decal(GLASS, -1.00, 3.48, backZ - 0.055, 0.92, 0.72, '-z');
  for (const x of [-1.51, -0.49]) box(IV, x, 3.48, backZ - 0.08, 0.07, 0.96, 0.08);
  for (const y of [3.02, 3.94]) box(IV, -1.00, y, backZ - 0.08, 1.08, 0.07, 0.08);
  box(STEEL, -1.86, 2.20, backZ - 0.05, 0.34, 0.40, 0.10);
  box(IV, -1.86, 2.20, backZ - 0.11, 0.25, 0.28, 0.025);
  box(M.bin, 2.05, 0.31, REAR + 0.22, 0.46, 0.55, 0.40);
  soft(IV, 2.05, 0.61, REAR + 0.22, 0.51, 0.06, 0.43, 0.02);
  crop(SIGN, 2.05, 0.32, REAR + 0.005, 0.30, 0.13, '-z', [384, 128, 128, 128]);

  // Back corner downpipes attach to the building and terminate in little elbows.
  for (const x of [-2.95, 2.95]) {
    cylinder(TEAL, x, 2.08, -bodyD / 2 - 0.02, 0.032, 4.08, { seg: 8, res: 0.08 });
    for (const y of [0.70, 2.05, 3.40]) box(STEEL, x, y, -bodyD / 2 - 0.08, 0.08, 0.035, 0.10);
    cylinder(TEAL, x, 0.12, -bodyD / 2 - 0.14, 0.042, 0.16, { axis: 'z', seg: 8, res: 0.05 });
  }

  // Produce crates, an A-board, plants, baskets, and a small bench fill the protected shop apron.
  function crate(x, kind) {
    const z = 2.40;
    soft(WOOD, x, 0.28, z, 0.72, 0.46, 0.34, 0.035);
    box(M.shadow, x, 0.49, z + 0.18, 0.64, 0.035, 0.035);
    for (const dx of [-0.24, 0, 0.24]) {
      const mat = kind === 'carrot' ? M.carrot : (dx === 0 ? LEAF2 : LEAF);
      box(mat, x + dx, 0.61, z + 0.02, 0.18, kind === 'carrot' ? 0.24 : 0.20, 0.18);
      if (kind === 'carrot') box(LEAF, x + dx, 0.78, z, 0.045, 0.15, 0.045);
    }
    crop(SIGN, x, 0.30, z + 0.19, 0.38, 0.10, '+z', [256, 128, 128, 128]);
  }
  crate(-2.24, 'leaf'); crate(1.98, 'carrot');
  for (let i = 0; i < 3; i++) box(M.basket, 0.77, 0.16 + i * 0.10, 2.48, 0.34, 0.09, 0.23);
  const board = box(WOOD, 1.03, 0.48, 2.42, 0.50, 0.68, 0.045);
  transform(board, { rotX: -10, about: [1.03, 0.78, 2.42] });
  crop(SIGN, 1.03, 0.50, 2.45, 0.43, 0.36, '+z', [256, 128, 128, 128]);
  for (const x of [0.84, 1.22]) {
    const leg = box(TEAL, x, 0.24, 2.42, 0.045, 0.42, 0.055);
    transform(leg, { rotX: x < 1 ? -10 : 10, about: [x, 0.45, 2.42] });
  }
  for (const x of [-2.68, 2.66]) {
    cylinder(M.pot, x, 0.14, 2.43, 0.13, 0.28, { seg: 10, res: 0.06 });
    cylinder(M.pot, x, 0.29, 2.43, 0.145, 0.05, { seg: 10, res: 0.04 });
    cylinder(M.shadow, x, 0.32, 2.43, 0.11, 0.015, { seg: 10, res: 0.03 });
    for (const [dx, dz, rz] of [[-0.06, 0, -24], [0.05, -0.03, 22], [0.01, 0.05, 5]]) {
      const leaf = box((dx < 0 ? LEAF : LEAF2), x + dx, 0.46, 2.43 + dz, 0.13, 0.25, 0.08);
      transform(leaf, { rotZ: rz, about: [x, 0.32, 2.43] });
    }
  }
  // A low bench sits under the right-hand return of the awning, fully supported by two legs.
  box(M.bench, 2.98, 0.58, 0.92, 0.42, 0.12, 1.05);
  for (const z of [0.55, 1.29]) box(TEAL, 2.98, 0.29, z, 0.08, 0.48, 0.08);
  box(M.bench, 2.98, 0.92, 0.92, 0.42, 0.08, 1.05);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.46 } };
}
