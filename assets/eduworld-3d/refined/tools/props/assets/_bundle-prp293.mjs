// Three related classroom gear demonstrations. The table, coloured fascia, gear
// order, rack and pinion, and front-facing cranks follow each original model.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const metalRgb = (rgb) => rgb.map((v) => v * (1 - 0.48));
const paintRgb = (rgb) => rgb.map((v) => v * (1 - 0.48));

function boundsOf(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function rounded(material, x, y, z, w, h, d, r = 0.004) {
  return roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 0.8, uv: 0.8 });
}

function cyl(material, x, y, z, radius, length, axis = 'y', seg = 10) {
  return cylinder(material, x, y, z, radius, length, {
    axis, seg: Math.min(seg, 8), bevel: length <= 0.012 ? 0 : Math.min(0.0025, length * 0.12), caps: true, res: 0.24, uv: 0.8,
  });
}

function rodBetween(material, a, b, radius) {
  const v = b.map((n, i) => n - a[i]), length = Math.hypot(...v);
  const p = cyl(material, 0, 0, 0, radius, length, 'y', 8);
  const rx = Math.atan2(v[2], Math.hypot(v[0], v[1]));
  const rz = Math.atan2(-v[0], v[1]);
  transform(p, {
    rotX: rx * 180 / Math.PI,
    rotZ: rz * 180 / Math.PI,
    move: a.map((n, i) => n + v[i] / 2),
  });
  return p;
}

function cog(material, cx, cy, cz, rootRadius, tipRadius, teeth, thickness) {
  const profile = [];
  const shape = [
    [-0.48, rootRadius], [-0.32, rootRadius], [-0.245, tipRadius],
    [0.245, tipRadius], [0.32, rootRadius], [0.48, rootRadius],
  ];
  for (let t = 0; t < teeth; t++) for (const [fraction, radius] of shape) {
    const a = ((t + fraction) / teeth) * Math.PI * 2;
    profile.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius]);
  }

  const P = [], N = [], U = [], I = [];
  const put = (x, y, z, nx, ny, nz, u = 0.5, v = 0.5) => {
    P.push(x, y, z); N.push(nx, ny, nz); U.push(u, v); return P.length / 3 - 1;
  };
  const frontZ = cz + thickness / 2, backZ = cz - thickness / 2;
  const frontCentre = put(cx, cy, frontZ, 0, 0, 1);
  const front = profile.map(([x, y]) => {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
    return put(x, y, frontZ, dx / d * 0.25, dy / d * 0.25, Math.sqrt(1 - 0.25 ** 2),
      (x - cx) / (tipRadius * 2) + 0.5, (y - cy) / (tipRadius * 2) + 0.5);
  });
  for (let i = 0; i < front.length; i++) I.push(frontCentre, front[i], front[(i + 1) % front.length]);

  const backCentre = put(cx, cy, backZ, 0, 0, -1);
  const back = profile.map(([x, y]) => {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
    return put(x, y, backZ, dx / d * 0.25, dy / d * 0.25, -Math.sqrt(1 - 0.25 ** 2),
      (x - cx) / (tipRadius * 2) + 0.5, (y - cy) / (tipRadius * 2) + 0.5);
  });
  for (let i = 0; i < back.length; i++) I.push(backCentre, back[(i + 1) % back.length], back[i]);

  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length;
    I.push(back[i], back[j], front[j], back[i], front[j], front[i]);
  }
  return { material, positions: P, normals: N, uvs: U, indices: I, box: boundsOf(P) };
}

function coneX(material, baseX, tipX, cy, cz, radius, seg = 8) {
  const P = [], N = [], U = [], I = [];
  const push = (p, n) => { P.push(...p); N.push(...n); U.push(p[1], p[2]); };
  const tip = [tipX, cy, cz];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    const p0 = [baseX, cy + Math.cos(a0) * radius, cz + Math.sin(a0) * radius];
    const p1 = [baseX, cy + Math.cos(a1) * radius, cz + Math.sin(a1) * radius];
    const u = p1.map((v, k) => v - p0[k]), v = tip.map((n, k) => n - p0[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n) || 1, normal = n.map((v) => v / len), base = P.length / 3;
    push(p0, normal); push(p1, normal); push(tip, normal); I.push(base, base + 1, base + 2);
  }
  return { material, positions: P, normals: N, uvs: U, indices: I, box: boundsOf(P) };
}

