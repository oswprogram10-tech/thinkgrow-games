import { drawing, woodTexture } from '../../style.mjs';

export const NAMES = ['ㄱ자 연결동', 'V자 연결동', 'Y자 연결동', '다중 날개형'];
const colours = ['#285e4c', '#804d3c', '#365d80', '#5b6534'];
let shared;

export function apartmentTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${NAMES.map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" fill="${colours[i]}"/>
        <rect x="5" y="4" width="502" height="56" rx="3" fill="none" stroke="#dbc284" stroke-width="2"/>
        <text x="256" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff3d1">꺾인 동·날개형 아파트</text>
        <text x="256" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#f5dfab">${name} · ${101 + i}동</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#eadcbb"/>
      ${NAMES.map((_, i) => `<g transform="translate(${i * 64} 0)">
        <rect x="2" y="2" width="60" height="60" rx="3" fill="${colours[i]}"/>
        <text x="32" y="31" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff2d1">${101 + i}</text>
        <text x="32" y="53" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#ead5a3">동</text>
        <rect x="2" y="68" width="60" height="27" rx="2" fill="${colours[i]}"/>
        <text x="32" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d1">${17 + i}-1</text>
      </g>`).join('')}
      <text x="64" y="121" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#285d4b">재활용</text>
      <text x="192" y="121" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#37586d">일반쓰레기</text>
      <rect y="132" width="112" height="84" fill="#c3cfc5"/>
      <circle cx="38" cy="174" r="31" fill="#526c64"/><circle cx="38" cy="174" r="24" fill="#7b9488"/>
      <path d="M38 148v52M12 174h52M20 156l36 36M20 192l36-36" stroke="#d4d9bd" stroke-width="3"/>
      ${Array.from({ length: 7 }, (_, i) => `<path d="M78 ${148 + i * 8}h27" stroke="#647e70" stroke-width="3"/>`).join('')}
      <rect x="124" y="132" width="128" height="84" fill="#315e50"/>
      <text x="188" y="153" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff1ce">우리 동네 소식</text>
      <rect x="134" y="164" width="46" height="42" fill="#f5e8c8"/><rect x="189" y="164" width="51" height="42" fill="#d6dfc4"/>
      <path d="M140 173h32m-32 8h28m-28 8h32m23-16h35m-35 8h31m-31 8h34" stroke="#7a8b70" stroke-width="2"/>
      <rect y="228" width="256" height="28" fill="#345c51"/>
      <text x="128" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff1d0">우편함 · 공동현관</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
  ]);
}
