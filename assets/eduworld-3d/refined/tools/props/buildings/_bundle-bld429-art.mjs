import { drawing, woodTexture } from '../../style.mjs';

const names = ['사각 타워', '십자 타워', 'Y형 타워', '다각 타워', '높이 분절 타워'];
const colours = ['#20584e', '#285168', '#325c45', '#73503b', '#405a70'];
let shared;
export function textures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${names.map((name, i) => `<g transform="translate(0 ${i * 48})">
        <rect width="512" height="48" fill="${colours[i]}"/>
        <rect x="5" y="4" width="502" height="40" rx="3" fill="none" stroke="#d5b875" stroke-width="2"/>
        <text x="256" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2ce">타워형 아파트 · ${name}</text>
        <text x="256" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#e8d9ad">${101 + i}동 · 주민 공동현관</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#e9d8b5"/>
      ${names.map((_, i) => `<g transform="translate(${i * 48} 0)">
        <rect x="2" y="2" width="44" height="61" rx="3" fill="${colours[i]}"/>
        <text x="24" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d6">${101 + i}</text>
        <text x="24" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e5c986">동</text>
        <rect x="1" y="72" width="46" height="24" fill="${colours[i]}"/>
        <text x="24" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff2d6">${20 + i}-1</text>
      </g>`).join('')}
      <text x="64" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#245649">재활용</text>
      <text x="192" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#375866">일반쓰레기</text>
      <rect x="0" y="136" width="112" height="88" fill="#bec9c0"/>
      <circle cx="39" cy="180" r="31" fill="#526d6a"/>
      <circle cx="39" cy="180" r="23" fill="#78948c"/>
      <path d="M39 154v52M13 180h52M21 162l36 36M21 198l36-36" stroke="#bfcbbd" stroke-width="3"/>
      ${Array.from({ length: 7 }, (_, i) => `<path d="M78 ${155 + i * 8}h27" stroke="#627d73" stroke-width="3"/>`).join('')}
      <rect x="124" y="137" width="128" height="86" fill="#2c615b"/>
      <text x="188" y="158" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff0c8">우리 동네 소식</text>
      <rect x="135" y="170" width="45" height="42" fill="#f2e7cb"/><rect x="190" y="170" width="49" height="42" fill="#d5e0c3"/>
      <path d="M140 179h32m-32 8h28m-28 8h32m22-16h35m-35 8h31m-31 8h34" stroke="#7c8f76" stroke-width="2"/>
      <rect y="232" width="256" height="24" fill="#315e57"/>
      <text x="128" y="250" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff2d6">우편함 · 택배 안내</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
    // Uniform original jade glass, no reflection streaks or speckle. Crossbars
    // retain the measured 35 mm width; small interior scenes share this atlas.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#9fcfc5"/>
      ${Array.from({ length: 4 }, (_, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})">
        ${i ? '<path d="M3 0h8v125H3zM117 0h8v125h-8z" fill="#e7e1ca"/>' : ''}
        ${i === 2 ? '<rect x="85" y="98" width="17" height="21" fill="#ad7151"/><path d="M94 101c-17-2-17-18-8-19 0-17 19-17 19-3 15 0 15 18-11 22" fill="#608e59"/>' : ''}
        ${i === 3 ? '<rect x="13" y="119" width="102" height="4" fill="#aa825a"/><rect x="19" y="92" width="10" height="27" fill="#bc8d82"/><rect x="32" y="97" width="9" height="22" fill="#658f93"/><rect x="44" y="88" width="9" height="31" fill="#c9ae76"/>' : ''}
        <path d="M64 0v128M0 72h128" stroke="#fcf0dc" stroke-width="6"/>
      </g>`).join('')}
    </svg>`, 256, 256),
  ]);
}
