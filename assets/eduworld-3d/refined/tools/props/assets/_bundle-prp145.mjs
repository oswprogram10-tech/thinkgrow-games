// Airport and water tenders. The cab remains at -z, exactly as in every source GLB.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { surfaces, MAT as M, PATCH } from './_bundle-prp145-surfaces.mjs';

const small = { seg: 1, res: 8, uv: 0.3 };
const soft = (m, x, y, z, w, h, d, r = 0.008, seg = 1) => roundedBox(m, x, y, z, w, h, d, r, { ...small, seg: Math.max(w, h, d) < 0.5 ? 1 : seg });
function cyl(m, x, y, z, r, len, axis = 'y', seg = 12, bevel = 0) {
  const p = cylinder(m, x, y, z, r, len, { axis, seg, bevel, res: 8, uv: 0.3 });
  // Swapping y/z in the shared kit reverses handedness. Repair only this bundle's
  // z-axis cylinders so the original tank shell and nozzle face outward.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

function atlasUV(part, key) {
  const [x, y, w, h] = PATCH[key];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (x + 1 + part.uvs[i] * (w - 2)) / 512;
    part.uvs[i + 1] = (y + 1 + part.uvs[i + 1] * (h - 2)) / 512;
  }
  return part;
}
function print(key, x, y, z, w, h, facing = 'up') {
  return atlasUV(decal(M.print, x, y, z, w, h, facing), key);
}
function quad(material, points, normal, { key, uv = [0, 1, 1, 1, 1, 0, 0, 0] } = {}) {
  const p = {
    material, positions: points.flat(), normals: points.flatMap(() => normal), uvs: [...uv],
    indices: [0, 1, 2, 0, 2, 3], decal: true,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(v => v[k])) - 0.0001), max: [0, 1, 2].map(k => Math.max(...points.map(v => v[k])) + 0.0001) },
  };
  allParts().push(p);
  return key ? atlasUV(p, key) : p;
}
function line(m, a, b, width = 0.012, seg = 6) {
  const v = b.map((n, i) => n - a[i]), len = Math.hypot(...v), c = a.map((n, i) => (n + b[i]) / 2);
  const p = cyl(m, 0, 0, 0, width / 2, len, 'y', seg);
  return transform(p, { rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI, rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI, move: c });
}

function weldPaintedParts() {
  // The kit repeats the same bevel points on adjoining faces. The isotropic coating
  // needs no UV seam there, so share those points without changing the silhouette.
  for (const part of allParts()) {
    if (part.decal || part.material === M.print) continue;
    const known = new Map(), P = [], N = [], U = [], map = [];
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
      const key = [...p, ...n].map(v => v.toFixed(6)).join(',');
      if (!known.has(key)) { known.set(key, P.length / 3); P.push(...p); N.push(...n); U.push(...part.uvs.slice(i * 2, i * 2 + 2)); }
      map.push(known.get(key));
    }
    const I = [];
    for (let j = 0; j < part.indices.length; j += 3) {
      const ids = part.indices.slice(j, j + 3).map(i => map[i]);
      const [a, b, c] = ids.map(i => P.slice(i * 3, i * 3 + 3));
      const u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
      const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
      if (area > 1e-12) I.push(...ids);
    }
    part.positions = P; part.normals = N; part.uvs = U; part.indices = I;
  }
}

function wheels(wheelZ) {
  const r = 0.2827290945327288;
  for (const z of [-wheelZ, wheelZ]) {
    cyl(M.chassis, 0, r, z, 0.035, 1.2896, 'x', 8);
    for (const s of [-1, 1]) {
      const tyre = cyl(M.tyre, s * 0.62, r, z, r, 0.13, 'x', 20, 0.016);
      for (let i = 2; i < tyre.positions.length; i += 3) tyre.positions[i] = z + (tyre.positions[i] - z) * (0.29 / r);
      tyre.box.min[2] = z - 0.29; tyre.box.max[2] = z + 0.29;
      cyl(M.cream, s * 0.693, r, z, 0.174, 0.018, 'x', 20, 0.004);
      const n = 20, P = [s * 0.703, r, z], U = [0.5, 0.5], N = [s, 0, 0], I = [];
      for (let j = 0; j <= n; j++) {
        const a = j * Math.PI * 2 / n, u = Math.cos(a), v = Math.sin(a);
        P.push(s * 0.703, r + v * 0.168, z - s * u * 0.168); U.push((u + 1) / 2, (1 - v) / 2); N.push(s, 0, 0);
        if (j < n) I.push(0, j + 1, j + 2);
      }
      const face = { material: M.print, positions: P, normals: N, uvs: U, indices: I, decal: true, box: { min: [s * 0.703 - 0.001, r - 0.168, z - 0.168], max: [s * 0.703 + 0.001, r + 0.168, z + 0.168] } };
      allParts().push(face); atlasUV(face, 'wheel');
      cyl(M.metal, s * 0.713, r, z, 0.048, 0.014, 'x', 10);
      // Shallow tread marks on the shoulder stay inside the original tyre envelope.
      for (let j = 0; j < 16; j++) {
        const a = j * Math.PI / 8;
        const at = (rad, offset) => [s * 0.686, r + Math.cos(a + offset) * rad, z + Math.sin(a + offset) * rad * 0.29 / r];
        const pts = [at(0.224, -0.032), at(0.267, -0.032), at(0.267, 0.032), at(0.224, 0.032)];
        if (s < 0) pts.reverse();
        quad(M.chassis, pts, [s, 0, 0]);
      }
    }
  }
}

