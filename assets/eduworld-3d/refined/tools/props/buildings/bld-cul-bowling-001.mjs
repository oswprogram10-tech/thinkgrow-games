// Keep the original three-tooth roof, rooftop pin/ball, left pylon and right mini lane.
// All street furniture stays inside the catalog rectangle; the entrance faces +z at x=0.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, brickTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const M = { wall: 0, brick: 1, roof: 2, wood: 3, glass: 4, print: 5, ivory: 6, teal: 7, navy: 8, clay: 9, mint: 10, steel: 11, dark: 12, butter: 13, sage: 14, peach: 15, concrete: 16, lilac: 17 };
const TILE = {
  main: [0, 0, 512, 116], rear: [0, 120, 512, 60], icon: [0, 184, 160, 176],
  menu: [168, 184, 160, 184], open: [336, 184, 176, 64], number: [336, 252, 176, 60],
  lane: [336, 320, 176, 48], game1: [0, 376, 128, 136], game2: [128, 376, 128, 136], score: [256, 376, 128, 136],
};

function label(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = TILE[tile];
  p.uvs = p.uvs.map((t, i) => (i % 2 ? v + t * b : u + t * a) / 512);
  return p;
}

// A tiny surface of revolution helper supplies the pin silhouette and low-poly foliage.
// It uses the same part format as the kit, retaining per-vertex baked occlusion.
function lathe(material, x, y, z, profile, seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [h, r] = profile[j], prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dy = next[0] - prev[0], dr = next[1] - prev[1], len = Math.hypot(dy, dr) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a);
      positions.push(x + r * c, y + h, z + r * s);
      normals.push(c * dy / len, -dr / len, s * dy / len);
      uvs.push(i / seg, j / (profile.length - 1));
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const boxBounds = { min: [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k))) };
  const part = { material, positions, normals, uvs, indices, box: boxBounds };
  allParts().push(part);
  return part;
}

function ball(material, x, y, z, r, seg = 12) {
  const rings = r < .14 ? 6 : 8;
  return lathe(material, x, y - r, z, Array.from({ length: rings + 1 }, (_, i) => [r * (1 - Math.cos(i * Math.PI / rings)), r * Math.sin(i * Math.PI / rings)]), seg);
}

function pin(x, y, z, height, seg = 12) {
  const s = height / 2.48;
  for (const [mat, pts] of [
    [M.ivory, [[0, 0], [0, .23], [.1, .32], [.31, .4], [.57, .43], [.85, .37], [1.08, .25], [1.26, .17]]],
    [M.clay, [[1.26, .17], [1.38, .155]]],
    [M.ivory, [[1.38, .155], [1.49, .15]]],
    [M.clay, [[1.49, .15], [1.61, .16]]],
    [M.ivory, [[1.61, .16], [1.78, .21], [1.98, .265], [2.18, .25], [2.35, .18], [2.45, .08], [2.48, 0]]],
  ]) lathe(mat, x, y, z, pts.map(([a, b]) => [a * s, b * s]), seg);
}

function windowFrame(x, y, z, w, h, facing = '+z') {
  const start = allParts().length;
  box(M.navy, 0, y, .012, w + .14, h + .14, .09);
  decal(M.glass, 0, y, .061, w, h, '+z');
  for (const side of [-1, 1]) {
    box(M.ivory, side * (w / 2 + .015), y, .086, .065, h + .1, .08);
    box(M.ivory, 0, y + side * (h / 2 + .015), .086, w + .09, .065, .08);
  }
  box(M.teal, 0, y, .091, .045, h, .065);
  box(M.ivory, 0, y - h / 2 - .07, .095, w + .23, .085, .19);
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, 0, z] });
}

function arcade(x, y, z, color, screen, scale = 1) {
  const s = allParts().length;
  box(color, 0, .45, 0, .48, .9, .13);
  box(M.navy, 0, .77, .078, .43, .42, .06);
  label(screen, 0, .8, .111, .34, .28);
  box(M.ivory, 0, .51, .1, .47, .065, .18);
  box(M.dark, 0, .24, .075, .12, .12, .022);
  box(M.steel, 0, .27, .09, .062, .017, .012);
  box(M.dark, -.12, .566, .13, .025, .055, .025);
  ball(M.clay, -.12, .604, .13, .033, 8);
  for (const [a, b] of [[.06, M.butter], [.15, M.peach]]) box(b, a, .554, .15, .045, .02, .045);
  box(M.butter, 0, 1.015, .045, .5, .1, .17);
  for (const p of allParts().slice(s)) {
    p.positions = p.positions.map((v, i) => v * scale + [x, y, z][i % 3]);
    p.box = { min: p.box.min.map((v, i) => v * scale + [x, y, z][i]), max: p.box.max.map((v, i) => v * scale + [x, y, z][i]) };
  }
}

