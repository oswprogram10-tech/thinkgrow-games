import { roundedBox, box, cylinder, transform } from '../../kit.mjs';

// Original GLBs use these colours on the corresponding coat, shell, bill/feet and
// eye details. Keep their distinctive palette while giving the silhouettes a
// softer, more crafted finish.
const materials = [
  { name: 'Warm ivory coat', color: [206 / 255, 194 / 255, 166 / 255, 1] },
  { name: 'Charcoal hooves', color: [24 / 255, 32 / 255, 37 / 255, 1] },
  { name: 'Cream highlights', color: [235 / 255, 214 / 255, 183 / 255, 1] },
  { name: 'Cow brown markings', color: [101 / 255, 87 / 255, 72 / 255, 1] },
  { name: 'Goat warm coat', color: [146 / 255, 121 / 255, 87 / 255, 1] },
  { name: 'Goat muzzle', color: [171 / 255, 112 / 255, 104 / 255, 1] },
  { name: 'Golden bill and feet', color: [156 / 255, 121 / 255, 59 / 255, 1] },
  { name: 'Heron blue-grey plumage', color: [107 / 255, 128 / 255, 136 / 255, 1] },
  { name: 'Turtle deep green', color: [81 / 255, 118 / 255, 74 / 255, 1] },
  { name: 'Turtle body green', color: [107 / 255, 125 / 255, 86 / 255, 1] },
  { name: 'Turtle underside', color: [168 / 255, 149 / 255, 91 / 255, 1] },
  { name: 'Turtle shell', color: [151 / 255, 161 / 255, 107 / 255, 1] },
  { name: 'Deep eyes', color: [16 / 255, 22 / 255, 27 / 255, 1] },
];

const rbox = (mat, x, y, z, w, h, d, r = 0.04, res = 0.18) =>
  roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: Math.max(res, 0.26) });
const disk = (mat, x, y, z, radius, depth = 0.018) =>
  cylinder(mat, x, y, z, radius, depth, { axis: 'z', seg: 8, bevel: 0.004, res: 0.1 });
const leg = (mat, x, z, yTop, width, height, depth = width) =>
  rbox(mat, x, yTop - height / 2, z, width, height, depth, Math.min(width, depth) * 0.28, 0.16);

function cow(row) {
  const w = row.w, d = row.d, h = row.h, end = d / 2;
  rbox(0, 0, 0.99, -0.12, w * 0.88, 0.69, d * 0.56, 0.27, 0.17);
  rbox(0, 0, 1.08, 0.39, w * 0.76, 0.62, 0.58, 0.23, 0.17);
  const neck = rbox(0, 0, 1.38, 0.57, 0.39, 0.59, 0.40, 0.16, 0.18);
  transform(neck, { rotX: 10, about: [0, 1.38, 0.57] });
  rbox(0, 0, 1.57, 0.78, 0.40, 0.41, 0.40, 0.18, 0.15);
  // Soft-edged brown coat patches sit on the same flanks and back as the source.
  for (const s of [-1, 1]) {
    rbox(3, s * 0.345, 1.07, -0.32, 0.022, 0.25, 0.39, 0.01, 0.12);
    rbox(3, s * 0.34, 1.08, 0.08, 0.02, 0.20, 0.24, 0.01, 0.10);
    rbox(0, s * 0.33475, 1.66, 0.72, 0.15, 0.11, 0.24, 0.045, 0.1);
    disk(12, s * 0.155, 1.59, 0.974, 0.034, 0.018);
    disk(2, s * 0.148, 1.601, 0.987, 0.010, 0.008);
    // Two rounded horn segments create a gentle outward sweep.
    const horn = rbox(0, s * 0.195, 1.755, 0.675, 0.085, 0.15, 0.085, 0.038, 0.1);
    transform(horn, { rotZ: -s * 16, about: [s * 0.195, 1.755, 0.675] });
    const tip = rbox(0, s * 0.235, 1.8468582584, 0.66, 0.062, 0.12, 0.065, 0.028, 0.09);
    transform(tip, { rotZ: -s * 22, about: [s * 0.235, 1.8468582584, 0.66] });
  }
  rbox(3, 0, 1.294, -0.28, 0.26, 0.022, 0.34, 0.01, 0.12);
  // Broad muzzle, two dark nostrils and a small lower lip.
  rbox(0, 0, 1.405, 1.057, 0.34, 0.25, 0.28, 0.105, 0.12);
  disk(1, -0.083, 1.425, 1.1964, 0.021, 0.013);
  disk(1, 0.083, 1.425, 1.1964, 0.021, 0.013);
  rbox(2, 0, 1.327, 1.16, 0.17, 0.035, 0.055, 0.015, 0.08);
  // Four sturdy lower legs, neat dark cloven hooves and subtle ankle cuffs.
  for (const x of [-0.23, 0.23]) for (const z of [-0.61, 0.36]) {
    leg(0, x, z, 0.72, 0.125, 0.60, 0.14);
    rbox(1, x, 0.065, z + 0.012, 0.15, 0.13, 0.18, 0.04, 0.1);
    rbox(2, x, 0.145, z + 0.012, 0.133, 0.025, 0.15, 0.01, 0.08);
  }
  // Tapered tail with its dark switch; its tip defines the catalog rear extent.
  rbox(0, 0, 0.97, -0.79, 0.072, 0.075, 0.48, 0.03, 0.12);
  rbox(1, 0, 0.94, -end + 0.055, 0.083, 0.09, 0.11, 0.04, 0.08);
  return { materials, textures: [] };
}

