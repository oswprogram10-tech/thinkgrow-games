// Two original families: X-frame drying racks (6/8/10 rails) and mirrored washstands (2/3/4 doors).
// Variant numbers come from the asset suffix; --asset gives every catalog row variant: 0.
import { allParts, roundedBox, box, decal, transform } from '../../kit.mjs';
import { looks } from './_bundle-prp058-materials.mjs';

const unit = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rb = (m, x, y, z, w, h, d, r = 0.006) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 2, uv: 0.6 });

function mesh(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const p = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p); return p;
}

function tube(material, path, radius, sides = 8) {
  const P = [], N = [], U = [], I = [], frames = [];
  path.forEach((point, j) => {
    const before = path[Math.max(0, j - 1)], after = path[Math.min(path.length - 1, j + 1)];
    const t = unit(after.map((n, k) => n - before[k]));
    const a = unit(cross(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0])), b = cross(t, a);
    frames.push({ t, a, b });
    for (let i = 0; i <= sides; i++) {
      const angle = 2 * Math.PI * i / sides, n = a.map((v, k) => Math.cos(angle) * v + Math.sin(angle) * b[k]);
      P.push(...point.map((v, k) => v + n[k] * radius)); N.push(...n); U.push(i / sides, j / Math.max(1, path.length - 1));
      if (j && i < sides) {
        const q = j * (sides + 1) + i, prev = q - sides - 1;
        I.push(prev, q + 1, q, prev, prev + 1, q + 1);
      }
    }
  });
  for (const end of [0, path.length - 1]) {
    const sign = end ? 1 : -1, { t, a, b } = frames[end], base = P.length / 3;
    P.push(...path[end]); N.push(...t.map(v => v * sign)); U.push(0.5, 0.5);
    for (let i = 0; i <= sides; i++) {
      const angle = 2 * Math.PI * i / sides, n = a.map((v, k) => Math.cos(angle) * v + Math.sin(angle) * b[k]);
      P.push(...path[end].map((v, k) => v + n[k] * radius)); N.push(...t.map(v => v * sign)); U.push(0.5 + Math.cos(angle) / 2, 0.5 + Math.sin(angle) / 2);
      if (i < sides) I.push(...(end ? [base, base + i + 1, base + i + 2] : [base, base + i + 2, base + i + 1]));
    }
  }
  return mesh(material, P, N, U, I);
}

function label(material, index, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), col = index % 2, row = Math.floor(index / 2);
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = (col + p.uvs[i]) / 2; p.uvs[i + 1] = (row + p.uvs[i + 1]) / 8; }
  return p;
}

function bar(m, from, to, width, depth = width) {
  const delta = to.map((n, k) => n - from[k]), length = Math.hypot(...delta);
  const p = rb(m, 0, 0, 0, width, length, depth, Math.min(width, depth) * 0.27);
  transform(p, { rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI, move: from.map((v, k) => (v + to[k]) / 2) });
  return p;
}

function screw(M, x, y, z, back = false, r = 0.006) {
  const s = back ? -1 : 1;
  tube(M.steel, [[x, y, z], [x, y, z + s * 0.002]], r, 8);
  box(M.shadow, x, y, z + s * 0.0025, r * 1.1, 0.0014, 0.0007);
}

function drape(M, x, z, y, w, length, light = false) {
  const material = light ? M.clothLight : M.cloth, P = [], N = [], U = [], I = [];
  const path = [[y - length, z + 0.025], [y - length * 0.75, z + 0.024], [y - length * 0.4, z + 0.021],
    [y - 0.03, z + 0.017], [y - 0.01, z + 0.01], [y - 0.006, z], [y - 0.012, z - 0.012],
    [y - 0.03, z - 0.018], [y - length * 0.4, z - 0.025], [y - length * 0.68, z - 0.032]];
  const columns = 12;
  for (let side = 0; side < 2; side++) for (let j = 0; j < path.length; j++) for (let i = 0; i <= columns; i++) {
    const u = i / columns, fold = Math.cos(u * 6 * Math.PI) * 0.004 * (Math.abs(j - 5) / 5);
    const [yy, zz] = path[j], sign = j <= 4 ? 1 : -1, sideSign = side ? -1 : 1;
    P.push(x + (u - 0.5) * w, yy + Math.sin(u * Math.PI) * 0.005, zz + fold - side * 0.0025 * sign);
    const prev = path[Math.max(0, j - 1)], next = path[Math.min(path.length - 1, j + 1)];
    N.push(...unit([0, -(next[1] - prev[1]) * sideSign, (next[0] - prev[0]) * sideSign]));
    U.push(u * w / 0.16, j / (path.length - 1) * length * 2 / 0.16);
    if (j && i < columns) {
      const q = side * path.length * (columns + 1) + j * (columns + 1) + i, a = q - columns - 1;
      I.push(...(side ? [a, q, q + 1, a, q + 1, a + 1] : [a, q + 1, q, a, a + 1, q + 1]));
    }
  }
  mesh(material, P, N, U, I);
  for (const dy of [0.014, 0.025]) rb(light ? M.cloth : M.clothLight, x, y - length + dy, z + 0.03, w * 0.96, 0.005, 0.002, 0.0006);
  label(M.paper, 11, x + w * 0.31, y - length + 0.046, z + 0.032, w * 0.2, 0.021);
}

