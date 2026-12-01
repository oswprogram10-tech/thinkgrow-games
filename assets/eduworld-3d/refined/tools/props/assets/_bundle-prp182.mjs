import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

// Each pigment below is read from this bundle's source GLB COLOR_0 values.
const BODY = {
  'v96-camper-van-001-v1': [0.4507857859, 0.5972017646, 0.6444796920, 1],
  'v96-camper-van-002-v1': [0.5457244515, 0.6172065735, 0.3967552185, 1],
  'v96-camper-van-003-v1': [0.6866853237, 0.5028864741, 0.5775804520, 1],
  'v96-highroof-refrigerated-van-001-v1': [0.4507857859, 0.5972017646, 0.6444796920, 1],
  'v96-highroof-refrigerated-van-002-v1': [0.5457244515, 0.6172065735, 0.3967552185, 1],
  'v96-highroof-refrigerated-van-003-v1': [0.6866853237, 0.5028864741, 0.5775804520, 1],
};

const SOURCE = {
  chassis: [0.1247718185, 0.1651321948, 0.1946178377, 1],
  rubber: [0.1169706658, 0.1844749898, 0.2269658744, 1],
  steel: [0.3324515224, 0.4072402120, 0.4396571815, 1],
  dark: [0.0343398079, 0.0703600943, 0.1247718185, 1],
  ivory: [0.8549926281, 0.8069522381, 0.6866853237, 1],
  trim: [0.9046611786, 0.8631572127, 0.7605245113, 1],
  glass: [0.5583403707, 0.7758222222, 0.8227857351, 1],
  tail: [0.6583748460, 0.3467040658, 0.3185467720, 1],
  lamp: [1.0000000000, 0.8713670969, 0.5457244515, 1],
};

const M = { body: 0, chassis: 1, steel: 2, rubber: 3, dark: 4, ivory: 5, trim: 6, glass: 7, tail: 8, lamp: 9, label: 10 };
const mat = (name, color, texture) => ({ name, color, ...(texture === undefined ? {} : { texture }) });
const rb = (m, x, y, z, w, h, d, r = 0.008, opt = {}) => {
  if (r >= 0.025 && Math.max(w, h, d) >= 0.85) return roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 0.95, ...opt });
  return box(m, x, y, z, w, h, d);
};
const bx = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const screw = (m, x, y, z, axis = 'z', radius = 0.009, len = 0.009) => {
  const dim = axis === 'x' ? [len, radius * 2, radius * 2] : axis === 'y' ? [radius * 2, len, radius * 2] : [radius * 2, radius * 2, len];
  return box(m, x, y, z, ...dim);
};

const WHEEL_Y = 0.2388573384845468;
const WHEEL_RADIUS = 0.245;

function wheelSet(side, wz, Mx, wheelY = WHEEL_Y) {
  const x = side * 0.53, width = 0.13;
  // The fourteen-sided source tyre has a flat contact patch at exactly y = 0.
  const tyre = cylinder(Mx.chassis, x, wheelY, wz, WHEEL_RADIUS, width, { axis: 'x', seg: 14, res: 0.2 });
  transform(tyre, { rotX: 90, about: [x, wheelY, wz] });

  // The outside wheel face has an ivory hub, a fine ring and five source-style spokes.
  const face = side, fx = x + face * (width / 2 + 0.004);
  cylinder(Mx.steel, fx, wheelY, wz, 0.166, 0.008, { axis: 'x', seg: 14, res: 0.2 });
  cylinder(Mx.ivory, fx + face * 0.007, wheelY, wz, 0.147, 0.012, { axis: 'x', seg: 14, res: 0.2 });
  cylinder(Mx.steel, fx + face * 0.020, wheelY, wz, 0.037, 0.012, { axis: 'x', seg: 10, res: 0.2 });
  for (let i = 0; i < 5; i++) {
    const a = i * 72;
    const sp = bx(Mx.steel, fx + face * 0.020, wheelY, wz + 0.082, 0.006, 0.025, 0.125);
    transform(sp, { rotX: a, about: [fx + face * 0.020, wheelY, wz] });
  }

}

