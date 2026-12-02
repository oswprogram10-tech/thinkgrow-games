// Three related delivery trucks: the separate cabs, cargo silhouettes, wheel
// positions, and each model's own paint colours follow the source vehicles.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const steelFromOriginal = [88, 104, 120].map((v) => v * (1 - 0.48));

function rb(mat, x, y, z, w, h, d, r = 0.012) {
  // Small hardware stays economical; principal body shells use soft() below.
  return box(mat, x, y, z, w, h, d);
}
function soft(mat, x, y, z, w, h, d, r = 0.018) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 2.4, uv: 1 });
}
function bx(mat, x, y, z, w, h, d) { return box(mat, x, y, z, w, h, d); }
function cy(mat, x, y, z, radius, length, axis = 'y', seg = 8, bevel = 0) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg, bevel, caps: true, res: 0.6, uv: 0.8 });
}

function makeMaterials(row) {
  const isBoxTruck = row.short.endsWith('-002');
  const body = isBoxTruck ? [24, 88, 160] : row.short.endsWith('-003') ? [208, 96, 32] : [56, 120, 80];
  return {
    body,
    cargo: isBoxTruck ? [232, 224, 192] : body,
    wood: [152, 80, 32],
    materials: [
      { name: 'Original near-black rubber', color: rgb([8, 16, 16]) },
      { name: 'Original truck paint', color: rgb(body) },
      { name: 'Original ivory cargo paint', color: rgb(isBoxTruck ? [232, 224, 192] : body) },
      { name: 'Original warm brown trim and cargo wood', color: rgb([152, 80, 32]) },
      { name: 'Original metallic steel adjusted for metallic 0.48', color: rgb(steelFromOriginal) },
      { name: 'Original dark grille and detail paint', color: rgb([8, 16, 32]) },
      { name: 'Original pale cyan glazing', color: rgb([144, 200, 208]) },
      { name: 'Original warm ivory lamps and fittings', color: rgb([255, 240, 192]) },
      { name: 'Original red rear lamps', color: rgb([200, 40, 32]) },
      { name: 'Korean fleet and cargo labels', texture: 0, color: [1, 1, 1, 1] },
    ],
  };
}

