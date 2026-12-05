import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#244f55"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff2d4">
        <rect x="4" y="4" width="248" height="72" rx="3" fill="#285a5e" stroke="#d5bd83" stroke-width="2"/>
        <text x="128" y="34" font-size="25">근로자 기숙사</text><text x="128" y="61" font-size="19">생활관 날개</text>
        <rect x="4" y="84" width="248" height="72" rx="3" fill="#31536b" stroke="#d5bd83" stroke-width="2"/>
        <text x="128" y="114" font-size="25">근로자 기숙사</text><text x="128" y="141" font-size="19">공동 식당부</text>
        <rect x="4" y="164" width="248" height="72" rx="3" fill="#54643b" stroke="#d5bd83" stroke-width="2"/>
        <text x="128" y="194" font-size="25">근로자 기숙사</text><text x="128" y="221" font-size="19">휴게 중정형</text>
      </g></svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#294b50">
        <text x="40" y="25" font-size="22">30-1</text><text x="125" y="25" font-size="22">30-2</text><text x="211" y="25" font-size="22">30-3</text>
        <text x="43" y="57" font-size="19">우편함</text><text x="128" y="57" font-size="19">분리수거</text><text x="214" y="57" font-size="19">생활안내</text>
        <text x="64" y="91" font-size="21">함께 쓰는 공간</text><text x="193" y="91" font-size="21">오늘의 식단</text>
        <text x="64" y="119" font-size="15">조용히 · 깨끗이</text><text x="193" y="119" font-size="15">따뜻한 집밥</text>
        <text x="64" y="146" font-size="14">편안한 우리 생활관</text><text x="193" y="146" font-size="14">아침 07:00 · 저녁 18:00</text>
        <text x="128" y="244" font-size="17">어서 오세요</text>
      </g>
      <g stroke="#536169" fill="none"><circle cx="56" cy="190" r="31" stroke-width="3"/><circle cx="56" cy="190" r="24" stroke-width="1"/>
        <path d="M25 181h62m-64 8h66m-65 8h64m-61 8h59" stroke-width="2"/>
        <circle cx="56" cy="190" r="8" fill="#74868a"/>
        <path d="M104 169h120m-120 8h120m-120 8h120m-120 8h120m-120 8h120m-120 8h120" stroke-width="3"/>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 442, marks: false }),
  ]);
}
