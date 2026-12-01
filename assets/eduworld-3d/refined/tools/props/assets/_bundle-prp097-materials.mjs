import sharp from 'sharp';
import { PALETTE as P, WOODS, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';
import { sourceColours } from './_bundle-prp097-source.mjs';

const rgb = c => `rgb(${c.join(',')})`;
export const M = { frame: 0, wood: 1, top: 2, fabricA: 3, fabricB: 4, rubber: 5, metal: 6, print: 7, trim: 8, seam: 9, foldA: 10, foldB: 11 };

const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
async function colourMatch(texture, target) {
  const { data, info } = await sharp(texture.data).removeAlpha().raw().toBuffer({ resolveWithObject: true }), mean = [0, 0, 0];
  for (let i = 0; i < data.length; i += info.channels) for (let k = 0; k < 3; k++) mean[k] += linear(data[i + k]);
  return [...target.map((v, k) => v / (mean[k] / (info.width * info.height))), 1];
}

export const CUTS = [
  [0, 0, 256, 80], [256, 0, 256, 80],
  [0, 80, 128, 128], [128, 80, 128, 128], [256, 80, 128, 128], [384, 80, 128, 128],
  [0, 208, 256, 64], [256, 208, 256, 64],
  [0, 272, 256, 64], [256, 272, 256, 64],
  [0, 336, 256, 64], [256, 336, 256, 64],
  [0, 400, 256, 56], [256, 400, 256, 56], [0, 456, 256, 56], [256, 456, 256, 56],
];

export async function materials(row, variant) {
  const source = sourceColours(row.short);
  const look = [
    { a: P.blush, b: P.sky },
    { a: P.sage, b: P.butter },
    { a: P.peach, b: P.lilac },
  ][variant - 1];
  const texts = [
    '고운 옷', '나눔 장터', 'S', 'M', 'L', '새 옷', '3,000원', '5,000원',
    '면 100% · 손세탁', '소중히 다뤄요', '접이식 · 안전 확인', '01  02  03',
    '작은 가게', '한 땀 한 땀', 'OPEN', '고맙습니다',
  ];
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${texts.map((text, i) => {
    const [x, y, w, h] = CUTS[i], large = i >= 2 && i <= 4, font = large ? 74 : i < 2 ? 45 : i === 5 ? 29 : text.length > 9 ? 23 : text.length > 7 ? 27 : 34;
    return `<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" fill="${rgb(P.ivory)}"/><rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="7" fill="none" stroke="${rgb(P.brass)}" stroke-width="2"/><text x="${w / 2}" y="${h / 2 + font * 0.36}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${font}" fill="${rgb(P.charcoal)}">${text}</text></g>`;
  }).join('')}</svg>`;
  // Neutral recipes and source-colour material factors permit all six models to share the same textures.
  const textures = [
    await paintTexture(P.white, { size: 128, seed: 970, chips: 1 }),
    await woodTexture({ ...WOODS.oak, base: P.white, grain: 0.035 }, { size: 256, seed: 971 }),
    await paintTexture(P.white, { size: 128, seed: 972, chips: 1 }),
    await fabricTexture(P.white, { size: 128, seed: 973 }),
    await metalTexture(P.steel, { size: 128, seed: 974 }),
    await drawing(atlas, 512, 512),
  ];
  return {
    materials: [
      { name: 'Original blue-grey frame and stretcher rails', texture: 0, color: await colourMatch(textures[0], source.frame) },
      { name: 'Original warm tan wooden hangers and folding legs', texture: 1, color: await colourMatch(textures[1], source.wood) },
      { name: 'Original warm ivory display surface', texture: 2, color: await colourMatch(textures[2], source.top || P.ivory.map(linear)) },
      { name: 'Woven cotton A', texture: 3, color: await colourMatch(textures[3], look.a.map(linear)) },
      { name: 'Woven cotton B', texture: 3, color: await colourMatch(textures[3], look.b.map(linear)) },
      { name: 'Rubber end caps', color: [...P.charcoal.map(linear), 1] },
      { name: 'Brushed steel fittings', texture: 4 },
      { name: 'Korean shop labels and garment sizes', texture: 5 },
      { name: 'Frame-matched collars and edge banding', texture: 0, color: await colourMatch(textures[0], source.frame) },
      { name: 'Ivory stitching and collar ribbing', texture: 3, color: await colourMatch(textures[3], P.ivory.map(linear)) },
      { name: 'Cotton A soft fold shadow', texture: 3, color: await colourMatch(textures[3], look.a.map(v => linear(v) * 0.86)) },
      { name: 'Cotton B soft fold shadow', texture: 3, color: await colourMatch(textures[3], look.b.map(v => linear(v) * 0.86)) },
    ],
    textures,
  };
}
