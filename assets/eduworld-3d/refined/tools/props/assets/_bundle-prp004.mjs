// Healthcare room modules: preserve the source footprints, open fronts and equipment positions.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, tileTexture, woodTexture, fabricTexture, drawing } from '../../style.mjs';

const M = { ivory: 0, cream: 1, teal: 2, mint: 3, navy: 4, sky: 5, butter: 6,
  peach: 7, steel: 8, rubber: 9, floor: 10, print: 11, wood: 12, fabric: 13,
  white: 14, brass: 15, blush: 16 };
const rgb = c => c.map(v => v / 255);
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const r = (m, x, y, z, w, h, d, rad = .012, opt = {}) => roundedBox(m, x, y, z, w, h, d, rad, { seg: 1, res: 10, uv: .8, ...opt });
const b = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: .8 });
const cy = (m, x, y, z, radius, length, axis = 'y', opt = {}) => cylinder(m, x, y, z, radius, length, { axis, seg: 12, res: 10, ...opt });

function rod(m, a, b, radius = .022) {
  const v = b.map((q, i) => q - a[i]), len = Math.hypot(...v);
  const p = cy(m, 0, 0, 0, radius, len, 'y', { seg: 8 });
  transform(p, { rotZ: -Math.atan2(v[0], Math.hypot(v[1], v[2])) * 180 / Math.PI });
  transform(p, { rotX: Math.atan2(v[2], v[1]) * 180 / Math.PI,
    move: a.map((q, i) => (q + b[i]) / 2) });
  return p;
}

// A smooth, inexpensive ring; the kit has no hollow torus primitive.
function ring(m, x, y, z, major, tube, axis = 'z', seg = 24, sides = 6) {
  const positions = [], normals = [], uvs = [], indices = [];
  const orient = (a, b, c) => axis === 'y' ? [a, c, b] : axis === 'x' ? [c, a, b] : [a, b, c];
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) {
    const a = i / seg * Math.PI * 2, t = j / sides * Math.PI * 2;
    const q = orient((major + tube * Math.cos(t)) * Math.cos(a), (major + tube * Math.cos(t)) * Math.sin(a), tube * Math.sin(t));
    const n = orient(Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a), Math.sin(t));
    positions.push(q[0] + x, q[1] + y, q[2] + z); normals.push(...n); uvs.push(i / seg, j / sides);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) {
    const k = i * (sides + 1) + j, n = k + sides + 1;
    const tri = [k, n, n + 1, k, n + 1, k + 1];
    indices.push(...(axis === 'y' ? [tri[0], tri[2], tri[1], tri[3], tri[5], tri[4]] : tri));
  }
  const ext = axis === 'y' ? [major + tube, tube, major + tube] : axis === 'x' ? [tube, major + tube, major + tube] : [major + tube, major + tube, tube];
  const p = { material: m, positions, normals, uvs, indices,
    box: { min: [x, y, z].map((v, i) => v - ext[i]), max: [x, y, z].map((v, i) => v + ext[i]) } };
  allParts().push(p); return p;
}

// One shared, opaque 512 px atlas for the whole bundle. Every cell is 128 x 64 px.
function print(i, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), col = i % 4, row = Math.floor(i / 4);
  p.uvs = p.uvs.map((v, k) => k % 2 ? (row * 64 + 1 + v * 62) / 512 : (col * 128 + 1 + v * 126) / 512);
  return p;
}
function sign(i, x, y, z, w = .56, h = .28) {
  r(M.ivory, x, y, z, w + .035, h + .035, .028, .014);
  print(i, x, y, z + .0155, w, h);
}
function pull(x, y, z, w = .2, m = M.steel) {
  for (const s of [-1, 1]) r(m, x + s * (w / 2 - .015), y, z + .025, .026, .04, .055, .008);
  r(m, x, y, z + .055, w, .025, .025, .01);
}
function screw(x, y, z, facing = '+z') { print(27, x, y, z, .026, .026, facing); }
function gauge(x, y, z, radius = .08) {
  cy(M.navy, x, y, z, radius, .036, 'z', { seg: 16 });
  print(7, x, y, z + .019, radius * 1.78, radius * 1.78);
}
function valve(x, y, z, m = M.peach) {
  cy(M.brass, x, y, z, .027, .09, 'y', { seg: 8 });
  ring(m, x, y + .046, z, .052, .013, 'y', 12, 4);
  r(m, x, y + .046, z, .105, .018, .018, .006);
}

