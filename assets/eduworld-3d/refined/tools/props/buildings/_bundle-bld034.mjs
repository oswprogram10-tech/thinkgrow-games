// Food factories: measured source envelopes, open dioramas and original equipment.
// The two mills share construction; every roof, silo and processing bay retains
// its source position. Only the original interior floors and local steps remain.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, concreteTexture, woodTexture, drawing } from '../../style.mjs';

const M = { wall: 0, inside: 1, roof: 2, trim: 3, frame: 4, glass: 5, floor: 6,
  steel: 7, dark: 8, door: 9, accent: 10, carton: 11, tape: 12, wood: 13,
  leaf: 14, pot: 15, lamp: 16, sign: 17, ui: 18, white: 19, blue: 20, silo: 21, product: 22 };
const tint = c => [...c.map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const B = (m, x, y, z, w, h, d, opts) => box(m, x, y, z, w, h, d, opts);
const C = (m, x, y, z, r, h, axis = 'y', seg = 12) =>
  cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
const soft = (m, x, y, z, w, h, d, r = .018) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });

async function textures() {
  const names = [
    ['곡물 제분 공장', '우리 곡물 · 정성껏 제분'],
    ['사료 배합 공장', '지역 농가와 함께 · 안전 배합'],
    ['도축·육가공장', '신선 가공 · 위생 관리'],
    ['수산물 통조림 공장', '동해 수산 · 신선한 한 캔'],
  ];
  const rows = names.map(([title, sub], i) => `<g transform="translate(0 ${i * 64})">
    <rect x="3" y="3" width="506" height="58" rx="6" fill="#f8f4e8" stroke="#6a929e" stroke-width="4"/>
    <path d="M18 12v42M494 12v42" stroke="#ce9678" stroke-width="3"/>
    <text x="256" y="31" text-anchor="middle" font-size="26" font-weight="bold" fill="#405566">${title}</text>
    <text x="256" y="51" text-anchor="middle" font-size="13" fill="#617889">${sub}</text></g>`).join('');
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei,sans-serif">${rows}</svg>`, 512, 256);
  const ui = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle">
    <rect width="256" height="256" fill="#f8f4e8"/>
    ${['12-6', '12-7', '12-8', '12-9'].map((s, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 64})"><rect x="3" y="3" width="122" height="58" rx="5" fill="#405566"/><text x="64" y="29" font-size="24" fill="#f8f4e8">${s}</text><text x="64" y="49" font-size="13" fill="#b2decd">산업로</text></g>`).join('')}
    <rect x="3" y="132" width="122" height="56" rx="4" fill="#f0dea0" stroke="#617889" stroke-width="3"/><text x="64" y="167" font-size="21" fill="#405566">안전제일</text>
    <rect x="131" y="132" width="122" height="56" rx="4" fill="#b2decd" stroke="#617889" stroke-width="3"/><text x="192" y="167" font-size="21" fill="#405566">가동중</text>
    <rect x="3" y="194" width="122" height="58" rx="4" fill="#f8f4e8" stroke="#78b2b0" stroke-width="3"/><text x="64" y="220" font-size="15" fill="#405566">검사 완료</text><path d="M28 236h72" stroke="#6a929e" stroke-width="4"/>
    <rect x="131" y="194" width="122" height="58" rx="4" fill="#f8f4e8" stroke="#ce9678" stroke-width="3"/><text x="192" y="220" font-size="15" fill="#405566">냉장 보관</text><path d="M158 236h68" stroke="#ce9678" stroke-width="4"/>
  </svg>`, 256, 256);
  const products = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle">
    <rect width="256" height="256" fill="#f8f4e8"/>
    <g transform="translate(0 0)"><rect x="5" y="5" width="118" height="118" rx="6" fill="#f8f4e8" stroke="#ce9678" stroke-width="4"/><path d="M64 23v57M64 40L46 28M64 53L43 40M64 66L43 55M64 40L82 28M64 53L85 40M64 66L85 55" stroke="#ceaf70" stroke-width="9" stroke-linecap="round"/><text x="64" y="106" font-size="22" fill="#405566">우리 곡물</text></g>
    <g transform="translate(128 0)"><rect x="5" y="5" width="118" height="118" rx="6" fill="#f8f4e8" stroke="#78b2b0" stroke-width="4"/><path d="M42 33h44l7 46H35z" fill="#b2decd" stroke="#6a929e" stroke-width="4"/><path d="M48 49h32M48 61h32" stroke="#6a929e" stroke-width="5"/><text x="64" y="106" font-size="22" fill="#405566">안전 배합</text></g>
    <g transform="translate(0 128)"><rect x="5" y="5" width="118" height="118" rx="6" fill="#f8f4e8" stroke="#ce9678" stroke-width="4"/><rect x="31" y="29" width="66" height="52" rx="8" fill="#ecc0c4" stroke="#ce9678" stroke-width="4"/><path d="M45 42h38M45 55h38M45 68h26" stroke="#f8f4e8" stroke-width="5"/><text x="64" y="106" font-size="22" fill="#405566">냉장 보관</text></g>
    <g transform="translate(128 128)"><rect x="5" y="5" width="118" height="118" rx="6" fill="#f8f4e8" stroke="#6a929e" stroke-width="4"/><path d="M29 55q30-36 61 0-31 36-61 0L17 39v32z" fill="#78b2b0"/><circle cx="77" cy="51" r="4" fill="#405566"/><path d="M30 82h68" stroke="#b0d0e0" stroke-width="5"/><text x="64" y="106" font-size="22" fill="#405566">동해 수산</text></g>
  </svg>`, 256, 256);
  return [await concreteTexture(P.sand, { size: 128, joint: .8, seed: 3401 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 3402 }), signs, ui, products];
}

