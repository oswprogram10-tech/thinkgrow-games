import { drawing, woodTexture } from '../../style.mjs';

// All four buildings embed the same three small images.
export async function apartmentTextures() {
  const names = ['한 방향 후퇴', '양쪽 후퇴', '경사 대응 외관', '옥상 정원층'];
  const accents = ['#25584e', '#984f35', '#365775', '#626e36'];
  const signs = names.map((name, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="256" height="64" fill="${accents[i]}"/>
    <rect x="4" y="4" width="248" height="56" rx="3" fill="none" stroke="#f1dfae" stroke-width="2"/>
    <text x="128" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff5d8">계단식 테라스 아파트</text>
    <text x="128" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#f1dfae">${name}</text>
  </g>`).join('');
  const labels = names.map((_, i) => `<g transform="translate(0 ${i * 32})">
    <rect width="256" height="32" fill="${accents[i]}"/>
    <text x="128" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff7df">테라스길 12-${i + 1}</text>
  </g>`).join('') + `<rect y="128" width="256" height="128" fill="#f0e7cb"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#38554c">
      <text x="64" y="151" font-size="18">재활용</text><text x="192" y="151" font-size="18">일반쓰레기</text>
      <text x="64" y="184" font-size="18">우편함</text><text x="192" y="184" font-size="18">공동현관</text>
      <text x="128" y="222" font-size="20">우리들의 옥상 정원</text>
      <text x="128" y="248" font-size="14">이웃과 함께 가꾸어요</text>
    </g>`;
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${signs}</svg>`, 256, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels}</svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
  ];
}
