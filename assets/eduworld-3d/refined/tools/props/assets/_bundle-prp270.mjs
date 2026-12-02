import { allParts, box, cylinder, decal, roundedBox, svgTexture } from '../../kit.mjs';

const INK = [0.0212, 0.0296, 0.0369, 1];
const SLATE = [0.0423, 0.0578, 0.0742, 1];
const DEEP_BLUE = [0.0116, 0.0252, 0.0545, 1];
const BRASS = [0.7605, 0.4342, 0.0395, 1];
const BRASS_LIGHT = [0.7305, 0.4564, 0.0648, 1];
const GLOW_AMBER = [1, 0.807, 0.2346, 1];
const GLOW_IVORY = [1, 0.9131, 0.5271, 1];
const LED = [0.9047, 0.956, 1, 1];
const SILVER = [0.6867, 0.7454, 0.7913, 1];
const GREEN = [0.013, 0.0369, 0.0262, 1];
const ACCENT_GREEN = [0.0194, 0.2346, 0.0595, 1];
const ACCENT_RED = [0.6724, 0.0545, 0.0194, 1];

function mat(name, color, texture) {
  return { name, color, ...(texture === undefined ? {} : { texture }) };
}

function rounded(material, x, y, z, w, h, d, r = 0.006, res = 0.08) {
  // The source lamps are low-poly; a coarser face grid keeps the bundle comfortably within its point budget.
  return roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: Math.max(res, 0.28), uv: 0.5 });
}

function post(material, x, y, z, radius, height, { seg = 12, bevel = 0.006, res = 0.18 } = {}) {
  return cylinder(material, x, y, z, radius, height, { seg: Math.min(seg, 6), bevel, res: Math.max(res, 0.4), axis: 'y', caps: true });
}

function faceScrew(material, x, y, z, radius = 0.006) {
  return cylinder(material, x, y, z, radius, 0.006, { seg: 8, axis: 'z', bevel: 0.001, res: 0.02 });
}

function sideScrew(material, x, y, z, radius = 0.0055) {
  return cylinder(material, x, y, z, radius, 0.006, { seg: 8, axis: 'x', bevel: 0.001, res: 0.02 });
}

function taper(material, x, y0, z, r0, r1, height, sides = 10) {
  const P = [], N = [], U = [], I = [], slope = (r0 - r1) / height;
  for (let j = 0; j < 2; j++) {
    const y = y0 + j * height, r = j ? r1 : r0;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = Math.hypot(1, slope);
      P.push(x + r * c, y, z + r * s);
      N.push(c / n, slope / n, s / n);
      U.push(i / sides, j);
    }
  }
  for (let i = 0; i < sides; i++) {
    const a = i, b = i + sides + 1;
    I.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const bottom = P.length / 3;
  P.push(x, y0, z); N.push(0, -1, 0); U.push(0.5, 0.5);
  const top = P.length / 3;
  P.push(x, y0 + height, z); N.push(0, 1, 0); U.push(0.5, 0.5);
  for (let i = 0; i < sides; i++) {
    I.push(bottom, i + 1, i);
    I.push(top, sides + 1 + i, sides + 2 + i);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I };
  allParts().push(part);
  return part;
}

function faceLabel(labelMat, plaqueMat, x, y, z, width = 0.126, height = 0.074) {
  rounded(plaqueMat, x, y, z, width + 0.012, height + 0.012, 0.014, 0.005, 0.04);
  decal(labelMat, x, y, z + 0.0075, width, height, '+z');
  faceScrew(plaqueMat, x - width * 0.43, y - height * 0.41, z + 0.009, 0.0038);
  faceScrew(plaqueMat, x + width * 0.43, y - height * 0.41, z + 0.009, 0.0038);
}

function serviceDetails(iron, brass, labelMat, x, z, y = 0.66) {
  // Recessed-looking access cover, twin hinges, latch and a short service marking.
  rounded(iron, x, y, z, 0.088, 0.19, 0.012, 0.009, 0.045);
  rounded(brass, x + 0.055, y, z + 0.009, 0.014, 0.052, 0.012, 0.004, 0.025);
  for (const dy of [-0.064, 0.064]) {
    rounded(brass, x - 0.049, y + dy, z + 0.008, 0.013, 0.036, 0.01, 0.003, 0.02);
    faceScrew(brass, x + 0.024, y + dy, z + 0.008, 0.004);
  }
  faceLabel(labelMat, brass, x, y - 0.17, z + 0.003, 0.112, 0.055);
  // Two slim ventilation slots in the cover.
  for (let i = 0; i < 3; i++) rounded(brass, x - 0.01, y + 0.034 + i * 0.022, z + 0.008, 0.032, 0.0045, 0.004, 0.002, 0.02);
}