async function atlas() {
  const text = (s, x, y, size = 16, color = C.navy) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${color}">${s}</text>`;
  const cells = [
    ['방사성의약품', '합성실'], ['수치료실', '안전하게 천천히'], ['응급제독실', '세척 · 보호'], ['의료가스', '관계자 전용'],
    ['진공 펌프', '자동 운전'], ['보조견 치료실', '함께 훈련해요'], ['운전 상태', 'READY  24.0'], null,
    ['차폐 구역', '안전 확인'], ['합성 기록', '점검 완료'], null, null,
    null, ['눈 · 피부 세척', '천천히 씻어요'], ['O₂', '산소'], ['AIR', '의료공기'],
    ['N₂', '질소'], ['점검 완료', '매일 확인해요'], ['PUMP A', '운전 중'], ['PUMP B', '대기 중'],
    ['기다려', '잘했어요!'], ['천천히', '하나씩 넘어요'], ['01', '합성'], ['02', '세척'],
    ['03', '보관'], ['세안', '비상 세척'], ['물 온도', '36°C'], null,
    ['CLEAN', '깨끗한 수건'], ['수위 확인', '안전 범위'], ['보호 장갑', '사용 후 정리'], ['통과', '함께 해봐요'],
  ];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">`;
  for (let i = 0; i < 32; i++) {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 64;
    svg += `<g transform="translate(${x} ${y})"><rect width="128" height="64" fill="${C.ivory}"/>`;
    if (cells[i]) {
      svg += `<rect x="3" y="3" width="122" height="58" rx="6" fill="none" stroke="${i === 8 ? C.brass : C.teal}" stroke-width="2"/>`;
      svg += text(cells[i][0], 64, 27, i >= 14 && i <= 16 ? 24 : 17);
      svg += text(cells[i][1], 64, 49, 12);
    }
    if (i === 6) svg += `<path d="M10 54h108" stroke="${C.teal}"/>`;
    if (i === 7) {
      svg += `<rect width="128" height="64" fill="${C.white}"/><circle cx="64" cy="32" r="29" fill="${C.ivory}" stroke="${C.steel}" stroke-width="3"/><path d="M42 41A25 25 0 1 1 86 41" fill="none" stroke="${C.teal}" stroke-width="5"/>`;
      for (let j = 0; j < 9; j++) { const a = (j * 30 + 150) * Math.PI / 180; svg += `<path d="M${64 + Math.cos(a) * 20} ${32 + Math.sin(a) * 20}l${Math.cos(a) * 5} ${Math.sin(a) * 5}" stroke="${C.navy}"/>`; }
      svg += `<path d="M64 32l12 -15" stroke="${C.navy}" stroke-width="3"/><circle cx="64" cy="32" r="3" fill="${C.navy}"/>`;
    }
    if (i === 10 || i === 11) {
      svg += `<rect x="2" y="2" width="124" height="60" rx="6" fill="${C.steel}" stroke="${C.navy}"/>`;
      for (let j = 0; j < 9; j++) svg += `<rect x="${9 + j * 13}" y="9" width="5" height="46" rx="2" fill="${C.navy}"/>`;
    }
    if (i === 12) {
      svg += `<rect width="128" height="64" fill="${C.teal}"/>`;
      for (let j = 0; j < 4; j++) svg += `<path d="M-10 ${j * 18 + 5}q16 -6 32 0t32 0t32 0t52 0" fill="none" stroke="${C.mint}" stroke-width="1.4"/>`;
    }
    if (i === 27) svg += `<rect width="128" height="64" fill="${C.steel}"/><circle cx="64" cy="32" r="26" fill="${C.steel}" stroke="${C.navy}" stroke-width="3"/><path d="M48 32h32M64 16v32" stroke="${C.navy}" stroke-width="4"/>`;
    svg += '</g>';
  }
  svg += '</svg>';
  return drawing(svg, 512, 512);
}