function peg(M, x, y, z, peach = false) {
  for (const side of [-1, 1]) {
    const jaw = rb(peach ? M.peach : M.butter, x, y, z + side * 0.005, 0.014, 0.052, 0.008, 0.003);
    transform(jaw, { rotX: side * 7, about: [x, y, z] });
  }
  tube(M.steel, [[x - 0.01, y + 0.003, z], [x + 0.01, y + 0.003, z]], 0.006, 8);
}

function rack(row, M, variant) {
  const { w: W, d: D, h: H } = row, count = [6, 8, 10][variant];
  const zSide = D / 2 - 0.018, top = H - 0.017, xTop = W * 0.432, xFoot = W / 2 - 0.02;
  // The original crosses lie in XY, one at each side of the shallow Z footprint.
  for (const sz of [-1, 1]) {
    const z = sz * zSide;
    for (const sx of [-1, 1]) {
      bar(M.frame, [sx * xFoot, 0.022, z], [-sx * xTop, top, z], 0.026, 0.025);
      rb(M.rubber, sx * xFoot, 0.018, z, 0.04, 0.036, 0.038, 0.009);
      rb(M.ivory, -sx * xTop, top - 0.013, z, 0.036, 0.031, 0.033, 0.007);
    }
    tube(M.ivory, [[0, H * 0.51, z + sz * 0.012], [0, H * 0.51, z + sz * 0.019]], 0.031, 12);
    screw(M, 0, H * 0.51, z + sz * 0.02, sz < 0, 0.011);
    bar(M.steel, [-W * 0.115, H * 0.63, z], [W * 0.115, H * 0.63, z], 0.013, 0.011);
    for (const sx of [-1, 1]) screw(M, sx * W * 0.108, H * 0.63, z + sz * 0.008, sz < 0, 0.005);
  }
  const railSpan = D - 0.047;
  for (const sx of [-1, 1]) tube(M.frame, [[sx * xTop, top - 0.004, -railSpan / 2], [sx * xTop, top - 0.004, railSpan / 2]], 0.011, 8);
  for (let i = 0; i < count; i++) {
    const z = (i / (count - 1) - 0.5) * railSpan;
    tube(M.frame, [[-W * 0.455, top, z], [W * 0.455, top, z]], 0.009, 8);
    for (const sx of [-1, 1]) tube(M.ivory, [[sx * W * 0.452, top, z], [sx * W * 0.466, top, z]], 0.012, 8);
  }
  // Leave most rods exposed so the six/eight/ten-rail distinction still reads clearly.
  const towelZ = railSpan / 2 - railSpan / (count - 1);
  const smallZ = (Math.floor((count - 1) * 0.3) / (count - 1) - 0.5) * railSpan;
  drape(M, -W * 0.19, towelZ, H + 0.001, W * 0.29, 0.34);
  drape(M, W * 0.23, smallZ, H + 0.001, W * 0.18, 0.22, true);
  for (const s of [-1, 1]) {
    peg(M, -W * 0.19 + s * W * 0.1, H - 0.03, towelZ + 0.013);
    peg(M, W * 0.23 + s * W * 0.055, H - 0.03, smallZ + 0.013, true);
  }
  rb(M.ivory, W * 0.15, H * 0.63, zSide + 0.011, 0.17, 0.051, 0.009, 0.006);
  label(M.paper, 0, W * 0.15, H * 0.63, zSide + 0.016, 0.158, 0.041);
  label(M.paper, 4, 0, H * 0.63, -zSide - 0.006, 0.074, 0.011, '-z');
}

