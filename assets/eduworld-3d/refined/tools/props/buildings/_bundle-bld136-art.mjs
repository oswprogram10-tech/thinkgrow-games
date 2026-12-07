import { drawing, woodTexture, tileTexture, PALETTE } from '../../style.mjs';

// One shared sign atlas, oak grain, and floor tile recipe for all four buildings.
// The 512 px atlas is reserved for the large Korean name boards.
export async function bundleTextures() {
  const boat = '<path d="M19 36h48l-8 12H29z" fill="#f8f4e8"/><path d="M43 8v27H22zM47 14v21h20z" fill="#f0dea0"/><path d="M17 53q11-6 22 0t28 0" fill="none" stroke="#b2decd" stroke-width="3"/>';
  const canoe = '<path d="M15 42q27 18 55-5l-8 15H29z" fill="#f8f4e8"/><path d="m29 13 33 33m-33-25-8-9 5-5 9 9m21 24 11 8-5 5-10-9" fill="none" stroke="#f0dea0" stroke-width="5"/>';
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f8f4e8"/>';
  for (let type = 0; type < 2; type++) for (let variant = 0; variant < 2; variant++) {
    const x = variant * 256, y = type * 64, bg = variant ? '#5c708c' : '#528f88';
    svg += `<g transform="translate(${x} ${y})"><rect width="256" height="64" rx="4" fill="${bg}"/><rect x="3" y="3" width="250" height="58" rx="3" fill="none" stroke="#f0dea0" stroke-width="2"/>${type ? canoe : boat}<g fill="#f8f4e8" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif"><text x="159" y="25" font-size="20">${type ? '카누경기장' : '조정경기장'}</text><text x="159" y="51" font-size="24">${type ? '운영동 · 안내' : '보트하우스'}</text></g></g>`;
  }
  const small = [['15-10', '#5c708c'], ['15-11', '#528f88'], ['운영중', '#528f88'], ['장비점검', '#5c708c'], ['구명조끼', '#ce9678'], ['분리수거', '#528f88'], ['후문', '#5c708c'], ['안전제일', '#ce9678']];
  small.forEach(([text, color], i) => {
    svg += `<g transform="translate(${i * 64} 128)"><rect x="1" y="1" width="62" height="46" rx="3" fill="${color}"/><text x="32" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${text.length > 3 ? 13 : 17}" fill="#f8f4e8">${text}</text></g>`;
  });
  for (let i = 0; i < 2; i++) {
    svg += `<g transform="translate(${i * 256} 176)"><rect x="2" y="2" width="252" height="76" rx="3" fill="#f8f4e8" stroke="#5c708c" stroke-width="3"/><g font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle" fill="#5c708c"><text x="128" y="23" font-size="20">${i ? '안전하게 함께 타요' : '오늘의 경기 안내'}</text><text x="128" y="46" font-size="16">${i ? '구명조끼 꼭 착용해요' : '09:00 조정 · 카누 연습'}</text><text x="128" y="67" font-size="16">${i ? '장비는 제자리에 놓아요' : '13:00 물놀이 안전 교육'}</text></g></g>`;
  }
  svg += '</svg>';
  return [await drawing(svg, 512, 256), await woodTexture('oak', { size: 128, marks: false }), await tileTexture(PALETTE.sand, { size: 128, count: 6, grout: PALETTE.cream })];
}
