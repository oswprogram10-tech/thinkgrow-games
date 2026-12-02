// Refined vehicle.bus bundle prp345.
// The source is a low-poly bus family with COLOR_0 swatches.  The silhouettes,
// wheel anchors, window counts, door side, and front (+z) are retained here;
// the extra geometry supplies the small fitted details that the source implies.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, drawing, labelTexture } from '../../style.mjs';

const SOURCE = {
  'vehicle-bus-001': {
    body: [0.89627, 0.58408, 0.10946],
    wheelR: 0.32689,
    wheelY: 0.32689,
    wheelZ: [-1.07395, 1.09255],
    bodyBox: { w: 1.18357, h: 1.14976, d: 2.99839, y: 1.09340, z: -0.23869 },
    chassis: { w: 0.94686, h: 0.19163, d: 3.00515, y: 0.45089 },
    roof: { w: 1.22866, h: 0.09018, d: 2.98712 },
    windows: { centers: [-1.39972, -0.80229, -0.20487, 0.39255, 0.98998], h: 0.42834, d: 0.36071, y: 1.27375 },
    frontWindow: { w: 0.99195, h: 0.41707, y: 1.35266, z: 1.27065 },
    frontBumperY: 0.40580,
    rearBumperY: 0.46216,
    rearPlateY: 0.46216,
    headlampY: 0.68760,
    tailLampY: 0.68760,
    school: true,
    route: '통학 01',
    subroute: '안전 운행',
  },
  'vehicle-bus-003': {
    body: [0.21586, 0.47353, 0.31399],
    wheelR: 0.31644,
    wheelY: 0.31644,
    wheelZ: [-1.12418, 1.14218],
    bodyBox: { w: 1.14573, h: 1.20029, d: 3.65542, y: 1.08026, z: 0.00900 },
    chassis: { w: 0.91658, h: 0.18550, d: 3.14366, y: 0.43647 },
    roof: { w: 1.18938, h: 0.08729, d: 3.68816 },
    windows: { centers: [-1.50227, -0.90212, -0.30198, 0.29816, 0.89831, 1.49845], h: 0.46920, d: 0.39282, y: 1.27667 },
    frontWindow: { w: 0.97114, h: 0.46920, y: 1.28758, z: 1.84872 },
    frontBumperY: 0.39282,
    rearBumperY: 0.44738,
    rearPlateY: 0.44738,
    headlampY: 0.66561,
    tailLampY: 0.66561,
    lockerCenters: [-0.90758, -0.20923, 0.48912],
    lockerY: 0.65470,
    lockerH: 0.24006,
    lockerD: 0.55650,
    roofUnit: { w: 0.75291, h: 0.17459, d: 1.22211, y: 1.73496, z: -0.29653 },
    sideDoor: { centers: [0.95832, 1.20929], h: 0.82929, paneH: 0.42556, paneD: 0.15276, y: 1.09117 },
    route: '관광 03',
    subroute: '수하물',
  },
  'vehicle-bus-002': {
    body: [0.16513, 0.60383, 0.62396],
    wheelR: 0.30761,
    wheelY: 0.30761,
    wheelZ: [-1.12568, 1.14318],
    bodyBox: { w: 1.11375, h: 1.16678, d: 3.65946, y: 1.05010, z: 0.00875 },
    chassis: { w: 0.89100, h: 0.18032, d: 3.14713, y: 0.42428 },
    roof: { w: 1.15618, h: 0.08486, d: 3.69128 },
    windows: { centers: [-1.51337, -1.00953, -0.50569, -0.00186, 0.50198, 1.00582, 1.50966], h: 0.45611, d: 0.32882, y: 1.24103 },
    frontWindow: { w: 0.94403, h: 0.45611, y: 1.25164, z: 1.85015 },
    frontBumperY: 0.38186,
    rearBumperY: 0.43489,
    rearPlateY: 0.43489,
    headlampY: 0.64703,
    tailLampY: 0.64703,
    sideDoor: { centers: [0.93157, 1.17553], h: 0.80614, paneH: 0.41368, paneD: 0.14850, y: 1.06071 },
    route: '시내 02',
    subroute: '천천히',
  },
};

