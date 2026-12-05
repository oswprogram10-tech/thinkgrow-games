import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// The four shops use the same four embedded images, including both sign variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['농기구', '수리점', '점검 · 수리 · 부품', '#315f55', false],
        ['사료', '판매점', '신선한 사료 · 곡물', '#536434', true],
        ['농기구', '수리점', '농기계 정비 · 부품', '#334f68', false],
        ['사료', '판매점', '배합사료 · 농가 배달', '#78513a', true],
      ].map(([a, b, sub, bg, grain], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#ceb070" stroke-width="2"/>
        ${grain ? '<path d="M35 84V31M35 51L22 39M35 64L48 52M35 77L22 65" stroke="#e9cc80" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="22" cy="34" rx="5" ry="9" fill="#f2dfab" transform="rotate(-35 22 34)"/><ellipse cx="48" cy="47" rx="5" ry="9" fill="#f2dfab" transform="rotate(35 48 47)"/>' : '<path d="M19 36L52 79M49 33L20 79" stroke="#f2ead6" stroke-width="7" stroke-linecap="round"/><path d="M16 24L13 36L24 42M43 23L42 36L54 39" fill="none" stroke="#e9cc80" stroke-width="6"/>'}
        <text x="153" y="44" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="31" fill="#fff3d2">${a}</text>
        <text x="153" y="80" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="31" fill="#fff3d2">${b}</text>
        <path d="M76 88H239" stroke="#ceb070" stroke-width="1.5"/>
        <text x="128" y="111" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#f0dea0">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['22-21', '22-22', '22-31', '22-32'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${i < 2 ? '#315f55' : '#536434'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff3d2">${t}</text></g>`).join('')}
      <rect x="2" y="66" width="252" height="32" rx="4" fill="#315f55"/>
      <text x="128" y="89" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d2">영업중 08–18시</text>
      <text x="128" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#345e70">직원 출입구</text>
      <rect x="2" y="132" width="124" height="58" rx="4" fill="#334f68"/>
      <text x="64" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d2">수리 접수</text>
      <text x="64" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e9cc80">예초기 · 경운기</text>
      <rect x="130" y="132" width="124" height="58" rx="4" fill="#536434"/>
      <text x="192" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d2">사료 · 곡물</text>
      <text x="192" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e9cc80">농가 배달</text>
      <text x="64" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#345e70">종이</text>
      <text x="192" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">재활용</text>
      <text x="64" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#334f68">부품 · 정비</text>
      <text x="192" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#536434">곡물 · 배달</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 330 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 330 }),
  ]);
}
