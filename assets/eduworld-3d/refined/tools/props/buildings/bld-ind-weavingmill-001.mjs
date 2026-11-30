// 직조 방적 방앗간 (베틀 하우스): retain the low cream workshop, shallow
// hipped slate roof, striped frieze, rooftop spinning wheel / two spools,
// and the little outdoor loom and dye vats on the right-hand apron.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map(v => v * k);
const css = a => `rgb(${a.map(Math.round).join(',')})`;
const linear = a => [...a.map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const C = {
  roof: mix(P.navy, P.lilac, .12),
  rose: mix(P.blush, P.clay, .24),
  ink: mix(P.navy, P.charcoal, .42),
  timber: shade(WOODS.walnut.base, .85),
  leaf: shade(mix(P.sage, P.teal, .32), .86),
  soil: shade(WOODS.walnut.base, .48),
  paving: mix(P.sand, P.ivory, .44),
};
const M = {
  wall: 0, roof: 1, wood: 2, glass: 3, sign: 4, art: 5,
  ivory: 6, cream: 7, timber: 8, teal: 9, rose: 10, butter: 11,
  brass: 12, steel: 13, ink: 14, clay: 15, leaf: 16, soil: 17,
  paving: 18, mint: 19, lilac: 20, sage: 21, sky: 22,
};
const CELL = {
  yarn: [0, 0, 128, 120], loom: [128, 0, 128, 120],
  open: [0, 124, 80, 36], number: [84, 124, 80, 36],
  fan: [168, 124, 88, 88], board: [0, 164, 80, 92],
  recycle: [84, 164, 80, 44], service: [84, 212, 80, 44],
};
const round = (m, x, y, z, w, h, d, r = .025) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });

function cyl(m, x, y, z, radius, length, options = {}) {
  const part = cylinder(m, x, y, z, radius, length, { seg: 10, res: 10, ...options });
  // The kit swaps y/z for a front-facing cylinder; compensate for that reflection.
  if (options.axis === 'z') for (let i = 0; i < part.indices.length; i += 3) {
    [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  }
  return part;
}

function art(name, x, y, z, w, h, facing = '+z') {
  const part = decal(M.art, x, y, z, w, h, facing), [u, v, a, b] = CELL[name];
  part.uvs = part.uvs.map((n, i) =>
    (i % 2 ? v + .5 + n * (b - 1) : u + .5 + n * (a - 1)) / 256);
  return part;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, out = 0) => isX
    ? [plane + sign * out, y, -sign * u]
    : [sign * u, y, plane + sign * out];
  return {
    box(m, u, y, out, w, h, d) {
      return box(m, ...at(u, y, out), ...(isX ? [d, h, w] : [w, h, d]));
    },
    pane(u, y, out, w, h, scene) {
      return scene ? art(scene, ...at(u, y, out), w, h, facing)
        : decal(M.glass, ...at(u, y, out), w, h, facing);
    },
    art(name, u, y, out, w, h) { return art(name, ...at(u, y, out), w, h, facing); },
  };
}

function windowAt(f, u, y, w, h, scene = null, split = true) {
  f.box(M.timber, u, y, .015, w + .14, h + .14, .07);
  f.pane(u, y, .055, w, h, scene);
  for (const s of [-1, 1]) {
    f.box(M.wood, u + s * (w / 2 + .015), y, .070, .055, h + .10, .075);
    f.box(M.wood, u, y + s * (h / 2 + .015), .070, w + .10, .055, .075);
  }
  if (split) f.box(M.ivory, u, y, .092, .035, h, .035);
  f.box(M.ivory, u, y + h * .24, .092, w, .035, .035);
  f.box(M.paving, u, y - h / 2 - .075, .06, w + .23, .09, .22);
  f.box(M.ivory, u, y + h / 2 + .075, .030, w + .16, .065, .12);
}

