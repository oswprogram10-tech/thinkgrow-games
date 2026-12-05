import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#234953"/>
      ${['식당 일체형', '중앙 현관형', '긴 학생실 날개'].map((name, i) => `<g transform="translate(0 ${i * 84})">
        <rect x="3" y="4" width="250" height="74" rx="3" fill="none" stroke="#e9dcb6" stroke-width="2"/>
        <text x="128" y="52" text-anchor="middle" textLength="232" lengthAdjust="spacingAndGlyphs" font-family="WenQuanYi Zen Hei" font-size="46" fill="#fff1cd">복도식 학생 기숙사</text>
        <text x="128" y="72" text-anchor="middle" textLength="180" lengthAdjust="spacingAndGlyphs" font-family="WenQuanYi Zen Hei" font-size="19" fill="#b9daca">${name}</text>
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['28-1', '28-2', '28-3'].map((n, i) => `<g transform="translate(${i * 84} 0)">
        <rect x="2" y="2" width="80" height="39" rx="3" fill="#234953"/>
        <text x="42" y="30" font-family="WenQuanYi Zen Hei" font-size="24" text-anchor="middle" fill="#f8eaca">${n}</text>
      </g>`).join('')}
      <rect x="3" y="47" width="250" height="77" rx="3" fill="#e8dcc2" stroke="#b89667" stroke-width="2"/>
      <text x="128" y="70" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#305758">기숙사 생활 안내</text>
      <path d="M16 82 H238 M16 94 H130 M16 106 H171" stroke="#73928a" stroke-width="4"/>
      <rect x="186" y="87" width="48" height="26" fill="#c49373"/>
      <text x="128" y="146" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#305758">우편 · 택배</text>
      <rect x="2" y="161" width="124" height="37" fill="#416b63"/>
      <rect x="130" y="161" width="124" height="37" fill="#325d76"/>
      <text x="64" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff4d8">분리수거</text>
      <text x="192" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff4d8">종이</text>
      <rect x="3" y="204" width="250" height="47" fill="#234953"/>
      <text x="128" y="235" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff1cd">학생 식당 · 07:00</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 422, marks: false }),
  ]);
}
