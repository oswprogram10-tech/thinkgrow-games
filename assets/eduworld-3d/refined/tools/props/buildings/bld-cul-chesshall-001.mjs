// 체스 파빌리온 & 전략 게임 홀: keep the original flat-roofed, two-storey hall,
// checker frieze, rooftop ivory/dark kings, side chess table, and pavement clock.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, woodTexture, concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 10 };
const tube = { seg: 8, res: 10 };

function patch(mat, x, y, z, w, h, face, rect) {
  const p = decal(mat, x, y, z, w, h, face);
  const [u, v, a, b] = rect.map((n) => n / 256);
  p.uvs = [u, v + b, u + a, v + b, u + a, v, u, v];
  return p;
}

// Low-poly turned stone and ceramic. Duplicate profile rings allow crisp collars.
function turned(mat, x, base, z, profile, segments = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [height, radius] = profile[j];
    const before = profile[Math.max(0, j - 1)], after = profile[Math.min(profile.length - 1, j + 1)];
    const dy = after[0] - before[0], dr = after[1] - before[1], length = Math.hypot(dy, dr) || 1;
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(x + radius * c, base + height, z + radius * s);
      normals.push(dy / length * c, -dr / length, dy / length * s);
      uvs.push(i / segments, height);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const bounds = { min: [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k))) };
  const part = { material: mat, positions, normals, uvs, indices, box: bounds };
  allParts().push(part);
  return part;
}

