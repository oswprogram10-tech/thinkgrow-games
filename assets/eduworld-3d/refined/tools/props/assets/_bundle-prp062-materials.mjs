// Sampled separately from each orig-bld/<short>.glb. Their material factors are
// white; the original linear surface colours are stored in COLOR_0 (FLOAT VEC4).
// Keep those values linear: dividing an sRGB palette by 255 washes out the paint.
import sharp from 'sharp';

export const ORIGINAL_COLORS = {
  'interior-200-pottery-table-003-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    paint: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1],
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
  },
  'interior-200-pottery-table-002-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    paint: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1],
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
  },
  'interior-200-flatfile-cabinet-001-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    paint: [0.47353148460388184, 0.5972017645835876, 0.637596845626831, 1],
    handle: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1],
  },
  'interior-200-flatfile-cabinet-003-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    paint: [0.672443151473999, 0.5028864741325378, 0.5711248517036438, 1],
    handle: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1],
  },
  'interior-200-flatfile-cabinet-002-v1': {
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    paint: [0.533276379108429, 0.5972017645835876, 0.3915724754333496, 1],
    handle: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1],
  },
};

const linear = (value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

// All five models reuse the same oak image. Measure its decoded linear average
// so grain, wear and JPEG encoding retain the sampled original wood tone.
export async function woodTint(color, image) {
  const { data, info } = await sharp(image.data).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const mean = [0, 0, 0], pixels = info.width * info.height;
  for (let i = 0; i < pixels; i++) {
    for (let channel = 0; channel < 3; channel++) mean[channel] += linear(data[i * info.channels + channel] / 255) / pixels;
  }
  return [...color.slice(0, 3).map((value, i) => value / mean[i]), 1];
}
