import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const C = {
  pharma: {
    kind: 0, wall: PALETTE.sand, inside: PALETTE.ivory, roof: PALETTE.teal,
    roofLine: PALETTE.navy, machine: PALETTE.mint, machine2: PALETTE.teal,
    highlight: PALETTE.butter, carton: PALETTE.sand, paper: PALETTE.cream,
    trim: PALETTE.ivory, address: 2, rackX: 0.04, rackZ: -0.445,
    machineX: 2.68, machineZ: -0.22, roofCX: 0.04, roofWidthInset: 0.20,
    roofFrontInset: 3.401, roofBackInset: 0.224, roofUnitXs: [-1.68, 0.04, 1.75],
    roofUnitZ: -1.495, extensionOffset: 2.666, windowXs: [-1.755, 0.035, 1.825],
    entryDeckX: 0.04, entryDeckZOffset: 0.0945, entryDeckW: 2.48, entryDeckD: 2.01,
  },
  device: {
    kind: 1, wall: PALETTE.cream, inside: PALETTE.ivory, roof: PALETTE.sky,
    roofLine: PALETTE.navy, machine: PALETTE.lilac, machine2: PALETTE.sky,
    highlight: PALETTE.peach, carton: PALETTE.butter, paper: PALETTE.ivory,
    trim: PALETTE.white, address: 3, rackX: -0.01, rackZ: -0.445,
    machineX: 2.30, machineZ: -0.23, roofCX: -0.01, roofWidthInset: 0.426,
    roofFrontInset: 3.09, roofBackInset: 0.226, roofUnitXs: [-1.51, -0.01, 1.49],
    roofUnitZ: -1.385, extensionOffset: 2.439, windowXs: [-1.575, -0.015, 1.555],
    entryDeckX: -0.01, entryDeckZOffset: 0.016, entryDeckW: 2.48, entryDeckD: 2.01,
  },
};

const M = {
  wall: 0, inside: 1, roof: 2, roofLine: 3, trim: 4, glass: 5,
  machine: 6, machine2: 7, metal: 8, dark: 9, carton: 10,
  paper: 11, floor: 12, warm: 13, leaf: 14, pot: 15, sign: 16,
  accent: 17, wood: 18, light: 19,
};

const linear = (rgb) => [...rgb.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const B = (m, x, y, z, w, h, d, options) => box(m, x, y, z, w, h, d, options);
const R = (m, x, y, z, w, h, d, radius = 0.025) => roundedBox(m, x, y, z, w, h, d, radius, { seg: 1, res: 10 });
const cyl = (m, x, y, z, radius, length, axis = 'y', seg = 10) => cylinder(m, x, y, z, radius, length, { axis, seg, res: 10 });

function atlas(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing);
  const u0 = (tile % 2) * 0.5, v0 = Math.floor(tile / 2) * 0.5;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = u0 + p.uvs[i] * 0.5;
    p.uvs[i + 1] = v0 + p.uvs[i + 1] * 0.5;
  }
  return p;
}

