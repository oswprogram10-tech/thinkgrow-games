// Shared school-bus refinements for the six original V96 bus models.
// Keep the original silhouette and its original per-variant paint, cream roof,
// blue windows, dark chassis and lamp colours; details are additions to that layout.
import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgb = (r, g, b) => [r / 255, g / 255, b / 255, 1];

const BODY_COLOURS = {
  blue: [115, 152, 164],
  pink: [175, 128, 147],
  green: [139, 157, 101],
};

const MAT = {
  body: 0,
  cream: 1,
  chassis: 2,
  trim: 3,
  wheel: 4,
  glass: 5,
  windscreen: 6,
  tail: 7,
  lamp: 8,
  label: 9,
};

function variantFrom(short) {
  return Number(short.match(/-(00[123])-v1$/)?.[1] || '001') - 1;
}

function bodyTone(short) {
  if (short.includes('-003-v1')) return BODY_COLOURS.pink;
  if (short.includes('-002-v1')) return BODY_COLOURS.green;
  return BODY_COLOURS.blue;
}

function simpleBox(material, x, y, z, w, h, d) {
  return box(material, x, y, z, w, h, d);
}

function createWheel(xSign, z, W) {
  const x = xSign * (W / 2 - 0.08);
  cylinder(MAT.chassis, x, 0.18, z, 0.18, 0.16, { axis: 'x', seg: 20, bevel: 0.012, res: 0.1 });

  // The visible ring and hub are nested inside the tyre's original charcoal outline.
  for (const side of [-1, 1]) {
    const faceX = xSign * (W / 2 - 0.018);
    cylinder(MAT.trim, faceX, 0.18, z, 0.132, 0.012, { axis: 'x', seg: 20, bevel: 0.004 });
    cylinder(MAT.wheel, xSign * (W / 2 - 0.025), 0.18, z, 0.085, 0.018, { axis: 'x', seg: 16, bevel: 0.004 });
    const boltX = xSign * (W / 2 - 0.008);
    for (let bolt = 0; bolt < 6; bolt++) {
      const a = (Math.PI * 2 * bolt) / 6;
      cylinder(MAT.wheel, boltX, 0.18 + Math.sin(a) * 0.058, z + Math.cos(a) * 0.058, 0.009, 0.006, { axis: 'x', seg: 6 });
    }
  }
}

function makeWindows({ W, D, doubleDeck, doorPositions }) {
  const count = 4;
  const first = -D / 2 + 0.82;
  const last = D / 2 - 0.66;
  const zPositions = Array.from({ length: count }, (_, i) => first + (last - first) * i / (count - 1));
  const rows = doubleDeck
    ? [{ y: 1.06, h: 0.48 }, { y: 1.85, h: 0.48 }]
    : [{ y: 1.12, h: 0.46 }];

  for (const side of [-1, 1]) {
    for (const row of rows) for (const z of zPositions) {
      // Passenger doors replace solid side-panel space; keep window rhythm clear of them.
      if (side > 0 && doorPositions.some((door) => Math.abs(door - z) < 0.31)) continue;
      const outerX = side * (W / 2 - 0.035);
      const innerX = side * (W / 2 - 0.022);
      simpleBox(MAT.trim, outerX, row.y, z, 0.026, row.h + 0.055, 0.435);
      simpleBox(MAT.glass, innerX, row.y, z, 0.014, row.h, 0.374);
      // A restrained upright divider adds the original bus-window rhythm at a glance.
      simpleBox(MAT.cream, innerX + side * 0.008, row.y, z, 0.006, row.h - 0.035, 0.012);
    }
  }
}

