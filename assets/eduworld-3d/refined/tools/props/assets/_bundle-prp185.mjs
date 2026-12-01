// Refined seated electric scooters and touring motorcycles. The source has a
// steering/headlamp end at -z; that identity is retained while the small parts
// are softened and made readable at room scale.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';
import { rod, cable, torusX, rimX, bolt, sticker, taperedShell } from './_bundle-prp185-geometry.mjs';

const ORIGINAL = {
  'v96-seated-electric-scooter-001-v1': [0.4507857859, 0.5972017646, 0.6444796920],
  'v96-seated-electric-scooter-002-v1': [0.5457244515, 0.6172065735, 0.3967552185],
  'v96-seated-electric-scooter-003-v1': [0.6866853237, 0.5028864741, 0.5775804520],
  'v96-touring-motorcycle-001-v1': [0.4507857859, 0.5972017646, 0.6444796920],
  'v96-touring-motorcycle-002-v1': [0.5457244515, 0.6172065735, 0.3967552185],
  'v96-touring-motorcycle-003-v1': [0.6866853237, 0.5028864741, 0.5775804520],
};

const DARK = [0.1169706658, 0.1844749898, 0.2269658744];
const IVORY = [0.8549926281, 0.8069522381, 0.6866853237];
const TIRE = [0.0395462364, 0.0544802770, 0.0684781671];
const FRAME = [0.3324515224, 0.4072402120, 0.4396571815];
const RIM = [0.3324515224, 0.4072402120, 0.4735314846];
const AMBER = [1, 0.8713670969, 0.5457244515];
const WINDSCREEN = [0.51492, 0.71569, 0.76815];

const BODY = 0, DARK_M = 1, IVORY_M = 2, TIRE_M = 3, FRAME_M = 4, RIM_M = 5;
const AMBER_M = 6, WINDSCREEN_M = 7, SEAM_M = 8, LABEL_M = 9;
const R = 0.1293982699;
const SCOOTER_R = 0.2193982699;
const rbOpt = { seg: 1, res: 0.12, uv: 0.32 };
const rb = (m, x, y, z, w, h, d, r = 0.009, opt = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...rbOpt, ...opt });
const shade = (c, k) => [...c.map((v) => v * k), 1];

