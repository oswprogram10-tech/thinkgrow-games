// Educational waterwheel models: low-feed single wheel, high-feed single wheel,
// and the high-feed double wheel with belt-driven generator.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const makeMat = (name, color) => ({ name, color: rgb(color) });

function beamXY(mat, x1, y1, x2, y2, thickness, depth, z) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const p = roundedBox(mat, (x1 + x2) / 2, (y1 + y2) / 2, z, thickness, len, depth, Math.min(thickness, depth) * 0.22,
    { seg: 1, res: 1 });
  transform(p, { rotZ: (Math.atan2(-dx, dy) * 180) / Math.PI, about: [(x1 + x2) / 2, (y1 + y2) / 2, z] });
}

function beltSegment(mat, x1, y1, x2, y2, z) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const p = box(mat, (x1 + x2) / 2, (y1 + y2) / 2, z, len, 0.012, 0.012);
  transform(p, { rotZ: (Math.atan2(dy, dx) * 180) / Math.PI, about: [(x1 + x2) / 2, (y1 + y2) / 2, z] });
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const short = row.short || '';
  const low = short.endsWith('002');
  const double = short.endsWith('003');
  const highFeed = !low;

  // Colour groups read from each original's vertex colours. Repeated brown,
  // ivory and dark metal parts remain in the same places in all three models.
  const side = double ? [23, 88, 161] : low ? [55, 121, 80] : [42, 154, 159];
  const wheel = double ? [204, 39, 30] : [149, 80, 32];
  const paddle = double ? [23, 88, 161] : low ? [229, 149, 28] : [42, 154, 159];
  const cream = [231, 220, 194], dark = [9, 18, 32], steel = [85, 104, 121];
  const bronze = [179, 119, 38], water = [42, 154, 159], bulb = [255, 239, 188];
  const mats = [
    makeMat('Original accent paint', side),       // 0
    makeMat('Warm timber', [149, 80, 32]),          // 1
    makeMat('Warm ivory enamel', cream),           // 2
    makeMat('Deep frame enamel', dark),            // 3
    makeMat('Blue-grey steel', steel),             // 4
    makeMat('Bronze fittings', bronze),             // 5
    makeMat('Canal water', water),                 // 6
    makeMat('Original bucket colour', paddle),     // 7
    makeMat('Generator casing', side),             // 8
    makeMat('Pilot lamp', bulb),                   // 9
    { name: 'Experiment plate', texture: 0 },       // 10
    makeMat('Red double-wheel spokes', wheel),      // 11
  ];
  const wheelMat = low ? 7 : double ? 11 : 1;

  // Long shallow catch-tray: the accent-painted lower shell, ivory lip and
  // bright water remain visibly separate as in the source models.
  roundedBox(0, 0, 0.024, 0, W, 0.048, D, 0.018, { seg: 2, res: 1 });
  const wallH = 0.078, wallY = 0.078, railH = 0.026, railY = 0.13;
  const wallT = 0.022, innerX = W - 2 * wallT, innerZ = D - 2 * wallT;
  for (const sz of [-1, 1]) {
    box(0, 0, wallY, sz * (D / 2 - wallT / 2), W, wallH, wallT);
    box(2, 0, railY, sz * (D / 2 - wallT / 2), W, railH, wallT);
  }
  for (const sx of [-1, 1]) {
    box(0, sx * (W / 2 - wallT / 2), wallY, 0, wallT, wallH, D - 2 * wallT);
    box(2, sx * (W / 2 - wallT / 2), railY, 0, wallT, railH, D - 2 * wallT);
  }
  box(6, 0, 0.112, 0, innerX - 0.018, 0.006, innerZ - 0.018);
  // Fine water-level marker and four captured rim fasteners.
  box(2, 0, 0.118, D / 2 - 0.044, 0.14, 0.003, 0.008);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(5, sx * (W / 2 - 0.035), 0.088, sz * (D / 2 - 0.014), 0.008, 0.006,
      { axis: 'z', seg: 10, res: 1 });
  }

  const wheelX = -0.16;
  const wheelY = low ? 0.34 : 0.385;
  const radius = low ? (H - wheelY - 0.023) / 0.88 : 0.235;
  const wheelDepth = double ? 0.058 : 0.074;
  const wheelPlanes = double ? [-0.092, 0.092] : [0];
  const bladeCount = 12;

  // Timber A-frames straddle the wheel. Paired bearing caps, a through axle,
  // and a lower stretcher keep the assembly visibly joined and grounded.
  for (const z of [-0.165, 0.165]) {
    beamXY(3, wheelX - 0.15, 0.135, wheelX, wheelY, 0.027, 0.027, z);
    beamXY(3, wheelX + 0.15, 0.135, wheelX, wheelY, 0.027, 0.027, z);
    box(3, wheelX, 0.158, z, 0.29, 0.026, 0.027);
    cylinder(4, wheelX, wheelY, z, 0.046, 0.027, { axis: 'z', seg: 16, bevel: 0.004, res: 1 });
    cylinder(5, wheelX, wheelY, z + Math.sign(z) * 0.014, 0.026, 0.005,
      { axis: 'z', seg: 14, res: 1 });
  }
  cylinder(4, wheelX, wheelY, 0, 0.014, 0.50, { axis: 'z', seg: 14, res: 1 });

  // One or two upright wheel discs, with individual broad spokes, coloured
  // bucket blades, and brass pinheads. The double-wheel model has joining
  // cross-buckets between the two rims.
  for (const z of wheelPlanes) {
    cylinder(wheelMat, wheelX, wheelY, z, 0.044, wheelDepth, { axis: 'z', seg: 14, bevel: 0.004, res: 1 });
    cylinder(5, wheelX, wheelY, z + wheelDepth * 0.51, 0.023, 0.006,
      { axis: 'z', seg: 12, res: 1 });
    for (let i = 0; i < bladeCount; i++) {
      const a = (i * 360) / bladeCount;
      const spoke = box(wheelMat, wheelX, wheelY, z, 0.026, radius * 1.76, wheelDepth * 0.78);
      transform(spoke, { rotZ: a, about: [wheelX, wheelY, z] });
      const rad = radius * 0.88, t = (a * Math.PI) / 180;
      const bx = wheelX + Math.cos(t) * rad, by = wheelY + Math.sin(t) * rad;
      const cup = box(7, bx, by, z, 0.078, 0.046, wheelDepth * 0.92);
      transform(cup, { rotZ: a + 90, about: [bx, by, z] });
    }
  }
  if (double) {
    for (let i = 0; i < bladeCount; i++) {
      const a = (i * 360) / bladeCount, t = (a * Math.PI) / 180;
      const bx = wheelX + Math.cos(t) * radius * 0.88;
      const by = wheelY + Math.sin(t) * radius * 0.88;
      const bridge = box(7, bx, by, 0, 0.078, 0.046, 0.126);
      transform(bridge, { rotZ: a + 90, about: [bx, by, 0] });
    }
  }

  // Generator foot, soft-cornered casing, front information panel and vents.
  const motorX = 0.315, motorY = low ? 0.258 : 0.292;
  const motorH = low ? 0.205 : 0.225, motorW = 0.205, motorD = 0.17;
  box(3, motorX, 0.153, 0, 0.23, 0.024, 0.19);
  roundedBox(8, motorX, motorY, 0, motorW, motorH, motorD, 0.018, { seg: 2, res: 1 });
  const motorFront = motorD / 2 + 0.004;
  roundedBox(2, motorX, motorY + 0.038, motorFront, 0.094, 0.052, 0.008, 0.006,
    { seg: 1, res: 1 });
  box(4, motorX, motorY + 0.038, motorFront + 0.005, 0.066, 0.0025, 0.002);
  for (let i = 0; i < 4; i++) {
    box(3, motorX - 0.064 + i * 0.012, motorY - 0.054, motorFront, 0.004, 0.025, 0.006);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    cylinder(5, motorX + sx * 0.079, motorY + sy * 0.087, motorFront + 0.004,
      0.006, 0.004, { axis: 'z', seg: 8, res: 1 });
  }
  const motorTop = motorY + motorH / 2;
  cylinder(5, motorX, motorTop + 0.008, 0, 0.024, 0.016, { axis: 'y', seg: 12, bevel: 0.003, res: 1 });
  roundedBox(9, motorX, motorTop + 0.035, 0, 0.043, 0.043, 0.043, 0.018,
    { seg: 2, res: 1 });

  // Paired front pulleys and the slim, closed belt remain on the +z display side.
  const beltZ = Math.max(0.106, wheelPlanes.at(-1) + wheelDepth / 2 + 0.016);
  const wheelPulleyR = 0.037, motorPulleyR = 0.03;
  const motorShaftY = motorY - 0.012;
  const wheelFront = wheelPlanes.at(-1) + wheelDepth / 2;
  cylinder(4, wheelX, wheelY, (wheelFront + beltZ) / 2, 0.012, beltZ - wheelFront,
    { axis: 'z', seg: 12, res: 1 });
  const caseFront = motorD / 2 + 0.004;
  cylinder(4, motorX, motorShaftY, (caseFront + beltZ) / 2, 0.012, beltZ - caseFront,
    { axis: 'z', seg: 12, res: 1 });
  cylinder(3, wheelX, wheelY, beltZ, wheelPulleyR, 0.018, { axis: 'z', seg: 16, bevel: 0.003, res: 1 });
  cylinder(5, wheelX, wheelY, beltZ + 0.011, 0.019, 0.006, { axis: 'z', seg: 14, res: 1 });
  cylinder(3, motorX, motorShaftY, beltZ, motorPulleyR, 0.018, { axis: 'z', seg: 16, bevel: 0.003, res: 1 });
  cylinder(5, motorX, motorShaftY, beltZ + 0.011, 0.015, 0.006, { axis: 'z', seg: 12, res: 1 });
  beltSegment(3, wheelX - 0.018, wheelY + 0.032, motorX - 0.014, motorShaftY + 0.025, beltZ + 0.012);
  beltSegment(3, wheelX + 0.018, wheelY - 0.032, motorX + 0.014, motorShaftY - 0.025, beltZ + 0.012);

  // Open timber feed race. On high-feed forms its mint risers and short water
  // fall are retained; the low-feed form sits near wheel height without a tower.
  const chuteTop = highFeed ? H : 0.475;
  const chuteX = -W / 2 + 0.19, chuteLen = 0.38, chuteDepth = 0.17;
  const chuteBottom = chuteTop - 0.084, chuteMid = (chuteTop + chuteBottom) / 2;
  box(1, chuteX, chuteBottom + 0.009, 0, chuteLen, 0.018, chuteDepth);
  for (const sz of [-1, 1]) {
    roundedBox(1, chuteX, chuteMid, sz * (chuteDepth / 2 - 0.009), chuteLen, 0.084, 0.018, 0.006,
      { seg: 1, res: 1 });
    box(5, chuteX, chuteTop - 0.013, sz * (chuteDepth / 2 - 0.009), chuteLen - 0.035, 0.004, 0.002);
  }
  box(6, chuteX + 0.012, chuteBottom + 0.021, 0, chuteLen - 0.05, 0.003, chuteDepth - 0.052);
  box(2, chuteX - chuteLen / 2 + 0.009, chuteMid, 0, 0.018, 0.084, chuteDepth - 0.018);
  if (highFeed) {
    const postBottom = 0.145, postTop = chuteBottom + 0.006;
    for (const sz of [-1, 1]) {
      roundedBox(6, chuteX + 0.01, (postBottom + postTop) / 2, sz * 0.065, 0.036,
        postTop - postBottom, 0.036, 0.008, { seg: 1, res: 1 });
      box(5, chuteX + 0.01, postBottom + 0.025, sz * 0.065, 0.038, 0.009, 0.034);
    }
    const fallH = Math.max(0.07, chuteBottom - (wheelY + radius * 0.85));
    box(6, chuteX + chuteLen / 2 - 0.025, chuteBottom - fallH / 2, 0,
      0.036, fallH, 0.028);
  } else {
    // A short turquoise lip at the low-feed outlet gives the water path a visible end.
    box(6, chuteX + chuteLen / 2 - 0.016, chuteBottom - 0.008, 0, 0.032, 0.012, 0.035);
  }

  // Friendly Korean experiment plate on the +z trough fascia.
  decal(10, 0.30, 0.078, D / 2 + 0.001, 0.225, 0.052, '+z');

  const textures = [await labelTexture([
    { text: '수력 발전', size: 48 },
    { text: '물레방아 실험', size: 26, color: '#806346' },
  ], { width: 360, height: 112, paper: '#f7ecd2', border: '#c69a5a', radius: 10, out: [256, 80] })];
  return { materials: mats, textures, bake: { strength: 0.12 } };
}
