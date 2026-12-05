import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

let shared;
export async function bundleTextures() {
  if (shared) return shared;
  const names = ['조지안 연립주택', '장식형 연립주택', '베이윈도 연립주택', '모퉁이 연립주택'];
  const inks = ['#1d5147', '#34495d', '#225563', '#5d3530'];
  const rows = names.map((name, i) => `<g transform="translate(0 ${i * 48})">
    <rect width="208" height="44" rx="4" fill="${inks[i]}"/>
    <rect x="3" y="3" width="202" height="38" rx="3" fill="none" stroke="#d8bc7c" stroke-width="1.5"/>
    <text x="104" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2cc">${name}</text>
    <rect x="212" width="44" height="44" rx="3" fill="${inks[i]}"/>
    <text x="234" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff2cc">${12 + i}-3</text>
  </g>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/>${rows}
    <rect x="0" y="196" width="82" height="56" fill="#365b4c"/>
    <text x="41" y="230" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2cc">재활용</text>
    <rect x="86" y="196" width="82" height="56" fill="#584f49"/>
    <text x="127" y="230" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2cc">일반</text>
    <rect x="172" y="196" width="84" height="56" fill="#284b48"/>
    <path d="M189 212h50v27h-50z M189 212l25 16 25-16" fill="none" stroke="#e1bd76" stroke-width="3"/>
  </svg>`;
  shared = [await drawing(svg, 256, 256), await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(P.clay, { size: 128, rows: 6, mortar: [190, 151, 113] })];
  return shared;
}