async function surfaceSet() {
  const names = ['ivory', 'cream', 'teal', 'mint', 'navy', 'sky', 'butter', 'peach'];
  // GLTF colour factors are linear. Correct the sRGB palette before multiplying the paint texture.
  const painted = name => ({ name: 'Soft coated ' + name, texture: 0, color: [...P[name].map((v, i) => Math.pow(Math.min(1, v / P.white[i]), 2.2)), 1] });
  const materials = names.map(painted);
  materials.push({ name: 'Brushed fittings', texture: 1 }, { name: 'Rubber seals', texture: 0, color: [...rgb(P.charcoal), 1] },
    { name: 'Clean ceramic floor', texture: 2 }, { name: 'Shared Korean labels and instruments', texture: 3 },
    { name: 'Oak training posts', texture: 4 }, { name: 'Woven towels and cushions', texture: 5 },
    painted('white'), painted('brass'), painted('blush'));
  return { materials, textures: [
    await paintTexture(P.white, { size: 128, chips: .998, seed: 4004, under: P.ivory }),
    await metalTexture(P.steel, { size: 128, seed: 4004 }),
    await tileTexture(P.cream, { size: 256, count: 4, grout: P.sand, seed: 4004 }),
    await atlas(), await woodTexture('oak', { size: 128, seed: 4004, marks: false }),
    await fabricTexture(P.ivory, { size: 128, seed: 4004 }),
  ] };
}

function room(row, title) {
  const W = row.w, D = row.d, h = 1.65, t = .1;
  r(M.floor, 0, .05, 0, W, .1, D, .015, { res: .6, uv: 1.8 });
  r(M.cream, 0, .875, -D / 2 + .054, W, 1.55, t, .014, { res: .65 });
  r(M.cream, -W / 2 + .05, .875, 0, t, 1.55, D, .014, { res: .65 });
  r(M.cream, W / 2 - .05, .875, -D / 4, t, 1.55, D / 2, .014, { res: .65 });
  // Cove skirtings and soft corner guards keep the same wall silhouette.
  r(M.teal, 0, .19, -D / 2 + .108, W - .2, .14, .024, .01);
  r(M.teal, -W / 2 + .108, .19, 0, .024, .14, D - .2, .01);
  r(M.teal, W / 2 - .108, .19, -D / 4, .024, .14, D / 2 - .1, .01);
  b(M.mint, 0, .93, -D / 2 + .103, W - .2, .055, .008);
  b(M.mint, -W / 2 + .103, .93, 0, .008, .055, D - .2);
  for (const x of [-W / 2 + .12, W / 2 - .12]) r(M.ivory, x, .875, -D / 2 + .12, .055, 1.52, .055, .014);
  sign(title, -W / 2 + .72, 1.35, -D / 2 + .12, .82, .36);
  // Exterior rear service plate and a narrow vent, visible in the back view.
  print(17, .88, .63, -D / 2 + .003, .4, .2, '-z');
  print(10, -.9, .4, -D / 2 + .003, .38, .15, '-z');
}

function partition() {
  r(M.mint, .72, .825, -.69, .09, 1.45, 1.35, .02);
  r(M.teal, .72, .825, -.015, .105, 1.45, .035, .014);
  r(M.teal, .72, 1.54, -.69, .105, .025, 1.35, .009);
  r(M.teal, 1.296, .11, .3, .55, .02, .65, .01);
  for (let j = 0; j < 5; j++) b(M.mint, 1.296, .121, .06 + j * .12, .45, .004, .013);
}

