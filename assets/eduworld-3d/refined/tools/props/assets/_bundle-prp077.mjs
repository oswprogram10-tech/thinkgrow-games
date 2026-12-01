// Bakery display cases and buffet counters. Geometry and finish stay faithful to each
// original; the numbered fronts retain their own vertex-colour swatch from the source.
import { box, roundedBox, cylinder, decal, texture, fbm } from '../../kit.mjs';
import { paintTexture, woodTexture, labelTexture } from '../../style.mjs';
import { centreTexture, glassTint } from './_bundle-prp077-colours.mjs';

// Independently audited all six originals: WoodAndPanels / FrameAndDetails have a
// white baseColorFactor and LINEAR vertex colours. Textures are sRGB, so encode
// those swatches exactly once rather than copying linear * 255 into an image.
// Shared source linear RGB: wood .630757/.456411/.274677,
// ivory .838799/.783538/.665387, frame .361307/.462077/.485150.
const WOOD = [208, 180, 143];
const IVORY = [236, 229, 213];
const FRAME = [162, 181, 185];
// The original glass is [193,220,224] sRGB with alpha .16. Flatten its appearance
// over the room's pale surroundings; the required opaque glass must stay light.
const GLASS = [240, 245, 239];
const GLASS_TOP = [207, 215, 212];
// 001's fascia is the lighter blue swatch in the original mesh; the frame remains
// the darker blue. The other two models have their own sage and rose fascia swatches.
const PANEL = { bakery001: [183, 203, 209], bakery003: [214, 188, 199], bakery002: [193, 203, 168],
  buffet001: [183, 203, 209], buffet003: [214, 188, 199], buffet002: [193, 203, 168] };

function paleGlassTexture() {
  // A display case has no curtains: a faint reflection replaces the window
  // recipe's repeated cream bands and preserves the pale blue-grey average.
  return texture(128, (u, v) => {
    const streak = Math.abs(((u + v) * 1.4) % 1 - 0.35) < 0.045 ? 0.018 : 0;
    const variation = (fbm(u, v, 4, 181) - 0.5) * 0.008;
    return GLASS.map(c => c * (1 + variation + streak));
  });
}

const soft = (m, x, y, z, w, h, d, r = 0.008, opts = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, uv: 0.35, ...opts, res: Math.max(0.42, opts.res ?? 0.42) });
const trim = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);

function keyOf(short) {
  const family = short.includes('buffet-counter') ? 'buffet' : 'bakery';
  return family + (short.match(/-(001|002|003)-v1$/)?.[1] || '001');
}

function pull(m, x, y, z, length = 0.11) {
  cylinder(m, x, y, z, 0.006, length, { axis: 'y', seg: 6, bevel: 0.0015, res: 0.1 });
}

function feet(m, W, D) {
  for (const x of [-W / 2 + 0.075, W / 2 - 0.075]) for (const z of [-D / 2 + 0.07, D / 2 - 0.07]) {
    cylinder(m, x, 0.014, z, 0.022, 0.028, { axis: 'y', seg: 8, bevel: 0.004, res: 0.1 });
    cylinder(m, x, 0.006, z, 0.024, 0.012, { axis: 'y', seg: 8, bevel: 0.003, res: 0.1 });
  }
}

function fasteners(m, x, y, z, spread = 0.055) {
  for (const dx of [-spread, spread]) cylinder(m, x + dx, y, z, 0.005, 0.006, { axis: 'z', seg: 6, res: 0.1 });
}

