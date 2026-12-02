import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

// Linear COLOR_0 values read from each source GLB. The steel is reduced by
// (1 - metallicFactor) because refined materials are written with metallic 0.
const SOURCE = {
  'vehicle-delivery-van-001': {
    body: [0.1651321948, 0.6038273573, 0.6239603758, 1],
    bodyHalf: 0.544, wheelRadius: 0.2775, wheelX: 0.5435, tireWidth: 0.155,
    frontWheelZ: 0.828, rearWheelZ: -0.809, cargoRoof: 1.331058,
  },
  'vehicle-delivery-van-002': {
    body: [0.2158605009, 0.4735314846, 0.3139887154, 1],
    bodyHalf: 0.536, wheelRadius: 0.2735, wheelX: 0.5355, tireWidth: 0.153,
    frontWheelZ: 0.863, rearWheelZ: -0.845, cargoRoof: 1.498,
  },
  'vehicle-delivery-van-003': {
    body: [0.0886555836, 0.3467040658, 0.6307571530, 1],
    bodyHalf: 0.516, wheelRadius: 0.2635, wheelX: 0.5165, tireWidth: 0.147,
    frontWheelZ: 0.865, rearWheelZ: -0.847, cargoRoof: 1.264,
    ladder: [0.5840784311, 0.3139887154, 0.1247718185, 1],
  },
};

const STEEL = [0.1728747916, 0.2117649102, 0.2462363720, 1];
const COLOR = {
  tire: [0.0395462364, 0.0544802770, 0.0684781671, 1],
  dark: [0.0343398079, 0.0703600943, 0.1247718185, 1],
  ivory: [0.9046611786, 0.8631572127, 0.7605245113, 1],
  glass: [0.5583403707, 0.7758222222, 0.8227857351, 1],
  lamp: [1, 0.9386857152, 0.7379103899, 1],
  orange: [0.8307698965, 0.3762621284, 0.1384316087, 1],
  tail: [0.7991027236, 0.1529261470, 0.1169706658, 1],
};

const M = { body: 0, tire: 1, steel: 2, dark: 3, ivory: 4, glass: 5, lamp: 6, orange: 7, tail: 8, label: 9 };
const soft = (m, x, y, z, w, h, d, radius = 0.012, res = 0.38) => {
  if (Math.min(w, h, d) < 0.022) return box(m, x, y, z, w, h, d);
  return roundedBox(m, x, y, z, w, h, d, Math.min(radius, w * 0.28, h * 0.28, d * 0.28), { seg: 1, res });
};
const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);

function wheel(side, z, cfg) {
  const { wheelX, wheelRadius: r, tireWidth, wheelY } = cfg;
  const x = side * wheelX;
  cylinder(M.tire, x, wheelY, z, r, tireWidth, { axis: 'x', seg: 14, res: 0.12 });

  const faceX = x + side * (tireWidth / 2 - 0.004);
  cylinder(M.steel, faceX, wheelY, z, r * 0.60, 0.010, { axis: 'x', seg: 14, res: 0.12 });
  cylinder(M.dark, faceX + side * 0.004, wheelY, z, r * 0.48, 0.008, { axis: 'x', seg: 14, res: 0.12 });
  cylinder(M.ivory, faceX + side * 0.009, wheelY, z, r * 0.22, 0.010, { axis: 'x', seg: 12, res: 0.12 });
  cylinder(M.steel, faceX + side * 0.014, wheelY, z, r * 0.09, 0.008, { axis: 'x', seg: 10, res: 0.12 });
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    cylinder(M.ivory, faceX + side * 0.014, wheelY + Math.sin(a) * r * 0.38, z + Math.cos(a) * r * 0.38,
      0.007, 0.006, { axis: 'x', seg: 8, res: 0.1 });
  }
}

