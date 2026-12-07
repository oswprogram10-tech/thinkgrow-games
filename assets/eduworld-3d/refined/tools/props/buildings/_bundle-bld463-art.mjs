import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['넓은 순환동선', '독립 세대부', '공용 지원공간'].map((name, i) => `<g transform="translate(0 ${i * 80})">
        <rect x="2" y="2" width="252" height="76" rx="5" fill="${['#305e56', '#304d60', '#28636a'][i]}"/>
        <rect x="7" y="7" width="242" height="66" rx="3" fill="none" stroke="#d5bb7b" stroke-width="2"/>
        <text x="128" y="31" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff4d8">접근성·지원생활 주거</text>
        <text x="128" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4d8">${name}</text>
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['36-1', '36-2', '36-3'].map((n, i) => `<g transform="translate(${i * 84} 0)">
        <rect x="2" y="2" width="80" height="38" rx="4" fill="#305e56"/>
        <text x="42" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#fff4d8">${n}</text>
      </g>`).join('')}
      <rect x="2" y="46" width="60" height="60" rx="5" fill="#306981"/>
      <g fill="none" stroke="#fff8e4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="29" cy="58" r="3" fill="#fff8e4"/>
        <path d="M29 70v13h14l7 14M29 76h13M24 78a13 13 0 1 0 14 17"/>
      </g>
      <text x="160" y="64" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#305e56">열린 마당</text>
      <text x="160" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#305e56">함께 쉬는 곳</text>
      <text x="160" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#305e56">문턱 없는 우리 집</text>
      <rect x="2" y="114" width="124" height="30" rx="3" fill="#305e56"/>
      <rect x="130" y="114" width="124" height="30" rx="3" fill="#425763"/>
      <text x="64" y="135" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff4d8">분리수거</text>
      <text x="192" y="135" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff4d8">일반쓰레기</text>
      <rect x="2" y="150" width="78" height="34" rx="3" fill="#b58e50"/>
      <text x="41" y="175" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff4d8">우편</text>
      <rect x="86" y="150" width="168" height="34" rx="3" fill="#305e56"/>
      <text x="170" y="174" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4d8">생활 지원 안내</text>
      <rect x="2" y="190" width="124" height="62" rx="4" fill="#f9f2de" stroke="#b58e50" stroke-width="2"/>
      <text x="64" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#305e56">상담·돌봄</text>
      <text x="64" y="238" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#305e56">09:00 — 18:00</text>
      <rect x="130" y="190" width="124" height="62" rx="4" fill="#f9f2de" stroke="#b58e50" stroke-width="2"/>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#305e56">공용 거실</text>
      <text x="192" y="239" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#305e56">편히 쉬어가세요</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 463, marks: false }),
  ]);
}
