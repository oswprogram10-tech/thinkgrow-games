// Shared refinement for the three electric scooter library models.
// Main paint, seat/deck, cargo and ivory colours are copied from each original's COLOR_0.
import { roundedBox, cylinder as makeCylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const M = { BODY: 0, RUBBER: 1, METAL: 2, NAVY: 3, IVORY: 4, AMBER: 5, CARGO: 6, RED: 7, LABEL: 8 };
const MAT = {
  // EduMetal's original metallicFactor is .48; its COLOR_0 steel is [85,105,120].
  // The non-metallic output uses the requested (1 - metallic) darkening.
  RUBBER: [31, 37, 41], METAL: [44, 55, 62], NAVY: [10, 20, 30],
  AMBER: [224, 136, 42], RED: [160, 48, 42],
};
const rb = (mat, x, y, z, w, h, d, r = 0.012, opts = {}) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 1, ...opts });
function cylinder(mat, x, y, z, radius, length, options = {}) {
  const maxSeg = radius >= 0.14 ? 16 : radius >= 0.08 ? 10 : 6;
  const seg = Math.min(options.seg ?? maxSeg, maxSeg);
  const bevel = radius >= 0.14 ? Math.min(options.bevel ?? 0, 0.014) : 0;
  return makeCylinder(mat, x, y, z, radius, length, { ...options, seg, bevel, res: Math.max(options.res ?? 0.6, 0.6) });
}

function makeWheel({ R, z, front, rear }) {
  const tireW = 0.14, sideX = tireW / 2;
  cylinder(M.RUBBER, 0, R, z, R, tireW, { axis: 'x', seg: 20, bevel: 0.018, res: 0.08 });
  // A dark sidewall rim, recessed metal hub and six visible fasteners per face.
  for (const side of [-1, 1]) {
    const x = side * (sideX + 0.004);
    cylinder(M.METAL, x, R, z, R * 0.67, 0.008, { axis: 'x', seg: 16, bevel: 0.003, res: 0.08 });
    cylinder(M.NAVY, side * (sideX + 0.009), R, z, R * 0.48, 0.007, { axis: 'x', seg: 14, bevel: 0.002, res: 0.08 });
    cylinder(M.METAL, side * (sideX + 0.014), R, z, R * 0.25, 0.008, { axis: 'x', seg: 12, bevel: 0.003, res: 0.08 });
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      cylinder(M.METAL, side * (sideX + 0.019), R + Math.sin(a) * R * 0.43, z + Math.cos(a) * R * 0.43,
        0.0065, 0.006, { axis: 'x', seg: 8, bevel: 0.001, res: 0.08 });
    }
  }
  // Close-fitting fork blades and small axle collars keep the tire clearly visible.
  for (const sx of [-1, 1]) {
    rb(M.METAL, sx * 0.053, R + 0.102, z + (front ? -0.025 : 0.025), 0.024, 0.205, 0.027, 0.009, { seg: 1, res: 1 });
    cylinder(M.METAL, sx * (sideX + 0.017), R, z, 0.021, 0.009, { axis: 'x', seg: 10, bevel: 0.003, res: 0.08 });
  }
}

function wheels(row, R) {
  const frontZ = row.d / 2 - R, rearZ = -row.d / 2 + R;
  makeWheel({ R, z: frontZ, front: true, rear: false });
  makeWheel({ R, z: rearZ, front: false, rear: true });
  return { frontZ, rearZ };
}

