import { box, roundedBox, cylinder, transform } from '../../kit.mjs';
import { label } from './_bundle-bld152-art.mjs';
import { beam, mesh, face } from './_bundle-bld152-geometry.mjs';

const soft = { seg: 1, res: 12 };
const tube = { seg: 8, res: 12 };

export function pot(M, x, z, base = 0.18, scale = 1) {
  cylinder(M.clay, x, base + 0.12 * scale, z, 0.14 * scale, 0.24 * scale, tube);
  cylinder(M.sand, x, base + 0.235 * scale, z, 0.15 * scale, 0.035 * scale, tube);
  cylinder(M.dark, x, base + 0.255 * scale, z, 0.119 * scale, 0.012, tube);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, px = x + Math.cos(a) * 0.075 * scale, pz = z + Math.sin(a) * 0.075 * scale;
    const p = roundedBox(i % 2 ? M.leaf : M.leaf2, px, base + 0.37 * scale, pz, 0.14 * scale, 0.22 * scale, 0.10 * scale, 0.035 * scale, soft);
    transform(p, { rotZ: i % 2 ? -27 : 27, rotY: i * 72, about: [px, base + 0.37 * scale, pz] });
  }
}

export function bench(M, x, z, base = 0.18, width = 1.0) {
  for (const dx of [-width * 0.36, width * 0.36]) {
    box(M.steel, x + dx, base + 0.21, z, 0.048, 0.42, 0.32);
    box(M.steel, x + dx, base + 0.58, z - 0.13, 0.048, 0.36, 0.048);
  }
  for (let i = 0; i < 3; i++) roundedBox(M.wood, x, base + 0.43, z - 0.105 + i * 0.105, width, 0.055, 0.083, 0.010, soft);
  for (const y of [0.60, 0.74]) box(M.wood, x, base + y, z - 0.14, width, 0.09, 0.04);
}

function bin(M, x, z, material, base = 0.18) {
  roundedBox(material, x, base + 0.23, z, 0.29, 0.46, 0.28, 0.025, soft);
  box(M.trim, x, base + 0.48, z, 0.32, 0.04, 0.30);
  box(M.dark, x, base + 0.51, z + 0.035, 0.12, 0.018, 0.06);
  box(M.trim, x, base + 0.29, z + 0.143, 0.13, 0.035, 0.012);
}

