import { drawing, woodTexture } from '../../style.mjs';

// Both gallery variants embed these same images, including the two sign treatments.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['#315f55', '#344f69'].map((bg, i) => `<g transform="translate(${i * 256},0)">
        <rect width="256" height="104" rx="4" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="96" rx="3" fill="none" stroke="#ceb070" stroke-width="2"/>
        <path d="M15 76L42 24L69 76Z" fill="#f2ead6"/>
        <circle cx="57" cy="31" r="9" fill="#ceb070"/>
        <text x="158" y="47" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="32" fill="#fff3d8">조각전시관</text>
        <path d="M80 60H238" stroke="#ceb070" stroke-width="1.5"/>
        <text x="159" y="81" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#f2deb0">${i ? '상설전 · 작은 조각 정원' : '우리 동네, 예술을 만나다'}</text>
      </g>`).join('')}
      ${['#315f55', '#344f69'].map((bg, i) => `<g transform="translate(${i * 256},104)">
        <rect width="256" height="152" fill="#f2ead6"/>
        <rect x="6" y="6" width="244" height="140" fill="none" stroke="${bg}" stroke-width="3"/>
        <text x="128" y="32" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="25" fill="${bg}">${i ? '형태와 균형' : '돌과 나무의 대화'}</text>
        <rect x="36" y="108" width="184" height="10" fill="#c8b58e"/>
        <rect x="48" y="93" width="54" height="15" fill="#e6d3ac"/>
        <path d="M53 92L76 46L97 92Z" fill="#c99570"/>
        <rect x="145" y="94" width="45" height="14" fill="#e6d3ac"/>
        <circle cx="167" cy="71" r="22" fill="none" stroke="${bg}" stroke-width="10"/>
        <text x="128" y="137" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${bg}">기획전시 · 무료 관람</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['05-10A', '05-10B'].map((s, i) => `<g transform="translate(${i * 128},0)"><rect x="3" y="2" width="122" height="34" rx="4" fill="${i ? '#344f69' : '#315f55'}"/><text x="64" y="27" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff3d8">${s}</text></g>`).join('')}
      <rect x="3" y="42" width="250" height="35" rx="4" fill="#315f55"/>
      <text x="128" y="67" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff3d8">관람중 · 10–18시</text>
      <text x="128" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#344f69">직원 출입구</text>
      <rect x="3" y="116" width="250" height="56" rx="4" fill="#344f69"/>
      <text x="128" y="138" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff3d8">조각전시관</text>
      <text x="128" y="160" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e8d4ad">작품을 천천히 감상해요</text>
      <text x="64" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#315f55">종이</text>
      <text x="192" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#344f69">재활용</text>
      <text x="128" y="228" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">안내 · 무료 관람</text>
      <text x="128" y="250" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#344f69">월요일은 쉬어요</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 304 }),
  ]);
}