function bakery(row, key, M) {
  const { w: W, d: D, h: H } = row;
  const doors = key.endsWith('003') ? 3 : key.endsWith('002') ? 2 : 1;
  const topY = 0.56, topH = 0.05, upper = topY + topH;

  // Timber plinth with a recessed shadow line, small feet, and the ivory serving ledge.
  soft(M.wood, 0, 0.275, 0, W - 0.04, 0.55, D - 0.04, 0.018, { res: 0.2 });
  feet(M.accent, W - 0.04, D - 0.04);
  soft(M.wood, 0, 0.035, -D / 2 + 0.024, W - 0.08, 0.028, 0.018, 0.006, { res: 0.3 });
  soft(M.cream, 0, topY, 0, W, topH, D, 0.014, { res: 0.18 });

  // Coloured customer-side doors retain the exact original blue/sage/rose variant.
  const gap = 0.014, span = W - 0.09 - gap * (doors - 1), doorW = span / doors;
  for (let i = 0; i < doors; i++) {
    const x = -span / 2 + doorW / 2 + i * (doorW + gap);
    soft(M.panel, x, 0.285, D / 2 - 0.018, doorW, 0.45, 0.035, 0.008, { res: 0.18 });
    if (i) trim(M.accent, x - doorW / 2 - gap / 2, 0.285, D / 2 - 0.039, 0.005, 0.43, 0.004);
    pull(M.metal, x + doorW * 0.25, 0.29, D / 2 - 0.012, 0.105);
    fasteners(M.metal, x, 0.09, D / 2 - 0.0035, Math.min(0.052, doorW * 0.24));
    // Paired hinge leaves on the front stile give the cabinet a believable working edge.
    for (const y of [0.15, 0.42])
      trim(M.metal, x - doorW * 0.40, y, D / 2 - 0.0035, 0.022, 0.034, 0.005);
  }
  trim(M.accent, 0, 0.052, D / 2 - 0.0035, W - 0.13, 0.018, 0.006);
  decal(M.label, 0, topY, D / 2 - 0.0005, Math.min(0.40, W * 0.30), 0.042, '+z');

  // The original's open-front display: blue solid side cheeks, pale opaque glass back
  // and canopy. Shelves remain at the catalogue display-surface heights.
  const sideW = 0.035, sideCX = W / 2 - sideW / 2;
  for (const sx of [-1, 1]) {
    soft(M.frame, sx * sideCX, (upper + H) / 2, 0, sideW, H - upper, D - 0.055, 0.008, { res: 0.23 });
    // Small contrasting uprights at the open customer edge echo the original case frame.
    soft(M.frame, sx * (W / 2 - 0.018), (upper + H) / 2, D / 2 - 0.055, 0.024, H - upper, 0.024, 0.006, { res: 0.3 });
  }
  soft(M.glass, 0, (upper + H - 0.045) / 2, -D / 2 + 0.028, W - 0.09, H - upper - 0.045, 0.022, 0.004, { res: 0.25 });
  soft(M.glassTop, 0, H - 0.012, -0.004, W - 0.025, 0.024, D - 0.035, 0.008, { res: 0.25 });

  for (const y of [0.604, 0.797, 1.047]) {
    soft(M.cream, 0, y, 0.012, W - 0.105, 0.026, D - 0.12, 0.006, { res: 0.22 });
    trim(M.frame, 0, y - 0.018, D / 2 - 0.073, W - 0.12, 0.006, 0.008);
  }

  // Warm fresh loaves, little iced cakes and fruit sit on each shelf (not floating).
  const loaf = (x, y, z, s = 1) => {
    cylinder(M.bread, x, y, z, 0.023 * s, 0.105 * s, { axis: 'x', seg: 6, bevel: 0.008 * s, res: 0.12 });
    trim(M.crumb, x - 0.006 * s, y + 0.018 * s, z + 0.012 * s, 0.004 * s, 0.003 * s, 0.022 * s);
  };
  const cake = (x, y, z, s = 1) => {
    soft(M.cake, x, y, z, 0.088 * s, 0.052 * s, 0.073 * s, 0.012 * s, { res: 0.3 });
    soft(M.cream, x, y + 0.029 * s, z, 0.074 * s, 0.009 * s, 0.06 * s, 0.004 * s, { res: 0.4 });
    cylinder(M.fruit, x + 0.017 * s, y + 0.038 * s, z + 0.008 * s, 0.008 * s, 0.009 * s, { axis: 'y', seg: 6, res: 0.2 });
  };
  const shelfGoods = [
    { y: 0.635, z: 0.12, xs: [-0.28, -0.05, 0.19, 0.34] },
    { y: 0.828, z: 0.11, xs: [-0.33, -0.12, 0.14, 0.32] },
    { y: 1.078, z: 0.10, xs: [-0.27, -0.04, 0.19, 0.34] },
  ];
  shelfGoods.forEach((shelf, rowIndex) => shelf.xs.forEach((u, j) => {
    const x = u * W;
    if ((j + rowIndex) % 3 === 1) cake(x, shelf.y + 0.003, shelf.z, j % 2 ? 0.9 : 1);
    else loaf(x, shelf.y, shelf.z - (j % 2) * 0.045, j % 2 ? 0.9 : 1);
  }));

  // Price tabs along shelf lips and one Korean bakery placard at the front edge.
  decal(M.label, W * 0.30, 0.647, D / 2 - 0.038, 0.11, 0.035, '+z');
  decal(M.label, -W * 0.26, 0.840, D / 2 - 0.038, 0.105, 0.034, '+z');
  decal(M.label, W * 0.20, 1.090, D / 2 - 0.038, 0.105, 0.034, '+z');
}

