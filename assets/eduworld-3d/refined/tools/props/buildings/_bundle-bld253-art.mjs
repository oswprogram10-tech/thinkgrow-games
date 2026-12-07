import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        [0, 0, '#315e50', '한의원', '침 · 뜸 · 한방진료'],
        [256, 0, '#294e56', '한의원', '한방진료 · 건강상담'],
        [0, 128, '#28684e', '약국', '처방조제 · 건강상담'],
        [256, 128, '#315e50', '건강한 동네', '함께하는 이웃'],
      ].map(([x, y, bg, title, sub]) => `<g transform="translate(${x} ${y})">
        <rect width="256" height="128" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#ead7a6" stroke-width="2"/>
        <path d="M34 31h15v19h19v15H49v19H34V65H15V50h19Z" fill="#fff4d4"/>
        <text x="157" y="72" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="42" fill="#fff4d4">${title}</text>
        <text x="128" y="109" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#f1dfb4">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff1d4"/>
      ${['15-09A', '15-09B', '15-10B'].map((t, i) => `<rect x="${i * 85 + 2}" y="2" width="81" height="44" rx="3" fill="#315e50"/><text x="${i * 85 + 42}" y="31" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff1d4">${t}</text>`).join('')}
      <rect y="48" width="128" height="46" fill="#315e50"/><rect x="128" y="48" width="128" height="46" fill="#315e50"/>
      <text x="64" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff1d4">진료중</text>
      <text x="192" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff1d4">영업중</text>
      <text x="128" y="124" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#315e50">직원 출입구</text>
      <rect x="3" y="138" width="122" height="57" rx="3" fill="#315e50"/><rect x="131" y="138" width="122" height="57" rx="3" fill="#28684e"/>
      <text x="64" y="162" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff1d4">한방상담</text>
      <text x="64" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff1d4">마음 편한 진료</text>
      <text x="192" y="162" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff1d4">처방전 접수</text>
      <text x="192" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff1d4">복약 · 건강상담</text>
      <text x="64" y="218" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315e50">09:00–18:00</text>
      <text x="192" y="218" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315e50">09:00–19:00</text>
      <text x="64" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#315e50">종이 · 재활용</text>
      <text x="192" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#315e50">약재 · 건강차</text>
    </svg>`, 256, 256),
    // Almost-white mortar lines retain the original slate colour instead of darkening every roof tile.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
      <rect width="128" height="128" fill="#ffffff"/>
      <path d="M0 0h128M0 32h128M0 64h128M0 96h128M0 128h128" fill="none" stroke="#e9e9e9" stroke-width="1"/>
      <path d="M0 0v32M64 0v32M32 32v32M96 32v32M0 64v32M64 64v32M32 96v32M96 96v32" fill="none" stroke="#ededed" stroke-width="1"/>
    </svg>`, 128, 128),
    woodTexture('oak', { size: 128, marks: false, seed: 253 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 253 }),
  ]);
}
