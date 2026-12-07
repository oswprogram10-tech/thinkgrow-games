import { drawing, woodTexture, tileTexture, PALETTE } from '../../style.mjs';

// One identical atlas and two identical material textures are reused by all four factories.
const names = ['면사 방적 공장', '산업용 직물 제직 공장', '직물 염색 가공 공장', '봉제 의류 공장'];
const subtitles = ['목화에서 실까지 · 방적 작업장', '한 올 한 올 · 직물을 짜는 곳', '고운 빛깔 · 염색과 가공', '정성으로 만드는 우리 옷'];
const colours = ['#477d7b', '#65718c', '#9b644f', '#537e71'];

export async function factoryTextures() {
  const rows = names.map((name, i) => `<g transform="translate(0 ${i * 48})">
    <rect width="512" height="48" fill="${colours[i]}"/>
    <rect x="4" y="3" width="504" height="42" rx="3" fill="none" stroke="#f2ead6" stroke-width="1.4"/>
    <text x="256" y="28" font-size="26" font-weight="bold" fill="#f8f4e8" text-anchor="middle">${name}</text>
    <text x="256" y="41" font-size="10" fill="#f0dea0" text-anchor="middle">${subtitles[i]}</text>
  </g>`).join('');
  const labels = [
    ['작업 중', '#477d7b'], ['안전 제일', '#9b644f'], ['원사 보관', '#65718c'], ['완제품', '#537e71'],
    ['38-1', '#477d7b'], ['38-2', '#65718c'], ['38-3', '#9b644f'], ['38-4', '#537e71'],
  ].map(([text, fill], i) => `<g transform="translate(${(i % 4) * 128} ${192 + Math.floor(i / 4) * 32})">
    <rect width="128" height="32" fill="#f8f4e8"/><rect x="3" y="3" width="122" height="26" rx="3" fill="none" stroke="${fill}" stroke-width="2"/>
    <text x="64" y="23" text-anchor="middle" font-size="21" font-weight="bold" fill="${fill}">${text}</text>
  </g>`).join('');
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei, sans-serif">${rows}${labels}</g></svg>`, 512, 256);
  return [
    atlas,
    await woodTexture('birch', { size: 256, marks: false }),
    await tileTexture(PALETTE.sand, { count: 6, grout: PALETTE.cream, size: 256 }),
  ];
}

export function atlasUV(part, region) {
  const [x, y, w, h] = region;
  part.uvs = [x / 512, (y + h) / 256, (x + w) / 512, (y + h) / 256,
    (x + w) / 512, y / 256, x / 512, y / 256];
  return part;
}

export const signRegion = (i) => [0, i * 48, 512, 48];
export const labelRegion = (i) => [(i % 4) * 128, 192 + Math.floor(i / 4) * 32, 128, 32];
