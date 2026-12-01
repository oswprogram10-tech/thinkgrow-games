// Shared refinement for the airport baggage tug and its baggage trailers.
// The original family is deliberately kept as a compact airport work fleet:
// low dark running gear, a clear painted body, warm equipment panels, and
// simple opaque blue windows.  The three colourways are taken from the source
// meshes rather than borrowed from another variant.
import { roundedBox, cylinder, decal } from '../../kit.mjs';
import { paintTexture, metalTexture, glassTexture, woodTexture, labelTexture } from '../../style.mjs';

const textureSrgb = (c) => c.map((v) => {
  const linear = v / 255;
  return Math.round(255 * (linear <= 0.0031308 ? 12.92 * linear : 1.055 * Math.pow(linear, 1 / 2.4) - 0.055));
});
const BODY = {
  blue: textureSrgb([115, 152, 164]),
  pink: textureSrgb([175, 128, 147]),
  green: textureSrgb([139, 157, 101]),
};
const DARK = textureSrgb([32, 42, 50]);
const FRAME = textureSrgb([30, 47, 58]);
const STEEL = textureSrgb([85, 104, 112]);
const CREAM = [218, 206, 175];
const WINDOW = textureSrgb([142, 198, 210]);
const WOOD = [154, 115, 73];
const DECK_WOOD = textureSrgb(WOOD);
const rgba = (c) => [...c.map((v) => v / 255), 1];

const box = (m, x, y, z, w, h, d, r = 0.015, opts = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { ...opts, seg: 1, res: Math.max(opts.res || 0.40, 0.40) });
const tube = (m, x, y, z, radius, length, axis = 'y', opts = {}) =>
  cylinder(m, x, y, z, radius, length, { ...opts, axis, seg: Math.min(opts.seg || 6, 6), bevel: radius * 0.12, res: Math.max(opts.res || 0.35, 0.35) });

function addWheel(mats, W, z, y, radius, side) {
  const x = side * (W / 2 - 0.065);
  tube(mats.rubber, x, y, z, radius, 0.13, 'x', { seg: 14, bevel: 0.012 });
  tube(mats.metal, x, y, z, radius * 0.52, 0.13, 'x', { seg: 12, bevel: 0.006 });
  tube(mats.rubber, x, y, z, radius * 0.18, 0.13, 'x', { seg: 10, bevel: 0.003 });
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i + Math.PI / 4;
    tube(mats.cream, x, y + Math.cos(a) * radius * 0.30, z + Math.sin(a) * radius * 0.30, radius * 0.055, 0.13, 'x', { seg: 8, bevel: 0.002 });
  }
}

function addTowBar(m, D, y = 0.12) {
  // The original tow point is the very front extent of the catalogue depth.
  tube(m.frame, 0, y, -D / 2 + 0.12, 0.026, 0.24, 'z', { seg: 12, bevel: 0.004 });
  tube(m.metal, 0, y, -D / 2 + 0.035, 0.034, 0.026, 'x', { seg: 12, bevel: 0.004 });
  box(m.frame, 0, y - 0.038, -D / 2 + 0.22, 0.11, 0.045, 0.08, 0.012, { res: 0.2 });
}