function baseAndPole({ iron, brass, labelMat, green = false, width = 0.21, poleTop = 3.02, poleRadius = 0.043 }) {
  const dark = iron;
  post(dark, 0, 0.032, 0, width, 0.064, { seg: 16, bevel: 0.012, res: 0.025 });
  post(dark, 0, 0.12, 0, width * 0.78, 0.14, { seg: 14, bevel: 0.018, res: 0.035 });
  taper(dark, 0, 0.19, 0, width * 0.39, poleRadius * 1.2, 0.14, 14);
  post(brass, 0, 0.28, 0, poleRadius * 1.48, 0.05, { seg: 12, bevel: 0.004, res: 0.02 });
  post(dark, 0, (poleTop + 0.32) / 2, 0, poleRadius, poleTop - 0.32, { seg: 12, bevel: 0.005, res: 0.26 });
  for (const [y, r, h] of [[1.68, poleRadius * 1.13, 0.055], [poleTop - 0.06, poleRadius * 1.2, 0.075]]) {
    post(brass, 0, y, 0, r, h, { seg: 12, bevel: 0.004, res: 0.025 });
    if (h > 0.06) post(dark, 0, y + 0.045, 0, poleRadius * 0.92, 0.012, { seg: 12, bevel: 0.002, res: 0.02 });
  }
  // Four small cast-bolt heads around the foot ring.
  for (const [x, z] of [[-0.095, -0.095], [0.095, -0.095], [-0.095, 0.095], [0.095, 0.095]]) {
    post(brass, x, 0.064, z, 0.007, 0.009, { seg: 8, bevel: 0.001, res: 0.02 });
  }
  // A small cable saddle on the rear face keeps the service wiring tidy.
  rounded(dark, 0, 1.13, -poleRadius - 0.008, 0.052, 0.08, 0.014, 0.006, 0.04);
  sideScrew(brass, 0.031, 1.13, -poleRadius - 0.009, 0.004);
  serviceDetails(dark, brass, labelMat, 0, poleRadius + 0.007, 0.7);
  return { poleTop, poleRadius };
}

function vintageLantern({ iron, brass, glow, x, y, z, width = 0.17, depth = 0.16, panelScale = 1, finialHeight = 0.15 }) {
  const glassH = 0.21 * panelScale, bodyH = glassH + 0.035;
  const bodyY = y, roofBottom = bodyY + bodyH / 2 + 0.005;
  rounded(iron, x, bodyY, z, width, bodyH, depth, 0.015, 0.035);
  // Four opaque warm light panes sit inside the original dark frame.
  const paneW = width * 0.69, paneH = glassH * 0.72, paneD = depth * 0.69;
  rounded(glow, x, bodyY, z + depth / 2 + 0.0015, paneW, paneH, 0.006, 0.008, 0.035);
  rounded(glow, x, bodyY, z - depth / 2 - 0.0015, paneW, paneH, 0.006, 0.008, 0.035);
  rounded(glow, x + width / 2 + 0.0015, bodyY, z, 0.006, paneH, paneD, 0.008, 0.035);
  rounded(glow, x - width / 2 - 0.0015, bodyY, z, 0.006, paneH, paneD, 0.008, 0.035);
  // Thin brass glazing bars and lower sill.
  rounded(brass, x, bodyY - glassH * 0.46, z + depth / 2 + 0.006, width * 0.79, 0.012, 0.009, 0.003, 0.025);
  rounded(brass, x, bodyY + glassH * 0.46, z + depth / 2 + 0.006, width * 0.79, 0.012, 0.009, 0.003, 0.025);
  rounded(iron, x, roofBottom - 0.004, z, width * 1.14, 0.034, depth * 1.14, 0.008, 0.04);
  taper(iron, x, roofBottom + 0.012, z, Math.max(width, depth) * 0.64, 0.014, 0.115 * panelScale, 8);
  const peakY = roofBottom + 0.127 * panelScale;
  taper(brass, x, peakY, z, 0.014, 0.0015, finialHeight, 8);
  post(brass, x, bodyY - bodyH * 0.56, z, Math.min(width, depth) * 0.27, 0.032, { seg: 10, bevel: 0.004, res: 0.02 });
  // Small pin heads are visible on the lamp's front sill.
  faceScrew(brass, x - width * 0.38, bodyY - glassH * 0.46, z + depth / 2 + 0.012, 0.0038);
  faceScrew(brass, x + width * 0.38, bodyY - glassH * 0.46, z + depth / 2 + 0.012, 0.0038);
  return { bottom: bodyY - bodyH / 2, roofBottom, peakY: peakY + finialHeight };
}

