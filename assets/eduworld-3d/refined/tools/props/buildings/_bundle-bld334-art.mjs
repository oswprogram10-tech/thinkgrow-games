import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// Both variants use precisely the same four small images.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['#285e50', '#284c66'].map((color, i) => `<g transform="translate(0 ${i * 128})">
        <rect width="512" height="128" fill="${color}"/>
        <rect x="5" y="5" width="502" height="118" rx="6" fill="none" stroke="#e1c086" stroke-width="3"/>
        <path d="M33 100L87 23M34 25L85 100" stroke="#fff0ce" stroke-width="5"/>
        <circle cx="48" cy="79" r="10" fill="none" stroke="#e1c086" stroke-width="5"/>
        <circle cx="72" cy="80" r="10" fill="none" stroke="#e1c086" stroke-width="5"/>
        <path d="M88 23Q110 35 102 59L99 73Q96 82 89 76" fill="none" stroke="#e1c086" stroke-width="2"/>
        <text x="310" y="68" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="61" fill="#fff3d5">낚시용품점</text>
        <text x="310" y="107" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#e8d8ad">${i ? '바다 · 민물  /  릴 수리' : '낚싯대 · 릴 · 미끼'}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['22-10A', '22-10B'].map((text, i) => `<rect x="${i * 128 + 2}" y="2" width="124" height="28" rx="3" fill="${i ? '#284c66' : '#285e50'}"/><text x="${i * 128 + 64}" y="24" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff3d5">${text}</text>`).join('')}
      <rect x="2" y="34" width="252" height="28" rx="3" fill="#285e50"/>
      <text x="128" y="56" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d5">영업중 06–19시</text>
      <text x="128" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#284c66">직원 출입구</text>
      <rect x="2" y="98" width="124" height="44" rx="3" fill="#285e50"/>
      <text x="64" y="117" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff3d5">생미끼 · 채비</text>
      <text x="64" y="136" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e8d8ad">오늘도 좋은 손맛</text>
      <rect x="130" y="98" width="124" height="44" rx="3" fill="#284c66"/>
      <text x="192" y="117" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff3d5">릴 점검 · 수리</text>
      <text x="192" y="136" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e8d8ad">낚시 준비 도와요</text>
      <text x="64" y="168" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#285e50">종이</text>
      <text x="192" y="168" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#284c66">재활용</text>
      <rect x="2" y="178" width="252" height="44" rx="3" fill="#284c66"/>
      <text x="128" y="198" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d5">바다 · 민물 낚시</text>
      <text x="128" y="217" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e8d8ad">미끼 · 채비 · 릴 수리</text>
      <text x="128" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#285e50">안전한 낚시, 깨끗한 물가</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 334 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 334 }),
  ]);
}