export function frontDoor(M, s) {
  const { x, z } = s.entrance, h = s.expanded ? 1.40 : 1.60, w = s.expanded ? 0.42 : 0.65;
  const wallFace = s.expanded ? z - 0.15 : s.front + 0.05;
  const frameFront = z - 0.022, frameBack = wallFace - 0.025;
  const frameZ = (frameFront + frameBack) / 2, depth = frameFront - frameBack;
  for (const dx of [-1, 1]) box(M.trim, x + dx * (w / 2 + 0.040), 0.18 + h / 2, frameZ, 0.080, h + 0.12, depth);
  box(M.trim, x, 0.18 + h + 0.06, frameZ, w + 0.16, 0.12, depth);
  box(M.door, x, 0.18 + h / 2, z - 0.032, w, h, 0.036);
  box(M.glass, x, 0.18 + h * 0.72, z - 0.008, w * 0.63, h * 0.36, 0.012);
  for (const dx of [-1, 1]) box(M.trim, x + dx * w * 0.335, 0.18 + h * 0.72, z + 0.004, 0.020, h * 0.39, 0.020);
  for (const dy of [-1, 1]) box(M.trim, x, 0.18 + h * 0.72 + dy * h * 0.19, z + 0.004, w * 0.69, 0.020, 0.020);
  box(M.steel, x, 0.30, z - 0.006, w - 0.12, 0.13, 0.012);
  for (const dx of [-w * 0.30, w * 0.30]) box(M.brass, x + dx, 0.18 + h * 0.47, z + 0.018, 0.024, 0.026, 0.034);
  box(M.brass, x, 0.18 + h * 0.47, z + 0.037, w * 0.65, 0.026, 0.020);
  if (!s.expanded) {
    const z1 = s.d / 2 - 0.006, z0 = s.front - 0.045;
    box(M.floor, x, 0.045, (z0 + z1) / 2, 0.94, 0.09, z1 - z0);
    box(M.sand, x, 0.135, (z0 + z + 0.015) / 2, 0.82, 0.09, z + 0.015 - z0);
  } else {
    // Preserve both of the source wing's small projecting entrance steps.
    box(M.floor, x, 0.040, z + 0.030, 0.90, 0.08, 0.28);
    box(M.sand, x, 0.100, z + 0.150, 0.90, 0.08, 0.28);
    box(M.sand, x, 0.165, z - 0.040, 0.62, 0.03, 0.20);
  }
  const canopyY = s.expanded ? 1.94 : 2.17;
  const z0 = wallFace - 0.015, z1 = Math.min(z + 0.18, s.d / 2 - 0.014);
  box(M.accent, x, canopyY, (z0 + z1) / 2, s.expanded ? 0.90 : 1.04, 0.065, z1 - z0);
  box(M.secondary, x, canopyY - 0.042, z1 - 0.025, s.expanded ? 0.90 : 1.04, 0.028, 0.05);
  for (const dx of [-0.31, 0.31]) beam(M.steel, [x + dx, canopyY - 0.23, wallFace], [x + dx, canopyY - 0.04, z1 - 0.055], 0.026);
  const numberY = s.expanded ? 2.20 : 2.53;
  box(M.accent, x, numberY, wallFace + 0.035, 0.54, 0.26, 0.065);
  label(M, [s.fire ? 256 : 320, 392, 64, 56], x, numberY, wallFace + 0.073, 0.49, 0.21);
  const lampX = x - (s.expanded ? 0.47 : 0.45);
  box(M.dark, lampX, 1.76, wallFace + 0.038, 0.11, 0.20, 0.065);
  roundedBox(M.light, lampX, 1.76, wallFace + 0.080, 0.075, 0.13, 0.025, 0.012, soft);
}

export function rearDoor(M, s) {
  const x = s.cx, z = s.rear, w = 0.62;
  box(M.door, x, 0.98, z - 0.016, w, 1.60, 0.032);
  for (const dx of [-1, 1]) box(M.trim, x + dx * 0.35, 0.99, z - 0.034, 0.08, 1.72, 0.06);
  box(M.trim, x, 1.87, z - 0.034, 0.78, 0.08, 0.06);
  box(M.glass, x, 1.35, z - 0.036, 0.34, 0.43, 0.016);
  box(M.brass, x - 0.18, 1.0, z - 0.057, 0.028, 0.23, 0.026);
  box(M.sand, x, 0.09, z - 0.055, 0.86, 0.18, 0.12);
  box(M.accent, x, 2.08, z - 0.035, 0.57, 0.23, 0.06);
  label(M, [384, 392, 64, 56], x, 2.08, z - 0.070, 0.47, 0.18, '-z');
  box(M.dark, x + 0.50, 1.80, z - 0.030, 0.10, 0.19, 0.06);
  box(M.light, x + 0.50, 1.80, z - 0.068, 0.065, 0.12, 0.022);
}

export function streetLife(M, s) {
  const bx = s.expanded ? s.entrance.x : s.left + 1.35;
  const bz = s.expanded ? s.entrance.z - 0.65 : s.front - 0.57;
  if (s.expanded) {
    // The office's rear recess is inside the source footprint, clear of its door.
    bench(M, bx, -s.entrance.z - 0.42, 0, 1.05);
    pot(M, s.entrance.x + 0.52, s.entrance.z + 0.34, 0, 0.83);
    bin(M, s.entrance.x - 0.44, s.entrance.z + 0.48, M.accent, 0);
  } else {
    bench(M, bx + 0.32, bz, 0.18, 0.90);
    bin(M, s.right - 0.27, s.front - 0.38, M.accent);
    pot(M, s.left + 0.25, s.front - 1.12, 0.18, 0.86);
    pot(M, s.right - 0.27, s.front - 0.93, 0.18, 0.83);
  }
  const rackX = s.expanded ? s.entrance.x : s.left + 2.75;
  const rackZ = s.expanded ? -s.entrance.z - 0.78 : s.front - 0.52;
  for (const dx of [-0.25, 0.25]) cylinder(M.steel, rackX + dx, (s.expanded ? 0 : 0.18) + 0.24, rackZ, 0.018, 0.48, tube);
  cylinder(M.steel, rackX, (s.expanded ? 0 : 0.18) + 0.48, rackZ, 0.018, 0.50, { ...tube, axis: 'x' });
}