function addFront(row, cfg, bodyW, cabRoof) {
  const { d: D, w: W } = row;
  const half = bodyW / 2;
  const front = D / 2;
  const cabW = bodyW * 0.91;

  // Low, distinct bonnet and cab give the original van its step below the cargo roof.
  soft(M.body, 0, 0.655, front - 0.285, cabW, 0.22, 0.51, 0.035, 0.4);
  soft(M.body, 0, 0.795, 0.425, cabW * 0.96, 0.40, 0.59, 0.030, 0.42);
  soft(M.body, 0, cabRoof - 0.055, 0.485, cabW, 0.12, 0.48, 0.025, 0.36);

  // Sloped front windscreen, set in a painted frame; the original glass stays opaque and pale blue.
  const wx = [0, 0.965, 0.925];
  const frame = soft(M.body, 0, wx[1], wx[2], cabW * 0.88, 0.535, 0.038, 0.024, 0.3);
  transform(frame, { rotX: -36, about: [0, wx[1], wx[2]] });
  const pane = soft(M.glass, 0, wx[1] + 0.016, wx[2] + 0.025, cabW * 0.79, 0.435, 0.012, 0.018, 0.3);
  transform(pane, { rotX: -36, about: [0, wx[1] + 0.016, wx[2] + 0.025] });

  // Side cab glazing, door divisions and sturdy handles.
  for (const side of [-1, 1]) {
    const sx = side * (half + 0.006);
    soft(M.body, sx, 1.005, 0.515, 0.032, 0.365, 0.43, 0.012, 0.28);
    soft(M.glass, sx + side * 0.018, 1.012, 0.515, 0.010, 0.305, 0.365, 0.010, 0.25);
    flat(M.steel, side * (half + 0.021), 0.835, 0.215, 0.018, 0.022, 0.105);
    flat(M.ivory, side * (half + 0.031), 0.835, 0.215, 0.006, 0.007, 0.052);
    for (const y of [0.69, 0.90, 1.10]) {
      cylinder(M.steel, side * (half + 0.014), y, 0.275, 0.008, 0.006, { axis: 'x', seg: 8, res: 0.08 });
    }

    // Side mirror arm and housing stay within the catalog width.
    soft(M.steel, side * (half + (W / 2 - half) * 0.53), 1.015, 1.025,
      W / 2 - half - 0.045, 0.025, 0.035, 0.008, 0.22);
    soft(M.body, side * (W / 2 - 0.025), 1.045, 1.025, 0.050, 0.145, 0.17, 0.018, 0.22);
    soft(M.glass, side * (W / 2 - 0.004), 1.045, 1.025, 0.008, 0.105, 0.128, 0.012, 0.2);
    flat(M.steel, side * (half + 0.012), 0.76, 0.46, 0.010, 0.24, 0.012);
  }

  // Windshield wipers and a pair of small washer nozzles.
  for (const side of [-1, 1]) {
    const wiper = soft(M.dark, side * 0.17, 0.805, 1.016, 0.245, 0.010, 0.012, 0.004, 0.18);
    transform(wiper, { rotX: -36, about: [side * 0.17, wx[1], wx[2]] });
    soft(M.dark, side * 0.13, 0.70, front - 0.105, 0.025, 0.012, 0.012, 0.004, 0.15);
  }

  // Front fascia: grille slats, warm lamps, turn details, plate and a thin metal bumper.
  const faceZ = front - 0.045;
  soft(M.dark, 0, 0.565, faceZ, 0.43, 0.145, 0.028, 0.018, 0.25);
  for (let i = 0; i < 4; i++) {
    soft(M.steel, 0, 0.515 + i * 0.032, faceZ + 0.018, 0.36, 0.009, 0.008, 0.003, 0.16);
  }
  for (const side of [-1, 1]) {
    soft(M.ivory, side * bodyW * 0.315, 0.675, faceZ, 0.19, 0.115, 0.035, 0.018, 0.22);
    soft(M.lamp, side * bodyW * 0.315, 0.68, faceZ + 0.020, 0.145, 0.074, 0.012, 0.014, 0.2);
    soft(M.orange, side * bodyW * 0.405, 0.545, faceZ + 0.012, 0.055, 0.035, 0.012, 0.008, 0.18);
    cylinder(M.steel, side * bodyW * 0.45, 0.425, front - 0.006, 0.008, 0.006, { axis: 'z', seg: 8, res: 0.08 });
  }
  soft(M.ivory, 0, 0.475, front - 0.035, 0.30, 0.066, 0.014, 0.009, 0.18);
  decal(M.label, 0, 0.475, front - 0.025, 0.25, 0.048, '+z');
  soft(M.steel, 0, 0.407, front - 0.008, W * 0.76, 0.078, 0.048, 0.018, 0.3);
  soft(M.ivory, 0, 0.407, front - 0.005, W * 0.57, 0.018, 0.010, 0.005, 0.2);
}

