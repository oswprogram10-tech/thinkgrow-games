// bld057: four healthcare dioramas, retaining the source shells, narrow rear
// roof strips, independent equipment, original support thicknesses and glass.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, tileTexture, brickTexture, drawing } from '../../style.mjs';

const M = { wall: 0, inside: 1, ivory: 2, roof: 3, accent: 4, dark: 5, glass: 6, steel: 7,
  wood: 8, tile: 9, brick: 10, signs: 11, info: 12, art: 13, butter: 14, peach: 15,
  mint: 16, green: 17, soil: 18, carton: 19, soft: 20, light: 21, coral: 22 };
const SOFT = { seg: 1, res: 8 };
const NUMBERS = [251, 252, 253, 254];
const CONFIG = {
  251: { cx: .07905, wallH: 2.5, accent: 'peach', soft: 'sky', name: '혈액원 처리·공급센터', sub: '검사 · 보관 · 안전한 공급', number: '25-1', signX: -.32, signW: 3.50 },
  252: { cx: -.3817, wallH: 2.5, accent: 'blush', soft: 'peach', name: '헌혈의집', sub: '당신의 따뜻한 나눔을 기다립니다', number: '25-2', signX: -.15, signW: 3.35 },
  253: { cx: .1139, wallH: 2.5, accent: 'sky', soft: 'mint', name: '인체조직은행', sub: '기증의 마음 · 생명을 잇는 보관', number: '25-3', signX: 1.05, signW: 2.80 },
  254: { cx: .2166, wallH: 2.15, accent: 'mint', soft: 'lilac', name: '제대혈은행', sub: '작은 시작 · 소중한 생명의 약속', number: '25-4', signX: 1.05, signW: 2.80 },
};
const linear = (color) => [...color.map((v) => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), 1];
const rgb = (name) => linear(PALETTE[name]);
const hex = (name) => '#' + PALETTE[name].map((v) => v.toString(16).padStart(2, '0')).join('');

