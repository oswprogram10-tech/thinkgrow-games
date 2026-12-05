import { PALETTE, drawing, woodTexture, tileTexture, roofTexture } from '../../style.mjs';

// Both variants embed exactly the same five images. The large image is only used
// by the two small Korean signboards; all other maps are 256 px or smaller.
let cached;
export function bundleTextures() {
  cached ??= makeTextures();
  return cached;
}

async function makeTextures() {
  const flower = (y, color) => `<g transform="translate(54 ${y})"><path d="M0 18V43M0 33Q-22 16-17 37" fill="none" stroke="#a5bd79" stroke-width="5"/>${Array.from({ length: 5 }, (_, i) => {
    const a = i * Math.PI * 2 / 5 - Math.PI / 2;
    return `<circle cx="${Math.cos(a) * 15}" cy="${Math.sin(a) * 15}" r="12" fill="${color}"/>`;
  }).join('')}<circle r="9" fill="#ceb070"/></g>`;
  const boards = [
    { y: 0, bg: '#235549', line: '스킨케어 · 아름다운 하루', petal: '#f8f4e8' },
    { y: 128, bg: '#693d52', line: '향수 · 메이크업 · 뷰티', petal: '#ecc0c8' },
  ].map(({ y, bg, line, petal }) => `<g transform="translate(0 ${y})"><rect width="512" height="128" fill="${bg}"/><rect x="6" y="6" width="500" height="116" rx="7" fill="none" stroke="#ceb070" stroke-width="3"/>${flower(54, petal)}<text x="295" y="69" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="62" fill="#f8f4e8">화장품가게</text><path d="M116 81H482" stroke="#ceb070" stroke-width="2"/><text x="296" y="110" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f0dea0">${line}</text></g>`).join('');
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${boards}</svg>`, 512, 256);
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/>
    <rect width="128" height="40" rx="5" fill="#235549"/><rect x="128" width="128" height="40" rx="5" fill="#693d52"/>
    <g fill="#f8f4e8" font-family="sans-serif" font-size="30" font-weight="bold" text-anchor="middle"><text x="64" y="31">12-3</text><text x="192" y="31">12-5</text></g>
    <rect y="40" width="256" height="42" fill="#f8f4e8"/><text x="128" y="69" fill="#235549" font-family="WenQuanYi Zen Hei" font-size="25" text-anchor="middle">영업중 10:00–20:00</text>
    <rect y="82" width="256" height="34" fill="#235549"/><text x="128" y="107" fill="#f8f4e8" font-family="WenQuanYi Zen Hei" font-size="23" text-anchor="middle">직원 출입</text>
    <rect x="3" y="119" width="122" height="94" rx="5" fill="#e8bda3"/><rect x="131" y="119" width="122" height="94" rx="5" fill="#d2c2e5"/>
    <g fill="#3c5547" font-family="WenQuanYi Zen Hei" font-size="17" text-anchor="middle"><text x="64" y="141">오늘의 추천</text><text x="192" y="141">향기로운 하루</text></g>
    <path d="M42 159H66V187H42ZM46 152H62V160H46ZM54 147H72V152H54Z" fill="#f8f4e8"/><rect x="76" y="170" width="18" height="17" rx="3" fill="#235549"/><path d="M74 169H96" stroke="#ceb070" stroke-width="5"/>
    <rect x="162" y="163" width="30" height="25" rx="4" fill="#f8f4e8"/><rect x="172" y="152" width="10" height="11" rx="2" fill="#ceb070"/><rect x="202" y="169" width="9" height="19" fill="#693d52"/><path d="M203 169V157L210 161V169Z" fill="#c66c74"/>
    <g fill="#3c5547" font-family="WenQuanYi Zen Hei" font-size="13" text-anchor="middle"><text x="64" y="205">스킨케어 · 보습</text><text x="192" y="205">뷰티 · 향수</text></g>
    <text x="64" y="243" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#235549">피부상담</text><text x="192" y="243" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#693d52">분리수거</text>
  </svg>`, 256, 256);
  return [sign, labels,
    await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(PALETTE.cream, { size: 128, count: 4, grout: PALETTE.sand }),
    await roofTexture([255, 255, 255], { size: 128, rows: 5, seed: 264 }),
  ];
}
