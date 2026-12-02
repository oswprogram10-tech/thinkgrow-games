import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';

const MAT = { BODY: 0, IVORY: 1, NAVY: 2, MIST: 3, STEEL: 4, WATER: 5, HONEY: 6, LABEL: 7, PORCELAIN: 8, CANOPY: 9 };
const SOURCE = {
  green: [55, 121, 80], blue: [23, 88, 161], teal: [42, 154, 159],
  ivory: [231, 220, 194], mist: [188, 208, 208], navy: [9, 18, 32],
  steel: [85, 104, 121], water: [42, 154, 159], honey: [255, 239, 188],
};
const metal = SOURCE.steel.map(v => v * (1 - 0.48));
const porcelain = [164, 156, 138];
const color = rgb => [...rgb.map(v => v / 255), 1];
const opts = { seg: 2, res: 0.24, uv: 0.24 };
const fine = { seg: 1, res: 0.16, uv: 0.18 };
const trim = { seg: 1, res: 1, uv: 0.16 };
const parts = () => allParts();

function rounded(material, x, y, z, w, h, d, r = 0.008, options = fine) {
  return roundedBox(material, x, y, z, w, h, d, r, options);
}

function lathe(material, cx, cz, radius, low, high, profile, segments = 24) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length - 1; j++) {
    const [r0, y0] = profile[j], [r1, y1] = profile[j + 1];
    const len = Math.hypot(r1 - r0, y1 - y0) || 1;
    const nr = (y1 - y0) / len, ny = (r0 - r1) / len, base = P.length / 3;
    for (const [r, y] of [profile[j], profile[j + 1]]) for (let s = 0; s <= segments; s++) {
      const a = s * Math.PI * 2 / segments, c = Math.cos(a), sn = Math.sin(a);
      P.push(cx + r * c, low + y * (high - low), cz + r * sn);
      N.push(nr * c, ny, nr * sn);
      U.push(0.5 + r * c / (radius * 2), 0.5 + r * sn / (radius * 2));
    }
    for (let s = 0; s < segments; s++) {
      const a = base + s, b = a + segments + 1;
      I.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const all = P.length / 3;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < all; i++) for (let k = 0; k < 3; k++) {
    const v = P[i * 3 + k]; min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
  }
  const p = { material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } };
  parts().push(p);
  return p;
}

function basin(material, cx, cz, r, low, high, { segments = 24, oval = 1, floor = MAT.MIST } = {}) {
  const height = high - low;
  const profile = [
    [r * 0.72, 0], [r * 0.79, 0.06], [r * 0.88, 0.30],
    [r * 0.96, 0.70], [r * 0.99, 0.90], [r, 0.96], [r, 0.985],
    [r * 0.86, 0.985], [r * 0.83, 0.94], [r * 0.78, 0.75],
    [r * 0.68, 0.44], [r * 0.59, 0.24], [r * 0.72, 0],
  ].map(([rad, y]) => [rad * oval, y]);
  lathe(material, cx, cz, r, low, high, profile, segments);
  const floorY = low + height * 0.245;
  cylinder(floor, cx, floorY, cz, r * 0.59, 0.003, { seg: segments, res: 1 });
  cylinder(MAT.NAVY, cx, floorY + 0.0022, cz, Math.max(0.007, r * 0.075), 0.002, { seg: 12, res: 1 });
  cylinder(MAT.WATER, cx + r * 0.45, floorY + 0.0025, cz + r * 0.10, r * 0.055, 0.002, { seg: 10, res: 1 });
  return { floorY };
}

