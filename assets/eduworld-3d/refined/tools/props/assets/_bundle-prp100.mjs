// Library drawer chests and tambour cabinets. Original painted, wood, ivory, and fitting colours
// were read per source GLB and stay assigned to those same surfaces; the fronts face +z.
import { roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const M = { face: 0, wood: 1, ivory: 2, metal: 3, print: 4, shadow: 5 };
const RGB = {
  blue: [121, 152, 163],
  pink: [171, 128, 146],
  green: [136, 152, 100],
  wood: [161, 116, 70],
  ivory: [214, 200, 170],
  metal: [92, 118, 124],
};
const rgba = c => [...c.map(v => v / 255), 1];
// The source GLBs store these face colours as linear vertex colours; convert for sRGB PNG textures.
const toTextureRgb = (c, gain = 1) => c.map(v => {
  const linear = v / 255;
  return Math.min(255, gain * 255 * (linear <= .0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - .055));
});
const soft = (mat, x, y, z, w, h, d, r = .009, uv = .65) =>
  roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 1, uv });
const flat = (mat, x, y, z, w, h, d, uv = .65) => box(mat, x, y, z, w, h, d, { uv });
const pin = (mat, x, y, z, radius = .008, length = .007, axis = 'z') =>
  cylinder(mat, x, y, z, radius, length, { axis, seg: 6, res: .08 });

const labels = ['교구', '자료', '정리', '도서', '학습', '완구'];
function labelAtlas() {
  const cells = labels.map((word, i) => {
    const x = (i % 3) * 170, y = Math.floor(i / 3) * 128;
    const icon = i % 3 === 0
      ? `<path d="M${x + 23} ${y + 31}h28v63H${x + 23}z M${x + 36} ${y + 31}v63" fill="none" stroke="#7998a3" stroke-width="5"/>`
      : i % 3 === 1
        ? `<rect x="${x + 22}" y="${y + 37}" width="34" height="47" rx="4" fill="#d6c8aa" stroke="#7998a3" stroke-width="4"/><path d="M${x + 29} ${y + 51}h20m-20 11h20m-20 11h14" stroke="#785d3e" stroke-width="3"/>`
        : `<circle cx="${x + 39}" cy="${y + 61}" r="19" fill="#d6c8aa" stroke="#7998a3" stroke-width="4"/><path d="M${x + 29} ${y + 61}l7 8 15-18" fill="none" stroke="#785d3e" stroke-width="4"/>`;
    return `<g><rect x="${x + 5}" y="${y + 6}" width="160" height="116" rx="12" fill="#f3ead6" stroke="#a17446" stroke-width="4"/>${icon}<text x="${x + 111}" y="${y + 72}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="36" font-weight="bold" text-anchor="middle" fill="#514234">${word}</text><path d="M${x + 93} ${y + 88}h37" stroke="#b7a37e" stroke-width="3"/></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#e8dfca"/>${cells}</svg>`, 512, 256);
}

function printCell(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const cw = 170, ch = 128, ox = (cell % 3) * cw, oy = Math.floor(cell / 3) * ch;
  p.uvs = p.uvs.map((v, i) => i % 2 === 0
    ? (ox + 2 + v * (cw - 4)) / 512
    : (oy + 2 + v * (ch - 4)) / 256);
  return p;
}

function plate(cell, x, y, face, w = .135, h = .054) {
  const z = face + .004;
  soft(M.ivory, x, y, z, w, h, .008, .008, .4);
  printCell(cell, x, y, z + .0042, w - .016, h - .012);
  for (const dx of [-1, 1]) pin(M.metal, x + dx * (w / 2 - .009), y, z + .003, .0035, .003);
}

function screwPair(x, y, face, spread = .12) {
  for (const dx of [-1, 1]) {
    pin(M.metal, x + dx * spread, y, face + .003, .0055, .005);
    flat(M.shadow, x + dx * spread, y, face + .0058, .008, .0014, .0012, .3);
  }
}

function drawerPull(x, y, face, width = .13) {
  for (const sx of [-1, 1]) pin(M.metal, x + sx * width * .36, y, face + .004, .008, .008);
  cylinder(M.metal, x, y, face + .010, .006, width, { axis: 'x', seg: 10, res: .09 });
}

function verticalPull(x, y, face, height = .105) {
  for (const sy of [-1, 1]) pin(M.metal, x, y + sy * height * .34, face + .004, .008, .008);
  cylinder(M.metal, x, y, face + .011, .006, height, { axis: 'y', seg: 10, res: .09 });
}

function pastelLeaf(x, y, z, w, h) {
  const leaf = roundedBox(M.face, x, y, z, w, h, .024, .012,
    { seg: 1, res: .16, uv: .9 });
  // Keep the source's opaque pastel on the broad front. Retain the normal bake on
  // its bevels and sides; only soften front-plane occlusion from tracks and slats.
  let bakedColors;
  Object.defineProperty(leaf, 'colors', {
    get: () => bakedColors,
    set: colors => {
      bakedColors = colors.map((value, i) => leaf.normals[Math.floor(i / 3) * 3 + 2] > .999
        ? 1 - (1 - value) * .04 : value);
    },
  });
}

function backLabel(row, cell = 4) {
  const face = -row.d / 2 + .0008;
  soft(M.ivory, 0, row.h * .69, -row.d / 2 + .006, .18, .075, .010, .009, .4);
  printCell(cell, 0, row.h * .69, face, .15, .055, '-z');
  for (const y of [row.h * .24, row.h * .30, row.h * .36]) {
    flat(M.shadow, 0, y, -row.d / 2 + .0009, row.w * .22, .008, .001, .4);
  }
  for (const x of [-row.w * .36, row.w * .36]) {
    pin(M.metal, x, .06, -row.d / 2 + .004, .006, .006);
    pin(M.metal, x, row.h - .06, -row.d / 2 + .004, .006, .006);
  }
}

function carcass(row, seams = []) {
  const { w, d, h } = row, t = Math.min(.045, w * .055), cap = .038;
  // Full-height sides set the exact centered footprint and leave the floor at y=0.
  for (const sx of [-1, 1]) soft(M.wood, sx * (w / 2 - t / 2), h / 2, 0, t, h, d, .012, 1.15);
  soft(M.ivory, 0, h - cap / 2, 0, w, cap, d, .018, .85);
  soft(M.wood, 0, cap / 2, 0, w - 2 * t, cap, d - .025, .008, .9);
  soft(M.wood, 0, h / 2, -d / 2 + .012, w - 2 * t, h - .045, .024, .006, 1.1);
  // Slim ivory side banding is visible from the oblique view, as on the source cabinets.
  for (const sx of [-1, 1]) {
    for (const y of seams) flat(M.ivory, sx * (w / 2 - .0018), y, -.006, .0024, .008, d * .80, .7);
    flat(M.wood, sx * (w / 2 - .0017), h - .071, 0, .0023, .008, d * .72, .7);
  }
  // Four tucked pads and a shallow toe seam add a grounded, finished base without changing the outline.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    soft(M.shadow, sx * (w / 2 - t - .045), .018, sz * (d / 2 - .045), .048, .026, .052, .008, .35);
  }
  flat(M.ivory, 0, .067, d / 2 - .006, w - 2 * t - .018, .006, .003, .5);
  return { t, face: d / 2 - .020 };
}

