// Marine teaching equipment. Positions retain the original deck, machinery, and +z front.
// All six models use the same six opaque textures, including one Korean instrument atlas.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, paintTexture, concreteTexture, metalTexture, drawing } from '../../style.mjs';

const M = { teal: 0, cream: 1, deck: 2, metal: 3, rubber: 4, print: 5, navy: 6, clay: 7, mint: 8, yellow: 9 };
const rgba = c => [...c.map(v => v / 255), 1];
const css = c => `rgb(${c.join(',')})`;
const ink = css(P.navy), ivory = css(P.ivory), teal = css(P.teal), cream = css(P.cream);
const yellow = css(P.butter), clay = css(P.clay), steel = css(P.steel);
const CELLS = {
  lift: [0, 0, 256, 64], fire: [256, 0, 256, 64],
  gangway: [0, 64, 256, 64], skimmer: [256, 64, 256, 64],
  robot: [0, 128, 256, 64], wave: [256, 128, 256, 64],
  safety: [0, 192, 256, 64], control: [256, 192, 256, 64],
  gauge: [0, 256, 64, 64], screen: [64, 256, 64, 64], stripe: [128, 256, 64, 64],
  water: [192, 256, 64, 64], grate: [256, 256, 64, 64], bolt: [320, 256, 64, 64],
  caution: [384, 256, 64, 64], number: [448, 256, 64, 64],
  arrow: [0, 320, 64, 64], reel: [64, 320, 64, 64], flame: [128, 320, 64, 64],
  hatch: [192, 320, 64, 64], vents: [256, 320, 64, 64], feet: [320, 320, 64, 64],
  brush: [384, 320, 64, 64], serial: [448, 320, 64, 64],
  ruler: [0, 384, 64, 128], solar: [64, 384, 128, 64],
  waves: [192, 384, 128, 64], hose: [320, 384, 64, 64], lock: [384, 384, 64, 64],
};