function materials(type) {
  // These cream, blue-teal and green glass colours reproduce the source's
  // linear vertex colours. The previous ochre wall colours are deliberately gone.
  return [
    { name: 'Original cream masonry', color: tint([239, 228, 204]) },
    { name: 'Warm ivory room lining', color: tint(P.ivory) },
    { name: 'Original blue teal roof', color: tint([106, 146, 158]) },
    { name: 'Original cream trim', color: tint([249, 240, 219]) },
    { name: 'Blue teal frames', color: tint([106, 146, 158]) },
    { name: 'Original clean opaque green glass', color: tint([159, 207, 197]) },
    { name: 'Original interior floors and short steps', texture: 0 },
    { name: 'Matte stainless steel', color: tint(P.steel) },
    { name: 'Rubber and vent shadows', color: tint(P.charcoal) },
    { name: 'Original green door enamel', color: tint([104, 140, 131]) },
    { name: 'Process enamel', color: tint(type === 62 ? P.sky : P.mint) },
    { name: 'Kraft shipping cartons', color: tint([206, 170, 112]) },
    { name: 'Packing tape', color: tint(P.butter) },
    { name: 'Oak bench and pallet', texture: 1 },
    { name: 'Sage foliage', color: tint(P.sage) },
    { name: 'Terracotta flower pots', color: tint(P.clay) },
    { name: 'Warm door and room lights', color: tint(P.butter) },
    { name: 'Shared Korean factory sign atlas', texture: 2 },
    { name: 'Shared addresses and factory labels', texture: 3 },
    { name: 'Ivory work surfaces', color: tint(P.ivory) },
    { name: 'Blue machinery enamel', color: tint(P.teal) },
    { name: 'Original cream silo enamel', color: tint([249, 240, 219]) },
    { name: 'Shared grain feed chilled food and fish labels', texture: 4 },
  ];
}

function atlas(mat, region, x, y, z, w, h, facing = '+z') {
  const part = decal(mat, x, y, z, w, h, facing), [u0, v0, u1, v1] = region;
  part.uvs = part.uvs.map((v, i) => i % 2 ? v0 + v * (v1 - v0) : u0 + v * (u1 - u0));
}
function notice(cell, x, y, z, w = .38, h = .18, facing = '+z') {
  const regions = [[0, .5, .5, .75], [.5, .5, 1, .75], [0, .75, .5, 1], [.5, .75, 1, 1]];
  atlas(M.ui, regions[cell], x, y, z, w, h, facing);
}
function sign(type, x, y, z, w, h = .32) {
  B(M.frame, x, y, z - .026, w + .10, h + .06, .06);
  atlas(M.sign, [0, (type - 61) / 4, 1, (type - 60) / 4], x, y, z + .010, w, h);
}
function product(type, x, y, z, w, h) {
  const kind = type - 61, u = kind % 2 * .5, v = Math.floor(kind / 2) * .5;
  atlas(M.product, [u, v, u + .5, v + .5], x, y, z, w, h);
}

