import { drawing, woodTexture } from '../../style.mjs';

// The same four embedded images are reused by every building in this bundle.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['터널 환기건물', '터널 환기건물', '교량 관리사무소', '교량 관리사무소'].map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="3" fill="${['#235b4c', '#284664', '#24584e', '#784b37'][i]}"/>
        <rect x="3" y="3" width="506" height="58" rx="2" fill="none" stroke="#dfbe7e" stroke-width="2"/>
        ${i < 2 ? `<circle cx="35" cy="32" r="20" fill="none" stroke="#f7edd2" stroke-width="3"/>
          <path d="M35 32C15 27 24 7 35 15ZM35 32C48 17 61 33 49 40ZM35 32C42 50 20 52 20 39Z" fill="#f7edd2"/>` :
          `<path d="M14 43H60M18 40V19H56V40M21 26H53M23 19V12M51 19V12M29 27V40M45 27V40" fill="none" stroke="#f7edd2" stroke-width="3"/>`}
        <text x="286" y="44" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i < 2 ? 39 : 36}" font-weight="bold" fill="#fff4db">${name}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5ecd6"/>
      ${['7-6A', '7-6B', '7-7A', '7-7B'].map((n, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
        <rect x="2" y="2" width="124" height="28" rx="3" fill="${i % 2 ? '#284664' : '#235b4c'}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="bold" fill="#fff3d4">${n}</text>
      </g>`).join('')}
      <rect x="2" y="66" width="252" height="28" rx="2" fill="#235b4c"/>
      <text x="128" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff3d4">관계자 출입구</text>
      <text x="64" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#284664">종이</text>
      <text x="192" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#235b4c">재활용</text>
      <rect x="2" y="130" width="252" height="28" rx="2" fill="#784b37"/>
      <text x="128" y="152" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d4">안전 점검중</text>
      <rect x="2" y="162" width="124" height="28" rx="2" fill="#235b4c"/>
      <rect x="130" y="162" width="124" height="28" rx="2" fill="#284664"/>
      <text x="64" y="183" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d4">출입구</text>
      <text x="192" y="183" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d4">관리실</text>
      <text x="128" y="213" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#284664">시설물 안전관리</text>
      <rect x="2" y="226" width="252" height="28" rx="2" fill="#284664"/>
      <text x="128" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d4">비상시 119</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f4ead0"/>
      <rect x="3" y="3" width="250" height="122" rx="3" fill="#dce8dd" stroke="#446d69" stroke-width="3"/>
      <text x="128" y="27" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" font-weight="bold" fill="#284664">교량 안전 안내</text>
      <path d="M14 94H242M22 91V61H234V91M39 61V43M217 61V43M39 47Q128 82 217 47M68 56V91M99 63V91M129 66V91M159 63V91M188 56V91" fill="none" stroke="#3b7670" stroke-width="3"/>
      <text x="128" y="116" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#784b37">정기 점검 · 안전한 우리 동네</text>
      <rect x="3" y="131" width="250" height="122" rx="3" fill="#284664"/>
      <text x="128" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" font-weight="bold" fill="#fff4db">환기 설비 점검</text>
      <circle cx="42" cy="184" r="16" fill="none" stroke="#d8bd7d" stroke-width="3"/>
      <path d="M42 184L34 170M42 184L58 182M42 184L34 197" stroke="#d8bd7d" stroke-width="6"/>
      <text x="153" y="180" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff4db">송풍기 정상 가동</text>
      <text x="153" y="201" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e5c585">매일 점검 · 출입 주의</text>
      <path d="M18 216H238" stroke="#698e8b" stroke-width="2"/>
      <circle cx="34" cy="234" r="5" fill="#b8d092"/>
      <text x="140" y="240" text-anchor="middle" font-family="sans-serif" font-size="17" fill="#fff4db">FAN 01 / 02 · ON</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 322, marks: false }),
  ]);
}
