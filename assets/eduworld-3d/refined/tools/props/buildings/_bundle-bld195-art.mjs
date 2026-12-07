import { PALETTE, drawing, roofTexture, woodTexture } from '../../style.mjs';

const font = 'WenQuanYi Zen Hei, sans-serif';
const signs = [
  ['청소용품점', '우리 동네 생활 · 위생용품', '#28584e'],
  ['청소용품점', '깨끗한 하루 · 생활용품', '#344a64'],
  ['도자기·그릇가게', '손으로 빚은 일상의 그릇', '#855544'],
  ['도자기·그릇가게', '따뜻한 식탁 · 우리 그릇', '#366457'],
];
const labels = [
  ['영업중   09:00 — 19:00', '#f2ead6', '#28584e'],
  ['12-8', '#344a64', '#f2ead6'],
  ['12-9', '#855544', '#f2ead6'],
  ['생활 · 위생    정리용품', '#f0dea0', '#344a64'],
  ['도자기 · 그릇    생활자기', '#f2c4aa', '#855544'],
  ['분리수거', '#b2decd', '#28584e'],
  ['창고 · 배달', '#f2ead6', '#344a64'],
  ['손빚은 그릇', '#f2ead6', '#855544'],
];

let cached;
export async function bundleTextures() {
  cached ??= Promise.all([
    roofTexture(PALETTE.white, { size: 256, rows: 6, seed: 195 }),
    woodTexture('oak', { size: 128, seed: 195, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${signs.map(([name, sub, bg], i) =>
      `<g transform="translate(0 ${i * 64})"><rect width="256" height="64" fill="${bg}"/><rect x="3" y="3" width="250" height="58" rx="3" fill="none" stroke="#ceb070" stroke-width="2"/><text x="128" y="32" font-family="${font}" font-size="${i < 2 ? 31 : 25}" text-anchor="middle" fill="#f8f4e8">${name}</text><text x="128" y="51" font-family="${font}" font-size="11" text-anchor="middle" fill="#f0dea0">${sub}</text></g>`
    ).join('')}</svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels.map(([text, bg, fg], i) =>
      `<g transform="translate(0 ${i * 32})"><rect width="256" height="32" fill="${bg}"/><rect x="3" y="3" width="250" height="26" rx="2" fill="none" stroke="${fg}" stroke-width="1"/><text x="128" y="23" font-family="${font}" font-size="${i === 1 || i === 2 ? 24 : 19}" text-anchor="middle" fill="${fg}">${text}</text></g>`
    ).join('')}</svg>`, 256, 256),
    // Two illustrated pavement-board faces share one texture across both shops and both sizes.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <g><rect width="128" height="256" fill="#344a64"/><rect x="6" y="6" width="116" height="244" rx="5" fill="none" stroke="#ceb070" stroke-width="3"/>
        <text x="64" y="37" font-family="${font}" font-size="18" text-anchor="middle" fill="#f8f4e8">우리 동네</text>
        <text x="64" y="68" font-family="${font}" font-size="25" text-anchor="middle" fill="#f8f4e8">청소용품</text>
        <path d="M30 126 Q30 116 40 116 H64 Q74 116 74 126 V171 Q74 178 67 178 H37 Q30 178 30 171 Z" fill="#b2decd"/>
        <path d="M44 116 V103 H65 V112 H55 V116 M49 103 V96 H78 V102 H64" fill="#f0dea0"/>
        <rect x="35" y="139" width="34" height="23" rx="3" fill="#f8f4e8"/>
        <path d="M89 98 H94 V161 H89 Z M83 159 H101 V165 H83 Z M80 165 H104 L109 178 H75 Z" fill="#ceb070"/>
        <text x="64" y="211" font-family="${font}" font-size="19" text-anchor="middle" fill="#f0dea0">리필 · 세제</text>
        <text x="64" y="236" font-family="${font}" font-size="12" text-anchor="middle" fill="#f8f4e8">09:00 - 19:00</text>
      </g>
      <g transform="translate(128 0)"><rect width="128" height="256" fill="#855544"/><rect x="6" y="6" width="116" height="244" rx="5" fill="none" stroke="#ceb070" stroke-width="3"/>
        <text x="64" y="37" font-family="${font}" font-size="18" text-anchor="middle" fill="#f8f4e8">손으로 빚은</text>
        <text x="64" y="68" font-family="${font}" font-size="25" text-anchor="middle" fill="#f8f4e8">생활자기</text>
        <path d="M28 101 H58 L54 122 Q75 150 62 175 Q43 183 25 175 Q12 150 32 122 Z" fill="#b2decd"/>
        <ellipse cx="43" cy="101" rx="15" ry="4" fill="#344a64"/>
        <path d="M67 152 H109 Q105 179 88 179 Q71 179 67 152 Z" fill="#f8f4e8"/>
        <ellipse cx="88" cy="152" rx="21" ry="5" fill="#f0dea0"/>
        <path d="M73 164 Q88 170 103 164" fill="none" stroke="#855544" stroke-width="2"/>
        <text x="64" y="211" font-family="${font}" font-size="19" text-anchor="middle" fill="#f0dea0">그릇 · 찻잔</text>
        <text x="64" y="236" font-family="${font}" font-size="12" text-anchor="middle" fill="#f8f4e8">09:00 - 19:00</text>
      </g></svg>`, 256, 256),
  ]);
  return cached;
}
