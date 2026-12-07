// Dairy cheese workshop: retain the cream gabled shop, rooftop cheese wheel,
// blue-banded milk silo and fenced cheese stand of the catalog model.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map(v => v * k);
const css = a => `rgb(${a.map(Math.round).join(',')})`;
const linear = a => [...a.map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const C = {
  roof: mix(P.clay, P.blush, .12), cheese: mix(P.butter, P.brass, .15),
  rind: mix(P.butter, P.clay, .24), hole: shade(P.brass, .67),
  leaf: shade(mix(P.sage, P.teal, .3), .82), dark: shade(P.navy, .67),
  paving: mix(P.sand, P.ivory, .40), brick: mix(P.clay, P.cream, .43),
};
const M = {
  plaster: 0, brick: 1, roof: 2, glass: 3, sign: 4, art: 5,
  ivory: 6, cream: 7, butter: 8, cheese: 9, rind: 10, hole: 11,
  teal: 12, sky: 13, navy: 14, steel: 15, dark: 16, wood: 17,
  walnut: 18, clay: 19, sage: 20, leaf: 21, paving: 22, brass: 23,
};
const CELL = {
  display: [0, 0, 128, 112], workshop: [128, 0, 128, 112],
  menu: [0, 112, 84, 144], open: [84, 112, 84, 34], number: [168, 112, 88, 34],
  milk: [84, 146, 84, 54], recycle: [168, 146, 88, 54],
  hours: [84, 200, 84, 56], room: [168, 200, 88, 56],
};
const soft = { seg: 1, res: 10 };
const round = (m, x, y, z, w, h, d, r = .025) => roundedBox(m, x, y, z, w, h, d, r, soft);

function cyl(m, x, y, z, r, h, options = {}) {
  const p = cylinder(m, x, y, z, r, h, { seg: 10, res: 10, ...options });
  // The kit exchanges y and z for front-facing discs; repair their winding.
  if (options.axis === 'z') for (let i = 0; i < p.indices.length; i += 3) {
    [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  }
  return p;
}

function disc(m, x, y, z, r, facing = '+z', segments = 10) {
  const p = decal(m, x, y, z, r * 2, r * 2, facing);
  const frames = { '+z': [[1, 0, 0], [0, 1, 0]], '-z': [[-1, 0, 0], [0, 1, 0]], up: [[1, 0, 0], [0, 0, -1]] };
  const [right, up] = frames[facing], normal = p.normals.slice(0, 3);
  p.positions = [x, y, z]; p.normals = [...normal]; p.uvs = [0, 0]; p.indices = [];
  for (let i = 0; i < segments; i++) {
    const t = i / segments * Math.PI * 2;
    p.positions.push(...[x, y, z].map((v, k) => v + r * (Math.cos(t) * right[k] + Math.sin(t) * up[k])));
    p.normals.push(...normal); p.uvs.push(0, 0);
    p.indices.push(0, i + 1, (i + 1) % segments + 1);
  }
  return p;
}

function lathe(m, x, z, profile, segments = 14) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const dy = b[1] - a[1], dr = b[0] - a[0], length = Math.hypot(dy, dr) || 1;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      positions.push(x + r * c, y, z + r * s);
      normals.push(c * dy / length, -dr / length, s * dy / length);
      uvs.push(i / segments, j / (profile.length - 1));
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const k = j * (segments + 1) + i;
    indices.push(k, k + segments + 2, k + 1, k, k + segments + 1, k + segments + 2);
  }
  const coords = [0, 1, 2].map(k => positions.filter((_, i) => i % 3 === k));
  const part = { material: m, positions, normals, uvs, indices,
    box: { min: coords.map(a => Math.min(...a)), max: coords.map(a => Math.max(...a)) } };
  allParts().push(part);
  return part;
}

function art(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing), [u, v, a, b] = CELL[cell];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + .6 + n * (b - 1.2) : u + .6 + n * (a - 1.2)) / 256);
  return p;
}