function archedLowerBody(W, D, wheelZ, Mx) {
  const low = 0.3638573384845468, top = 0.60, radius = 0.262;
  const start = -D / 2 + 0.0675, end = D / 2 - 0.067;
  const angle = Math.asin((low - WHEEL_Y) / radius);
  const profile = [[start, low]];
  for (const wz of [-wheelZ, wheelZ]) {
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI - angle - ((Math.PI - 2 * angle) * i) / 8;
      profile.push([wz + Math.cos(a) * radius, WHEEL_Y + Math.sin(a) * radius]);
    }
  }
  profile.push([end, low]);

  // A single painted lower shell with real openings through it, rather than a dark wheel-covering block.
  const part = { material: Mx.body, positions: [], normals: [], uvs: [], indices: [] };
  const quad = (points, normal) => {
    const base = part.positions.length / 3;
    for (const p of points) {
      part.positions.push(...p); part.normals.push(...normal); part.uvs.push(p[2], p[1]);
    }
    part.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const half = W / 2;
  for (let i = 0; i < profile.length - 1; i++) {
    const [z0, y0] = profile[i], [z1, y1] = profile[i + 1];
    quad([[half, y0, z0], [half, top, z0], [half, top, z1], [half, y1, z1]], [1, 0, 0]);
    quad([[-half, y1, z1], [-half, top, z1], [-half, top, z0], [-half, y0, z0]], [-1, 0, 0]);
    const length = Math.hypot(z1 - z0, y1 - y0);
    quad([[-half, y0, z0], [half, y0, z0], [half, y1, z1], [-half, y1, z1]], [0, -(z1 - z0) / length, (y1 - y0) / length]);
  }
  quad([[-half, low, start], [-half, top, start], [half, top, start], [half, low, start]], [0, 0, -1]);
  quad([[half, low, end], [half, top, end], [-half, top, end], [-half, low, end]], [0, 0, 1]);
  part.box = { min: [-half, low, start], max: [half, top, end] };
  allParts().push(part);

  // The thin inboard chassis and axles are clear of the wheel arches and well above the floor.
  bx(Mx.chassis, 0, 0.365, 0, W - 0.48, 0.022, D - 0.20);
  for (const wz of [-wheelZ, wheelZ]) bx(Mx.steel, 0, WHEEL_Y, wz, 1.06, 0.035, 0.035);
}

function sidePlate(sign, x, y, z, w, h, d, material, radius = 0.003) {
  return rb(material, sign * x, y, z, w, h, d, radius, { res: 0.35 });
}