function buffet(row, key, M) {
  const { w: W, d: D, h: H } = row;
  const doors = key.endsWith('003') ? 3 : key.endsWith('002') ? 2 : 1;
  const topY = 0.845, topH = 0.05;

  // Solid warm timber service body and the ivory counter cap.
  soft(M.wood, 0, 0.41, 0, W - 0.04, 0.82, D - 0.04, 0.02, { res: 0.2 });
  feet(M.accent, W - 0.04, D - 0.04);
  soft(M.wood, 0, 0.035, -D / 2 + 0.024, W - 0.08, 0.028, 0.02, 0.006, { res: 0.3 });
  soft(M.cream, 0, topY, 0, W, topH, D, 0.016, { res: 0.18 });

  const gap = 0.014, span = W - 0.09 - gap * (doors - 1), doorW = span / doors;
  for (let i = 0; i < doors; i++) {
    const x = -span / 2 + doorW / 2 + i * (doorW + gap);
    soft(M.panel, x, 0.425, D / 2 - 0.018, doorW, 0.72, 0.035, 0.008, { res: 0.18 });
    if (i) trim(M.accent, x - doorW / 2 - gap / 2, 0.425, D / 2 - 0.039, 0.005, 0.69, 0.004);
    pull(M.metal, x + doorW * 0.24, 0.43, D / 2 - 0.012, 0.12);
    fasteners(M.metal, x, 0.105, D / 2 - 0.0035, Math.min(0.055, doorW * 0.23));
    for (const y of [0.18, 0.69])
      trim(M.metal, x - doorW * 0.40, y, D / 2 - 0.0035, 0.024, 0.044, 0.005);
  }
  trim(M.accent, 0, 0.052, D / 2 - 0.0035, W - 0.13, 0.022, 0.006);

  // The original's two-post, horizontal sneeze-guard shelf is retained as a solid
  // pale blue-grey opaque pane. Stainless foot collars keep the supports grounded.
  const postZ = -0.035, paneBottom = H - 0.025, postBase = topY + topH / 2;
  for (const x of [-W / 2 + 0.13, W / 2 - 0.13]) {
    cylinder(M.frame, x, (postBase + paneBottom) / 2, postZ, 0.013, paneBottom - postBase, { axis: 'y', seg: 10, bevel: 0.003, res: 0.18 });
    cylinder(M.metal, x, topY + topH + 0.008, postZ, 0.022, 0.014, { axis: 'y', seg: 10, bevel: 0.003, res: 0.2 });
  }
  soft(M.glassTop, 0, H - 0.012, postZ, W - 0.18, 0.024, 0.47, 0.006, { res: 0.22 });

  // Three stainless buffet pans with raised ivory rims and distinct hot-side dishes.
  const stationW = Math.min(0.34, W * 0.19), stationD = Math.min(0.26, D * 0.37);
  for (const [i, x] of [-0.28, 0, 0.28].entries()) {
    const sx = x * W, z = -0.015, sw = stationW;
    soft(M.metal, sx, topY + 0.020, z, sw, 0.028, stationD, 0.014, { res: 0.22 });
    soft(M.cream, sx, topY + 0.037, z, sw - 0.035, 0.012, stationD - 0.035, 0.009, { res: 0.24 });
    const fy = topY + 0.054;
    if (i === 0) {
      for (let k = -1; k <= 1; k++) cylinder(M.fresh, sx + k * 0.045, fy, z, 0.025, 0.018, { axis: 'y', seg: 6, bevel: 0.004, res: 0.2 });
      for (const dx of [-0.045, 0.045]) soft(M.vegetable, sx + dx, fy + 0.012, z + 0.025, 0.026, 0.018, 0.022, 0.008, { res: 0.3 });
    } else if (i === 1) {
      cylinder(M.food, sx, fy + 0.004, z, 0.075, 0.024, { axis: 'y', seg: 8, bevel: 0.005, res: 0.2 });
      for (const dx of [-0.037, 0.037]) cylinder(M.vegetable, sx + dx, fy + 0.019, z + 0.012, 0.012, 0.008, { axis: 'y', seg: 8, res: 0.2 });
    } else {
      for (let k = -1; k <= 1; k++) soft(M.food, sx + k * 0.052, fy + 0.007, z, 0.048, 0.025, 0.065, 0.014, { res: 0.25 });
      cylinder(M.fruit, sx, fy + 0.023, z, 0.012, 0.008, { axis: 'y', seg: 8, res: 0.2 });
    }
  }

  // Neatly stacked side plates, serving tongs, and a little Korean menu card.
  for (let i = 0; i < 4; i++) cylinder(M.cream, -W * 0.40, topY + topH / 2 + 0.008 + i * 0.007, D * 0.22, 0.061, 0.007, { axis: 'y', seg: 8, bevel: 0.002, res: 0.2 });
  soft(M.metal, -W * 0.34, topY + topH + 0.016, D * 0.22, 0.12, 0.009, 0.018, 0.004, { res: 0.3 });
  soft(M.frame, W * 0.40, topY + 0.088, D * 0.27, 0.14, 0.17, 0.025, 0.007, { res: 0.15 });
  soft(M.metal, W * 0.40, topY + 0.012, D * 0.27, 0.018, 0.03, 0.018, 0.005, { res: 0.3 });
  decal(M.label, W * 0.40, topY + 0.088, D * 0.27 + 0.014, 0.122, 0.145, '+z');
  decal(M.label, 0, topY, D / 2 - 0.0005, Math.min(0.40, W * 0.25), 0.042, '+z');
  for (const x of [-W * 0.28, 0, W * 0.28]) decal(M.label, x, topY + 0.008, D * 0.37, 0.085, 0.027, '+z');
}

