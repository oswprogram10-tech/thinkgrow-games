import { drawing, roofTexture, woodTexture, PALETTE } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#526f39"/><rect x="5" y="5" width="502" height="118" rx="8" fill="none" stroke="#ead99e" stroke-width="4"/>
      <text x="256" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="50" font-weight="bold" fill="#fff1cb">공유물품 대여소</text>
      <text x="256" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f0e4bd">공구 · 캠핑 · 생활용품</text>
      <rect y="128" width="512" height="128" fill="#31545b"/><rect x="5" y="133" width="502" height="118" rx="8" fill="none" stroke="#e9bd82" stroke-width="4"/>
      <text x="256" y="189" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="49" font-weight="bold" fill="#fff0d7">공유물품 대여소</text>
      <text x="256" y="227" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f2c7a9">장비 대여 · 반납 안내</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f6edd8"/>
      <rect x="3" y="4" width="122" height="46" rx="5" fill="#355b50"/><text x="64" y="35" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#fff4d8">영업중</text>
      <rect x="131" y="4" width="122" height="46" rx="5" fill="#385e66"/><text x="192" y="35" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#fff4d8">12-3</text>
      <text x="64" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#40564a">공구 대여</text><text x="192" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#40564a">반납함</text>
      <rect x="9" y="111" width="238" height="54" rx="6" fill="#52704a"/><text x="128" y="146" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#fff2d1">신분증 제시</text>
      <text x="128" y="196" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#6b6252">이용시간 09–18시</text>
      <path d="M18 217H238M18 231H238M18 245H238" stroke="#c7b98f" stroke-width="4"/>
    </svg>`, 256, 256),
    roofTexture([106, 127, 134], { size: 192, rows: 4, seed: 274 }),
    woodTexture('oak', { size: 128, marks: false, seed: 274 }),
  ]);
}
