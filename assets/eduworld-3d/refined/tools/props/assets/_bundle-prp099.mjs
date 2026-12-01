import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { WOODS, woodTexture, paintTexture, labelTexture } from '../../style.mjs';

const RGB = {
  wood: [161, 116, 70],
  ivory: [214, 200, 170],
  blue: [121, 152, 163],
  rose: [171, 128, 146],
  olive: [136, 152, 100],
  metal: [92, 118, 124],
};
// Source vertex colours are stored in linear space; textures use sRGB texels.
const toSrgb = (rgb) => rgb.map((v) => {
  const c = v / 255;
  return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
});
const DISPLAY = Object.fromEntries(Object.entries(RGB).map(([key, value]) => [key, toSrgb(value)]));
const hex = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const MAT = { wood: 0, ivory: 1, door: 2, metal: 3, label: 4 };
const SOFT = { seg: 1, res: 0.42, uv: 0.7 };
const SMALL = { seg: 1, res: 1.2, uv: 0.6 };

function soft(material, x, y, z, w, h, d, r = 0.004, opt = SMALL) {
  return roundedBox(material, x, y, z, w, h, d, r, opt);
}

function plate(material, x, y, z, w, h, d) {
  return box(material, x, y, z, w, h, d, { uv: 0.5 });
}

function screw(x, y, z, radius = 0.0032) {
  cylinder(MAT.metal, x, y, z, radius, 0.004, { axis: 'z', seg: 8, uv: 0.18 });
}

function hinge(x, y, z) {
  plate(MAT.metal, x, y, z, 0.015, 0.054, 0.005);
  screw(x, y - 0.017, z + 0.003, 0.0028);
  screw(x, y + 0.017, z + 0.003, 0.0028);
}

function handle(x, y, z) {
  // A slim pull with two round stand-offs, all kept inside the cabinet's front plane.
  soft(MAT.metal, x, y, z, 0.012, 0.105, 0.012, 0.005, { ...SMALL, res: 0.8 });
  for (const dy of [-0.041, 0.041]) {
    cylinder(MAT.metal, x, y + dy, z, 0.008, 0.01, { axis: 'z', seg: 8, bevel: 0.001, uv: 0.2 });
  }
}

