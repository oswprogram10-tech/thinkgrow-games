import { PALETTE as P, drawing, woodTexture, roofTexture, tileTexture } from '../../style.mjs';

// All four buildings embed the same five images; only the sign-atlas crop changes.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#315f55"/>
      <rect x="6" y="6" width="500" height="116" rx="6" fill="none" stroke="#e8cc8f" stroke-width="3"/>
      <text x="256" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="58" font-weight="bold" fill="#fff2d1">무인 식료품점</text>
      <text x="256" y="102" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#e8cc8f">24시간 · 신선한 우리 동네</text>
      <rect y="128" width="512" height="128" fill="#35586b"/>
      <rect x="6" y="134" width="500" height="116" rx="6" fill="none" stroke="#e8cc8f" stroke-width="3"/>
      <text x="256" y="193" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="61" font-weight="bold" fill="#fff2d1">무인 문구점</text>
      <text x="256" y="230" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#e8cc8f">24시간 · 오늘의 작은 준비</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff2d1"/>
      ${['23-8A', '23-8B', '23-9A', '23-9B'].map((t, i) => `<rect x="${i % 2 * 128 + 2}" y="${Math.floor(i / 2) * 40 + 2}" width="124" height="36" rx="4" fill="#35586b"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 40 + 29}" text-anchor="middle" font-family="sans-serif" font-size="26" fill="#fff2d1">${t}</text>`).join('')}
      <rect x="2" y="82" width="252" height="44" rx="4" fill="#315f55"/>
      <text x="128" y="114" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#fff2d1">24시간 영업중</text>
      <text x="128" y="157" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#35586b">물품 입고 · 출입구</text>
      <rect x="2" y="170" width="124" height="60" rx="4" fill="#315f55"/>
      <text x="64" y="194" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff2d1">오늘의 채소</text>
      <text x="64" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#e8cc8f">싱싱한 한 봉지</text>
      <rect x="130" y="170" width="124" height="60" rx="4" fill="#35586b"/>
      <text x="192" y="194" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff2d1">노트 · 연필</text>
      <text x="192" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#e8cc8f">차곡차곡 준비</text>
      <text x="64" y="250" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#315f55">카드 결제</text>
      <text x="192" y="250" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#35586b">분리수거</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 5, seed: 273 }),
    woodTexture('oak', { size: 128, marks: false, seed: 273 }),
    tileTexture(P.cream, { size: 128, count: 4, grout: P.sand, seed: 273 }),
  ]);
}