export function utilities(M, s, roofAt) {
  if (s.expanded) {
    const x = s.entrance.x + 0.81, z = -0.045;
    roundedBox(M.trim, x, 1.85, z, 0.21, 0.43, 0.64, 0.02, soft);
    cylinder(M.dark, x + 0.112, 1.85, z - 0.10, 0.145, 0.014, { ...tube, axis: 'x', seg: 12 });
    cylinder(M.steel, x + 0.124, 1.85, z - 0.10, 0.044, 0.012, { ...tube, axis: 'x' });
    for (const dy of [-0.09, 0, 0.09]) box(M.steel, x + 0.126, 1.85 + dy, z - 0.10, 0.012, 0.018, 0.26);
    for (const dz of [-0.22, 0.22]) box(M.steel, x - 0.035, 1.59, z + dz, 0.24, 0.045, 0.045);
    const tx = s.entrance.x, tz = -s.entrance.z + 0.68;
    box(M.steel, tx, 2.54, tz, 0.55, 0.06, 0.55);
    cylinder(M.steel, tx, 2.79, tz, 0.23, 0.44, { ...tube, seg: 12 });
    for (const yy of [2.59, 2.79, 3.00]) cylinder(M.trim, tx, yy, tz, 0.236, 0.028, { ...tube, seg: 12 });
    cylinder(M.accent, tx, 3.028, tz, 0.17, 0.035, { ...tube, seg: 12 });
    cylinder(M.steel, tx + 0.28, 2.72, tz, 0.022, 0.29, tube);
    cylinder(M.steel, tx + 0.20, 2.86, tz, 0.022, 0.17, { ...tube, axis: 'x' });
  } else {
    // A shallow, wall-mounted condenser fits in the original rear eave recess.
    const x = s.left + 1.20, z = -s.d / 2 + 0.102;
    roundedBox(M.trim, x, 1.18, z, 0.72, 0.46, 0.15, 0.016, soft);
    cylinder(M.dark, x + 0.13, 1.18, z - 0.081, 0.16, 0.012, { ...tube, axis: 'z', seg: 12 });
    cylinder(M.steel, x + 0.13, 1.18, z - 0.091, 0.045, 0.012, { ...tube, axis: 'z' });
    for (const y of [1.08, 1.18, 1.28]) box(M.steel, x + 0.13, y, z - 0.094, 0.28, 0.016, 0.010);
    for (const dx of [-0.25, 0.25]) box(M.steel, x + dx, 0.91, s.rear - 0.025, 0.045, 0.055, 0.15);
  }
  const vx = s.expanded ? s.left + 0.42 : s.right - 0.65;
  const vz = s.expanded ? -s.d * 0.22 : s.d * 0.26;
  const vy = roofAt(vx, vz);
  box(M.roofEdge, vx, vy + 0.012, vz, 0.38, 0.05, 0.34);
  cylinder(M.steel, vx, vy + 0.10, vz, 0.09, 0.17, { ...tube, seg: 10 });
  cylinder(M.roofEdge, vx, vy + 0.193, vz, 0.15, 0.035, { ...tube, seg: 10 });
  // An attached meter and conduit complete the quiet rear elevation.
  const mx = s.right - 0.52;
  box(M.accent, mx, 1.02, s.rear - 0.040, 0.30, 0.42, 0.07);
  box(M.trim, mx, 1.10, s.rear - 0.081, 0.20, 0.13, 0.018);
  cylinder(M.steel, mx, 0.51, s.rear - 0.026, 0.016, 0.60, tube);
}