function rectangleLoop(a, b, radius) {
  const r = Math.min(radius, a * 0.8, b * 0.8), points = [];
  const corners = [[a - r, b - r], [-a + r, b - r], [-a + r, -b + r], [a - r, -b + r]];
  for (let corner = 0; corner < 4; corner++) for (let step = 0; step < 6; step++) {
    const angle = (corner * 90 + step * 18) * Math.PI / 180, nx = Math.cos(angle), nz = Math.sin(angle);
    points.push([corners[corner][0] + nx * r, corners[corner][1] + nz * r, nx, nz]);
  }
  return points;
}

function countertop(M, W, back, front, sinkW, sinkD, sinkZ) {
  const halfDepth = (front - back) / 2, centerZ = (front + back) / 2;
  const profiles = [
    [W / 2 - 0.008, halfDepth - 0.008, 0.76, centerZ, 0.007, 'bottom'],
    [W / 2, halfDepth, 0.768, centerZ, 0.015, 'side'],
    [W / 2, halfDepth, 0.812, centerZ, 0.015, 'side'],
    [W / 2 - 0.008, halfDepth - 0.008, 0.82, centerZ, 0.007, 'top'],
    [sinkW / 2, sinkD / 2, 0.82, sinkZ, 0.035, 'top'],
    [sinkW / 2, sinkD / 2, 0.76, sinkZ, 0.035, 'inner'],
    [W / 2 - 0.008, halfDepth - 0.008, 0.76, centerZ, 0.007, 'bottom'],
  ];
  const P = [], N = [], U = [], I = [], n = 24;
  profiles.forEach(([a, b, yy, zz, radius, kind], j) => {
    const loop = rectangleLoop(a, b, radius);
    for (let i = 0; i <= n; i++) {
      const [x, z, nx, nz] = loop[i % n];
      P.push(x, yy, zz + z);
      N.push(...(kind === 'top' ? [0, 1, 0] : kind === 'bottom' ? [0, -1, 0] : kind === 'inner' ? [-nx, 0, -nz] : [nx, 0, nz]));
      U.push(x / 0.5, (zz + z) / 0.5);
      if (j && i < n) { const q = j * (n + 1) + i, a0 = q - n - 1; I.push(a0, q, q + 1, a0, q + 1, a0 + 1); }
    }
  });
  mesh(M.ivory, P, N, U, I);
}

function sink(M, y, w, d, z) {
  // A real open bowl: four curved rim corners and sloped porcelain interior, never a filled dark rectangle.
  const P = [], N = [], U = [], I = [], n = 24;
  const profiles = [[w / 2, d / 2, y], [w / 2 - 0.012, d / 2 - 0.012, y - 0.004],
    [w / 2 - 0.024, d / 2 - 0.024, y - 0.026], [w * 0.36, d * 0.33, y - 0.132],
    [w * 0.29, d * 0.25, y - 0.15]];
  profiles.forEach(([a, b, yy], j) => {
    const loop = rectangleLoop(a, b, 0.035);
    for (let i = 0; i <= n; i++) {
      const [xx, zz, nx, nz] = loop[i % n];
      P.push(xx, yy, z + zz); N.push(...unit([-nx, j > 2 ? 0.75 : 1.4, -nz])); U.push(xx / 0.3, zz / 0.3);
      if (j && i < n) { const q = j * (n + 1) + i, a0 = q - n - 1; I.push(a0, q, q + 1, a0, q + 1, a0 + 1); }
    }
  });
  mesh(M.basin, P, N, U, I);
  rb(M.basin, 0, y - 0.155, z, w * 0.62, 0.018, d * 0.56, 0.008);
  // A thin outer apron is visible through the original gap over the cabinet doors.
  const OP = [], ON = [], OU = [], OI = [];
  for (let j = 0; j < 2; j++) {
    const scale = j ? 1 : 0.82, loop = rectangleLoop(w * 0.5 * scale, d * 0.5 * scale, 0.035);
    for (let i = 0; i <= n; i++) {
      const [x, zz, nx, nz] = loop[i % n];
      OP.push(x, j ? y - 0.036 : y - 0.155, z + zz); ON.push(...unit([nx, -0.08, nz])); OU.push(i / n, j);
      if (j && i < n) { const q = j * (n + 1) + i, a = q - n - 1; OI.push(a, q, q + 1, a, q + 1, a + 1); }
    }
  }
  mesh(M.basin, OP, ON, OU, OI);
  tube(M.steel, [[0, y - 0.144, z], [0, y - 0.14, z]], 0.025, 12);
  for (const x of [-0.012, 0, 0.012]) box(M.shadow, x, y - 0.1375, z, 0.003, 0.0007, 0.018);
  rb(M.steel, 0, y - 0.035, z - d * 0.466, 0.04, 0.011, 0.002, 0.002);
}

