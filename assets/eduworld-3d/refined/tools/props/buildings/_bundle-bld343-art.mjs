import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
function sign(kind, B, x, y) {
  const color = kind === 0 ? (B ? '#314d69' : '#245d4b') : (B ? '#713d54' : '#805037');
  const icon = '<circle cx="39" cy="32" r="21" fill="#fffaf0" stroke="#315a4b" stroke-width="3"/><path d="M39 23 L47 29 L44 38 H34 L31 29 Z" fill="#315a4b"/><path d="M39 23 V12 M47 29 L58 25 M44 38 L51 48 M34 38 L27 48 M31 29 L20 25" stroke="#315a4b" stroke-width="2"/>';
  return `<g transform="translate(${x} ${y})">
    <rect width="256" height="128" fill="${color}"/>
    <rect x="4" y="4" width="248" height="120" rx="4" fill="none" stroke="#dec384" stroke-width="2"/>
    <circle cx="41" cy="35" r="30" fill="#f7e7be"/>${icon}
    <g ${font} fill="#fff0cf" font-weight="bold">
      <text x="163" y="35" font-size="${kind === 0 ? 32 : 41}">${kind === 0 ? '실내' : '크리켓'}</text>
      <text x="163" y="61" font-size="21">${kind === 0 ? '풋살장' : B ? '실내 훈련관' : '훈련관'}</text>
    </g>
    <path d="M21 79 H235" stroke="#d4bb83" stroke-width="2"/>
    <text ${font} x="128" y="103" fill="#f5e4bd" font-size="17">${B ? '생활체육 · 동호회 · 강습' : '생활체육 · 환영합니다'}</text>
  </g>`;
}

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${sign(0, false, 0, 0)}${sign(0, true, 256, 0)}
      ${sign(1, false, 0, 128)}${sign(1, true, 256, 128)}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5e8c9"/>
      <rect width="128" height="32" fill="#245d4b"/><rect x="128" width="128" height="32" fill="#314d69"/>
      <rect y="32" width="128" height="32" fill="#805037"/><rect x="128" y="32" width="128" height="32" fill="#713d54"/>
      <rect y="64" width="128" height="96" fill="#245d4b"/><rect x="128" y="64" width="128" height="96" fill="#713d54"/>
      <rect y="192" width="128" height="32" fill="#31574b"/><rect x="128" y="192" width="128" height="32" fill="#795d38"/>
      <g ${font} fill="#fff0cc" font-weight="bold">
        <text x="64" y="24" font-size="23">12-08 A</text><text x="192" y="24" font-size="23">12-08 B</text>
        <text x="64" y="56" font-size="23">12-09 A</text><text x="192" y="56" font-size="23">12-09 B</text>
        <text x="64" y="88" font-size="20">풋살 교실</text><text x="192" y="88" font-size="23">크리켓 교실</text>
        <text x="64" y="112" font-size="16">입문 · 기초 · 동호회</text><text x="192" y="112" font-size="16">기초 · 개인 · 동호회</text>
        <text x="64" y="137" font-size="17">공 대여 가능</text><text x="192" y="137" font-size="17">공 대여 가능</text>
        <text x="64" y="211" font-size="18">재활용</text><text x="192" y="211" font-size="18">일반 쓰레기</text>
      </g>
      <g ${font} fill="#285044">
        <text x="128" y="180" font-size="19">매일 06:00 ~ 22:00</text>
        <text x="64" y="245" font-size="20">운영중</text><text x="192" y="245" font-size="18">후문 · 비상구</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 343, size: 128, marks: false }),
  ]);
  return cached;
}
