// Keep the original low chocolate-drip shop, roof chocolate bar and lollipop,
// right-hand cocoa vat and three-tier chocolate fountain. Front is +z.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map(v => v * k);
const linear = a => [...a.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const css = a => `rgb(${a.map(Math.round).join(',')})`;
const C = {
  cocoa: shade(WOODS.walnut.base, .67), milk: shade(WOODS.walnut.base, .88),
  leaf: shade(mix(P.sage, P.teal, .35), .82), soil: shade(WOODS.walnut.base, .50),
  rose: mix(P.blush, P.clay, .22), brick: mix(P.clay, P.blush, .30),
};
const M = {
  plaster: 0, brick: 1, glass: 2, paving: 3, sign: 4, art: 5,
  ivory: 6, cream: 7, cocoa: 8, milk: 9, brass: 10, blush: 11,
  mint: 12, teal: 13, navy: 14, steel: 15, dark: 16, clay: 17,
  leaf: 18, soil: 19, wood: 20, butter: 21, rose: 22, sage: 23,
};
const CELL = {
  sweets: [0, 0, 128, 116], workshop: [128, 0, 128, 116],
  menu: [0, 116, 88, 140], open: [88, 116, 88, 34], number: [176, 116, 80, 34],
  recycle: [88, 152, 80, 40], cocoa: [170, 152, 86, 40],
  class: [88, 194, 80, 62], hours: [170, 194, 86, 62],
};
const soft = { seg: 1, res: 10 };
const round = (m, x, y, z, w, h, d, r = .025) => roundedBox(m, x, y, z, w, h, d, r, soft);
function cyl(m, x, y, z, r, h, options = {}) {
  const p = cylinder(m, x, y, z, r, h, { seg: 10, res: 10, ...options });
  // A cap needs one centre point; the kit repeats it at every radial segment.
  const seen = new Map(), remap = [], positions = [], normals = [], uvs = [];
  for (let i = 0; i < p.positions.length / 3; i++) {
    const pos = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
    const key = [...pos, ...normal, ...uv].map(v => v.toFixed(6)).join(',');
    if (!seen.has(key)) {
      seen.set(key, positions.length / 3);
      positions.push(...pos); normals.push(...normal); uvs.push(...uv);
    }
    remap.push(seen.get(key));
  }
  p.positions = positions; p.normals = normals; p.uvs = uvs;
  p.indices = p.indices.map(i => remap[i]);
  p.indices = p.indices.filter((_, i, a) => {
    const start = i - i % 3;
    return a[start] !== a[start + 1] && a[start + 1] !== a[start + 2] && a[start] !== a[start + 2];
  });
  // The kit swaps y/z for this axis, so its triangle winding must follow.
  if (options.axis === 'z') for (let i = 0; i < p.indices.length; i += 3) {
    [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  }
  return p;
}

function label(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing), [u, v, a, b] = CELL[cell];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + .65 + n * (b - 1.3) : u + .65 + n * (a - 1.3)) / 256);
  return p;
}

// A small lathe gives pots and fountain dishes proper profiles without bevel grids.
function lathe(m, x, z, profile, seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const dy = b[1] - a[1], dr = b[0] - a[0], len = Math.hypot(dy, dr) || 1;
    for (let i = 0; i <= seg; i++) {
      const ang = i / seg * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang);
      positions.push(x + c * r, y, z + s * r);
      normals.push(c * dy / len, -dr / len, s * dy / len);
      uvs.push(i / seg, j / (profile.length - 1));
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  const bounds = [0, 1, 2].map(k => positions.filter((_, i) => i % 3 === k));
  const part = { material: m, positions, normals, uvs, indices, box: {
    min: bounds.map(a => Math.min(...a)), max: bounds.map(a => Math.max(...a)),
  } };
  allParts().push(part);
  return part;
}

