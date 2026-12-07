import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld098-art.mjs';

const linear = (c) => [...c.map((v) => { const n = v / 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }), 1];
const SOFT = { seg: 1, res: 8 };
const TUBE = { seg: 8, res: 8 };

function atlas(mat, x, y, z, w, h, face, u, v, tw, th) {
  const part = decal(mat, x, y, z, w, h, face);
  part.uvs = [u / 256, (v + th) / 256, (u + tw) / 256, (v + th) / 256, (u + tw) / 256, v / 256, u / 256, v / 256];
  return part;
}

function oriented(face, origin, build) {
  const start = allParts().length;
  build();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[face];
  for (const part of allParts().slice(start)) transform(part, { rotY, move: origin });
}

// Framing is made from separate rails, not a backing panel in the glazing plane.
// The glass colour is the original GLB's opaque aqua, without a noise texture.
function window(m, face, x, y, z, w, h, display = false, judo = false) {
  oriented(face, [x, y, z], () => {
    const edge = 0.065;
    for (const sx of [-1, 1]) box(m.trim, sx * (w / 2 - edge / 2), 0, 0.045, edge, h, 0.075);
    for (const sy of [-1, 1]) box(m.trim, 0, sy * (h / 2 - edge / 2), 0.045, w - 2 * edge, edge, 0.075);
    box(m.glass, 0, 0, 0.087, w - 2 * edge, h - 2 * edge, 0.036);
    box(m.trim, 0, 0, 0.113, 0.035, h - 2 * edge, 0.024);
    box(m.trim, 0, -h * 0.05, 0.113, w - 2 * edge, 0.035, 0.024);
    box(m.trim, 0, -h / 2 - 0.005, 0.10, w + 0.09, 0.07, 0.19);
    // Recessed shop-window displays: dobok/judogi and folded training mats.
    if (display) {
      const dx = -w * 0.23, gy = h * 0.12;
      box(m.ivory, dx, gy, 0.111, 0.18, 0.26, 0.008);
      for (const sx of [-1, 1]) transform(box(m.ivory, dx + sx * 0.11, gy + 0.06, 0.111, 0.10, 0.075, 0.008), { rotZ: sx * -28, about: [dx + sx * 0.11, gy + 0.06, 0.111] });
      box(m.ink, dx, gy - 0.055, 0.119, 0.19, 0.025, 0.007);
      for (const sx of [-1, 1]) box(m.ink, dx + sx * 0.016, gy - 0.10, 0.123, 0.018, 0.08, 0.006);
      for (let i = 0; i < 3; i++) box(i % 2 ? m.accent : m.secondary, w * 0.21, -h * 0.30 + i * 0.055, 0.113, w * 0.27, 0.047, 0.013);
      if (judo) box(m.ivory, w * 0.21, -h * 0.10, 0.116, w * 0.20, 0.045, 0.014);
    } else {
      for (const sx of [-1, 1]) box(m.curtain, sx * (w / 2 - edge - 0.035), 0, 0.109, 0.055, h - 2 * edge, 0.006);
    }
  });
}

function door(m, face, x, z, main = true) {
  oriented(face, [x, 0, z], () => {
    const top = main ? 1.70 : 1.98, leafTop = top - 0.12;
    const jambDepth = main ? 0.20 : 0.045;
    for (const sx of [-1, 1]) box(m.trim, sx * 0.40, (0.18 + top) / 2, -jambDepth / 2, 0.08, top - 0.18, jambDepth);
    box(m.trim, 0, top - 0.04, -jambDepth / 2, 0.72, 0.08, jambDepth);
    const leaf = box(m.accent, 0, (0.18 + leafTop) / 2, -0.035, 0.72, leafTop - 0.18, 0.07);
    leaf.feature = main ? 'catalog entrance leaf' : 'service door leaf';
    if (main) {
      box(m.glass, 0, 1.16, 0.004, 0.56, 0.63, 0.008);
      for (const sx of [-1, 1]) box(m.trim, sx * 0.298, 1.16, 0.014, 0.03, 0.69, 0.018);
      for (const yy of [0.83, 1.49]) box(m.trim, 0, yy, 0.014, 0.62, 0.03, 0.018);
      for (const xx of [-0.216, 0, 0.216]) box(m.brass, xx, 0.46, 0.006, 0.018, 0.45, 0.012);
      atlas(m.labels, 0, 1.24, 0.022, 0.38, 0.095, '+z', 0, 224, 128, 32);
    } else {
      box(m.trim, 0, 1.56, 0.007, 0.53, 0.25, 0.012);
      box(m.glass, 0, 1.56, 0.017, 0.45, 0.18, 0.008);
    }
    for (const xx of [-0.23, 0.23]) box(m.brass, xx, 0.88, 0.025, 0.025, 0.035, 0.05);
    cylinder(m.brass, 0, 0.88, 0.05, 0.015, 0.49, { ...TUBE, axis: 'x' });
    for (const y of [0.48, leafTop - 0.21]) box(m.ink, -0.365, y, 0.009, 0.024, 0.085, 0.018);
    box(m.stone, 0, 0.04, main ? 0.10 : 0.05, 0.90, 0.08, main ? 0.28 : 0.18);
    box(m.stone, 0, 0.10, main ? -0.02 : 0.01, 0.90, 0.08, main ? 0.28 : 0.13);
    if (main) {
      box(m.ink, 0, 0.008, 0.33, 0.74, 0.016, 0.15);
      for (let i = 0; i < 5; i++) box(m.secondary, -0.28 + i * 0.14, 0.018, 0.33, 0.016, 0.004, 0.12);
    }
  });
}

