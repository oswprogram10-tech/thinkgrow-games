import { drawing, woodTexture } from '../../style.mjs';

// Three small images, identical across the whole bundle; windows and walls are flat colours.
let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[
        ['작은 개인실', '#245b51'],
        ['큰 공용층', '#34576a'],
        ['복층 라운지', '#285768'],
      ].map(([subtitle, bg], i) => `<g transform="translate(0 ${i * 80})">
        <rect width="256" height="80" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="72" rx="4" fill="none" stroke="#d5bd85" stroke-width="2"/>
        <path d="M14 25 L29 13 L44 25 M18 25 V43 H40 V25 M25 43 V31 H33 V43" fill="none" stroke="#fff0cc" stroke-width="3"/>
        <text x="149" y="37" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="29" font-weight="bold" fill="#fff3d4">코리빙 주거</text>
        <text x="128" y="65" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="19" fill="#e8dcb9">${subtitle}</text>
      </g>`).join('')}
      <rect y="240" width="256" height="16" fill="#34576a"/>
      <path d="M2 241 H254 M2 255 H254" stroke="#d5bd85" stroke-width="1"/>
      <text x="128" y="252" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="12" font-weight="bold" fill="#fff3d4">코리빙 주거 · 큰 공용층</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2e4c5"/>
      ${['32-1', '32-2', '32-3'].map((number, i) => `<g transform="translate(${i * 84} 0)">
        <rect x="2" y="2" width="80" height="30" rx="3" fill="#285750"/>
        <text x="42" y="25" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="23" fill="#fff3d0">${number}</text>
      </g>`).join('')}
      <rect y="36" width="256" height="28" fill="#2a5b54"/>
      <text x="128" y="56" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="18" fill="#fff1cd">입주민 전용 · WELCOME</text>
      <rect y="68" width="128" height="28" fill="#3b6569"/>
      <rect x="128" y="68" width="128" height="28" fill="#52713b"/>
      <text x="64" y="88" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="17" fill="#fff1ce">일반 쓰레기</text>
      <text x="192" y="88" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="17" fill="#fff1ce">분리 수거</text>
      <text x="128" y="120" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="19" fill="#345b50">함께 사는 우리 집</text>
      ${[
        ['우리 집 소식', '공용 주방', '오늘의 모임'],
        ['공용 공간', '라운지 · 주방', '편하게 쉬어요'],
        ['복층 라운지', '독서 · 휴식', '같이 만나요'],
      ].map(([title, a, b], i) => `<g transform="translate(${i * 84} 134)">
        <rect x="3" y="3" width="78" height="112" rx="3" fill="#fff3d8" stroke="#b69b6b" stroke-width="3"/>
        <rect x="7" y="7" width="70" height="25" fill="#315d59"/>
        <text x="42" y="25" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="12" fill="#fff1d2">${title}</text>
        <text x="42" y="52" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="11" fill="#315d59">${a}</text>
        <text x="42" y="73" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="10" fill="#715c43">${b}</text>
        <path d="M14 89 H70 M14 96 H59 M14 103 H65" stroke="#baab89" stroke-width="2"/>
      </g>`).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 468, marks: false }),
  ]);
  return cached;
}