function windowAt(x, y, z, w, h, facing = '+z', scene = null) {
  const first = allParts().length;
  box(M.cocoa, 0, 0, .015, w + .12, h + .12, .045);
  decal(M.glass, 0, 0, .041, w, h, '+z');
  if (scene) label(scene, 0, -.04, .043, w - .035, h - .10);
  for (const s of [-1, 1]) {
    box(M.ivory, s * (w / 2 + .018), 0, .063, .044, h + .10, .060);
    box(M.ivory, 0, s * (h / 2 + .018), .063, w + .08, .044, .060);
  }
  box(M.teal, 0, h * .28, .082, w, .033, .022);
  if (w > .90) box(M.teal, w * .23, 0, .081, .036, h, .024);
  box(M.cream, 0, -h / 2 - .075, .076, w + .21, .085, .19);
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function plant(x, z, scale = 1) {
  const b = .28;
  lathe(M.clay, x, z, [[0, b], [.115 * scale, b], [.17 * scale, b + .26 * scale], [.17 * scale, b + .30 * scale], [.13 * scale, b + .30 * scale]], 8);
  cyl(M.soil, x, b + .28 * scale, z, .135 * scale, .025, { seg: 8 });
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * .075 * scale, dz = (i % 2 ? -.055 : .025) * scale, y = b + (.50 + (i % 2) * .09) * scale;
    box(M.wood, x + dx, b + .36 * scale, z + dz, .022, .28 * scale, .022);
    lathe(i % 2 ? M.sage : M.leaf, x + dx, z + dz,
      [[0, y - .13 * scale], [.075 * scale, y - .08 * scale], [.095 * scale, y], [.065 * scale, y + .09 * scale], [0, y + .14 * scale]], 6);
  }
}

function roofCandy(top) {
  // The chocolate wrapper is still gold and pink, with a folded seam and ribs.
  round(M.brass, -1.31, 3.40, -.325, 1.12, .96, .49, .035);
  round(M.cocoa, -1.31, 4.73, -.325, 1.04, 1.90, .40, .035);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++) {
    round(M.milk, -1.55 + col * .48, 4.04 + row * .45, -.084, .42, .39, .105, .028);
    decal(M.cocoa, -1.55 + col * .48, 4.04 + row * .45, -.0305, .28, .25, '+z');
  }
  for (let i = 0; i < 7; i++) box(M.butter, -1.77 + i * .153, 3.41, -.072, .022, .82, .020);
  box(M.blush, -1.31, 3.87, -.325, 1.19, .14, .56);
  box(M.ivory, -1.31, 3.94, -.031, .73, .028, .015);
  // A fully supported double-sided candy disc sets the exact catalog height.
  const x = -.19, z = -.145, r = .683, y = top - r;
  lathe(M.milk, x, z, [[0, 2.92], [.27, 2.92], [.28, 3.08], [.18, 3.18], [0, 3.18]], 10);
  cyl(M.ivory, x, (3.15 + y) / 2, z, .048, y - 3.15, { seg: 8 });
  cyl(M.blush, x, y, z, r, .19, { axis: 'z', seg: 20, bevel: .025 });
  cyl(M.ivory, x, y, z, .555, .212, { axis: 'z', seg: 20 });
  cyl(M.mint, x, y, z, .420, .232, { axis: 'z', seg: 20 });
  cyl(M.ivory, x, y, z, .292, .250, { axis: 'z', seg: 16 });
  cyl(M.rose, x, y, z, .180, .268, { axis: 'z', seg: 16 });
}

function cocoaVat() {
  const x = 1.56, z = -.95;
  lathe(M.milk, x, z, [[0, .28], [.49, .28], [.57, .40], [.61, 1.68], [.63, 1.80], [0, 1.80]], 12);
  cyl(M.brass, x, .42, z, .575, .09, { seg: 12 });
  cyl(M.brass, x, 1.78, z, .665, .13, { seg: 12 });
  cyl(M.butter, x, 1.86, z, .635, .045, { seg: 12 });
  cyl(M.rose, x, 2.29, z, .15, .87, { seg: 10 });
  for (const y of [2.03, 2.33, 2.73]) cyl(M.ivory, x, y, z, .155, y === 2.73 ? .24 : .085, { seg: 10 });
  round(M.ivory, x, 1.20, z + .585, .56, .40, .035, .025);
  label('cocoa', x, 1.20, z + .605, .49, .32);
  box(M.steel, 1.02, .84, -.95, .10, .10, .10);
  box(M.steel, .79, .84, -.95, .42, .065, .065);
}