function drawerChest(row, variant) {
  const count = variant.drawers, gap = count === 5 ? .009 : .011, edge = .045;
  const seams = Array.from({ length: count - 1 }, (_, i) => .04 + (i + 1) * ((row.h - .08 - gap * (count - 1)) / count) + i * gap + gap / 2);
  const { t, face } = carcass(row, seams);
  const frontW = row.w - 2 * t - .010;
  const frontH = (row.h - .085 - gap * (count - 1)) / count;
  for (let i = 0; i < count; i++) {
    const y = .043 + frontH / 2 + i * (frontH + gap);
    soft(M.face, 0, y, face - .011, frontW, frontH, .022, .012, .9);
    // A tiny eased ivory reveal emphasizes the separate drawer faces.
    if (i > 0) flat(M.ivory, 0, y - frontH / 2 - gap / 2, face - .002, frontW - .012, .0032, .004, .65);
    drawerPull(0, y - frontH * .035, face, Math.min(.15, row.w * .16));
    const tagX = row.w / 2 - t - .11;
    plate((i + variant.label) % labels.length, tagX, y + frontH * .22, face, .135, .054);
    // A small centered key escutcheon distinguishes the uppermost working drawer.
    if (i === count - 1) {
      pin(M.ivory, -row.w / 2 + t + .10, y, face + .004, .018, .008);
      pin(M.metal, -row.w / 2 + t + .10, y, face + .010, .006, .005);
    }
  }
  // The warm top remains an uninterrupted ivory work surface, with two clean edge bands underneath.
  soft(M.ivory, 0, row.h - .061, row.d / 2 - .018, row.w - .055, .007, .008, .003, .5);
  backLabel(row, variant.label);
}