function windowAt(x, y, z, w, h, facing = '+z', scene) {
  const start = allParts().length;
  box(M.navy, 0, 0, .012, w + .12, h + .12, .045);
  decal(M.glass, 0, 0, .037, w, h, '+z');
  if (scene) art(scene, 0, -.015, .039, w - .055, h - .045);
  for (const s of [-1, 1]) {
    box(M.ivory, s * (w / 2 + .015), 0, .057, .047, h + .10, .075);
    box(M.ivory, 0, s * (h / 2 + .015), .057, w + .09, .047, .075);
  }
  box(M.teal, 0, h * .23, .064, w, .034, .06);
  if (!scene || w > 1.2) box(M.ivory, 0, 0, .065, .038, h, .062);
  box(M.cream, 0, -h / 2 - .073, .066, w + .24, .09, .22);
  const a = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY: a, move: [x, y, z] });
}

function plant(x, z, scale = 1) {
  const base = .20;
  lathe(M.clay, x, z, [[0, base], [.13 * scale, base], [.18 * scale, base + .28 * scale],
    [.19 * scale, base + .31 * scale], [.145 * scale, base + .31 * scale]], 8);
  cyl(M.walnut, x, base + .285 * scale, z, .145 * scale, .025, { seg: 8 });
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * .08 * scale, dz = i % 2 ? -.05 : .035;
    const top = base + (.59 + (i % 2) * .11) * scale;
    box(M.wood, x + dx, base + .39 * scale, z + dz, .02, .28 * scale, .02);
    lathe(i % 2 ? M.sage : M.leaf, x + dx, z + dz,
      [[0, top - .17 * scale], [.10 * scale, top - .1 * scale], [.115 * scale, top], [0, top + .13 * scale]], 6);
  }
}

function milkCan(x, z, scale = 1) {
  const base = .20;
  lathe(M.steel, x, z, [[0, base], [.14 * scale, base], [.155 * scale, base + .05 * scale],
    [.155 * scale, base + .41 * scale], [.10 * scale, base + .49 * scale],
    [.10 * scale, base + .57 * scale], [0, base + .57 * scale]], 10);
  cyl(M.sky, x, base + .58 * scale, z, .12 * scale, .055 * scale, { seg: 10 });
  for (const s of [-1, 1]) {
    box(M.steel, x + s * .18 * scale, base + .385 * scale, z, .035, .16 * scale, .035);
    box(M.steel, x + s * .145 * scale, base + .47 * scale, z, .10 * scale, .035, .035);
  }
}

