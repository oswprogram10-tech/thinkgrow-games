import { drawing, woodTexture } from '../../style.mjs';

const names = ['ㄷ자 블록', 'ㅁ자 중정', '열린 모퉁이', '가로변 폐쇄블록', '내부 회랑'];
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#174f49"/>
      ${names.map((name, i) => `<g transform="translate(0 ${i * 48})">
        <rect x="5" y="3" width="502" height="42" rx="3" fill="none" stroke="#e4bd70" stroke-width="2"/>
        <text x="256" y="22" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="#fff4d5">중정·도시 블록형 아파트</text>
        <text x="256" y="39" font-family="WenQuanYi Zen Hei" font-size="15" text-anchor="middle" fill="#dfd8a4">${name} · ${101 + i}동</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f6e6bd"/>
      ${names.map((_, i) => `<g transform="translate(${i * 48} 0)"><rect x="2" y="2" width="44" height="35" rx="3" fill="#174f49"/><text x="24" y="27" fill="#fff2cc" font-family="WenQuanYi Zen Hei" font-size="23" text-anchor="middle">${18 + i}</text></g>`).join('')}
      <rect y="48" width="256" height="36" fill="#174f49"/>
      <text x="128" y="73" fill="#fff1ce" font-family="WenQuanYi Zen Hei" font-size="23" text-anchor="middle">주민 공동현관</text>
      <rect y="88" width="128" height="32" fill="#174f49"/><rect x="128" y="88" width="128" height="32" fill="#85492d"/>
      <text x="64" y="111" fill="#fff1ce" font-family="WenQuanYi Zen Hei" font-size="21" text-anchor="middle">동네 서점</text>
      <text x="192" y="111" fill="#fff1ce" font-family="WenQuanYi Zen Hei" font-size="21" text-anchor="middle">중정 꽃집</text>
      <text x="64" y="147" fill="#174f49" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle">우편함</text>
      <text x="192" y="147" fill="#174f49" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle">분리수거</text>
      <rect y="160" width="256" height="96" fill="#b6c7bb"/>
      <circle cx="51" cy="207" r="33" fill="#405859"/><circle cx="51" cy="207" r="25" fill="#748c87"/>
      <path d="M51 181v52M25 207h52M33 189l36 36M33 225l36-36" stroke="#d3d9c5" stroke-width="3"/>
      ${Array.from({ length: 8 }, (_, i) => `<path d="M110 ${179 + i * 8}h125" stroke="#607b73" stroke-width="3"/>`).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
    // Flat original green glass and the original 3.5 cm cream crossbars.
    // A shared, noise-free image saves eight points on every repeated window.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="132" height="154">
      <rect width="132" height="154" fill="#9fcfc5"/>
      <path d="M66 0v154M0 86.5h132" stroke="#fcf5e3" stroke-width="7"/>
    </svg>`, 132, 154),
  ]);
}
