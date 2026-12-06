import { drawing, woodTexture } from '../../style.mjs';

const accents = ['#245b61', '#304d6c', '#426046'];
const variants = ['단일 운반체', '확장 생활부', '현관 연결형'];
let shared;

// Every home embeds these same three small images; the glass and large surfaces are untextured.
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${variants.map((name, i) => `<g transform="translate(0 ${i * 80})">
        <rect width="256" height="80" rx="4" fill="${accents[i]}"/>
        <rect x="3" y="3" width="250" height="74" rx="3" fill="none" stroke="#d5b77b" stroke-width="2"/>
        <text x="128" y="37" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="25" fill="#fff1d2">이동식 제조 주택</text>
        <text x="128" y="63" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e6d3ac">${name}</text>
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${accents.map((color, i) => `<g transform="translate(0 ${i * 32})">
        <rect x="2" y="2" width="124" height="28" rx="3" fill="${color}"/>
        <text x="64" y="25" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff1d2">40-${i + 1}</text>
        <rect x="130" y="2" width="124" height="28" rx="3" fill="${color}"/>
        <text x="192" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff1d2">${variants[i]}</text>
      </g>`).join('')}
      <text x="64" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#304d6c">우편</text>
      <text x="192" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#304d6c">재활용</text>
      <text x="64" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#426046">일반</text>
      <text x="192" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#426046">분리배출</text>
      <rect x="3" y="166" width="250" height="38" rx="4" fill="#c6aa75"/>
      <text x="128" y="193" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#304d6c">어서 오세요</text>
      <text x="128" y="230" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#304d6c">MODULAR HOME · 40</text>
      <path d="M8 244H248" stroke="#b89964" stroke-width="2"/>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 460, marks: false }),
  ]);
}
