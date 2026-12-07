import { drawing, paintTexture, fabricTexture, woodTexture } from '../../style.mjs';

export const TILES = {
  leftPage: [0, 0, 128, 192], rightPage: [128, 0, 128, 192], compass: [256, 0, 256, 256], flag: [0, 192, 128, 64],
  bookBase: [0, 256, 256, 48], compassBase: [0, 304, 256, 48], teamBase: [0, 352, 256, 48],
  first: [256, 256, 128, 64], second: [384, 256, 128, 64], back: [256, 320, 256, 64],
  flagBase: [0, 400, 256, 48], together: [256, 384, 256, 64], star: [0, 448, 128, 64],
};

function text(x, y, size, words, color = '#404040') {
  return `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" font-weight="600" fill="${color}" text-anchor="middle">${words}</text>`;
}

function atlas() {
  const ticks = Array.from({ length: 40 }, (_, i) => {
    const angle = i * Math.PI / 20, r0 = i % 5 ? 103 : 94, r1 = 112;
    return `<path d="M${384 + Math.sin(angle) * r0},${128 - Math.cos(angle) * r0}L${384 + Math.sin(angle) * r1},${128 - Math.cos(angle) * r1}"/>`;
  }).join('');
  const lines = [100, 115, 130, 145, 160].map((y, i) => `<path d="M18,${y}h${i === 4 ? 65 : 90}"/>`).join('');
  const rightLines = [113, 128, 143, 158].map((y, i) => `<path d="M146,${y}h${i === 3 ? 66 : 92}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="white"/>
    <g stroke="#8a8a8a" stroke-width="2" fill="none" stroke-linecap="round">${lines}${rightLines}
      <rect x="10" y="10" width="108" height="171" rx="4"/><rect x="138" y="10" width="108" height="171" rx="4"/>
      <path d="M27,74V49L43,37L61,49V74ZM43,74V57H53V74M62,74L77,43L96,74ZM78,55V34M87,61V45"/>
      <path d="M153,71C166,42 182,66 191,42S221,37 231,60M153,77H230"/>
      <circle cx="213" cy="44" r="9"/>
      <circle cx="384" cy="128" r="116" stroke-width="1.5"/>${ticks}
      <circle cx="384" cy="128" r="69" stroke-dasharray="2 6" stroke-width="1"/>
      <path d="M350,146Q381,163 410,124" stroke-dasharray="4 5"/>
    </g>
    ${text(64, 30, 12, '이야기')}${text(192, 30, 12, '새로운 모험')}
    ${text(64, 175, 8, '01')}${text(192, 175, 8, '02')}
    ${text(384, 54, 15, '북')}${text(462, 133, 15, '동')}${text(384, 214, 15, '남')}${text(306, 133, 15, '서')}
    ${text(384, 37, 7, '0')}${text(481, 130, 7, '90')}${text(384, 229, 7, '180')}${text(286, 130, 7, '270')}
    ${text(64, 235, 31, '집결')}
    ${text(128, 288, 24, '책 속 미션 시작')}${text(128, 336, 24, '탐험 미션 시작')}${text(128, 384, 24, '함께 미션 시작')}
    ${text(320, 294, 27, '1 · 나')}${text(448, 294, 27, '2 · 친구')}
    ${text(384, 349, 19, '미션 도구')}${text(384, 372, 12, 'EDU · 2026 · 점검 완료')}
    ${text(128, 432, 25, '우리 여기 모여요')}${text(384, 422, 23, '짝과 함께 출발')}
    <path d="M23,477L37,485L55,466M72,477L86,485L104,466" stroke="#7b7b7b" stroke-width="3" fill="none"/>
    ${text(64, 505, 11, '함께 성공!')}
  </svg>`;
}

// Identical neutral surface maps and one print atlas are reused throughout the bundle.
// Original per-model linear vertex colours live in material factors, retaining their hue and part assignment.
export async function texturesForBundle() {
  return [await paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 115 }),
    await fabricTexture([255, 255, 255], { size: 128, seed: 115 }),
    await woodTexture({ base: [255, 255, 255], grain: 0.035 }, { size: 128, seed: 115, marks: true }),
    await drawing(atlas(), 512, 512)];
}