function addCargo(row, cfg, bodyW, cargoRoof) {
  const { d: D } = row;
  const rear = -D / 2 + 0.065;
  const front = 0.20;
  const base = 0.525;
  const length = front - rear;
  const mid = (front + rear) / 2;
  const height = cargoRoof - base;

  // Tall cargo shell remains visibly separate from the lower forward cab.
  soft(M.body, 0, (cargoRoof + base) / 2, mid, bodyW, height, length, 0.038, 0.7);
  soft(M.body, 0, cargoRoof - 0.018, mid, bodyW + 0.018, 0.035, length - 0.055, 0.012, 0.45);

  for (const side of [-1, 1]) {
    const x = side * (bodyW / 2 + 0.009);
    // Original cream side locker/panel and its paired orange vertical marks.
    soft(M.body, x, 0.976, -0.285, 0.028, 0.445, 0.675, 0.018, 0.3);
    soft(M.ivory, x + side * 0.017, 0.976, -0.285, 0.018, 0.405, 0.625, 0.014, 0.26);
    for (const z of [-0.355, -0.205]) {
      soft(M.orange, x + side * 0.029, 0.976, z, 0.012, 0.295, 0.064, 0.008, 0.22);
      for (const y of [0.835, 1.115]) cylinder(M.steel, x + side * 0.029, y, z, 0.006, 0.006, { axis: 'x', seg: 8, res: 0.08 });
    }

    // Cargo sliding-door seams, three hinge plates, latch and a low bright rub strip.
    for (const z of [-0.77, 0.22]) flat(M.steel, x + side * 0.010, (cargoRoof + base) / 2, z, 0.012, cargoRoof - base - 0.06, 0.009);
    flat(M.steel, x + side * 0.018, 0.58, -0.25, 0.020, 0.035, 1.10);
    for (const y of [0.67, 0.88, 1.09]) {
      soft(M.steel, x + side * 0.020, y, -0.77, 0.025, 0.075, 0.035, 0.008, 0.18);
      cylinder(M.dark, x + side * 0.035, y, -0.77, 0.006, 0.006, { axis: 'x', seg: 8, res: 0.08 });
    }
    soft(M.steel, x + side * 0.025, 0.84, 0.07, 0.020, 0.075, 0.10, 0.008, 0.2);
    soft(M.ivory, x + side * 0.038, 0.84, 0.07, 0.008, 0.045, 0.052, 0.004, 0.16);

    // Small Korean fleet mark near the rear of each cargo side.
    soft(M.ivory, side * (bodyW / 2 + 0.014), 1.145, -1.00, 0.018, 0.105, 0.285, 0.009, 0.22);
    decal(M.label, side * (bodyW / 2 + 0.026), 1.145, -1.00, 0.245, 0.075, side > 0 ? '+x' : '-x');
  }

  // Warm ivory rear double doors on the negative-z end, with center seam and real hardware.
  const back = -D / 2 + 0.048;
  const doorY = (cargoRoof + 0.565) / 2;
  const doorH = cargoRoof - 0.565;
  for (const side of [-1, 1]) {
    soft(M.ivory, side * bodyW * 0.235, doorY, back, bodyW * 0.455, doorH, 0.030, 0.016, 0.35);
    for (const y of [0.66, cargoRoof - 0.12]) {
      soft(M.steel, side * (bodyW * 0.425), y, back - 0.022, 0.040, 0.075, 0.014, 0.007, 0.18);
      cylinder(M.dark, side * (bodyW * 0.425), y, back - 0.033, 0.006, 0.006, { axis: 'z', seg: 8, res: 0.08 });
    }
    soft(M.steel, side * 0.10, 0.94, back - 0.023, 0.034, 0.205, 0.015, 0.008, 0.18);
    soft(M.ivory, side * 0.10, 0.94, back - 0.034, 0.014, 0.142, 0.008, 0.004, 0.16);
    soft(M.tail, side * (bodyW * 0.43), 0.54, back - 0.018, 0.105, 0.145, 0.032, 0.015, 0.2);
    soft(M.lamp, side * (bodyW * 0.43), 0.59, back - 0.038, 0.060, 0.036, 0.010, 0.006, 0.16);
  }
  flat(M.steel, 0, doorY, back - 0.022, 0.012, doorH - 0.04, 0.010);
  soft(M.ivory, 0, 0.47, back - 0.018, 0.275, 0.068, 0.018, 0.008, 0.18);
  decal(M.label, 0, 0.47, back - 0.007, 0.235, 0.046, '-z');

  // Front and rear bumper bars stay thin; only the chassis line is visible below the body.
  soft(M.steel, 0, 0.405, D / 2 - 0.022, row.w * 0.77, 0.075, 0.044, 0.016, 0.3);
  soft(M.steel, 0, 0.405, -D / 2 + 0.022, row.w * 0.77, 0.075, 0.044, 0.016, 0.3);
  soft(M.ivory, 0, 0.408, D / 2 - 0.050, row.w * 0.56, 0.018, 0.010, 0.005, 0.18);
  soft(M.ivory, 0, 0.408, -D / 2 + 0.050, row.w * 0.56, 0.018, 0.010, 0.005, 0.18);
}