function handlebars(row, cfg) {
  const { w: W, h: H } = row, { z, stemZ, bodyMat = M.BODY } = cfg;
  // The end grips set the original full width; the crossbar and steering stem meet cleanly.
  rb(bodyMat, 0, (H - 0.05 + 0.39) / 2, stemZ, 0.105, H - 0.44, 0.078, 0.027);
  rb(M.METAL, 0, H - 0.041, z, W - 0.12, 0.034, 0.036, 0.012);
  for (const side of [-1, 1]) {
    rb(M.RUBBER, side * (W / 2 - 0.06), H - 0.03, z, 0.12, 0.06, 0.058, 0.022);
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

function stand(z) {
  // A deployed side stand with a broad little foot, just behind the deck centre.
  rb(M.METAL, 0.14, 0.125, z, 0.018, 0.235, 0.019, 0.007, { seg: 1, res: 1 });
  rb(M.METAL, 0.174, 0.012, z - 0.018, 0.055, 0.024, 0.045, 0.008, { seg: 1, res: 1 });
  cylinder(M.METAL, 0.132, 0.235, z + 0.012, 0.025, 0.018, { axis: 'x', seg: 10, bevel: 0.003, res: 0.08 });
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
  const { w: W, d: D, h: H } = row, R = 0.16, { frontZ, rearZ } = wheels(row, R);
  const barZ = 0.475, stemZ = 0.425;
  // Long low painted deck and its original dark non-slip standing surface.
  rb(M.BODY, 0, 0.294, -0.006, 0.235, 0.088, 0.91, 0.026);
  rb(M.NAVY, 0, 0.366, -0.09, 0.278, 0.018, 0.80, 0.008);
  // Subtle molded grip grooves and a rounded heel cap.
  for (let i = 0; i < 5; i++) rb(M.METAL, 0, 0.376, -0.37 + i * 0.14, 0.19, 0.0025, 0.009, 0.001, { seg: 1, res: 1 });
  // Keep the pale rear piece on the rear wheel/deck end, as on the original.
  rb(M.IVORY, 0, 0.387, rearZ + 0.034, 0.17, 0.042, 0.279, 0.018);
  // Steering collar and paired rear stays; exposed steel fork arms meet the front axle.
  rb(M.BODY, 0, 0.397, 0.36, 0.145, 0.15, 0.145, 0.025);
  for (const sx of [-1, 1]) {
    rb(M.METAL, sx * 0.052, 0.248, rearZ + 0.06, 0.022, 0.19, 0.024, 0.007, { seg: 1, res: 1 });
    cylinder(M.METAL, sx * 0.056, 0.31, 0.37, 0.012, 0.20, { axis: 'y', seg: 10, bevel: 0.003, res: 0.08 });
  }
  handlebars(row, { z: barZ, stemZ });
  // Original cream front badge/headlamp on the steering column.
  lampCluster(row, { y: 0.956, z: 0.475, width: 0.096, height: 0.145, depth: 0.03 });
  // Small fasteners, side reflectors and the rear lamp finish the simple kick frame.
  fastenersOnSide({ x: 0.119, y: 0.295, z: -0.13, count: 3, gap: 0.19, radius: 0.006 });
  for (const side of [-1, 1]) {
    rb(M.AMBER, side * 0.122, 0.304, 0.16, 0.018, 0.032, 0.055, 0.007, { seg: 1, res: 1 });
  }
  rb(M.RED, 0, 0.314, -D / 2 + 0.065, 0.068, 0.032, 0.026, 0.009, { seg: 1, res: 1 });
  stand(-0.10);
  decal(M.LABEL, 0, 0.50, stemZ + 0.044, 0.105, 0.062, '+z');
  return { R, frontZ, rearZ };
}

function seatedScooter(row) {
  const { w: W, d: D, h: H } = row, R = 0.16, { frontZ, rearZ } = wheels(row, R);
  const barZ = 0.50, stemZ = 0.435;
  // Separate step-through front shield, low engine cover and rear body keep the original height steps.
  rb(M.BODY, 0, 0.405, -0.06, 0.39, 0.23, 0.86, 0.045);
  rb(M.BODY, 0, 0.410, -0.456, 0.37, 0.20, 0.34, 0.04);
  rb(M.BODY, 0, 0.565, 0.305, 0.35, 0.34, 0.16, 0.035);
  rb(M.BODY, 0, 0.640, -0.32, 0.35, 0.21, 0.49, 0.035); // continuous support from chassis to saddle
  rb(M.BODY, 0, 0.765, -0.32, 0.35, 0.075, 0.53, 0.027); // seat pedestal
  rb(M.NAVY, 0, 0.8305, -0.32, 0.36, 0.075, 0.53, 0.034); // dark saddle, original part and colour
  // Piping seam and four seat attachment bolts.
  rb(M.METAL, 0, 0.868, -0.32, 0.29, 0.003, 0.008, 0.001, { seg: 1, res: 1 });
  for (const side of [-1, 1]) cylinder(M.METAL, side * 0.17, 0.774, -0.32, 0.007, 0.006, { axis: 'x', seg: 8, bevel: 0.001, res: 0.08 });
  // Steering neck merges into the front body; the headlamp stays at the original front face.
  handlebars(row, { z: barZ, stemZ });
  lampCluster(row, { y: 0.819, z: 0.443, width: 0.205, height: 0.138, depth: 0.034 });
  decal(M.LABEL, 0, 0.56, 0.391, 0.13, 0.05, '+z');
  // Moulded side panels, hinge/fastener marks and reflective side markers.
  for (const side of [-1, 1]) {
    rb(M.BODY, side * 0.214, 0.42, -0.36, 0.018, 0.11, 0.25, 0.008, { seg: 1, res: 1 });
    fastenersOnSide({ x: 0.219, y: 0.43, z: -0.35, count: 2, gap: 0.18, radius: 0.006 });
    rb(M.AMBER, side * 0.198, 0.585, 0.379, 0.026, 0.032, 0.026, 0.009, { seg: 1, res: 1 });
  }
  for (const sx of [-1, 1]) {
    rb(M.METAL, sx * 0.057, 0.27, rearZ + 0.04, 0.022, 0.21, 0.025, 0.007, { seg: 1, res: 1 });
    cylinder(M.METAL, sx * 0.055, 0.30, 0.38, 0.012, 0.20, { axis: 'y', seg: 10, bevel: 0.003, res: 0.08 });
  }
  rb(M.RED, 0, 0.385, -D / 2 + 0.11, 0.105, 0.042, 0.028, 0.01, { seg: 1, res: 1 });
  stand(-0.12);
  decal(M.LABEL, 0, 0.58, 0.389, 0.13, 0.055, '+z');
  decal(M.LABEL, 0, 0.385, -D / 2 + 0.126, 0.095, 0.035, '-z');
  return { R, frontZ, rearZ };
}

function deliveryScooter(row) {
  const { w: W, d: D, h: H } = row, R = 0.16, { frontZ, rearZ } = wheels(row, R);
  const barZ = 0.49, stemZ = 0.435;
  // A lower blue chassis, separate front fairing, short saddle, and high orange cargo box.
  rb(M.BODY, 0, 0.380, -0.055, 0.42, 0.22, 0.91, 0.042);
  rb(M.BODY, 0, 0.550, 0.305, 0.34, 0.36, 0.17, 0.036);
  rb(M.BODY, 0, 0.400, -0.424, 0.37, 0.24, 0.34, 0.038);
  rb(M.BODY, 0, 0.575, -0.585, 0.40, 0.15, 0.38, 0.027); // cargo pedestal touches carrier and rear body
  rb(M.BODY, 0, 0.575, -0.205, 0.35, 0.18, 0.39, 0.03); // connected saddle support
  rb(M.BODY, 0, 0.704, -0.205, 0.35, 0.075, 0.41, 0.027); // saddle base
  rb(M.NAVY, 0, 0.757, -0.205, 0.37, 0.068, 0.43, 0.03); // original dark blue seat
  // Original orange rear carrier and ivory lid remain on the rear end.
  const cargoZ = -0.585;
  rb(M.CARGO, 0, 0.818, cargoZ, 0.47, 0.354, 0.46, 0.024);
  rb(M.IVORY, 0, 1.014, cargoZ, 0.514, 0.032, 0.476, 0.015);
  // The lid lip, back hinges and paired side bolts read as a working insulated delivery case.
  rb(M.IVORY, 0, 0.994, cargoZ + 0.005, 0.49, 0.018, 0.463, 0.009, { seg: 1, res: 1 });
  for (const side of [-1, 1]) {
    rb(M.METAL, side * 0.166, 1.002, cargoZ - 0.184, 0.034, 0.012, 0.055, 0.004, { seg: 1, res: 1 });
    for (const zz of [-0.16, 0.15]) cylinder(M.METAL, side * 0.239, 0.78, cargoZ + zz, 0.007, 0.006, { axis: 'x', seg: 8, bevel: 0.001, res: 0.08 });
    decal(M.LABEL, side * 0.236, 0.82, cargoZ, 0.235, 0.105, side > 0 ? '+x' : '-x');
  }
  handlebars(row, { z: barZ, stemZ });
  lampCluster(row, { y: 0.746, z: 0.477, width: 0.19, height: 0.126, depth: 0.03 });
  for (const side of [-1, 1]) {
    rb(M.AMBER, side * 0.195, 0.56, 0.387, 0.028, 0.032, 0.026, 0.008, { seg: 1, res: 1 });
    fastenersOnSide({ x: 0.207, y: 0.385, z: -0.27, count: 2, gap: 0.17, radius: 0.006 });
  }
  // Rear lamps are kept behind the rider and cargo, facing the original rear end (-z).
  rb(M.RED, 0, 0.706, -0.816, 0.15, 0.075, 0.018, 0.012, { seg: 1, res: 1 });
  decal(M.LABEL, 0, 0.704, -0.827, 0.13, 0.046, '-z');
  for (const sx of [-1, 1]) rb(M.METAL, sx * 0.052, 0.244, rearZ + 0.035, 0.022, 0.18, 0.024, 0.007, { seg: 1, res: 1 });
  stand(-0.12);
  return { R, frontZ, rearZ };
}

export default async function make(row) {
  const id = row.short;
  const variants = {
    'vehicle-scooter-001': { type: 'kick', body: [40, 155, 160], ivory: [230, 220, 195], text: '안전운행' },
    'vehicle-scooter-002': { type: 'seated', body: [55, 120, 80], ivory: [255, 240, 190], text: '안전운행' },
    'vehicle-scooter-003': { type: 'delivery', body: [25, 90, 160], ivory: [255, 240, 190], cargo: [210, 95, 35], text: '안전 배송' },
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