function quad(m, corners, uv = 1) {
  const [a, b, c] = corners, u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...normal), n = normal.map(q => q / len), positions = corners.flat();
  const part = {
    material: m, positions, normals: corners.flatMap(() => n),
    uvs: corners.flatMap(p => [p[0] / uv + p[2] / uv, (p[1] + p[2] * .5) / uv]),
    indices: [0, 1, 2, 0, 2, 3],
    box: {
      min: [0, 1, 2].map(k => Math.min(...corners.map(p => p[k])) - .001),
      max: [0, 1, 2].map(k => Math.max(...corners.map(p => p[k])) + .001),
    },
  };
  allParts().push(part);
  return part;
}

function hipRoof(cx, cz) {
  const lower = [[-1.84, -1.97], [1.84, -1.97], [1.84, 1.97], [-1.84, 1.97]];
  const upper = [[-1.12, -.90], [1.12, -.90], [1.12, .90], [-1.12, .90]];
  const at = (p, y) => [cx + p[0], y, cz + p[1]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(M.roof, [at(lower[j], 3.15), at(lower[i], 3.15), at(upper[i], 3.72), at(upper[j], 3.72)], 1.25);
  }
  box(M.ink, cx, 3.135, cz, 3.70, .07, 3.96);
  round(M.timber, cx, 3.77, cz, 2.64, .18, 1.68, .025);
  box(M.wood, cx, 3.89, cz, 2.60, .06, 1.64);
  box(M.ink, cx, 3.935, cz, 2.54, .03, 1.58);
  box(M.wood, cx, 3.975, cz, 2.60, .05, 1.64);
}

function wheel(x, y, z, radius) {
  const inner = radius * .77, depth = .15, count = 24;
  const at = (r, a, dz) => [x + r * Math.cos(a), y + r * Math.sin(a), z + dz];
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count, b = (i + 1) * Math.PI * 2 / count;
    quad(M.timber, [at(inner, a, depth / 2), at(radius, a, depth / 2), at(radius, b, depth / 2), at(inner, b, depth / 2)]);
    quad(M.timber, [at(inner, b, -depth / 2), at(radius, b, -depth / 2), at(radius, a, -depth / 2), at(inner, a, -depth / 2)]);
    quad(M.wood, [at(radius, a, -depth / 2), at(radius, b, -depth / 2), at(radius, b, depth / 2), at(radius, a, depth / 2)]);
    quad(M.wood, [at(inner, a, depth / 2), at(inner, b, depth / 2), at(inner, b, -depth / 2), at(inner, a, -depth / 2)]);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 45 * Math.PI / 180;
    const p = box(M.ivory, x + Math.cos(a) * .35, y + Math.sin(a) * .35, z, .74, .060, .095);
    transform(p, { rotZ: i * 45, about: [x + Math.cos(a) * .35, y + Math.sin(a) * .35, z] });
  }
  cyl(M.brass, x, y, z, .18, .20, { axis: 'z', seg: 12 });
  cyl(M.timber, x, y, z, .075, .28, { axis: 'z', seg: 10 });
}

function spool(x, z, base, h, r, mat) {
  cyl(M.wood, x, base + .045, z, r * 1.25, .09, { seg: 12 });
  cyl(mat, x, base + h / 2, z, r, h - .14, { seg: 12 });
  for (let i = 1; i < 5; i++) {
    cyl(mat === M.teal ? M.mint : M.rose, x, base + .10 + (h - .20) * i / 5, z, r + .005, .015,
      { seg: 12, caps: false });
  }
  cyl(M.wood, x, base + h - .045, z, r * 1.25, .09, { seg: 12 });
  cyl(M.brass, x, base + h + .055, z, r * .25, .11, { seg: 8 });
}

function plant(x, z, s = 1) {
  cyl(M.clay, x, .20 + .14 * s, z, .145 * s, .28 * s, { seg: 8 });
  cyl(M.clay, x, .20 + .29 * s, z, .17 * s, .055 * s, { seg: 8 });
  cyl(M.soil, x, .20 + .32 * s, z, .133 * s, .015, { seg: 8 });
  for (const [dx, dz, height] of [[-.08, 0, .28], [.08, .02, .40], [0, -.055, .33]]) {
    const base = .20 + .32 * s;
    box(M.leaf, x + dx * s, base + height * s / 2, z + dz * s, .025, height * s, .025);
    round(M.leaf, x + dx * s, base + height * s, z + dz * s, .18 * s, .24 * s, .16 * s, .055 * s);
  }
}

function signTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="128" rx="10" fill="${css(C.ink)}"/>
    <rect x="5" y="5" width="502" height="118" rx="8" fill="none" stroke="${css(P.brass)}" stroke-width="4"/>
    <g transform="translate(52 61)" stroke="${css(P.butter)}" stroke-width="4" fill="none">
      <circle r="28"/><circle r="7"/><path d="M-26 0H26M0-26V26M-19-19L19 19M-19 19L19-19"/>
      <path d="M-18 29L-25 45H25L18 29"/></g>
     <text x="299" y="54" text-anchor="middle" font-size="50" fill="${css(P.ivory)}">베틀 하우스</text>
     <text x="299" y="99" text-anchor="middle" font-size="32" fill="${css(P.butter)}">직조 · 방적 방앗간</text>
  </svg>`, 512, 128);
}

function detailTexture(glass) {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const ink = css(C.ink), wood = css(WOODS.oak.base), rose = css(C.rose);
  const text = (x, y, size, value, color = ink) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle">${value}</text>`;
  const pane = `<image href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="128" height="120" preserveAspectRatio="none"/>`;
  const reflections = `<path d="M5 51L50 6H63L5 65ZM74 114L122 66V79L87 114Z" fill="${c.ivory}" opacity=".30"/>`;
  const bobbin = (x, y, mat) => `<rect x="${x - 9}" y="${y - 12}" width="18" height="24" rx="4" fill="${mat}"/>
    <path d="M${x - 12} ${y - 13}H${x + 12}M${x - 12} ${y + 13}H${x + 12}" stroke="${wood}" stroke-width="4"/>
    <path d="M${x - 7} ${y - 5}H${x + 7}M${x - 7} ${y + 2}H${x + 7}" stroke="${c.ivory}" opacity=".65" stroke-width="1.5"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <g>${pane}<rect x="6" y="6" width="116" height="108" fill="${c.cream}"/>
      <path d="M10 53H118M10 103H118" stroke="${wood}" stroke-width="6"/>
      ${bobbin(29, 35, rose)}${bobbin(64, 35, c.teal)}${bobbin(99, 35, c.butter)}
      ${bobbin(29, 85, c.lilac)}${bobbin(64, 85, c.sky)}${bobbin(99, 85, c.sage)}${reflections}</g>
    <g transform="translate(128)">${pane}<rect x="6" y="6" width="116" height="108" fill="${c.cream}"/>
      <path d="M21 27H109M28 25V112M102 25V112M24 78H106" stroke="${wood}" stroke-width="6"/>
      <path d="M34 31H96V84H34Z" fill="${c.sand}"/>
      ${Array.from({ length: 10 }, (_, i) => `<path d="M${36 + i * 6.5} 30V84" stroke="${c.ivory}" stroke-width="2"/>`).join('')}
      <path d="M34 55H96M34 64H96M34 73H96" stroke="${c.teal}" stroke-width="6"/>
      <path d="M20 91H110M29 92L20 113M102 92L111 113" stroke="${wood}" stroke-width="6"/>
      <path d="M52 51L80 45L87 49L58 55Z" fill="${rose}"/>
      <path d="M63 6V13M51 22Q63 6 75 22Z" stroke="${ink}" fill="${c.butter}" stroke-width="2"/>${reflections}</g>
    <g transform="translate(0 124)"><rect width="80" height="36" rx="4" fill="${c.teal}"/>${text(40, 26, 21, '영업중', c.ivory)}</g>
    <g transform="translate(84 124)"><rect width="80" height="36" rx="4" fill="${ink}"/>${text(40, 26, 22, '12-3', c.ivory)}</g>
    <g transform="translate(168 124)"><rect width="88" height="88" rx="5" fill="${c.ivory}"/>
      <circle cx="44" cy="44" r="34" fill="${ink}"/><circle cx="44" cy="44" r="28" fill="none" stroke="${c.steel}" stroke-width="2"/>
      <path d="M44 17L52 39L45 45L36 35ZM68 58L46 57L42 48L54 43ZM20 59L30 40L40 40L41 53Z" fill="${c.steel}"/>
      <circle cx="44" cy="44" r="6" fill="${c.brass}"/>
      <path d="M14 30H74M11 44H77M14 58H74" stroke="${c.ivory}" stroke-width="2"/></g>
    <g transform="translate(0 164)"><rect width="80" height="92" rx="5" fill="${ink}"/>
      <rect x="4" y="4" width="72" height="84" rx="3" fill="none" stroke="${c.brass}" stroke-width="2"/>
      ${text(40, 28, 17, '손직조', c.ivory)}${text(40, 52, 17, '체험 공방', c.butter)}${text(40, 77, 12, '실 · 천 · 베틀', c.ivory)}</g>
    <g transform="translate(84 164)"><rect width="80" height="44" rx="3" fill="${c.sage}"/>${text(40, 19, 14, '자투리 천')}${text(40, 36, 12, '분리배출')}</g>
    <g transform="translate(84 212)"><rect width="80" height="44" rx="3" fill="${c.ivory}"/>${text(40, 18, 14, '방적 작업실')}${text(40, 36, 11, '천연 실 · 손직조')}</g>
  </svg>`, 256, 256);
}