function labelAtlas(variant, fascia) {
  const titles = [
    ['기어 맞물림', '세 기어가 함께 돌아요 · 01'],
    ['큰 기어와 감속', '작은 힘으로 천천히 · 02'],
    ['랙 앤 피니언', '회전이 직선 운동으로 · 03'],
  ];
  const rows = titles.map(([title, subtitle], i) => {
    const y = i * 64, accent = i === variant ? fascia : '#74808a';
    return `<g><rect x="7" y="${y + 4}" width="498" height="56" rx="11" fill="#fff1cf" stroke="${accent}" stroke-width="5"/><circle cx="26" cy="${y + 32}" r="9" fill="${accent}"/><text x="48" y="${y + 39}" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="24" fill="#283747">${title}</text><text x="490" y="${y + 38}" text-anchor="end" font-family="WenQuanYi Zen Hei" font-size="16" fill="#615747">${subtitle}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192"><rect width="512" height="192" fill="#f7ecd1"/>${rows}</svg>`, 512, 192);
}

function makeMaterials(variant) {
  const fascia = [[149, 80, 32], [55, 121, 80], [23, 88, 161]][variant];
  return {
    fasciaRgb: fascia,
    materials: [
      { name: 'Original near-black table foot pads', color: rgba([10, 14, 17]) },
      { name: 'Original variant fascia paint', color: rgba(fascia) },
      { name: 'Original warm ivory tabletop', color: rgba([255, 239, 188]) },
      { name: 'Original dark navy frame and axles', color: rgba([9, 18, 32]) },
      { name: 'Original slate metal, adjusted for metallic 0.48', color: rgba(metalRgb([85, 104, 121])) },
      { name: 'Original brass hardware, adjusted for metallic 0.48', color: rgba(metalRgb([179, 119, 38])) },
      { name: 'Original red learning detail', color: rgba([204, 39, 30]) },
      { name: 'Original teal gear paint, render-matched', color: rgba(paintRgb([42, 154, 159])) },
      { name: 'Original mustard gear paint, render-matched', color: rgba(paintRgb([229, 149, 28])) },
      { name: 'Original green gear paint, render-matched', color: rgba(paintRgb([55, 121, 80])) },
      { name: 'Original blue gear paint, render-matched', color: rgba(paintRgb([23, 88, 161])) },
      { name: 'Korean science labels', texture: 0, color: [1, 1, 1, 1] },
      { name: 'Original dark axle detail', color: rgba([16, 23, 33]) },
      { name: 'Original brick-red gear paint, render-matched', color: rgba(paintRgb([204, 39, 30])) },
    ],
  };
}

function setAtlasCell(part, row) {
  const u0 = 0.018, uw = 0.964, v0 = row / 3 + 0.012, vh = 1 / 3 - 0.024;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = u0 + part.uvs[i] * uw;
    part.uvs[i + 1] = v0 + part.uvs[i + 1] * vh;
  }
}

function table(row, topY, c, atlas, variant) {
  const fasciaH = variant === 1 ? 0.063 : 0.065, fasciaTop = topY - 0.0125, fasciaBottom = fasciaTop - fasciaH;
  const fasciaY = (fasciaTop + fasciaBottom) / 2;
  rounded(c.ivory, 0, topY - 0.006, 0, row.w - 0.025, 0.012, row.d - 0.025, 0.004);
  rounded(c.fascia, 0, fasciaY, 0, row.w, fasciaH, row.d, 0.007);

  const footX = row.w / 2 - 0.054, footZ = row.d / 2 - 0.055;
  const legX = row.w / 2 - 0.057, legZ = row.d / 2 - 0.057;
  const legBottom = 0.04, legTop = fasciaBottom + 0.003;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    rounded(c.foot, x * footX, 0.0275, z * footZ, 0.083, 0.055, 0.085, 0.006);
    rounded(c.dark, x * legX, (legBottom + legTop) / 2, z * legZ,
      0.046, legTop - legBottom, 0.044, 0.005);
    cyl(c.dark, x * legX, legTop - 0.005, z * legZ, 0.026, 0.012, 'y', 8);
  }

  // Small visible fasteners sit on the ivory top, safely inside its edge band.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    cyl(c.steel, x * (row.w / 2 - 0.075), topY + 0.002, z * (row.d / 2 - 0.070), 0.0065, 0.004, 'y', 8);
    cyl(c.dark, x * (row.w / 2 - 0.075), topY + 0.0042, z * (row.d / 2 - 0.070), 0.002, 0.001, 'y', 8);
  }

  // A short, front-facing Korean title plaque, fitted within the original fascia depth.
  const plaqueW = 0.42, plaqueH = 0.05, plaqueD = 0.009;
  rounded(c.ivory, 0, fasciaY, row.d / 2 - plaqueD / 2, plaqueW, plaqueH, plaqueD, 0.005);
  const print = decal(c.print, 0, fasciaY, row.d / 2 + 0.0004, plaqueW - 0.04, plaqueH - 0.009, '+z');
  setAtlasCell(print, variant);
  for (const x of [-1, 1]) cyl(c.brass, x * (plaqueW / 2 - 0.012), fasciaY, row.d / 2 - 0.002, 0.0035, 0.004, 'z', 8);
  return { fasciaY, fasciaBottom, topY };
}

