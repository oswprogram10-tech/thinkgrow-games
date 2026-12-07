// Athletics offices and rugby clubhouses: source envelopes, floors, roof profiles,
// window rhythm, 9 cm porch posts and B's four-post pergola are kept verbatim.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, brickTexture, drawing } from '../../style.mjs';

const M = {
  wall: 0, ivory: 1, roof: 2, accent: 3, glass: 4, stone: 5, dark: 6,
  wood: 7, brick: 8, sign: 9, info: 10, leaf: 11, pot: 12, soil: 13,
  metal: 14, light: 15, curtain: 16, butter: 17, peach: 18, sky: 19,
  canopy: 20, timber: 21,
};
const SMALL = { seg: 1, res: 10 };
const CYL = { seg: 8, res: 10 };
const linear = (c) => [...c.map((v) => { const x = v / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }), 1];
const color = (key) => linear(PALETTE[key]);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const hex = (key) => '#' + PALETTE[key].map((v) => v.toString(16).padStart(2, '0')).join('');

function config(row) {
  const rugby = row.short.includes('-05-'), large = row.short.includes('-b-');
  if (!rugby) return {
    ...row, rugby, large, index: large ? 1 : 0, width: row.w - .5,
    depth: row.d - 1.25, cz: -.375, top: large ? 4.48 : 2.98,
    floors: large ? 3 : 2, canopyWidth: (row.w - .5) * .6,
    wallColor: large ? mix(PALETTE.mint, PALETTE.ivory, .16) : PALETTE.cream,
    accentColor: large ? PALETTE.navy : PALETTE.teal,
    number: large ? '15-42' : '15-41',
  };
  return {
    ...row, rugby, large, index: large ? 3 : 2, width: row.w - (large ? .5 : .45),
    depth: large ? 4.076 : 4.3, cz: large ? -.5875 : -.39,
    top: large ? 3.13 : 2.53, floors: large ? 2 : 1,
    wallColor: large ? mix(PALETTE.clay, PALETTE.peach, .42) : PALETTE.brass,
    accentColor: large ? PALETTE.teal : PALETTE.navy,
    number: large ? '15-52' : '15-51',
  };
}

