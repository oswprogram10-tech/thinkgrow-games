// Four healthcare cut-aways. Keep the original 18 cm walls, rear roof strips,
// equipment locations and catalog envelope; the open front remains open.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, tileTexture, brickTexture, drawing } from '../../style.mjs';

const M = {
  wall: 0, inside: 1, ivory: 2, roof: 3, accent: 4, dark: 5, glass: 6,
  steel: 7, wood: 8, tile: 9, brick: 10, sign: 11, info: 12, butter: 13,
  peach: 14, green: 15, soil: 16, light: 17, mint: 18, linen: 19, carton: 20, art: 21,
};
const CONFIG = {
  209: { cx: .3193, width: 5.6, depth: 4.2, wallH: 2.5, accent: 'sky', soft: 'sky', subtitle: '건강검진 · 의료물품 지원', number: '21-9' },
  210: { cx: -.01085, width: 4.8, depth: 5.8, wallH: 2.2, accent: 'sage', soft: 'blush', subtitle: '상담 · 회복 · 마음 돌봄', number: '21-10' },
  231: { cx: .30785, width: 5.6, depth: 4.2, wallH: 2.5, accent: 'peach', soft: 'mint', subtitle: '편안한 일상 · 함께하는 돌봄', number: '23-1', hip: true },
  232: { cx: 0, width: 5.6, depth: 4.2, wallH: 2.5, accent: 'butter', soft: 'peach', subtitle: '우리 집처럼 · 따뜻한 돌봄', number: '23-2', hip: true },
};
const NAMES = ['이동건강검진차 지원기지', '정신건강복지센터', '노인요양시설', '공동생활형 소규모 요양집'];
const NUMBERS = [209, 210, 231, 232];
const LITTLE = { seg: 1, res: 8 };
const linear = (a) => [...a.map((v) => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), 1];
const rgb = (name) => linear(PALETTE[name]);
const hex = (name) => '#' + PALETTE[name].map((v) => v.toString(16).padStart(2, '0')).join('');

