import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

// Every member embeds these same four images; the sole 512px image is the main sign atlas.
let images;
export function bundleTextures() {
  return images ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#285d50"/>
      <rect x="6" y="6" width="500" height="116" rx="6" fill="none" stroke="#efd39b" stroke-width="3"/>
      <text x="328" y="73" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="76" font-weight="bold" fill="#fff1cb">키즈카페</text>
      <text x="328" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#f4d79b">놀이 · 그림책 · 가족 쉼터</text>
      <rect y="128" width="512" height="128" fill="#285b59"/>
      <rect x="6" y="134" width="500" height="116" rx="6" fill="none" stroke="#efd39b" stroke-width="3"/>
      <text x="328" y="199" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="51" font-weight="bold" fill="#fff1cb">트램펄린파크</text>
      <text x="328" y="231" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#f4d79b">신나게 점프! · 안전한 놀이</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff0cb"/>
      ${['16-6A', '16-6B', '16-7A', '16-7B'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 40 + 3}" width="122" height="34" rx="4" fill="#285d50"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 40 + 27}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff0cb">${t}</text>`).join('')}
      <rect x="3" y="83" width="250" height="35" rx="4" fill="#285d50"/>
      <text x="128" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff0cb">영업중 10–19시</text>
      <text x="128" y="145" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#285d50">직원 출입구</text>
      <rect x="3" y="159" width="122" height="61" rx="4" fill="#c98342"/>
      <text x="64" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4d7">책과 놀이</text>
      <text x="64" y="208" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff4d7">함께 쉬어요</text>
      <rect x="131" y="159" width="122" height="61" rx="4" fill="#285b59"/>
      <text x="192" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4d7">안전 양말</text>
      <text x="192" y="208" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff4d7">준비해요!</text>
      <text x="64" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#285d50">재활용</text>
      <text x="192" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#285d50">일반쓰레기</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 236, marks: false }),
    brickTexture(P.sand, { size: 128, seed: 236, rows: 7, mortar: P.cream }),
  ]);
}