function fountain() {
  const x = 1.56, z = .85;
  cyl(M.brass, x, .38, z, .74, .20, { seg: 12 });
  cyl(M.ivory, x, .49, z, .70, .055, { seg: 12 });
  lathe(M.milk, x, z, [[0, .51], [.54, .51], [.65, .67], [.65, .74], [.57, .74], [.43, .59], [0, .59]], 12);
  cyl(M.cocoa, x, .675, z, .57, .025, { seg: 12 });
  cyl(M.cocoa, x, 1.27, z, .12, 1.19, { seg: 10 });
  for (const [y, r, h] of [[.78, .49, .36], [1.27, .34, .30], [1.70, .22, .23]]) {
    lathe(M.milk, x, z, [[0, y], [r * .42, y], [r * .70, y + h * .40], [r, y + h], [r * .89, y + h], [r * .53, y + h * .46], [0, y + h * .46]], 12);
    cyl(M.cocoa, x, y + h * .83, z, r * .88, .025, { seg: 12 });
  }
  lathe(M.cocoa, x, z, [[0, 1.89], [.15, 1.91], [.18, 2.02], [.115, 2.13], [.04, 2.22], [0, 2.24]], 10);
}

function signDrawing() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="112" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="112" rx="10" fill="${css(P.ivory)}"/>
    <rect x="5" y="5" width="502" height="102" rx="8" fill="none" stroke="${css(P.brass)}" stroke-width="4"/>
    <g transform="translate(26 22) rotate(-9 24 33)"><rect width="46" height="68" rx="4" fill="${css(C.cocoa)}"/>
    ${[0, 1, 2].map(j => [0, 1].map(i => `<rect x="${5 + i * 20}" y="${5 + j * 19}" width="16" height="15" rx="2" fill="${css(C.milk)}"/>`).join('')).join('')}
    <path d="M0 47H46V68H0Z" fill="${css(P.brass)}"/><path d="M0 47H46" stroke="${css(P.blush)}" stroke-width="5"/></g>
    <text x="294" y="48" font-size="44" text-anchor="middle" fill="${css(C.cocoa)}">수제 초콜릿 &amp;</text>
    <text x="294" y="95" font-size="43" text-anchor="middle" letter-spacing="5" fill="${css(C.cocoa)}">캔디 팩토리</text>
  </svg>`, 512, 112);
}

function detailDrawing() {
  const p = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const cocoa = css(C.cocoa), milk = css(C.milk), oak = css(WOODS.oak.base);
  const text = (x, y, s, t, c = cocoa) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" fill="${c}">${t}</text>`;
  const glass = `<path d="M3 65L64 3H78L3 80Z M83 114L125 72V86L99 114Z" fill="${p.white}" opacity=".22"/>`;
  const jars = [20, 49, 79, 108].map((x, i) => `<rect x="${x - 9}" y="29" width="18" height="25" rx="4" fill="${p.sky}"/>
    <rect x="${x - 10}" y="26" width="20" height="5" rx="2" fill="${p.brass}"/>
    ${[0, 1, 2, 3, 4, 5].map(j => `<circle cx="${x - 5 + (j % 3) * 5}" cy="${38 + Math.floor(j / 3) * 8}" r="3.5" fill="${[p.blush, p.mint, p.butter, p.lilac][(i + j) % 4]}"/>`).join('')}`).join('');
  const chocolates = [0, 1, 2, 3, 4, 5].map(i => `<rect x="${12 + i * 18}" y="76" width="14" height="12" rx="3" fill="${i % 2 ? milk : cocoa}"/><path d="M${15 + i * 18} 79h8" stroke="${p.cream}" stroke-width="1.4"/>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei">
    <rect width="256" height="256" fill="${p.cream}"/>
    <g><rect width="128" height="116" fill="${p.sky}"/><rect x="5" y="7" width="118" height="108" fill="${p.cream}"/>
    <path d="M10 56H119M10 93H119" stroke="${oak}" stroke-width="5"/>${jars}
    <path d="M8 69H120L123 91H5Z" fill="${p.brass}"/><path d="M10 71H118L119 88H9Z" fill="${p.ivory}"/>${chocolates}
    <rect x="8" y="97" width="112" height="19" fill="${p.blush}"/><path d="M36 97V116M66 97V116M96 97V116" stroke="${p.ivory}" stroke-width="2"/>
    <path d="M29 7V18M99 7V18" stroke="${cocoa}" stroke-width="2"/><path d="M18 22Q29 6 40 22ZM88 22Q99 6 110 22Z" fill="${p.brass}"/>${glass}</g>
    <g transform="translate(128)"><rect width="128" height="116" fill="${p.sky}"/><rect x="5" y="7" width="118" height="108" fill="${p.ivory}"/>
    <path d="M8 72H120V113H8Z" fill="${p.mint}"/><path d="M8 70H120V77H8Z" fill="${p.steel}"/>
    <path d="M10 27H118M25 7V27M99 7V27" stroke="${oak}" stroke-width="3"/>
    <rect x="16" y="31" width="34" height="29" rx="4" fill="${p.steel}"/><ellipse cx="33" cy="34" rx="17" ry="4" fill="${p.warmGrey}"/>
    <rect x="14" y="52" width="38" height="19" rx="3" fill="${p.cream}"/><circle cx="43" cy="60" r="3" fill="${p.teal}"/>
    <rect x="69" y="38" width="43" height="24" rx="2" fill="${cocoa}"/>
    ${[0, 1, 2].map(i => [0, 1, 2].map(j => `<rect x="${73 + i * 12}" y="${41 + j * 6}" width="8" height="3" rx="1" fill="${milk}"/>`).join('')).join('')}
    <path d="M78 65H108V71H78Z" fill="${p.brass}"/><path d="M15 90H114M38 79V113M83 79V113" stroke="${p.ivory}" stroke-width="2"/>
    <path d="M70 15L67 32M83 15V32M97 15L101 32" stroke="${p.brass}" stroke-width="3"/>${glass}</g>
    <g transform="translate(0 116)"><rect width="88" height="140" rx="4" fill="${cocoa}"/><rect x="4" y="4" width="80" height="132" rx="3" fill="none" stroke="${p.brass}" stroke-width="2"/>
    ${text(44, 24, 14, '오늘의 달콤함', p.butter)}<path d="M12 34H76" stroke="${p.ivory}"/>
    ${text(44, 56, 12, '수제 초콜릿', p.ivory)}${text(44, 74, 11, '봉봉  2,500', p.ivory)}
    ${text(44, 94, 12, '과일 캔디', p.mint)}${text(44, 111, 11, '한 봉  3,000', p.ivory)}${text(44, 130, 10, '체험 수업 환영', p.blush)}</g>
    <g transform="translate(88 116)"><rect width="88" height="34" rx="3" fill="${p.teal}"/>${text(44, 25, 21, '영업중', p.ivory)}</g>
    <g transform="translate(176 116)"><rect width="80" height="34" rx="3" fill="${cocoa}"/>${text(40, 25, 21, '12-3', p.ivory)}</g>
    <g transform="translate(88 152)"><rect width="80" height="40" fill="${p.ivory}"/>${text(40, 17, 13, '분리배출', p.teal)}<path d="M22 25H58M28 32H52" stroke="${p.teal}" stroke-width="3"/></g>
    <g transform="translate(170 152)"><rect width="86" height="40" fill="${p.ivory}"/>${text(43, 17, 14, '카카오', cocoa)}${text(43, 32, 11, '매일 정성껏', milk)}</g>
    <g transform="translate(88 194)"><rect width="80" height="62" fill="${p.blush}"/>${text(40, 18, 13, '달콤 공방')}${text(40, 38, 12, '초콜릿 체험')}${text(40, 55, 10, '함께 만들어요')}</g>
    <g transform="translate(170 194)"><rect width="86" height="62" fill="${p.ivory}"/>${text(43, 17, 12, '수제 초콜릿')}${text(43, 35, 11, '11:00 - 19:00')}${text(43, 53, 10, '화요일 쉬어요', css(P.teal))}</g>
  </svg>`, 256, 256);
}

