import { roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, labelTexture } from '../../style.mjs';

// The originals use baked vertex colours rather than material colours.  These are the
// sampled face colours, kept as the base of the refined textures so that each variant
// remains recognisable in the library.
// COLOR_0 in the source GLBs is linear.  Convert it to texture sRGB so the game
// loader displays the same value rather than making textured replacements too dark.
const linearToSrgb = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255;
const srgb = (c) => c.map(linearToSrgb);
const WOOD = srgb([0.6308, 0.4564, 0.2747]);
const RISER_SURFACES = [
  srgb([0.4735, 0.5972, 0.6376]), // 기본 균형형: blue
  srgb([0.6724, 0.5029, 0.5711]), // 다단·모듈형: pink
  srgb([0.5333, 0.5972, 0.3916]), // 보강·분할형: green
];
const RACK_IVORY = srgb([0.8388, 0.7835, 0.6654]);
const rgba = (c) => [...c.map((v) => v / 255), 1];
const isMulti = (row) => row.name.includes('다단');
const isReinforced = (row) => row.name.includes('보강');

function bolt(material, x, y, z, { axis = 'z', radius = 0.008, length = 0.006 } = {}) {
  cylinder(material, x, y, z, radius, length, { axis, seg: 8, bevel: 0.0015, res: 0.04 });
}

function riserSteps(row) {
  if (isMulti(row)) return 4;
  if (isReinforced(row)) return 3;
  return 2;
}

async function makeRiser(row) {
  const W = row.w, D = row.d, H = row.h;
  const steps = riserSteps(row), tread = D / steps, rise = 0.18, cap = 0.028;
  const STRUCTURE = 0, SURFACE = 1, METAL = 2, LABEL = 3, RUBBER = 4, DARK = 5;
  // Large stage blocks only need a single bevel row; keeping the broad faces
  // coarse leaves room for the many small hardware details within the point cap.
  const woodOpts = { uv: 1.15, res: 0.32, seg: 1 };
  const small = { uv: 0.28, res: 0.08, seg: 1 };

  // The original is a nested stack: a low full-depth plinth, then rear supports,
  // with a thin coloured tread on every level.  Keeping those divisions preserves
  // its front-facing silhouette and the characteristic open rear stair profile.
  for (let i = 0; i < steps; i++) {
    const supportDepth = D - i * tread;
    const supportZ = -D / 2 + supportDepth / 2;
    const supportBottom = i * rise;
    const supportRise = rise;
    roundedBox(STRUCTURE, 0, supportBottom + supportRise / 2, supportZ, W, supportRise, supportDepth, 0.012, woodOpts);

    const treadZ = -D / 2 + (i + 0.5) * tread;
    const treadBottom = supportBottom + supportRise;
    roundedBox(SURFACE, 0, treadBottom + cap / 2, treadZ, W, cap, tread, 0.010, woodOpts);

    // A pair of inset anti-slip bands is useful on a choir riser and reads at the
    // small in-room scale without changing the pastel surface colour.
    for (const zOff of [-tread * 0.22, tread * 0.18]) {
      decal(DARK, 0, treadBottom + cap + 0.0003, treadZ + zOff, W * 0.72, 0.010, 'up');
    }
    // A softened front edge band and two countersunk fixing heads finish each tread.
    const frontEdge = -D / 2 + (i + 1) * tread;
    roundedBox(DARK, 0, treadBottom + cap - 0.002, frontEdge - 0.008, W * 0.88, 0.004, 0.012, 0.002, small);
    bolt(METAL, -W * 0.37, supportBottom + supportRise * 0.52, frontEdge - 0.003);
    bolt(METAL, W * 0.37, supportBottom + supportRise * 0.52, frontEdge - 0.003);
  }

  // Rubber glides sit inside the original footprint and make the large wooden base
  // feel supported rather than sunk into the floor.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(RUBBER, sx * (W / 2 - 0.065), 0.010, sz * (D / 2 - 0.050), 0.070, 0.020, 0.060, 0.008, small);
  }

  // A small service plate is natural on a school performance platform.  The
  // reinforced version also gets discreet side rails and corner plates.
  const labelText = isMulti(row) ? '합주 04단' : isReinforced(row) ? '합주 보강' : '합주 단상';
  decal(LABEL, 0, rise * 0.53, D / 2 + 0.0005, Math.min(0.26, W * 0.22), 0.065, '+z');
  if (isReinforced(row)) {
    for (const sx of [-1, 1]) {
      roundedBox(METAL, sx * (W / 2 - 0.020), rise * 0.56, 0, 0.010, 0.075, D * 0.68, 0.003, small);
      for (const z of [-D * 0.27, D * 0.27]) bolt(METAL, sx * (W / 2 - 0.026), rise * 0.56, z, { axis: 'x', radius: 0.006, length: 0.006 });
    }
  }

  return {
    materials: [
      { name: 'WoodAndPanels', texture: 0 },
      { name: 'Upholstery', texture: 1 },
      { name: 'Fasteners', texture: 2 },
      { name: 'ServiceLabel', texture: 3 },
      { name: 'RubberFeet', color: rgba([68, 67, 64]) },
      { name: 'AntiSlip', color: rgba([83, 83, 76]) },
    ],
    textures: [
      await woodTexture({ base: WOOD, grain: 0.045 }, { seed: 166, size: 128, marks: false }),
      await paintTexture(RISER_SURFACES[row.name.includes('다단') ? 1 : row.name.includes('보강') ? 2 : 0], { seed: 166 + row.variant, size: 128, chips: 1.1 }),
      await metalTexture(PALETTE.steel, { seed: 166, size: 64 }),
      await labelTexture([{ text: labelText, size: 38 }, { text: '안전하게 사용', size: 24, color: '#9b6654' }], { out: [256, 112], border: '#d9a77e' }),
    ],
  };
}