function gantry(row, topY, c, gearY, gearMinX, gearMaxX) {
  const postX = row.w / 2 - 0.055, postZ = -Math.min(0.13, row.d * 0.22);
  for (const x of [-postX, postX]) {
    rounded(c.dark, x, (topY - 0.012 + row.h) / 2, postZ,
      0.046, row.h - topY + 0.012, 0.044, 0.005);
  }
  // The uprights rise above the top beam as in the original height step.
  rounded(c.dark, 0, row.h - 0.086, postZ, 2 * postX + 0.046, 0.044, 0.046, 0.006);
  // Slotted steel fasteners make the gantry joints read as assembled hardware.
  for (const x of [-postX, postX]) {
    box(c.steel, x, row.h - 0.086, postZ + 0.024, 0.012, 0.012, 0.002);
    box(c.axle, x, row.h - 0.086, postZ + 0.0252, 0.006, 0.0015, 0.001);
  }
  const railW = Math.min(row.w - 0.12, Math.max(0.60, gearMaxX - gearMinX + 0.10));
  rounded(c.steel, (gearMinX + gearMaxX) / 2, gearY, postZ + 0.028,
    railW, 0.043, 0.024, 0.005);
}

function gearAssembly(c, spec, rackRailZ = -0.115) {
  const gearZ = 0.04, thickness = 0.05;
  for (const g of spec.gears) {
    c.extraParts.push(cog(g.material, g.x, g.y, gearZ, g.root, g.r, g.teeth, thickness));

    // A substantial brass boss, front washer, dark pin, and four small fixing screws.
    cyl(c.brass, g.x, g.y, gearZ, 0.045, 0.093, 'z', 14);
    cyl(c.steel, g.x, g.y, 0.0915, 0.031, 0.010, 'z', 12);
    cyl(c.axle, g.x, g.y, 0.101, 0.011, 0.012, 'z', 10);
    cyl(c.axle, g.x, g.y, -0.052, 0.010, 0.100, 'z', 10);
    cyl(c.steel, g.x, g.y, -0.077, 0.036, 0.035, 'z', 12);
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      cyl(c.axle, g.x + Math.cos(a) * 0.026, g.y + Math.sin(a) * 0.026, 0.097,
        0.0032, 0.003, 'z', 7);
    }
  }
  void rackRailZ;
}

function crank(c, x, y, rise, gripZ) {
  rodBetween(c.brass, [x, y, 0.098], [x, y + rise, 0.130], 0.0065);
  cyl(c.red, x, y + rise, gripZ, 0.018, 0.070, 'z', 12);
  cyl(c.axle, x, y + rise, gripZ + 0.036, 0.004, 0.003, 'z', 8);
}

