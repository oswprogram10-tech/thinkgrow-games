import { labelTexture } from '../../style.mjs';

const cache = new Map();

export async function bundleTextures(kind) {
  if (!cache.has(kind)) {
    const braille = kind === 'braille';
    cache.set(kind, (async () => [
      await labelTexture([{ text: braille ? '점자도서관' : '음악도서관', size: 50, color: '#284e4a' }], {
        width: 420, height: 100, paper: '#f8efdc', border: braille ? '#63866e' : '#b68156', radius: 12, out: [512, 128],
      }),
      await labelTexture([{ text: braille ? '열람실  ·  12-6' : '연주실  ·  12-7', size: 28, color: '#38524b' }], {
        width: 340, height: 88, paper: '#f5e9ca', border: '#a68b60', radius: 8, out: [256, 96],
      }),
    ])());
  }
  return cache.get(kind);
}