function vanity(row, M, variant) {
  const { w: W, d: D, h: H } = row, nDoors = [2, 3, 4][variant], sx = W / 1.1, sz = D / 0.652;
  const counterY = 0.82, back = -D / 2, bodyFront = 0.254 * sz, doorFront = 0.284 * sz;
  // Same floor-standing carcass, low doors and open basin apron as the source.
  for (const s of [-1, 1]) rb(M.wood, s * (W / 2 - 0.025 * sx), 0.38, (back + bodyFront) / 2, 0.05 * sx, 0.76, bodyFront - back, 0.01);
  rb(M.wood, 0, 0.38, back + 0.021 * sz, W, 0.76, 0.042 * sz, 0.007);
  rb(M.wood, 0, 0.04, (back + bodyFront) / 2, W - 0.06, 0.06, bodyFront - back - 0.018, 0.008);
  rb(M.rubber, 0, 0.035, bodyFront - 0.035, W * 0.93, 0.026, 0.032, 0.006);
  for (let i = 0; i < nDoors; i++) {
    const doorW = (W - 0.026) / nDoors - 0.012, x = (i - (nDoors - 1) / 2) * (W - 0.014) / nDoors;
    rb(M.door, x, 0.34, doorFront - 0.016 * sz, doorW, 0.59, 0.032 * sz, 0.012);
    // Source handles are at mid-door, not relocated up to drawer height.
    const hw = Math.min(0.12 * sx, doorW * 0.53), handleZ = D / 2 - 0.009;
    for (const s of [-1, 1]) tube(M.steel, [[x + s * hw / 2, 0.34, doorFront], [x + s * hw / 2, 0.34, handleZ]], 0.006, 8);
    tube(M.steel, [[x - hw / 2, 0.34, handleZ], [x + hw / 2, 0.34, handleZ]], 0.009, 8);
    for (const yy of [0.13, 0.55]) tube(M.steel, [[x - doorW / 2 + 0.009, yy - 0.015, doorFront + 0.002], [x - doorW / 2 + 0.009, yy + 0.015, doorFront + 0.002]], 0.005, 6);
    label(M.paper, i + 6, x, 0.55, doorFront + 0.003, Math.min(0.09, doorW * 0.44), 0.034);
  }
  const sinkW = 0.46 * sx, sinkD = 0.34 * sz, sinkZ = -0.036 * sz;
  countertop(M, W, back, bodyFront, sinkW, sinkD, sinkZ);
  sink(M, counterY + 0.001, sinkW, sinkD, sinkZ);
  // Tall original square arch faucet, now softened into a bent brushed-metal spout.
  const tapZ = -0.239 * sz, faucet = [[0, 0.824, tapZ], [0, 1.032, tapZ], [0, 1.05, tapZ + 0.012],
    [0, 1.055, tapZ + 0.032], [0, 1.055, -0.053 * sz], [0, 1.045, -0.035 * sz], [0, 1.023, -0.035 * sz]];
  tube(M.steel, faucet, 0.013, 10);
  tube(M.steel, [[0, 0.82, tapZ], [0, 0.831, tapZ]], 0.025, 10);
  rb(M.steel, 0.032, 0.88, tapZ, 0.05, 0.014, 0.022, 0.005);
  box(M.peach, 0.049, 0.888, tapZ - 0.005, 0.006, 0.0008, 0.006);
  box(M.teal, 0.039, 0.888, tapZ + 0.005, 0.006, 0.0008, 0.006);
  // Mirror and shallow shelf stay on the back of the top, front +Z.
  const mirrorW = 0.8 * sx, mirrorFront = -0.235 * sz, mirrorBottom = 0.87, mirrorH = H - mirrorBottom;
  rb(M.wood, 0, mirrorBottom + mirrorH / 2, mirrorFront - 0.017, mirrorW, mirrorH, 0.034, 0.008);
  decal(M.mirror, 0, (mirrorBottom + H) / 2, mirrorFront + 0.001, mirrorW - 0.068, mirrorH - 0.066, '+z');
  for (const s of [-1, 1]) {
    rb(M.wood, s * (mirrorW / 2 - 0.014), (mirrorBottom + H) / 2, mirrorFront + 0.004, 0.028, mirrorH, 0.025, 0.006);
    rb(M.wood, 0, s < 0 ? mirrorBottom + 0.014 : H - 0.014, mirrorFront + 0.004, mirrorW, 0.028, 0.025, 0.006);
    rb(M.steel, s * mirrorW * 0.4, 0.985, mirrorFront - 0.048, 0.025, 0.35, 0.025, 0.005);
    for (const yy of [0.845, 1.13]) screw(M, s * mirrorW * 0.4, yy, mirrorFront - 0.062, true, 0.006);
  }
  rb(M.wood, 0, 0.885, mirrorFront + 0.026, mirrorW * 0.94, 0.035, 0.14 * sz, 0.009);
  label(M.paper, 1, -mirrorW * 0.21, 0.887, mirrorFront + 0.097 * sz, 0.195, 0.027);
  // Soap pump on the left; a cotton washcloth on the right of the actual open sink.
  const soapX = -W * 0.345, soapZ = -0.038 * sz;
  rb(M.accent, soapX, counterY + 0.062, soapZ, 0.082, 0.124, 0.071, 0.018);
  rb(M.accent, soapX, counterY + 0.125, soapZ, 0.061, 0.024, 0.054, 0.01);
  tube(M.steel, [[soapX, counterY + 0.13, soapZ], [soapX, counterY + 0.159, soapZ]], 0.011, 8);
  rb(M.ivory, soapX, counterY + 0.164, soapZ + 0.015, 0.051, 0.016, 0.062, 0.006);
  label(M.paper, 2, soapX, counterY + 0.065, soapZ + 0.036, 0.061, 0.041);
  const clothX = W * 0.344;
  rb(M.clothLight, clothX, counterY + 0.014, 0.055 * sz, W * 0.19, 0.028, D * 0.24, 0.012);
  rb(M.cloth, clothX - 0.005, counterY + 0.033, 0.061 * sz, W * 0.18, 0.015, D * 0.23, 0.006);
  for (const dx of [-0.07, 0.065]) rb(M.clothLight, clothX + dx, counterY + 0.041, 0.061 * sz, 0.007, 0.002, D * 0.21, 0.0005);
  // Existing variants have one/two small shelf items; all keep a compact toothbrush beaker.
  const cupX = mirrorW * 0.31, cupZ = mirrorFront + 0.04;
  tube(M.accent, [[cupX, 0.904, cupZ], [cupX, 0.976, cupZ]], 0.028, 10);
  tube(M.shadow, [[cupX, 0.975, cupZ], [cupX, 0.978, cupZ]], 0.021, 10);
  for (let i = 0; i < 2; i++) {
    const x = cupX + (i - 0.5) * 0.017;
    rb(i ? M.peach : M.teal, x, 1.003 + i * 0.013, cupZ, 0.008, 0.096, 0.008, 0.002);
    rb(M.ivory, x, 1.052 + i * 0.013, cupZ + 0.003, 0.013, 0.026, 0.009, 0.003);
  }
  if (variant) {
    rb(M.clothLight, -mirrorW * 0.29, 0.92, mirrorFront + 0.045, 0.095, 0.035, 0.067, 0.008);
    if (variant === 2) rb(M.cloth, -mirrorW * 0.15, 0.918, mirrorFront + 0.045, 0.087, 0.031, 0.062, 0.007);
  }
  // Back panel joinery, sanitary seal and service vents also finish the reverse view.
  for (const s of [-1, 1]) for (const yy of [0.09, 0.7]) screw(M, s * (W / 2 - 0.045), yy, back - 0.0002, true, 0.006);
  for (const yy of [0.195, 0.22, 0.245]) rb(M.rubber, W * 0.29, yy, back - 0.0006, W * 0.18, 0.007, 0.002, 0.0005);
  label(M.paper, 10, 0, 0.42, back - 0.0012, 0.14, 0.053, '-z');
}

function fit(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const offset = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const p of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - offset[k]) * scale[k];
        lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
      }
      const normal = unit([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = normal[k];
    }
    p.box = { min: lo, max: hi };
  }
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v\d+$/)?.[1] || 1) - 1;
  const isRack = row.short.includes('drying-clothes-rack');
  const { materials, textures, M } = await looks(variant, isRack ? 'rack' : 'vanity');
  if (isRack) rack(row, M, variant); else vanity(row, M, variant);
  fit(row);
  return { materials, textures, bake: { far: isRack ? 0.09 : 0.13, strength: isRack ? 0.26 : 0.36 } };
}