function wheels(M, x, z, width, length, base, radius, threeAxles = false) {
  const axles = threeAxles ? [-length * 0.32, -length * 0.02, length * 0.33] : [-length * 0.31, length * 0.31];
  for (const sx of [-1, 1]) for (const dz of axles) {
    const xx = x + sx * width / 2;
    cylinder(M.rubber, xx, base + radius, z + dz, radius, 0.12, { ...tube, axis: 'x', seg: 10 });
    cylinder(M.steel, xx + sx * 0.067, base + radius, z + dz, radius * 0.48, 0.022, { ...tube, axis: 'x' });
  }
}

function fireTender(M, s, x, z) {
  const w = 1.27, length = s.expanded ? 2.75 : 2.45, front = z + length / 2, rear = z - length / 2;
  wheels(M, x, z, w, length, 0.18, 0.22, s.expanded);
  roundedBox(M.engine, x, 0.87, z, w, 0.66, length, 0.045, soft);
  box(M.dark, x, 0.55, z, w + 0.10, 0.14, length + 0.08);
  roundedBox(M.engine, x, 1.31, front - 0.47, w - 0.04, 0.65, 0.85, 0.04, soft);
  box(M.glass, x, 1.40, front - 0.033, w - 0.21, 0.36, 0.018);
  box(M.trim, x, 1.40, front - 0.019, 0.035, 0.36, 0.022);
  for (const side of [-1, 1]) {
    box(M.glass, x + side * (w / 2 - 0.010), 1.40, front - 0.46, 0.020, 0.32, 0.56);
    box(M.trim, x + side * (w / 2 + 0.012), 0.86, z, 0.020, 0.075, length - 0.12);
    box(M.steel, x + side * (w / 2 + 0.008), 1.08, rear + 0.76, 0.022, 0.43, 0.94);
    for (const y of [0.94, 1.04, 1.14, 1.24]) box(M.dark, x + side * (w / 2 + 0.023), y, rear + 0.76, 0.010, 0.012, 0.85);
    box(M.brass, x + side * (w / 2 + 0.04), 1.08, rear + 0.76, 0.025, 0.022, 0.22);
    box(M.steel, x + side * (w / 2 + 0.13), 1.39, front - 0.20, 0.16, 0.035, 0.035);
    box(M.dark, x + side * (w / 2 + 0.19), 1.42, front - 0.20, 0.045, 0.14, 0.10);
  }
  box(M.dark, x, 0.85, front + 0.015, 0.48, 0.25, 0.018);
  for (const y of [0.77, 0.83, 0.89, 0.95]) box(M.steel, x, y, front + 0.028, 0.43, 0.018, 0.018);
  for (const dx of [-0.45, 0.45]) box(M.light, x + dx, 0.83, front + 0.026, 0.16, 0.12, 0.028);
  box(M.steel, x, 0.57, front + 0.065, w + 0.10, 0.12, 0.10);
  box(M.trim, x, 1.68, front - 0.46, 0.91, 0.08, 0.16);
  for (const dx of [-0.31, 0.31]) roundedBox(M.blue, x + dx, 1.75, front - 0.46, 0.22, 0.10, 0.14, 0.02, soft);
  label(M, [192, 392, 64, 56], x, 1.10, front + 0.035, 0.28, 0.20);
  if (s.expanded) {
    cylinder(M.steel, x, 1.43, rear + 0.78, 0.13, 0.31, tube);
    cylinder(M.engine2, x, 1.60, rear + 0.91, 0.065, 0.45, { ...tube, axis: 'z' });
    cylinder(M.dark, x, 1.60, rear + 1.145, 0.042, 0.030, { ...tube, axis: 'z' });
  } else {
    for (const dx of [-0.28, 0.28]) box(M.steel, x + dx, 1.32, rear + 0.66, 0.045, 0.055, 1.15);
    for (let i = 0; i < 6; i++) box(M.steel, x, 1.32, rear + 0.17 + i * 0.195, 0.56, 0.045, 0.035);
  }
}