async function makeRack(row) {
  const W = row.w, D = row.d, H = row.h;
  const panels = isMulti(row) ? 9 : isReinforced(row) ? 8 : 7;
  const panelT = isMulti(row) ? 0.028 : isReinforced(row) ? 0.038 : 0.045;
  const capT = 0.045, panelH = H - capT;
  const STRUCTURE = 0, CAP = 1, METAL = 2, LABEL = 3, RUBBER = 4, SEAM = 5;
  const woodOpts = { uv: 1.1, res: 0.22, seg: 2 };
  const small = { uv: 0.24, res: 0.10, seg: 1 };

  // Upright full-depth dividers retain the original open, front-facing artboard
  // rack.  The three catalog forms differ by divider count and panel thickness.
  for (let i = 0; i < panels; i++) {
    const x = -W / 2 + panelT / 2 + i * (W - panelT) / (panels - 1);
    roundedBox(STRUCTURE, x, panelH / 2, 0, panelT, panelH, D, 0.008, woodOpts);
    // Small floor glides are deliberately inset under each upright.
    roundedBox(RUBBER, x, 0.007, D / 2 - 0.045, panelT * 0.72, 0.014, 0.055, 0.004, small);
  }

  // The original pale cap is one continuous top plane.  Fine inset seams make the
  // individual board construction legible while keeping its ivory material on top.
  roundedBox(CAP, 0, H - capT / 2, 0, W, capT, D, 0.010, woodOpts);
  const seamCount = panels - 1;
  for (let i = 1; i <= seamCount; i++) {
    const x = -W / 2 + (W * i) / panels;
    decal(SEAM, x, H + 0.0003, 0, 0.006, D * 0.84, 'up');
  }
  decal(SEAM, 0, H - capT / 2, D / 2 + 0.0005, W * 0.90, 0.012, '+z');

  // Front inventory tag and panel screws: useful details that do not close the slots.
  decal(LABEL, 0, H - capT / 2, D / 2 + 0.0007, Math.min(0.32, W * 0.32), 0.027, '+z');
  const frontZ = D / 2 - 0.003;
  for (const i of [0, panels - 1]) {
    const x = -W / 2 + panelT / 2 + i * (W - panelT) / (panels - 1);
    bolt(METAL, x, 0.18, frontZ, { radius: 0.007, length: 0.006 });
    bolt(METAL, x, panelH - 0.16, frontZ, { radius: 0.007, length: 0.006 });
  }

  // A recessed carry grip on the outside right upright is especially fitting for a
  // movable artboard rack; all pieces remain inside the catalog envelope.
  const sideX = W / 2 - 0.012;
  roundedBox(METAL, sideX, 0.64, -D * 0.12, 0.008, 0.14, 0.014, 0.003, small);
  roundedBox(METAL, sideX, 0.71, -D * 0.12, 0.008, 0.018, 0.090, 0.003, small);
  roundedBox(METAL, sideX, 0.57, -D * 0.12, 0.008, 0.018, 0.090, 0.003, small);
  if (isReinforced(row)) {
    // A pair of short reinforcement plates distinguishes the braced form without
    // changing the open storage layout.
    for (const sx of [-1, 1]) {
      roundedBox(METAL, sx * (W / 2 - 0.022), 0.56, 0, 0.010, 0.12, D * 0.58, 0.003, small);
      bolt(METAL, sx * (W / 2 - 0.028), 0.56, D * 0.29, { axis: 'x', radius: 0.006, length: 0.006 });
    }
  }

  return {
    materials: [
      { name: 'WoodAndPanels', texture: 0 },
      { name: 'IvoryTop', texture: 1 },
      { name: 'Hardware', texture: 2 },
      { name: 'RackLabel', texture: 3 },
      { name: 'RubberFeet', color: rgba([68, 67, 64]) },
      { name: 'TopSeams', color: rgba([170, 144, 107]) },
    ],
    textures: [
      await woodTexture({ base: WOOD, grain: 0.045 }, { seed: 266, size: 128, marks: false }),
      await woodTexture({ base: RACK_IVORY, grain: 0.025 }, { seed: 267, size: 128, marks: false }),
      await metalTexture(PALETTE.steel, { seed: 266, size: 64 }),
      await labelTexture([{ text: '화판 보관', size: 38 }, { text: '정리함', size: 27, color: '#9b6654' }], { out: [256, 112], border: '#d9a77e' }),
    ],
  };
}

export default async function make(row) {
  return row.name.includes('화판 보관장') ? makeRack(row) : makeRiser(row);
}