// Every model embeds the same six small textures. Only the large Korean sign
// atlas uses 512 px; walls, roofs and glazing have clean, flat colours.
async function textures() {
  const signs = NUMBERS.map((number, i) => {
    const C = CONFIG[number];
    return `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${hex('ivory')}"/>
      <rect x="3" y="3" width="506" height="58" rx="6" fill="none" stroke="${hex('teal')}" stroke-width="3"/>
      <rect x="12" y="13" width="37" height="37" rx="10" fill="${hex(C.accent)}"/>
      <path d="M31 19v25m-12-12h24" stroke="${hex('clay')}" stroke-width="6"/>
      <text x="282" y="34" text-anchor="middle" font-size="${number === 251 ? 31 : 35}" fill="${hex('navy')}" textLength="${number === 251 ? 425 : number === 252 ? 240 : 330}" lengthAdjust="spacingAndGlyphs">${C.name}</text>
      <text x="282" y="52" text-anchor="middle" font-size="12" fill="${hex('navy')}">${C.sub}</text></g>`;
  }).join('');
  const cells = [
    ...NUMBERS.map((n) => [CONFIG[n].number, '생명 나눔', 'teal']),
    ['접수 안내', '09:00–18:00', 'ivory'], ['혈액 보관', '검사 완료', 'peach'], ['조직 보관', '기증 · 나눔', 'sky'], ['제대혈', '안전 보관', 'mint'],
    ['분리수거', '깨끗한 동네', 'sage'], ['손 소독', '함께 지켜요', 'ivory'], ['기증 기록', '매일 확인', 'butter'], ['헌혈 안내', '따뜻한 나눔', 'blush'],
    ['냉장 보관', '2–6 °C', 'sky'], ['보관 온도', '매일 점검', 'mint'], ['생명 나눔', '고맙습니다', 'ivory'], ['운반 준비', '안전 배송', 'sand'],
  ].map(([top, bottom, color], i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">
    <rect width="64" height="64" fill="${hex(color)}"/><rect x="2" y="2" width="60" height="60" rx="4" fill="none" stroke="${hex('ivory')}" stroke-width="2"/>
    <text x="32" y="28" text-anchor="middle" font-size="${i < 4 ? 18 : 12}" fill="${hex(i < 4 ? 'ivory' : 'navy')}">${top}</text>
    <text x="32" y="47" text-anchor="middle" font-size="10" fill="${hex(i < 4 ? 'ivory' : 'navy')}">${bottom}</text></g>`).join('');
  const pictures = [
    `<path d="M64 24C51 46 32 61 39 80c8 28 48 28 52 0C96 61 77 44 64 24" fill="${hex('clay')}"/>
      <path d="M64 55v28m-14-14h28" stroke="${hex('ivory')}" stroke-width="7"/>`,
    `<path d="M64 89C15 61 26 26 45 34l19 16 19-16c23-9 33 27-19 55" fill="${hex('blush')}"/>
      <path d="M18 72h26l8-15 12 28 12-24 8 11h26" fill="none" stroke="${hex('teal')}" stroke-width="4"/>`,
    `<path d="M32 82q13-34 34-48l28 22q-9 28-34 37z" fill="${hex('sky')}" stroke="${hex('teal')}" stroke-width="3"/>
      <path d="M44 76q21-24 40-28M51 60l9 15m3-27l9 16" fill="none" stroke="${hex('ivory')}" stroke-width="4"/>
      <path d="M18 98h91" stroke="${hex('sage')}" stroke-width="5"/>`,
    `<path d="M33 53q31-31 63 0v30q-30 26-63 0z" fill="${hex('mint')}"/>
      <circle cx="64" cy="47" r="17" fill="${hex('peach')}"/>
      <path d="M46 69q18 17 36 0M63 84q-17 9-9 17t19-2" fill="none" stroke="${hex('teal')}" stroke-width="4"/>`,
  ].map((picture, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})">
    <rect width="128" height="128" fill="${hex('ivory')}"/><rect x="4" y="4" width="120" height="120" rx="10" fill="none" stroke="${hex(CONFIG[NUMBERS[i]].accent)}" stroke-width="5"/>
    ${picture}<text x="64" y="116" text-anchor="middle" font-size="11" fill="${hex('navy')}">${['안전한 혈액 공급', '함께 나누는 생명', '소중한 기증의 마음', '생명의 첫 약속'][i]}</text></g>`).join('');
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${signs}</g></svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${cells}</g></svg>`, 256, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${pictures}</g></svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(PALETTE.cream, { count: 4, grout: PALETTE.sand, size: 128 }),
    await brickTexture(PALETTE.peach, { rows: 8, mortar: PALETTE.cream, size: 128 }),
  ];
}
function atlas(mat, x, y, z, w, h, facing, col, row, cols, rows) {
  const p = decal(mat, x, y, z, w, h, facing);
  const u0 = (col + .006) / cols, u1 = (col + .994) / cols, v0 = (row + .006) / rows, v1 = (row + .994) / rows;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return p;
}
const label = (tile, x, y, z, w, h, facing = '+z') => atlas(M.info, x, y, z, w, h, facing, tile % 4, Math.floor(tile / 4), 4, 4);
function updateBounds(part) {
  part.box = { min: [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
}
function beam(mat, a, b, thickness) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta), y = delta.map((v) => v / length);
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const raw = cross(y, Math.abs(y[2]) < .9 ? [0, 0, 1] : [1, 0, 0]), l = Math.hypot(...raw), x = raw.map((v) => v / l), z = cross(x, y);
  const part = box(mat, 0, 0, 0, thickness, length, thickness), middle = a.map((v, k) => (v + b[k]) / 2);
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { part.positions[i + k] = middle[k] + x[k] * p[0] + y[k] * p[1] + z[k] * p[2]; part.normals[i + k] = x[k] * n[0] + y[k] * n[1] + z[k] * n[2]; }
  }
  updateBounds(part); return part;
}

function shell(C) {
  const { cx, wallH } = C, top = wallH + .12, back = -2.245, front = 1.955;
  box(M.tile, cx, .06, -.145, 5.6, .12, 4.2, { uv: 1.6 });
  // The original U-shaped shell: 18 cm walls, no front wall and no new roof.
  box(M.brick, cx, .27, back + .09, 5.6, .30, .18, { uv: 1.2 });
  box(M.wall, cx, (top + .42) / 2, back + .09, 5.6, top - .42, .18);
  box(M.inside, cx, (top + .42) / 2, back + .184, 5.24, top - .42, .008);
  for (const s of [-1, 1]) {
    box(M.brick, cx + s * 2.71, .27, -.145, .18, .30, 4.2, { uv: 1.2 });
    box(M.wall, cx + s * 2.71, (top + .42) / 2, -.145, .18, top - .42, 4.2);
    box(M.inside, cx + s * 2.616, (top + .42) / 2, -.055, .008, top - .42, 4.02);
    box(M.ivory, cx + s * 2.71, (top + .12) / 2, front + .004, .18, wallH, .008);
    box(M.wood, cx + s * 2.604, .185, -.04, .025, .13, 3.97, { uv: .8 });
  }
  box(M.wood, cx, .185, -2.043, 5.20, .13, .025, { uv: .8 });
  box(M.roof, cx, top + .08, -1.237, 5.78, .16, 2.016);
  box(M.roof, cx, top - .025, -2.285, 5.45, .08, .08);
  // Drainpipe and wall vents fit below the retained roof silhouette.
  const px = cx + 2.47;
  cylinder(M.steel, px, (top + .04) / 2, -2.327, .028, top - .16, { seg: 8, res: 8 });
  for (const y of [.24, 1.08, top - .19]) box(M.ivory, px, y, -2.297, .11, .04, .13);
  box(M.steel, px, .075, -2.354, .056, .07, .16);
  box(M.steel, cx + 1.91, top - .23, -2.31, .33, .24, .13);
  for (const dy of [-.065, 0, .065]) box(M.dark, cx + 1.91, top - .23 + dy, -2.382, .25, .020, .012);
  for (const dx of [-1.12, 1.12]) {
    box(M.steel, cx + dx, top - .04, -1.05, .64, .08, .24);
    box(M.light, cx + dx, top - .086, -1.05, .56, .012, .18);
  }
  windows(C);
}

function windows(C) {
  const y = C.wallH * .55 + .365;
  for (const dx of [-1.288, 0, 1.288]) {
    const x = C.cx + dx;
    // Original clean opaque green glass. Four frame bars replace a solid
    // frame block, so the pane is exposed without any coincident surfaces.
    box(M.glass, x, y, -2.362, .70, .60, .036);
    for (const s of [-1, 1]) {
      box(M.ivory, x + s * .3825, y, -2.315, .065, .73, .075);
      box(M.ivory, x, y + s * .3325, -2.315, .70, .065, .075);
    }
    box(M.ivory, x, y, -2.388, .035, .60, .024);
    box(M.ivory, x, y - .0475, -2.388, .70, .035, .024);
    box(M.ivory, x, y - .37, -2.375, .92, .07, .19);
    // Corresponding interior reveal with curtains and small books.
    box(M.glass, x, y, -2.049, .70, .60, .016);
    for (const s of [-1, 1]) {
      box(M.ivory, x + s * .3825, y, -2.022, .065, .73, .06);
      box(M.soft, x + s * .285, y + .008, -2.001, .10, .57, .025);
    }
    box(M.ivory, x, y + .333, -2.022, .83, .065, .06);
    box(M.ivory, x, y, -2.008, .035, .60, .025);
    box(M.wood, x, y - .37, -1.98, .92, .07, .20, { uv: .8 });
    for (let i = 0; i < 3; i++) box([M.peach, M.butter, M.mint][i], x - .14 + i * .09, y - .27, -1.95, .065, .13, .10);
  }
}

function entry(row, C, index) {
  const x = row.entrance.x, edge = row.d / 2;
  // The catalog trigger is 75 mm beyond the bounding box. Keep its exact x
  // and normal; the door's front and the original compact step meet the edge.
  box(M.brick, x, .0225, edge - .275, 1.50, .045, .55, { uv: 1.2 });
  box(M.ivory, x, .055, edge - .20, 1.10, .02, .34);
  for (const s of [-1, 1]) box(M.ivory, x + s * .465, .855, edge - .10, .08, 1.62, .08);
  box(M.ivory, x, 1.625, edge - .10, .85, .08, .08);
  box(M.roof, x, .795, edge - .045, .85, 1.50, .06);
  box(M.glass, x, 1.11, edge - .009, .66, .61, .010);
  for (const s of [-1, 1]) {
    box(M.ivory, x + s * .345, 1.11, edge - .004, .025, .66, .008);
    box(M.ivory, x, 1.11 + s * .317, edge - .004, .665, .025, .008);
  }
  for (const dx of [-.255, 0, .255]) box(M.wood, x + dx, .39, edge - .010, .018, .49, .012);
  box(M.steel, x + .27, .79, edge - .005, .035, .24, .010);
  label(4, x, 1.11, edge - .002, .30, .22);
  box(M.roof, x, 1.75, edge - .25, 1.35, .10, .50);
  box(M.accent, x, 1.713, edge - .25, 1.32, .026, .48);
  for (const dx of [-.50, -.25, 0, .25, .50]) box(M.ivory, x + dx, 1.802, edge - .255, .105, .004, .47);
  box(M.light, x, 1.688, edge - .18, .46, .022, .14);
  for (const s of [-1, 1]) beam(M.ivory, [x + s * .45, 1.44, edge - .14], [x + s * .56, 1.70, edge - .44], .032);
  box(M.roof, x, 1.64, edge - .065, .38, .085, .08);
  box(M.steel, x, 1.688, edge - .065, .045, .028, .045);
  label(index, x, 1.64, edge - .020, .34, .075);
  for (const dx of [-.32, -.16, 0, .16, .32]) box(M.butter, x + dx, .047, edge - .075, .052, .004, .052);
}
function signage(C, index) {
  const y = C.wallH - .03;
  box(M.roof, C.signX, y, -.207, C.signW, .37, .075);
  atlas(M.signs, C.signX, y, -.1645, C.signW - .08, .33, '+z', 0, index, 1, 4);
  for (const dx of [-C.signW * .38, C.signW * .38]) box(M.steel, C.signX + dx, C.wallH + .045, -.252, .045, .16, .075);
  // A small medical emblem also identifies the retained rear wall.
  const x = C.cx - 2.33, y2 = C.wallH - .19;
  box(M.ivory, x, y2, -2.298, .36, .36, .10);
  box(M.coral, x, y2, -2.356, .075, .25, .016);
  box(M.coral, x, y2, -2.357, .25, .075, .018);
}
function plant(x, floor, z, scale = .8) {
  cylinder(M.peach, x, floor + .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.ivory, x, floor + .255 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .277 * scale, z, .125 * scale, .008 * scale, { seg: 8, res: 8 });
  box(M.green, x, floor + .42 * scale, z, .025 * scale, .30 * scale, .025 * scale);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, dx = Math.cos(a) * .085 * scale, dz = Math.sin(a) * .085 * scale;
    const p = roundedBox(i % 2 ? M.mint : M.green, x + dx, floor + (.39 + i * .048) * scale, z + dz, .22 * scale, .075 * scale, .10 * scale, .03 * scale, SOFT);
    transform(p, { rotY: -a * 180 / Math.PI, about: [x + dx, floor + (.39 + i * .048) * scale, z + dz] });
  }
}
function bench(x, floor, z, width = 1.04) {
  for (const dx of [-width * .37, width * .37]) {
    box(M.roof, x + dx, floor + .20, z, .06, .40, .32);
    box(M.roof, x + dx, floor + .54, z - .13, .05, .54, .05);
  }
  for (const dz of [-.105, 0, .105]) box(M.wood, x, floor + .43, z + dz, width, .06, .085, { uv: .8 });
  for (const y of [.64, .77]) box(M.wood, x, floor + y, z - .15, width, .09, .04, { uv: .8 });
}
function neighborhood(C, index) {
  const bx = index === 1 ? -.78 : index === 3 ? .55 : .05, z = 1.66;
  bench(bx, .12, z);
  box(M.accent, bx + .78, .34, z, .29, .44, .27);
  box(M.roof, bx + .78, .5775, z, .32, .035, .30);
  box(M.dark, bx + .78, .52, z + .142, .15, .045, .012);
  label(8, bx + .78, .35, z + .144, .20, .21);
  plant(C.cx + 2.43, .12, 1.70);
  // Wall-fixed poster, sanitizer shelf and rear outdoor AC unit.
  const side = C.cx + 2.8;
  if (index !== 1) {
    box(M.wood, side + .02, 1.54, .98, .04, .84, .74, { uv: .8 });
    atlas(M.art, side + .044, 1.54, .98, .68, .78, '+x', index % 2, Math.floor(index / 2), 2, 2);
  } else {
    box(M.wood, C.cx + 1.72, 1.45, -2.022, .65, .77, .05, { uv: .8 });
    atlas(M.art, C.cx + 1.72, 1.45, -1.992, .59, .71, '+z', 1, 0, 2, 2);
  }
  const sx = C.cx - 2.48;
  box(M.wood, sx, 1.04, 1.86, .28, .04, .19, { uv: .8 });
  box(M.mint, sx, 1.14, 1.88, .085, .16, .075);
  box(M.ivory, sx, 1.236, 1.88, .04, .035, .04);
  box(M.ivory, sx + .025, 1.26, 1.88, .08, .015, .015);
  box(M.ivory, sx, .91, 1.88, .28, .19, .06);
  label(9, sx, .91, 1.916, .24, .16);
  // AC housing touches the rear wall; brackets and pipe stay visible.
  const ax = C.cx + 2.12;
  box(M.ivory, ax, .70, -2.321, .64, .43, .15);
  cylinder(M.steel, ax - .12, .70, -2.405, .145, .020, { seg: 12, res: 8, axis: 'z' });
  for (const dx of [-.09, -.045, 0, .045, .09]) box(M.ivory, ax - .12 + dx, .70, -2.425, .011, .25, .014);
  for (const y of [.59, .66, .73, .80]) box(M.dark, ax + .19, y, -2.404, .13, .023, .012);
  for (const dx of [-.22, .22]) box(M.steel, ax + dx, .46, -2.32, .045, .06, .21);
  cylinder(M.ivory, ax + .38, .68, -2.29, .021, .57, { seg: 8, res: 8 });
  box(M.ivory, ax + .34, .98, -2.29, .13, .04, .043);
}

function desk(x, z, width = 1.395, floor = .124) {
  roundedBox(M.wood, x, 1.18575, z, width, .1395, 1.054, .032, { ...SOFT, uv: .9 });
  const dx = width === 1.395 ? .558 : .372;
  for (const s of [-1, 1]) {
    const foot = Array.isArray(floor) ? floor[s < 0 ? 0 : 1] : floor;
    box(M.roof, x + s * dx, (1.116 + foot) / 2, z, .1085, 1.116 - foot, .837);
  }
  box(M.ivory, x + width * .27, .99, z + .22, width * .27, .24, .37);
  box(M.steel, x + width * .27, .99, z + .412, .13, .023, .014);
  box(M.ivory, x + width * .25, 1.269, z + .27, .31, .027, .31);
  label(10, x + width * .25, 1.286, z + .27, .27, .27, 'up');
  box(M.steel, x - .26, 1.268, z + .29, .40, .025, .17);
  for (const ix of [-1, 0, 1]) for (const iz of [-1, 1]) box(M.ivory, x - .26 + ix * .105, 1.283, z + .29 + iz * .037, .075, .005, .044);
}
function monitor(x, z) {
  // The original screen and its substantial frame stay exactly the same size.
  box(M.roof, x, 1.61975, z - .279, 1.1625, .6975, .124);
  box(M.roof, x, 1.581, z - .211, .95, .485, .012);
  box(M.glass, x, 1.581, z - .186, .93, .465, .03875);
  box(M.steel, x, 1.26325, z - .27, .33, .0155, .19);
  box(M.light, x + .47, 1.319, z - .209, .022, .022, .016);
  for (let i = 0; i < 3; i++) box([M.mint, M.butter, M.coral][i], x - .45 + i * .06, 1.319, z - .209, .025, .018, .016);
}
function workstation(x, z, sideX, floorWidth = 2.325) {
  box(M.roof, x, .062, z, floorWidth, .124, 1.86);
  box(M.glass, sideX, 1.054, z, .124, 1.86, 1.86);
  box(M.wall, x, 1.054, z - .93, floorWidth, 1.86, .124);
  box(M.ivory, x, 1.054, z - .863, floorWidth - .10, 1.72, .010);
  desk(x, z); monitor(x, z);
  label(13, x + .56, 1.69, z - .853, .37, .29);
  box(M.accent, x - .40, 1.32, z + .30, .22, .13, .16);
  box(M.ivory, x - .40, 1.396, z + .30, .235, .022, .175);
}
function supplyRack(x, z, width, columnHeight, tile, platform = false, number = 0) {
  if (platform) box(M.tile, x, .19375, z + .5425, 2.48, .3875, 2.015, { uv: 1.6 });
  for (const s of [-1, 1]) {
    const base = platform ? .3875 : s < 0 ? 0 : .12;
    box(M.roof, x + s * width / 2, (columnHeight + base) / 2, z, .1085, columnHeight - base, .93);
  }
  for (let tier = 0; tier < 3; tier++) {
    const shelfY = platform && tier === 0 ? .44175 : .28675 + tier * .93, shelfTop = shelfY + .05425;
    box(M.ivory, x, shelfY, z, width, .1085, .93);
    for (let i = 0; i < 3; i++) {
      const bx = x + (i - 1) * width * .28, height = .5425, top = shelfTop + height;
      roundedBox(M.carton, bx, shelfTop + height / 2, z, .5425, height, .651, .012, SOFT);
      // Tape is below the carton top, so the source maximum height is exact.
      box(M.ivory, bx, top - .0015, z, .055, .003, .63);
      box(M.ivory, bx, shelfTop + .255, z + .330, .365, .25, .009);
      label(tile, bx, shelfTop + .255, z + .337, .32, .21);
      box(M.roof, bx + .18, shelfTop + .13, z + .332, .050, .030, .012);
    }
  }
  if (platform) {
    box(M.roof, x, .50375, z + 1.4725, 1.705, .2325, .62);
    for (const dx of [-.62, .62]) box(M.steel, x + dx, .72, z + 1.4725, .035, .20, .035);
    box(M.wood, x, .835, z + 1.4725, 1.67, .04, .59, { uv: .8 });
    box(M.ivory, x - .38, .99, z + 1.47, .44, .27, .35);
    box(M.accent, x - .38, 1.132, z + 1.47, .46, .025, .37);
    label(number === 254 ? 7 : 15, x - .38, .99, z + 1.651, .35, .21);
    box(M.ivory, x + .35, .869, z + 1.47, .37, .028, .33);
    label(10, x + .35, .888, z + 1.47, .31, .27, 'up');
  }
}
function donorChair(x, z, soft = M.soft) {
  roundedBox(soft, x, .7905, z, .93, .186, .93, .032, SOFT);
  roundedBox(M.ivory, x, 1.4105, z - .403, .93, 1.085, .155, .032, SOFT);
  box(soft, x, 1.48, z - .320, .72, .74, .018);
  for (const dx of [-.372, .372]) {
    box(M.roof, x + dx, .45725, z, .06975, .5425, .775);
    box(M.roof, x + dx, .15275, z, .06975, .0665, .775);
    box(M.steel, x + dx, .98, z + .05, .035, .25, .035);
    roundedBox(M.accent, x + dx, 1.115, z + .04, .12, .065, .55, .024, SOFT);
  }
}
function donorBed(x, z) {
  box(M.roof, x, .6975, z, 1.1625, .279, 2.2475);
  roundedBox(M.ivory, x, .95325, z, 1.054, .1705, 2.046, .035, SOFT);
  roundedBox(M.ivory, x, 1.12375, z - .6665, .868, .1705, .496, .045, SOFT);
  box(M.soft, x, 1.047, z + .30, 1.03, .017, 1.19);
  box(M.accent, x, 1.06, z + .79, 1.025, .009, .13);
  for (const dx of [-.465, .465]) for (const dz of [-.93, .93]) {
    box(M.roof, x + dx, .38125, z + dz, .0775, .4835, .0775);
    cylinder(M.dark, x + dx, .173, z + dz, .053, .034, { axis: 'x', seg: 8, res: 8 });
  }
  for (const dx of [-.53, .53]) {
    box(M.steel, x + dx, 1.10, z + .27, .028, .055, .90);
    for (const dz of [-.10, .66]) box(M.steel, x + dx, .995, z + dz, .028, .20, .028);
  }
}
function processing(row, C) {
  const left = -row.w / 2 + 1.2245;
  workstation(left, .0125, -row.w / 2 + .062);
  const right = row.w / 2 - 1.24;
  supplyRack(right, -.2045, 2.17, 2.5575, 5, true, 251);
  // Retain the distinct loading step in front of the rack.
  box(M.brick, C.cx + 1.568, .15, 1.955, 1.80, .30, .70, { uv: 1.2 });
  label(15, right, .506, 1.584, .68, .18);
}
function donation(row, C) {
  donorChair(-2.4649, .0125);
  donorChair(.5204, .648, M.accent);
  donorBed(1.5279, .338);
  // Original short privacy wall and outboard nursing desk remain independent.
  box(M.wall, 2.4579, 1.1625, -.282, .1395, 2.015, 1.085);
  box(M.wood, 2.4579, 2.178, -.282, .16, .016, 1.10, { uv: .8 });
  const deskX = row.w / 2 - .58125;
  desk(deskX, .958, .93, [.12, 0]); monitor(deskX, .958);
  // Blood bag and a small pump attach to the original privacy wall.
  box(M.ivory, 2.37065, 1.43, -.17, .035, .30, .27);
  box(M.glass, 2.34715, 1.45, -.17, .014, .18, .18);
  cylinder(M.steel, 2.32, 1.92, .34, .016, .50, { seg: 8, res: 8 });
  box(M.steel, 2.365, 1.90, .34, .10, .035, .045);
  beam(M.steel, [2.32, 2.15, .34], [2.15, 2.15, .34], .02);
  box(M.steel, 2.15, 2.1325, .34, .018, .035, .018);
  box(M.ivory, 2.15, 1.98, .34, .17, .27, .065);
  box(M.coral, 2.15, 1.95, .379, .12, .16, .012);
  beam(M.ivory, [2.15, 1.84, .34], [2.0579, 1.125, .40], .012);
  // A rear water station makes the donor waiting corner lived-in.
  box(M.ivory, C.cx - .40, .57, -1.70, .46, .90, .38);
  label(11, C.cx - .40, .67, -1.504, .33, .32);
  cylinder(M.glass, C.cx - .40, 1.16, -1.70, .14, .28, { seg: 10, res: 8 });
}
function tissue(row) {
  const rackX = -row.w / 2 + 1.21675;
  supplyRack(rackX, .0125, 2.325, 2.79, 6);
  const deskX = row.w / 2 - 1.1625;
  workstation(deskX, .338, deskX - 1.1625);
  box(M.ivory, deskX + .42, 1.34, .65, .29, .17, .23);
  label(6, deskX + .42, 1.34, .772, .22, .12);
}
function cordBlood(row, C) {
  const rackX = -row.w / 2 + 1.24;
  supplyRack(rackX, -.53, 2.17, 2.5575, 7, true, 254);
  // Two modest insulated vessels sit in the existing open right-hand room.
  // The original raised rack remains the tallest and most prominent feature.
  for (const x of [C.cx + .65, C.cx + 1.55]) {
    cylinder(M.steel, x, .60, -1.02, .28, .88, { seg: 12, res: 8 });
    cylinder(M.ivory, x, 1.058, -1.02, .30, .036, { seg: 12, res: 8 });
    cylinder(M.roof, x, 1.09, -1.02, .14, .03, { seg: 10, res: 8 });
    box(M.ivory, x, .75, -.733, .30, .26, .025);
    label(13, x, .75, -.715, .26, .22);
    for (const dx of [-.25, .25]) box(M.roof, x + dx, 1.00, -1.02, .055, .18, .055);
    box(M.roof, x, .14, -1.02, .54, .04, .54);
  }
}

export default async function make(row) {
  const number = Number(row.short.match(/mf-(\d+)/)[1]), C = { ...CONFIG[number] }, index = NUMBERS.indexOf(number);
  if (index < 0) throw Error(`Unexpected bld057 model: ${row.short}`);
  // Match rounded catalog values exactly without rescaling individual parts.
  if (number === 252) C.cx = -row.w / 2 + 2.89;
  if (number === 254) C.cx = row.w / 2 - 2.89;
  shell(C); entry(row, C, index); signage(C, index);
  if (number === 251) processing(row, C);
  if (number === 252) donation(row, C);
  if (number === 253) tissue(row);
  if (number === 254) cordBlood(row, C);
  neighborhood(C, index);
  return {
    materials: [
      { name: 'Flat warm cream render', color: rgb('cream') },
      { name: 'Light ivory interior plaster', color: rgb('ivory') },
      { name: 'Ivory frames and clinical equipment', color: rgb('ivory') },
      { name: 'Teal original roof strips and supports', color: rgb('teal') },
      { name: 'Distinct healthcare accent', color: rgb(C.accent) },
      { name: 'Charcoal rubber and ventilation', color: rgb('charcoal') },
      { name: 'Original flat opaque green glazing', color: [.34670, .62396, .55834, 1] },
      { name: 'Matte steel brackets and vessels', color: rgb('steel') },
      { name: 'Shared oak joinery', texture: 3 },
      { name: 'Shared cream tiled floor', texture: 4 },
      { name: 'Shared peach brick plinths', texture: 5 },
      { name: 'Shared Korean facility sign atlas', texture: 0 },
      { name: 'Shared room labels and address atlas', texture: 1 },
      { name: 'Shared illustrated healthcare posters', texture: 2 },
      { name: 'Butter supply cartons', color: rgb('butter') },
      { name: 'Peach plant pots', color: rgb('peach') },
      { name: 'Mint medical accessories', color: rgb('mint') },
      { name: 'Sage leaves', color: rgb('sage') },
      { name: 'Walnut potting soil', color: linear(WOODS.walnut.base) },
      { name: 'Warm golden archival cartons', color: rgb('brass') },
      { name: 'Soft clinical upholstery', color: rgb(C.soft) },
      { name: 'Warm canopy and ceiling lights', color: rgb('butter') },
      { name: 'Clay medical emblems', color: rgb('clay') },
    ],
    textures: await textures(),
    bake: { strength: .15 },
  };
}