// These are the exact dominant linear COLOR_0 values read from the originals.
const IVORY = [1.00000, 0.93869, 0.73791];
const CREAM = [0.90466, 0.86316, 0.76052];
const FRAME = [0.03434, 0.07036, 0.12477];
const RUBBER = [0.03955, 0.05448, 0.06848];
const STEEL_SOURCE = [0.33245, 0.40724, 0.47353];
const STEEL = STEEL_SOURCE.map((v) => v * (1 - 0.48)); // source EduMetal metallicFactor = 0.48
const GLASS = [0.55834, 0.77582, 0.82279];
const TAIL = [0.79910, 0.15293, 0.11697];
const SCHOOL_AMBER = [0.83077, 0.37626, 0.13843];

const rgb = (c) => [...c, 1];
const fine = { seg: 1, res: 0.55 };
const soft = (material, x, y, z, w, h, d, r = 0.012, options = fine) => {
  const part = roundedBox(material, x, y, z, w, h, d, r, { ...options, seg: options.seg ?? 1, res: options.res ?? 0.55 });
  // Rounded boxes duplicate their flat-face vertices.  Weld identical position /
  // normal pairs so the detail budget stays below the bundle limit.
  const seen = new Map(), P = [], N = [], U = [], remap = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const pos = part.positions.slice(i * 3, i * 3 + 3), normal = part.normals.slice(i * 3, i * 3 + 3);
    const key = [...pos, ...normal].map((v) => Math.round(v * 1e7)).join(',');
    if (!seen.has(key)) {
      seen.set(key, P.length / 3);
      P.push(...pos); N.push(...normal); U.push(...part.uvs.slice(i * 2, i * 2 + 2));
    }
    remap.push(seen.get(key));
  }
  part.positions = P; part.normals = N; part.uvs = U; part.indices = part.indices.map((i) => remap[i]);
  return part;
};
const plain = (material, x, y, z, w, h, d, options = {}) => box(material, x, y, z, w, h, d, options);

function sideWindow(mats, side, bodyW, y, z, h, d) {
  const bodySide = bodyW / 2;
  // The frame, pane, and a small upper reflection are all attached to the same side skin.
  plain(mats.FRAME, side * (bodySide + 0.010), y, z, 0.022, h + 0.040, d + 0.040);
  decal(mats.GLASS, side * (bodySide + 0.023), y, z, d, h, side > 0 ? '+x' : '-x');
  plain(mats.IVORY, side * (bodySide + 0.025), y + h * 0.32, z - d * 0.17, 0.004, 0.014, d * 0.42);
}

function frontWindow(mats, plane, w, h, y, z, { divider = true } = {}) {
  soft(mats.FRAME, 0, y, z, w + 0.050, h + 0.050, 0.042, 0.016, { seg: 1, res: 0.65 });
  decal(mats.GLASS, 0, y, z + 0.022, w, h, '+z');
  if (divider) plain(mats.FRAME, 0, y, z + 0.026, 0.022, h - 0.060, 0.010);
  // Two short wipers meet the lower edge of the windscreen.
  for (const side of [-1, 1]) {
    const x = side * w * 0.19, wy = y - h * 0.36;
    const p = plain(mats.FRAME, x, wy, z + 0.030, w * 0.34, 0.012, 0.009);
    transform(p, { rotZ: side * 16, about: [x, wy, z + 0.030] });
  }
  // A thin sill below the glass keeps the pane seated in the body.
  plain(mats.CREAM, 0, y - h / 2 - 0.025, plane + 0.010, w * 0.82, 0.028, 0.020);
}

function sideDoor(mats, side, bodyW, centers, paneH, paneD, y, routeLabel = false) {
  const bodySide = bodyW / 2;
  const xFrame = side * (bodySide + 0.012), xGlass = side * (bodySide + 0.026);
  for (const [i, z] of centers.entries()) {
    plain(mats.FRAME, xFrame, y, z, 0.026, paneH + 0.060, paneD + 0.060);
    decal(mats.GLASS, xGlass, y + 0.015, z, paneD, paneH, side > 0 ? '+x' : '-x');
    // Vertical pull and two hinge barrels on each leaf.
    plain(mats.STEEL, side * (bodySide + 0.030), y - 0.015, z - paneD * 0.28, 0.010, 0.12, 0.014);
    for (const hy of [y - paneH * 0.34, y + paneH * 0.34]) {
      cylinder(mats.STEEL, side * (bodySide + 0.029), hy, z + paneD * 0.40, 0.014, 0.012, { axis: 'x', seg: 6, res: 1 });
    }
    if (routeLabel && i === 0) decal(mats.LABEL, side * (bodySide + 0.030), y + paneH * 0.42, z, 0.22, 0.055, side > 0 ? '+x' : '-x');
  }
  plain(mats.CREAM, side * (bodySide + 0.050), y - paneH / 2 - 0.030, centers.reduce((a, b) => a + b, 0) / centers.length, 0.018, 0.045, paneD * 2 + Math.abs(centers[1] - centers[0]) - 0.025);
}

