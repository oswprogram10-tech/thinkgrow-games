import sharp from 'sharp';
import { PALETTE, paintTexture, concreteTexture, metalTexture, drawing } from '../../style.mjs';

export const M = {
  ground: 0, cream: 1, teal: 2, mint: 3, steel: 4, print: 5,
  navy: 6, butter: 7, brass: 8, clay: 9, rubber: 10, carton: 11,
};

const hex = (name) => '#' + PALETTE[name].map((v) => v.toString(16).padStart(2, '0')).join('');
const linear = (c) => c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4;
const tint = (name, base) => [...PALETTE[name].map((v, k) => linear(v) / linear(PALETTE[base][k])), 1];

// One identical atlas and the same five surface textures are used by all six assets.
async function labels() {
  const c = Object.fromEntries(Object.keys(PALETTE).map((k) => [k, hex(k)]));
  const text = (s, x, y, size = 25, fill = c.navy, extra = '') =>
    `<text x="${x}" y="${y}" font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;
  const panel = (i, body, bg = c.cream) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 64})"><rect width="256" height="64" fill="${bg}"/>${body}</g>`;
  const sign = (i, title, sub, icon, bg = c.cream) => panel(i,
    `<rect x="3" y="3" width="250" height="58" rx="7" fill="none" stroke="${c.teal}" stroke-width="3"/>` +
    `<rect x="9" y="10" width="43" height="44" rx="6" fill="${c.teal}"/>` + icon +
    text(title, 62, 29, 25) + text(sub, 63, 50, 13));
  const triangle = `<path d="M18 43 L31 18 L44 43 Z" fill="${c.butter}"/><path d="M31 26 V34 M31 38 V39" stroke="${c.navy}" stroke-width="3"/>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">`;
  svg += sign(0, '천천히', '가상요철 · 감속 구간', triangle, c.butter);
  svg += sign(1, '낙석방호', '안전하게 통과해요', `<path d="M17 43 L26 27 L32 33 L39 23 L46 43 Z" fill="${c.cream}"/><circle cx="40" cy="17" r="4" fill="${c.butter}"/>`);
  svg += sign(2, '방음시설 정비', '부품을 제자리에', `<path d="M19 19 L43 45 M19 45 L43 19" stroke="${c.cream}" stroke-width="6"/><circle cx="21" cy="43" r="5" fill="${c.teal}" stroke="${c.cream}" stroke-width="3"/>`);
  svg += sign(3, '스노셸터', '눈길에도 천천히', `<path d="M31 16 V48 M17 24 L45 40 M17 40 L45 24 M26 20 L31 25 L36 20 M26 44 L31 39 L36 44" fill="none" stroke="${c.cream}" stroke-width="3"/>`);
  svg += sign(4, '중량 단속', '계량선 안에 정차', `<path d="M20 42 H43 L40 27 H24 Z" fill="${c.butter}"/><path d="M28 27 V22 Q32 17 36 22 V27" fill="none" stroke="${c.cream}" stroke-width="3"/>`);
  svg += sign(5, '높이 제한', '서행하여 통과해요', `<path d="M19 20 H44 M19 44 H44 M31 24 V40 M27 29 L31 24 L35 29 M27 35 L31 40 L35 35" fill="none" stroke="${c.cream}" stroke-width="3"/>`, c.butter);
  svg += panel(6, text('20', 15, 45, 48, c.mint) + text('km/h', 91, 43, 22, c.cream) + text('감속 감지', 166, 29, 17, c.cream) + `<circle cx="176" cy="45" r="4" fill="${c.mint}"/>` + text('정상', 187, 50, 12, c.mint), c.navy);
  svg += panel(7, text('12.80', 13, 44, 43, c.mint) + text('t', 139, 43, 26, c.cream) + text('계량 중', 179, 29, 17, c.cream) + text('안전 정차', 177, 48, 13, c.mint), c.navy);
  svg += panel(8, text('방음시설 점검', 12, 19, 17, c.cream) + text('정상', 202, 18, 15, c.mint) + `<path d="M13 52 H244 M14 28 V52 M53 28 V52 M92 28 V52 M131 28 V52 M170 28 V52 M209 28 V52" stroke="${c.steel}" stroke-width="1"/><path d="M14 45 L40 44 L64 34 L91 39 L116 32 L144 38 L173 30 L199 35 L243 29" fill="none" stroke="${c.mint}" stroke-width="3"/>`, c.navy);
  svg += panel(9, `<rect x="7" y="5" width="242" height="54" rx="2" fill="none" stroke="${c.clay}" stroke-width="2"/>` + text('보수 부품', 19, 29, 22) + text('01 · 시설관리', 20, 49, 14) + `<path d="M179 13 V49 M184 13 V49 M192 13 V49 M197 13 V49 M206 13 V49 M211 13 V49 M216 13 V49 M226 13 V49 M232 13 V49" stroke="${c.navy}" stroke-width="3"/>`);
  svg += panel(10, `<rect x="4" y="4" width="248" height="56" rx="4" fill="none" stroke="${c.teal}" stroke-width="3"/><path d="M13 15 H243 M13 23 H243 M13 31 H243 M13 39 H243 M13 47 H243" stroke="${c.teal}" stroke-width="2"/><rect x="88" y="24" width="80" height="21" rx="3" fill="${c.cream}"/>` + text('흡음 패널', 94, 39, 14), c.mint);
  svg += panel(11, text('시설관리', 12, 25, 22) + text('점검 완료 · 01', 12, 48, 15) + `<rect x="181" y="12" width="58" height="40" rx="5" fill="${c.mint}"/><path d="M191 31 L201 41 L228 21" fill="none" stroke="${c.teal}" stroke-width="5"/>`);
  svg += panel(12, Array.from({ length: 11 }, (_, i) => `<path d="M${i * 32 - 58} 64 L${i * 32 + 6} 0 H${i * 32 + 22} L${i * 32 - 42} 64 Z" fill="${c.navy}"/>`).join(''), c.butter);
  svg += panel(13, `<rect x="5" y="5" width="246" height="54" rx="5" fill="${c.teal}"/>` + Array.from({ length: 7 }, (_, i) => `<rect x="18" y="${11 + i * 6}" width="220" height="3" rx="1.5" fill="${c.navy}"/>`).join(''), c.teal);
  svg += panel(14, text('시설 점검표', 12, 19, 18) + [29, 40, 51].map((y) => `<path d="M14 ${y - 3} L18 ${y + 1} L24 ${y - 6}" stroke="${c.teal}" stroke-width="2" fill="none"/><path d="M34 ${y - 2} H235" stroke="${c.warmGrey}" stroke-width="1.5"/>`).join(''));
  svg += panel(15, text('01  02  03', 13, 24, 19, c.cream) + text('정비 부품 · 안전 점검', 13, 48, 17, c.cream), c.teal);
  svg += '</svg>';
  return drawing(svg, 512, 512);
}