function cone(mat, x, y, z, r, h, seg = 16) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < seg; i++) {
    const a = i * Math.PI * 2 / seg, b = (i + 1) * Math.PI * 2 / seg;
    const normal = [Math.cos((a + b) / 2) * h, r, Math.sin((a + b) / 2) * h];
    const len = Math.hypot(...normal), k = positions.length / 3;
    positions.push(x + r * Math.cos(a), y, z + r * Math.sin(a), x, y + h, z, x + r * Math.cos(b), y, z + r * Math.sin(b));
    for (let j = 0; j < 3; j++) normals.push(...normal.map(v => v / len));
    uvs.push(i / seg, 1, (i + .5) / seg, 0, (i + 1) / seg, 1);
    indices.push(k, k + 1, k + 2);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - r, y, z - r], max: [x + r, y + h, z + r] } });
}

// Exact sloping upper faces avoid changing the original eave and ridge heights.
function slope(mat, x0, x1, z0, z1, y0, y1, thick = .10) {
  const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1],
    [x0, y0 - thick, z0], [x1, y0 - thick, z0], [x1, y1 - thick, z1], [x0, y1 - thick, z1]];
  const faces = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const f of faces) {
    const a = v[f[0]], b = v[f[1]], c = v[f[2]], u = b.map((q, k) => q - a[k]), w = c.map((q, k) => q - a[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const len = Math.hypot(...n), base = positions.length / 3;
    for (let i = 0; i < 4; i++) { positions.push(...v[f[i]]); normals.push(...n.map(q => q / len)); uvs.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x0, Math.min(y0, y1) - thick, z0], max: [x1, Math.max(y0, y1), z1] } });
}

function shell(c) {
  const { left, right, back, front, top, winY, windows } = c;
  const width = right - left, depth = front - back, gapW = .83, gapH = .73;
  B(M.floor, (left + right) / 2, .06, (back + front) / 2, width, .12, depth);
  // No front wall. Only the source's back and 18 cm side walls are present.
  for (const x of [left + .09, right - .09]) {
    B(M.wall, x, (.12 + top) / 2, (back + front) / 2, .18, top - .12, depth);
    B(M.inside, x + (x < 0 ? .096 : -.096), (.15 + top) / 2, (back + front) / 2,
      .012, top - .21, depth - .20);
  }
  const low = winY - gapH / 2, high = winY + gapH / 2;
  B(M.wall, (left + right) / 2, (.12 + low) / 2, back + .09, width, low - .12, .18);
  B(M.wall, (left + right) / 2, (high + top) / 2, back + .09, width, top - high, .18);
  B(M.inside, (left + right) / 2, (.15 + low) / 2, back + .185, width - .38, low - .15, .01);
  let edge = left;
  for (const x of windows) {
    const a = x - gapW / 2, b = x + gapW / 2;
    if (a > edge) B(M.wall, (edge + a) / 2, winY, back + .09, a - edge, gapH, .18);
    edge = b;
    B(M.glass, x, winY, back + .035, .70, .60, .018);
    for (const dx of [-1, 1]) B(M.trim, x + dx * .3825, winY, back + .015, .065, .73, .13);
    for (const dy of [-1, 1]) B(M.trim, x, winY + dy * .3325, back + .015, .83, .065, .13);
    B(M.trim, x, winY, back - .065, .035, .60, .024);
    B(M.trim, x, winY - .0475, back - .066, .70, .035, .024);
    B(M.trim, x, winY - .370, back - .130, .92, .07, .19);
    // Stock and a shelf behind each pane are visible from the open room.
    B(M.wood, x, winY - .31, back + .31, .73, .045, .31);
    for (let j = 0; j < 3; j++) {
      B([M.accent, M.carton, M.white][j], x + (j - 1) * .19, winY - .18, back + .30, .13, .21, .13);
      B(M.white, x + (j - 1) * .19, winY - .18, back + .373, .08, .05, .008);
    }
  }
  if (edge < right) B(M.wall, (edge + right) / 2, winY, back + .09, right - edge, gapH, .18);
  // The original side cut edges remain visible and unbridged.
  for (const x of [left + .09, right - .09]) B(M.trim, x, .22, front + .006, .18, .20, .012);
}