function synthesis(row) {
  room(row, 0); partition();
  r(M.cream, 0, .95, 0, 2.3, 1.7, 1, .065, { seg: 2, res: 1 });
  r(M.navy, 0, .16, 0, 2.18, .12, .94, .025);
  r(M.navy, 0, 1.34, .511, 1.98, .73, .032, .04, { seg: 2 });
  r(M.teal, 0, 1.34, .533, 1.81, .58, .018, .035, { seg: 2 });
  // Opaque glazing, with pale diagonal reflections and a visible chamber shelf.
  const streak = r(M.white, -.52, 1.39, .544, .038, .43, .003, .001);
  transform(streak, { rotZ: -25, about: [-.52, 1.39, .544] });
  const streak2 = r(M.mint, .67, 1.39, .544, .025, .44, .003, .001);
  transform(streak2, { rotZ: -25, about: [.67, 1.39, .544] });
  b(M.teal, 0, 1.11, .546, 1.65, .025, .005);
  for (const x of [-.45, .45]) {
    cy(M.navy, x, .75, .55, .17, .075, 'z', { seg: 16 });
    ring(M.steel, x, .75, .593, .142, .018, 'z', 20);
    const glove = cy(M.ivory, x, .73, .746, .083, .29, 'z', { seg: 12, bevel: .018 });
    transform(glove, { rotX: 9, about: [x, .75, .59] });
    r(M.ivory, x, .685, .908, .15, .12, .16, .04, { seg: 2 });
    r(M.ivory, x + .081, .72, .871, .065, .07, .1, .022);
  }
  for (const x of [-.57, .57]) {
    r(M.mint, x, .351, .507, 1.065, .29, .022, .018);
    pull(x, .4, .52, .24);
    print(x < 0 ? 22 : 24, x - .3, .29, .521, .16, .08);
  }
  sign(8, .96, .81, .522, .23, .13);
  print(0, 0, .76, .518, .36, .18);
  print(6, .98, 1.31, .552, .18, .16);
  cy(M.peach, .98, 1.065, .536, .028, .025, 'z', { seg: 10 });
  for (const y of [1.04, 1.62]) for (const x of [-1.055, 1.055]) screw(x, y, .522);
  // Rear access door, hinge pins, fan grille and maintenance pocket.
  r(M.cream, 0, .97, -.508, 1.83, 1.25, .022, .024);
  print(10, 0, 1.22, -.521, 1.25, .32, '-z');
  print(9, .55, .61, -.522, .43, .22, '-z');
  for (const y of [.58, 1.43]) r(M.steel, -.92, y, -.525, .035, .1, .026, .009);
  for (const x of [-1.156, 1.156]) {
    print(10, x, .7, -.05, .4, .24, x < 0 ? '-x' : '+x');
    for (const y of [.49, .91]) r(M.steel, x, y, .28, .025, .09, .06, .008);
  }
}

function hydro(row) {
  room(row, 1);
  // The original three overlapping rectangular tanks form broad ends and a narrow waist.
  r(M.ivory, 0, .14, 0, 1.68, .08, 2.18, .035);
  for (const z of [-.65, .65]) r(M.ivory, 0, .14, z, 2.78, .08, .88, .035);
  r(M.teal, 0, .205, 0, 1.5, .05, 2, .025);
  print(12, 0, .232, 0, 1.48, 1.98, 'up');
  for (const z of [-.65, .65]) {
    r(M.teal, 0, .205, z, 2.6, .05, .7, .02);
    print(12, 0, .234, z, 2.58, .68, 'up');
  }
  for (const x of [-.75, .75]) r(M.ivory, x, .335, 0, .12, .31, 2, .035);
  for (const z of [-1, 1, -.3, .3]) r(M.ivory, 0, .335, z, 2.6, .31, .12, .035);
  for (const x of [-1.3, 1.3]) for (const z of [-.65, .65]) r(M.ivory, x, .335, z, .12, .31, .7, .035);
  for (const z of [-1, 1]) r(M.sky, 0, .485, z, 2.65, .035, .14, .016);
  for (const x of [-1.3, 1.3]) for (const z of [-.65, .65]) r(M.sky, x, .485, z, .14, .035, .72, .016);
  r(M.teal, 1.5, 1.05, 0, .12, 1.9, .12, .023);
  r(M.teal, .93, 2, 0, 1.26, .12, .12, .025);
  r(M.steel, 1.5, .135, 0, .32, .07, .32, .022);
  for (const x of [1.4, 1.6]) for (const z of [-.1, .1]) print(27, x, .171, z, .03, .03, 'up');
  r(M.navy, .48, 1.925, 0, .25, .15, .2, .02);
  rod(M.steel, [.48, 1.86, 0], [.48, .82, 0], .011);
  r(M.fabric, .48, .68, 0, .6, .055, .46, .025);
  for (const z of [-.2, .2]) rod(M.sky, [.48, .84, 0], [.48, .71, z], .018);
  r(M.ivory, 1.5, 1.2, .085, .22, .32, .07, .025);
  print(26, 1.5, 1.22, .122, .19, .22);
  cy(M.peach, 1.5, 1.04, .13, .035, .025, 'z', { seg: 8 });
  for (const x of [-.98, .98]) {
    for (const z of [.92, 1.12]) rod(M.steel, [x, .49, z], [x, .67, z], .024);
    rod(M.steel, [x, .67, .92], [x, .67, 1.12], .024);
    cy(M.mint, x, .67, 1.02, .03, .14, 'z', { seg: 12 });
  }
  sign(29, 0, .34, 1.075, .4, .16);
  print(26, -.94, .345, 1.062, .24, .12);
  for (const x of [-1.23, 1.23]) for (const z of [-.65, .65]) {
    cy(M.steel, x, .35, z, .047, .018, 'x', { seg: 12 });
    cy(M.navy, x + (x < 0 ? .011 : -.011), .35, z, .026, .02, 'x', { seg: 8 });
  }
  print(11, -1.85, .102, .9, .48, .48, 'up');
  r(M.teal, -1.96, .55, -.75, .56, .04, .42, .02);
  for (let j = 0; j < 2; j++) r(M.fabric, -1.96, .61 + j * .065, -.75, .44, .06, .31, .02);
  for (const x of [-2.11, -1.81]) b(M.mint, x, .7055, -.75, .025, .004, .25);
  print(28, -1.96, .642, -.75, .24, .12, 'up');
}

