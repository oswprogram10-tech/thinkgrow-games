import { drawing, woodTexture } from '../../style.mjs';

// The same three images serve both building types and both catalog variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#28574e"/>
      <rect x="5" y="5" width="502" height="118" rx="5" fill="none" stroke="#d9be86" stroke-width="3"/>
      <rect x="25" y="21" width="38" height="82" rx="12" fill="#183c36" stroke="#f3e6c5" stroke-width="3"/>
      <circle cx="44" cy="39" r="9" fill="#e3826a"/><circle cx="44" cy="62" r="9" fill="#e4c573"/><circle cx="44" cy="85" r="9" fill="#a6cfaa"/>
      <text x="289" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="48" fill="#fff1d1">교통안전체험관</text>
      <text x="288" y="102" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#d9d6b1">보고 · 멈추고 · 건너요</text>
      <rect y="128" width="512" height="128" fill="#294f63"/>
      <rect x="5" y="133" width="502" height="118" rx="5" fill="none" stroke="#d9be86" stroke-width="3"/>
      <rect x="23" y="151" width="54" height="72" rx="5" fill="none" stroke="#fff1d1" stroke-width="4"/>
      <path d="M40 161V147M34 153L40 147L46 153M61 233V219M55 227L61 233L67 227M40 211V191M60 211V191" fill="none" stroke="#fff1d1" stroke-width="4"/>
      <circle cx="40" cy="180" r="5" fill="#fff1d1"/><circle cx="60" cy="180" r="5" fill="#fff1d1"/>
      <text x="295" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="46" fill="#fff1d1">보행교 승강기</text>
      <text x="295" y="230" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#d5dfd4">출입동 · 보행교 연결</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f3e7ca"/>
      ${['16-08A', '16-08B', '16-09A', '16-09B'].map((t, i) => `<rect x="${i % 2 * 128 + 2}" y="${Math.floor(i / 2) * 32 + 2}" width="124" height="28" rx="3" fill="${i < 2 ? '#28574e' : '#294f63'}"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 32 + 23}" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="22" fill="#fff1d1">${t}</text>`).join('')}
      <rect x="3" y="67" width="122" height="89" rx="4" fill="#34585b"/>
      <text x="64" y="86" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff1d1">안전하게 건너요</text>
      <path d="M10 133H118M17 139H33M42 139H58M67 139H83M92 139H108" stroke="#fff1d1" stroke-width="8"/>
      <rect x="16" y="96" width="18" height="27" rx="4" fill="#183c36"/><circle cx="25" cy="103" r="5" fill="#e3826a"/><circle cx="25" cy="116" r="5" fill="#aed1a4"/>
      <circle cx="76" cy="101" r="5" fill="#e4c573"/><path d="M76 106L70 121M74 112L86 115M71 119L64 130M71 119L82 130" stroke="#e4c573" stroke-width="4" fill="none"/>
      <rect x="131" y="67" width="122" height="89" rx="4" fill="#294f63"/>
      <text x="192" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff1d1">보행교 안내</text>
      <path d="M146 125H235M164 125V105H216V125M174 105V97H207V105" stroke="#d5dfd4" stroke-width="5" fill="none"/>
      <text x="192" y="147" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#fff1d1">승강기로 편하게</text>
      <rect x="2" y="162" width="124" height="28" rx="3" fill="#28574e"/>
      <text x="64" y="182" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff1d1">09:00–18:00</text>
      <rect x="130" y="162" width="124" height="28" rx="3" fill="#183c36"/>
      <text x="192" y="183" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="24" fill="#b5d7a0">1 ↑</text>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#28574e">종이</text>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#294f63">재활용</text>
      <text x="64" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#28574e">직원 출입구</text>
      <text x="192" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#294f63">보행교 →</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 313 }),
  ]);
}