export default async function make(row) {
  const { w: W, d: D, h: H, short } = row;
  const sliding = short.includes('sliding-cabinet');
  const detail = short.endsWith('-003-v1') ? 'modular' : short.endsWith('-002-v1') ? 'reinforced' : 'basic';
  const count = detail === 'modular' ? 4 : detail === 'reinforced' ? 3 : 2;
  const doorRgb = detail === 'modular' ? RGB.rose : detail === 'reinforced' ? RGB.olive : RGB.blue;
  const doorSeed = detail === 'modular' ? 993 : detail === 'reinforced' ? 992 : 991;

  const topY = H - 0.013;
  const topH = 0.026;
  const caseBottom = 0.04;
  const doorBottom = 0.06;
  const doorTop = H - 0.05;
  const doorH = doorTop - doorBottom;
  const doorT = 0.022;
  const doorZ = D / 2 - 0.026;
  const doorFace = doorZ + doorT / 2;
  const boundsX = W / 2;
  const boundsZ = D / 2;

  // Open the front of the case so the colored leaves remain the visible front surface.
  soft(MAT.ivory, 0, topY, 0, W, topH, D, 0.012, { ...SOFT, seg: 2, res: 0.36 });

  // Recessed rear board, inner door backing, side cheeks and a solid low deck.
  soft(MAT.wood, 0, H / 2, -boundsZ + 0.021, W - 0.052, H - 0.09, 0.022, 0.005, SOFT);
  soft(MAT.wood, 0, H / 2, boundsZ - 0.053, W - 0.05, H - 0.1, 0.012, 0.003, SOFT);
  for (const side of [-1, 1]) {
    soft(MAT.wood, side * (boundsX - 0.014), (caseBottom + H - topH) / 2, 0,
      0.028, H - topH - caseBottom, D - 0.055, 0.006, SOFT);
  }
  soft(MAT.wood, 0, caseBottom + 0.018, 0, W - 0.05, 0.036, D - 0.04, 0.004, SMALL);

  // Four low rubberized feet set the cabinet on the floor; the warm toe rail bridges them.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    soft(MAT.metal, sx * (W / 2 - 0.075), 0.02, sz * (D / 2 - 0.065), 0.046, 0.04, 0.044, 0.006, SMALL);
  }
  soft(MAT.wood, 0, 0.058, boundsZ - 0.03, W - 0.045, 0.036, 0.04, 0.004, SMALL);

  // Narrow front stiles and a softly rounded top rail frame the colored doors.
  for (const side of [-1, 1]) {
    plate(MAT.wood, side * (boundsX - 0.006), H / 2, boundsZ - 0.012, 0.012, H - 0.06, 0.024);
  }
  soft(MAT.wood, 0, H - 0.039, boundsZ - 0.012, W - 0.018, 0.022, 0.024, 0.003, SMALL);
  soft(MAT.wood, 0, 0.055, boundsZ - 0.012, W - 0.018, 0.03, 0.024, 0.003, SMALL);

  const gap = 0.008;
  const panelWidth = (W - 0.024 - gap * (count - 1)) / count;
  const panelStart = -W / 2 + 0.012;
  const centers = [];
  for (let i = 0; i < count; i++) {
    const x = panelStart + panelWidth / 2 + i * (panelWidth + gap);
    centers.push(x);
    soft(MAT.door, x, (doorBottom + doorTop) / 2, doorZ, panelWidth, doorH, doorT, 0.006,
      { ...SOFT, res: 0.46 });

    // Hairline raised panel moulding, matched to the door paint, with small even reveals.
    const insetX = Math.max(0.025, panelWidth * 0.07);
    const insetY = Math.min(0.055, doorH * 0.08);
    const lineZ = doorFace + 0.0015;
    plate(MAT.door, x, doorBottom + insetY, lineZ, panelWidth - insetX * 2, 0.004, 0.002);
    plate(MAT.door, x, doorTop - insetY, lineZ, panelWidth - insetX * 2, 0.004, 0.002);
    for (const side of [-1, 1]) {
      plate(MAT.door, x + side * (panelWidth / 2 - insetX), (doorBottom + doorTop) / 2,
        lineZ, 0.004, doorH - insetY * 2, 0.002);
    }

    const handleSide = i % 2 === 0 ? 1 : -1;
    const hx = x + handleSide * (panelWidth / 2 - Math.min(0.052, panelWidth * 0.13));
    const hy = doorBottom + doorH * 0.56;
    const hz = boundsZ - 0.009;
    handle(hx, hy, hz);

    if (!sliding) {
      const hingeSide = -handleSide;
      const hX = x + hingeSide * (panelWidth / 2 - 0.01);
      hinge(hX, doorBottom + 0.105, doorFace + 0.004);
      hinge(hX, doorTop - 0.105, doorFace + 0.004);
    }

    // A small manufacturer-style screw pair at the lower panel corners.
    for (const side of [-1, 1]) screw(x + side * (panelWidth / 2 - 0.018), doorBottom + 0.025, doorFace + 0.003, 0.0027);
  }

  // Fine top-board joints line up with the original modular door divisions.
  for (let i = 1; i < count; i++) {
    const x = panelStart + i * panelWidth + (i - 0.5) * gap;
    plate(MAT.wood, x, H - 0.0015, 0, 0.003, 0.003, D - 0.06);
    plate(MAT.wood, x, (doorBottom + doorTop) / 2, boundsZ - 0.036, 0.006, doorH - 0.018, 0.01);
  }

  if (sliding) {
    // Visible metal tracks and guide screws distinguish the paired sliding leaves from hinged sideboard doors.
    const trackZ = boundsZ - 0.011;
    for (const y of [doorBottom - 0.006, doorTop + 0.006]) {
      soft(MAT.metal, 0, y, trackZ, W - 0.045, 0.007, 0.014, 0.002, SMALL);
      for (const x of [-W * 0.38, -W * 0.13, W * 0.13, W * 0.38]) screw(x, y, trackZ + 0.008, 0.0026);
    }
    // Small low finger pulls echo the originals' short bottom tabs.
    for (const i of [0, count - 1]) {
      const x = centers[i];
      soft(MAT.metal, x, doorBottom + 0.025, boundsZ - 0.01, 0.009, 0.038, 0.008, 0.003, SMALL);
    }
  }

  // One key escutcheon and a Korean category label on the first leaf.
  const lockX = centers[Math.min(1, centers.length - 1)] - 0.045;
  const lockY = doorBottom + 0.18;
  cylinder(MAT.metal, lockX, lockY, boundsZ - 0.009, 0.010, 0.006, { axis: 'z', seg: 10, bevel: 0.001, uv: 0.2 });
  plate(MAT.wood, lockX, lockY, boundsZ - 0.0055, 0.0025, 0.008, 0.001);
  const labelX = centers[0] - panelWidth * 0.16;
  const labelY = doorTop - 0.055;
  decal(MAT.label, labelX, labelY, doorFace + 0.002, Math.min(0.145, panelWidth * 0.55), 0.052, '+z');

  // Rear horizontal joinery seam from the source models, plus a second division on the taller modular cabinet.
  const backStripeYs = detail === 'modular' && sliding ? [H * 0.36, H * 0.69] : [H * 0.52];
  for (const y of backStripeYs) {
    soft(MAT.ivory, 0, y, -boundsZ + 0.011, W - 0.07, 0.01, 0.003, 0.001, SMALL);
  }

  // Four short side vents and a shallow pair of reinforcement tabs on the split-frame version.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      plate(MAT.metal, side * (boundsX - 0.002), H * 0.72 + i * 0.012, -D * 0.12, 0.004, 0.004, 0.07);
    }
  }
  if (detail === 'reinforced') {
    for (const side of [-1, 1]) {
      for (const y of [doorBottom + 0.045, doorTop - 0.045]) {
        const x = side * (boundsX - 0.035);
        plate(MAT.metal, x, y, doorFace + 0.004, 0.042, 0.012, 0.005);
        screw(x - 0.014, y, doorFace + 0.008, 0.0028);
        screw(x + 0.014, y, doorFace + 0.008, 0.0028);
      }
    }
  }

  const materials = [
    { name: 'Original warm tan wood', texture: 0 },
    { name: 'Original pale ivory top', texture: 1 },
    { name: 'Original colored cabinet fronts', texture: 2 },
    { name: 'Original blue-grey fittings', color: rgba(RGB.metal) },
    { name: 'Korean category label', texture: 3 },
  ];
  const textures = [
    await woodTexture({ ...WOODS.oak, base: DISPLAY.wood, grain: 0.018 }, { seed: 99, size: 128, marks: true }),
    await woodTexture({ ...WOODS.birch, base: DISPLAY.ivory, grain: 0.004 }, { seed: 100, size: 128, marks: false }),
    await paintTexture(toSrgb(doorRgb), { seed: doorSeed, size: 128, chips: 0.9995, under: DISPLAY.wood }),
    await labelTexture([
      { text: '교실 자료', size: 36 },
      { text: '정리 보관', size: 27, color: '#5c767c' },
    ], { width: 320, height: 128, paper: hex(DISPLAY.ivory), border: hex(DISPLAY.wood), radius: 10, out: [192, 80] }),
  ];

  return { materials, textures };
}