function addRoofRack(row, cfg) {
  const H = row.h;
  const front = 0.483, rear = -0.971;
  const railY = H - 0.018;
  // Grey mounting bridges sit on the painted roof; the original brown ladder stays on top.
  for (const z of [-0.69, 0.20]) {
    soft(M.steel, 0, cfg.cargoRoof + 0.038, z, 0.88, 0.065, 0.12, 0.012, 0.22);
    for (const side of [-1, 1]) {
      soft(M.steel, side * 0.33, (cfg.cargoRoof + railY) / 2, z, 0.045, railY - cfg.cargoRoof, 0.045, 0.010, 0.2);
    }
  }
  const railZ = (front + rear) / 2;
  const railD = front - rear;
  for (const x of [-0.282, 0.282]) {
    soft(M.orange, x, railY, railZ, 0.040, 0.036, railD, 0.012, 0.2);
    flat(M.steel, x, railY - 0.026, railZ, 0.014, 0.012, railD - 0.08);
  }
  for (let i = 0; i < 9; i++) {
    const z = rear + 0.092 + i * ((railD - 0.184) / 8);
    soft(M.orange, 0, railY, z, 0.525, 0.030, 0.034, 0.010, 0.18);
    for (const side of [-1, 1]) cylinder(M.steel, side * 0.252, railY - 0.018, z, 0.006, 0.006, { axis: 'x', seg: 8, res: 0.08 });
  }
}