function makeDoors({ W, doubleDeck, doorPositions, bodyBottom }) {
  for (const z of doorPositions) {
    const y = bodyBottom + 0.57;
    const frameX = W / 2 - 0.025;
    const glassX = W / 2 - 0.009;
    simpleBox(MAT.trim, frameX, y, z, 0.032, doubleDeck ? 1.00 : 0.79, 0.43);
    simpleBox(MAT.glass, glassX, y + 0.055, z, 0.013, doubleDeck ? 0.76 : 0.57, 0.35);
    simpleBox(MAT.chassis, glassX + 0.006, y + 0.05, z, 0.006, doubleDeck ? 0.72 : 0.53, 0.012);
    simpleBox(MAT.wheel, W / 2 - 0.006, bodyBottom + 0.29, z + 0.135, 0.015, 0.12, 0.018);
    simpleBox(MAT.cream, W / 2 - 0.007, bodyBottom + 0.075, z, 0.014, 0.025, 0.34);
  }
}

function makeRoofEquipment({ W, H, variant }) {
  const count = variant + 1;
  const spacing = 0.34;
  for (let i = 0; i < count; i++) {
    const z = (i - (count - 1) / 2) * spacing + 0.28;
    const baseY = H - 0.062;
    roundedBox(MAT.wheel, 0, baseY, z, Math.min(0.50, W * 0.38), 0.116, 0.34, 0.025, { seg: 1, res: 0.4 });
    simpleBox(MAT.trim, 0, H - 0.019, z, Math.min(0.38, W * 0.29), 0.012, 0.20);
    for (let vent = -1; vent <= 1; vent++) {
      simpleBox(MAT.chassis, vent * 0.075, H - 0.011, z, 0.018, 0.006, 0.15);
    }
    for (const sx of [-1, 1]) {
      simpleBox(MAT.cream, sx * (Math.min(0.50, W * 0.38) / 2 - 0.04), H - 0.033, z, 0.016, 0.012, 0.026);
    }
  }
}