function sheep(row) {
  const d = row.d, h = row.h, end = d / 2;
  rbox(0, 0, 0.675, -0.07, 0.45, 0.43, 0.78, 0.20, 0.17);
  // Compact, overlapping curls retain the source's pillowy fleece silhouette.
  for (const z of [-0.34, -0.13, 0.08, 0.27]) {
    for (const x of [-0.145, 0, 0.145]) {
      rbox(0, x, 0.86, z, 0.17, 0.17, 0.19, 0.075, 0.13);
    }
  }
  for (const x of [-0.19, 0.19]) {
    rbox(0, x, 0.68, -0.13, 0.14, 0.19, 0.20, 0.065, 0.13);
    rbox(0, x, 0.78, 0.13, 0.12, 0.17, 0.18, 0.055, 0.13);
  }
  // Crown curls and a soft, forward-facing face.
  for (const x of [-0.09, 0, 0.09]) rbox(0, x, 1.008, 0.41, 0.105, 0.13, 0.12, 0.052, 0.09);
  rbox(0, 0, 0.91, 0.47, 0.25, 0.29, 0.31, 0.12, 0.12);
  rbox(0, 0, 0.80, 0.63, 0.20, 0.17, 0.16, 0.07, 0.1);
  for (const s of [-1, 1]) {
    rbox(0, s * 0.2207, 0.91, 0.41, 0.12, 0.10, 0.22, 0.04, 0.1);
    disk(12, s * 0.105, 0.925, 0.615, 0.024, 0.015);
    disk(2, s * 0.101, 0.935, 0.628, 0.008, 0.006);
  }
  disk(1, -0.035, 0.80, 0.71565, 0.012, 0.008);
  disk(1, 0.035, 0.80, 0.71565, 0.012, 0.008);
  for (const x of [-0.15, 0.15]) {
    leg(0, x, -0.35, 0.49, 0.075, 0.47, 0.09);
    leg(0, x, 0.25, 0.49, 0.075, 0.47, 0.09);
    rbox(1, x, 0.045, -0.35, 0.105, 0.09, 0.12, 0.028, 0.08);
    rbox(1, x, 0.045, 0.25, 0.105, 0.09, 0.12, 0.028, 0.08);
  }
  rbox(0, 0, 0.72, -0.50, 0.10, 0.12, 0.24, 0.05, 0.1);
  rbox(0, 0, 0.71, -end + 0.05, 0.12, 0.13, 0.10, 0.05, 0.08);
  // A few raised crown curls reach the exact woolly top while remaining rounded.
  rbox(0, 0, h - 0.055, 0.02, 0.14, 0.11, 0.15, 0.05, 0.08);
  return { materials, textures: [] };
}

