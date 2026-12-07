// Shared refinement for the three educational satellite exhibits.  Major parts keep
// their original bounds, orientation, and per-variant material colours.
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (r, g, b) => [r / 255, g / 255, b / 255, 1];
const COLORS = {
  panel: rgb(9, 18, 32),
  ivory: rgb(255, 239, 188),
  steel: rgb(85, 104, 121),
  brass: rgb(179, 119, 38),
  aqua: rgb(42, 154, 159),
  blue: rgb(23, 88, 161),
  green: rgb(55, 121, 80),
  orange: rgb(212, 96, 35),
  pale: rgb(231, 220, 194),
};

const LOOKS = {
  'prop-edu-satellite-001': {
    base: rgb(42, 154, 159), baseZ: 0, baseD: 0.6173, panelZ: 0, panelD: 0.382,
    bodyZ: -0.062, bodyD: 0.146, detailZ: 0.067, height: 0.9361, mastZ: 0,
    top: 'rod',
  },
  'prop-edu-satellite-002': {
    base: rgb(55, 121, 80), baseZ: 0, baseD: 0.6173, panelZ: 0, panelD: 0.516,
    bodyZ: -0.062, bodyD: 0.146, detailZ: 0.067, height: 0.9316, mastZ: 0,
    top: 'dish',
  },
  'prop-edu-satellite-003': {
    base: rgb(23, 88, 161), baseZ: 0.06455, baseD: 0.6173, panelZ: 0.06455, panelD: 0.381,
    bodyZ: 0.003, bodyD: 0.146, detailZ: 0.132, height: 0.7296, mastZ: 0.06455,
    top: 'telescope',
  },
};

function screw(material, x, y, z, axis = 'y', radius = 0.004) {
  if (axis === 'y') box(material, x, y, z, radius * 2, 0.002, radius * 2);
  else box(material, x, y, z, radius * 2, radius * 2, 0.002);
}

// A faceted, shallow dish profile, open upward like the original small receiving dish.
function dish(material, cx, cz, y0, rimY, radius) {
  const segments = 24;
  const rings = [
    [0.036, y0 + 0.009],
    [radius * 0.48, y0 + 0.019],
    [radius * 0.78, y0 + 0.043],
    [radius * 0.94, y0 + 0.056],
    [radius, rimY],
  ];
  const positions = [cx, y0, cz], normals = [0, 1, 0], uvs = [0.5, 0.5], indices = [];
  const ringStart = [];
  for (let ri = 0; ri < rings.length; ri++) {
    ringStart.push(positions.length / 3);
    const [r, y] = rings[ri];
    const slope = (ri === 0 ? 0.18 : (rings[Math.min(ri + 1, rings.length - 1)][1] - rings[Math.max(ri - 1, 0)][1]) /
      Math.max(0.001, rings[Math.min(ri + 1, rings.length - 1)][0] - rings[Math.max(ri - 1, 0)][0]));
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(cx + r * c, y, cz + r * s);
      const n = [-slope * c, 1, -slope * s], len = Math.hypot(...n);
      normals.push(n[0] / len, n[1] / len, n[2] / len);
      uvs.push(0.5 + (r / radius) * c * 0.5, 0.5 + (r / radius) * s * 0.5);
    }
  }
  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    indices.push(0, ringStart[0] + next, ringStart[0] + i);
  }
  for (let ri = 0; ri < rings.length - 1; ri++) {
    const inner = ringStart[ri], outer = ringStart[ri + 1];
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments;
      indices.push(inner + i, outer + n, outer + i, inner + i, inner + n, outer + n);
    }
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [cx - radius, y0, cz - radius], max: [cx + radius, rimY, cz + radius] } });
}