async function atlasTexture() {
  const panels = [
    ['lift', '선박 리프트', '01  ·  CANAL LIFT'], ['fire', '소방 훈련', '02  ·  FIRE TRAINING'],
    ['gangway', '승선 통로', '03  ·  GANGWAY'], ['skimmer', '기름 회수', '04  ·  OIL SKIMMER'],
    ['robot', '선체 세척', '05  ·  HULL CLEANER'], ['wave', '파랑 관측', '06  ·  WAVE SENSOR'],
    ['safety', '안전 거리', '천천히 · 조심조심'], ['control', '운전 · 정지', '전원   ●   점검'],
  ].map(([key, title, sub]) => {
    const [x, y] = CELLS[key];
    return `<g transform="translate(${x},${y})"><rect x="2" y="2" width="252" height="60" rx="7" fill="${ivory}" stroke="${teal}" stroke-width="3"/><rect x="10" y="11" width="7" height="42" rx="3" fill="${teal}"/><text x="136" y="31" text-anchor="middle" font-size="27" font-weight="bold" fill="${ink}">${title}</text><text x="136" y="51" text-anchor="middle" font-size="11" letter-spacing="1" fill="${ink}">${sub}</text></g>`;
  }).join('');
  const cell = (key, content, bg = ivory) => {
    const [x, y, w, h] = CELLS[key];
    return `<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" fill="${bg}"/>${content}</g>`;
  };
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const a = (-140 + i * 28) * Math.PI / 180;
    return `<path d="M${32 + Math.sin(a) * 21},${34 - Math.cos(a) * 21}l${Math.sin(a) * 4},${-Math.cos(a) * 4}" stroke="${ink}" stroke-width="2"/>`;
  }).join('');
  const icons = [
    cell('gauge', `<circle cx="32" cy="32" r="29" fill="${steel}"/><circle cx="32" cy="32" r="25" fill="${ivory}"/>${ticks}<path d="M32 34L45 18" stroke="${clay}" stroke-width="3"/><circle cx="32" cy="34" r="3" fill="${ink}"/><text x="32" y="51" text-anchor="middle" font-size="8" fill="${ink}">bar</text>`),
    cell('screen', `<rect x="4" y="5" width="56" height="54" rx="5" fill="${ink}"/><path d="M9 18H55M9 31H55M9 44H55M20 12V51M33 12V51M46 12V51" stroke="${teal}" opacity=".45"/><path d="M8 36L15 36L20 23L26 43L32 32L39 32L45 19L51 35L56 35" fill="none" stroke="${yellow}" stroke-width="3"/><text x="11" y="17" font-size="8" fill="${ivory}">READY</text>`, ink),
    cell('stripe', `<path d="M-32 64L32 0M0 64L64 0M32 64L96 0" stroke="${ink}" stroke-width="14"/>`, yellow),
    cell('water', `<path d="M-5 14Q4 7 12 14T29 14T46 14T65 14M-5 35Q4 28 12 35T29 35T46 35T65 35M-5 56Q4 49 12 56T29 56T46 56T65 56" fill="none" stroke="${css(P.mint)}" stroke-width="3"/>`, teal),
    cell('grate', Array.from({ length: 6 }, (_, i) => `<path d="M5 ${7 + i * 10}H59" stroke="${ink}" stroke-width="3"/><path d="M${7 + i * 10} 5V59" stroke="${steel}" stroke-width="2"/>`).join(''), cream),
    cell('bolt', `<path d="M32 8L53 20V44L32 56L11 44V20Z" fill="${steel}" stroke="${ink}" stroke-width="3"/><circle cx="32" cy="32" r="13" fill="${ivory}"/><path d="M23 32H41" stroke="${ink}" stroke-width="3"/>`, steel),
    cell('caution', `<path d="M32 7L59 56H5Z" fill="${yellow}" stroke="${ink}" stroke-width="3"/><path d="M32 23V39" stroke="${ink}" stroke-width="5"/><circle cx="32" cy="47" r="3" fill="${ink}"/>`),
    cell('number', `<rect x="4" y="4" width="56" height="56" rx="6" fill="${teal}"/><text x="32" y="44" text-anchor="middle" font-size="34" font-weight="bold" fill="${ivory}">01</text>`),
    cell('arrow', `<path d="M25 54V28H10L32 7L54 28H39V54Z" fill="${teal}"/>`),
    cell('reel', `<circle cx="32" cy="32" r="27" fill="${ink}"/><circle cx="32" cy="32" r="22" fill="none" stroke="${steel}" stroke-width="3"/><circle cx="32" cy="32" r="16" fill="none" stroke="${teal}" stroke-width="3"/><circle cx="32" cy="32" r="10" fill="none" stroke="${steel}" stroke-width="3"/><circle cx="32" cy="32" r="4" fill="${yellow}"/>`, teal),
    cell('flame', `<path d="M31 6C42 21 36 24 45 27L49 15C67 43 49 60 31 59C10 59 6 41 18 25L21 36C29 30 20 18 31 6Z" fill="${clay}"/><path d="M32 31C43 44 41 55 31 56C20 55 22 44 32 31Z" fill="${yellow}"/>`, ink),
    cell('hatch', `<circle cx="32" cy="32" r="28" fill="${steel}"/><circle cx="32" cy="32" r="21" fill="${ink}"/><path d="M18 42L42 18M27 47L47 27" stroke="${css(P.sky)}" stroke-width="4"/>`),
    cell('vents', Array.from({ length: 6 }, (_, i) => `<rect x="7" y="${8 + i * 8}" width="50" height="4" rx="2" fill="${ink}"/>`).join(''), teal),
    cell('feet', `<ellipse cx="20" cy="29" rx="9" ry="18" fill="${teal}"/><ellipse cx="44" cy="36" rx="9" ry="18" fill="${teal}"/>`),
    cell('brush', Array.from({ length: 10 }, (_, i) => `<path d="M${4 + i * 6} 6V58" stroke="${clay}" stroke-width="2"/>`).join(''), cream),
    cell('serial', `<text x="32" y="20" text-anchor="middle" font-size="10" fill="${ink}">MARINE</text><path d="M7 28V51M12 28V51M18 28V51M23 28V51M26 28V51M34 28V51M40 28V51M46 28V51M51 28V51M57 28V51" stroke="${ink}" stroke-width="2"/>`),
    cell('ruler', Array.from({ length: 11 }, (_, i) => `<path d="M4 ${5 + i * 11.5}H${i % 2 ? 27 : 40}" stroke="${ink}" stroke-width="${i % 2 ? 3 : 5}"/>${i % 2 ? '' : `<text x="45" y="${10 + i * 11.5}" font-size="12" font-weight="bold" fill="${ink}">${10 - i}</text>`}`).join('')),
    cell('solar', `<rect x="3" y="3" width="122" height="58" rx="3" fill="${ink}"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${7 + i * 19} 7V57" stroke="${css(P.sky)}"/>`).join('')}<path d="M7 20H121M7 42H121" stroke="${css(P.sky)}"/>`),
    cell('waves', `<path d="M5 20Q20 4 35 20T65 20T95 20T125 20M5 43Q20 27 35 43T65 43T95 43T125 43" fill="none" stroke="${teal}" stroke-width="5"/>`),
    cell('hose', `<path d="M10 50V22Q10 9 24 9H39Q53 9 53 24V40Q53 53 39 53H28Q18 53 18 42V28Q18 20 27 20H36Q44 20 44 29V39" fill="none" stroke="${ink}" stroke-width="6"/>`, teal),
    cell('lock', `<path d="M21 27V18A11 11 0 0 1 43 18V27" fill="none" stroke="${ink}" stroke-width="5"/><rect x="15" y="27" width="34" height="29" rx="4" fill="${steel}"/><circle cx="32" cy="39" r="4" fill="${ink}"/><path d="M32 39V48" stroke="${ink}" stroke-width="3"/>`),
  ].join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${ivory}"/><g font-family="WenQuanYi Zen Hei, sans-serif">${panels}${icons}</g></svg>`, 512, 512);
}

