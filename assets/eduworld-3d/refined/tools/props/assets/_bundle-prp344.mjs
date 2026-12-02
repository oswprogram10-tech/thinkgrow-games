// Shared refinement for the three electric scooter library models.
// Main paint, seat/deck, cargo and ivory colours are copied from each original's COLOR_0.
import { roundedBox, cylinder as makeCylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const M = { BODY: 0, RUBBER: 1, METAL: 2, NAVY: 3, IVORY: 4, AMBER: 5, CARGO: 6, RED: 7, LABEL: 8 };
const MAT = {
  // EduMetal's original metallicFactor is .48; its COLOR_0 steel is [85,105,120].
  // The non-metallic output uses the requested (1 - metallic) darkening.
  RUBBER: [10, 14, 17], METAL: [44, 54, 63], NAVY: [9, 18, 32],
  AMBER: [224, 136, 42], RED: [160, 48, 42],
};
const rb = (mat, x, y, z, w, h, d, r = 0.012, opts = {}) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 1, ...opts });
function cylinder(mat, x, y, z, radius, length, options = {}) {
  const maxSeg = radius >= 0.14 ? 16 : radius >= 0.08 ? 12 : 6;
  const seg = Math.min(options.seg ?? maxSeg, maxSeg);
  const bevel = radius >= 0.14 ? Math.min(options.bevel ?? 0, 0.014) : 0;
  return makeCylinder(mat, x, y, z, radius, length, { ...options, seg, bevel, res: Math.max(options.res ?? 0.6, 0.6) });
}

function makeWheel({ R, z, tireW }) {
  const sideX = tireW / 2;
  cylinder(M.RUBBER, 0, R, z, R, tireW, { axis: 'x', seg: 20, bevel: 0.018, res: 0.08 });
  // The broad metal hub and small dark axle cap follow the original's relative hub radius.
  for (const side of [-1, 1]) {
    cylinder(M.METAL, side * (sideX + 0.006), R, z, R * 0.55, 0.012, { axis: 'x', seg: 12, res: 0.08 });
    cylinder(M.NAVY, side * (sideX + 0.014), R, z, R * 0.12, 0.007, { axis: 'x', seg: 8, res: 0.08 });
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      cylinder(M.METAL, side * (sideX + 0.019), R + Math.sin(a) * R * 0.43, z + Math.cos(a) * R * 0.43,
        0.0065, 0.006, { axis: 'x', seg: 8, bevel: 0.001, res: 0.08 });
    }
  }
  // Small axle collars sit outside the tire sidewalls, leaving the dark tire easy to read.
  for (const sx of [-1, 1]) {
    cylinder(M.METAL, sx * (sideX + 0.017), R, z, 0.021, 0.009, { axis: 'x', seg: 10, bevel: 0.003, res: 0.08 });
  }
}

function steeringFork(R, frontZ, spec) {
  const dx = spec.topZ - frontZ, dy = spec.topY - R, length = Math.hypot(dx, dy);
  const angle = Math.atan2(dx, dy) * 180 / Math.PI;
  const center = [0, (R + spec.topY) / 2, (frontZ + spec.topZ) / 2];
  for (const side of [-1, 1]) {
    const x = side * spec.x;
    const part = roundedBox(M.METAL, x, center[1], center[2], spec.w, length, spec.d, 0.006, { seg: 1, res: 1 });
    transform(part, { rotX: angle, about: [x, center[1], center[2]] });
  }
}

function wheels(row, spec) {
  const { R, tireW } = spec;
  const frontZ = row.d / 2 - R, rearZ = spec.rearZ ?? -row.d / 2 + R;
  makeWheel({ R, z: frontZ, tireW });
  makeWheel({ R, z: rearZ, tireW });
  steeringFork(R, frontZ, spec.fork);
  return { frontZ, rearZ };
}

function handlebars(row, cfg) {
  const { w: W, h: H } = row, { z, barY, barWidth, barDepth, gripWidth, gripDepth, stem, bodyMat = M.BODY } = cfg;
  // The end grips set the original full width; the crossbar and steering stem meet cleanly.
  rb(bodyMat, 0, (stem.y0 + stem.y1) / 2, stem.z, stem.width, stem.y1 - stem.y0, stem.depth, 0.018);
  rb(M.METAL, 0, barY, z, barWidth, 0.042, barDepth, 0.012);
  for (const side of [-1, 1]) {
    rb(M.RUBBER, side * (W / 2 - gripWidth / 2), H - 0.027, z, gripWidth, 0.054, gripDepth, 0.018);
    // Brake lever and its clamp at the inner end of each grip.
    rb(M.METAL, side * 0.105, H - 0.067, z + 0.042, 0.014, 0.012, 0.092, 0.005, { seg: 1, res: 1 });
    rb(M.METAL, side * 0.078, H - 0.046, z + 0.005, 0.026, 0.016, 0.028, 0.006, { seg: 1, res: 1 });
  }
}

