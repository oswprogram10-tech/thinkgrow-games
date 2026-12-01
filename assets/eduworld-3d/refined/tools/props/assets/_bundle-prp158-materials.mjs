import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

// Each entry was sampled independently from that original's COLOR_0. All three GLB base factors are white.
// These are linear factors, including the warm ivory, blue glass, dark chassis, and steel on their original parts.
const SOURCE = {
  'v96-rice-transplanter-001-v1': { body: [0.45079, 0.59720, 0.64448], tyre: [0.12477, 0.16513, 0.19462], frame: [0.11697, 0.18447, 0.22697], steel: [0.33245, 0.40724, 0.43966], ivory: [0.85499, 0.80695, 0.68669] },
  'v96-rice-transplanter-002-v1': { body: [0.54572, 0.61721, 0.39676], tyre: [0.12477, 0.16513, 0.19462], frame: [0.11697, 0.18447, 0.22697], steel: [0.33245, 0.40724, 0.43966], ivory: [0.85499, 0.80695, 0.68669] },
  'v96-rice-transplanter-003-v1': { body: [0.68669, 0.50289, 0.57758], tyre: [0.12477, 0.16513, 0.19462], frame: [0.11697, 0.18447, 0.22697], steel: [0.33245, 0.40724, 0.43966], ivory: [0.85499, 0.80695, 0.68669] },
  'v96-combine-harvester-001-v1': { body: [0.45079, 0.59720, 0.64448], tyre: [0.12477, 0.16513, 0.19462], frame: [0.11697, 0.18447, 0.22697], steel: [0.33245, 0.40724, 0.43966], ivory: [0.85499, 0.80695, 0.68669], glass: [0.55834, 0.77582, 0.82279], handle: [0.90466, 0.86316, 0.76052], seal: [0.03434, 0.07036, 0.12477] },
  'v96-combine-harvester-002-v1': { body: [0.54572, 0.61721, 0.39676], tyre: [0.12477, 0.16513, 0.19462], frame: [0.11697, 0.18447, 0.22697], steel: [0.33245, 0.40724, 0.43966], ivory: [0.85499, 0.80695, 0.68669], glass: [0.55834, 0.77582, 0.82279], handle: [0.90466, 0.86316, 0.76052], seal: [0.03434, 0.07036, 0.12477] },
  'v96-combine-harvester-003-v1': { body: [0.68669, 0.50289, 0.57758], tyre: [0.12477, 0.16513, 0.19462], frame: [0.11697, 0.18447, 0.22697], steel: [0.33245, 0.40724, 0.43966], ivory: [0.85499, 0.80695, 0.68669], glass: [0.55834, 0.77582, 0.82279], handle: [0.90466, 0.86316, 0.76052], seal: [0.03434, 0.07036, 0.12477] },
};

export const M = { paint: 0, frame: 1, tyre: 2, ivory: 3, steel: 4, seam: 5, labels: 6, glass: 7,
  handle: 8, seal: 9, lamp: 10, tail: 11, leaf: 12, seed: 13, brass: 14 };
export const C = { rice: [8, 8, 248, 64], combine: [264, 8, 240, 64], slow: [8, 80, 248, 50],
  service: [264, 80, 240, 50], gauges: [8, 140, 144, 80], vent: [168, 140, 152, 80],
  grip: [328, 140, 176, 80], seed: [8, 232, 248, 192], rearVent: [264, 232, 240, 120],
  warning: [264, 368, 240, 40], number: n => [264 + (n - 1) * 80, 432, 72, 56] };

const linear = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const srgb = c => Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

