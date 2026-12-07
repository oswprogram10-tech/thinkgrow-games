import { roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';
import { allParts } from '../../kit.mjs';

const rgb = (c, scale = 1) => [...c.map((v) => (v * scale) / 255), 1];
const vec = (a, b) => a.map((v, i) => b[i] - v);
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function boundsOf(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

function meshPart(material, P, N, U, I) {
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: boundsOf(P) };
  allParts().push(part);
  return part;
}

// A low-poly, capped round tube between exact endpoints. Its cross-section is kept
// full-size: frame, fork and rack tubes stay as substantial as the source bicycle.
function rod(material, a, b, radius, sides = 7) {
  const d = unit(vec(a, b));
  const ref = Math.abs(d[0]) < 0.82 ? [1, 0, 0] : [0, 1, 0];
  const u = unit(cross(d, ref)), v = cross(d, u), P = [], N = [], U = [], I = [];
  for (let end = 0; end < 2; end++) for (let s = 0; s < sides; s++) {
    const t = (s / sides) * Math.PI * 2, n = u.map((q, k) => q * Math.cos(t) + v[k] * Math.sin(t));
    const p = [0, 1, 2].map((k) => (end ? b[k] : a[k]) + n[k] * radius);
    P.push(...p); N.push(...n); U.push(s / sides, end);
  }
  const startCenter = P.length / 3; P.push(...a); N.push(...d.map((x) => -x)); U.push(0.5, 0.5);
  const endCenter = P.length / 3; P.push(...b); N.push(...d); U.push(0.5, 0.5);
  for (let s = 0; s < sides; s++) {
    const next = (s + 1) % sides, a0 = s, a1 = next, b0 = sides + s, b1 = sides + next;
    I.push(a0, a1, b1, a0, b1, b0);
    I.push(startCenter, a1, a0, endCenter, b0, b1);
  }
  return meshPart(material, P, N, U, I);
}

// Annular wheel surfaces in the bicycle's YZ plane. halfX and tubeRadius retain
// the source tire width and rounded cross-section instead of making a thin disc.
function torusX(material, cx, cy, cz, major, tubeRadius, halfX, majorSeg = 36, tubeSeg = 8) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i < majorSeg; i++) {
    const t = (i / majorSeg) * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t);
    for (let j = 0; j < tubeSeg; j++) {
      const p = (j / tubeSeg) * Math.PI * 2, cp = Math.cos(p), sp = Math.sin(p);
      P.push(cx + halfX * cp, cy + (major + tubeRadius * sp) * ct, cz + (major + tubeRadius * sp) * st);
      N.push(cp, sp * ct, sp * st); U.push(i / majorSeg, j / tubeSeg);
    }
  }
  for (let i = 0; i < majorSeg; i++) for (let j = 0; j < tubeSeg; j++) {
    const a = i * tubeSeg + j, b = i * tubeSeg + (j + 1) % tubeSeg;
    const c = ((i + 1) % majorSeg) * tubeSeg + (j + 1) % tubeSeg, d = ((i + 1) % majorSeg) * tubeSeg + j;
    I.push(a, b, c, a, c, d);
  }
  return meshPart(material, P, N, U, I);
}

function wheel({ rubber, metal, x = 0, y, z, radius, tireWidth = 0.026, training = false }) {
  const tireR = training ? 0.012 : 0.019;
  torusX(rubber, x, y, z, radius - tireR, tireR, tireWidth, training ? 24 : 32, 8);
  const rimR = radius - (training ? 0.027 : 0.043);
  torusX(metal, x, y, z, rimR, training ? 0.003 : 0.004, training ? 0.004 : 0.006, training ? 24 : 28, 5);
  const hubR = training ? 0.013 : 0.043;
  cylinder(metal, x, y, z, hubR, training ? tireWidth * 1.55 : 0.09, {
    axis: 'x', seg: 12, bevel: training ? 0.002 : 0.006, res: 1,
  });
  const spokes = training ? 6 : 8;
  const spokeStart = training ? 0.014 : 0.039;
  const spokeEnd = rimR - (training ? 0.005 : 0.006);
  const sideX = training ? tireWidth * 0.4 : 0.015;
  for (const side of [-1, 1]) for (let i = 0; i < spokes; i++) {
    const t = (i / spokes) * Math.PI * 2 + (side > 0 ? 0.06 : 0);
    const yy = Math.cos(t), zz = Math.sin(t);
    rod(metal, [x + side * sideX, y + yy * spokeStart, z + zz * spokeStart],
      [x + side * sideX, y + yy * spokeEnd, z + zz * spokeEnd], training ? 0.0028 : 0.0035, 6);
  }
}