function planter(m, x, z, tall = false) {
  cylinder(m.pot, x, 0.15, z, 0.16, 0.30, TUBE);
  cylinder(m.trim, x, 0.28, z, 0.175, 0.045, TUBE);
  cylinder(m.soil, x, 0.306, z, 0.14, 0.008, TUBE);
  cylinder(m.leaf, x, 0.40, z, 0.016, 0.20, { ...TUBE, caps: false });
  for (let i = 0; i < 5; i++) {
    const angle = i * 72;
    const leaf = box(i % 2 ? m.leaf : m.secondary, x + 0.045, 0.44 + (tall ? 0.10 : 0), z, 0.12, tall ? 0.22 : 0.15, 0.045);
    transform(leaf, { rotZ: -30, about: [x, 0.40, z] });
    transform(leaf, { rotY: angle, about: [x, 0.40, z] });
  }
}

function bench(m, x, wallZ, w) {
  const z = wallZ + 0.24;
  for (const sx of [-1, 1]) {
    box(m.ink, x + sx * (w / 2 - 0.14), 0.22, z, 0.06, 0.44, 0.34);
    box(m.ink, x + sx * (w / 2 - 0.14), 0.58, wallZ + 0.09, 0.045, 0.42, 0.045);
  }
  for (let i = 0; i < 3; i++) box(m.wood, x, 0.445, z - 0.13 + i * 0.13, w, 0.045, 0.11, { uv: 1.2 });
  for (const y of [0.60, 0.76]) box(m.wood, x, y, wallZ + 0.095, w, 0.12, 0.04, { uv: 1.2 });
}

function ac(m, x, wallZ) {
  // Low-profile wall unit stays inside the original roof overhang.
  oriented('-z', [x, 1.20, wallZ], () => {
    for (const xx of [-0.27, 0.27]) box(m.metal, xx, -0.28, 0.075, 0.04, 0.08, 0.15);
    roundedBox(m.ivory, 0, 0, 0.095, 0.76, 0.48, 0.14, 0.025, SOFT);
    cylinder(m.ink, -0.13, 0, 0.171, 0.165, 0.012, { ...TUBE, axis: 'z', seg: 12 });
    for (let i = 0; i < 5; i++) box(m.metal, -0.13, -0.12 + i * 0.06, 0.182, 0.27, 0.014, 0.008);
    for (let i = 0; i < 5; i++) box(m.metal, 0.24, -0.14 + i * 0.065, 0.173, 0.16, 0.018, 0.008);
    box(m.ivory, 0.44, 0.02, 0.055, 0.13, 0.045, 0.045);
    box(m.ivory, 0.49, -0.47, 0.055, 0.035, 0.97, 0.035);
    for (const y of [-0.40, -0.80]) box(m.trim, 0.49, y, 0.025, 0.065, 0.025, 0.05);
  });
}

