// Shared refinement for the six V96 city and double-decker bus variants.
// The source uses vertex colours, so the exact source swatches are kept on the
// same parts: body paint, warm roof, charcoal frame, blue opaque glazing and lamps.
import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgb = (r, g, b) => [r / 255, g / 255, b / 255, 1];
const BODY_COLOURS = { blue: [115, 152, 164], green: [139, 157, 101], pink: [175, 128, 147] };
const MAT = { body: 0, cream: 1, chassis: 2, trim: 3, wheel: 4, glass: 5, windscreen: 6, tail: 7, lamp: 8, label: 9 };

function variantFrom(short) { return Number(short.match(/-(00[123])-v1$/)?.[1] || '001') - 1; }
function bodyTone(short) {
  if (short.includes('-003-v1')) return BODY_COLOURS.pink;
  if (short.includes('-002-v1')) return BODY_COLOURS.green;
  return BODY_COLOURS.blue;
}
const plain = (material, x, y, z, w, h, d, options) => box(material, x, y, z, w, h, d, options);
const soft = (material, x, y, z, w, h, d, r, options = {}) => roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 0.25, ...options });

function makeWheel(side, z, W) {
  // The source tyres sit high in the lower skirt, with roughly half their circle visible.
  const x = side * (W / 2 - 0.08), y = 0.373, tireR = 0.161;
  cylinder(MAT.trim, x, y, z, tireR, 0.16, { axis: 'x', seg: 16, bevel: 0.012, res: 0.12 });
  const faceX = side * (W / 2 - 0.012);
  cylinder(MAT.wheel, faceX, y, z, 0.112, 0.018, { axis: 'x', seg: 14, bevel: 0.006, res: 0.08 });
  cylinder(MAT.trim, side * (W / 2 - 0.006), y, z, 0.044, 0.008, { axis: 'x', seg: 12, bevel: 0.003 });
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    cylinder(MAT.wheel, side * (W / 2 - 0.006), y + Math.sin(a) * 0.073, z + Math.cos(a) * 0.073, 0.009, 0.008, { axis: 'x', seg: 6 });
  }
}

function makeWindows({ W, D, H, doubleDeck, doorPositions, variant }) {
  // Four, five and six panes per side are the source's length variants. The two
  // close-spaced pairs retain the original cheerful window rhythm around doors.
  const count = 4 + variant;
  const first = -D / 2 + 0.80, last = D / 2 - 0.65;
  const positions = Array.from({ length: count }, (_, i) => first + (last - first) * i / (count - 1));
  const rows = doubleDeck ? [{ y: 1.16, h: 0.46 }, { y: 1.84, h: 0.46 }] : [{ y: 1.18, h: 0.46 }];
  for (const side of [-1, 1]) for (const row of rows) for (const z of positions) {
    if (side > 0 && doorPositions.some((door) => Math.abs(door - z) < 0.34)) continue;
    const frameX = side * (W / 2 - 0.078), glassX = side * (W / 2 - 0.052), paneW = Math.min(0.31, (last - first) / (count - 1) * 0.58);
    plain(MAT.trim, frameX, row.y, z, 0.045, row.h + 0.055, paneW + 0.05);
    plain(MAT.glass, glassX, row.y, z, 0.014, row.h, paneW);
    // A short central gasket makes each opaque pane read as a fitted bus window.
    plain(MAT.trim, side * (W / 2 - 0.041), row.y, z, 0.008, row.h - 0.07, 0.012);
  }
}

function makeDoor(W, z, H, doubleDeck, bodyBottom) {
  const doorH = doubleDeck ? 0.93 : 0.78, bottom = bodyBottom + 0.025, y = bottom + doorH / 2;
  const frameX = W / 2 - 0.078, glassX = W / 2 - 0.048, width = 0.47;
  plain(MAT.trim, frameX, y, z, 0.05, doorH + 0.06, width + 0.05);
  for (const dz of [-0.115, 0.115]) plain(MAT.glass, glassX, y + 0.025, z + dz, 0.014, doorH - 0.11, 0.19);
  plain(MAT.chassis, W / 2 - 0.039, y + 0.025, z, 0.012, doorH - 0.11, 0.018);
  // Hinges, paired grab handles and a warm step under each leaf.
  for (const dz of [-0.19, 0.19]) cylinder(MAT.wheel, W / 2 - 0.031, bottom + 0.10, z + dz, 0.018, 0.012, { axis: 'x', seg: 8, bevel: 0.002 });
  for (const dz of [-0.115, 0.115]) cylinder(MAT.wheel, W / 2 - 0.032, y + 0.02, z + dz, 0.012, 0.014, { axis: 'x', seg: 8, bevel: 0.002 });
  soft(MAT.cream, W / 2 - 0.046, bottom + 0.025, z, 0.025, 0.05, width - 0.04, 0.006, { res: 0.2 });
}