function heritageSingle(row, labelMat) {
  const iron = 0, brass = 1, glow = 2, goldLabel = 3;
  const { poleRadius } = baseAndPole({ iron, brass, labelMat: goldLabel, poleTop: 3.04, poleRadius: 0.041 });
  // Bracket curves forward from the pole to the lantern, as on the original street fitting.
  post(brass, 0, 3.11, 0.012, 0.014, 0.16, { seg: 8, bevel: 0.003, res: 0.025 });
  rounded(brass, 0, 3.17, 0.094, 0.026, 0.028, 0.18, 0.01, 0.035);
  rounded(iron, 0, 3.24, 0.17, 0.022, 0.105, 0.018, 0.008, 0.04);
  rounded(brass, 0, 3.27, 0.176, 0.064, 0.018, 0.03, 0.007, 0.025);
  vintageLantern({ iron, brass, glow, x: 0, y: 3.39, z: 0.17, width: 0.19, depth: 0.18, panelScale: 1, finialHeight: 0.105 });
  // Brass cap rim and two rear hinges make the roof read as a fitted lantern top.
  rounded(brass, 0, 3.49, 0.17, 0.218, 0.016, 0.207, 0.006, 0.035);
  for (const x of [-0.07, 0.07]) rounded(iron, x, 3.53, 0.071, 0.018, 0.05, 0.04, 0.006, 0.025);
}

function modernSolar(row, labelMat) {
  const iron = 0, darkSteel = 1, solar = 2, brass = 3, led = 4, silver = 5, label = 6;
  // Square shoe and slim steel post.
  rounded(iron, 0, 0.033, 0, 0.17, 0.066, 0.17, 0.018, 0.035);
  rounded(darkSteel, 0, 0.082, 0, 0.115, 0.036, 0.115, 0.01, 0.035);
  post(darkSteel, 0, 1.78, 0, 0.044, 3.34, { seg: 12, bevel: 0.005, res: 0.25 });
  for (const [y, r] of [[1.2, 0.053], [2.82, 0.052]]) {
    post(silver, 0, y, 0, r, 0.035, { seg: 12, bevel: 0.004, res: 0.02 });
    post(darkSteel, 0, y + 0.027, 0, 0.045, 0.012, { seg: 12, bevel: 0.002, res: 0.02 });
  }
  serviceDetails(darkSteel, silver, label, 0, 0.052, 0.72);
  // Head is a separate forward-facing LED box; its housing remains graphite like the source.
  rounded(darkSteel, 0, 3.38, 0.065, 0.29, 0.31, 0.24, 0.026, 0.045);
  rounded(silver, 0, 3.22, 0.065, 0.268, 0.025, 0.215, 0.008, 0.035);
  // Cool opaque optical panel with six simple LED cells and a brushed metal border.
  rounded(silver, 0, 3.39, 0.188, 0.236, 0.235, 0.012, 0.014, 0.04);
  rounded(led, 0, 3.39, 0.196, 0.211, 0.204, 0.008, 0.012, 0.035);
  for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++) {
    rounded(led, ix * 0.061, 3.39 + iy * 0.055, 0.201, 0.045, 0.037, 0.003, 0.008, 0.025);
  }
  // Dark, blue-black photovoltaic roof, subtly divided into cell lanes.
  rounded(iron, 0, 3.59, -0.008, 0.275, 0.038, 0.18, 0.012, 0.035);
  rounded(solar, 0, 3.613, -0.008, 0.254, 0.009, 0.159, 0.006, 0.035);
  for (let i = -2; i <= 2; i++) rounded(silver, i * 0.042, 3.619, -0.008, 0.0028, 0.003, 0.146, 0.001, 0.03);
  for (let i = -1; i <= 1; i++) rounded(silver, 0, 3.619, -0.008 + i * 0.038, 0.244, 0.003, 0.0025, 0.001, 0.03);
  // Rear cable gland and a small inspection port on the head.
  rounded(darkSteel, 0, 3.3, -0.066, 0.076, 0.088, 0.035, 0.012, 0.035);
  rounded(silver, 0, 3.3, -0.087, 0.042, 0.048, 0.006, 0.009, 0.025);
  faceScrew(silver, -0.112, 3.23, 0.202, 0.004);
  faceScrew(silver, 0.112, 3.23, 0.202, 0.004);
}

