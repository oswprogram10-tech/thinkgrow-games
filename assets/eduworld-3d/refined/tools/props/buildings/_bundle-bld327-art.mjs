import { drawing, woodTexture } from '../../style.mjs';

// Every model uses these same three images, including both names and all variant labels.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['글램핑장 공용동', '#285d43', '쉼터 · 개수대 · 캠핑 안내'],
        ['글램핑장 공용동', '#723e32', '숲속 라운지 · 함께 쉬는 곳'],
        ['해수욕장 편의동', '#28546e', '샤워 · 탈의 · 물놀이 안내'],
        ['해수욕장 편의동', '#236b68', '바다 쉼터 · 안전한 물놀이'],
      ].map(([title, color, subtitle], i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="5" fill="${color}"/>
        <rect x="4" y="4" width="504" height="56" rx="4" fill="none" stroke="#dec38a" stroke-width="2"/>
        <text x="256" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="32" fill="#fff1cd">${title}</text>
        <text x="256" y="54" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#eddfb8">${subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5eacc"/>
      ${['19-6A', '19-6B', '19-7A', '19-7B'].map((t, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
        <rect x="3" y="2" width="122" height="28" rx="4" fill="${i < 2 ? '#285d43' : '#28546e'}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff1cd">${t}</text>
      </g>`).join('')}
      <rect x="3" y="66" width="250" height="28" rx="3" fill="#285d43"/>
      <text x="128" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff1cd">이용 안내 09–20시</text>
      <text x="128" y="120" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#28546e">관리실 출입구</text>
      <rect x="3" y="131" width="122" height="74" rx="4" fill="#285d43"/>
      <text x="64" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff1cd">캠핑 안내</text>
      <text x="64" y="177" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff1cd">개수대 · 분리수거</text>
      <text x="64" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff1cd">밤 10시 조용히</text>
      <rect x="131" y="131" width="122" height="74" rx="4" fill="#28546e"/>
      <text x="192" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff1cd">바다 쉼터</text>
      <text x="192" y="177" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff1cd">샤워실 · 탈의실</text>
      <text x="192" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff1cd">안전한 물놀이</text>
      ${['일반', '재활용'].map((t, i) => `<rect x="${i * 128 + 3}" y="210" width="122" height="23" rx="3" fill="${i ? '#28546e' : '#285d43'}"/><text x="${i * 128 + 64}" y="228" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff1cd">${t}</text>`).join('')}
      <text x="64" y="251" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#285d43">공용 개수대</text>
      <text x="192" y="251" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#28546e">샤워 · 탈의</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 327 }),
  ]);
}