// The two atlases, floor, brick and wood textures are identical across the bundle.
// Large walls and the original opaque green glass are deliberately untextured.
async function makeTextures() {
  const signs = NAMES.map((name, i) => {
    const C = CONFIG[NUMBERS[i]];
    return `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${hex('ivory')}"/>
      <rect x="3" y="3" width="506" height="58" rx="5" fill="none" stroke="${hex('teal')}" stroke-width="3"/>
      <rect x="12" y="13" width="34" height="34" rx="9" fill="${hex(C.accent)}"/>
      <path d="M29 20v20m-10-10h20" stroke="${hex('teal')}" stroke-width="6"/>
      <text x="280" y="34" font-size="${name.length > 11 ? 29 : 33}" text-anchor="middle" fill="${hex('navy')}" textLength="428" lengthAdjust="spacingAndGlyphs">${name}</text>
      <text x="280" y="52" font-size="12" text-anchor="middle" fill="${hex('navy')}">${C.subtitle}</text></g>`;
  }).join('');
  const infoCells = [
    ...NUMBERS.map((n) => [CONFIG[n].number, '건강 · 돌봄', 'teal']),
    ['진료 안내', '09:00–18:00', 'ivory'], ['상담 중', '마음 쉼터', 'mint'], ['의료물품', '보관 · 정리', 'butter'], ['분리수거', '깨끗한 동네', 'sage'],
    ['응급', '구급함 +', 'peach'], ['검진', '접수 안내', 'sky'], ['돌봄 기록', '매일 확인', 'ivory'], ['손 소독', '함께 지켜요', 'mint'],
    ['편안한 하루', '봄 · 여름 · 가을', 'ivory'], ['차분히 쉬어요', '천천히 함께', 'butter'], ['마음 건강', '상담실', 'blush'], ['01 02 03', '정리함', 'sand'],
  ].map(([top, bottom, color], i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">
    <rect width="64" height="64" fill="${hex(color)}"/><rect x="2" y="2" width="60" height="60" rx="4" fill="none" stroke="${hex('ivory')}" stroke-width="2"/>
    <text x="32" y="28" font-size="${i < 4 ? 17 : 12}" text-anchor="middle" fill="${hex(i < 4 ? 'ivory' : 'navy')}">${top}</text>
    <text x="32" y="47" font-size="${bottom.length > 8 ? 7 : 9}" text-anchor="middle" fill="${hex(i < 4 ? 'ivory' : 'navy')}">${bottom}</text></g>`).join('');
  const pictures = [
    `<path d="M24 46h63l16 15v25H24z" fill="${hex('sky')}"/><path d="M69 46v20h29L83 51H69z" fill="${hex('ivory')}"/>
      <circle cx="43" cy="87" r="10" fill="${hex('navy')}"/><circle cx="88" cy="87" r="10" fill="${hex('navy')}"/>
      <path d="M47 55v20m-10-10h20" stroke="${hex('ivory')}" stroke-width="6"/><path d="M22 34h29l6-9 7 18 8-9h34" fill="none" stroke="${hex('teal')}" stroke-width="3"/>`,
    `<path d="M64 86C18 59 23 29 43 30q15-1 21 14 9-15 23-14c24 2 21 35-23 56" fill="${hex('blush')}"/>
      <path d="M58 82q-9-22-28-27m27 22q17-16 37-17" fill="none" stroke="${hex('teal')}" stroke-width="3"/>
      <ellipse cx="35" cy="60" rx="12" ry="5" transform="rotate(35 35 60)" fill="${hex('sage')}"/>
      <ellipse cx="84" cy="66" rx="12" ry="5" transform="rotate(-25 84 66)" fill="${hex('sage')}"/>`,
    `<path d="M64 64C31 47 43 22 56 35l8 9 8-9c16-14 30 12-8 29" fill="${hex('peach')}"/>
      <path d="M22 74q7-17 20-3l15 10h16l15-10q12-14 19 3L84 96H45z" fill="${hex('mint')}" stroke="${hex('teal')}" stroke-width="3"/>
      <path d="M36 76l19 11m39-11L75 87" stroke="${hex('ivory')}" stroke-width="3"/>`,
    `<path d="M30 61l34-29 34 29v34H30z" fill="${hex('butter')}"/><path d="M23 63l41-36 41 36" fill="none" stroke="${hex('teal')}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M64 83C39 67 49 51 58 61l6 6 6-6c13-10 21 9-6 22" fill="${hex('peach')}"/>
      <path d="M16 95h96" stroke="${hex('sage')}" stroke-width="5"/>`,
  ].map((picture, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})"><rect width="128" height="128" fill="${hex('ivory')}"/>
    <rect x="4" y="4" width="120" height="120" rx="9" fill="none" stroke="${hex(CONFIG[NUMBERS[i]].accent)}" stroke-width="5"/>
    ${picture}<text x="64" y="115" text-anchor="middle" font-size="11" fill="${hex('navy')}">${['찾아가는 건강검진', '마음이 쉬는 곳', '오늘도 편안하게', '함께하는 우리 집'][i]}</text></g>`).join('');
  return [
    await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(PALETTE.cream, { count: 4, grout: PALETTE.sand, size: 128 }),
    await brickTexture(PALETTE.peach, { rows: 8, mortar: PALETTE.cream, size: 128 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${signs}</g></svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${infoCells}</g></svg>`, 256, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${pictures}</g></svg>`, 256, 256),
  ];
}

function atlas(mat, x, y, z, w, h, facing, col, row, cols, rows) {
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = [col / cols, (row + 1) / rows, (col + 1) / cols, (row + 1) / rows, (col + 1) / cols, row / rows, col / cols, row / rows];
  return p;
}
function label(tile, x, y, z, w, h, facing = '+z') {
  return atlas(M.info, x, y, z, w, h, facing, tile % 4, Math.floor(tile / 4), 4, 4);
}
function bounds(p) {
  p.box = { min: [0, 1, 2].map((k) => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map((k) => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
}
function face(mat, points) {
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], length = Math.hypot(...n);
  const p = { material: mat, positions: points.flat(), normals: points.flatMap(() => n.map((v) => v / length)), uvs: points.flatMap((v) => [v[0], v[2]]), indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3] };
  bounds(p); allParts().push(p); return p;
}
function beam(mat, a, b, thickness) {
  const direction = b.map((v, k) => v - a[k]), length = Math.hypot(...direction), y = direction.map((v) => v / length);
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const raw = cross(y, Math.abs(y[2]) < .9 ? [0, 0, 1] : [1, 0, 0]), norm = Math.hypot(...raw), x = raw.map((v) => v / norm), z = cross(x, y);
  const p = box(mat, 0, 0, 0, thickness, length, thickness), mid = a.map((v, k) => (v + b[k]) / 2);
  for (let i = 0; i < p.positions.length; i += 3) {
    const v = p.positions.slice(i, i + 3), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { p.positions[i + k] = mid[k] + x[k] * v[0] + y[k] * v[1] + z[k] * v[2]; p.normals[i + k] = x[k] * n[0] + y[k] * n[1] + z[k] * n[2]; }
  }
  bounds(p); return p;
}

function shell(C) {
  const { cx, width: W, depth: D, wallH } = C, back = -.145 - D / 2, front = -.145 + D / 2, top = wallH + .12;
  box(M.tile, cx, .06, -.145, W, .12, D, { uv: 1.6 });
  box(M.brick, cx, .27, back + .09, W, .30, .18, { uv: 1.25 });
  box(M.wall, cx, (top + .42) / 2, back + .09, W, top - .42, .18);
  box(M.inside, cx, (top + .42) / 2, back + .186, W - .36, top - .42, .012);
  for (const s of [-1, 1]) {
    const x = cx + s * (W / 2 - .09);
    box(M.brick, x, .27, -.145, .18, .30, D, { uv: 1.25 });
    box(M.wall, x, (top + .42) / 2, -.145, .18, top - .42, D);
    box(M.inside, cx + s * (W / 2 - .186), (top + .42) / 2, -.055, .012, top - .42, D - .18);
    box(M.ivory, x, (top + .12) / 2, front + .004, .18, wallH, .008);
    // A skirting board and handrail on each retained side wall.
    box(M.wood, cx + s * (W / 2 - .204), .19, -.015, .025, .12, D - .36, { uv: .9 });
    box(M.wood, cx + s * (W / 2 - .222), .92, -.015, .045, .055, D - .40, { uv: .9 });
    for (const z of [back + .5, front - .38]) box(M.steel, cx + s * (W / 2 - .198), .92, z, .08, .036, .06);
  }
  box(M.wood, cx, .19, back + .207, W - .38, .12, .025, { uv: .9 });
  roof(C);
  windows(C);
  // Ceiling lights hang from the underside of the narrow roof, not thin air.
  for (const dx of [-1.12, 1.12]) {
    box(M.steel, cx + dx, top - .045, back + .92, .58, .09, .25);
    box(M.light, cx + dx, top - .095, back + .92, .51, .015, .19);
  }
}

function roof(C) {
  const { cx, width: W, depth: D, wallH, hip } = C, top = wallH + .12;
  const depth = D * .48, z = -.145 - D / 2 + depth / 2, width = W + .18;
  if (!hip) box(M.roof, cx, top + .08, z, width, .16, depth);
  else {
    // Exact original six-vertex hipped strip, including the half-length ridge.
    const a = [cx - width / 2, top, z + depth / 2], b = [cx + width / 2, top, z + depth / 2];
    const c = [cx + width / 2, top, z - depth / 2], d = [cx - width / 2, top, z - depth / 2];
    const e = [cx - width / 4, top + .45, z], f = [cx + width / 4, top + .45, z];
    face(M.roof, [a, b, f, e]); face(M.roof, [b, c, f]); face(M.roof, [c, d, e, f]); face(M.roof, [d, a, e]);
    // Thin underside closes only the source roof strip.
    face(M.roof, [d, c, b, a]);
    for (const side of [-1, 1]) {
      box(M.roof, cx, top, z + side * depth / 2, width, .12, .10);
      box(M.roof, cx + side * width / 2, top, z, .10, .12, depth);
    }
    box(M.roof, cx, top + .444, z, width / 2, .012, .065);
  }
  // Gutters and a rear pipe, all inside the original catalog envelope.
  const back = -.145 - D / 2;
  box(M.roof, cx, top - .035, back - .045, W - .18, .085, .085);
  cylinder(M.steel, cx + W / 2 - .28, (top + .045) / 2, back - .095, .030, top - .155, { seg: 8, res: 8 });
  for (const y of [.22, 1.18, top - .24]) box(M.ivory, cx + W / 2 - .28, y, back - .067, .11, .045, .12);
  box(M.steel, cx + W / 2 - .28, .085, back - .10, .06, .075, .17);
  // A low vent stays below the source's highest point.
  if (hip) {
    const x = cx + .92, ry = top + .25;
    box(M.steel, x, ry, z + .39, .25, .16, .25);
    box(M.ivory, x, ry + .09, z + .39, .32, .035, .32);
    for (const y of [ry - .035, ry + .02]) box(M.dark, x, y, z + .518, .19, .018, .006);
  } else {
    // Wall-mounted exhaust instead of raising the original flat silhouette.
    box(M.steel, cx + W / 2 - .76, top - .32, back - .075, .35, .27, .12);
    for (const y of [top - .40, top - .34, top - .28]) box(M.dark, cx + W / 2 - .76, y, back - .141, .27, .023, .012);
  }
}

function windows(C) {
  const { cx, width: W, depth: D, wallH } = C, back = -.145 - D / 2, y = wallH * .55 + .365;
  for (const dx of [-W * .23, 0, W * .23]) {
    const x = cx + dx;
    // Real frame bars leave an inset clean pane, preserving source green glass.
    box(M.glass, x, y, back - .117, .70, .60, .036);
    for (const s of [-1, 1]) {
      box(M.ivory, x + s * .3825, y, back - .07, .065, .73, .13);
      box(M.ivory, x, y + s * .3325, back - .07, .70, .065, .13);
    }
    box(M.ivory, x, y, back - .143, .035, .60, .024);
    box(M.ivory, x, y - .0475, back - .143, .70, .035, .024);
    box(M.ivory, x, y - .37, back - .13, .92, .07, .19);
    // Interior reveal, narrow curtains and books are visible from the cut-away.
    box(M.glass, x, y, back + .19, .70, .60, .012);
    for (const s of [-1, 1]) {
      box(M.ivory, x + s * .3825, y, back + .21, .065, .73, .075);
      box(M.linen, x + s * .295, y + .015, back + .255, .09, .57, .025);
    }
    box(M.ivory, x, y + .335, back + .21, .83, .06, .075);
    box(M.wood, x, y - .37, back + .25, .92, .07, .23, { uv: .9 });
    box(M.ivory, x, y, back + .23, .035, .60, .025);
    for (const [i, mat] of [M.butter, M.peach, M.mint].entries()) box(mat, x - .18 + i * .09, y - .28, back + .31, .065, .13 + i * .025, .10);
  }
}

function entrance(row, C, index) {
  const x = row.entrance.x, edge = row.d / 2;
  // The source trigger is 75 mm beyond the edge. Face it at its x-coordinate;
  // all geometry stays in the exact centered catalog envelope.
  box(M.brick, x, .0225, edge - .275, 1.50, .045, .55, { uv: 1.25 });
  box(M.ivory, x, .055, edge - .19, 1.12, .02, .34);
  box(M.ivory, x, .86, edge - .10, 1.01, 1.62, .08);
  box(M.roof, x, .82, edge - .045, .85, 1.50, .04);
  box(M.glass, x, 1.10, edge - .021, .66, .61, .008);
  for (const s of [-1, 1]) box(M.ivory, x + s * .35, 1.10, edge - .014, .028, .66, .012);
  for (const s of [-1, 1]) box(M.ivory, x, 1.10 + s * .32, edge - .014, .70, .028, .012);
  for (const dx of [-.255, 0, .255]) box(M.wood, x + dx, .37, edge - .017, .018, .45, .012);
  box(M.steel, x + .265, .77, edge - .008, .035, .24, .012);
  label(4, x, 1.10, edge - .008, .28, .21);
  box(M.roof, x, 1.75, edge - .25, 1.35, .10, .50);
  for (const dx of [-.50, -.25, 0, .25, .50]) box(M.ivory, x + dx, 1.802, edge - .25, .105, .004, .47);
  box(M.accent, x, 1.715, edge - .25, 1.32, .035, .47);
  box(M.light, x, 1.686, edge - .15, .46, .022, .13);
  for (const s of [-1, 1]) beam(M.ivory, [x + s * .47, 1.46, edge - .10], [x + s * .56, 1.70, edge - .40], .032);
  label(index, x, 1.75, edge - .0008, .31, .082);
  // Tactile dots are on the original compact doorstep, not a new paved plaza.
  for (const dx of [-.32, -.16, 0, .16, .32]) box(M.butter, x + dx, .047, edge - .075, .052, .004, .052);
}

function signage(C, index) {
  const y = C.wallH - .055, z = -.145 - C.depth / 2 + C.depth * .48;
  box(M.roof, C.cx + .15, y, z + .027, 3.52, .37, .075);
  atlas(M.sign, C.cx + .15, y, z + .069, 3.43, .33, '+z', 0, index, 1, 4);
  for (const dx of [-1.28, 1.58]) box(M.steel, C.cx + dx, C.wallH + .04, z + .015, .055, .17, .065);
  // A small projecting cross marks each healthcare facility from the rear.
  const back = -.145 - C.depth / 2;
  box(M.ivory, C.cx - C.width / 2 + .34, C.wallH - .23, back - .069, .38, .38, .10);
  box(M.peach, C.cx - C.width / 2 + .34, C.wallH - .23, back - .124, .085, .27, .018);
  box(M.peach, C.cx - C.width / 2 + .34, C.wallH - .23, back - .124, .27, .085, .018);
}

function plant(x, floor, z, scale = 1) {
  cylinder(M.peach, x, floor + .14 * scale, z, .14 * scale, .28 * scale, { seg: 8, res: 8 });
  cylinder(M.ivory, x, floor + .275 * scale, z, .153 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .296 * scale, z, .125 * scale, .008 * scale, { seg: 8, res: 8 });
  box(M.green, x, floor + .45 * scale, z, .035 * scale, .32 * scale, .035 * scale);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .3, dx = Math.cos(a), dz = Math.sin(a);
    const p = roundedBox(i % 2 ? M.mint : M.green, x + dx * .10 * scale, floor + (.43 + i * .045) * scale, z + dz * .10 * scale, .21 * scale, .08 * scale, .11 * scale, .035 * scale, LITTLE);
    transform(p, { rotY: -a * 180 / Math.PI, about: [x + dx * .10 * scale, floor + (.43 + i * .045) * scale, z + dz * .10 * scale] });
  }
}

function bench(x, floor, z, width = 1.10) {
  for (const dx of [-width * .37, width * .37]) {
    box(M.roof, x + dx, floor + .20, z, .065, .40, .33);
    box(M.roof, x + dx, floor + .54, z - .135, .055, .54, .055);
  }
  for (const dz of [-.11, 0, .11]) box(M.wood, x, floor + .43, z + dz, width, .065, .09, { uv: .8 });
  for (const y of [.64, .77]) box(M.wood, x, floor + y, z - .15, width, .09, .045, { uv: .8 });
}

function airConditioner(C) {
  const back = -.145 - C.depth / 2, x = C.cx + C.width / 2 - .64;
  box(M.ivory, x, .69, back - .086, .64, .43, .14);
  cylinder(M.steel, x - .12, .69, back - .164, .145, .025, { seg: 12, axis: 'z', res: 8 });
  for (const d of [-.09, -.045, 0, .045, .09]) box(M.ivory, x - .12 + d, .69, back - .182, .012, .255, .012);
  for (const y of [.58, .65, .72, .79]) box(M.dark, x + .19, y, back - .163, .13, .024, .012);
  for (const dx of [-.22, .22]) {
    box(M.steel, x + dx, .44, back - .02, .04, .07, .20);
    box(M.steel, x + dx, .53, back + .045, .04, .20, .04);
  }
  cylinder(M.ivory, x + .40, .66, back - .047, .023, .58, { seg: 8, res: 8 });
  box(M.ivory, x + .35, .96, back - .047, .15, .045, .047);
}

function neighborhood(row, C, index) {
  const right = C.cx + C.width / 2 - .25, front = -.145 + C.depth / 2;
  plant(right, .12, front - .18, .86);
  // Every street item sits on the retained floor slab.
  const bx = C.cx + (index === 0 ? -.10 : .76), binX = C.cx + (index === 0 ? .70 : 1.55);
  bench(bx, .12, front - .30, 1.04);
  box(M.accent, binX, .34, front - .30, .30, .44, .28);
  box(M.roof, binX, .57, front - .30, .32, .035, .30);
  box(M.dark, binX, .52, front - .151, .15, .05, .008);
  label(7, binX, .36, front - .152, .20, .20);
  airConditioner(C);
  const innerBack = -.145 - C.depth / 2 + .195;
  // Wall-mounted care notice and medicine cabinet leave the front completely open.
  box(M.wood, C.cx + 1.84, 1.30, innerBack + .045, .54, .70, .08, { uv: .7 });
  label(index === 1 ? 14 : 12, C.cx + 1.84, 1.30, innerBack + .09, .47, .63);
  box(M.ivory, C.cx - 1.92, 1.09, innerBack + .085, .44, .46, .16);
  label(8, C.cx - 1.92, 1.09, innerBack + .171, .35, .36);
  // Small disinfectant station fixed to the cut edge beside the doorway.
  const x = C.cx - C.width / 2 + .27;
  box(M.wood, x, 1.08, front - .08, .28, .045, .22);
  box(M.mint, x, 1.19, front - .06, .085, .17, .075);
  box(M.ivory, x, 1.29, front - .06, .045, .04, .045);
  box(M.ivory, x + .025, 1.315, front - .06, .08, .018, .018);
  box(M.ivory, x, .95, front - .035, .27, .20, .07);
  label(11, x, .95, front + .009, .24, .18);
  // One shared atlas gives each facility a different welcoming illustration.
  const side = C.cx + C.width / 2, posterZ = C.depth > 5 ? 1.32 : .91;
  box(M.wood, side + .0225, 1.60, posterZ, .045, .88, .78, { uv: .9 });
  atlas(M.art, side + .049, 1.60, posterZ, .72, .82, '+x', index % 2, Math.floor(index / 2), 2, 2);
  // A clock between the original rear windows is fixed to the retained wall.
  const clockX = C.cx + C.width * .115, clockY = C.wallH * .55 + .48, back = -.145 - C.depth / 2;
  cylinder(M.roof, clockX, clockY, back + .225, .123, .08, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.ivory, clockX, clockY, back + .271, .105, .012, { axis: 'z', seg: 12, res: 8 });
  box(M.roof, clockX, clockY + .025, back + .281, .012, .065, .008);
  box(M.roof, clockX + .025, clockY, back + .282, .06, .012, .010);
}

function monitor(x, y, z, width = .84) {
  box(M.roof, x, y, z, width, width * .59, .10);
  box(M.glass, x, y, z + .059, width - .11, width * .59 - .10, .018);
  // Physical monitor backing keeps the source glass clean; readable controls below.
  box(M.steel, x, y - width * .33, z - .005, .055, .16, .055);
  box(M.roof, x, y - width * .43, z + .035, .32, .035, .22);
  box(M.light, x + width * .37, y - width * .245, z + .056, .018, .018, .012);
}

function desk(x, z, width = 1.395, top = 1.2555) {
  roundedBox(M.wood, x, top - .06975, z, width, .1395, 1.054, .035, { ...LITTLE, uv: .9 });
  for (const dx of [-width * .40, width * .40]) box(M.roof, x + dx, top / 2 - .06975, z, .1085, top - .1395, .837);
  box(M.ivory, x + width * .28, top - .28, z + .25, width * .25, .24, .36);
  box(M.steel, x + width * .28, top - .28, z + .438, .12, .025, .02);
}

function chair(x, floor, z, mat = M.accent) {
  roundedBox(mat, x, floor + .43, z, .46, .10, .46, .03, LITTLE);
  roundedBox(mat, x, floor + .72, z - .19, .46, .46, .075, .03, LITTLE);
  for (const dx of [-.17, .17]) for (const dz of [-.16, .16]) box(M.wood, x + dx, floor + .20, z + dz, .035, .40, .035, { uv: .6 });
}

function screening(C, row) {
  // Original examination platform projects left of the shell.
  const x = -1.7639, z = .0125;
  roundedBox(M.ivory, x, .6355, z, 3.41, .341, 1.86, .035, LITTLE);
  for (const dx of [-1.395, 1.395]) box(M.roof, x + dx, .2325, z, .2325, .465, 1.395);
  // The two long original overhead rails stay thin and separate.
  for (const dz of [-.8525, .8525]) {
    cylinder(M.roof, x, 1.705, z + dz, .05425, 2.79, { seg: 8, res: 8, axis: 'x' });
    for (const dx of [-1.25, 1.25]) box(M.steel, x + dx, 1.25, z + dz, .035, .86, .035);
  }
  roundedBox(M.linen, x - .28, .87, z, 2.33, .12, 1.33, .035, LITTLE);
  roundedBox(M.ivory, x - 1.08, .96, z, .48, .12, .92, .04, LITTLE);
  box(M.accent, x + .45, .936, z, .65, .012, 1.31);
  // Main landmark: three-tier supply rack and nine labelled cartons.
  const sx = 2.2289, sz = -.2045;
  box(M.tile, sx, .19375, .338, 2.48, .3875, 2.015, { uv: 1.6 });
  for (const dx of [-1.085, 1.085]) box(M.roof, sx + dx, 1.27875, sz, .1085, 2.5575, .93);
  for (let tier = 0; tier < 3; tier++) {
    const y = .28675 + tier * .93;
    box(M.ivory, sx, y, sz, 2.17, .1085, .93);
    for (let i = 0; i < 3; i++) {
      const bx = sx + (i - 1) * .6076, by = .62 + tier * .93;
      box(i === 1 ? M.carton : M.butter, bx, by, sz, .5425, .527, .651);
      box(M.ivory, bx, by + .266, sz, .075, .005, .65);
      box(M.ivory, bx, by, sz + .329, .36, .25, .008);
      label(tier === 0 ? 8 : 6, bx, by, sz + .335, .31, .20);
    }
  }
  box(M.roof, sx, .50375, 1.268, 1.705, .2325, .62);
  for (const dx of [-.60, .60]) box(M.steel, sx + dx, .708, 1.268, .032, .18, .032);
  box(M.wood, sx, .81, 1.268, 1.65, .045, .59, { uv: .9 });
  label(9, sx, .505, 1.584, .63, .18);
  // ECG console and forms sit on the supply trolley.
  box(M.ivory, sx - .40, .93, 1.19, .39, .20, .32);
  box(M.glass, sx - .40, .97, 1.355, .27, .10, .012);
  box(M.ivory, sx + .24, .842, 1.27, .33, .018, .35);
  label(10, sx + .24, .854, 1.27, .29, .30, 'up');
}

function mentalHealth(C) {
  // Original left counseling booth; all source panels stay separate.
  const x = -1.79645, z = .0725;
  box(M.roof, x, .062, z, 2.325, .124, 1.86);
  box(M.mint, -2.95895, 1.054, z, .124, 1.86, 1.86);
  box(M.wall, x, 1.054, -.8575, 2.325, 1.86, .124);
  desk(x, z);
  monitor(x, 1.61975, -.2065, 1.1625);
  box(M.ivory, x + .29, 1.27, z + .22, .32, .025, .28);
  label(10, x + .29, 1.286, z + .22, .27, .24, 'up');
  chair(x, .124, 1.33, M.linen);
  label(14, x, 1.58, -.790, .43, .39);
  // The second desk and the two original long privacy sides.
  box(M.green, 1.62595, .093, .522, 2.79, .186, 2.17);
  desk(1.62595, .522);
  box(M.roof, 1.08345, 1.581, .522, .465, .62, .465);
  box(M.glass, 1.08345, 1.61, .763, .34, .39, .012);
  for (const x of [.54095, 2.71095]) {
    box(M.ivory, x, .651, .522, .279, .93, 1.705);
    box(M.wood, x, 1.13, .522, .29, .035, 1.705, { uv: .9 });
  }
  cylinder(M.wood, 2.09095, 1.395, .522, .31, .248, { seg: 10, res: 8 });
  box(M.ivory, 1.88, 1.54, .52, .18, .04, .22);
  box(M.butter, 2.19, 1.56, .49, .11, .08, .16);
  chair(1.62595, .186, 1.22, M.linen);
  // A calm reading corner in the long rear half of the source room.
  bench(C.cx + .55, .12, -1.40, 1.18);
  plant(C.cx - .70, .12, -1.66, .70);
}

function careBed(x, z) {
  box(M.roof, x, .6975, z, 1.1625, .279, 2.2475);
  roundedBox(M.ivory, x, .95325, z, 1.054, .1705, 2.046, .035, LITTLE);
  roundedBox(M.ivory, x, 1.12375, z - .6665, .868, .1705, .496, .045, LITTLE);
  // A neatly folded cover makes the original bed legible at street distance.
  roundedBox(M.linen, x, 1.054, z + .28, 1.03, .045, 1.20, .018, LITTLE);
  box(M.peach, x, 1.079, z + .79, 1.025, .008, .13);
  for (const dx of [-.465, .465]) for (const dz of [-.93, .93]) {
    box(M.roof, x + dx, .372, z + dz, .0775, .465, .0775);
    cylinder(M.dark, x + dx, .175, z + dz, .055, .035, { seg: 8, res: 8, axis: 'x' });
  }
  for (const dz of [-1.045, 1.045]) {
    box(M.wood, x, .94, z + dz, 1.12, .07, .045, { uv: .8 });
    for (const dx of [-.49, .49]) box(M.wood, x + dx, .88, z + dz, .04, .26, .04, { uv: .8 });
  }
  for (const dx of [-.53, .53]) {
    box(M.steel, x + dx, 1.07, z + .29, .024, .055, .91);
    for (const dz of [-.09, .68]) box(M.steel, x + dx, .99, z + dz, .024, .17, .024);
  }
}

function elderly(C) {
  const x = -1.7754;
  careBed(x, .0125);
  box(M.wall, -.84535, 1.1625, -.6075, .1395, 2.015, 1.085);
  box(M.wood, -.84535, 2.18, -.6075, .16, .035, 1.10, { uv: .8 });
  label(10, -.7695, 1.65, -.6075, .43, .51, '+x');
  // The original exterior chair becomes a clearly readable wheelchair.
  const wx = -2.78285, wz = .3225;
  roundedBox(M.linen, wx, .7905, wz, .93, .186, .93, .03, LITTLE);
  roundedBox(M.ivory, wx, 1.4105, -.0805, .93, 1.085, .155, .035, LITTLE);
  for (const dx of [-.372, .372]) {
    box(M.roof, wx + dx, .45725, wz, .06975, .5425, .775);
    cylinder(M.dark, wx + dx, .29, wz - .10, .29, .045, { seg: 12, res: 8, axis: 'x' });
    cylinder(M.steel, wx + dx + (dx < 0 ? -.027 : .027), .29, wz - .10, .22, .018, { seg: 12, res: 8, axis: 'x' });
    box(M.roof, wx + dx, 1.04, wz + .01, .065, .06, .69);
    box(M.steel, wx + dx, .955, wz + .25, .035, .17, .035);
  }
  box(M.steel, wx, .36, wz + .61, .66, .055, .20);
  // Original nursing desk and monitor, in the same position.
  desk(-.61285, .6325, .93);
  monitor(-.61285, 1.61975, .3535, 1.1625);
  label(10, -.61285, 1.273, .78, .35, .29, 'up');
  // A bedside cabinet and call button add small daily-life details.
  box(M.wood, .40, .43, -.48, .44, .62, .46, { uv: .9 });
  box(M.ivory, .40, .75, -.48, .47, .03, .49);
  box(M.steel, .40, .54, -.24, .14, .025, .018);
  box(M.mint, .40, .85, -.48, .10, .16, .09);
}

function smallHome(C) {
  careBed(-2.08325, .0125);
  // Keep the tiny home's single bed as the central feature, with domestic care.
  box(M.wood, -.95, .43, -.47, .44, .62, .44, { uv: .9 });
  box(M.ivory, -.95, .75, -.47, .47, .03, .47);
  box(M.steel, -.95, .55, -.241, .13, .025, .018);
  cylinder(M.ivory, -.95, .85, -.48, .075, .16, { seg: 8, res: 8 });
  box(M.butter, -.95, .952, -.48, .23, .07, .23);
  // A small dining table fits in the original empty right half of the room.
  roundedBox(M.wood, .56, .82, -.40, 1.02, .07, .78, .035, { ...LITTLE, uv: .9 });
  for (const dx of [-.35, .35]) for (const dz of [-.24, .24]) box(M.roof, .56 + dx, .45, -.40 + dz, .045, .67, .045);
  chair(.56, .12, .44, M.linen);
  box(M.ivory, .56, .864, -.40, .52, .018, .36);
  box(M.mint, .36, .93, -.43, .13, .11, .13);
  box(M.peach, .73, .91, -.40, .17, .07, .17);
  plant(1.62, .12, -.78, .82);
  // A low book cabinet against the retained back wall.
  const z = -.145 - C.depth / 2 + .40;
  box(M.wood, C.cx + .70, .43, z, 1.10, .62, .34, { uv: .9 });
  box(M.ivory, C.cx + .70, .43, z + .176, 1.00, .43, .012);
  for (let i = 0; i < 6; i++) box([M.mint, M.peach, M.butter][i % 3], C.cx + .35 + i * .13, .45, z + .205, .09, .31 + i % 2 * .05, .07);
  box(M.wood, C.cx + .70, .77, z, 1.14, .04, .37, { uv: .9 });
}

export default async function make(row) {
  const number = Number(row.short.match(/mf-(\d+)/)[1]), C = CONFIG[number];
  if (!C) throw Error(`Unexpected bld054 building: ${row.short}`);
  const index = NUMBERS.indexOf(number);
  shell(C);
  entrance(row, C, index);
  signage(C, index);
  if (number === 209) screening(C, row);
  if (number === 210) mentalHealth(C);
  if (number === 231) elderly(C);
  if (number === 232) smallHome(C);
  neighborhood(row, C, index);
  return {
    materials: [
      { name: 'Smooth warm cream render', color: rgb('cream') },
      { name: 'Light interior plaster', color: rgb('ivory') },
      { name: 'Ivory frames and equipment', color: rgb('ivory') },
      { name: 'Original form teal roof and frame', color: rgb('teal') },
      { name: 'Neighborhood accent', color: rgb(C.accent) },
      { name: 'Dark rubber and ventilation', color: rgb('charcoal') },
      { name: 'Original clean opaque mint glazing', color: [.3467, .624, .5583, 1] },
      { name: 'Matte steel brackets', color: rgb('steel') },
      { name: 'Shared oak joinery', texture: 0 },
      { name: 'Shared warm floor tiles', texture: 1 },
      { name: 'Shared peach brick plinth', texture: 2 },
      { name: 'Korean healthcare sign atlas', texture: 3 },
      { name: 'Care instructions and numbers atlas', texture: 4 },
      { name: 'Butter labels and household objects', color: rgb('butter') },
      { name: 'Peach pots and care accents', color: rgb('peach') },
      { name: 'Sage foliage', color: rgb('sage') },
      { name: 'Walnut potting soil', color: linear([150, 108, 78]) },
      { name: 'Warm light diffusers', color: rgb('butter') },
      { name: 'Mint medical details', color: rgb('mint') },
      { name: 'Soft domestic linen', color: rgb(C.soft) },
      { name: 'Sand supply cartons', color: rgb('sand') },
      { name: 'Shared neighborhood healthcare illustrations', texture: 5 },
    ],
    textures: await makeTextures(),
    bake: { strength: .15 },
  };
}
