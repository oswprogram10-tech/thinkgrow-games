// Independently sampled from each named original GLB's COLOR_0 accessor,
// multiplied by its (white) material baseColorFactor. These are linear RGB.
// Convert to sRGB for the shared style.mjs texture recipes: the game decodes
// base-colour textures as sRGB, whereas COLOR_0 is already linear.
export const ORIGINAL_LINEAR = {
  'interior-200-play-table-001-v1': {
    top: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-play-table-003-v1': {
    top: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-play-table-002-v1': {
    top: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-crib-001-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    mattress: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    bedding: [0.47353148460388184, 0.5972017645835876, 0.637596845626831],
  },
  'interior-200-crib-003-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    mattress: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    bedding: [0.672443151473999, 0.5028864741325378, 0.5711248517036438],
  },
  'interior-200-crib-002-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    mattress: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    bedding: [0.533276379108429, 0.5972017645835876, 0.3915724754333496],
  },
};

export function originalColors(short) {
  const sample = ORIGINAL_LINEAR[short];
  if (!sample) throw new Error(`No original colour sample for ${short}`);
  return Object.fromEntries(Object.entries(sample).map(([part, color]) => [
    part,
    color.map((v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)),
  ]));
}