function addWheels(mats, W, source) {
  const axleLength = W - 0.18;
  for (const z of source.wheelZ) {
    cylinder(mats.STEEL, 0, source.wheelY, z, 0.036, axleLength, { axis: 'x', seg: 6, res: 1 });
    for (const side of [-1, 1]) {
      const tireX = side * (W / 2 - 0.105);
      cylinder(mats.RUBBER, tireX, source.wheelY, z, source.wheelR, 0.155, { axis: 'x', seg: 10, bevel: 0.009, res: 0.3 });
      cylinder(mats.STEEL, side * (W / 2 - 0.030), source.wheelY, z, source.wheelR * 0.59, 0.038, { axis: 'x', seg: 10, res: 0.3 });
      // A light hub cap and four dark, raised lug heads retain the source wheel rhythm.
      cylinder(mats.CREAM, side * (W / 2 - 0.008), source.wheelY, z, source.wheelR * 0.22, 0.010, { axis: 'x', seg: 8, res: 0.5 });
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 2 * i) / 4 + Math.PI / 4;
      cylinder(mats.FRAME, side * (W / 2 - 0.004), source.wheelY + Math.sin(a) * source.wheelR * 0.34,
          z + Math.cos(a) * source.wheelR * 0.34, 0.015, 0.008, { axis: 'x', seg: 4, res: 1 });
      }
    }
  }
}

function addMirrors(mats, W, D, H, source) {
  const y = Math.min(H - 0.34, H * 0.77), z = source.school ? source.frontWindow.z - 0.07 : D / 2 - 0.20;
  const bodySide = source.bodyBox.w / 2, armLength = Math.max(0.025, W / 2 - 0.035 - bodySide);
  for (const side of [-1, 1]) {
    cylinder(mats.STEEL, side * (bodySide + armLength / 2 - 0.006), y - 0.055, z, 0.012, armLength, { axis: 'x', seg: 6, res: 0.5 });
    soft(mats.FRAME, side * (W / 2 - 0.025), y, z, 0.048, 0.12, 0.14, 0.012, { seg: 1, res: 0.7 });
    decal(mats.GLASS, side * (W / 2 - 0.002), y, z, 0.092, 0.074, side > 0 ? '+x' : '-x');
  }
}

function addEnds(mats, row, source, W, D) {
  const front = D / 2, rear = -D / 2;
  // The +z end remains the driver/front end.  The -z end keeps the red tail lamps.
  soft(mats.STEEL, 0, source.frontBumperY, front - 0.035, W - 0.36, 0.10, 0.070, 0.014, { seg: 1, res: 0.45 });
  soft(mats.STEEL, 0, source.rearBumperY, rear + 0.035, W - 0.36, 0.065, 0.070, 0.010, { seg: 1, res: 0.45 });
  for (const y of [source.frontBumperY - 0.027, source.frontBumperY, source.frontBumperY + 0.027]) {
    plain(mats.STEEL, 0, y, front - 0.074, W * 0.32, 0.008, 0.008);
  }
  for (const side of [-1, 1]) {
    soft(mats.IVORY, side * W * 0.27, source.headlampY, front - 0.015, W * 0.16, 0.115, 0.030, 0.014, { seg: 1, res: 0.5 });
    soft(mats.TAIL, side * W * 0.27, source.tailLampY, rear + 0.015, W * 0.105, 0.115, 0.030, 0.012, { seg: 1, res: 0.5 });
    plain(mats.CREAM, side * W * 0.27, source.tailLampY - 0.092, rear + 0.015, W * 0.09, 0.012, 0.010);
  }
  // Front and rear registration plates are small, readable from the room camera.
  soft(mats.CREAM, 0, source.rearPlateY, rear + 0.016, 0.25, 0.058, 0.018, 0.007, { seg: 1, res: 0.5 });
  decal(mats.LABEL, 0, source.rearPlateY, rear + 0.027, 0.22, 0.046, '-z');
  if (source.school) {
    // The school bus has the original amber pair high on the front fascia.
    for (const side of [-1, 1]) soft(mats.AMBER, side * W * 0.298, 1.62319, source.frontWindow.z + 0.037, W * 0.080, 0.062, 0.030, 0.010, { seg: 1, res: 0.4 });
  }
}

