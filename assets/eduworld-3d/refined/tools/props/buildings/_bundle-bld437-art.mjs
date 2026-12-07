import { drawing, woodTexture } from '../../style.mjs';

const NAMES = ['목조 전원주택', '설원 목조주택', '호숫가 목조주택', '해안 목조주택'];
const COLOURS = ['#24583f', '#243f60', '#225a55', '#25535b'];
let cached;

export function nordicTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${NAMES.map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="256" height="64" fill="${COLOURS[i]}"/>
        <rect x="4" y="7" width="248" height="50" rx="4" fill="none" stroke="#e9d8a4" stroke-width="2"/>
        <text x="128" y="41" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" font-weight="bold" fill="#fff2cf">${name}</text>
      </g>`).join('')}</svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f7ead0"/>
      ${NAMES.map((_, i) => `<g transform="translate(0 ${i * 32})">
        <rect x="1" y="1" width="126" height="30" rx="3" fill="${COLOURS[i]}"/>
        <text x="64" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff2cf">${12 + i}-3</text>
        <text x="192" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#3e5149">우편함</text>
      </g>`).join('')}
      <rect x="1" y="130" width="126" height="29" fill="#285850"/>
      <rect x="129" y="130" width="126" height="29" fill="#354958"/>
      <g font-family="WenQuanYi Zen Hei" font-size="17" text-anchor="middle" fill="#fff4da">
        <text x="64" y="152">재활용</text><text x="192" y="152">일반</text>
      </g>
      <path d="M16 184H240M16 229H240" stroke="#aa7a43" stroke-width="2"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#314e46">
        <text x="128" y="207" font-size="20">작은 정원 · 이웃 환영</text>
        <text x="128" y="247" font-size="17">문을 살며시 닫아 주세요</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('pine', { size: 256, seed: 437, marks: false }),
  ]);
}
