import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const matColor = (rgb, alpha = 1) => [...rgb, alpha];
const NAVY = [0.034, 0.070, 0.125];
const NAVY_M = 1;
const FRAME_DARK = [0.040, 0.054, 0.068];
const METAL = [0.173, 0.212, 0.246]; // source steel darkened for its original 0.48 metallic factor
const BRASS = [0.526, 0.351, 0.112]; // warm source brass, adjusted to remain legibly gold in the non-metallic output
const TEAL = [0.165, 0.604, 0.624];

const rb = (m, x, y, z, w, h, d, r = 0.006, res = 0.14) =>
  r < 0.003 ? box(m, x, y, z, w, h, d) : roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: Math.max(1, res) });

function pin(m, x, y, z, r = 0.009, length = 0.008, axis = 'z', sides = 10) {
  return cylinder(m, x, y, z, r, length, { axis, seg: Math.min(sides, 6), bevel: 0, res: 0.5 });
}

function brace(m, a, b, r, sides = 8) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz), ux = dx / len, uy = dy / len, uz = dz / len;
  const part = cylinder(m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, len,
    { axis: 'y', seg: Math.min(sides, 6), bevel: Math.min(r * 0.18, len * 0.025), res: 0.3 });
  transform(part, {
    rotX: Math.asin(Math.max(-1, Math.min(1, uz))) * 180 / Math.PI,
    rotZ: Math.atan2(-ux, uy) * 180 / Math.PI,
    about: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
  });
  return part;
}

function frameRing(BODY, y, xpost, zpost, bar, top = false) {
  const height = top ? bar : bar * 0.9;
  rb(BODY, 0, y, zpost, 2 * xpost, height, bar, bar * 0.23, 0.16);
  rb(BODY, 0, y, -zpost, 2 * xpost, height, bar, bar * 0.23, 0.16);
  rb(BODY, -xpost, y, 0, bar, height, 2 * zpost, bar * 0.23, 0.16);
  rb(BODY, xpost, y, 0, bar, height, 2 * zpost, bar * 0.23, 0.16);
}

function addBase({ W, D, baseH, body, dark, metal, teal, screen }) {
  rb(body, 0, baseH / 2, 0, W, baseH, D, 0.018, 0.18);
  // Front control bezel and flush Korean status display.
  const panelY = baseH * 0.53, panelW = Math.min(0.22, W * 0.34);
  rb(dark, -W * 0.075, panelY, D / 2 - 0.009, panelW, 0.064, 0.014, 0.005, 0.08);
  rb(teal, -W * 0.075, panelY, D / 2 - 0.0015, panelW * 0.61, 0.044, 0.003, 0.003, 0.08);
  decal(screen, -W * 0.075, panelY, D / 2 + 0.0002, panelW * 0.61, 0.044, '+z');
  for (let i = 0; i < 3; i++) {
    const x = W * 0.075 + i * 0.031;
    pin(i === 0 ? teal : metal, x, panelY, D / 2 - 0.002, 0.008, 0.003, 'z', 8);
  }
  // Four inset rubber contact pads and exposed rounded fasteners at the base corners.
  const px = W * 0.39, pz = D * 0.39;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(dark, sx * px, 0.006, sz * pz, 0.064, 0.012, 0.064, 0.008, 0.04);
    pin(metal, sx * px, baseH - 0.011, sz * pz, 0.009, 0.003, 'y', 8);
  }
}

