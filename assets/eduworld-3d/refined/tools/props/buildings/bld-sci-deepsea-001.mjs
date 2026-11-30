// A neighbourhood deep-sea institute: preserve the two-storey porthole block,
// coral belt, flat navy roof, yellow roof submarine, side tank and diving bell.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, plasterTexture, concreteTexture, paintTexture, glassTexture, drawing } from '../../style.mjs';

// glTF factors are linear; texture pixels and the shared palette are sRGB.
const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const rgb = key => PALETTE[key].map(linear).concat(1);
const hex = key => '#' + PALETTE[key].map(v => v.toString(16).padStart(2, '0')).join('');
const M = { wall: 0, concrete: 1, navy: 2, coral: 3, cream: 4, teal: 5, brass: 6, yellow: 7, steel: 8, dark: 9, glass: 10, sign: 11, atlas: 12, green: 13, pot: 14, wood: 15, light: 16, mint: 17 };
const AT = { lab: [0, 0, 128, 128], door: [128, 0, 128, 128], number: [0, 128, 128, 64], poster: [128, 128, 128, 128], controls: [0, 192, 64, 64], bell: [64, 192, 64, 64] };

function atlasDecal(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((a, i) => ((i % 2 ? v : u) + a * (i % 2 ? rh : rw)) / 256);
  return p;
}

function roundFront(material, x, y, z, radius, length, rect) {
  const p = cylinder(material, x, y, z, radius, length, { axis: 'z', seg: 12, res: 10 });
  // Planar mapping makes the opaque laboratory scene read through a round pane.
  for (let i = 0; i < p.positions.length / 3; i++) {
    const u = (p.positions[i * 3] - x) / (radius * 2) + 0.5;
    const v = 0.5 - (p.positions[i * 3 + 1] - y) / (radius * 2);
    p.uvs[i * 2] = rect ? (rect[0] + u * rect[2]) / 256 : u;
    p.uvs[i * 2 + 1] = rect ? (rect[1] + v * rect[3]) / 256 : v;
  }
  return p;
}

function porthole(x, y, z, radius = 0.28, facing = '+z', lab = true) {
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  const parts = [
    cylinder(M.cream, 0, 0, 0, radius + 0.045, 0.07, { axis: 'z', seg: 12, res: 10 }),
    cylinder(M.brass, 0, 0, 0.035, radius, 0.055, { axis: 'z', seg: 12, res: 10 }),
    roundFront(lab ? M.atlas : M.glass, 0, 0, 0.066, radius - 0.054, 0.012, lab ? AT.lab : null),
    box(M.cream, 0, -radius - 0.02, 0.035, radius * 2 + 0.12, 0.055, 0.19),
  ];
  for (const p of parts) transform(p, { rotY, move: [x, y, z] });
}

function plant(x, z, scale = 1) {
  const y = 0.14;
  cylinder(M.pot, x, y + 0.14 * scale, z, 0.17 * scale, 0.28 * scale, { seg: 8, res: 10 });
  cylinder(M.cream, x, y + 0.27 * scale, z, 0.185 * scale, 0.055 * scale, { seg: 8, res: 10 });
  cylinder(M.dark, x, y + 0.30 * scale, z, 0.143 * scale, 0.015, { seg: 8, res: 10 });
  box(M.green, x, y + 0.47 * scale, z, 0.035, 0.37 * scale, 0.035);
  for (const [dx, dz, a] of [[-0.09, 0, -32], [0.09, 0.025, 35], [0, -0.07, 12]]) {
    transform(box(M.green, x + dx * scale, y + (0.46 + Math.abs(dx)) * scale, z + dz * scale, 0.13 * scale, 0.26 * scale, 0.07 * scale), { rotZ: a, about: [x + dx * scale, y + 0.5 * scale, z] });
  }
}