const MODEL = {
  'vehicle-bicycle-001': { frame: [42, 154, 159], frameRadius: 0.027, forkX: 0.054, wheel: 0.286, crank: [0.302, -0.13], seat: [0.996, -0.325], seatSize: [0.25, 0.06, 0.282], head: [0.83, 0.70, 0.88, 0.39], basket: true, rearDeck: true },
  'vehicle-bicycle-002': { frame: [55, 121, 80], frameRadius: 0.024, forkX: 0.047, wheel: 0.2575, crank: [0.268, -0.025], seat: [0.897, -0.20], seatSize: [0.224, 0.053, 0.253], head: [0.75, 0.63, 0.82, 0.45], cargo: true },
  'vehicle-bicycle-003': { frame: [23, 88, 161], frameRadius: 0.021, forkX: 0.039, wheel: 0.199, crank: [0.208, -0.102], seat: [0.782, -0.255], seatSize: [0.196, 0.047, 0.221], head: [0.62, 0.53, 0.69, 0.31], training: true },
};

export default async function make(row) {
  const cfg = MODEL[row.short];
  if (!cfg) throw new Error(`No bicycle layout for ${row.short}`);
  const { w: W, d: D, h: H } = row, halfW = W / 2, halfD = D / 2;
  const R = cfg.wheel, wheelY = R, wheelZ = halfD - R, rearZ = -wheelZ, frontZ = wheelZ;
  const RUBBER = 0, FRAME = 1, METAL = 2, SADDLE = 3, BROWN = 4, ORANGE = 5, IVORY = 6, AMBER = 7;
  const labelMaterial = 8;
  const steel = rgb([85, 104, 121], 1 - 0.48);
  const rubberColor = rgb([10, 14, 17]), saddleColor = rgb([9, 18, 32]);
  const mats = [
    { name: 'Original charcoal rubber', color: rubberColor },
    { name: 'Original painted frame', color: rgb(cfg.frame) },
    { name: 'Darkened original steel', color: steel },
    { name: 'Original saddle and controls', color: saddleColor },
    { name: 'Original brown wood', color: rgb([149, 80, 32]) },
    { name: 'Original orange cargo sides', color: rgb([212, 96, 35]) },
    { name: 'Original ivory cargo cover', color: rgb([255, 239, 188]) },
    { name: 'Original amber reflector', color: rgb([229, 149, 28]) },
  ];
  const textures = [];
  const tube = (a, b, radius = 0.017, mat = FRAME) => rod(mat, a, b, radius);
  const round = (mat, x, y, z, sx, sy, sz, rad = 0.008, seg = 2) => roundedBox(mat, x, y, z, sx, sy, sz, rad, { seg, res: 1.5 });

  // Main and rear wheels keep the original centre spacing, tyre diameter and ground contact.
  wheel({ rubber: RUBBER, metal: METAL, y: wheelY, z: rearZ, radius: R });
  wheel({ rubber: RUBBER, metal: METAL, y: wheelY, z: frontZ, radius: R });

  const [headTopY, headBottomY, seatY] = cfg.head;
  const seatZ = cfg.seat[1], crankY = cfg.crank[0], crankZ = cfg.crank[1];
  const seatJoint = [0, seatY - cfg.seatSize[1] * 0.55, seatZ];
  const crank = [0, crankY, crankZ];
  const headTop = [0, headTopY, cfg.head[3]];
  const headBottom = [0, headBottomY, cfg.head[3] - 0.035];
  const rearHub = [0, wheelY, rearZ], frontHub = [0, wheelY, frontZ];

  // Full-size frame tubes, stays and steering head; every junction is overlapped, not floated.
  tube(seatJoint, headTop, cfg.frameRadius);
  tube(crank, headBottom, cfg.frameRadius);
  tube(crank, seatJoint, cfg.frameRadius);
  tube(seatJoint, rearHub, cfg.frameRadius);
  tube(crank, rearHub, cfg.frameRadius);
  tube(headTop, headBottom, cfg.frameRadius);
  // A short steel headset collar sits directly over the steering tube junction.
  cylinder(METAL, 0, (headTopY + headBottomY) / 2, cfg.head[3] - 0.0175,
    cfg.frameRadius * 1.2, 0.016, { axis: 'y', seg: 10, bevel: 0.003, res: 1 });

  // The long-tail bicycle has a visibly extended painted carrier frame beneath its crate.
  if (cfg.cargo) {
    const deckZ = -0.61, railY = 0.614, boxBack = -0.843, boxFront = -0.375;
    for (const sx of [-1, 1]) {
      tube([sx * 0.14, railY, deckZ], [sx * 0.14, railY, boxBack + 0.025], 0.012);
      tube([sx * 0.14, railY, deckZ], [sx * 0.14, railY, boxFront - 0.02], 0.012);
      tube([sx * 0.14, railY, deckZ], [sx * 0.04, wheelY + 0.09, rearZ + 0.025], 0.013);
    }
    for (const z of [boxBack + 0.035, boxFront - 0.025]) tube([-0.14, railY, z], [0.14, railY, z], 0.011);
  }

  // Front fork pair stays on +z, from the steering head down to the front axle.
  const forkX = cfg.forkX;
  for (const sx of [-1, 1]) {
    tube([sx * forkX * 0.72, headBottomY + 0.04, cfg.head[3] - 0.01], [sx * forkX, wheelY + 0.035, frontZ], 0.014, METAL);
    tube([sx * forkX * 0.72, headTopY, cfg.head[3] + 0.01], [sx * forkX * 0.72, headBottomY + 0.04, cfg.head[3] - 0.01], 0.013, METAL);
  }
  // Axle caps, steering stem and high crossbar with the same dark end grips as the source.
  const barZ = cfg.head[3] + 0.04, gripR = 0.014, gripY = H - gripR;
  tube([0, headTopY - 0.02, cfg.head[3]], [0, gripY, barZ], 0.014, METAL);
  const handleEnd = halfW;
  tube([-handleEnd + 0.035, gripY, barZ], [handleEnd - 0.035, gripY, barZ], 0.009, METAL);
  for (const sx of [-1, 1]) {
    // The source has substantial block grips at both ends of the handlebar.
    round(SADDLE, sx * (halfW - 0.055), H - 0.026, barZ, 0.11, 0.052, 0.06, 0.009, 2);
    // Short levers tuck below the grips without introducing wire-thin cable loops.
    tube([sx * (halfW - 0.09), gripY - 0.006, barZ - 0.006],
      [sx * (halfW - 0.11), gripY - 0.052, barZ - 0.008], 0.0055, METAL);
  }
  // Low rounded bell beside the stem, sized as a visible accessory rather than a pin.
  cylinder(METAL, 0.055, gripY - 0.008, barZ + 0.018, 0.019, 0.022, { axis: 'y', seg: 10, bevel: 0.007, res: 1 });

  // Seat post, shaped saddle and paired silver axle nuts.
  tube([0, headTopY - 0.05, seatZ + 0.012], [0, seatY - cfg.seatSize[1] / 2, seatZ], 0.014, METAL);
  round(SADDLE, 0, cfg.seat[0], seatZ, ...cfg.seatSize, Math.min(0.035, cfg.seatSize[1] * 0.46), 3);
  for (const z of [rearZ, frontZ]) for (const sx of [-1, 1]) {
    cylinder(METAL, sx * 0.049, wheelY, z, cfg.training ? 0.011 : 0.012, 0.014, { axis: 'x', seg: 10, bevel: 0.002, res: 1 });
  }

  // Visible crank set, pedals, sprockets and a paired chain run on the right-hand drive side.
  const chainX = 0.041, bbRadius = cfg.training ? 0.047 : 0.067, rearSprocket = cfg.training ? 0.023 : 0.032;
  torusX(METAL, chainX, crankY, crankZ, bbRadius, 0.0045, 0.006, 24, 6);
  torusX(METAL, chainX, wheelY, rearZ, rearSprocket, 0.0035, 0.005, 20, 6);
  tube([chainX, crankY + 0.027, crankZ - bbRadius * 0.78], [chainX, wheelY + 0.022, rearZ + rearSprocket], 0.0035, METAL);
  tube([chainX, crankY - 0.027, crankZ - bbRadius * 0.78], [chainX, wheelY - 0.022, rearZ + rearSprocket], 0.0035, METAL);
  cylinder(METAL, 0, crankY, crankZ, cfg.training ? 0.027 : 0.034, 0.09, { axis: 'x', seg: 12, bevel: 0.004, res: 1 });
  for (const sx of [-1, 1]) {
    tube([0, crankY, crankZ], [sx * 0.116, crankY + (sx > 0 ? 0.008 : -0.008), crankZ], 0.012, METAL);
    round(RUBBER, sx * 0.13, crankY, crankZ, 0.078, 0.026, 0.11, 0.008, 2);
  }

  // A sturdy kickstand drops from the left crank area to just above the floor.
  tube([-0.052, crankY - 0.018, crankZ - 0.01], [-0.16, 0.022, crankZ - 0.11], 0.010, METAL);
  round(RUBBER, -0.16, 0.015, crankZ - 0.11, 0.034, 0.018, 0.045, 0.006, 1);

  // The city bicycle keeps its original raised silver luggage tray at the rear wheel.
  if (cfg.rearDeck) {
    const deckY = 0.65;
    for (const sx of [-1, 1]) {
      tube([sx * 0.105, deckY - 0.022, rearZ + 0.18], [sx * 0.105, wheelY + 0.09, rearZ + 0.02], 0.012, METAL);
      tube([sx * 0.105, deckY - 0.022, rearZ - 0.18], [sx * 0.105, wheelY + 0.09, rearZ - 0.02], 0.012, METAL);
    }
    round(METAL, 0, deckY, rearZ, 0.25, 0.038, 0.39, 0.014, 2);
    for (const z of [rearZ - 0.14, rearZ + 0.14]) tube([-0.11, deckY + 0.022, z], [0.11, deckY + 0.022, z], 0.006, METAL);
  }

  // City front basket: open, wood-coloured bottom and four separate walls, with a rounded perimeter rim.
  if (cfg.basket) {
    const bw = 0.346, bh = 0.236, bd = 0.295, bx = 0, by = 0.911, bz = 0.693, wall = 0.024;
    round(BROWN, bx, 0.823, bz, bw, 0.060, bd, 0.008, 1);
    round(BROWN, bx, 0.934, bz - bd / 2 + wall / 2, bw, 0.19, wall, 0.008, 1);
    round(BROWN, bx, 0.934, bz + bd / 2 - wall / 2, bw, 0.19, wall, 0.008, 1);
    for (const sx of [-1, 1]) round(BROWN, sx * (bw / 2 - wall / 2), 0.934, bz, wall, 0.19, bd - 2 * wall, 0.008, 1);
    // A substantial, smoothly rounded lip and two visible lower corner fasteners.
    for (const sx of [-1, 1]) tube([sx * (bw / 2 - wall / 2), 1.027, bz - bd / 2 + wall / 2], [sx * (bw / 2 - wall / 2), 1.027, bz + bd / 2 - wall / 2], 0.009, BROWN);
    for (const z of [bz - bd / 2 + wall / 2, bz + bd / 2 - wall / 2]) tube([-bw / 2 + wall / 2, 1.027, z], [bw / 2 - wall / 2, 1.027, z], 0.009, BROWN);
    for (const sx of [-1, 1]) for (const z of [bz - bd / 2 + 0.04, bz + bd / 2 - 0.04]) {
      cylinder(METAL, sx * (bw / 2 - 0.012), 0.85, z, 0.008, 0.006, { axis: 'x', seg: 8, bevel: 0.001, res: 1 });
    }
    const label = await labelTexture([{ text: '장보기', size: 38 }], { width: 320, height: 100, paper: '#fff0d2', border: '#987147', radius: 10, out: [128, 40] });
    textures.push(label); mats.push({ name: 'Korean basket label', texture: 0 });
    decal(labelMaterial, 0, 0.922, bz + bd / 2 + 0.001, 0.112, 0.035, '+z');
  }

  // Long-tail rear cargo box: original brown base, orange walls and ivory lid stay on their own faces.
  if (cfg.cargo) {
    const boxW = 0.39, boxD = 0.468, boxZ = -0.609, wall = 0.024;
    round(BROWN, 0, 0.653, boxZ, boxW, 0.054, boxD, 0.008, 1);
    round(ORANGE, 0, 0.817, boxZ - boxD / 2 + wall / 2, boxW, 0.28, wall, 0.008, 1);
    round(ORANGE, 0, 0.817, boxZ + boxD / 2 - wall / 2, boxW, 0.28, wall, 0.008, 1);
    for (const sx of [-1, 1]) round(ORANGE, sx * (boxW / 2 - wall / 2), 0.817, boxZ, wall, 0.28, boxD - 2 * wall, 0.008, 1);
    round(IVORY, 0, 0.974, boxZ, 0.41, 0.034, 0.44, 0.014, 1);
    // Lid seam, paired hinges at the rear and a dark front clasp.
    for (const sx of [-1, 1]) {
      round(METAL, sx * 0.125, 0.941, boxZ - boxD / 2 + 0.035, 0.038, 0.012, 0.055, 0.004, 1);
      round(METAL, sx * 0.075, 0.81, boxZ + boxD / 2 + 0.002, 0.032, 0.048, 0.008, 0.004, 1);
    }
    round(METAL, 0, 0.82, boxZ + boxD / 2 + 0.003, 0.044, 0.052, 0.009, 0.005, 2);
    const label = await labelTexture([{ text: '배달', size: 40 }], { width: 320, height: 100, paper: '#fff0d2', border: '#987147', radius: 10, out: [128, 40] });
    textures.push(label); mats.push({ name: 'Korean cargo label', texture: 0 });
    decal(labelMaterial, 0, 0.817, boxZ + boxD / 2 + 0.001, 0.105, 0.04, '+z');
  }

  // The child's original amber front reflector and paired rear stabiliser wheels.
  if (cfg.training) {
    round(AMBER, 0, 0.713, cfg.head[3] + 0.085, 0.136, 0.093, 0.039, 0.012, 3);
    round(AMBER, 0, 0.71, cfg.head[3] + 0.106, 0.075, 0.011, 0.006, 0.004, 1);
    const trainingR = 0.085, trainingZ = rearZ + 0.017, trainingY = trainingR;
    for (const sx of [-1, 1]) {
      const tx = sx * (halfW - 0.025);
      wheel({ rubber: RUBBER, metal: METAL, x: tx, y: trainingY, z: trainingZ, radius: trainingR, tireWidth: 0.023, training: true });
      tube([sx * 0.052, wheelY + 0.015, rearZ + 0.01], [tx, trainingY + 0.025, trainingZ + 0.045], 0.009, METAL);
      tube([sx * 0.052, wheelY + 0.015, rearZ - 0.01], [tx, trainingY + 0.025, trainingZ - 0.045], 0.009, METAL);
    }
  }

  return { materials: mats, textures, bake: { strength: 0.12 } };
}