async function labelAtlas() {
  const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const ivory = hex(PALETTE.ivory), cream = hex(PALETTE.cream), charcoal = hex(PALETTE.charcoal), mint = hex(PALETTE.mint);
  const text = (x, y, t, size, fill = charcoal) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${fill}">${t}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${ivory}"/>
    <rect x="8" y="8" width="240" height="112" rx="14" fill="${cream}" stroke="${hex(PALETTE.steel)}" stroke-width="4"/>${text(128, 62, '안전 운행', 34)}${text(128, 98, '천천히', 23)}
    <rect x="256" y="8" width="248" height="112" rx="14" fill="${hex(PALETTE.butter)}" stroke="${hex(PALETTE.brass)}" stroke-width="4"/>${text(380, 75, '전동', 42)}
    <rect x="8" y="136" width="240" height="112" rx="14" fill="${ivory}" stroke="${hex(PALETTE.steel)}" stroke-width="4"/>${text(128, 190, '잠금 확인', 31)}${text(128, 225, 'LOCK', 20, hex(PALETTE.clay))}
    <rect x="256" y="136" width="248" height="112" rx="14" fill="${hex(PALETTE.navy)}"/>${text(380, 205, 'ECO', 46, mint)}
    <rect x="8" y="264" width="240" height="112" rx="14" fill="${cream}" stroke="${hex(PALETTE.steel)}" stroke-width="4"/>${text(128, 333, '서울 26', 32)}
    <rect x="256" y="264" width="248" height="112" rx="14" fill="${ivory}" stroke="${hex(PALETTE.steel)}" stroke-width="4"/>${text(380, 333, '투어 184', 31)}
    <rect x="8" y="392" width="496" height="112" rx="14" fill="${hex(PALETTE.peach)}" stroke="${hex(PALETTE.clay)}" stroke-width="4"/>${text(256, 462, '도시 산책', 35)}
  </svg>`, 512, 512);
}

function wheel(materials, z, variant, moto, radius = R) {
  // Source scooter rubber spans radii 0.1726..0.2194 m; retain that full
  // shoulder thickness around the original large, openly spoked wheel.
  const tire = torusX(TIRE_M, 0, radius, z, radius, moto ? 0.021 : 0.024, moto ? 0.015 : 0.0234, 24, 8);
  // Correct the scooter ring's outward winding: the inward-facing surface
  // otherwise disappears from the wheel shoulder in the game's culled view.
  // Preserve the accepted motorcycles' exact existing geometry.
  if (!moto) for (let i = 0; i < tire.indices.length; i += 3) {
    [tire.indices[i + 1], tire.indices[i + 2]] = [tire.indices[i + 2], tire.indices[i + 1]];
  }
  rimX(RIM_M, radius, z, radius - (moto ? 0.025 : 0.042), 0.014, 18);
  const count = moto ? 10 : 8;
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count, rr = radius - (moto ? 0.034 : 0.049);
    rod(RIM_M, [-0.014, radius, z], [0.014, radius + Math.cos(a) * rr, z + Math.sin(a) * rr], 0.0032, 4);
  }
  cylinder(RIM_M, 0, radius, z, moto ? 0.038 : 0.045, moto ? 0.08 : 0.125, { axis: 'x', seg: 8, res: 2 });
  for (const side of [-1, 1]) bolt(RIM_M, side * (moto ? 0.041 : 0.064), radius, z, 'x', 0.007);
  // A few low-poly shoulder marks and a valve cap give the wheels a used, assembled read.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI * 2 / 8, rr = radius - 0.004;
    rod(SEAM_M, [-0.023, radius + rr * Math.cos(a - 0.025), z + rr * Math.sin(a - 0.025)],
      [0.023, radius + rr * Math.cos(a + 0.025), z + rr * Math.sin(a + 0.025)], 0.0015, 4);
  }
  rod(TIRE_M, [0, radius + (radius - 0.04) * 0.707, z + (radius - 0.04) * 0.707],
    [0, radius + (radius - 0.055) * 0.707, z + (radius - 0.055) * 0.707], 0.0028, 5, true);
}

function steering(row, frontZ, handleY, moto) {
  const W = row.w, H = row.h, forkTop = moto ? 0.885 : H - 0.071, stemBottom = R + 0.15;
  for (const x of [-0.04, 0.04]) {
    rod(FRAME_M, [x, R, frontZ], [x, forkTop, frontZ + 0.025], 0.018, 8, true);
    rod(RIM_M, [x, R + 0.026, frontZ + 0.012], [x, R + 0.13, frontZ + 0.055], 0.012, 7);
  }
  rb(BODY, 0, (stemBottom + forkTop) / 2, frontZ, 0.052, forkTop - stemBottom, 0.06, 0.012);
  rod(RIM_M, [0, forkTop - 0.07, frontZ], [0, forkTop - 0.012, frontZ], 0.014, 8, true);
  cylinder(FRAME_M, 0, forkTop - 0.072, frontZ, 0.029, 0.026, { seg: 8, res: 2 });
  bolt(RIM_M, 0.034, forkTop - 0.072, frontZ, 'x', 0.008);
  rod(DARK_M, [-W / 2, handleY, frontZ], [W / 2, handleY, frontZ], 0.021, 10, true);
  for (const side of [-1, 1]) {
    rod(DARK_M, [side * 0.14, handleY, frontZ], [side * (W / 2 - 0.005), handleY, frontZ], 0.021, 8, true);
    cylinder(RIM_M, side * 0.14, handleY, frontZ, 0.0205, 0.008, { axis: 'x', seg: 8, res: 2 });
  }
  // Brake lever and its cable stay on the steering end, not the rear.
  rod(FRAME_M, [-0.14, handleY - 0.008, frontZ - 0.01], [-0.17, handleY - 0.055, frontZ - 0.035], 0.004, 6, true);
  cable(TIRE_M, [[-0.12, handleY - 0.04, frontZ - 0.01], [-0.09, handleY - 0.14, frontZ - 0.055], [-0.07, forkTop - 0.04, frontZ - 0.06]], 0.0028);
  rb(AMBER_M, 0, 0.7194, frontZ - 0.012, 0.16, 0.10, 0.032, 0.011, { seg: 2 });
  sticker(LABEL_M, 1, 0, 0.7194, frontZ - 0.029, 0.12, 0.052, '-z');
  bolt(RIM_M, -0.067, 0.7194, frontZ - 0.03, 'z', 0.005);
  bolt(RIM_M, 0.067, 0.7194, frontZ - 0.03, 'z', 0.005);
  if (!moto) sticker(LABEL_M, 0, 0, H - 0.18, frontZ - 0.032, 0.07, 0.035, '-z');
}

function scooterSteering(row, n, frontZ) {
  const offset = (n - 1) * 0.0175, stemZ = -0.36 - offset, handleY = row.h - 0.021;
  // The wheel is ahead of the leg shield. The visible fork leans towards the
  // saddle; only a short painted stem projects above the original shield.
  for (const x of [-0.04, 0.04]) {
    rod(FRAME_M, [x, SCOOTER_R, frontZ], [x, 0.6994, stemZ], 0.016, 8, true);
    rod(RIM_M, [x, SCOOTER_R + 0.012, frontZ + 0.005], [x, 0.39, frontZ + 0.079], 0.011, 7);
  }
  rod(BODY, [0, 0.70, stemZ], [0, handleY, stemZ + 0.013], 0.025, 8, true);
  cylinder(RIM_M, 0, handleY - 0.03, stemZ + 0.012, 0.028, 0.018, { seg: 8, res: 2 });
  rod(DARK_M, [-row.w / 2, handleY, stemZ + 0.013], [row.w / 2, handleY, stemZ + 0.013], 0.021, 10, true);
  for (const side of [-1, 1]) {
    cylinder(RIM_M, side * 0.14, handleY, stemZ + 0.013, 0.0205, 0.008, { axis: 'x', seg: 8, res: 2 });
    bolt(RIM_M, side * 0.043, SCOOTER_R, frontZ, 'x', 0.008);
  }
  rod(FRAME_M, [-0.14, handleY - 0.012, stemZ], [-0.19, handleY - 0.045, stemZ - 0.017], 0.004, 6, true);
  cable(TIRE_M, [[-0.12, handleY - 0.025, stemZ], [-0.08, 0.80, stemZ - 0.042], [-0.065, 0.68, stemZ - 0.027], [-0.053, 0.44, frontZ + 0.10]], 0.0028);
  rb(AMBER_M, 0, 0.7194, stemZ - 0.011, 0.16, 0.10, 0.032, 0.011, { seg: 2 });
  sticker(LABEL_M, 1, 0, 0.7194, stemZ - 0.028, 0.12, 0.052, '-z');
  for (const x of [-0.067, 0.067]) bolt(RIM_M, x, 0.7194, stemZ - 0.029, 'z', 0.005);
  sticker(LABEL_M, 0, 0, 0.60, -0.351 - offset, 0.11, 0.052, '-z');
}

function scooterBody(row, n, frontZ, rearZ) {
  const W = row.w, H = row.h, D = row.d, offset = (n - 1) * 0.0175;
  // Measured source side profile: low at the footwell, rising into the saddle,
  // with a raked rear and an angled underside exposing the large rear wheel.
  taperedShell(BODY, 0.40, [[-0.17 - offset, 0.32939827], [0.18 - offset, 0.64939827],
    [0.56 - offset, 0.61939827], [0.62 - offset, 0.27939827]], 0.012);
  rb(BODY, 0, 0.56939827, -0.29 - offset, 0.36, 0.40, 0.12, 0.015, { seg: 2, res: 0.13 });
  rb(BODY, 0, 0.26939827, -offset, 0.28, 0.08, 1.05, 0.012);
  // Seat, piping, and a passenger grab seam remain on the dark original top.
  rb(DARK_M, 0, 0.6994, 0.28 - offset, 0.42, 0.08, 0.50, 0.014, { seg: 2, res: 0.12 });
  rod(SEAM_M, [-0.201, 0.739, 0.045 - offset], [-0.201, 0.739, 0.515 - offset], 0.0032, 6);
  rod(SEAM_M, [0.201, 0.739, 0.045 - offset], [0.201, 0.739, 0.515 - offset], 0.0032, 6);
  rod(SEAM_M, [-0.201, 0.739, 0.515 - offset], [0.201, 0.739, 0.515 - offset], 0.0032, 6);
  for (let i = 0; i < 4; i++) rod(SEAM_M, [-0.194, 0.740, 0.10 + i * 0.095 - offset], [-0.18, 0.740, 0.125 + i * 0.095 - offset], 0.0012, 4);
  // Low frame tubes, foot bar, fasteners, and a charge-port cap.
  for (const side of [-1, 1]) {
    cable(SEAM_M, [[side * 0.201, 0.35, -0.12 - offset], [side * 0.201, 0.61, 0.19 - offset], [side * 0.201, 0.588, 0.515 - offset]], 0.002);
    rod(FRAME_M, [side * 0.119, 0.239, frontZ + 0.10], [side * 0.119, 0.239, rearZ - 0.10], 0.008, 6, true);
    for (const z of [0.18, 0.43]) bolt(RIM_M, side * 0.202, 0.35, z - offset, 'x', 0.006);
  }
  cylinder(RIM_M, 0.203, 0.54, 0.27 - offset, 0.024, 0.009, { axis: 'x', seg: 8, res: 2 });
  rod(DARK_M, [0.209, 0.53, 0.27 - offset], [0.209, 0.55, 0.27 - offset], 0.002, 4, true);
  // The stacked ivory equipment bars are the source variant signature.
  const railZ = -0.28 - offset;
  for (let i = 0; i < n; i++) {
    const y = 0.3594 + i * 0.05;
    rb(IVORY_M, 0, y, railZ, 0.30, 0.026, 0.055, 0.007, { res: 2 });
    for (const side of [-1, 1]) bolt(RIM_M, side * 0.126, y + 0.014, railZ, 'y', 0.0055);
  }
  if (n > 1) for (const side of [-1, 1]) rod(FRAME_M, [side * 0.116, 0.335, railZ], [side * 0.116, 0.3594 + (n - 1) * 0.05, railZ], 0.008, 6, true);
  // Rear guard, reflector sticker, and the characteristic deployed kickstand.
  rb(IVORY_M, 0, 0.337, 0.611 - offset, 0.16, 0.035, 0.014, 0.005, { res: 2 });
  sticker(LABEL_M, 2, 0, 0.337, 0.619 - offset, 0.12, 0.026, '+z');
  rod(FRAME_M, [0.0, 0.285, 0.16 - offset], [0.20, 0.025, 0.273 - offset], 0.008, 7, true);
  rb(TIRE_M, 0.20, 0.018, 0.273 - offset, 0.026, 0.022, 0.038, 0.006, { res: 2 });
  bolt(RIM_M, 0.018, 0.285, 0.16 - offset, 'x', 0.008);
  // Short Korean maintenance label on each visible side of the same body panel.
  sticker(LABEL_M, n + 2, 0.201, 0.48, 0.29 - offset, 0.17, 0.075, '+x');
  sticker(LABEL_M, n + 2, -0.201, 0.48, 0.29 - offset, 0.17, 0.075, '-x');
  // A small rear latch is kept within the body envelope.
  rb(DARK_M, 0, 0.48, 0.582 - offset, 0.10, 0.035, 0.014, 0.004, { res: 2 });
  return { W, H, D };
}

function touringBody(row, n, frontZ, rearZ) {
  const W = row.w, D = row.d, H = row.h;
  // Central scooter-like floor and the original touring motorcycle's paired cases.
  rb(BODY, 0, 0.43, 0.02, 0.32, 0.38, 1.12, 0.024, { seg: 2, res: 0.14 });
  rb(BODY, 0, 0.50, -0.32, 0.36, 0.42, 0.16, 0.022, { seg: 2, res: 0.10 });
  for (const side of [-1, 1]) {
    rb(BODY, side * 0.30, 0.47, 0.28, 0.20, 0.38, 0.52, 0.022, { seg: 2, res: 0.11 });
    // Case bands and latches remain on the coloured panniers, never moved to the frame.
    rod(SEAM_M, [side * 0.391, 0.31, 0.055], [side * 0.391, 0.63, 0.055], 0.0025, 5);
    rod(SEAM_M, [side * 0.391, 0.31, 0.505], [side * 0.391, 0.63, 0.505], 0.0025, 5);
    rb(RIM_M, side * 0.392, 0.49, 0.28, 0.006, 0.055, 0.07, 0.003, { res: 2 });
    sticker(LABEL_M, n + 2, side * 0.39, 0.50, 0.28, 0.16, 0.075, side > 0 ? '+x' : '-x');
  }
  rb(DARK_M, 0, 0.6994, 0.22, 0.34, 0.08, 0.50, 0.014, { seg: 2, res: 0.10 });
  rod(SEAM_M, [-0.165, 0.741, -0.015], [-0.165, 0.741, 0.47], 0.0032, 6);
  rod(SEAM_M, [0.165, 0.741, -0.015], [0.165, 0.741, 0.47], 0.0032, 6);
  rod(SEAM_M, [-0.165, 0.741, 0.48], [0.165, 0.741, 0.48], 0.0032, 6);
  // Crash bars, foot pegs, and the rear carrier give this variant its touring identity.
  for (const side of [-1, 1]) {
    rod(FRAME_M, [side * 0.16, 0.27, -0.20], [side * 0.23, 0.30, 0.42], 0.010, 7, true);
    rod(FRAME_M, [side * 0.23, 0.30, 0.42], [side * 0.23, 0.30, 0.56], 0.010, 7, true);
    rod(FRAME_M, [side * 0.20, 0.23, 0.06], [side * 0.25, 0.23, 0.06], 0.009, 6, true);
    cylinder(RIM_M, side * 0.22, 0.23, 0.06, 0.018, 0.009, { axis: 'x', seg: 8, res: 2 });
    for (const z of [0.07, 0.45]) bolt(RIM_M, side * 0.397, 0.36, z, 'x', 0.003);
  }
  rod(FRAME_M, [-0.14, 0.74, 0.53], [0.14, 0.74, 0.53], 0.009, 7, true);
  for (const x of [-0.12, 0.12]) rod(FRAME_M, [x, 0.65, 0.53], [x, 0.74, 0.53], 0.008, 6, true);
  // Rear carrier and a dark tail marker stay on the positive-z rear end.
  rb(FRAME_M, 0, 0.64, 0.555, 0.26, 0.018, 0.09, 0.005, { res: 2 });
  rb(DARK_M, 0, 0.49, rearZ - 0.05, 0.12, 0.055, 0.018, 0.005, { res: 2 });
  sticker(LABEL_M, 2, 0, 0.52, rearZ - 0.061, 0.10, 0.026, '+z');
  // Side charge/fuel plates are printed on the same body-side areas as the original.
  sticker(LABEL_M, n + 2, 0.166, 0.47, -0.31, 0.14, 0.072, '+x');
  sticker(LABEL_M, n + 2, -0.166, 0.47, -0.31, 0.14, 0.072, '-x');
  return { W, D, H };
}

function windshield(row, frontZ) {
  const H = row.h;
  // The original touring windshield is an opaque pale-blue panel rising above the bars.
  rb(WINDSCREEN_M, 0, H - 0.21, frontZ - 0.008, 0.39, 0.42, 0.04, 0.012, { seg: 2, res: 0.10 });
  for (const side of [-1, 1]) {
    rod(FRAME_M, [side * 0.175, 0.735, frontZ - 0.035], [side * 0.175, H - 0.055, frontZ - 0.035], 0.007, 6, true);
    bolt(RIM_M, side * 0.175, 0.75, frontZ - 0.036, 'z', 0.006);
  }
  // A short opaque reflection stripe reads as glass without using transparency.
  const p = decal(LABEL_M, 0, H - 0.18, frontZ - 0.0305, 0.21, 0.018, '-z');
  for (let i = 0; i < p.uvs.length; i += 2) { const u = p.uvs[i]; p.uvs[i] = u; p.uvs[i + 1] = p.uvs[i + 1]; }
}

export default async function make(row) {
  const body = ORIGINAL[row.short];
  if (!body) throw Error('Unknown prp185 original: ' + row.short);
  const moto = row.short.includes('touring-motorcycle');
  const n = Number(row.short.match(/-(00[123])-v1$/)[1]);
  const radius = moto ? R : SCOOTER_R;
  const frontZ = -(row.d / 2 - radius), rearZ = row.d / 2 - radius;
  const handleY = moto ? 0.9294 : row.h - 0.021;
  wheel(null, frontZ, n, moto, radius);
  wheel(null, rearZ, n, moto, radius);
  if (moto) steering(row, frontZ, handleY, moto);
  else scooterSteering(row, n, frontZ);
  if (moto) { touringBody(row, n, frontZ, rearZ); windshield(row, frontZ); }
  else scooterBody(row, n, frontZ, rearZ);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw Error(row.short + ': ' + points + ' points exceeds 6000');
  return {
    materials: [
      { name: 'Original body paint', color: [...body, 1], texture: 0 },
      { name: 'Original dark saddle and controls', color: [...DARK, 1], texture: 2 },
      { name: 'Original ivory equipment', color: [...IVORY, 1], texture: 0 },
      { name: 'Original tire rubber', color: [...TIRE, 1], texture: 2 },
      { name: 'Original frame metal', color: [...FRAME, 1], texture: 1 },
      { name: 'Original wheel alloy', color: [...RIM, 1], texture: 1 },
      { name: 'Original amber lamp', color: [...AMBER, 1] },
      { name: 'Original pale windshield', color: [...WINDSCREEN, 1], texture: 0 },
      { name: 'Recesses and stitched binding', color: shade(DARK, 0.72) },
      { name: 'Korean labels and reflection marks', texture: 3 },
    ],
    textures: [
      await paintTexture(PALETTE.white, { size: 128, seed: 185, chips: 0.999, under: PALETTE.white }),
      await metalTexture(PALETTE.white, { size: 128, seed: 185 }),
      await fabricTexture(PALETTE.white, { size: 128, seed: 185 }),
      await labelAtlas(),
    ],
    bake: { strength: 0.28, far: 0.18 },
  };
}