function addCab(W, D, Mx) {
  const front = -D / 2 + 0.09;
  const glassZ = front + 0.14;

  // Low bonnet, roof and three slim cab pillars leave the windscreen genuinely open.
  rb(Mx.body, 0, 0.78, front + 0.37, 1.17, 0.62, 0.77, 0.045, { res: 0.65 });
  rb(Mx.body, 0, 1.55, -0.75, 1.15, 0.16, 0.57, 0.035, { res: 0.65 });
  for (const s of [-1, 1]) {
    rb(Mx.body, s * 0.555, 1.33, -1.02, 0.065, 0.52, 0.08, 0.018, { res: 0.4 });
    rb(Mx.body, s * 0.555, 1.31, -0.54, 0.065, 0.50, 0.08, 0.018, { res: 0.4 });
    rb(Mx.body, s * 0.555, 0.80, -0.78, 0.07, 0.63, 0.48, 0.018, { res: 0.45 });
  }
  rb(Mx.body, 0, 1.30, -0.50, 1.12, 0.49, 0.06, 0.018, { res: 0.45 });

  // Windshield follows the source's sloped, front-facing cabin glass at the negative-z end.
  const angle = 22;
  for (const [m, z, w, h, depth, r] of [
    [Mx.steel, glassZ, 1.045, 0.685, 0.038, 0.035],
    [Mx.body, glassZ - 0.024, 0.984, 0.625, 0.025, 0.027],
    [Mx.glass, glassZ - 0.043, 0.898, 0.535, 0.014, 0.022],
  ]) {
    const p = rb(m, 0, 1.31, z, w, h, depth, r, { res: 0.65 });
    transform(p, { rotX: angle, about: [0, 1.31, z] });
  }

  // Twin wipers sit low on the glass, plus the rear-view mirror on each side.
  for (const s of [-1, 1]) {
    const wiper = bx(Mx.dark, s * 0.20, 1.095, glassZ - 0.098, 0.32, 0.012, 0.012);
    transform(wiper, { rotX: angle, about: [s * 0.20, 1.31, glassZ - 0.043] });

    const sideX = s * 0.59;
    sidePlate(s, 0.59, 1.34, -0.78, 0.025, 0.39, 0.38, Mx.steel, 0.012);
    sidePlate(s, 0.59, 1.34, -0.78, 0.016, 0.32, 0.31, Mx.glass, 0.010);
    rb(Mx.body, s * 0.603, 1.03, -0.77, 0.018, 0.028, 0.11, 0.007, { res: 0.3 });
    rb(Mx.steel, s * 0.608, 1.18, -1.13, 0.055, 0.026, 0.15, 0.009, { res: 0.3 });
    rb(Mx.body, s * 0.635, 1.24, -1.14, 0.025, 0.13, 0.12, 0.014, { res: 0.35 });
    rb(Mx.glass, s * 0.649, 1.24, -1.14, 0.009, 0.087, 0.078, 0.009, { res: 0.25 });
    // Door handle and three small hinge caps on the cab door seam.
    rb(Mx.steel, s * 0.614, 0.91, -0.59, 0.018, 0.026, 0.105, 0.008, { res: 0.25 });
    for (const y of [0.69, 0.88, 1.04]) screw(Mx.ivory, s * 0.612, y, -0.49, 'x', 0.007, 0.006);
  }
}

function addCampRoofRack(W, bodyTop, H, version, Mx) {
  const roofZ = 0.21;
  const frontZ = -0.76;
  const rearZ = 1.17 + (version === 1 ? 0 : (version === 2 ? 0.08 : 0.16));
  const sideX = 0.47;
  const railY = H - 0.009;
  const rail = (x, z, w, h, d) => rb(Mx.steel, x, railY, z, w, h, d, 0.009, { res: 0.4 });

  // Four corner stanchions tie the slim rack into the ivory roof.
  for (const s of [-1, 1]) for (const z of [frontZ, rearZ]) {
    const postH = Math.max(0.035, H - bodyTop - 0.018);
    rb(Mx.steel, s * sideX, (bodyTop + H - 0.018) / 2, z, 0.018, postH, 0.018, 0.007, { res: 0.35 });
  }
  for (const s of [-1, 1]) rail(s * sideX, (frontZ + rearZ) / 2, 0.018, 0.018, rearZ - frontZ);
  rail(0, frontZ, sideX * 2, 0.018, 0.018);
  rail(0, rearZ, sideX * 2, 0.018, 0.018);

  const crossbars = version === 1 ? [-0.34, 0.38] : version === 2 ? [-0.43, 0.04, 0.52] : [-0.49, -0.10, 0.28, 0.64];
  for (const z of crossbars) rail(0, z, sideX * 2 - 0.035, 0.018, 0.024);

  if (version === 2) {
    // Reinforced carry rails and neat tie-down ears, as on the extended trim.
    for (const s of [-1, 1]) {
      rail(s * 0.34, (frontZ + rearZ) / 2, 0.014, 0.014, rearZ - frontZ - 0.12);
      for (const z of [-0.43, 0.52]) rb(Mx.dark, s * 0.34, H - 0.035, z, 0.045, 0.012, 0.05, 0.006, { res: 0.25 });
    }
  }
  if (version === 3) {
    // Multi-stop rack: a second narrow upper outline above four evenly-spaced cargo bars.
    for (const s of [-1, 1]) rail(s * 0.31, 0.08, 0.014, 0.014, 1.42);
    for (const x of [-0.35, 0.35]) screw(Mx.dark, x, H - 0.025, -0.56, 'y', 0.008, 0.007);
  }
}