function planter(x, z, r = .19) {
  lathe(M.clay, x, .16, z, [[0, 0], [0, r * .7], [.28, r], [.33, r], [.33, 0]], 8);
  cylinder(M.dark, x, .485, z, r * .84, .018, { seg: 8, res: 1 });
  for (const [dx, dy, dz, rr, mat] of [[0, .64, 0, .19, M.sage], [-.1, .59, .035, .12, M.teal], [.09, .66, .035, .13, M.mint]]) {
    box(M.sage, x + dx, .55, z + dz, .025, .22, .025);
    ball(mat, x + dx, dy, z + dz, rr, 8);
  }
}

async function signDrawing() {
  const text = (x, y, size, fill, t, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${t}</text>`;
  const pinIcon = `<path d="M76 204 C53 204 50 227 60 244 C66 254 66 263 56 278 C42 302 45 333 74 339 C104 342 117 318 107 294 L94 268 C88 253 87 249 95 233 C102 216 93 204 76 204Z" fill="${C.ivory}"/><path d="M64 250H94M62 259H94" stroke="${C.clay}" stroke-width="7"/><circle cx="113" cy="326" r="26" fill="${C.teal}"/><g fill="${C.navy}"><circle cx="109" cy="316" r="4"/><circle cx="120" cy="319" r="4"/><circle cx="113" cy="328" r="4"/></g>`;
  const arcadeArt = (x, color, title) => `<rect x="${x}" y="376" width="128" height="136" fill="${C.navy}"/><rect x="${x + 8}" y="384" width="112" height="120" rx="6" fill="${C.charcoal}"/>${text(x + 64, 405, 15, color, title)}<path d="M${x + 18} 475h92M${x + 32} 459l13-13 11 10 25-32 17 15" stroke="${color}" stroke-width="5" fill="none"/><g fill="${C.butter}"><rect x="${x + 24}" y="422" width="7" height="7"/><rect x="${x + 94}" y="412" width="7" height="7"/><rect x="${x + 69}" y="480" width="16" height="8"/></g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei, sans-serif"><rect width="512" height="512" fill="${C.ivory}"/>
    <rect x="0" y="0" width="512" height="116" rx="12" fill="${C.navy}"/><rect x="7" y="7" width="498" height="102" rx="8" fill="none" stroke="${C.butter}" stroke-width="3"/>
    ${text(256, 56, 34, C.ivory, '볼링장 &amp; 아케이드 홀', 'font-weight="bold"')}${text(256, 91, 18, C.mint, 'BOWLING  ·  ARCADE  ·  우리 동네 놀이터')}
    <rect x="0" y="120" width="512" height="60" fill="${C.teal}"/>${text(256, 162, 34, C.ivory, '볼링 · 아케이드')}
    <rect x="0" y="184" width="160" height="176" rx="10" fill="${C.navy}"/>${pinIcon}
    <rect x="168" y="184" width="160" height="184" rx="8" fill="${C.ivory}"/><rect x="173" y="189" width="150" height="174" rx="5" stroke="${C.teal}" stroke-width="4" fill="none"/>
    ${text(248, 219, 19, C.navy, '오늘도 한 게임!')}${text(248, 251, 22, C.teal, '볼링 · 게임')}${text(248, 282, 19, C.navy, '신발 대여')}${text(248, 310, 20, C.clay, '초보 환영')}${text(248, 345, 15, C.navy, '12:00 - 23:00')}
    <rect x="336" y="184" width="176" height="64" fill="${C.mint}"/>${text(424, 213, 26, C.navy, '영업중')}${text(424, 238, 15, C.navy, '밀어요  PUSH')}
    <rect x="336" y="252" width="176" height="60" rx="6" fill="${C.navy}"/>${text(424, 296, 40, C.ivory, '24-3')}
    <rect x="336" y="320" width="176" height="48" fill="${C.clay}"/>${text(424, 354, 28, C.ivory, '미니 볼링')}
    ${arcadeArt(0, C.mint, 'PLAY!')}${arcadeArt(128, C.lilac, 'HIGH SCORE')}${arcadeArt(256, C.butter, 'STRIKE!')}
  </g></svg>`, 512, 512);
}

export default async function make(row) {
  const { w, d, h } = row;
  // A thin, paved base fixes the original catalog extents, without inflating the building itself.
  box(M.concrete, 0, .055, 0, w, .11, d);
  box(M.ivory, 0, .125, 0, w - .12, .03, d - .12);
  box(M.concrete, 0, .15, 0, w - .24, .02, d - .24);
  for (const x of [-1.75, -.85, .85, 1.75]) box(M.steel, x, .162, 2.15, .012, .004, .42);

  // The original squat single-storey hall, brick plinth and continuous coloured bands.
  box(M.wall, -.75, 1.55, -.22, 3.2, 2.78, 3.1, { uv: 1.1, res: .8 });
  box(M.brick, -.75, .44, -.22, 3.23, .56, 3.13, { uv: 1.4 });
  box(M.navy, -.75, .19, -.22, 3.3, .06, 3.19);
  box(M.clay, -.75, 2.43, -.22, 3.31, .17, 3.19);
  box(M.mint, -.75, 2.58, -.22, 3.33, .1, 3.21);

  // Three adjacent gables are the silhouette of this particular hall.
  for (const x of [-1.83, -.75, .33]) {
    prism(M.roof, M.wall, x, 2.88, -.22, 1.08, 3.42, .5, { ridge: 'z', slab: .065, uv: .85, res: .8 });
    box(M.navy, x, 3.39, -.22, .07, .07, 3.46);
  }
  for (const x of [-2.37, .87]) box(M.navy, x, 2.86, -.22, .065, .07, 3.42);
  box(M.navy, -.75, 2.86, -1.94, 3.3, .07, .09);
  box(M.navy, -.69, 3.35, -.25, 1.55, .16, 1.1);
  box(M.steel, -.69, 3.45, -.25, 1.5, .04, 1.04);
  pin(-.32, h - 2.48, -.25, 2.48, 16);
  ball(M.teal, -1.08, 3.84, .05, .39, 14);
  for (const [x, y, z] of [[-1.19, 3.92, .397], [-1.02, 3.96, .412], [-1.1, 3.78, .432]]) cylinder(M.navy, x, y, z, .052, .014, { axis: 'z', seg: 8, res: 1 });

  // Original tall left marker, with a brand-free pin and ball pictogram on both faces.
  roundedBox(M.teal, -2.16, 2.18, 1.02, .2, 4.04, .2, .035, { seg: 1, res: 5 });
  roundedBox(M.clay, -2.16, 3.82, 1.08, .92, .92, .24, .055, { seg: 1, res: 5 });
  label('icon', -2.16, 3.82, 1.207, .8, .81);
  label('icon', -2.16, 3.82, .953, .8, .81, '-z');

  // Korean fascia sign and a smaller, readable rear fascia.
  roundedBox(M.navy, -.75, 2.705, 1.41, 3.13, .54, .16, .045, { seg: 1, res: 5 });
  label('main', -.75, 2.705, 1.497, 3.02, .48);
  box(M.teal, -.75, 2.7, -1.83, 3.1, .38, .1);
  label('rear', -.75, 2.7, -1.886, 2.94, .345, '-z');

  // Recessed arcade display: opaque sky glass, miniature cabinets and a substantial sill.
  windowFrame(-1.22, 1.48, 1.34, 1.59, 1.44);
  arcade(-1.62, .79, 1.35, M.teal, 'game1');
  arcade(-.92, .79, 1.35, M.lilac, 'game2');
  // Folded striped canvas over the arcade display, contained by the sidewalk.
  for (let i = 0; i < 7; i++) {
    const p = box(i % 2 ? M.ivory : M.butter, -2.05 + (i + .5) * .247, 2.265, 1.615, .247, .055, .55);
    transform(p, { rotX: 10, about: [-1.185, 2.265, 1.615] });
    box(i % 2 ? M.ivory : M.butter, -2.05 + (i + .5) * .247, 2.17, 1.88, .247, .12, .045);
  }
  for (const x of [-1.98, -.39]) box(M.teal, x, 2.11, 1.64, .035, .035, .47);

  // Projecting entrance vestibule locates the actual door at (0,+d/2), as required.
  box(M.wall, 0, 2.41, 1.84, 1.13, .34, 1.21);
  for (const x of [-.52, .52]) box(M.wall, x, 1.22, 1.83, .12, 2.12, 1.17);
  box(M.navy, 0, 1.24, 2.39, .93, 2.12, .1);
  decal(M.glass, 0, 1.26, 2.445, .78, 1.9, '+z');
  for (const x of [-.43, .43]) box(M.teal, x, 1.25, 2.403, .07, 2.07, .075);
  for (const y of [.24, 2.25]) box(M.teal, 0, y, 2.403, .93, .07, .075);
  box(M.ivory, 0, .55, 2.414, .79, .18, .035);
  box(M.steel, .27, 1.15, 2.439, .035, .34, .022);
  for (const y of [1.01, 1.29]) box(M.steel, .27, y, 2.426, .035, .028, .04);
  label('open', 0, 1.66, 2.449, .55, .2);
  box(M.ivory, 0, .185, 2.24, 1.08, .05, .42);
  roundedBox(M.navy, 0, 2.6, 1.99, 1.25, .12, .91, .035, { seg: 1, res: 5 });
  box(M.navy, 0, 2.35, 2.35, .25, .15, .12);
  box(M.butter, 0, 2.342, 2.418, .18, .085, .03);
  // A side light makes the entrance read as a welcoming glazed porch.
  decal(M.glass, .586, 1.29, 1.82, .88, 1.72, '+x');
  for (const z of [1.36, 1.82, 2.28]) box(M.teal, .601, 1.29, z, .045, 1.8, .045);
  for (const y of [.4, 2.18]) box(M.ivory, .6, y, 1.82, .07, .065, 1.01);
  box(M.navy, .604, 2.39, 2.02, .025, .2, .33);
  label('number', .62, 2.39, 2.02, .29, .14, '+x');

  // Other elevations have framed windows, sills and small shutter boxes.
  windowFrame(.86, 1.65, -.21, 1.2, 1.08, '+x');
  box(M.ivory, .925, 1.142, -.21, .13, .045, 1.18);
  for (const [z, color, tile] of [[.1, M.teal, 'game1'], [-.5, M.lilac, 'game2']]) {
    const first = allParts().length;
    arcade(0, 1.16, 0, color, tile, .85);
    for (const p of allParts().slice(first)) transform(p, { rotY: 90, move: [.878, 0, z] });
  }
  windowFrame(-2.36, 1.64, -.57, 1.25, 1.1, '-x');
  windowFrame(-1.58, 1.93, -1.78, .9, .68, '-z');
  box(M.mint, .98, 2.27, -.21, .18, .12, 1.4);
  for (const z of [-.6, -.3, 0, .3]) box(M.ivory, .997, 1.28, z, .035, .035, .2);

  // Original outdoor mini-bowling lane, its covered pin deck and ball return.
  box(M.navy, 1.71, .22, .02, 1.35, .12, 3.62);
  box(M.wood, 1.71, .3, .02, .95, .1, 3.53, { uv: .7 });
  for (const x of [1.17, 2.25]) {
    box(M.dark, x, .292, .02, .115, .05, 3.51);
    box(M.steel, x + (x < 1.7 ? -.08 : .08), .32, .02, .045, .14, 3.62);
  }
  box(M.clay, 1.71, .354, 1.09, .93, .009, .045);
  for (const x of [1.5, 1.71, 1.92]) box(M.navy, x, .355, .65, .035, .008, .12);
  for (const [x, z] of [[1.71, -.91], [1.54, -1.12], [1.88, -1.12], [1.37, -1.34], [1.71, -1.34], [2.05, -1.34]]) pin(x, .35, z, .52, 8);
  for (const x of [1.09, 2.33]) box(M.navy, x, .87, -1.58, .12, 1.42, .14);
  box(M.navy, 1.71, .79, -1.71, 1.36, 1.26, .11);
  roundedBox(M.ivory, 1.71, 1.175, -1.635, .82, .4, .045, .025, { seg: 1, res: 5 });
  label('score', 1.71, 1.175, -1.607, .75, .33);
  roundedBox(M.clay, 1.71, 1.63, -1.59, 1.46, .22, .65, .045, { seg: 1, res: 5 });
  label('lane', 1.71, 1.63, -1.259, 1.24, .18);
  for (const x of [1.31, 1.71, 2.11]) box(M.butter, x, 1.495, -1.43, .12, .035, .13);
  box(M.navy, 1.71, .38, 1.58, .5, .44, .4);
  box(M.dark, 1.71, .605, 1.58, .43, .035, .34);
  for (const [x, mat] of [[1.59, M.butter], [1.83, M.teal]]) ball(mat, x, .71, 1.6, .125, 8);

  // A waiting bench and a freestanding neighborhood notice board.
  for (const x of [-1.85, -1.06]) for (const z of [1.73, 2.04]) box(M.navy, x, .34, z, .045, .36, .045);
  for (const z of [1.73, 1.84, 1.95, 2.06]) box(M.wood, -1.455, .54, z, 1.01, .065, .083, { uv: .7 });
  for (const x of [-1.85, -1.06]) box(M.navy, x, .75, 1.71, .045, .54, .045);
  for (const y of [.77, .94]) box(M.wood, -1.455, y, 1.71, 1.01, .12, .045, { uv: .7 });
  box(M.wood, .82, .76, 2.13, .37, .63, .065);
  label('menu', .82, .76, 2.169, .32, .56);
  for (const x of [.67, .97]) {
    const front = box(M.wood, x, .47, 2.17, .036, .65, .04);
    const rear = box(M.wood, x, .47, 1.99, .036, .65, .04);
    transform(front, { rotX: -10, about: [x, .78, 2.13] });
    transform(rear, { rotX: 10, about: [x, .78, 2.03] });
  }
  planter(-2.19, 2.1, .18);
  planter(.72, 1.48, .15);

  // Rear service elevation: door, AC on brackets, conduit, downpipe and roof vent.
  box(M.navy, -.3, 1.14, -1.818, .73, 1.95, .08);
  box(M.mint, -.3, 1.14, -1.866, .63, 1.83, .025);
  box(M.steel, -.07, 1.14, -1.887, .025, .18, .025);
  for (const x of [-1.91, -1.23]) box(M.navy, x, .78, -1.97, .045, .06, .38);
  box(M.ivory, -1.57, 1.09, -1.98, .99, .56, .34);
  cylinder(M.navy, -1.72, 1.09, -2.158, .204, .025, { axis: 'z', seg: 12, res: 1 });
  cylinder(M.steel, -1.72, 1.09, -2.175, .17, .025, { axis: 'z', seg: 12, res: 1 });
  for (let i = -2; i <= 2; i++) box(M.navy, -1.72 + i * .055, 1.09, -2.195, .017, .3, .015);
  for (let i = 0; i < 4; i++) box(M.steel, -1.19, .94 + i * .09, -2.16, .15, .025, .025);
  cylinder(M.ivory, -1.03, 1.26, -1.93, .027, .64, { seg: 8, res: 1 });
  box(M.ivory, -1.066, 1, -1.93, .1, .05, .05);
  cylinder(M.steel, -2.26, 1.51, -1.875, .04, 2.7, { seg: 8, res: 3 });
  for (const y of [.53, 1.6, 2.6]) box(M.navy, -2.26, y, -1.884, .13, .035, .045);
  box(M.steel, -2.26, .22, -1.99, .09, .085, .25);
  cylinder(M.steel, .3, 3.28, -1.31, .14, .52, { seg: 10, res: 1 });
  cylinder(M.navy, .3, 3.57, -1.31, .19, .08, { seg: 10, res: 1 });
  // Two sorted waste bins rest on the paved rear strip.
  for (const [x, mat] of [[1.31, M.teal], [1.81, M.sage]]) {
    box(mat, x, .44, -2.12, .37, .56, .37);
    box(M.navy, x, .735, -2.12, .41, .055, .41);
    box(M.ivory, x, .5, -2.31, .19, .12, .012);
    for (const dx of [-.13, .13]) cylinder(M.navy, x + dx, .19, -2.23, .055, .04, { axis: 'x', seg: 8, res: 1 });
  }

  return {
    materials: [
      { name: 'Cream mineral render', texture: 0 }, { name: 'Warm running-bond brick', texture: 1 },
      { name: 'Lilac roof shingles', texture: 2 }, { name: 'Oak lane and bench', texture: 3 },
      { name: 'Opaque reflective glass', texture: 4 }, { name: 'Korean signboard drawing', texture: 5 },
      ...['ivory', 'teal', 'navy', 'clay', 'mint', 'steel', 'charcoal', 'butter', 'sage', 'peach', 'warmGrey', 'lilac'].map((name) => ({ name, color: rgb(P[name]) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 128 }), await brickTexture(P.peach, { size: 128, rows: 10, mortar: P.ivory }),
      await roofTexture(P.lilac, { size: 128, rows: 7 }), await woodTexture('oak', { size: 128, marks: false }),
      await glassTexture({ size: 128, tint: P.sky, curtain: P.ivory }), await signDrawing(),
    ],
    bake: { rays: 48, far: .85, strength: .43 },
  };
}
