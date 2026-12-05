import { PALETTE as P, drawing, brickTexture, woodTexture } from '../../style.mjs';

// One shared atlas set for both businesses and both structural variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[0, 1, 2, 3].map(i => {
        const x = i % 2 * 256, y = Math.floor(i / 2) * 128;
        const garden = i > 1, B = i % 2 === 1;
        const bg = B ? (garden ? '#744634' : '#315367') : (garden ? '#3c695f' : '#335d43');
        return `<g transform="translate(${x} ${y})">
          <rect width="256" height="128" fill="${bg}"/>
          <rect x="5" y="5" width="246" height="118" rx="5" fill="none" stroke="#dfc38d" stroke-width="3"/>
          <path d="M31 65V36M31 46Q12 47 14 30Q32 28 31 46M31 39Q49 41 50 24Q32 22 31 39" fill="#b8ce83" stroke="#e9d69d" stroke-width="2"/>
          <path d="M17 66H46L42 81H21Z" fill="#d5996c"/>
          <text x="148" y="55" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${garden ? 32 : 31}" font-weight="bold" fill="#fff1cc">${garden ? '원예용품점' : '종자 판매점'}</text>
          <text x="132" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#e3d2a5">${garden ? (B ? '화분 · 모종 · 정원도구' : '우리 동네 작은 정원') : (B ? '채소 씨앗 · 모종 상담' : '씨앗에서 시작하는 봄')}</text>
        </g>`;
      }).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f4ead2"/>
      ${['12-4A', '12-4B', '12-5A', '12-5B'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 32 + 2}" width="122" height="28" rx="3" fill="${i < 2 ? '#335d43' : '#3c695f'}"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 32 + 24}" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff1cc">${t}</text>`).join('')}
      <rect x="3" y="67" width="250" height="31" rx="3" fill="#335d43"/>
      <text x="128" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff1cc">영업중 09–18시</text>
      <text x="128" y="122" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#335d43">직원 출입구</text>
      <rect x="3" y="132" width="122" height="56" rx="3" fill="#335d43"/>
      <text x="64" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff1cc">씨앗 · 모종</text>
      <text x="64" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e7d4a1">파종 시기 상담</text>
      <rect x="131" y="132" width="122" height="56" rx="3" fill="#3c695f"/>
      <text x="192" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff1cc">정원 가꾸기</text>
      <text x="192" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e7d4a1">화분 · 흙 · 도구</text>
      ${['종이', '재활용'].map((t, i) => `<rect x="${i * 128 + 3}" y="195" width="122" height="27" rx="3" fill="#3c695f"/><text x="${i * 128 + 64}" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff1cc">${t}</text>`).join('')}
      ${['#d9a04f', '#9cb879', '#bd7477', '#8caaa8'].map((c, i) => `<g transform="translate(${i * 64} 224)"><rect x="3" y="2" width="58" height="28" rx="2" fill="${c}"/><path d="M32 25V10M32 16Q17 15 21 6Q35 7 32 16M32 13Q47 13 44 5Q30 5 32 13" fill="#eef0c6"/></g>`).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 316 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 316 }),
  ]);
}
