import { drawing, woodTexture } from '../../style.mjs';

// Identical atlases are embedded in every member of the bundle.
export async function garageTextures() {
  const titles = [['도로 유지보수', '차고동', '#28574b'], ['도로 유지보수', '차고동', '#29465f'],
    ['제설장비', '보관동', '#286167'], ['제설장비', '보관동', '#30527a']];
  const signs = titles.map(([title, sub, color], i) => {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 128;
    return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${color}"/>
      <rect x="6" y="6" width="244" height="116" rx="5" fill="none" stroke="#e5c57b" stroke-width="3"/>
      <text x="128" y="57" font-size="30" fill="#fff3d2" text-anchor="middle">${title}</text>
      <text x="128" y="96" font-size="27" fill="#fff3d2" text-anchor="middle">${sub} · ${i % 2 ? '02' : '01'}</text></g>`;
  }).join('');
  const rows = [
    ['12-3', '12-5'], ['01 정비', '02 보관'], ['안전 제일', '장비 점검'],
    ['재활용', '일반 쓰레기'], ['제설용 소금', '도로 보수재'], ['작업 일지', '보호구 착용'],
    ['관리 사무실', '직원 출입'], ['겨울철 도로 안전', '안전한 길을 만듭니다'],
  ];
  const labels = rows.flatMap((row, y) => row.map((text, x) => `<g transform="translate(${x * 128} ${y * 32})">
    <rect width="128" height="32" fill="${y % 2 ? '#345b61' : '#f5e7c2'}"/>
    <rect x="2" y="2" width="124" height="28" rx="2" fill="none" stroke="#ad995f"/>
    <text x="64" y="22" font-size="${text.length > 8 ? 12 : 16}" text-anchor="middle" fill="${y % 2 ? '#fff2d0' : '#304f52'}">${text}</text></g>`)).join('');
  const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${body}</g></svg>`;
  return Promise.all([
    drawing(svg(signs), 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${labels}</g></svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
  ]);
}
