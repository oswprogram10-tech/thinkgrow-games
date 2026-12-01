import sharp from 'sharp';

// Keep the shared style's subtle grain and mottling, but centre the decoded RGB
// on the source swatch. A lossless finish avoids another JPEG colour shift.
export async function centreTexture(image, target) {
  const { data, info } = await sharp(image.data).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixels = info.width * info.height;
  const mean = [0, 0, 0];
  for (let i = 0; i < pixels; i++) for (let c = 0; c < 3; c++) mean[c] += data[i * info.channels + c] / pixels;
  for (let i = 0; i < pixels; i++) for (let c = 0; c < 3; c++) {
    const at = i * info.channels + c;
    data[at] = Math.max(0, Math.min(255, Math.round(data[at] + target[c] - mean[c])));
  }
  return {
    mime: 'image/png',
    data: await sharp(data, { raw: info }).png({ palette: true, colours: 64, dither: 0 }).toBuffer(),
  };
}

const linear = c => c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4;

// One glass texture is reused for the vertical rear and horizontal canopy. The
// alpha-.16 source shows different surroundings through those two orientations;
// flatten those appearances with separate material tints, without transparency.
export function glassTint(target, textureBase) {
  return [...target.map((c, i) => linear(c) / linear(textureBase[i])), 1];
}
