import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

// All six COLOR_0 palettes were measured separately in their own source GLB.
// The material factors in the sources are white; their actual colors are these
// linear vertex values. Keeping them as factors preserves the original hues.
export const ORIGINAL = {
  'v96-motorboat-001-v1': { body: [0.45079, 0.59720, 0.64448], ivory: [0.85499, 0.80695, 0.68669], frame: [0.33245, 0.40724, 0.43966], glass: [0.51492, 0.71569, 0.76815] },
  'v96-motorboat-003-v1': { body: [0.68669, 0.50289, 0.57758], ivory: [0.85499, 0.80695, 0.68669], frame: [0.33245, 0.40724, 0.43966], glass: [0.51492, 0.71569, 0.76815] },
  'v96-motorboat-002-v1': { body: [0.54572, 0.61721, 0.39676], ivory: [0.85499, 0.80695, 0.68669], frame: [0.33245, 0.40724, 0.43966], glass: [0.51492, 0.71569, 0.76815] },
  'v96-small-fishing-boat-001-v1': { body: [0.45079, 0.59720, 0.64448], ivory: [0.85499, 0.80695, 0.68669], frame: [0.33245, 0.40724, 0.43966], glass: [0.55834, 0.77582, 0.82279] },
  'v96-small-fishing-boat-003-v1': { body: [0.68669, 0.50289, 0.57758], ivory: [0.85499, 0.80695, 0.68669], frame: [0.33245, 0.40724, 0.43966], glass: [0.55834, 0.77582, 0.82279] },
  'v96-small-fishing-boat-002-v1': { body: [0.54572, 0.61721, 0.39676], ivory: [0.85499, 0.80695, 0.68669], frame: [0.33245, 0.40724, 0.43966], glass: [0.55834, 0.77582, 0.82279] },
};

const linear = c => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
const neutral = linear(PALETTE.white);
const tinted = c => [...c.map((v, k) => v / neutral[k]), 1];
const palette = c => [...linear(c), 1];

async function atlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <defs><pattern id="grip" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M2 2l3 3m5 3l3 3" stroke="#c9c3ac" stroke-width="1.3" stroke-linecap="round"/></pattern>
    <pattern id="net" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M7 0L0 7l7 7 7-7z" fill="none" stroke="#8c8d7a" stroke-width="1.2"/></pattern></defs>
    <rect width="512" height="256" fill="#f8f4e8"/>
    <rect width="128" height="128" fill="#fff"/><path d="M6 104L103 7M21 121L121 21" stroke="#eef3f4" stroke-width="9"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#536d78">
      <rect x="130" y="2" width="124" height="124" rx="8" fill="#f8f4e8"/>
      <path d="M140 89q13-13 26 0t26 0t26 0t26 0" fill="none" stroke="#aecbd0" stroke-width="3"/>
      <text x="192" y="58" font-size="29">물결호</text><text x="192" y="111" font-size="14">안전 운항 · 01</text>
      <rect x="258" y="2" width="124" height="124" rx="8" fill="#f8f4e8"/>
      <text x="320" y="58" font-size="30">바다호</text><text x="320" y="109" font-size="16">연안 어선</text>
    </g>
    <g transform="translate(384 0)"><rect x="3" y="3" width="122" height="122" rx="9" fill="#607481"/>
      <circle cx="38" cy="39" r="23" fill="#f6f2e4" stroke="#c4cbca" stroke-width="4"/>
      <path d="M21 43a18 18 0 0 1 33-12M23 45l3-3m-1-18l3 3m13-9v5m14 5l-4 3" fill="none" stroke="#738b92" stroke-width="2"/>
      <path d="M38 39l10-11" stroke="#c99083" stroke-width="3"/><circle cx="38" cy="39" r="3" fill="#718791"/>
      <rect x="73" y="16" width="38" height="38" rx="5" fill="#bdd6cd"/><path d="M78 37l8-8 7 10 12-17" fill="none" stroke="#708e87" stroke-width="2"/>
      <text x="91" y="48" text-anchor="middle" fill="#617e78" font-size="7">N 03.4</text>
      <circle cx="26" cy="90" r="8" fill="#dcaaa0"/><circle cx="54" cy="90" r="8" fill="#d9cfaa"/>
      <rect x="76" y="77" width="31" height="21" rx="4" fill="#c9d8cf"/><path d="M83 83h16m-16 8h11" stroke="#7a9290" stroke-width="2"/>
      <text x="64" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" fill="#f3f0df" font-size="11">안전 운항</text>
    </g>
    <rect x="0" y="128" width="128" height="128" fill="#eee8d6"/><rect x="4" y="132" width="120" height="120" rx="10" fill="url(#grip)"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#6b7c80"><rect x="132" y="132" width="120" height="120" rx="8" fill="#f5f0df" stroke="#d6ad97" stroke-width="2"/>
      <path d="M190 145l-19 30h38z" fill="#e1c89a"/><text x="192" y="169" font-size="21">!</text>
      <text x="192" y="202" font-size="19">안전 운항</text><text x="192" y="229" font-size="14">구명조끼 착용</text>
    </g>
    <rect x="256" y="128" width="128" height="128" fill="#d7d1b8"/><rect x="256" y="128" width="128" height="128" fill="url(#net)"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#5e7075"><rect x="389" y="133" width="118" height="118" rx="8" fill="#f5f0df" stroke="#b4c1bf" stroke-width="2"/>
      <text x="448" y="176" font-size="20">기관 점검</text><path d="M408 190h80m-80 18h80m-80 18h48" stroke="#b5bfba" stroke-width="2"/>
    </g>
  </svg>`, 512, 256);
}

export async function surfaces(short) {
  const c = ORIGINAL[short];
  if (!c) throw Error(`Unknown prp172 original: ${short}`);
  const M = { body: 0, ivory: 1, frame: 2, glass: 3, glassPrint: 4, seam: 5, rubber: 6, rope: 7, metal: 8, peach: 9, print: 10, green: 11, red: 12 };
  return {
    M,
    materials: [
      { name: 'Original hull and console color', color: tinted(c.body), texture: 0 },
      { name: 'Original warm ivory gelcoat and upholstery', color: tinted(c.ivory), texture: 0 },
      { name: 'Original blue grey motor mast and winches', color: tinted(c.frame), texture: 1 },
      { name: 'Original opaque blue glazing edge', color: tinted(c.glass), texture: 0 },
      { name: 'Original opaque blue glazing with reflection', color: [...c.glass, 1], texture: 2 },
      { name: 'Warm recessed panel seams', color: [...c.ivory.map(v => v * 0.68), 1], texture: 0 },
      { name: 'Soft rubber grips and gasket', color: palette(PALETTE.charcoal), texture: 0 },
      { name: 'Coiled mooring rope', color: palette(PALETTE.sand), texture: 0 },
      { name: 'Brushed fittings', color: palette(PALETTE.steel), texture: 1 },
      { name: 'Life buoy warm peach', color: palette(PALETTE.peach), texture: 0 },
      { name: 'Shared Korean nameplates instruments and safety signs', texture: 2 },
      { name: 'Port navigation lamp', color: palette(PALETTE.teal), texture: 0 },
      { name: 'Starboard navigation lamp', color: palette(PALETTE.blush), texture: 0 },
    ],
    textures: [await paintTexture(PALETTE.white, { size: 128, seed: 172, chips: 1 }),
      await metalTexture(PALETTE.white, { size: 128, seed: 173 }), await atlas()],
  };
}
