import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function textures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f0dcad"/>
      ${[['계단 박공 운하집', '#285c54'], ['종형 박공 운하집', '#874a2a'],
        ['목형 박공 운하집', '#31586c'], ['넓은 쌍박공 운하집', '#556133']].map(([text, color], i) => `
        <g transform="translate(0 ${i * 48})"><rect x="1" y="1" width="254" height="46" rx="4" fill="${color}"/>
          <rect x="4" y="4" width="248" height="40" rx="2" fill="none" stroke="#e8bf7e" stroke-width="1.5"/>
          <text x="128" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="23" fill="#fff0c9">${text}</text>
          <text x="128" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#f4d49f">네덜란드 · 우리 동네</text>
        </g>`).join('')}
      <rect x="1" y="198" width="254" height="56" rx="3" fill="#f1dfb9" stroke="#b48d53" stroke-width="2"/>
      <text x="128" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="19" fill="#315b53">운하마을 이웃 소식</text>
      <text x="128" y="241" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#695133">꽃과 자전거가 있는 골목</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5e2bb"/>
      ${Array.from({ length: 4 }, (_, i) => `<g transform="translate(0 ${i * 28})">
        <rect x="1" y="1" width="254" height="26" rx="3" fill="#2c5c5b"/>
        <text x="128" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="22" fill="#fff0c7">운하길 30-${i + 1}</text>
      </g>`).join('')}
      <g transform="translate(0 116)"><rect width="128" height="32" fill="#3e684e"/>
        <text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff0cd">분리수거</text></g>
      <g transform="translate(128 116)"><rect width="128" height="32" fill="#405d73"/>
        <text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0cd">일반쓰레기</text></g>
      <rect x="2" y="156" width="252" height="43" rx="4" fill="#315e58"/>
      <text x="128" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff0cd">우편함 · POST</text>
      <rect x="2" y="205" width="252" height="49" rx="4" fill="#efe1bd" stroke="#ba935e" stroke-width="2"/>
      <text x="128" y="237" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#3c6155">자전거 거치대</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 430, marks: false }),
  ]);
  return cached;
}