function addRefrigerationUnit(H, Mx) {
  const xw = 0.52, y = H - 0.108, z = -0.66;
  rb(Mx.ivory, 0, y, z, xw, 0.216, 0.43, 0.035, { res: 0.4 });
  // Front condenser grille and its four inset louvers face the driver end (-z).
  rb(Mx.steel, 0, y + 0.006, z - 0.221, 0.37, 0.115, 0.015, 0.012, { res: 0.3 });
  rb(Mx.dark, 0, y + 0.006, z - 0.231, 0.32, 0.075, 0.008, 0.008, { res: 0.25 });
  for (let i = 0; i < 4; i++) rb(Mx.ivory, 0, y - 0.019 + i * 0.017, z - 0.237, 0.29, 0.006, 0.006, 0.002, { res: 0.2 });
  // A rear service panel and paired side ventilation slots add refrigeration-specific cues.
  rb(Mx.steel, 0, y, z + 0.222, 0.28, 0.10, 0.012, 0.01, { res: 0.3 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) rb(Mx.steel, s * (xw / 2 - 0.008), y - 0.047 + i * 0.022, z + 0.014, 0.012, 0.008, 0.22, 0.003, { res: 0.2 });
    for (const zf of [z - 0.12, z + 0.12]) screw(Mx.trim, s * 0.258, y + 0.073, zf, 'x', 0.007, 0.006);
  }
}

function addCargoSides(W, D, top, start, end, version, camper, Mx, labelIndex) {
  const outerX = W / 2 - 0.008;
  const midZ = (start + end) / 2;
  const labelMat = Mx.label;

  for (const s of [-1, 1]) {
    // Ivory lower rub strip, formed cargo ribs, and a dark sill edge.
    rb(Mx.ivory, s * outerX, 0.56, midZ, 0.015, 0.038, end - start - 0.10, 0.006, { res: 0.35 });
    rb(Mx.steel, s * outerX, 0.53, midZ, 0.012, 0.018, end - start - 0.14, 0.004, { res: 0.3 });
    const ribs = version === 3 ? [-0.27, 0.34, 0.94] : [-0.12, 0.77];
    for (const z of ribs) {
      if (z <= start + 0.08 || z >= end - 0.08) continue;
      rb(Mx.trim, s * outerX, (top + 0.50) / 2, z, 0.012, top - 0.50, 0.022, 0.006, { res: 0.35 });
    }

    // A side sliding door is outlined without recolouring its painted skin.
    const doorFront = camper ? -0.13 : -0.03;
    const doorRear = Math.min(end - 0.14, 0.91 + (version - 1) * 0.10);
    bx(Mx.steel, s * (W / 2 - 0.018), 1.00, doorFront, 0.012, 0.018, 0.02);
    bx(Mx.steel, s * (W / 2 - 0.018), 1.00, doorRear, 0.012, 0.018, 0.02);
    bx(Mx.steel, s * (W / 2 - 0.018), top - 0.11, (doorFront + doorRear) / 2, 0.012, 0.016, doorRear - doorFront);

    if (camper) {
      // Three individually framed, opaque blue side windows keep the camper's original glazed layout.
      const panes = version === 1 ? [0.10, 0.51, 0.92] : version === 2 ? [0.02, 0.50, 0.99] : [-0.06, 0.47, 1.00];
      for (let i = 0; i < panes.length; i++) {
        const z = panes[i], wy = 1.28;
        sidePlate(s, W / 2 - 0.009, wy, z, 0.018, 0.43, 0.35, Mx.steel, 0.012);
        sidePlate(s, W / 2 - 0.008, wy, z, 0.012, 0.35, 0.275, Mx.glass, 0.01);
        rb(Mx.ivory, s * outerX, wy - 0.247, z, 0.014, 0.012, 0.28, 0.003, { res: 0.3 });
      }
    } else {
      // Refrigerated cargo sides stay opaque; the narrow rows read as insulated panel joints.
      for (const y of [0.72, 0.78]) {
        for (const z of [doorFront + 0.10, doorRear - 0.12]) rb(Mx.steel, s * (W / 2 - 0.012), y, z, 0.012, 0.009, 0.11, 0.003, { res: 0.2 });
      }
      rb(Mx.ivory, s * (W / 2 - 0.008), 0.84, Math.min(end - 0.3, 0.93), 0.012, 0.09, 0.27, 0.008, { res: 0.3 });
      rb(Mx.steel, s * (W / 2 - 0.014), 0.84, Math.min(end - 0.3, 0.93), 0.012, 0.055, 0.21, 0.006, { res: 0.3 });
    }

    // Handle, lock escutcheon, and under-door running board on each side.
    rb(Mx.steel, s * (W / 2 - 0.012), 0.82, doorRear - 0.08, 0.018, 0.105, 0.024, 0.007, { res: 0.25 });
    bx(Mx.ivory, s * (W / 2 - 0.004), 0.82, doorRear - 0.08, 0.008, 0.066, 0.008);
    screw(Mx.dark, s * (W / 2 - 0.007), 0.82, doorRear - 0.08, 'x', 0.009, 0.007);
    rb(Mx.steel, s * (W / 2 - 0.10), 0.34, -0.12, 0.15, 0.055, 0.71, 0.015, { res: 0.35 });
    for (const z of [-0.25, 0.30]) rb(Mx.steel, s * (W / 2 - 0.075), 0.30, z, 0.09, 0.018, 0.012, 0.004, { res: 0.25 });

    // A small paper fleet/usage badge is a texture decal rather than a new paint colour.
    decal(labelMat, s * (W / 2), 0.94, Math.min(end - 0.22, 0.78), 0.24, 0.12, s > 0 ? '+x' : '-x');
  }
}