async function atlas() {
  const ivory = hex(PALETTE.ivory), ink = hex(PALETTE.navy), gold = hex(PALETTE.brass), dark = hex(PALETTE.charcoal);
  const originalIvory = hex([0.85499, 0.80695, 0.68669].map(srgb));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${ivory}"/>
    <g fill="none" stroke="${ink}" stroke-width="3"><rect x="10" y="10" width="244" height="60" rx="9"/>
      <rect x="266" y="10" width="236" height="60" rx="9"/><rect x="10" y="82" width="244" height="46" rx="7"/>
      <rect x="266" y="82" width="236" height="46" rx="7"/></g>
    <g fill="${ink}" font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="147" y="52" font-size="34">모내기</text><text x="400" y="52" font-size="34">벼 수확</text>
      <text x="132" y="115" font-size="27">천천히 운행</text><text x="384" y="115" font-size="27">매일 점검</text>
      <text x="300" y="474" font-size="34">01</text><text x="380" y="474" font-size="34">02</text><text x="460" y="474" font-size="34">03</text>
    </g>
    <g fill="none" stroke="${gold}" stroke-width="4" stroke-linecap="round"><path d="M39 57V26M39 32L27 24M39 40L52 30M39 49L26 40M39 57L52 47"/>
      <path d="M294 57V26M294 32L282 24M294 40L307 30M294 49L281 40M294 57L307 47"/></g>
    <rect x="8" y="140" width="144" height="80" rx="9" fill="${dark}"/>
    ${[45, 114].map((x, i) => `<circle cx="${x}" cy="179" r="27" fill="${ivory}" stroke="${ink}" stroke-width="3"/>
      <path d="M${x - 19} 186A21 21 0 0 1 ${x + 17} 165" fill="none" stroke="${gold}" stroke-width="4"/>
      <path d="M${x} 180L${x + (i ? -10 : 13)} 164M${x - 21} 179H${x - 16}M${x} 157V162M${x + 20} 179H${x + 15}" stroke="${ink}" stroke-width="3"/>`).join('')}
    <rect x="168" y="140" width="152" height="80" rx="6" fill="${ink}"/>
    ${Array.from({ length: 7 }, (_, i) => `<path d="M178 ${149 + i * 10}H310" stroke="${ivory}" stroke-width="3" opacity=".55"/>`).join('')}
    <rect x="328" y="140" width="176" height="80" rx="5" fill="${dark}"/>
    ${Array.from({ length: 7 }, (_, i) => `<path d="M338 ${149 + i * 10}H494" stroke="${ink}" stroke-width="4"/>`).join('')}
    <rect x="8" y="232" width="248" height="192" rx="6" fill="${originalIvory}"/>
    <g stroke="${gold}" stroke-width="2" opacity=".30">
      ${Array.from({ length: 6 }, (_, i) => `<path d="M${22 + i * 43} 241V416"/>`).join('')}
      ${Array.from({ length: 8 }, (_, i) => `<path d="M16 ${241 + i * 25}H248"/>`).join('')}
    </g>
    <rect x="264" y="232" width="240" height="120" rx="9" fill="${ink}"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M277 ${244 + i * 12}H491" stroke="${ivory}" stroke-width="4" opacity=".45"/>`).join('')}
    <rect x="264" y="368" width="240" height="40" rx="4" fill="${gold}"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${255 + i * 32} 402L${279 + i * 32} 374" stroke="${ink}" stroke-width="10"/>`).join('')}
  </svg>`, 512, 512);
}

export async function surfaces(row) {
  const c = SOURCE[row.short]; if (!c) throw Error('Unknown prp158 model ' + row.short);
  const correction = PALETTE.white.map(v => linear(v / 255));
  const paint = (name, rgb, texture = 0, gain = 1.025) => ({ name, color: [...rgb.map((v, k) => Math.min(1, v * gain / correction[k])), 1], texture });
  const flat = (name, rgb) => ({ name, color: [...rgb.map(v => v / 255), 1] });
  const textures = [await paintTexture(PALETTE.white, { size: 128, chips: 1, seed: 158 }),
    await metalTexture(PALETTE.white, { size: 64, seed: 158 }), await atlas()];
  const materials = [paint('Original body paint on the original panels', c.body), paint('Original chassis and steering grips', c.frame),
    paint('Original dark rubber', c.tyre), paint('Original warm ivory trays and wheel rims', c.ivory), paint('Original muted steel', c.steel, 1),
    paint('Fine painted panel joints', c.body.map(v => v * 0.79)), { name: 'Shared Korean labels and instrument atlas', texture: 2 },
    flat('Opaque blue glass', PALETTE.sky), paint('Original ivory handles', c.handle || c.ivory),
    c.seal ? { name: 'Original dark window fittings', color: [...c.seal, 1] } : paint('Small rubber fittings', c.frame),
    flat('Warm work lights', PALETTE.butter), flat('Small rear reflectors', PALETTE.clay),
    paint('Young rice shoots in natural sage', PALETTE.sage.map(v => linear(v / 255) * 0.72), 0, 1),
    { name: 'Original ivory seedling-tray insert', texture: 2 }, flat('Small brass grease fittings', PALETTE.brass)];
  if (c.glass) {
    const base = hex(c.glass.map(srgb)), light = hex(c.glass.map(v => srgb(Math.min(1, v * 1.055))));
    materials[M.glass] = { name: 'Original opaque blue glass with diagonal reflections', texture: textures.length };
    textures.push(await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${base}"/>
      <path d="M-26 128L68 0H86L-8 128ZM25 128L119 0H126L32 128Z" fill="${light}"/></svg>`, 128, 128));
  }
  return { materials, textures, bake: { strength: 0.25, far: 0.13, rays: 32 } };
}
