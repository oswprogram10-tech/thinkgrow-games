// 복사·출력점: the original one-storey cream shop, low hipped roof,
// full-width green canopy, middle entrance and wooden street cabinet.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  glassTexture, drawing } from '../../style.mjs';

const rgb = c => `rgb(${c.join(',')})`;
const rgba = c => [...c.map(v => v / 255), 1];
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
const font = 'WenQuanYi Zen Hei';
const text = (x, y, s, size, fill = C.ivory, extra = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="${font}" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;

function signs() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="2" y="2" width="508" height="96" rx="9" fill="${C.ivory}"/>
    <rect x="7" y="7" width="498" height="86" rx="6" fill="none" stroke="${C.teal}" stroke-width="2"/>
    <rect x="14" y="15" width="72" height="70" rx="7" fill="${C.teal}"/>
    <path d="M29 39h42v34H29zM36 25h28v20H36zM36 66h28v16H36z" fill="${C.ivory}"/>
    <path d="M36 54h28M42 71h16M42 77h16" stroke="${C.teal}" stroke-width="3"/>
    <circle cx="64" cy="49" r="3" fill="${C.butter}"/>
    ${text(295, 62, '복사·출력점', 60, C.charcoal, 'font-weight="bold"')}
    ${text(295, 85, '제본 · 코팅 · 스캔', 19, C.navy)}
    <rect x="0" y="100" width="128" height="60" rx="5" fill="${C.cream}"/>
    ${text(64, 126, '영업중', 26, C.teal)}
    ${text(64, 148, '09:00–19:00', 14, C.navy)}
    <rect x="128" y="100" width="96" height="60" rx="5" fill="${C.navy}"/>
    ${text(176, 140, '21-1', 31)}
    <rect x="224" y="100" width="96" height="60" fill="${C.sage}"/>
    ${text(272, 125, '출력물', 21, C.charcoal)}
    ${text(272, 149, '찾는 곳', 21, C.charcoal)}
    <rect x="320" y="100" width="96" height="60" fill="${C.mint}"/>
    ${text(368, 125, '종이', 23, C.navy)}
    ${text(368, 149, '분리수거', 16, C.navy)}
    <rect x="416" y="100" width="96" height="60" fill="${C.cream}"/>
    ${text(464, 136, '밀어요', 21, C.navy)}
    <rect x="0" y="160" width="144" height="96" rx="6" fill="${C.navy}"/>
    ${text(72, 190, '복사 · 출력', 23)}
    ${text(72, 217, '제본 · 코팅', 20, C.butter)}
    ${text(72, 242, 'A4 / A3', 18)}
    <rect x="144" y="160" width="96" height="96" fill="${C.ivory}"/>
    <circle cx="192" cy="208" r="39" fill="${C.steel}" stroke="${C.warmGrey}" stroke-width="3"/>
    <g fill="${C.navy}">
      <path d="M192 208q-22-34-3-27q12 8 3 27m0 0q38-8 19 8q-14 6-19-8m0 0q-8 38-16 16q-1-14 16-16"/>
      <circle cx="192" cy="208" r="6"/>
    </g>
    <rect x="240" y="160" width="128" height="96" fill="${C.teal}"/>
    ${text(304, 195, '작업실', 24)}
    ${text(304, 225, '관계자 외 출입금지', 12)}
    <rect x="368" y="160" width="144" height="96" fill="${C.cream}"/>
    ${text(440, 191, '컬러 출력', 23, C.teal)}
    <rect x="389" y="205" width="26" height="30" fill="${C.sky}"/>
    <rect x="420" y="205" width="26" height="30" fill="${C.blush}"/>
    <rect x="451" y="205" width="26" height="30" fill="${C.butter}"/>
  </svg>`;
}

// Opaque illustrated views into the little workshop. Separate reflected glass
// is still visible above and around these views; no alpha-dependent panes.
function shopRooms() {
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">`;
  for (let k = 0; k < 4; k++) {
    svg += `<g transform="translate(${(k % 2) * 128} ${Math.floor(k / 2) * 128})">
      <rect width="128" height="128" fill="${C.teal}"/>
      <path d="M5 9h118v94H5z" fill="${C.mint}"/>
      <path d="M5 99h118v29H5z" fill="${C.sky}"/>
      <rect x="12" y="13" width="104" height="5" rx="2" fill="${C.ivory}"/>
      <rect x="15" y="89" width="100" height="5" fill="${C.sand}"/>`;
    if (k === 0 || k === 2) {
      svg += `<path d="M22 54h61v60H22z" fill="${C.ivory}"/>
        <rect x="26" y="49" width="51" height="9" rx="2" fill="${C.steel}"/>
        <path d="M32 37h37l9 12H26z" fill="${C.charcoal}"/>
        <path d="M34 35h29l7 10H30z" fill="${C.white}"/>
        <rect x="60" y="58" width="18" height="10" rx="2" fill="${C.navy}"/>
        <rect x="63" y="60" width="10" height="5" fill="${C.sky}"/>
        <path d="M29 76h45v9H29z" fill="${C.navy}"/>
        <path d="M31 77h34l-4 6H29z" fill="${C.white}"/>
        <path d="M28 95h48m-48 10h48" stroke="${C.warmGrey}" stroke-width="2"/>
        <circle cx="29" cy="115" r="3" fill="${C.navy}"/>
        <circle cx="76" cy="115" r="3" fill="${C.navy}"/>
        <rect x="92" y="45" width="12" height="44" fill="${C.cream}"/>
        <ellipse cx="98" cy="45" rx="6" ry="3" fill="${C.white}"/>
        <rect x="107" y="54" width="9" height="35" fill="${C.peach}"/>
        <ellipse cx="111.5" cy="54" rx="4.5" ry="2.5" fill="${C.ivory}"/>`;
    } else {
      svg += `<path d="M12 30h105v5H12zm0 28h105v5H12z" fill="${C.sand}"/>
        <path d="M16 13v44m96-44v44" stroke="${C.warmGrey}" stroke-width="3"/>`;
      for (let i = 0; i < 7; i++) svg += `<rect x="${19 + i * 13}" y="${i % 2 ? 39 : 41}" width="9" height="${i % 2 ? 19 : 17}" fill="${[C.blush, C.sky, C.butter, C.ivory, C.lilac, C.sage, C.peach][i]}"/><path d="M${23 + i * 13} 44v10" stroke="${C.ivory}" stroke-width="1"/>`;
      svg += `<rect x="16" y="85" width="96" height="7" fill="${C.sand}"/>
        <rect x="24" y="72" width="34" height="12" fill="${C.white}"/>
        <path d="M26 76h29m-29 4h29" stroke="${C.warmGrey}" stroke-width="1"/>
        <rect x="68" y="73" width="33" height="10" fill="${C.lilac}"/>
        <path d="M70 76h28m-28 4h28" stroke="${C.ivory}" stroke-width="1"/>
        <path d="M25 93v25m76-25v25" stroke="${C.navy}" stroke-width="4"/>`;
    }
    svg += `<path d="M89 10L39 111m69-101L60 110" stroke="${C.white}" stroke-opacity=".13" stroke-width="7"/>
      <path d="M0 0h8l4 128H0zm128 0h-8l-3 128h11z" fill="${C.ivory}"/>
    </g>`;
  }
  return svg + '</svg>';
}