function workbench(M, x, z, width = 1.4) {
  for (const dx of [-width * 0.39, width * 0.39]) for (const dz of [-0.20, 0.20]) box(M.steel, x + dx, 0.59, z + dz, 0.055, 0.82, 0.055);
  box(M.wood, x, 1.03, z, width, 0.09, 0.57);
  box(M.accent, x, 1.48, z - 0.29, width - 0.08, 0.73, 0.045);
  for (let i = 0; i < 5; i++) {
    const xx = x - width * 0.35 + i * width * 0.175;
    box(M.steel, xx, 1.48, z - 0.256, 0.025, 0.28, 0.018);
    cylinder(M.steel, xx, 1.66, z - 0.248, 0.045, 0.018, { ...tube, axis: 'z' });
  }
  roundedBox(M.engine2, x - width * 0.25, 1.22, z, 0.34, 0.25, 0.28, 0.02, soft);
  box(M.steel, x - width * 0.25, 1.36, z, 0.17, 0.025, 0.045);
  box(M.dark, x + width * 0.24, 1.18, z, 0.34, 0.19, 0.27);
  box(M.sky, x + width * 0.24, 1.19, z + 0.144, 0.24, 0.10, 0.012);
}

function toolChest(M, x, z) {
  for (const dx of [-0.25, 0.25]) for (const dz of [-0.16, 0.16]) cylinder(M.rubber, x + dx, 0.25, z + dz, 0.07, 0.065, { ...tube, axis: 'x' });
  roundedBox(M.engine2, x, 0.63, z, 0.64, 0.62, 0.48, 0.025, soft);
  box(M.steel, x, 0.97, z, 0.70, 0.055, 0.52);
  for (const y of [0.43, 0.57, 0.71, 0.85]) box(M.trim, x, y, z + 0.248, 0.38, 0.023, 0.018);
  box(M.dark, x + 0.37, 0.84, z, 0.025, 0.10, 0.34);
}

function tug(M, s, x, z) {
  wheels(M, x, z, 1.12, 1.82, 0.18, 0.19);
  roundedBox(M.engine, x, 0.69, z, 1.13, 0.42, 1.93, 0.04, soft);
  box(M.steel, x, 0.45, z + 1.01, 1.20, 0.12, 0.10);
  box(M.dark, x, 0.96, z - 0.10, 0.52, 0.09, 0.46);
  roundedBox(M.dark, x, 1.18, z - 0.30, 0.50, 0.43, 0.10, 0.025, soft);
  box(M.accent, x, 0.99, z + 0.35, 1.07, 0.40, 0.42);
  cylinder(M.steel, x, 1.28, z + 0.38, 0.11, 0.025, { ...tube, axis: 'z', seg: 10 });
  for (const dx of [-0.47, 0.47]) {
    box(M.steel, x + dx, 1.39, z - 0.44, 0.040, 1.35, 0.040);
    box(M.steel, x + dx, 1.39, z + 0.47, 0.040, 1.35, 0.040);
    box(M.light, x + dx * 0.75, 0.71, z + 0.980, 0.13, 0.10, 0.025);
  }
  box(M.secondary, x, 2.08, z, 1.18, 0.065, 1.10);
  box(M.glass, x, 1.71, z + 0.48, 0.87, 0.47, 0.012);
  box(M.steel, x, 1.46, z + 0.49, 0.94, 0.035, 0.035);
  box(M.engine2, x, 0.79, z - 0.69, 0.86, 0.35, 0.48);
  box(M.steel, x, 0.49, z - 1.18, 0.12, 0.075, 0.40);
  label(M, [448, 392, 64, 56], x, 0.77, z + 0.994, 0.25, 0.17);
  if (s.expanded) {
    cylinder(M.secondary, x, 2.16, z - 0.25, 0.06, 0.12, tube);
    box(M.engine2, x, 1.13, z - 0.72, 0.63, 0.26, 0.45);
  }
}