function rearServices(c) {
  const { left, right, back, top } = c;
  for (const x of [left + .22, right - .22]) {
    C(M.roof, x, (top + .16) / 2, back - .055, .029, top - .16, 'y', 8);
    for (const y of [.38, top - .20]) B(M.steel, x, y, back - .04, .078, .035, .10);
    B(M.roof, x, top - .035, back + .005, .06, .065, .15);
  }
  const x = right - .72, y = .78, z = back - .075;
  soft(M.trim, x, y, z, .70, .44, .21);
  C(M.dark, x - .12, y, z - .114, .145, .014, 'z', 10);
  C(M.steel, x - .12, y, z - .124, .11, .014, 'z', 10);
  for (let i = 0; i < 4; i++) B(M.trim, x - .12 + (i - 1.5) * .052, y, z - .137, .014, .21, .016);
  for (const dx of [-.22, .22]) {
    B(M.steel, x + dx, y - .25, back - .06, .055, .06, .24);
    B(M.steel, x + dx, y - .17, back - .005, .055, .20, .055);
  }
  for (let i = 0; i < 3; i++) B(M.steel, x + .23, y - .08 + i * .08, z - .112, .13, .022, .018);
  // Shallow wall-mounted electrics stay under the source's 9 cm roof overhang.
  const pz = c.front - .91;
  soft(M.trim, right + .025, .92, pz, .05, .48, .40, .012);
  B(M.frame, right + .055, .92, pz, .012, .33, .28);
  notice(0, right + .064, .92, pz, .23, .19, '+x');
  C(M.roof, right + .026, 1.79, pz - .13, .022, 1.28, 'y', 8);
  for (const y of [1.28, 2.27]) B(M.steel, right + .022, y, pz - .13, .044, .035, .07);
  B(M.roof, right + .025, 2.43, pz - .07, .045, .045, .16);
}

function entry(row, type, c) {
  const x = row.entrance.x, z = c.front;
  // Catalog entrances are the source approach markers: 59 cm beyond the room's
  // cut edge. Preserve the aligned original door, canopy and approach step.
  B(M.trim, x, .85, z + .04, 1.01, 1.70, .08);
  B(M.door, x, .87, z + .105, .85, 1.50, .06);
  B(M.glass, x, 1.21, z + .145, .65, .54, .014);
  for (const dx of [-.425, .425]) B(M.frame, x + dx, .90, z + .146, .045, 1.56, .035);
  B(M.frame, x, 1.65, z + .146, .89, .045, .035);
  B(M.trim, x, .39, z + .145, .71, .36, .015);
  B(M.steel, x + .25, .84, z + .176, .035, .27, .045);
  B(M.steel, x + .25, .84, z + .204, .12, .028, .02);
  B(M.roof, x, 1.75, z + .19, 1.35, .10, .50);
  for (let i = 0; i < 6; i++) B(i % 2 ? M.trim : M.accent, x - .55 + i * .22, 1.694, z + .405, .20, .022, .055);
  for (const dx of [-.47, .47]) B(M.frame, x + dx, 1.60, z + .10, .035, .25, .20);
  B(M.dark, x - .55, 1.61, z + .075, .12, .16, .11);
  soft(M.lamp, x - .55, 1.61, z + .143, .085, .10, .035, .009);
  const kind = type - 61, col = kind % 2, r = Math.floor(kind / 2);
  atlas(M.ui, [col * .5 + .008, r * .25 + .008, (col + 1) * .5 - .008, (r + 1) * .25 - .008],
    x, 1.56, z + .164, .34, .13);
  B(M.floor, x, .0225, z + .24, 1.50, .045, .55);
  B(M.trim, x, .060, z + .24, 1.15, .03, .30);
  B(M.trim, x, .100, z + .10, 1.02, .05, .16);
  for (const dz of [.26, .34]) B(M.roof, x, .078, z + dz, 1.04, .006, .018);
}

