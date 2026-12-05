import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

// All three museums embed the same five small images. Glass and broad walls stay flat.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        ${[
          ['종합과학관', 'SCIENCE MUSEUM', '#244d43', '#edcd84'],
          ['어린이과학관', '발견하고 · 만지고 · 배우는 과학', '#306961', '#f2db9c'],
          ['어린이과학관', '상상 쑥쑥! 우주 · 로봇 탐구동', '#304867', '#f0bb71'],
        ].map(([name, sub, bg, edge], i) => `<g transform="translate(0 ${i * 80})">
          <rect width="512" height="80" fill="${bg}"/>
          <rect x="6" y="5" width="500" height="70" rx="5" fill="none" stroke="${edge}" stroke-width="2"/>
          <text x="256" y="55" font-size="60" font-weight="bold" fill="#fff0c8">${name}</text>
          <text x="256" y="72" font-size="10" fill="${edge}">${sub}</text>
        </g>`).join('')}
      </g><rect y="240" width="512" height="16" fill="#edcd84"/>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5e5bb"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        ${['31-A', '32-A', '32-B'].map((n, i) => `<rect x="${i * 80 + 2}" y="2" width="76" height="44" rx="4" fill="#304867"/>
          <text x="${i * 80 + 40}" y="18" font-size="10" fill="#fff0c8">과학로</text>
          <text x="${i * 80 + 40}" y="37" font-size="20" fill="#fff0c8">${n}</text>`).join('')}
        <rect x="2" y="50" width="124" height="76" rx="4" fill="#fbefcf" stroke="#376657" stroke-width="3"/>
        <text x="64" y="71" font-size="17" fill="#304867">관람 안내</text>
        <text x="64" y="95" font-size="16" fill="#304867">10:00–18:00</text>
        <text x="64" y="116" font-size="12" fill="#376657">월요일 휴관</text>
        <g transform="translate(128 48)">
          <rect width="64" height="80" fill="#376657"/>
          <g transform="translate(32 32)" fill="none" stroke="#f4daa0" stroke-width="2">
            <ellipse rx="25" ry="9"/><ellipse rx="25" ry="9" transform="rotate(60)"/>
            <ellipse rx="25" ry="9" transform="rotate(120)"/><circle r="4" fill="#f4daa0"/>
          </g><text x="32" y="68" font-size="12" fill="#fff0c8">과학 탐구</text>
        </g>
        <g transform="translate(192 48)">
          <rect width="64" height="80" fill="#304867"/>
          <path d="M32 9 V16 M24 10 H40" stroke="#f4daa0" stroke-width="3"/>
          <rect x="14" y="17" width="36" height="28" rx="5" fill="#b2decd"/>
          <circle cx="24" cy="29" r="4" fill="#304867"/><circle cx="40" cy="29" r="4" fill="#304867"/>
          <path d="M23 39 H41 M18 49 H46 M24 49 V58 M40 49 V58" stroke="#f4daa0" stroke-width="3"/>
          <text x="32" y="73" font-size="12" fill="#fff0c8">로봇 교실</text>
        </g>
        <g transform="translate(0 128)">
          <rect x="2" y="2" width="124" height="124" rx="5" fill="#304867"/>
          <g fill="#f5e5bb"><circle cx="17" cy="19" r="2"/><circle cx="101" cy="15" r="2"/>
            <circle cx="22" cy="73" r="2"/><circle cx="108" cy="70" r="2"/></g>
          <circle cx="65" cy="48" r="26" fill="#d9966f"/>
          <ellipse cx="65" cy="48" rx="45" ry="9" transform="rotate(-22 65 48)" fill="none" stroke="#edcd84" stroke-width="6"/>
          <text x="64" y="99" font-size="20" fill="#fff0c8">우주 탐험</text>
          <text x="64" y="118" font-size="12" fill="#edcd84">별과 행성 이야기</text>
        </g>
        <g transform="translate(128 128)">
          <rect x="2" y="2" width="124" height="124" rx="5" fill="#376657"/>
          <path d="M47 16 H79 M51 16 V43 L29 77 Q27 84 35 84 H93 Q101 84 97 77 L75 43 V16" fill="#b0d0e0" stroke="#fff0c8" stroke-width="3"/>
          <path d="M43 60 H83 L95 79 H33 Z" fill="#78b2b0"/>
          <g fill="#fff0c8"><circle cx="59" cy="57" r="4"/><circle cx="69" cy="44" r="3"/><circle cx="61" cy="30" r="2"/></g>
          <text x="64" y="105" font-size="19" fill="#fff0c8">호기심 실험실</text>
          <text x="64" y="121" font-size="11" fill="#edcd84">오늘은 꼬마 과학자!</text>
        </g>
      </g>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 128, rows: 6, seed: 222 }),
    brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 222 }),
    woodTexture('oak', { size: 128, marks: false, seed: 222 }),
  ]);
}