function pipe(x, z, top) {
  cylinder(M.steel, x, (top + 0.31) / 2, z, 0.038, top - 0.31, { seg: 8, res: 10 });
  for (const y of [0.55, 1.95, 3.20]) box(M.navy, x, y, z, 0.12, 0.055, 0.11);
  cylinder(M.steel, x, 0.31, z + 0.075, 0.043, 0.22, { axis: 'z', seg: 8, res: 10 });
}

async function signTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="96">
    <rect width="512" height="96" rx="9" fill="${hex('navy')}"/>
    <rect x="5" y="5" width="502" height="86" rx="7" fill="none" stroke="${hex('brass')}" stroke-width="3"/>
    <circle cx="40" cy="45" r="23" fill="${hex('butter')}"/>
    <path d="M19 46q10-9 20 0t22 0M24 56q8-7 16 0t16 0" fill="none" stroke="${hex('teal')}" stroke-width="5"/>
    <text x="280" y="47" font-family="WenQuanYi Zen Hei" font-size="38" font-weight="bold" text-anchor="middle" fill="${hex('ivory')}">해양심해 탐사 연구소</text>
    <text x="280" y="74" font-family="sans-serif" font-size="13" letter-spacing="3" text-anchor="middle" fill="${hex('mint')}">DEEP SEA · OCEAN LAB</text>
  </svg>`, 512, 96);
}

async function detailsTexture() {
  const c = Object.fromEntries(Object.keys(PALETTE).map(k => [k, hex(k)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><linearGradient id="room" x2="0" y2="1"><stop stop-color="${c.sky}"/><stop offset="1" stop-color="${c.teal}"/></linearGradient></defs>
    <rect width="256" height="256" fill="${c.ivory}"/>
    <rect width="128" height="128" fill="url(#room)"/>
    <path d="M13 0h8v82H13zM107 0h9v82h-9z" fill="${c.ivory}"/>
    <path d="M14 91h101v10H14zM22 101h7v27h-7zM100 101h7v27h-7z" fill="${c.cream}"/>
    <rect x="35" y="46" width="50" height="35" rx="3" fill="${c.navy}"/>
    <rect x="40" y="51" width="40" height="24" fill="${c.mint}"/>
    <path d="m40 66 8-3 4 8 7-16 5 13 8-6 8 3" fill="none" stroke="${c.navy}" stroke-width="2"/>
    <path d="M57 82h6v7H51v3h27v-3H65v-7" fill="${c.navy}"/>
    <path d="M91 58h10v8l7 20q0 4-5 4H88q-5 0-4-4l7-20z" fill="${c.ivory}"/>
    <path d="M90 76h13l3 10H87z" fill="${c.butter}"/>
    <rect x="20" y="68" width="6" height="22" fill="${c.peach}"/>
    <rect x="27" y="64" width="5" height="26" fill="${c.cream}"/>
    <path d="M18 12 57 1h12L18 24zM81 12l29-12h8L81 24z" fill="${c.white}" opacity=".35"/>
    <rect x="128" width="128" height="128" fill="${c.sky}"/>
    <path d="m136 0 40 0-40 51zM205 0h17l-17 30z" fill="${c.white}" opacity=".38"/>
    <rect x="142" y="41" width="100" height="49" rx="3" fill="${c.ivory}"/>
    <text x="192" y="61" font-family="WenQuanYi Zen Hei" font-size="14" text-anchor="middle" fill="${c.navy}">연구실 입구</text>
    <text x="192" y="81" font-family="WenQuanYi Zen Hei" font-size="13" text-anchor="middle" fill="${c.teal}">어서 오세요</text>
    <path d="M135 113q12-8 24 0t24 0t24 0t24 0t24 0" fill="none" stroke="${c.teal}" stroke-width="4"/>
    <rect y="128" width="128" height="64" rx="6" fill="${c.navy}"/>
    <text x="64" y="151" font-family="WenQuanYi Zen Hei" font-size="11" text-anchor="middle" fill="${c.ivory}">바다로</text>
    <text x="64" y="178" font-family="sans-serif" font-size="26" font-weight="bold" text-anchor="middle" fill="${c.ivory}">24-8</text>
    <rect x="128" y="128" width="128" height="128" fill="${c.cream}"/>
    <text x="192" y="149" font-family="WenQuanYi Zen Hei" font-size="13" font-weight="bold" text-anchor="middle" fill="${c.navy}">심해 탐사 교실</text>
    <path d="M136 163q12-8 24 0t24 0t24 0t24 0t24 0v53H136z" fill="${c.sky}"/>
    <rect x="161" y="177" width="62" height="24" rx="12" fill="${c.butter}"/>
    <rect x="182" y="167" width="15" height="13" fill="${c.butter}"/>
    <circle cx="178" cy="189" r="6" fill="${c.teal}"/><circle cx="201" cy="189" r="6" fill="${c.teal}"/>
    <text x="192" y="233" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle" fill="${c.navy}">바닷속을 만나요</text>
    <text x="192" y="249" font-family="sans-serif" font-size="10" text-anchor="middle" fill="${c.teal}">10:00 – 17:00</text>
    <rect y="192" width="64" height="64" fill="${c.navy}"/>
    <path d="m5 218 11-3 7 7 7-16 8 20 8-9 13 3" fill="none" stroke="${c.mint}" stroke-width="2"/>
    <circle cx="13" cy="242" r="4" fill="${c.butter}"/><circle cx="28" cy="242" r="4" fill="${c.peach}"/>
    <text x="46" y="245" font-size="9" font-family="sans-serif" fill="${c.ivory}">03</text>
    <rect x="64" y="192" width="64" height="64" fill="${c.navy}"/>
    <text x="96" y="214" font-family="sans-serif" font-size="12" text-anchor="middle" fill="${c.ivory}">DIVE</text>
    <text x="96" y="242" font-family="sans-serif" font-size="22" text-anchor="middle" fill="${c.butter}">01</text>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const soft = { seg: 1, res: 10 };
  const textures = [
    await plasterTexture(PALETTE.ivory, { size: 128 }),
    await concreteTexture(PALETTE.steel, { size: 128, joint: 0.5 }),
    await paintTexture(PALETTE.white, { size: 128, chips: 0.998 }),
    await glassTexture({ tint: PALETTE.sky, size: 128 }),
    await signTexture(),
    await detailsTexture(),
  ];
  const materials = [
    { name: 'Ivory lime render', texture: 0 },
    { name: 'Jointed concrete paving', texture: 1 },
    ...[['navy', 'navy'], ['Coral belt', 'clay'], ['Porcelain trim', 'cream'], ['Sea-green enamel', 'teal'], ['Porthole brass', 'brass'], ['Submarine yellow', 'butter'], ['Galvanised services', 'steel'], ['Vent recess', 'charcoal']].map(([name, key]) => ({ name, color: rgb(key), texture: 2 })),
    { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Korean institute sign', texture: 4 },
    { name: 'Opaque lab interiors and small signs', texture: 5 },
    { name: 'Sage leaves', color: rgb('sage'), texture: 2 },
    { name: 'Terracotta planters', color: rgb('clay'), texture: 2 },
    { name: 'Oak bench slats', color: WOODS.oak.base.map(linear).concat(1), texture: 2 },
    { name: 'Warm porch lamp', color: rgb('butter') },
    { name: 'Mint service fittings', color: rgb('mint'), texture: 2 },
  ];

  // The base alone establishes the exact collision footprint and floor level.
  box(M.concrete, 0, 0.06, 0, row.w, 0.12, row.d);
  box(M.cream, 0, 0.135, 0, row.w - 0.12, 0.03, row.d - 0.12);
  const cx = -0.43, cz = 0.10, w = 3.70, d = 4.10, front = 2.15, back = -1.95;
  box(M.navy, cx, 0.255, cz, w + 0.03, 0.21, d + 0.03);
  box(M.wall, cx, 1.995, cz, w, 3.27, d, { uv: 1.5, res: 0.85 });
  box(M.coral, cx, 2.38, cz, w + 0.085, 0.115, d + 0.085);
  box(M.cream, cx, 2.46, cz, w + 0.06, 0.045, d + 0.06);
  roundedBox(M.navy, cx, 3.675, cz, w + 0.25, 0.19, d + 0.25, 0.045, soft);
  box(M.navy, cx, 3.79, cz, w + 0.10, 0.04, d + 0.10);

  // Corners and low-level tile joints make the small block feel constructed.
  for (const x of [cx - w / 2 + 0.055, cx + w / 2 - 0.055]) {
    box(M.cream, x, 1.35, front + 0.018, 0.11, 1.91, 0.045);
    box(M.cream, x, 3.02, front + 0.018, 0.11, 0.95, 0.045);
  }
  for (const y of [0.55, 0.75]) box(M.cream, cx, y, front + 0.008, w - 0.13, 0.015, 0.018);

  for (const x of [-1.65, -0.43, 0.79]) porthole(x, 3.28, front, 0.235);
  porthole(-1.53, 1.55, front, 0.335);
  porthole(0.98, 1.55, front, 0.285);
  for (const z of [-1.05, 0.55]) porthole(cx - w / 2, 2.98, z, 0.30, '-x');
  for (const x of [-1.40, 0.42]) porthole(x, 2.98, back, 0.30, '-z');

  // A shallow vestibule puts the actual door at the catalog entrance, z=2.45.
  roundedBox(M.cream, 0, 1.31, 2.275, 1.25, 2.12, 0.31, 0.025, soft);
  box(M.navy, 0, 1.30, 2.412, 1.10, 1.99, 0.052);
  for (const x of [-0.445, 0.445]) box(M.teal, x, 1.30, 2.44, 0.07, 1.89, 0.02);
  box(M.teal, 0, 2.21, 2.44, 0.96, 0.07, 0.02);
  box(M.teal, 0, 0.50, 2.441, 0.89, 0.29, 0.012);
  atlasDecal(AT.door, 0, 1.43, row.entrance.z - 0.008, 0.82, 1.48);
  box(M.cream, 0, 0.66, 2.445, 0.87, 0.06, 0.006);
  for (const x of [-0.29, 0.29]) box(M.steel, x, 1.12, 2.446, 0.04, 0.10, 0.008);
  box(M.steel, 0, 1.12, 2.448, 0.62, 0.044, 0.004);
  box(M.concrete, 0, 0.185, 2.27, 1.42, 0.09, 0.36);
  box(M.concrete, 0, 0.275, 2.24, 1.21, 0.09, 0.32);
  roundedBox(M.yellow, 0, 2.385, 2.27, 1.55, 0.115, 0.35, 0.035, soft);
  for (const x of [-0.52, 0.52]) transform(box(M.navy, x, 2.27, 2.245, 0.035, 0.19, 0.22), { rotX: 25, about: [x, 2.27, 2.245] });
  box(M.navy, -0.77, 2.05, 2.195, 0.16, 0.21, 0.09);
  box(M.light, -0.77, 2.05, 2.25, 0.115, 0.13, 0.055);
  box(M.navy, -0.77, 2.175, 2.23, 0.24, 0.045, 0.16);
  atlasDecal(AT.number, 0.92, 2.12, 2.18, 0.36, 0.18);

  // Large Korean sign, intentionally separate from the tiny texture atlas.
  roundedBox(M.brass, cx, 2.70, 2.195, 3.36, 0.48, 0.12, 0.025, soft);
  decal(M.sign, cx, 2.70, 2.258, 3.27, 0.42, '+z');
  for (const x of [-1.04, 0.18]) {
    box(M.navy, x, 2.975, 2.20, 0.035, 0.035, 0.19);
    box(M.cream, x, 2.965, 2.30, 0.15, 0.075, 0.10);
    box(M.light, x, 2.925, 2.30, 0.10, 0.008, 0.065);
  }

  // Yellow submarine is the original building's most important silhouette.
  box(M.navy, -0.43, 3.86, -0.03, 2.46, 0.15, 1.28);
  for (const x of [-1.12, 0.26]) box(M.steel, x, 4.045, -0.03, 0.17, 0.31, 0.55);
  cylinder(M.yellow, -0.43, 4.64, -0.03, 0.49, 2.55, { axis: 'x', seg: 12, bevel: 0.16, res: 10 });
  for (const x of [-0.91, 0.39]) cylinder(M.coral, x, 4.64, -0.03, 0.505, 0.105, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.navy, 0.87, 4.64, -0.03, 0.37, 0.075, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.teal, 0.92, 4.64, -0.03, 0.29, 0.06, { axis: 'x', seg: 12, res: 10 });
  for (const x of [-0.70, 0.02]) {
    cylinder(M.brass, x, 4.66, 0.444, 0.19, 0.07, { axis: 'z', seg: 12, res: 10 });
    roundFront(M.glass, x, 4.66, 0.486, 0.139, 0.024);
  }
  box(M.yellow, -1.68, 4.64, -0.03, 0.19, 0.83, 0.105);
  box(M.coral, -1.69, 4.64, -0.03, 0.20, 0.095, 0.84);
  cylinder(M.yellow, -0.43, 5.24, -0.03, 0.225, 0.56, { seg: 10, res: 10 });
  cylinder(M.coral, -0.43, 5.53, -0.03, 0.245, 0.065, { seg: 10, res: 10 });
  cylinder(M.navy, -0.43, 5.65, -0.03, 0.036, 0.22, { seg: 8, res: 10 });
  box(M.teal, -0.43, 5.76, -0.03, 0.19, 0.04, 0.08);

  // Side seawater pressure tank: keep the navy cylinder and yellow beacon.
  const tx = 2.035, tz = -0.40;
  cylinder(M.navy, tx, 0.93, tz, 0.53, 1.56, { seg: 12, res: 10 });
  for (const y of [0.23, 1.53]) cylinder(M.steel, tx, y, tz, 0.548, 0.085, { seg: 12, res: 10 });
  cylinder(M.teal, tx, 1.735, tz, 0.565, 0.12, { seg: 12, res: 10 });
  cylinder(M.yellow, tx, 1.91, tz, 0.13, 0.27, { seg: 8, res: 10 });
  cylinder(M.coral, tx, 2.09, tz, 0.035, 0.12, { seg: 8, res: 10 });
  atlasDecal(AT.controls, tx, 1.07, tz + 0.533, 0.31, 0.31);
  cylinder(M.steel, tx - 0.32, 0.47, tz + 0.53, 0.045, 0.23, { axis: 'z', seg: 8, res: 10 });
  cylinder(M.coral, tx - 0.32, 0.47, tz + 0.66, 0.10, 0.035, { axis: 'z', seg: 8, res: 10 });

  // Street-side historical diving bell on a low plinth.
  const bx = 1.94, bz = 1.53;
  cylinder(M.concrete, bx, 0.24, bz, 0.36, 0.20, { seg: 10, res: 10 });
  cylinder(M.brass, bx, 0.68, bz, 0.26, 0.72, { seg: 10, bevel: 0.15, res: 10 });
  cylinder(M.yellow, bx, 0.37, bz, 0.32, 0.105, { seg: 10, res: 10 });
  cylinder(M.navy, bx, 0.76, bz + 0.25, 0.13, 0.055, { axis: 'z', seg: 10, res: 10 });
  roundFront(M.glass, bx, 0.76, bz + 0.283, 0.095, 0.018);
  atlasDecal(AT.bell, bx, 0.49, bz + 0.272, 0.13, 0.13);

  // Service facade: supported AC, downpipes, utility box, roof extraction.
  pipe(-2.34, -1.79, 3.58);
  pipe(1.49, -1.87, 3.59);
  for (const x of [-0.82, -0.20]) box(M.navy, x, 1.54, -2.075, 0.065, 0.12, 0.30);
  roundedBox(M.cream, -0.51, 1.86, -2.13, 0.96, 0.54, 0.32, 0.045, soft);
  cylinder(M.steel, -0.72, 1.86, -2.31, 0.20, 0.018, { axis: 'z', seg: 12, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.navy, -0.72, 1.86 + i * 0.065, -2.323, 0.33, 0.013, 0.018);
  for (let i = 0; i < 4; i++) box(M.steel, -0.25, 1.73 + i * 0.08, -2.305, 0.27, 0.025, 0.02);
  box(M.steel, 0.93, 0.93, -2.005, 0.40, 0.65, 0.11);
  box(M.navy, 1.03, 0.94, -2.067, 0.025, 0.13, 0.025);
  cylinder(M.steel, 1.11, 1.68, -2.012, 0.023, 0.85, { seg: 8, res: 10 });
  box(M.navy, -1.50, 3.90, -1.35, 0.43, 0.20, 0.43);
  cylinder(M.steel, -1.50, 4.10, -1.35, 0.14, 0.26, { seg: 8, res: 10 });
  cylinder(M.cream, -1.50, 4.25, -1.35, 0.22, 0.06, { seg: 8, res: 10 });
  box(M.steel, 0.30, 3.855, -1.30, 0.65, 0.09, 0.68);
  box(M.teal, 0.30, 3.905, -1.30, 0.55, 0.015, 0.58);
  for (const x of [0.19, 0.41]) box(M.navy, x, 3.95, -1.30, 0.025, 0.08, 0.025);
  box(M.navy, 0.30, 3.99, -1.30, 0.245, 0.025, 0.025);

  // A real framed observation window breaks up the side service wall.
  box(M.navy, -2.307, 1.38, -0.87, 0.055, 0.89, 1.12);
  atlasDecal(AT.lab, -2.34, 1.38, -0.87, 0.98, 0.73, '-x');
  for (const y of [0.965, 1.795]) box(M.cream, -2.345, y, -0.87, 0.08, 0.065, 1.14);
  for (const z of [-1.40, -0.34]) box(M.cream, -2.345, 1.38, z, 0.08, 0.89, 0.07);
  box(M.cream, -2.36, 0.935, -0.87, 0.21, 0.06, 1.21);
  box(M.teal, -2.35, 1.38, -0.87, 0.075, 0.75, 0.035);

  // Bench, educational poster, pots and two recycling bins all sit on the base.
  for (const x of [-1.97, -1.13]) box(M.navy, x, 0.32, 2.30, 0.065, 0.35, 0.23);
  for (const z of [2.20, 2.30, 2.40]) box(M.wood, -1.55, 0.51, z, 1.08, 0.065, 0.075);
  for (const x of [-1.97, -1.13]) box(M.navy, x, 0.66, 2.17, 0.045, 0.52, 0.04);
  for (const y of [0.71, 0.87]) box(M.wood, -1.55, y, 2.18, 1.08, 0.105, 0.055);
  plant(-2.43, 1.61, 0.83);
  plant(1.16, 1.94, 0.68);
  box(M.navy, -2.31, 1.65, 0.14, 0.075, 0.86, 0.70);
  atlasDecal(AT.poster, -2.351, 1.65, 0.14, 0.64, 0.79, '-x');
  for (const [x, mat] of [[-1.72, M.teal], [-1.24, M.mint]]) {
    roundedBox(mat, x, 0.43, -2.17, 0.37, 0.56, 0.35, 0.035, soft);
    box(M.navy, x, 0.73, -2.17, 0.39, 0.07, 0.37);
    box(M.dark, x, 0.63, -2.351, 0.22, 0.075, 0.008);
    box(M.cream, x, 0.42, -2.351, 0.15, 0.14, 0.008);
  }

  return { materials, textures, bake: { rays: 48, far: 0.85, strength: 0.43 } };
}
