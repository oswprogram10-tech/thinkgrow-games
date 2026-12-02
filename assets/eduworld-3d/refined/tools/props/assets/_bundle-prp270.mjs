import { allParts, box, cylinder, decal, roundedBox, transform, svgTexture } from '../../kit.mjs';

// The source GLBs carry their original paint as COLOR_0, while their material factors are white.
const IRON = [0.0212, 0.0296, 0.0369, 1];
const GRAPHITE = [0.0423, 0.0578, 0.0742, 1];
const SOLAR = [0.0116, 0.0252, 0.0545, 1];
const BRASS = [0.7605, 0.4342, 0.0395, 1];
const PALE_BRASS = [0.7305, 0.4564, 0.0648, 1];
const AMBER = [1, 0.807, 0.2346, 1];
const OPAL = [1, 0.9131, 0.5271, 1];
const LED = [0.9047, 0.956, 1, 1];
const SILVER = [0.6867, 0.7454, 0.7913, 1];
const GREEN = [0.013, 0.0369, 0.0262, 1];
const SIGNAL_GREEN = [0.0194, 0.2346, 0.0595, 1];
const SIGNAL_RED = [0.6724, 0.0545, 0.0194, 1];

const material = (name, color, texture) => ({ name, color, ...(texture === undefined ? {} : { texture }) });

function round(m, x, y, z, w, h, d, r = 0.006) {
  return roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 0.4, uv: 0.5 });
}

function post(m, x, y, z, radius, length, { axis = 'y', seg = 12, bevel = 0.003, res = 0.16 } = {}) {
  return cylinder(m, x, y, z, radius, length, { axis, seg, bevel, caps: true, res });
}

function squareTaper(m, x, z, y0, w0, d0, y1, w1, d1) {
  const corner = (y, w, d, i) => {
    const signs = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i];
    return [x + signs[0] * w / 2, y, z + signs[1] * d / 2];
  };
  const faces = [];
  faces.push({ points: [0, 1, 2, 3].map((i) => corner(y0, w0, d0, i)), normal: [0, -1, 0] });
  faces.push({ points: [0, 1, 2, 3].map((i) => corner(y1, w1, d1, i)), normal: [0, 1, 0] });
  for (let i = 0; i < 4; i++) faces.push({
    points: [corner(y0, w0, d0, i), corner(y0, w0, d0, (i + 1) % 4), corner(y1, w1, d1, (i + 1) % 4), corner(y1, w1, d1, i)],
    normal: [corner(y0, w0, d0, i)[0] + corner(y0, w0, d0, (i + 1) % 4)[0] - 2 * x, 0,
      corner(y0, w0, d0, i)[2] + corner(y0, w0, d0, (i + 1) % 4)[2] - 2 * z],
  });
  const P = [], N = [], U = [], I = [];
  for (const face of faces) {
    let pts = face.points;
    const cross = (a, b, c) => {
      const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
      return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    };
    const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
    if (dot(cross(pts[0], pts[1], pts[2]), face.normal) < 0) pts = [pts[0], pts[3], pts[2], pts[1]];
    const n = cross(pts[0], pts[1], pts[2]), mag = Math.hypot(...n) || 1, normal = n.map((v) => v / mag), start = P.length / 3;
    for (const p of pts) { P.push(...p); N.push(...normal); }
    U.push(0, 0, 1, 0, 1, 1, 0, 1);
    I.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const part = { material: m, positions: P, normals: N, uvs: U, indices: I };
  allParts().push(part);
  return part;
}

function ellipsoid(m, cx, cy, cz, rx, ry, rz, segments = 16, rings = 10) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings;
    for (let i = 0; i <= segments; i++) {
      const theta = Math.PI * 2 * i / segments;
      const nx = Math.sin(phi) * Math.cos(theta), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(theta);
      const normal = [nx / rx, ny / ry, nz / rz], length = Math.hypot(...normal);
      P.push(cx + nx * rx, cy + ny * ry, cz + nz * rz);
      N.push(...normal.map((v) => v / length)); U.push(i / segments, j / rings);
    }
  }
  const tri = (a, b, c) => {
    const va = P.slice(a * 3, a * 3 + 3), vb = P.slice(b * 3, b * 3 + 3), vc = P.slice(c * 3, c * 3 + 3);
    const ab = vb.map((v, k) => v - va[k]), ac = vc.map((v, k) => v - va[k]);
    const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const avg = [0, 1, 2].map((k) => (P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k]) / 3 - [cx, cy, cz][k]);
    I.push(...(cross.reduce((sum, v, k) => sum + v * avg[k], 0) >= 0 ? [a, b, c] : [a, c, b]));
  };
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    tri(a, b, a + 1); tri(a + 1, b, b + 1);
  }
  const part = { material: m, positions: P, normals: N, uvs: U, indices: I };
  allParts().push(part);
  return part;
}

