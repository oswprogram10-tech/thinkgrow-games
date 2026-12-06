import { drawing, woodTexture } from '../../style.mjs';

// All three houses use this same sign atlas, small-label atlas and oak texture.
let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['코하우징 · 공용 식당', '함께 짓는 밥상', '#28584c'],
        ['코하우징 · 중정', '이웃과 만나는 작은 정원', '#47613b'],
        ['코하우징 · 공동 작업실', '함께 만들고 나누는 공간', '#28566b'],
      ].map(([title, subtitle, ink], i) => `<g transform="translate(0 ${i * 80})">
        <rect width="512" height="80" rx="5" fill="${ink}"/>
        <rect x="4" y="4" width="504" height="72" rx="4" fill="none" stroke="#d4ba7c" stroke-width="2"/>
        <path d="M17 35 L39 17 L61 35 M23 33 V61 H55 V33 M35 61 V44 H44 V61" fill="none" stroke="#fff0c9" stroke-width="4"/>
        <text x="281" y="38" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="33" font-weight="bold" fill="#fff4d3">${title}</text>
        <text x="281" y="63" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e8deba">${subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f8ebce"/>
      ${['33-1', '33-2', '33-3'].map((number, i) => `<g transform="translate(${i * 80} 0)">
        <rect x="2" y="2" width="76" height="30" rx="3" fill="#28564d"/>
        <text x="40" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff3d0">${number}</text>
      </g>`).join('')}
      ${[
        ['오늘의 밥상', '함께 먹는 저녁', '18:00 — 20:00'],
        ['우리 동네 소식', '토요일 · 이웃 모임', '꽃과 나무를 가꿔요'],
        ['공동 작업실', '수선 · 만들기 · 나눔', '도구는 제자리에'],
      ].map(([title, line, time], i) => `<g transform="translate(${i * 80} 40)">
        <rect x="2" y="2" width="76" height="103" rx="3" fill="#fff3d5" stroke="#b28b52" stroke-width="2"/>
        <text x="40" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" font-weight="bold" fill="#31554b">${title}</text>
        <path d="M12 34 H68" stroke="#c9ae78"/>
        <text x="40" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="9" fill="#496452">${line}</text>
        <text x="40" y="83" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="#496452">${time}</text>
      </g>`).join('')}
      <rect x="0" y="152" width="128" height="28" fill="#375b54"/>
      <rect x="128" y="152" width="128" height="28" fill="#587440"/>
      <text x="64" y="173" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff2d0">일반 쓰레기</text>
      <text x="192" y="173" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff2d0">분리 수거</text>
      <text x="128" y="204" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#325b4c">이웃과 함께</text>
      <text x="128" y="237" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#325b4c">우편함</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 469 }),
  ]);
  return cached;
}