async function signs() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="9" fill="${ink(P.teal)}"/>
    <rect x="5" y="5" width="502" height="118" rx="6" fill="none" stroke="${ink(P.brass)}" stroke-width="3"/>
    <g fill="${ink(P.ivory)}" text-anchor="middle" font-family="WenQuanYi Zen Hei">
      <text x="256" y="58" font-size="46">체스 파빌리온</text>
      <text x="256" y="103" font-size="29">&amp; 전략 게임 홀</text>
    </g>
    <g fill="${ink(P.butter)}"><path d="M28 78h25v6H28zm4-5h17l-4-22h-9zm6-27h5V27h-5zm-6-13h17v5H32z"/>
      <path d="M459 78h25v6h-25zm4-5h17l-4-22h-9zm6-27h5V27h-5zm-6-13h17v5h-17z"/></g>
  </svg>`, 512, 128);
}

async function rooms() {
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const data = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  let content = '';
  for (let i = 0; i < 4; i++) {
    const x = i % 2 * 128, y = Math.floor(i / 2) * 128;
    const books = [P.clay, P.sage, P.butter, P.lilac, P.teal, P.peach].map((c, j) =>
      `<rect x="${x + 16 + j * 9}" y="${y + 65 - j % 3 * 4}" width="7" height="${21 + j % 3 * 4}" rx="1" fill="${ink(c)}"/>`).join('');
    content += `<g><image href="${data}" x="${x}" y="${y}" width="128" height="128"/>
      <rect x="${x + 12}" y="${y + 42}" width="104" height="76" fill="${ink(P.sand)}" opacity=".58"/>
      <rect x="${x + 16}" y="${y + 58}" width="64" height="4" fill="${ink(WOODS.walnut.base)}"/>
      ${books}<rect x="${x + 13}" y="${y + 86}" width="70" height="4" fill="${ink(WOODS.walnut.base)}"/>
      <path d="M${x + 26} ${y + 107}h76v5H${x + 26}z M${x + 36} ${y + 112}h5v16h-5z M${x + 90} ${y + 112}h5v16h-5z" fill="${ink(WOODS.oak.base)}"/>
      <rect x="${x + 47}" y="${y + 99}" width="35" height="8" fill="${ink(P.ivory)}"/>
      <path d="M${x + 49} ${y + 99}h5v4h-5zm10 0h5v4h-5zm10 0h5v4h-5zm10 0h4v4h-4z" fill="${ink(P.navy)}"/>
      <path d="M${x + 55} ${y + 99}v-9h3v9m12 0v-12h4v12" stroke="${ink(P.charcoal)}" stroke-width="3"/>
      <path d="M${x + 24} ${y + 20}v13m-10 7 10-8 10 8z" fill="${ink(P.butter)}" stroke="${ink(P.brass)}" stroke-width="2"/>
      <path d="M${x + 14} ${y + 8}h18L${x + 112} ${y + 104}v19z" fill="${ink(P.white)}" opacity=".14"/>
      <path d="M${x + 4} ${y + 6}q10 24 3 98m113-98q-9 35-3 98" stroke="${ink(P.ivory)}" stroke-width="7" fill="none" opacity=".8"/>
    </g>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${content}</svg>`, 256, 256);
}

async function details() {
  let checks = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    checks += `<rect x="${x * 16}" y="${y * 16}" width="16" height="16" fill="${ink((x + y) % 2 ? P.navy : P.ivory)}"/>`;
  }
  let clocks = '';
  for (const x of [160, 224]) {
    clocks += `<circle cx="${x}" cy="33" r="27" fill="${ink(P.brass)}"/><circle cx="${x}" cy="33" r="23" fill="${ink(P.ivory)}"/>
      <g stroke="${ink(P.charcoal)}" stroke-width="2.5"><path d="M${x} 12v4m0 34v4m-21-21h4m34 0h4"/>
      <path d="M${x} 33l-9-12m9 12 11-4" fill="none" stroke-linecap="round"/></g><circle cx="${x}" cy="33" r="2.5" fill="${ink(P.clay)}"/>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${ink(P.ivory)}"/>${checks}
    <rect x="128" width="128" height="64" fill="${ink(WOODS.walnut.base)}"/>${clocks}
    <rect x="128" y="68" width="128" height="30" rx="4" fill="${ink(P.teal)}"/>
    <text x="192" y="89" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${ink(P.ivory)}">24-3</text>
    <rect x="128" y="102" width="128" height="26" rx="4" fill="${ink(P.ivory)}"/>
    <text x="192" y="122" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${ink(P.teal)}">영업중</text>
    <rect x="2" y="132" width="124" height="122" rx="5" fill="${ink(P.navy)}"/>
    <g text-anchor="middle" font-family="WenQuanYi Zen Hei" fill="${ink(P.ivory)}">
      <text x="64" y="159" font-size="20">오늘의 한 수</text>
      <text x="64" y="236" font-size="14">체스 · 바둑 · 보드게임</text>
      <text x="64" y="250" font-size="11">함께 배우고 즐겨요</text>
    </g>
    <g transform="translate(39 169)"><rect width="50" height="50" fill="${ink(P.ivory)}"/>
      <path d="M0 0h12.5v12.5H0zm25 0h12.5v12.5H25zm-12.5 12.5H25V25H12.5zm25 0H50V25H37.5zM0 25h12.5v12.5H0zm25 0h12.5v12.5H25zm-12.5 12.5H25V50H12.5zm25 0H50V50H37.5z" fill="${ink(P.teal)}"/>
      <path d="M18 40h16v4H18zm3-4 3-15h4l3 15zm3-19h4V7h-4zm-3-7h10v4H21z" fill="${ink(P.charcoal)}"/>
    </g>
    <rect x="132" y="134" width="120" height="57" rx="4" fill="${ink(P.cream)}" stroke="${ink(P.brass)}" stroke-width="2"/>
    <text x="192" y="157" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${ink(P.navy)}">동네 전략 모임</text>
    <text x="192" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="${ink(P.teal)}">토요일 14:00</text>
    <rect x="132" y="198" width="120" height="54" rx="4" fill="${ink(P.teal)}"/>
    <text x="192" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${ink(P.ivory)}">전략 게임 홀</text>
    <text x="192" y="241" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${ink(P.ivory)}">체스 · 바둑</text>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const textures = [
    await plasterTexture(P.cream, { size: 256 }),
    await woodTexture('oak', { size: 256, marks: false }),
    await concreteTexture(P.sand, { size: 128, joint: .5 }),
    await rooms(), await signs(), await details(),
  ];
  const materials = [
    { name: 'Warm cream rendered walls', texture: 0 },
    { name: 'Oak terrace and furniture', texture: 1 },
    { name: 'Sandy concrete steps and sills', texture: 2 },
    { name: 'Opaque reflected glass with game rooms', texture: 3 },
    { name: 'Korean chess pavilion name', texture: 4 },
    { name: 'Chessboards clocks and neighbourhood notices', texture: 5 },
  ];
  const M = { wall: 0, wood: 1, stone: 2, glass: 3, sign: 4, print: 5 };
  for (const name of ['ivory', 'navy', 'charcoal', 'teal', 'butter', 'brass', 'sage', 'clay', 'steel', 'mint', 'peach']) {
    M[name] = materials.push({ name, color: rgb(name === 'charcoal' ? P[name].map((v) => v * .72) : P[name]) }) - 1;
  }
  M.walnut = materials.push({ name: 'Walnut chess clock', color: rgb(WOODS.walnut.base) }) - 1;

  // The full catalog footprint is the original raised terrace. All details stay inside it.
  roundedBox(M.stone, 0, .07, 0, row.w, .14, row.d, .035, soft);
  roundedBox(M.wood, 0, .19, -.08, 5.04, .10, 4.48, .025, { ...soft, uv: 1.8 });
  box(M.stone, 0, .18, 2.24, 1.32, .08, .32);
  box(M.stone, 0, .23, 2.26, 1.15, .02, .28);
  box(M.stone, -2.10, .19, 2.14, .48, .10, .48);
  box(M.brass, 0, .246, 2.34, 1.12, .012, .035);

  // Offset main mass and the open right-hand patio match the source silhouette.
  roundedBox(M.wall, -.65, 1.875, -.13, 3.55, 3.27, 3.94, .045, { seg: 1, res: .85, uv: 2 });
  box(M.navy, -.65, .39, -.13, 3.58, .30, 3.97);
  box(M.brass, -.65, 2.22, -.13, 3.60, .075, 3.99);
  box(M.ivory, -.65, 3.48, -.13, 3.62, .14, 4.01);
  roundedBox(M.navy, -.65, 3.59, -.13, 3.78, .12, 4.14, .025, soft);
  roundedBox(M.stone, -.65, 3.70, -.13, 3.66, .10, 4.03, .025, soft);
  box(M.ivory, -.65, 3.768, -.13, 3.58, .036, 3.95);
  for (const x of [-2.36, 1.06]) box(M.ivory, x, 1.32, 1.865, .10, 1.58, .08);

  // A familiar black/ivory checker frieze above a generous, legible Korean sign.
  for (let j = 0; j < 2; j++) for (let i = 0; i < 10; i++) {
    box((i + j) % 2 ? M.ivory : M.navy, -2.18 + i * .34, 3.16 + j * .20, 1.869, .325, .18, .045);
  }
  roundedBox(M.walnut, -.65, 2.72, 1.89, 3.36, .66, .10, .035, soft);
  decal(M.sign, -.65, 2.72, 1.943, 3.26, .60, '+z');

  function window(x, y, z, w, h, facing, cell = 0, divided = true) {
    const side = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
    const at = (u, v, out) => side ? [x + sign * out, y + v, z - sign * u] : [x + sign * u, y + v, z + sign * out];
    const slab = (mat, u, v, out, a, b, thick) => box(mat, ...at(u, v, out), side ? thick : a, b, side ? a : thick);
    slab(M.navy, 0, 0, .026, w + .13, h + .13, .07);
    patch(M.glass, ...at(0, 0, .064), w, h, facing, [(cell % 2) * 128, Math.floor(cell / 2) * 128, 128, 128]);
    for (const u of [-w / 2, w / 2]) slab(M.ivory, u, 0, .083, .055, h + .04, .045);
    for (const v of [-h / 2, h / 2]) slab(M.ivory, 0, v, .083, w + .05, .055, .045);
    if (divided) slab(M.teal, 0, 0, .088, .035, h, .035);
    slab(M.stone, 0, -h / 2 - .075, .07, w + .23, .09, .16);
  }
  window(-1.53, 1.29, 1.84, 1.13, 1.22, '+z', 0);
  window(.79, 1.32, 1.84, .40, 1.15, '+z', 1, false);
  for (const z of [-1.17, .72]) {
    window(-2.425, 1.28, z, 1.04, 1.20, '-x', 2);
    window(-2.425, 2.88, z, .92, .63, '-x', 3);
    window(1.125, 1.29, z, 1.01, 1.20, '+x', 1);
    window(1.125, 2.88, z, .92, .63, '+x', 3);
  }
  for (const x of [-1.67, .36]) window(x, 1.35, -2.10, .96, 1.06, '-z', 2);
  window(-.66, 2.85, -2.10, 1.58, .64, '-z', 3);
  box(M.wood, -2.465, 1.53, -.23, .08, .39, .64);
  patch(M.print, -2.508, 1.53, -.23, .58, .31, '-x', [132, 134, 120, 57]);

  // The actual door and recessed push bar meet the +z entrance at x=0, z=2.4.
  for (const x of [-.49, .49]) box(M.ivory, x, 1.235, 2.11, .095, 1.99, .58);
  box(M.navy, 0, 1.235, 2.345, .89, 1.99, .07);
  patch(M.glass, 0, 1.28, 2.382, .78, 1.70, '+z', [0, 0, 128, 128]);
  for (const x of [-.425, .425]) box(M.teal, x, 1.24, 2.39, .045, 1.98, .02);
  for (const y of [.29, 2.20]) box(M.teal, 0, y, 2.39, .89, .07, .02);
  box(M.teal, 0, .405, 2.39, .86, .17, .02);
  box(M.brass, 0, 1.10, 2.393, .64, .035, .014);
  patch(M.print, 0, 1.77, 2.394, .38, .12, '+z', [128, 102, 128, 26]);
  box(M.teal, -.70, 2.01, 1.899, .36, .17, .03);
  patch(M.print, -.70, 2.01, 1.916, .33, .13, '+z', [128, 68, 128, 30]);

  // Butter canvas canopy, shallow enough to remain in the footprint.
  const canopy = roundedBox(M.butter, 0, 2.335, 1.92, 1.80, .08, .90, .025, soft);
  transform(canopy, { rotX: 8, about: [0, 2.335, 1.92] });
  for (let i = 0; i < 8; i++) {
    const x = -.77 + i * .22;
    const p = box(i % 2 ? M.ivory : M.butter, x, 2.379, 1.92, .21, .012, .88);
    transform(p, { rotX: 8, about: [0, 2.335, 1.92] });
    box(i % 2 ? M.ivory : M.butter, x, 2.225, 2.369, .21, .14, .035);
  }
  box(M.brass, 0, 2.155, 2.369, 1.80, .018, .035);
  for (const x of [-.78, .78]) {
    const brace = box(M.brass, x, 2.15, 2.08, .025, .025, .58);
    transform(brace, { rotX: -30, about: [x, 2.15, 2.08] });
  }
  box(M.navy, .79, 2.13, 1.90, .18, .08, .13);
  box(M.butter, .79, 2.078, 1.905, .13, .032, .09);

  // Original walnut rooftop pedestal and the two unmistakable chess landmarks.
  roundedBox(M.walnut, -.64, 3.893, -.21, 2.75, .214, 1.55, .025, soft);
  patch(M.print, -.64, 4.002, -.21, 2.60, 1.40, 'up', [0, 0, 128, 128]);
  for (const x of [-1.29, .06]) cylinder(M.teal, x, 4.035, -.21, .47, .06, { ...tube, seg: 12 });
  turned(M.ivory, -1.29, 4.065, -.21, [
    [0, 0], [0, .42], [.035, .46], [.10, .46], [.16, .39], [.23, .35], [.30, .33],
    [.83, .22], [1.02, .21], [1.08, .29], [1.15, .30], [1.20, .26], [1.42, .40], [1.48, .41], [1.49, 0],
  ]);
  cylinder(M.brass, -1.29, 5.182, -.21, .306, .075, { ...tube, seg: 12 });
  cylinder(M.brass, -1.29, 5.544, -.21, .41, .035, { ...tube, seg: 12 });
  box(M.brass, -1.29, 5.723, -.21, .105, .354, .105);
  roundedBox(M.brass, -1.29, 5.785, -.21, .34, .095, .105, .013, soft);
  turned(M.charcoal, .06, 4.065, -.21, [[0, 0], [0, .40], [.05, .43], [.12, .43], [.23, .35], [.34, .31], [.42, .22], [.43, 0]]);
  box(M.charcoal, .06, 4.91, -.21, .29, .94, .28);
  roundedBox(M.charcoal, .06, 5.31, -.21, .65, .25, .30, .025, soft);
  box(M.charcoal, .06, 5.40, -.21, .28, .65, .28);
  box(M.brass, .218, 4.98, -.21, .018, .70, .20);

  // Small roof extractor, rainwater system and a bracket-mounted rear AC.
  cylinder(M.steel, .66, 3.955, -1.58, .13, .34, tube);
  cylinder(M.navy, .66, 4.15, -1.58, .20, .06, tube);
  cylinder(M.teal, -2.34, 1.87, -2.215, .038, 3.20, tube);
  box(M.teal, -2.34, 3.47, -2.15, .10, .08, .20);
  for (const y of [.55, 1.74, 3.08]) box(M.brass, -2.34, y, -2.215, .12, .05, .095);
  box(M.ivory, -.55, .91, -2.245, .88, .50, .25);
  cylinder(M.navy, -.76, .91, -2.382, .175, .018, { ...tube, axis: 'z', seg: 12 });
  cylinder(M.steel, -.76, .91, -2.394, .147, .012, { ...tube, axis: 'z', seg: 12 });
  for (let i = 0; i < 5; i++) box(M.navy, -.76, .805 + i * .052, -2.392, .24, .009, .008);
  for (let i = 0; i < 5; i++) box(M.steel, -.29, .79 + i * .055, -2.378, .18, .014, .022);
  for (const x of [-.88, -.22]) {
    box(M.navy, x, .635, -2.23, .055, .07, .32);
    box(M.navy, x, .70, -2.11, .055, .21, .055);
  }

  // Outdoor game table, paired seating and actual miniature pieces.
  const tx = 1.88, tz = -.80;
  roundedBox(M.wood, tx, .99, tz, 1.02, .095, .95, .025, soft);
  box(M.ivory, tx, 1.044, tz, .88, .018, .81);
  patch(M.print, tx, 1.055, tz, .70, .70, 'up', [0, 0, 128, 128]);
  box(M.stone, tx, .605, tz, .25, .73, .25);
  box(M.stone, tx, .285, tz, .56, .09, .52);
  for (const [x, z, color] of [[1.68, -.99, M.ivory], [2.04, -.62, M.navy], [1.91, -.90, M.ivory], [1.76, -.65, M.navy]]) {
    cylinder(color, x, 1.078, z, .043, .045, tube);
    cylinder(color, x, 1.13, z, .022, .075, tube);
  }
  roundedBox(M.walnut, 1.88, 1.103, -1.16, .28, .095, .12, .012, soft);
  patch(M.print, 1.88, 1.103, -1.098, .25, .085, '+z', [128, 0, 128, 64]);
  for (const x of [1.81, 1.95]) box(M.brass, x, 1.159, -1.16, .055, .022, .055);
  // The rear seat is a little park bench used by one of the two players.
  for (const x of [1.49, 2.26]) for (const z of [-1.90, -1.60]) box(M.navy, x, .405, z, .055, .33, .055);
  for (const z of [-1.90, -1.77, -1.64]) box(M.wood, tx, .59, z, .98, .065, .11);
  for (const x of [1.47, 2.28]) box(M.navy, x, .73, -1.94, .045, .64, .045);
  for (const y of [.80, .98]) box(M.wood, tx, y, -1.94, .98, .12, .04);
  for (const x of [1.72, 2.04]) for (const z of [-.03, .21]) box(M.teal, x, .41, z, .05, .34, .05);
  roundedBox(M.wood, tx, .60, .09, .53, .07, .45, .035, soft);

  // The source's large double-dial chess clock stays a freestanding street prop.
  roundedBox(M.navy, 1.89, .31, 1.64, 1.16, .14, .58, .025, soft);
  roundedBox(M.walnut, 1.89, .66, 1.64, 1.07, .59, .42, .045, soft);
  patch(M.print, 1.89, .67, 1.853, .99, .49, '+z', [128, 0, 128, 64]);
  for (const x of [1.62, 2.15]) box(M.brass, x, .982, 1.64, .18, .065, .14);

  function plant(x, z, s = 1) {
    turned(M.clay, x, .24, z, [[0, 0], [0, .13 * s], [.25 * s, .18 * s], [.28 * s, .18 * s], [.28 * s, 0]], 8);
    cylinder(M.walnut, x, .52 * s + .24 * (1 - s), z, .15 * s, .02, tube);
    for (const [dx, dz, h] of [[-.10, .02, .37], [.11, .04, .31], [0, -.06, .46]]) {
      turned(M.sage, x + dx * s, .47 * s + .24 * (1 - s), z + dz * s,
        [[0, 0], [.07 * s, .13 * s], [h * .60 * s, .16 * s], [h * s, .015]], 7);
    }
  }
  plant(-2.10, 2.14);
  plant(2.28, -2.02, .82);

  // A framed board and a tidy bin make the patio feel used between games.
  for (const x of [1.39, 1.92]) box(M.wood, x, .57, .75, .045, .66, .06);
  roundedBox(M.wood, 1.655, .83, .75, .68, .78, .09, .025, soft);
  patch(M.print, 1.655, .83, .798, .59, .69, '+z', [0, 128, 128, 128]);
  roundedBox(M.teal, 2.28, .47, .65, .32, .46, .34, .035, soft);
  box(M.navy, 2.28, .72, .65, .35, .05, .37);
  box(M.ivory, 2.28, .53, .825, .11, .08, .012);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .43 } };
}
