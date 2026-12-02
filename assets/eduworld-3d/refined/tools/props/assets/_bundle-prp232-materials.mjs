import sharp from 'sharp';
import { fabricTexture, PALETTE } from '../../style.mjs';

export const srgbToLinear = (byte) => {
  const value = byte / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

export async function textureLinearMean(data) {
  const decoded = await sharp(data).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const mean = [0, 0, 0], pixels = decoded.info.width * decoded.info.height;
  for (let i = 0; i < pixels; i++) for (let k = 0; k < 3; k++) {
    mean[k] += srgbToLinear(decoded.data[i * decoded.info.channels + k]) / pixels;
  }
  return mean;
}

export async function uniformFabric() {
  // Identical neutral weave for all six variants. Compensate the decoded texture
  // in linear space, the same space in which the game multiplies base colours.
  const texture = await fabricTexture(PALETTE.white, { seed: 51, size: 256 });
  return { texture, mean: await textureLinearMean(texture.data) };
}