function tripleGlobe(row, labelMat) {
  const iron = 0, brass = 1, glow = 2, label = 3;
  baseAndPole({ iron, brass, labelMat: label, green: true, poleTop: 3.0, poleRadius: 0.043 });
  post(brass, 0, 3.04, 0, 0.073, 0.075, { seg: 12, bevel: 0.009, res: 0.025 });
  // Three short, rounded arms hold the original triangular cluster of lanterns.
  rounded(brass, 0, 3.08, 0, 0.34, 0.038, 0.038, 0.012, 0.04);
  rounded(brass, 0, 3.08, 0.052, 0.038, 0.038, 0.19, 0.012, 0.04);
  const lamps = [
    { x: -0.142, z: -0.04 },
    { x: 0.142, z: -0.04 },
    { x: 0, z: 0.146 },
  ];
  for (const [i, p] of lamps.entries()) {
    const bodyY = 3.275;
    post(brass, p.x, 3.12, p.z, 0.047, 0.065, { seg: 10, bevel: 0.006, res: 0.02 });
    rounded(brass, p.x, bodyY - 0.119, p.z, 0.105, 0.035, 0.105, 0.012, 0.035);
    rounded(glow, p.x, bodyY, p.z, 0.12, 0.23, 0.12, 0.05, 0.035);
    // Warm brass neck band and fine retaining rails around the opal globe.
    rounded(brass, p.x, bodyY - 0.066, p.z, 0.104, 0.016, 0.104, 0.005, 0.03);
    rounded(brass, p.x, bodyY + 0.113, p.z, 0.104, 0.012, 0.104, 0.004, 0.03);
    for (const dx of [-0.055, 0.055]) rounded(brass, p.x + dx, bodyY, p.z, 0.004, 0.19, 0.004, 0.0018, 0.03);
    taper(brass, p.x, 3.387, p.z, 0.033, 0.002, 0.105, 8);
    if (i === 0) faceScrew(brass, p.x, bodyY - 0.126, p.z + 0.055, 0.0035);
  }
  // A central high finial and thin crown line retain the triple-globe park-light profile.
  post(brass, 0, 3.15, -0.018, 0.019, 0.15, { seg: 8, bevel: 0.002, res: 0.025 });
  taper(brass, 0, 3.225, -0.018, 0.015, 0.001, 0.425, 8);
}

function twinHeritage(row, labelMat) {
  const iron = 0, brass = 1, glow = 2, green = 3, red = 4, label = 5, brassLight = 6;
  const poleRadius = 0.044;
  baseAndPole({ iron, brass, labelMat: label, poleTop: 3.08, poleRadius });
  // The source's paired red/green maintenance signal buds remain halfway up the pole.
  for (const sign of [-1, 1]) {
    const x = sign * 0.151;
    rounded(brassLight, sign * 0.105, 2.28, 0, 0.16, 0.024, 0.024, 0.007, 0.035);
    post(green, x, 2.285, 0, 0.042, 0.105, { seg: 10, bevel: 0.008, res: 0.025 });
    rounded(red, x, 2.354, 0, 0.055, 0.034, 0.056, 0.012, 0.025);
    rounded(green, x, 2.39, 0, 0.043, 0.014, 0.044, 0.006, 0.02);
  }
  // Gold crossarm with curved-up brackets and a centre spear, matching the twin silhouette.
  rounded(brass, 0, 3.13, 0.014, 0.46, 0.042, 0.042, 0.014, 0.04);
  for (const sign of [-1, 1]) {
    const x = sign * 0.17;
    post(brass, x, 3.24, 0.012, 0.014, 0.22, { seg: 8, bevel: 0.003, res: 0.03 });
    rounded(brass, x, 3.33, 0.042, 0.027, 0.026, 0.105, 0.01, 0.035);
    vintageLantern({ iron, brass, glow, x, y: 3.43, z: 0.045, width: 0.17, depth: 0.15, panelScale: 0.93, finialHeight: 0.105 });
  }
  post(brass, 0, 3.53, 0.014, 0.023, 0.18, { seg: 10, bevel: 0.004, res: 0.025 });
  taper(brass, 0, 3.62, 0.014, 0.02, 0.001, 0.23, 8);
  rounded(brass, 0, 3.12, 0.014, 0.52, 0.016, 0.06, 0.006, 0.035);
  // More readable fasteners on both lamp brackets.
  for (const x of [-0.17, 0.17]) {
    faceScrew(brass, x, 3.13, 0.041, 0.004);
    sideScrew(brass, x + (x < 0 ? -0.014 : 0.014), 3.13, 0.014, 0.004);
  }
}