function cab(L, H, variant, wheelZ, water) {
  const center = -0.35 * L, depth = 0.30 * L, bottom = 0.7412290945327288;
  const roof = 1.4012290945327288 + variant * 0.025, f0 = center - depth * 0.48, b0 = center + depth * 0.48;
  const ft = f0 + 0.19, bt = b0 - 0.08;
  soft(M.body, 0, 0.6012290945327288, center, 1.24, 0.30, depth, 0.033, 2);
  // A rounded slab sheared at its front and rear keeps the original raked cab shape.
  const p = roundedBox(M.body, 0, (bottom + roof) / 2, center, 1.1284, roof - bottom, depth * 0.96, 0.024, { seg: 2, res: 0.4, uv: 0.6 });
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - bottom) / (roof - bottom);
    const a = f0 + 0.19 * t, b = b0 - 0.08 * t;
    p.positions[i + 2] = a + ((p.positions[i + 2] - f0) / (b0 - f0)) * (b - a);
  }
  p.box.min[2] = f0; p.box.max[2] = b0;
  const gy0 = bottom + 0.07, gy1 = roof - 0.06, gf0 = f0 + 0.055, gf1 = ft + 0.025, gb0 = b0 - 0.055, gb1 = bt - 0.025;
  for (const s of [-1, 1]) {
    const x = s * 0.5702;
    const pane = (fa, fb, ba, bb) => {
      const pts = s > 0
        ? [[x, gy0, ba], [x, gy0, fa], [x, gy1, fb], [x, gy1, bb]]
        : [[x, gy0, fa], [x, gy0, ba], [x, gy1, bb], [x, gy1, fb]];
      quad(M.print, pts, [s, 0, 0], { key: 'glass' });
    };
    if (variant === 1) {
      const split = center - 0.03;
      pane(gf0, gf1, split - 0.025, split - 0.025);
      pane(split + 0.025, split + 0.025, gb0, gb1);
    } else pane(gf0, gf1, gb0, gb1);
    const mirrorZ = f0 + 0.17;
    soft(M.dark, s * 0.6192, 0.8212290945327288, mirrorZ, 0.11, 0.024, 0.024, 0.005);
    soft(M.body, s * 0.6842, 0.8412290945327288, mirrorZ, 0.11, 0.08, 0.10, 0.014, 2);
    print('glass', s * 0.7392, 0.8412, mirrorZ, 0.067, 0.052, s > 0 ? '+x' : '-x');
    // Original ivory handles and steps remain ivory, including both doors of variant 002.
    for (const z of variant === 1 ? [center - depth * 0.202, center + depth * 0.278] : [center + depth * 0.0768]) {
      box(M.seam, s * 0.621, 0.672, z, 0.004, 0.033, 0.145);
      soft(M.handle, s * 0.633, 0.675, z, 0.025, 0.022, 0.115, 0.007);
      print('cab', s * 0.6225, 0.565, z, 0.23, 0.057, s > 0 ? '+x' : '-x');
    }
    // Door gaps, hinges and a textured entry step.
    for (const z of [center + depth * 0.43, ...(variant === 1 ? [center - depth * 0.02] : [])]) {
      decal(M.seam, s * 0.622, 0.62, z, 0.006, 0.24, s > 0 ? '+x' : '-x');
    }
    soft(M.metal, s * 0.58, 0.425, center + depth * 0.30, 0.13, 0.045, depth * 0.28, 0.009);
    print('step', s * 0.58, 0.448, center + depth * 0.30, 0.115, depth * 0.25);
    soft(M.cream, s * 0.5704, 0.7812290945327288, center, 0.035, 0.025, 0.16, 0.006);
  }
  const frontBottom = [0, gy0, f0 + 0.0122], frontTop = [0, gy1, ft - 0.0252];
  quad(M.print, [[0.4852, ...frontBottom.slice(1)], [-0.4852, ...frontBottom.slice(1)], [-0.4852, ...frontTop.slice(1)], [0.4852, ...frontTop.slice(1)]], [0, 0.277, -0.961], { key: 'glass' });
  quad(M.print, [[-0.4852, gy0, b0 - 0.0005], [0.4852, gy0, b0 - 0.0005], [0.4852, gy1, bt + 0.0158], [-0.4852, gy1, bt + 0.0158]], [0, 0.12, 0.993], { key: 'glass' });
  // Two windscreen wipers follow the rake of the opaque original-blue windscreen.
  for (const x of [-0.255, 0.255]) {
    line(M.dark, [x, gy0 + 0.025, frontBottom[2] - 0.009], [x - 0.09, gy0 + 0.15, frontBottom[2] + 0.027], 0.009);
    line(M.dark, [x - 0.18, gy0 + 0.15, frontBottom[2] + 0.025], [x + 0.05, gy0 + 0.15, frontBottom[2] + 0.025], 0.013);
  }
  print('grille', 0, 0.641, -L / 2 - 0.0015, 0.36, 0.116, '-z');
  print('plate', 0, 0.476, -L / 2 - 0.012, 0.27, 0.065, '-z');
  for (let j = 0; j <= variant; j++) soft(M.cream, 0, 0.7512290945327288, center + depth / 2 + 0.035 + j * 0.035, 0.9672, 0.045, 0.025, 0.005);
  // The source lightbar floats above the roof; two short stays now support the same bar.
  const barY = H - 0.11;
  for (const x of [-0.25, 0.25]) soft(M.metal, x, (roof + barY - 0.055) / 2, -wheelZ, 0.045, barY - 0.055 - roof, 0.07, 0.008);
  soft(M.dark, 0, barY, -wheelZ, 0.806, 0.055, 0.16, 0.013, 2);
  soft(M.red, 0.21765, H - 0.045, -wheelZ, 0.2579, 0.09, 0.14, 0.017, 2);
  soft(M.blue, -0.21765, H - 0.045, -wheelZ, 0.2579, 0.09, 0.14, 0.017, 2);
  soft(M.beacon, 0, H - 0.061, -wheelZ, 0.129, 0.06, 0.13, 0.012, 2);
  for (const x of [-0.27, -0.17, 0.17, 0.27]) decal(M.beacon, x, H - 0.035, -wheelZ - 0.071, 0.012, 0.042, '-z');
  return { center, roof };
}

