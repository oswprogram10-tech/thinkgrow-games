import { PALETTE as P, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const rgb = c => `rgb(${c.join(',')})`;
const tint = c => [...c.map(v => v / 255), 1];
export const M = { frame: 0, wood: 1, top: 2, fabricA: 3, fabricB: 4, rubber: 5, metal: 6, print: 7, trim: 8, seam: 9 };

export async function materials(variant, rack) {
  const look = [
    { frame: P.teal, wood: 'oak', top: P.cream, a: P.blush, b: P.sky, trim: P.mint },
    { frame: P.sky, wood: 'pine', top: P.ivory, a: P.sage, b: P.butter, trim: P.sky },
    { frame: P.sage, wood: 'oak', top: P.cream, a: P.peach, b: P.lilac, trim: P.sage },
  ][variant - 1];
  const texts = [
    rack ? '고운 옷' : '우리 동네 장터', rack ? '입어 보세요' : '함께 나눠요', 'S', 'M',
    'L', '새 옷', '₩ 3,000', '₩ 5,000',
    '면 100%', '손세탁', rack ? '옷걸이' : '접이식', '01  02  03',
    '작은 가게', '한 땀 한 땀', 'OPEN', '고맙습니다',
  ];
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${texts.map((text, i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 128, large = i >= 2 && i <= 4;
    return `<g transform="translate(${x},${y})"><rect width="128" height="128" fill="${rgb(P.ivory)}"/><rect x="7" y="8" width="114" height="112" rx="9" fill="none" stroke="${rgb(look.frame)}" stroke-width="3"/><path d="M29 29H99M39 100H89" stroke="${rgb(look.trim)}" stroke-width="3"/><text x="64" y="${large ? 87 : 74}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${large ? 65 : text.length > 7 ? 16 : text.length > 5 ? 20 : 25}" fill="${rgb(P.navy)}">${text}</text></g>`;
  }).join('')}</svg>`;
  return {
    materials: [
      { name: 'Muted powder-coated frame', texture: 0 },
      { name: `${look.wood} hangers and folding legs`, texture: 1 },
      { name: 'Warm ivory display surface', texture: 2 },
      { name: 'Woven cotton A', texture: 3, color: tint(look.a) },
      { name: 'Woven cotton B', texture: 3, color: tint(look.b) },
      { name: 'Rubber end caps', color: tint(P.charcoal) },
      { name: 'Brushed steel fittings', texture: 4 },
      { name: 'Korean shop labels and garment sizes', texture: 5 },
      { name: 'Pastel edge banding', color: tint(look.trim) },
      { name: 'Ivory stitching and collar ribbing', texture: 3 },
    ],
    textures: [
      await paintTexture(look.frame, { size: 128, seed: 970, chips: 0.995 }),
      await woodTexture(look.wood, { size: 256, seed: 971 }),
      await paintTexture(look.top, { size: 128, seed: 972, chips: 1 }),
      await fabricTexture(P.white, { size: 128, seed: 973 }),
      await metalTexture(P.steel, { size: 128, seed: 974 }),
      await drawing(atlas, 512, 512),
    ],
  };
}
