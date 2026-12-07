import { drawing, woodTexture } from '../../style.mjs';

let shared;
export async function bundleTextures() {
  if (shared) return shared;
  const names = ['단층 어도비 주택', '계단식 어도비 주택', '중정 어도비 주택', '연결 어도비 주택'];
  const inks = ['#235348', '#285768', '#65432c', '#315c4d'];
  const rows = names.map((name, i) => `<g transform="translate(0 ${i * 48})">
    <rect width="208" height="44" rx="4" fill="${inks[i]}"/>
    <rect x="3" y="3" width="202" height="38" rx="3" fill="none" stroke="#e8c788" stroke-width="1.5"/>
    <text x="104" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0c8">${name}</text>
    <rect x="212" width="44" height="44" rx="3" fill="${inks[i]}"/>
    <text x="234" y="27" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff0c8">${17 + i}-3</text>
  </g>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/>${rows}
    <rect x="0" y="196" width="82" height="56" fill="#365b4c"/>
    <text x="41" y="230" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0c8">재활용</text>
    <rect x="86" y="196" width="82" height="56" fill="#584f49"/>
    <text x="127" y="230" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0c8">일반</text>
    <rect x="172" y="196" width="84" height="56" fill="#285348"/>
    <path d="M190 211h48v28h-48z M190 211l24 17 24-17" fill="none" stroke="#e8c788" stroke-width="3"/>
  </svg>`;
  shared = [await drawing(svg, 256, 256), await woodTexture('walnut', { size: 128, marks: false })];
  return shared;
}
