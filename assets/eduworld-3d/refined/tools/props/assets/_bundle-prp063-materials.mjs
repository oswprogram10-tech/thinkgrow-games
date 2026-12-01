// Each entry was sampled independently from its own original GLB's COLOR_0 data.
// Those colors are linear; these are their sRGB equivalents for the texture recipes.
// Keep the accepted open variants on their existing materials and textures.
import { PALETTE as P, woodTexture, paintTexture, metalTexture } from '../../style.mjs';

const SOURCE = {
  'interior-200-art-supply-organizer-003-v1': {
    wood: [208, 180, 143], ivory: [236, 229, 213], front: [214, 188, 199], hardware: [162, 181, 185],
    frontName: 'Original pink drawer enamel',
  },
  'interior-200-instrument-cabinet-001-v1': {
    wood: [208, 180, 143], ivory: [236, 229, 213], front: [183, 203, 209], hardware: [162, 181, 185],
    frontName: 'Original light-blue solid door enamel',
  },
  'interior-200-instrument-cabinet-003-v1': {
    wood: [208, 180, 143], ivory: [236, 229, 213], front: [214, 188, 199], hardware: [162, 181, 185],
    frontName: 'Original pink solid door enamel',
  },
};

const rgba = c => [...c.map(v => v / 255), 1];

export async function restoredMaterials(short, printSheet) {
  const look = SOURCE[short];
  if (!look) return null;
  return {
    materials: [
      { name: 'Original warm tan wood', texture: 0 },
      { name: 'Mint enamel details', texture: 1, color: rgba(P.mint) },
      { name: 'Sky enamel details', texture: 1, color: rgba(P.sky) },
      { name: 'Blush enamel details', texture: 1, color: rgba(P.blush) },
      { name: 'Butter enamel details', texture: 1, color: rgba(P.butter) },
      { name: 'Peach enamel details', texture: 1, color: rgba(P.peach) },
      { name: 'Navy recessed detail', color: rgba(P.navy) },
      { name: 'Original blue-grey brushed hardware', texture: 2 },
      { name: 'Korean labels and school icons', texture: 3 },
      { name: 'Soft rubber bumpers', color: [0.30, 0.34, 0.34, 1] },
      { name: look.frontName, texture: 4 },
      { name: 'Original warm ivory panels', texture: 5 },
    ],
    textures: [
      await woodTexture({ base: look.wood, grain: .025 }, { size: 128, seed: 632, marks: true }),
      await paintTexture(P.ivory, { size: 128, seed: 631, chips: .997, under: P.sand }),
      await metalTexture(look.hardware, { size: 128, seed: 633 }),
      await printSheet(),
      // One color, without an additional tint multiplier or reflection streaks.
      await paintTexture(look.front, { size: 128, seed: 634, chips: 1 }),
      await paintTexture(look.ivory, { size: 128, seed: 635, chips: 1 }),
    ],
    // Short contact shadows keep the sampled pink/blue solid panels from reading as cloudy glass.
    bake: { far: .065, strength: .28 },
  };
}