export default async function make(row) {
  // The original two shallow paving slabs fix the exact footprint and floor.
  box(M.paving, 0, .09, 0, row.w, .18, row.d, { uv: 1.0 });
  box(M.cream, 0, .21, 0, row.w - .14, .06, row.d - .14);
  box(M.paving, 0, .26, 0, row.w - .26, .04, row.d - .26, { uv: 1.0 });
  const cx = -.87, cz = -.325;
  box(M.brick, cx, .53, cz, 2.90, .50, 2.95, { uv: 1.1 });
  box(M.cream, cx, .805, cz, 2.96, .06, 3.01);
  box(M.plaster, cx, 1.72, cz, 2.90, 1.78, 2.95, { uv: 1.8, res: .80 });
  box(M.brass, cx, 1.81, cz, 3.00, .065, 3.05);
  box(M.ivory, cx, 1.86, cz, 2.97, .025, 3.02);
  round(M.cocoa, cx, 2.79, cz, 3.10, .26, 3.15, .035);
  box(M.milk, cx, 2.93, cz, 2.96, .025, 3.01);
  // Short irregular chocolate drips remain a defining part of the eave.
  for (const [x, h] of [[-2.15, .21], [-1.84, .32], [-1.51, .18], [-1.19, .29], [-.85, .21], [-.51, .34], [-.18, .24], [.19, .31], [.49, .19]]) {
    box(M.cocoa, x, 2.70 - h / 2, 1.195, .18, h, .105);
  }
  for (const x of [-2.365, .625]) for (const [z, h] of [[-1.57, .24], [-1.14, .34], [-.69, .21], [-.22, .31], [.26, .20], [.73, .28]]) {
    box(M.cocoa, x, 2.69 - h / 2, z, .08, h, .21);
  }
  for (const x of [-2.24, .50]) box(M.ivory, x, 1.56, 1.163, .085, 1.56, .07);

  windowAt(-1.53, 1.35, 1.16, 1.13, 1.24, '+z', 'sweets');
  windowAt(-2.33, 1.68, .39, .93, .98, '-x', 'sweets');
  windowAt(-2.33, 1.68, -.86, .92, .98, '-x', 'workshop');
  windowAt(.59, 1.36, -.76, 1.33, 1.12, '+x', 'workshop');
  windowAt(-1.27, 2.17, -1.81, 1.46, .44, '-z');
  // Two sealed gift boxes sit on the sill beneath the covered display.
  for (const [x, mat] of [[-1.86, M.mint], [-1.57, M.blush]]) {
    box(mat, x, .782, 1.285, .20, .17, .12);
    box(M.ivory, x, .872, 1.285, .205, .018, .125);
    box(M.brass, x, .795, 1.350, .022, .17, .012);
  }

  // Large Korean shop name, legible above the familiar chocolate fascia.
  round(M.brass, cx, 2.52, 1.293, 2.82, .54, .105, .035);
  decal(M.sign, cx, 2.52, 1.348, 2.72, .47, '+z');
  for (const x of [-1.95, .20]) {
    box(M.brass, x, 2.82, 1.26, .045, .11, .22);
    box(M.butter, x, 2.79, 1.373, .17, .055, .10);
  }
  // A small striped display awning leaves the doorway's full two metres clear.
  for (let i = 0; i < 6; i++) {
    const x = -2.13 + (i + .5) * .205, mat = i % 2 ? M.ivory : M.blush;
    const p = box(mat, x, 2.12, 1.43, .205, .043, .59);
    transform(p, { rotX: 16, about: [x, 2.12, 1.43] });
    box(mat, x, 1.99, 1.708, .205, .14, .035);
  }
  box(M.ivory, -1.515, 2.22, 1.255, 1.30, .11, .12);

  // A narrow, grounded entrance porch connects the original shop to (0,+2.45).
  const ex = row.entrance.x, ez = row.entrance.z;
  for (const s of [-1, 1]) {
    box(M.cream, ex + s * .51, 1.29, 1.77, .075, 1.98, 1.24);
    box(M.brick, ex + s * .52, .45, 1.77, .085, .34, 1.24, { uv: .75 });
    decal(M.glass, ex + s * .550, 1.45, 1.77, .95, 1.26, s > 0 ? '+x' : '-x');
    box(M.ivory, ex + s * .56, 1.45, 1.77, .035, 1.35, .040);
  }
  box(M.cocoa, ex, 1.26, ez - .067, .96, 1.96, .055);
  decal(M.glass, ex, 1.40, ez - .037, .81, 1.54, '+z');
  for (const s of [-1, 1]) box(M.ivory, ex + s * .485, 1.29, ez - .052, .075, 2.01, .095);
  for (const y of [.32, 2.28]) box(M.ivory, ex, y, ez - .052, 1.04, .075, .095);
  box(M.milk, ex, .50, ez - .034, .84, .28, .03);
  box(M.brass, ex + .20, 1.18, ez - .013, .36, .035, .024);
  for (const x of [ex + .06, ex + .34]) box(M.brass, x, 1.18, ez - .027, .025, .04, .030);
  label('open', ex, 1.87, ez - .034, .53, .205);
  label('hours', ex, .79, ez - .033, .48, .30);
  box(M.cream, ex, .30, 2.275, 1.05, .04, .35);
  box(M.brass, ex, .326, 2.36, .91, .012, .16);
  round(M.ivory, ex, 2.35, 1.78, 1.20, .10, 1.34, .025);
  for (let i = 0; i < 6; i++) {
    const x = ex - .5 + i * .20, mat = i % 2 ? M.ivory : M.rose;
    box(mat, x, 2.409, 1.78, .20, .018, 1.32);
    box(mat, x, 2.322, 2.432, .20, .15, .025);
  }
  for (const x of [ex - .555, ex + .555]) {
    cyl(M.ivory, x, 1.30, 2.31, .037, 2.04, { seg: 8 });
    for (const y of [.46, .93, 1.40, 1.87]) cyl(M.rose, x, y, 2.31, .039, .16, { seg: 8 });
  }
  // Attached entrance light and enamel number plate.
  box(M.cocoa, .66, 1.95, 1.34, .08, .23, .08);
  box(M.brass, .602, 2.045, 1.34, .19, .035, .045);
  box(M.brass, .65, 2.045, 1.43, .045, .035, .20);
  round(M.butter, .65, 1.94, 1.51, .15, .17, .12, .025);
  box(M.cocoa, .65, 2.035, 1.51, .19, .045, .15);
  box(M.ivory, -.66, 2.15, 2.31, .34, .19, .05);
  label('number', -.66, 2.15, 2.337, .31, .14);

  roofCandy(row.h);
  cocoaVat();
  fountain();

  // A compact Korean alley: clipped rainpipes, condenser on brackets, tank and vents.
  box(M.teal, cx, 2.69, -1.95, 3.06, .08, .075);
  for (const x of [-2.24, .49]) {
    cyl(M.teal, x, 1.50, -1.91, .032, 2.40, { seg: 8 });
    for (const y of [.47, 1.43, 2.45]) box(M.steel, x, y, -1.875, .105, .04, .12);
    box(M.teal, x, .31, -1.99, .065, .065, .20);
  }
  round(M.ivory, -1.15, 1.36, -2.015, .82, .53, .34, .035);
  cyl(M.dark, -1.27, 1.36, -2.197, .19, .035, { axis: 'z', seg: 12 });
  cyl(M.steel, -1.27, 1.36, -2.221, .045, .018, { axis: 'z', seg: 8 });
  for (const y of [1.21, 1.28, 1.35, 1.42, 1.49]) {
    box(M.steel, -1.27, y, -2.225, .36, .014, .012);
    box(M.steel, -.89, y, -2.190, .17, .018, .014);
  }
  for (const x of [-1.43, -.86]) {
    box(M.steel, x, 1.065, -2.025, .05, .06, .37);
    box(M.steel, x, 1.18, -1.86, .05, .27, .045);
  }
  box(M.cream, -.61, 1.32, -1.85, .045, 1.12, .045);
  box(M.cream, -.70, 1.56, -1.98, .20, .045, .045);
  // Rear staff door with louvers, handle and shallow service step.
  box(M.teal, -.03, 1.20, -1.84, .65, 1.82, .07);
  for (const x of [-.382, .322]) box(M.ivory, x, 1.20, -1.85, .045, 1.92, .09);
  box(M.ivory, -.03, 2.145, -1.85, .75, .05, .09);
  for (const y of [.58, .69, .80]) box(M.ivory, -.03, y, -1.884, .43, .023, .012);
  box(M.brass, -.23, 1.22, -1.889, .12, .025, .028);
  box(M.paving, -.03, .31, -1.97, .80, .06, .30);
  label('class', -.01, 1.73, -1.882, .43, .33, '-z');
  cyl(M.steel, -1.91, 3.19, -1.27, .29, .50, { seg: 12 });
  cyl(M.ivory, -1.91, 3.47, -1.27, .32, .07, { seg: 12 });
  for (const y of [3.06, 3.31]) cyl(M.steel, -1.91, y, -1.27, .302, .035, { seg: 12 });
  cyl(M.steel, .06, 3.17, -1.24, .12, .48, { seg: 10 });
  cyl(M.dark, .06, 3.42, -1.24, .14, .035, { seg: 10 });
  cyl(M.ivory, .06, 3.48, -1.24, .20, .07, { seg: 10 });

  // Side bench, a supported A-board, herbs, and small sorted recycling bins.
  for (const z of [-.75, .18]) for (const x of [-2.56, -2.35]) box(M.teal, x, .47, z, .04, .38, .04);
  for (const x of [-2.56, -2.45, -2.34]) box(M.wood, x, .68, -.285, .09, .055, 1.13);
  for (const z of [-.75, .18]) box(M.teal, -2.35, .78, z, .04, .43, .04);
  for (const y of [.84, .99]) box(M.wood, -2.35, y, -.285, .045, .10, 1.13);
  round(M.wood, -1.33, .90, 1.95, .52, .91, .065, .018);
  label('menu', -1.33, .90, 1.984, .45, .82);
  for (const x of [-1.54, -1.12]) for (const [z, a] of [[1.82, -10], [2.08, 10]]) {
    const p = box(M.wood, x, .70, z, .035, .85, .035);
    transform(p, { rotX: a, about: [x, .70, z] });
  }
  box(M.brass, -1.33, 1.37, 1.95, .55, .025, .085);
  plant(-2.24, 1.94, .90);
  plant(2.17, -1.91, .85);
  for (const [x, mat] of [[-1.96, M.mint], [-1.49, M.blush]]) {
    round(mat, x, .56, -2.10, .36, .56, .36, .025);
    box(M.cocoa, x, .86, -2.10, .39, .055, .39);
    label('recycle', x, .60, -2.282, .28, .14, '-z');
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Chocolatier exceeds the town budget: ${points} points`);
  return {
    materials: [
      { name: 'Warm cream plaster', texture: 0 }, { name: 'Rose brick wainscot', texture: 1 },
      { name: 'Opaque reflected sky glass', texture: 2 }, { name: 'Jointed pale stone paving', texture: 3 },
      { name: 'Korean handmade chocolate and candy factory sign', texture: 4 }, { name: 'Sweet displays, workshop and neighbourhood labels', texture: 5 },
      ...[
        ['Ivory joinery', P.ivory], ['Cream trim', P.cream], ['Dark cocoa', C.cocoa], ['Milk chocolate', C.milk],
        ['Muted gold foil and fittings', P.brass], ['Candy pink', P.blush], ['Candy mint', P.mint], ['Teal painted metal', P.teal],
        ['Slate blue', P.navy], ['Brushed steel', P.steel], ['Charcoal fan', P.charcoal], ['Terracotta pots', P.clay],
        ['Herb foliage', C.leaf], ['Potting soil', C.soil], ['Oak furniture', WOODS.oak.base], ['Butter light', P.butter],
        ['Rose candy stripes', C.rose], ['Pale sage leaves', P.sage],
      ].map(([name, color]) => ({ name, color: linear(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 128, seed: 91231 }),
      await brickTexture(C.brick, { rows: 7, mortar: P.cream, size: 128, seed: 81231 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 111231 }),
      await concreteTexture(mix(P.sand, P.ivory, .55), { joint: .5, size: 128, seed: 121231 }),
      await signDrawing(), await detailDrawing(),
    ],
    bake: { rays: 48, far: 1.2, strength: .32 },
  };
}
