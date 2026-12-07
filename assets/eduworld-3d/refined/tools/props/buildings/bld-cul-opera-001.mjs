// 그랜드 오페라 & 발레 극장: the source's two-storey cream hall, lower east
// wing, classical portico, copper dome, ballerina, gilded harp and fountain.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, metalTexture,
  woodTexture, glassTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const ink = c => `rgb(${c.map(Math.round).join(',')})`;
const linear = c => [...c.map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const C = {
  rose: mix(P.blush, P.clay, .30), copper: mix(P.teal, P.sage, .14),
  leaf: mix(P.sage, P.teal, .35), dark: mix(P.charcoal, WOODS.walnut.base, .18),
};
const M = {
  wall: 0, stone: 1, copper: 2, wood: 3, glass: 4, print: 5,
  ivory: 6, cream: 7, brass: 8, navy: 9, teal: 10, blush: 11,
  rose: 12, steel: 13, charcoal: 14, sky: 15, clay: 16,
  sage: 17, leaf: 18, soil: 19, butter: 20, peach: 21,
};
const CELLS = {
  sign: [0, 0, 512, 96], foyer: [0, 104, 160, 96], rehearsal: [168, 104, 160, 96],
  ballet: [336, 104, 80, 96], opera: [424, 104, 88, 96],
  number: [0, 208, 80, 48], ticket: [88, 208, 112, 48],
  backstage: [208, 208, 120, 48], show: [336, 208, 176, 48],
};

function theatreAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const rose = ink(C.rose), wood = ink(WOODS.oak.base);
  const text = (x, y, size, value, color = c.navy, extra = '') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}" ${extra}>${value}</text>`;
  const dancer = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">
    <circle cy="-24" r="5" fill="${c.peach}"/><circle cy="-30" r="2.5" fill="${rose}"/>
    <path d="M-3 -17L-6 -2H6L3 -17Z" fill="${rose}"/>
    <path d="M-6 -3L-19 8Q0 15 19 8L6 -3Z" fill="${c.blush}"/>
    <path d="M-2 12L-4 31M3 12L18 25M-4 32L1 32M18 25L23 25" fill="none" stroke="${c.peach}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M-3 -16Q-20 -26 -4 -37M3 -16Q20 -26 4 -37" fill="none" stroke="${c.peach}" stroke-width="3" stroke-linecap="round"/>
  </g>`;
  const shine = `<path d="M0 0H40L0 53ZM129 0H142L63 96H50Z" fill="${c.white}" opacity=".16"/>`;
  const foyer = `<rect width="160" height="96" fill="${c.sky}"/>
    <rect x="5" y="4" width="150" height="88" fill="${c.cream}"/>
    <path d="M6 63H154V92H6Z" fill="${wood}"/>
    <path d="M8 82L152 69M45 64L35 92M110 64L128 92" stroke="${c.sand}" stroke-width="2"/>
    <rect x="19" y="13" width="49" height="51" rx="10" fill="${c.navy}"/>
    <rect x="87" y="13" width="52" height="51" rx="10" fill="${c.navy}"/>
    <path d="M20 15H36L30 45L36 62H20ZM68 15H53L58 45L53 62H68ZM88 15H104L98 45L104 62H88ZM138 15H123L128 45L123 62H138Z" fill="${rose}"/>
    <path d="M80 3V18M66 21Q80 33 94 21M70 23V31M80 27V36M90 23V31" fill="none" stroke="${c.brass}" stroke-width="3"/>
    <circle cx="70" cy="32" r="3" fill="${c.butter}"/><circle cx="80" cy="37" r="3" fill="${c.butter}"/><circle cx="90" cy="32" r="3" fill="${c.butter}"/>
    <rect x="52" y="67" width="57" height="15" rx="2" fill="${c.navy}"/>
    ${text(80, 78, 10, 'TICKETS', c.ivory)}${shine}`;
  const rehearsal = `<rect width="160" height="96" fill="${c.sky}"/>
    <rect x="5" y="4" width="150" height="88" fill="${c.ivory}"/>
    <rect x="12" y="10" width="136" height="58" fill="${c.sky}"/>
    <path d="M44 10V68M81 10V68M118 10V68" stroke="${c.white}" stroke-width="2"/>
    <rect x="7" y="67" width="146" height="25" fill="${wood}"/>
    <path d="M8 53H152M22 53V79M138 53V79" stroke="${c.brass}" stroke-width="3"/>
    ${dancer(48, 48, .67)}${dancer(113, 47, .65)}
    <path d="M10 4H28L20 68H8ZM150 4H134L141 68H152Z" fill="${c.lilac}"/>${shine}`;
  const ballet = `<rect width="80" height="96" fill="${c.navy}"/>
    <rect x="3" y="3" width="74" height="90" rx="3" fill="none" stroke="${c.brass}" stroke-width="2"/>
    ${text(40, 19, 14, '발레', c.ivory)}<circle cx="40" cy="50" r="25" fill="${c.teal}"/>
    ${dancer(40, 55, .68)}${text(40, 87, 10, '봄의 왈츠', c.ivory)}`;
  const opera = `<rect width="88" height="96" fill="${rose}"/>
    <rect x="3" y="3" width="82" height="90" rx="3" fill="none" stroke="${c.cream}" stroke-width="2"/>
    ${text(44, 19, 14, '오페라', c.ivory)}
    <path d="M19 35Q44 22 69 35L66 60Q44 80 22 60Z" fill="${c.cream}"/>
    <path d="M27 46Q33 40 39 46M49 46Q55 40 61 46M34 61Q44 69 54 61" fill="none" stroke="${c.navy}" stroke-width="3"/>
    ${text(44, 87, 10, '달빛 세레나데', c.ivory)}`;
  const label = (x, w, value, paper = c.cream, color = c.navy, size = 20) => `<g transform="translate(${x} 208)">
    <rect x="2" y="2" width="${w - 4}" height="44" rx="4" fill="${paper}" stroke="${color}" stroke-width="2"/>
    ${text(w / 2, 32, size, value, color)}</g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <rect x="3" y="3" width="506" height="90" rx="8" fill="${c.navy}" stroke="${c.brass}" stroke-width="4"/>
    ${text(256, 44, 35, '그랜드 오페라 &amp; 발레', c.ivory, 'font-weight="bold"')}
    ${text(256, 76, 23, '극장  ·  GRAND THEATRE', c.butter)}
    <g transform="translate(0 104)">${foyer}</g><g transform="translate(168 104)">${rehearsal}</g>
    <g transform="translate(336 104)">${ballet}</g><g transform="translate(424 104)">${opera}</g>
    ${label(0, 80, '24-6', c.navy, c.ivory, 23)}
    ${label(88, 112, '매표소', c.butter, c.navy, 24)}
    ${label(208, 120, '무대 출입구', c.cream, c.navy, 17)}
    ${label(336, 176, '오늘  19:00  공연', c.cream, c.navy, 19)}
  </svg>`, 512, 256);
}

const soft = (m, x, y, z, w, h, d, r = .025) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: .9 });
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) =>
  cylinder(m, x, y, z, r, h, { axis, seg, res: 10, uv: .8 });

function print(cell, x, y, z, w, h, facing = '+z') {
  const [u, v, sw, sh] = CELLS[cell], p = decal(M.print, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * sh) / 256 : (u + n * sw) / 512);
  return p;
}

function orient(start, x, y, z, facing) {
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function beam(m, from, to, width, depth = width) {
  const [dx, dy, dz] = to.map((n, i) => n - from[i]), len = Math.hypot(dx, dy, dz);
  return transform(box(m, 0, 0, 0, width, len, depth), {
    rotX: Math.asin(dz / len) * 180 / Math.PI,
    rotZ: Math.atan2(-dx, dy) * 180 / Math.PI,
    move: from.map((n, i) => (n + to[i]) / 2),
  });
}

// A compact revolved profile for the source's dome, tutu, and octagonal basin.
function profile(m, x, z, rings, seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < rings.length; i++) {
    const [r, y] = rings[i], a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)];
    const dy = b[1] - a[1], dr = b[0] - a[0], length = Math.hypot(dy, dr) || 1;
    for (let s = 0; s <= seg; s++) {
      const theta = s / seg * Math.PI * 2, co = Math.cos(theta), si = Math.sin(theta);
      positions.push(x + r * co, y, z + r * si);
      normals.push(dy / length * co, -dr / length, dy / length * si);
      uvs.push(s / seg, i / (rings.length - 1));
      if (i && s < seg) {
        const k = (i - 1) * (seg + 1) + s;
        indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
      }
    }
  }
  const part = { material: m, positions, normals, uvs, indices };
  transform(part, {}); allParts().push(part); return part;
}

function windowAt(x, y, z, w, h, facing = '+z', scene = null) {
  const start = allParts().length;
  box(M.brass, 0, 0, .035, w + .12, h + .12, .10);
  decal(M.glass, 0, 0, .089, w, h, '+z');
  if (scene) print(scene, 0, 0, .091, w - .015, h - .015);
  for (const s of [-1, 1]) {
    box(M.ivory, s * w / 2, 0, .106, .035, h + .035, .035);
    box(M.ivory, 0, s * h / 2, .106, w + .035, .035, .035);
  }
  if (!scene) {
    box(M.ivory, 0, 0, .111, .025, h, .035);
    box(M.ivory, 0, h * .11, .111, w, .025, .035);
  }
  box(M.stone, 0, -h / 2 - .07, .08, w + .22, .09, .23, { uv: .7 });
  box(M.ivory, 0, h / 2 + .095, .045, w + .18, .06, .13);
  orient(start, x, y, z, facing);
}

function domeSeams(x, z, rings) {
  for (let rib = 0; rib < 8; rib++) {
    const positions = [], normals = [], uvs = [], indices = [];
    const theta = (rib + .5) * Math.PI / 4;
    for (let i = 0; i < rings.length; i++) {
      const [r, y] = rings[i];
      for (const edge of [-1, 1]) {
        const a = theta + edge * .012;
        positions.push(x + (r + .006) * Math.cos(a), y + .006, z + (r + .006) * Math.sin(a));
        normals.push(Math.cos(a) * .7, .714, Math.sin(a) * .7);
        uvs.push((edge + 1) / 2, i / (rings.length - 1));
      }
      if (i) { const k = (i - 1) * 2; indices.push(k, k + 3, k + 1, k, k + 2, k + 3); }
    }
    const part = { material: M.brass, positions, normals, uvs, indices };
    transform(part, {}); allParts().push(part);
  }
}

function roofSculptures() {
  const x = -1.16, z = -.22;
  cyl(M.wall, x, 3.57, z, .92, .38, 'y', 16);
  cyl(M.brass, x, 3.80, z, .94, .10, 'y', 16);
  const dome = [[.90, 3.85], [.87, 4.02], [.74, 4.24], [.51, 4.43], [.25, 4.54], [.06, 4.57]];
  profile(M.copper, x, z, dome, 16);
  domeSeams(x, z, dome);
  cyl(M.brass, x, 4.59, z, .31, .10, 'y', 12);
  cyl(M.stone, x, 4.665, z, .23, .05, 'y', 12);

  // Pointe shoe, extended leg, layered pink tutu, bodice, and raised arms.
  soft(M.rose, x - .055, 4.72, z, .13, .06, .18, .018);
  beam(M.blush, [x - .055, 4.74, z], [x - .025, 5.15, z], .075, .085);
  beam(M.blush, [x + .025, 5.13, z], [x + .26, 4.94, z], .075, .085);
  beam(M.blush, [x + .26, 4.94, z], [x + .39, 5.12, z], .065, .075);
  profile(M.rose, x, z, [[.24, 5.15], [.28, 5.20], [.13, 5.31]], 12);
  profile(M.blush, x, z, [[.27, 5.19], [.29, 5.23], [.115, 5.34]], 12);
  soft(M.rose, x, 5.40, z, .21, .24, .16, .035);
  cyl(M.ivory, x, 5.575, z, .047, .12);
  cyl(M.ivory, x, 5.68, z, .10, .16, 'y', 10);
  cyl(M.rose, x, 5.77, z - .015, .082, .055, 'y', 10);
  soft(M.rose, x, 5.84, z - .015, .10, .08, .10, .03);
  for (const s of [-1, 1]) {
    beam(M.blush, [x + s * .09, 5.48, z], [x + s * .25, 5.63, z], .067);
    beam(M.blush, [x + s * .25, 5.63, z], [x + s * .12, 5.80, z], .057);
  }

  // Preserve the tall gilded rooftop instrument with visible pale harp strings.
  box(M.stone, .14, 3.53, .28, .84, .30, .48, { uv: .6 });
  soft(M.brass, .14, 3.79, .28, .72, .22, .33, .028);
  box(M.brass, -.15, 4.53, .28, .13, 1.28, .16);
  box(M.brass, .43, 4.53, .28, .13, 1.28, .16);
  soft(M.brass, .14, 5.22, .28, .85, .12, .25, .022);
  for (let i = 0; i < 5; i++) box(M.ivory, -.065 + i * .10, 4.54, .30, .019, 1.28, .025);
  for (const xx of [-.15, .43]) {
    box(M.cream, xx, 3.94, .28, .19, .065, .22);
    box(M.cream, xx, 5.11, .28, .19, .065, .22);
  }
}

function fountain() {
  const x = 1.64, z = 1.18;
  cyl(M.stone, x, .365, z, .65, .09, 'y', 8);
  profile(M.stone, x, z, [[.62, .40], [.65, .53], [.63, .59], [.52, .59], [.49, .46]], 8);
  cyl(M.sky, x, .465, z, .52, .02, 'y', 16);
  box(M.ivory, x, .67, z, .40, .39, .34);
  box(M.ivory, x, 1.12, z, .13, .53, .15);
  box(M.brass, x, 1.425, z, .19, .09, .21);
  box(M.brass, x, 1.36, z + .13, .075, .075, .27);
  cyl(M.sky, x, .94, z + .25, .022, .76, 'y', 6);
  for (const r of [.11, .21]) {
    profile(M.ivory, x, z + .25, [[r, .481], [r + .012, .482]], 12);
  }
}

function plant(x, z, facing = 1) {
  profile(M.clay, x, z, [[.13, .32], [.18, .60], [.20, .60], [.20, .65], [.16, .65]], 8);
  cyl(M.soil, x, .638, z, .16, .015);
  for (const [dx, dz, h] of [[-.07, .015, .30], [.07, .02, .39], [.015, -.07, .32]]) {
    profile(M.leaf, x + dx, z + dz, [[.02, .63], [.10, .72], [.11, .70 + h * .45], [.025, .64 + h]], 6);
  }
  box(M.leaf, x + .035, .875, z + facing * .075, .018, .47, .018);
  cyl(M.rose, x + .035, 1.115, z + facing * .075, .065, .018, 'z', 6);
  box(M.butter, x + .035, 1.115, z + facing * .090, .035, .035, .012);
}

export default async function make(row) {
  // Exact source envelope and source wall, roof, dome, annex and fountain positions.
  box(M.stone, 0, .10, 0, row.w, .20, row.d, { uv: 1, res: 1.20 });
  box(M.stone, 0, .26, 0, 5.04, .12, 4.64, { uv: 1 });
  box(M.wall, -.72, 1.77, -.15, 3.16, 2.90, 3.34, { uv: 1.2, res: .90 });
  box(M.stone, -.72, .59, -.15, 3.24, .54, 3.42, { uv: 1.1 });
  box(M.brass, -.72, 1.99, -.15, 3.24, .10, 3.42);
  box(M.ivory, -.72, 2.055, -.15, 3.25, .035, 3.43);
  box(M.brass, -.72, 3.15, -.15, 3.28, .14, 3.46);
  box(M.ivory, -.72, 3.245, -.15, 3.36, .075, 3.54);
  box(M.stone, -.72, 3.33, -.15, 3.08, .10, 3.26, { uv: 1 });
  for (const x of [-2.255, .815]) for (const z of [-1.775, 1.475]) {
    box(M.ivory, x, 1.76, z, .095, 2.82, .095);
  }
  // A few ashlar joints make the plinth stone distinct from the plaster above.
  for (const x of [-2.02, -1.45, -.88, -.31, .26]) box(M.cream, x, .60, 1.564, .012, .46, .007);
  for (const x of [-1.88, .46]) windowAt(x, 2.57, 1.52, .43, .58);
  windowAt(-1.88, 1.35, 1.52, .46, .76, '+z', 'foyer');
  for (const z of [-1.05, .25]) {
    windowAt(-2.30, 1.42, z, .64, .70, '-x', z < 0 ? 'rehearsal' : 'foyer');
    windowAt(-2.30, 2.59, z, .58, .52, '-x');
  }
  for (const x of [-1.68, -.25]) windowAt(x, 2.58, -1.82, .60, .55, '-z', 'rehearsal');
  windowAt(.86, 2.65, -.70, .60, .44, '+x');

  soft(M.brass, -.72, 3.23, 1.607, 3.18, .52, .10, .025);
  print('sign', -.72, 3.23, 1.662, 3.08, .48);

  // The portico keeps its pediment and four columns; its glazed entrance reaches
  // the required +z footprint point instead of the source's undersized inset door.
  const ex = row.entrance?.x ?? 0, front = row.entrance?.z ?? row.d / 2;
  box(M.stone, ex, .355, 2.165, 1.75, .07, .57);
  box(M.stone, ex, .405, 2.17, 1.48, .07, .56);
  for (const x of [-.83, .83]) for (const z of [1.66, 2.29]) {
    box(M.stone, ex + x, .475, z, .23, .07, .23);
    cyl(M.ivory, ex + x, 1.45, z, .075, 1.88, 'y', 8);
    box(M.ivory, ex + x, 2.425, z, .24, .07, .24);
    box(M.brass, ex + x, 2.475, z, .25, .035, .25);
  }
  box(M.ivory, ex, 2.485, 1.99, 1.93, .09, .90);
  prism(M.brass, M.wall, ex, 2.53, 1.99, 1.99, .90, .37, { ridge: 'z', slab: .06, res: 10, uv: .9 });
  cyl(M.brass, ex, 2.73, 2.429, .095, .018, 'z', 12);
  for (const s of [-1, 1]) {
    box(M.navy, ex + s * .64, 1.43, 1.98, .05, 1.98, .90);
    decal(M.glass, ex + s * .669, 1.45, 1.99, .82, 1.79, s > 0 ? '+x' : '-x');
    for (const z of [1.57, 2.0, 2.425]) box(M.ivory, ex + s * .67, 1.45, z, .025, 1.84, .035);
    for (const y of [.51, 2.385]) box(M.ivory, ex + s * .67, y, 1.99, .035, .045, .90);
  }
  box(M.navy, ex, 1.43, front - .046, 1.25, 1.98, .07);
  print('foyer', ex, 1.43, front - .007, 1.14, 1.84);
  for (const x of [-.585, 0, .585]) box(M.ivory, ex + x, 1.43, front - .014, .032, 1.94, .025);
  for (const y of [.475, 2.385]) box(M.ivory, ex, y, front - .014, 1.20, .04, .025);
  box(M.navy, ex, .62, front - .014, 1.13, .22, .025);
  for (const x of [-.28, .28]) box(M.brass, ex + x, 1.15, front - .018, .40, .035, .035);
  box(M.rose, ex, .443, 2.24, .90, .012, .35);
  // Warm porch light and the street number are visible beside the public entrance.
  box(M.navy, -.83, 2.15, 1.63, .16, .29, .11);
  box(M.butter, -.83, 2.15, 1.70, .10, .20, .055);
  box(M.brass, -.83, 2.315, 1.67, .23, .04, .20);
  box(M.navy, -1.16, 1.79, 1.60, .35, .22, .09);
  print('number', -1.16, 1.79, 1.650, .33, .198);

  // Original right-hand service wing becomes the ticket office.
  box(M.wall, 1.59, 1.34, -.70, 1.26, 2.04, 1.70, { uv: 1, res: .8 });
  box(M.stone, 1.59, .49, -.70, 1.30, .34, 1.74, { uv: 1 });
  box(M.navy, 1.59, 2.385, -.70, 1.39, .10, 1.83);
  soft(M.copper, 1.59, 2.485, -.70, 1.40, .12, 1.86, .025);
  for (const x of [1.05, 1.32, 1.59, 1.86, 2.13]) box(M.teal, x, 2.55, -.70, .018, .018, 1.75);
  windowAt(1.59, 1.49, .15, .84, .66, '+z', 'foyer');
  box(M.wood, 1.59, 1.105, .285, 1.03, .08, .34, { uv: .6 });
  print('ticket', 1.59, 2.195, .216, .83, .24);
  print('show', 1.59, .78, .188, 1.05, .25);
  for (let i = 0; i < 5; i++) {
    const x = 1.59 + (i - 2) * .206, mat = i % 2 ? M.ivory : M.rose;
    transform(box(mat, x, 1.93, .36, .207, .035, .36), { rotX: 10, about: [x, 1.93, .36] });
    box(mat, x, 1.855, .53, .207, .11, .035);
  }
  for (const x of [1.16, 2.02]) beam(M.brass, [x, 1.64, .20], [x, 1.90, .49], .025);
  windowAt(2.22, 1.53, -.83, .80, .64, '+x', 'rehearsal');

  // Playbills, bench, flowering planters and a small street litter bin.
  box(M.brass, -1.12, 1.19, 1.61, .48, .77, .08);
  print('ballet', -1.12, 1.19, 1.655, .42, .69);
  box(M.brass, .86, 1.38, .73, .08, .83, .51);
  print('opera', .905, 1.38, .73, .45, .75, '+x');
  for (const x of [-2.21, -1.49]) for (const z of [1.92, 2.20]) box(M.navy, x, .51, z, .05, .38, .05);
  for (const z of [1.91, 2.05, 2.19]) box(M.wood, -1.85, .735, z, .92, .06, .115, { uv: .65 });
  for (const x of [-2.21, -1.49]) box(M.navy, x, .91, 1.91, .05, .46, .05);
  for (const y of [.91, 1.08]) box(M.wood, -1.85, y, 1.905, .92, .12, .045, { uv: .65 });
  for (const x of [-2.21, -1.49]) {
    box(M.navy, x, .84, 2.20, .035, .15, .035);
    box(M.wood, x, .94, 2.05, .065, .05, .38, { uv: .65 });
  }
  plant(2.21, 2.02);
  plant(-2.16, -2.06, -1);
  soft(M.teal, 2.435, .63, -.20, .34, .62, .36, .026);
  soft(M.navy, 2.435, .96, -.20, .38, .06, .40, .018);
  box(M.charcoal, 2.610, .79, -.20, .014, .06, .20);

  roofSculptures();
  fountain();

  // Connected gutters, downpipes with clips, roof vents and bracketed condenser.
  for (const x of [-2.345, .905]) box(M.teal, x, 3.235, -.15, .055, .055, 3.48);
  for (const [x, z] of [[-2.355, -1.69], [.915, 1.30]]) {
    cyl(M.teal, x, 1.76, z, .028, 2.88);
    box(M.teal, x, 3.205, z - .04, .065, .065, .14);
    for (const y of [.56, 1.78, 2.92]) box(M.brass, x, y, z, .09, .028, .09);
    box(M.teal, x, .365, z + .055, .058, .06, .15);
  }
  for (const x of [-1.60, -.48]) {
    cyl(M.steel, x, 3.56, -1.23, .075, .36);
    cyl(M.charcoal, x, 3.74, -1.23, .10, .035);
    cyl(M.steel, x, 3.79, -1.23, .14, .055);
  }
  box(M.navy, -.58, 1.32, -1.87, .85, 2.0, .10);
  box(M.teal, -.58, 1.32, -1.93, .72, 1.87, .035);
  box(M.brass, -.80, 1.23, -1.96, .035, .22, .035);
  box(M.stone, -.58, .365, -2.04, 1.02, .09, .34);
  print('backstage', -.58, 2.42, -1.827, .94, .27, '-z');
  box(M.navy, .15, 2.08, -1.875, .15, .25, .09);
  box(M.butter, .15, 2.08, -1.935, .09, .17, .045);
  box(M.brass, .15, 2.225, -1.90, .22, .04, .18);
  for (const x of [-1.96, -1.37]) {
    box(M.steel, x, 1.89, -1.87, .055, .33, .08);
    box(M.steel, x, 1.77, -2.0, .055, .055, .35);
  }
  soft(M.ivory, -1.66, 2.02, -1.99, .87, .49, .34, .025);
  cyl(M.navy, -1.81, 2.02, -2.17, .17, .018, 'z', 12);
  cyl(M.steel, -1.81, 2.02, -2.185, .13, .012, 'z', 12);
  for (const y of [1.90, 1.96, 2.02, 2.08, 2.14]) {
    box(M.ivory, -1.81, y, -2.195, .28, .014, .015);
    box(M.steel, -1.40, y, -2.17, .17, .017, .017);
  }
  box(M.cream, -1.16, 1.18, -1.858, .055, 1.70, .055);

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Opera theatre exceeds town budget: ${points} points`);
  return {
    materials: [
      { name: 'Cream lime plaster', texture: 0 },
      { name: 'Warm cut stone paving and sills', texture: 1 },
      { name: 'Patinated teal copper roofs', texture: 2 },
      { name: 'Oak bench and ticket counter', texture: 3 },
      { name: 'Opaque sky glass and curtain edges', texture: 4 },
      { name: 'Korean theatre signage and glazed interior scenes', texture: 5 },
      ...[
        ['Ivory columns and frames', P.ivory], ['Cream stone joints', P.cream],
        ['Matte antique brass', P.brass], ['Navy joinery', P.navy], ['Teal rainware', P.teal],
        ['Ballet pink', P.blush], ['Dusty rose velvet', C.rose], ['Matte steel', P.steel],
        ['Charcoal vents', P.charcoal], ['Fountain water', P.sky], ['Terracotta', P.clay],
        ['Sage', P.sage], ['Green leaves', C.leaf], ['Potting soil', C.dark],
        ['Warm porch light', P.butter], ['Peach', P.peach],
      ].map(([name, color]) => ({ name, color: linear(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 128, seed: 91061 }),
      await concreteTexture(mix(P.sand, P.ivory, .40), { size: 128, joint: .50, seed: 121061 }),
      await metalTexture(C.copper, { size: 128, seed: 61061 }),
      await woodTexture('oak', { size: 128, marks: false, seed: 3061 }),
      await glassTexture({ size: 128, tint: P.sky, curtain: P.blush, seed: 111061 }),
      await theatreAtlas(),
    ],
    bake: { rays: 48, far: 1.2, strength: .30 },
  };
}