function servicePlatform(M, x, z, expanded) {
  const w = 1.27, d = expanded ? 1.85 : 1.50;
  for (const dx of [-0.52, 0.52]) for (const dz of [-d * 0.38, d * 0.38]) {
    cylinder(M.rubber, x + dx, 0.29, z + dz, 0.11, 0.10, { ...tube, axis: 'x' });
    box(M.steel, x + dx, 0.81, z + dz, 0.045, 1.05, 0.045);
    box(M.secondary, x + dx, 1.50, z + dz, 0.035, 0.60, 0.035);
  }
  box(M.secondary, x, 1.31, z, w, 0.10, d);
  for (const dx of [-0.52, 0.52]) box(M.secondary, x + dx, 1.79, z, 0.035, 0.035, d * 0.78);
  box(M.secondary, x, 1.79, z - d * 0.38, 1.04, 0.035, 0.035);
  for (let i = 0; i < 4; i++) box(M.steel, x, 0.34 + i * 0.24, z + d / 2 + 0.11 - i * 0.04, 0.55, 0.055, 0.18);
  for (const dx of [-0.28, 0.28]) beam(M.steel, [x + dx, 0.26, z + d / 2 + 0.24], [x + dx, 1.29, z + d / 2 - 0.05], 0.045);
}

function fireEquipment(M, s) {
  const cell = s.bodyW / 3, x = s.left + cell / 2, z = s.back + 0.33;
  for (let i = 0; i < 3; i++) {
    const xx = x - 0.49 + i * 0.49;
    box(M.accent, xx, 0.98, z, 0.44, 1.60, 0.34);
    box(M.dark, xx, 1.04, z + 0.175, 0.35, 1.36, 0.012);
    box(M.engine2, xx, 1.08, z + 0.197, 0.27, 0.53, 0.08);
    box(M.secondary, xx, 0.96, z + 0.242, 0.28, 0.045, 0.018);
    roundedBox(M.secondary, xx, 1.52, z + 0.20, 0.26, 0.16, 0.22, 0.06, soft);
    for (const dx of [-0.095, 0.095]) box(M.dark, xx + dx, 0.38, z + 0.21, 0.12, 0.22, 0.22);
  }
  const hx = s.left + 0.25, hz = s.front - 1.72;
  box(M.steel, s.left + 0.19, 1.20, hz, 0.09, 0.18, 0.32);
  cylinder(M.engine2, hx, 1.20, hz, 0.25, 0.16, { ...tube, axis: 'x', seg: 12 });
  cylinder(M.brass, hx + 0.090, 1.20, hz, 0.204, 0.018, { ...tube, axis: 'x', seg: 12 });
  cylinder(M.dark, hx + 0.106, 1.20, hz, 0.095, 0.018, { ...tube, axis: 'x', seg: 10 });
  cylinder(M.brass, hx + 0.103, 0.85, hz + 0.18, 0.028, 0.43, tube);
  box(M.steel, hx + 0.103, 0.64, hz + 0.18, 0.14, 0.035, 0.10);
  // A small foam / breathing-air trolley keeps the centre bay visibly open.
  const tx = s.cx, tz = s.front - 1.42;
  for (const dx of [-0.25, 0.25]) cylinder(M.rubber, tx + dx, 0.29, tz, 0.11, 0.09, { ...tube, axis: 'x' });
  box(M.steel, tx, 0.45, tz, 0.61, 0.08, 0.55);
  for (const dx of [-0.15, 0.15]) {
    cylinder(M.engine2, tx + dx, 0.78, tz, 0.12, 0.55, { ...tube, seg: 10 });
    cylinder(M.brass, tx + dx, 1.07, tz, 0.045, 0.06, tube);
  }
  box(M.steel, tx, 0.79, tz - 0.27, 0.48, 0.045, 0.045);
  for (const dx of [-0.24, 0.24]) box(M.steel, tx + dx, 0.61, tz - 0.27, 0.035, 0.40, 0.035);
  fireTender(M, s, s.right - cell / 2, s.front - 2.30);
  workbench(M, s.cx + 0.06, s.back + 0.60, 1.32);
}