function makeMirrors({ W, H, D }) {
  const mirrorY = H * 0.63;
  for (const side of [-1, 1]) {
    const x = side * (W / 2 - 0.022);
    simpleBox(MAT.trim, x, mirrorY - 0.055, -D / 2 + 0.29, 0.027, 0.028, 0.25);
    simpleBox(MAT.trim, side * (W / 2 - 0.012), mirrorY - 0.005, -D / 2 + 0.19, 0.016, 0.11, 0.12);
    simpleBox(MAT.glass, side * (W / 2 - 0.006), mirrorY, -D / 2 + 0.19, 0.012, 0.075, 0.085);
  }
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const short = row.short || '';
  const doubleDeck = short.includes('doubledecker');
  const variant = variantFrom(short);
  const bodyBottom = 0.38;
  const bodyTop = H - 0.18;
  const bodyHeight = bodyTop - bodyBottom;
  const bodyWidth = W - 0.10;
  const doorPositions = doubleDeck || variant === 0
    ? [-D / 2 + 1.45]
    : [-D / 2 + 1.45, D / 2 - 1.30];

  // Main pastel shell and the original warm ivory roof cap.
  roundedBox(MAT.body, 0, (bodyBottom + bodyTop) / 2, 0, bodyWidth, bodyHeight, D - 0.08, 0.045, { seg: 1, res: 0.38 });
  roundedBox(MAT.cream, 0, H - 0.15, 0, W - 0.12, 0.06, D - 0.16, 0.025, { seg: 1, res: 0.4 });

  // Continuous dark underframe, softened bumpers, and the original four-wheel arrangement.
  roundedBox(MAT.chassis, 0, 0.31, 0, W - 0.18, 0.16, D - 0.62, 0.035, { seg: 1, res: 0.3 });
  for (const sign of [-1, 1]) {
    simpleBox(MAT.wheel, 0, 0.46, sign * (D / 2 - 0.035), W - 0.19, 0.09, 0.07);
    simpleBox(MAT.cream, 0, 0.50, sign * (D / 2 - 0.075), W - 0.26, 0.018, 0.012);
  }
  const wheelZ = D / 2 - 0.72;
  for (const z of [-wheelZ, wheelZ]) for (const side of [-1, 1]) createWheel(side, z, W);

  // Side sills, divided windows, passenger doors, and mirror housings.
  for (const side of [-1, 1]) {
    simpleBox(MAT.trim, side * (W / 2 - 0.024), 0.56, 0, 0.025, 0.026, D - 0.30);
    simpleBox(MAT.cream, side * (W / 2 - 0.022), 0.595, 0, 0.012, 0.012, D - 0.38);
  }
  makeWindows({ W, D, doubleDeck, doorPositions });
  makeDoors({ W, doubleDeck, doorPositions, bodyBottom });
  makeMirrors({ W, H, D });

  // Front windscreen and destination board are at the same end as the source model.
  const frontZ = -D / 2;
  const screenY = doubleDeck ? 1.37 : 1.12;
  const screenH = doubleDeck ? 0.58 : 0.49;
  roundedBox(MAT.trim, 0, screenY, frontZ + 0.067, W * 0.80, screenH + 0.075, 0.035, 0.018, { seg: 1, res: 0.4 });
  roundedBox(MAT.windscreen, 0, screenY, frontZ + 0.089, W * 0.75, screenH, 0.014, 0.014, { seg: 1, res: 0.4 });
  simpleBox(MAT.trim, 0, H - 0.39, frontZ + 0.075, W * 0.43, 0.145, 0.035);
  decal(MAT.label, 0, H - 0.39, frontZ + 0.094, W * 0.39, 0.115, '-z');

  // A neat lower grille, warm headlamps and the source's red tail lamps.
  roundedBox(MAT.trim, 0, 0.57, frontZ + 0.064, W * 0.42, 0.12, 0.03, 0.012, { seg: 1, res: 0.3 });
  for (let i = 0; i < 4; i++) simpleBox(MAT.chassis, 0, 0.535 + i * 0.022, frontZ + 0.045, W * 0.32, 0.008, 0.008);
  for (const side of [-1, 1]) {
    simpleBox(MAT.lamp, side * W * 0.32, 0.57, frontZ + 0.054, 0.15, 0.075, 0.025);
    simpleBox(MAT.tail, side * W * 0.32, 0.57, D / 2 - 0.054, 0.15, 0.075, 0.025);
    simpleBox(MAT.cream, side * W * 0.32, 0.68, D / 2 - 0.052, 0.13, 0.035, 0.022);
    // Small amber side markers between wheel arches.
    simpleBox(MAT.lamp, side * (W / 2 - 0.018), 0.63, 0, 0.014, 0.045, 0.085);
  }
  simpleBox(MAT.cream, 0, 0.57, D / 2 - 0.056, 0.34, 0.10, 0.018);

  // Variant-specific roof equipment count follows the originals: one, two, or three modules.
  makeRoofEquipment({ W, H, variant });

  const labelText = doubleDeck ? '이층버스  순환' : '시내버스  순환';
  const texture = await drawing(
    `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="112"><rect width="360" height="112" rx="18" fill="#daceaf"/><rect x="5" y="5" width="350" height="102" rx="15" fill="none" stroke="#1e2f3a" stroke-width="8"/><text x="180" y="73" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="42" font-weight="bold" fill="#202a32">${labelText}</text></svg>`,
    256,
    80,
  );

  return {
    materials: [
      { name: 'Original pastel body', color: rgb(...bodyTone(short)) },
      { name: 'Original warm ivory roof', color: rgb(218, 206, 175) },
      { name: 'Original dark underframe', color: rgb(32, 42, 50) },
      { name: 'Original dark trim', color: rgb(30, 47, 58) },
      { name: 'Original wheel grey', color: rgb(85, 104, 112) },
      { name: 'Original opaque blue windows', color: rgb(142, 198, 210) },
      { name: 'Original pale windshield', color: rgb(131, 183, 196) },
      { name: 'Original rear lamps', color: rgb(168, 88, 81) },
      { name: 'Original warm lamps', color: rgb(255, 222, 139) },
      { name: 'Korean destination label', texture: 0 },
    ],
    textures: [texture],
  };
}
