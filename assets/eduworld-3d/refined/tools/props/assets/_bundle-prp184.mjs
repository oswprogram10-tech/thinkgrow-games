// prp184: original layouts and per-file COLOR_0 readings, with four shared material textures.
// The source front-direction markers point toward -z. Steering, forks and lamps stay there.
import { roundedBox, cylinder, transform, allParts } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';
import { rod, cable, torusX, rimX, ellipsoid, fender, bolt, sticker } from './_bundle-prp184-geometry.mjs';

// Read independently from each original GLB (white PBR factors; colour lives in COLOR_0).
const ORIGINAL = {
  'v96-standing-kick-scooter-001-v1': { body: [0.4507857859, 0.5972017646, 0.6444796920], dark: [0.1169706658, 0.1844749898, 0.2269658744], cream: [0.8549926281, 0.8069522381, 0.6866853237], tire: [0.0395462364, 0.0544802770, 0.0684781671], frame: [0.3324515224, 0.4072402120, 0.4396571815], rim: [0.3324515224, 0.4072402120, 0.4735314846], lamp: [1, 0.8713670969, 0.5457244515] },
  'v96-standing-kick-scooter-003-v1': { body: [0.6866853237, 0.5028864741, 0.5775804520], dark: [0.1169706658, 0.1844749898, 0.2269658744], cream: [0.8549926281, 0.8069522381, 0.6866853237], tire: [0.0395462364, 0.0544802770, 0.0684781671], frame: [0.3324515224, 0.4072402120, 0.4396571815], rim: [0.3324515224, 0.4072402120, 0.4735314846], lamp: [1, 0.8713670969, 0.5457244515] },
  'v96-standing-kick-scooter-002-v1': { body: [0.5457244515, 0.6172065735, 0.3967552185], dark: [0.1169706658, 0.1844749898, 0.2269658744], cream: [0.8549926281, 0.8069522381, 0.6866853237], tire: [0.0395462364, 0.0544802770, 0.0684781671], frame: [0.3324515224, 0.4072402120, 0.4396571815], rim: [0.3324515224, 0.4072402120, 0.4735314846], lamp: [1, 0.8713670969, 0.5457244515] },
  'v96-stepthrough-motorcycle-001-v1': { body: [0.4507857859, 0.5972017646, 0.6444796920], dark: [0.1169706658, 0.1844749898, 0.2269658744], cream: [0.8549926281, 0.8069522381, 0.6866853237], tire: [0.0395462364, 0.0544802770, 0.0684781671], frame: [0.3324515224, 0.4072402120, 0.4396571815], rim: [0.3324515224, 0.4072402120, 0.4735314846], lamp: [1, 0.8713670969, 0.5457244515] },
  'v96-stepthrough-motorcycle-003-v1': { body: [0.6866853237, 0.5028864741, 0.5775804520], dark: [0.1169706658, 0.1844749898, 0.2269658744], cream: [0.8549926281, 0.8069522381, 0.6866853237], tire: [0.0395462364, 0.0544802770, 0.0684781671], frame: [0.3324515224, 0.4072402120, 0.4396571815], rim: [0.3324515224, 0.4072402120, 0.4735314846], lamp: [1, 0.8713670969, 0.5457244515] },
  'v96-stepthrough-motorcycle-002-v1': { body: [0.5457244515, 0.6172065735, 0.3967552185], dark: [0.1169706658, 0.1844749898, 0.2269658744], cream: [0.8549926281, 0.8069522381, 0.6866853237], tire: [0.0395462364, 0.0544802770, 0.0684781671], frame: [0.3324515224, 0.4072402120, 0.4396571815], rim: [0.3324515224, 0.4072402120, 0.4735314846], lamp: [1, 0.8713670969, 0.5457244515] },
};

const BODY = 0, DARK = 1, CREAM = 2, TIRE = 3, FRAME = 4, RIM = 5, LAMP = 6, SEAM = 7, INK = 8, ATLAS = 9;
const B = 0.1293982699;
const small = { seg: 1, res: 3, uv: 0.32 };
const rb = (m, x, y, z, w, h, d, r = 0.008, opt = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...small, ...opt });
const linear = (c) => c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4;
const tint = (c, neutral) => [...c.map((v, i) => v / linear(neutral[i])), 1];
const rgb = (c) => '#' + c.map((v) => Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, '0')).join('');

