// One deterministic 128px micrograin is shared byte-for-byte by all six animals.
// Original GLB pigments, compensated for this warm-white texture, supply hues.
import { PALETTE, paintTexture } from '../../style.mjs';

const srgbToLinear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
export const grainBase = PALETTE.white.map((v) => srgbToLinear(v / 255));
export const coatGrain = () => paintTexture(PALETTE.white, { seed: 247, size: 128, chips: 1 });