function addSchoolDetails(mats, source, W, D) {
  const z = D / 2 - 0.31;
  // Two bonnet seams, catches, and a low intake live on the lower separate cab.
  for (const side of [-1, 1]) {
    plain(mats.STEEL, side * W * 0.20, 0.986, z - 0.02, 0.008, 0.010, 0.30);
    soft(mats.STEEL, side * W * 0.20, 0.934, z + 0.18, 0.022, 0.034, 0.040, 0.005, { seg: 1, res: 0.6 });
  }
  for (let i = 0; i < 3; i++) plain(mats.FRAME, 0, 0.614 + i * 0.024, D / 2 - 0.020, W * 0.25, 0.008, 0.009);
  decal(mats.LABEL, 0, 1.612, source.frontWindow.z + 0.044, 0.56, 0.080, '+z');
}

function addLockers(mats, source, W) {
  const bodySide = source.bodyBox.w / 2;
  for (const side of [-1, 1]) for (const [i, z] of source.lockerCenters.entries()) {
    const x = side * (bodySide + 0.014), outer = side * (bodySide + 0.027);
    plain(mats.CREAM, x, source.lockerY, z, 0.026, source.lockerH, source.lockerD);
    // Fitted dark seams keep each luggage door a separate original part.
    for (const dz of [-source.lockerD / 2 + 0.012, source.lockerD / 2 - 0.012]) plain(mats.FRAME, outer, source.lockerY, z + dz, 0.006, source.lockerH - 0.035, 0.010);
    for (const yy of [source.lockerY - source.lockerH / 2 + 0.014, source.lockerY + source.lockerH / 2 - 0.014]) plain(mats.FRAME, outer, yy, z, 0.006, 0.010, source.lockerD - 0.028);
    soft(mats.STEEL, outer + side * 0.003, source.lockerY + 0.034, z + source.lockerD * 0.26, 0.014, 0.028, 0.085, 0.005, { seg: 1, res: 0.6 });
    for (const yy of [source.lockerY - 0.072, source.lockerY + 0.072]) cylinder(mats.STEEL, outer + side * 0.003, yy, z - source.lockerD * 0.43, 0.010, 0.010, { axis: 'x', seg: 6, res: 1 });
    if (i === 0) decal(mats.LABEL, outer + side * 0.003, source.lockerY, z, 0.19, 0.052, side > 0 ? '+x' : '-x');
  }
}

function addRoofUnit(mats, source, H) {
  const u = source.roofUnit;
  soft(mats.IVORY, 0, H - u.h / 2, u.z, u.w, u.h, u.d, 0.022, { seg: 1, res: 0.55 });
  // Three top vents and four small mounting pads make the unit read as equipment.
  for (const x of [-0.16, 0, 0.16]) plain(mats.STEEL, x, H - 0.004, u.z, 0.018, 0.008, u.d * 0.68);
  for (const z of [u.z - u.d * 0.38, u.z + u.d * 0.38]) for (const x of [-u.w * 0.37, u.w * 0.37]) {
    cylinder(mats.STEEL, x, H - 0.012, z, 0.012, 0.008, { axis: 'y', seg: 6, res: 1 });
  }
}

function addCityDetails(mats, source, W, D) {
  // The flat front gets a destination board above the windscreen and a lower grille.
  decal(mats.LABEL, 0, source.frontWindow.y + source.frontWindow.h / 2 + 0.085, D / 2 - 0.015, 0.48, 0.070, '+z');
  for (const y of [0.475, 0.500, 0.525]) plain(mats.FRAME, 0, y, D / 2 - 0.050, W * 0.25, 0.008, 0.008);
  // Short marker lamps and body fasteners run along the original safety rail.
  for (const side of [-1, 1]) for (const z of [-1.54, 0.02, 1.54]) {
    cylinder(mats.STEEL, side * (source.bodyBox.w / 2 + 0.009), 0.82, z, 0.010, 0.010, { axis: 'x', seg: 6, res: 1 });
  }
}

