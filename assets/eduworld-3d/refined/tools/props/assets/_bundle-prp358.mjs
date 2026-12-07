// Paired Korean earthquake-resistance demonstration tables. The coloured decks,
// frame heights, cross-braced tower and front indicator follow each original.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const shadeMetal = (rgb, metallic = 0.48) => rgb.map((v) => Math.round(v * (1 - metallic)));

function rounded(mat, x, y, z, w, h, d, r = 0.004) {
  return box(mat, x, y, z, w, h, d, { uv: 0.8 });
}

function roundBoard(mat, x, y, z, w, h, d, r = 0.008) {
  return roundedBox(mat, x, y, z, w, h, d, Math.min(r, w * 0.45, h * 0.45, d * 0.45), {
    seg: 1, res: 0.85, uv: 0.8,
  });
}

function cyl(mat, x, y, z, radius, length, axis = 'y', seg = 8) {
  return cylinder(mat, x, y, z, radius, length, {
    axis, seg, bevel: Math.min(0.0018, length * 0.12), caps: true, res: 0.35, uv: 0.8,
  });
}

function rodBetween(mat, a, b, radius) {
  const v = b.map((n, i) => n - a[i]), length = Math.hypot(...v);
  const part = cyl(mat, 0, 0, 0, radius, length, 'y', 6);
  transform(part, {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => n + v[i] / 2),
  });
  return part;
}

function triangleHead(mat, x0, x1, y0, y1, cy, z, depth) {
  const P = [
    x0, y0, z + depth / 2, x1, cy, z + depth / 2, x0, y1, z + depth / 2,
    x0, y0, z - depth / 2, x1, cy, z - depth / 2, x0, y1, z - depth / 2,
  ];
  const N = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1];
  const U = [0, 0, 1, 0.5, 1, 1, 0, 0, 1, 0.5, 1, 1];
  const I = [0, 1, 2, 5, 4, 3];
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [x0, y0, z - depth / 2], max: [x1, y1, z + depth / 2] } };
  allParts().push(part);
}

function coil(mat, cx, cy, cz, radius, wire, height, turns = 4, steps = 36) {
  const sides = 5, P = [], N = [], U = [], I = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = t * turns * Math.PI * 2;
    const hx = cx + Math.cos(a) * radius, hz = cz + Math.sin(a) * radius;
    const hy = cy - height / 2 + t * height;
    const tangent = [-Math.sin(a), height / (turns * Math.PI * 2 * radius), Math.cos(a)];
    const tl = Math.hypot(...tangent), T = tangent.map((v) => v / tl);
    let Uv = [0, 1, 0];
    let dot = T[1];
    Uv = [Uv[0] - dot * T[0], Uv[1] - dot * T[1], Uv[2] - dot * T[2]];
    const ul = Math.hypot(...Uv); Uv = Uv.map((v) => v / ul);
    const Vv = [T[1] * Uv[2] - T[2] * Uv[1], T[2] * Uv[0] - T[0] * Uv[2], T[0] * Uv[1] - T[1] * Uv[0]];
    for (let s = 0; s < sides; s++) {
      const q = (s / sides) * Math.PI * 2, nx = Uv[0] * Math.cos(q) + Vv[0] * Math.sin(q),
        ny = Uv[1] * Math.cos(q) + Vv[1] * Math.sin(q), nz = Uv[2] * Math.cos(q) + Vv[2] * Math.sin(q);
      P.push(hx + nx * wire, hy + ny * wire, hz + nz * wire);
      N.push(nx, ny, nz); U.push(t * turns, s / sides);
    }
  }
  for (let i = 0; i < steps; i++) for (let s = 0; s < sides; s++) {
    const a = i * sides + s, b = i * sides + (s + 1) % sides, c = (i + 1) * sides + (s + 1) % sides, d = (i + 1) * sides + s;
    I.push(a, b, c, a, c, d);
  }
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I };
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  part.box = { min, max }; allParts().push(part);
}

function ring(mat, cx, cy, cz, w, h, d, thickness) {
  const bw = Math.min(0.022, thickness), bd = Math.min(0.022, thickness);
  rounded(mat, cx, cy, cz - d / 2 + bd / 2, w, h, bd, 0.003);
  rounded(mat, cx, cy, cz + d / 2 - bd / 2, w, h, bd, 0.003);
  rounded(mat, cx - w / 2 + bw / 2, cy, cz, bw, h, Math.max(0.01, d - 2 * bd), 0.003);
  rounded(mat, cx + w / 2 - bw / 2, cy, cz, bw, h, Math.max(0.01, d - 2 * bd), 0.003);
}