export default async function makeHall(row, type) {
  const expanded = /-b-v1$/.test(row.short || row.id || ''), judo = type === 'judo';
  if (Math.abs(row.entrance.nx) > 1e-7 || Math.abs(row.entrance.nz - 1) > 1e-7) throw Error('Unexpected hall entrance direction');
  const colors = judo
    ? (expanded ? { wall: P.mint, accent: P.clay, secondary: P.teal, pot: P.peach } : { wall: P.butter, accent: P.teal, secondary: P.sage, pot: P.clay })
    : (expanded ? { wall: P.peach, accent: P.navy, secondary: P.sky, pot: P.clay } : { wall: P.cream, accent: P.teal, secondary: P.mint, pot: P.clay });
  const materials = [], m = {};
  const color = (key, c) => { m[key] = materials.push({ name: key, color: linear(c) }) - 1; };
  for (const [key, c] of Object.entries(colors)) color(key, c);
  for (const [key, c] of Object.entries({ trim: P.cream, ivory: P.ivory, curtain: P.sand, ink: P.charcoal, brass: P.brass, stone: P.sand, metal: P.warmGrey, leaf: P.sage, soil: P.charcoal })) color(key, c);
  m.glass = materials.push({ name: 'Original clean opaque aqua glass', color: [0.347, 0.624, 0.558, 1] }) - 1;
  m.roof = materials.push({ name: 'Original matte slate roof', color: [0.122, 0.178, 0.202, 1] }) - 1;
  m.canopy = materials.push({ name: 'Original green entrance canopy', color: [0.283, 0.366, 0.181, 1] }) - 1;
  m.labels = materials.push({ name: 'Shared Korean signs and notices', texture: 0 }) - 1;
  m.wood = materials.push({ name: 'Shared oak bench slats', texture: 1 }) - 1;

  const W = row.w, D = row.d, H = row.h, ex = row.entrance.x, ez = row.entrance.z;
  const cx = expanded ? -0.06 : 0, cz = expanded ? -0.7525 : -0.6125;
  const bw = W - (expanded ? 0.27 : 0.40), bd = D - (expanded ? 1.895 : 1.625);
  const front = cz + bd / 2, back = cz - bd / 2, wallTop = expanded ? 3.98 : 3.53;
  const vw = bw * (expanded ? 0.60 : 0.45), vd = expanded ? 1.50 : 0.95, vf = ez - 0.20, vc = vf - vd / 2;
  const rb = (mat, x, y, z, w, h, d) => roundedBox(mat, x, y, z, w, h, d, 0.018, SOFT);

  // Measured original hall, projecting vestibule and their individual plinths.
  box(m.stone, cx, 0.10, cz, bw + 0.15, 0.16, bd + 0.15);
  box(m.wall, cx, (wallTop + 0.18) / 2, cz, bw, wallTop - 0.18, bd);
  box(m.stone, ex, 0.10, vc, vw + 0.15, 0.16, vd + 0.15);
  box(m.trim, ex, 1.23, vc, vw, 2.10, vd);
  // Thin corner reveals and a low durable painted dado retain the large flat walls.
  for (const sx of [-1, 1]) {
    box(m.trim, cx + sx * (bw / 2 - 0.035), (wallTop + 0.18) / 2, front + 0.011, 0.07, wallTop - 0.18, 0.022);
    box(m.secondary, cx + sx * (bw / 2 - 0.018), 0.29, cz, 0.042, 0.20, bd);
  }
  box(m.secondary, cx, 0.29, front + 0.012, bw, 0.20, 0.024);
  box(m.secondary, cx, 0.29, back - 0.012, bw, 0.20, 0.024);

  if (expanded) {
    // The B roof stays a gable with its original full width, shallow pitch and dark gable ends.
    const rw = bw + 0.10, rd = bd + 0.30;
    prism(m.roof, m.roof, cx, 3.93, cz, rw, rd, 0.90, { ridge: 'x', slab: 0.10, res: 8 });
    box(m.roof, cx, H - 0.0433, cz, rw, 0.0866, 0.10);
    for (const sz of [-1, 1]) box(m.roof, cx, 3.93, cz + sz * (rd / 2 + 0.0225), rw, 0.12, 0.045);
    // Restore the original three roof-panel divisions, lifted off the clean flat roof sheets.
    const run = rd / 2, slope = Math.atan2(0.90, run), slopeLength = Math.hypot(run, 0.90);
    for (const sx of [-1, 1]) for (const side of [-1, 1]) {
      const seam = box(m.ink, 0, 0, 0, 0.014, 0.010, slopeLength);
      transform(seam, { rotX: side * slope * 180 / Math.PI, move: [cx + sx * rw / 6, 4.38 + Math.cos(slope) * 0.057, cz + side * (run / 2 + Math.sin(slope) * 0.057)] });
    }
    // Original rear-slope equipment/hatch, at its measured original height and position.
    const hx = cx - bw * 0.32, hz = cz - bd * 0.22;
    box(m.trim, hx, 4.25, hz, 0.90, 0.50, 0.585);
    for (let i = 0; i < 4; i++) box(m.roof, hx, 4.10 + i * 0.08, hz + 0.296, 0.72, 0.025, 0.012);
  } else {
    const rw = bw + 0.30, rd = bd + 0.30;
    box(m.roof, cx, 3.595, cz, rw, 0.13, rd);
    for (const sx of [-1, 1]) box(m.wall, cx + sx * (rw / 2), 3.67, cz, 0.10, 0.28, rd);
    for (const sz of [-1, 1]) box(m.wall, cx, 3.67, cz + sz * (rd / 2), rw, 0.28, 0.10);
    for (const x of [cx - bw * 0.28, cx + bw * 0.27]) {
      cylinder(m.metal, x, 3.715, cz - 1.40, 0.105, 0.11, TUBE);
      cylinder(m.trim, x, 3.785, cz - 1.40, 0.16, 0.03, TUBE);
    }
  }

  // Vestibule roof and parapet: the original narrow roof does not grow into a terrace.
  const vrw = vw + 0.40, vrd = vd + 0.40;
  box(m.roof, ex, 2.345, vc, vrw, 0.13, vrd);
  for (const sx of [-1, 1]) box(m.trim, ex + sx * vrw / 2, 2.42, vc, 0.10, 0.28, vrd);
  for (const sz of [-1, 1]) box(m.trim, ex, 2.42, vc + sz * vrd / 2, vrw, 0.28, 0.10);

  const canopyW = vw + 0.25, canopyZ = ez + 0.10;
  box(m.canopy, ex, 2.13, canopyZ - 0.005, canopyW, 0.16, 0.69);
  // Restrained canvas stripes keep the measured original green canopy dominant.
  const stripeCount = expanded ? 12 : 9;
  for (let i = 0; i < stripeCount; i++) {
    const x = ex - canopyW / 2 + (i + 0.5) * canopyW / stripeCount;
    box(m.trim, x, 2.213, canopyZ - 0.005, 0.065, 0.006, 0.69);
    box(m.trim, x, 2.13, D / 2 - 0.005, 0.065, 0.16, 0.010);
  }
  for (const sx of [-1, 1]) box(m.accent, ex + sx * (vw / 2 - 0.07), 1.99, vf + 0.08, 0.055, 0.15, 0.15);

  // Keep the original roof signboard and round emblem in the entrance-roof position.
  rb(m.accent, ex, 2.695, ez - 0.12, 1.80, 0.75, 0.09);
  atlas(m.labels, ex + 0.23, 2.72, ez - 0.071, 1.23, 0.31, '+z', 0, judo ? 64 : 0, 256, 64);
  cylinder(m.ivory, ex - 0.64, 2.69, ez - 0.0425, 0.20, 0.065, { ...TUBE, axis: 'z', seg: 12 });
  // Small belt emblem, legible even when its Korean lettering is distant.
  box(m.ink, ex - 0.64, 2.69, ez - 0.006, 0.25, 0.035, 0.008);
  for (const sx of [-1, 1]) transform(box(m.ink, ex - 0.64 + sx * 0.04, 2.63, ez - 0.001, 0.03, 0.12, 0.006), { rotZ: sx * 20, about: [ex - 0.64, 2.69, ez - 0.001] });

  door(m, '+z', ex, ez, true);
  window(m, '+z', ex - vw * 0.30, 1.165, vf, vw * 0.23 + 0.13, 1.23, true, judo);
  window(m, '+z', ex + vw * 0.30, 1.165, vf, vw * 0.23 + 0.13, 1.23, true, judo);
  for (const z of [cz - bd * 0.30, cz, cz + bd * 0.30]) window(m, '+x', cx + bw / 2, 2.39, z, bd * 0.17 + 0.13, 0.78);

  // Warm entrance light and a blue Korean street-number plaque attach to the facade.
  box(m.accent, ex, 1.93, vf + 0.018, 0.30, 0.17, 0.036);
  rb(m.ivory, ex, 1.93, vf + 0.059, 0.22, 0.115, 0.05);
  rb(m.accent, ex - 0.58, 1.92, vf + 0.008, 0.34, 0.18, 0.016);
  atlas(m.labels, ex - 0.58, 1.92, vf + 0.020, 0.31, 0.155, '+z', (judo ? 2 : 0) * 64 + (expanded ? 64 : 0), 192, 64, 32);

  const freeLeft = ex + vw / 2 + 0.20, freeRight = cx + bw / 2 - 0.20;
  const benchW = Math.min(1.30, freeRight - freeLeft - 0.20), benchX = (freeLeft + freeRight) / 2;
  bench(m, benchX, front, benchW);
  rb(m.accent, benchX, 1.53, front + 0.027, 0.86, 0.58, 0.054);
  atlas(m.labels, benchX, 1.53, front + 0.058, 0.79, 0.395, '+z', judo ? 128 : 0, 128, 128, 64);
  planter(m, ex - vw / 2 + 0.20, ez + 0.03, expanded);
  planter(m, ex + vw / 2 + 0.31, ez + 0.01, !expanded);

  // Service side: a complete rear door, high window, air conditioner, rainwater pipes and bins.
  const rearDoorX = cx + bw * 0.18;
  door(m, '-z', rearDoorX, back - 0.045, false);
  box(m.accent, rearDoorX, 2.10, back - 0.085, 1.08, 0.075, 0.17);
  atlas(m.labels, rearDoorX, 2.31, back - 0.005, 0.54, 0.135, '-z', 128, 224, 128, 32);
  window(m, '-z', cx - 0.70, 2.49, back, 1.12, 0.70);
  ac(m, cx - bw * 0.31, back);
  oriented('-z', [rearDoorX - 0.64, 1.86, back], () => {
    box(m.accent, 0, 0, 0.018, 0.14, 0.22, 0.036);
    box(m.ivory, 0, 0.015, 0.056, 0.10, 0.13, 0.04);
    box(m.ink, 0, 0.105, 0.057, 0.16, 0.035, 0.10);
  });
  oriented('-z', [cx - 0.19, 0.64, back], () => {
    rb(m.ivory, 0, 0, 0.055, 0.22, 0.31, 0.11);
    box(m.ink, 0, 0.06, 0.114, 0.13, 0.065, 0.008);
    box(m.metal, 0, -0.30, 0.025, 0.028, 0.29, 0.05);
    box(m.trim, 0, -0.29, 0.032, 0.075, 0.025, 0.064);
  });
  // Gym ventilation on the formerly blank side wall. Every housing touches the wall;
  // the slats sit in front of a dark recess, with no coplanar layers.
  const ventDepth = expanded ? 0.72 : 1; // B's left overhang is only 75 mm deep.
  for (const z of [cz - bd * 0.23, cz + bd * 0.23]) {
    oriented('-x', [cx - bw / 2, 2.45, z], () => {
      box(m.trim, 0, 0, 0.035 * ventDepth, 0.70, 0.40, 0.07 * ventDepth);
      box(m.ink, 0, 0, 0.073 * ventDepth, 0.61, 0.31, 0.008 * ventDepth);
      for (let i = 0; i < 4; i++) box(m.secondary, 0, -0.114 + i * 0.076, 0.087 * ventDepth, 0.62, 0.035, 0.02 * ventDepth);
    });
  }
  for (const sx of [-1, 1]) {
    const x = cx + sx * (bw / 2 - 0.10), pipeTop = expanded ? 3.91 : 3.60;
    box(m.metal, x, (pipeTop + 0.10) / 2, back - 0.035, 0.055, pipeTop - 0.10, 0.055);
    for (const y of [0.42, 1.72, 3.05]) box(m.trim, x, y, back - 0.037, 0.095, 0.035, 0.07);
  }
  // Rainwater collector beneath the visible right roof edge, and its attached downpipe.
  const pipeTop = expanded ? 3.88 : 3.53, pipeX = cx + bw / 2 + 0.0275, pipeZ = front - 0.17;
  box(m.metal, pipeX, (pipeTop + 0.12) / 2, pipeZ, 0.055, pipeTop - 0.12, 0.055);
  box(m.trim, pipeX + 0.025, pipeTop - 0.06, pipeZ, 0.105, 0.12, 0.12);
  for (const y of [0.46, 1.56, 2.75]) box(m.trim, pipeX + 0.002, y, pipeZ, 0.062, 0.035, 0.095);
  const binX = cx + bw / 2 - 0.53;
  for (let i = 0; i < 2; i++) {
    const x = binX - i * 0.40;
    box(i ? m.secondary : m.accent, x, 0.28, ez + 0.05, 0.30, 0.56, 0.23);
    box(m.ink, x, 0.575, ez + 0.05, 0.32, 0.045, 0.25);
    box(m.ivory, x, 0.35, ez + 0.17, 0.17, 0.09, 0.008);
  }
  if (expanded) {
    // B adds a compact bicycle rack beside the larger vestibule.
    const rackX = cx + bw / 2 - 0.20;
    for (const z of [front + 0.85, front + 1.10]) {
      for (const xx of [-0.12, 0.12]) box(m.metal, rackX + xx, 0.28, z, 0.035, 0.56, 0.035);
      box(m.metal, rackX, 0.55, z, 0.275, 0.035, 0.035);
    }
  }

  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