function maintenanceEquipment(M, s) {
  const x0 = s.cx - s.bodyW * 0.245, x1 = s.cx + s.bodyW * 0.24;
  tug(M, s, x0, s.front - 2.40);
  servicePlatform(M, x1, s.front - 2.70, s.expanded);
  toolChest(M, x1 + 1.13, s.front - 1.35);
  for (const x of [s.left + 1.10, s.right - 1.15]) workbench(M, x, s.back + 0.67, 1.64);
  // Retain the small original rear floor fixture as the charging pedestal.
  const px = s.left + s.bodyW * 0.16, pz = s.back + 0.12;
  box(M.sand, px, 0.16, pz, 0.16, 0.32, 0.20);
  box(M.accent, px, 0.67, pz, 0.14, 0.72, 0.15);
  box(M.dark, px, 0.88, pz + 0.082, 0.095, 0.12, 0.016);
  for (let i = 0; i < 3; i++) {
    cylinder(M.rubber, s.right - 0.64, 0.29 + i * 0.17, s.back + 1.44, 0.25, 0.16, { ...tube, seg: 12 });
    cylinder(M.steel, s.right - 0.64, 0.375 + i * 0.17, s.back + 1.44, 0.12, 0.012, { ...tube, seg: 10 });
  }
}

function safetyCone(M, x, z) {
  box(M.dark, x, 0.196, z, 0.26, 0.032, 0.26);
  const profile = [[0.105, 0.212], [0.078, 0.355], [0.060, 0.435], [0.025, 0.565]];
  for (let j = 0; j + 1 < profile.length; j++) {
    const [r0, y0] = profile[j], [r1, y1] = profile[j + 1];
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4;
      mesh(j === 1 ? M.trim : M.clay, [face([
        [x + r0 * Math.cos(a), y0, z + r0 * Math.sin(a)], [x + r0 * Math.cos(b), y0, z + r0 * Math.sin(b)],
        [x + r1 * Math.cos(b), y1, z + r1 * Math.sin(b)], [x + r1 * Math.cos(a), y1, z + r1 * Math.sin(a)],
      ], [Math.cos((a + b) / 2), (r0 - r1) / (y1 - y0), Math.sin((a + b) / 2)])]);
    }
  }
  mesh(M.clay, [face(Array.from({ length: 8 }, (_, i) => [x + 0.025 * Math.cos(i * Math.PI / 4), 0.565, z + 0.025 * Math.sin(i * Math.PI / 4)]), [0, 1, 0])]);
}