function b(mat, x, y, z, w, h, d, r = .018, options = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: .7, ...options });
}
function c(mat, x, y, z, radius, length, axis = 'y', options = {}) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg: 12, res: 10, ...options });
}
function link(mat, a, z, radius = .022, seg = 8) {
  const v = z.map((n, i) => n - a[i]), length = Math.hypot(...v);
  const p = c(mat, 0, 0, 0, radius, length, 'y', { seg });
  return transform(p, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + z[i]) / 2),
  });
}
function path(mat, points, radius = .025) {
  for (let i = 1; i < points.length; i++) link(mat, points[i - 1], points[i], radius);
}
function stamp(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, sw, sh] = CELLS[key];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + .75 + n * (sh - 1.5) : u + .75 + n * (sw - 1.5)) / 512);
  return p;
}
function bolt(x, y, z, facing = '+z', size = .045) {
  return stamp('bolt', x, y, z, size, size, facing);
}
function plate(x, z, y = .08, w = .20, d = .18) {
  b(M.metal, x, y + .014, z, w, .028, d, .009);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bolt(x + sx * w * .32, y + .029, z + sz * d * .30, 'up', .031);
}
function handle(x, y, z, width = .16, height = .09) {
  for (const sx of [-1, 1]) link(M.metal, [x + sx * width / 2, y, z], [x + sx * width / 2, y, z + height * .55], .014);
  link(M.cream, [x - width / 2, y, z + height * .55], [x + width / 2, y, z + height * .55], .021);
}

// A rounded annulus. Unlike an opaque disc, the robot's centre stays visibly open.
function ring(mat, x, y, z, outer, inner, depth, axis = 'z', seg = 24) {
  const bevel = Math.min(.022, depth / 4, (outer - inner) / 4), profile = [];
  for (const [r, h, start] of [[outer - bevel, depth / 2 - bevel, 0], [inner + bevel, depth / 2 - bevel, 90], [inner + bevel, -depth / 2 + bevel, 180], [outer - bevel, -depth / 2 + bevel, 270]]) {
    for (let i = 0; i <= 2; i++) {
      const a = (start + i * 45) * Math.PI / 180;
      profile.push([r + bevel * Math.cos(a), h + bevel * Math.sin(a), Math.cos(a), Math.sin(a)]);
    }
  }
  const positions = [], normals = [], uvs = [], indices = [];
  for (const [r, h, nr, nh] of [...profile, profile[0]]) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2;
    positions.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z + h);
    normals.push(Math.cos(a) * nr, Math.sin(a) * nr, nh);
    uvs.push(i / seg * 3, h * 3);
  }
  for (let j = 0; j < profile.length; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, d = a + seg + 1;
    indices.push(a, a + 1, d + 1, a, d + 1, d);
  }
  const part = { material: mat, positions, normals, uvs, indices, box: { min: [x - outer, y - outer, z - depth / 2], max: [x + outer, y + outer, z + depth / 2] } };
  allParts().push(part);
  if (axis === 'x') transform(part, { rotY: 90, about: [x, y, z] });
  if (axis === 'y') transform(part, { rotX: 90, about: [x, y, z] });
  return part;
}

// A genuinely open hose fitting; orient the annulus along the same endpoints as a link.
function sleeve(mat, a, end, outer, inner, seg = 16) {
  const v = end.map((n, i) => n - a[i]), length = Math.hypot(...v);
  return transform(ring(mat, 0, 0, 0, outer, inner, length, 'y', seg), {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + end[i]) / 2),
  });
}

function deck(row, name) {
  b(M.deck, 0, .04, 0, row.w, .08, row.d, .026, { seg: 2, res: .9, uv: 1.5 });
  for (const z of [-1.18, 1.20]) decal(M.metal, 0, .0804, z, 4.76, .008, 'up');
  stamp(name, -1.45, .081, 1.00, 1.35, .3375, 'up');
  for (const x of [-2.32, 2.32]) for (const z of [-1.32, 1.32]) bolt(x, .081, z, 'up', .055);
  stamp('stripe', 1.80, .081, 1.01, .42, .12, 'up');
}

function gantry(cx, cz, rx, rz, H, title) {
  const top = H - .12;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = cx + sx * rx, z = cz + sz * rz;
    plate(x, z);
    b(M.teal, x, (.105 + top) / 2, z, .09, top - .105, .09, .018, { res: .65 });
    b(M.navy, x, .15, z, .102, .09, .102, .012);
    bolt(x, top - .06, z + .047, '+z', .038);
  }
  b(M.cream, cx, H - .06, cz, rx * 2 + .15, .12, rz * 2 + .15, .025, { seg: 2, res: .6 });
  // Folded canopy edges, panel seams, and visible top fasteners.
  for (const sx of [-1, 1]) {
    decal(M.metal, cx + sx * rx * .56, H + .0003, cz, .007, rz * 2 + .06, 'up');
    for (const sz of [-1, 1]) {
      bolt(cx + sx * (rx - .015), H + .0004, cz + sz * (rz - .015), 'up', .045);
      link(M.teal, [cx + sx * rx, top - .23, cz + sz * rz], [cx + sx * (rx - .18), top - .04, cz + sz * rz], .025);
    }
  }
  for (const sz of [-1, 1]) {
    link(M.cream, [cx - rx, .20, cz + sz * rz], [cx + rx, top - .14, cz + sz * rz], .024);
    b(M.teal, cx, top - .035, cz + sz * rz, rx * 2, .07, .065, .014);
  }
  b(M.navy, cx, top - .16, cz + rz + .04, Math.min(1.08, rx * 1.45), .19, .035, .018);
  stamp(title, cx, top - .16, cz + rz + .059, Math.min(1.02, rx * 1.39), .15);
  b(M.navy, cx, top - .16, cz - rz - .04, Math.min(1.08, rx * 1.45), .19, .035, .018);
  stamp(title, cx, top - .16, cz - rz - .059, Math.min(1.02, rx * 1.39), .15, '-z');
}

