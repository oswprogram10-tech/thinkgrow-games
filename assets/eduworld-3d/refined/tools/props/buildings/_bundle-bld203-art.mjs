import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

// The same five images are embedded in all four buildings, including one large sign atlas.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#315f55"/>
      <rect x="7" y="7" width="498" height="114" rx="7" fill="none" stroke="#e8cc8f" stroke-width="3"/>
      <text x="256" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="59" fill="#fff2c8">수예재료점</text>
      <text x="256" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#e7d9b2">실 · 원단 · 손으로 만드는 즐거움</text>
      <rect y="128" width="512" height="128" fill="#354b65"/>
      <rect x="7" y="135" width="498" height="114" rx="7" fill="none" stroke="#e8cc8f" stroke-width="3"/>
      <text x="256" y="193" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="53" fill="#fff2c8">수집품 전문점</text>
      <text x="256" y="229" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#e7d9b2">우표 · 동전 · 오래된 보물</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff1d1"/>
      ${['11-1', '11-2', '12-1', '12-2'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 48 + 3}" width="122" height="42" rx="5" fill="#354b65"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 48 + 34}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#fff1d1">${t}</text>`).join('')}
      <rect x="2" y="98" width="252" height="46" rx="5" fill="#315f55"/>
      <text x="128" y="132" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="#fff1d1">영업중 10–19시</text>
      <text x="128" y="174" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#354b65">직원 출입구</text>
      <rect x="3" y="195" width="122" height="58" rx="5" fill="#315f55"/>
      <text x="64" y="222" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff1d1">오늘의 실</text>
      <text x="64" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff1d1">원데이 수업</text>
      <rect x="131" y="195" width="122" height="58" rx="5" fill="#354b65"/>
      <text x="192" y="222" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff1d1">작은 보물전</text>
      <text x="192" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff1d1">추억을 찾아요</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 6, seed: 203 }),
    brickTexture(P.clay, { size: 128, rows: 6, seed: 203 }),
    woodTexture('oak', { size: 128, marks: false, seed: 203 }),
  ]);
}