async function labelTexture(row) {
  const isBoxTruck = row.short.endsWith('-002');
  const isDump = row.short.endsWith('-003');
  const text = isBoxTruck ? '한빛 물류' : isDump ? '덤프트럭' : '화물 운송';
  const accent = isBoxTruck ? '#1858a0' : isDump ? '#985020' : '#387850';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="384" height="128"><rect width="384" height="128" rx="20" fill="#f8f0d8"/><rect x="8" y="8" width="368" height="112" rx="16" fill="none" stroke="${accent}" stroke-width="8"/><circle cx="38" cy="64" r="12" fill="${accent}"/><text x="208" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="48" fill="#283747">${text}</text></svg>`;
  return drawing(svg, 384, 128);
}

function chassis(row, c) {
  const halfW = row.w / 2, axle = row.d * 0.282, wheelY = 0.17, tireR = 0.17, tireWidth = 0.14;
  // Two slim ladder rails and the cross members leave the wheels and ground clearance open.
  for (const x of [-0.34, 0.34]) rb(c.dark, x, 0.365, -0.02, 0.075, 0.05, row.d * 0.64, 0.012);
  for (const z of [-axle, 0, axle]) rb(c.steel, 0, 0.357, z, 0.87, 0.035, 0.075, 0.008);
  for (const z of [-axle, axle]) cy(c.dark, 0, wheelY, z, 0.034, 1.04, 'x', 10, 0.004);

  for (const z of [-axle, axle]) for (const side of [-1, 1]) {
    const x = side * (halfW - tireWidth / 2);
    cy(c.tire, x, wheelY, z, tireR, tireWidth, 'x', 10, 0.004);
    // Low, broad tread lugs on the circumference; kept inside the tire's original profile.
    for (let n = 0; n < 8; n++) {
      const a = n * Math.PI / 4, rr = tireR - 0.014;
      const tread = bx(c.tire, x, wheelY + Math.cos(a) * rr, z + Math.sin(a) * rr,
        tireWidth * 0.86, 0.022, 0.039);
      transform(tread, { rotX: a, about: [x, wheelY + Math.cos(a) * rr, z + Math.sin(a) * rr] });
    }
    const hubX = side * (halfW - 0.031);
    cy(c.steel, hubX, wheelY, z, 0.081, 0.026, 'x', 8, 0.002);
    cy(c.dark, side * (halfW - 0.014), wheelY, z, 0.036, 0.008, 'x', 10, 0.001);
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      cy(c.steel, side * (halfW - 0.013), wheelY + Math.cos(a) * 0.058, z + Math.sin(a) * 0.058,
        0.006, 0.006, 'x', 6);
    }
  }
  return { axle, wheelY, tireR };
}

function cab(row, c) {
  const top = row.short.endsWith('-002') ? 1.475 : row.h;
  const front = row.d / 2 - 0.13, rear = 0.49;
  const upperZ = (front + rear) / 2, upperD = front - rear;
  // Lower bonnet and taller, rear-set cab preserve the characteristic truck step.
  soft(c.body, 0, 0.77, front - 0.31, 1.08, 0.34, 0.66, 0.025);
  soft(c.body, 0, (top + 0.79) / 2, upperZ, 1.06, top - 0.79, upperD, 0.026);

  // Windshield remains on the driver's +z end and is a solid pale-cyan pane.
  const glassY = top - 0.26, glassZ = front - 0.025;
  const pane = soft(c.glass, 0, glassY, glassZ, 0.91, 0.34, 0.018, 0.008);
  transform(pane, { rotX: -13, about: [0, glassY, glassZ] });
  // Side windows, divided vent pane and simple wiper blades.
  for (const side of [-1, 1]) {
    const paneX = side * 0.535;
    rb(c.glass, paneX, top - 0.27, upperZ - 0.02, 0.018, 0.285, upperD * 0.62, 0.006);
    bx(c.body, paneX + side * 0.011, top - 0.27, upperZ + 0.13, 0.012, 0.29, 0.018);
    // Mirror arm and shell sit outside the door but within the original wheel width.
    bx(c.steel, side * 0.583, top - 0.59, front - 0.09, 0.105, 0.018, 0.018);
    rb(c.body, side * 0.626, top - 0.55, front - 0.09, 0.068, 0.105, 0.047, 0.012);
    bx(c.glass, side * 0.662, top - 0.55, front - 0.09, 0.006, 0.067, 0.025);
    // Door handle, seam and a sturdy step below the door.
    bx(c.dark, side * 0.542, 0.88, rear + 0.18, 0.01, 0.018, 0.085);
    rb(c.steel, side * 0.575, 0.46, rear + 0.19, 0.14, 0.045, 0.30, 0.009);
    bx(c.dark, side * 0.575, 0.431, rear + 0.19, 0.13, 0.012, 0.27);
  }
  // Two wipers; the slight setback keeps them on the open windshield, not over the roof.
  for (const x of [-0.18, 0.18]) {
    const wiper = bx(c.dark, x, top - 0.39, glassZ + 0.014, 0.24, 0.012, 0.008);
    transform(wiper, { rotZ: x < 0 ? -8 : 8, about: [x, top - 0.39, glassZ + 0.014] });
  }

  // Front face: dark grille, horizontal bars, warm headlamps and a slim steel bumper.
  rb(c.dark, 0, 0.66, front + 0.012, 0.35, 0.145, 0.026, 0.008);
  for (let y = 0; y < 3; y++) bx(c.steel, 0, 0.618 + y * 0.043, front + 0.028, 0.27, 0.009, 0.006);
  for (const x of [-0.39, 0.39]) {
    soft(c.lamp, x, 0.70, front + 0.019, 0.16, 0.105, 0.035, 0.012);
    bx(c.ivory, x, 0.70, front + 0.039, 0.11, 0.065, 0.006);
    bx(c.red, x * 1.31, 0.57, front + 0.02, 0.034, 0.024, 0.012);
  }
  const frontBumperZ = row.d / 2 - 0.045;
  soft(c.steel, 0, 0.19, frontBumperZ, 0.99, 0.085, 0.09, 0.014);
  for (const x of [-0.35, 0.35]) cy(c.dark, x, 0.188, frontBumperZ + 0.04, 0.004, 0.003, 'z', 8);
  // Rear identification lamps and reflective corner markers stay at the -z end.
  const rearLightsZ = -row.d / 2 + 0.11;
  for (const x of [-0.43, 0.43]) {
    rb(c.red, x, 0.48, rearLightsZ, 0.10, 0.14, 0.035, 0.012);
    bx(c.lamp, x, 0.54, rearLightsZ + 0.021, 0.045, 0.035, 0.006);
  }
  soft(c.steel, 0, 0.19, -row.d / 2 + 0.045, 0.99, 0.085, 0.09, 0.014);
  for (const x of [-0.36, 0.36]) bx(c.lamp, x, 0.19, -row.d / 2 + 0.092, 0.14, 0.027, 0.008);
  // Small side repeaters and exhaust detail, tucked above the chassis line.
  for (const side of [-1, 1]) {
    rb(c.lamp, side * 0.55, 0.72, front - 0.39, 0.018, 0.045, 0.08, 0.006);
    cy(c.steel, side * 0.42, 0.43, -0.37, 0.026, 0.31, 'y', 8, 0.004);
  }
  return { top, front, rear: rearLightsZ, upperZ, upperD };
}

function sideLabel(c, label, x, y, z, w = 0.42, h = 0.14) {
  rb(c.ivory, x, y, z, 0.012, h + 0.018, w + 0.018, 0.004);
  decal(c.label, x + Math.sign(x) * 0.007, y, z, w, h, x > 0 ? '+x' : '-x');
}

function boxTruck(row, c, atlas) {
  const bottom = 0.62, top = row.h, rear = -row.d / 2 + 0.075, front = 0.54;
  const depth = front - rear, centerZ = (front + rear) / 2, bodyW = 1.12;
  soft(c.cargo, 0, (top + bottom) / 2, centerZ, bodyW, top - bottom, depth, 0.025);
  // Warm lower rub rail, original blue horizontal side stripe, and vertical panel joints.
  for (const side of [-1, 1]) {
    rb(c.wood, side * (bodyW / 2 + 0.006), 0.68, centerZ, 0.038, 0.105, depth - 0.05, 0.008);
    rb(c.body, side * (bodyW / 2 + 0.008), 1.20, centerZ, 0.025, 0.082, depth - 0.30, 0.009);
    for (const z of [-1.20, -0.66, -0.12, 0.38]) {
      bx(c.ivory, side * (bodyW / 2 + 0.009), 1.20, z, 0.012, 0.095, 0.014);
      cy(c.steel, side * (bodyW / 2 + 0.017), 0.74, z, 0.009, 0.008, 'x', 8);
    }
    sideLabel(c, atlas, side * (bodyW / 2 + 0.015), 1.00, -0.38, 0.48, 0.14);
  }
  // Paired rear doors with locking bars, hinges, catches and a short fleet plate.
  const doorZ = rear - 0.014;
  for (const x of [-0.275, 0.275]) {
    bx(c.ivory, x, 1.17, doorZ, 0.535, 0.92, 0.018);
    bx(c.dark, x, 1.17, doorZ - 0.012, 0.012, 0.79, 0.009);
    for (const y of [0.76, 1.53]) {
      rb(c.steel, x + Math.sign(x) * 0.23, y, doorZ - 0.022, 0.055, 0.07, 0.028, 0.008);
      cy(c.dark, x + Math.sign(x) * 0.23, y, doorZ - 0.041, 0.008, 0.008, 'z', 8);
    }
    rb(c.dark, x, 1.13, doorZ - 0.02, 0.026, 0.21, 0.022, 0.006);
    bx(c.steel, x, 1.13, doorZ - 0.035, 0.009, 0.16, 0.01);
  }
  rb(c.wood, 0, 0.62, centerZ, 1.13, 0.07, depth + 0.02, 0.01);
  for (const side of [-1, 1]) for (const z of [-1.42, 0.31]) {
    cy(c.lamp, side * 0.50, top - 0.12, z, 0.012, 0.008, 'x', 8);
  }
}

function dumpTruck(row, c, atlas) {
  const rear = -row.d / 2 + 0.15, front = 0.52, centerZ = (rear + front) / 2, depth = front - rear;
  const bodyW = 1.12, floorY = 0.66, wallTop = 1.13, wallBottom = 0.69;
  // Open dump box: separate floor, side walls and tailgate, with the cab clearly taller.
  soft(c.body, 0, floorY, centerZ, bodyW, 0.10, depth, 0.012);
  for (const side of [-1, 1]) {
    soft(c.body, side * 0.55, (wallTop + wallBottom) / 2, centerZ, 0.075, wallTop - wallBottom, depth, 0.01);
    rb(c.body, side * 0.55, wallTop - 0.018, centerZ, 0.09, 0.036, depth + 0.025, 0.008);
    // Original warm-brown reinforcing ribs remain on the orange sides.
    for (const z of [-1.30, -0.92, -0.54, -0.16, 0.22]) {
      rb(c.wood, side * 0.592, 0.91, z, 0.035, 0.34, 0.071, 0.008);
      cy(c.steel, side * 0.615, 0.76, z, 0.009, 0.008, 'x', 8);
      cy(c.steel, side * 0.615, 1.04, z, 0.009, 0.008, 'x', 8);
    }
    sideLabel(c, atlas, side * 0.598, 0.985, -0.48, 0.40, 0.12);
  }
  soft(c.body, 0, 0.92, front - 0.025, bodyW, 0.47, 0.095, 0.012);
  soft(c.body, 0, 0.91, rear, bodyW, 0.44, 0.075, 0.012);
  // Tailgate hinge barrels and brackets; a pair of small lifting rams is tucked below the bed.
  for (const side of [-1, 1]) {
    cy(c.steel, side * 0.43, 0.73, rear - 0.047, 0.025, 0.16, 'x', 10, 0.004);
    bx(c.dark, side * 0.42, 0.75, rear - 0.054, 0.08, 0.025, 0.12);
    const ram = cy(c.steel, side * 0.23, 0.53, -0.37, 0.021, 0.53, 'y', 8, 0.003);
    transform(ram, { rotZ: side * -11, about: [side * 0.23, 0.53, -0.37] });
  }
  for (const z of [-1.15, -0.68, -0.20, 0.25]) bx(c.body, 0, 0.716, z, 0.94, 0.012, 0.025);
  // Matching Korean freight mark on the rear panel.
  sideLabel(c, atlas, 0.605, 0.96, -0.60, 0.36, 0.11);
}

function crate(c, x, z, label = false) {
  const y = 0.985, w = 0.43, h = 0.34, d = 0.43;
  soft(c.wood, x, y, z, w, h, d, 0.012);
  // Broad bands and corner battens match the crate's warm source-wood tone.
  for (const side of [-1, 1]) {
    bx(c.wood, x + side * (w / 2 - 0.025), y, z, 0.018, h * 0.92, d + 0.006);
    bx(c.wood, x, y + h / 2 - 0.045, z + side * (d / 2 + 0.003), w * 0.90, 0.018, 0.008);
  }
  bx(c.dark, x, y + h / 2 + 0.006, z, 0.065, 0.008, 0.022);
  if (label) {
    rb(c.ivory, x, y + 0.015, z + d / 2 + 0.006, 0.18, 0.105, 0.008, 0.004);
    bx(c.dark, x, y + 0.015, z + d / 2 + 0.012, 0.12, 0.012, 0.004);
    bx(c.body, x, y - 0.006, z + d / 2 + 0.012, 0.11, 0.009, 0.004);
  }
}

function openBed(row, c, atlas) {
  const rear = -row.d / 2 + 0.14, front = 0.46, centerZ = (rear + front) / 2, depth = front - rear;
  soft(c.body, 0, 0.64, centerZ, 1.12, 0.10, depth, 0.012);
  for (const side of [-1, 1]) {
    soft(c.body, side * 0.55, 0.78, centerZ, 0.075, 0.25, depth, 0.01);
    rb(c.body, side * 0.55, 0.91, centerZ, 0.09, 0.025, depth + 0.02, 0.006);
    for (const z of [-1.28, -0.82, -0.36, 0.10]) {
      rb(c.body, side * 0.59, 0.78, z, 0.035, 0.22, 0.075, 0.006);
      cy(c.steel, side * 0.612, 0.70, z, 0.008, 0.008, 'x', 8);
      cy(c.steel, side * 0.612, 0.86, z, 0.008, 0.008, 'x', 8);
    }
    sideLabel(c, atlas, side * 0.598, 0.78, -0.50, 0.39, 0.12);
  }
  rb(c.body, 0, 0.77, rear, 1.12, 0.25, 0.07, 0.008);
  rb(c.body, 0, 0.77, front, 1.12, 0.25, 0.07, 0.008);
  // Four separate, warm-toned parcels stay arranged inside the original open bed.
  crate(c, -0.23, -1.03, true);
  crate(c, 0.23, -1.03, false);
  crate(c, -0.23, -0.55, false);
  crate(c, 0.23, -0.55, false);
  for (const side of [-1, 1]) {
    cy(c.steel, side * 0.43, 0.72, rear - 0.04, 0.022, 0.15, 'x', 8, 0.003);
  }
}

export default async function make(row) {
  const { materials, body } = makeMaterials(row);
  const c = { tire: 0, body: 1, cargo: 2, wood: 3, steel: 4, dark: 5, glass: 6, lamp: 7, red: 8, label: 9, ivory: 2 };
  // For the open green/orange vehicles, cargo shares the original body paint and wood stays brown.
  if (!row.short.endsWith('-002')) c.ivory = 7;
  if (row.short.endsWith('-003')) c.cargo = c.body;
  const atlas = await labelTexture(row);
  chassis(row, c);
  cab(row, c);
  if (row.short.endsWith('-002')) boxTruck(row, c, atlas);
  else if (row.short.endsWith('-003')) dumpTruck(row, c, atlas);
  else openBed(row, c, atlas);
  return { materials, textures: [atlas], bake: { strength: 0.12 } };
}