function controls(x, y, z, w = .30, h = .43) {
  b(M.cream, x, y, z, w, h, .13, .035);
  b(M.navy, x, y + h * .10, z + .069, w * .78, h * .54, .018, .012);
  stamp('screen', x, y + h * .12, z + .080, w * .56, h * .40);
  for (const sx of [-1, 1]) c(sx < 0 ? M.mint : M.clay, x + sx * w * .22, y - h * .30, z + .082, .026, .020, 'z', { seg: 8 });
  stamp('serial', x, y - h * .02, z - .066, w * .6, h * .25, '-z');
}

function lift(row) {
  deck(row, 'lift');
  // Left canal basin and its transverse sliding gate.
  b(M.deck, -1.2, .11, -.45, 1.88, .06, 1.48, .025);
  b(M.teal, -1.2, .162, -.45, 1.70, .044, 1.30, .015);
  stamp('water', -1.2, .185, -.45, 1.57, 1.17, 'up');
  for (const x of [-2.05, -.35]) b(M.cream, x, .315, -.45, .12, .35, 1.30, .020);
  for (const z of [-1.10, .20]) b(M.cream, -1.2, .315, z, 1.70, .35, .12, .020);
  for (const x of [-2.05, -.35]) {
    b(M.metal, x, .513, -.45, .09, .046, .23, .012);
    bolt(x, .538, -.45, 'up', .043);
  }
  b(M.teal, -1.2, .59, -.45, 1.80, .08, .17, .018);
  stamp('stripe', -1.2, .591, -.363, .65, .055);
  c(M.metal, -.29, .59, -.45, .095, .15, 'x');
  b(M.cream, -.20, .59, -.45, .12, .19, .22, .026);
  stamp('ruler', -1.84, .315, .262, .065, .29);
  stamp('arrow', -1.2, .1855, -.80, .18, .22, 'up');
  gantry(1.1, -.3, .75, .60, row.h, 'lift');
  // The original hanging teal block is a working lift cradle, not a new vessel.
  b(M.teal, 1.1, .65, -.3, .90, .10, .60, .025);
  for (const x of [.68, 1.52]) b(M.teal, x, .84, -.3, .06, .32, .60, .017);
  for (const z of [-.57, -.03]) b(M.teal, 1.1, .84, z, .85, .32, .06, .017);
  for (const z of [-.60, 0]) b(M.cream, 1.1, 1.00, z, .92, .045, .055, .013);
  for (const x of [.80, 1.10, 1.40]) b(M.navy, x, .71, -.30, .07, .025, .44, .008);
  for (const x of [.80, 1.40]) {
    for (const z of [-.58, -.02]) {
      c(M.metal, x, 1.035, z, .030, .060, 'y', { seg: 8 });
      link(M.metal, [x, 1.065, z], [x, 1.96, -.30], .012);
    }
    c(M.navy, x, 2.00, -.30, .078, .09, 'z');
    c(M.metal, x, 2.00, -.244, .036, .022, 'z', { seg: 8 });
  }
  b(M.metal, 1.10, 2.075, -.30, .55, .070, .14, .014);
  c(M.teal, 1.1, 2.00, -.30, .09, .34, 'x');
  stamp('stripe', 1.1, .76, .002, .65, .065);
  stamp('number', 1.1, .90, .002, .095, .095);
  for (const x of [.69, 1.51]) bolt(x, .85, .002, '+z', .042);
  stamp('safety', -1.20, .32, .263, .90, .18);
  stamp('lift', -1.20, .35, -1.163, .74, .185, '-z');
  stamp('lift', 1.10, .85, -.603, .57, .1425, '-z');
  for (const x of [.75, 1.45]) bolt(x, .76, -.603, '-z', .036);
  // Gate spindle and its handwheel sit on the existing cross-member.
  c(M.metal, -1.20, .652, -.45, .021, 1.52, 'x', { seg: 8 });
  for (const x of [-1.90, -.50]) b(M.cream, x, .65, -.45, .07, .07, .08, .014);
  ring(M.navy, -.106, .59, -.45, .10, .071, .025, 'x', 16);
  link(M.metal, [-.106, .51, -.45], [-.106, .67, -.45], .012);
  link(M.metal, [-.106, .59, -.53], [-.106, .59, -.37], .012);
  for (const x of [-1.67, -.73]) {
    c(M.metal, x, .152, .282, .033, .055, 'z', { seg: 8 });
    bolt(x, .152, .311, '+z', .049);
  }
  controls(1.86, .76, .39);
  path(M.rubber, [[1.86, .54, .34], [1.86, .35, .34], [1.73, .16, .20], [1.73, .16, -.35]], .018);
}