function decon(row) {
  room(row, 2); partition();
  r(M.teal, -.72, .19, -.48, 1.5, .18, 1.1, .035);
  r(M.mint, -.72, .285, -.48, 1.4, .09, 1, .035);
  print(11, -.72, .331, -.48, 1.2, .82, 'up');
  r(M.ivory, -1.27, 1.05, -.48, .12, 1.5, .12, .026);
  r(M.ivory, -.925, 1.8, -.48, .81, .12, .12, .026);
  cy(M.steel, -.61, 1.715, -.48, .135, .055, 'y', { bevel: .012 });
  for (const x of [-.68, -.61, -.54]) for (const z of [-.55, -.48, -.41]) cy(M.navy, x, 1.685, z, .009, .008, 'y', { seg: 6 });
  r(M.teal, -1.27, .91, -.405, .2, .28, .06, .024);
  print(25, -1.27, .94, -.373, .18, .18);
  for (const [j, x] of [-1.32, -1.22].entries()) cy(j ? M.peach : M.sky, x, .845, -.364, .024, .025, 'z', { seg: 10 });
  rod(M.steel, [-1.27, .89, -.35], [-1.1, .89, -.35], .018);
  r(M.mint, -1.07, .91, -.35, .12, .08, .11, .028);
  rod(M.brass, [-1.24, .76, -.35], [-1.01, .76, -.35], .021);
  r(M.peach, -1.025, .76, -.35, .12, .035, .065, .01);
  // Original wash canister, retaining its footprint and height.
  cy(M.teal, .18, .13, -.48, .33, .06, 'y', { bevel: .015, seg: 16 });
  cy(M.ivory, .18, .64, -.48, .25, .96, 'y', { bevel: .04, seg: 16 });
  for (const y of [.45, .98]) cy(M.steel, .18, y, -.48, .259, .028, 'y', { seg: 16 });
  cy(M.teal, .18, 1.155, -.48, .23, .07, 'y', { bevel: .018, seg: 16 });
  print(23, .18, .79, -.225, .25, .16);
  pull(.18, 1.15, -.22, .14);
  print(13, -.42, 1.33, -1.389, .58, .28);
  r(M.ivory, 1.2, 1.01, -1.32, .6, .04, .2, .012);
  r(M.butter, 1.2, 1.12, -1.32, .43, .17, .17, .016);
  print(30, 1.2, 1.12, -1.232, .39, .145);
  print(11, 1.2, .102, .83, .25, .25, 'up');
}