function bolt(m, x, y, z, r = 0.008) {
  post(m, x, y, z, r, 0.012, { seg: 8, bevel: 0.001, res: 0.03 });
}

function baseAndPole({ iron, brass, top, radius = 0.075, greenBase = false }) {
  const base = greenBase ? iron : iron;
  post(base, 0, 0.11, 0, 0.21, 0.22, { seg: 8, bevel: 0.014, res: 0.035 });
  for (const [x, z] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) bolt(brass, x, 0.205, z, 0.008);
  post(brass, 0, 0.25, 0, 0.125, 0.06, { seg: 10, bevel: 0.004, res: 0.025 });
  post(iron, 0, (0.28 + 1.7) / 2, 0, radius, 1.42, { seg: 12, bevel: 0.004, res: 0.24 });
  post(brass, 0, 1.76, 0, 0.11, 0.12, { seg: 12, bevel: 0.004, res: 0.03 });
  post(iron, 0, (1.82 + top) / 2, 0, Math.min(radius, 0.075), top - 1.82, { seg: 12, bevel: 0.004, res: 0.25 });
  post(brass, 0, top + 0.05, 0, 0.085, 0.10, { seg: 12, bevel: 0.004, res: 0.03 });
  post(iron, 0, top + 0.103, 0, 0.068, 0.012, { seg: 12, bevel: 0.002, res: 0.02 });
}

function lanternBody({ iron, brass, glow, x, y0, z, w, d, h = 0.22, roofY, roofTopY, roofW, roofD }) {
  const cy = y0 + h / 2, frame = 0.016, paneW = w - 2 * frame, paneH = h - 0.035, paneD = d - 2 * frame;
  // Four large warm panes, with dark corner stiles and slim brass glazing rails.
  round(glow, x, cy, z + d / 2 - 0.002, paneW, paneH, 0.007, 0.004);
  round(glow, x, cy, z - d / 2 + 0.002, paneW, paneH, 0.007, 0.004);
  round(glow, x + w / 2 - 0.002, cy, z, 0.007, paneH, paneD, 0.003);
  round(glow, x - w / 2 + 0.002, cy, z, 0.007, paneH, paneD, 0.003);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) round(iron, x + sx * (w / 2 - frame / 2), cy, z + sz * (d / 2 - frame / 2), frame, h, frame, 0.004);
  round(iron, x, y0 + h - 0.008, z, w, 0.018, d, 0.004);
  round(brass, x, y0 + 0.008, z, w + 0.012, 0.016, d + 0.012, 0.004);
  round(brass, x, cy, z + d / 2 + 0.003, 0.007, paneH, 0.006, 0.002);
  if (roofY !== undefined) squareTaper(iron, x, z, roofY, roofW, roofD, roofTopY, roofW * 0.68, roofD * 0.68);
}

function addLabel(textureMaterial, x, y, z) {
  decal(textureMaterial, x, y, z, 0.046, 0.027, '+z');
}

