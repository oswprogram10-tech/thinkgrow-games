// 생활문화센터 B: preserve the broad ground floor, rear-left raised room,
// shallow hip roof, paired shop windows, central entrance and long green canopy.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const ink = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 20 };
const tube = { seg: 8, res: 20 };

function patch(mat, x, y, z, w, h, facing, rect) {
  const p = decal(mat, x, y, z, w, h, facing);
  if (rect) {
    const [u, v, rw, rh] = rect.map(n => n / 256);
    p.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v];
  }
  return p;
}

// Four real sloping faces, with a short ridge as on the original model.
function hipRoof(mat, x, z, w, d, eave, peak) {
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  const r0 = x0 + d / 2, r1 = x1 - d / 2;
  const a = [x0, eave, z0], b = [x1, eave, z0], c = [x1, eave, z1], f = [x0, eave, z1];
  const r = [r0, peak, z], s = [r1, peak, z];
  for (const points of [[b, a, r, s], [f, c, s, r], [a, f, r], [c, b, s]]) {
    const u = points[1].map((v, k) => v - points[0][k]);
    const v = points[2].map((n, k) => n - points[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n);
    const part = {
      material: mat, positions: points.flat(), normals: points.flatMap(() => n.map(q => q / len)),
      uvs: points.flatMap(p => [p[0] / 1.4, (p[2] + (p[1] - eave) * 0.4) / 1.4]),
      indices: points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
      box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) },
    };
    allParts().push(part);
  }
}