function bodywork(L, variant, water) {
  const z0 = -0.14 * L, z1 = 0.48 * L, depth = z1 - z0, zc = (z0 + z1) / 2;
  const base = 0.4712290945327288, height = water ? 1 : 0.75, top = base + height;
  roundedBox(M.body, 0, base + height / 2, zc, 1.24, height, depth, 0.026, { seg: 2, res: 0.5, uv: 0.6 });
  soft(M.cream, 0, base + 0.035, zc, 1.28, 0.07, depth + 0.04, 0.012, 2);
  soft(M.cream, 0, top - 0.025, zc, 1.265, 0.05, depth + 0.025, 0.011, 2);
  print('deck', 0, top + 0.0015, zc, 1.16, depth - 0.09);
  const rails = Array.from({ length: variant + 2 }, (_, i) => z0 + depth * (i + 0.5) / (variant + 2));
  const edges = [z0 + 0.035, ...rails, z1 - 0.035];
  for (const s of [-1, 1]) {
    for (const z of rails) soft(M.cream, s * 0.628, base + height * 0.45, z, 0.022, height * 0.77, 0.025, 0.004);
    for (let j = 0; j < edges.length - 1; j++) {
      const a = edges[j] + 0.027, b = edges[j + 1] - 0.027, d = b - a, z = (a + b) / 2, side = s > 0 ? '+x' : '-x';
      const x = s * 0.622, low = base + 0.11, high = top - 0.095;
      // Panel borders and roll-up seams are the same body hue, never silver shutters.
      for (const y of [low, high]) decal(M.seam, x, y, z, d, 0.005, side);
      for (const edge of [a, b]) decal(M.seam, x, (low + high) / 2, edge, 0.005, high - low, side);
      for (let k = 1; k < 5; k++) decal(M.seam, x, low + (high - low) * k / 5, z, d - 0.025, 0.0025, side);
      box(M.seam, s * 0.624, low + 0.07, z, 0.004, 0.035, Math.min(d * 0.5, 0.17));
      soft(M.handle, s * 0.638, low + 0.07, z, 0.025, 0.018, Math.min(d * 0.43, 0.145), 0.006);
      const key = j === 0 ? (water ? 'supply' : 'rescue') : j === edges.length - 2 ? 'check' : 'hose';
      print(key, s * 0.624, high - 0.075, z, Math.min(0.25, d * 0.8), 0.072, side);
      if (j === 1) print(water ? 'water' : 'airport', s * 0.6245, (low + high) / 2, z, Math.min(d * 0.84, 0.61), Math.min(d * 0.21, 0.153), side);
    }
    // Small pump panel and real projecting hose connections in the first service bay.
    const pumpZ = (edges[0] + edges[1]) / 2, pumpY = base + height * 0.46;
    print('pump', s * 0.625, pumpY, pumpZ, Math.min(0.39, edges[1] - edges[0] - 0.10), 0.19, s > 0 ? '+x' : '-x');
    for (const z of [pumpZ - 0.068, pumpZ + 0.068]) {
      cyl(M.metal, s * 0.648, base + 0.12, z, 0.037, 0.042, 'x', 10, 0.004);
      cyl(M.cream, s * 0.675, base + 0.12, z, 0.029, 0.015, 'x', 10);
    }
    if (!water) soft(M.metal, s * 0.6324, 0.5927290945327288, 0.12 * L, 0.09, 0.10, depth * 0.80, 0.012);
  }
  // The original two rear doors, centre seam and grab rails remain at +z.
  soft(M.metal, 0, base + height / 2, z1 + 0.012, 0.018, height * 0.90, 0.016, 0.003);
  for (const x of [-0.2728, 0.2728]) {
    cyl(M.metal, x, base + height / 2 + 0.01, z1 + 0.026, 0.012, height - 0.26, 'y', 8);
    for (const y of [base + 0.15, top - 0.14]) soft(M.metal, x, y, z1 + 0.013, 0.045, 0.025, 0.035, 0.005);
    print('latch', x, base + 0.30, z1 + 0.040, 0.16, 0.032, '+z');
  }
  for (const s of [-1, 1]) {
    for (const y of [base + 0.20, top - 0.18]) print('hinge', s * 0.49, y, z1 + 0.021, 0.16, 0.028, '+z');
    print('reflector', s * 0.43, base + 0.065, z1 + 0.023, 0.18, 0.025, '+z');
  }
  print('fire', 0, top - 0.105, z1 + 0.021, 0.32, 0.093, '+z');
  print('plate', 0, base + 0.055, z1 + 0.023, 0.27, 0.063, '+z');
  print('caution', 0, base + 0.21, z1 + 0.023, 0.22, 0.11, '+z');
  for (const z of [-L / 2 - 0.025, L / 2 + 0.025]) soft(M.metal, 0, 0.4372290945327288, z, 1.116, 0.08, 0.07, 0.014, 2);
  for (const s of [-1, 1]) {
    soft(M.head, s * 0.3968, 0.5872290945327288, -L / 2 - 0.055, 0.17, 0.09, 0.025, 0.012, 2);
    soft(M.tail, s * 0.3968, 0.5872290945327288, L / 2 + 0.055, 0.17, 0.09, 0.025, 0.012, 2);
  }
  return { top, z0, z1, depth, zc };
}