function planter(x, z, floor = .12, scale = 1) {
  const s = scale;
  B(M.pot, x, floor + .12 * s, z, .31 * s, .24 * s, .31 * s);
  B(M.trim, x, floor + .245 * s, z, .35 * s, .035 * s, .35 * s);
  B(M.dark, x, floor + .267 * s, z, .27 * s, .012 * s, .27 * s);
  for (const [dx, dz, h] of [[-.07, 0, .28], [.07, .01, .40], [0, -.07, .33]]) {
    B(M.leaf, x + dx * s, floor + (.27 + h / 2) * s, z + dz * s, .14 * s, h * s, .13 * s);
    B(M.leaf, x + dx * s + .035 * s, floor + .40 * s, z + dz * s + .04 * s, .18 * s, .07 * s, .11 * s);
  }
}
function bin(x, z, floor = .12) {
  soft(M.accent, x, floor + .25, z, .32, .50, .32);
  B(M.trim, x, floor + .52, z, .35, .04, .35);
  B(M.dark, x, floor + .545, z, .20, .01, .13);
  notice(1, x, floor + .29, z + .169, .23, .15);
}
function bench(x, z, floor = .12, w = 1.20) {
  for (const dx of [-w * .36, w * .36]) {
    B(M.frame, x + dx, floor + .21, z, .065, .42, .34);
    B(M.frame, x + dx, floor + .51, z - .13, .045, .55, .045);
  }
  for (let i = 0; i < 3; i++) B(M.wood, x, floor + .435, z - .12 + i * .12, w, .055, .105);
  B(M.wood, x, floor + .68, z - .15, w, .10, .045);
}
function carton(type, x, y, z, w = .5425, h = .527, d = .651) {
  B(M.carton, x, y, z, w, h, d);
  B(M.tape, x, y + h / 2 + .005, z, .045, .01, d - .02);
  B(M.tape, x, y, z + d / 2 + .006, .045, h - .02, .012);
  B(M.white, x + w * .16, y, z + d / 2 + .014, w * .37, h * .30, .012);
  product(type, x + w * .16, y, z + d / 2 + .024, w * .33, h * .23);
}

// This is the source's 2.48 m packing rack and local loading plinth, not a
// pavement around the building. Preserve the 10.85 cm posts and 3 carton tiers.
function packingRack(type, x, z, frontEdge) {
  // Retain the loading plinth's outer silhouette, with a shallow recess under
  // the rack so the bottom shelf and cartons are not swallowed by solid paving.
  B(M.floor, x, .10, z + .5425, 2.48, .20, 2.015);
  B(M.floor, x, .29375, z + 1.025, 2.48, .1875, 1.05);
  for (const dx of [-1.19, 1.19]) B(M.floor, x + dx, .29375, z + .0175, .10, .1875, .965);
  for (const dx of [-1.085, 1.085]) B(M.frame, x + dx, 1.27875, z, .1085, 2.5575, .93);
  for (let j = 0; j < 3; j++) {
    const sy = .28675 + j * .93;
    B(M.trim, x, sy, z, 2.17, .1085, .93);
    B(M.frame, x, sy - .035, z + .479, 2.17, .045, .035);
    for (let i = 0; i < 3; i++) carton(type, x + (i - 1) * .6076, .6045 + j * .93, z);
  }
  B(M.roof, x, .50375, frontEdge - .31, 1.705, .2325, .62);
  for (const dx of [-.80, .80]) B(M.trim, x + dx, .632, frontEdge - .31, .025, .025, .57);
}

function roomLight(x, y, z, width = .80, ceiling = y + .055) {
  B(M.frame, x, y, z, width + .08, .055, .18);
  B(M.lamp, x, y - .035, z, width, .018, .13);
  const bottom = y + .025;
  for (const dx of [-width * .32, width * .32])
    B(M.steel, x + dx, (bottom + ceiling) / 2, z, .025, ceiling - bottom, .025);
}

