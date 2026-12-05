import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// The same four embedded images are reused by both shop types and both variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['어구 판매점', '그물 · 밧줄 · 부표', '#315f55'],
        ['어업용품점', '낚시 · 구명 · 어업장비', '#35676b'],
        ['어구 판매점', '그물 수선 · 어구 상담', '#294c63'],
        ['어업용품점', '안전한 바다, 든든한 준비', '#3c536e'],
      ].map(([name, sub, bg], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#d9b77c" stroke-width="2.5"/>
        <path d="M17 45Q37 20 58 45Q37 70 17 45L10 33V57Z" fill="#f2ead6"/>
        <circle cx="47" cy="42" r="2.5" fill="${bg}"/>
        <path d="M13 78Q25 69 37 78T61 78M13 90Q25 81 37 90T61 90" stroke="#d9b77c" stroke-width="3" fill="none"/>
        <text x="156" y="59" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="33" font-weight="bold" fill="#fff4d9">${name}</text>
        <path d="M76 72H241" stroke="#d9b77c" stroke-width="1.5"/>
        <text x="156" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#f2ddb0">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['22-41', '22-42', '22-51', '22-52'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${i % 2 ? '#294c63' : '#315f55'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff4d9">${t}</text></g>`).join('')}
      <rect x="2" y="66" width="252" height="32" rx="4" fill="#315f55"/>
      <text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4d9">영업중 06–19시</text>
      <text x="128" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#315f55">직원 출입구</text>
      <rect x="2" y="132" width="124" height="56" rx="3" fill="#315f55"/>
      <text x="64" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4d9">그물 수선</text>
      <text x="64" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#f2ddb0">밧줄 · 부표</text>
      <rect x="130" y="132" width="124" height="56" rx="3" fill="#294c63"/>
      <text x="192" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4d9">안전 장비</text>
      <text x="192" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#f2ddb0">구명 · 낚시용품</text>
      <text x="64" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">종이</text>
      <text x="192" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#294c63">재활용</text>
      <text x="64" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">어구 상담</text>
      <text x="192" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#294c63">안전 제일</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 331 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 331 }),
  ]);
}
