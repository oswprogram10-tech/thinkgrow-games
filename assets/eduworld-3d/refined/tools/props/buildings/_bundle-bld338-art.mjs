import { drawing, woodTexture } from '../../style.mjs';

// All four models embed the same three small images; walls, roofs and glass are flat colours.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#285849"/>
      <rect x="6" y="6" width="500" height="116" rx="6" fill="none" stroke="#edd6a5" stroke-width="3"/>
      <text x="256" y="66" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="49" fill="#fff2ce">수공예 판매시장동</text>
      <text x="256" y="104" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#f3d7b5">도자기 · 목공예 · 손뜨개</text>
      <rect y="128" width="512" height="128" fill="#385844"/>
      <rect x="6" y="134" width="500" height="116" rx="6" fill="none" stroke="#edd6a5" stroke-width="3"/>
      <text x="256" y="194" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="49" fill="#fff2ce">벼룩시장 운영동</text>
      <text x="256" y="232" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#f3d7b5">중고 물품 · 나눔 장터</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff0d1"/>
      ${['19-9A', '19-9B', '19-8A', '19-8B'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 32 + 3}" width="122" height="26" rx="3" fill="${i % 2 ? '#643c54' : '#285849'}"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 32 + 23}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff0d1">${t}</text>`).join('')}
      <rect x="3" y="67" width="250" height="30" rx="3" fill="#285849"/>
      <text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff0d1">영업중 06–18시</text>
      <text x="128" y="121" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#285849">직원 출입구</text>
      <rect x="3" y="132" width="122" height="58" rx="3" fill="#643c54"/>
      <text x="64" y="156" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0d1">오늘의 작품</text>
      <text x="64" y="180" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0d1">작가 직판</text>
      <rect x="131" y="132" width="122" height="58" rx="3" fill="#385844"/>
      <text x="192" y="156" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0d1">오늘의 장터</text>
      <text x="192" y="180" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0d1">중고 · 나눔</text>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#285849">재활용</text>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#285849">일반 쓰레기</text>
      <text x="64" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#643c54">선물 포장</text>
      <text x="192" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#385844">물품 접수</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 338, marks: false }),
  ]);
}