function tap(x, bowlTop, z, { height = 0.12, toward = 0.065, lever = 0.035 } = {}) {
  const stemBottom = bowlTop - 0.014;
  const stemTop = bowlTop + height * 0.72;
  cylinder(MAT.STEEL, x, (stemBottom + stemTop) / 2, z, 0.012, stemTop - stemBottom, { seg: 12, res: 1 });
  cylinder(MAT.STEEL, x, stemTop, z + toward * 0.48, 0.010, toward, { axis: 'z', seg: 12, res: 1 });
  cylinder(MAT.STEEL, x, stemTop - 0.018, z + toward, 0.008, 0.036, { seg: 10, res: 1 });
  rounded(MAT.STEEL, x, bowlTop + height - 0.0045, z - lever * 0.5158, 0.032, 0.009, lever, 0.003, trim);
}

async function labelTexture(label) {
  const ink = '#' + PALETTE.charcoal.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect x="3" y="3" width="250" height="122" rx="18" fill="#e7dcc2" stroke="#aebdbb" stroke-width="6"/>
    <path d="M36 79c-3-20 11-33 26-33 16 0 28 12 25 29-2 10-10 19-25 27-14-8-24-14-26-23z" fill="#2a9a9f"/>
    <path d="M61 51v27l13 8" fill="none" stroke="#f3ead7" stroke-width="5" stroke-linecap="round"/>
    <text x="164" y="78" font-family="WenQuanYi Zen Hei" font-size="35" text-anchor="middle" fill="${ink}">${label}</text>
  </svg>`, 256, 128);
}

const materials = [
  { name: 'Source-painted body', color: color(SOURCE.green) },
  { name: 'Source ivory porcelain', color: color(SOURCE.ivory) },
  { name: 'Original blue-black footing and drain', color: color(SOURCE.navy) },
  { name: 'Original pale blue-grey enamel', color: color(SOURCE.mist) },
  { name: 'Original slate metal, calibrated for matte output', color: color(metal) },
  { name: 'Original turquoise water details', color: color(SOURCE.water) },
  { name: 'Original warm indicator detail', color: color(SOURCE.honey) },
  { name: 'Korean water-use plate', texture: 0 },
  { name: 'Porcelain calibrated to the source finish', color: color(porcelain) },
  { name: 'Warm source-ivory canopy', color: color([239, 228, 176]) },
];

function makeDouble(row) {
  const { w: W, d: D, h: H } = row;
  // Keep the narrow, back-shifted square post and two side bowls at their different heights.
  rounded(MAT.NAVY, 0, 0.045, 0, 0.69, 0.09, 0.324, 0.025, opts);
  rounded(MAT.BODY, -0.009, 0.4415, -0.072, 0.15, 0.837, 0.18, 0.022, opts);
  const bowls = [
    { x: -0.35, top: 0.648 },
    { x: 0.35, top: 0.760 },
  ];
  for (const { x, top } of bowls) {
    const sign = Math.sign(x), z = 0.0302, r = 0.15, low = top - 0.088;
    rounded(MAT.BODY, sign * 0.148, low + 0.019, z, 0.155, 0.039, 0.082, 0.012, fine);
    basin(MAT.PORCELAIN, x, z, r, low, top, { segments: 24, floor: MAT.MIST });
    // Slender, source-width metal riser, bent spout and a short top lever.
    tap(x, top, -0.103, { height: 0.138, toward: 0.105, lever: 0.076 });
    for (const dx of [-0.116, 0.116]) {
      cylinder(MAT.STEEL, x + dx, low + 0.043, z, 0.0055, 0.006, { seg: 10, res: 1 });
    }
  }
  // Slim molded collars and a friendly face-side instruction sticker.
  rounded(MAT.BODY, 0, 0.325, 0.020, 0.157, 0.016, 0.012, 0.004, trim);
  decal(MAT.LABEL, -0.009, 0.375, 0.019, 0.104, 0.052, '+z');
  // Four small recessed base screws sit within the original dark plinth.
  for (const x of [-0.275, 0.275]) for (const z of [-0.115, 0.115]) {
    cylinder(MAT.STEEL, x, 0.091, z, 0.007, 0.003, { seg: 10, res: 1 });
  }
  return { materials, details: 'green riser, two ivory basins, slate taps, inner drain dots, mounting arms, base bolts and Korean label' };
}

function makeRefill(row) {
  // Broad floor plate, tall blue column, original cream canopy and forward low pet basin.
  rounded(MAT.NAVY, 0, 0.0475, 0, row.w, 0.095, row.d, 0.028, opts);
  rounded(MAT.BODY, 0, 0.6985, 0.013, 0.296, 1.397, 0.638, 0.025, opts);
  rounded(MAT.CANOPY, 0, 1.4185, -0.1105, 0.38, 0.063, 0.411, 0.018, opts);
  // Canopy seams and inset fasteners remain confined to the cream cap.
  rounded(MAT.MIST, 0, 1.391, 0.092, 0.29, 0.007, 0.004, 0.002, trim);
  for (const x of [-0.158, 0.158]) for (const z of [-0.278, 0.045]) {
    cylinder(MAT.STEEL, x, 1.448, z, 0.0055, 0.004, { seg: 8, res: 1 });
  }
  // Recessed front refill window: dark gasket, ivory instruction panel, two steel rails.
  rounded(MAT.BODY, 0, 1.088, 0.344, 0.198, 0.385, 0.024, 0.012, fine);
  rounded(MAT.NAVY, 0, 1.088, 0.354, 0.198, 0.385, 0.012, 0.010, fine);
  rounded(MAT.IVORY, 0, 1.091, 0.362, 0.158, 0.337, 0.006, 0.006, fine);
  for (const x of [-0.084, 0.084]) rounded(MAT.STEEL, x, 1.09, 0.3665, 0.006, 0.31, 0.003, 0.002, trim);
  // Fountain tap on the upper left of the panel and the push control below it.
  cylinder(MAT.STEEL, -0.066, 1.236, 0.363, 0.012, 0.12, { seg: 12, res: 1 });
  cylinder(MAT.STEEL, -0.036, 1.293, 0.363, 0.010, 0.065, { axis: 'x', seg: 12, res: 1 });
  cylinder(MAT.STEEL, -0.004, 1.276, 0.363, 0.008, 0.036, { seg: 10, res: 1 });
  rounded(MAT.HONEY, 0.052, 0.969, 0.355, 0.035, 0.027, 0.007, 0.009, trim);
  cylinder(MAT.WATER, 0.052, 0.969, 0.360, 0.009, 0.002, { seg: 12, res: 1 });
  // Original side service ledge: slim support, pale enamel top and three drain grooves.
  rounded(MAT.STEEL, 0.156, 0.672, 0.065, 0.12, 0.018, 0.255, 0.006, fine);
  for (const z of [-0.025, 0.045, 0.115]) rounded(MAT.NAVY, 0.156, 0.682, z, 0.08, 0.003, 0.008, 0.001, trim);
  rounded(MAT.STEEL, 0.109, 0.643, 0.065, 0.022, 0.054, 0.025, 0.006, fine);
  // Low front pet bowl, with a pale blue enamel well and a tiny turquoise water bead.
  rounded(MAT.MIST, 0, 0.144, 0.216, 0.26, 0.010, 0.26, 0.003, fine);
  basin(MAT.PORCELAIN, -0.057, 0.22, 0.1649, 0.100, 0.206, { segments: 24, floor: MAT.MIST });
  // Label sits on the lower blue front, separate from the inset refill surround.
  decal(MAT.LABEL, 0, 0.525, 0.333, 0.15, 0.054, '+z');
  for (const x of [-0.172, 0.172]) for (const z of [-0.30, 0.30]) {
    cylinder(MAT.STEEL, x, 0.096, z, 0.007, 0.003, { seg: 10, res: 1 });
  }
  return { materials, details: 'blue refill column, framed inset, upper tap and push button, slotted side shelf, low pet basin, footplate bolts and Korean label' };
}

function annularLip(material, cx, cz, outer, inner, low, high, segments = 32) {
  const profile = [[outer, 0], [outer, 1], [inner, 1], [inner, 0], [outer, 0]];
  return lathe(material, cx, cz, outer, low, high, profile, segments);
}

function makeRound(row) {
  const { w: W, h: H } = row;
  // Octagonal dark plinth, full-diameter turquoise column and generous open porcelain basin.
  cylinder(MAT.NAVY, 0, 0.05, 0, W / 2, 0.10, { seg: 8, bevel: 0.014, res: 1 });
  cylinder(MAT.BODY, 0, 0.6085, 0, 0.178, 1.069, { seg: 20, bevel: 0.008, res: 0.16 });
  basin(MAT.PORCELAIN, 0, 0, 0.2633, 1.069, 1.269, { segments: 32, floor: MAT.MIST });
  annularLip(MAT.MIST, 0, 0, 0.257, 0.222, 1.264, 1.269, 32);
  // Four-sided faucet and control sit on their original offset sides of the bowl.
  cylinder(MAT.STEEL, 0.132, 1.347, 0, 0.016, 0.186, { seg: 12, res: 1 });
  cylinder(MAT.STEEL, 0.096, 1.435, 0, 0.015, 0.072, { axis: 'x', seg: 12, res: 1 });
  cylinder(MAT.STEEL, 0.060, 1.416, 0, 0.010, 0.044, { seg: 10, res: 1 });
  rounded(MAT.STEEL, 0.132, 1.443, -0.012, 0.024, 0.014, 0.038, 0.005, trim);
  cylinder(MAT.WATER, -0.204, 1.267, 0, 0.023, 0.018, { seg: 12, bevel: 0.004, res: 1 });
  // Three narrow front inlays and two rear inlays keep the original sparse striped column.
  for (const x of [-0.12, 0, 0.12]) {
    const z = Math.sqrt(0.178 * 0.178 - x * x);
    rounded(MAT.IVORY, x, 0.565, z - 0.001, 0.009, 0.67, 0.005, 0.002, trim);
  }
  for (const x of [-0.10, 0.10]) {
    const z = -Math.sqrt(0.178 * 0.178 - x * x);
    rounded(MAT.IVORY, x, 0.565, z + 0.001, 0.009, 0.67, 0.005, 0.002, trim);
  }
  // Drain at the bottom of the open bowl, with a small service plate on the front of the stem.
  cylinder(MAT.NAVY, 0, 1.119, 0, 0.015, 0.004, { seg: 14, res: 1 });
  decal(MAT.LABEL, 0, 0.982, 0.178, 0.062, 0.043, '+z');
  for (const x of [-0.235, 0.235]) for (const z of [-0.235, 0.235]) {
    cylinder(MAT.STEEL, x, 0.1015, z, 0.0075, 0.003, { seg: 10, res: 1 });
  }
  return { materials, details: 'teal post, ivory inset stripes, open porcelain bowl and enamel rim, slate bent tap, water control, drain and base bolts' };
}

export default async function make(row) {
  let result;
  if (row.short.endsWith('002')) result = makeDouble(row);
  else if (row.short.endsWith('003')) result = makeRefill(row);
  else if (row.short.endsWith('001')) result = makeRound(row);
  else throw new Error(`Unsupported fountain asset: ${row.short}`);
  const label = row.short.endsWith('003') ? '반려동물 물' : row.short.endsWith('001') ? '공원 식수' : '식수대';
  const body = row.short.endsWith('003') ? [28, 108, 199] : row.short.endsWith('001') ? [69, 175, 177] : SOURCE.green;
  const modelMaterials = result.materials.map(m => ({ ...m }));
  modelMaterials[MAT.BODY] = { ...modelMaterials[MAT.BODY], color: color(body) };
  return { materials: modelMaterials, textures: [await labelTexture(label)], bake: { strength: 0.12 } };
}