async function labelAtlas() {
  const p = PALETTE, hex = (name) => '#' + p[name].map((v) => v.toString(16).padStart(2, '0')).join('');
  const text = (x, y, t, size, fill = hex('charcoal')) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${fill}">${t}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${hex('ivory')}"/>
    <rect x="8" y="8" width="240" height="112" rx="14" fill="${hex('cream')}" stroke="${hex('steel')}" stroke-width="3"/>
    ${text(128, 62, '안전 주행', 36)}${text(128, 98, '보호구 착용', 22)}
    <rect x="256" width="256" height="128" fill="${rgb([1, 0.8713670969, 0.5457244515])}"/>
    ${Array.from({ length: 14 }, (_, i) => `<path d="M${265 + i * 17} 8v112" stroke="${hex('ivory')}" opacity=".24" stroke-width="3"/>`).join('')}
    <path d="M268 20h232M268 106h232" stroke="${hex('ivory')}" stroke-width="5"/>
    <rect x="9" y="138" width="238" height="108" rx="10" fill="${hex('ivory')}" stroke="${hex('steel')}" stroke-width="3"/>
    ${text(128, 176, '서울 26', 24)}${text(128, 224, '가 184', 39)}
    <rect x="256" y="128" width="256" height="128" rx="8" fill="${rgb([0.0395462364, 0.0544802770, 0.0684781671])}"/>
    ${text(338, 213, '18', 68, hex('ivory'))}${text(435, 180, 'ECO', 21, hex('mint'))}
    <rect x="401" y="198" width="72" height="24" rx="3" fill="none" stroke="${hex('mint')}" stroke-width="3"/>
    <path d="M411 204v12m13-12v12m13-12v12m13-12v12" stroke="${hex('mint')}" stroke-width="7"/>
    <rect y="256" width="256" height="128" fill="${hex('cream')}"/>
    ${text(128, 308, '천천히', 36)}${text(128, 346, '도시 산책', 26)}
    <rect x="256" y="256" width="256" height="128" fill="${hex('cream')}"/>
    ${text(384, 306, 'STEP 184', 32)}${text(384, 347, '안전 운행', 27)}
    <rect y="384" width="256" height="128" fill="${hex('clay')}"/>
    ${Array.from({ length: 11 }, (_, i) => `<path d="M${12 + i * 23} 395v105" stroke="${hex('peach')}" opacity=".45" stroke-width="4"/>`).join('')}
    <rect x="256" y="384" width="256" height="128" fill="${hex('ivory')}"/>
    ${text(384, 440, '잠금 확인', 32)}${text(384, 479, 'OPEN • LOCK', 20)}
  </svg>`, 512, 512);
}

function wheels(radius, wheelZ, moto) {
  for (const z of [-wheelZ, wheelZ]) {
    torusX(TIRE, 0, radius, z, radius, 0.024, 0.014);
    rimX(RIM, radius, z, radius - 0.024);
    for (let i = 0; i < (moto ? 12 : 10); i++) {
      const a = i * Math.PI * 2 / (moto ? 12 : 10), r = radius - 0.032;
      rod(RIM, [-0.008, radius, z], [0.012, radius + Math.cos(a) * r, z + Math.sin(a) * r], moto ? 0.003 : 0.0035, 4);
    }
    cylinder(RIM, 0, radius, z, 0.045, 0.125, { axis: 'x', seg: 12, res: 3 });
    for (const side of [-1, 1]) bolt(RIM, side * 0.062, radius, z, 'x', 0.012);
    // Discrete diagonal tread sipes on the round shoulder, never filling the wheel opening.
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, r = radius - 0.002;
      rod(INK, [-0.012, radius + r * Math.cos(a - 0.025), z + r * Math.sin(a - 0.025)],
        [0.012, radius + r * Math.cos(a + 0.025), z + r * Math.sin(a + 0.025)], 0.0016, 4);
    }
    // A valve cap is visible through the spokes.
    rod(TIRE, [0, radius + (radius - 0.039) * 0.707, z + (radius - 0.039) * 0.707],
      [0, radius + (radius - 0.053) * 0.707, z + (radius - 0.053) * 0.707], 0.003, 6, true);
  }
}

function steering(row, offset, radius, wheelZ, moto) {
  const H = row.h, z = -0.36 - offset, forkTop = B + 0.57;
  for (const x of [-0.04, 0.04]) {
    rod(FRAME, [x, radius, -wheelZ], [x, forkTop, -0.39 - offset], 0.025, 10, true);
    rod(RIM, [x, radius + 0.03, -wheelZ + 0.012], [x, radius + 0.16, -wheelZ + 0.06], 0.018, 10);
  }
  // Original coloured upright, now with its telescoping joint visibly connected to the bars.
  rb(BODY, 0, (B + 0.15 + H - 0.071) / 2, z + 0.005, 0.05, H - 0.071 - B - 0.15, 0.06, 0.014);
  rod(RIM, [0, H - 0.12, z], [0, H - 0.021, z], 0.017, 10);
  cylinder(FRAME, 0, H - 0.115, z, 0.033, 0.028, { seg: 10, res: 3 });
  bolt(RIM, 0.035, H - 0.114, z, 'x');
  rod(DARK, [-row.w / 2, H - 0.021, z], [row.w / 2, H - 0.021, z], 0.021, 12, true);
  for (const side of [-1, 1]) {
    const xa = side * 0.145, xb = side * (row.w / 2 - 0.002);
    rod(DARK, [xa, H - 0.021, z], [xb, H - 0.021, z], 0.021, 10, true);
    cylinder(RIM, side * 0.139, H - 0.021, z, 0.0208, 0.009, { axis: 'x', seg: 10, res: 3 });
    for (let j = 0; j < 4; j++) {
      cylinder(SEAM, side * (0.16 + j * 0.016), H - 0.021, z, 0.0209, 0.003, { axis: 'x', seg: 8, caps: false, res: 3 });
    }
  }
  // Brake lever ahead of the left grip, and a cable following the fork.
  cable(FRAME, [[-0.13, H - 0.032, z - 0.009], [-0.15, H - 0.075, z - 0.035], [-0.218, H - 0.065, z - 0.043]], 0.005);
  cable(TIRE, [[-0.12, H - 0.047, z - 0.01], [-0.088, H - 0.18, z - 0.055], [-0.08, forkTop - 0.03, z - 0.06],
    [-0.074, radius + 0.087, -wheelZ + 0.014]], 0.0035);
  rb(DARK, -0.074, radius + 0.066, -wheelZ + 0.014, 0.025, 0.041, 0.046, 0.008);
  rod(FRAME, [-0.074, radius + 0.05, -wheelZ + 0.006], [-0.064, radius + 0.018, -wheelZ + 0.003], 0.006, 8);
  const lampY = moto ? B + 0.59 : H - 0.121;
  rb(LAMP, 0, lampY, z - 0.01, 0.16, 0.10, 0.032, 0.014);
  rb(LAMP, 0, lampY, z - 0.028, 0.133, 0.075, 0.009, 0.009);
  sticker(ATLAS, 1, 0, lampY, z - 0.033, 0.124, 0.064, '-z');
  for (const side of [-1, 1]) bolt(RIM, side * 0.072, lampY, z - 0.028, 'z', 0.0045);
  if (!moto) sticker(ATLAS, 0, 0, H - 0.248, z - 0.026, 0.046, 0.024, '-z');
  rb(DARK, 0, H - 0.014, z + 0.012, 0.077, 0.022, 0.052, 0.008);
  sticker(ATLAS, 3, 0, H - 0.0025, z + 0.012, 0.068, 0.043, 'up');
}

function originalRails(n, offset, moto) {
  for (let i = 0; i < n; i++) {
    const y = B + 0.23 + i * 0.05, z = -0.28 - offset;
    rb(CREAM, 0, y, z, 0.30, 0.026, 0.055, 0.008);
    if (!moto) for (const side of [-1, 1]) bolt(RIM, side * 0.126, y + 0.014, z, 'y', 0.006);
  }
  if (!moto) for (const side of [-1, 1]) {
    rod(FRAME, [side * 0.116, B + 0.18, -0.28 - offset], [side * 0.116, B + 0.24 + (n - 1) * 0.05, -0.28 - offset], 0.009, 6);
  }
}

function stand(offset) {
  rod(FRAME, [0.0, B + 0.14, 0.17 - offset], [0.20, 0.012, 0.273 - offset], 0.009, 8, true);
  rb(TIRE, 0.197, 0.009, 0.273 - offset, 0.03, 0.018, 0.039, 0.006);
  bolt(RIM, 0.017, B + 0.125, 0.18 - offset, 'x', 0.01);
}

function kick(row, n, offset, radius, wheelZ) {
  rb(BODY, 0, B + 0.14, -offset, 0.28, 0.08, 1.05, 0.018, { seg: 2 });
  rb(DARK, 0, B + 0.191, 0.12 - offset, 0.25, 0.022, 0.72, 0.01);
  // Seven shallow anti-slip ribs keep the original dark standing surface.
  for (let i = 0; i < 7; i++) rb(SEAM, 0, B + 0.2025, -0.16 + i * 0.087 - offset, 0.204, 0.002, 0.004, 0.0008);
  for (const side of [-1, 1]) {
    rod(RIM, [side * 0.133, B + 0.14, -0.45 - offset], [side * 0.133, B + 0.14, 0.45 - offset], 0.004, 6);
    for (const z of [-0.45, 0.44]) bolt(RIM, side * 0.112, B + 0.181, z - offset, 'y', 0.007);
  }
  // Rear stomp brake and reflector stay at the end opposite the original steering fork.
  fender(BODY, radius, wheelZ, radius + 0.018, 0.073, -73, 60);
  rb(TIRE, 0, radius * 2 + 0.022, wheelZ - 0.025, 0.063, 0.008, 0.078, 0.007);
  rb(CREAM, 0, B + 0.14, 0.526 - offset, 0.10, 0.032, 0.01, 0.005);
  sticker(ATLAS, 6, 0, B + 0.14, 0.532 - offset, 0.078, 0.023, '+z');
  sticker(ATLAS, 4, 0.141, B + 0.14, 0.04 - offset, 0.16, 0.054, '+x');
  sticker(ATLAS, 4, -0.141, B + 0.14, 0.04 - offset, 0.16, 0.054, '-x');
  // Folding latch, pivot and a short lock instruction on the unchanged stem/deck joint.
  rb(FRAME, 0, B + 0.19, -0.37 - offset, 0.079, 0.046, 0.11, 0.009);
  bolt(RIM, 0.044, B + 0.19, -0.37 - offset, 'x', 0.014);
  rod(DARK, [0.05, B + 0.20, -0.39 - offset], [0.073, B + 0.27, -0.36 - offset], 0.008, 6, true);
  if (n > 1) sticker(ATLAS, 7, 0, B + 0.2435 + (n - 1) * 0.05, -0.28 - offset, 0.09, 0.043, 'up');
}

function motorcycle(row, n, offset, radius, wheelZ) {
  // Match the original lower chassis, side cover, upright leg shield, oval cowling and rear saddle.
  rb(BODY, 0, B + 0.14, -offset, 0.28, 0.08, 1.05, 0.018);
  rb(BODY, 0, B + 0.335, 0.225 - offset, 0.40, 0.37, 0.79, 0.035, { seg: 2 });
  rb(BODY, 0, B + 0.44, -0.29 - offset, 0.36, 0.40, 0.12, 0.025, { seg: 2 });
  ellipsoid(BODY, [0, B + 0.52, -0.07 - offset], [0.22, 0.12, 0.28532]);
  rb(DARK, 0, B + 0.57, 0.28 - offset, 0.42, 0.08, 0.50, 0.024, { seg: 2 });
  // Bound piping and stitching on the existing dark seat, plus a passenger grab strap.
  for (const side of [-1, 1]) {
    rod(SEAM, [side * 0.19, B + 0.588, 0.068 - offset], [side * 0.19, B + 0.588, 0.489 - offset], 0.0035, 6);
    for (let j = 0; j < 5; j++) rod(SEAM, [side * 0.179, B + 0.609, 0.104 + j * 0.072 - offset],
      [side * 0.179, B + 0.609, 0.13 + j * 0.072 - offset], 0.0013, 4);
  }
  rod(SEAM, [-0.187, B + 0.588, 0.505 - offset], [0.187, B + 0.588, 0.505 - offset], 0.0035, 6);
  rb(TIRE, 0, B + 0.612, 0.35 - offset, 0.381, 0.008, 0.026, 0.003);
  // Service-panel outlines, fasteners and compact vents remain on the coloured side covers.
  for (const side of [-1, 1]) {
    const x = side * 0.201;
    cable(SEAM, [[x, B + 0.19, 0.02 - offset], [x, B + 0.43, 0.02 - offset], [x, B + 0.46, 0.09 - offset],
      [x, B + 0.46, 0.48 - offset], [x, B + 0.19, 0.48 - offset]], 0.002);
    for (const z of [0.07, 0.44]) bolt(RIM, side * 0.204, B + 0.20, z - offset, 'x', 0.007);
    bolt(RIM, side * 0.204, B + 0.345, 0.43 - offset, 'x', 0.010);
    rod(INK, [side * 0.208, B + 0.340, 0.43 - offset], [side * 0.208, B + 0.350, 0.43 - offset], 0.0017, 4);
    for (let j = 0; j < 4; j++) rod(DARK, [side * 0.203, B + 0.23 + j * 0.024, 0.27 - offset],
      [side * 0.203, B + 0.23 + j * 0.024, 0.42 - offset], 0.004, 6, true);
    sticker(ATLAS, 5, side * 0.202, B + 0.394, 0.22 - offset, 0.22, 0.092, side > 0 ? '+x' : '-x');
    rod(FRAME, [side * 0.14, B + 0.22, -0.10 - offset], [side * 0.14, B + 0.44, 0.55 - offset], 0.026, 8);
    rb(TIRE, side * 0.173, B + 0.39, -0.01 - offset, 0.041, 0.021, 0.13, 0.008);
  }
  // Original amber headlamp, a discreet rear lamp/plate, a key barrel, fuel cap and brake drum.
  rb(CREAM, 0, B + 0.42, 0.621 - offset, 0.22, 0.078, 0.012, 0.01);
  sticker(ATLAS, 6, 0, B + 0.42, 0.628 - offset, 0.188, 0.052, '+z');
  sticker(ATLAS, 2, 0, B + 0.29, 0.621 - offset, 0.172, 0.092, '+z');
  sticker(ATLAS, 0, 0, B + 0.39, -0.351 - offset, 0.18, 0.10, '-z');
  cylinder(RIM, 0, B + 0.642, -0.07 - offset, 0.027, 0.007, { seg: 12, res: 3 });
  rod(INK, [-0.014, B + 0.646, -0.07 - offset], [0.014, B + 0.646, -0.07 - offset], 0.002, 4);
  cylinder(RIM, 0.091, B + 0.50, -0.228 - offset, 0.013, 0.008, { axis: 'z', seg: 8, res: 3 });
  rod(DARK, [0.089, B + 0.50, -0.219 - offset], [0.089, B + 0.522, -0.205 - offset], 0.003, 4, true);
  cylinder(RIM, 0.033, radius, wheelZ, 0.054, 0.013, { axis: 'x', seg: 16, res: 3 });
  // The rear hub meets a small swingarm under the retained side cover.
  for (const side of [-1, 1]) {
    rod(FRAME, [side * 0.067, radius, wheelZ], [side * 0.125, B + 0.24, 0.30 - offset], 0.013, 8, true);
    bolt(RIM, side * 0.07, radius, wheelZ, 'x', 0.010);
  }
  fender(BODY, radius, -wheelZ, radius + 0.018, 0.078, -48, 61);
}

export default async function make(row) {
  const source = ORIGINAL[row.short];
  if (!source) throw Error('Unknown prp184 original: ' + row.short);
  const moto = row.short.includes('motorcycle'), n = Number(row.short.match(/-(00[123])-v1$/)[1]);
  const offset = (n - 1) * 0.0175, radius = moto ? B + 0.09 : B;
  const wheelZ = row.d / 2 - radius;
  wheels(radius, wheelZ, moto);
  steering(row, offset, radius, wheelZ, moto);
  originalRails(n, offset, moto);
  stand(offset);
  if (moto) motorcycle(row, n, offset, radius, wheelZ);
  else kick(row, n, offset, radius, wheelZ);
  // Prevent a future detail from silently exceeding this bundle's tighter geometry budget.
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw Error(row.short + ': ' + points + ' points exceeds 6000');
  return {
    materials: [
      { name: 'Original body paint', color: tint(source.body, PALETTE.white), texture: 0 },
      { name: 'Original dark deck, saddle and bar', color: tint(source.dark, PALETTE.white), texture: 2 },
      { name: 'Original ivory equipment rails', color: tint(source.cream, PALETTE.white), texture: 0 },
      { name: 'Original tire rubber', color: tint(source.tire, PALETTE.white), texture: 2 },
      { name: 'Original fork and stand metal', color: tint(source.frame, PALETTE.steel), texture: 1 },
      { name: 'Original wheel alloy', color: tint(source.rim, PALETTE.steel), texture: 1 },
      { name: 'Original amber headlamp', color: [...source.lamp, 1] },
      { name: 'Recesses and stitched binding', color: [...source.dark.map((v) => v * 0.72), 1] },
      { name: 'Tread and slots', color: [...source.tire.map((v) => v * 0.65), 1] },
      { name: 'Shared Korean labels and lenses', texture: 3 },
    ],
    textures: [
      await paintTexture(PALETTE.white, { size: 128, seed: 184, chips: 0.997, under: PALETTE.steel }),
      await metalTexture(PALETTE.steel, { size: 128, seed: 184 }),
      await fabricTexture(PALETTE.white, { size: 128, seed: 184 }),
      await labelAtlas(),
    ],
    bake: { strength: 0.24, far: 0.16 },
  };
}
