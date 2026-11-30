// A low bungalow with the original offset, intersecting living wings and two parallel gables.
// The little glazed windbreak keeps the usable door precisely at the catalog entrance.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE, WOODS, plasterTexture, roofTexture, woodTexture,
  glassTexture, concreteTexture, drawing,
} from '../../style.mjs';

const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([key, value]) => [key, hex(value)]));
const OAK = hex(WOODS.oak.base);
const MAT = {
  wall: 0, roof: 1, wood: 2, glass: 3, stone: 4, atlas: 5, trim: 6,
  sage: 7, teal: 8, dark: 9, clay: 10, mint: 11, brass: 12, metal: 13,
  flower: 14, glow: 15, door: 16,
};

async function householdAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs>
      <clipPath id="living"><rect x="0" y="128" width="128" height="128"/></clipPath>
      <clipPath id="kitchen"><rect x="128" y="128" width="128" height="128"/></clipPath>
    </defs>
    <rect width="256" height="256" fill="${C.cream}"/>
    <rect x="3" y="3" width="250" height="66" rx="9" fill="${C.ivory}" stroke="${C.teal}" stroke-width="3"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.charcoal}">
      <text x="128" y="34" font-size="34" font-weight="bold">교차 생활 날개</text>
      <text x="128" y="56" font-size="17">단층 방갈로</text>
    </g>
    <rect x="1" y="77" width="94" height="46" rx="7" fill="${C.navy}"/>
    <text x="48" y="111" font-family="WenQuanYi Zen Hei" font-size="32" text-anchor="middle" fill="${C.ivory}">12-3</text>
    <text x="139" y="106" font-family="WenQuanYi Zen Hei" font-size="23" text-anchor="middle" fill="${C.charcoal}">우편</text>
    <text x="216" y="105" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="${C.charcoal}">재활용</text>
    <g clip-path="url(#living)">
      <rect x="0" y="128" width="128" height="128" fill="${C.sky}"/>
      <rect x="11" y="141" width="106" height="95" fill="${C.sand}"/>
      <rect x="15" y="147" width="30" height="47" fill="${OAK}"/>
      <path d="M16 163h29M16 178h29" stroke="${C.ivory}" stroke-width="3"/>
      <path d="M20 150v11m7-11v11m10-11v11m-17 6v9m8-9v9m10-9v9" stroke="${C.navy}" stroke-width="4"/>
      <rect x="51" y="150" width="35" height="24" fill="${C.ivory}" stroke="${OAK}" stroke-width="3"/>
      <path d="M55 169l10-12 9 10 8-5" fill="none" stroke="${C.sage}" stroke-width="4"/>
      <rect x="25" y="201" width="73" height="28" rx="7" fill="${C.peach}"/>
      <rect x="20" y="216" width="82" height="16" rx="5" fill="${C.clay}"/>
      <rect x="34" y="205" width="20" height="15" rx="3" fill="${C.ivory}"/>
      <rect x="68" y="204" width="18" height="16" rx="3" fill="${C.mint}"/>
      <path d="M106 225v-44" stroke="${C.charcoal}" stroke-width="3"/>
      <path d="M94 182l5-20h15l6 20z" fill="${C.butter}"/>
      <rect x="7" y="128" width="14" height="128" fill="${C.ivory}"/>
      <rect x="108" y="128" width="15" height="128" fill="${C.ivory}"/>
      <path d="M12 130v121m104-121v121" stroke="${C.sand}" stroke-width="2"/>
      <path d="M-15 224l122-90h20L10 239z" fill="${C.white}" opacity=".24"/>
    </g>
    <g clip-path="url(#kitchen)">
      <rect x="128" y="128" width="128" height="128" fill="${C.sky}"/>
      <rect x="139" y="140" width="106" height="100" fill="${C.cream}"/>
      <path d="M144 165h96M144 190h96" stroke="${OAK}" stroke-width="5"/>
      <rect x="150" y="147" width="13" height="16" rx="3" fill="${C.peach}"/>
      <rect x="171" y="150" width="12" height="13" rx="3" fill="${C.mint}"/>
      <rect x="206" y="148" width="17" height="15" rx="3" fill="${C.butter}"/>
      <path d="M148 178h35m-30-5h25m-21 10h17" stroke="${C.ivory}" stroke-width="5"/>
      <rect x="203" y="175" width="13" height="13" fill="${C.clay}"/>
      <path d="M208 176v-11m0 5l-6-7m7 5l8-7" stroke="${C.sage}" stroke-width="5"/>
      <rect x="144" y="209" width="96" height="25" fill="${C.teal}"/>
      <rect x="141" y="203" width="102" height="7" fill="${OAK}"/>
      <path d="M176 212v21m33-21v21" stroke="${C.ivory}" stroke-width="2"/>
      <path d="M186 202v-12q0-7 8-7h5" stroke="${C.steel}" stroke-width="4" fill="none"/>
      <rect x="134" y="128" width="12" height="128" fill="${C.ivory}"/>
      <rect x="239" y="128" width="12" height="128" fill="${C.ivory}"/>
      <path d="M122 230l122-90h22l-125 102z" fill="${C.white}" opacity=".22"/>
    </g>
  </svg>`, 256, 256);
}

// Place a shallow part in facade coordinates: horizontal u, vertical y, outward distance n.
function facade(facing, material, plane, u, y, width, height, depth, offset = 0) {
  const sign = facing[0] === '+' ? 1 : -1;
  return facing.endsWith('z')
    ? box(material, u, y, plane + sign * offset, width, height, depth)
    : box(material, plane + sign * offset, y, -sign * u, depth, height, width);
}

function picture(facing, plane, u, y, width, height, region, offset = 0.065) {
  const sign = facing[0] === '+' ? 1 : -1;
  const p = facing.endsWith('z')
    ? decal(MAT.atlas, u, y, plane + sign * offset, width, height, facing)
    : decal(MAT.atlas, plane + sign * offset, y, -sign * u, width, height, facing);
  const [x, top, w, h] = region;
  p.uvs = [x / 256, (top + h) / 256, (x + w) / 256, (top + h) / 256,
    (x + w) / 256, top / 256, x / 256, top / 256];
  return p;
}

function window(facing, plane, u, y, width, height, { kitchen = false, shutters = false } = {}) {
  facade(facing, MAT.dark, plane, u, y, width + 0.085, height + 0.085, 0.03, 0.014);
  facade(facing, MAT.trim, plane, u, y, width + 0.045, height + 0.045, 0.055, 0.027);
  const sign = facing[0] === '+' ? 1 : -1;
  if (facing.endsWith('z')) decal(MAT.glass, u, y, plane + sign * 0.057, width - 0.055, height - 0.055, facing);
  else decal(MAT.glass, plane + sign * 0.057, y, -sign * u, width - 0.055, height - 0.055, facing);
  picture(facing, plane, u, y, width - 0.10, height - 0.10,
    kitchen ? [128, 128, 128, 128] : [0, 128, 128, 128], 0.059);
  facade(facing, MAT.trim, plane, u, y, 0.035, height - 0.02, 0.04, 0.078);
  facade(facing, MAT.trim, plane, u, y - height * 0.18, width - 0.015, 0.028, 0.04, 0.078);
  facade(facing, MAT.stone, plane, u, y - height / 2 - 0.065, width + 0.18, 0.075, 0.16, 0.055);
  facade(facing, MAT.trim, plane, u, y + height / 2 + 0.055, width + 0.12, 0.045, 0.09, 0.03);
  if (shutters) for (const side of [-1, 1]) {
    const su = u + side * (width / 2 + 0.12);
    facade(facing, MAT.sage, plane, su, y, 0.15, height + 0.03, 0.045, 0.024);
    for (let i = 0; i < 4; i++) facade(facing, MAT.trim, plane, su, y - height * 0.3 + i * height * 0.2, 0.11, 0.023, 0.025, 0.054);
  }
}

function flowerPot(x, z, scale = 1, blooms = true) {
  cylinder(MAT.clay, x, 0.115 * scale, z, 0.125 * scale, 0.23 * scale, { seg: 8, res: 5 });
  cylinder(MAT.clay, x, 0.223 * scale, z, 0.145 * scale, 0.055 * scale, { seg: 8, res: 5 });
  cylinder(MAT.dark, x, 0.253 * scale, z, 0.122 * scale, 0.012 * scale, { seg: 8, res: 5 });
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const px = x + Math.cos(a) * 0.07 * scale, pz = z + Math.sin(a) * 0.07 * scale;
    const h = (i === 1 ? 0.24 : 0.18) * scale;
    box(MAT.sage, px, 0.25 * scale + h / 2, pz, 0.035 * scale, h, 0.035 * scale);
    const leaf = box(i % 2 ? MAT.mint : MAT.sage, px + 0.025 * scale, 0.29 * scale + h * 0.45, pz, 0.14 * scale, 0.055 * scale, 0.075 * scale);
    transform(leaf, { rotZ: i % 2 ? 28 : -28, about: [px, 0.29 * scale + h * 0.45, pz] });
    if (blooms) roundedBox(i === 1 ? MAT.glow : MAT.flower, px, 0.26 * scale + h, pz, 0.105 * scale, 0.085 * scale, 0.09 * scale, 0.025 * scale, { seg: 1, res: 5 });
  }
}

function downpipe(x, z, height) {
  cylinder(MAT.teal, x, height / 2 + 0.055, z, 0.026, height, { seg: 8, res: 5 });
  for (const y of [0.40, 1.10, 1.76]) box(MAT.metal, x, y, z, 0.072, 0.025, 0.15);
  box(MAT.teal, x, height + 0.055, z, 0.085, 0.065, 0.20);
  box(MAT.teal, x, 0.066, z + Math.sign(z) * 0.035, 0.055, 0.052, 0.10);
}

function gable(cx, cz, width, depth, eave, rise, capTop) {
  const thickness = 0.065;
  // Compensate for the tilted slab's thickness, keeping the roof inside the intended outline.
  let exactDepth = depth;
  for (let i = 0; i < 8; i++) exactDepth = depth - thickness * Math.sin(Math.atan2(rise, exactDepth / 2));
  const roofParts = prism(MAT.roof, MAT.wall, cx, eave, cz, width, exactDepth, rise,
    { ridge: 'x', slab: thickness, uv: 1.2, res: 0.85 });
  // Gables are planar: use their true x plane instead of the kit's artificial 1 mm box padding.
  for (const p of roofParts) if (p.positions.length === 9) p.box.min[0] = p.box.max[0] = p.positions[0];
  for (const side of [-1, 1]) {
    box(MAT.trim, cx, eave - 0.025, cz + side * (depth / 2 - 0.035), width, 0.09, 0.07);
    box(MAT.teal, cx, eave - 0.066, cz + side * (depth / 2 - 0.025), width, 0.047, 0.05);
  }
  roundedBox(MAT.teal, cx, capTop - 0.045, cz, width - 0.025, 0.09, 0.115, 0.025,
    { seg: 1, res: 6, uv: 1.2 });
  const trimDepth = exactDepth - 0.012;
  for (const x of [cx - width / 2 + 0.025, cx + width / 2 - 0.025]) for (const side of [-1, 1]) {
    const p = box(MAT.trim, x, eave + rise / 2 - 0.03, cz + side * trimDepth / 4,
      0.045, 0.075, Math.hypot(trimDepth / 2, rise));
    transform(p, { rotX: side * Math.atan2(rise, trimDepth / 2) * 180 / Math.PI,
      about: [x, eave + rise / 2 - 0.03, cz + side * trimDepth / 4] });
  }
}

export default async function make(row) {
  const materials = [
    { name: 'Warm cream plaster', texture: 0 },
    { name: 'Blue slate shingles', texture: 1 },
    { name: 'Oak porch and garden furniture', texture: 2 },
    { name: 'Opaque reflected glass and curtains', texture: 3 },
    { name: 'Soft concrete plinth and sills', texture: 4 },
    { name: 'Korean home labels and occupied rooms', texture: 5 },
    ...[
      ['Ivory joinery', 'ivory'], ['Garden sage', 'sage'], ['Muted teal metalwork', 'teal'],
      ['Deep recesses', 'charcoal'], ['Terracotta pots', 'clay'], ['Mint foliage', 'mint'],
      ['Brass hardware', 'brass'], ['Utility steel', 'steel'], ['Blush flowers', 'blush'],
      ['Warm porch light', 'butter'], ['Entrance door facing +z', 'teal'],
    ].map(([name, color]) => ({ name, color: [...PALETTE[color].map((v) => v / 255), 1] })),
  ];
  const textures = [
    await plasterTexture(PALETTE.cream, { size: 256, seed: 201 }),
    await roofTexture(PALETTE.navy, { size: 256, rows: 9, seed: 202 }),
    await woodTexture('oak', { size: 128, seed: 203, marks: false }),
    await glassTexture({ tint: PALETTE.sky, curtain: PALETTE.ivory, size: 128, seed: 204 }),
    await concreteTexture(PALETTE.warmGrey, { size: 128, seed: 205 }),
    await householdAtlas(),
  ];

  const rearZ = -0.8375, rearFront = 0.5125, rearBack = -2.1875;
  const wingX = 0.7, wingZ = -0.0375, wingFront = 1.6625;
  const wallTop = 1.96;

  // Original foundations and wall footprints: broad rear wing, narrower offset front wing.
  box(MAT.stone, 0, 0.115, rearZ, 5.48, 0.23, 2.78, { res: 0.9, uv: 0.8 });
  box(MAT.wall, 0, (0.20 + wallTop) / 2, rearZ, 5.4, wallTop - 0.20, 2.7, { res: 0.8, uv: 1.8 });
  box(MAT.stone, wingX, 0.115, wingZ, 2.68, 0.23, 3.48, { res: 0.9, uv: 0.8 });
  box(MAT.wall, wingX, (0.20 + wallTop) / 2, wingZ, 2.6, wallTop - 0.20, 3.4, { res: 0.8, uv: 1.8 });
  for (const z of [rearBack, rearFront]) {
    box(MAT.trim, 0, 0.29, z, 5.43, 0.055, 0.055);
    box(MAT.trim, 0, wallTop - 0.07, z, 5.43, 0.075, 0.055);
  }
  for (const x of [-2.67, 2.67]) for (const z of [rearBack, rearFront]) box(MAT.trim, x, 1.10, z, 0.075, 1.70, 0.065);
  for (const x of [-0.57, 1.97]) box(MAT.trim, x, 1.10, wingFront + 0.015, 0.075, 1.70, 0.055);
  box(MAT.trim, wingX, 0.29, wingFront, 2.65, 0.055, 0.06);

  // Keep the two original broad roof planes and their offset ridges.
  gable(0, rearZ, row.w, 3.09, wallTop, 0.56, 2.586);
  gable(wingX, wingZ, 2.9, 3.75, wallTop, 0.65, row.h);
  for (const [x, z] of [[-2.68, -2.26], [2.68, -2.26], [-0.53, 1.72], [1.94, 1.72]]) downpipe(x, z, 1.84);

  // Retain the rear window rhythm and the little windows around the entrance.
  for (const [i, x] of [-1.62, -0.54, 0.54, 1.62].entries()) window('-z', rearBack, x, 1.10, 0.77, 0.88, { kitchen: i > 1 });
  for (const x of [-0.54, 0.54]) {
    const z = rearBack - 0.10;
    box(MAT.wood, x, 0.49, z, 0.78, 0.14, 0.17, { uv: 0.7 });
    box(MAT.dark, x, 0.562, z, 0.71, 0.015, 0.14);
    for (const dx of [-0.25, 0.25]) box(MAT.metal, x + dx, 0.41, rearBack - 0.065, 0.035, 0.05, 0.19);
    for (const [i, dx] of [-0.23, 0, 0.23].entries()) {
      box(MAT.sage, x + dx, 0.63, z, 0.055, 0.14 + (i % 2) * 0.04, 0.055);
      box(i % 2 ? MAT.glow : MAT.flower, x + dx, 0.715 + (i % 2) * 0.025, z, 0.095, 0.075, 0.085);
    }
  }
  window('+z', rearFront, -1.65, 1.14, 1.14, 0.88, { shutters: true });
  window('+z', rearFront, 2.38, 1.19, 0.42, 0.71, { kitchen: true });
  window('-x', -2.7, rearZ, 1.13, 0.87, 0.87, { kitchen: true });
  window('+x', 2.7, -rearZ, 1.13, 0.87, 0.87);
  window('+x', 2.0, -0.94, 1.13, 0.72, 0.87);
  window('+x', 2.0, 0.13, 1.13, 0.72, 0.87, { kitchen: true });
  window('-x', -0.6, 1.00, 1.13, 0.73, 0.87);
  window('+z', wingFront, -0.25, 1.14, 0.40, 0.87);
  window('+z', wingFront, 1.64, 1.14, 0.42, 0.87, { kitchen: true });

  // The original two-post canopy becomes a Korean glazed entry windbreak.
  const doorX = row.entrance.x, doorZ = row.entrance.z;
  box(MAT.stone, doorX, 0.055, 2.01, 1.42, 0.11, row.d / 2 - 1.6375, { uv: 0.65 });
  box(MAT.stone, doorX, 0.101, 2.00, 1.16, 0.09, 0.65, { uv: 0.65 });
  for (const x of [doorX - 0.62, doorX + 0.62]) {
    roundedBox(MAT.trim, x, 1.12, 2.255, 0.075, 2.02, 0.075, 0.012, { seg: 1, res: 5 });
    box(MAT.trim, x, 0.96, 1.96, 0.06, 0.055, 0.62);
    box(MAT.trim, x, 0.20, 1.96, 0.06, 0.06, 0.62);
    decal(MAT.glass, x, 1.04, 1.98, 0.57, 1.59, x < doorX ? '-x' : '+x');
  }
  // The leaf's outer face is exactly the catalog entrance plane, normal +z.
  box(MAT.dark, doorX, 1.01, doorZ - 0.04, 0.96, 1.82, 0.05);
  box(MAT.door, doorX, 1.01, doorZ - 0.026, 0.85, 1.78, 0.052);
  for (const dx of [-0.45, 0.45]) box(MAT.trim, doorX + dx, 1.03, doorZ + 0.006, 0.055, 1.83, 0.05);
  box(MAT.trim, doorX, 1.93, doorZ + 0.006, 0.96, 0.055, 0.05);
  decal(MAT.glass, doorX, 1.35, doorZ + 0.002, 0.60, 0.70, '+z');
  box(MAT.trim, doorX, 1.35, doorZ + 0.012, 0.028, 0.70, 0.025);
  box(MAT.wood, doorX, 0.48, doorZ + 0.006, 0.66, 0.43, 0.016);
  for (const dx of [-0.24, 0, 0.24]) box(MAT.brass, doorX + dx, 0.48, doorZ + 0.02, 0.014, 0.36, 0.014);
  box(MAT.brass, doorX + 0.29, 0.99, doorZ + 0.037, 0.035, 0.15, 0.045);
  box(MAT.brass, doorX + 0.25, 0.99, doorZ + 0.061, 0.115, 0.022, 0.022);
  box(MAT.stone, doorX, 0.087, 2.354, 1.45, 0.058, 0.057);

  const canopy = box(MAT.teal, doorX, 2.155, 1.97, 1.67, 0.07, 0.80, { uv: 1.2 });
  transform(canopy, { rotX: 5, about: [doorX, 2.155, 1.97] });
  roundedBox(MAT.wood, doorX, 2.035, 2.34, 1.68, 0.25, 0.07, 0.02, { seg: 1, res: 5 });
  picture('+z', 2.34, doorX, 2.035, 1.59, 0.225, [0, 0, 256, 72], 0.037);
  box(MAT.dark, doorX + 0.58, 1.64, doorZ - 0.008, 0.11, 0.16, 0.08);
  roundedBox(MAT.glow, doorX + 0.58, 1.65, doorZ + 0.04, 0.08, 0.105, 0.065, 0.014, { seg: 1, res: 5 });
  box(MAT.dark, doorX + 0.58, 1.73, doorZ + 0.02, 0.14, 0.035, 0.10);
  box(MAT.trim, doorX + 0.58, 1.17, doorZ + 0.01, 0.075, 0.13, 0.06);
  box(MAT.brass, doorX + 0.58, 1.18, doorZ + 0.046, 0.035, 0.035, 0.016);

  // House number and a slotted mailbox on the exposed front wall.
  facade('+z', MAT.trim, doorZ, doorX + 0.59, 1.40, 0.31, 0.185, 0.09);
  picture('+z', doorZ, doorX + 0.59, 1.40, 0.285, 0.16, [0, 76, 96, 48], 0.046);
  roundedBox(MAT.teal, -0.28, 0.56, wingFront + 0.11, 0.30, 0.35, 0.16, 0.025, { seg: 1, res: 5 });
  box(MAT.dark, -0.28, 0.66, wingFront + 0.197, 0.22, 0.022, 0.012);
  picture('+z', wingFront, -0.28, 0.53, 0.25, 0.115, [103, 76, 72, 48], 0.198);

  // A real outdoor condenser, fan guard, two brackets and insulated service pipe.
  roundedBox(MAT.trim, 2.39, 0.64, 0.68, 0.58, 0.39, 0.28, 0.025, { seg: 1, res: 5 });
  cylinder(MAT.dark, 2.33, 0.65, 0.831, 0.135, 0.014, { axis: 'z', seg: 12, res: 5 });
  cylinder(MAT.metal, 2.33, 0.65, 0.842, 0.112, 0.016, { axis: 'z', seg: 12, res: 5 });
  for (let i = -2; i <= 2; i++) box(MAT.trim, 2.33 + i * 0.040, 0.65, 0.855, 0.012, 0.23 - Math.abs(i) * 0.025, 0.014);
  for (const x of [2.17, 2.60]) {
    box(MAT.metal, x, 0.42, 0.68, 0.055, 0.045, 0.35);
    box(MAT.metal, x, 0.46, 0.54, 0.055, 0.17, 0.035);
  }
  box(MAT.trim, 2.65, 1.15, 0.55, 0.035, 0.70, 0.05);
  for (let i = 0; i < 4; i++) box(MAT.metal, 2.57, 0.65 + i * 0.04, 0.829, 0.10, 0.014, 0.016);

  // A small roof tank and a vent stay below the original ridge height.
  for (const dx of [-0.13, 0.13]) for (const dz of [-0.12, 0.12]) {
    const z = 0.17 + dz;
    const roofY = wallTop + 0.56 * (1 - (z - rearZ) / 1.5338) + 0.025;
    box(MAT.metal, -2.08 + dx, (roofY + 2.30) / 2, z, 0.045, 2.30 - roofY, 0.045);
  }
  box(MAT.metal, -2.08, 2.29, 0.17, 0.37, 0.025, 0.37);
  cylinder(MAT.teal, -2.08, 2.43, 0.17, 0.195, 0.28, { seg: 12, res: 5 });
  for (const y of [2.315, 2.545]) cylinder(MAT.metal, -2.08, y, 0.17, 0.199, 0.019, { seg: 12, res: 5 });
  cylinder(MAT.teal, -2.08, 2.585, 0.17, 0.142, 0.03, { seg: 12, res: 5 });
  box(MAT.teal, -2.30, 2.14, 0.17, 0.045, 0.48, 0.045);
  box(MAT.teal, -2.25, 2.32, 0.17, 0.16, 0.045, 0.045);
  cylinder(MAT.metal, 1.47, 2.435, 0.72, 0.055, 0.27, { seg: 8, res: 5 });
  box(MAT.dark, 1.47, 2.58, 0.72, 0.17, 0.035, 0.17);

  // A sheltered bench in the re-entrant corner, flower pots and two small sorting bins.
  for (const x of [-2.07, -1.18]) for (const z of [0.76, 0.99]) box(MAT.teal, x, 0.21, z, 0.055, 0.42, 0.055);
  roundedBox(MAT.wood, -1.625, 0.45, 0.89, 1.09, 0.055, 0.365, 0.014, { seg: 1, res: 5 });
  for (const z of [0.825, 0.955]) box(MAT.dark, -1.625, 0.478, z, 1.02, 0.002, 0.008);
  for (const x of [-2.07, -1.18]) box(MAT.teal, x, 0.61, 0.73, 0.045, 0.42, 0.045);
  for (const y of [0.65, 0.78]) box(MAT.wood, -1.625, y, 0.73, 1.09, 0.09, 0.045);
  flowerPot(-2.48, 0.94, 1.15);
  flowerPot(-0.94, 1.53, 1.05);
  flowerPot(1.76, 2.06, 0.85);
  for (const [i, x] of [-2.39, -2.02].entries()) {
    roundedBox(i ? MAT.sage : MAT.teal, x, 0.23, 1.73, 0.28, 0.46, 0.27, 0.025, { seg: 1, res: 5 });
    box(MAT.trim, x, 0.472, 1.73, 0.30, 0.035, 0.29);
    box(MAT.dark, x, 0.36, 1.872, 0.10, 0.024, 0.014);
    picture('+z', 1.73, x, 0.24, 0.24, 0.11, [177, 76, 79, 48], 0.141);
  }

  return { materials, textures, bake: { rays: 48, far: 0.65, strength: 0.29 } };
}