function mill(row, type) {
  const grain = type === 61;
  const c = grain
    ? { left: -2.79265, right: 2.80735, back: -2.445, front: 2.155, top: 3.32, winY: 2.125, windows: [-1.28065, .00735, 1.29535] }
    : { left: -2.45425, right: 2.54575, back: -2.645, front: 2.355, top: 2.82, winY: 1.85, windows: [-1.10425, .04575, 1.19575] };
  shell(c);
  const cx = (c.left + c.right) / 2, roofFront = grain ? -.237 : -.245;
  B(M.roof, cx, c.top + .08, (c.back + roofFront) / 2, c.right - c.left + .18, .16, roofFront - c.back);
  for (let i = 0; i < 7; i++) B(M.frame, c.left + .20 + i * (c.right - c.left - .40) / 6,
    c.top + .166, (c.back + roofFront) / 2, .018, .012, roofFront - c.back - .06);
  sign(type, .69, c.top - .10, roofFront + .035, grain ? 2.95 : 2.80, .31);
  roomLight(.85, c.top - .055, c.back + .75, 1.05);
  entry(row, type, c);
  rearServices(c);

  // Measured source silo: radius .6975, cylinder .186..3.596, cone to 4.247.
  const sx = grain ? -2.07585 : -1.81425, sz = grain ? .0275 : .0425;
  C(M.floor, sx, .093, sz, .8215, .186, 'y', 16);
  C(M.silo, sx, 1.891, sz, .6975, 3.410, 'y', 16);
  for (const y of [.6975, 1.705, 2.7125]) C(M.roof, sx, y, sz, .7254, .062, 'y', 16);
  cone(M.roof, sx, 3.596, sz, .6975, .651, 16);
  for (const dx of [-.6975, .6975]) B(M.roof, sx + dx, .73625, sz, .124, 1.1625, .124);
  // A front ladder touches the tank on stand-off brackets; it never grows its envelope.
  for (const dx of [-.15, .15]) C(M.steel, sx + dx, 1.90, sz + .682, .018, 2.90, 'y', 8);
  for (let i = 0; i < 11; i++) B(M.steel, sx, .55 + i * .26, sz + .687, .32, .025, .035);
  for (const y of [.65, 1.72, 2.80]) B(M.frame, sx, y, sz + .670, .34, .04, .08);
  B(M.trim, sx, .53, sz + .695, .27, .28, .10);
  B(M.dark, sx, .385, sz + .71, .22, .035, .10);
  notice(grain ? 2 : 0, sx + .34, 1.20, sz + .638, .27, .20);

  const hx = grain ? -1.78465 : -1.55425, hz = grain ? -1.341 : -1.445;
  const hw = grain ? 1.232 : 1.10, hd = grain ? 1.7664 : 1.92, ht = grain ? 4.4 : 3.9;
  B(M.silo, hx, (c.top + .16 + ht) / 2, hz, hw, ht - c.top - .16, hd);
  C(M.roof, hx, ht + .30, hz, .25, .60, 'y', 12);
  C(M.dark, hx, ht + .595, hz, .19, .01, 'y', 12);
  for (let i = 0; i < 4; i++) B(M.frame, hx - .30 + i * .20, c.top + .34, hz + hd / 2 + .012, .09, .09, .024);

  // Small process and bagging area occupies the formerly empty open room.
  const px = grain ? .46 : .38, pz = .34;
  for (const dx of [-.47, .47]) B(M.frame, px + dx, .58, pz, .07, .92, .64);
  B(M.accent, px, 1.07, pz, 1.14, .12, .76);
  C(grain ? M.silo : M.blue, px, 1.52, pz - .10, .36, .78, 'y', 12);
  C(M.trim, px, 1.92, pz - .10, .37, .035, 'y', 12);
  B(M.dark, px + .47, 1.35, pz + .34, .21, .25, .07);
  B(M.glass, px + .47, 1.38, pz + .383, .15, .10, .012);
  B(M.trim, px, .84, pz + .24, .13, .35, .15);
  // The transfer line visibly meets both the tank and the hopper lid.
  const pipeStart = sx + .63, pipeZ = pz - .10;
  C(M.steel, (pipeStart + px) / 2, 2.15, pipeZ, .048, px - pipeStart, 'x', 8);
  C(M.steel, px, 2.04, pipeZ, .048, .25, 'y', 8);
  C(M.trim, px, 1.945, pipeZ, .10, .035, 'y', 10);
  if (!grain) {
    soft(M.blue, px + .42, 1.58, pz - .08, .36, .34, .42, .025);
    for (let i = 0; i < 3; i++) B(M.steel, px + .43, 1.48 + i * .085, pz + .140, .25, .025, .018);
    B(M.tape, px + .43, 1.58, pz + .153, .065, .065, .012);
  }
  B(M.wood, 1.63, .19, .20, .88, .14, .70);
  for (let i = 0; i < 2; i++) {
    soft(grain ? M.trim : M.accent, 1.42 + i * .40, .55, .20, .34, .58, .52, .035);
    B(M.tape, 1.42 + i * .40, .55, .468, .20, .15, .012);
    product(type, 1.42 + i * .40, .55, .479, .17, .13);
  }
  bench(.70, c.front - .40, .12, 1.20);
  planter(c.right - .42, c.front - .42, .12, .80);
  bin(c.right - .38, c.front - 1.17);
}

