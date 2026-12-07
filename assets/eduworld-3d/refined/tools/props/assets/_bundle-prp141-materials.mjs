import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

// Read independently from COLOR_0 * material.baseColorFactor in all six original
// GLBs. The material factors themselves are white. These values are linear RGB.
export const ORIGINALS = {
  'v96-three-box-sedan-001-v1': { van: false, variant: 0, plate: 0, paint: [0.45078579, 0.59720176, 0.64447969] },
  'v96-three-box-sedan-003-v1': { van: false, variant: 2, plate: 1, paint: [0.68668532, 0.50288647, 0.57758045] },
  'v96-three-box-sedan-002-v1': { van: false, variant: 1, plate: 2, paint: [0.54572445, 0.61720657, 0.39675522] },
  'v96-passenger-minivan-001-v1': { van: true, variant: 0, plate: 3, paint: [0.45078579, 0.59720176, 0.64447969] },
  'v96-passenger-minivan-003-v1': { van: true, variant: 2, plate: 4, paint: [0.68668532, 0.50288647, 0.57758045] },
  'v96-passenger-minivan-002-v1': { van: true, variant: 1, plate: 5, paint: [0.54572445, 0.61720657, 0.39675522] },
};

// All six originals have these same secondary colours, on the same parts.
export const ORIGINAL_PARTS = {
  tire: [0.12477182, 0.16513219, 0.19461784],
  chassis: [0.11697067, 0.18447499, 0.22696587],
  rim: [0.85499263, 0.80695224, 0.68668532],
  bumper: [0.33245152, 0.40724021, 0.43965718],
  mirrorArm: [0.03433981, 0.07036009, 0.12477182],
  glass: [0.55834037, 0.77582222, 0.82278574],
  handles: [0.90466118, 0.86315721, 0.76052451],
  tail: [0.65837485, 0.34670407, 0.31854677],
  head: [1, 0.8713671, 0.54572445],
};

export const MAT = { BODY: 0, GAP: 1, TIRE: 2, CHASSIS: 3, RIM: 4, BUMPER: 5, ARM: 6, GLASS: 7, HANDLE: 8, TAIL: 9, HEAD: 10, PRINT: 11, LENS_HEAD: 12, LENS_TAIL: 13, RIM_DARK: 14, WEAR: 15 };
const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const white = PALETTE.white.map((x) => linear(x / 255));
const factor = (rgb) => rgb.map((x, i) => x / white[i]).concat(1);
const color = (rgb, k = 1) => rgb.map((x) => x * k).concat(1);
const css = (rgb) => `rgb(${rgb.join(',')})`;

let textureCache;
async function sharedTextures() {
  if (!textureCache) textureCache = (async () => {
    const plates = ['12가 0141', '12다 0341', '12나 0241', '34가 0141', '34다 0341', '34나 0241'];
    const plateSvg = plates.map((text, i) => `<g transform="translate(0 ${i * 48})"><rect x="1" y="1" width="254" height="46" rx="6" fill="${css(PALETTE.ivory)}"/><rect x="3" y="3" width="250" height="42" rx="5" fill="none" stroke="${css(PALETTE.steel)}" stroke-width="2"/><circle cx="12" cy="24" r="2" fill="${css(PALETTE.navy)}"/><circle cx="244" cy="24" r="2" fill="${css(PALETTE.navy)}"/><text x="128" y="34" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" text-anchor="middle" fill="${css(PALETTE.navy)}">${text}</text></g>`).join('');
    const atlasSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${css(PALETTE.white)}"/>${plateSvg}<g transform="translate(272 4)"><rect width="224" height="92" rx="12" fill="${css(PALETTE.cream)}"/><rect x="4" y="4" width="216" height="84" rx="9" fill="none" stroke="${css(PALETTE.sage)}" stroke-width="5"/><text x="112" y="39" font-family="WenQuanYi Zen Hei" font-size="28" text-anchor="middle" fill="${css(PALETTE.navy)}">안전 운전</text><text x="112" y="70" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="${css(PALETTE.navy)}">안전띠 꼭!</text></g><g transform="translate(272 120)"><rect width="224" height="64" rx="9" fill="${css(PALETTE.cream)}"/><text x="112" y="43" font-family="WenQuanYi Zen Hei" font-size="32" text-anchor="middle" fill="${css(PALETTE.navy)}">함께 타요</text></g><g transform="translate(272 216)"><rect width="224" height="64" fill="white"/>${Array.from({ length: 27 }, (_, i) => `<path d="M${i * 9} 0v64" stroke="rgb(235,235,235)" stroke-width="2"/>`).join('')}<path d="M0 8h224M0 56h224" stroke="white" stroke-width="3"/></g><g transform="translate(272 312)"><rect width="224" height="64" fill="${css(PALETTE.white)}"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 20 - 12} 0l24 32-24 32" fill="none" stroke="rgb(206,206,203)" stroke-width="3"/>`).join('')}</g></svg>`;
    const glassSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${css(PALETTE.white)}"/><stop offset="1" stop-color="rgb(241,241,237)"/></linearGradient></defs><rect width="128" height="128" fill="url(#g)"/><path d="M-16 117L87-12h18L1 117z" fill="${css(PALETTE.white)}"/><path d="M64 139L166 10h8L72 139z" fill="${css(PALETTE.white)}"/></svg>`;
    return [await paintTexture(PALETTE.white, { seed: 141, size: 128, chips: 1 }), await metalTexture(PALETTE.white, { seed: 141, size: 128 }), await drawing(glassSvg, 128, 128), await drawing(atlasSvg, 512, 512)];
  })();
  return textureCache;
}

export async function materialsFor(look) {
  const c = ORIGINAL_PARTS;
  return {
    materials: [
      { name: 'Original body paint · matte enamel', color: factor(look.paint), texture: 0 },
      { name: 'Recessed seams · original paint shade', color: color(look.paint, 0.66) },
      { name: 'Original blue-black tire rubber', color: color(c.tire) },
      { name: 'Original chassis', color: color(c.chassis) },
      { name: 'Original warm ivory wheel centers and trim', color: factor(c.rim), texture: 1 },
      { name: 'Original blue-grey bumper metal', color: factor(c.bumper), texture: 1 },
      { name: 'Original dark mirror arms and wipers', color: color(c.mirrorArm) },
      { name: 'Original opaque blue windows · reflected streak', color: factor(c.glass.map((x) => x * 1.065)), texture: 2 },
      { name: 'Original ivory handles', color: factor(c.handles), texture: 1 },
      { name: 'Original red tail lamps at +z', color: color(c.tail) },
      { name: 'Original yellow headlamps at -z', color: color(c.head) },
      { name: 'Shared Korean plates and safety stickers', texture: 3 },
      { name: 'Headlamp lens flutes', color: color(c.head), texture: 3 },
      { name: 'Tail lamp lens flutes', color: color(c.tail), texture: 3 },
      { name: 'Wheel spoke recesses', color: color(c.bumper, 0.64) },
      { name: 'Soft polished bumper wear', color: factor(c.bumper.map((x) => x * 1.12)), texture: 1 },
    ],
    textures: await sharedTextures(),
  };
}
