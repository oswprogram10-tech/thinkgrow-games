import { drawing, woodTexture } from '../../style.mjs';

let cached;
// Both variants share the same three images; glass, render, and slate stay flat.
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <defs><g id="book" fill="none" stroke="#fff1d1" stroke-width="4" stroke-linejoin="round">
        <path d="M23 39 Q44 32 66 43 Q88 32 109 39 L109 88 Q87 80 66 91 Q45 80 23 88 Z"/>
        <path d="M66 43 V91 M33 50 L53 50 M33 60 L53 60 M78 50 L99 50 M78 60 L99 60"/>
      </g></defs>
      <rect y="0" width="512" height="128" fill="#174f40"/>
      <rect x="5" y="5" width="502" height="118" rx="6" fill="none" stroke="#c9a85e" stroke-width="3"/>
      <use href="#book" y="0"/>
      <text x="310" y="65" text-anchor="middle" fill="#fff3d5" font-family="WenQuanYi Zen Hei" font-size="57">점자도서관</text>
      <text x="308" y="101" text-anchor="middle" fill="#e0d39d" font-family="WenQuanYi Zen Hei" font-size="23">점자 도서 · 소리 도서</text>
      <rect y="128" width="512" height="128" fill="#183b60"/>
      <rect x="5" y="133" width="502" height="118" rx="6" fill="none" stroke="#d79974" stroke-width="3"/>
      <use href="#book" y="128"/>
      <text x="310" y="193" text-anchor="middle" fill="#fff3d5" font-family="WenQuanYi Zen Hei" font-size="57">점자도서관</text>
      <text x="308" y="229" text-anchor="middle" fill="#f0c0a1" font-family="WenQuanYi Zen Hei" font-size="23">점자 · 음성 도서 열람</text>
      <rect y="256" width="512" height="128" fill="#174f40"/>
      <rect x="5" y="261" width="502" height="118" rx="6" fill="none" stroke="#c9a85e" stroke-width="3"/>
      <use href="#book" y="256"/>
      <text x="310" y="321" text-anchor="middle" fill="#fff3d5" font-family="WenQuanYi Zen Hei" font-size="57">음악도서관</text>
      <text x="308" y="357" text-anchor="middle" fill="#e0d39d" font-family="WenQuanYi Zen Hei" font-size="23">음반 · 악보 · 감상실</text>
      <rect y="384" width="512" height="128" fill="#4a2a50"/>
      <rect x="5" y="389" width="502" height="118" rx="6" fill="none" stroke="#d7b074" stroke-width="3"/>
      <use href="#book" y="384"/>
      <text x="310" y="449" text-anchor="middle" fill="#fff3d5" font-family="WenQuanYi Zen Hei" font-size="57">음악도서관</text>
      <text x="308" y="485" text-anchor="middle" fill="#f0c0a1" font-family="WenQuanYi Zen Hei" font-size="23">악보 열람 · 음악 감상</text>
      </svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f7ebd0"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#203d3e">
        <rect width="256" height="40" fill="#254f48"/>
        <g font-size="29" fill="#fff2d1"><text x="64" y="31">1-6</text><text x="192" y="31">1-7</text></g>
        <text x="128" y="73" font-size="29">도서 반납함</text>
        <text x="128" y="111" font-size="21">운영 09:00–18:00</text>
        <rect y="120" width="256" height="30" fill="#234959"/>
        <text x="128" y="143" font-size="23" fill="#fff2d1">직원 출입구</text>
        <rect x="3" y="153" width="122" height="36" fill="#ca895e"/>
        <rect x="131" y="153" width="122" height="36" fill="#537c91"/>
        <g font-size="19" fill="#fff5d8"><text x="64" y="176">점자 도서</text><text x="192" y="176">음악 감상</text></g>
        <text x="64" y="215" font-size="22">일반</text><text x="192" y="215" font-size="22">재활용</text>
        <text x="128" y="248" font-size="21">열람 · 대출 안내</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 357 }),
  ]);
}
