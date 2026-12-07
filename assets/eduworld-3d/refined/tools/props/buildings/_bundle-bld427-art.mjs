import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function textures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f4e3bf"/>
      ${[
        ['일자 3세대', '#2c6053'], ['끝집 강조 4세대', '#864a34'], ['모퉁이 연결', '#315d79'],
        ['계단식 높이', '#765044'], ['전면 후퇴', '#426b61'],
      ].map(([text, color], i) => `<g transform="translate(0 ${i * 48})">
        <rect x="1" y="1" width="254" height="46" rx="4" fill="${color}"/>
        <rect x="4" y="4" width="248" height="40" rx="2" fill="none" stroke="#e9c88d" stroke-width="1.5"/>
        <text x="128" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="23" fill="#fff0c9">연립·타운하우스</text>
        <text x="128" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#f3d9a6">${text}</text>
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f8eaca"/>
      ${Array.from({ length: 5 }, (_, i) => `<g transform="translate(0 ${i * 24})">
        <rect x="1" y="1" width="254" height="22" rx="3" fill="#315d62"/>
        <text x="128" y="19" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="21" fill="#fff1cd">27-${i + 1} · ${i + 1}동</text>
      </g>`).join('')}
      ${['101', '102', '103', '104'].map((n, i) => `<g transform="translate(${i * 64} 122)">
        <rect x="1" y="1" width="62" height="28" rx="3" fill="#486458"/>
        <text x="32" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff0cb">${n}</text>
      </g>`).join('')}
      <g transform="translate(0 154)"><rect width="128" height="32" fill="#3a654b"/>
        <text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff1d2">분리수거</text></g>
      <g transform="translate(128 154)"><rect width="128" height="32" fill="#3c596b"/>
        <text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff1d2">일반쓰레기</text></g>
      <rect x="2" y="190" width="252" height="64" fill="#f3deba" stroke="#b89560" stroke-width="2"/>
      <text x="128" y="211" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" font-weight="bold" fill="#315b57">우리 동네 약속</text>
      <text x="128" y="231" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#5a5d48">분리배출 · 이웃 배려</text>
      <text x="128" y="249" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#5a5d48">자전거는 거치대에</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 427, marks: false }),
  ]);
  return cached;
}
