import { drawing, woodTexture } from '../../style.mjs';

// The same three embedded images are shared by both clubhouse types and both variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['수상레저 클럽하우스', '#215c4e', '물길에서 만나요'],
        ['수상레저 클럽하우스', '#254965', '패들 · 카약 · 안전교육'],
        ['서핑클럽하우스', '#246a6b', '우리 동네 파도학교'],
        ['서핑클럽하우스', '#813f36', '파도를 함께 타요'],
      ].map(([name, color, sub], i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="4" fill="${color}"/>
        <rect x="4" y="4" width="504" height="56" rx="3" fill="none" stroke="#dfc187" stroke-width="2"/>
        <path d="M17 38Q29 18 43 37Q32 28 28 42Q38 48 53 38M15 49Q25 43 35 49T55 49" fill="none" stroke="#fff2cf" stroke-width="4" stroke-linecap="round"/>
        <text x="281" y="31" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="32" fill="#fff5d7">${name}</text>
        <text x="282" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e5c98c">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['19-8A', '19-8B', '19-9A', '19-9B'].map((s, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
        <rect x="2" y="2" width="124" height="28" rx="3" fill="${i < 2 ? '#275849' : '#295b68'}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff1cf">${s}</text>
      </g>`).join('')}
      ${[['안전교육', '구명조끼 착용', '#275849'], ['서핑교실', '장비 대여 · 강습', '#295b68']].map(([a, b, c], i) => `<g transform="translate(${i * 128} 64)">
        <rect x="2" y="2" width="124" height="60" rx="3" fill="${c}"/>
        <text x="64" y="27" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d3">${a}</text>
        <text x="64" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e8ca8d">${b}</text>
      </g>`).join('')}
      <rect x="3" y="130" width="250" height="28" rx="3" fill="#275849"/>
      <text x="128" y="152" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d3">영업중 · 어서오세요</text>
      <text x="128" y="183" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#295b68">장비실 · 관계자 출입구</text>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#275849">종이</text>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#295b68">재활용</text>
      <rect x="2" y="227" width="252" height="27" rx="3" fill="#b57543"/>
      <text x="128" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff3d3">오늘도 안전하게 · 09:00—18:00</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 328, marks: false }),
  ]);
}