function addEnds(W, D, top, start, end, Mx) {
  const front = -D / 2, rear = D / 2;
  // Deep, rounded front and rear bumpers retain the two distinct ends.
  rb(Mx.steel, 0, 0.285, front + 0.028, W - 0.035, 0.13, 0.056, 0.022, { res: 0.4 });
  rb(Mx.steel, 0, 0.285, rear - 0.028, W - 0.035, 0.13, 0.056, 0.022, { res: 0.4 });
  rb(Mx.ivory, 0, 0.373, front + 0.047, W - 0.16, 0.025, 0.018, 0.006, { res: 0.3 });
  rb(Mx.ivory, 0, 0.373, rear - 0.047, W - 0.16, 0.025, 0.018, 0.006, { res: 0.3 });

  // Front grille, horizontal slats, cream lamps, and small amber turn signals at -z.
  rb(Mx.dark, 0, 0.80, front + 0.12, 0.48, 0.17, 0.025, 0.018, { res: 0.3 });
  for (let i = 0; i < 4; i++) rb(Mx.steel, 0, 0.744 + i * 0.037, front + 0.101, 0.40, 0.012, 0.014, 0.004, { res: 0.25 });
  for (const s of [-1, 1]) {
    rb(Mx.steel, s * 0.39, 0.84, front + 0.115, 0.17, 0.11, 0.045, 0.018, { res: 0.3 });
    rb(Mx.lamp, s * 0.39, 0.84, front + 0.088, 0.135, 0.076, 0.012, 0.015, { res: 0.25 });
    screw(Mx.steel, s * 0.57, 0.27, front + 0.006, 'z', 0.007, 0.006);
  }
  rb(Mx.ivory, 0, 0.52, front + 0.085, 0.28, 0.055, 0.014, 0.01, { res: 0.25 });

  // Rear twin doors: center seam, recessed pull handles, hinge straps and red tail lamps at +z.
  const backZ = rear - 0.067;
  rb(Mx.body, 0, (top + 0.52) / 2, backZ, W - 0.08, top - 0.52, 0.023, 0.022, { res: 0.5 });
  bx(Mx.steel, 0, (top + 0.56) / 2, backZ + 0.014, 0.014, top - 0.60, 0.008);
  for (const s of [-1, 1]) {
    for (const y of [0.70, top - 0.10]) {
      rb(Mx.steel, s * (W / 2 - 0.085), y, backZ + 0.017, 0.042, 0.09, 0.012, 0.008, { res: 0.25 });
    }
    rb(Mx.steel, s * 0.11, 0.96, backZ + 0.018, 0.035, 0.20, 0.012, 0.008, { res: 0.25 });
    rb(Mx.ivory, s * 0.11, 0.96, backZ + 0.027, 0.015, 0.14, 0.006, 0.004, { res: 0.2 });
    rb(Mx.tail, s * 0.47, 0.46, rear - 0.025, 0.12, 0.13, 0.022, 0.016, { res: 0.3 });
    screw(Mx.steel, s * 0.51, 0.31, rear - 0.012, 'z', 0.007, 0.006);
  }
  // A short cream fleet plate sits between the rear lights.
  rb(Mx.trim, 0, 0.47, rear - 0.012, 0.25, 0.075, 0.012, 0.008, { res: 0.25 });
  decal(Mx.label, 0, 0.47, rear - 0.004, 0.22, 0.055, '+z');
}

