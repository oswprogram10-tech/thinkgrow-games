import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

// The same five images are embedded in all four buildings, including one large sign atlas.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#315f55"/>
      <rect x="7" y="7" width="498" height="114" rx="7" fill="none" stroke="#e8cc8f" stroke-width="3"/>
      <text x="256" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="59" fill="#fff2c8">보드게임 판매점</text>
      <text x="256" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#e7d9b2">가족 · 전략 · 파티 게임</text>
      <rect y="128" width="512" height="128" fill="#354b65"/>
      <rect x="7" y="135" width="498" height="114" rx="7" fill="none" stroke="#e8cc8f" stroke-width="3"/>
      <text x="256" y="193" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="53" fill="#fff2c8">모형·프라모델</text>
      <text x="256" y="229" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#e7d9b2">조립 · 도색 · 디오라마</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff1d1"/>
      ${['09-1', '09-2', '10-1', '10-2'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 48 + 3}" width="122" height="42" rx="5" fill="#354b65"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 48 + 34}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#fff1d1">${t}</text>`).join('')}
      <rect x="2" y="98" width="252" height="46" rx="5" fill="#315f55"/>
      <text x="128" y="132" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="#fff1d1">영업중 10–19시</text>
      <text x="128" y="174" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#354b65">직원 출입구</text>
      <rect x="3" y="195" width="122" height="58" rx="5" fill="#315f55"/>
      <text x="64" y="222" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff1d1">신작 입고</text>
      <text x="64" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff1d1">체험 테이블</text>
      <rect x="131" y="195" width="122" height="58" rx="5" fill="#354b65"/>
      <text x="192" y="222" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff1d1">도색 교실</text>
      <text x="192" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff1d1">토요일 2시</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 6, seed: 202 }),
    brickTexture(P.clay, { size: 128, rows: 6, seed: 202 }),
    woodTexture('oak', { size: 128, marks: false, seed: 202 }),
  ]);
}