function buildDelta({ W, D, H, materials, screen }) {
  const [BODY, FRAME, ACCENT, METAL_M, BRASS_M, DARK, TEAL_M] = [0, 1, 2, 3, 4, 5, 6];
  const baseH = 0.142, xpost = W * 0.42, zpost = D * 0.39, post = 0.044;
  addBase({ W, D, baseH, body: BODY, dark: DARK, metal: METAL_M, teal: TEAL_M, screen });

  // A dark removable plate and its fine raised perimeter, matching the open delta-printer platform.
  const deckY = baseH + 0.018;
  rb(DARK, 0, deckY, 0, W * 0.75, 0.034, D * 0.72, 0.009, 0.12);
  rb(METAL_M, 0, deckY + 0.018, 0, W * 0.70, 0.006, D * 0.67, 0.002, 0.12);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    pin(BRASS_M, sx * W * 0.29, deckY + 0.027, sz * D * 0.25, 0.012, 0.014, 'y', 6);
  }

  const topY = 0.986;
  // Three substantial tower columns and a blue square top beam, open on every side.
  const towers = [[-xpost, zpost], [xpost, zpost], [0, -zpost]];
  for (const [x, z] of towers) {
    rb(FRAME, x, (baseH + topY) / 2, z, post, topY - baseH, post, 0.009, 0.14);
  }
  frameRing(BODY, topY, xpost, zpost, 0.038, true);
  rb(BODY, 0, topY + 0.008, 0, W * 0.86, 0.014, D * 0.78, 0.006, 0.16);
  // The three red sliding carriages and paired polished delta arms stay visible against the dark towers.
  const sliders = [
    { x: -xpost, z: zpost, y: 0.68 },
    { x: xpost, z: zpost, y: 0.72 },
    { x: 0, z: -zpost, y: 0.65 },
  ];
  const headY = 0.468;
  for (const s of sliders) {
    rb(ACCENT, s.x, s.y, s.z, 0.074, 0.104, 0.072, 0.012, 0.12);
    pin(BRASS_M, s.x, s.y, s.z + 0.038, 0.009, 0.006, 'z', 8);
  }
  for (const s of sliders) {
    const a1 = [s.x - 0.018, s.y - 0.012, s.z + (s.z > 0 ? -0.012 : 0.012)];
    const a2 = [s.x + 0.018, s.y - 0.012, s.z + (s.z > 0 ? -0.012 : 0.012)];
    const hx = s.x < -0.001 ? -0.042 : s.x > 0.001 ? 0.042 : 0;
    const hz = s.z > 0 ? 0.022 : -0.014;
    brace(METAL_M, a1, [hx - 0.022, headY + 0.045, hz], 0.009, 8);
    brace(METAL_M, a2, [hx + 0.022, headY + 0.045, hz], 0.009, 8);
  }

  // Central effector, layered coral hot end, and the compact sample printed on the plate.
  rb(ACCENT, 0, headY + 0.055, 0.016, 0.115, 0.075, 0.095, 0.015, 0.1);
  rb(DARK, 0, headY + 0.011, 0.016, 0.073, 0.018, 0.068, 0.006, 0.08);
  cylinder(ACCENT, 0, headY - 0.018, 0.016, 0.035, 0.058, { axis: 'y', seg: 8, bevel: 0.006, res: 0.12 });
  cylinder(BRASS_M, 0, headY - 0.054, 0.016, 0.012, 0.022, { axis: 'y', seg: 6, bevel: 0.003, res: 0.12 });
  const sampleY = deckY + 0.038;
  cylinder(ACCENT, 0, sampleY + 0.039, 0.012, 0.062, 0.078, { axis: 'y', seg: 8, bevel: 0.008, res: 0.12 });
  cylinder(ACCENT, 0, sampleY + 0.091, 0.012, 0.041, 0.026, { axis: 'y', seg: 8, bevel: 0.006, res: 0.1 });
  // Discrete layer bands along the front of the print and a filament path from the reel to the hot end.
  for (let i = 0; i < 4; i++) rb(ACCENT, 0, sampleY + 0.016 + i * 0.018, 0.075, 0.074 - i * 0.007, 0.0022, 0.002, 0.0006, 0.08);

  // Top-mounted filament reel: coral spool edge, dark blue face, steel hub and secure axle.
  const reelY = H - 0.13, reelZ = 0.005;
  pin(METAL_M, 0, reelY, reelZ, 0.023, 0.18, 'z', 12);
  cylinder(ACCENT, 0, reelY, reelZ, 0.132, 0.116, { axis: 'z', seg: 18, bevel: 0.008, res: 0.12 });
  for (const side of [-1, 1]) {
    cylinder(NAVY_M, 0, reelY, reelZ + side * 0.061, 0.119, 0.012, { axis: 'z', seg: 18, bevel: 0.004, res: 0.12 });
    cylinder(METAL_M, 0, reelY, reelZ + side * 0.071, 0.024, 0.008, { axis: 'z', seg: 10, bevel: 0.002, res: 0.1 });
  }
  brace(BRASS_M, [0.038, reelY - 0.058, reelZ + 0.034], [0.018, headY + 0.01, 0.028], 0.0035, 6);

  // Visible machine finishing: belt-side ventilation, frame collars, cable clips and warm metal screw heads.
  for (const [x, z] of towers) {
    rb(DARK, x, baseH + 0.018, z, post + 0.012, 0.024, post + 0.012, 0.006, 0.08);
  }
  for (let i = 0; i < 5; i++) {
    rb(FRAME, W / 2 - 0.007, 0.043 + i * 0.013, -0.105, 0.003, 0.005, 0.052, 0.0015, 0.04);
  }
  return { materials, textures: [] };
}

