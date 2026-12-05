import { drawing, woodTexture } from '../../style.mjs';

// All three houses embed the same two small images.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['급경사 초가 민가', '긴 초가 농가', '목재 복합 민가'].map((name, i) => `
        <rect x="2" y="${i * 48 + 2}" width="252" height="44" rx="3" fill="${['#355743', '#69452b', '#304f5c'][i]}"/>
        <rect x="5" y="${i * 48 + 5}" width="246" height="38" rx="2" fill="none" stroke="#d4b47a" stroke-width="1.5"/>
        <text x="128" y="${i * 48 + 32}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="24" fill="#fff0cc">${name}</text>
        <rect x="${i * 80 + 2}" y="146" width="76" height="29" rx="3" fill="${['#355743', '#69452b', '#304f5c'][i]}"/>
        <text x="${i * 80 + 40}" y="168" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff0cc">${21 + i}-3</text>`).join('')}
      <text x="64" y="199" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#355743">우편함</text>
      <text x="192" y="199" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#355743">재활용</text>
      <path d="M33 219h13l7 11-5 9H32l-6-10Zm137 2h28m-26 7h24m-21 7h18" fill="none" stroke="#355743" stroke-width="3"/>
      <text x="102" y="236" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#69452b">분리수거</text>
      <text x="220" y="235" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#304f5c">물</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 443, marks: false }),
  ]);
}
