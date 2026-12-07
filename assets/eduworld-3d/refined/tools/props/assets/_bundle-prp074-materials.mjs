import { PALETTE, WOODS, woodTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

// Sampled independently from each original GLB's COLOR_0, under its named
// WoodAndPanels / FrameAndDetails / Upholstery materials. These are linear
// values: putting their byte equivalents in an sRGB texture changes the look.
export const ORIGINALS = {
  'interior-200-single-bed-001-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    sheet: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    pillow: [0.47353148460388184, 0.5972017645835876, 0.637596845626831],
    variant: 'legs',
  },
  'interior-200-single-bed-003-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    sheet: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    pillow: [0.672443151473999, 0.5028864741325378, 0.5711248517036438],
    variant: 'panels',
  },
  'interior-200-single-bed-002-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    sheet: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    pillow: [0.533276379108429, 0.5972017645835876, 0.3915724754333496],
    variant: 'braced',
  },
  'interior-200-bunk-bed-001-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    metal: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
    sheet: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    pillow: [0.47353148460388184, 0.5972017645835876, 0.637596845626831],
    variant: 'legs', upper: 0.93, bars: 4, steps: 5,
  },
  'interior-200-bunk-bed-003-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    metal: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
    sheet: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    pillow: [0.672443151473999, 0.5028864741325378, 0.5711248517036438],
    variant: 'panels', upper: 1.09, bars: 6, steps: 7,
  },
  'interior-200-bunk-bed-002-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    metal: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
    sheet: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    pillow: [0.533276379108429, 0.5972017645835876, 0.3915724754333496],
    variant: 'braced', upper: 1.01, bars: 5, steps: 6,
  },
};

export const M = {
  WOOD: 0, SHEET: 1, PILLOW: 2, METAL: 3, SEAM: 4, PILLOW_SEAM: 5,
  WOOD_INSET: 6, HARDWARE: 7, FELT: 8, LABEL: 9, EMBROIDERY: 10,
};

const tint = (color, amount = 1) => [...color.map(v => Math.min(1, v * amount)), 1];
const palette = name => [...PALETTE[name].map(v => v / 255), 1];

let sharedTextures;
async function texturesOf() {
  // Neutral, shared texture maps leave the original linear material tints in
  // charge of hue. All six GLBs embed the same four small texture recipes.
  if (!sharedTextures) sharedTextures = Promise.all([
    woodTexture({ ...WOODS.oak, base: [255, 255, 255], grain: 0.026 }, { seed: 74, size: 256, marks: true }),
    fabricTexture([255, 255, 255], { seed: 74, size: 128 }),
    metalTexture([255, 255, 255], { seed: 74, size: 128 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <rect width="512" height="512" fill="#fff"/>
      <g fill="none" stroke="#d5d1c9" stroke-width="2">
        <rect x="9" y="9" width="238" height="110" rx="13"/>
        <rect x="265" y="9" width="238" height="110" rx="13"/>
        <rect x="9" y="137" width="238" height="110" rx="13"/>
        <rect x="265" y="137" width="238" height="110" rx="13"/>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#756958">
        <text x="128" y="78" font-size="34">포근한 쉼</text>
        <text x="384" y="82" font-size="56">1층</text>
        <text x="128" y="210" font-size="56">2층</text>
        <text x="384" y="207" font-size="39">천천히</text>
        <text x="128" y="302" font-size="29">순면 100%</text>
        <text x="128" y="349" font-size="24">30°C · 손세탁</text>
        <text x="384" y="335" font-size="35">꿈 노트</text>
        <text x="128" y="461" font-size="30">차곡차곡</text>
      </g>
      <g fill="none" stroke="#d5d1c9" stroke-width="3" stroke-dasharray="5 5">
        <rect x="12" y="269" width="232" height="104" rx="5"/>
        <rect x="268" y="269" width="232" height="104" rx="5"/>
      </g>
      <g stroke="#dfdcd6" stroke-width="5" stroke-linecap="round">
        <path d="M334 420a24 24 0 1 0 26 33a28 28 0 0 1-26-33" fill="#f2f0eb"/>
        <path d="M411 420v24m-12-12h24M448 459v18m-9-9h18"/>
      </g>
    </svg>`, 512, 512),
  ]);
  return sharedTextures;
}

export async function makeMaterials(short) {
  const look = ORIGINALS[short];
  if (!look) throw new Error(`Unknown prp074 original: ${short}`);
  return {
    look,
    materials: [
      { name: 'Original warm tan wood', color: tint(look.wood), texture: 0 },
      { name: 'Original ivory cotton', color: tint(look.sheet), texture: 1 },
      { name: 'Original variant pillow', color: tint(look.pillow), texture: 1 },
      { name: 'Original blue grey rails and ladder', color: tint(look.metal || look.wood), texture: 2 },
      { name: 'Ivory stitched seams', color: tint(look.sheet, 0.84) },
      { name: 'Matching pillow stitching', color: tint(look.pillow, 0.85) },
      { name: 'Warm wood joinery recess', color: tint(look.wood, 0.77), texture: 0 },
      { name: 'Recessed brass fittings', color: palette('brass'), texture: 2 },
      { name: 'Felt floor protectors', color: palette('warmGrey'), texture: 1 },
      { name: 'Small cotton and bed labels', color: tint(look.sheet), texture: 3 },
      { name: 'Tone on tone pillow embroidery', color: tint(look.pillow), texture: 3 },
    ],
    textures: await texturesOf(),
  };
}