// Shared, deterministic atlases are embedded byte-for-byte in all four GLBs.
async function textures() {
  const titles = ['육상경기장 운영동', '육상경기장 운영동', '럭비경기장 클럽하우스', '럭비경기장 클럽하우스'];
  const subtitles = ['안내 · 기록 · 선수 지원', '경기 운영 · 기록실 · 대회 안내', '우리 동네 럭비 클럽 · 선수 휴게실', '함께 뛰는 럭비 · 클럽 라운지'];
  const signs = titles.map((title, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="512" height="64" fill="${hex(i % 2 ? 'navy' : 'teal')}"/>
    <rect x="3" y="3" width="506" height="58" rx="5" fill="none" stroke="${hex('ivory')}" stroke-width="2"/>
    ${i < 2 ? `<rect x="13" y="12" width="43" height="39" rx="18" fill="none" stroke="${hex('butter')}" stroke-width="3"/>
      <rect x="20" y="18" width="29" height="27" rx="12" fill="none" stroke="${hex('ivory')}" stroke-width="2"/>
      <path d="M27 20v24m9-25v26m9-22v19" stroke="${hex('ivory')}" stroke-width="1"/>` :
    `<ellipse cx="35" cy="32" rx="24" ry="14" transform="rotate(-26 35 32)" fill="${hex('butter')}"/>
      <path d="M24 37l22-11m-17 5l3 6m3-9l3 6m3-9l3 6" stroke="${hex('navy')}" stroke-width="2"/>`}
    <text x="285" y="32" text-anchor="middle" font-size="${i < 2 ? 32 : 28}" fill="${hex('ivory')}">${title}</text>
    <text x="285" y="51" text-anchor="middle" font-size="12" fill="${hex('cream')}">${subtitles[i]}</text></g>`).join('');
  const cells = [
    ['15-41', '경기장길', 'teal'], ['15-42', '경기장길', 'navy'], ['15-51', '클럽하우스', 'teal'], ['15-52', '클럽하우스', 'navy'],
    ['이용 안내', '09:00–18:00', 'ivory'], ['운영 중', '어서 오세요', 'butter'], ['분리수거', '깨끗한 운동장', 'mint'], ['선수 출입', '안전한 경기', 'sky'],
    ['경기 일정', '토·일 10:00', 'cream'], ['럭비 클럽', '함께 뛰어요', 'peach'], ['기록실', '기록 · 안내', 'sky'], ['용품 반납', '정리해 주세요', 'sage'],
  ].map(([a, b, c], i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">
    <rect width="64" height="64" fill="${hex(c)}"/><rect x="3" y="3" width="58" height="58" rx="4" fill="none" stroke="${hex(i < 4 ? 'ivory' : 'teal')}" stroke-width="2"/>
    <text x="32" y="29" text-anchor="middle" font-size="${i < 4 ? 18 : 12}" fill="${hex(i < 4 ? 'ivory' : 'navy')}">${a}</text>
    <text x="32" y="48" text-anchor="middle" font-size="9" fill="${hex(i < 4 ? 'ivory' : 'navy')}">${b}</text></g>`).join('');
  const interiors = [0, 1].map((v) => `<g transform="translate(${v * 64} 192)">
    <rect width="64" height="64" fill="#9bcbbd"/><path d="M0 51h64v9H0z" fill="${hex('sand')}"/>
    <path d="M5 22h8v29H5z" fill="${hex('peach')}"/><path d="M15 16h8v35h-8z" fill="${hex('butter')}"/>
    <path d="M25 25h7v26h-7z" fill="${hex(v ? 'lilac' : 'sky')}"/>
    <path d="M7 27h4m7-6h3m6 9h3" stroke="${hex('ivory')}" stroke-width="2"/>
    ${v ? `<path d="M38 43h19v8H38z" fill="${hex('ivory')}"/><path d="M48 42V24m0 11q-13-13-13-3 0 8 13 7m0-11q13-12 13-2 0 8-13 7" stroke="${hex('sage')}" stroke-width="4" fill="none"/>` :
    `<path d="M39 36h15v15H39z" fill="${hex('ivory')}"/><path d="M54 39q10-1 5 7h-5" stroke="${hex('ivory')}" stroke-width="3" fill="none"/>`}</g>`).join('');
  const emblems = `<g transform="translate(128 192)"><rect width="64" height="64" fill="${hex('teal')}"/>
    <circle cx="32" cy="32" r="23" fill="none" stroke="${hex('butter')}" stroke-width="3"/>
    <path d="M17 34h30M23 27h18M29 18v29" stroke="${hex('ivory')}" stroke-width="3"/></g>
    <g transform="translate(192 192)"><rect width="64" height="64" fill="${hex('navy')}"/>
    <ellipse cx="32" cy="32" rx="25" ry="15" transform="rotate(-30 32 32)" fill="${hex('butter')}"/>
    <path d="M20 39l23-14m-17 6l5 8m2-13l5 8" stroke="${hex('navy')}" stroke-width="2"/></g>`;
  return [
    await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(PALETTE.peach, { size: 128, rows: 8, mortar: PALETTE.cream }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${signs}</g></svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${cells}${interiors}${emblems}</g></svg>`, 256, 256),
  ];
}

function atlas(mat, x, y, z, w, h, facing, col, row, cols, rows) {
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = [col / cols, (row + 1) / rows, (col + 1) / cols, (row + 1) / rows, (col + 1) / cols, row / rows, col / cols, row / rows];
  return p;
}

function face(mat, points) {
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = Math.hypot(...n);
  const p = { material: mat, positions: points.flat(), normals: points.flatMap(() => n.map((v) => v / len)), uvs: points.flatMap((v) => [v[0], v[2]]), indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3] };
  p.box = { min: [0, 1, 2].map((k) => Math.min(...points.map((v) => v[k]))), max: [0, 1, 2].map((k) => Math.max(...points.map((v) => v[k]))) };
  allParts().push(p); return p;
}

function hip(width, depth, cz, eave, ridge) {
  const a = [-width / 2, eave, cz + depth / 2], b = [width / 2, eave, cz + depth / 2];
  const c = [width / 2, eave, cz - depth / 2], d = [-width / 2, eave, cz - depth / 2];
  const l = [-width / 4, ridge, cz], r = [width / 4, ridge, cz];
  face(M.roof, [a, b, r, l]); face(M.roof, [b, c, r]); face(M.roof, [c, d, l, r]); face(M.roof, [d, a, l]);
}

function gable(width, depth, cz, eave, ridge, capTop) {
  const a = [-width / 2, eave, cz + depth / 2], b = [width / 2, eave, cz + depth / 2];
  const c = [width / 2, eave, cz - depth / 2], d = [-width / 2, eave, cz - depth / 2];
  const l = [-width / 2, ridge, cz], r = [width / 2, ridge, cz];
  face(M.roof, [a, b, r, l]); face(M.roof, [c, d, l, r]);
  face(M.roof, [d, a, l]); face(M.roof, [b, c, r]);
  for (const s of [-1, 1]) box(M.roof, 0, eave - .05, cz + s * depth / 2, width, .12, .09);
  if (capTop) {
    // Same 10 cm ridge cap and exact source high point.
    face(M.roof, [[-width / 2, ridge - .018, cz - .05], [width / 2, ridge - .018, cz - .05], [width / 2, capTop, cz], [-width / 2, capTop, cz]]);
    face(M.roof, [[width / 2, ridge - .018, cz + .05], [-width / 2, ridge - .018, cz + .05], [-width / 2, capTop, cz], [width / 2, capTop, cz]]);
  }
}

function facades(C) {
  return {
    front: { x: 0, z: C.cz + C.depth / 2, nx: 0, nz: 1, facing: '+z' },
    back: { x: 0, z: C.cz - C.depth / 2, nx: 0, nz: -1, facing: '-z' },
    right: { x: C.width / 2, z: C.cz, nx: 1, nz: 0, facing: '+x' },
    left: { x: -C.width / 2, z: C.cz, nx: -1, nz: 0, facing: '-x' },
  };
}
const position = (F, u, y, out) => [F.x + F.nz * u + F.nx * out, y, F.z - F.nx * u + F.nz * out];
function panel(F, mat, u, y, out, w, h, d) {
  const [x, py, z] = position(F, u, y, out);
  return box(mat, x, py, z, F.nx ? d : w, h, F.nx ? w : d);
}
function picture(F, mat, u, y, out, w, h, tile) {
  const p = position(F, u, y, out);
  return atlas(mat, ...p, w, h, F.facing, tile % 4, Math.floor(tile / 4), 4, 4);
}

function window(F, u, y, w, h, interior = 0) {
  const frame = .065;
  // Four real frame bars; the clean original green pane is inset behind them.
  for (const s of [-1, 1]) {
    panel(F, M.ivory, u + s * (w / 2 + frame / 2), y, .040, frame, h + frame * 2, .095);
    panel(F, M.ivory, u, y + s * (h / 2 + frame / 2), .040, w, frame, .095);
  }
  const p = position(F, u, y, .061);
  decal(M.glass, ...p, w, h, F.facing);
  panel(F, M.ivory, u, y, .106, .035, h, .024);
  panel(F, M.ivory, u, y - .0475, .106, w, .035, .024);
  panel(F, M.ivory, u, y - h / 2 - .07, .09, w + .22, .07, .19);
  // Curtain edges and a narrow shelf appear within the glazing reveal, behind
  // the projecting mullions. The broad pane remains a flat, untextured color.
  for (const s of [-1, 1]) panel(F, M.curtain, u + s * (w / 2 - .035), y + .015, .066, .055, h - .05, .005);
  picture(F, M.info, u - .035, y - h / 2 + .11, .071, w - .16, .15, 12 + interior % 2);
}

function windows(C, F) {
  const floorHeight = (C.top - .18) / C.floors;
  for (let level = 0; level < C.floors; level++) {
    const frontH = C.rugby && !C.large ? .78 : floorHeight * .5;
    const h = Math.max(.7, frontH), y = .795 + h / 2 + level * floorHeight;
    for (const s of [-1, 1]) window(F.front, s * C.width * .28, y, .64, h, level + (s > 0 ? 1 : 0));
    for (const side of [F.right, F.left]) for (const s of [-1, 1]) {
      window(side, s * C.depth * .27, 1.145 + level * floorHeight, .6, .7, level + (s > 0 ? 1 : 0));
    }
  }
  for (const s of [-1, 1]) window(F.back, s * C.width * .25, 1.22, .6, .65, s > 0 ? 1 : 0);
}

function shell(C, F) {
  // An original-sized foundation, not a surrounding pavement.
  box(M.stone, 0, .09, C.cz, C.width + .15, .18, C.depth + .15);
  box(M.wall, 0, (C.top + .18) / 2, C.cz, C.width, C.top - .18, C.depth);
  // A low brick plinth and restrained corner quoins leave the main walls flat.
  for (const name of ['front', 'back']) panel(F[name], M.brick, 0, .335, .014, C.width, .31, .028);
  for (const name of ['right', 'left']) panel(F[name], M.brick, 0, .335, .014, C.depth, .31, .028);
  for (const side of ['front', 'back']) for (const s of [-1, 1]) {
    panel(F[side], M.ivory, s * (C.width / 2 - .055), (C.top + .49) / 2, .017, .11, C.top - .49, .034);
  }
  for (let floor = 1; floor < C.floors; floor++) {
    const y = .18 + (C.top - .18) * floor / C.floors;
    for (const name of ['front', 'back']) panel(F[name], M.ivory, 0, y + .018, .017, C.width, .065, .034);
    for (const name of ['right', 'left']) panel(F[name], M.ivory, 0, y + .018, .017, C.depth, .065, .034);
  }
}

function roof(C) {
  if (!C.rugby && C.large) {
    const width = C.width + .4, depth = C.depth + .4;
    box(M.roof, 0, 4.545, C.cz, width, .13, depth);
    for (const s of [-1, 1]) {
      box(M.ivory, s * width / 2, 4.62, C.cz, .1, .28, depth);
      box(M.ivory, 0, 4.62, C.cz + s * depth / 2, width, .28, .1);
    }
    // Preserve the source rooftop ventilator's exact half-metre height.
    const x = C.width * .3, z = C.cz - C.depth * .2;
    box(M.ivory, x, 4.95, z, .9, .5, .585);
    box(M.dark, x, 4.95, z + .3005, .74, .37, .016);
    for (let i = 0; i < 4; i++) box(M.metal, x, 4.8 + i * .1066667, z + .322, .72, .04, .03);
    // Feet bridge the source's gap above the flat roof.
    for (const s of [-1, 1]) box(M.metal, x + s * .28, 4.655, z, .08, .09, .45);
    return;
  }
  if (C.rugby && !C.large) {
    gable(7.2, 4.7, C.cz, 2.53, 3.83, C.h);
  } else {
    const width = C.width + .4, depth = C.depth + .4;
    hip(width, depth, C.cz, C.top, C.h);
    for (const s of [-1, 1]) {
      box(M.roof, 0, C.top, C.cz + s * depth / 2, width, .12, .1);
      box(M.roof, s * width / 2, C.top, C.cz, .1, .12, depth);
    }
  }
  // The vent's four lower edges follow the actual slope. A level box here
  // would leave one edge in the roof and the opposite edge above it.
  const z = C.cz - .88, depth = C.rugby && !C.large ? 4.7 : C.depth + .4;
  const ridge = C.rugby && !C.large ? 3.83 : C.h, slope = (ridge - C.top) / (depth / 2);
  const front = z + .155, back = z - .155;
  const frontY = ridge - slope * Math.abs(front - C.cz), backY = ridge - slope * Math.abs(back - C.cz);
  const cap = frontY + .09, a = [-.75, frontY, front], b = [-.45, frontY, front];
  const c = [-.45, backY, back], d = [-.75, backY, back];
  face(M.metal, [a, b, [-.45, cap, front], [-.75, cap, front]]);
  face(M.metal, [b, c, [-.45, cap, back], [-.45, cap, front]]);
  face(M.metal, [c, d, [-.75, cap, back], [-.45, cap, back]]);
  face(M.metal, [d, a, [-.75, cap, front], [-.75, cap, back]]);
  box(M.ivory, -.6, cap + .0175, z, .36, .035, .37);
  for (const dy of [.035, .075]) box(M.dark, -.6, backY + dy, back - .005, .23, .018, .01);
}

function canopy(C, F) {
  if (!C.rugby) {
    const z = F.front.z + .5;
    box(M.canopy, 0, 2.165, z, C.canopyWidth, .13, 1);
    // The source canopy is cantilevered: its braces remain attached to the wall.
    for (const s of [-1, 1]) {
      panel(F.front, M.accent, s * (C.canopyWidth / 2 - .16), 1.99, .0225, .045, .32, .045);
      panel(F.front, M.accent, s * (C.canopyWidth / 2 - .16), 2.09, .19, .045, .045, .38);
    }
    panel(F.front, M.ivory, 0, 2.15, .997, C.canopyWidth - .04, .045, .006);
    return;
  }
  const z = F.front.z + .45, width = C.large ? 7.91 : 7.25;
  box(M.wood, 0, .115, z, C.width + .25, .13, .9, { uv: .9 });
  gable(width, 1.06, z, 2.08, 2.43, 2.4983);
  for (const s of [-1, 1]) {
    const x = s * (C.width / 2 + .025);
    box(M.timber, x, 1.13, z + .37, .09, 1.9, .09);
    box(M.metal, x, .205, z + .37, .105, .05, .105);
    box(M.timber, x, 2.04, z + .18, .09, .08, .44);
  }
  if (C.large) {
    // Original four-post pergola projects 40 cm beyond the porch, left of entry.
    for (const x of [-3.73, -.746]) for (const dz of [.05, 1.35]) {
      box(M.timber, x, 1.075, F.front.z + dz, .09, 2.15, .09);
    }
    for (let i = 0; i < 7; i++) {
      box(M.timber, -3.73 + i * .497333333333, 2.195, F.front.z + .7, .065, .09, 1.45);
    }
  }
}

function door(C, F) {
  const leaf = C.rugby ? F.front.z + .125 : C.entrance.z;
  const D = { ...F.front, z: leaf };
  panel(D, M.ivory, 0, .94, -.065, .88, 1.52, .08);
  panel(D, M.accent, 0, .88, -.015, .72, 1.4, .06);
  for (const u of [-.216, 0, .216]) panel(D, M.wood, u, .88, .025, .018, 1.2, .012);
  panel(D, M.metal, .23, .94, .06, .035, .25, .035);
  for (const y of [.85, 1.03]) panel(D, M.metal, .23, y, .044, .045, .025, .045);
  if (!C.rugby) {
    box(M.stone, 0, .04, leaf + .08, .9, .08, .28);
    box(M.stone, 0, .1, leaf + .20, .9, .08, .28);
  } else {
    // A central approach on the existing porch; the original sheltered door
    // stays at the wall even when a catalog entrance denotes the outer porch.
    box(M.stone, 0, .045, Math.min(F.front.z + .97, C.d / 2 - .11), .94, .09, .22);
  }
  picture(D, M.info, 0, 1.43, .035, .23, .15, 5);
  panel(F.front, M.accent, .65, 1.72, .06, .19, .07, .14);
  panel(F.front, M.light, .65, 1.66, .13, .14, .10, .07);
  panel(F.front, M.roof, .65, 1.73, .13, .22, .04, .15);
  // Number and opening-hours plates sit several millimetres ahead of backing.
  panel(F.front, M.ivory, -.67, 1.53, .0275, .30, .27, .055);
  picture(F.front, M.info, -.67, 1.53, .061, .27, .24, C.index);
  panel(F.front, M.wood, 1.02, 1.16, .0325, .33, .43, .065);
  picture(F.front, M.info, 1.02, 1.16, .071, .30, .39, 4);
  // Small mailbox beside the entrance.
  panel(F.front, M.accent, -.7, .83, .08, .27, .25, .16);
  panel(F.front, M.dark, -.7, .89, .165, .19, .025, .012);
}

function signs(C, F) {
  // Same sign location above the source's door. Rugby also gets a fascia sign,
  // since its shallow full-width roof hides the original wall board at eye level.
  const y = C.rugby ? 2.075 : 2.425, w = C.rugby ? 1.8 : 2.44;
  for (const u of [-w * .34, w * .34]) panel(F.front, M.metal, u, y, .028, .06, .16, .056);
  panel(F.front, M.accent, 0, y, .098, w, C.rugby ? .75 : .37, .09);
  const p = position(F.front, 0, y, .149);
  atlas(M.sign, ...p, w - .035, C.rugby ? .26 : .32, '+z', 0, C.index, 1, 4);
  if (C.rugby) {
    const z = F.front.z + .98, x = C.large ? .80 : 0, width = C.large ? 2.8 : 2.94;
    // Two brackets touch the front eave; the board does not float above it.
    for (const dx of [-1.04, 1.04]) box(M.metal, x + dx, 1.966, z - .035, .035, .15, .10);
    box(M.accent, x, 1.805, z, width, .30, .065);
    atlas(M.sign, x, 1.805, z + .037, width - .05, .27, '+z', 0, C.index, 1, 4);
  }
}

function planter(x, z, base = 0, flowers = false) {
  roundedBox(M.pot, x, base + .15, z, .36, .30, .32, .025, SMALL);
  box(M.soil, x, base + .297, z, .29, .012, .25);
  for (const [dx, dz, height] of [[-.09, -.035, .21], [.065, .035, .29], [.02, -.07, .20]]) {
    box(M.leaf, x + dx, base + .30 + height / 2, z + dz, .018, height, .018);
    const p = roundedBox(M.leaf, x + dx, base + .30 + height, z + dz, .18, .13, .13, .04, SMALL);
    transform(p, { rotZ: dx > 0 ? -20 : 24, about: [x + dx, base + .30 + height, z + dz] });
    if (flowers) box(M.peach, x + dx, base + .37 + height, z + dz, .10, .065, .09);
  }
}

function bench(x, z, base = 0, wide = 1.12) {
  for (const s of [-1, 1]) {
    box(M.accent, x + s * (wide / 2 - .13), base + .22, z, .055, .44, .32);
    box(M.accent, x + s * (wide / 2 - .13), base + .58, z - .16, .04, .37, .04);
  }
  for (const dz of [-.11, 0, .11]) box(M.wood, x, base + .46, z + dz, wide, .045, .09, { uv: .7 });
  for (const y of [.64, .76]) box(M.wood, x, base + y, z - .165, wide, .09, .035, { uv: .7 });
}

function utilities(C, F) {
  const B = F.back;
  // A usable back door with full frame, a separate leaf, handle, light and step.
  panel(B, M.ivory, 0, .94, .045, .82, 1.52, .09);
  panel(B, M.accent, 0, .91, .101, .67, 1.4, .036);
  panel(B, M.metal, -.22, .94, .136, .035, .19, .035);
  panel(B, M.stone, 0, .055, .12, .98, .11, .24);
  panel(B, M.ivory, 0, 1.77, .08, .28, .07, .16);
  panel(B, M.light, 0, 1.728, .11, .19, .025, .10);
  picture(B, M.info, 0, 1.37, .123, .25, .19, 7);
  // Outdoor AC unit on brackets, located between the source rear windows.
  const u = C.width * .335, y = C.large ? 2.62 : 2.02;
  for (const du of [-.27, .27]) {
    panel(B, M.metal, u + du, y - .23, .12, .045, .045, .24);
    panel(B, M.metal, u + du, y - .12, .018, .045, .25, .035);
  }
  panel(B, M.ivory, u, y, .115, .75, .45, .20);
  panel(B, M.dark, u - .13, y, .224, .30, .31, .014);
  const [fx, fy, fz] = position(B, u - .13, y, .231);
  cylinder(M.metal, fx, fy, fz, .13, .012, { axis: 'z', seg: 12, res: 10 });
  panel(B, M.dark, u - .13, y, .240, .027, .22, .006);
  panel(B, M.dark, u - .13, y, .240, .22, .027, .006);
  for (const dy of [-.11, -.04, .03, .10]) panel(B, M.metal, u + .23, y + dy, .230, .15, .025, .016);
  // Pipes are seated against the wall with clamps, and end at a splash block.
  for (const s of [-1, 1]) {
    const u = s * (C.width / 2 - .18), top = C.top - .06;
    panel(B, M.metal, u, (top + .14) / 2, .055, .055, top - .14, .055);
    for (const cy of [.33, C.top * .52, C.top - .22]) panel(B, M.ivory, u, cy, .04, .11, .038, .095);
    panel(B, M.metal, u, .15, .11, .055, .055, .15);
    panel(B, M.stone, u, .045, .12, .16, .09, .23);
    panel(B, M.metal, u, top, .14, .055, .055, .20);
  }
  // Recycling bins: separate hinged lids and visible paper slots.
  for (let i = 0; i < 2; i++) {
    const u = -C.width * .32 + i * .36;
    panel(B, i ? M.sky : M.leaf, u, .30, .12, .30, .6, .22);
    panel(B, M.ivory, u, .62, .12, .33, .055, .24);
    panel(B, M.dark, u, .50, .237, .17, .045, .012);
    picture(B, M.info, u, .31, .243, .20, .20, 6);
  }
  // An equipment notice board on the side keeps the building's sports role clear.
  panel(F.right, M.accent, 0, 1.42, .045, .57, .59, .09);
  picture(F.right, M.info, 0, 1.42, .097, .50, .52, C.rugby ? 9 : 10);
}

function street(C, F) {
  const z = F.front.z + (C.rugby ? .53 : .49), base = C.rugby ? .18 : 0;
  bench(C.width * .32, z, base, C.rugby ? 1.16 : .97);
  planter(-C.width * .35, z, base, true);
  planter(C.width * .455, z, base, false);
  // Freestanding match information, with two feet resting on the original porch.
  const x = -C.width * .22, bz = z + .10;
  box(M.wood, x, base + .54, bz, .43, .59, .055, { uv: .6 });
  atlas(M.info, x, base + .54, bz + .033, .37, .52, '+z', 0, 2, 4, 4);
  for (const s of [-1, 1]) box(M.wood, x + s * .16, base + .17, bz, .035, .34, .23, { uv: .6 });
  if (C.rugby && C.large) {
    // A low kit chest under B's original pergola; its open overhead rhythm stays.
    box(M.wood, -2.92, .38, F.front.z + .83, .62, .40, .38, { uv: .7 });
    box(M.ivory, -2.92, .598, F.front.z + .83, .66, .035, .41);
    atlas(M.info, -2.92, .39, F.front.z + 1.025, .29, .23, '+z', 3, 2, 4, 4);
  }
}

export default async function make(row) {
  const C = config(row), F = facades(C);
  shell(C, F); roof(C); windows(C, F); canopy(C, F); door(C, F); signs(C, F); utilities(C, F); street(C, F);
  return {
    materials: [
      { name: 'Flat painted render', color: linear(C.wallColor) },
      { name: 'Ivory window frames and trim', color: color('ivory') },
      { name: 'Original slate roof', color: [.12214, .17789, .20156, 1] },
      { name: 'Painted doors and brackets', color: linear(C.accentColor) },
      { name: 'Original clean opaque green glazing', color: [.3467, .62396, .55834, 1] },
      { name: 'Foundation and real steps', color: color('sand') },
      { name: 'Recesses and slots', color: color('charcoal') },
      { name: 'Oak porch and bench slats', texture: 0 },
      { name: 'Low peach brick plinth', texture: 1 },
      { name: 'Shared Korean building names', texture: 2 },
      { name: 'Shared plates, schedule and interior objects', texture: 3 },
      { name: 'Original olive canopy and planting', color: color('sage') },
      { name: 'Terracotta planters', color: color('clay') },
      { name: 'Potting soil', color: linear(WOODS.walnut.base.map((v) => v * .55)) },
      { name: 'Matte grey metal', color: color('steel') },
      { name: 'Warm door lights', color: color('butter') },
      { name: 'Cream curtains', color: color('cream') },
      { name: 'Butter sports details', color: color('butter') },
      { name: 'Peach flowers', color: color('peach') },
      { name: 'Sky recycling bin', color: color('sky') },
      { name: 'Original olive entrance canopy', color: [.28315, .36625, .18116, 1] },
      { name: 'Warm walnut porch posts and pergola', color: linear(WOODS.walnut.base) },
    ],
    textures: await textures(),
    bake: { strength: .15 },
  };
}
