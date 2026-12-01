// Bakery display cases and buffet counters for prp077.
// The three colour variants of each family keep the original colour on the
// original front panels, while sharing the same softly rounded construction.
import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { paintTexture, woodTexture, glassTexture, labelTexture } from '../../style.mjs';

const WOOD = [161, 116, 70];
const IVORY = [214, 200, 170];
const FRAME = [92, 118, 124];
const GLASS = [136, 183, 190];
const PANEL = {
  bakery001: [92, 118, 124],
  bakery003: [171, 128, 146],
  bakery002: [136, 152, 100],
  buffet001: [92, 118, 124],
  buffet003: [171, 128, 146],
  buffet002: [136, 152, 100],
};

const soft = (material, x, y, z, w, h, d, r = 0.008, opts = {}) =>
  roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 0.16, uv: 0.35, ...opts });

function variantKey(short) {
  const family = short.includes('buffet-counter') ? 'buffet' : 'bakery';
  const suffix = short.match(/-(001|002|003)-v1$/)?.[1] || '001';
  return family + suffix;
}

function frontPanel(material, x, y, z, w, h, d = 0.034) {
  soft(material, x, y, z, w, h, d, 0.007, { res: 0.18 });
}

function handle(material, x, y, z, length = 0.11) {
  cylinder(material, x, y, z, 0.008, length, { axis: 'y', seg: 8, bevel: 0.002, caps: true, res: 0.08 });
  cylinder(material, x, y - length / 2 + 0.009, z, 0.014, 0.014, { axis: 'y', seg: 8, bevel: 0.002, caps: true, res: 0.08 });
  cylinder(material, x, y + length / 2 - 0.009, z, 0.014, 0.014, { axis: 'y', seg: 8, bevel: 0.002, caps: true, res: 0.08 });
}

function frontBolts(material, x, y, z) {
  for (const dx of [-1, 1]) cylinder(material, x + dx * 0.06, y, z, 0.005, 0.006, { axis: 'z', seg: 8, caps: true, res: 0.06 });
}

function cabinetFeet(material, W, D) {
  for (const x of [-W / 2 + 0.085, W / 2 - 0.085]) for (const z of [-D / 2 + 0.08, D / 2 - 0.08]) {
    cylinder(material, x, 0.012, z, 0.025, 0.024, { axis: 'y', seg: 8, bevel: 0.004, caps: true, res: 0.08 });
  }
}

function bakery(row, key, M) {
  const { w: W, d: D, h: H } = row;
  const panel = PANEL[key];
  const doors = key.endsWith('003') ? 3 : key.endsWith('002') ? 2 : 1;
  const topY = 0.56, topH = 0.05, shelfFront = D / 2 - 0.07;

  // Lower carcass: warm original wood remains visible at the sides and rear.
  soft(M.wood, 0, 0.27, 0, W - 0.04, 0.54, D - 0.04, 0.018, { res: 0.15 });
  cabinetFeet(M.accent, W - 0.04, D - 0.04);
  soft(M.wood, 0, 0.02, -D / 2 + 0.02, W - 0.04, 0.04, 0.04, 0.006);
  soft(M.cream, 0, topY, 0, W, topH, D, 0.014, { res: 0.18 });

  const gap = 0.012, available = W - 0.09 - gap * (doors - 1), doorW = available / doors;
  for (let i = 0; i < doors; i++) {
    const x = -available / 2 + doorW / 2 + i * (doorW + gap);
    frontPanel(M.panel, x, 0.285, D / 2 - 0.019, doorW, 0.45);
    // A narrow seam and two inset fasteners make the doors read as working joinery.
    if (i) box(M.accent, x - doorW / 2 - gap / 2, 0.285, D / 2 - 0.038, 0.006, 0.43, 0.004);
    frontBolts(M.metal, x, 0.095, D / 2 - 0.038);
    handle(M.metal, x + doorW * 0.22, 0.29, D / 2 - 0.028, 0.105);
  }
  box(M.accent, 0, 0.052, D / 2 - 0.039, W - 0.12, 0.018, 0.006);

  // Upright display frame, glass back and glass canopy keep the original open-to-front layout.
  const upperBottom = topY + topH;
  for (const x of [-1, 1]) soft(M.frame, x * (W / 2 - 0.022), (upperBottom + H) / 2, 0, 0.044, H - upperBottom, D - 0.06, 0.009, { res: 0.2 });
  soft(M.glass, 0, (upperBottom + H - 0.025) / 2, -D / 2 + 0.028, W - 0.075, H - upperBottom - 0.025, 0.026, 0.004, { res: 0.24 });

  const shelves = [0.79, 1.04].filter((y) => y < H - 0.12);
  for (const y of shelves) {
    soft(M.cream, 0, y, 0.015, W - 0.12, 0.035, D - 0.13, 0.006, { res: 0.2 });
    box(M.accent, 0, y - 0.025, shelfFront, W - 0.13, 0.008, 0.006);
  }

  // Small stock on each shelf: loaves, wrapped cakes, a price card and a paper bag.
  const bread = (x, y, z, scale = 1) => {
    cylinder(M.accent, x, y, z, 0.026 * scale, 0.12 * scale, { axis: 'x', seg: 8, bevel: 0.008, caps: true, res: 0.08 });
    for (const dx of [-0.025, 0.025]) box(M.cream, x + dx * scale, y + 0.018 * scale, z + 0.014 * scale, 0.006 * scale, 0.003 * scale, 0.022 * scale);
  };
  bread(-W * 0.24, 0.68, 0.12, 0.95);
  bread(W * 0.18, 0.68, 0.09, 0.78);
  soft(M.panel, W * 0.29, 0.685, 0.13, 0.09, 0.055, 0.07, 0.01, { res: 0.12 });
  bread(-W * 0.18, 0.84, 0.11, 0.72);
  bread(W * 0.22, 0.84, 0.10, 0.9);
  soft(M.cream, -W * 0.29, 0.846, 0.14, 0.1, 0.05, 0.08, 0.012, { res: 0.12 });
  bread(-W * 0.25, 1.09, 0.1, 0.78);
  bread(W * 0.16, 1.09, 0.12, 0.66);

  // A friendly bakery card and a small tag on the customer-facing shelf edge.
  decal(M.label, 0, 0.595, D / 2 + 0.001, Math.min(0.42, W * 0.34), 0.08, '+z');
  decal(M.label, W * 0.30, 0.73, shelfFront + 0.004, 0.12, 0.045, '+z');
}