function weighingStation() {
  const x = -3.4968, z = -.64915;
  B(M.roof, x, .062, z, 2.325, .124, 1.86);
  B(M.glass, x - 1.1625, 1.054, z, .124, 1.86, 1.86);
  B(M.wall, x, 1.054, z - .93, 2.325, 1.86, .124);
  B(M.trim, x, 1.18575, z, 1.395, .1395, 1.054);
  for (const dx of [-.558, .558]) B(M.frame, x + dx, .558, z, .1085, 1.116, .837);
  B(M.frame, x, 1.60425, z - .279, 1.1625, .6975, .124);
  B(M.glass, x, 1.581, z - .197625, .93, .465, .03875);
  B(M.steel, x + .20, 1.29, z + .20, .56, .07, .42);
  B(M.accent, x - .44, 1.34, z + .21, .30, .22, .32);
  B(M.white, x - .44, 1.34, z + .379, .20, .07, .014);
  notice(2, x, 1.16, z + .539, .44, .085);
}

function prepBay() {
  const x = 3.2054, z = -.2229;
  B(M.trim, x, .062, z, 2.79, .124, 2.17);
  B(M.roof, x, 2.945, z, 2.79, .31, 2.17);
  for (const dx of [-1.3175, 1.3175]) B(M.glass, x + dx, 1.4415, z, .093, 2.635, 2.17);
  for (const dx of [-.62, .62]) {
    B(M.trim, x + dx, 3.2395, z, .93, .279, 1.0075);
    for (let i = 0; i < 4; i++) B(M.steel, x + dx - .27 + i * .18, 3.22, z + .513, .07, .13, .018);
    B(M.frame, x + dx, 3.11, z + .25, .68, .025, .40);
  }
  B(M.trim, x, 1.18575, z, 1.55, .1395, 1.054);
  for (const dx of [-.62, .62]) B(M.frame, x + dx, .558, z, .1085, 1.116, .837);
  B(M.frame, x, 1.7205, z - .3875, 1.085, .93, .093);
  for (const dx of [-.465, 0, .465]) {
    C(M.glass, x + dx, 1.4415, z, .1395, .372, 'y', 10);
    C(M.trim, x + dx, 1.6435, z, .144, .032, 'y', 10);
    B(M.white, x + dx, 1.4445, z + .139, .16, .10, .012);
  }
  roomLight(x, 2.752, z + .25, 1.10);
  notice(0, x, 2.945, z + 1.094, .54, .17);
}

function meatPlant(row) {
  const back = -row.d / 2 + .225;
  const c = { left: -4.7, right: 4.7, back, front: back + 5.5, top: 2.72, winY: 1.795, windows: [-2.162, 0, 2.162] };
  shell(c);
  const ridge = back + 1.32, roofFront = back + 2.64;
  slope(M.roof, -4.79, 4.79, back, ridge, 2.72, 3.37);
  slope(M.roof, -4.79, 4.79, ridge, roofFront, 3.37, 2.72);
  // Source ridge cap is a six-sided 10 cm rail, setting the exact catalog height.
  const capY = row.h - Math.sin(Math.PI / 3) * .05;
  transform(C(M.roof, 0, capY, ridge, .05, row.w, 'x', 6), { rotX: 30, about: [0, capY, ridge] });
  for (const z of [back, roofFront]) B(M.roof, 0, 2.67, z, 9.58, .12, .09);
  sign(63, -.20, 2.55, roofFront + .055, 3.90, .32);
  roomLight(-1.3, 2.60, back + 1.12, 1.10, 3.17);
  entry(row, 63, c);
  rearServices(c);
  weighingStation();
  prepBay();
  packingRack(63, 0, c.front + .15325, row.d / 2);
  B(M.floor, 2.632, .15, c.front, 1.80, .30, .70);
  B(M.trim, 2.632, .307, c.front + .15, 1.65, .014, .04);
  planter(-4.27, c.front - .45, .12, .83);
  bench(1.10, c.front - .46, .12, 1.05);
  bin(-1.81, c.front - .38);
}

