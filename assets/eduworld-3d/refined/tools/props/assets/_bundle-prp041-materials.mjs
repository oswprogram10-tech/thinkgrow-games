// One shared set of six small material textures for the whole changing-room bundle.
import { PALETTE, woodTexture, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';

export const M = { wood: 0, seat: 1, door: 2, frame: 3, metal: 4, dark: 5, brass: 6, ivory: 7, cloth: 8, print: 9, accent: 10 };
const tint = color => [...color.map(n => n / 255), 1];
// glTF factors are linear: compensate for the shared near-white sRGB paint texture.
const painted = color => [...color.map(n => Math.pow(Math.min(1, n / 246), 2.2)), 1];
const hex = color => `#${color.map(n => n.toString(16).padStart(2, '0')).join('')}`;
const C = Object.fromEntries(Object.entries(PALETTE).map(([key, color]) => [key, hex(color)]));

async function atlas() {
  const labels = [0, 1, 2].map(i => `<g transform="translate(${i * 168},0)">
    <rect x="3" y="3" width="162" height="88" rx="10" fill="${C.ivory}" stroke="${C.brass}" stroke-width="3"/>
    <text x="84" y="31" text-anchor="middle" font-size="20" fill="${C.navy}">사물함</text>
    <text x="84" y="78" text-anchor="middle" font-size="44" font-weight="bold" fill="${C.teal}">0${i + 1}</text></g>`).join('');
  const coats = [0, 1, 2].map(i => `<g transform="translate(${i * 168},100)">
    <rect x="3" y="3" width="162" height="88" rx="10" fill="${C.ivory}" stroke="${C.brass}" stroke-width="3"/>
    <path d="M72 28c0-17 25-17 25 0 0 10-13 9-13 21L48 67q-5 5 3 6h66q8-1 3-6L84 49" fill="none" stroke="${C.teal}" stroke-width="4" stroke-linejoin="round"/>
    <text x="84" y="91" text-anchor="middle" font-size="17" fill="${C.navy}">내 옷 · 0${i + 1}</text></g>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${C.ivory}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif">${labels}${coats}
    <rect x="6" y="206" width="324" height="82" rx="10" fill="${C.cream}" stroke="${C.teal}" stroke-width="3"/>
    <text x="168" y="241" text-anchor="middle" font-size="25" fill="${C.navy}">차곡차곡 정리해요</text>
    <text x="168" y="273" text-anchor="middle" font-size="20" fill="${C.teal}">문은 살살 닫아요</text>
    <rect x="348" y="206" width="156" height="82" rx="8" fill="${C.cream}" stroke="${C.brass}" stroke-width="3"/>
    <text x="426" y="242" text-anchor="middle" font-size="22" fill="${C.navy}">고운 가구</text>
    <text x="426" y="271" text-anchor="middle" font-size="17" fill="${C.teal}">안전 점검 ✓</text>
    <rect x="7" y="308" width="318" height="74" rx="8" fill="${C.cream}" stroke="${C.teal}" stroke-width="3"/>
    <text x="166" y="355" text-anchor="middle" font-size="27" fill="${C.navy}">신발은 나란히</text>
    <rect x="352" y="310" width="150" height="68" rx="7" fill="${C.ivory}" stroke="${C.teal}" stroke-width="3"/>
    <text x="427" y="352" text-anchor="middle" font-size="25" fill="${C.navy}">우리 옷장</text>
    </g>
    <g fill="none" stroke="${C.teal}"><path d="M10 420H328M10 433H328M10 478H328M10 491H328" stroke-width="5"/>
      <path d="M13 445H326M13 465H326" stroke-width="2" stroke-dasharray="3 4"/></g>
  </svg>`, 512, 512);
}

export async function materialsFor(variant) {
  const colors = [PALETTE.sky, PALETTE.sage, PALETTE.blush];
  const color = colors[variant - 1];
  return {
    materials: [
      { name: 'Warm pine carcass and edge banding', texture: 0 },
      { name: 'Honey oak bench', texture: 1 },
      { name: 'Clear pastel powder coat', texture: 2, color: painted(color) },
      { name: 'Teal painted bench supports', texture: 2, color: painted(PALETTE.teal) },
      { name: 'Brushed steel hardware', texture: 3 },
      { name: 'Dark rubber and recessed ventilation', color: tint(PALETTE.navy) },
      { name: 'Warm brass label holders and locks', color: tint(PALETTE.brass) },
      { name: 'Ivory edge protection', color: tint(PALETTE.ivory) },
      { name: 'Woven folded towel', texture: 5 },
      { name: 'Shared Korean label atlas', texture: 4 },
      { name: 'Contrasting small accessories', texture: 2, color: painted(variant === 3 ? PALETTE.lilac : PALETTE.peach) },
    ],
    textures: [
      await woodTexture('pine', { seed: 413, size: 128, marks: true }),
      await woodTexture('oak', { seed: 417, size: 128, marks: true }),
      await paintTexture(PALETTE.white, { seed: 411, size: 128, chips: 0.998, under: PALETTE.cream }),
      await metalTexture(PALETTE.steel, { seed: 412, size: 64 }),
      await atlas(),
      await fabricTexture(PALETTE.ivory, { seed: 416, size: 128 }),
    ],
  };
}
