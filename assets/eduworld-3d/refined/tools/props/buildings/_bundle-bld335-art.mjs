import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    // A single nameboard atlas is shared by all four markets.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['전통시장 시장동', '우리 동네 장터 · 신선한 먹거리', '#285d4e'],
        ['상설 공설시장동', '매일 만나는 우리 시장', '#294d67'],
        ['농산물 도매시장동', '산지에서 온 제철 농산물', '#386047'],
        ['농산물 도매시장동', '산지 직송 · 공동 출하', '#304e68'],
      ].map(([title, subtitle, color], i) => `<g transform="translate(${i % 2 * 256} ${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${color}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#e0c080" stroke-width="2"/>
        <path d="M115 20l3 14h21l3-14z M121 20l4-7h7l5 7" fill="none" stroke="#f2dfb1" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M123 22v9m7-9v9m6-9v9" stroke="#f2dfb1" stroke-width="2"/>
        <text x="128" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i < 2 ? 29 : 27}" fill="#fff0ce">${title}</text>
        <text x="128" y="110" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#ead4a3">${subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['19-1', '19-2', '19-3A', '19-3B'].map((n, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 28})">
        <rect x="2" y="2" width="124" height="24" rx="3" fill="${i % 2 ? '#294d67' : '#285d4e'}"/>
        <text x="64" y="22" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#fff0ce">${n}</text>
      </g>`).join('')}
      <rect x="2" y="58" width="252" height="26" rx="3" fill="#285d4e"/>
      <text x="128" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0ce">영업중  06–19시</text>
      <text x="128" y="106" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#294d67">시장 관리 · 직원 출입구</text>
      <rect x="2" y="114" width="252" height="35" fill="#285d4e"/>
      <text x="128" y="139" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0ce">제철 채소 · 과일</text>
      <rect x="2" y="152" width="252" height="35" fill="#294d67"/>
      <text x="128" y="177" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0ce">산지 직송 · 공동 출하</text>
      <text x="64" y="209" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#285d4e">종이</text>
      <text x="192" y="209" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#294d67">재활용</text>
      <text x="52" y="235" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#285d4e">오늘 입고</text>
      <text x="180" y="235" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#9a513b">2,000 / 1kg</text>
      <path d="M12 248h232" stroke="#d5b985" stroke-width="2"/>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 335 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 335 }),
  ]);
}
