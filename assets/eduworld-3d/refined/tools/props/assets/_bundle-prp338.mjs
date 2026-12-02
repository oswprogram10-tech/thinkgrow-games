import { allParts } from '../../kit.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const shade = (c, f) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
const v3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => scale(a, 1 / (Math.hypot(...a) || 1));

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

function mesh(material, P, N, U, I) {
  const part = { material, positions: P, normals: N, uvs: U, indices: I };
  part.box = bounds(P); allParts().push(part); return part;
}

// Smooth lathed ellipsoids keep the animal forms rounded instead of relying on box parts.
function ellipsoid(material, center, radii, seg = 14, rings = 9) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings, sp = Math.sin(phi), cp = Math.cos(phi);
    for (let i = 0; i <= seg; i++) {
      const theta = 2 * Math.PI * i / seg, ct = Math.cos(theta), st = Math.sin(theta);
      const n = [sp * ct, cp, sp * st];
      P.push(center[0] + radii[0] * n[0], center[1] + radii[1] * n[1], center[2] + radii[2] * n[2]);
      N.push(...norm([n[0] / radii[0], n[1] / radii[1], n[2] / radii[2]])); U.push(i / seg, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(material, P, N, U, I);
}

function catmull(a, b, c, d, t) {
  return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
}

// Organic curved, tapered appendages: points are [x,y,z,radius].
function tube(material, controls, sides = 8, steps = 4) {
  const path = [];
  for (let s = 0; s < controls.length - 1; s++) {
    const a = controls[Math.max(0, s - 1)], b = controls[s], c = controls[s + 1], d = controls[Math.min(controls.length - 1, s + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps, q = [0, 1, 2, 3].map((i) => catmull(a[i], b[i], c[i], d[i], t));
      q[3] = Math.max(0.0007, q[3]); path.push(q);
    }
  }
  path.push(controls.at(-1));
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const p = path[j], before = path[Math.max(0, j - 1)], after = path[Math.min(path.length - 1, j + 1)];
    const tangent = norm(sub(after, before));
    const ref = Math.abs(tangent[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
    const u = norm(cross(tangent, ref)), v = norm(cross(tangent, u));
    for (let i = 0; i <= sides; i++) {
      const theta = 2 * Math.PI * i / sides, radial = v3(scale(u, Math.cos(theta)), scale(v, Math.sin(theta)));
      P.push(p[0] + radial[0] * p[3], p[1] + radial[1] * p[3], p[2] + radial[2] * p[3]);
      N.push(...radial); U.push(i / sides, j / (path.length - 1));
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + sides + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  // Small closed ends make each tapered limb feel complete and keep the tips rounded.
  const first = P.length / 3; P.push(...path[0].slice(0, 3)); N.push(...norm(sub(path[0], path[1]))); U.push(0.5, 0);
  const last = P.length / 3; P.push(...path.at(-1).slice(0, 3)); N.push(...norm(sub(path.at(-1), path.at(-2)))); U.push(0.5, 1);
  const stride = sides + 1;
  for (let i = 0; i < sides; i++) {
    I.push(first, i + 1, i); const q = (path.length - 1) * stride + i;
    I.push(last, q, q + 1);
  }
  return mesh(material, P, N, U, I);
}

function fit(row) {
  const ps = allParts(), full = bounds(ps.flatMap((p) => p.positions));
  const factors = [row.w / (full.max[0] - full.min[0]), row.h / (full.max[1] - full.min[1]), row.d / (full.max[2] - full.min[2])];
  const center = [0, 1, 2].map((k) => (full.max[k] + full.min[k]) / 2);
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++)
      p.positions[i + k] = (p.positions[i + k] - center[k]) * factors[k] + (k === 1 ? row.h / 2 : 0);
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = norm([p.normals[i] / factors[0], p.normals[i + 1] / factors[1], p.normals[i + 2] / factors[2]]);
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}

const mat = (name, color) => ({ name, color: rgb(color) });
const materialSet = (entries) => entries.map(([name, color]) => mat(name, color));

function radialArms(W, D, count, baseY, targetY, radius, color, phase = 0) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = phase + 2 * Math.PI * i / count, dx = Math.sin(a), dz = Math.cos(a);
    const tx = dz, tz = -dx, tip = radius * 0.18;
    const limit = Math.min(Math.abs(dx) < 1e-6 ? Infinity : (W / 2 - tip) / Math.abs(dx), Math.abs(dz) < 1e-6 ? Infinity : (D / 2 - tip) / Math.abs(dz));
    const endR = Number.isFinite(limit) ? limit : Math.max(W, D) / 2 - tip;
    const twist = (i % 2 ? -1 : 1) * Math.min(W, D) * 0.025;
    const sway = (r) => twist * Math.sin((r / endR) * Math.PI) * (0.75 + 0.25 * Math.cos(a));
    const r0 = Math.min(W, D) * 0.047, r1 = Math.min(W, D) * 0.037, r2 = Math.min(W, D) * 0.027, r3 = Math.min(W, D) * 0.016;
    const p = [
      [dx * r0, baseY, dz * r0, r0 * 0.84],
      [dx * (endR * 0.28) + tx * sway(endR * 0.28), baseY * 0.76, dz * (endR * 0.28) + tz * sway(endR * 0.28), r1],
      [dx * (endR * 0.56) + tx * sway(endR * 0.56), Math.max(targetY + r2, baseY * 0.39), dz * (endR * 0.56) + tz * sway(endR * 0.56), r2],
      [dx * (endR * 0.82) + tx * sway(endR * 0.82), targetY + r3, dz * (endR * 0.82) + tz * sway(endR * 0.82), r3],
      [dx * endR, targetY + tip, dz * endR, tip],
    ];
    tube(color, p, 9, 3); out.push({ points: p, dx, dz });
  }
  return out;
}

function octopus(row) {
  const { w: W, d: D, h: H } = row;
  const pink = [171, 112, 104], mantle = [149, 116, 112], sand = [206, 194, 166], dark = [16, 22, 27], pearl = [235, 214, 183];
  const materials = materialSet([['Salmon skin', pink], ['Mantle', mantle], ['Warm underside', sand], ['Eyes', dark], ['Eye shine', pearl], ['Sucker shade', shade(sand, 0.82)]]);
  // The tall, soft mantle and the broad pale underside retain the original's vertical proportions and hues.
  ellipsoid(1, [0, H * 0.666, 0], [W * 0.158, H * 0.333, D * 0.168], 18, 14);
  ellipsoid(2, [0, H * 0.106, 0], [W * 0.382, H * 0.067, D * 0.382], 20, 8);
  const arms = radialArms(W, D, 8, H * 0.405, H * 0.012, Math.min(W, D) * 0.047, 0, Math.PI / 8);
  // Paired dark eyes with warm glints sit on the forward (+z) face of the mantle.
  for (const s of [-1, 1]) {
    ellipsoid(3, [s * W * 0.11, H * 0.526, D * 0.096], [W * 0.043, H * 0.063, D * 0.035], 12, 8);
    ellipsoid(4, [s * W * 0.096, H * 0.548, D * 0.126], [W * 0.009, H * 0.014, D * 0.008], 8, 6);
  }
  // A few pale suckers show along the front-facing arms, seated directly on the salmon surface.
  for (const a of [0, 1, 7]) for (const r of [0.30, 0.48, 0.65, 0.80]) {
    const len = Math.min(W, D) * r, y = H * (0.33 - 0.27 * r);
    const x = a === 0 ? 0 : (a === 1 ? 1 : -1) * len * 0.55;
    const z = len * (a === 0 ? 1 : 0.84) + D * 0.022;
    ellipsoid(5, [x, y, z], [W * 0.014, H * 0.012, D * 0.006], 8, 5);
  }
  // Sensory speckles on the mantle are subtle and follow its original muted pink-brown palette.
  for (const [x, y] of [[-0.05, 0.75], [0.05, 0.75], [-0.08, 0.67], [0.08, 0.67], [0, 0.82]])
    ellipsoid(0, [x * W, y * H, D * 0.145], [W * 0.012, H * 0.014, D * 0.008], 8, 5);
  fit(row);
  return { materials, textures: [], bake: { strength: 0.12 } };
}

function lobster(row) {
  const { w: W, d: D, h: H } = row;
  const gold = [156, 121, 59], olive = [133, 141, 112], claw = [156, 119, 76], dark = [16, 22, 27], pearl = [235, 214, 183];
  const materials = materialSet([['Golden shell', gold], ['Olive feelers', olive], ['Claws and joints', claw], ['Eyes', dark], ['Eye shine', pearl], ['Shell seams', shade(gold, 0.78)]]);
  // Segmented abdomen tapers back into a three-lobed tail fan, with the broad carapace at the front.
  ellipsoid(0, [0, H * 0.43, -D * 0.18], [W * 0.31, H * 0.34, D * 0.34], 16, 10);
  ellipsoid(0, [0, H * 0.53, D * 0.10], [W * 0.29, H * 0.36, D * 0.22], 16, 11);
  for (let i = 0; i < 4; i++) {
    const z = -D * (0.43 + i * 0.13), taper = 1 - i * 0.12;
    ellipsoid(i % 2 ? 5 : 0, [0, H * (0.30 + i * 0.018), z], [W * 0.25 * taper, H * 0.20, D * 0.085], 12, 7);
  }
  for (const s of [-1, 0, 1]) ellipsoid(2, [s * W * 0.10, H * 0.17, -D * 0.47], [W * (s ? 0.11 : 0.10), H * 0.13, D * 0.09], 12, 7);

  // Six sturdy walking legs bend outward and down from the shell; four smaller swimmerets tuck underneath.
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
    const z = D * (0.17 - j * 0.25), x0 = s * W * 0.21, x1 = s * W * (0.33 + j * 0.025), x2 = s * W * (0.39 + j * 0.02);
    tube(0, [[x0, H * 0.35, z, W * 0.047], [x1, H * 0.24, z + D * 0.05, W * 0.038], [x2, H * 0.10, z + D * 0.07, W * 0.030], [x2, H * 0.045, z + D * 0.075, W * 0.022]], 7, 3);
  }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const z = -D * (0.10 + i * 0.13), x = s * W * 0.11;
    tube(2, [[x * 0.48, H * 0.24, z, W * 0.025], [x, H * 0.14, z - D * 0.035, W * 0.021], [x * 1.16, H * 0.04, z - D * 0.045, W * 0.013]], 6, 2);
  }

  // Paired side claws retain their characteristic low, wide silhouette, with open rounded pincers.
  for (const s of [-1, 1]) {
    tube(2, [[s * W * 0.19, H * 0.30, D * 0.13, W * 0.055], [s * W * 0.31, H * 0.28, D * 0.18, W * 0.050], [s * W * 0.40, H * 0.29, D * 0.20, W * 0.042]], 9, 3);
    ellipsoid(2, [s * W * 0.39, H * 0.30, D * 0.235], [W * 0.075, H * 0.13, D * 0.080], 12, 8);
    tube(2, [[s * W * 0.39, H * 0.29, D * 0.26, W * 0.026], [s * W * 0.43, H * 0.255, D * 0.29, W * 0.018], [s * W * 0.48, H * 0.235, D * 0.30, W * 0.007]], 7, 3);
    tube(2, [[s * W * 0.39, H * 0.30, D * 0.26, W * 0.025], [s * W * 0.35, H * 0.34, D * 0.29, W * 0.016], [s * W * 0.30, H * 0.35, D * 0.30, W * 0.006]], 7, 3);
  }

  // The tall paired antennae are the original's most recognizable forward detail.
  for (const s of [-1, 1]) {
    tube(1, [[s * W * 0.06, H * 0.72, D * 0.22, W * 0.022], [s * W * 0.11, H * 0.83, D * 0.32, W * 0.016], [s * W * 0.17, H * 0.91, D * 0.43, W * 0.010], [s * W * 0.20, H * 0.985, D * 0.50, W * 0.003]], 7, 4);
    ellipsoid(3, [s * W * 0.09, H * 0.92, D * 0.225], [W * 0.062, H * 0.071, D * 0.017], 10, 7);
    ellipsoid(4, [s * W * 0.075, H * 0.94, D * 0.265], [W * 0.010, H * 0.017, D * 0.009], 8, 5);
  }
  // Raised transverse shell bands, paired gill marks and fine carapace flecks add close-up texture.
  for (let i = 0; i < 3; i++) {
    const z = D * (0.02 - i * 0.095);
    tube(5, [[-W * 0.21, H * 0.51, z, W * 0.014], [0, H * 0.63, z, W * 0.017], [W * 0.21, H * 0.51, z, W * 0.014]], 7, 3);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = D * (0.08 - i * 0.08);
    tube(5, [[s * W * 0.27, H * 0.42, z, W * 0.010], [s * W * 0.31, H * 0.38, z - D * 0.018, W * 0.008]], 6, 2);
  }
  for (const [x, z] of [[-0.12, 0.13], [0.12, 0.13], [-0.16, 0.03], [0.16, 0.03], [0, 0.20]])
    ellipsoid(2, [x * W, H * 0.65, z * D], [W * 0.018, H * 0.028, D * 0.018], 8, 5);
  fit(row);
  return { materials, textures: [], bake: { strength: 0.12 } };
}

