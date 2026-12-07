import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// All four buildings embed the same four small images; glazing and plaster are flat colours.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['화물차 주차장', '관리동', '안전 운행 · 주차 안내', '#315e53'],
        ['화물차 주차장', '관리동', '운행 관리 · 배차 사무실', '#354e70'],
        ['캠핑카', '보관동', '안전 보관 · 정기 점검', '#315e53'],
        ['캠핑카', '보관동', '보관 · 정비 · 여행 준비', '#354e70'],
      ].map(([a, b, sub, bg], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" rx="4" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="3" fill="none" stroke="#ceb070" stroke-width="2"/>
        <text x="36" y="79" font-family="sans-serif" font-size="60" font-weight="bold" text-anchor="middle" fill="#f8f0d6">P</text>
        <text x="156" y="42" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i < 2 ? 24 : 31}" text-anchor="middle" fill="#fff3d2">${a}</text>
        <text x="156" y="81" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="35" text-anchor="middle" fill="#fff3d2">${b}</text>
        <path d="M70 91H239" stroke="#ceb070" stroke-width="1.5"/>
        <text x="128" y="113" font-family="WenQuanYi Zen Hei" font-size="13" text-anchor="middle" fill="#e8d4a0">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['06-11', '06-12', '07-11', '07-12'].map((text, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 36})"><rect x="2" y="2" width="124" height="32" rx="3" fill="#354e70"/><text x="64" y="26" text-anchor="middle" font-family="sans-serif" font-size="25" font-weight="bold" fill="#fff3d2">${text}</text></g>`).join('')}
      <rect x="2" y="74" width="252" height="30" rx="3" fill="#315e53"/>
      <text x="128" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d2">관리실 · 09–18시</text>
      <text x="128" y="130" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#354e70">직원 출입구</text>
      <rect x="2" y="139" width="124" height="57" fill="#f4dfac"/>
      <text x="64" y="161" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315e53">주차 안내</text>
      <text x="64" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#354e70">서행 · 보행자 우선</text>
      <rect x="130" y="139" width="124" height="57" fill="#354e70"/>
      <text x="192" y="163" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff3d2">안전 점검</text>
      <text x="192" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff3d2">화기 주의</text>
      ${['01', '02', '03'].map((text, i) => `<g transform="translate(${i * 64},200)"><rect x="2" y="2" width="60" height="30" rx="3" fill="#315e53"/><text x="32" y="26" text-anchor="middle" font-family="sans-serif" font-size="25" font-weight="bold" fill="#fff3d2">${text}</text></g>`).join('')}
      <text x="64" y="250" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#354e70">종이</text>
      <text x="192" y="250" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#315e53">재활용</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 297 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 297 }),
  ]);
}