function buildEnclosed({ W, D, H, materials, screen }) {
  const [BODY, FRAME, ACCENT, METAL_M, BRASS_M, DARK, TEAL_M, GLASS, IVORY] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const baseH = 0.192, xpost = W * 0.42, zpost = D * 0.39, post = 0.042;
  addBase({ W, D, baseH, body: BODY, dark: DARK, metal: METAL_M, teal: TEAL_M, screen });

  // Platform and four equal uprights leave the original transparent, open-front enclosure silhouette intact.
  const deckY = baseH + 0.024, topY = 0.920;
  rb(DARK, 0, deckY, 0, W * 0.76, 0.034, D * 0.72, 0.009, 0.12);
  rb(METAL_M, 0, deckY + 0.018, 0, W * 0.71, 0.006, D * 0.67, 0.002, 0.12);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    pin(BRASS_M, sx * W * 0.30, deckY + 0.027, sz * D * 0.27, 0.012, 0.014, 'y', 6);
  }

  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(FRAME, sx * xpost, (baseH + topY) / 2, sz * zpost, post, topY - baseH, post, 0.008, 0.13);
    // Bright mint corner collars reinforce the frame joins without changing its proportions.
    rb(BODY, sx * xpost, topY - 0.028, sz * zpost, post + 0.012, 0.046, post + 0.012, 0.007, 0.11);
  }
  frameRing(BODY, topY, xpost, zpost, 0.038, true);

  // Two clear, pale acrylic side panes, copied to the original side locations and height range.
  for (const sx of [-1, 1]) {
    rb(GLASS, sx * 0.29475, 0.5579, -0.0116, 0.0063, 0.6632, 0.4526, 0.0025, 0.12);
    for (const z of [-0.225, 0.203]) {
      rb(BODY, sx * 0.292, 0.25, z, 0.012, 0.04, 0.018, 0.003, 0.08);
      rb(BODY, sx * 0.292, 0.865, z, 0.012, 0.035, 0.018, 0.003, 0.08);
    }
  }
  // The original warm-ivory opaque rear wall remains separate from the clear side panes.
  rb(IVORY, 0, 0.5475, -0.279, 0.548, 0.695, 0.016, 0.004, 0.16);

  // Stainless X-axis rails, a substantial moving carriage, and the warm yellow hot end.
  brace(METAL_M, [-W * 0.36, 0.738, 0.015], [W * 0.36, 0.738, 0.015], 0.012, 10);
  brace(METAL_M, [-W * 0.36, 0.686, 0.015], [W * 0.36, 0.686, 0.015], 0.009, 10);
  rb(DARK, -0.012, 0.716, 0.022, 0.18, 0.084, 0.11, 0.012, 0.1);
  rb(METAL_M, -0.012, 0.716, 0.083, 0.12, 0.058, 0.014, 0.006, 0.08);
  pin(BRASS_M, -0.012, 0.716, 0.093, 0.012, 0.006, 'z', 8);
  cylinder(ACCENT, -0.012, 0.643, 0.024, 0.042, 0.084, { axis: 'y', seg: 8, bevel: 0.007, res: 0.12 });
  rb(DARK, -0.012, 0.594, 0.024, 0.074, 0.018, 0.064, 0.005, 0.08);
  cylinder(BRASS_M, -0.012, 0.575, 0.024, 0.012, 0.026, { axis: 'y', seg: 6, bevel: 0.003, res: 0.1 });

  // A small tiered golden test print and the filament guide connect the lesson to the working nozzle.
  const sampleY = deckY + 0.036;
  cylinder(ACCENT, -0.012, sampleY + 0.042, 0.012, 0.060, 0.084, { axis: 'y', seg: 8, bevel: 0.008, res: 0.12 });
  cylinder(ACCENT, -0.012, sampleY + 0.098, 0.012, 0.038, 0.028, { axis: 'y', seg: 8, bevel: 0.005, res: 0.1 });
  for (let i = 0; i < 4; i++) rb(ACCENT, -0.012, sampleY + 0.018 + i * 0.02, 0.072, 0.07 - i * 0.007, 0.0022, 0.002, 0.0006, 0.08);

  // The golden-edged spool is mounted just above the rear upper rail, with a dark circular face toward the front.
  const reelX = 0.13, reelY = H - 0.128, reelZ = -0.005;
  pin(METAL_M, reelX, reelY, reelZ, 0.022, 0.17, 'z', 12);
  cylinder(BRASS_M, reelX, reelY, reelZ, 0.13, 0.112, { axis: 'z', seg: 18, bevel: 0.008, res: 0.12 });
  for (const side of [-1, 1]) {
    cylinder(NAVY_M, reelX, reelY, reelZ + side * 0.059, 0.117, 0.012, { axis: 'z', seg: 18, bevel: 0.004, res: 0.12 });
    cylinder(METAL_M, reelX, reelY, reelZ + side * 0.069, 0.022, 0.008, { axis: 'z', seg: 10, bevel: 0.002, res: 0.1 });
  }
  brace(BRASS_M, [reelX - 0.044, reelY - 0.067, reelZ + 0.03], [-0.025, 0.76, 0.055], 0.0035, 6);

  // Frame hardware, vent slots, and neat cable anchors.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    pin(METAL_M, sx * xpost, topY - 0.027, sz * zpost + (sz > 0 ? 0.023 : -0.023), 0.008, 0.004, 'z', 8);
  }
  for (let i = 0; i < 5; i++) {
    rb(FRAME, W / 2 - 0.007, 0.052 + i * 0.014, -0.11, 0.003, 0.005, 0.056, 0.0015, 0.04);
  }
  rb(BODY, 0.205, 0.305, -D * 0.20, 0.07, 0.11, 0.055, 0.009, 0.08);
  rb(DARK, 0.205, 0.305, -D * 0.20 + 0.029, 0.047, 0.071, 0.004, 0.003, 0.06);
  return { materials, textures: [] };
}