function squid(row) {
  const { w: W, d: D, h: H } = row;
  const coral = [171, 112, 104], mantle = [149, 116, 112], sand = [206, 194, 166], dark = [16, 22, 27], pearl = [235, 214, 183];
  const materials = materialSet([['Coral body', coral], ['Mantle', mantle], ['Pale fins', sand], ['Eyes', dark], ['Eye shine', pearl], ['Sucker shade', shade(sand, 0.82)]]);
  // Long tapered mantle above the collar follows the original's tall, upright silhouette.
  ellipsoid(1, [0, (H + H * 0.385) / 2, 0], [W * 0.22, H * 0.3075, D * 0.237], 18, 15);
  ellipsoid(0, [0, H * 0.39, 0], [W * 0.16, H * 0.075, D * 0.16], 16, 9);
  // Two softly rounded side fins flare from the mantle base, preserving its pale original color.
  for (const s of [-1, 1]) ellipsoid(2, [s * W * 0.19, H * 0.34, 0], [W * 0.22, H * 0.042, D * 0.32], 14, 7);
  const arms = radialArms(W, D, 8, H * 0.35, H * 0.008, Math.min(W, D) * 0.044, 0, Math.PI / 8);
  // Eyes, ivory glints and a tiny beak-like mouth sit on the same forward face as the source.
  for (const s of [-1, 1]) {
    ellipsoid(3, [s * W * 0.16, H * 0.605, D * 0.157], [W * 0.055, H * 0.040, D * 0.034], 12, 8);
    ellipsoid(4, [s * W * 0.143, H * 0.626, D * 0.187], [W * 0.012, H * 0.018, D * 0.010], 8, 6);
  }
  ellipsoid(5, [0, H * 0.565, D * 0.189], [W * 0.025, H * 0.018, D * 0.009], 9, 6);
  // Suction pads are small, warm-toned and attached along the forward pair of tentacles.
  for (const a of [0, 1, 7]) for (const r of [0.28, 0.43, 0.58, 0.72, 0.84]) {
    const len = Math.min(W, D) * r, y = H * (0.31 - 0.29 * r);
    const x = a === 0 ? 0 : (a === 1 ? 1 : -1) * len * 0.54;
    const z = len * (a === 0 ? 1 : 0.84) + D * 0.019;
    ellipsoid(5, [x, y, z], [W * 0.012, H * 0.009, D * 0.005], 8, 5);
  }
  // Fine mantle freckles and a narrow lip seam finish the soft, rounded head without changing its outline.
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y = H * (0.70 - i * 0.065), x = s * W * (0.18 - i * 0.015);
    ellipsoid(0, [x, y, D * 0.16], [W * 0.014, H * 0.012, D * 0.009], 8, 5);
  }
  fit(row);
  return { materials, textures: [], bake: { strength: 0.12 } };
}

export default async function make(row) {
  if (row.short.includes('octopus')) return octopus(row);
  if (row.short.includes('lobster')) return lobster(row);
  if (row.short.includes('squid')) return squid(row);
  throw new Error(`Unsupported prp338 prop: ${row.short}`);
}

export { octopus as makeOctopus, lobster as makeLobster, squid as makeSquid };