function cannery(row) {
  const c = { left: -5.15, right: 5.15, back: -2.395, front: 2.105, top: 2.52, winY: 1.685, windows: [-2.369, 0, 2.369] };
  shell(c);
  B(M.roof, 0, 2.595, -1.315, 10.48, .15, 2.16);
  // The original raised green clerestory has a full cream cap, not edge-only glass.
  B(M.glass, 0, 2.895, -1.315, 4.635, .45, 1.62);
  B(M.trim, 0, 3.18, -1.315, 5.15, .12, 1.836);
  for (const x of [-2.30, -.77, .77, 2.30]) B(M.trim, x, 2.895, -.492, .035, .45, .025);
  sign(64, .07, 2.40, -.194, 3.95, .31);
  roomLight(.25, 2.47, -1.22, 1.15);
  entry(row, 64, c);
  rearServices(c);
  // Original cooker, gold access panel and the 1.24 m vent stack through the roof.
  B(M.wall, -3.8316, 1.085, .02375, 2.635, 2.17, 1.86);
  B(M.tape, -3.8316, 1.0385, .96925, 1.86, 1.395, .062);
  for (const dx of [-.68, .68]) B(M.steel, -3.8316 + dx, 1.04, 1.010, .025, 1.14, .018);
  B(M.frame, -3.8316, 1.62, 1.013, 1.42, .18, .025);
  notice(0, -3.8316, 1.62, 1.031, .63, .15);
  C(M.trim, -3.0566, 2.79, -.44125, .2015, 1.24, 'y', 12);
  for (const y of [2.27, 3.32]) C(M.steel, -3.0566, y, -.44125, .211, .035, 'y', 12);
  for (const dx of [-.558, .558]) B(M.frame, -3.8316 + dx, .50375, 1.57375, .1395, 1.0075, .992);
  B(M.roof, -3.8316, 1.1005, 1.57375, 1.395, .186, .961);
  for (let i = 0; i < 7; i++) B(M.trim, -4.43145 + i * .19995, 1.21675, 1.57375, .155, .0465, .93);
  packingRack(64, 3.5123, -.17, 1.6125);
  B(M.floor, 2.884, .15, 2.105, 1.80, .30, .70);
  // A compact can-seaming line adds readable life in the open central work bay.
  for (const dx of [-1.0, 1.0]) B(M.frame, -.35 + dx, .57, .29, .08, .90, .64);
  B(M.steel, -.35, 1.065, .29, 2.36, .09, .75);
  B(M.accent, -.35, 1.38, .10, .53, .56, .48);
  B(M.dark, -.35, 1.38, .352, .34, .26, .024);
  notice(1, -.35, 1.38, .369, .28, .16);
  for (const x of [-1.13, -.72, .22, .63]) {
    C(M.glass, x, 1.25, .41, .12, .28, 'y', 10);
    C(M.steel, x, 1.399, .41, .124, .018, 'y', 10);
    B(M.white, x, 1.25, .534, .13, .11, .012);
  }
  bench(.1, 1.72, .12, 1.25);
  bin(-4.75, 1.73);
  planter(4.70, 1.74, .12, .80);
  planter(1.25, 1.72, .12, .68);
}

function verifyEnvelope(row) {
  const ps = allParts().filter(p => !p.decal), lo = [0, 1, 2].map(k => Math.min(...ps.map(p => p.box.min[k]))),
    hi = [0, 1, 2].map(k => Math.max(...ps.map(p => p.box.max[k])));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(hi[k] - lo[k] - expected[k]) > .0001 || Math.abs(k === 1 ? lo[k] : hi[k] + lo[k]) > .0001)
      throw Error(`bld034 exact envelope: axis ${k}, min=${lo[k]}, max=${hi[k]}, expected size=${expected[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`bld034 point budget: ${points}`);
}

export default async function makeIndustry(row) {
  const type = Number(row.short.match(/mf-(\d+)/)?.[1]);
  if (type === 61 || type === 62) mill(row, type);
  else if (type === 63) meatPlant(row);
  else if (type === 64) cannery(row);
  else throw Error(`Not in bundle bld034: ${row.short}`);
  verifyEnvelope(row);
  return { materials: materials(type), textures: await textures(), bake: { strength: .15 } };
}