function makeSign() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="128" rx="9" fill="${css(P.ivory)}"/>
    <rect x="5" y="5" width="502" height="118" rx="7" fill="none" stroke="${css(P.brass)}" stroke-width="4"/>
    <circle cx="52" cy="64" r="34" fill="${css(C.cheese)}"/>
    <g fill="${css(C.hole)}"><circle cx="41" cy="50" r="7"/><circle cx="64" cy="70" r="9"/><circle cx="41" cy="82" r="5"/></g>
    <text x="298" y="55" text-anchor="middle" font-size="44" fill="${css(C.dark)}">유제품 치즈 공방</text>
    <text x="298" y="103" text-anchor="middle" font-size="36" letter-spacing="3" fill="${css(P.teal)}">&amp; 우유 사일로</text>
  </svg>`, 512, 128);
}

function makeDetails() {
  const p = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const dark = css(C.dark), oak = css(WOODS.oak.base), hole = css(C.hole);
  const text = (x, y, s, t, c = dark) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" fill="${c}">${t}</text>`;
  const reflection = `<path d="M4 44L44 4H57L4 57ZM77 107L124 60V75L92 107Z" fill="${p.white}" opacity=".26"/>`;
  const bottle = (x, y) => `<path d="M${x - 4} ${y}h8v6l4 5v22h-16v-22l4-5Z" fill="${p.ivory}"/><rect x="${x - 5}" y="${y - 2}" width="10" height="5" rx="1" fill="${p.sky}"/><rect x="${x - 6}" y="${y + 17}" width="12" height="8" rx="1" fill="${p.teal}"/>`;
  const wheels = [20, 51, 83, 110].map((x, i) => `<ellipse cx="${x}" cy="85" rx="${i % 2 ? 12 : 10}" ry="7" fill="${p.brass}"/><ellipse cx="${x}" cy="81" rx="${i % 2 ? 12 : 10}" ry="6" fill="${p.butter}"/><circle cx="${x - 4}" cy="80" r="2" fill="${hole}"/><circle cx="${x + 4}" cy="83" r="2" fill="${hole}"/>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei">
    <rect width="256" height="256" fill="${p.cream}"/>
    <g><rect width="128" height="112" fill="${p.sky}"/><rect x="5" y="5" width="118" height="102" fill="${p.cream}"/>
    <path d="M8 64H120M8 96H120" stroke="${oak}" stroke-width="5"/>
    ${[20, 46, 73, 101].map(x => bottle(x, 23)).join('')}${wheels}
    <path d="M6 99H122V112H6Z" fill="${p.teal}"/><path d="M40 99V112M86 99V112" stroke="${p.ivory}" stroke-width="2"/>
    <path d="M64 6V15M51 20Q64 7 77 20Z" stroke="${p.brass}" fill="${p.butter}" stroke-width="3"/>${reflection}</g>
    <g transform="translate(128)"><rect width="128" height="112" fill="${p.sky}"/><rect x="5" y="5" width="118" height="102" fill="${p.ivory}"/>
    <path d="M6 78H122V110H6Z" fill="${p.mint}"/><path d="M6 76H122" stroke="${p.steel}" stroke-width="6"/>
    <rect x="16" y="47" width="42" height="26" rx="5" fill="${p.steel}"/><ellipse cx="37" cy="47" rx="21" ry="6" fill="${p.warmGrey}"/>
    <path d="M37 42V25M31 24H43" stroke="${p.navy}" stroke-width="3"/>
    <path d="M75 20H115M75 42H115M75 64H115M77 16V72M113 16V72" stroke="${oak}" stroke-width="4"/>
    ${[30, 52].map(y => [86, 103].map(x => `<ellipse cx="${x}" cy="${y}" rx="7" ry="5" fill="${p.butter}"/>`).join('')).join('')}
    <path d="M44 79V109M87 79V109" stroke="${p.ivory}" stroke-width="2"/>${reflection}</g>
    <g transform="translate(0 112)"><rect width="84" height="144" rx="4" fill="${dark}"/><rect x="4" y="4" width="76" height="136" rx="3" fill="none" stroke="${p.butter}" stroke-width="2"/>
    ${text(42, 25, 16, '오늘의 치즈', p.butter)}<path d="M11 34H73" stroke="${p.cream}"/>
    ${text(42, 55, 13, '수제 치즈', p.ivory)}${text(42, 74, 11, '신선한 우유', p.ivory)}
    <path d="M21 95L63 85V111H21Z" fill="${p.butter}"/><circle cx="35" cy="101" r="4" fill="${p.brass}"/><circle cx="53" cy="96" r="3" fill="${p.brass}"/>
    ${text(42, 132, 12, '치즈 만들기 체험', p.mint)}</g>
    <g transform="translate(84 112)"><rect width="84" height="34" rx="3" fill="${p.teal}"/>${text(42, 25, 22, '영업중', p.ivory)}</g>
    <g transform="translate(168 112)"><rect width="88" height="34" rx="3" fill="${dark}"/>${text(44, 25, 22, '24-6', p.ivory)}</g>
    <g transform="translate(84 146)"><rect width="84" height="54" rx="4" fill="${p.ivory}"/>${text(42, 23, 21, '신선 우유', p.navy)}${text(42, 44, 15, '매일 정성껏', p.teal)}</g>
    <g transform="translate(168 146)"><rect width="88" height="54" fill="${p.ivory}"/>${text(44, 22, 16, '분리배출', p.teal)}<path d="M30 34H60L52 47H24Z" stroke="${p.teal}" fill="none" stroke-width="3"/></g>
    <g transform="translate(84 200)"><rect width="84" height="56" fill="${p.ivory}"/>${text(42, 20, 12, '치즈 공방')}${text(42, 38, 12, '10:00 - 18:00')}${text(42, 51, 9, '월요일 쉬어요', p.teal)}</g>
    <g transform="translate(168 200)"><rect width="88" height="56" fill="${p.sky}"/>${text(44, 24, 18, '치즈 숙성실')}${text(44, 44, 12, '깨끗하게 정성껏')}</g>
  </svg>`, 256, 256);
}

