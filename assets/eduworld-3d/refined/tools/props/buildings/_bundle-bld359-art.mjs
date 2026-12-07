import { drawing, woodTexture } from '../../style.mjs';

let cached;
// Both variants share the same three images; glass, render, and slate stay flat.
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <defs><g id="book" fill="none" stroke="#fff1d1" stroke-width="4" stroke-linejoin="round">
        <path d="M23 39 Q44 32 66 43 Q88 32 109 39 L109 88 Q87 80 66 91 Q45 80 23 88 Z"/>
        <path d="M66 43 V91 M33 50 L53 50 M33 60 L53 60 M78 50 L99 50 M78 60 L99 60"/>
      </g></defs>
      <rect width="512" height="128" fill="#174f40"/>
      <rect x="5" y="5" width="502" height="118" rx="6" fill="none" stroke="#c9a85e" stroke-width="3"/>
      <use href="#book"/>
      <text x="310" y="65" text-anchor="middle" fill="#fff3d5" font-family="WenQuanYi Zen Hei" font-size="57">지역기록관</text>
      <text x="308" y="101" text-anchor="middle" fill="#e0d39d" font-family="WenQuanYi Zen Hei" font-size="23">우리 동네의 기억</text>
      <rect y="128" width="512" height="128" fill="#183b60"/>
      <rect x="5" y="133" width="502" height="118" rx="6" fill="none" stroke="#d79974" stroke-width="3"/>
      <use href="#book" y="128"/>
      <text x="310" y="193" text-anchor="middle" fill="#fff3d5" font-family="WenQuanYi Zen Hei" font-size="57">지역기록관</text>
      <text x="308" y="229" text-anchor="middle" fill="#f0c0a1" font-family="WenQuanYi Zen Hei" font-size="23">마을 기록 · 디지털 열람</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f7ebd0"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#203d3e">
        <rect width="256" height="40" fill="#254f48"/>
        <g font-size="29" fill="#fff2d1"><text x="64" y="31">12-1</text><text x="192" y="31">12-2</text></g>
        <text x="128" y="73" font-size="29">기록 기증함</text>
        <text x="128" y="111" font-size="21">운영 09:00–18:00</text>
        <rect y="120" width="256" height="30" fill="#234959"/>
        <text x="128" y="143" font-size="23" fill="#fff2d1">자료 관리실</text>
        <rect x="3" y="153" width="122" height="36" fill="#ca895e"/>
        <rect x="131" y="153" width="122" height="36" fill="#537c91"/>
        <g font-size="19" fill="#fff5d8"><text x="64" y="176">동네의 어제</text><text x="192" y="176">디지털 기록</text></g>
        <text x="64" y="215" font-size="22">일반</text><text x="192" y="215" font-size="22">재활용</text>
        <text x="128" y="248" font-size="21">열람 · 기증 안내</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 359 }),
  ]);
}
