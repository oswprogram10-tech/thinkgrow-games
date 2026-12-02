// Three related delivery trucks. Source wheel locations, body steps, cargo shapes,
// and each truck's own paint are preserved from the original GLBs.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgb = (values) => [...values.map((value) => value / 255), 1];

// COLOR_0 values read from each original GLB. The steel pigment is adjusted for
// the original EduMetal metallicFactor of 0.48 because refined materials render non-metallic.
const SOURCE = {
  'vehicle-truck-002': {
    paint: [23, 88, 161], wheelX: 0.541, wheelY: 0.2865, tireRadius: 0.2865, tireWidth: 0.148,
    axles: [-1.023, 1.008], bumperY: 0.382, bumperW: 0.952,
    cabFront: 1.6205, mirrorY: 1.061, mirrorZ: 1.419,
    lower: { w: 1.082, h: 0.721, d: 0.997, y: 0.827, z: 1.122 },
    upper: { w: 1.029, h: 0.520, d: 0.965, y: 1.214, z: 1.117 },
    windshield: { y: 1.220, z: 1.532 }, sideGlass: { y: 1.220, z: 1.112 },
    headY: 0.742, headX: 0.346, lampZOffset: 0.035, tailY: 0.742,
  },
  'vehicle-truck-003': {
    paint: [212, 96, 35], wheelX: 0.536, wheelY: 0.284, tireRadius: 0.284, tireWidth: 0.147,
    axles: [-1.035, 1.019], bumperY: 0.379, bumperW: 0.944,
    cabFront: 1.6395, mirrorY: 1.052, mirrorZ: 1.439,
    lower: { w: 1.073, h: 0.715, d: 0.989, y: 0.820, z: 1.145 },
    upper: { w: 1.020, h: 0.515, d: 0.957, y: 1.204, z: 1.139 },
    windshield: { y: 1.210, z: 1.551 }, sideGlass: { y: 1.210, z: 1.134 },
    headY: 0.736, headX: 0.343, lampZOffset: 0.035, tailY: 0.736,
  },
  'vehicle-truck-001': {
    paint: [55, 121, 80], wheelX: 0.541, wheelY: 0.2865, tireRadius: 0.2865, tireWidth: 0.148,
    axles: [-0.959, 0.946], bumperY: 0.382, bumperW: 0.952,
    cabFront: 1.5205, mirrorY: 1.061, mirrorZ: 1.319,
    lower: { w: 1.082, h: 0.721, d: 0.997, y: 0.827, z: 1.022 },
    upper: { w: 1.029, h: 0.520, d: 0.965, y: 1.214, z: 1.016 },
    windshield: { y: 1.220, z: 1.432 }, sideGlass: { y: 1.220, z: 1.011 },
    headY: 0.742, headX: 0.346, lampZOffset: 0.035, tailY: 0.742,
  },
};

const MATERIALS = {
  tire: 0, body: 1, cargo: 2, wood: 3, steel: 4, dark: 5,
  glass: 6, lamp: 7, red: 8, label: 9, ivory: 10,
};

function rounded(material, x, y, z, w, h, d, r = 0.012, res = 0.72) {
  return roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res, uv: 0.8 });
}
function plain(material, x, y, z, w, h, d) {
  return box(material, x, y, z, w, h, d, { uv: 0.8 });
}
function tube(material, x, y, z, radius, length, axis = 'y', seg = 10, bevel = 0) {
  return cylinder(material, x, y, z, radius, length, { axis, seg, bevel, caps: true, res: 0.5, uv: 0.8 });
}

function materialsFor(short) {
  const source = SOURCE[short];
  const boxBody = short === 'vehicle-truck-002';
  return [
    { name: 'Original near-black rubber', color: rgb([10, 14, 17]) },
    { name: 'Original vehicle paint', color: rgb(source.paint) },
    { name: 'Original ivory box body', color: rgb(boxBody ? [231, 220, 194] : source.paint) },
    { name: 'Original warm brown wood', color: rgb([149, 80, 32]) },
    { name: 'Original steel adjusted for metallic 0.48', color: rgb([44, 54, 63]) },
    { name: 'Original dark grille and hardware', color: rgb([9, 18, 32]) },
    { name: 'Original pale cyan glazing', color: rgb([142, 198, 210]) },
    { name: 'Original warm ivory lamps and safety ribs', color: rgb([255, 239, 188]) },
    { name: 'Original red rear lamps', color: rgb([204, 39, 30]) },
    { name: 'Korean fleet and cargo labels', texture: 0, color: [1, 1, 1, 1] },
    { name: 'Original ivory wheel centres and trim', color: rgb([231, 220, 194]) },
  ];
}