function goat(row) {
  const d = row.d, h = row.h, end = d / 2;
  rbox(4, 0, 0.69, -0.10, 0.34, 0.48, 0.79, 0.16, 0.16);
  const chest = rbox(4, 0, 0.94, 0.40, 0.27, 0.48, 0.34, 0.12, 0.13);
  transform(chest, { rotX: 8, about: [0, 0.94, 0.40] });
  rbox(4, 0, 1.15, 0.55, 0.22, 0.24, 0.25, 0.09, 0.10);
  rbox(0, 0, 1.15, 0.675, 0.19, 0.19, 0.21, 0.08, 0.09);
  rbox(5, 0, 1.095, 0.80, 0.14, 0.105, 0.115, 0.045, 0.08);
  for (const s of [-1, 1]) {
    // Long ears angle outward and slightly down; horns sweep upward in two steps.
    const ear = rbox(4, s * 0.11605, 1.145, 0.56, 0.12, 0.08, 0.25, 0.035, 0.09);
    transform(ear, { rotY: s * 18, rotZ: s * 10, about: [s * 0.11605, 1.145, 0.56] });
    const hornBase = rbox(0, s * 0.07, 1.245, 0.52, 0.06, 0.14, 0.065, 0.026, 0.08);
    transform(hornBase, { rotZ: -s * 13, about: [s * 0.07, 1.245, 0.52] });
    const hornTip = rbox(0, s * 0.09, h - 0.05308065, 0.50, 0.045, 0.11, 0.05, 0.02, 0.07);
    transform(hornTip, { rotZ: -s * 18, about: [s * 0.09, h - 0.05308065, 0.50] });
    disk(12, s * 0.082, 1.17, 0.776, 0.021, 0.012);
    disk(2, s * 0.078, 1.178, 0.787, 0.007, 0.006);
  }
  // Short chin beard, nostrils and a naturally raised tail.
  rbox(4, 0, 0.99, 0.65, 0.085, 0.16, 0.09, 0.035, 0.08);
  disk(1, -0.035, 1.095, 0.8608, 0.010, 0.007);
  disk(1, 0.035, 1.095, 0.8608, 0.010, 0.007);
  for (const s of [-1, 1]) for (const z of [-0.60, 0.35]) {
    leg(4, s * 0.105, z, 0.48, 0.07, 0.47, 0.08);
    rbox(1, s * 0.105, 0.045, z + 0.01, 0.09, 0.09, 0.105, 0.024, 0.07);
  }
  const tail = rbox(4, 0, 0.91, -0.67, 0.055, 0.06, 0.35, 0.024, 0.08);
  transform(tail, { rotX: 17, about: [0, 0.91, -0.67] });
  rbox(4, 0, 0.96, -end + 0.045, 0.085, 0.08, 0.09, 0.035, 0.07);
  return { materials, textures: [] };
}