function compactGeometry() {
  // Solid colours need no UV seams. Weld exact attribute matches, including the
  // kit's repeated cap centres, without changing any silhouette or baked normal.
  for (const p of allParts()) {
    const seen = new Map(), map = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const at = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
      const uv = p.material >= M.ivory ? [0, 0] : p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...at, ...n, ...uv].map(v => v.toFixed(6)).join(',');
      if (!seen.has(key)) {
        seen.set(key, positions.length / 3);
        positions.push(...at); normals.push(...n); uvs.push(...uv);
      }
      map.push(seen.get(key));
    }
    const indices = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const a = map[p.indices[i]], b = map[p.indices[i + 1]], c = map[p.indices[i + 2]];
      if (a !== b && b !== c && a !== c) indices.push(a, b, c);
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = indices;
  }
}

export default async function make(row) {
  // The original shallow plinth fixes the footprint; all fittings stay inside it.
  box(M.paving, 0, .065, 0, row.w, .13, row.d);
  box(M.cream, 0, .155, 0, row.w - .12, .05, row.d - .12);
  box(M.paving, 0, .19, 0, row.w - .24, .02, row.d - .24);
  box(M.sage, 1.70, .205, -.05, 1.55, .01, 4.42);
  for (const z of [-1.76, -.80, .16, 1.12]) box(M.cream, 1.70, .215, z, 1.35, .015, .035);
  const cx = -.82, cz = -.14, front = 1.64, back = -1.92;
  // Cream workshop with a low warm-brick splash course, as in a small dairy.
  box(M.brick, cx, .43, cz, 2.94, .46, 3.56, { uv: 1.25 });
  box(M.cream, cx, .68, cz, 3.02, .06, 3.62);
  box(M.plaster, cx, 1.93, cz, 2.94, 2.44, 3.56, { uv: 2.0, res: .85 });
  for (const x of [-2.25, .61]) box(M.ivory, x, 1.94, front + .025, .085, 2.39, .075);
  box(M.cream, cx, 3.12, cz, 3.08, .13, 3.68);
  prism(M.roof, M.plaster, cx, 3.16, cz, 3.28, 3.82, .87,
    { ridge: 'z', slab: .075, uv: 1.9, res: 1.0 });
  round(M.clay, cx, 4.042, cz, .15, .10, 3.87, .025);
  // The narrow roof fascia and gutters give the roof a finished edge.
  for (const x of [-2.46, .82]) box(M.ivory, x, 3.16, cz, .055, .12, 3.86);
  for (const z of [1.798, -2.078]) for (const s of [-1, 1]) {
    const p = box(M.ivory, cx + s * .81, 3.59, z, 1.86, .065, .065);
    transform(p, { rotZ: -s * 28.0, about: [cx + s * .81, 3.59, z] });
  }
  // Store display and loft windows retain the original front's rhythm.
  windowAt(-1.57, 1.43, front, 1.03, 1.20, '+z', 'display');
  windowAt(-1.74, 2.45, front, .65, .44, '+z');
  windowAt(-.07, 2.62, front, .60, .40, '+z');
  windowAt(-2.29, 1.65, .58, 1.14, 1.24, '-x', 'workshop');
  windowAt(-2.29, 1.65, -.95, 1.05, 1.24, '-x', 'display');
  windowAt(.65, 1.73, -1.09, .92, 1.08, '+x', 'workshop');
  windowAt(-1.54, 2.12, back, .96, .69, '-z', 'workshop');
  windowAt(-.35, 2.76, back, .66, .44, '-z');
  // A generous Korean nameboard occupies the original gable sign position.
  round(M.wood, -.82, 3.12, 1.815, 2.94, .64, .105, .035);
  decal(M.sign, -.82, 3.12, 1.870, 2.82, .54, '+z');
  for (const x of [-1.86, .22]) {
    box(M.brass, x, 3.49, 1.77, .04, .13, .19);
    box(M.butter, x, 3.46, 1.88, .15, .045, .08);
  }
  // A short glazed entrance vestibule puts the real door at the catalog entry.
  const ex = row.entrance.x, ez = row.entrance.z;
  for (const s of [-1, 1]) {
    box(M.cream, ex + s * .53, 1.26, 1.99, .075, 2.12, .72);
    box(M.brick, ex + s * .535, .39, 1.99, .085, .37, .72, { uv: 1.0 });
    decal(M.glass, ex + s * .57, 1.46, 1.98, .58, 1.35, s > 0 ? '+x' : '-x');
    box(M.ivory, ex + s * .58, 1.45, 1.99, .035, 1.43, .045);
  }
  box(M.navy, ex, 1.26, ez - .078, .99, 1.99, .055);
  decal(M.glass, ex, 1.39, ez - .049, .85, 1.53, '+z');
  for (const s of [-1, 1]) box(M.ivory, ex + s * .51, 1.29, ez - .065, .075, 2.08, .11);
  for (const y of [.29, 2.29]) box(M.ivory, ex, y, ez - .065, 1.09, .075, .11);
  box(M.teal, ex, .48, ez - .046, .86, .30, .025);
  box(M.brass, ex + .20, 1.14, ez - .017, .34, .035, .025);
  for (const x of [ex + .07, ex + .33]) box(M.brass, x, 1.14, ez - .035, .025, .035, .038);
  art('open', ex, 1.88, ez - .047, .56, .23);
  art('hours', ex, .79, ez - .046, .49, .32);
  box(M.cream, ex, .24, 2.24, 1.19, .08, .42);
  box(M.wood, ex, .287, 2.31, .89, .012, .25);
  round(M.ivory, ex, 2.39, 1.98, 1.28, .10, .94, .022);
  for (let i = 0; i < 8; i++) {
    const x = ex - .56 + i * .16, m = i % 2 ? M.ivory : M.butter;
    box(m, x, 2.447, 1.98, .16, .018, .94);
    box(m, x, 2.347, 2.425, .16, .15, .035);
  }
  // Matching striped awning above the shop display.
  for (let i = 0; i < 6; i++) {
    const x = -2.17 + (i + .5) * .20, m = i % 2 ? M.ivory : M.butter;
    const p = box(m, x, 2.16, 1.91, .20, .035, .61);
    transform(p, { rotX: 14, about: [x, 2.16, 1.91] });
    box(m, x, 2.04, 2.20, .20, .13, .03);
  }
  box(M.ivory, -1.57, 2.265, 1.72, 1.28, .10, .12);
  // Triangular wall brackets carry the projecting display canopy.
  for (const x of [-2.10, -1.05]) {
    box(M.brass, x, 2.06, 1.75, .035, .28, .035);
    const p = box(M.brass, x, 2.055, 1.91, .035, .035, .37);
    transform(p, { rotX: -27, about: [x, 2.055, 1.91] });
  }
  // Attached entry lantern, enamel street number, and mailbox.
  box(M.navy, .65, 2.09, 2.09, .07, .24, .08);
  box(M.brass, .64, 2.20, 2.18, .06, .035, .22);
  round(M.butter, .64, 2.11, 2.28, .15, .16, .13, .018);
  box(M.navy, .64, 2.21, 2.28, .20, .05, .17);
  art('number', -.73, 2.58, 1.88, .42, .19);
  round(M.teal, -.73, 1.19, 1.87, .25, .32, .17, .015);
  box(M.navy, -.73, 1.28, 1.959, .17, .022, .01);
  // Iconic rooftop cheese wheel, set on a two-post saddle above the ridge.
  const wheelR = .65, wheelY = row.h - wheelR, wheelZ = -.16;
  const wheelBottom = row.h - 2 * wheelR;
  for (const x of [-1.12, -.52]) box(M.wood, x, wheelBottom - .12, wheelZ, .095, .20, .36);
  box(M.walnut, -.82, wheelBottom - .035, wheelZ, .80, .07, .43);
  cyl(M.rind, -.82, wheelY, wheelZ, wheelR, .35, { axis: 'z', seg: 24 });
  cyl(M.cheese, -.82, wheelY, wheelZ, .598, .366, { axis: 'z', seg: 24 });
  for (const side of [-1, 1]) for (const [dx, dy, r] of [[-.23, .24, .105], [.19, .29, .075], [.27, -.12, .12], [-.19, -.27, .082], [-.02, -.02, .065]]) {
    const face = side > 0 ? '+z' : '-z';
    disc(M.hole, -.82 + dx, wheelY + dy, wheelZ + side * .189, r, face);
    disc(M.butter, -.82 + dx - .012, wheelY + dy - .018, wheelZ + side * .191, r * .68, face);
  }
  // Tall milk silo: rounded shoulder, bolted blue bands, inspection hatch and ladder.
  const sx = 1.67, sz = -.62;
  lathe(M.steel, sx, sz, [[0, .20], [.57, .20], [.65, .34], [.65, 3.97], [.62, 4.18], [.46, 4.43], [.19, 4.59], [0, 4.59]], 16);
  cyl(M.cream, sx, .30, sz, .68, .17, { seg: 16 });
  for (const y of [.48, 1.43, 3.69]) cyl(M.sky, sx, y, sz, .657, .075, { seg: 16 });
  for (const y of [2.13, 2.37]) cyl(M.navy, sx, y, sz, .668, .10, { seg: 16 });
  cyl(M.sky, sx, 4.65, sz, .115, .17, { seg: 10 });
  cyl(M.navy, sx, 4.755, sz, .15, .045, { seg: 10 });
  round(M.ivory, sx, 2.91, sz + .650, .72, .50, .035, .025);
  art('milk', sx, 2.91, sz + .670, .65, .42);
  cyl(M.navy, sx, 1.12, sz + .663, .21, .04, { axis: 'z', seg: 12 });
  cyl(M.steel, sx, 1.12, sz + .691, .16, .023, { axis: 'z', seg: 12 });
  box(M.brass, sx + .08, 1.12, sz + .714, .13, .03, .025);
  // Supply pipe reaches the workshop; a stopcock sits on the visible front elbow.
  cyl(M.steel, 1.12, .66, -.38, .050, 1.09, { axis: 'x', seg: 8 });
  cyl(M.steel, sx, .70, sz + .72, .05, .47, { axis: 'z', seg: 8 });
  cyl(M.brass, sx, .758, sz + .91, .025, .10, { seg: 8 });
  cyl(M.teal, sx, .79, sz + .91, .11, .035, { seg: 10 });
  box(M.cream, sx, .809, sz + .91, .13, .012, .02);
  for (const x of [sx - .24, sx + .24]) {
    cyl(M.navy, x, 2.40, sz - .72, .027, 3.70, { seg: 8 });
    for (const y of [.82, 2.37, 3.93]) box(M.steel, x, y, sz - .67, .045, .055, .16);
  }
  for (let i = 0; i < 11; i++) cyl(M.steel, sx, .72 + i * .32, sz - .72, .022, .48, { axis: 'x', seg: 6 });
  // The original street cheese stand and white fence stay on the right.
  box(M.wood, 1.70, .65, 1.25, 1.10, .57, .58);
  for (const x of [1.22, 2.18]) for (const z of [1.03, 1.47]) box(M.walnut, x, .38, z, .075, .36, .075);
  box(M.walnut, 1.70, .965, 1.25, 1.17, .08, .65);
  for (const x of [1.25, 1.56, 1.87, 2.18]) box(M.walnut, x, .65, 1.555, .02, .51, .01);
  for (const [x, z, r] of [[1.39, 1.19, .21], [1.87, 1.21, .18], [1.60, 1.45, .16]]) {
    cyl(M.rind, x, 1.055, z, r, .10, { seg: 12 });
    cyl(M.cheese, x, 1.112, z, r * .91, .016, { seg: 12 });
    for (const [dx, dz] of [[-.045, .04], [.06, -.025]]) disc(M.hole, x + dx, 1.123, z + dz, .021, 'up', 6);
  }
  for (const x of [1.13, 2.30]) {
    round(M.wood, x, .59, 1.98, .095, .78, .095, .014);
    round(M.butter, x, .997, 1.98, .12, .065, .12, .012);
  }
  for (const y of [.48, .77]) box(M.ivory, 1.715, y, 1.98, 1.17, .085, .055);
  milkCan(-2.04, 2.00, .90);
  milkCan(.91, 1.62, .85);
  // Freestanding menu board on a braced timber A-frame.
  round(M.wood, -1.17, .81, 2.08, .49, .86, .065, .015);
  art('menu', -1.17, .81, 2.115, .42, .78);
  for (const x of [-1.37, -.97]) for (const [z, a] of [[1.97, -11], [2.24, 11]]) {
    const p = box(M.wood, x, .64, z, .035, .88, .035);
    transform(p, { rotX: a, about: [x, .64, z] });
  }
  box(M.brass, -1.17, 1.255, 2.08, .52, .025, .11);
  plant(-2.08, -2.18, .90);
  plant(.87, 2.14, .77);
  // Side lane bench has oak slats and short, firmly grounded iron legs.
  for (const z of [-.98, .05]) for (const x of [-2.52, -2.35]) box(M.teal, x, .38, z, .04, .36, .04);
  for (const x of [-2.55, -2.44, -2.33]) box(M.wood, x, .59, -.465, .09, .06, 1.20);
  for (const z of [-.98, .05]) box(M.teal, -2.33, .73, z, .035, .47, .035);
  for (const y of [.77, .94]) box(M.wood, -2.33, y, -.465, .04, .10, 1.20);
  // Roof vent, downpipes, rear condenser with fan grille, and a staff door.
  for (const x of [-2.45, .81]) {
    box(M.navy, x, 3.12, cz, .085, .10, 3.84);
    cyl(M.teal, x, 1.63, -1.89, .033, 2.86, { seg: 8 });
    for (const y of [.46, 1.72, 2.91]) box(M.steel, x, y, -1.87, .10, .035, .11);
    box(M.teal, x, .22, -2.00, .066, .066, .24);
  }
  cyl(M.steel, -.01, 3.85, -1.27, .11, .49, { seg: 10 });
  cyl(M.dark, -.01, 4.10, -1.27, .15, .045, { seg: 10 });
  cyl(M.ivory, -.01, 4.16, -1.27, .20, .075, { seg: 10 });
  round(M.ivory, -1.53, 1.12, -2.09, .86, .53, .34, .025);
  cyl(M.dark, -1.66, 1.12, -2.273, .185, .027, { axis: 'z', seg: 12 });
  cyl(M.steel, -1.66, 1.12, -2.293, .045, .018, { axis: 'z', seg: 8 });
  for (const y of [.98, 1.05, 1.12, 1.19, 1.26]) {
    box(M.steel, -1.66, y, -2.299, .34, .013, .012);
    box(M.steel, -1.26, y, -2.271, .19, .018, .012);
  }
  for (const x of [-1.82, -1.27]) {
    box(M.steel, x, .827, -2.07, .05, .06, .38);
    box(M.steel, x, .96, -1.93, .05, .27, .045);
  }
  box(M.cream, -1.01, 1.14, -1.96, .055, 1.04, .055);
  box(M.cream, -1.11, 1.34, -2.02, .24, .045, .055);
  box(M.teal, -.24, 1.17, -1.953, .73, 1.91, .055);
  for (const x of [-.65, .17]) box(M.ivory, x, 1.18, -1.959, .055, 1.98, .08);
  box(M.ivory, -.24, 2.17, -1.959, .88, .065, .08);
  box(M.brass, -.47, 1.19, -1.990, .13, .028, .03);
  art('room', -.24, 1.73, -1.983, .57, .37, '-z');
  for (const y of [.51, .61, .71]) box(M.ivory, -.24, y, -1.986, .50, .023, .01);
  box(M.cream, -.24, .235, -2.09, .93, .07, .36);
  // A rain hood and its brackets fit between the rear door and raised loft sill.
  box(M.roof, -.24, 2.29, -2.13, 1.16, .055, .43, { uv: 1.9 });
  box(M.ivory, -.24, 2.265, -2.345, 1.18, .065, .035);
  for (const x of [-.73, .25]) {
    box(M.teal, x, 2.15, -1.995, .035, .28, .035);
    const p = box(M.teal, x, 2.17, -2.12, .035, .035, .34);
    transform(p, { rotX: 30, about: [x, 2.17, -2.12] });
  }
  // Small screened attic vent: contrasting rim, dark opening and ivory louvers.
  cyl(M.navy, -.82, 3.49, -2.068, .18, .035, { axis: 'z', seg: 12 });
  disc(M.dark, -.82, 3.49, -2.088, .155, '-z', 12);
  for (const dy of [-.10, -.035, .035, .10]) {
    const width = 2 * Math.sqrt(.148 ** 2 - dy ** 2);
    box(M.ivory, -.82, 3.49 + dy, -2.099, width, .022, .018);
  }
  for (const [x, m] of [[1.28, M.teal], [1.85, M.sky]]) {
    round(m, x, .48, -2.03, .40, .56, .40, .025);
    box(M.navy, x, .79, -2.03, .45, .06, .44);
    art('recycle', x, .52, -2.236, .31, .20, '-z');
  }
  compactGeometry();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Dairy exceeds town point budget: ${points}`);
  return {
    materials: [
      { name: 'Cream trowelled plaster', texture: 0 }, { name: 'Warm brick dairy base', texture: 1 },
      { name: 'Muted terracotta roof tiles', texture: 2 }, { name: 'Opaque reflected sky glass', texture: 3 },
      { name: 'Korean dairy cheese workshop and milk silo name', texture: 4 }, { name: 'Cheese display, dairy room and local labels', texture: 5 },
      ...[
        ['Ivory painted joinery', P.ivory], ['Cream trims', P.cream], ['Butter canvas and lantern', P.butter],
        ['Golden cheese', C.cheese], ['Cheese rind', C.rind], ['Cheese dimples', C.hole],
        ['Teal painted fittings', P.teal], ['Pale blue silo rings', P.sky], ['Blue enamel', P.navy],
        ['Matte stainless steel', P.steel], ['Shadow and fan', C.dark], ['Oak furniture', WOODS.oak.base],
        ['Walnut joints and soil', WOODS.walnut.base], ['Clay pots and ridge', P.clay],
        ['Sage garden', P.sage], ['Herb leaves', C.leaf], ['Pale paving', C.paving], ['Brass fittings', P.brass],
      ].map(([name, color]) => ({ name, color: linear(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 128, seed: 9191 }),
      await brickTexture(C.brick, { rows: 7, mortar: P.cream, size: 128, seed: 8191 }),
      await roofTexture(C.roof, { rows: 8, size: 256, seed: 10191 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 11191 }),
      await makeSign(), await makeDetails(),
    ],
    bake: { rays: 48, far: 1.2, strength: .29 },
  };
}