function fire(row) {
  deck(row, 'fire');
  b(M.deck, 0, .19, 0, 3.0, .22, 1.8, .035, { res: .65, seg: 2 });
  b(M.teal, -.7, .9, 0, 1.2, 1.2, 1.4, .055, { res: .40, seg: 2 });
  b(M.cream, .9, .7, 0, .9, .8, 1.3, .045, { res: .40, seg: 2 });
  // Cream flue with a rounded open lip and a clean, recessed dark interior.
  c(M.cream, -.7, 1.83, 0, .18, .66, 'y', { seg: 20, bevel: .012 });
  c(M.metal, -.7, 1.535, 0, .23, .07, 'y', { seg: 16 });
  ring(M.cream, -.7, 2.172, 0, .205, .148, .056, 'y', 20);
  c(M.rubber, -.7, 2.162, 0, .147, .004, 'y', { seg: 20 });
  b(M.navy, -.7, .90, .714, .94, .86, .040, .046);
  b(M.cream, -.7, .90, .740, .85, .77, .036, .035);
  b(M.teal, -.7, .90, .762, .75, .67, .028, .030);
  c(M.rubber, -.7, .94, .785, .160, .028, 'z', { seg: 20 });
  ring(M.metal, -.7, .94, .805, .174, .136, .035, 'z', 20);
  stamp('flame', -.7, .94, .823, .19, .22);
  handle(-.7, .65, .79, .22, .10);
  for (const y of [.68, 1.12]) {
    b(M.metal, -1.13, y, .767, .085, .13, .052, .014);
    bolt(-1.13, y, .795, '+z', .042);
  }
  stamp('fire', -.7, 1.35, .703, 1.00, .25);
  b(M.metal, -.7, .78, -.708, .84, .49, .022, .024);
  b(M.teal, -.7, .78, -.722, .76, .41, .012, .018);
  stamp('vents', -.7, .78, -.729, .68, .33, '-z');
  for (const x of [-1.065, -.335]) for (const y of [.585, .975]) bolt(x, y, -.721, '-z', .036);
  stamp('fire', -.7, 1.31, -.703, .88, .22, '-z');
  stamp('vents', -1.303, .65, 0, .55, .30, '-x');
  b(M.teal, .9, .395, .654, .79, .13, .025, .012);
  b(M.navy, .9, .83, .666, .67, .38, .025, .023);
  stamp('gauge', .74, .85, .681, .21, .21);
  stamp('screen', 1.02, .85, .681, .25, .22);
  for (const sx of [-1, 1]) c(sx < 0 ? M.mint : M.clay, .9 + sx * .12, .58, .679, .037, .028, 'z', { seg: 8 });
  stamp('control', .9, 1.038, .653, .71, .13);
  // Reel on the original right cabinet; hose runs along its shared plinth.
  c(M.teal, 1.405, .74, -.03, .215, .11, 'x', { seg: 20 });
  stamp('reel', 1.463, .74, -.03, .38, .38, '+x');
  c(M.metal, 1.48, .74, -.03, .055, .045, 'x');
  path(M.rubber, [[-.96, .51, .79], [-.96, .36, 1.00], [-.55, .345, 1.08], [.13, .345, 1.08], [.49, .40, .91], [.62, .55, .70]], .035);
  c(M.metal, -.96, .51, .808, .061, .08, 'z');
  for (const x of [-1.40, 1.40]) bolt(x, .302, .78, 'up', .06);
  stamp('caution', .76, .85, -.653, .14, .14, '-z');
  // Folded case seams and a service latch remain readable from the back.
  for (const z of [-.66, .66]) decal(M.metal, -.7, 1.5005, z, 1.04, .012, 'up');
  for (const x of [-1.27, -.13]) bolt(x, 1.501, 0, 'up', .05);
  handle(.98, .59, -.653, .19, -.09);
  for (const y of [.50, .90]) b(M.metal, 1.32, y, -.66, .06, .11, .04, .010);
  stamp('lock', .56, .69, -.653, .06, .08, '-z');
  stamp('serial', .90, .43, -.653, .29, .105, '-z');
  stamp('stripe', -.70, .40, .704, .70, .065);
  // Small carrying handles and the manual training valve.
  for (const x of [.66, 1.14]) {
    for (const z of [-.10, .10]) link(M.metal, [x, 1.10, z], [x, 1.17, z], .014);
    link(M.cream, [x, 1.17, -.10], [x, 1.17, .10], .022);
  }
  ring(M.clay, 1.15, .44, .724, .068, .047, .024, 'z', 12);
  c(M.metal, 1.15, .44, .70, .018, .07, 'z', { seg: 8 });
  for (const [dx, dy] of [[.052, 0], [-.052, 0], [0, .052], [0, -.052]]) link(M.clay, [1.15, .44, .729], [1.15 + dx, .44 + dy, .729], .008);
  stamp('serial', -.7, .46, -.704, .18, .12, '-z');
}

