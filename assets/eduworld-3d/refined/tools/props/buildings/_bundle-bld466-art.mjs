import { drawing, woodTexture } from '../../style.mjs';

// The same two small images are shared by all three staff housing buildings.
let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5e8c9"/>
      ${[
        ['가족 세대형', '#285f56'],
        ['소형 직원 세대형', '#295569'],
        ['공용 주거시설형', '#406956'],
      ].map(([subtitle, ink], i) => `<g transform="translate(0 ${i * 40})">
        <rect x="1" y="1" width="254" height="38" rx="3" fill="${ink}"/>
        <rect x="3" y="3" width="250" height="34" rx="2" fill="none" stroke="#dbbf7c"/>
        <path d="M10 19 L22 9 L34 19 M14 17 V32 H30 V17 M20 32 V23 H24 V32" fill="none" stroke="#fff0ca" stroke-width="2"/>
        <text x="144" y="21" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff3d6">직원·가족 사택</text>
        <text x="144" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#efdfb9">${subtitle}</text>
      </g>`).join('')}
      ${['31-1', '31-2', '31-3'].map((number, i) => `<g transform="translate(${i * 80} 120)">
        <rect x="2" y="2" width="76" height="24" rx="3" fill="#2e5a60"/>
        <text x="40" y="21" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2ce">${number}</text>
      </g>`).join('')}
      <rect x="3" y="151" width="122" height="70" rx="3" fill="#fff5d9" stroke="#50755e" stroke-width="2"/>
      <text x="64" y="170" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#345c50">입주민 안내</text>
      <path d="M14 180 H114 M14 195 H114 M14 210 H114" stroke="#b3b29a" stroke-width="2"/>
      <text x="64" y="191" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="9" fill="#587366">조용한 우리 집</text>
      <text x="64" y="206" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="9" fill="#587366">함께 쓰는 공간</text>
      <rect x="128" y="148" width="64" height="24" fill="#3e6956"/>
      <rect x="192" y="148" width="64" height="24" fill="#38576e"/>
      <text x="160" y="165" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff2cd">분리수거</text>
      <text x="224" y="165" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#fff2cd">일반쓰레기</text>
      ${['101', '201', '301', '501'].map((number, i) => `<g transform="translate(${128 + i * 32} 180)">
        <rect x="1" y="1" width="30" height="18" fill="#365a60"/>
        <text x="16" y="15" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff2d2">${number}</text>
      </g>`).join('')}
      <text x="64" y="242" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#3e6658">우편함</text>
      <text x="192" y="242" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#3e6658">공동 휴게실</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 466 }),
  ]);
  return cached;
}
