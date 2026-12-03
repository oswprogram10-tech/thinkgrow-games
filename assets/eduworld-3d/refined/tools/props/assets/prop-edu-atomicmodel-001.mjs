// Carbon-12 display: source-position lesson geometry with finished museum fittings.
import { cylinder, roundedBox, decal } from '../../kit.mjs';
import { drawing, PALETTE } from '../../style.mjs';
import { readOriginal, preservePart, sourceColor, lathe } from './_bundle-prp366.mjs';

export default async function make(row) {
  const { components } = readOriginal();
  const orbitals = components.filter(c => c.material === 1 && c.size[1] > 1);
  const particles = components.filter(c => c.material === 2);
  const sourceMin = [0, 1, 2].map(a => Math.min(...components.map(c => c.min[a])));
  const sourceMax = [0, 1, 2].map(a => Math.max(...components.map(c => c.max[a])));
  const scale = [row.w, row.h, row.d].map((v, a) => v / (sourceMax[a] - sourceMin[a]));
  const sourceBase = components.find(c => c.material === 0);
  const baseColor = sourceColor(sourceBase);
  const darkestCap = sourceBase.colors.reduce((a, b) => a[0] < b[0] ? a : b);
  const baseCapColor = darkestCap.map((v, i) => i === 3 ? v : v * (1 - sourceBase.sourceMaterial.pbrMetallicRoughness.metallicFactor));
  const brassColor = sourceColor(orbitals[0]);
  const BLACK = 0, BRASS = 1, RED = 2, BLUE = 3, GREEN = 4, INK = 5, TRIM = 6, TITLE = 7, LEGEND = 8, INVENTORY = 9, CAPS = 10;
  const materials = [
    { name: 'Original charcoal enamel', color: baseColor },
    { name: 'Original brass, metallic compensation 0.28', color: brassColor },
    { name: 'Original red protons', color: sourceColor(particles[0]) },
    { name: 'Original blue neutrons', color: sourceColor(particles[6]) },
    { name: 'Original green electrons', color: sourceColor(particles[12]) },
    { name: 'Charcoal recesses and rubber', color: baseColor.map((v, i) => i === 3 ? v : v * 0.55) },
    { name: 'Brass edge and screw heads', color: brassColor.map((v, i) => i === 3 ? v : v * 1.2) },
    { name: 'Korean title plaque', texture: 0 },
    { name: 'Carbon-12 particle key', texture: 1 },
    { name: 'Museum inventory', texture: 2 },
    { name: 'Original darker plinth end faces', color: baseCapColor },
  ];

  // Preserve the three source paths, cross-sections, inclinations and thicknesses.
  orbitals.forEach(c => preservePart(c, BRASS, scale));
  particles.forEach((c, i) => preservePart(c, i < 6 ? RED : i < 12 ? BLUE : GREEN, scale, true));

  // Same two-tier plinth, same 0.70 / 0.56 m diameters and 0.06 / 0.08 m heights.
  const plinthBands = [CAPS, BLACK, BLACK, BLACK, BLACK, CAPS, CAPS];
  lathe(plinthBands, [[0, 0], [0.342, 0], [0.348, 0.002], [0.35, 0.006], [0.35, 0.054], [0.348, 0.058], [0.342, 0.06], [0, 0.06]], 32);
  lathe(plinthBands, [[0, 0.06], [0.273, 0.06], [0.278, 0.062], [0.28, 0.067], [0.28, 0.133], [0.278, 0.138], [0.273, 0.14], [0, 0.14]], 32);
  // Discreet lower molding seam and rubber contact band, within the original footprint.
  lathe(INK, [[0.349, 0.007], [0.3501, 0.009], [0.3501, 0.012], [0.349, 0.014]], 32);
  lathe(INK, [[0.279, 0.065], [0.2802, 0.067], [0.2802, 0.07], [0.279, 0.072]], 32);

  // Original turned brass foot and full-width support: 0.24 m foot, 0.048 m post.
  lathe(BRASS, [[0, 0.14], [0.118, 0.14], [0.12, 0.142], [0.118, 0.145], [0.081, 0.179], [0.078, 0.18], [0, 0.18]], 24);
  cylinder(BRASS, 0, 0.53, 0, 0.024, 0.7, { seg: 12, bevel: 0.001, res: 1 });
  lathe(TRIM, [[0.024, 0.181], [0.031, 0.182], [0.032, 0.184], [0.032, 0.196], [0.03, 0.198], [0.024, 0.198]], 16);
  lathe(BRASS, [[0.024, 0.812], [0.027, 0.813], [0.027, 0.823], [0.024, 0.825]], 12);

  // Mounting bolts, washers, engraved slots and the post's radial set screw.
  for (const x of [-0.066, 0.066]) for (const z of [-0.049, 0.049]) {
    cylinder(INK, x, 0.1808, z, 0.011, 0.002, { seg: 10, res: 1 });
    cylinder(TRIM, x, 0.1821, z, 0.0075, 0.002, { seg: 8, res: 1 });
    roundedBox(INK, x, 0.1833, z, 0.008, 0.0007, 0.0012, 0.0003, { seg: 1, res: 1 });
  }
  cylinder(TRIM, 0, 0.19, 0.032, 0.005, 0.004, { axis: 'z', seg: 6, res: 1 });
  roundedBox(INK, 0, 0.19, 0.0344, 0.005, 0.001, 0.0006, 0.0002, { seg: 1, res: 1 });

  // The original front plaque stays on +z, with rounded brass edging and inset lettering.
  roundedBox(BRASS, 0, 0.1, 0.283, 0.24, 0.06, 0.005, 0.002, { seg: 1, res: 1 });
  decal(TITLE, 0, 0.1, 0.288, 0.216, 0.044, '+z');
  for (const x of [-0.109, 0.109]) {
    cylinder(TRIM, x, 0.1, 0.288, 0.0037, 0.0025, { axis: 'z', seg: 8, res: 1 });
    roundedBox(INK, x, 0.1, 0.2896, 0.0044, 0.0008, 0.0005, 0.0002, { seg: 1, res: 1 });
  }
  decal(LEGEND, 0, 0.1423, 0.184, 0.26, 0.092, 'up');
  decal(INVENTORY, 0, 0.101, -0.2824, 0.112, 0.03, '-z');

  const ink = '#182128', gold = '#d8b249', paper = `rgb(${PALETTE.ivory.join(',')})`;
  const svg = (w, h, content, bg = ink) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="6" fill="${bg}"/>${content}</svg>`;
  const text = (x, y, value, size, color = paper) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${color}">${value}</text>`;
  const textures = [
    await drawing(svg(512, 104, text(256, 72, '탄소 원자 · ¹²C', 58, gold)), 512, 104),
    await drawing(svg(512, 128,
      ['#f74731', '#3b7ded', '#33e49a'].map((c, i) =>
        text(88 + i * 168, 40, ['양성자', '중성자', '전자'][i], 32) +
        text(88 + i * 168, 102, ['6 p⁺', '6 n⁰', '6 e⁻'][i], 48, c)).join('')), 512, 128),
    await drawing(svg(384, 96, text(192, 39, '과학 교구  C–12', 29, gold) + text(192, 76, 'EDU · 006', 25)), 384, 96),
  ];
  return { materials, textures, bake: { strength: 0.01 } };
}