function leaf(mat, x, y, z, rx, ry, rz) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 7, rings = 4;
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, b = j / rings * Math.PI;
    const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    positions.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]);
    const nn = [n[0] / rx, n[1] / ry, n[2] / rz], ll = Math.hypot(...nn);
    normals.push(...nn.map(v => v / ll)); uvs.push(i / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function signDrawing() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="10" fill="${ink(P.ivory)}"/>
    <rect x="5" y="5" width="502" height="118" rx="8" fill="none" stroke="${ink(P.teal)}" stroke-width="4"/>
    <circle cx="51" cy="56" r="29" fill="${ink(P.sage)}"/>
    <path d="M29 64L51 37L74 64Z" fill="${ink(P.ivory)}"/>
    <circle cx="65" cy="36" r="7" fill="${ink(P.brass)}"/>
    <path d="M29 75Q51 66 74 75" fill="none" stroke="${ink(P.teal, .75)}" stroke-width="4"/>
    <text x="295" y="66" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="50" font-weight="bold" fill="${ink(P.teal, .65)}">생활문화센터</text>
    <text x="292" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${ink(P.navy)}">배우고 · 만들고 · 나누는 우리 동네</text>
  </svg>`, 512, 128);
}

function detailDrawing() {
  const c = name => ink(P[name]);
  const text = (x, y, size, label, color = 'navy') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${c(color)}">${label}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c('ivory')}"/>
    <defs><linearGradient id="glass" x2="0" y2="1"><stop stop-color="${c('sky')}"/><stop offset="1" stop-color="${c('teal')}"/></linearGradient></defs>
    <g>
      <rect width="128" height="96" fill="${c('cream')}"/>
      <rect x="0" y="69" width="128" height="27" fill="${c('sand')}"/>
      <rect x="7" y="11" width="29" height="50" rx="2" fill="${ink(WOODS.oak.base)}"/>
      <path d="M8 29H35M8 45H35" stroke="${c('ivory')}" stroke-width="3"/>
      <path d="M12 14V27M18 12V27M25 16V27M29 13V27M13 35V43M21 33V43M28 35V43" stroke="${c('teal')}" stroke-width="4"/>
      <path d="M52 74L67 23L82 74M57 59H78" fill="none" stroke="${ink(WOODS.walnut.base)}" stroke-width="4"/>
      <rect x="52" y="27" width="31" height="29" fill="${c('ivory')}"/>
      <path d="M54 53L65 39L72 47L81 35V54Z" fill="${c('sage')}"/>
      <circle cx="62" cy="34" r="4" fill="${c('peach')}"/>
      <path d="M86 76V58H124V76" fill="none" stroke="${ink(WOODS.walnut.base)}" stroke-width="4"/>
      <rect x="83" y="53" width="43" height="6" rx="2" fill="${ink(WOODS.oak.base)}"/>
      <rect x="90" y="43" width="8" height="10" rx="2" fill="${c('clay')}"/>
      <path d="M93 46L92 34M95 46L100 35" stroke="${c('navy')}" stroke-width="2"/>
      <ellipse cx="111" cy="47" rx="8" ry="5" fill="${c('lilac')}"/>
      <rect x="13" y="5" width="105" height="3" fill="${c('ivory')}"/>
      <rect width="128" height="96" fill="url(#glass)" opacity=".17"/>
      <path d="M49 0H61L14 96H2ZM109 0H113L66 96H62Z" fill="${c('white')}" opacity=".23"/>
      <path d="M0 0H8V96H0M120 0H128V96H120" fill="${c('ivory')}" opacity=".7"/>
    </g>
    <g transform="translate(128 0)">
      <rect width="128" height="96" fill="${c('cream')}"/>
      <rect y="69" width="128" height="27" fill="${c('sand')}"/>
      <rect x="80" y="16" width="35" height="47" fill="${ink(WOODS.oak.base)}"/>
      <path d="M82 36H113M82 52H113" stroke="${c('ivory')}" stroke-width="3"/>
      <path d="M88 21V34M94 19V34M101 24V34M107 21V34M88 41V50M96 40V50M104 42V50" stroke="${c('lilac')}" stroke-width="4"/>
      <rect x="9" y="55" width="43" height="18" rx="5" fill="${c('teal')}"/>
      <rect x="14" y="49" width="33" height="16" rx="5" fill="${c('mint')}"/>
      <path d="M17 73V79M44 73V79" stroke="${ink(WOODS.walnut.base)}" stroke-width="3"/>
      <ellipse cx="66" cy="58" rx="10" ry="13" fill="${c('clay')}"/>
      <ellipse cx="66" cy="47" rx="7" ry="10" fill="${c('clay')}"/>
      <rect x="64" y="20" width="4" height="37" fill="${ink(WOODS.walnut.base)}"/>
      <circle cx="66" cy="55" r="4" fill="${c('charcoal')}"/>
      <path d="M60 76L66 66L72 76M35 38V49M30 49H40" fill="none" stroke="${c('navy')}" stroke-width="2"/>
      <rect x="25" y="27" width="21" height="14" rx="1" fill="${c('navy')}"/>
      <path d="M28 32H42M28 36H39" stroke="${c('ivory')}" stroke-width="1"/>
      <rect width="128" height="96" fill="url(#glass)" opacity=".17"/>
      <path d="M54 0H66L19 96H7ZM110 0H114L67 96H63Z" fill="${c('white')}" opacity=".23"/>
      <path d="M0 0H8V96H0M120 0H128V96H120" fill="${c('ivory')}" opacity=".7"/>
    </g>
    <rect x="1" y="97" width="94" height="126" rx="3" fill="${c('cream')}" stroke="${c('teal')}" stroke-width="2"/>
    <rect x="5" y="101" width="86" height="25" rx="2" fill="${c('teal')}"/>
    ${text(48, 119, 15, '우리 동네', 'ivory')}
    ${text(48, 146, 18, '문화교실')}
    <path d="M13 156H83" stroke="${c('clay')}" stroke-width="2"/>
    ${text(48, 175, 12, '그림 · 공예')}${text(48, 192, 12, '기타 · 합창')}${text(48, 214, 11, '함께 배워요')}
    <rect x="96" y="96" width="80" height="96" fill="${c('peach')}"/>
    <circle cx="153" cy="115" r="12" fill="${c('butter')}"/>
    <path d="M96 192V167Q116 137 138 162Q158 146 176 157V192Z" fill="${c('sage')}"/>
    <path d="M96 192V181Q131 160 155 178Q169 171 176 175V192Z" fill="${c('teal')}"/>
    ${text(129, 122, 14, '함께')}${text(129, 140, 14, '만드는')}${text(139, 159, 14, '일상')}
    <rect x="176" y="96" width="80" height="40" rx="3" fill="${c('navy')}"/>
    ${text(216, 108, 8, '생활문화길', 'ivory')}${text(216, 131, 23, '12-3', 'ivory')}
    <rect x="176" y="136" width="80" height="40" fill="${c('cream')}"/>
    ${text(216, 154, 15, '열린 공간')}${text(216, 169, 9, '09:00~18:00')}
    <rect x="96" y="192" width="80" height="32" fill="${c('sage')}"/>
    ${text(136, 213, 14, '분리수거')}
    <rect x="176" y="176" width="80" height="32" fill="${c('teal')}"/>
    ${text(216, 197, 15, '문화교실', 'ivory')}
    <rect x="176" y="208" width="80" height="48" fill="${c('butter')}"/>
    ${text(216, 227, 13, '강좌 안내')}${text(216, 246, 12, '수강생 모집')}
    <rect x="0" y="224" width="176" height="32" fill="${c('cream')}"/>
    ${text(88, 246, 19, '생활문화센터')}
  </svg>`, 256, 256);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => M[name] = materials.push({ name, color: rgb(c, k) }) - 1;
  const texture = async (name, value) => {
    textures.push(await value); M[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  await texture('Cream lime render', plasterTexture(P.cream, { size: 256 }));
  await texture('Sand brick courses', brickTexture(P.sand, { rows: 7, mortar: P.cream, size: 256 }));
  await texture('Blue slate roof', roofTexture(P.navy, { rows: 9, size: 256 }));
  await texture('Opaque reflected glass', glassTexture({ tint: P.sky, size: 128 }));
  await texture('Korean centre sign', signDrawing());
  await texture('Rooms and neighbourhood notices', detailDrawing());
  color('Ivory trim', P.ivory); color('Teal joinery', P.teal, .83);
  color('Sage canopy', P.sage, .87); color('Slate metal', P.navy, .82);
  color('Paving', P.warmGrey); color('Steel', P.steel);
  color('Oak', WOODS.oak.base); color('Dark wood', WOODS.walnut.base);
  color('Terracotta pots', P.clay); color('Leaves sage', P.sage, .73);
  color('Leaves mint', P.mint, .7); color('Blush flowers', P.blush);
  color('Butter light', P.butter); color('Shadow', P.charcoal, .75);
  const PL = M['Cream lime render'], BR = M['Sand brick courses'], RF = M['Blue slate roof'];
  const GL = M['Opaque reflected glass'], SG = M['Korean centre sign'], AT = M['Rooms and neighbourhood notices'];
  const IV = M['Ivory trim'], TE = M['Teal joinery'], SA = M['Sage canopy'], SL = M['Slate metal'];
  const ST = M.Steel, WD = M.Oak, DK = M['Dark wood'], SH = M.Shadow;
  const front = D / 2 - .95, back = -D / 2 + .25, side = W / 2 - .25;
  const roofFront = D / 2 - .7;

  // Original footprint: the long canopy makes the frontmost 0.75 m.
  box(M.Paving, 0, .09, -.35, W - .35, .18, D - 1.05);
  box(PL, 0, 1.63, -.35, W - .5, 2.9, D - 1.2, { uv: 2.2, res: .85 });
  box(BR, 0, .36, -.35, W - .47, .36, D - 1.17, { uv: 1.25 });
  box(IV, 0, .56, -.35, W - .43, .065, D - 1.13);
  box(SL, 0, 3.145, -.35, W - .1, .13, D - .8, { res: 1.2 });
  // Low parapet and thin, softened coping around the flat roof.
  for (const s of [-1, 1]) {
    box(PL, s * (W / 2 - .05), 3.22, -.35, .1, .28, D - .8);
    box(IV, s * (W / 2 - .05), 3.34, -.35, .1, .04, D - .8);
  }
  for (const z of [-D / 2 + .05, roofFront - .05]) {
    box(PL, 0, 3.22, z, W - .1, .28, .1);
    box(IV, 0, 3.34, z, W - .1, .04, .1);
  }
  for (const s of [-1, 1]) {
    box(IV, s * (side - .075), 1.82, front + .025, .15, 2.5, .09);
    box(IV, s * (side - .075), 1.82, back - .025, .15, 2.5, .09);
  }

  const ux = -1.65, uz = -1.10405, uw = 4.5373, ud = 3.0162;
  box(IV, ux, 3.14, uz, uw + .15, .16, ud + .15);
  box(PL, ux, 3.845, uz, uw, 1.25, ud, { uv: 1.8, res: .8 });
  const rw = uw + .4, rd = ud + .4;
  hipRoof(RF, ux, uz, rw, rd, 4.47, H);
  for (const z of [uz - rd / 2, uz + rd / 2]) box(SL, ux, 4.46, z, rw, .1, .09);
  for (const x of [ux - rw / 2, ux + rw / 2]) box(SL, x, 4.46, uz, .09, .1, rd);
  box(SL, ux, H - .015, uz, rw - rd, .03, .11);

  // Local wall coordinate: u increases to the viewer's right on every face.
  function wallBox(facing, mat, u, y, offset, w, h, depth, base = null) {
    if (facing === '+z' || facing === '-z') {
      const s = facing === '+z' ? 1 : -1, z = base ?? (s > 0 ? front : back);
      return box(mat, s * u, y, z + s * offset, w, h, depth);
    }
    const s = facing === '+x' ? 1 : -1, x = base ?? s * side;
    return box(mat, x + s * offset, y, -s * u, depth, h, w);
  }
  function wallPatch(facing, u, y, offset, w, h, mat, rect, base = null) {
    const s = facing[0] === '+' ? 1 : -1;
    if (facing.endsWith('z')) return patch(mat, s * u, y, (base ?? (s > 0 ? front : back)) + s * offset, w, h, facing, rect);
    return patch(mat, (base ?? s * side) + s * offset, y, -s * u, w, h, facing, rect);
  }
  function window(facing, u, y, w, h, room = null, base = null, cross = true) {
    wallBox(facing, SH, u, y, .035, w + .08, h + .08, .06, base);
    wallPatch(facing, u, y, .073, w, h, GL, null, base);
    if (room !== null) wallPatch(facing, u, y, .077, w - .09, h - .1, AT, [room * 128, 0, 128, 96], base);
    for (const s of [-1, 1]) {
      wallBox(facing, IV, u + s * (w / 2 + .025), y, .095, .065, h + .16, .1, base);
      wallBox(facing, IV, u, y + s * (h / 2 + .025), .095, w + .11, .065, .1, base);
    }
    wallBox(facing, TE, u, y, .102, .04, h, .055, base);
    if (cross) wallBox(facing, IV, u, y - .06, .104, w, .04, .055, base);
    wallBox(facing, IV, u, y - h / 2 - .075, .13, w + .22, .09, .24, base);
    wallBox(facing, TE, u + w * .28, cross ? y - .06 : y - h / 2 - .01, .14, .1, .026, .026, base);
  }
  window('+z', -2.475, 1.44, 2.065, 1.65, 0);
  window('+z', 2.475, 1.44, 2.065, 1.65, 1);
  for (const u of [-2.7, 2.7]) window('-z', u, 1.75, 1.45, 1.2);
  window('+x', -.7, 1.72, 1.55, 1.24, 0);
  window('-x', -.9, 1.72, 1.5, 1.24);
  window('+z', ux - .99, 3.88, 1.12, .67, null, uz + ud / 2, false);
  window('+z', ux + .99, 3.88, 1.12, .67, null, uz + ud / 2, false);
  window('-z', -ux, 3.9, 1.65, .7, null, uz - ud / 2, false);
  window('+x', -uz, 3.88, 1.12, .67, null, ux + uw / 2, false);
  window('-x', uz, 3.88, 1.12, .67, null, ux - uw / 2, false);

  // The game's entrance is 0.2 m in front of the canopy edge: a clear central
  // approach reaches the same +z-facing doorway, as in the source building.
  roundedBox(IV, 0, 1.25, front + .09, 1.37, 2.21, .17, .035, soft);
  box(TE, 0, 1.25, front + .185, 1.2, 2.14, .07);
  for (const x of [-.294, .294]) {
    box(WD, x, .48, front + .23, .55, .58, .045);
    decal(GL, x, 1.48, front + .255, .51, 1.36, '+z');
    for (const y of [.79, 2.18]) box(IV, x, y, front + .275, .55, .045, .045);
    const handleX = x + (x < 0 ? .18 : -.18);
    box(ST, handleX, 1.19, front + .32, .026, .38, .035);
    for (const y of [1.04, 1.34]) box(ST, handleX, y, front + .27, .026, .035, .1);
    box(ST, x, 1.04, front + .32, .43, .033, .035);
  }
  box(IV, 0, 1.27, front + .28, .055, 2.12, .055);
  box(ST, 0, .205, front + .28, 1.25, .05, .18);
  box(M.Paving, 0, .05, D / 2 - .265, 1.7, .1, .53);
  box(IV, 0, .135, front + .47, 1.55, .09, .59);
  box(M.Paving, 0, .205, front + .29, 1.42, .05, .27);
  patch(AT, .294, 1.47, front + .259, .4, .2, '+z', [176, 136, 80, 40]);
  box(TE, -.96, 1.37, front + .07, .5, .71, .14);
  patch(AT, -.96, 1.37, front + .141, .46, .66, '+z', [0, 96, 96, 128]);
  box(IV, .98, 2.08, front + .04, .46, .25, .06);
  patch(AT, .98, 2.08, front + .073, .42, .21, '+z', [176, 96, 80, 40]);
  box(TE, .98, 1.61, front + .055, .34, .27, .11);
  box(SH, .98, 1.68, front + .114, .25, .019, .012);
  box(SL, -.96, 2.12, front + .1, .23, .25, .2);
  roundedBox(M['Butter light'], -.96, 2.12, front + .23, .17, .17, .065, .02, soft);
  box(SL, -.96, 2.27, front + .16, .3, .05, .27);

  // Green canopy with ivory seams and a real front hem, fixed to the wall.
  const angle = 8, ar = angle * Math.PI / 180, cd = .94, ch = .1;
  const cz = D / 2 - (cd * Math.cos(ar) + ch * Math.sin(ar)) / 2;
  const canopy = roundedBox(SA, 0, 2.55, cz, 4.62, ch, cd, .025, soft);
  transform(canopy, { rotX: angle, about: [0, 2.55, cz] });
  for (let x = -2.08; x < 2.1; x += .52) {
    const stripe = box(IV, x, 2.603, cz, .095, .006, cd - .025);
    transform(stripe, { rotX: angle, about: [0, 2.55, cz] });
  }
  box(TE, 0, 2.433, D / 2 - .035, 4.59, .15, .065);
  for (const x of [-1.94, 1.94]) {
    box(SL, x, 2.44, front + .31, .045, .07, .63);
    const brace = box(SL, x, 2.32, front + .28, .04, .035, .58);
    transform(brace, { rotX: -30, about: [x, 2.32, front + .28] });
  }
  roundedBox(TE, 0, 2.967, roofFront + .04, 3.6, .65, .12, .04, soft);
  patch(SG, 0, 2.967, roofFront + .104, 3.49, .56, '+z');

  // Service door, east-wall community mural and a class-room plaque.
  wallBox('-z', IV, 0, 1.14, .09, 1.16, 2.04, .16);
  wallBox('-z', TE, 0, 1.15, .184, 1.01, 1.96, .07);
  wallPatch('-z', 0, 1.55, .225, .79, .76, GL);
  wallBox('-z', ST, .32, 1.07, .23, .045, .28, .035);
  wallBox('-z', M.Paving, 0, .07, .12, 1.28, .14, .24);
  wallPatch('-z', 0, 2.4, .035, 1.45, .27, AT, [0, 224, 176, 32]);
  wallBox('+x', IV, 1.25, 1.6, .04, 1.33, 1.57, .08);
  wallPatch('+x', 1.25, 1.6, .083, 1.2, 1.44, AT, [96, 96, 80, 96]);
  wallPatch('+z', ux, 3.38, .035, .65, .24, AT, [176, 176, 80, 32], uz + ud / 2);

  // Gutters and corner rainwater downpipes, all clipped to masonry.
  for (const s of [-1, 1]) {
    const x = s * (side - .18), z = back - .06;
    cylinder(TE, x, 1.58, z, .043, 2.78, tube);
    cylinder(TE, x, .2, z - .07, .043, .18, { ...tube, axis: 'z' });
    for (const y of [.5, 1.65, 2.72]) box(ST, x, y, z + .015, .115, .045, .13);
  }
  box(SL, ux, 4.435, uz - rd / 2 - .035, rw, .1, .1);
  cylinder(SL, ux - uw / 2 + .13, 3.83, uz - ud / 2 - .065, .035, 1.24, tube);

  function ac(facing, u, y, base = null) {
    wallBox(facing, ST, u, y, .24, .91, .54, .34, base);
    wallBox(facing, IV, u, y, .42, .84, .47, .035, base);
    wallBox(facing, SH, u - .15, y, .443, .37, .37, .01, base);
    for (let k = 0; k < 6; k++) wallBox(facing, ST, u - .15, y - .15 + k * .06, .45, .37, .018, .028, base);
    for (let k = 0; k < 4; k++) wallBox(facing, SL, u + .26, y - .13 + k * .085, .449, .17, .021, .028, base);
    for (const k of [-1, 1]) {
      wallBox(facing, SL, u + k * .32, y - .32, .22, .055, .08, .46, base);
      wallBox(facing, SL, u + k * .32, y - .2, .045, .055, .34, .065, base);
    }
  }
  ac('-z', 3.12, 3.82, uz - ud / 2);
  ac('+x', 2.1, 3.82, ux + uw / 2);
  cylinder(IV, -3.57, 3.43, uz - ud / 2 - .085, .022, .46, tube);
  cylinder(IV, ux + uw / 2 + .085, 3.43, -2.55, .022, .46, tube);

  // Modest roof services remain below the raised hip roof.
  for (const x of [2.46, 3.02]) box(SL, x, 3.33, -1.87, .11, .24, .65);
  cylinder(ST, 2.74, 3.78, -1.87, .43, .7, { seg: 12, res: 20 });
  for (const y of [3.49, 4.05]) cylinder(IV, 2.74, y, -1.87, .444, .04, { seg: 12, res: 20 });
  cylinder(SL, 2.74, 4.145, -1.87, .45, .06, { seg: 12, res: 20 });
  cylinder(ST, 2.74, 4.202, -1.87, .12, .055, { seg: 8, res: 20 });
  cylinder(SL, 3.24, 3.45, -1.87, .028, .48, tube);
  cylinder(SL, 3.16, 3.69, -1.87, .028, .2, { ...tube, axis: 'x' });
  box(IV, 2.75, 3.47, .28, .49, .52, .49);
  for (let k = 0; k < 4; k++) box(SL, 2.75, 3.35 + k * .1, .535, .37, .035, .025);
  roundedBox(SL, 2.75, 3.76, .28, .68, .08, .66, .025, soft);

  function pot(x, z, scale = 1, flowers = false) {
    const r = .22 * scale, h = .39 * scale;
    cylinder(M['Terracotta pots'], x, h / 2, z, r, h, { ...tube, seg: 9 });
    cylinder(M['Terracotta pots'], x, h - .03 * scale, z, r * 1.08, .08 * scale, { ...tube, seg: 9 });
    cylinder(DK, x, h + .008, z, r * .88, .025, tube);
    for (const [dx, dy, dz, s] of [[-.09, .17, 0, .9], [.1, .22, .03, .9], [0, .38, -.02, 1]]) {
      leaf(dy > .3 ? M['Leaves sage'] : M['Leaves mint'], x + dx * scale, h + dy * scale, z + dz * scale, .17 * scale * s, .25 * scale * s, .16 * scale * s);
    }
    if (flowers) for (const [dx, dy] of [[-.13, .47], [.1, .54], [.02, .67]]) {
      cylinder(M['Leaves sage'], x + dx * scale, h + dy * scale / 2, z + .05, .012, dy * scale, { seg: 5, res: 20 });
      leaf(M['Blush flowers'], x + dx * scale, h + dy * scale, z + .05, .075 * scale, .055 * scale, .07 * scale);
    }
  }
  pot(-3.82, 2.62, 1.04, true);
  pot(.98, 2.7, .73, true);
  pot(-3.75, -2.72, .9);

  // A wall-supported flower box below the east craft-room window.
  wallBox('+x', M['Terracotta pots'], -.7, .87, .11, 1.39, .22, .21);
  box(DK, side + .12, .982, .7, .18, .018, 1.3);
  for (const u of [-1.2, -.2]) wallBox('+x', SL, u, .72, .095, .05, .12, .18);
  for (let i = 0; i < 4; i++) leaf(i % 2 ? M['Leaves sage'] : M['Leaves mint'], side + .14, 1.025, .25 + i * .3, .095, .14, .21);
  for (let i = 0; i < 3; i++) leaf(M['Blush flowers'], side + .17, 1.15, .38 + i * .32, .065, .06, .065);

  // Oak waiting bench: three seat boards, back slats, feet and metal arms.
  const bx = 2.76, bz = 2.73;
  for (const x of [bx - .55, bx + .55]) {
    box(SL, x, .23, bz, .09, .46, .41);
    box(SL, x, .59, bz - .19, .055, .64, .055);
    box(SL, x, .66, bz + .01, .055, .05, .42);
  }
  for (let i = 0; i < 3; i++) {
    roundedBox(WD, bx, .48, bz - .16 + i * .155, 1.49, .055, .13, .018, soft);
    box(WD, bx, .66 + i * .105, bz - .215, 1.49, .075, .055);
  }
  // Two bins, recessed from the rear corners, with separate lids and openings.
  for (const [x, mat] of [[3.2, SA], [3.72, TE]]) {
    roundedBox(mat, x, .37, -2.72, .42, .74, .4, .035, soft);
    box(SL, x, .76, -2.72, .46, .055, .44);
    decal(SH, x, .62, -2.926, .27, .12, '-z');
    patch(AT, x, .36, -2.927, .33, .14, '-z', [96, 192, 80, 32]);
  }
  // Three grounded inverted-U bicycle stands on the west side.
  for (const z of [-.6, .04, .68]) {
    for (const dz of [-.21, .21]) box(ST, -4.265, .3, z + dz, .04, .6, .04);
    box(ST, -4.265, .6, z, .04, .04, .46);
  }

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .46 } };
}