function equipment({ top, z0, z1, depth, zc }, water, variant) {
  if (water) {
    // The ivory cylindrical water tank retains its original radius, axis and location.
    cyl(M.cream, 0, 1.2212290945327288, zc, 0.45, depth * 0.80, 'z', 24, 0.012);
    for (let j = 0; j < variant + 2; j++) {
      const z = 0.8 - j * 0.43;
      // Variant 003's source places its fourth cap just ahead of the tank. Keep that
      // location and connect it to the ivory deck with a short filler-neck housing.
      if (z + 0.1 < zc - depth * 0.4) cyl(M.cream, 0, (top + 1.64) / 2, z, 0.078, 1.64 - top, 'y', 12, 0.005);
      cyl(M.metal, 0, 1.6712290945327288, z, 0.10, 0.10, 'y', 16, 0.006);
      cyl(M.handle, 0, 1.725, z, 0.081, 0.012, 'y', 12);
      soft(M.metal, 0, 1.743, z, 0.09, 0.021, 0.018, 0.006);
      print('fill', 0.28, top + 0.003, z, 0.20, 0.075);
    }
    // Original tank stays ivory; modest ivory retaining bands and foot treads add function.
    const tankDepth = depth * 0.80;
    for (const z of [zc - tankDepth * 0.32, zc + tankDepth * 0.32]) {
      for (let j = 0; j < 10; j++) {
        const a = -Math.PI * 0.3 + j * Math.PI * 0.6 / 10, b = a + Math.PI * 0.6 / 10;
        quad(M.handle, [
          [Math.sin(a) * 0.453, 1.2212290945327288 + Math.cos(a) * 0.453, z - 0.012],
          [Math.sin(a) * 0.453, 1.2212290945327288 + Math.cos(a) * 0.453, z + 0.012],
          [Math.sin(b) * 0.453, 1.2212290945327288 + Math.cos(b) * 0.453, z + 0.012],
          [Math.sin(b) * 0.453, 1.2212290945327288 + Math.cos(b) * 0.453, z - 0.012],
        ], [Math.sin((a + b) / 2), Math.cos((a + b) / 2), 0]);
      }
    }
    for (const s of [-1, 1]) print('deck', s * 0.535, top + 0.002, zc, 0.13, depth * 0.77);
    const gauge = decal(M.print, 0.625, top - 0.21, z1 - 0.16, 0.026, 0.26, '+x');
    for (let j = 0; j < gauge.uvs.length; j += 2) [gauge.uvs[j], gauge.uvs[j + 1]] = [gauge.uvs[j + 1], 1 - gauge.uvs[j]];
    atlasUV(gauge, 'gauge');
  } else {
    // Source monitor: vertical riser at z=.15, barrel angled towards the cab (-z).
    const pivot = [0, 1.6212290945327288, 0.15], nozzle = [0, 1.7212290945327288, z0];
    cyl(M.metal, 0, top + 0.018, 0.15, 0.105, 0.036, 'y', 16, 0.006);
    cyl(M.metal, 0, (top + pivot[1]) / 2, 0.15, 0.06, pivot[1] - top, 'y', 12, 0.006);
    line(M.metal, pivot, nozzle, 0.11, 12);
    const end = cyl(M.dark, ...nozzle, 0.037, 0.016, 'z', 12);
    transform(end, { rotX: 8, about: nozzle });
    cyl(M.handle, 0.08, 1.557, 0.15, 0.057, 0.022, 'x', 12);
    soft(M.metal, 0.08, 1.557, 0.15, 0.025, 0.12, 0.018, 0.005);
    // A neatly stowed discharge hose and folded hose pack on the existing ivory deck.
    for (let j = 0; j < 3; j++) {
      const ring = cyl(M.cream, 0.32, top + 0.025 + j * 0.017, z1 - 0.38, 0.14 - j * 0.012, 0.018, 'y', 16);
      // Suppress buried caps; a dark centre makes the tightly rolled hose read clearly.
      if (j === 2) cyl(M.dark, 0.32, top + 0.058, z1 - 0.38, 0.055, 0.003, 'y', 12);
      void ring;
    }
    soft(M.cream, -0.29, top + 0.046, z1 - 0.40, 0.25, 0.09, 0.45, 0.025, 2);
    for (const z of [z1 - 0.54, z1 - 0.26]) soft(M.metal, -0.29, top + 0.094, z, 0.22, 0.012, 0.035, 0.004);
    print('foam', 0, top + 0.003, z1 - 0.77, 0.28, 0.105);
    // Low deck tie-down eyes; fastener heads are printed rather than costly tiny cylinders.
    for (const s of [-1, 1]) for (const z of [z0 + 0.20, z1 - 0.17]) {
      soft(M.handle, s * 0.49, top + 0.012, z, 0.065, 0.018, 0.025, 0.006);
      print('hinge', s * 0.49, top + 0.022, z, 0.059, 0.013);
    }
  }
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v1$/)[1]) - 1;
  const water = row.short.includes('water-tender'), L = row.d - 0.135;
  const wheelZ = L * 0.32;
  const look = await surfaces(row.short);
  soft(M.chassis, 0, 0.3407290945327288, 0, 0.9176, 0.12, L * 0.86, 0.016);
  wheels(wheelZ);
  cab(L, row.h, variant, wheelZ, water);
  const body = bodywork(L, variant, water);
  equipment(body, water, variant);
  weldPaintedParts();
  return { ...look, bake: { strength: 0.22, far: 0.17 } };
}
