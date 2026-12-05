import { drawing, woodTexture } from '../../style.mjs';

// The two variants share a small atlas so every sign and notice stays crisp at street distance.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['산림치유센터', '숲에서 쉬어가요', '#315f55', '#f3e4bc', '♧'],
        ['캠핑장 관리동', '안내 · 예약 · 안전', '#8b553d', '#fff0c9', '⌂'],
        ['산림치유센터', '숲길 · 명상 · 휴식', '#416a62', '#fff0c9', '♧'],
        ['캠핑장 관리동', '즐거운 야영을 시작해요', '#a45e3f', '#fff3d4', '⌂'],
      ].map(([title, sub, bg, ink, icon], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" rx="5" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#e4bd72" stroke-width="3"/>
        <circle cx="28" cy="39" r="17" fill="none" stroke="${ink}" stroke-width="3"/>
        <text x="28" y="51" text-anchor="middle" font-family="sans-serif" font-size="28" fill="${ink}">${icon}</text>
        <text x="145" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="27" fill="${ink}">${title}</text>
        <path d="M68 70H231" stroke="#e4bd72" stroke-width="2"/>
        <text x="148" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${ink}">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5edd9"/>
      ${['12-19', '12-20', '19-05', '19-06'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 39})"><rect x="3" y="3" width="122" height="34" rx="4" fill="${i > 1 ? '#8b553d' : '#315f55'}"/><text x="64" y="27" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="bold" fill="#fff3d4">${t}</text></g>`).join('')}
      <rect x="3" y="82" width="250" height="34" rx="4" fill="#315f55"/><text x="128" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d4">영업중 · 안내소</text>
      <rect x="3" y="126" width="122" height="50" rx="4" fill="#e7bd77"/><text x="64" y="157" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#51463c">예약 확인</text>
      <rect x="131" y="126" width="122" height="50" rx="4" fill="#8b553d"/><text x="192" y="157" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff3d4">안전 수칙</text>
      <text x="64" y="208" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">숲길 안내</text><text x="192" y="208" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#8b553d">야영장 지도</text>
      <path d="M20 229H236M20 238H236" stroke="#c5a873" stroke-width="3"/>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 326 }),
  ]);
}