function gangway(row) {
  deck(row, 'gangway');
  c(M.teal, 0, .49, -.90, .50, .82, 'y', { seg: 24, bevel: .025 });
  c(M.metal, 0, .175, -.90, .501, .035, 'y', { seg: 24 });
  c(M.metal, 0, .86, -.90, .51, .055, 'y', { seg: 24 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, x = Math.sin(a) * .502, z = -.90 + Math.cos(a) * .502;
    transform(bolt(x, .235, z, '+z', .038), { rotY: i * 45, about: [x, .235, z] });
  }
  for (let i = 0; i < 8; i++) {
    const y = .275 + i * .10, z = .90 - i * .22;
    b(M.cream, 0, y, z, 1.10, .15, .26, .023);
    stamp('grate', 0, y + .0755, z - .015, .86, .075, 'up');
    b(M.teal, 0, y + .078, z + .059, .85, .006, .021, .002);
    decal(M.yellow, 0, y + .0758, z + .101, 1.01, .023, 'up');
    for (const sx of [-1, 1]) bolt(sx * .48, y + .076, z - .075, 'up', .029);
  }
  for (const sx of [-1, 1]) {
    link(M.teal, [sx * .45, .18, 1.00], [sx * .45, .87, -.70], .043);
    plate(sx * .45, .96, .08, .21, .21);
    b(M.teal, sx * .45, .16, .96, .08, .12, .12, .014);
    link(M.teal, [sx * .60, 1.00, .90], [sx * .60, 1.80, -.90], .035, 12);
    link(M.teal, [sx * .60, .64, .90], [sx * .60, 1.44, -.90], .021);
    for (const z of [.78, -.05, -.80]) {
      const top = 1.40 - z * .8 / 1.8;
      const bottom = .35 + (.90 - z) / .22 * .10;
      link(M.teal, [sx * .60, bottom, z], [sx * .60, top, z], .025);
      c(M.metal, sx * .60, bottom + .035, z, .047, .07, 'y', { seg: 8 });
    }
    c(M.metal, sx * .57, .90, -.66, .085, .12, 'x');
    bolt(sx * .635, .90, -.66, sx > 0 ? '+x' : '-x', .07);
  }
  b(M.cream, .515, .48, -.90, .035, .33, .37, .020);
  stamp('gangway', .534, .48, -.90, .33, .16, '+x');
  stamp('vents', -.503, .48, -.9, .32, .23, '-x');
  stamp('arrow', 0, .0815, 1.30, .23, .26, 'up');
  stamp('feet', -.92, .0815, .60, .22, .28, 'up');
  for (const x of [-.34, .34]) {
    b(M.metal, x, .86, -1.07, .12, .07, .08, .012);
    bolt(x, .899, -1.07, 'up', .04);
  }
  // The top tread meets a fixed landing on the existing round pedestal.
  b(M.cream, 0, .990, -.91, 1.10, .090, .34, .022);
  stamp('grate', 0, 1.036, -.91, .88, .22, 'up');
  for (const sx of [-1, 1]) {
    link(M.metal, [sx * .40, .88, -1.07], [sx * .40, .956, -.91], .025);
    link(M.navy, [sx * .60, 1.712, -.70], [sx * .60, 1.786, -.866], .036, 12);
  }
  stamp('stripe', 0, .205, 1.032, .80, .037);
  stamp('number', .437, .975, -.507, .06, .06);
}

function skimmer(row) {
  deck(row, 'skimmer');
  gantry(0, 0, 1.10, .60, row.h, 'skimmer');
  // Horizontal drum, scraper, collection tray, and the original sloping outlet at +x,+z.
  b(M.cream, 0, .155, 0, 1.96, .11, 1.02, .025);
  c(M.teal, 0, .60, 0, .45, 2.00, 'x', { seg: 24, bevel: .025, res: .55 });
  for (const x of [-.63, 0, .63]) c(M.navy, x, .60, 0, .452, .023, 'x', { seg: 24 });
  for (const sx of [-1, 1]) {
    c(M.cream, sx * 1.014, .60, 0, .414, .055, 'x', { seg: 24, bevel: .009 });
    c(M.metal, sx * 1.075, .60, 0, .115, .15, 'x');
    stamp('bolt', sx * 1.153, .60, 0, .13, .13, sx > 0 ? '+x' : '-x');
    b(M.teal, sx * 1.10, .38, 0, .15, .38, .17, .025);
  }
  b(M.cream, 0, .43, .426, 1.78, .055, .09, .013);
  for (const x of [-.81, .81]) b(M.metal, x, .37, .46, .08, .18, .075, .013);
  c(M.teal, 1.245, .60, 0, .18, .22, 'x', { seg: 16, bevel: .015 });
  link(M.teal, [.90, .80, 0], [1.35, .35, .603], .08, 12);
  sleeve(M.metal, [1.35, .35, .603], [1.43, .27, .71], .102, .071);
  stamp('grate', .10, .0815, .94, .74, .24, 'up');
  controls(1.12, .94, .70, .28, .35);
  stamp('caution', -1.12, .84, .649, .12, .12);
  stamp('hose', -.89, 1.355, .677, .085, .085);
  // End flange bolts, drain cock, and positive scraper adjustment knobs.
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    bolt(sx * 1.044, .60 + Math.sin(a) * .31, Math.cos(a) * .31, sx > 0 ? '+x' : '-x', .046);
  }
  for (const x of [-.81, .81]) {
    c(M.metal, x, .50, .46, .026, .12, 'y', { seg: 8 });
    c(M.clay, x, .57, .46, .055, .028, 'y', { seg: 10 });
  }
  c(M.metal, -.67, .19, .49, .037, .09, 'z');
  link(M.clay, [-.74, .19, .54], [-.60, .19, .54], .018);
  b(M.navy, 0, .216, .33, 1.65, .012, .18, .005);
  for (const x of [-.76, .76]) b(M.cream, x, .25, .33, .055, .075, .20, .013);
  c(M.metal, 1.366, .60, 0, .16, .035, 'x', { seg: 16 });
  stamp('vents', 1.362, .60, 0, .21, .21, '+x');
  stamp('caution', -.78, .83, .456, .095, .095);
}