export function finalDetails(M, s) {
  if (s.fire) {
    safetyCone(M, s.right - s.bodyW / 3 + 0.26, s.front - 0.36);
    safetyCone(M, s.expanded ? s.right - 0.36 : s.cx + 0.58, s.front - 0.40);
    // Real column-mounted warning lamps identify the emergency vehicle bays.
    for (const x of [s.left + 0.30, s.right - 0.30]) {
      box(M.dark, x, s.top - 0.22, s.front + 0.055, 0.15, 0.18, 0.045);
      cylinder(M.secondary, x, s.top - 0.22, s.front + 0.094, 0.062, 0.030, { ...tube, axis: 'z', seg: 10 });
      box(M.steel, x, s.top - 0.22, s.front + 0.114, 0.13, 0.018, 0.018);
    }
  } else {
    safetyCone(M, s.right - 1.36, s.front - 0.45);
    safetyCone(M, s.cx + s.bodyW * 0.06, s.front - 0.45);
    const x = s.right - 2.40, z = s.back + 0.53;
    for (let i = 0; i < 2; i++) {
      box(i ? M.secondary : M.accent, x, 0.35 + i * 0.34, z, 0.49, 0.34, 0.46);
      for (const dx of [-0.17, 0.17]) box(M.wood, x + dx, 0.35 + i * 0.34, z + 0.238, 0.045, 0.32, 0.018);
      box(M.trim, x, 0.35 + i * 0.34, z + 0.250, 0.14, 0.07, 0.012);
    }
  }
  // Fire extinguisher and a readable safety plaque are fixed to the left wall.
  const x = s.left + 0.24, z = s.front - 0.77;
  box(M.steel, s.left + 0.188, 0.81, z, 0.058, 0.26, 0.16);
  cylinder(M.clay, x, 0.79, z, 0.060, 0.32, { ...tube, seg: 10 });
  cylinder(M.trim, x, 0.79, z, 0.063, 0.065, { ...tube, seg: 10 });
  box(M.dark, x, 0.98, z, 0.10, 0.045, 0.045);
  cylinder(M.brass, x, 0.958, z, 0.020, 0.055, tube);
  const noticeZ = s.front - 1.06;
  box(M.accent, s.left + 0.182, 1.93, noticeZ, 0.040, 0.28, 0.89);
  label(M, [s.fire ? 256 : 128, 456, 128, 48], s.left + 0.208, 1.93, noticeZ, 0.82, 0.22, '+x');
}

export function interior(M, s, roofAt) {
  const cell = s.bodyW / s.bays, floorDepth = s.front - s.back;
  for (let i = 0; i < s.bays; i++) {
    const x = s.left + cell * (i + 0.5);
    box(M.brass, x, 0.20, (s.front + s.back) / 2, 0.06, 0.02, floorDepth - 0.35);
  }
  // Suspended lights touch their ceiling brackets. The open front has no glass
  // curtain, garage-door plane or low wall across it.
  for (const z of [s.front - 0.78, s.back + 1.00]) for (let i = 0; i < s.bays; i++) {
    const x = s.left + cell * (i + 0.5), y = roofAt(x, z) - 0.18;
    for (const dx of [-0.24, 0.24]) cylinder(M.steel, x + dx, y + 0.065, z, 0.012, 0.12, tube);
    box(M.steel, x, y, z, 0.73, 0.065, 0.17);
    box(M.light, x, y - 0.044, z, 0.64, 0.022, 0.115);
  }
  if (s.fire) fireEquipment(M, s);
  else maintenanceEquipment(M, s);
}

export function officeInterior(M, s) {
  const x = s.entrance.x, z = -s.entrance.z + 0.48;
  box(M.wood, x, 0.83, z, 1.10, 0.065, 0.48);
  for (const dx of [-0.43, 0.43]) box(M.steel, x + dx, 0.51, z, 0.04, 0.62, 0.38);
  roundedBox(M.dark, x - 0.16, 1.10, z - 0.10, 0.40, 0.35, 0.045, 0.02, soft);
  box(M.sky, x - 0.16, 1.10, z - 0.071, 0.32, 0.25, 0.012);
  box(M.steel, x - 0.16, 0.89, z - 0.10, 0.12, 0.07, 0.14);
  box(M.trim, x + 0.32, 0.91, z + 0.04, 0.22, 0.09, 0.30);
  for (const dz of [-0.22, 0.22]) for (const dx of [-0.18, 0.18]) box(M.steel, x + dx, 0.39, z + 0.79 + dz, 0.035, 0.40, 0.035);
  roundedBox(M.accent, x, 0.62, z + 0.79, 0.46, 0.07, 0.46, 0.02, soft);
  box(M.accent, x, 0.86, z + 0.99, 0.44, 0.44, 0.045);
  for (const dz of [-0.55, 0.55]) {
    const zz = -0.045 + dz;
    box(M.wood, x - 0.41, 1.00, zz, 0.36, 0.055, 0.65);
    for (let i = 0; i < 4; i++) box(i % 2 ? M.secondary : M.accent, x - 0.41, 1.20, zz - 0.23 + i * 0.15, 0.28, 0.34, 0.10);
  }
}
