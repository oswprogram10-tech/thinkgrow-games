import { drawing, woodTexture } from '../../style.mjs';

// These same three images are embedded in every member of the bundle.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['산림치유센터', '산림치유센터', '캠핑장 관리동', '캠핑장 관리동'].map((name, i) => `
        <g transform="translate(0 ${i * 64})">
          <rect width="512" height="64" fill="${['#245b50', '#29465f', '#355346', '#65434e'][i]}"/>
          <rect x="4" y="4" width="504" height="56" rx="5" fill="none" stroke="#ddbe85" stroke-width="2"/>
          <path d="M37 49Q12 37 20 23Q34 25 37 43Q34 21 44 13Q56 30 42 44Q56 23 67 27Q67 44 42 49Z" fill="#f5e8c9"/>
          <text x="286" y="46" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i < 2 ? 42 : 40}" fill="#fff0ce">${name}</text>
        </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['19-4A', '19-4B', '19-5A', '19-5B'].map((name, i) => `
        <rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 32 + 2}" width="122" height="28" rx="3" fill="${i < 2 ? '#245b50' : '#65434e'}"/>
        <text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 32 + 24}" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff0ce">${name}</text>`).join('')}
      <rect x="3" y="66" width="250" height="28" rx="3" fill="#245b50"/>
      <text x="128" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0ce">운영중 · 09–20시</text>
      <text x="128" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#29465f">직원 출입구</text>
      <rect x="3" y="130" width="122" height="73" rx="4" fill="#245b50"/>
      <text x="64" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff0ce">숲길 산책</text>
      <text x="64" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e5d1a7">치유 숲 · 명상</text>
      <text x="64" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e5d1a7">편백 숲 프로그램</text>
      <rect x="131" y="130" width="122" height="73" rx="4" fill="#65434e"/>
      <text x="192" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff0ce">캠핑장 안내</text>
      <text x="192" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e5d1a7">입실 14시 · 퇴실 11시</text>
      <text x="192" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e5d1a7">장작 · 매점 · 샤워</text>
      <text x="64" y="226" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#245b50">일반</text>
      <text x="192" y="226" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#29465f">재활용</text>
      <text x="128" y="250" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#65434e">잠시 쉬어 가세요</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 326, marks: false }),
  ]);
}