async function texturesFor(source) {
  const paint = await paintTexture(PALETTE.white, { seed: 345, size: 96, chips: 1 });
  const glass = await drawing(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#fff"/><path d="M-18 96L49 0H65L-2 96Z" fill="#fff" opacity=".72"/><path d="M31 96L91 0H96L38 96Z" fill="#fff" opacity=".48"/><path d="M0 79H96" stroke="#f0f0ec" stroke-width="2"/></svg>',
    96,
    96,
  );
  const label = await labelTexture(
    [{ text: source.route, size: 40 }, { text: source.subroute, size: 26, color: '#4e4034' }],
    { width: 360, height: 120, paper: '#fff5d6', border: '#9e7652', out: [192, 64] },
  );
  return [paint, glass, label];
}

export default async function make(row) {
  const source = SOURCE[row.short];
  if (!source) throw new Error('Not a member of vehicle.bus bundle prp345: ' + row.short);
  const W = row.w, D = row.d, H = row.h;
  const mats = { BODY: 0, IVORY: 1, FRAME: 2, RUBBER: 3, STEEL: 4, GLASS: 5, TAIL: 6, AMBER: 7, CREAM: 8, LABEL: 9 };

  // The narrow chassis stays between the visible wheels, as in every original.
  soft(mats.FRAME, 0, source.chassis.y, 0, source.chassis.w, source.chassis.h, source.chassis.d, 0.022, { seg: 1, res: 0.65 });
  addWheels(mats, W, source);

  const body = source.bodyBox;
  soft(mats.BODY, 0, body.y, body.z, body.w, body.h, body.d, 0.035, { seg: 2, res: 0.60 });
  if (source.school) {
    // A separate, lower bonnet preserves the school-bus height step at the +z end.
    soft(mats.BODY, 0, 0.76087, 1.50849, 1.02971, 0.43961, 0.49597, 0.028, { seg: 2, res: 0.55 });
  }

  soft(mats.IVORY, 0, H - source.roof.h / 2, 0, source.roof.w, source.roof.h, source.roof.d, 0.018, { seg: 1, res: 0.62 });
  if (source.roofUnit) addRoofUnit(mats, source, H);

  for (const side of [-1, 1]) for (const z of source.windows.centers) {
    sideWindow(mats, side, body.w, source.windows.y, z, source.windows.h, source.windows.d);
  }
  if (source.sideDoor) sideDoor(mats, -1, body.w, source.sideDoor.centers, source.sideDoor.paneH, source.sideDoor.paneD, source.sideDoor.y, true);
  if (source.lockerCenters) addLockers(mats, source, W);

  // Side safety rails stay cream, on the same lower band as the originals.
  const railY = source.school ? 0.86795 : source.lockerCenters ? 0.84020 : 0.81675;
  for (const side of [-1, 1]) plain(mats.CREAM, side * (body.w / 2 + 0.011), railY, 0, 0.020, 0.065, source.school ? 2.97021 : 3.11054);

  frontWindow(mats, source.frontWindow.z, source.frontWindow.w, source.frontWindow.h, source.frontWindow.y, source.frontWindow.z);
  addMirrors(mats, W, D, H, source);
  addEnds(mats, row, source, W, D);
  if (source.school) addSchoolDetails(mats, source, W, D);
  if (source.lockerCenters) decal(mats.LABEL, 0, source.frontWindow.y + source.frontWindow.h / 2 + 0.075, D / 2 - 0.015, 0.48, 0.064, '+z');
  if (row.short === 'vehicle-bus-002') addCityDetails(mats, source, W, D);

  const materials = [
    { name: 'Original body paint', color: rgb(source.body), texture: 0 },
    { name: 'Original warm ivory roof and lamps', color: rgb(IVORY), texture: 0 },
    { name: 'Original deep blue frame', color: rgb(FRAME) },
    { name: 'Original charcoal tyres', color: rgb(RUBBER) },
    { name: 'Original metallic steel darkened for matte output', color: rgb(STEEL) },
    { name: 'Original opaque pale blue glazing', color: rgb(GLASS), texture: 1 },
    { name: 'Original red rear lamps', color: rgb(TAIL) },
    { name: 'Original school amber fascia lamps', color: rgb(SCHOOL_AMBER) },
    { name: 'Original cream rails, lockers, hubs and plates', color: rgb(CREAM) },
    { name: 'Korean route and service labels', texture: 2 },
  ];
  return { materials, textures: await texturesFor(source), bake: { rays: 32, far: 0.18, strength: 0.12 } };
}