function fastenersOnSide({ x, y, z, count = 2, gap = 0.12, radius = 0.007 }) {
  for (const side of [-1, 1]) for (let i = 0; i < count; i++) {
    cylinder(M.METAL, side * x, y, z + (i - (count - 1) / 2) * gap, radius, 0.006,
      { axis: 'x', seg: 8, bevel: 0.001, res: 0.08 });
  }
}

function stand(z, topY = 0.25) {
  // A deployed side stand with a broad little foot, just behind the deck centre.
  rb(M.METAL, 0.14, (topY + 0.012) / 2, z, 0.018, topY - 0.012, 0.019, 0.007, { seg: 1, res: 1 });
  rb(M.METAL, 0.174, 0.012, z - 0.018, 0.055, 0.024, 0.045, 0.008, { seg: 1, res: 1 });
  cylinder(M.METAL, 0.132, topY - 0.015, z + 0.012, 0.025, 0.018, { axis: 'x', seg: 10, bevel: 0.003, res: 0.08 });
}

function lampCluster(row, cfg, labelMat = M.LABEL) {
  const { w: W } = row;
  const { x = 0, y, z, width, height, depth = 0.026, labelY } = cfg;
  rb(M.IVORY, x, y, z, width, height, depth, 0.018);
  // A warm lens panel and paired amber indicators, set on the original's front end.
  rb(M.IVORY, x, y, z + depth * 0.54, width * 0.72, height * 0.52, 0.006, 0.008, { seg: 1, res: 1 });
  for (const side of [-1, 1]) {
    rb(M.AMBER, side * Math.min(W * 0.29, width * 0.78), y - height * 0.18, z + depth * 0.48,
      0.034, 0.026, 0.018, 0.009, { seg: 1, res: 1 });
  }
  if (labelY !== undefined) decal(labelMat, 0, labelY, z + depth / 2 + 0.004, Math.min(0.10, width * 0.52), 0.024, '+z');
}

function kickScooter(row) {
  const { w: W, d: D, h: H } = row;
  const wheelSpec = { R: 0.18136, tireW: 0.133, fork: { topY: 0.573, topZ: 0.463, x: 0.0545, w: 0.031, d: 0.027 } };
  const { R, frontZ, rearZ } = wheels(row, wheelSpec);
  // Long low painted deck and its original dark non-slip standing surface.
  rb(M.BODY, 0, 0.2905, -0.006, 0.35, 0.121, 1.10, 0.026);
  rb(M.NAVY, 0, 0.366, -0.09, 0.278, 0.018, 0.80, 0.008);
  // Subtle molded grip grooves and a rounded heel cap.
  for (let i = 0; i < 5; i++) rb(M.METAL, 0, 0.376, -0.37 + i * 0.14, 0.19, 0.0025, 0.009, 0.001, { seg: 1, res: 1 });
  // Keep the pale rear piece on the rear wheel/deck end, as on the original.
  rb(M.IVORY, 0, 0.387, rearZ + 0.012, 0.17, 0.042, 0.279, 0.018);
  // Steering collar and paired rear stays; exposed steel fork arms meet the front axle.
  rb(M.BODY, 0, 0.397, 0.36, 0.145, 0.15, 0.145, 0.025);
  for (const sx of [-1, 1]) {
    rb(M.METAL, sx * 0.052, 0.248, rearZ + 0.06, 0.022, 0.19, 0.024, 0.007, { seg: 1, res: 1 });
  }
  handlebars(row, { z: 0.441, barY: H - 0.0265, barWidth: 0.55618, barDepth: 0.042, gripWidth: 0.133, gripDepth: 0.073,
    stem: { y0: 0.361, y1: 1.138, width: 0.066, depth: 0.103, z: 0.4595 } });
  // Original cream front badge/headlamp on the steering column.
  lampCluster(row, { y: 0.956, z: 0.514, width: 0.096, height: 0.145, depth: 0.03 });
  // Small fasteners, side reflectors and the rear lamp finish the simple kick frame.
  fastenersOnSide({ x: 0.119, y: 0.295, z: -0.13, count: 3, gap: 0.19, radius: 0.006 });
  for (const side of [-1, 1]) {
    rb(M.AMBER, side * 0.122, 0.304, 0.16, 0.018, 0.032, 0.055, 0.007, { seg: 1, res: 1 });
  }
  rb(M.RED, 0, 0.314, -D / 2 + 0.065, 0.068, 0.032, 0.026, 0.009, { seg: 1, res: 1 });
  stand(-0.10, 0.25);
  decal(M.LABEL, 0, 0.50, 0.516, 0.105, 0.062, '+z');
  return { R, frontZ, rearZ };
}

