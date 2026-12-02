import { box as cube, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

// Original colour swatches were read from each GLB's vertex colours.  The three
// layouts share the same table and articulated gripper; their boom, pedestal,
// pump and control arrangements stay matched to their own source model.
const RGB = (r, g, b) => [r / 255, g / 255, b / 255, 1];
const DARK = RGB(9, 18, 32);
const METAL = RGB(44, 54, 63); // EduMetal gray, reduced for its original 0.48 metallic factor.
const BRASS = RGB(116, 77, 25);
const PISTON = RGB(42, 154, 159);
const PALE = RGB(188, 208, 208);
const RED = RGB(204, 39, 30);
const TOP = RGB(255, 239, 188);

const VARIANTS = {
  '001': {
    frame: RGB(42, 154, 159), boom: RGB(212, 96, 35), trim: RGB(42, 154, 159),
    pump: RGB(42, 154, 159), controller: 'lever',
  },
  '002': {
    frame: RGB(55, 121, 80), boom: RGB(229, 149, 28), trim: RGB(55, 121, 80),
    pump: RGB(55, 121, 80), controller: 'lever',
  },
  '003': {
    frame: RGB(23, 88, 161), boom: RGB(204, 39, 30), trim: RGB(149, 80, 32),
    pump: RGB(23, 88, 161), controller: 'syringes',
  },
};

export default async function make(row) {
  const type = row.short.slice(-3);
  const look = VARIANTS[type];
  if (!look) throw new Error(`Unknown hydraulic-arm variant: ${row.short}`);

  const M = { frame: 0, boom: 1, trim: 2, dark: 3, metal: 4, brass: 5, piston: 6, pale: 7, red: 8, label: 9, top: 10 };
  const box = (mat, x, y, z, w, h, d, _r = 0.008, opts = {}) => cube(mat, x, y, z, w, h, d, { res: 0, ...opts });
  const softBox = (mat, x, y, z, w, h, d, r = 0.008, opts = {}) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 0.36, ...opts });

  // A compact, rounded link in the front-view x/y plane.  The long axis follows
  // the actual endpoint vector, while d preserves the original part thickness.
  const link = (mat, a, b, width, depth, r = 0.008) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const length = Math.hypot(dx, dy, dz), center = a.map((v, i) => (v + b[i]) / 2);
    const part = roundedBox(mat, ...center, width, length, depth, r, { seg: 1, res: 0.32 });
    transform(part, { rotZ: (Math.atan2(-dx, dy) * 180) / Math.PI, about: center });
    return part;
  };
  const pin = (mat, x, y, z, radius = 0.028, length = 0.12) => cylinder(mat, x, y, z, radius, length, { axis: 'z', seg: 12, bevel: 0.004, res: 0.12 });
  const shaft = (mat, a, b, radius) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const length = Math.hypot(dx, dy, dz), center = a.map((v, i) => (v + b[i]) / 2);
    const part = cylinder(mat, ...center, radius, length, { axis: 'y', seg: 10, bevel: Math.min(0.004, radius * 0.35), res: 0.15 });
    transform(part, { rotZ: (Math.atan2(-dx, dy) * 180) / Math.PI, about: center });
    return part;
  };

  const W = row.w, D = row.d, H = row.h;
  const topY = 0.32, halfX = W / 2, halfZ = D / 2;

  // Full-width classroom work surface, with a coloured edge band matching its
  // original and four visible, individually capped legs.
  softBox(M.trim, 0, topY - 0.031, 0, W - 0.006, 0.024, D - 0.006, 0.008);
  softBox(M.top, 0, topY - 0.008, 0, W, 0.016, D, 0.007);
  const legX = halfX - 0.065, legZ = halfZ - 0.06;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(M.dark, sx * legX, 0.155, sz * legZ, 0.035, 0.25, 0.035, 0.006);
    box(M.dark, sx * legX, 0.016, sz * legZ, 0.069, 0.032, 0.062, 0.008);
    // Original dark tube feet sit directly beneath the corners, with a small
    // bright fixing head under the tabletop at each leg joint.
    cylinder(M.metal, sx * legX, topY - 0.026, sz * legZ, 0.009, 0.003, { axis: 'y', seg: 8, res: 0.1 });
  }
  box(M.trim, 0, 0.273, -legZ, W - 0.16, 0.022, 0.022, 0.005);
  box(M.trim, 0, 0.273, legZ, W - 0.16, 0.022, 0.022, 0.005);
  for (const sx of [-1, 1]) box(M.trim, sx * legX, 0.273, 0, 0.022, 0.022, D - 0.15, 0.005);

  // Turntable bearing and its dark, low circular mount are centred on the desk.
  cylinder(M.dark, -0.055, 0.365, -0.02, 0.105, 0.09, { axis: 'y', seg: 16, bevel: 0.012, res: 0.11 });
  cylinder(M.brass, -0.055, 0.329, -0.02, 0.091, 0.012, { axis: 'y', seg: 16, bevel: 0.003, res: 0.1 });
  cylinder(M.dark, -0.055, 0.414, -0.02, 0.078, 0.018, { axis: 'y', seg: 16, bevel: 0.004, res: 0.1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(M.brass, -0.055 + sx * 0.063, 0.426, -0.02 + sz * 0.063, 0.008, 0.006, { axis: 'y', seg: 8, res: 0.1 });
  }

  // Paired broad upright members retain the substantial proportions of the
  // original hydraulic support rather than becoming thin wire-like links.
  const base = [-0.12, 0.438, -0.02], shoulder = [-0.135, H - 0.17, -0.02];
  for (const z of [-0.072, 0.072]) {
    link(M.frame, [base[0], base[1], z], [shoulder[0], shoulder[1], z], 0.082, 0.052, 0.012);
    box(M.frame, -0.12, 0.45, z, 0.095, 0.045, 0.055, 0.01);
  }
  pin(M.brass, base[0], base[1], 0, 0.036, 0.18);
  pin(M.brass, shoulder[0], shoulder[1], 0, 0.033, 0.18);

  // Two heavy parallel boom rails, a cross-piece at the knuckle, and visible
  // gold-coloured pivot hardware preserve the original long/reach silhouette.
  const boomRootY = H - 0.028, boomStart = -0.14, boomEnd = 0.355;
  const boomTipY = look.controller === 'syringes' ? H - 0.18 : boomRootY;
  for (const z of [-0.073, 0.073]) {
    link(M.boom, [boomStart, boomRootY, z], [boomEnd, boomTipY, z], 0.056, 0.051, 0.012);
    link(M.dark, [boomStart + 0.04, boomRootY + 0.018, z], [boomEnd - 0.04, boomTipY + 0.018, z], 0.006, 0.008, 0.002);
  }
  for (const t of [0, 0.52, 1]) {
    const x = boomStart + (boomEnd - boomStart) * t;
    const y = boomRootY + (boomTipY - boomRootY) * t;
    box(M.boom, x, y, 0, 0.024, 0.052, 0.15, 0.008);
  }
  box(M.boom, boomStart, H - 0.002, 0, 0.02, 0.004, 0.12, 0.001);
  pin(M.brass, boomStart, boomRootY, 0, 0.025, 0.19);
  pin(M.brass, boomEnd, boomTipY, 0, 0.023, 0.18);

  // Two stepped hydraulic rams, one at each side of the arm.  The blue-green
  // barrel and gray exposed rod are separate pieces with brass end pins.
  for (const z of [-0.105, 0.105]) {
    const low = [-0.075, 0.48, z], mid = [0.005, H - 0.28, z], high = [0.125, H - 0.056, z];
    shaft(M.piston, low, mid, 0.022);
    shaft(M.metal, mid, high, 0.012);
    pin(M.brass, low[0], low[1], z, 0.018, 0.052);
    pin(M.brass, high[0], high[1], z, 0.016, 0.048);
    // A separate dark flexible hydraulic return hose follows the side beam.
    shaft(M.dark, [-0.16, 0.48, z], [-0.145, H - 0.27, z], 0.006);
  }

  // Two small articulated grab fingers at the boom tip. Each has its own pin,
  // substantial gray links and a dark, grippy end cap.
  for (const z of [-0.071, 0.071]) {
    pin(M.brass, boomEnd, boomTipY - 0.012, z, 0.023, 0.055);
    const elbow = [0.405, boomTipY - 0.105, z];
    const tip = [0.365, boomTipY - 0.19, z];
    link(M.metal, [0.36, boomTipY - 0.025, z], elbow, 0.031, 0.032, 0.007);
    link(M.metal, elbow, tip, 0.029, 0.03, 0.007);
    box(M.dark, tip[0] - 0.004, tip[1] - 0.012, z, 0.037, 0.026, 0.036, 0.005);
  }

  // Side pump block, front-facing pressure gauge and friendly Korean lesson tag.
  const caseX = look.controller === 'lever' ? -0.35 : -0.265;
  const caseZ = 0.16, caseW = 0.19;
  softBox(M.frame, caseX, 0.397, caseZ, caseW, 0.15, 0.16, 0.014);
  box(M.trim, caseX, 0.322, caseZ, caseW + 0.012, 0.012, 0.17, 0.005);
  const dialX = caseX - 0.037, dialY = 0.395, dialZ = caseZ + 0.083;
  cylinder(M.dark, dialX, dialY, dialZ, 0.046, 0.009, { axis: 'z', seg: 16, bevel: 0.002, res: 0.1 });
  cylinder(M.pale, dialX, dialY, dialZ + 0.006, 0.038, 0.006, { axis: 'z', seg: 16, bevel: 0.002, res: 0.1 });
  for (let i = 0; i < 5; i++) {
    const angle = (-140 + i * 70) * Math.PI / 180;
    box(M.dark, dialX + Math.cos(angle) * 0.029, dialY + Math.sin(angle) * 0.029, dialZ + 0.01, 0.006, 0.003, 0.002, 0.001);
  }
  link(M.red, [dialX, dialY, dialZ + 0.014], [dialX + 0.014, dialY + 0.021, dialZ + 0.014], 0.003, 0.003, 0.001);
  decal(M.label, caseX + 0.044, 0.419, caseZ + 0.082, 0.062, 0.032, '+z');

  if (look.controller === 'lever') {
    // Original hand lever and red ball stay on the pump-box side of the rig.
    cylinder(M.brass, caseX + 0.045, 0.484, caseZ - 0.005, 0.014, 0.022, { axis: 'y', seg: 10, bevel: 0.003, res: 0.1 });
    cylinder(M.metal, caseX + 0.045, 0.523, caseZ - 0.005, 0.006, 0.064, { axis: 'y', seg: 10, res: 0.1 });
    cylinder(M.red, caseX + 0.045, 0.559, caseZ - 0.005, 0.018, 0.03, { axis: 'y', seg: 12, bevel: 0.012, res: 0.1 });
    box(M.brass, caseX + 0.045, 0.48, caseZ - 0.005, 0.037, 0.009, 0.03, 0.004);
  } else {
    // The three-syringe lesson keeps its separate pair of upright plungers and
    // crossbar handles on the original +x control housing.
    for (const x of [caseX - 0.042, caseX + 0.042]) {
      cylinder(M.pale, x, 0.512, caseZ + 0.006, 0.018, 0.118, { axis: 'y', seg: 12, bevel: 0.003, res: 0.1 });
      cylinder(M.piston, x, 0.512, caseZ + 0.006, 0.010, 0.122, { axis: 'y', seg: 10, res: 0.1 });
      cylinder(M.metal, x, 0.579, caseZ + 0.006, 0.006, 0.04, { axis: 'y', seg: 8, res: 0.1 });
      box(M.boom, x, 0.6, caseZ + 0.006, 0.062, 0.012, 0.027, 0.004);
      cylinder(M.brass, x, 0.455, caseZ + 0.006, 0.023, 0.012, { axis: 'y', seg: 12, res: 0.1 });
      // Short graduations are visible along the front of each opaque barrel.
      for (let k = 0; k < 3; k++) box(M.dark, x + 0.004, 0.49 + k * 0.017, caseZ + 0.024, 0.008, 0.002, 0.002, 0.0008);
    }
  }

  const label = await labelTexture([{ text: '유압 실험', size: 36, color: '#544a3d' }], {
    width: 240, height: 90, paper: '#fff7e6', border: '#bd8950', radius: 12, out: [128, 48],
  });
  const materials = [
    { name: 'Original frame colour', color: look.frame },
    { name: 'Original boom colour', color: look.boom },
    { name: 'Original tabletop edge', color: look.trim },
    { name: 'Original dark chassis', color: DARK },
    { name: 'Hydraulic gray metal', color: METAL },
    { name: 'Reduced metallic brass', color: BRASS },
    { name: 'Original turquoise hydraulic line', color: PISTON },
    { name: 'Original ivory and syringe details', color: PALE },
    { name: 'Original red controls', color: RED },
    { name: 'Korean label', texture: 0 },
    { name: 'Original ivory work surface', color: TOP },
  ];
  return { materials, textures: [label], bake: { strength: 0.12 } };
}