function gases(row) {
  room(row, 3);
  r(M.ivory, -1.682, 1.32, -.45, .03, .31, .7, .014);
  print(3, -1.665, 1.32, -.45, .66, .28, '+x');
  // Three source cylinders, all teal-family and connected to the original overhead header.
  for (const [j, x] of [-.6, 0, .6].entries()) {
    cy(M.navy, x, .145, 0, .206, .09, 'y', { seg: 16, bevel: .018 });
    cy(M.teal, x, .87, 0, .2, 1.46, 'y', { seg: 16, bevel: .075 });
    cy(j === 1 ? M.butter : j === 0 ? M.mint : M.sky, x, 1.39, 0, .202, .13, 'y', { seg: 16 });
    cy(M.steel, x, 1.59, 0, .09, .065, 'y', { seg: 12, bevel: .012 });
    cy(M.brass, x, 1.69, 0, .06, .18, 'y', { seg: 8 });
    valve(x, 1.75, .012, j === 1 ? M.butter : M.peach);
    for (const y of [.4, 1.22]) cy(M.steel, x, y, 0, .205, .026, 'y', { seg: 16 });
    r(M.ivory, x, 1.02, .197, .28, .33, .021, .018);
    print(14 + j, x, 1.04, .209, .26, .25);
    print(17, x, .64, .202, .18, .09);
    rod(M.brass, [x, 1.78, -.035], [x, 1.89, -.035], .018);
    gauge(x, 1.64, .09, .067);
    screw(x - .095, .89, .211); screw(x + .095, .89, .211);
  }
  rod(M.teal, [-.7, 1.9, 0], [.8, 1.9, 0], .05);
  rod(M.teal, [.8, .4, 0], [.8, 1.9, 0], .05);
  cy(M.teal, .8, 1.9, 0, .05, .1, 'y', { seg: 12 });
  valve(.8, .64, .04, M.peach);
  r(M.steel, 0, 1.12, -.24, 1.65, .06, .05, .014);
  for (const x of [-.87, .87]) {
    r(M.steel, x, .62, -.24, .045, 1.04, .045, .012);
    r(M.navy, x, .125, -.24, .23, .05, .25, .016);
    for (const z of [-.32, -.16]) print(27, x, .152, z, .026, .026, 'up');
  }
  r(M.steel, 0, 1.12, -.24, 1.79, .045, .045, .012);
  for (const x of [-.6, 0, .6]) {
    rod(M.steel, [x, 1.12, -.22], [x, 1.12, -.13], .018);
    ring(M.navy, x, 1.12, 0, .208, .014, 'y', 16, 4);
  }
  r(M.ivory, 1.2, 1.14, -1.31, .42, .5, .15, .025);
  print(6, 1.2, 1.22, -1.233, .33, .2);
  print(17, 1.2, .99, -1.233, .29, .12);
  pull(1.35, 1.1, -1.22, .07);
}

function pumps(row) {
  room(row, 4);
  cy(M.teal, 0, .135, -.7, .43, .07, 'y', { bevel: .015, seg: 16 });
  cy(M.ivory, 0, .795, -.7, .35, 1.25, 'y', { bevel: .055, seg: 16 });
  for (const y of [.45, 1.1]) cy(M.steel, 0, y, -.7, .368, .04, 'y', { seg: 16 });
  cy(M.teal, 0, 1.455, -.7, .322, .07, 'y', { bevel: .02, seg: 16 });
  gauge(0, 1.23, -.351, .08);
  print(17, 0, .88, -.347, .28, .16);
  for (const [j, x] of [-.65, .65].entries()) {
    r(M.cream, x, .15, 0, .8, .1, .7, .025);
    for (const dx of [-.27, .27]) for (const z of [-.23, .23]) r(M.rubber, x + dx, .22, z, .1, .05, .1, .013);
    cy(M.teal, x, .51, 0, .275, .76, 'x', { seg: 16, bevel: .035 });
    for (const dx of [-.24, -.12, 0, .12, .24]) cy(M.teal, x + dx, .51, 0, .284, .023, 'x', { seg: 12 });
    const outer = x + Math.sign(x) * .395;
    cy(M.ivory, outer, .51, 0, .255, .05, 'x', { bevel: .012, seg: 16 });
    print(10, outer + Math.sign(x) * .026, .51, 0, .37, .37, x < 0 ? '-x' : '+x');
    r(M.teal, x, .77, -.08, .26, .16, .23, .02);
    print(j === 0 ? 18 : 19, x, .51, .287, .32, .17);
    for (const dx of [-.27, .27]) screw(x + dx, .15, .353);
  }
  rod(M.teal, [-.6, .8, 0], [.6, .8, 0], .05);
  for (const x of [-.6, .6]) rod(M.teal, [x, .66, 0], [x, .8, 0], .045);
  rod(M.steel, [0, .8, 0], [0, .8, -.4], .04);
  valve(0, .8, -.21);
  r(M.ivory, -.95, 1.23, -1.31, .45, .44, .14, .023);
  rod(M.navy, [-.95, 1.02, -1.32], [-.95, .18, -1.32], .014);
  rod(M.navy, [-.95, .18, -1.32], [-.95, .18, -.36], .014);
  for (const y of [.37, .81]) r(M.steel, -.95, y, -1.32, .055, .025, .055, .008);
  print(6, -.95, 1.29, -1.237, .35, .2);
  for (const x of [-1.05, -.87]) cy(x < -1 ? M.mint : M.peach, x, 1.1, -1.222, .025, .02, 'z', { seg: 8 });
  print(11, 1.26, .102, .75, .28, .28, 'up');
}

