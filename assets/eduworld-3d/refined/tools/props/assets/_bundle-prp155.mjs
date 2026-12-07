// Railway vehicles: measured original silhouettes, component positions and linear GLB vertex colors.
// The original cab window is on -z; the unglazed +z end is deliberately preserved.
import { roundedBox, cylinder, transform, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { smallBox as sb, rod, sticker, discSticker, ellipseBand, hopperBody, bounds } from './_bundle-prp155-geometry.mjs';
import { ATLAS as A, railwayTextures } from './_bundle-prp155-textures.mjs';

// Each body entry was read independently from that exact original's COLOR_0 accessor.
const SOURCE = {
  'v96-lowfloor-tram-001-v1': { kind: 'tram', variant: 1, body: [0.45078579, 0.59720176, 0.64447969], windows: 6, doors: 2 },
  'v96-lowfloor-tram-003-v1': { kind: 'tram', variant: 3, body: [0.68668532, 0.50288647, 0.57758045], windows: 8, doors: 4 },
  'v96-lowfloor-tram-002-v1': { kind: 'tram', variant: 2, body: [0.54572445, 0.61720657, 0.39675522], windows: 7, doors: 3 },
  'v96-freight-rail-wagon-001-v1': { kind: 'open', variant: 1, body: [0.45078579, 0.59720176, 0.64447969], wood: [0.60382736, 0.45078579, 0.28744084] },
  'v96-freight-rail-wagon-003-v1': { kind: 'tank', variant: 3, body: [0.68668532, 0.50288647, 0.57758045], offsetX: 0.05625 },
  'v96-freight-rail-wagon-002-v1': { kind: 'hopper', variant: 2, body: [0.54572445, 0.61720657, 0.39675522] },
};
const ORIGINAL = {
  frame: [0.33245152, 0.40724021, 0.43965718], dark: [0.11697067, 0.18447499, 0.22696587],
  tire: [0.12477182, 0.16513219, 0.19461784], ivory: [0.85499263, 0.80695224, 0.68668532],
  glass: [0.55834037, 0.77582222, 0.82278574], windshield: [0.51491767, 0.71569347, 0.76815116],
};
const Y = 0.04448414068, WHEEL_Y = Y + 0.17;
const rgba = (c, k = 1) => [...c.map((v) => v * k), 1];
const srgb = (c) => c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const large = (m, x, y, z, w, h, d, r = 0.02) => roundedBox(m, x, y, z, w, h, d, r, { seg: 2, res: 0.78, uv: 0.65 });

function cylinderZ(material, x, y, z, radius, length, options = {}) {
  const part = cylinder(material, x, y, z, radius, length, { ...options, axis: 'z' });
  // kit's z-axis placement swaps y/z; reverse the triangles to retain outward front faces.
  for (let i = 0; i < part.indices.length; i += 3) [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  return part;
}

function makeMaterials(source) {
  const materials = [], M = {};
  const add = (key, color, texture) => { M[key] = materials.length; materials.push({ name: key, color: rgba(color), ...(texture === undefined ? {} : { texture }) }); };
  add('Body', source.body, 0); add('Frame', ORIGINAL.frame, 1); add('Dark', ORIGINAL.dark, 0); add('Tire', ORIGINAL.tire);
  add('Ivory', ORIGINAL.ivory, 0); add('Glass', ORIGINAL.glass, 2); add('Windscreen', ORIGINAL.windshield, 2);
  add('GlassBase', ORIGINAL.glass); add('WindBase', ORIGINAL.windshield); add('IvoryPrint', ORIGINAL.ivory, 2);
  add('Signs', [1, 1, 1], 2); add('BodyPrint', source.body, 2); add('FramePrint', ORIGINAL.frame, 2);
  add('WheelPrint', ORIGINAL.ivory, 2); add('Weld', source.body.map((v) => v * 0.94), 0);
  add('IvorySeam', ORIGINAL.ivory.map((v) => v * 0.90), 0);
  add('Lamp', srgb(PALETTE.butter)); add('TailLamp', srgb(PALETTE.clay));
  if (source.wood) { add('Wood', source.wood, 3); add('WoodSeam', source.wood.map((v) => v * 0.78)); }
  return { M, materials };
}

function bolt(M, x, y, z, facing = '+x', size = 0.023, painted = false) {
  sticker(painted ? M.BodyPrint : M.FramePrint, A.bolt, x, y, z, size, size, facing);
}

function chassis(row, source, M) {
  const L = row.d - 0.42, cx = source.offsetX || 0, bogie = L * 0.32;
  large(M.Frame, cx, Y + 0.44, 0, 1.35, 0.15, L, 0.025);
  for (const end of [-1, 1]) {
    large(M.Frame, cx, Y + 0.29, end * bogie, 1.1475, 0.22, 0.77, 0.035);
    for (const dz of [-0.22, 0.22]) {
      const z = end * bogie + dz;
      cylinder(M.Dark, cx, WHEEL_Y, z, 0.045, 1.28, { axis: 'x', seg: 8, res: 10 });
      for (const side of [-1, 1]) {
        cylinder(M.Tire, cx + side * 0.5805, WHEEL_Y, z, WHEEL_Y, 0.13, { axis: 'x', seg: 16, bevel: 0.009, res: 10 });
        cylinder(M.Dark, cx + side * 0.6505, WHEEL_Y, z, 0.153, 0.017, { axis: 'x', seg: 12, res: 10 });
        discSticker(M.WheelPrint, A.wheel, cx + side * 0.6605, WHEEL_Y, z, 0.133, side > 0 ? '+x' : '-x');
        // Rounded journal covers set the original chassis width, with a visible hex fastener.
        sb(M.Frame, cx + side * 0.668, WHEEL_Y, z, 0.025, 0.068, 0.068, 0.014);
        bolt(M, cx + side * 0.6803, WHEEL_Y, z, side > 0 ? '+x' : '-x', 0.032);
      }
    }
    for (const side of [-1, 1]) {
      // The extended variants retain the extra layers of the original suspension.
      for (let i = 0; i < source.variant + 1; i++) sb(M.Dark, cx + side * 0.624, Y + 0.29 + i * 0.025, end * bogie, 0.052, 0.022, 0.62 - i * 0.07, 0.008);
      for (const dz of [-0.25, 0.25]) sb(M.Frame, cx + side * 0.631, Y + 0.325, end * bogie + dz, 0.045, 0.13, 0.035, 0.01);
      sb(M.Frame, cx + side * 0.653, Y + 0.245, end * bogie, 0.045, 0.13, 0.058, 0.012);
      bolt(M, cx + side * 0.6754, Y + 0.245, end * bogie, side > 0 ? '+x' : '-x', 0.031);
    }
  }
  for (const end of [-1, 1]) {
    const z = end * (L / 2 + 0.08);
    sb(M.Dark, cx, Y + 0.30, z, 0.065, 0.065, 0.16, 0.018);
    sb(M.Frame, cx, Y + 0.30, end * (row.d / 2 - 0.025), 0.15, 0.10, 0.05, 0.02);
    for (const sx of [-1, 1]) {
      sb(M.Dark, cx + sx * 0.25, Y + 0.40, end * (L / 2 - 0.028), 0.16, 0.05, 0.035, 0.013);
      sb(M.Lamp, cx + sx * 0.25, Y + 0.40, end * (L / 2 - 0.006), 0.115, 0.022, 0.012, 0.005);
    }
    // Flexible brake line, its ferrule, and the gripped end step sit inside the original coupler envelope.
    rod(M.Dark, [cx + 0.19, Y + 0.40, end * (L / 2 - 0.01)], [cx + 0.19, Y + 0.26, end * (L / 2 + 0.075)], 0.013);
    sb(M.Frame, cx + 0.19, Y + 0.255, end * (L / 2 + 0.075), 0.043, 0.043, 0.035, 0.008);
    sb(M.Frame, cx - 0.45, Y + 0.40, end * (L / 2 - 0.075), 0.24, 0.045, 0.13, 0.01);
    sticker(M.Signs, A.tread, cx - 0.45, Y + 0.423, end * (L / 2 - 0.075), 0.22, 0.11, 'up');
  }
  for (const side of [-1, 1]) {
    sb(M.Dark, cx + side * 0.48, Y + 0.34, 0, 0.13, 0.18, 0.65, 0.025);
    sticker(M.Signs, A.inspection, cx + side * 0.548, Y + 0.35, 0, 0.30, 0.10, side > 0 ? '+x' : '-x');
  }
  return L;
}

function tram(row, source, M, L) {
  const bodyBottom = Y + 0.51, bodyTop = Y + 1.60;
  large(M.Body, 0, (bodyBottom + bodyTop) / 2, 0, 1.35, bodyTop - bodyBottom, L, 0.04);
  large(M.Ivory, 0, Y + 1.635, 0.1, 1.37, 0.07, L * 0.86, 0.022);
  for (const side of [-1, 1]) {
    const facing = side > 0 ? '+x' : '-x';
    for (let i = 0; i < source.windows; i++) {
      const z = L * 0.38 * (1 - 2 * i / (source.windows - 1));
      sb(M.Frame, side * 0.680, Y + 1.22, z, 0.022, 0.478, 0.378, 0.025);
      sb(M.GlassBase, side * 0.685, Y + 1.22, z, 0.012, 0.45, 0.35, 0.018);
      sticker(M.Glass, A.glass, side * 0.6912, Y + 1.22, z, 0.328, 0.425, facing);
      // A rubber lower seal and the little top vent separate each pane from the painted shell.
      sb(M.Frame, side * 0.683, Y + 0.982, z, 0.016, 0.018, 0.34, 0.005);
    }
    for (let i = 0; i < source.doors; i++) {
      const z = L * 0.20 * (1 - 2 * i / (source.doors - 1));
      // Exactly the original dark door faces and their original maximum width.
      sb(M.Dark, side * 0.693, Y + 0.90, z, 0.025, 0.77, 0.36, 0.015);
      sb(M.Frame, side * 0.701, Y + 0.90, z, 0.007, 0.715, 0.010, 0.003);
      for (const dz of [-0.052, 0.052]) sb(M.Frame, side * 0.702, Y + 0.855, z + dz, 0.007, 0.16, 0.018, 0.004);
      // The request button is recessed beside the handle, never outside the catalog width.
      sb(M.Lamp, side * 0.702, Y + 1.03, z - 0.12, 0.006, 0.027, 0.027, 0.008);
      sb(M.Frame, side * 0.690, Y + 0.515, z, 0.025, 0.018, 0.35, 0.005);
      sticker(M.Signs, A.caution, side * 0.7052, Y + 0.615, z, 0.28, 0.055, facing);
      if (i === 0) sticker(M.Signs, A.accessible, side * 0.6762, Y + 0.78, z + 0.25, 0.105, 0.105, facing);
    }
    // Flush body service door, a small grille, a fleet number and the route above the window line.
    sticker(M.BodyPrint, A.panel, side * 0.6755, Y + 0.72, L * 0.36, 0.36, 0.16, facing);
    sticker(M.BodyPrint, A.vent, side * 0.6755, Y + 0.74, -L * 0.36, 0.24, 0.16, facing);
    sticker(M.Signs, A['number' + source.variant], side * 0.676, Y + 0.66, L * 0.06, 0.22, 0.063, facing);
    sticker(M.Signs, A.route, side * 0.6755, Y + 1.525, 0, 0.82, 0.095, facing);
    sb(M.Frame, side * 0.675, bodyBottom + 0.018, 0, 0.006, 0.018, L - 0.12, 0.002);
  }
  // Keep the original single cab glazing at -z, with a substantial gasket and one parked wiper.
  sb(M.Dark, 0, Y + 1.24, -L / 2 - 0.010, 1.17, 0.538, 0.024, 0.026);
  sb(M.WindBase, 0, Y + 1.24, -L / 2 - 0.019, 1.134, 0.50, 0.017, 0.021);
  sticker(M.Windscreen, A.glass, 0, Y + 1.24, -L / 2 - 0.0278, 1.092, 0.459, '-z');
  rod(M.Dark, [0.03, Y + 1.002, -L / 2 - 0.031], [0.17, Y + 1.19, -L / 2 - 0.031], 0.009, 6);
  rod(M.Dark, [0.02, Y + 1.19, -L / 2 - 0.032], [0.36, Y + 1.19, -L / 2 - 0.032], 0.008, 6);
  for (const end of [-1, 1]) {
    const z = end * (L / 2 + 0.010), facing = end > 0 ? '+z' : '-z';
    for (const sx of [-1, 1]) {
      sb(M.Dark, sx * 0.48, Y + 0.77, z, 0.16, 0.09, 0.025, 0.023);
      sb(end < 0 ? M.Lamp : M.TailLamp, sx * 0.48, Y + 0.77, z + end * 0.014, 0.119, 0.052, 0.012, 0.018);
    }
    sticker(M.Signs, end < 0 ? A.route : A.destination, 0, Y + 1.525, end * (L / 2 + 0.002), 0.85, 0.085, facing);
    sticker(M.Signs, A['number' + source.variant], 0, Y + 0.77, end * (L / 2 + 0.002), 0.22, 0.063, facing);
    sb(M.Frame, 0, Y + 0.59, end * (L / 2 + 0.008), 1.10, 0.032, 0.026, 0.009);
  }
  // The same four-strut pantograph, at the same x/z position and height as the original.
  const roofY = Y + 1.67;
  for (const x of [-0.18, 0.18]) {
    for (const z of [0.15, 0.65]) {
      sb(M.Ivory, x, roofY + 0.018, z, 0.065, 0.036, 0.065, 0.010);
      rod(M.Frame, [x, roofY + 0.018, z], [x, row.h - 0.030, 0.40], 0.017);
    }
    cylinder(M.Dark, x, row.h - 0.030, 0.40, 0.024, 0.046, { axis: 'x', seg: 8, res: 10 });
  }
  sb(M.Frame, 0, row.h - 0.025, 0.40, 0.60, 0.05, 0.05, 0.012);
  sb(M.Dark, 0, row.h - 0.004, 0.40, 0.54, 0.008, 0.034, 0.003);
  sb(M.Ivory, 0, roofY - 0.002, -L * 0.20, 0.68, 0.03, 0.52, 0.014);
  sticker(M.IvoryPrint, A.vent, 0, roofY + 0.014, -L * 0.20, 0.47, 0.32, 'up');
  rod(M.Frame, [0.30, roofY + 0.009, -L * 0.16], [0.30, roofY + 0.009, 0.12], 0.009, 6);
}

function openWagon(row, M, L) {
  const bottom = Y + 0.55, top = row.h, h = top - bottom, end = L * 0.48;
  large(M.Wood, 0, Y + 0.575, 0, 1.35, 0.05, end * 2, 0.006);
  for (let i = 1; i < 7; i++) sb(M.WoodSeam, -0.63 + i * 0.18, Y + 0.6004, 0, 0.003, 0.001, end * 2 - 0.06, 0.0003);
  for (const side of [-1, 1]) {
    const facing = side > 0 ? '+x' : '-x';
    large(M.Body, side * 0.659, (top + bottom) / 2, 0, 0.032, h, end * 2, 0.010);
    sb(M.Body, side * 0.659, top - 0.014, 0, 0.035, 0.028, end * 2, 0.012);
    for (let i = 0; i < 6; i++) {
      const z = (i / 5 * 2 - 1) * end * 0.88;
      sb(M.Body, side * 0.6735, (top + bottom) / 2, z, 0.013, h - 0.07, 0.055, 0.008);
      for (const y of [bottom + 0.09, top - 0.09]) bolt(M, side * 0.6802, y, z, facing, 0.025, true);
    }
    sticker(M.Signs, A.freight, side * 0.6756, Y + 1.17, 0, 0.62, 0.194, facing);
    sticker(M.Signs, A.inspection, side * 0.6756, Y + 0.72, end * 0.50, 0.32, 0.107, facing);
    for (const z of [-end * 0.94, end * 0.94]) {
      sb(M.Frame, side * 0.674, bottom + 0.08, z, 0.012, 0.075, 0.10, 0.008);
      bolt(M, side * 0.6802, bottom + 0.08, z, facing, 0.035);
    }
    // Floor fixing heads remain visible from above without adding loose cargo.
    for (const z of [-end * 0.80, 0, end * 0.80]) bolt(M, side * 0.50, Y + 0.601, z, 'up', 0.027);
  }
  for (const sz of [-1, 1]) {
    large(M.Body, 0, (top + bottom) / 2, sz * (end - 0.016), 1.35, h, 0.032, 0.010);
    sb(M.Body, 0, top - 0.014, sz * (end - 0.016), 1.35, 0.028, 0.035, 0.010);
    for (const x of [-0.43, 0.43]) {
      sb(M.Frame, x, bottom + 0.05, sz * (end + 0.009), 0.16, 0.05, 0.028, 0.008);
      cylinder(M.Frame, x, bottom + 0.05, sz * (end + 0.026), 0.023, 0.19, { axis: 'x', seg: 8, res: 10 });
    }
    for (const x of [-0.56, 0.56]) {
      sb(M.Body, x, Y + 1.12, sz * (end + 0.006), 0.050, h - 0.12, 0.012, 0.008);
      for (const y of [bottom + 0.13, top - 0.12]) bolt(M, x, y, sz * (end + 0.013), sz > 0 ? '+z' : '-z', 0.025, true);
    }
    sb(M.Weld, 0, Y + 0.78, sz * (end + 0.002), 1.11, 0.009, 0.006, 0.002);
    sticker(M.Signs, A.number1, 0, Y + 1.23, sz * (end + 0.0008), 0.22, 0.073, sz > 0 ? '+z' : '-z');
  }
  // The original narrow ivory vertical latch stays on the -z end, at x = +0.405.
  sb(M.Ivory, 0.405, Y + 1.125, -end - 0.006, 0.030, 0.92, 0.012, 0.006);
  for (const y of [Y + 0.75, Y + 1.50]) sb(M.Frame, 0.405, y, -end - 0.015, 0.068, 0.028, 0.022, 0.006);
  sb(M.Frame, 0.365, Y + 0.95, -end - 0.020, 0.12, 0.025, 0.024, 0.007);
}

function tankWagon(row, source, M, L) {
  const cx = source.offsetX, cy = Y + 1.12, rx = 0.63, ry = row.h - cy, length = L * 0.86;
  const body = cylinderZ(M.Body, cx, cy, 0, rx, length, { seg: 32, bevel: 0.022, res: 10, uv: 0.65 });
  for (let i = 0; i < body.positions.length; i += 3) {
    body.positions[i + 1] = cy + (body.positions[i + 1] - cy) * (ry - 0.004) / rx;
    const n = body.normals.slice(i, i + 3); n[1] *= rx / (ry - 0.004); const len = Math.hypot(...n) || 1;
    body.normals.splice(i, 3, ...n.map((v) => v / len));
  }
  bounds(body);
  for (const z of [-length / 2 + 0.028, length / 2 - 0.028, -length * 0.28, length * 0.28]) ellipseBand(M.Weld, cx, cy, z, rx + 0.001, ry, 0.017);
  for (const z of [-L * 0.30, L * 0.30]) {
    large(M.Frame, cx, Y + 0.66, z, 0.92, 0.30, 0.15, 0.027);
    for (const side of [-1, 1]) bolt(M, cx + side * 0.461, Y + 0.66, z, side > 0 ? '+x' : '-x', 0.04);
  }
  for (const side of [-1, 1]) {
    sb(M.Body, cx + side * 0.621, cy, 0, 0.020, 0.24, 0.87, 0.012);
    sticker(M.Signs, A.water, cx + side * 0.6315, cy, 0, 0.82, 0.22, side > 0 ? '+x' : '-x');
    sticker(M.Signs, A.number3, cx + side * 0.614, cy - 0.14, -L * 0.28, 0.22, 0.065, side > 0 ? '+x' : '-x');
  }
  for (const end of [-1, 1]) {
    sticker(M.Signs, A.water, cx, cy, end * (length / 2 + 0.0004), 0.55, 0.17, end > 0 ? '+z' : '-z');
    for (const sx of [-1, 1]) bolt(M, cx + sx * 0.24, cy - 0.23, end * (length / 2 + 0.0004), end > 0 ? '+z' : '-z', 0.027, true);
  }
  // A small flush pink access cover stays within the tank's catalog height.
  sb(M.Body, cx, row.h - 0.019, L * 0.30, 0.28, 0.038, 0.32, 0.013);
  for (const x of [-0.09, 0.09]) for (const z of [-0.10, 0.10]) bolt(M, cx + x, row.h - 0.0002, L * 0.30 + z, 'up', 0.022, true);
  // Original eight-rung ladder: left side, +z half, retaining the original asymmetric x offset.
  const lz = L * 0.34, left = cx - 0.775, right = cx - 0.525, low = Y + 0.43, high = low + 1.25;
  for (const x of [left, right]) rod(M.Frame, [x, low, lz], [x, high, lz], 0.018);
  for (let i = 0; i < 8; i++) sb(M.Frame, (left + right) / 2, low + i * 1.25 / 7, lz, 0.25, 0.024, 0.024, 0.009);
  for (const y of [low + 0.12, high - 0.15]) rod(M.Frame, [right, y, lz], [cx - 0.35, y, lz], 0.012);
  rod(M.Frame, [right, high, lz], [cx - 0.15, row.h - 0.035, lz], 0.014);
  // Drain valve and handwheel on the end deck, below the rounded tank end.
  const vz = length / 2 + 0.12;
  rod(M.Frame, [cx + 0.24, Y + 0.51, vz], [cx + 0.24, Y + 0.78, vz], 0.026, 10);
  cylinderZ(M.Frame, cx + 0.24, Y + 0.77, vz + 0.018, 0.075, 0.018, { seg: 12, res: 10 });
  discSticker(M.WheelPrint, A.wheel, cx + 0.24, Y + 0.77, vz + 0.028, 0.065, '+z', 12);
  sb(M.Dark, cx + 0.24, Y + 0.51, vz - 0.035, 0.10, 0.08, 0.12, 0.02);
}

function hopperWagon(row, M, L) {
  const bottom = Y + 0.52, shoulder = Y + 1.12, top = row.h - 0.045, end = L * 0.48;
  hopperBody(M.Body, 1.35, [[bottom, -L * 0.40], [shoulder, -end], [top, -end], [top, end], [shoulder, end], [bottom, L * 0.40]]);
  large(M.Ivory, 0, row.h - 0.033, 0, 1.37, 0.034, L * 0.97, 0.010);
  for (const side of [-1, 1]) {
    const facing = side > 0 ? '+x' : '-x';
    for (const f of [-0.40, -0.24, -0.08, 0.08, 0.24, 0.40]) {
      const z = L * f, lo = bottom + 0.08, hi = top - 0.04;
      sb(M.Body, side * 0.678, (lo + hi) / 2, z, 0.014, hi - lo, 0.048, 0.007);
      for (const y of [lo + 0.05, hi - 0.05]) bolt(M, side * 0.6846, y, z, facing, 0.023, true);
    }
    sticker(M.Signs, A.grain, side * 0.6756, Y + 1.28, 0, 0.63, 0.197, facing);
    sticker(M.Signs, A.inspection, side * 0.6756, Y + 0.79, -L * 0.24 + 0.25, 0.29, 0.097, facing);
    for (const z of [-L * 0.20, L * 0.20]) {
      sb(M.Frame, side * 0.51, bottom + 0.025, z, 0.20, 0.085, 0.37, 0.015);
      rod(M.Frame, [side * 0.53, bottom + 0.04, z], [side * 0.64, bottom + 0.16, z], 0.016);
    }
    sb(M.Weld, side * 0.675, shoulder, 0, 0.006, 0.014, end * 1.92, 0.003);
  }
  for (const sz of [-1, 1]) {
    const z = sz * (end + 0.005);
    for (const x of [-0.52, 0.52]) {
      sb(M.Body, x, (top + shoulder) / 2, z, 0.047, top - shoulder - 0.05, 0.012, 0.008);
      bolt(M, x, top - 0.10, z + sz * 0.0065, sz > 0 ? '+z' : '-z', 0.026, true);
    }
    sticker(M.Signs, A.number2, 0, Y + 1.30, z + sz * 0.0015, 0.22, 0.073, sz > 0 ? '+z' : '-z');
  }
  // Ivory roof panels, ivory hinge blocks and subtle inset seams retain the original cover color.
  for (const z of [-L * 0.30, 0, L * 0.30]) {
    sb(M.IvorySeam, 0, row.h - 0.016, z, 0.666, 0.016, 0.506, 0.011);
    sb(M.Ivory, 0, row.h - 0.014, z, 0.64, 0.028, 0.48, 0.011);
    for (const x of [-0.23, 0.23]) sb(M.Frame, x, row.h - 0.004, z - 0.20, 0.06, 0.008, 0.018, 0.003);
    sb(M.Frame, 0, row.h - 0.004, z + 0.14, 0.16, 0.008, 0.025, 0.003);
  }
}

export default async function make(row) {
  const source = SOURCE[row.short]; if (!source) throw Error('prp155: unrecognized asset ' + row.short);
  const { M, materials } = makeMaterials(source), L = chassis(row, source, M);
  if (source.kind === 'tram') tram(row, source, M, L);
  else if (source.kind === 'open') openWagon(row, M, L);
  else if (source.kind === 'tank') tankWagon(row, source, M, L);
  else hopperWagon(row, M, L);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error('prp155 point budget exceeded: ' + points);
  return { materials, textures: await railwayTextures(source.kind === 'open'), bake: { far: 0.18, strength: 0.30 } };
}
