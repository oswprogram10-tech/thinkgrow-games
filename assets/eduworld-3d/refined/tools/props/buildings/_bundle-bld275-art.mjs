import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

// Identical images are reused by both shop types and both structural variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#315f55"/>
      <rect x="6" y="6" width="500" height="116" rx="6" fill="none" stroke="#dec18b" stroke-width="3"/>
      <rect x="26" y="34" width="44" height="20" fill="none" stroke="#f7eccf" stroke-width="5"/><rect x="18" y="54" width="60" height="30" rx="4" fill="#f7eccf"/><rect x="28" y="76" width="40" height="30" fill="#f2ead6" stroke="#315f55" stroke-width="3"/>
      <text x="296" y="56" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="49" fill="#fff2d5">인쇄소</text>
      <text x="295" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#e4d3a6">명함 · 전단 · 현수막</text>
      <rect y="128" width="512" height="128" fill="#344f69"/>
      <rect x="6" y="134" width="500" height="116" rx="6" fill="none" stroke="#dec18b" stroke-width="3"/>
      <rect x="18" y="160" width="60" height="38" rx="3" fill="none" stroke="#f7eccf" stroke-width="6"/><path d="M28 179H68M48 198V226M34 226H62" stroke="#f7eccf" stroke-width="6"/>
      <text x="296" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="49" fill="#fff2d5">간판 제작점</text>
      <text x="295" y="229" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#e4d3a6">LED · 채널 · 실사 출력</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['21-2A', '21-2B', '21-3A', '21-3B'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 32 + 2}" width="122" height="28" rx="4" fill="${i < 2 ? '#315f55' : '#344f69'}"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 32 + 24}" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff2d5">${t}</text>`).join('')}
      <rect x="3" y="67" width="250" height="31" rx="4" fill="#315f55"/>
      <text x="128" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff2d5">영업중 10–19시</text>
      <text x="128" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#344f69">직원 출입구</text>
      <rect x="2" y="131" width="124" height="58" rx="4" fill="#315f55"/>
      <text x="64" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">인쇄 접수</text>
      <text x="64" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e4d3a6">명함 · 전단 · 책자</text>
      <rect x="130" y="131" width="124" height="58" rx="4" fill="#344f69"/>
      <text x="192" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">간판 상담</text>
      <text x="192" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e4d3a6">LED · 채널 · 실사</text>
      <rect x="3" y="195" width="122" height="27" rx="3" fill="#315f55"/>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d5">종이</text>
      <rect x="131" y="195" width="122" height="27" rx="3" fill="#344f69"/>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d5">재활용</text>
      <text x="64" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">당일 출력</text>
      <text x="192" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#344f69">시공 상담</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 5, seed: 275 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 275 }),
    woodTexture('oak', { size: 128, marks: false, seed: 275 }),
  ]);
}