function tambourCabinet(row, variant) {
  const { t } = carcass(row, [.27 * row.h, .39 * row.h, .51 * row.h]);
  const cols = variant.columns, frame = t + .012, totalW = row.w - 2 * frame;
  const doorFace = row.d / 2 - .045, doorH = row.h - .112;
  const gap = .009, panelW = (totalW - (cols - 1) * gap) / cols;
  for (let i = 0; i < cols; i++) {
    const x = -totalW / 2 + panelW / 2 + i * (panelW + gap);
    pastelLeaf(x, row.h / 2, doorFace - .012, panelW, doorH);
    // A narrow warm reveal makes each shutter leaf legible without changing its original colour.
    if (i > 0) soft(M.wood, x - panelW / 2 - gap / 2, row.h / 2, doorFace + .001, .005, doorH - .02, .006, .001, .8);
    verticalPull(x, .535 * row.h, doorFace, Math.min(.105, row.h * .10));
  }
  // Each source has warm tan wood ribs across its own pastel shutter, at 8 cm centres.
  for (let i = 0; i < variant.slats; i++) {
    const y = (.12 + i * .08) * row.h / 1.1;
    soft(M.wood, 0, y, doorFace + .004, totalW - .008, .025, .012, .003, .65);
  }
  // Retain the pale top/bottom guide tracks and add short stop blocks at both ends.
  for (const y of [.076 * row.h, row.h - .068 * row.h]) {
    flat(M.ivory, 0, y, doorFace + .003, totalW, .022, .012, .6);
    for (const sx of [-1, 1]) pin(M.metal, sx * (totalW / 2 - .018), y, doorFace + .011, .005, .004);
  }
  for (const sx of [-1, 1]) {
    for (const y of [.20, .39, .58].map(v => v * row.h)) {
      flat(M.ivory, sx * (row.w / 2 - .002), y, -.004, .0025, .008, dSafe(row), .7);
    }
  }
  plate(variant.label, row.w / 2 - t - .125, row.h * .80, doorFace, .16, .064);
  // A discrete key at the lower right, safely within the original face's warm/metal detail palette.
  pin(M.ivory, row.w / 2 - t - .10, row.h * .64, doorFace + .004, .016, .008);
  pin(M.metal, row.w / 2 - t - .10, row.h * .64, doorFace + .010, .005, .005);
  backLabel(row, variant.label);
}

function dSafe(row) { return row.d * .72; }

export default async function make(row) {
  const variants = {
    'interior-200-drawer-chest-001-v1': { kind: 'drawer', color: RGB.blue, drawers: 3, label: 0 },
    'interior-200-drawer-chest-003-v1': { kind: 'drawer', color: RGB.pink, drawers: 5, label: 1 },
    'interior-200-drawer-chest-002-v1': { kind: 'drawer', color: RGB.green, drawers: 4, label: 2 },
    'interior-200-tambour-cabinet-001-v1': { kind: 'tambour', color: RGB.blue, columns: 2, slats: 8, label: 3 },
    'interior-200-tambour-cabinet-003-v1': { kind: 'tambour', color: RGB.pink, columns: 4, slats: 10, label: 4 },
    'interior-200-tambour-cabinet-002-v1': { kind: 'tambour', color: RGB.green, columns: 3, slats: 9, label: 5 },
  };
  const variant = variants[row.short];
  if (!variant) throw new Error(`Unknown bundle prp100 prop: ${row.short}`);
  if (variant.kind === 'drawer') drawerChest(row, variant);
  else tambourCabinet(row, variant);

  const wood = { ...WOODS.walnut, base: toTextureRgb(RGB.wood, 1.06), grain: .045 };
  // Tambour colours are the exact per-source linear colours, encoded once for sRGB.
  // Preserve the accepted drawer-chest material recipe byte for byte.
  const painted = toTextureRgb(variant.color, variant.kind === 'tambour' ? 1 : 1.05);
  return {
    materials: [
      { name: 'Original painted cabinet fronts', texture: 0 },
      { name: 'Original warm tan wood grain', texture: 1 },
      { name: variant.kind === 'tambour' ? 'Original ivory worktop and guide tracks' : 'Original ivory and tambour ribs', texture: 2 },
      { name: 'Original blue-grey fittings', texture: 3 },
      { name: 'Korean storage labels', texture: 4 },
      { name: 'Recessed warm wood shadow', color: rgba([83, 60, 37]) },
    ],
    textures: [
      await paintTexture(painted, { size: 128, seed: 110 + variant.label, chips: 1, under: painted }),
      await woodTexture(wood, { size: 128, seed: 121, marks: false }),
      await paintTexture(toTextureRgb(RGB.ivory), { size: 128, seed: 131, chips: 1, under: toTextureRgb(RGB.ivory) }),
      await metalTexture(toTextureRgb(RGB.metal, 1.05), { size: 128, seed: 141 }),
      await labelAtlas(),
    ],
  };
}