export default async function make(row) {
  const key = keyOf(row.short), panel = PANEL[key];
  const textures = [
    await centreTexture(await woodTexture({ base: WOOD, grain: 0.04 }, { size: 256, seed: 177, marks: true }), WOOD),
    await centreTexture(await paintTexture(panel, { size: 256, seed: 178, chips: 1, under: panel }), panel),
    await centreTexture(await paintTexture(IVORY, { size: 256, seed: 179, chips: 1, under: IVORY }), IVORY),
    await centreTexture(await paintTexture(FRAME, { size: 256, seed: 180, chips: 1, under: FRAME }), FRAME),
    await centreTexture(await paleGlassTexture(), GLASS),
    await labelTexture([{ text: key.startsWith('bakery') ? '오늘의 빵' : '맛있는 한 끼', size: 34 },
      { text: key.startsWith('bakery') ? '갓 구웠어요' : '셀프 코너', size: 27, color: '#8b6254' }], { out: [256, 112], border: '#d5a982' }),
  ];
  const M = { wood: 0, panel: 1, cream: 2, frame: 3, metal: 4, glass: 5, accent: 6, label: 7,
    bread: 8, crumb: 9, cake: 10, fruit: 11, fresh: 12, vegetable: 13, food: 14, glassTop: 15 };
  const materials = [
    { name: 'Original warm wood', texture: 0 }, { name: 'Original coloured fascia', texture: 1 },
    { name: 'Original ivory', texture: 2 }, { name: 'Original blue frame', texture: 3 },
    { name: 'Brushed service metal', color: [190 / 255, 194 / 255, 198 / 255, 1] },
    { name: 'Opaque pale blue glass', texture: 4 }, { name: 'Warm detail shadow', color: [0.30, 0.24, 0.20, 1] },
    { name: 'Korean signs', texture: 5 }, { name: 'Crusty bread', color: [0.76, 0.42, 0.18, 1] },
    { name: 'Bread score', color: [0.96, 0.79, 0.52, 1] }, { name: 'Pastry', color: [0.87, 0.57, 0.39, 1] },
    { name: 'Berry garnish', color: [0.76, 0.23, 0.19, 1] }, { name: 'Fresh greens', color: [0.36, 0.58, 0.29, 1] },
    { name: 'Vegetable garnish', color: [0.91, 0.67, 0.31, 1] }, { name: 'Warm buffet entrée', color: [0.72, 0.38, 0.19, 1] },
    { name: 'Pale canopy reflection', texture: 4, color: glassTint(GLASS_TOP, GLASS) },
  ];
  if (key.startsWith('bakery')) bakery(row, key, M); else buffet(row, key, M);
  // Local contact shade keeps the exact source wood/pastel lightness across broad
  // panels; the original long, strong bake made their whole lower halves muddy.
  return { materials, textures, bake: { strength: 0.24, far: 0.14 } };
}