function buildSupport(row, c, blueVariant) {
  const sw = row.w / 1.1155, sd = row.d / 0.7886;
  const lowerBottom = blueVariant ? 0.279 : 0.259;
  const lowerTop = blueVariant ? 0.347 : 0.323;
  const ivoryBottom = lowerTop, ivoryTop = blueVariant ? 0.360 : 0.335;
  const stageBottom = blueVariant ? 0.451 : 0.420;
  const stageTop = blueVariant ? 0.498 : 0.463;
  const legBottom = blueVariant ? 0.042 : 0.039;
  const legTop = lowerBottom + 0.003;
  const footW = 0.083 * sw, footD = 0.082 * sd;
  const footX = row.w / 2 - footW / 2, footZ = row.d / 2 - footD / 2;
  const legW = 0.043 * sw, legD = 0.044 * sd;

  // Four original corner feet and separate vertical supports, with a thin lower stage.
  for (const xSign of [-1, 1]) for (const zSign of [-1, 1]) {
    const x = xSign * footX, z = zSign * footZ;
    rounded(c.charcoal, x, footW * 0.32, z, footW, footW * 0.64, footD, 0.006);
    rounded(c.navy, x, (legBottom + legTop) / 2, z, legW, legTop - legBottom, legD, 0.005);
  }

  roundBoard(c.stage, 0, (lowerBottom + lowerTop) / 2, 0,
    row.w, lowerTop - lowerBottom, row.d * 0.96, 0.009);
  roundBoard(c.ivory, 0, (ivoryBottom + ivoryTop) / 2, -0.016 * sd,
    row.w * 0.98, ivoryTop - ivoryBottom, row.d * 0.928, 0.004);

  // Four original spring positions, rebuilt as readable helical steel coils.
  const springX = 0.437 * sw, springZ = 0.257 * sd;
  const coilLow = blueVariant ? 0.367 : 0.342, coilHigh = blueVariant ? 0.456 : 0.424;
  for (const xs of [-1, 1]) for (const zs of [-1, 1]) {
    const x = xs * springX, z = zs * springZ;
    cyl(c.steel, x, coilLow - 0.002, z, 0.026 * sw, 0.004, 'y', 10);
    coil(c.steel, x, (coilLow + coilHigh) / 2, z, 0.024 * sw, 0.0032, coilHigh - coilLow, 4, 24);
    cyl(c.steel, x, coilHigh + 0.002, z, 0.026 * sw, 0.004, 'y', 10);
  }
  roundBoard(c.stage, 0, (stageBottom + stageTop) / 2, 0,
    row.w * 0.89, stageTop - stageBottom, row.d * 0.786, 0.012);

  // Edge fasteners on the fixed ivory deck, kept clear of the spring seats.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const bx = x * (row.w / 2 - 0.075 * sw), bz = z * (row.d / 2 - 0.070 * sd);
    cyl(c.steel, bx, ivoryTop + 0.002, bz, 0.006 * sw, 0.004, 'y', 8);
    box(c.navy, bx, ivoryTop + 0.0042, bz, 0.006 * sw, 0.0013, 0.0015);
  }
  return { sw, sd, stageTop, lowerTop, footX, footZ };
}

function buildControls(row, c, info, blueVariant, labelMaterial) {
  const { sw, sd, lowerTop } = info, shift = blueVariant ? 0.029 : 0;
  // Original ivory dial housing on the near edge.
  roundBoard(c.ivory, 0.34 * sw, 0.360 + shift, 0.294 * sd,
    0.243 * sw, 0.078, 0.126 * sd, 0.008);
  const gaugeX = 0.34 * sw, gaugeY = 0.378 + shift, gaugeZ = 0.376 * sd;
  cyl(c.navy, gaugeX, gaugeY, gaugeZ, 0.0505 * sw, 0.014, 'z', 16);
  cyl(c.ivory, gaugeX, gaugeY, gaugeZ + 0.008, 0.039 * sw, 0.006, 'z', 16);
  // Fine calibration ticks and the original red needle remain on the dial face.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, r = 0.032 * sw;
    const tx = gaugeX + Math.cos(a) * r, ty = gaugeY + Math.sin(a) * r;
    rounded(c.navy, tx, ty, gaugeZ + 0.012, 0.0032 * sw, 0.0018, 0.0018, 0.0006);
  }
  rodBetween(c.red, [gaugeX - 0.002 * sw, gaugeY - 0.004, gaugeZ + 0.014],
    [gaugeX + 0.022 * sw, gaugeY + 0.021, gaugeZ + 0.014], 0.0036 * sw);
  cyl(c.red, gaugeX - 0.002 * sw, gaugeY - 0.004, gaugeZ + 0.015, 0.0045 * sw, 0.002, 'z', 8);

  // Original +x direction arrow, on its small ivory instrument pad.
  const arrowY = 0.3635 + shift, arrowZ = 0.295 * sd;
  roundBoard(c.ivory, -0.026 * sw, arrowY, arrowZ - 0.010,
    0.345 * sw, 0.064, 0.024 * sd, 0.004);
  rounded(c.yellow, -0.0415 * sw, arrowY, arrowZ + 0.004,
    0.247 * sw, 0.017, 0.014 * sd, 0.004);
  triangleHead(c.yellow, 0.063 * sw, 0.126 * sw, 0.339 + shift, 0.388 + shift,
    arrowY, arrowZ + 0.004, 0.014 * sd);

  // Short Korean classroom plaque and paired screw heads on the front edge.
  const plateZ = row.d / 2 - 0.007;
  roundBoard(c.ivory, -0.392 * sw, 0.362 + shift, plateZ - 0.006,
    0.205 * sw, 0.052, 0.012, 0.004);
  decal(labelMaterial, -0.392 * sw, 0.362 + shift, plateZ + 0.0004,
    0.184 * sw, 0.041, '+z');
  for (const x of [-1, 1]) cyl(c.steel, -0.392 * sw + x * 0.091 * sw,
    0.362 + shift, plateZ + 0.001, 0.0032, 0.003, 'z', 8);
}