function seatedScooter(row) {
  const { w: W, d: D, h: H } = row;
  const wheelSpec = { R: 0.24231, tireW: 0.12692, fork: { topY: 0.548, topZ: 0.442, x: 0.0515, w: 0.029, d: 0.027 } };
  const { R, frontZ, rearZ } = wheels(row, wheelSpec);
  // Rear body, open step-through gap and front apron match the original's separate height steps.
  rb(M.BODY, 0, 0.583, -0.294, 0.496, 0.45, 0.808, 0.04);
  rb(M.BODY, 0, 0.7385, 0.3635, 0.426, 0.369, 0.139, 0.034);
  rb(M.NAVY, 0, 0.8305, -0.329, 0.496, 0.075, 0.566, 0.034); // dark saddle, original bounds and colour
  // Piping seam and four seat attachment bolts.
  rb(M.METAL, 0, 0.868, -0.329, 0.38, 0.003, 0.008, 0.001, { seg: 1, res: 1 });
  for (const side of [-1, 1]) cylinder(M.METAL, side * 0.215, 0.782, -0.329, 0.007, 0.006, { axis: 'x', seg: 8, bevel: 0.001, res: 0.08 });
  // Steering neck merges into the front body; the headlamp stays at the original front face.
  handlebars(row, { z: 0.421, barY: 1.119, barWidth: 0.53076, barDepth: 0.04, gripWidth: 0.12692, gripDepth: 0.069,
    stem: { y0: 0.345, y1: 1.086, width: 0.064, depth: 0.098, z: 0.438 } });
  lampCluster(row, { y: 0.819, z: 0.443, width: 0.21924, height: 0.138, depth: 0.034 });
  decal(M.LABEL, 0, 0.56, 0.439, 0.13, 0.05, '+z');
  // Moulded side panels, hinge/fastener marks and reflective side markers.
  for (const side of [-1, 1]) {
    rb(M.BODY, side * 0.246, 0.43, -0.35, 0.018, 0.11, 0.25, 0.008, { seg: 1, res: 1 });
    fastenersOnSide({ x: 0.25, y: 0.43, z: -0.35, count: 2, gap: 0.18, radius: 0.006 });
    rb(M.AMBER, side * 0.225, 0.60, 0.447, 0.028, 0.032, 0.026, 0.009, { seg: 1, res: 1 });
  }
  for (const sx of [-1, 1]) {
    rb(M.METAL, sx * 0.057, 0.27, rearZ + 0.04, 0.022, 0.21, 0.025, 0.007, { seg: 1, res: 1 });
  }
  rb(M.RED, 0, 0.385, -0.702, 0.105, 0.042, 0.028, 0.01, { seg: 1, res: 1 });
  stand(-0.12, 0.36);
  decal(M.LABEL, 0, 0.58, 0.439, 0.13, 0.055, '+z');
  decal(M.LABEL, 0, 0.385, -0.719, 0.095, 0.035, '-z');
  return { R, frontZ, rearZ };
}