export default async function make(row) {
  const short = row.short;
  const W = row.w, D = row.d, H = row.h;
  const bodyColor = BODY[short];
  if (!bodyColor) throw new Error(`Unknown PRP182 van ${short}`);
  const isCamper = short.startsWith('v96-camper-van-');
  const version = short.endsWith('-001-v1') ? 1 : short.endsWith('-002-v1') ? 2 : 3;
  const Mx = { ...M };
  const decalText = await labelTexture([{ text: isCamper ? '캠핑 장비' : '신선 배송', size: 34 }], {
    width: 320, height: 112, paper: '#f5ecd5', border: '#82989b', radius: 13, out: [256, 88],
  });
  const materials = [
    mat('Original painted body', bodyColor),
    mat('Original blue-grey lower chassis', SOURCE.chassis),
    mat('Original muted steel', SOURCE.steel),
    mat('Original blue-black rubber', SOURCE.rubber),
    mat('Original deep grille and tyre tread', SOURCE.dark),
    mat('Original warm ivory', SOURCE.ivory),
    mat('Original pale ivory trim', SOURCE.trim),
    mat('Original opaque blue glazing', SOURCE.glass),
    mat('Original rear lamp red', SOURCE.tail),
    mat('Original warm headlamp', SOURCE.lamp),
    mat('Printed Korean fleet badge', [1, 1, 1, 1], 0),
  ];

  const cargoTop = H - (isCamper ? 0.11704 : 0.20004);
  const start = -0.50;
  const end = D / 2 - 0.067;
  const depth = end - start;
  const cargoZ = (end + start) / 2;

  const wheelZ = version === 1 ? 0.912 : version === 2 ? 0.9568 : 1.0016;
  archedLowerBody(W, D, wheelZ, Mx);
  rb(Mx.body, 0, (cargoTop + 0.53) / 2, cargoZ, W, cargoTop - 0.53, depth, 0.045, { res: 0.95 });
  rb(Mx.ivory, 0, cargoTop - 0.012, cargoZ, W - 0.055, 0.040, depth - 0.055, 0.018, { res: 0.55 });

  addCab(W, D, Mx);
  addCargoSides(W, D, cargoTop, start, end, version, isCamper, Mx, Mx.label);
  addEnds(W, D, cargoTop, start, end, Mx);

  for (const s of [-1, 1]) for (const z of [-wheelZ, wheelZ]) wheelSet(s, z, Mx);

  if (isCamper) addCampRoofRack(W, cargoTop, H, version, Mx);
  else addRefrigerationUnit(H, Mx);

  return { materials, textures: [decalText], bake: { rays: 48, far: 0.42, strength: 0.28 } };
}