export default async function make(row) {
  const delta = row.name.includes('델타');
  const body = delta ? [0.089, 0.347, 0.631] : [0.216, 0.474, 0.314];
  const accent = delta ? [0.799, 0.153, 0.117] : [0.896, 0.584, 0.109];
  const ivory = [0.905, 0.863, 0.761];
  const clear = [0.738, 0.815, 0.815, 0.13];
  const display = await labelTexture([
    { text: '3D 프린터', size: 34, color: '#eaf8f2' },
    { text: '인쇄 준비', size: 28, color: '#a9e8d8' },
  ], { width: 320, height: 140, paper: '#236c72', border: '#a1decf', radius: 12, out: [192, 84] });
  const materials = [
    { name: delta ? 'Original blue housing' : 'Original mint housing', color: matColor(body) },
    { name: 'Original dark frame', color: matColor(NAVY) },
    { name: delta ? 'Original coral filament and carriages' : 'Original yellow filament and print', color: matColor(accent) },
    { name: 'Original steel, metallic darkened', color: matColor(METAL) },
    { name: 'Original brass, metallic darkened', color: matColor(BRASS) },
    { name: 'Original graphite and rubber', color: matColor(FRAME_DARK) },
    { name: 'Original teal controls', color: matColor(TEAL) },
    ...(delta ? [] : [
      { name: 'Original ivory enamel', color: matColor(ivory) },
      { name: 'Original clear acrylic sides', color: clear, alpha: 'blend' },
    ]),
    { name: 'Korean printer status', texture: 0 },
  ];
  const glassMaterialIndex = delta ? 7 : 8;
  // Normalize the pane index to the shared builder's material-slot number (BODY/FRAME/.../GLASS).
  if (!delta) {
    const glass = materials.splice(glassMaterialIndex, 1)[0];
    materials.splice(7, 0, glass);
  }
  const screenMaterial = materials.length - 1;
  const args = { W: row.w, D: row.d, H: row.h, materials, screen: screenMaterial };
  const out = delta ? buildDelta(args) : buildEnclosed(args);
  out.textures = [display];
  out.bake = { strength: 0.12 };
  return out;
}