function buildFrame(cx, cz, width, depth, baseY, topY, levels, c, options = {}) {
  const post = 0.0215, railH = 0.025, xoff = width / 2 - post / 2, zoff = depth / 2 - post / 2;
  const ys = Array.from({ length: levels }, (_, i) => baseY + (topY - baseY) * i / (levels - 1));
  const postMat = options.postMat ?? c.red;
  const railMats = options.railMats || ys.map((_, i) => i === levels - 1 ? postMat : c.ivory);
  const postBottom = ys[0] - railH / 2, postTop = ys.at(-1) + railH / 2;
  for (const x of [-xoff, xoff]) for (const z of [-zoff, zoff]) {
    rounded(postMat, cx + x, (postBottom + postTop) / 2, cz + z,
      post, postTop - postBottom, post, 0.004);
  }
  ys.forEach((y, i) => {
    if (!(options.skipTopRail && i === ys.length - 1)) ring(railMats[i], cx, y, cz, width, railH, depth, post);
  });
  return { ys, xoff, zoff, width, depth, cx, cz };
}

function addFrameBadge(frame, mat, c) {
  const { ys, xoff, zoff, cx, cz } = frame;
  const x = cx - xoff, y = (ys[0] + ys[1]) / 2;
  const faceZ = cz + zoff;
  rounded(c.ivory, x, y, faceZ + 0.0025, 0.034, 0.032, 0.004, 0.002);
  decal(mat, x, y, faceZ + 0.0047, 0.029, 0.027, '+z');
}

function addTowerBracing(frame, c) {
  const { ys, xoff, zoff, cx, cz } = frame;
  for (let i = 0; i < ys.length - 1; i++) for (const side of [-1, 1]) {
    const z = cz + side * (zoff - 0.001);
    rodBetween(c.brass, [cx - xoff, ys[i] + 0.009, z], [cx + xoff, ys[i + 1] - 0.009, z], 0.0072);
    rodBetween(c.brass, [cx + xoff, ys[i] + 0.009, z], [cx - xoff, ys[i + 1] - 0.009, z], 0.0072);
  }
  // Two visible assembly bolts at the front of the lower and upper rail joints.
  for (const y of [ys[0], ys.at(-1)]) for (const x of [-xoff, xoff]) {
    cyl(c.steel, cx + x, y, cz + frame.depth / 2 + 0.002,
      0.0038, 0.0025, 'z', 8);
  }
}

