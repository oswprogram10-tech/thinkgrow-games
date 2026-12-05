import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

// Identical images are reused by both shop types and both structural variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#315f55"/>
      <rect x="6" y="6" width="500" height="116" rx="6" fill="none" stroke="#dec18b" stroke-width="3"/>
      <path d="M24 66A25 25 0 0 1 66 44M66 44L65 27M66 44L49 42M72 68A25 25 0 0 1 30 90M30 90L31 107M30 90L47 92" fill="none" stroke="#f7eccf" stroke-width="8"/>
      <text x="296" y="56" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="49" fill="#fff2d5">공유물품 대여소</text>
      <text x="295" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#e4d3a6">공구 · 캠핑 · 생활용품</text>
      <rect y="128" width="512" height="128" fill="#344f69"/>
      <rect x="6" y="134" width="500" height="116" rx="6" fill="none" stroke="#dec18b" stroke-width="3"/>
      <path d="M30 168V183M62 168V183M24 183H68V194Q68 210 46 210Q24 210 24 194ZM46 210V226" fill="none" stroke="#f7eccf" stroke-width="7"/>
      <text x="296" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="49" fill="#fff2d5">중고전자제품점</text>
      <text x="295" y="229" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#e4d3a6">점검 · 수리 · 다시 쓰기</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['23-10A', '23-10B', '23-10', '23-10'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 32 + 2}" width="122" height="28" rx="4" fill="${i < 2 ? '#315f55' : '#344f69'}"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 32 + 24}" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff2d5">${t}</text>`).join('')}
      <rect x="3" y="67" width="250" height="31" rx="4" fill="#315f55"/>
      <text x="128" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff2d5">영업중 10–19시</text>
      <text x="128" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#344f69">직원 출입구</text>
      <rect x="2" y="131" width="124" height="58" rx="4" fill="#315f55"/>
      <text x="64" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">대여 접수</text>
      <text x="64" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e4d3a6">공구 · 캠핑 · 생활</text>
      <rect x="130" y="131" width="124" height="58" rx="4" fill="#344f69"/>
      <text x="192" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">점검 완료</text>
      <text x="192" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e4d3a6">작은 가전 · 수리</text>
      <rect x="3" y="195" width="122" height="27" rx="3" fill="#315f55"/>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d5">종이</text>
      <rect x="131" y="195" width="122" height="27" rx="3" fill="#344f69"/>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d5">재활용</text>
      <text x="64" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">반납 환영</text>
      <text x="192" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#344f69">수리 상담</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 5, seed: 274 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 274 }),
    woodTexture('oak', { size: 128, marks: false, seed: 274 }),
  ]);
}