async function labelTexture(row) {
  const isBoxTruck = row.short === 'vehicle-truck-002';
  const isDump = row.short === 'vehicle-truck-003';
  const text = isBoxTruck ? '한빛 물류' : isDump ? '덤프트럭' : '화물 운송';
  const accent = isBoxTruck ? '#1758a1' : isDump ? '#d46023' : '#377950';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="384" height="128"><rect width="384" height="128" rx="20" fill="#f7edcf"/><rect x="8" y="8" width="368" height="112" rx="16" fill="none" stroke="${accent}" stroke-width="8"/><circle cx="38" cy="64" r="12" fill="${accent}"/><text x="208" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="48" fill="#283747">${text}</text></svg>`;
  return drawing(svg, 384, 128);
}

function wheel(material, source, side, z) {
  const { wheelX, wheelY, tireRadius, tireWidth } = source;
  const x = side * wheelX;
  tube(MATERIALS.tire, x, wheelY, z, tireRadius, tireWidth, 'x', 16, 0.012);

  // The broad grey hub and small ivory centre retain their original wheel-face sizes.
  const hubX = side * 0.620;
  tube(MATERIALS.steel, hubX, wheelY, z, 0.169, 0.018, 'x', 16, 0.002);
  tube(MATERIALS.ivory, side * 0.632, wheelY, z, 0.063, 0.021, 'x', 12, 0.002);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 2 * i / 4;
    const xFace = side * 0.633;
    tube(MATERIALS.dark, xFace, wheelY + Math.sin(a) * 0.112, z + Math.cos(a) * 0.112, 0.016, 0.008, 'x', 8);
  }
}

function chassis(source) {
  const { wheelY, axles } = source;
  // Only the source-width axle shafts remain visible under the low body; the raised
  // ladder rails and exposed steps from the rejected version are removed.
  for (const z of axles) tube(MATERIALS.steel, 0, wheelY, z, 0.034, 1.19, 'x', 10);
  for (const z of axles) for (const side of [-1, 1]) wheel(MATERIALS, source, side, z);
}

function cab(row, source, c) {
  const halfD = row.d / 2;
  const low = source.lower;
  const high = source.upper;
  rounded(c.body, 0, low.y, low.z, low.w, low.h, low.d, 0.025, 0.7);
  const upperH = Math.min(high.h, 2 * (row.h - high.y));
  rounded(c.body, 0, high.y, high.z, high.w, upperH, high.d, 0.024, 0.7);

  // A short painted front fascia closes the original grille and lamp faces against the cab.
  const fasciaDepth = Math.max(0.018, halfD - source.cabFront + 0.004);
  const fasciaZ = (source.cabFront + halfD - 0.004) / 2;
  rounded(c.body, 0, 0.72, fasciaZ, 1.02, 0.34, fasciaDepth, 0.012, 0.7);

  const glass = source.windshield;
  const windshield = rounded(c.glass, 0, glass.y, glass.z, 0.885, 0.382, 0.015, 0.005, 0.7);
  transform(windshield, { rotX: -16.5, about: [0, glass.y, glass.z] });

  // Original large side panes remain on the same +x/-x cab doors.
  for (const side of [-1, 1]) {
    const sideGlass = source.sideGlass;
    plain(c.glass, side * 0.521, sideGlass.y, sideGlass.z, 0.016, 0.382, 0.859);
    // Narrow body-colour vent divider and a pale, original-size door pull.
    plain(c.body, side * 0.532, sideGlass.y, sideGlass.z + 0.22, 0.014, 0.382, 0.022);
    plain(c.ivory, side * 0.527, 0.859, source.sideGlass.z - 0.072, 0.023, 0.027, 0.138);

    const mirrorX = side * (row.w / 2 - 0.058);
    plain(c.steel, side * 0.583, source.mirrorY - 0.018, source.mirrorZ - 0.012, 0.12, 0.018, 0.018);
    rounded(c.body, mirrorX, source.mirrorY, source.mirrorZ, 0.116, 0.084, 0.105, 0.012, 0.6);
    plain(c.glass, mirrorX, source.mirrorY, source.mirrorZ + 0.055, 0.078, 0.053, 0.004);

    // Door outline, slim handle, and a small amber side repeater.
    plain(c.dark, side * 0.536, 0.86, source.sideGlass.z - 0.26, 0.009, 0.42, 0.012);
    rounded(c.steel, side * 0.536, 0.91, source.sideGlass.z + 0.25, 0.014, 0.018, 0.078, 0.004, 0.5);
    rounded(c.lamp, side * 0.56, 0.715, source.cabFront - 0.28, 0.018, 0.036, 0.058, 0.004, 0.5);
  }

  // Two simple wiper blades sit low on the open sloped windshield.
  for (const x of [-0.18, 0.18]) {
    const wiper = plain(c.dark, x, glass.y - 0.145, glass.z + 0.045, 0.24, 0.011, 0.007);
    transform(wiper, { rotZ: x < 0 ? -8 : 8, about: [x, glass.y - 0.145, glass.z + 0.045] });
  }

  // Driver-facing +z: grille, warm headlights, and bumper stay at the source end.
  const fasciaFront = halfD - 0.004;
  rounded(c.dark, 0, 0.70, fasciaFront - 0.009, 0.314, 0.106, 0.017, 0.005, 0.5);
  for (const y of [0.672, 0.700, 0.728]) plain(c.steel, 0, y, fasciaFront + 0.001, 0.268, 0.006, 0.004);
  for (const side of [-1, 1]) {
    rounded(c.lamp, side * source.headX, source.headY, halfD - source.lampZOffset, 0.206, 0.127, 0.037, 0.009, 0.5);
    plain(c.ivory, side * source.headX, source.headY, halfD - 0.015, 0.11, 0.063, 0.004);
  }
  rounded(c.steel, 0, source.bumperY, halfD - 0.0425, source.bumperW, 0.095, 0.085, 0.014, 0.6);
  for (const x of [-0.35, 0.35]) tube(c.dark, x, source.bumperY, halfD - 0.009, 0.004, 0.003, 'z', 8);

  // Rear identity: red lamps and the ivory plate remain at -z, attached to the bumper line.
  const rearLampZ = -halfD + 0.052;
  for (const side of [-1, 1]) {
    rounded(c.red, side * 0.343, source.tailY, rearLampZ, 0.141, 0.127, 0.037, 0.008, 0.5);
    plain(c.lamp, side * 0.343, source.tailY + 0.026, rearLampZ - 0.021, 0.052, 0.028, 0.004);
  }
  rounded(c.steel, 0, source.bumperY, -halfD + 0.0425, source.bumperW, 0.095, 0.085, 0.014, 0.6);
  plain(c.lamp, 0, 0.435, -halfD + 0.008, 0.249, 0.064, 0.016);
  plain(c.dark, 0, 0.435, -halfD + 0.018, 0.105, 0.012, 0.004);
}

function sideLabel(c, atlas, side, xAbs, y, z, w = 0.38, h = 0.12) {
  const x = side * xAbs;
  plain(c.ivory, x, y, z, 0.018, h + 0.018, w + 0.018);
  decal(c.label, x + side * 0.010, y, z, w, h, side > 0 ? '+x' : '-x');
}

function boxTruck(row, c, atlas) {
  const rear = -row.d / 2 + 0.079;
  const front = 0.571;
  const centerZ = (rear + front) / 2;
  const depth = front - rear;
  const bodyW = 1.103;
  const top = row.h;
  const bottom = 0.637;

  rounded(c.cargo, 0, (bottom + top) / 2, centerZ, bodyW, top - bottom, depth, 0.018, 0.75);
  // Warm lower support plank and the original blue horizontal side stripe.
  rounded(c.wood, 0, 0.615, -0.516, 1.114, 0.127, 2.174, 0.008, 0.75);
  for (const side of [-1, 1]) {
    plain(c.body, side * 0.563, 1.167, -0.516, 0.021, 0.127, 1.631);
    for (const z of [-1.38, -0.92, -0.12, 0.35]) {
      tube(c.steel, side * 0.565, 0.615, z, 0.009, 0.008, 'x', 8);
    }
    sideLabel(c, atlas, side, 0.566, 0.96, -0.39, 0.43, 0.13);
  }

  // Paired ivory rear doors with dark seams, steel locking bars, hinges, and catches.
  const doorZ = rear - 0.012;
  for (const x of [-0.275, 0.275]) {
    rounded(c.cargo, x, 1.17, doorZ, 0.535, 0.92, 0.018, 0.006, 0.7);
    plain(c.dark, x, 1.17, doorZ - 0.011, 0.009, 0.79, 0.006);
    for (const y of [0.76, 1.53]) {
      rounded(c.steel, x + Math.sign(x) * 0.23, y, doorZ - 0.021, 0.055, 0.07, 0.026, 0.006, 0.5);
      tube(c.dark, x + Math.sign(x) * 0.23, y, doorZ - 0.038, 0.008, 0.008, 'z', 8);
    }
    rounded(c.dark, x, 1.13, doorZ - 0.018, 0.026, 0.21, 0.018, 0.004, 0.5);
    plain(c.steel, x, 1.13, doorZ - 0.031, 0.009, 0.16, 0.006);
  }
  for (const side of [-1, 1]) for (const z of [rear + 0.16, front - 0.14]) {
    rounded(c.steel, side * 0.556, 1.55, z, 0.018, 0.045, 0.044, 0.004, 0.5);
  }
}

function dumpTruck(row, c, atlas) {
  const rear = -1.621;
  const front = 0.598;
  const centerZ = (rear + front) / 2;
  const depth = front - rear;
  const wallY = 0.926;
  const wallH = 0.526;

  // Open orange reinforced tipping body over the original warm-wood bed floor.
  rounded(c.wood, 0, 0.610, -0.512, 1.104, 0.126, 2.219, 0.008, 0.75);
  for (const side of [-1, 1]) {
    rounded(c.body, side * 0.536, wallY, -0.512, 0.084, wallH, 2.219, 0.009, 0.75);
    for (const z of [-1.464, -0.812, -0.160, 0.493]) {
      plain(c.lamp, side * 0.585, wallY, z, 0.026, 0.463, 0.063);
      for (const y of [0.72, 1.13]) tube(c.steel, side * 0.603, y, z, 0.008, 0.008, 'x', 8);
    }
    sideLabel(c, atlas, side, 0.606, 0.985, -0.486, 0.40, 0.12);
  }
  rounded(c.body, 0, wallY, -1.590, 1.073, wallH, 0.063, 0.009, 0.7);
  rounded(c.body, 0, wallY, 0.598, 1.073, wallH, 0.063, 0.009, 0.7);

  // Tailgate hinge barrels and keeper plates sit on the rear gate.
  for (const side of [-1, 1]) {
    tube(c.steel, side * 0.43, 0.73, -1.634, 0.025, 0.16, 'x', 10, 0.003);
    rounded(c.dark, side * 0.42, 0.75, -1.631, 0.08, 0.025, 0.07, 0.004, 0.5);
  }
  plain(c.ivory, 0, 0.98, -1.631, 0.34, 0.12, 0.012);
  decal(c.label, 0, 0.98, -1.639, 0.31, 0.10, '-z');
}

function crate(c, x, z, addLabel = false) {
  const y = 0.965, w = 0.445, h = 0.53, d = 0.445;
  rounded(c.wood, x, y, z, w, h, d, 0.012, 0.55);
  // One broad ivory shipping strap on the +z face, matching the original parcel detail.
  for (const side of [-1, 1]) {
    plain(c.lamp, x + side * 0.244, y, z + d / 2 + 0.007, 0.030, 0.477, 0.019);
  }
  plain(c.wood, x, y + h / 2 + 0.002, z, w * 0.88, 0.009, 0.012);
  if (addLabel) {
    plain(c.ivory, x, y + 0.01, z + d / 2 + 0.019, 0.17, 0.095, 0.006);
    plain(c.body, x, y + 0.01, z + d / 2 + 0.023, 0.10, 0.012, 0.004);
  }
}

function openBed(row, c, atlas) {
  const centerZ = -0.516;
  rounded(c.wood, 0, 0.615, centerZ, 1.114, 0.127, 1.973, 0.008, 0.75);
  for (const side of [-1, 1]) {
    rounded(c.body, side * 0.541, 0.870, centerZ, 0.069, 0.414, 1.973, 0.008, 0.7);
    sideLabel(c, atlas, side, 0.585, 0.82, -0.51, 0.37, 0.115);
  }
  rounded(c.body, 0, 0.870, -1.492, 1.082, 0.414, 0.064, 0.008, 0.7);
  rounded(c.body, 0, 0.870, 0.439, 1.082, 0.414, 0.064, 0.008, 0.7);

  // Four individually placed parcels preserve the source bed layout and proportions.
  crate(c, -0.244, -0.787, true);
  crate(c, 0.244, -0.787, false);
  crate(c, -0.244, -0.225, false);
  crate(c, 0.244, -0.225, false);
  for (const side of [-1, 1]) {
    tube(c.steel, side * 0.43, 0.72, -1.535, 0.022, 0.15, 'x', 8, 0.003);
  }
}

export default async function make(row) {
  const source = SOURCE[row.short];
  if (!source) throw new Error(`No source truck data for ${row.short}`);
  const materials = materialsFor(row.short);
  const c = { ...MATERIALS };
  const atlas = await labelTexture(row);

  chassis(source);
  cab(row, source, c);
  if (row.short === 'vehicle-truck-002') boxTruck(row, c, atlas);
  else if (row.short === 'vehicle-truck-003') dumpTruck(row, c, atlas);
  else openBed(row, c, atlas);

  return { materials, textures: [atlas], bake: { strength: 0.12 } };
}
