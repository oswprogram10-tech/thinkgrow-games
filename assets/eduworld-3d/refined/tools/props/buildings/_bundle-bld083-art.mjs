import { PALETTE as P, woodTexture, tileTexture, brickTexture, drawing } from '../../style.mjs';

// The same five images are embedded in both variants; only atlas cells differ.
export default async function sharedTextures() {
  const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="128" fill="#426d66"/>
    <rect y="128" width="512" height="128" fill="#5c708c"/>
    ${[0, 128].map((y, i) => `<g transform="translate(0 ${y})">
      <rect x="7" y="6" width="498" height="116" rx="9" fill="none" stroke="#f0dea0" stroke-width="3"/>
      <text x="256" y="60" ${font} font-size="46" fill="#f8f4e8">전통발효체험관</text>
      <text x="256" y="98" ${font} font-size="23" fill="#f0dea0">${i ? '함께 담그는 우리 동네 발효 교실' : '시간과 정성을 담은 우리 장'}</text>
      <path d="M27 76 Q18 102 35 108 Q52 102 43 76Z M25 74H45" fill="#ce9678" stroke="#f8f4e8" stroke-width="2"/>
      <path d="M469 76 Q460 102 477 108 Q494 102 485 76Z M467 74H487" fill="#ce9678" stroke="#f8f4e8" stroke-width="2"/>
    </g>`).join('')}
  </svg>`;
  const cells = [
    ['12-3', '전통발효'], ['영업중', '체험 환영'], ['된장 · 간장', '천천히 익어요'], ['발효 교실', '씻고 · 담고 · 기다려요'],
    ['분리수거', '깨끗한 동네'], ['12-5', '발효 교실'], ['오늘의 체험', '메주 만들기'], ['옹기 숙성실', '우리 콩 · 우리 장'],
  ];
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${cells.map(([a, b], i) => {
    const x = (i % 2) * 128, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x} ${y})"><rect width="128" height="64" fill="${i === 6 ? '#426d66' : '#f8f4e8'}"/>
      <rect x="3" y="3" width="122" height="58" rx="3" fill="none" stroke="#ce9678" stroke-width="2"/>
      <text x="64" y="29" ${font} font-size="${a.length > 7 ? 15 : 21}" fill="${i === 6 ? '#f8f4e8' : '#5c708c'}">${a}</text>
      <text x="64" y="49" ${font} font-size="${b.length > 9 ? 10 : 13}" fill="${i === 6 ? '#f0dea0' : '#795d48'}">${b}</text></g>`;
  }).join('')}</svg>`;
  return [
    await woodTexture('oak', { size: 256, marks: false, seed: 83 }),
    await tileTexture(P.cream, { size: 256, count: 4, grout: P.sand, seed: 83 }),
    await brickTexture(P.clay, { size: 256, rows: 6, mortar: P.cream, seed: 83 }),
    await drawing(signs, 512, 256),
    await drawing(labels, 256, 256),
  ];
}