function robot(row) {
  deck(row, 'robot');
  gantry(0, 0, 1.10, .75, row.h, 'robot');
  ring(M.teal, 0, .90, .40, .55, .335, .35);
  ring(M.cream, 0, .90, .585, .508, .465, .032);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, at = r => [Math.sin(a) * r, .90 + Math.cos(a) * r, .60];
    link(M.cream, at(.35), at(.65), .04);
    link(M.metal, at(.40), at(.47), .046);
    const [x, y, z] = at(.59);
    const brush = stamp('brush', x, y, z + .041, .060, .13);
    transform(brush, { rotZ: -i * 30, about: [x, y, z + .041] });
    const [tx, ty] = at(.626);
    const tip = b(M.cream, tx, ty, .615, .085, .09, .09, .014);
    transform(tip, { rotZ: -i * 30, about: [tx, ty, .615] });
    const bristles = stamp('brush', tx, ty, .661, .066, .065);
    transform(bristles, { rotZ: -i * 30, about: [tx, ty, .661] });
    const rearBristles = stamp('brush', tx, ty, .569, .066, .065, '-z');
    transform(rearBristles, { rotZ: -i * 30, about: [tx, ty, .569] });
  }
  // A small carriage and paired suspension cables make the retained floating ring believable.
  b(M.metal, 0, 2.44, .40, .88, .075, .15, .020);
  for (const x of [-.31, .31]) b(M.metal, x, 2.485, .40, .10, .075, .17, .014);
  b(M.teal, 0, 2.29, .40, .33, .24, .28, .030);
  c(M.cream, 0, 2.29, .40, .11, .36, 'x', { seg: 16 });
  for (const sx of [-1, 1]) link(M.metal, [sx * .15, 2.17, .40], [sx * .25, 1.42, .40], .014);
  ring(M.metal, 0, 1.47, .40, .070, .035, .045, 'z', 12);
  path(M.rubber, [[.44, 1.13, .34], [.71, 1.29, .20], [.83, 1.72, .17], [.83, 2.33, .17], [.16, 2.33, .40]], .018);
  for (const y of [1.75, 2.13]) b(M.cream, .84, y, .17, .07, .05, .07, .008);
  c(M.navy, -.22, 1.24, .61, .066, .075, 'z');
  c(M.mint, -.22, 1.24, .652, .038, .018, 'z');
  controls(1.11, .90, .85, .32, .45);
  stamp('stripe', 0, .0815, .95, .80, .13, 'up');
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    bolt(Math.sin(a) * .40, .90 + Math.cos(a) * .40, .578, '+z', .035);
  }
  // Replaceable mounting pads are evenly distributed on the rear ring.
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, x = Math.sin(a) * .44, y = .90 + Math.cos(a) * .44;
    c(M.rubber, x, y, .197, .064, .055, 'z');
    c(M.cream, x, y, .164, .079, .023, 'z');
    bolt(x, y, .151, '-z', .045);
  }
}

