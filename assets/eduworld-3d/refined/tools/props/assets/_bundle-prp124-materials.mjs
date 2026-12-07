import { PALETTE as P, WOODS, woodTexture, fabricTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const linear = color => color.map(v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const tint = (target, base, gain = 1) => [...target.map((v, k) => v * gain / linear(base)[k]), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

async function atlas() {
  const bg = hex(P.white), seam = hex(P.steel), ink = hex(P.navy), ivory = hex(P.ivory), sand = hex(P.sand);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${bg}"/>`;
  const tile = (n, art, paper = bg) => `<g transform="translate(${n % 4 * 128} ${Math.floor(n / 4) * 128})"><rect width="128" height="128" fill="${paper}"/>${art}</g>`;
  svg += tile(0, `<rect x="5" y="5" width="118" height="118" rx="14" fill="none" stroke="${seam}" stroke-width="1.1" stroke-dasharray="3 2.5"/><rect x="9" y="9" width="110" height="110" rx="11" fill="none" stroke="${seam}" stroke-width=".55" opacity=".6"/>`);
  svg += tile(1, `<path d="M35 4v120M93 4v120" stroke="${seam}" stroke-width="1.2" stroke-dasharray="3 2.5"/><path d="M39 4v120M89 4v120" stroke="${seam}" stroke-width=".5" opacity=".5"/>`);
  svg += tile(2, `<rect x="6" y="6" width="116" height="116" rx="17" stroke="${seam}" stroke-width="1.1" stroke-dasharray="3 2.5" fill="none"/><path d="M34 99Q48 51 91 30M49 74q-25-11-20-28 22 0 27 22M65 57q1-29 25-28 5 21-20 31M44 86q26-15 38-3-13 17-34 12" stroke="${ink}" stroke-width="2.1" opacity=".66" fill="none" stroke-linecap="round"/>`);
  svg += tile(3, `<path d="M4 57h120M4 72h120" stroke="${seam}" stroke-width="1.3"/><path d="M5 64h118" stroke="${seam}" stroke-width="4" stroke-dasharray="1.5 2.5"/><path d="M5 51h118M5 78h118" stroke="${seam}" stroke-width=".7" stroke-dasharray="3 2.5"/>`);
  const text = (a, b, symbol = '') => `<rect x="4" y="13" width="120" height="101" rx="9" fill="none" stroke="${sand}" stroke-width="2"/><text x="64" y="52" font-family="WenQuanYi Zen Hei" font-size="21" text-anchor="middle" fill="${ink}">${a}</text><text x="64" y="77" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle" fill="${ink}">${b}</text>${symbol}`;
  svg += tile(4, text('쉬어가요', '편안한 한 자리', `<path d="M47 91q17 16 34 0" stroke="${ink}" stroke-width="2.4" fill="none"/>`), ivory);
  svg += tile(5, text('잠깐 쉼', '천천히 쉬어요'), ivory);
  svg += tile(6, text('세탁 안내', '부드럽게 닦아요'), ivory);
  svg += tile(7, `<text x="64" y="38" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="${ink}">각도 조절</text><path d="M25 88h38l35-39M30 108h68" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="64" cy="87" r="6" fill="${sand}"/>`, ivory);
  for (let n = 0; n < 4; n++) svg += tile(8 + n, `<text x="64" y="53" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="${ink}">쉬는 자리</text><text x="64" y="102" font-family="WenQuanYi Zen Hei" font-size="42" text-anchor="middle" fill="${ink}">0${n + 1}</text>`, ivory);
  svg += tile(12, `<path d="M9 38h110M9 89h110" stroke="${seam}" stroke-width="1" stroke-dasharray="3 2.5"/><path d="M8 43h112M8 84h112" stroke="${seam}" stroke-width=".5"/>`);
  svg += tile(13, `<path d="M8 11h112M8 117h112" stroke="${seam}" stroke-width="1" stroke-dasharray="3 2.5"/>`);
  return drawing(svg + '</svg>', 512, 512);
}

export async function surfaces(source) {
  const c = source.colors, cloth = tint(c.cloth, P.white, 1.025), ivory = c.ivory || linear(P.ivory), frame = c.frame || linear(P.steel);
  return {
    materials: [
      { name: 'Original warm tan wood / fine grain', texture: 1, color: tint(c.wood, WOODS.pine.base, 1.025) },
      { name: 'Original upholstery colour / woven cloth', texture: 0, color: cloth },
      { name: 'Original ivory armrest panels', texture: 2, color: tint(ivory, P.ivory, c.ivory ? 1.015 : 1) },
      { name: 'Original blue grey metal frame', texture: 3, color: tint(frame, P.steel, c.frame ? 1.025 : 1) },
      { name: 'Matching upholstery welt', texture: 0, color: tint(c.cloth, P.white, .90) },
      { name: 'Warm wooden joinery / edge band', texture: 1, color: tint(c.wood, WOODS.pine.base, .91) },
      { name: 'Soft felt floor glides', color: [...linear(P.charcoal), 1] },
      { name: 'Small warm brass fasteners', color: [...linear(P.brass), 1] },
      { name: 'Shared Korean woven labels', texture: 4 },
      { name: 'Matching stitched upholstery panels', texture: 4, color: cloth },
      { name: 'Ivory stitched armrest edge', texture: 4, color: tint(ivory, P.white, c.ivory ? 1.015 : .98) },
      { name: 'Ivory linen throw cushion', texture: 0, color: tint(linear(P.ivory), P.white, .98) },
      { name: 'Ivory embroidered cushion face', texture: 4, color: tint(linear(P.ivory), P.white, .98) },
    ],
    textures: [
      await fabricTexture(P.white, { seed: 124, size: 128 }),
      await woodTexture({ base: WOODS.pine.base, grain: WOODS.oak.grain }, { seed: 124, size: 128, marks: false }),
      await paintTexture(P.ivory, { seed: 124, size: 128, chips: 1 }),
      await metalTexture(P.steel, { seed: 124, size: 64 }),
      await atlas(),
    ],
    bake: { far: .105, strength: .19 },
  };
}
