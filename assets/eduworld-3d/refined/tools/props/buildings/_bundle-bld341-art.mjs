import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
function sign(kind, B, x, y) {
  const color = kind === 0 ? (B ? '#314d69' : '#245d4b') : (B ? '#713d54' : '#805037');
  const icon = kind === 0
    ? '<path d="M25 24 L41 12 L57 24 L48 46 H34 Z M30 23 L37 44 M41 17 V44 M52 23 L45 44" fill="none" stroke="#315a4b" stroke-width="3"/><path d="M34 46 Q41 55 48 46" fill="#315a4b"/>'
    : '<ellipse cx="39" cy="28" rx="17" ry="21" fill="#a05442" transform="rotate(-30 39 28)"/><path d="M48 43 L59 58" stroke="#71533c" stroke-width="8"/><circle cx="64" cy="20" r="7" fill="#fff7d6" stroke="#ac9568" stroke-width="2"/>';
  return `<g transform="translate(${x} ${y})">
    <rect width="256" height="128" fill="${color}"/>
    <rect x="4" y="4" width="248" height="120" rx="4" fill="none" stroke="#dec384" stroke-width="2"/>
    <circle cx="41" cy="35" r="30" fill="#f7e7be"/>${icon}
    <g ${font} fill="#fff0cf" font-weight="bold">
      <text x="163" y="35" font-size="${kind === 0 ? 32 : 41}">${kind === 0 ? '배드민턴' : '탁구장'}</text>
      <text x="163" y="61" font-size="21">${kind === 0 ? '전용관' : B ? '함께 치는 즐거움' : '우리 동네 탁구'}</text>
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
        <text x="64" y="24" font-size="23">12-04 A</text><text x="192" y="24" font-size="23">12-04 B</text>
        <text x="64" y="56" font-size="23">12-05 A</text><text x="192" y="56" font-size="23">12-05 B</text>
        <text x="64" y="88" font-size="20">배드민턴 교실</text><text x="192" y="88" font-size="23">탁구 교실</text>
        <text x="64" y="112" font-size="16">입문 · 기초 · 동호회</text><text x="192" y="112" font-size="16">기초 · 복식 · 동호회</text>
        <text x="64" y="137" font-size="17">라켓 대여 가능</text><text x="192" y="137" font-size="17">라켓 대여 가능</text>
        <text x="64" y="211" font-size="18">재활용</text><text x="192" y="211" font-size="18">일반 쓰레기</text>
      </g>
      <g ${font} fill="#285044">
        <text x="128" y="180" font-size="19">매일 06:00 ~ 22:00</text>
        <text x="64" y="245" font-size="20">운영중</text><text x="192" y="245" font-size="18">후문 · 비상구</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 341, size: 128, marks: false }),
  ]);
  return cached;
}
