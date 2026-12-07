import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

// Identical images are shared by the print shop, portrait studio, and both variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#315f55"/>
      <rect x="5" y="5" width="502" height="118" rx="7" fill="none" stroke="#e6c786" stroke-width="3"/>
      <g transform="translate(18 29)" fill="#fff0cd"><rect width="56" height="44" rx="5"/><rect x="9" y="-12" width="38" height="22"/><rect x="8" y="27" width="40" height="36"/></g>
      <path d="M32 69h29M32 77h23" stroke="#315f55" stroke-width="3"/>
      <text x="294" y="63" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="44" font-weight="bold" fill="#fff0cd">실사출력 작업점</text>
      <text x="293" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#e6c786">포스터 · 현수막 · 인쇄</text>
      <rect y="128" width="512" height="128" fill="#354b65"/>
      <rect x="5" y="133" width="502" height="118" rx="7" fill="none" stroke="#e6c786" stroke-width="3"/>
      <g transform="translate(24 162)"><rect width="75" height="48" rx="7" fill="#fff0cd"/><rect x="11" y="-10" width="24" height="13" rx="2" fill="#fff0cd"/><circle cx="42" cy="25" r="18" fill="#354b65"/><circle cx="42" cy="25" r="10" fill="#9bc4b8"/></g>
      <text x="308" y="196" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="63" font-weight="bold" fill="#fff0cd">사진관</text>
      <text x="303" y="233" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#e6c786">증명사진 · 가족사진</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff0cd"/>
      ${['21-4A', '21-4B', '21-5A', '21-5B'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 48 + 3}" width="122" height="42" rx="5" fill="#354b65"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 48 + 33}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#fff0cd">${t}</text>`).join('')}
      <rect x="2" y="98" width="252" height="46" rx="5" fill="#315f55"/>
      <text x="128" y="131" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#fff0cd">영업중 10–19시</text>
      <text x="128" y="177" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#354b65">직원 출입구</text>
      <rect x="3" y="195" width="122" height="58" rx="5" fill="#315f55"/>
      <text x="64" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff0cd">당일 출력</text>
      <text x="64" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0cd">포스터 · 배너</text>
      <rect x="131" y="195" width="122" height="58" rx="5" fill="#354b65"/>
      <text x="192" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff0cd">사진 촬영</text>
      <text x="192" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0cd">가족 · 증명</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 6, seed: 276 }),
    brickTexture(P.clay, { size: 128, rows: 6, seed: 276 }),
    woodTexture('walnut', { size: 128, marks: false, seed: 276 }),
  ]);
}
