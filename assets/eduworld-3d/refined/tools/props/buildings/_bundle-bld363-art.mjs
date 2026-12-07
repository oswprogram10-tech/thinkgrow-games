import { drawing, woodTexture } from '../../style.mjs';

let cached;
const text = (x, y, size, content, color = '#fff0cc') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}">${content}</text>`;

// Identical images are reused by all three models. Large surfaces and glass
// deliberately have no texture; only signs, small printed notices, and wood do.
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#234f43"/>
      <rect x="256" width="256" height="128" fill="#233f63"/>
      <rect y="128" width="256" height="128" fill="#52653a"/>
      <g fill="none" stroke="#d6af68" stroke-width="2">
        <rect x="4" y="4" width="248" height="120" rx="4"/>
        <rect x="260" y="4" width="248" height="120" rx="4"/>
        <rect x="4" y="132" width="248" height="120" rx="4"/>
      </g>
      <g fill="#eed39b"><path d="M111 34 L123 12 L135 34 Z"/><circle cx="137" cy="16" r="6"/>
        <path d="M367 34 L379 12 L391 34 Z"/><circle cx="393" cy="16" r="6"/>
        <path d="M111 162 L123 140 L135 162 Z"/><circle cx="137" cy="144" r="6"/></g>
      ${text(128, 75, 32, '어린이문화센터', '#fff8df')}${text(128, 106, 15, '그림 · 책 · 신나는 놀이')}
      ${text(384, 75, 32, '어린이문화센터', '#fff8df')}${text(384, 106, 15, '음악 · 만들기 · 상상 교실')}
      ${text(128, 203, 33, '노인문화센터', '#fff8df')}${text(128, 234, 16, '배움과 쉼이 있는 우리 동네')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff1d4"/>
      <rect width="256" height="32" fill="#285343"/>
      ${text(43, 24, 22, '18-1')}${text(128, 24, 22, '18-2')}${text(213, 24, 22, '19-2')}
      ${text(128, 57, 20, '운영 09:00–18:00', '#254d49')}
      <rect y="64" width="256" height="32" fill="#34556a"/>
      ${text(128, 88, 20, '문화교실 · 안내')}
      ${text(64, 120, 18, '일반', '#254d49')}${text(192, 120, 18, '재활용', '#254d49')}
      <rect y="128" width="256" height="32" fill="#5a7044"/>
      ${text(128, 151, 20, '프로그램 안내')}
      ${text(128, 183, 20, '미술 · 동화 교실', '#285343')}
      ${text(128, 215, 20, '음악 · 창작 교실', '#233f63')}
      ${text(128, 247, 20, '건강체조 · 노래교실', '#52653a')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 363 }),
  ]);
}