export default async function make(row) {
  const look = LOOKS[row.short];
  if (!look) throw new Error(`No satellite look for ${row.short}`);

  const BASE = 0, PANEL = 1, SHELL = 2, STEEL = 3, BRASS = 4, AQUA = 5;
  const BLUE = 6, GREEN = 7, ORANGE = 8, PALE = 9, LABEL = 10, SERIAL = 11;
  const mats = [
    { name: 'Original plinth colour', color: look.base },
    { name: 'Deep blue solar cells', color: COLORS.panel },
    { name: 'Warm ivory CubeSat shell', color: COLORS.ivory },
    { name: 'Satellite steel', color: COLORS.steel },
    { name: 'Original golden frame', color: COLORS.brass },
    { name: 'Original turquoise accent', color: COLORS.aqua },
    { name: 'Blue electronics module', color: COLORS.blue },
    { name: 'Green electronics module', color: COLORS.green },
    { name: 'Orange electronics module', color: COLORS.orange },
    { name: 'Original pale dish and telescope', color: COLORS.pale },
    { name: 'Korean exhibit label', texture: 0 },
    { name: 'Variant equipment tag', texture: 1 },
  ];

  const baseD = look.baseD, baseY = 0.07857, baseTop = baseY;
  roundedBox(BASE, 0, baseY / 2, look.baseZ, 0.73, baseY, baseD, 0.009, { seg: 1, res: 0.12 });

  // Four flush mounting fasteners on the plinth; same dark steel used on the original mast.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    screw(STEEL, sx * 0.319, baseTop + 0.001, look.baseZ + sz * (baseD / 2 - 0.043));
  }

  // A compact Korean exhibit ID on the upper front edge of the original-colour base.
  const label = await labelTexture([
    { text: '위성 탐사', size: 39, color: '#65533d' },
    { text: 'EDU · SPACE', size: 24, color: '#866c4c' },
  ], { width: 260, height: 100, paper: '#fff3d6', border: '#d5b57c', radius: 12, out: [192, 72] });
  const identity = row.short.endsWith('001') ? '전자 위성' : row.short.endsWith('002') ? '통신 위성' : '관측 위성';
  const serial = await labelTexture([
    { text: identity, size: 36, color: '#65533d' },
    { text: 'EDU / 점검', size: 22, color: '#866c4c' },
  ], { width: 240, height: 90, paper: '#fff3d6', border: '#d5b57c', radius: 10, out: [160, 64] });
  decal(LABEL, 0, baseTop + 0.001, look.baseZ + baseD / 2 - 0.085, 0.21, 0.06, 'up');

  // Center post, retaining the two original thickness steps and its exact footprint.
  cylinder(STEEL, 0, (0.07857 + 0.281) / 2, look.mastZ, 0.039, 0.20243,
    { axis: 'y', seg: 16, bevel: 0.006, res: 0.08 });
  cylinder(STEEL, 0, (0.281 + 0.46) / 2, look.mastZ, 0.02, 0.179,
    { axis: 'y', seg: 12, bevel: 0.004, res: 0.08 });

  // Ivory satellite body: same bounds as the original, with a softened case seam.
  const bodyMinZ = look.bodyZ - look.bodyD / 2, bodyMaxZ = look.bodyZ + look.bodyD / 2;
  const shellBottom = 0.46, shellTop = 0.7296, shellHeight = shellTop - shellBottom;
  roundedBox(SHELL, 0, (shellBottom + shellTop) / 2, look.bodyZ, 0.27, shellHeight, look.bodyD, 0.009,
    { seg: 1, res: 0.08 });
  const tagY = look.top === 'telescope' ? 0.49 : 0.595;
  decal(SERIAL, 0, tagY, bodyMinZ - 0.001, 0.13, 0.046, '-z');

  // Original gold cutaway rails around the exposed electronics bay.
  const frameMidZ = look.detailZ - 0.022;
  roundedBox(BRASS, -0.1125, (shellBottom + shellTop) / 2, frameMidZ, 0.045, shellHeight, 0.146, 0.004,
    { seg: 1, res: 0.1 });
  roundedBox(BRASS, 0, 0.4825, frameMidZ, 0.27, 0.045, 0.146, 0.004,
    { seg: 1, res: 0.1 });

  // Three raised electronics blocks at their original individual centres and dimensions.
  const modZ = look.detailZ;
  roundedBox(BLUE, -0.0395, 0.55, modZ, 0.073, 0.062, 0.062, 0.004, { seg: 1, res: 0.05 });
  roundedBox(GREEN, 0.0615, 0.6455, modZ, 0.073, 0.061, 0.062, 0.004, { seg: 1, res: 0.05 });
  roundedBox(ORANGE, -0.0285, 0.668, modZ, 0.073, 0.062, 0.062, 0.004, { seg: 1, res: 0.05 });

  // Small steel screws sit on the rear case face, not over the open teaching bay.
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    screw(STEEL, sx * 0.105, sy < 0 ? 0.482 : 0.708, bodyMinZ - 0.001, 'z', 0.004);
  }

  // Gold structural arms support the two separate solar wings at the original thickness.
  for (const sx of [-1, 1]) {
    roundedBox(BRASS, sx * 0.247, 0.5945, look.panelZ, 0.224, 0.019, 0.02, 0.004,
      { seg: 1, res: 0.1 });
  }

  // Two separate deep-blue panels with the original span, thickness, and crossbar layout.
  const panelWidth = 0.337, panelHeight = 0.028, panelCenter = 0.3815;
  for (const sx of [-1, 1]) {
    roundedBox(PANEL, sx * panelCenter, 0.595, look.panelZ, panelWidth, panelHeight, look.panelD, 0.002,
      { seg: 1, res: 0.18 });
    for (const ax of [0.2415, 0.3115, 0.3815, 0.452, 0.522]) {
      roundedBox(STEEL, sx * ax, 0.6115, look.panelZ, 0.0055, 0.007, look.panelD - 0.028, 0.0015,
        { seg: 1, res: 1 });
    }
    // Two subtle attachment heads at the exposed ends of each panel.
    for (const ex of [0.232, 0.53]) for (const ez of [-1, 1]) {
      screw(STEEL, sx * ex, 0.610, look.panelZ + ez * (look.panelD / 2 - 0.014), 'y', 0.0035);
    }
  }
  roundedBox(AQUA, 0, 0.6115, look.panelZ, 1.084, 0.007, 0.006, 0.0015,
    { seg: 1, res: 1 });

  if (look.top === 'rod') {
    cylinder(STEEL, 0, (0.73 + 0.909) / 2, 0, 0.008, 0.179,
      { axis: 'y', seg: 10, bevel: 0.001, res: 0.08 });
    cylinder(BRASS, 0.001, (0.905 + look.height) / 2, 0, 0.015, look.height - 0.905,
      { axis: 'y', seg: 10, bevel: 0.003, res: 0.03 });
  } else if (look.top === 'dish') {
    cylinder(STEEL, 0, (0.741 + 0.797) / 2, 0, 0.051, 0.056,
      { axis: 'y', seg: 16, bevel: 0.005, res: 0.04 });
    dish(PALE, 0, 0, 0.797, 0.864, 0.168);
    // The gold feed rod passes through the dish centre as in the source exhibit.
    cylinder(BRASS, 0, (0.819 + look.height) / 2, 0, 0.008, look.height - 0.819,
      { axis: 'y', seg: 10, bevel: 0.001, res: 0.05 });
  } else {
    // Original rear-facing telescope barrel and turquoise objective cap; the lens remains at -Z.
    cylinder(PALE, 0, 0.617, (-0.351 - 0.093) / 2, 0.101, 0.258,
      { axis: 'z', seg: 16, bevel: 0.008, res: 0.04 });
    for (const z of [-0.322, -0.244, -0.166]) {
      cylinder(PALE, 0, 0.617, z, 0.102, 0.009, { axis: 'z', seg: 16, bevel: 0.002, res: 0.02 });
    }
    cylinder(AQUA, 0, 0.6175, (-0.3732 - 0.351) / 2, 0.084, 0.0222,
      { axis: 'z', seg: 16, bevel: 0.003, res: 0.02 });
    // A compact steel saddle brings the original lower mount into contact with the body and post.
    roundedBox(STEEL, -0.078, 0.4265, 0.002, 0.067, 0.056, 0.068, 0.008,
      { seg: 1, res: 0.06 });
    roundedBox(STEEL, 0.078, 0.4265, 0.002, 0.067, 0.056, 0.068, 0.008,
      { seg: 1, res: 0.06 });
    roundedBox(STEEL, 0, 0.4265, 0.0645, 0.158, 0.056, 0.024, 0.006,
      { seg: 1, res: 0.06 });
  }

  // Small ports on the shell flank: integrated equipment detail, kept within the case envelope.
  for (const y of [0.535, 0.555, 0.575]) {
    roundedBox(STEEL, 0.136, y, look.bodyZ - 0.025, 0.003, 0.008, 0.024, 0.001,
      { seg: 1, res: 1 });
  }

  return { materials: mats, textures: [label, serial], bake: { strength: 0.08 } };
}