function duck(row) {
  const d = row.d, h = row.h, end = d / 2;
  rbox(0, 0, 0.275, -0.045, 0.215, 0.22, 0.40, 0.10, 0.13);
  rbox(0, 0, 0.383, 0.14, 0.16, 0.16, 0.17, 0.075, 0.10);
  rbox(0, 0, 0.324, 0.102, 0.13, 0.16, 0.17, 0.06, 0.09);
  // Folded wings and two small tail feathers stay in the original ivory coat.
  for (const s of [-1, 1]) {
    rbox(0, s * 0.091, 0.292, -0.10, 0.065, 0.105, 0.24, 0.03, 0.08);
    rbox(0, s * 0.045, 0.307, -0.27, 0.055, 0.07, 0.16, 0.025, 0.08);
    rbox(0, s * 0.12035, 0.292, -0.10, 0.045, 0.085, 0.15, 0.025, 0.07);
    disk(12, s * 0.058, 0.402, 0.218, 0.019, 0.012);
    disk(2, s * 0.055, 0.41, 0.229, 0.006, 0.005);
  }
  // Broad golden bill at the front; tiny nostril marks are set just behind its tip.
  rbox(6, 0, 0.341, 0.28, 0.12, 0.068, 0.14, 0.025, 0.08);
  disk(1, -0.027, 0.361, 0.312, 0.006, 0.004);
  disk(1, 0.027, 0.361, 0.312, 0.006, 0.004);
  for (const s of [-1, 1]) {
    leg(6, s * 0.07, -0.005, 0.20, 0.025, 0.19, 0.028);
    rbox(6, s * 0.07, 0.034, -0.035, 0.10, 0.045, 0.105, 0.018, 0.06);
    // Three short webbed toes per foot.
    for (const t of [-1, 0, 1]) {
      const toe = rbox(6, s * 0.07 + t * 0.035, 0.015, 0.01 + Math.abs(t) * 0.012, 0.028, 0.03, 0.115, 0.012, 0.05);
      transform(toe, { rotY: -t * 17, about: [s * 0.07 + t * 0.035, 0.015, 0.01 + Math.abs(t) * 0.012] });
    }
  }
  // Crown reaches exact catalog height; beak and tail establish front/back extents.
  rbox(0, 0, h - 0.055, 0.14, 0.13, 0.11, 0.13, 0.05, 0.08);
  // A little rump feather sits at the rear edge.
  rbox(0, 0, 0.29, -end + 0.055, 0.105, 0.08, 0.11, 0.035, 0.06);
  return { materials, textures: [] };
}

function heron(row) {
  const d = row.d, w = row.w, h = row.h, end = d / 2;
  rbox(7, 0, 0.88, -0.17, 0.30, 0.35, 0.50, 0.14, 0.14);
  // Subtle layered wing feathers and a light lower breast patch.
  for (const s of [-1, 1]) {
    rbox(7, s * 0.145, 0.91, -0.18, 0.0748, 0.21, 0.34, 0.025, 0.08);
    rbox(7, s * 0.13, 0.81, -0.31, 0.045, 0.10, 0.21, 0.02, 0.07);
  }
  rbox(0, 0, 0.73, -0.13, 0.22, 0.06, 0.23, 0.025, 0.08);
  const neckLower = rbox(7, 0, 1.15, 0.045, 0.105, 0.54, 0.12, 0.048, 0.11);
  transform(neckLower, { rotX: 5, about: [0, 1.15, 0.045] });
  rbox(7, 0, 1.43, 0.13, 0.15, 0.18, 0.16, 0.07, 0.09);
  // Narrow golden bill and eye pair, aimed toward +z just like the source.
  rbox(6, 0, 1.445, 0.3538, 0.062, 0.055, 0.29, 0.018, 0.06);
  for (const s of [-1, 1]) {
    disk(12, s * 0.067, 1.462, 0.214, 0.017, 0.01);
    disk(2, s * 0.065, 1.468, 0.223, 0.0055, 0.004);
    // Long, slim legs, with three splayed toes on each foot.
    leg(6, s * 0.085, -0.16, 0.73, 0.027, 0.70, 0.03);
    rbox(6, s * 0.085, 0.02, -0.13, 0.035, 0.04, 0.12, 0.012, 0.05);
    for (const t of [-1, 0, 1]) {
      const toe = rbox(6, s * 0.085 + t * 0.035, 0.0125, -0.035 + t * 0.005, 0.018, 0.025, 0.15, 0.008, 0.04);
      transform(toe, { rotY: -t * 20, about: [s * 0.085 + t * 0.035, 0.0125, -0.035 + t * 0.005] });
    }
  }
  // Slim rear plume creates the source's pointed tail without changing its shape.
  rbox(7, 0, 0.91, -0.4038, 0.12, 0.11, 0.19, 0.045, 0.07);
  rbox(7, 0, 0.88, -end + 0.065, 0.105, 0.075, 0.13, 0.03, 0.06);
  // Crown tuft is short, blue-grey and within the original head silhouette.
  rbox(7, 0, h - 0.055, 0.105, 0.08, 0.11, 0.10, 0.035, 0.06);
  return { materials, textures: [] };
}