function fitToCatalog(row) {
  const parts = allParts();
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], p.positions[i + k]);
      max[k] = Math.max(max[k], p.positions[i + k]);
    }
  }
  const target = [row.w, row.h, row.d], sourceSize = max.map((v, k) => v - min[k]), scale = target.map((v, k) => v / sourceSize[k]);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), mag = Math.hypot(...n) || 1;
      p.positions[i] = (p.positions[i] - min[0]) * scale[0] - row.w / 2;
      p.positions[i + 1] = (p.positions[i + 1] - min[1]) * scale[1];
      p.positions[i + 2] = (p.positions[i + 2] - min[2]) * scale[2] - row.d / 2;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / mag;
    }
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
    }
    p.box = { min: lo, max: hi };
    // Let real decal vertices participate in the size check after they have been fitted.
    if (p.decal) delete p.decal;
  }
}

async function plateTexture(short) {
  const solar = short.includes('003');
  const bg = solar ? '#b9c8d1' : '#e2ae38';
  const fg = solar ? '#17212a' : '#30230c';
  const serial = short.slice(-3);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128" viewBox="0 0 256 128"><rect width="256" height="128" rx="18" fill="${bg}"/><rect x="7" y="7" width="242" height="114" rx="13" fill="none" stroke="${fg}" stroke-width="5"/><text x="128" y="55" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="34" fill="${fg}">가로등 점검</text><text x="128" y="99" text-anchor="middle" font-family="sans-serif" font-size="24" fill="${fg}">EW-${serial} · 안전 확인</text></svg>`;
  return svgTexture(svg, 256, 128);
}

export default async function make(row) {
  const textures = [await plateTexture(row.short)];
  const labelMat = 3;
  let materials;
  if (row.short.endsWith('001')) {
    materials = [mat('original matte street iron', INK), mat('original warm brass', BRASS), mat('original amber lamp glass', GLOW_AMBER), mat('brass service plate print', BRASS, 0)];
    heritageSingle(row, labelMat);
  } else if (row.short.endsWith('003')) {
    materials = [mat('original charcoal shoe', INK), mat('original blue graphite pole and housing', SLATE), mat('original photovoltaic blue-black', DEEP_BLUE), mat('original steel trim', BRASS), mat('original cool LED diffuser', LED), mat('original silver fittings', SILVER), mat('silver service plate print', SILVER, 0)];
    modernSolar(row, 6);
  } else if (row.short.endsWith('004')) {
    materials = [mat('original dark green iron', GREEN), mat('original warm brass', BRASS), mat('original opal globe light', GLOW_IVORY), mat('brass service plate print', BRASS, 0)];
    tripleGlobe(row, labelMat);
  } else if (row.short.endsWith('002')) {
    materials = [mat('original matte street iron', INK), mat('original warm brass', BRASS), mat('original amber lamp glass', GLOW_AMBER), mat('original signal green', ACCENT_GREEN), mat('original signal red', ACCENT_RED), mat('brass service plate print', BRASS, 0), mat('original pale brass signal fittings', BRASS_LIGHT)];
    twinHeritage(row, 5);
  } else throw new Error(`unsupported streetlight: ${row.short}`);
  fitToCatalog(row);
  return { materials, textures, bake: { strength: 0.12 } };
}