export async function surfacePack() {
  const paving = await concreteTexture(PALETTE.sand, { seed: 191, size: 256 });
  // Keep the warm sand hue, with a gentler concrete grain on these large slabs.
  paving.data = await sharp(paving.data)
    .linear([0.46, 0.46, 0.46], PALETTE.sand.map((v) => v * 0.54))
    .jpeg({ quality: 86 }).toBuffer();
  return {
    materials: [
      { name: 'Warm sand concrete', texture: 0 },
      { name: 'Cream enamel', texture: 1 },
      { name: 'Teal powder coat', texture: 2 },
      { name: 'Mint acoustic panels', texture: 3 },
      { name: 'Brushed steel fittings', texture: 4 },
      { name: 'Shared Korean facility labels', texture: 5 },
      { name: 'Navy road and screen trim', texture: 1, color: tint('navy', 'cream') },
      { name: 'Butter safety markings', texture: 1, color: tint('butter', 'cream') },
      { name: 'Brass clearance fingers', texture: 1, color: tint('brass', 'cream') },
      { name: 'Clay controls', texture: 1, color: tint('clay', 'cream') },
      { name: 'Charcoal rubber', texture: 1, color: tint('charcoal', 'cream') },
      { name: 'Warm kraft cartons', texture: 1, color: tint('sand', 'cream') },
    ],
    textures: [
      paving,
      await paintTexture(PALETTE.cream, { seed: 192, size: 128, chips: 0.993, under: PALETTE.sand }),
      await paintTexture(PALETTE.teal, { seed: 193, size: 128, chips: 0.991, under: PALETTE.mint }),
      await paintTexture(PALETTE.mint, { seed: 194, size: 128, chips: 0.994, under: PALETTE.cream }),
      await metalTexture(PALETTE.steel, { seed: 195, size: 128 }),
      await labels(),
    ],
    bake: { far: 0.35, strength: 0.43 },
  };
}