async function sharedAtlas() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f8f4e8"/>
    <g><rect x="5" y="5" width="246" height="118" rx="9" fill="#397e7c"/><rect x="11" y="11" width="234" height="106" rx="6" fill="none" stroke="#f0dea0" stroke-width="3"/><text x="128" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="#fffaf0">무균 충전</text><text x="128" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#f0dea0">의약품 생산 · CLEAN FILLING</text></g>
    <g transform="translate(256 0)"><rect x="5" y="5" width="246" height="118" rx="9" fill="#5c708c"/><rect x="11" y="11" width="234" height="106" rx="6" fill="none" stroke="#b2decd" stroke-width="3"/><text x="128" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#fffaf0">의료기기 조립</text><text x="128" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#b2decd">정밀 검사 · DEVICE ASSEMBLY</text></g>
    <g transform="translate(0 128)"><rect x="5" y="5" width="246" height="118" rx="8" fill="#fffaf0" stroke="#397e7c" stroke-width="5"/><text x="128" y="63" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="38" font-weight="bold" fill="#397e7c">12-3</text><text x="128" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#5d5144">생산동 · 출입구</text></g>
    <g transform="translate(256 128)"><rect x="5" y="5" width="246" height="118" rx="8" fill="#fffaf0" stroke="#5c708c" stroke-width="5"/><text x="128" y="63" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="38" font-weight="bold" fill="#5c708c">12-4</text><text x="128" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#5d5144">조립동 · 출입구</text></g>
  </svg>`;
  return [await drawing(svg, 512, 256)];
}

function beam(m, a, b, width, depth = width) {
  const mid = a.map((v, k) => (v + b[k]) / 2);
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = B(m, 0, 0, 0, width, Math.hypot(dx, dy, dz), depth);
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, move: mid });
}

function materials(c) {
  return [
    { name: 'Warm flat factory plaster', color: linear(c.wall) },
    { name: 'Light cleanroom interior', color: linear(c.inside) },
    { name: 'Original flat factory roof colour', color: linear(c.roof) },
    { name: 'Roof seams and enamel accents', color: linear(c.roofLine) },
    { name: 'Ivory cut edges and window frames', color: linear(c.trim) },
    { name: 'Clean flat jade industrial glazing', color: [0.347, 0.624, 0.558, 1] },
    { name: 'Factory machine enamel', color: linear(c.machine) },
    { name: 'Secondary machine enamel', color: linear(c.machine2) },
    { name: 'Matte steel fittings', color: linear(PALETTE.steel) },
    { name: 'Charcoal recesses and belt rubber', color: linear(PALETTE.charcoal) },
    { name: 'Separate packed product cartons', color: linear(c.carton) },
    { name: 'Paper labels and equipment shells', color: linear(c.paper) },
    { name: 'Sand concrete and interior floor', color: linear(PALETTE.sand) },
    { name: 'Warm indicator lights', color: linear(c.highlight) },
    { name: 'Sage planters', color: linear(PALETTE.sage) },
    { name: 'Terracotta planters', color: linear(PALETTE.clay) },
    { name: 'Shared Korean factory sign atlas', texture: 0 },
    { name: 'Factory identity accent', color: linear(c.highlight) },
    { name: 'Oak street furniture', color: linear(WOODS.oak.base) },
    { name: 'Clean ceiling light', color: linear(PALETTE.white) },
  ];
}

function shell(row, c) {
  const left = -row.w / 2, right = row.w / 2, back = -row.d / 2, front = row.entrance.z;
  const wallBottom = 0.12, wallTop = 3.31, wallH = wallTop - wallBottom;
  const wallY = (wallTop + wallBottom) / 2, wallT = 0.18;
  const bodyDepth = front - back;
  const roofY = 3.30, roofT = 0.16;

  // The roof and rear wall keep the original low, broad, flat-roofed massing.
  B(M.floor, 0, 0.06, (back + front) / 2, row.w - 0.16, 0.12, bodyDepth - 0.10);
  B(M.wall, 0, wallY, back + wallT / 2 + 0.025, row.w, wallH, wallT);
  B(M.inside, 0, 0.40, back + wallT + 0.009, row.w - 0.30, 0.42, 0.018);

  // Return walls define the production rooms while leaving the complete front cut-away open.
  const serviceDoorZ = -0.45, serviceDoorW = 0.92, serviceDoorH = 1.72;
  for (const x of [left + wallT / 2, right - wallT / 2]) {
    if (x === right - wallT / 2) {
      const a = serviceDoorZ - serviceDoorW / 2, b = serviceDoorZ + serviceDoorW / 2;
      const rearLen = a - (back + wallT / 2), frontLen = (front - wallT / 2) - b;
      if (rearLen > 0) B(M.wall, x, wallY, (back + wallT / 2 + a) / 2, wallT, wallH, rearLen);
      if (frontLen > 0) B(M.wall, x, wallY, (b + front - wallT / 2) / 2, wallT, wallH, frontLen);
      const lintelH = wallTop - wallBottom - serviceDoorH;
      B(M.wall, x, wallTop - lintelH / 2, serviceDoorZ, wallT, lintelH, serviceDoorW);
      B(M.trim, x, wallTop - 0.035, (back + front) / 2, wallT, 0.07, bodyDepth - wallT);
      continue;
    }
    B(M.wall, x, wallY, (back + front - wallT) / 2, wallT, wallH, bodyDepth - wallT);
    B(M.trim, x, wallTop - 0.035, (back + front - wallT) / 2, wallT, 0.07, bodyDepth - wallT);
  }

  // Only the short entrance bay has a front wall. The factory floor and equipment remain visible.
  const e = row.entrance, leftPanelEnd = e.x - 0.53;
  const panelW = Math.max(0.12, leftPanelEnd - left);
  B(M.wall, (left + leftPanelEnd) / 2, wallY, front - wallT / 2, panelW, wallH, wallT);
  B(M.trim, (left + leftPanelEnd) / 2, wallTop - 0.035, front - wallT / 2, panelW, 0.07, wallT + 0.025);

  // A sturdy flat roof slab covers the rear production room, ending at the source doorway plane.
  const roofBack = back + config.roofBackInset, roofFront = front - config.roofFrontInset;
  const roofDepth = roofFront - roofBack, roofW = row.w - config.roofWidthInset;
  B(M.roof, config.roofCX, roofY, (roofBack + roofFront) / 2, roofW, roofT, roofDepth);
  B(M.roofLine, config.roofCX, roofY - 0.015, roofBack + 0.035, roofW - 0.24, 0.045, 0.07);
  B(M.roofLine, config.roofCX - roofW / 2 + 0.045, roofY - 0.015, (roofBack + roofFront) / 2, 0.09, 0.045, roofDepth - 0.10);
  B(M.roofLine, config.roofCX + roofW / 2 - 0.045, roofY - 0.015, (roofBack + roofFront) / 2, 0.09, 0.045, roofDepth - 0.10);
  // The original has two lower roof housings over the right hand production wing.
  const extensionZ = front - config.extensionOffset;
  for (const x of [right - 2.015, right - 0.775]) B(M.roof, x, 3.24, extensionZ, 0.93, 0.28, 1.01);

  // Preserve the broad low teal loading step in front of the open production bay.
  B(M.roof, config.entryDeckX, 0.09, front + config.entryDeckZOffset,
    config.entryDeckW, 0.18, config.entryDeckD);

  // An interior skirting line gives the exposed wall edges a finished, readable profile.
  B(M.accent, 0, 0.30, back + wallT + 0.025, row.w - 0.24, 0.10, 0.035);
  return { left, right, back, front, wallTop, roofY, roofTop: roofY + roofT / 2, bodyDepth, roofBack, roofFront, roofDepth, roofW };
}

function windowsAndService(c, row) {
  const { left, right, back, front } = c;
  for (const x of [-2.25, 0, 2.25]) {
    const y = 2.02, w = 0.73, h = 0.59;
    // Panes sit against the rear wall; all frame bars are proud of the clean flat glass.
    B(M.glass, x, y, back + 0.020, w, h, 0.010);
    for (const dx of [-1, 1]) B(M.trim, x + dx * (w / 2 + 0.035), y, back + 0.020, 0.07, h + 0.13, 0.04);
    for (const dy of [-1, 1]) B(M.trim, x, y + dy * (h / 2 + 0.035), back + 0.020, w + 0.14, 0.07, 0.04);
    B(M.trim, x, y, back + 0.020, 0.035, h, 0.04);
    B(M.trim, x, y - 0.045, back + 0.020, w, 0.026, 0.04);
    B(M.trim, x, y - h / 2 - 0.13, back + 0.09, w + 0.22, 0.075, 0.18);
  }

  // The rear-side service door from the source remains on the right-hand return wall.
  const doorZ = -0.45, doorW = 0.92;
  const gapA = doorZ - doorW / 2, gapB = doorZ + doorW / 2;
  for (const z of [gapA - 0.035, gapB + 0.035]) B(M.trim, right - 0.09, 0.89, z, 0.18, 1.78, 0.07);
  B(M.trim, right - 0.09, 1.80, doorZ, 0.18, 0.08, doorW + 0.12);
  B(M.machine2, right - 0.025, 0.87, doorZ, 0.05, 1.55, 0.78);
  B(M.glass, right - 0.009, 1.28, doorZ, 0.018, 0.54, 0.47);
  B(M.metal, right - 0.01, 0.82, doorZ - 0.25, 0.02, 0.22, 0.035);
  B(M.trim, right - 0.07, 0.04, doorZ, 0.14, 0.08, 1.16);
  B(M.trim, right - 0.03, 1.96, doorZ + 0.55, 0.06, 0.25, 0.42);
  atlas(c.kind === 0 ? 2 : 3, right, 1.96, doorZ + 0.55, 0.34, 0.20, '+x');

  // A compact indoor AC, drain leaders, and cable trunking attach directly to the side and rear walls.
  const acX = right - 0.22, acZ = back + 1.22;
  B(M.trim, acX, 0.92, acZ, 0.34, 0.52, 0.82);
  cyl(M.dark, right - 0.04, 0.92, acZ - 0.12, 0.17, 0.025, 'x', 12);
  cyl(M.metal, right - 0.022, 0.92, acZ - 0.12, 0.04, 0.03, 'x', 10);
  for (let i = 0; i < 5; i++) B(M.metal, right - 0.018, 0.76 + i * 0.08, acZ - 0.12, 0.025, 0.018, 0.31);
  for (const x of [left + 0.27, right - 0.27]) {
    cyl(M.trim, x, 1.69, back + 0.04, 0.034, 3.02, 'y', 8);
    for (const y of [0.45, 2.93]) B(M.metal, x, y, back + 0.045, 0.10, 0.045, 0.09);
  }
}

function entrance(row, c, config) {
  const { x, z } = row.entrance;
  const leafY = 0.86, leafH = 1.62, leafW = 0.82;
  // The doorway is centred on the catalog entrance coordinate and faces +z.
  B(M.trim, x, 0.90, z - 0.025, 1.04, 1.80, 0.085);
  B(M.machine2, x, leafY, z - 0.025, leafW, leafH, 0.048);
  B(M.glass, x - 0.08, 1.23, z + 0.005, 0.47, 0.57, 0.014);
  B(M.trim, x - 0.08, 1.23, z + 0.020, 0.035, 0.57, 0.02);
  B(M.trim, x - 0.08, 1.23, z + 0.020, 0.47, 0.035, 0.02);
  B(M.paper, x + 0.17, 0.46, z + 0.018, 0.34, 0.30, 0.016);
  B(M.metal, x + 0.27, 0.86, z + 0.052, 0.035, 0.25, 0.035);
  B(M.metal, x + 0.25, 0.86, z + 0.075, 0.08, 0.035, 0.035);
  B(M.metal, x - 0.50, 0.88, z - 0.035, 0.065, 1.76, 0.11);
  B(M.metal, x + 0.50, 0.88, z - 0.035, 0.065, 1.76, 0.11);
  B(M.trim, x, 1.80, z - 0.035, 1.07, 0.08, 0.11);

  // Roof fascia sign: a small textured board touches the front edge, leaving the workshop open below.
  const sx = 0.58, sy = 2.96, signW = 2.48, signH = 0.44;
  B(M.roofLine, sx, sy, c.front + 0.035, signW + 0.10, signH + 0.08, 0.07);
  B(M.trim, sx, sy, c.front + 0.076, signW, signH, 0.012);
  atlas(config.kind, sx, sy, c.front + 0.084, signW - 0.03, signH - 0.03);
  for (const dx of [-0.94, 0.94]) B(M.metal, sx + dx, 2.73, c.front + 0.015, 0.035, 0.20, 0.045);

  // Short striped rain canopy over the original entry door, with fixed brackets and a warm light.
  const canopyY = 2.04, canopyZ = z + 0.39, canopyW = 1.36, canopyD = 0.64;
  B(M.roof, x, canopyY, canopyZ, canopyW, 0.075, canopyD);
  B(M.roofLine, x, canopyY - 0.052, canopyZ + canopyD / 2 - 0.045, canopyW, 0.035, 0.09);
  for (let i = 0; i < 6; i++) B(i % 2 ? M.trim : M.accent, x - canopyW / 2 + 0.12 + i * 0.224, canopyY + 0.043, canopyZ, 0.112, 0.012, canopyD - 0.08);
  for (const side of [-1, 1]) {
    beam(M.metal, [x + side * 0.48, 1.82, z + 0.09], [x + side * 0.48, 2.00, z + 0.60], 0.035);
  }
  B(M.dark, x + 0.64, 1.79, z + 0.10, 0.18, 0.22, 0.07);
  B(M.light, x + 0.64, 1.79, z + 0.142, 0.13, 0.14, 0.02);
  B(M.trim, x - 0.65, 1.52, z + 0.01, 0.34, 0.17, 0.035);
  atlas(config.address, x - 0.65, 1.52, z + 0.032, 0.31, 0.14);

  // Tread and level approach fill the original long front landing to the catalog footprint edge.
  const apronD = row.d / 2 - z;
  B(M.floor, x, 0.06, (z + row.d / 2) / 2, 2.12, 0.12, apronD);
  B(M.trim, x, 0.145, z + 0.16, 1.22, 0.045, 0.32);
  B(M.floor, x, 0.025, row.d / 2 - 0.045, 2.24, 0.05, 0.09);
}

function rearRoofUnits(row, c, config) {
  const ys = c.roofTop;
  const xs = [-2.18, -0.10, 1.98];
  const zs = [-2.20, -2.75, -2.05];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i], z = zs[i], w = i === 1 ? 0.86 : 0.78, d = 0.62;
    B(M.roofLine, x, ys + 0.055, z, w + 0.10, 0.11, d + 0.10);
    B(M.trim, x, ys + 0.225, z, w, 0.34, d);
    B(M.paper, x, ys + 0.405, z, w + 0.035, 0.045, d + 0.035);
    const faceZ = z + d / 2 + 0.006;
    B(M.dark, x, ys + 0.21, faceZ, w * 0.72, 0.22, 0.012);
    for (let k = 0; k < 4; k++) B(M.metal, x, ys + 0.13 + k * 0.052, faceZ + 0.009, w * 0.68, 0.013, 0.014);
    for (const dx of [-0.28, 0.28]) B(M.roofLine, x + dx, ys + 0.425, z, 0.025, 0.018, d * 0.82);
  }
  // A restrained round exhaust stack supplies the source roof's raised plant equipment silhouette.
  const ventX = row.w / 2 - 0.72, ventZ = -2.87;
  cyl(M.metal, ventX, row.h - 0.19, ventZ, 0.12, 0.34, 'y', 10);
  cyl(M.roofLine, ventX, row.h - 0.025, ventZ, 0.17, 0.05, 'y', 10);
  B(M.trim, ventX, ys + 0.035, ventZ, 0.40, 0.07, 0.40);
}

function shelfAndCartons(row, c, config) {
  const x = -0.92 + config.rackOffset, z = row.entrance.z - 0.91, w = 2.36, depth = 0.82;
  const levels = [0.53, 1.39, 2.25];
  B(M.floor, x, 0.205, z - 0.10, w + 0.10, 0.17, depth + 0.12);
  for (const dx of [-w / 2 + 0.07, w / 2 - 0.07]) {
    B(M.machine2, x + dx, 1.47, z - 0.035, 0.11, 2.50, 0.12);
    B(M.roofLine, x + dx, 1.47, z + 0.04, 0.14, 2.50, 0.055);
    B(M.trim, x + dx, 1.52, z + depth / 2 + 0.015, 0.16, 2.55, 0.045);
  }
  for (let tier = 0; tier < levels.length; tier++) {
    const y = levels[tier];
    B(M.metal, x, y, z, w, 0.085, depth);
    B(M.trim, x, y - 0.055, z + depth / 2 + 0.025, w, 0.035, 0.055);
    for (let j = 0; j < 3; j++) {
      const cx = x + (j - 1) * 0.70;
      const cartonW = 0.62, cartonH = tier === 2 ? 0.48 : 0.49, cartonD = 0.57;
      const bottom = y + 0.065;
      B(M.carton, cx, bottom + cartonH / 2, z, cartonW, cartonH, cartonD);
      B(M.paper, cx, bottom + cartonH + 0.006, z, cartonW * 0.72, 0.012, cartonD * 0.82);
      B(M.paper, cx - 0.18, bottom + cartonH * 0.50, z + cartonD / 2 + 0.008, 0.055, cartonH * 0.82, 0.012);
      if (j === 0 && tier !== 1) B(M.trim, cx + 0.10, bottom + cartonH * 0.61, z + cartonD / 2 + 0.011, 0.22, 0.12, 0.014);
    }
  }
  B(M.roofLine, x, 2.76, z + depth / 2 + 0.04, w, 0.055, 0.07);
  atlas(config.kind, x, 2.78, z + depth / 2 + 0.08, 0.78, 0.20);
}

function fillLine(row, c, config) {
  const x = 1.50, z = row.entrance.z + config.machineZ, w = 2.34, d = 0.90;
  // Keep the open-front automated filler recognizable: two tall housings flank the original machine zone.
  B(M.metal, x, 0.80, z - 0.03, w, 0.12, d);
  B(M.dark, x, 0.875, z + 0.03, w - 0.12, 0.035, d - 0.16);
  for (const dx of [-0.92, 0.92]) {
    B(M.machine, x + dx, 1.29, z - 0.07, 0.46, 1.55, 0.72);
    B(M.machine2, x + dx, 0.42, z - 0.07, 0.56, 0.46, 0.80);
    B(M.trim, x + dx, 2.10, z + 0.305, 0.50, 0.12, 0.10);
    B(M.dark, x + dx, 1.45, z + 0.302, 0.31, 0.52, 0.015);
    B(M.machine2, x + dx, 1.45, z + 0.314, 0.25, 0.43, 0.014);
    B(M.metal, x + dx, 0.55, z + 0.35, 0.50, 0.055, 0.07);
  }
  B(M.machine, x, 2.22, z - 0.07, 2.02, 0.20, 0.78);
  B(M.trim, x, 2.34, z - 0.07, 1.78, 0.08, 0.66);
  for (const dx of [-0.68, 0.68]) B(M.metal, x + dx, 2.46, z - 0.07, 0.065, 0.22, 0.07);
  B(M.metal, x, 2.55, z - 0.07, 1.40, 0.055, 0.10);
  for (let i = 0; i < 5; i++) {
    const bx = x - 0.56 + i * 0.28;
    cyl(M.glass, bx, 1.04, z + 0.16, 0.082, 0.31, 'y', 10);
    cyl(M.paper, bx, 1.21, z + 0.16, 0.09, 0.055, 'y', 8);
    cyl(M.roofLine, bx, 1.40, z + 0.16, 0.025, 0.34, 'y', 8);
  }
  for (let i = 0; i < 5; i++) {
    const nx = x - 0.56 + i * 0.28;
    cyl(M.metal, nx, 2.12, z - 0.08, 0.026, 0.30, 'y', 8);
    cyl(M.accent, nx, 1.94, z - 0.08, 0.052, 0.045, 'y', 8);
  }
  // Touching stainless transfer pipes lead from the rear wall into the fill heads.
  B(M.metal, x, 2.70, z - 0.40, 1.55, 0.055, 0.055);
  for (const dx of [-0.58, 0, 0.58]) {
    B(M.metal, x + dx, 2.56, z - 0.40, 0.045, 0.27, 0.045);
    B(M.metal, x + dx, 2.43, z - 0.22, 0.045, 0.045, 0.36);
  }
  // A compact operator panel with physical buttons and a flat blue display.
  B(M.roofLine, x + 1.23, 1.66, z + 0.06, 0.07, 1.00, 0.08);
  B(M.machine2, x + 1.23, 1.66, z + 0.12, 0.54, 0.78, 0.12);
  B(M.dark, x + 1.23, 1.78, z + 0.19, 0.37, 0.26, 0.014);
  B(M.glass, x + 1.23, 1.78, z + 0.201, 0.32, 0.20, 0.012);
  for (let i = 0; i < 3; i++) cyl(i === 0 ? M.accent : M.light, x + 1.14 + i * 0.12, 1.45, z + 0.205, 0.035, 0.025, 'z', 8);
}

function deviceAssembly(row, c, config) {
  const x = 1.54, z = row.entrance.z + config.machineZ, w = 2.52;
  // An open precision-assembly gantry, twin inspection tables, and distinct finished devices.
  B(M.metal, x, 0.79, z, w, 0.12, 0.96);
  B(M.dark, x, 0.86, z + 0.06, w - 0.14, 0.035, 0.78);
  for (const dx of [-1.05, 1.05]) {
    B(M.machine, x + dx, 1.47, z - 0.04, 0.31, 1.64, 0.52);
    B(M.machine2, x + dx, 2.34, z - 0.04, 0.43, 0.18, 0.70);
    B(M.roofLine, x + dx, 1.48, z + 0.235, 0.19, 0.82, 0.035);
    B(M.paper, x + dx, 0.45, z + 0.05, 0.43, 0.40, 0.62);
  }
  B(M.machine, x, 2.42, z - 0.04, 2.40, 0.17, 0.64);
  B(M.metal, x, 2.53, z - 0.04, 2.12, 0.055, 0.72);
  for (let i = 0; i < 4; i++) {
    const bx = x - 0.63 + i * 0.42;
    B(M.paper, bx, 1.05, z + 0.07, 0.30, 0.36, 0.33);
    B(M.machine2, bx, 1.26, z + 0.07, 0.26, 0.08, 0.29);
    B(M.dark, bx, 1.27, z + 0.225, 0.15, 0.065, 0.012);
    B(M.accent, bx + 0.08, 0.96, z + 0.245, 0.045, 0.045, 0.014);
    cyl(M.metal, bx, 0.88, z - 0.15, 0.09, 0.045, 'y', 10);
  }
  // Precision camera heads and a suspended inspection lamp hang from the original machine frame.
  for (const dx of [-0.64, 0, 0.64]) {
    B(M.metal, x + dx, 2.22, z - 0.04, 0.045, 0.43, 0.045);
    B(M.dark, x + dx, 2.00, z + 0.12, 0.19, 0.16, 0.18);
    B(M.light, x + dx, 1.91, z + 0.12, 0.15, 0.025, 0.15);
  }
  // Side workbench, seated tester, gauge and keyboard make this an assembly room rather than a filler line.
  const tx = -0.02, tz = z - 0.13;
  B(M.wood, tx, 1.02, tz, 1.16, 0.10, 0.62);
  for (const dx of [-0.47, 0.47]) for (const dz of [-0.21, 0.21]) B(M.metal, tx + dx, 0.58, tz + dz, 0.055, 0.83, 0.055);
  B(M.dark, tx, 1.28, tz - 0.14, 0.46, 0.36, 0.045);
  B(M.glass, tx, 1.28, tz - 0.112, 0.39, 0.27, 0.012);
  B(M.metal, tx, 1.10, tz + 0.16, 0.48, 0.025, 0.16);
  for (let i = 0; i < 4; i++) cyl(i === 0 ? M.accent : M.light, tx - 0.15 + i * 0.10, 1.09, tz + 0.25, 0.025, 0.018, 'y', 8);
}

function roomLife(row, c, config) {
  const { left, right, back, front, roofY } = c;
  // Ceiling battens stop over the rear work area; nothing spans or closes the cut-away front.
  for (const x of [-1.65, 1.50]) {
    B(M.metal, x, roofY - 0.09, back + 1.15, 0.88, 0.045, 0.14);
    B(M.light, x, roofY - 0.12, back + 1.15, 0.72, 0.018, 0.10);
  }
  B(M.metal, 0, 2.94, back + 1.20, 3.30, 0.035, 0.035);
  // Safety notice on the inside of the back wall; the sign face is offset from its backing.
  B(M.trim, left + 0.46, 2.73, back + 0.115, 0.48, 0.42, 0.06);
  atlas(config.kind, left + 0.46, 2.73, back + 0.148, 0.43, 0.36);

  // A bench and labeled waste bin sit beside the opening, clear of the machine aisle.
  const bx = right - 1.02, bz = front - 0.57;
  for (const dx of [-0.58, 0.58]) {
    for (const dz of [-0.13, 0.13]) B(M.metal, bx + dx, 0.27, bz + dz, 0.055, 0.30, 0.055);
    B(M.metal, bx + dx, 0.53, bz - 0.15, 0.04, 0.48, 0.04);
  }
  for (let i = 0; i < 3; i++) B(M.wood, bx, 0.43, bz - 0.14 + i * 0.14, 1.34, 0.07, 0.12);
  B(M.wood, bx, 0.67, bz - 0.16, 1.34, 0.09, 0.045);
  B(M.machine2, right - 0.36, 0.40, front - 0.31, 0.31, 0.52, 0.30);
  B(M.trim, right - 0.36, 0.67, front - 0.31, 0.34, 0.045, 0.33);
  B(M.dark, right - 0.36, 0.56, front - 0.147, 0.17, 0.10, 0.012);

  // Two pots and a wall-mounted bicycle hoop bring a little street life to the production frontage.
  plant(left + 0.48, front - 0.45, 0.12, 0.82);
  plant(right - 0.48, front - 1.36, 0.12, 0.78);
  for (const dx of [-0.30, 0.30]) cyl(M.metal, left + 0.92 + dx, 0.37, front - 0.42, 0.025, 0.44, 'y', 8);
  B(M.metal, left + 0.92, 0.57, front - 0.42, 0.62, 0.035, 0.035);
  B(M.machine2, right - 0.50, 1.82, front - 0.14, 0.34, 0.22, 0.05);
}

function plant(x, z, floor = 0.12, scale = 1) {
  cyl(M.pot, x, floor + 0.14 * scale, z, 0.14 * scale, 0.28 * scale, 'y', 8);
  cyl(M.dark, x, floor + 0.284 * scale, z, 0.12 * scale, 0.012 * scale, 'y', 8);
  cyl(M.leaf, x, floor + 0.46 * scale, z, 0.018 * scale, 0.38 * scale, 'y', 6);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, y = floor + (0.47 + (i % 2) * 0.06) * scale;
    const p = R(i % 2 ? M.leaf : M.machine2, x + Math.cos(a) * 0.06 * scale, y, z + Math.sin(a) * 0.06 * scale,
      0.20 * scale, 0.06 * scale, 0.11 * scale, 0.018 * scale);
    transform(p, { rotZ: i % 2 ? 24 : -24, rotY: i * 90, about: [x, y, z], move: [Math.cos(a) * 0.04 * scale, 0, Math.sin(a) * 0.04 * scale] });
  }
}

export default async function makeFactory(row, kind) {
  const config = kind === 'pharma' ? C.pharma : C.device;
  const c = shell(row, config);
  windowsAndService(c, row);
  entrance(row, c, config);
  rearRoofUnits(row, c, config);
  shelfAndCartons(row, c, config);
  if (config.kind === 0) fillLine(row, c, config);
  else deviceAssembly(row, c, config);
  roomLife(row, c, config);
  return { materials: materials(config), textures: await sharedAtlas(), bake: { strength: 0.15 } };
}
