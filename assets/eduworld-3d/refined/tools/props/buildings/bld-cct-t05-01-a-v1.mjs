// Railway maintenance shed A: retain the original three open bays, left-hand
// personnel entrance and broad shallow gable, with a small working depot inside.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, paintTexture,
  glassTexture, concreteTexture, drawing,
} from '../../style.mjs';

const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, `rgb(${v.join(',')})`]));
const rgba = (p) => [...p.map((v) => v / 255), 1];

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const M = {
    wall: 0, brick: 1, roof: 2, trim: 3, teal: 4, dark: 5, steel: 6,
    floor: 7, glass: 8, art: 9, yellow: 10, clay: 11, leaf: 12,
    mint: 13, wood: 14, light: 15, peach: 16,
  };
  const paint = (name, color) => ({ name, texture: 2, color: rgba(color) });
  const materials = [
    { name: 'Warm cream mineral render', texture: 0 },
    { name: 'Low clay brick damp-proof course', texture: 1 },
    paint('Muted slate standing-seam roof', P.navy),
    paint('Ivory structural steel and window frames', P.ivory),
    paint('Soft teal doors and depot fittings', P.teal),
    { name: 'Charcoal rubber, recesses and inspection pit', color: rgba(P.charcoal) },
    paint('Brushed steel rails, sills and fittings', P.steel),
    { name: 'Concrete apron and workshop floor', texture: 4 },
    { name: 'Opaque reflected workshop glazing', texture: 3 },
    { name: 'Korean depot sign and workshop illustration atlas', texture: 5 },
    paint('Butter safety paint', P.butter),
    paint('Clay planters and extinguisher', P.clay),
    { name: 'Sage foliage', color: rgba(P.sage) },
    paint('Mint tool cabinets', P.mint),
    { name: 'Oak bench and worktops', color: rgba(WOODS.oak.base) },
    { name: 'Warm porcelain work lights', color: rgba(P.ivory) },
    paint('Peach tool board', P.peach),
  ];
  const b = (m, x, y, z, w, h, d, options) => box(M[m], x, y, z, w, h, d, options);
  const soft = (m, x, y, z, w, h, d, r = 0.025) =>
    roundedBox(M[m], x, y, z, w, h, d, r, { seg: 1, res: 10 });
  const tube = (m, x, y, z, radius, length, axis = 'y', seg = 8, caps = true) =>
    cylinder(M[m], x, y, z, radius, length, { axis, seg, res: 10, caps });
  const stamp = (x, y, z, w, h, facing, rect) => {
    const part = decal(M.art, x, y, z, w, h, facing);
    for (let i = 0; i < part.uvs.length; i += 2) {
      part.uvs[i] = (rect[0] + part.uvs[i] * rect[2]) / 512;
      part.uvs[i + 1] = (rect[1] + part.uvs[i + 1] * rect[3]) / 256;
    }
    return part;
  };
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${C.sky}"/><stop offset="1" stop-color="${C.cream}"/></linearGradient></defs>
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="2" y="2" width="508" height="100" rx="9" fill="${C.teal}" stroke="${C.ivory}" stroke-width="4"/>
    <circle cx="47" cy="48" r="30" fill="${C.ivory}"/>
    <g stroke="${C.navy}" fill="none" stroke-width="4" stroke-linecap="round">
      <rect x="31" y="27" width="32" height="34" rx="6"/><path d="M32 45h30M37 61l-8 11m28-11 8 11m-29-5h22"/>
    </g><rect x="37" y="32" width="20" height="10" rx="2" fill="${C.sky}"/>
    <g fill="${C.ivory}" font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="294" y="53" font-size="40">철도 차량정비고</text>
      <text x="294" y="82" font-size="16">우리 동네 철도 · A 정비동</text>
    </g>
    <rect x="0" y="108" width="96" height="52" rx="4" fill="${C.navy}"/>
    <g fill="${C.ivory}" font-family="WenQuanYi Zen Hei" text-anchor="middle"><text x="48" y="137" font-size="26">05-1</text><text x="48" y="152" font-size="11">차량정비고</text></g>
    ${[100, 184, 268].map((x, i) => `<rect x="${x}" y="108" width="80" height="52" rx="5" fill="${C.navy}"/><text x="${x + 40}" y="147" font-family="sans-serif" text-anchor="middle" font-size="40" font-weight="bold" fill="${C.ivory}">${String(i + 1).padStart(2, '0')}</text>`).join('')}
    <rect x="352" y="108" width="160" height="52" fill="${C.butter}"/>
    <g fill="${C.charcoal}" text-anchor="middle" font-family="WenQuanYi Zen Hei"><text x="432" y="131" font-size="18">작업 중 · 천천히</text><text x="432" y="150" font-size="12">안전모를 착용하세요</text></g>
    <rect x="0" y="168" width="256" height="88" fill="url(#sky)"/>
    <rect x="12" y="179" width="232" height="56" fill="${C.cream}"/>
    <path d="M12 213h232m-150-34v56m78-56v56" fill="none" stroke="${C.steel}" stroke-width="5"/>
    <g fill="${C.teal}"><rect x="26" y="192" width="36" height="20" rx="3"/><rect x="110" y="221" width="43" height="15"/><rect x="187" y="198" width="35" height="14"/></g>
    <g fill="${C.clay}"><rect x="68" y="199" width="14" height="13"/><rect x="180" y="222" width="49" height="15" rx="2"/></g>
    <g stroke="${C.navy}" stroke-width="4" fill="none"><path d="M120 188v20m-7-20 7 7 7-7m79 33v11m-81-7h13"/></g>
    <path d="M0 185 76 168h32L0 199m256 34-73 23h-23l96-38" fill="${C.white}" opacity=".42"/>
    <rect x="256" y="168" width="128" height="88" fill="${C.ivory}" stroke="${C.teal}" stroke-width="5"/>
    <g fill="${C.navy}" text-anchor="middle" font-family="WenQuanYi Zen Hei"><text x="320" y="199" font-size="22">정비 접수</text><text x="320" y="223" font-size="14">관계자 외</text><text x="320" y="243" font-size="14">출입 문의</text></g>
    <rect x="384" y="168" width="128" height="88" fill="${C.teal}"/>
    <g fill="${C.ivory}" text-anchor="middle" font-family="WenQuanYi Zen Hei"><text x="448" y="200" font-size="23">안전제일</text><text x="448" y="224" font-size="14">점검 · 정비</text><text x="448" y="245" font-size="14">철도 차량정비고</text></g>
  </svg>`, 512, 256);

  // A low concrete slab, cream structural shell and restrained brick splash course.
  b('floor', 0, 0.08, 0, 7.08, 0.16, 7.32, { uv: 2, res: 1.5 });
  b('wall', 0, 1.74, -3.48, 6.96, 3.16, 0.18, { uv: 2, res: 1.4 });
  for (const s of [-1, 1]) {
    b('wall', s * 3.39, 1.74, 0, 0.18, 3.16, 7.10, { uv: 2, res: 1.4 });
    b('brick', s * 3.488, 0.37, -0.03, 0.025, 0.42, 7.12, { uv: 1.6 });
    b('trim', s * 3.51, 0.61, -0.03, 0.06, 0.08, 7.12);
  }
  b('brick', 0, 0.37, -3.583, 6.96, 0.42, 0.025, { uv: 1.6 });
  b('trim', 0, 0.61, -3.60, 7.02, 0.08, 0.06);
  for (const x of [-3.45, -1.18, 1.18, 3.45]) {
    b('trim', x, 1.70, 3.54, 0.16, 3.08, 0.18);
    b('teal', x, 0.41, 3.555, 0.19, 0.50, 0.20);
  }
  for (const x of [-1.18, 1.18]) {
    decal(M.yellow, x, 0.41, 3.657, 0.145, 0.28, '+z');
    for (const y of [0.32, 0.41, 0.50]) {
      transform(decal(M.dark, x, y, 3.658, 0.13, 0.033, '+z'),
        { rotZ: -32, about: [x, y, 3.658] });
    }
  }
  b('wall', 0, 3.115, 3.54, 7.04, 0.41, 0.19, { uv: 2 });
  b('trim', 0, 3.29, 3.58, 7.18, 0.11, 0.23);

  // Shallow transverse ridge: solve the projected slab depth to keep the exact footprint.
  const rise = 0.80, slab = 0.09, eave = 3.33;
  let run = D / 2;
  for (let i = 0; i < 8; i++) run = D / 2 - slab * 0.5 * rise / Math.hypot(run, rise);
  const roofAngle = Math.atan2(rise, run) * 180 / Math.PI;
  prism(M.roof, M.wall, 0, eave, 0, W - 0.002, 2 * run, rise, { ridge: 'x', slab, uv: 1.9, res: 2 });
  for (const s of [-1, 1]) {
    b('roof', 0, 3.285, s * 3.775, 7.27, 0.11, 0.13);
    for (let x = -3.30; x <= 3.31; x += 0.55) {
      transform(b('roof', x, 0, 0, 0.023, 0.016, Math.hypot(run, rise)),
        { rotX: s * roofAngle, move: [0, eave + rise / 2 + 0.052, s * run / 2] });
    }
  }
  tube('roof', 0, H - 0.045, 0, 0.045, W, 'x');
  // A properly seated low roof ventilator, below the ridge height.
  b('steel', 1.85, 3.78, -1.9, 0.65, 0.24, 0.47);
  b('roof', 1.85, 3.935, -1.9, 0.82, 0.085, 0.61);
  for (const z of [-2.145, -1.655]) for (const y of [3.73, 3.80, 3.87])
    b('dark', 1.85, y, z, 0.50, 0.022, 0.018);

  // Recessed workshop windows, opaque sky glass and lower panes showing stocked shelves.
  function windowAt(x, z, facing, width = 1.55) {
    const side = facing === '+x' || facing === '-x';
    const outward = facing === '+x' || facing === '+z' ? 1 : -1;
    const part = (mat, a, y, out, w, h, depth) => side
      ? b(mat, x + outward * out, y, z - outward * a, depth, h, w)
      : b(mat, x + outward * a, y, z + outward * out, w, h, depth);
    const face = (out) => side ? [x + outward * out, 2.08, z] : [x, 2.08, z + outward * out];
    part('dark', 0, 2.08, 0.012, width + 0.12, 1.04, 0.045);
    decal(M.glass, ...face(0.039), width, 0.91, facing);
    const q = face(0.041);
    stamp(q[0], 1.88, q[2], width - 0.09, 0.43, facing, [0, 168, 256, 88]);
    for (const a of [-width / 2, 0, width / 2]) part('trim', a, 2.08, 0.064, 0.055, 1.0, 0.07);
    for (const y of [1.61, 2.12, 2.55]) part('trim', 0, y, 0.064, width + 0.07, 0.06, 0.07);
    part('steel', 0, 1.57, 0.080, width + 0.20, 0.075, 0.18);
  }
  for (const s of [-1, 1]) {
    for (const z of [-2.18, 0.03, 2.15]) windowAt(s * 3.48, z, s === 1 ? '+x' : '-x');
    for (const z of [-3.35, -1.08, 1.10, 3.34])
      b('trim', s * 3.50, 1.83, z, 0.065, 2.40, 0.09);
  }
  for (const x of [-2.16, 0, 2.16]) windowAt(x, -3.57, '-z', 1.46);
  stamp(0, 2.955, -3.596, 1.1, 0.45, '-z', [384, 168, 128, 88]);
  b('trim', 3.495, 1.10, 1.90, 0.030, 0.38, 1.02);
  stamp(3.512, 1.10, 1.90, 0.94, 0.30, '+x', [352, 108, 160, 52]);

  // The original far-left personnel door stays exactly at the catalog entrance.
  const doorX = row.entrance.x, doorZ = row.entrance.z;
  b('wall', -2.98, 1.48, 3.69, 1.08, 2.64, 0.18, { uv: 1.5 });
  b('trim', doorX, 1.22, doorZ - 0.043, 0.94, 2.18, 0.07);
  soft('teal', doorX, 1.20, doorZ - 0.032, 0.80, 2.08, 0.064, 0.022);
  decal(M.glass, doorX, 1.58, doorZ + 0.001, 0.61, 0.91, '+z');
  for (const dx of [-0.322, 0.322]) b('trim', doorX + dx, 1.58, doorZ + 0.003, 0.027, 0.96, 0.022);
  for (const y of [1.11, 1.58, 2.05]) b('trim', doorX, y, doorZ + 0.003, 0.65, 0.027, 0.022);
  b('steel', doorX + 0.27, 1.02, doorZ + 0.022, 0.035, 0.24, 0.025);
  b('trim', doorX, 0.23, doorZ + 0.006, 0.72, 0.035, 0.016);
  b('floor', doorX, 0.04, 3.67, 1.06, 0.08, 0.38);
  b('floor', doorX, 0.12, 3.64, 0.94, 0.08, 0.36);
  soft('teal', doorX, 2.44, 3.62, 1.16, 0.085, 0.44);
  for (const dx of [-0.43, 0.43]) {
    const bracket = b('steel', doorX + dx, 2.30, 3.59, 0.035, 0.25, 0.035);
    transform(bracket, { rotX: -35, about: [doorX + dx, 2.30, 3.59] });
  }
  b('dark', doorX, 2.72, 3.79, 0.26, 0.17, 0.08);
  b('light', doorX, 2.71, 3.837, 0.19, 0.105, 0.022);
  stamp(-2.61, 2.70, 3.782, 0.26, 0.15, '+z', [0, 108, 96, 52]);
  stamp(doorX, 0.66, doorZ + 0.002, 0.50, 0.35, '+z', [256, 168, 128, 88]);

  // Clearly numbered open roller-shutter bays, supported signboard and bay lights.
  for (const [i, x] of [-2.315, 0, 2.315].entries()) {
    b('teal', x, 2.955, 3.655, 2.12, 0.21, 0.16);
    for (const y of [2.89, 2.96, 3.03]) b('steel', x, y, 3.744, 2.03, 0.023, 0.018);
    stamp(x, 2.955, 3.758, 0.29, 0.19, '+z', [100 + i * 84, 108, 80, 52]);
    b('dark', x, 2.77, 3.44, 0.48, 0.08, 0.15);
    b('light', x, 2.728, 3.46, 0.38, 0.025, 0.10);
  }
  for (const x of [-1.28, 1.28]) b('steel', x, 3.34, 3.69, 0.055, 0.52, 0.055);
  soft('trim', 0, 3.51, 3.744, 3.91, 0.70, 0.095, 0.035);
  stamp(0, 3.51, 3.795, 3.79, 0.61, '+z', [0, 0, 512, 104]);
  stamp(0, 3.51, 3.694, 3.79, 0.61, '-z', [0, 0, 512, 104]);

  // Three recognizable pairs of rails, sleepers and an inset inspection-pit surface.
  for (const [i, cx] of [-2.10, 0, 2.315].entries()) {
    const len = i === 0 ? 6.35 : 6.86, zc = i === 0 ? -0.225 : -0.02;
    for (let z = -3.04; z <= 3.1; z += 0.90) b('wood', cx, 0.178, z, 1.15, 0.032, 0.14);
    for (const dx of [-0.45, 0.45]) {
      b('dark', cx + dx, 0.200, zc, 0.073, 0.038, len);
      b('steel', cx + dx, 0.224, zc, 0.043, 0.028, len);
    }
    for (const dx of [-0.74, 0.74]) b('yellow', cx + dx, 0.164, 1.32, 0.04, 0.006, 3.75);
  }
  b('dark', 0, 0.164, -0.70, 0.66, 0.006, 4.15);
  for (const x of [-0.35, 0.35]) b('steel', x, 0.171, -0.70, 0.025, 0.012, 4.15);
  // A detached rail bogie on the middle track, with wheel rims, axles and springs.
  for (const z of [1.34, 2.56]) {
    tube('steel', 0, 0.475, z, 0.055, 1.22, 'x', 8, false);
    for (const x of [-0.47, 0.47]) {
      tube('dark', x, 0.475, z, 0.25, 0.16, 'x', 10);
      tube('steel', x + Math.sign(x) * 0.086, 0.475, z, 0.15, 0.025, 'x');
      b('yellow', x, 0.70, z, 0.16, 0.13, 0.25);
    }
  }
  b('teal', 0, 0.77, 1.95, 1.19, 0.16, 1.71);
  b('steel', 0, 0.90, 1.95, 0.65, 0.10, 0.64);
  tube('dark', 0, 0.968, 1.95, 0.20, 0.045);

  // Interior storage and workbench: larger tools remain visible from the street.
  for (const x of [-2.94, -1.63]) for (const z of [-2.83, -2.33]) b('teal', x, 1.05, z, 0.05, 1.78, 0.05);
  for (const y of [0.42, 0.99, 1.56]) {
    b('wood', -2.285, y, -2.58, 1.43, 0.06, 0.63);
    for (const [i, x] of [-2.72, -2.27, -1.83].entries())
      b(i === 0 ? 'mint' : i === 1 ? 'yellow' : 'peach', x, y + 0.18, -2.59, 0.33, 0.30, 0.41);
  }
  b('wood', 2.32, 1.00, -2.78, 1.70, 0.085, 0.65);
  for (const x of [1.60, 3.04]) for (const z of [-3.03, -2.53]) b('teal', x, 0.56, z, 0.07, 0.79, 0.07);
  b('peach', 2.32, 1.72, -3.355, 1.78, 0.89, 0.055);
  for (let i = 0; i < 5; i++) {
    const x = 1.68 + i * 0.30;
    b('steel', x, 1.74, -3.31, 0.035, 0.35 - (i % 2) * 0.09, 0.035);
    b('steel', x, 1.91, -3.31, 0.12, 0.055, 0.035);
  }
  b('mint', 1.99, 1.16, -2.77, 0.48, 0.23, 0.32);
  b('steel', 1.99, 1.29, -2.77, 0.19, 0.035, 0.06);
  b('dark', 2.80, 1.13, -2.77, 0.29, 0.18, 0.30);
  b('steel', 2.80, 1.24, -2.77, 0.43, 0.07, 0.18);
  b('mint', -1.84, 0.61, 2.35, 0.52, 0.77, 0.45);
  b('dark', -1.84, 0.60, 2.582, 0.46, 0.67, 0.014);
  for (const y of [0.34, 0.57, 0.80]) {
    b('teal', -1.84, y + 0.035, 2.596, 0.43, 0.18, 0.02);
    b('steel', -1.84, y + 0.055, 2.615, 0.24, 0.03, 0.018);
  }
  for (const x of [-2.02, -1.66]) for (const z of [2.18, 2.52])
    b('dark', x, 0.1925, z, 0.075, 0.065, 0.075);
  // Extinguisher and waste sorting at the edge of the work bays.
  tube('clay', 1.20, 0.64, 3.38, 0.085, 0.40);
  b('dark', 1.20, 0.87, 3.38, 0.12, 0.07, 0.05);
  b('trim', 1.20, 0.64, 3.469, 0.09, 0.10, 0.012);
  for (const [i, z] of [0.15, -0.37].entries()) {
    b(i ? 'teal' : 'mint', 3.11, 0.45, z, 0.36, 0.57, 0.36);
    b('dark', 3.11, 0.75, z, 0.39, 0.05, 0.39);
    b('trim', 3.11, 0.53, z + 0.184, 0.15, 0.14, 0.012);
  }

  // Downpipes, brackets and a compact wall-mounted AC condenser.
  for (const s of [-1, 1]) for (const z of [-3.44, 3.44]) {
    tube('steel', s * 3.56, 1.70, z, 0.042, 3.00, 'y', 8, false);
    for (const y of [0.55, 1.78, 2.96]) b('teal', s * 3.56, y, z, 0.115, 0.045, 0.12);
    b('steel', s * 3.56, 3.21, z + Math.sign(z) * 0.16, 0.085, 0.09, 0.37);
    b('steel', s * 3.585, 0.21, z, 0.13, 0.085, 0.085);
  }
  b('trim', 3.525, 1.10, -2.19, 0.22, 0.54, 0.80);
  tube('dark', 3.645, 1.10, -2.33, 0.195, 0.019, 'x', 10);
  tube('steel', 3.659, 1.10, -2.33, 0.067, 0.016, 'x');
  for (const y of [0.97, 1.05, 1.13, 1.21]) b('steel', 3.662, y, -1.99, 0.012, 0.025, 0.18);
  for (const z of [-2.45, -1.93]) b('teal', 3.54, 0.79, z, 0.24, 0.055, 0.055);
  tube('steel', 3.52, 0.50, -1.78, 0.018, 0.64);

  // A small rear rest spot uses only the existing roof overhang footprint.
  b('floor', -1.75, 0.04, -3.70, 1.85, 0.08, 0.30);
  for (const x of [-2.34, -1.16]) {
    for (const z of [-3.77, -3.61]) b('teal', x, 0.29, z, 0.055, 0.42, 0.055);
    b('teal', x, 0.69, -3.59, 0.055, 0.81, 0.055);
  }
  for (const z of [-3.77, -3.68, -3.59]) b('wood', -1.75, 0.52, z, 1.55, 0.065, 0.075);
  for (const y of [0.77, 0.96]) b('wood', -1.75, y, -3.60, 1.55, 0.13, 0.055);
  function plant(x, z, ground = 0.16) {
    tube('clay', x, ground + 0.14, z, 0.16, 0.28);
    tube('dark', x, ground + 0.28, z, 0.137, 0.012);
    tube('leaf', x, ground + 0.49, z, 0.022, 0.42, 'y', 6, false);
    for (let i = 0; i < 5; i++) {
      const angle = i * 72;
      const leaf = b(i % 2 ? 'mint' : 'leaf', x + 0.08, ground + 0.42 + (i % 3) * 0.07, z, 0.23, 0.055, 0.095);
      transform(leaf, { rotZ: 28, rotY: angle, about: [x, ground + 0.43, z] });
    }
  }
  plant(3.12, 3.46);
  plant(-0.50, -3.66, 0);

  return {
    materials,
    textures: [
      await plasterTexture(P.cream, { size: 256 }),
      await brickTexture(P.clay, { size: 256, rows: 10, mortar: P.sand }),
      await paintTexture(P.white, { size: 128, chips: 0.995, under: P.steel }),
      await glassTexture({ tint: P.sky, curtain: P.steel, size: 128 }),
      await concreteTexture(P.warmGrey, { size: 128, joint: 0.5 }),
      atlas,
    ],
    bake: { rays: 48, far: 1.2, strength: 0.46 },
  };
}