function labelSvg(solar) {
  const paper = solar ? '#afbec9' : '#c2710a', ink = solar ? '#101720' : '#111719';
  return svgTexture(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="78"><rect x="2" y="2" width="176" height="74" rx="8" fill="${paper}"/><rect x="6" y="6" width="168" height="66" rx="5" fill="none" stroke="${ink}" stroke-width="3"/><text x="90" y="36" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="23" font-weight="700" fill="${ink}">가로등 점검</text><text x="90" y="61" text-anchor="middle" font-family="sans-serif" font-size="13" fill="${ink}">안전 확인</text></svg>`, 180, 78);
}

function heritageSingle() {
  const [iron, brass, glow, sign] = [0, 1, 2, 3];
  baseAndPole({ iron, brass, top: 2.95, radius: 0.085 });
  // A single short swept arm carries the lantern forward, as on the source fitting.
  post(brass, 0, 3.08, 0.045, 0.022, 0.11, { seg: 10, bevel: 0.003, res: 0.03 });
  post(iron, 0, 3.16, 0.075, 0.018, 0.15, { axis: 'z', seg: 10, bevel: 0.003, res: 0.03 });
  post(iron, 0, 3.205, 0.12, 0.022, 0.10, { seg: 10, bevel: 0.003, res: 0.03 });
  lanternBody({ iron, brass, glow, x: 0, y0: 3.24, z: 0.12, w: 0.26, d: 0.225, h: 0.22,
    roofY: 3.46, roofTopY: 3.68, roofW: 0.34, roofD: 0.294 });
  squareTaper(brass, 0, 0.12, 3.68, 0.055, 0.055, 3.80, 0.002, 0.002);
  addLabel(sign, 0, 0.53, 0.086);
}

function modernSolar() {
  const [iron, housing, solar, silver, led, sign] = [0, 1, 2, 3, 4, 5];
  // The original's square steel post and its broad square shoe are retained.
  round(iron, 0, 0.025, 0, 0.18, 0.05, 0.18, 0.012);
  round(housing, 0, (0.05 + 3.43) / 2, 0, 0.12, 3.38, 0.12, 0.012);
  for (const y of [1.215, 2.815]) {
    round(silver, 0, y, 0, 0.136, 0.03, 0.136, 0.008);
    round(housing, 0, y + 0.021, 0, 0.122, 0.012, 0.122, 0.003);
  }
  // The small rear-side sensor/junction block is present on the original pole.
  round(iron, 0, 2.20, -0.10, 0.10, 0.10, 0.08, 0.012);
  round(silver, 0.051, 2.20, -0.10, 0.006, 0.046, 0.048, 0.004);
  round(led, 0.055, 2.20, -0.10, 0.004, 0.018, 0.02, 0.003);
  // Boxy LED head, with its low-profile diffuser and photovoltaic panel on the roof.
  round(housing, 0, 3.535, 0.135, 0.30, 0.25, 0.41, 0.022);
  round(silver, 0, 3.385, 0.185, 0.248, 0.05, 0.23, 0.01);
  round(led, 0, 3.382, 0.185, 0.224, 0.035, 0.208, 0.008);
  for (const x of [-0.073, -0.024, 0.024, 0.073]) round(silver, x, 3.379, 0.185, 0.003, 0.009, 0.17, 0.001);
  round(iron, 0, 3.69, 0.1325, 0.275, 0.06, 0.355, 0.012);
  round(solar, 0, 3.695, 0.1325, 0.258, 0.05, 0.342, 0.008);
  // Subtle cell lines are silver, the same trim color found on the original head.
  for (const x of [-0.086, -0.043, 0, 0.043, 0.086]) round(silver, x, 3.7185, 0.1325, 0.0025, 0.003, 0.32, 0.0008);
  for (const z of [0.075, 0.19]) round(silver, 0, 3.7185, z, 0.245, 0.003, 0.0025, 0.0008);
  bolt(silver, -0.12, 3.53, 0.336, 0.004);
  bolt(silver, 0.12, 3.53, 0.336, 0.004);
  addLabel(sign, 0, 0.53, 0.061);
}

function tripleGlobe() {
  const [iron, brass, globe, sign] = [0, 1, 2, 3];
  baseAndPole({ iron, brass, top: 2.90, radius: 0.075, greenBase: true });
  // The original dark-green crown is a three-way support, not three lantern housings.
  round(iron, 0, 3.04, 0, 0.38, 0.08, 0.33, 0.018);
  round(brass, 0, 3.105, 0, 0.34, 0.035, 0.045, 0.01);
  round(brass, 0, 3.105, 0.04, 0.045, 0.035, 0.27, 0.01);
  const lamps = [[0.165, 0], [-0.0825, 0.1429], [-0.0825, -0.1429]];
  for (const [x, z] of lamps) {
    post(brass, x, 3.12, z, 0.035, 0.08, { seg: 10, bevel: 0.004, res: 0.025 });
    post(brass, x, 3.16, z, 0.052, 0.018, { seg: 10, bevel: 0.004, res: 0.02 });
    ellipsoid(globe, x, 3.29, z, 0.10, 0.13, 0.10, 16, 10);
  }
  // Central gold spire rises clearly above the three round opal globes.
  post(brass, 0, 3.34, 0, 0.022, 0.52, { seg: 10, bevel: 0.003, res: 0.04 });
  squareTaper(brass, 0, 0, 3.58, 0.045, 0.045, 3.65, 0.0015, 0.0015);
  addLabel(sign, 0, 0.53, 0.076);
}

function twinHeritage() {
  const [iron, brass, glow, green, red, paleBrass, sign] = [0, 1, 2, 3, 4, 5, 6];
  baseAndPole({ iron, brass, top: 3.05, radius: 0.075 });
  // Twin hanging flower baskets, with their original red blooms and green foliage.
  round(paleBrass, 0, 2.20, 0, 0.36, 0.04, 0.035, 0.009);
  for (const x of [-0.16, 0.16]) {
    post(paleBrass, x, 2.16, 0, 0.012, 0.12, { seg: 8, bevel: 0.002, res: 0.03 });
    squareTaper(brass, x, 0, 2.06, 0.14, 0.12, 2.22, 0.095, 0.085);
    round(brass, x, 2.215, 0, 0.15, 0.01, 0.13, 0.003);
    for (const dx of [-0.025, 0, 0.025]) {
      post(green, x + dx, 2.27, 0, 0.005, 0.10, { seg: 6, bevel: 0, res: 0.2 });
      ellipsoid(green, x + dx, 2.325, 0, 0.0175, 0.025, 0.016, 6, 4);
      ellipsoid(red, x + dx, 2.37, 0, 0.015, 0.02, 0.015, 6, 4);
    }
  }
  // A full-width gold crossarm and short upturned brackets support both large lanterns.
  round(brass, 0, 3.13, 0, 0.46, 0.045, 0.045, 0.012);
  round(brass, 0, 3.13, 0.02, 0.52, 0.018, 0.065, 0.006);
  for (const x of [-0.16, 0.16]) {
    post(brass, x, 3.205, 0, 0.016, 0.15, { seg: 8, bevel: 0.003, res: 0.025 });
    post(brass, x, 3.245, 0.022, 0.014, 0.10, { axis: 'z', seg: 8, bevel: 0.002, res: 0.025 });
    lanternBody({ iron, brass, glow, x, y0: 3.25, z: 0.045, w: 0.22, d: 0.19, h: 0.23,
    roofY: 3.48, roofTopY: 3.68, roofW: 0.28, roofD: 0.22 });
  }
  post(brass, 0, 3.52, 0, 0.023, 0.20, { seg: 10, bevel: 0.003, res: 0.03 });
  squareTaper(brass, 0, 0, 3.62, 0.04, 0.04, 3.85, 0.0015, 0.0015);
  addLabel(sign, 0, 0.53, 0.076);
}

function centerOnBounds() {
  const parts = allParts(), points = parts.filter((part) => !part.decal).flatMap((part) => part.positions);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], points[i + k]); max[k] = Math.max(max[k], points[i + k]);
  }
  const move = [-(min[0] + max[0]) / 2, -min[1], -(min[2] + max[2]) / 2];
  for (const part of parts) transform(part, { move });
}

export default async function make(row) {
  const short = row.short;
  const signTexture = await labelSvg(short.endsWith('003'));
  let materials;
  if (short.endsWith('001')) {
    materials = [material('original matte street iron', IRON), material('original warm brass trim', BRASS), material('original amber lamp glow', AMBER), material('brass inspection label', [1, 1, 1, 1], 0)];
    heritageSingle();
  } else if (short.endsWith('002')) {
    materials = [material('original matte street iron', IRON), material('original warm brass trim', BRASS), material('original amber lamp glow', AMBER), material('original signal green', SIGNAL_GREEN), material('original signal red', SIGNAL_RED), material('original pale brass fittings', PALE_BRASS), material('brass inspection label', [1, 1, 1, 1], 0)];
    twinHeritage();
  } else if (short.endsWith('003')) {
    materials = [material('original charcoal steel', IRON), material('original graphite housing', GRAPHITE), material('original blue-black solar panel', SOLAR), material('original silver fittings', SILVER), material('original cool white LED', LED), material('silver inspection label', [1, 1, 1, 1], 0)];
    modernSolar();
  } else if (short.endsWith('004')) {
    materials = [material('original dark green iron', GREEN), material('original warm brass trim', BRASS), material('original opal ivory globes', OPAL), material('brass inspection label', [1, 1, 1, 1], 0)];
    tripleGlobe();
  } else throw new Error(`unsupported streetlight ${short}`);
  centerOnBounds();
  return { materials, textures: [signTexture], bake: { strength: 0.12 } };
}
