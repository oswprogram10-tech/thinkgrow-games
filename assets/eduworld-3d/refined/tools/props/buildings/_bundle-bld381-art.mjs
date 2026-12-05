import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
function sign(diving, B, x, y) {
  const ink = diving ? (B ? '#345b78' : '#296c68') : B ? '#285478' : '#22635b';
  return `<g transform="translate(${x} ${y})">
    <rect width="256" height="128" fill="${ink}"/>
    <rect x="4" y="4" width="248" height="120" rx="4" fill="none" stroke="#dfcb94" stroke-width="2"/>
    <circle cx="35" cy="35" r="25" fill="#f3e9c9"/>
    ${diving
      ? '<circle cx="41" cy="22" r="5" fill="#296c68"/><path d="M35 30 L24 41 M35 30 L48 35 M35 30 L23 23 M24 41 L18 38" fill="none" stroke="#296c68" stroke-width="4" stroke-linecap="round"/>'
      : '<circle cx="43" cy="25" r="5" fill="#22635b"/><path d="M19 37 L34 30 L44 37 M25 34 L21 24 L13 27" fill="none" stroke="#22635b" stroke-width="4" stroke-linecap="round"/>'}
    <path d="M15 46 Q21 41 27 46 T39 46 T51 46" fill="none" stroke="${ink}" stroke-width="3"/>
    <g ${font} fill="#fff0cf" font-weight="bold">
      <text x="158" y="32" font-size="${diving ? 26 : 31}">${diving ? '다이빙전용관' : '수영교육관'}</text>
      <text x="158" y="57" font-size="17">${diving ? (B ? '안전한 도전 · 다이빙 교실' : '기초부터 차근차근') : (B ? '가족 수영 · 어린이 강습' : '물과 친해지는 우리 동네')}</text>
    </g>
    <path d="M18 79 H238" stroke="#d7c493" stroke-width="2"/>
    <text ${font} x="128" y="105" fill="#f5e8c9" font-size="18">안전 수칙을 지켜요</text>
  </g>`;
}

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${sign(false, false, 0, 0)}${sign(false, true, 256, 0)}
      ${sign(true, false, 0, 128)}${sign(true, true, 256, 128)}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5e8c9"/>
      <rect width="128" height="32" fill="#22635b"/><rect x="128" width="128" height="32" fill="#285478"/>
      <rect y="32" width="128" height="32" fill="#296c68"/><rect x="128" y="32" width="128" height="32" fill="#345b78"/>
      <rect y="64" width="128" height="96" fill="#22635b"/><rect x="128" y="64" width="128" height="96" fill="#345b78"/>
      <rect y="192" width="128" height="32" fill="#285c50"/><rect x="128" y="192" width="128" height="32" fill="#795d38"/>
      <g ${font} fill="#fff0cc" font-weight="bold">
        <text x="64" y="24" font-size="23">14-02 A</text><text x="192" y="24" font-size="23">14-02 B</text>
        <text x="64" y="56" font-size="23">14-03 A</text><text x="192" y="56" font-size="23">14-03 B</text>
        <text x="64" y="88" font-size="20">어린이 수영 교실</text><text x="192" y="88" font-size="20">다이빙 안전 교실</text>
        <text x="64" y="113" font-size="17">기초 · 자유형 · 평영</text><text x="192" y="113" font-size="17">기초 · 입수 · 자세</text>
        <text x="64" y="140" font-size="17">수모 착용 · 준비 운동</text><text x="192" y="140" font-size="17">강사와 함께 이용해요</text>
        <text x="64" y="213" font-size="18">재활용</text><text x="192" y="213" font-size="18">일반 쓰레기</text>
      </g>
      <g ${font} fill="#285044">
        <text x="128" y="180" font-size="19">매일 06:00 ~ 21:00</text>
        <text x="64" y="246" font-size="20">운영중</text><text x="192" y="246" font-size="18">후문 · 비상구</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 381, size: 128, marks: false }),
  ]);
  return cached;
}
