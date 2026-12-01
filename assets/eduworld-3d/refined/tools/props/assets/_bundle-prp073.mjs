// Bedroom furniture: retain the original warm timber, ivory surfaces and each model's own painted colour.
import { roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { woodTexture, paintTexture, fabricTexture, labelTexture } from '../../style.mjs';

const RGB = {
  wood: [161, 116, 70],
  ivory: [214, 200, 170],
  hardware: [92, 118, 124],
  blue: [121, 152, 163],
  pink: [171, 128, 146],
  green: [136, 152, 100],
};
const rgba = (c) => [...c.map((v) => v / 255), 1];
// The source GLBs store their vertex colours in linear space; procedural image pixels are sRGB.
const srgb = (c) => c.map((v) => {
  const linear = v / 255;
  return 255 * (linear <= 0.0031308 ? linear * 12.92 : 1.055 * Math.pow(linear, 1 / 2.4) - 0.055);
});
const material = { wood: 0, ivory: 1, colour: 2, metal: 3, mattress: 4, cloth: 5, label: 6 };

function rb(mat, x, y, z, w, h, d, r = 0.006, options = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 0.9, uv: 0.65, ...options });
}
function strip(mat, x, y, z, w, h, d) {
  return box(mat, x, y, z, w, h, d, { uv: 0.7 });
}
function screw(x, y, z, facing = 'z', radius = 0.006) {
  cylinder(material.metal, x, y, z, radius, 0.004, { axis: facing, seg: 8, res: 2 });
}
function pull(x, y, z, length, frontZ) {
  const postZ = frontZ - 0.008;
  for (const sx of [-1, 1]) {
    strip(material.metal, x + sx * length * 0.36, y, postZ, 0.008, 0.016, 0.010);
    screw(x + sx * length * 0.36, y, frontZ - 0.013, 'z', 0.0045);
  }
  cylinder(material.metal, x, y, frontZ - 0.007, 0.005, length, { axis: 'x', seg: 10, res: 2 });
}

async function textures(colour, label, seed) {
  return [
    await woodTexture({ base: srgb(RGB.wood), grain: 0.055 }, { seed: 19, size: 256 }),
    await paintTexture(srgb(RGB.ivory), { seed: 23, size: 128, chips: 1 }),
    await paintTexture(srgb(colour), { seed, size: 128, chips: 1 }),
    await fabricTexture(srgb(RGB.ivory), { seed: 41, size: 128 }),
    await fabricTexture(srgb(colour), { seed: seed + 11, size: 128 }),
    await labelTexture([{ text: label, size: 48, color: '#5c767c' }], {
      width: 256, height: 112, paper: '#f3ead7', border: '#9a825e', radius: 12, out: [128, 56],
    }),
  ];
}

function matList() {
  return [
    { name: 'Original warm wood', texture: 0 },
    { name: 'Original ivory panels', texture: 1 },
    { name: 'Original variant paint', texture: 2 },
    { name: 'Original blue grey hardware', color: rgba(RGB.hardware) },
    { name: 'Ivory mattress fabric', texture: 3 },
    { name: 'Variant pillow and blanket fabric', texture: 4 },
    { name: 'Korean furniture label', texture: 5 },
  ];
}