export default async function make(row) {
  const blueVariant = row.short.endsWith('-003');
  const tablePaint = blueVariant ? [23, 88, 161] : [55, 121, 80];
  const materials = [
    { name: 'Original near-black rubber feet', color: rgba([10, 14, 17]) },
    { name: 'Original deep navy support metal', color: rgba([9, 18, 32]) },
    { name: blueVariant ? 'Original blue isolation platform' : 'Original green test platform', color: rgba(tablePaint) },
    { name: 'Original warm ivory rails and instrument housing', color: rgba([255, 239, 188]) },
    { name: 'Original red low-structure frame', color: rgba([204, 39, 30]) },
    { name: 'Original turquoise braced tower', color: rgba([42, 154, 159]) },
    { name: 'Original mustard direction arrow and caps', color: rgba([229, 149, 28]) },
    { name: 'Original brass braces, adjusted for metallic 0.48', color: rgba(shadeMetal([179, 119, 38])) },
    { name: 'Original slate springs and steel fasteners, adjusted for metallic 0.48', color: rgba(shadeMetal([85, 104, 121])) },
    { name: 'Original red gauge needle', color: rgba([204, 39, 30]) },
    { name: 'Korean experiment label', texture: 0, color: [1, 1, 1, 1] },
    { name: 'Red-frame A identifier', texture: 1, color: [1, 1, 1, 1] },
    { name: 'Teal-frame B identifier', texture: 2, color: [1, 1, 1, 1] },
  ];
  const c = { charcoal: 0, navy: 1, stage: 2, ivory: 3, red: 4, teal: 5,
    yellow: 6, brass: 7, steel: 8, needle: 9 };
  const labelTexture0 = await labelTexture([
    { text: '내진 실험', size: 42, color: '#29323a' },
    { text: blueVariant ? '면진 받침 비교' : '구조 흔들림', size: 23, color: '#56483b' },
  ], { width: 320, height: 112, paper: '#fff3d5', border: blueVariant ? '#1758a1' : '#377950', radius: 12, out: [256, 90] });
  const tagA = await labelTexture([{ text: 'A', size: 68, color: '#29323a' }],
    { width: 128, height: 128, paper: '#fff3d5', border: '#cc271e', radius: 14, out: [64, 64] });
  const tagB = await labelTexture([{ text: 'B', size: 68, color: '#29323a' }],
    { width: 128, height: 128, paper: '#fff3d5', border: '#2a9a9f', radius: 14, out: [64, 64] });

  const info = buildSupport(row, c, blueVariant);
  buildControls(row, c, info, blueVariant, 10);

  const sx = row.w / 1.1155, sz = row.d / 0.7886;
  const leftX = -0.252 * sx, rightX = 0.252 * sx, frameZ = -0.0595 * sz;
  const frameW = 0.276 * sx, frameD = 0.267 * sz;
  const deckTop = info.stageTop;
  if (!blueVariant) {
    const low = buildFrame(leftX, frameZ, frameW, frameD, deckTop + 0.0125, 0.8855, 3, c,
      { railMats: [c.ivory, c.ivory, c.red] });
    addFrameBadge(low, 11, c);
    // The yellow roof is a separate original colour layer above the red rim.
    roundBoard(c.yellow, leftX, 0.9125, frameZ, frameW + 0.032 * sx, 0.025, frameD + 0.025 * sz, 0.005);

    const towerLow = deckTop + 0.0125, towerTop = row.h - 0.0395;
    const tower = buildFrame(rightX, frameZ, frameW, frameD, towerLow, towerTop, 4, c,
      { postMat: c.teal, railMats: [c.ivory, c.ivory, c.ivory, c.teal] });
    addTowerBracing(tower, c);
    addFrameBadge(tower, 12, c);
    roundBoard(c.yellow, rightX, row.h - 0.0125, frameZ,
      frameW + 0.034 * sx, 0.025, frameD + 0.024 * sz, 0.005);
  } else {
    const lowBase = deckTop + 0.0125;
    const lowTop = 1.0155;
    const low = buildFrame(leftX, frameZ, frameW, frameD, lowBase, lowTop, 4, c,
      { railMats: [c.ivory, c.ivory, c.ivory, c.red], skipTopRail: true });
    addFrameBadge(low, 11, c);
    roundBoard(c.red, leftX, lowTop, frameZ, frameW, 0.027, frameD, 0.004);

    const towerBase = deckTop + 0.0125, towerTop = row.h - 0.0135;
    const tower = buildFrame(rightX, frameZ, frameW, frameD,
      towerBase, towerTop, 4, c, { postMat: c.teal, railMats: [c.ivory, c.ivory, c.ivory, c.teal], skipTopRail: true });
    addTowerBracing(tower, c);
    addFrameBadge(tower, 12, c);
    roundBoard(c.teal, rightX, towerTop, frameZ,
      frameW + 0.003 * sx, 0.027, frameD + 0.003 * sz, 0.004);

    // Original dark isolation pads are visible beneath the blue test frames.
    for (const x of [leftX, rightX]) for (const z of [frameZ - frameD * 0.42, frameZ + frameD * 0.42]) {
      rounded(c.charcoal, x, deckTop + 0.004, z, 0.054 * sx, 0.008, 0.054 * sz, 0.003);
    }
  }

  return { materials, textures: [labelTexture0, tagA, tagB], bake: { strength: 0.12 } };
}