function wave(row) {
  deck(row, 'wave');
  plate(0, 0, .08, .35, .35);
  b(M.cream, 0, 1.20, 0, .15, 2.16, .15, .025, { res: .55, seg: 2 });
  for (const y of [.29, 1.88, 2.15]) b(M.metal, 0, y, 0, .18, .065, .18, .012);
  link(M.teal, [0, 2.20, 0], [1.40, 2.20, 0], .06, 12);
  link(M.teal, [1.40, 2.20, 0], [1.40, 1.72, 0], .06, 12);
  c(M.cream, 1.40, 1.78, 0, .079, .13, 'y', { seg: 16 });
  c(M.navy, 1.40, 1.70, 0, .066, .045, 'y', { seg: 16 });
  b(M.teal, -.60, .50, 0, .50, .80, .60, .035, { res: .35, seg: 2 });
  b(M.metal, -.60, .09, 0, .54, .02, .64, .008);
  b(M.navy, -.60, .50, .307, .43, .69, .025, .022);
  b(M.teal, -.60, .50, .325, .385, .64, .022, .020);
  stamp('screen', -.60, .62, .338, .28, .22);
  stamp('wave', -.60, .80, .338, .37, .093);
  stamp('vents', -.60, .32, .338, .26, .15);
  handle(-.48, .44, .342, .08, .08);
  for (const y of [.30, .72]) b(M.metal, -.81, y, .33, .045, .075, .035, .009);
  stamp('lock', -.69, .43, .338, .06, .065);
  b(M.navy, -.60, .50, -.307, .43, .69, .018, .020);
  b(M.teal, -.60, .50, -.319, .385, .64, .014, .018);
  stamp('wave', -.60, .76, -.327, .35, .0875, '-z');
  stamp('serial', -.60, .49, -.327, .23, .16, '-z');
  stamp('vents', -.60, .27, -.327, .27, .12, '-z');
  for (const x of [-.76, -.44]) for (const y of [.22, .78]) bolt(x, y, -.327, '-z', .030);
  stamp('vents', -.852, .52, 0, .36, .32, '-x');
  stamp('ruler', 0, 1.04, .077, .105, 1.10);
  path(M.navy, [[-.35, .23, -.08], [-.17, .23, -.08], [-.105, .31, -.08], [-.105, 2.08, -.08], [1.32, 2.08, -.08], [1.40, 1.86, -.08]], .016);
  for (const y of [.45, 1.10, 1.70]) b(M.teal, -.095, y, -.075, .065, .045, .06, .007);
  for (const y of [1.815, 1.765]) c(M.metal, 1.40, y, 0, .081, .018, 'y', { seg: 16 });
  c(M.rubber, -.348, .25, -.08, .044, .025, 'x', { seg: 8 });
  stamp('serial', .077, .62, 0, .12, .20, '+x');
  stamp('waves', 1.40, .0815, .44, .72, .36, 'up');
  stamp('caution', .24, .0815, .35, .20, .20, 'up');
  // Ultrasonic transducer grille, arm clamp and drip loops at cable entries.
  const sensorFace = stamp('grate', 1.40, 1.676, 0, .09, .09, 'up');
  transform(sensorFace, { rotX: 180, about: [1.40, 1.676, 0] });
  for (const x of [.20, 1.26]) {
    b(M.metal, x, 2.20, 0, .065, .14, .14, .009);
    bolt(x, 2.20, .072, '+z', .035);
  }
  path(M.navy, [[-.36, .26, -.08], [-.34, .16, -.08], [-.20, .16, -.08], [-.17, .26, -.08]], .016);
  for (const sx of [-1, 1]) c(M.metal, -.60 + sx * .15, .115, 0, .045, .06, 'y', { seg: 8 });
  b(M.navy, -.60, .923, 0, .37, .034, .43, .012);
  stamp('solar', -.60, .941, 0, .34, .39, 'up');
  for (const x of [-.802, -.398]) bolt(x, .901, .23, 'up', .035);
}

// Normalize sub-millimetre rail projections and decal offsets to the exact catalog box.
// Recompute real bounds instead of the kit's deliberately padded bounds for thin decals.
function fitCatalog(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; lo[k] = Math.min(lo[k], p.positions[i]); hi[k] = Math.max(hi[k], p.positions[i]);
  }
  const scale = [row.w, row.h, row.d].map((n, k) => n / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const p of parts) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] + offset[k]) * scale[k];
        p.normals[i + k] /= scale[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
        p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
      const length = Math.hypot(...p.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) p.normals[i + k] /= length;
    }
  }
}

export default async function make(row) {
  const builders = { 'fac-mf-163-v1': lift, 'fac-mf-531-v1': fire, 'fac-mf-526-v1': gangway, 'fac-mf-537-v1': skimmer, 'fac-mf-539-v1': robot, 'fac-mf-535-v1': wave };
  if (!builders[row.short]) throw Error(`Not part of marine bundle prp028: ${row.short}`);
  builders[row.short](row);
  fitCatalog(row);
  return {
    materials: [
      { name: 'Marine teal powder coat', texture: 0, color: rgba(P.teal) },
      { name: 'Warm cream enamel', texture: 1 },
      { name: 'Sand concrete deck', texture: 2 },
      { name: 'Brushed steel fittings', texture: 3 },
      { name: 'Clean rubber hose and seals', texture: 5 },
      { name: 'Shared Korean signs and instruments', texture: 4 },
      { name: 'Navy painted trim', color: rgba(P.navy) },
      { name: 'Clay stop button', color: rgba(P.clay) },
      { name: 'Mint ready light', color: rgba(P.mint) },
      { name: 'Butter safety nosing', color: rgba(P.butter) },
    ],
    textures: [
      await paintTexture(P.teal, { size: 128, seed: 281, chips: .99, under: P.steel }),
      await paintTexture(P.cream, { size: 128, seed: 282, chips: .995, under: P.sand }),
      await concreteTexture(P.sand, { size: 128, seed: 283 }),
      await metalTexture(P.steel, { size: 128, seed: 284 }),
      await atlasTexture(),
      await paintTexture(P.charcoal, { size: 128, seed: 285, chips: 1, under: P.charcoal }),
    ],
  };
}