function turtle(row) {
  const d = row.d, w = row.w, h = row.h, endX = w / 2, endZ = d / 2;
  // Plastron, low rounded body, and a lifted olive carapace.
  rbox(10, 0, 0.085, -0.015, 0.68, 0.17, 0.82, 0.13, 0.15);
  rbox(9, 0, 0.155, -0.015, 0.72, 0.23, 0.88, 0.17, 0.15);
  rbox(11, 0, h / 2 + 0.02, -0.03, 0.39, h - 0.09, 0.59, 0.17, 0.14);
  // Raised carapace scutes: same shell colour, with soft, visible panel edges.
  for (const x of [-0.095, 0.095]) for (const z of [-0.19, 0.0, 0.19]) {
    rbox(11, x, 0.4638, z - 0.03, 0.13, 0.045, 0.15, 0.05, 0.07);
  }
  // Broad front flippers and shorter rear flippers, each with rounded tips.
  for (const s of [-1, 1]) {
    const fore = rbox(8, s * 0.476945, 0.06, 0.17, 0.66, 0.12, 0.20, 0.08, 0.12);
    transform(fore, { rotY: -s * 15, about: [s * 0.476945, 0.06, 0.17] });
    const rear = rbox(8, s * 0.42, 0.055, -0.34, 0.55, 0.11, 0.18, 0.07, 0.1);
    transform(rear, { rotY: s * 14, about: [s * 0.42, 0.13, -0.34] });
    // Small blunt claw tips match the original green limbs, without new colours.
    for (const t of [-1, 0, 1]) {
      rbox(9, s * (0.73 + t * 0.018), 0.025, 0.30 + t * 0.025, 0.06, 0.05, 0.07, 0.02, 0.05);
    }
  }
  // Neck and head point forward; eyes and nostrils remain small and dark.
  rbox(9, 0, 0.26, 0.47, 0.22, 0.18, 0.30, 0.08, 0.10);
  rbox(8, 0, 0.30, 0.57, 0.25, 0.18, 0.2875, 0.085, 0.1);
  for (const s of [-1, 1]) {
    disk(12, s * 0.093, 0.335, 0.674, 0.018, 0.012);
    disk(2, s * 0.09, 0.342, 0.685, 0.0055, 0.004);
    disk(1, s * 0.022, 0.317, 0.694, 0.006, 0.004);
  }
  // Small tapered tail finishes the back; extend flipper tips to the exact width.
  rbox(8, 0, 0.16, -0.53, 0.10, 0.08, 0.29, 0.035, 0.08);
  rbox(9, 0, 0.115, -endZ + 0.045, 0.17, 0.07, 0.09, 0.03, 0.06);
  // Splay side flippers so their outermost points match the catalog half-width.
  const xTip = endX;
  for (const s of [-1, 1]) {
    const tip = rbox(8, s * (xTip - 0.048055), 0.12, 0.20, 0.09, 0.07, 0.12, 0.035, 0.06);
    transform(tip, { rotY: -s * 8, about: [s * (xTip - 0.048055), 0.12, 0.20] });
  }
  return { materials, textures: [] };
}

export default async function make(row) {
  switch (row.short) {
    case 'animals-farmanimal-003': return cow(row);
    case 'animals-farmanimal-001': return sheep(row);
    case 'animals-farmanimal-002': return goat(row);
    case 'animals-bird-002': return duck(row);
    case 'animals-bird-003': return heron(row);
    case 'animals-aquaticlife-002': return turtle(row);
    default: throw new Error(`Unsupported prop in prp235: ${row.short}`);
  }
}