function bedside(row, colour) {
  const W = row.w, D = row.d, H = row.h;
  const id = row.short;
  const drawerCount = id.includes('003') ? 3 : id.includes('002') ? 2 : 1;
  const faceFront = D / 2 - 0.016;

  // Compact carcass, full-size ivory cap, and a low timber kick rail.
  rb(material.wood, 0, H / 2, -0.012, W - 0.018, H - 0.066, D - 0.050, 0.014, { seg: 2, res: 0.12 });
  rb(material.ivory, 0, H - 0.018, 0, W, 0.036, D, 0.010, { seg: 2, res: 0.12 });
  rb(material.wood, 0, 0.035, -0.006, W - 0.030, 0.070, D - 0.050, 0.009);

  // Four short timber feet, kept inside the catalog footprint.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(material.wood, sx * (W / 2 - 0.050), 0.018, sz * (D / 2 - 0.052), 0.050, 0.036, 0.050, 0.009);
  }

  // Original coloured drawer fronts: one broad front, three module fronts, or two reinforced fronts.
  const y0 = 0.052, y1 = H - 0.058, usable = y1 - y0, gap = drawerCount === 1 ? 0 : 0.009;
  const drawerH = (usable - gap * (drawerCount - 1)) / drawerCount;
  for (let i = 0; i < drawerCount; i++) {
    const cy = y0 + drawerH / 2 + i * (drawerH + gap);
    rb(material.colour, 0, cy, faceFront, W - 0.036, drawerH, 0.022, 0.006, { res: 0.18 });
    // Fine inset edge, two rounded corner fasteners and a slim pull on every drawer.
    for (const sx of [-1, 1]) screw(sx * (W / 2 - 0.040), cy, D / 2 - 0.020, 'z', 0.0042);
    pull(0, cy, D / 2 - 0.006, Math.min(0.105, W * 0.25), D / 2 - 0.003);
    if (i < drawerCount - 1) strip(material.ivory, 0, y0 + (i + 1) * drawerH + i * gap + gap / 2, D / 2 - 0.022, W - 0.045, 0.0025, 0.003);
  }
  // One neat Korean tag on the uppermost drawer, clear of its pull.
  const upperY = y1 - drawerH * 0.29;
  decal(material.label, -W * 0.25, upperY, D / 2 - 0.003, Math.min(0.105, W * 0.27), 0.035, '+z');

  // Ivory reveal beneath the top and a few countersunk fasteners on the visible side panels.
  strip(material.ivory, 0, H - 0.041, D / 2 - 0.037, W - 0.055, 0.004, 0.005);
  for (const sy of [0.12, H - 0.12]) {
    screw(W / 2 - 0.004, sy, -D * 0.19, 'x', 0.005);
    screw(-W / 2 + 0.004, sy, -D * 0.19, 'x', 0.005);
  }
  // Slim air slots on the cabinet sides, finished in the same warm timber tone.
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    strip(material.ivory, sx * (W / 2 - 0.009), H * 0.45 + i * 0.018, -D * 0.17, 0.003, 0.004, 0.090);
  }
}