async function tug(row) {
  const W = row.w, D = row.d, H = row.h;
  const isPink = row.short.includes('-003-');
  const isGreen = row.short.includes('-002-');
  const bodyColor = isPink ? BODY.pink : isGreen ? BODY.green : BODY.blue;
  const bodySeed = isPink ? 1593 : isGreen ? 1592 : 1591;
  const M = { body: 0, rubber: 1, frame: 2, cream: 3, glass: 4, label: 5, metal: 2 };

  // Exact outer extents are established by the wheel envelopes, front bar and roof.
  const wheelR = 0.158, wheelY = wheelR;
  const wheelFront = -D / 2 + 0.30, wheelRear = D / 2 - 0.36;
  for (const z of [wheelFront, wheelRear]) for (const side of [-1, 1]) addWheel(M, W, z, wheelY, wheelR, side);

  box(M.frame, 0, 0.055, 0, W - 0.10, 0.11, D - 0.12, 0.025, { res: 0.18 });
  box(M.rubber, 0, 0.14, 0, W - 0.13, 0.09, D - 0.22, 0.026, { res: 0.18 });
  box(M.body, 0, 0.355, 0.06, W - 0.15, 0.38, D - 0.27, 0.045, { res: 0.16 });

  // A small front bumper and the original low tow point make the working vehicle read immediately.
  box(M.frame, 0, 0.17, -D / 2 + 0.055, W - 0.12, 0.12, 0.11, 0.025, { res: 0.16 });
  box(M.frame, 0, 0.16, D / 2 - 0.055, W - 0.12, 0.11, 0.11, 0.022, { res: 0.16 });
  addTowBar(M, D, 0.19);
  box(M.cream, -W * 0.27, 0.26, -D / 2 + 0.115, 0.14, 0.075, 0.018, 0.012, { res: 0.2 });
  box(M.cream, W * 0.27, 0.26, -D / 2 + 0.115, 0.14, 0.075, 0.018, 0.012, { res: 0.2 });

  // Driver cab: coloured shell, warm trim, opaque reflective window panes.
  const cabZ = -D * 0.255, cabD = Math.min(0.62, D * 0.36), cabW = W * 0.76;
  const cabBottom = 0.53, cabTop = H - 0.055;
  box(M.body, 0, (cabBottom + cabTop) / 2, cabZ, cabW, cabTop - cabBottom, cabD, 0.035, { res: 0.13 });
  box(M.body, 0, H - 0.025, cabZ, cabW + 0.035, 0.05, cabD + 0.045, 0.016, { res: 0.12 });
  // Front windscreen is on the cab's original forward (-z) face; side panes retain that orientation.
  const frontZ = cabZ - cabD / 2 - 0.035, paneY = 0.84, paneH = Math.min(0.27, H - 0.82);
  box(M.glass, 0, paneY, frontZ, cabW * 0.74, paneH, 0.014, 0.008, { res: 0.2 });
  const rearZ = cabZ + cabD / 2 + 0.035;
  box(M.glass, 0, paneY, rearZ, cabW * 0.72, paneH * 0.9, 0.014, 0.008, { res: 0.2 });
  for (const side of [-1, 1]) box(M.glass, side * (cabW / 2 + 0.008), paneY + 0.01, cabZ, 0.014, paneH * 0.92, cabD * 0.70, 0.007, { res: 0.2 });
  // Cream window seals and a roof lip add a believable layered edge without changing the silhouette.
  box(M.cream, 0, paneY - paneH / 2 - 0.018, frontZ - 0.004, cabW * 0.80, 0.027, 0.018, 0.006, { res: 0.2 });
  box(M.cream, 0, paneY + paneH / 2 + 0.018, frontZ - 0.004, cabW * 0.80, 0.027, 0.018, 0.006, { res: 0.2 });
  for (const side of [-1, 1]) {
    box(M.metal, side * (cabW / 2 + 0.055), 0.83, cabZ + cabD * 0.19, 0.025, 0.025, 0.17, 0.007, { res: 0.2 });
    box(M.metal, side * (cabW / 2 + 0.075), 0.87, cabZ + cabD * 0.19, 0.018, 0.055, 0.018, 0.006, { res: 0.2 });
  }
  // Door seams, latch, and a small airport fleet sticker.
  for (const side of [-1, 1]) {
    box(M.frame, side * (cabW / 2 + 0.012), 0.55, cabZ + cabD * 0.12, 0.012, 0.018, cabD * 0.58, 0.004, { res: 0.3 });
    box(M.metal, side * (cabW / 2 + 0.025), 0.67, cabZ - 0.01, 0.022, 0.018, 0.085, 0.006, { res: 0.3 });
  }
  decal(M.label, W / 2 + 0.002, 0.48, cabZ + 0.01, 0.25, 0.10, '+x');

  // The equipment deck remains a low, open deck as in the source, with its ivory warning bars.
  const stripeCount = isPink ? 3 : isGreen ? 2 : 1;
  const deckStart = cabZ + cabD / 2 + 0.10, deckEnd = D / 2 - 0.18;
  for (let i = 0; i < stripeCount; i++) {
    const z = deckStart + (i + 0.5) * ((deckEnd - deckStart) / stripeCount);
    box(M.cream, 0, 0.555, z, W * 0.46, 0.018, Math.min(0.06, (deckEnd - deckStart) / stripeCount * 0.42), 0.006, { res: 0.25 });
  }
  box(M.frame, 0, 0.52, D / 2 - 0.10, W - 0.18, 0.12, 0.08, 0.018, { res: 0.18 });
  decal(M.label, 0, 0.565, D / 2 - 0.15, 0.22, 0.06, 'up');
  // Variant-specific airport equipment: a multi-bin load deck or a reinforced side rail.
  if (isPink) {
    for (const x of [-W * 0.28, W * 0.28]) box(M.cream, x, 0.63, D * 0.25, 0.16, 0.10, 0.18, 0.018, { res: 0.18 });
    box(M.metal, 0, 0.69, D * 0.25, W * 0.68, 0.018, 0.018, 0.006, { res: 0.25 });
  }
  if (isGreen) {
    for (const side of [-1, 1]) {
      box(M.metal, side * (W / 2 - 0.12), 0.70, (deckStart + deckEnd) / 2, 0.035, 0.34, deckEnd - deckStart, 0.009, { res: 0.2 });
      box(M.metal, side * (W / 2 - 0.12), 0.87, (deckStart + deckEnd) / 2, 0.035, 0.035, deckEnd - deckStart, 0.009, { res: 0.2 });
    }
  }

  const textures = [
    await paintTexture(bodyColor, { seed: bodySeed, chips: 0.998, under: bodyColor }),
    await paintTexture(DARK, { seed: bodySeed + 20, chips: 0.999, under: DARK }),
    await metalTexture(STEEL, { seed: bodySeed + 30, size: 128 }),
    await glassTexture({ tint: WINDOW, curtain: CREAM, seed: bodySeed + 40, size: 128 }),
    await labelTexture([{ text: '공항 운반', size: 34 }, { text: isPink ? 'P-03' : isGreen ? 'G-02' : 'B-01', size: 32, color: '#274957' }], { border: '#d2b36b', out: [192, 96] }),
  ];
  return {
    materials: [
      { name: 'Painted body', texture: 0 },
      { name: 'Rubber and dark chassis', texture: 1 },
      { name: 'Brushed steel', texture: 2 },
      { name: 'Warm ivory details', color: rgba(CREAM) },
      { name: 'Opaque blue windows', texture: 3 },
      { name: 'Fleet label', texture: 4 },
    ],
    textures,
    bake: { far: 0.42, strength: 0.58 },
  };
}

