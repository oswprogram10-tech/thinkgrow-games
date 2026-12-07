import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

// Identical atlases and surface images are reused by all four buildings.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${['공영주차장 관리동', '공영주차장 관리동', '환승주차장 관리동', '환승주차장 관리동'].map((name, i) => `<g transform="translate(0,${i * 64})">
        <rect width="256" height="64" fill="${i % 2 ? '#294b62' : '#285e50'}"/>
        <rect x="3" y="3" width="250" height="58" rx="3" fill="none" stroke="#ceb070" stroke-width="2"/>
        <text x="128" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" font-weight="bold" fill="#fff3d2">${name}</text>
        <text x="128" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#f0dea0">${i < 2 ? 'P  주차 안내 · 정기권' : 'P+R  주차 · 환승 안내'}</text>
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['6-41', '6-42', '6-51', '6-52'].map((n, i) => `<g transform="translate(${i % 2 * 64},${Math.floor(i / 2) * 28})"><rect x="1" y="1" width="62" height="26" rx="3" fill="${i % 2 ? '#294b62' : '#285e50'}"/><text x="32" y="21" text-anchor="middle" font-family="sans-serif" font-size="19" fill="#fff3d2">${n}</text></g>`).join('')}
      <rect x="132" y="2" width="120" height="52" fill="#285e50"/>
      <text x="192" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d2">안내실</text>
      <text x="192" y="45" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#f0dea0">09:00–18:00</text>
      <g transform="translate(0,60)"><rect x="2" y="2" width="124" height="110" rx="4" fill="#fff3d2" stroke="#285e50" stroke-width="3"/>
        <text x="64" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" font-weight="bold" fill="#285e50">주차 안내</text>
        <path d="M12 30H116M12 78H116" stroke="#ceb070" stroke-width="2"/>
        <text x="64" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#294b62">정기권 · 요금</text>
        <text x="64" y="69" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#294b62">안내실 문의</text>
        <text x="64" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#285e50">P  고객 안내</text>
      </g>
      <g transform="translate(128,60)"><rect x="2" y="2" width="124" height="110" rx="4" fill="#fff3d2" stroke="#294b62" stroke-width="3"/>
        <text x="64" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" font-weight="bold" fill="#294b62">환승 안내</text>
        <path d="M18 42H105M18 68H105M38 35V83M86 35V83" stroke="#78b2b0" stroke-width="5"/>
        <circle cx="38" cy="42" r="6" fill="#ce9678"/><circle cx="86" cy="68" r="6" fill="#ceb070"/>
        <text x="64" y="102" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#294b62">버스 · 지하철 →</text>
      </g>
      <rect y="180" width="128" height="30" fill="#285e50"/><rect x="128" y="180" width="128" height="30" fill="#294b62"/>
      <text x="64" y="201" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff3d2">일반 쓰레기</text>
      <text x="192" y="201" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff3d2">재활용</text>
      <text x="64" y="235" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#285e50">관제 · 안내</text>
      <text x="192" y="235" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#294b62">환승 상담</text>
    </svg>`, 256, 256),
    // Fine quiet joints retain the original flat slate hue at town-view distance.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
      <rect width="128" height="128" fill="#f6f6f2"/>
      <path d="M0 0H128M0 32H128M0 64H128M0 96H128M0 128H128M0 0V32M64 0V32M128 0V32M32 32V64M96 32V64M0 64V96M64 64V96M128 64V96M32 96V128M96 96V128" fill="none" stroke="#e6e8e4" stroke-width=".8"/>
    </svg>`, 128, 128),
    woodTexture('oak', { size: 128, marks: false, seed: 296 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 296 }),
  ]);
}