function makeRoofEquipment(W, H, variant) {
  const count = variant + 1, width = Math.min(0.44, W * 0.34);
  for (let i = 0; i < count; i++) {
    const z = 0.60 + (i - (count - 1) / 2) * 0.29;
    soft(MAT.wheel, 0, H - 0.08, z, width, 0.16, 0.27, 0.025, { res: 0.2 });
    plain(MAT.trim, 0, H - 0.003, z, width - 0.08, 0.006, 0.17);
    for (const x of [-0.075, 0, 0.075]) plain(MAT.chassis, x, H - 0.007, z, 0.018, 0.008, 0.14);
    for (const x of [-1, 1]) plain(MAT.cream, x * (width / 2 - 0.045), H - 0.018, z, 0.018, 0.012, 0.035);
  }
}

function makeMirrors(W, H, D) {
  const frontZ = -D / 2, mirrorY = Math.min(H - 0.42, H * 0.64);
  for (const side of [-1, 1]) {
    soft(MAT.trim, side * (W / 2 - 0.045), mirrorY - 0.055, frontZ + 0.17, 0.04, 0.035, 0.24, 0.008, { res: 0.2 });
    plain(MAT.trim, side * (W / 2 - 0.032), mirrorY, frontZ + 0.15, 0.035, 0.12, 0.13);
    plain(MAT.glass, side * (W / 2 - 0.010), mirrorY, frontZ + 0.15, 0.014, 0.075, 0.085);
  }
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, short = row.short || '';
  const doubleDeck = short.includes('doubledecker'), variant = variantFrom(short);
  const bodyBottom = 0.49, bodyTop = H - 0.21, frontZ = -D / 2, rearZ = D / 2;
  const doorPositions = variant === 0 ? [frontZ + 0.67] : [frontZ + 0.67, rearZ - 0.76];

  // Source silhouette: a low charcoal skirt, a painted rounded shell and the warm roof slab.
  soft(MAT.chassis, 0, 0.245, 0, W - 0.10, 0.49, D - 0.60, 0.04, { res: 0.42 });
  soft(MAT.body, 0, (bodyBottom + bodyTop) / 2, 0, W - 0.20, bodyTop - bodyBottom, D - 0.06, 0.05, { res: 0.42 });
  const roofFront = frontZ + 0.62, roofBack = rearZ - 0.26;
  soft(MAT.cream, 0, H - 0.175, (roofFront + roofBack) / 2, W - 0.16, 0.07, roofBack - roofFront, 0.025, { res: 0.42 });
  // Full-width end bumpers preserve the source's exact front/back extent.
  soft(MAT.wheel, 0, 0.32, frontZ + 0.035, W - 0.18, 0.16, 0.07, 0.018, { res: 0.3 });
  soft(MAT.wheel, 0, 0.32, rearZ - 0.035, W - 0.18, 0.16, 0.07, 0.018, { res: 0.3 });

  // Side skirts, the four source wheel positions and simple wheel-arch shoulders.
  for (const side of [-1, 1]) {
    plain(MAT.trim, side * (W / 2 - 0.075), 0.56, 0, 0.035, 0.055, D - 0.34);
    plain(MAT.cream, side * (W / 2 - 0.052), 0.605, 0, 0.012, 0.012, D - 0.42);
  }
  const wheelZ = D / 2 - 0.72;
  for (const z of [-wheelZ, wheelZ]) for (const side of [-1, 1]) {
    makeWheel(side, z, W);
    soft(MAT.trim, side * (W / 2 - 0.043), 0.515, z, 0.026, 0.055, 0.39, 0.018, { res: 0.2 });
  }

  makeWindows({ W, D, H, doubleDeck, doorPositions, variant });
  for (const z of doorPositions) makeDoor(W, z, H, doubleDeck, bodyBottom);
  makeMirrors(W, H, D);

  // Driver end is the -z end in the source: framed lower windscreen, upper deck glazing,
  // destination board, grille and warm headlamps. The +z end keeps red tail lamps and a plate.
  const lowerY = doubleDeck ? 1.18 : 1.17, lowerH = doubleDeck ? 0.52 : 0.52;
  // On a -z face the smaller z surface is visible: keep glass ahead of its frame.
  plain(MAT.trim, 0, lowerY, frontZ + 0.045, W * 0.83, lowerH + 0.075, 0.03);
  plain(MAT.windscreen, 0, lowerY, frontZ + 0.021, W * 0.75, lowerH, 0.008);
  if (doubleDeck) {
    plain(MAT.trim, 0, 1.84, frontZ + 0.045, W * 0.70, 0.39, 0.03);
    plain(MAT.windscreen, 0, 1.84, frontZ + 0.021, W * 0.63, 0.32, 0.008);
  }
  const signY = doubleDeck ? H - 0.35 : H - 0.37;
  soft(MAT.trim, 0, signY, frontZ + 0.057, W * 0.47, 0.15, 0.05, 0.012, { res: 0.2 });
  decal(MAT.label, 0, signY, frontZ + 0.012, W * 0.42, 0.112, '-z');
  soft(MAT.trim, 0, 0.52, frontZ + 0.027, W * 0.43, 0.13, 0.03, 0.012, { res: 0.2 });
  for (let i = 0; i < 3; i++) plain(MAT.chassis, 0, 0.49 + i * 0.025, frontZ + 0.010, W * 0.31, 0.008, 0.008);
  for (const side of [-1, 1]) {
    soft(MAT.lamp, side * W * 0.32, 0.63, frontZ + 0.014, 0.15, 0.085, 0.025, 0.012, { res: 0.2 });
    soft(MAT.tail, side * W * 0.32, 0.63, rearZ - 0.014, 0.15, 0.085, 0.025, 0.012, { res: 0.2 });
    plain(MAT.lamp, side * (W / 2 - 0.052), 0.69, 0, 0.014, 0.045, 0.09);
    plain(MAT.cream, side * W * 0.29, 0.74, rearZ - 0.008, 0.13, 0.04, 0.018);
  }
  soft(MAT.cream, 0, 0.63, rearZ - 0.008, 0.34, 0.10, 0.018, 0.012, { res: 0.2 });
  for (const side of [-1, 1]) cylinder(MAT.trim, side * 0.43, 0.64, rearZ - 0.008, 0.012, 0.012, { axis: 'z', seg: 8, bevel: 0.002 });

  makeRoofEquipment(W, H, variant);
  const labelText = doubleDeck ? '이층버스  순환' : '시내버스  순환';
  const texture = await drawing(
    `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="112"><rect width="360" height="112" rx="18" fill="#daceaf"/><rect x="5" y="5" width="350" height="102" rx="15" fill="none" stroke="#1e2f3a" stroke-width="8"/><text x="180" y="73" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="42" font-weight="bold" fill="#202a32">${labelText}</text></svg>`,
    256,
    80,
  );

  return {
    materials: [
      { name: 'Source pastel body paint', color: rgb(...bodyTone(short)) },
      { name: 'Source warm ivory roof and steps', color: rgb(218, 206, 175) },
      { name: 'Source charcoal underframe', color: rgb(32, 42, 50) },
      { name: 'Source dark trim and tyre', color: rgb(30, 47, 58) },
      { name: 'Source wheel grey', color: rgb(85, 104, 112) },
      { name: 'Source opaque blue side glass', color: rgb(142, 198, 210) },
      { name: 'Source pale driver windscreen', color: rgb(131, 183, 196) },
      { name: 'Source red tail lamps', color: rgb(168, 88, 81) },
      { name: 'Source warm headlamps and markers', color: rgb(255, 222, 139) },
      { name: 'Korean route destination label', texture: 0 },
    ],
    textures: [texture],
  };
}
