import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

// Every member embeds these same four images; the sole 512px image is the main sign atlas.
let images;
export function bundleTextures() {
  return images ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <rect width="512" height="512" fill="#285d50"/>
      <rect x="6" y="6" width="500" height="116" rx="6" fill="none" stroke="#efd39b" stroke-width="3"/>
      <text x="328" y="73" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="76" font-weight="bold" fill="#fff1cb">다트장</text>
      <text x="328" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#f4d79b">다트 · 소프트팁 · 리그전</text>
      <rect y="128" width="512" height="128" fill="#285b59"/>
      <rect x="6" y="134" width="500" height="116" rx="6" fill="none" stroke="#efd39b" stroke-width="3"/>
      <text x="328" y="199" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="56" font-weight="bold" fill="#fff1cb">보드게임카페</text>
      <text x="328" y="231" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#f4d79b">보드게임 · 음료 · 모임</text>
      <rect y="256" width="512" height="128" fill="#2a5a5c"/>
      <rect x="6" y="262" width="500" height="116" rx="6" fill="none" stroke="#efd39b" stroke-width="3"/>
      <text x="328" y="327" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="66" font-weight="bold" fill="#fff1cb">만화카페</text>
      <text x="328" y="359" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#f4d79b">만화책 · 휴식 · 간식</text>
    </svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff0cb"/>
      ${['16-3A', '16-3B', '16-4B', '16-5B'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 40 + 3}" width="122" height="34" rx="4" fill="#285d50"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 40 + 27}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff0cb">${t}</text>`).join('')}
      <rect x="3" y="83" width="250" height="35" rx="4" fill="#285d50"/>
      <text x="128" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff0cb">영업중 10–19시</text>
      <text x="128" y="145" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#285d50">직원 출입구</text>
      <rect x="3" y="159" width="122" height="61" rx="4" fill="#c98342"/>
      <text x="64" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4d7">만화와 게임</text>
      <text x="64" y="208" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff4d7">함께 쉬어요</text>
      <rect x="131" y="159" width="122" height="61" rx="4" fill="#285b59"/>
      <text x="192" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4d7">다트 리그</text>
      <text x="192" y="208" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff4d7">매주 토요일</text>
      <text x="64" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#285d50">재활용</text>
      <text x="192" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#285d50">일반쓰레기</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 235, marks: false }),
    brickTexture(P.sand, { size: 128, seed: 235, rows: 7, mortar: P.cream }),
  ]);
}