function deliveryScooter(row) {
  const { w: W, d: D, h: H } = row;
  const wheelSpec = { R: 0.22070, tireW: 0.1156, rearZ: -0.457165, fork: { topY: 0.499, topZ: 0.477, x: 0.047, w: 0.027, d: 0.025 } };
  const { R, frontZ, rearZ } = wheels(row, wheelSpec);
  // Source-derived low chassis, taller rear body, and a separate front apron keep their height steps.
  rb(M.BODY, 0, 0.3675, 0.068, 0.442, 0.105, 0.956, 0.024);
  rb(M.BODY, 0, 0.531, -0.1945, 0.452, 0.410, 0.735, 0.036);
  rb(M.BODY, 0, 0.6725, 0.405, 0.388, 0.337, 0.126, 0.03);
  rb(M.NAVY, 0, 0.757, -0.2255, 0.452, 0.068, 0.515, 0.03); // original dark blue seat bounds
  // Original orange rear carrier and ivory lid remain on the rear end.
  const cargoZ = -0.583;
  rb(M.CARGO, 0, 0.8195, cargoZ, 0.494, 0.357, 0.452, 0.024);
  rb(M.IVORY, 0, 1.014, -0.5835, 0.514, 0.032, 0.473, 0.015);
  // The lid lip, back hinges and paired side bolts read as a working insulated delivery case.
  rb(M.IVORY, 0, 0.994, cargoZ + 0.005, 0.49, 0.018, 0.463, 0.009, { seg: 1, res: 1 });
  for (const side of [-1, 1]) {
    rb(M.METAL, side * 0.166, 1.002, cargoZ - 0.184, 0.034, 0.012, 0.055, 0.004, { seg: 1, res: 1 });
    cylinder(M.METAL, side * 0.25, 0.78, cargoZ - 0.16, 0.007, 0.006, { axis: 'x', seg: 8, bevel: 0.001, res: 0.08 });
    decal(M.LABEL, side * 0.248, 0.82, cargoZ, 0.235, 0.105, side > 0 ? '+x' : '-x');
  }
  handlebars(row, { z: 0.4575, barY: 1.0195, barWidth: 0.52548, barDepth: 0.037, gripWidth: 0.1156, gripDepth: 0.063,
    stem: { y0: 0.314, y1: 0.989, width: 0.058, depth: 0.09, z: 0.473 } });
  lampCluster(row, { y: 0.74618, z: 0.477, width: 0.19968, height: 0.12612, depth: 0.03153 });
  for (const side of [-1, 1]) {
    rb(M.AMBER, side * 0.21, 0.60, 0.472, 0.028, 0.032, 0.026, 0.008, { seg: 1, res: 1 });
    fastenersOnSide({ x: 0.23, y: 0.385, z: -0.27, count: 2, gap: 0.17, radius: 0.006 });
  }
  // Rear lamps are kept behind the rider and cargo, facing the original rear end (-z).
  rb(M.RED, 0, 0.706, -0.816, 0.15, 0.075, 0.018, 0.012, { seg: 1, res: 1 });
  decal(M.LABEL, 0, 0.704, -0.827, 0.13, 0.046, '-z');
  for (const sx of [-1, 1]) rb(M.METAL, sx * 0.052, 0.244, rearZ + 0.035, 0.022, 0.18, 0.024, 0.007, { seg: 1, res: 1 });
  stand(-0.12, 0.315);
  return { R, frontZ, rearZ };
}

export default async function make(row) {
  const id = row.short;
  const variants = {
    'vehicle-scooter-001': { type: 'kick', body: [42, 154, 159], ivory: [231, 220, 194], text: '안전운행' },
    'vehicle-scooter-002': { type: 'seated', body: [55, 121, 80], ivory: [255, 239, 188], text: '안전운행' },
    'vehicle-scooter-003': { type: 'delivery', body: [23, 88, 161], ivory: [255, 239, 188], cargo: [212, 96, 35], text: '안전 배송' },
  };
  const look = variants[id];
  if (!look) throw new Error(`No prp344 scooter variant for ${id}`);
  if (look.type === 'kick') kickScooter(row);
  else if (look.type === 'seated') seatedScooter(row);
  else deliveryScooter(row);
  const label = await labelTexture([{ text: look.text, size: 37, color: '#4a4036' }], {
    width: 320, height: 120, paper: '#fff5dc', border: '#d5bd87', radius: 12, out: [256, 96],
  });
  return {
    materials: [
      { name: 'Original body paint', color: [...look.body.map((v) => v / 255), 1] },
      { name: 'Tyre rubber', color: [...MAT.RUBBER.map((v) => v / 255), 1] },
      { name: 'Original EduMetal, darkened for non-metallic output', color: [...MAT.METAL.map((v) => v / 255), 1] },
      { name: 'Original navy seat and deck', color: [...MAT.NAVY.map((v) => v / 255), 1] },
      { name: 'Original ivory trim', color: [...look.ivory.map((v) => v / 255), 1] },
      { name: 'Amber indicators', color: [...MAT.AMBER.map((v) => v / 255), 1] },
      { name: 'Original orange delivery box', color: [...(look.cargo || [210, 95, 35]).map((v) => v / 255), 1] },
      { name: 'Rear lamp', color: [...MAT.RED.map((v) => v / 255), 1] },
      { name: 'Korean safety label', texture: 0 },
    ],
    textures: [label],
    bake: { strength: 0.12 },
  };
}
