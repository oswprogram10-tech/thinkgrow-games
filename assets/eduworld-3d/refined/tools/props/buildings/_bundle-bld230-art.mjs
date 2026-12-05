import { PALETTE as P, drawing, roofTexture, woodTexture, tileTexture } from '../../style.mjs';

// All four restaurants embed the same five images; the large image is a sign atlas.
let shared;
export function restaurantTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#285b4e"/>
      <rect x="5" y="5" width="502" height="118" rx="8" fill="none" stroke="#e6c080" stroke-width="4"/>
      <path d="M24 62H90Q85 94 57 94Q30 94 24 62Z" fill="#f2ead6"/>
      <path d="M35 51Q27 42 36 32M55 51Q47 40 56 29M75 51Q68 41 77 31" fill="none" stroke="#f0dea0" stroke-width="4" stroke-linecap="round"/>
      <text x="293" y="69" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="62" fill="#fff0ce">수프 전문점</text>
      <text x="293" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f0dea0">따뜻한 수프 · 갓 구운 빵</text>
      <rect y="128" width="512" height="128" fill="#31545e"/>
      <rect x="5" y="133" width="502" height="118" rx="8" fill="none" stroke="#e6c080" stroke-width="4"/>
      <path d="M25 206H91M30 201Q31 176 58 176Q85 176 86 201Z" fill="#f2ead6"/>
      <path d="M57 170V176M52 170H63" fill="none" stroke="#e6c080" stroke-width="5" stroke-linecap="round"/>
      <text x="294" y="198" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="66" fill="#fff0ce">뷔페식당</text>
      <text x="294" y="233" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f0dea0">제철 한 상 · 동네의 식탁</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['06-1', '06-2', '07-1', '07-2'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 40 + 2}" width="122" height="36" rx="4" fill="#31545e"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 40 + 29}" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#fff0ce">${t}</text>`).join('')}
      <rect x="2" y="82" width="252" height="39" rx="4" fill="#285b4e"/>
      <text x="128" y="110" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#fff0ce">영업중 11–21시</text>
      <text x="128" y="151" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#31545e">직원 출입구</text>
      <rect x="2" y="165" width="124" height="89" rx="4" fill="#285b4e"/>
      <text x="64" y="190" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0ce">오늘의 수프</text>
      <text x="64" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#f0dea0">단호박 · 토마토</text>
      <text x="64" y="242" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0ce">빵과 함께</text>
      <rect x="130" y="165" width="124" height="89" rx="4" fill="#31545e"/>
      <text x="192" y="190" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0ce">제철 뷔페</text>
      <text x="192" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#f0dea0">따뜻한 한 끼</text>
      <text x="192" y="242" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0ce">점심 11–15시</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 6, seed: 230 }),
    woodTexture('oak', { size: 128, marks: false, seed: 230 }),
    tileTexture(P.cream, { size: 128, count: 5, grout: P.sand, seed: 230 }),
  ]);
}