async function trailer(row) {
  const W = row.w, D = row.d, H = row.h;
  const isPink = row.short.includes('-003-');
  const isGreen = row.short.includes('-002-');
  const bodyColor = isPink ? BODY.pink : isGreen ? BODY.green : BODY.blue;
  const bodySeed = isPink ? 2593 : isGreen ? 2592 : 2591;
  const M = { body: 0, rubber: 1, frame: 2, cream: 3, wood: 4, label: 5, metal: 2 };
  const wheelR = 0.15, wheelY = wheelR;
  const wheelFront = -D / 2 + 0.36, wheelRear = D / 2 - 0.34;
  for (const z of [wheelFront, wheelRear]) for (const side of [-1, 1]) addWheel(M, W, z, wheelY, wheelR, side);
  box(M.frame, 0, 0.055, 0.03, W - 0.10, 0.11, D - 0.15, 0.024, { res: 0.18 });
  box(M.rubber, 0, 0.14, 0.03, W - 0.14, 0.09, D - 0.25, 0.024, { res: 0.18 });
  box(M.frame, 0, 0.15, D / 2 - 0.055, W - 0.10, 0.10, 0.11, 0.022, { res: 0.16 });
  addTowBar(M, D, 0.18);
  // Warm wooden load deck; the edge boards are painted in the same original body colour.
  const deckD = D - 0.20, deckZ = 0.035;
  box(M.wood, 0, 0.455, deckZ, W - 0.13, 0.075, deckD, 0.018, { uv: 0.55, res: 0.16 });
  box(M.body, 0, 0.435, -D / 2 + 0.13, W - 0.15, 0.10, 0.11, 0.02, { res: 0.16 });
  box(M.body, 0, 0.435, D / 2 - 0.13, W - 0.15, 0.10, 0.11, 0.02, { res: 0.16 });
  for (const side of [-1, 1]) box(M.body, side * (W / 2 - 0.065), 0.56, deckZ, 0.09, 0.24, deckD, 0.018, { res: 0.15 });

  if (!isPink && !isGreen) {
    // Basic low-sided trailer: the top rail reaches the catalogue height.
    const wallH = H - 0.47;
    for (const side of [-1, 1]) box(M.body, side * (W / 2 - 0.065), 0.47 + wallH / 2, deckZ, 0.09, wallH, deckD, 0.018, { res: 0.15 });
    box(M.body, 0, 0.47 + wallH / 2, D / 2 - 0.12, W - 0.15, wallH, 0.09, 0.018, { res: 0.15 });
    box(M.cream, W / 2 - 0.11, 0.59, -D / 2 + 0.16, 0.024, 0.10, 0.20, 0.006, { res: 0.25 });
    box(M.cream, -W / 2 + 0.11, 0.59, -D / 2 + 0.16, 0.024, 0.10, 0.20, 0.006, { res: 0.25 });
  } else {
    // Tall multi-equipment variants retain the open canopy and four slim supports.
    const railTop = 0.74;
    for (const side of [-1, 1]) box(M.body, side * (W / 2 - 0.065), (0.47 + railTop) / 2, deckZ, 0.09, railTop - 0.47, deckD, 0.018, { res: 0.15 });
    box(M.body, 0, 0.57, D / 2 - 0.12, W - 0.15, 0.20, 0.09, 0.018, { res: 0.15 });
    const postX = W / 2 - 0.14, postZ = D / 2 - 0.22, postBottom = 0.68, postTop = H - 0.065;
    for (const x of [-postX, postX]) for (const z of [-postZ, postZ]) box(M.metal, x, (postBottom + postTop) / 2, z, 0.035, postTop - postBottom, 0.035, 0.009, { res: 0.22 });
    box(M.body, 0, H - 0.04, 0, W - 0.10, 0.08, D - 0.28, 0.016, { res: 0.13 });
    // The pink version keeps the source's pale side panel; the green version reads as an open reinforced frame.
    if (isPink) box(M.cream, W / 2 - 0.018, (0.75 + H - 0.13) / 2, 0, 0.022, H - 0.88, D - 0.50, 0.006, { res: 0.2 });
    if (isGreen) {
      for (const z of [-D * 0.20, D * 0.20]) box(M.metal, -W / 2 + 0.115, 0.78, z, 0.028, 0.48, 0.028, 0.007, { res: 0.2 });
      box(M.metal, 0, 0.78, D / 2 - 0.22, W - 0.28, 0.035, 0.035, 0.008, { res: 0.2 });
    }
    // Two small strapped cases make the open cargo bed useful without obscuring its original layout.
    for (const x of [-W * 0.25, W * 0.25]) {
      box(M.cream, x, 0.59, 0.10, 0.22, 0.16, 0.30, 0.018, { res: 0.16 });
      box(M.metal, x, 0.59, 0.10, 0.025, 0.17, 0.31, 0.005, { res: 0.25 });
      decal(M.label, x, 0.675, 0.10, 0.10, 0.06, 'up');
    }
  }
  decal(M.label, 0, Math.min(H - 0.08, 0.68), D / 2 - 0.054, 0.28, 0.09, '+z');
  decal(M.label, W / 2 + 0.002, 0.61, 0.16, 0.24, 0.09, '+x');

  const textures = [
    await paintTexture(bodyColor, { seed: bodySeed, chips: 0.998, under: bodyColor }),
    await paintTexture(DARK, { seed: bodySeed + 20, chips: 0.999, under: DARK }),
    await metalTexture(STEEL, { seed: bodySeed + 30, size: 128 }),
    await woodTexture({ base: DECK_WOOD, grain: 0.04 }, { seed: bodySeed + 40, size: 256, marks: true }),
    await labelTexture([{ text: '수하물', size: 34 }, { text: isPink ? 'P-03' : isGreen ? 'G-02' : 'B-01', size: 32, color: '#274957' }], { border: '#d2b36b', out: [192, 96] }),
  ];
  return {
    materials: [
      { name: 'Painted trailer body', texture: 0 },
      { name: 'Rubber and dark undercarriage', texture: 1 },
      { name: 'Brushed steel frame', texture: 2 },
      { name: 'Warm ivory details', color: rgba(CREAM) },
      { name: 'Walnut load deck', texture: 3 },
      { name: 'Baggage label', texture: 4 },
    ],
    textures,
    bake: { far: 0.42, strength: 0.58 },
  };
}

export default async function make(row) {
  return row.short.includes('airport-baggage-tug') ? tug(row) : trailer(row);
}