function rackAndPinion(row, c, tableInfo) {
  const centerY = 0.755, rackY = 0.572, rackZ = 0.041;
  // End shoes and the separate rail carrier keep the rack suspended at its original level.
  for (const x of [-0.40, 0.40]) {
    rounded(c.dark, x, 0.505, 0.0, 0.075, 0.13, 0.17, 0.008);
    for (const z of [-0.072, 0.072]) cyl(c.steel, x, 0.505, z, 0.006, 0.004, 'z', 8);
  }
  rounded(c.steel, 0, 0.548, rackZ, 0.83, 0.048, 0.055, 0.005);
  rounded(c.brass, 0, rackY, rackZ, 0.79, 0.016, 0.043, 0.003);
  const toothCount = 23, spacing = 0.034;
  for (let i = 0; i < toothCount; i++) {
    const x = (i - (toothCount - 1) / 2) * spacing;
    box(c.brass, x, 0.592, rackZ, 0.021, 0.024, 0.039);
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.14;
    box(c.dark, x, 0.577, rackZ + 0.024, 0.0025, 0.007, 0.002);
  }

  c.extraParts.push(cog(c.redGear, 0, centerY, 0.04, 0.152, 0.1804, 12, 0.05));
  cyl(c.brass, 0, centerY, 0.04, 0.041, 0.093, 'z', 14);
  cyl(c.steel, 0, centerY, 0.0915, 0.029, 0.010, 'z', 12);
  cyl(c.axle, 0, centerY, 0.101, 0.011, 0.012, 'z', 10);
  cyl(c.axle, 0, centerY, -0.052, 0.010, 0.100, 'z', 10);
  cyl(c.steel, 0, centerY, -0.077, 0.035, 0.035, 'z', 12);
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    cyl(c.axle, Math.cos(a) * 0.025, centerY + Math.sin(a) * 0.025, 0.097, 0.0032, 0.003, 'z', 7);
  }

  // The original indicator is a slim shaft and an eight-facet point along +x.
  // Its source bounds are x [-0.32, 0.25], y [.4414, .5086], z [.1664, .2336].
  cyl(c.red, -0.0575, 0.475, 0.2, 0.012, 0.525, 'x', 8);
  c.extraParts.push(coneX(c.red, 0.185, 0.25, 0.475, 0.2, 0.0336, 8));
}

export default async function make(row) {
  const variant = row.short.endsWith('-002') ? 1 : row.short.endsWith('-003') ? 2 : 0;
  const c = {
    foot: 0, fascia: 1, ivory: 2, dark: 3, steel: 4, brass: 5,
    red: 6, teal: 7, orange: 8, green: 9, blue: 10, print: 11, axle: 12, redGear: 13,
    extraParts: [],
  };
  const { materials, fasciaRgb } = makeMaterials(variant);
  const atlas = await labelAtlas(variant, `#${fasciaRgb.map((n) => n.toString(16).padStart(2, '0')).join('')}`);
  const topY = variant === 1 ? 0.39538 : 0.405;
  const tableInfo = table(row, topY, c, atlas, variant);

  if (variant === 0) {
    const gears = [
      { x: -0.24, y: 0.745, r: 0.2003, root: 0.172, teeth: 12, material: c.teal },
      { x: 0.08, y: 0.745, r: 0.142, root: 0.112, teeth: 8, material: c.orange },
      { x: 0.34, y: 0.745, r: 0.1393, root: 0.112, teeth: 8, material: c.redGear },
    ];
    gantry(row, topY, c, 0.745, gears[0].x - gears[0].r, gears.at(-1).x + gears.at(-1).r);
    gearAssembly(c, { gears });
    crank(c, 0.34, 0.745, 0.091, 0.165);
  } else if (variant === 1) {
    const gears = [
      { x: -0.296, y: 0.7273, r: 0.1386, root: 0.1093, teeth: 8, material: c.green },
      { x: -0.0417, y: 0.7273, r: 0.1386, root: 0.1093, teeth: 8, material: c.orange },
      { x: 0.3, y: 0.7273, r: 0.2265, root: 0.1972, teeth: 12, material: c.blue },
    ];
    gantry(row, topY, c, 0.7273, gears[0].x - gears[0].r, gears.at(-1).x + gears.at(-1).r);
    gearAssembly(c, { gears });
    crank(c, 0.2985, 0.7273, 0.150, 0.161);
  } else {
    gantry(row, topY, c, 0.755, -0.415, 0.415);
    rackAndPinion(row, c, tableInfo);
  }

  allParts().push(...c.extraParts);
  return { materials, textures: [atlas], bake: { strength: 0.12 } };
}