function training(row) {
  room(row, 5);
  r(M.mint, -.1, .111, -.65, 1.35, .022, 1, .04);
  // Original three-post hurdle remains in front of the hoop and chair.
  for (const x of [-1, 0, 1]) {
    r(M.wood, x, .4, .4, .14, .6, .14, .025);
    r(M.butter, x, .685, .4, .16, .045, .16, .018);
    r(M.rubber, x, .13, .4, .16, .06, .19, .018);
    print(27, x, .57, .473, .03, .03);
  }
  r(M.teal, 0, .7, .4, 2, .08, .08, .025);
  for (const x of [-.65, .65]) r(M.butter, x, .7, .4, .14, .084, .084, .02);
  print(21, -.47, .696, .444, .3, .065);
  ring(M.teal, 0, .8, -.6, .455, .045, 'z', 32, 8);
  for (const x of [-.34, .34]) {
    rod(M.steel, [x, .12, -.6], [x, .41, -.6], .025);
    r(M.teal, x, .125, -.6, .19, .045, .36, .018);
    for (const z of [-.72, -.48]) print(27, x, .15, z, .025, .025, 'up');
  }
  print(31, 0, 1.26, -.549, .24, .12);
  // The source chair faces forward, with a back at negative z and two sled sides.
  r(M.teal, 1, .51, -.6, .6, .12, .6, .035);
  r(M.teal, 1, .91, -.86, .6, .7, .1, .035);
  for (const x of [.76, 1.24]) {
    r(M.steel, x, .295, -.6, .045, .35, .5, .015);
    for (const z of [-.81, -.39]) r(M.rubber, x, .13, z, .07, .04, .1, .013);
  }
  r(M.fabric, 1, .592, -.56, .5, .055, .43, .025);
  b(M.butter, 1, .622, -.56, .44, .003, .015);
  for (const x of [.77, 1.23]) b(M.butter, x, .618, -.56, .008, .003, .35);
  r(M.mint, 1, 1.04, -.8, .48, .24, .025, .015);
  print(20, 1, 1.045, -.785, .4, .18);
  for (const x of [.77, 1.23]) screw(x, 1.2, -.807);
  // Small daily training items: bowl, ball and a clipped treat pouch.
  cy(M.butter, -1.2, .16, -.95, .18, .12, 'y', { seg: 16, bevel: .025 });
  cy(M.sky, -1.2, .223, -.95, .135, .008, 'y', { seg: 16 });
  ring(M.steel, -1.2, .22, -.95, .155, .014, 'y', 20, 6);
  r(M.peach, -1.15, .195, .95, .18, .18, .18, .08, { seg: 3 });
  r(M.butter, 1.36, .65, -.68, .18, .24, .12, .035);
  r(M.brass, 1.32, .79, -.69, .035, .1, .035, .01);
  sign(20, .55, 1.32, -1.37, .5, .25);
}

export default async function make(row) {
  const surfaces = await surfaceSet();
  const makers = { 'fac-mf-453-v1': synthesis, 'fac-mf-459-v1': hydro, 'fac-mf-189-v1': decon,
    'fac-mf-455-v1': gases, 'fac-mf-456-v1': pumps, 'fac-mf-460-v1': training };
  const maker = makers[row.short];
  if (!maker) throw new Error('Unknown prp004 prop ' + row.short);
  maker(row);
  return { ...surfaces, bake: { far: .3, strength: .45 } };
}
