import { PALETTE, WOODS, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

// Sampled separately from each original GLB's COLOR_0 (the original materials all have white baseColorFactor).
// Values are the original linear factors, not a neighbouring variant's palette or a render colour guess.
const SOURCES = {
  'v96-grain-trailer-001-v1': { body: [115, 152, 164], wood: [154, 115, 73], tyre: [32, 42, 50], frame: [30, 47, 58], steel: [85, 104, 112], ivory: [218, 206, 175] },
  'v96-grain-trailer-002-v1': { body: [139, 157, 101], wood: [154, 115, 73], tyre: [32, 42, 50], frame: [30, 47, 58], steel: [85, 104, 112], ivory: [218, 206, 175] },
  'v96-grain-trailer-003-v1': { body: [175, 128, 147], wood: [154, 115, 73], tyre: [32, 42, 50], frame: [30, 47, 58], steel: [85, 104, 112], ivory: [218, 206, 175] },
  'v96-orchard-sprayer-001-v1': { body: [115, 152, 164], tyre: [32, 42, 50], frame: [30, 47, 58], steel: [85, 104, 112], ivory: [218, 206, 175], handle: [231, 220, 194], glass: [142, 198, 210], lamp: [255, 222, 139], tail: [168, 88, 81], mirror: [9, 18, 32] },
  'v96-orchard-sprayer-002-v1': { body: [139, 157, 101], tyre: [32, 42, 50], frame: [30, 47, 58], steel: [85, 104, 112], ivory: [218, 206, 175], handle: [231, 220, 194], glass: [142, 198, 210], lamp: [255, 222, 139], tail: [168, 88, 81], mirror: [9, 18, 32] },
  'v96-orchard-sprayer-003-v1': { body: [175, 128, 147], tyre: [32, 42, 50], frame: [30, 47, 58], steel: [85, 104, 112], ivory: [218, 206, 175], handle: [231, 220, 194], glass: [142, 198, 210], lamp: [255, 222, 139], tail: [168, 88, 81], mirror: [9, 18, 32] },
};
export const M = { paint: 0, frame: 1, tyre: 2, ivory: 3, steel: 4, wood: 5, labels: 6,
  glass: 7, handle: 8, head: 9, tail: 10, seal: 11, brass: 12, shadow: 13 };
export const CROP = { grain: [8, 8, 496, 76], orchard: [8, 92, 496, 76], slow: [8, 176, 496, 58],
  gauge: [8, 246, 118, 118], level: [142, 246, 58, 220], service: [216, 246, 280, 80], plate: [216, 338, 280, 64],
  grip: [216, 414, 280, 76] };
const linear = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const srgb = c => 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

async function sheet() {
  const cream = hex(PALETTE.ivory), ink = hex(PALETTE.navy), brass = hex(PALETTE.brass);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${cream}"/>
    <g fill="none" stroke="${ink}" stroke-width="3">
      <rect x="10" y="10" width="492" height="72" rx="11"/><rect x="10" y="94" width="492" height="72" rx="11"/>
      <rect x="10" y="178" width="492" height="54" rx="9"/>
    </g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ink}">
      <text x="280" y="59" font-size="37">곡물 운반</text><text x="280" y="143" font-size="37">과수원 방제</text>
      <text x="256" y="216" font-size="30">천천히 운행</text>
      <text x="356" y="280" font-size="22">매일 점검</text><text x="356" y="309" font-size="19">연결 · 잠금 · 압력</text>
      <text x="356" y="381" font-size="32">농촌  06</text>
      <text x="67" y="401" font-size="26">1호</text><text x="67" y="443" font-size="26">2호</text>
      <text x="67" y="485" font-size="26">3호</text>
    </g>
    <g stroke="${brass}" stroke-width="5" fill="none" stroke-linecap="round">
      <path d="M57 65V26M57 36L41 26M57 45L74 33M57 55L40 44M57 65L74 53"/>
      <path d="M41 139C42 110 72 110 73 139C72 158 42 158 41 139Z"/>
      <path d="M57 116Q63 99 76 104"/>
    </g>
    <circle cx="67" cy="305" r="53" fill="${cream}" stroke="${ink}" stroke-width="6"/>
    <path d="M29 320A42 42 0 0 1 103 284" fill="none" stroke="${brass}" stroke-width="7"/>
    <g stroke="${ink}" stroke-width="3"><path d="M27 305H37M39 277L45 284M66 264V274M94 276L88 284M106 303H97"/>
      <path d="M67 306L89 283" stroke-width="5"/></g><circle cx="67" cy="306" r="6" fill="${ink}"/>
    <rect x="153" y="252" width="35" height="207" rx="12" fill="${cream}" stroke="${ink}" stroke-width="4"/>
    <path d="M157 399H184V451H157Z" fill="${brass}"/>
    <path d="M159 280H181M159 315H181M159 350H181M159 385H181M159 420H181" stroke="${ink}" stroke-width="4"/>
    <rect x="218" y="416" width="276" height="72" rx="5" fill="${ink}"/>
    <path d="M228 430H484M228 443H484M228 456H484M228 469H484" stroke="${cream}" stroke-width="3"/>
  </svg>`, 512, 512);
}

export async function surfaces(row) {
  const c = SOURCES[row.short]; if (!c) throw Error('Unknown prp156 source: ' + row.short);
  const neutral = PALETTE.white, correction = neutral.map(v => linear(v / 255));
  const paint = (name, rgb, texture = 0) => ({ name, color: [...rgb.map((v, k) => Math.min(1, v / 255 / correction[k])), 1], texture });
  const flat = (name, rgb) => ({ name, color: [...rgb.map(v => v / 255), 1] });
  const textures = [await paintTexture(neutral, { size: 128, chips: 1, seed: 156 }),
    await metalTexture(neutral, { size: 64, seed: 156 }), await sheet()];
  const isGrain = row.short.includes('grain-trailer');
  const materials = [paint('Original body paint', c.body), paint('Original dark chassis', c.frame),
    paint('Original tyre rubber', c.tyre), paint('Original ivory hubs and braces', c.ivory),
    paint('Original muted steel', c.steel, 1), flat('Original warm wooden bed', c.wood || PALETTE.sand),
    { name: 'Shared Korean labels and instrument faces', texture: 2 }, flat('Original opaque blue glass', c.glass || PALETTE.sky),
    paint('Original ivory handles', c.handle || c.ivory), flat('Original warm headlights', c.lamp || PALETTE.butter),
    flat('Tail lamps', c.tail || [168, 88, 81]), flat('Mirror arms and window seals', c.mirror || c.frame),
    flat('Small brass fittings', PALETTE.brass), paint('Painted panel seams', c.body.map(v => v * 0.79))];
  if (isGrain) {
    materials[M.wood] = { name: 'Original warm tan wood with fine grain', texture: textures.length };
    textures.push(await woodTexture({ ...WOODS.oak, base: c.wood.map(v => srgb(v / 255)) }, { size: 128, seed: 156, marks: false }));
  } else {
    const rgb = c.glass.map(v => srgb(v / 255)), base = hex(rgb), light = hex(rgb.map(v => Math.min(255, v * 1.035)));
    materials[M.glass] = { name: 'Original opaque blue glass with a soft diagonal reflection', texture: textures.length };
    textures.push(await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${base}"/><path d="M-30 128L67 0H83L-14 128ZM28 128L125 0H132L35 128Z" fill="${light}"/></svg>`, 128, 128));
  }
  return { materials, textures };
}
