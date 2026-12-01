import { drawing, labelTexture, metalTexture, paintTexture, woodTexture } from '../../style.mjs';

// Sampled independently from each original GLB's COLOR_0; all material factors are white.
// These are the sRGB bytes decoded from those linear vertex colours, not sibling substitutions.
const ORIGINAL_COLOURS = {
  'interior-200-sheet-music-cabinet-001-v1': {
    wood: [208, 180, 143], ivory: [236, 229, 213], face: [183, 203, 209], metal: [162, 181, 185],
  },
  'interior-200-sheet-music-cabinet-003-v1': {
    wood: [208, 180, 143], ivory: [236, 229, 213], face: [214, 188, 199], metal: [162, 181, 185],
  },
  'interior-200-sheet-music-cabinet-002-v1': {
    wood: [208, 180, 143], ivory: [236, 229, 213], face: [193, 203, 168], metal: [162, 181, 185],
  },
  'interior-200-drying-rack-001-v1': { wood: [208, 180, 143], ivory: [236, 229, 213] },
  'interior-200-drying-rack-003-v1': { wood: [208, 180, 143], ivory: [236, 229, 213] },
  'interior-200-drying-rack-002-v1': { wood: [208, 180, 143], ivory: [236, 229, 213] },
};

// Equal source colours use identical texture recipes across all six assets.
const shared = new Map();
function cached(key, make) {
  if (!shared.has(key)) shared.set(key, make());
  return shared.get(key);
}

export async function commonTextures(short) {
  const source = ORIGINAL_COLOURS[short];
  if (!source) throw new Error(`Missing original palette for ${short}`);
  const cabinet = Boolean(source.face);
  const woodBase = cabinet ? source.wood : source.ivory;
  const wood = await cached(`wood:${woodBase}`, () => woodTexture({ base: woodBase, grain: cabinet ? 0.006 : 0.012 }, { seed: 84, size: 128, marks: false }));
  const darkWood = await cached(`frame:${source.wood}`, () => woodTexture({ base: source.wood, grain: 0.008 }, { seed: 89, size: 128, marks: false }));
  const paint = cabinet ? await cached(`paint:${source.face}`, () => paintTexture(source.face, { seed: 94, size: 128, chips: 1.1 })) : null;
  // Rack brackets are an added detail; use the bundle's original cool-metal finish.
  const metalColour = source.metal || [162, 181, 185];
  const metal = await cached(`metal:${metalColour}`, () => metalTexture(metalColour, { seed: 97, size: 128 }));
  const label = await cached('category-label', () => labelTexture([{ text: '미술·음악 자료', size: 39 }, { text: '분류 보관', size: 32, color: '#746653' }], {
    width: 320, height: 140, paper: '#fffaf0', border: '#b69c70', out: [128, 64],
  }));
  const art = await cached('children-artwork', () => drawing('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"><rect width="160" height="100" fill="#c9e7ee"/><circle cx="125" cy="22" r="13" fill="#f3c961"/><path d="M0 74 Q35 45 68 75 T160 65 V100 H0Z" fill="#8cbf8a"/><path d="M50 74V49L76 30 103 49V75Z" fill="#e99d83"/><path d="M69 75V57H84V75Z" fill="#f5e7bb"/><path d="M18 18h32M22 25h24" stroke="#f8f4e8" stroke-width="3" stroke-linecap="round"/></svg>', 160, 100));
  return { wood, darkWood, paint, metal, label, art };
}
