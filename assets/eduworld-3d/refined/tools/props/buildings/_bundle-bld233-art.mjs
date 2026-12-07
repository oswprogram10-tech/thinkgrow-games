import sharp from 'sharp';
import { PALETTE as P, drawing, woodTexture, roofTexture, tileTexture, labelTexture } from '../../style.mjs';

// All six images are identical across A and B. Windows use untextured original-colour glass.
let shared;
async function subtleRoof() {
  const t = await roofTexture(P.white, { size: 128, rows: 5, seed: 233 });
  // Retain the recipe's tile joints without turning the original slate roof into a dark checkerboard.
  return { ...t, data: await sharp(t.data).linear(.26, 255 * .74).jpeg({ quality: 88 }).toBuffer() };
}
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#285c49"/><rect y="128" width="512" height="128" fill="#385d59"/>
      ${[0, 128].map((y, i) => `<g transform="translate(0 ${y})">
        <rect x="5" y="5" width="502" height="118" rx="6" fill="none" stroke="${i ? '#d2a16c' : '#d3c98f'}" stroke-width="3"/>
        <path d="M24 48H81L75 92H30Z" fill="#f2ead6"/><path d="M81 55H92V78H78M39 38V23M58 38V18" fill="none" stroke="#f2ead6" stroke-width="6"/>
        <text x="298" y="62" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="43" fill="#fff1cb">테이크아웃 음료점</text>
        <text x="296" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f0d99c">${i ? '동네 커피 · 과일 에이드' : '갓 내린 커피 · 한 잔의 여유'}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['12-1', '12-2'].map((t, i) => `<rect x="${i * 128 + 3}" y="3" width="122" height="42" rx="5" fill="#285c49"/><text x="${i * 128 + 64}" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#fff1cb">${t}</text>`).join('')}
      <rect x="3" y="51" width="250" height="43" rx="4" fill="#285c49"/>
      <text x="128" y="82" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#fff1cb">영업중 08–20시</text>
      <text x="128" y="125" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#385d59">직원 출입구</text>
      <rect x="3" y="145" width="122" height="107" rx="5" fill="#285c49"/><rect x="131" y="145" width="122" height="107" rx="5" fill="#385d59"/>
      ${[0, 128].map((x, i) => `<g transform="translate(${x} 0)" fill="#fff1cb" text-anchor="middle" font-family="WenQuanYi Zen Hei"><text x="64" y="171" font-size="21">오늘의 음료</text><text x="64" y="198" font-size="19">${i ? '유자 에이드' : '아메리카노'}</text><text x="64" y="224" font-size="23">${i ? '3,500' : '2,500'}</text><text x="64" y="243" font-size="14">주문 · 포장</text></g>`).join('')}
    </svg>`, 256, 256),
    subtleRoof(),
    woodTexture('oak', { size: 128, marks: false, seed: 233 }),
    tileTexture(P.sand, { size: 128, count: 6, grout: P.cream, seed: 233 }),
    labelTexture([{ text: '주문 · 픽업', size: 42, color: '#fff1cb' }], {
      width: 320, height: 80, paper: '#285c49', border: '#d3c98f', radius: 5, out: [256, 64],
    }),
  ]);
}