function buffet(row, key, M) {
  const { w: W, d: D, h: H } = row;
  const panel = PANEL[key];
  const doors = key.endsWith('003') ? 3 : key.endsWith('002') ? 2 : 1;
  const topY = 0.845;

  // Solid service cabinet, with the original dark wood on the back and sides.
  soft(M.wood, 0, 0.41, 0, W - 0.04, 0.82, D - 0.04, 0.018, { res: 0.15 });
  cabinetFeet(M.accent, W - 0.04, D - 0.04);
  soft(M.wood, 0, 0.02, -D / 2 + 0.02, W - 0.04, 0.04, 0.04, 0.006);
  soft(M.cream, 0, topY, 0, W, 0.05, D, 0.016, { res: 0.18 });

  const gap = 0.012, available = W - 0.09 - gap * (doors - 1), doorW = available / doors;
  for (let i = 0; i < doors; i++) {
    const x = -available / 2 + doorW / 2 + i * (doorW + gap);
    frontPanel(M.panel, x, 0.425, D / 2 - 0.019, doorW, 0.72);
    if (i) box(M.accent, x - doorW / 2 - gap / 2, 0.425, D / 2 - 0.038, 0.006, 0.70, 0.004);
    frontBolts(M.metal, x, 0.11, D / 2 - 0.038);
    handle(M.metal, x + doorW * 0.22, 0.43, D / 2 - 0.028, 0.12);
  }
  box(M.accent, 0, 0.052, D / 2 - 0.039, W - 0.12, 0.022, 0.006);

  // Sneeze guard: two blue uprights and an opaque, softly reflective glass panel.
  const postZ = -0.035, postTop = H - 0.045;
  for (const x of [-W / 2 + 0.13, W / 2 - 0.13]) cylinder(M.frame, x, (topY + 0.06 + postTop) / 2, postZ, 0.014, postTop - topY - 0.06, { axis: 'y', seg: 10, bevel: 0.003, caps: true, res: 0.16 });
  soft(M.glass, 0, H - 0.017, postZ, W - 0.18, 0.034, 0.47, 0.006, { res: 0.2 });

  // Serving vessels and a menu stand sit behind the customer edge, without changing the silhouette.
  for (const x of [-W * 0.28, 0, W * 0.28]) {
    soft(M.metal, x, topY + 0.027, -0.01, Math.min(0.34, W * 0.19), 0.032, 0.26, 0.014, { res: 0.16 });
    box(M.accent, x, topY + 0.046, -0.01, Math.min(0.25, W * 0.14), 0.006, 0.17);
  }
  soft(M.frame, W * 0.28, topY + 0.075, 0.16, 0.12, 0.16, 0.025, 0.006, { res: 0.1 });
  decal(M.label, W * 0.28, topY + 0.078, 0.176, 0.09, 0.095, '+z');
  decal(M.label, 0, topY + 0.027, D / 2 + 0.001, Math.min(0.42, W * 0.28), 0.075, '+z');
}

export default async function make(row) {
  const key = variantKey(row.short);
  const panel = PANEL[key];
  const textures = [
    await woodTexture({ base: WOOD, grain: 0.065 }, { size: 256, seed: 177, marks: true }),
    await paintTexture(panel, { size: 256, seed: 178, chips: 0.996, under: panel }),
    await paintTexture(IVORY, { size: 256, seed: 179, chips: 0.998, under: IVORY }),
    await paintTexture(FRAME, { size: 256, seed: 180, chips: 0.997, under: FRAME }),
    await glassTexture({ tint: GLASS, seed: 181, size: 128 }),
    await labelTexture([{ text: key.startsWith('bakery') ? '오늘의 빵' : '맛있는 한 끼', size: 34 }, { text: key.startsWith('bakery') ? '갓 구웠어요' : '셀프 코너', size: 27, color: '#8b6254' }], { out: [256, 112], border: '#d5a982' }),
  ];
  const M = {
    wood: 0,
    panel: 1,
    cream: 2,
    frame: 3,
    metal: 4,
    glass: 5,
    accent: 6,
    label: 7,
  };
  const materials = [
    { name: 'Original warm wood', texture: 0 },
    { name: 'Original front colour', texture: 1 },
    { name: 'Original ivory shelves', texture: 2 },
    { name: 'Original blue frame', texture: 3 },
    { name: 'Brushed serving metal', color: [190 / 255, 194 / 255, 198 / 255, 1] },
    { name: 'Opaque display glass', texture: 4 },
    { name: 'Warm detail shadow', color: [0.30, 0.24, 0.20, 1] },
    { name: 'Korean sign', texture: 5 },
  ];
  if (key.startsWith('bakery')) bakery(row, key, M);
  else buffet(row, key, M);
  return { materials, textures };
}
