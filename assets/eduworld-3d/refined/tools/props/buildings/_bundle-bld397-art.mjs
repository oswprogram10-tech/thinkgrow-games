import { drawing, woodTexture } from '../../style.mjs';

// Three identical textures are reused across all four farmhouses.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['긴 처마 농가', 'ㄱ자 작업마당 농가', 'ㄷ자 안마당 농가', '헛간 전환 주택'].map((name, i) => `
        <g transform="translate(0 ${i * 64})">
          <rect width="512" height="64" fill="${['#295748', '#805039', '#38604c', '#315368'][i]}"/>
          <rect x="5" y="5" width="502" height="54" rx="5" fill="none" stroke="#e8c780" stroke-width="2"/>
          <path d="M31 49V19M31 33Q12 32 17 20Q29 20 31 33M32 40Q48 38 47 25Q34 27 32 40M32 25Q45 20 38 12Q28 15 32 25" fill="#e5c27c" stroke="#e5c27c" stroke-width="2"/>
          <text x="280" y="44" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 1 || i === 2 ? 32 : 37}" font-weight="bold" fill="#fff0d2">${name}</text>
        </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['12-1', '12-2', '12-3', '12-4'].map((name, i) => `
        <g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
          <rect x="3" y="2" width="122" height="28" rx="3" fill="#295748"/>
          <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff0d2">${name}</text>
        </g>`).join('')}
      <rect x="2" y="66" width="124" height="28" rx="2" fill="#315368"/>
      <text x="64" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0d2">우편함</text>
      <rect x="130" y="66" width="124" height="28" rx="2" fill="#38604c"/>
      <text x="192" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0d2">분리수거</text>
      <rect x="3" y="100" width="122" height="70" rx="4" fill="#805039"/>
      <text x="64" y="125" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0d2">오늘의 수확</text>
      <text x="64" y="148" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e5c27c">상추 · 고추</text>
      <rect x="131" y="100" width="122" height="70" rx="4" fill="#38604c"/>
      <text x="192" y="125" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0d2">우리 집 텃밭</text>
      <text x="192" y="148" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e5c27c">물 주는 시간</text>
      <rect x="3" y="177" width="250" height="29" rx="3" fill="#315368"/>
      <text x="128" y="199" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0d2">농촌 생활 · 쉬어 가세요</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 397, marks: false }),
  ]);
}