function storageBed(row, colour) {
  const W = row.w, D = row.d, H = row.h;
  const id = row.short;
  const drawerCount = id.includes('003') ? 4 : id.includes('002') ? 3 : 2;
  const faceZ = D / 2 - 0.028;
  const bodyTop = 0.438, mattressY = 0.505, mattressH = 0.130;

  // Low storage plinth, two long side cheeks, and the open-front drawer backing.
  strip(material.wood, 0, 0.036, 0, W - 0.060, 0.052, D - 0.085);
  for (const sx of [-1, 1]) {
    rb(material.wood, sx * (W / 2 - 0.027), bodyTop / 2, -0.006, 0.054, bodyTop - 0.025, D - 0.055, 0.012, { seg: 2, res: 0.18 });
    // Side panel inset seams and small timber vent grooves near the head end.
    strip(material.ivory, sx * (W / 2 - 0.008), bodyTop - 0.020, 0.03, 0.003, 0.004, D - 0.22);
    for (let i = 0; i < 3; i++) {
      strip(material.ivory, sx * (W / 2 - 0.006), 0.14 + i * 0.026, -D * 0.22, 0.003, 0.004, 0.12);
    }
    for (const z of [-D * 0.40, 0, D * 0.34]) screw(sx * (W / 2 - 0.004), 0.10, z, 'x', 0.0055);
  }
  strip(material.wood, 0, 0.225, -D / 2 + 0.085, W - 0.055, 0.410, 0.045);
  strip(material.wood, 0, 0.220, D / 2 - 0.075, W - 0.060, 0.390, 0.045);

  // Recessed drawer faces retain the original two-, four-, or three-module arrangement.
  const x0 = -W / 2 + 0.018, faceW = W - 0.036, drawerGap = drawerCount === 2 ? 0.010 : 0.009;
  const drawerW = (faceW - drawerGap * (drawerCount - 1)) / drawerCount;
  const y0 = 0.013, y1 = 0.387, faceH = y1 - y0;
  for (let i = 0; i < drawerCount; i++) {
    const x = x0 + drawerW / 2 + i * (drawerW + drawerGap);
    rb(material.colour, x, (y0 + y1) / 2, faceZ, drawerW, faceH, 0.028, 0.006, { res: 0.14 });
    pull(x, (y0 + y1) / 2, D / 2 - 0.009, Math.min(0.087, drawerW * 0.60), D / 2 - 0.003);
    for (const sx of [-1, 1]) screw(x + sx * (drawerW / 2 - 0.014), y0 + 0.018, D / 2 - 0.019, 'z', 0.004);
  }
  // Timber frame rails and ivory separators define the drawer modules without changing their colours.
  strip(material.wood, 0, 0.009, D / 2 - 0.010, W - 0.018, 0.018, 0.020);
  strip(material.wood, 0, 0.420, D / 2 - 0.010, W - 0.018, 0.034, 0.020);
  for (let i = 1; i < drawerCount; i++) {
    const x = x0 + i * drawerW + (i - 0.5) * drawerGap;
    strip(material.ivory, x, 0.222, D / 2 - 0.025, 0.003, 0.340, 0.002);
  }
  decal(material.label, x0 + drawerW / 2, 0.335, D / 2 - 0.012, Math.min(0.084, drawerW * 0.58), 0.030, '+z');

  // Original broad ivory mattress, finished with soft piping and a subtle stitched top seam.
  rb(material.mattress, 0, mattressY, 0, W - 0.045, mattressH, D - 0.070, 0.035, { seg: 2, res: 0.26, uv: 0.8 });
  strip(material.ivory, 0, 0.572, 0, W - 0.105, 0.002, D - 0.155);
  strip(material.ivory, 0, 0.442, 0, W - 0.070, 0.010, D - 0.095);

  // Headboard at the pillow end: original warm wood, shaped edge, inset groove and Korean plaque.
  const headZ = -D / 2 + 0.027;
  rb(material.wood, 0, (H + bodyTop) / 2, headZ, W, H - bodyTop, 0.054, 0.014, { seg: 2, res: 0.16 });
  rb(material.wood, 0, H - 0.030, headZ + 0.002, W - 0.018, 0.036, 0.058, 0.010);
  strip(material.ivory, 0, 0.755, headZ + 0.029, W * 0.72, 0.003, 0.002);
  for (const sx of [-1, 1]) {
    screw(sx * (W / 2 - 0.035), H - 0.082, headZ + 0.029, 'z', 0.006);
  }
  decal(material.label, 0, 0.835, headZ + 0.029, Math.min(0.15, W * 0.28), 0.043, '+z');

  // A single softly rounded pillow and a folded blanket at the foot, in each original's own upholstery colour.
  const pillowW = Math.min(0.60, W * 0.70), pillowD = 0.31, pillowZ = -D / 2 + 0.34;
  rb(material.cloth, 0, 0.612, pillowZ, pillowW, 0.076, pillowD, 0.030, { seg: 2, res: 0.20, uv: 0.7 });
  strip(material.ivory, 0, 0.652, pillowZ, pillowW - 0.060, 0.0015, 0.002);
  strip(material.ivory, 0, 0.652, pillowZ - pillowD * 0.36, pillowW - 0.060, 0.0015, 0.002);
  const blanketW = W * 0.72, blanketD = 0.36, blanketZ = D / 2 - 0.48;
  rb(material.cloth, 0, 0.584, blanketZ, blanketW, 0.028, blanketD, 0.012, { res: 0.18 });
  rb(material.cloth, 0, 0.592, blanketZ + blanketD * 0.30, blanketW - 0.018, 0.012, 0.085, 0.006, { res: 0.10 });
  strip(material.ivory, 0, 0.599, blanketZ + blanketD * 0.30, blanketW - 0.030, 0.0015, 0.002);
  strip(material.ivory, 0, 0.599, blanketZ + blanketD * 0.34, blanketW - 0.030, 0.0015, 0.002);

  // Timber corner feet, restrained edge bands, and paired metal bolts at the exposed drawer end.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    strip(material.wood, sx * (W / 2 - 0.050), 0.014, sz * (D / 2 - 0.050), 0.052, 0.028, 0.052);
  }
  for (const sx of [-1, 1]) {
    screw(sx * (W / 2 - 0.027), 0.423, D / 2 - 0.010, 'z', 0.0055);
  }
}

export default async function make(row) {
  const id = row.short || '';
  const colour = id.includes('003') ? RGB.pink : id.includes('002') ? RGB.green : RGB.blue;
  const isBed = id.includes('storage-bed');
  const label = isBed ? '침구' : '협탁';
  const seed = id.includes('003') ? 73 : id.includes('002') ? 67 : 59;
  const tx = await textures(colour, label, seed);
  if (isBed) storageBed(row, colour);
  else bedside(row, colour);
  return { materials: matList(), textures: tx };
}
