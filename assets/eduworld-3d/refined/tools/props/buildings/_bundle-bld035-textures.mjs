import { PALETTE, drawing, tileTexture, woodTexture } from '../../style.mjs';

// The same four images are embedded in every member of this factory bundle.
// The 512 px image is exclusively a sheet of large Korean signboards.
export async function factoryTextures() {
  const names = ['냉동식품 제조 공장', '식용유 착유 공장', '설탕 정제 공장', '전분 제조 공장'];
  const accents = ['#78b2b0', '#ceb070', '#ce9678', '#9a8eb1'];
  const icons = [
    '<path d="M30 18v27M18 24l24 14M18 38l24-14M25 20l5 5 5-5M25 43l5-5 5 5" fill="none" stroke="#fffef7" stroke-width="2.5" stroke-linecap="round"/>',
    '<path d="M30 16C27 23 19 30 19 36a11 11 0 0022 0c0-6-8-13-11-20Z" fill="#fffef7"/><path d="M24 34q-2 6 4 8" fill="none" stroke="#ceb070" stroke-width="2"/>',
    '<path d="m30 18 14 8v16l-14 8-14-8V26Z" fill="#fffef7"/><path d="m16 26 14 8 14-8M30 34v16" fill="none" stroke="#ce9678" stroke-width="2"/>',
    '<path d="M30 18v28M29 25q-13 0-10 9 10 1 10-9M31 20q13 0 10 9-10 1-10-9M31 33q13 0 10 9-10 1-10-9" fill="none" stroke="#fffef7" stroke-width="2.5" stroke-linecap="round"/>',
  ];
  const signs = names.map((name, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="512" height="64" fill="#f8f4e8"/>
    <rect x="3" y="3" width="506" height="58" rx="6" fill="none" stroke="${accents[i]}" stroke-width="5"/>
    <rect x="11" y="12" width="39" height="39" rx="6" fill="${accents[i]}"/>
    ${icons[i]}
    <text x="278" y="43" font-size="34" text-anchor="middle" fill="#364d54">${name}</text>
    </g>`).join('');
  const labels = [
    ['가동중', '위생 · 품질 관리'], ['저온 보관', '−18°C · 냉동'],
    ['착유 · 여과', '맑고 고소한 기름'], ['결정 · 정제', '깨끗한 설탕'],
    ['분쇄 · 건조', '우리 곡물 전분'], ['12-65', '12-66'],
    ['12-67', '12-68'], ['일반', '재활용'],
  ].map(([a, b], i) => `<g transform="translate(0 ${i * 32})">
    <rect width="256" height="32" fill="${i === 0 ? '#78b2b0' : '#f8f4e8'}"/>
    <text x="64" y="23" text-anchor="middle" font-size="${i > 4 ? 21 : 18}" fill="${i === 0 ? '#fffef7' : '#3e595c'}">${a}</text>
    <text x="192" y="23" text-anchor="middle" font-size="${i > 4 ? 21 : 13}" fill="${i === 0 ? '#fffef7' : '#3e595c'}">${b}</text>
    </g>`).join('');
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei, sans-serif">${signs}</svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei, sans-serif">${labels}</svg>`, 256, 256),
    await tileTexture(PALETTE.ivory, { size: 128, count: 3, grout: PALETTE.sand }),
    await woodTexture('oak', { size: 128, marks: false }),
  ];
}