function compactGeometry() {
  for (const p of allParts()) {
    const seen = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const at = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
      const uv = p.material >= M.ivory ? [0, 0] : p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...at, ...n, ...uv].map(v => Math.round(v * 1e6)).join(',');
      if (!seen.has(key)) {
        seen.set(key, positions.length / 3); positions.push(...at); normals.push(...n); uvs.push(...uv);
      }
      remap.push(seen.get(key));
    }
    const indices = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const [a, b, c] = p.indices.slice(i, i + 3).map(k => remap[k]);
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    Object.assign(p, { positions, normals, uvs, indices });
  }
}

export default async function make(row) {
  const cx = -.55, cz = -.11, front = 1.67, back = -1.89;
  // A low two-course plinth fixes the exact footprint, centred origin, and ground datum.
  round(M.ink, 0, .055, 0, row.w, .11, row.d, .025);
  box(M.paving, 0, .145, 0, row.w - .12, .07, row.d - .12, { res: 1.2 });
  box(M.cream, 0, .19, 0, row.w - .22, .02, row.d - .22);
  box(M.wood, 1.78, .235, -.08, 1.16, .07, 3.78, { uv: 1.4 });
  for (const z of [-1.54, -.75, .04, .83, 1.62]) box(M.timber, 1.78, .274, z, 1.16, .008, .018);

  // Single-storey cream mass and walnut splash course match the original workshop.
  box(M.timber, cx, .405, cz, 3.42, .41, 3.60);
  box(M.wood, cx, .65, cz, 3.46, .08, 3.64, { uv: 1.6 });
  box(M.wall, cx, 1.79, cz, 3.38, 2.30, 3.56, { uv: 1.8, res: .85 });
  for (const x of [-2.20, 1.10]) for (const z of [front + .015, back - .015]) {
    box(M.wood, x, 1.77, z, .07, 2.27, .07);
  }
  // The three coloured courses remain a continuous recognisable tapestry frieze.
  for (const [y, mat] of [[2.93, M.rose], [3.015, M.butter], [3.10, M.teal]]) {
    box(mat, cx, y, cz, 3.53, .085, 3.72);
  }
  box(M.ivory, cx, 3.158, cz, 3.62, .035, 3.82);
  hipRoof(cx, cz);

  const f = face('+z', front), rear = face('-z', back), left = face('-x', -2.24), right = face('+x', 1.14);
  windowAt(f, -1.43, 1.50, 1.03, 1.18, 'yarn', false);
  windowAt(f, .86, 1.55, .34, 1.10, null, false);
  windowAt(left, -.93, 1.58, 1.06, 1.22, 'loom');
  windowAt(left, .78, 1.58, .97, 1.22, 'yarn');
  windowAt(right, .98, 1.63, .88, 1.14, 'loom');
  windowAt(rear, 1.46, 2.18, .88, .70, 'yarn');
  windowAt(rear, -.33, 2.18, .92, .70, 'loom');

  // Street-readable Korean nameboard below the familiar coloured frieze.
  round(M.timber, cx, 2.66, front + .10, 3.18, .53, .14, .035);
  decal(M.sign, cx, 2.66, front + .174, 3.07, .45, '+z');
  for (const x of [-1.87, .77]) box(M.brass, x, 2.66, front + .18, .035, .035, .02);

  // A shallow glazed portal carries the door face exactly to the +z catalogue entrance.
  const ex = row.entrance.x, ez = row.entrance.z, doorBottom = .29;
  for (const s of [-1, 1]) {
    box(M.wood, ex + s * .52, 1.31, 1.96, .08, 2.08, .64);
    decal(M.glass, ex + s * .563, 1.45, 1.98, .48, 1.35, s > 0 ? '+x' : '-x');
    box(M.ivory, ex + s * .568, 1.45, 1.98, .028, 1.38, .035);
  }
  box(M.timber, ex, 1.30, ez - .072, 1.00, 2.02, .09);
  box(M.teal, ex, 1.31, ez - .027, .89, 1.99, .035);
  decal(M.glass, ex, 1.57, ez - .007, .72, 1.20, '+z');
  box(M.wood, ex, .64, ez - .020, .77, .54, .024);
  box(M.ivory, ex, .93, ez - .015, .79, .045, .025);
  box(M.ivory, ex, 2.17, ez - .015, .79, .045, .025);
  box(M.brass, ex, 1.18, ez - .015, .49, .034, .022);
  for (const dx of [-.21, .21]) box(M.brass, ex + dx, 1.18, ez - .020, .035, .035, .04);
  art('open', ex - .03, 1.86, ez - .015, .46, .20);
  box(M.wood, ex, 2.34, 1.96, 1.12, .10, .64);
  box(M.paving, ex, .225, ez - .19, 1.26, .05, .38);
  box(M.ivory, ex, doorBottom - .025, ez - .15, 1.10, .08, .30);
  // Soft rose-and-ivory door canopy echoes the original red entrance hood.
  for (let i = 0; i < 7; i++) {
    const x = ex - .54 + i * .18, mat = i % 2 ? M.ivory : M.rose;
    const p = box(mat, x, 2.41, 1.96, .18, .045, .61);
    transform(p, { rotX: 9, about: [x, 2.41, 1.96] });
    box(mat, x, 2.32, 2.262, .18, .11, .025);
  }
  // Smaller display awning, anchored to its shutter casing.
  box(M.ivory, -1.43, 2.20, 1.74, 1.21, .09, .12);
  for (let i = 0; i < 6; i++) {
    const x = -1.93 + i * .20, mat = i % 2 ? M.ivory : M.teal;
    const p = box(mat, x, 2.18, 1.93, .20, .035, .43);
    transform(p, { rotX: 12, about: [x, 2.18, 1.93] });
    box(mat, x, 2.10, 2.138, .20, .10, .022);
  }
  box(M.ink, -.69, 2.04, 1.90, .07, .22, .08);
  box(M.brass, -.69, 2.13, 2.00, .04, .035, .22);
  round(M.butter, -.69, 2.02, 2.08, .26, .29, .18, .022);
  box(M.ink, -.69, 2.195, 2.08, .31, .055, .22);
  art('number', .81, 2.22, 1.782, .43, .19);

  // The original outdoor loom: timber feet and warp, with a three-colour woven sample.
  const lx = 1.78, lz = 1.05;
  for (const x of [1.30, 2.26]) {
    box(M.timber, x, .31, lz, .19, .08, .71);
    box(M.wood, x, 1.24, lz, .10, 1.94, .13);
  }
  box(M.timber, lx, 2.25, lz, 1.18, .13, .24);
  for (const y of [.66, 2.08]) cyl(M.wood, lx, y, lz + .03, .065, 1.01, { axis: 'x', seg: 8 });
  box(M.ivory, lx, 1.34, lz + .055, .81, 1.35, .025);
  for (const [y, mat] of [[.90, M.teal], [1.34, M.butter], [1.78, M.rose]]) {
    box(mat, lx, y, lz + .073, .81, .39, .018);
  }
  for (let i = 0; i < 10; i++) box(M.ivory, 1.40 + i * .084, 1.40, lz + .087, .012, 1.36, .009);
  box(M.wood, lx, 1.45, lz + .13, .92, .065, .075);
  const shuttle = round(M.timber, lx + .10, 1.51, lz + .15, .42, .07, .09, .025);
  transform(shuttle, { rotZ: -12, about: [lx + .10, 1.51, lz + .15] });
  box(M.brass, lx + .10, 1.515, lz + .202, .16, .025, .012);
  box(M.wood, lx, .75, lz - .12, .84, .05, .31);
  for (const x of [1.45, 2.11]) box(M.timber, x, .50, 1.60, .065, .45, .065);
  box(M.wood, lx, .755, 1.60, .88, .075, .25);

  // Two squat dye vats and a tray of small bobbins occupy the same side apron.
  for (const [x, z, mat] of [[1.55, -.17, M.teal], [2.10, -.38, M.rose]]) {
    cyl(M.wood, x, .51, z, .22, .47, { seg: 10 });
    for (const y of [.35, .64]) cyl(M.brass, x, y, z, .226, .035, { seg: 10, caps: false });
    cyl(M.ink, x, .752, z, .196, .02, { seg: 10 });
    cyl(mat, x, .765, z, .177, .008, { seg: 10 });
    box(M.wood, x, .795, z, .51, .027, .035);
  }
  box(M.timber, 1.80, .405, -1.20, .89, .27, .58);
  box(M.wood, 1.80, .56, -1.20, .96, .04, .65);
  for (const [x, mat] of [[1.52, M.teal], [1.81, M.lilac], [2.10, M.rose]]) {
    spool(x, -1.20, .58, .39, .085, mat);
  }

  // Roof landmark: the wheel keeps the exact 5.88 m silhouette; both spools are seated on the deck.
  box(M.timber, -1.05, 4.105, -.08, .48, .21, .47);
  wheel(-1.05, row.h - .90, -.08, .90);
  spool(.06, .36, 4.00, 1.13, .205, M.teal);
  spool(.47, -.40, 4.00, 1.58, .235, M.rose);

  // Compact hooded roof exhaust: its flashing intersects the rear hip plane.
  const vent = [.44, -1.24];
  box(M.steel, vent[0], 3.47, vent[1], .38, .055, .38);
  cyl(M.teal, vent[0], 3.67, vent[1], .11, .47, { seg: 10 });
  cyl(M.ink, vent[0], 3.92, vent[1], .135, .055, { seg: 10 });
  cyl(M.brass, vent[0], 3.975, vent[1], .20, .055, { seg: 10 });
  // Gutters and clipped downpipes connect directly to the roof edge and paving.
  for (const x of [-2.36, 1.26]) box(M.ink, x, 3.135, cz, .08, .09, 3.92);
  for (const x of [-2.23, 1.14]) {
    cyl(M.teal, x, 1.68, -1.99, .035, 2.91, { seg: 8 });
    box(M.teal, x, 3.11, -1.99, .27, .065, .07);
    for (const y of [.48, 1.75, 2.84]) box(M.steel, x, y, -1.98, .095, .035, .09);
    box(M.teal, x, .25, -2.05, .065, .065, .19);
  }

  // Rear AC with fan grille, substantial brackets, and an insulated service conduit.
  round(M.ivory, -1.46, 1.08, -2.055, .84, .53, .30, .035);
  art('fan', -1.60, 1.08, -2.210, .44, .44, '-z');
  for (const y of [.92, 1.00, 1.08, 1.16, 1.24]) box(M.steel, -1.16, y, -2.213, .18, .018, .012);
  for (const x of [-1.77, -1.17]) {
    box(M.ink, x, .785, -2.04, .05, .07, .34);
    box(M.ink, x, .92, -1.92, .05, .27, .045);
  }
  box(M.ivory, -.94, 1.10, -1.96, .045, .86, .045);
  box(M.ivory, -1.04, 1.40, -1.96, .24, .045, .045);
  // A quiet service hatch under the high weaving-room window.
  box(M.teal, -.13, .98, -1.92, .67, 1.51, .065);
  for (const x of [-.50, .24]) box(M.ivory, x, .99, -1.955, .055, 1.59, .08);
  box(M.ivory, -.13, 1.79, -1.955, .79, .055, .08);
  art('service', -.13, 1.41, -1.958, .52, .29, '-z');
  box(M.brass, .10, 1.04, -1.97, .12, .028, .025);
  box(M.paving, -.13, .235, -2.035, .89, .07, .29);

  // A little waiting bench, leafy pots, textile-sorting bin and supported lesson board.
  for (const x of [-1.82, -1.04]) for (const z of [1.95, 2.12]) box(M.ink, x, .40, z, .045, .40, .045);
  for (const z of [1.93, 2.045, 2.16]) box(M.wood, -1.43, .63, z, 1.03, .06, .085);
  for (const x of [-1.82, -1.04]) box(M.ink, x, .71, 1.94, .045, .44, .045);
  box(M.wood, -1.43, .83, 1.94, 1.03, .10, .045);
  // Three finished yarn bolts sit on the bench, making the shopfront product read
  // as a working neighbourhood mill rather than an empty porch.
  spool(-1.71, 2.03, .68, .38, .085, M.teal);
  spool(-1.43, 2.03, .68, .38, .085, M.rose);
  spool(-1.15, 2.03, .68, .38, .085, M.butter);
  plant(-2.14, 2.00, .90);
  plant(2.18, 1.96, .75);
  round(M.teal, 1.67, .49, -1.92, .43, .58, .42, .025);
  box(M.ink, 1.67, .805, -1.92, .47, .06, .45);
  art('recycle', 1.67, .53, -2.136, .31, .17, '-z');
  box(M.wood, .89, .32, 1.99, .36, .12, .36);
  box(M.timber, .89, .68, 1.99, .065, .72, .065);
  round(M.wood, .89, .97, 2.02, .47, .57, .07, .022);
  art('board', .89, .97, 2.058, .40, .48);

  compactGeometry();
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw Error(`Weaving mill exceeds the town budget: ${points} points`);
  const glass = await glassTexture({ tint: mix(P.sky, P.teal, .10), curtain: P.ivory, size: 128, seed: 111407 });
  return {
    materials: [
      { name: 'Warm cream lime render', texture: 0 }, { name: 'Muted blue slate hip roof', texture: 1 },
      { name: 'Oiled oak joinery and bobbin ends', texture: 2 }, { name: 'Opaque reflected workshop glazing', texture: 3 },
      { name: 'Korean weaving mill nameboard', texture: 4 }, { name: 'Yarn displays, loom room and local notices', texture: 5 },
      ...[
        ['Ivory frames and cotton warp', P.ivory], ['Cream stone edge', P.cream], ['Walnut timbers', C.timber],
        ['Teal paint and yarn', P.teal], ['Muted rose woven cloth', C.rose], ['Butter canvas and lamp', P.butter],
        ['Warm brass fittings', P.brass], ['Galvanised steel', P.steel], ['Dark enamel fittings', C.ink],
        ['Terracotta pots', P.clay], ['Leaf green', C.leaf], ['Potting soil', C.soil],
        ['Pale stone paving', C.paving], ['Mint yarn highlights', P.mint], ['Lilac yarn', P.lilac],
        ['Sage cloth', P.sage], ['Pale sky glass accent', P.sky],
      ].map(([name, color]) => ({ name, color: linear(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 91407 }),
      await roofTexture(C.roof, { rows: 8, size: 256, seed: 101407 }),
      await woodTexture('oak', { size: 128, seed: 31407, marks: false }),
      glass, await signTexture(), await detailTexture(glass),
    ],
    bake: { rays: 48, far: 1.1, strength: .36 },
  };
}
