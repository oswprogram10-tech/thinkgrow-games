// Colours sampled independently from each original's material * COLOR_0.
// Originals use linear float colours, not sRGB texture bytes. Preserve that
// boundary: a neutral shared texture supplies grain; its tint supplies colour.
import sharp from 'sharp';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../../style.mjs';

const SOURCE = {
  'interior-200-classroom-cart-001-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    shelf: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    dark: [0.22322796285152435, 0.31398871541023254, 0.3277781009674072],
    wheel: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-classroom-cart-003-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    shelf: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    dark: [0.22322796285152435, 0.31398871541023254, 0.3277781009674072],
    wheel: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-classroom-cart-002-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    shelf: [0.838798999786377, 0.7835378050804138, 0.6653872728347778],
    dark: [0.22322796285152435, 0.31398871541023254, 0.3277781009674072],
    wheel: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-triptych-blackboard-001-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    board: [0.38642942905426025, 0.5088813304901123, 0.3762621283531189],
    accent: [0.47353148460388184, 0.5972017645835876, 0.637596845626831],
  },
  'interior-200-triptych-blackboard-003-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    board: [0.38642942905426025, 0.5088813304901123, 0.3762621283531189],
    accent: [0.672443151473999, 0.5028864741325378, 0.5711248517036438],
  },
  'interior-200-triptych-blackboard-002-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    board: [0.38642942905426025, 0.5088813304901123, 0.3762621283531189],
    accent: [0.533276379108429, 0.5972017645835876, 0.3915724754333496],
  },
};

const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const paletteLinear = (c) => c.map(v => linear(v / 255));
const rgba = (c) => [...c, 1];
const displayColor = (c) => c.map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
const rgb = (c) => `rgb(${c.join(',')})`;

// Measure decoded texels so noise, grain and JPEG rounding cannot darken a tint.
// All main source colours remain well below 1 after this small normalization.
async function measured(image) {
  const { data, info } = await sharp(image.data).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const mean = [0, 0, 0], pixels = info.width * info.height;
  for (let i = 0; i < data.length; i += info.channels) {
    for (let k = 0; k < 3; k++) mean[k] += linear(data[i + k] / 255) / pixels;
  }
  return { image, mean };
}

let shared;
function sharedTextures() {
  return shared ??= Promise.all([
    woodTexture({ base: [250, 250, 250], grain: .028 }, { size: 256, seed: 9240, marks: true }),
    paintTexture([250, 250, 250], { size: 128, seed: 9250, chips: 1 }),
    metalTexture([250, 250, 250], { size: 128, seed: 9280 }),
  ]).then(images => Promise.all(images.map(measured)));
}

const tinted = (name, c, surface, texture) => ({
  name, texture, color: rgba(c.map((v, k) => v / surface.mean[k])),
});

export async function cartTextures(row, variant) {
  const source = SOURCE[row.short];
  if (!source?.shelf) throw Error(`No sampled cart colours for ${row.short}`);
  const [wood, paint, metal] = await sharedTextures();
  return {
    materials: [
      tinted('Original light tan timber, softly grained', source.wood, wood, 0),
      tinted('Original ivory shelf panels and front edges', source.shelf, paint, 1),
      tinted('Original deep blue-grey frame hardware', source.dark, paint, 1),
      tinted('Original blue-grey caster wheels', source.wheel, metal, 2),
      { name: 'Cart shelf labels', texture: 3 },
      { name: 'Unused blackboard accent slot', color: rgba(paletteLinear(P.sky)) },
      { name: 'Unused brushed steel slot', color: rgba(paletteLinear(P.steel)) },
      { name: 'Unused chalk slot', color: rgba(paletteLinear(P.ivory)) },
      { name: 'Unused ivory slot', color: rgba(paletteLinear(P.ivory)) },
    ],
    textures: [
      wood.image, paint.image, metal.image,
      await labelTexture([
        { text: variant === 2 ? '교구 · 수학' : variant === 3 ? '책 · 미술' : '교실 수납', size: 31 },
        { text: variant === 2 ? '정리해요' : '함께 써요', size: 24, color: '#5d7480' },
      ], { width: 320, height: 140, out: [256, 112], border: '#c98f61', paper: '#f8f0dd' }),
    ],
    // A short contact-shadow reach keeps the ivory shelves and cubby edges
    // close to the original lightness instead of shading the whole interior.
    bake: { strength: .16, far: .065 },
  };
}

async function boardTexture(source, code) {
  const board = rgb(displayColor(source.board)), chalk = rgb(P.ivory), accent = rgb(displayColor(source.accent));
  const words = code === '003' ? '다 함께 · 책읽기' : code === '002' ? '오늘의 배움' : '생각을 그려요';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${board}"/>` +
    `<path d="M48 166Q145 112 240 166T432 166M71 340Q170 286 265 340T450 340" fill="none" stroke="${chalk}" stroke-width="10" stroke-linecap="round" opacity=".9"/>` +
    `<text x="256" y="258" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="42" fill="${chalk}">${words}</text>` +
    `<circle cx="76" cy="86" r="18" fill="${accent}"/><path d="M66 86h20M76 76v20" stroke="${chalk}" stroke-width="5"/></svg>`;
  return drawing(svg, 512, 512);
}

export async function boardSurfaces(row, code) {
  const source = SOURCE[row.short];
  if (!source?.board) throw Error(`No sampled board colours for ${row.short}`);
  const [wood, paint, metal] = await sharedTextures();
  return {
    materials: [
      tinted('Original light tan wood frame', source.wood, wood, 0),
      { name: 'Unused ivory shelf slot', color: rgba(paletteLinear(P.ivory)) },
      { name: 'Unused dark hardware slot', color: rgba(paletteLinear(P.charcoal)) },
      { name: 'Unused wheel slot', color: rgba(paletteLinear(P.steel)) },
      tinted('Original pale sage green board', source.board, paint, 1),
      tinted(`Original ${code} board accent`, source.accent, paint, 1),
      tinted('Brushed board fasteners', paletteLinear(P.steel), metal, 3),
      { name: 'Chalk writing and Korean lesson mark', texture: 2 },
      tinted('Chalk and eraser ivory', paletteLinear(P.ivory), paint, 1),
    ],
    textures: [wood.image, paint.image, await boardTexture(source, code), metal.image],
    // The baker tests axis-aligned boxes: the folded leaves' boxes overlap their
    // inset boards. Keep this colour-only correction from baking false darkness
    // across a whole sage face, while retaining a slight contact shade.
    bake: { strength: .04, far: .065 },
  };
}
