import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

// Five shared images: the two shop signs, a small-label atlas, slate, a low brick skirt, and oak.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#285e52"/>
      <rect y="128" width="512" height="128" fill="#693b54"/>
      ${[0, 128].map(y => `<rect x="6" y="${y + 6}" width="500" height="116" rx="6" fill="none" stroke="#e3c68e" stroke-width="3"/>
        <g transform="translate(48,${y + 62})" fill="#fff0ce">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-13" rx="8" ry="14" transform="rotate(${a})"/>`).join('')}<circle r="7" fill="#d5ab58"/></g>`).join('')}
      <text x="285" y="67" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="57" fill="#fff0ce">피부관리실</text>
      <text x="285" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#e4d6b4">보습 · 진정 · 예약 상담</text>
      <text x="285" y="195" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="57" fill="#fff0ce">메이크업숍</text>
      <text x="285" y="231" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#ead6c4">데일리 · 웨딩 · 컬러 상담</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff0d0"/>
      ${['04-1', '04-2', '05-1', '05-2'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 48 + 3}" width="122" height="42" rx="4" fill="${i < 2 ? '#285e52' : '#693b54'}"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 48 + 34}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#fff0d0">${t}</text>`).join('')}
      <rect x="2" y="98" width="252" height="46" rx="4" fill="#285e52"/>
      <text x="128" y="132" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="#fff0d0">영업중 10–19시</text>
      <text x="128" y="175" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#493e36">직원 출입구</text>
      <rect x="3" y="195" width="122" height="58" rx="4" fill="#285e52"/>
      <text x="64" y="221" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0d0">피부 상담</text>
      <text x="64" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0d0">예약 환영</text>
      <rect x="131" y="195" width="122" height="58" rx="4" fill="#693b54"/>
      <text x="192" y="221" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0d0">컬러 상담</text>
      <text x="192" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0d0">메이크업</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 6, seed: 261 }),
    brickTexture(P.clay, { size: 128, rows: 5, seed: 261 }),
    woodTexture('oak', { size: 128, marks: false, seed: 261 }),
  ]);
}