// Four true sloping roof faces retain the original short horizontal hip ridge.
function hipRoof(mat, trim) {
  const x = 2.56, z0 = -2.2775, z1 = 1.6325, ridgeZ = -0.3225;
  const y = 2.62, top = 3.29, rx = 1.255;
  const a = [-x, y, z0], b = [x, y, z0], c = [x, y, z1], d = [-x, y, z1];
  const l = [-rx, top, ridgeZ], r = [rx, top, ridgeZ];
  for (const face of [[a, l, r, b], [d, c, r, l], [a, d, l], [b, r, c]]) {
    const u = face[1].map((v, k) => v - face[0][k]), v = face[2].map((v, k) => v - face[0][k]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const flip = n[1] < 0, len = Math.hypot(...n);
    n = n.map(v => v / len * (flip ? -1 : 1));
    const positions = face.flat(), indices = [];
    for (let i = 1; i < face.length - 1; i++) indices.push(...(flip ? [0, i + 1, i] : [0, i, i + 1]));
    allParts().push({ material: mat, positions, normals: face.flatMap(() => n),
      uvs: face.flatMap(p => [p[0] / 1.8, p[2] / 1.8]), indices,
      box: { min: [0, 1, 2].map(k => Math.min(...face.map(p => p[k]))),
        max: [0, 1, 2].map(k => Math.max(...face.map(p => p[k]))) } });
  }
  for (const z of [z0 + 0.025, z1 - 0.025]) roundedBox(trim, 0, 2.595, z, 5.12, 0.09, 0.05, 0.015, { seg: 1, res: 8 });
  for (const sx of [-1, 1]) box(trim, sx * 2.535, 2.595, -0.3225, 0.05, 0.09, 3.91);
  roundedBox(trim, 0, 3.29, ridgeZ, 2.59, 0.08, 0.10, 0.025, { seg: 1, res: 8 });
  // Slim raised hip flashings terminate in the existing ridge and fascia.
  for (const [a, b] of [[[-2.52, 2.637, z0 + 0.035], l], [[2.52, 2.637, z0 + 0.035], r],
    [[-2.52, 2.637, z1 - 0.035], l], [[2.52, 2.637, z1 - 0.035], r]]) {
    const d = b.map((v, k) => v - a[k]);
    const p = box(trim, 0, 0, 0, 0.035, 0.025, Math.hypot(...d));
    transform(p, { rotX: -Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180 / Math.PI });
    transform(p, { rotY: Math.atan2(d[0], d[2]) * 180 / Math.PI,
      move: a.map((v, k) => (v + b[k]) / 2) });
  }
}

export default async function make(row) {
  const M = { wall: 0, brick: 1, roof: 2, glass: 3, signs: 4, rooms: 5,
    ivory: 6, teal: 7, sage: 8, navy: 9, steel: 10, dark: 11,
    oak: 12, clay: 13, mint: 14, stone: 15, butter: 16, paper: 17, blush: 18 };
  const materials = [
    { name: 'Warm cream plaster', texture: 0 },
    { name: 'Sand brick plinth', texture: 1 },
    { name: 'Matte blue slate hipped roof', texture: 2 },
    { name: 'Opaque reflected shop glass', texture: 3 },
    { name: 'Original Korean shop lettering and notices', texture: 4 },
    { name: 'Opaque copy workshop views', texture: 5 },
    ...[['Ivory painted frames', P.ivory], ['Teal shop joinery', P.teal],
      ['Sage canvas and foliage', P.sage], ['Navy roof edging', P.navy],
      ['Galvanised fittings', P.steel], ['Dark recesses', P.charcoal],
      ['Oak cabinet and bench', WOODS.oak.base], ['Clay plant pots', P.clay],
      ['Mint foliage', P.mint], ['Sandstone steps and sills', P.sand],
      ['Warm entrance lamp', P.butter], ['Paper stacks', P.white],
      ['Blush sample cover', P.blush]].map(([name, c]) => ({ name, color: rgba(c) })),
  ];
  const textures = [
    await plasterTexture(P.cream, { size: 128 }),
    await brickTexture(P.sand, { rows: 9, mortar: P.cream, size: 128 }),
    await roofTexture(P.navy, { size: 256, rows: 9 }),
    await glassTexture({ tint: P.teal, curtain: P.ivory, size: 128 }),
    await drawing(signs(), 512, 256),
    await drawing(shopRooms(), 256, 256),
  ];
  function printed(mat, x, y, z, w, h, facing, r, tw = 512, th = 256) {
    const p = decal(mat, x, y, z, w, h, facing);
    const [u, v, rw, rh] = r;
    p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
    return p;
  }
  const sign = (x, y, z, w, h, facing, r) => printed(M.signs, x, y, z, w, h, facing, r);
  const room = (x, y, z, w, h, facing, k) => printed(M.rooms, x, y, z, w, h, facing,
    [(k % 2) * 128, Math.floor(k / 2) * 128, 128, 128], 256, 256);

  const front = 1.3825, back = -2.0275, cz = -0.3225;
  box(M.stone, 0, 0.09, cz, 4.77, 0.18, 3.56);
  roundedBox(M.wall, 0, 1.405, cz, 4.62, 2.45, 3.41, 0.045, { seg: 1, res: 0.85, uv: 1.7 });
  box(M.brick, 0, 0.365, front + 0.009, 4.61, 0.37, 0.025, { uv: 1.4 });
  box(M.brick, 0, 0.365, back - 0.009, 4.61, 0.37, 0.025, { uv: 1.4 });
  for (const s of [-1, 1]) {
    box(M.brick, s * 2.318, 0.365, cz, 0.025, 0.37, 3.40, { uv: 1.4 });
    box(M.ivory, s * 2.307, 1.36, front - 0.065, 0.085, 2.25, 0.12);
  }
  box(M.ivory, 0, 2.52, cz, 4.69, 0.09, 3.47);
  hipRoof(M.roof, M.navy);

  function window(x, y, z, w, h, facing, contents = -1) {
    const side = facing.endsWith('x'), sg = facing.startsWith('-') ? -1 : 1;
    const b = (mat, u, v, depth, a, bh, bd) => side
      ? box(mat, x + sg * depth, y + v, z - sg * u, bd, bh, a)
      : box(mat, x + sg * u, y + v, z + sg * depth, a, bh, bd);
    const at = (depth, dy = 0) => [x + (side ? sg * depth : 0), y + dy, z + (side ? 0 : sg * depth)];
    b(M.navy, 0, 0, 0.025, w + 0.12, h + 0.12, 0.065);
    b(M.ivory, 0, 0, 0.06, w + 0.06, h + 0.06, 0.065);
    decal(M.glass, ...at(0.095), w - 0.06, h - 0.06, facing);
    if (contents >= 0) room(...at(0.099, -0.035), w - 0.12, h - 0.17, facing, contents);
    b(M.ivory, 0, 0, 0.112, 0.045, h, 0.05);
    b(M.ivory, 0, h * 0.15, 0.115, w, 0.045, 0.05);
    b(M.stone, 0, -h / 2 - 0.065, 0.08, w + 0.23, 0.095, 0.25);
    b(M.ivory, 0, h / 2 + 0.07, 0.07, w + 0.15, 0.05, 0.17);
  }
  window(-1.43, 1.255, front, 1.23, 1.17, '+z', 0);
  window(1.43, 1.255, front, 1.23, 1.17, '+z', 1);
  for (const [z, k] of [[0.46, 1], [-1.12, 2]]) window(2.31, 1.35, z, 0.86, 1.27, '+x', k);
  window(-2.31, 1.62, -0.62, 1.27, 0.78, '-x');
  // A framed side notice makes the shop's purpose clear along the side lane.
  roundedBox(M.teal, 2.36, 2.23, -0.36, 0.09, 0.38, 1.02, 0.022, { seg: 1, res: 2 });
  sign(2.408, 2.23, -0.36, 0.94, 0.30, '+x', [368, 160, 144, 96]);

  // A shallow enclosed entry joins the original facade to the catalog door.
  const ex = row.entrance.x, ez = row.entrance.z;
  box(M.wall, ex, 1.13, 1.69, 1.12, 2.02, 0.68, { res: 0.8, uv: 1.7 });
  box(M.navy, ex, 1.125, ez - 0.025, 1.03, 2.01, 0.05);
  box(M.teal, ex, 1.13, ez + 0.004, 0.94, 1.94, 0.035);
  decal(M.glass, ex, 1.37, ez + 0.023, 0.76, 1.25, '+z');
  for (const dx of [-0.535, 0.535]) box(M.ivory, ex + dx, 1.125, ez, 0.07, 2.08, 0.105);
  for (const y of [0.13, 2.15]) box(M.ivory, ex, y, ez, 1.14, 0.07, 0.105);
  box(M.teal, ex, 0.37, ez + 0.03, 0.84, 0.39, 0.035);
  box(M.teal, ex, 0.75, ez + 0.03, 0.84, 0.05, 0.035);
  box(M.steel, ex + 0.26, 1.10, ez + 0.079, 0.027, 0.35, 0.037);
  for (const y of [0.95, 1.25]) box(M.steel, ex + 0.26, y, ez + 0.052, 0.027, 0.025, 0.065);
  sign(ex, 1.66, ez + 0.027, 0.40, 0.1875, '+z', [0, 100, 128, 60]);
  sign(ex - 0.18, 1.10, ez + 0.028, 0.22, 0.1375, '+z', [416, 100, 96, 60]);
  roundedBox(M.stone, ex, 0.04, ez + 0.035, 1.32, 0.08, 0.42, 0.02, { seg: 1, res: 3 });
  box(M.stone, ex, 0.10, ez - 0.025, 1.15, 0.04, 0.30);
  box(M.navy, ex + 0.72, 1.98, front + 0.082, 0.18, 0.26, 0.13);
  roundedBox(M.butter, ex + 0.72, 1.98, front + 0.16, 0.13, 0.18, 0.04, 0.025, { seg: 1, res: 1 });
  box(M.navy, ex + 0.72, 2.13, front + 0.12, 0.24, 0.055, 0.23);
  sign(ex - 0.72, 2.03, front + 0.025, 0.27, 0.16875, '+z', [128, 100, 96, 60]);

  // The broad original sage awning, with soft cream stripes and a valance.
  const awning = box(M.sage, 0, 2.27, 1.825, 4.82, 0.065, 0.904);
  transform(awning, { rotX: 8, about: [0, 2.27, 1.825] });
  for (let i = 0; i < 12; i++) {
    const x = -2.20 + i * 0.40;
    const stripe = box(M.ivory, x, 2.304, 1.825, 0.13, 0.007, 0.89);
    transform(stripe, { rotX: 8, about: [0, 2.27, 1.825] });
  }
  box(M.sage, 0, 2.178, 2.255, 4.82, 0.13, 0.045);
  for (let i = 0; i < 12; i++) box(M.ivory, -2.20 + i * 0.40, 2.178, 2.2755, 0.13, 0.13, 0.004);
  for (const x of [-2.13, 2.13]) {
    box(M.navy, x, 2.16, 1.65, 0.035, 0.035, 0.50);
    const brace = box(M.navy, x, 2.07, 1.56, 0.035, 0.27, 0.035);
    transform(brace, { rotX: -40, about: [x, 2.07, 1.56] });
  }
  for (const x of [-0.97, 0.97]) box(M.navy, x, 2.45, 1.80, 0.05, 0.37, 0.06);
  roundedBox(M.teal, 0, 2.74, 1.80, 2.92, 0.61, 0.13, 0.045, { seg: 1, res: 4 });
  sign(0, 2.74, 1.869, 2.84, 0.555, '+z', [0, 0, 512, 100]);

  // Keep the brown street prop in the original left-hand position: a print
  // pickup cabinet with packages, samples and an open paper-roll tray.
  roundedBox(M.oak, -1.48, 0.35, 1.975, 0.89, 0.70, 0.37, 0.025, { seg: 1, res: 2 });
  box(M.stone, -1.48, 0.725, 1.975, 0.96, 0.055, 0.42);
  for (const x of [-1.69, -1.27]) box(M.ivory, x, 0.40, 2.164, 0.37, 0.50, 0.012);
  for (const x of [-1.56, -1.40]) box(M.navy, x, 0.46, 2.179, 0.035, 0.045, 0.025);
  sign(-1.48, 0.59, 2.174, 0.54, 0.3375, '+z', [224, 100, 96, 60]);
  for (let i = 0; i < 3; i++) box(i === 2 ? M.blush : M.paper, -1.64 + i * 0.035, 0.7635 + i * 0.022, 1.98, 0.35, 0.022, 0.25);
  // A little standing service card is held by two feet on the oak counter.
  for (const x of [-1.73, -1.31]) box(M.navy, x, 0.85, 2.075, 0.035, 0.20, 0.08);
  roundedBox(M.oak, -1.52, 1.06, 2.075, 0.66, 0.46, 0.045, 0.02, { seg: 1, res: 2 });
  sign(-1.52, 1.06, 2.10, 0.60, 0.40, '+z', [0, 160, 144, 96]);
  cylinder(M.stone, -1.14, 0.89, 1.96, 0.10, 0.28, { seg: 8, res: 1 });
  for (const dx of [-0.035, 0.035]) cylinder(M.paper, -1.14 + dx, 1.11, 1.96, 0.027, 0.38, { seg: 8, res: 1 });

  // A small waiting bench, with fully connected feet and back, beside a pot.
  for (const x of [1.13, 1.92]) {
    box(M.navy, x, 0.215, 1.98, 0.055, 0.43, 0.25);
    box(M.navy, x, 0.60, 1.865, 0.045, 0.55, 0.045);
  }
  for (const z of [1.88, 2.00, 2.12]) roundedBox(M.oak, 1.525, 0.45, z, 1.03, 0.06, 0.10, 0.017, { seg: 1, res: 3 });
  for (const y of [0.65, 0.81]) box(M.oak, 1.525, y, 1.865, 1.03, 0.12, 0.045);

  function pot(x, z, r, h) {
    cylinder(M.clay, x, h / 2, z, r, h, { seg: 8, res: 1 });
    cylinder(M.clay, x, h - 0.01, z, r + 0.018, 0.055, { seg: 8, res: 1 });
    cylinder(M.dark, x, h + 0.02, z, r * 0.83, 0.012, { seg: 8, res: 1 });
    box(M.oak, x, h + 0.18, z, 0.025, 0.34, 0.025);
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 2 / 5;
      const leaf = roundedBox(k % 2 ? M.sage : M.mint,
        x + Math.cos(a) * r * 0.5, h + 0.15 + (k % 2) * 0.12, z + Math.sin(a) * r * 0.5,
        r * 1.30, 0.055, r * 0.65, 0.022, { seg: 1, res: 1 });
      transform(leaf, { rotY: k * 72, rotZ: k % 2 ? 28 : -25, about: [x, h + 0.20, z] });
    }
  }
  pot(2.24, 1.98, 0.13, 0.27);
  pot(-2.15, 1.96, 0.15, 0.28);

  // Original rear access, now a working service side with supported AC unit.
  const bx = -1.25;
  box(M.teal, bx, 1.12, back - 0.035, 0.85, 1.88, 0.07);
  for (const x of [bx - 0.46, bx + 0.46]) box(M.ivory, x, 1.12, back - 0.06, 0.06, 1.98, 0.10);
  box(M.ivory, bx, 2.10, back - 0.06, 0.98, 0.065, 0.10);
  box(M.steel, bx - 0.29, 1.10, back - 0.09, 0.035, 0.24, 0.035);
  for (let i = 0; i < 4; i++) box(M.navy, bx, 0.59 + i * 0.075, back - 0.075, 0.54, 0.025, 0.012);
  sign(bx, 1.64, back - 0.075, 0.54, 0.405, '-z', [240, 160, 128, 96]);
  box(M.stone, bx, 0.09, back - 0.10, 1.08, 0.18, 0.28);
  box(M.navy, bx, 2.27, back - 0.075, 0.25, 0.12, 0.11);
  roundedBox(M.butter, bx, 2.26, back - 0.138, 0.18, 0.065, 0.03, 0.015, { seg: 1, res: 1 });
  for (const x of [0.64, 1.23]) {
    box(M.navy, x, 1.2075, back - 0.10, 0.06, 0.055, 0.23);
    box(M.navy, x, 1.30, back - 0.035, 0.06, 0.28, 0.06);
  }
  roundedBox(M.ivory, 0.935, 1.52, back - 0.10, 0.83, 0.58, 0.24, 0.035, { seg: 1, res: 2 });
  sign(0.82, 1.52, back - 0.225, 0.46, 0.46, '-z', [144, 160, 96, 96]);
  for (let i = 0; i < 5; i++) box(M.steel, 1.235, 1.37 + i * 0.065, back - 0.225, 0.13, 0.018, 0.012);
  for (const x of [1.49, 1.55]) box(M.steel, x, 1.02, back - 0.052, 0.023, 1.05, 0.028);
  box(M.steel, 1.37, 1.55, back - 0.052, 0.35, 0.05, 0.028);
  box(M.steel, -0.15, 1.39, back - 0.055, 0.29, 0.40, 0.10);
  cylinder(M.ivory, -0.15, 1.46, back - 0.115, 0.075, 0.02, { axis: 'z', seg: 10, res: 1 });
  box(M.navy, -0.15, 1.46, back - 0.13, 0.10, 0.025, 0.01);
  box(M.steel, -0.15, 0.66, back - 0.045, 0.025, 1.06, 0.025);
  for (let i = 0; i < 2; i++) {
    const x = 0.63 + i * 0.64;
    roundedBox(i ? M.sage : M.teal, x, 0.30, back - 0.10, 0.49, 0.60, 0.29, 0.025, { seg: 1, res: 2 });
    box(M.navy, x, 0.62, back - 0.10, 0.54, 0.045, 0.30);
    sign(x, 0.37, back - 0.25, 0.36, 0.225, '-z', [320, 100, 96, 60]);
  }
  for (const x of [-2.18, 2.18]) {
    cylinder(M.steel, x, 1.39, -2.12, 0.035, 2.43, { seg: 8, res: 3 });
    for (const y of [0.42, 1.35, 2.33]) box(M.navy, x, y, -2.082, 0.10, 0.045, 0.11);
    cylinder(M.steel, x, 0.18, -2.16, 0.035, 0.15, { axis: 'z', seg: 8, res: 1 });
    box(M.navy, x, 2.61, -2.18, 0.095, 0.09, 0.19);
  }
  // This vent's curb intersects the rear roof slope; the cap stays below ridge.
  box(M.steel, 1.48, 3.015, -1.24, 0.34, 0.25, 0.32);
  for (let i = 0; i < 3; i++) box(M.navy, 1.48, 3.00 + i * 0.045, -1.407, 0.26, 0.015, 0.016);
  roundedBox(M.navy, 1.48, 3.16, -1.24, 0.45, 0.065, 0.43, 0.02, { seg: 1, res: 2 });
  return { materials, textures, bake: { rays: 48, far: 0.95, strength: 0.40 } };
}
