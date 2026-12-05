import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// All four models use the same four images. Only the large shop-sign atlas is 512 px.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      ${[
        ['생활용품 전문대형점', '주방 · 수납 · 매일의 살림', '#285b4a', 41],
        ['생활용품 전문대형점', '좋은 살림 · 넉넉한 생활', '#294c66', 41],
        ['도심 지하상가', 'B1 패션 · 잡화 · 생활', '#326958', 55],
        ['도심 지하상가', 'B1 쇼핑 · 문화 · 만남', '#704531', 55],
      ].map(([name, sub, bg, size], i) => `<g transform="translate(0 ${i * 128})">
        <rect width="512" height="128" fill="${bg}"/>
        <rect x="6" y="6" width="500" height="116" rx="5" fill="none" stroke="#ceb070" stroke-width="3"/>
        <text x="256" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" fill="#fff2cf">${name}</text>
        <path d="M29 77H483" stroke="#ceb070" stroke-width="2"/>
        <text x="256" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#f0dea0">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['09-1', '09-2', '10-1', '10-2'].map((n, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 48})"><rect x="3" y="3" width="122" height="42" rx="4" fill="#294c66"/><text x="64" y="35" text-anchor="middle" font-family="sans-serif" font-size="30" fill="#fff2cf">${n}</text></g>`).join('')}
      <rect x="2" y="98" width="252" height="36" rx="4" fill="#285b4a"/>
      <text x="128" y="124" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#fff2cf">영업중 10–21시</text>
      <text x="128" y="163" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#294c66">직원 출입구</text>
      <rect x="3" y="178" width="122" height="75" rx="4" fill="#285b4a"/>
      <text x="64" y="207" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2cf">신상품 입고</text>
      <text x="64" y="237" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff2cf">생활 · 주방</text>
      <rect x="131" y="178" width="122" height="75" rx="4" fill="#294c66"/>
      <text x="192" y="207" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2cf">상가 안내</text>
      <text x="192" y="239" text-anchor="middle" font-family="sans-serif" font-size="27" fill="#fff2cf">↓ B1</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 259, marks: false }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 259 }),
  ]);
}