function addRefrigerationUnit(row, cfg) {
  const bottom = cfg.cargoRoof;
  const H = row.h;
  const unitH = H - bottom;
  const y = bottom + unitH / 2;
  const z = -0.45;
  const unitW = 0.732, unitD = 0.601;
  soft(M.ivory, 0, y, z, unitW, unitH, unitD, 0.036, 0.30);

  // Condenser grille points toward the original driver end (+z), with five louvers.
  soft(M.steel, 0, y, z + unitD / 2 + 0.006, unitW * 0.71, unitH * 0.56, 0.016, 0.012, 0.22);
  soft(M.dark, 0, y, z + unitD / 2 + 0.016, unitW * 0.61, unitH * 0.40, 0.010, 0.008, 0.18);
  for (let i = 0; i < 5; i++) {
    soft(M.steel, 0, y - unitH * 0.19 + i * unitH * 0.095, z + unitD / 2 + 0.023,
      unitW * 0.55, 0.008, 0.008, 0.003, 0.15);
  }
  // Side vents, back service cover and four fasteners make the roof unit read as refrigeration equipment.
  for (const side of [-1, 1]) {
    soft(M.steel, side * (unitW / 2 + 0.006), y, z - unitD * 0.08, 0.012, unitH * 0.45, unitD * 0.54, 0.006, 0.20);
    for (let i = 0; i < 4; i++) {
      soft(M.ivory, side * (unitW / 2 + 0.015), y - unitH * 0.17 + i * unitH * 0.105, z - unitD * 0.08,
        0.010, 0.009, unitD * 0.38, 0.003, 0.14);
    }
    for (const dz of [-0.20, 0.20]) cylinder(M.steel, side * (unitW / 2 + 0.010), y + unitH * 0.34, z + dz,
      0.007, 0.006, { axis: 'x', seg: 8, res: 0.08 });
  }
  soft(M.steel, 0, y, z - unitD / 2 - 0.006, unitW * 0.55, unitH * 0.46, 0.014, 0.012, 0.2);
}

export default async function make(row) {
  const cfg = SOURCE[row.short];
  if (!cfg) throw new Error(`Unknown PRP346 delivery van ${row.short}`);
  const { w: W, d: D, h: H } = row;
  const bodyW = cfg.bodyHalf * 2;
  const bodyRoof = cfg.cargoRoof;
  const cabRoof = row.short === 'vehicle-delivery-van-001' ? 1.225
    : row.short === 'vehicle-delivery-van-002' ? 1.245 : 1.205;
  const wheelY = cfg.wheelRadius;

  const materials = [
    { name: 'Original painted van body', color: cfg.body },
    { name: 'Original blue-black rubber', color: COLOR.tire },
    { name: 'Original steel, metallic adjusted', color: STEEL },
    { name: 'Original deep grille and seals', color: COLOR.dark },
    { name: 'Original warm ivory', color: COLOR.ivory },
    { name: 'Original pale blue glazing', color: COLOR.glass },
    { name: 'Original warm headlamp lens', color: COLOR.lamp },
    { name: 'Original orange locker marks', color: COLOR.orange },
    { name: 'Original rear lamp red', color: COLOR.tail },
    { name: 'Korean parcel-fleet label', color: [1, 1, 1, 1], texture: 0 },
  ];
  const badge = await labelTexture([{ text: '택배', size: 30, color: '#243746' }], {
    width: 256, height: 96, paper: '#f6eedc', border: '#76858a', radius: 12, out: [256, 96],
  });

  // Thin chassis and four source-sized tyres retain the original high, visible wheel stance.
  soft(M.dark, 0, 0.315, 0, bodyW * 0.76, 0.026, D - 0.25, 0.009, 0.35);
  for (const z of [cfg.rearWheelZ, cfg.frontWheelZ]) {
    cylinder(M.steel, 0, wheelY, z, 0.022, bodyW * 0.93, { axis: 'x', seg: 10, res: 0.10 });
  }

  addCargo(row, cfg, bodyW, bodyRoof);
  addFront(row, cfg, bodyW, cabRoof);
  for (const side of [-1, 1]) for (const z of [cfg.rearWheelZ, cfg.frontWheelZ]) wheel(side, z, { ...cfg, wheelY });

  // Slim roof seams and four low bolts add finish without changing the roof step.
  for (const side of [-1, 1]) {
    flat(M.steel, side * (bodyW * 0.38), bodyRoof + 0.004, -0.48, 0.012, 0.008, 0.92);
    for (const z of [-1.17, 0.02]) cylinder(M.steel, side * (bodyW * 0.44), bodyRoof - 0.002, z, 0.008, 0.006, { axis: 'y', seg: 8, res: 0.08 });
  }

  if (cfg.ladder) addRoofRack(row, cfg);
  if (row.short === 'vehicle-delivery-van-002') addRefrigerationUnit(row, cfg);

  return { materials, textures: [badge], bake: { rays: 48, far: 0.30, strength: 0.12 } };
}
