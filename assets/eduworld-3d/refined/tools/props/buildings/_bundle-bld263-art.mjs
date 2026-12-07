import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei"';
const boards = [
  { name: '마사지숍', sub: '아로마 · 편안한 휴식', bg: '#315f55', bottle: false },
  { name: '마사지숍', sub: '테라피 · 예약 상담', bg: '#334f69', bottle: false },
  { name: '향수 전문점', sub: '나만의 향기를 만나요', bg: '#39675d', bottle: true },
  { name: '향수 전문점', sub: '조향 상담 · 향기 공방', bg: '#66506d', bottle: true },
];

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${boards.map((b, i) => `<g transform="translate(${i % 2 * 256} ${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${b.bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#ceb070" stroke-width="2"/>
        <g transform="translate(38 51)">${Array.from({ length: 6 }, (_, j) => `<ellipse cx="0" cy="-14" rx="8" ry="13" transform="rotate(${j * 60})" fill="#f8f4e8"/>`).join('')}
          <circle r="8" fill="#ceb070"/>
          <path d="M0 26V43M0 38Q13 25 16 34Q9 44 0 42" fill="#bacfa4" stroke="#bacfa4" stroke-width="2"/>
        </g>
        <text x="154" y="59" text-anchor="middle" ${font} font-weight="bold" font-size="${b.bottle ? 31 : 40}" fill="#fff1d1">${b.name}</text>
        <path d="M77 76H237" stroke="#ceb070" stroke-width="1.5"/>
        <text x="154" y="101" text-anchor="middle" ${font} font-size="16" fill="#f0dea0">${b.sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['08-1', '08-2', '09-1', '09-2'].map((t, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 40})"><rect x="3" y="3" width="122" height="34" rx="4" fill="${i % 2 ? '#66506d' : '#315f55'}"/><text x="64" y="29" text-anchor="middle" ${font} font-size="28" fill="#fff1d1">${t}</text></g>`).join('')}
      <rect x="2" y="82" width="252" height="36" rx="4" fill="#315f55"/>
      <text x="128" y="109" text-anchor="middle" ${font} font-size="26" fill="#fff1d1">영업중 · 10–20시</text>
      <text x="128" y="147" text-anchor="middle" ${font} font-size="26" fill="#334f69">직원 출입구</text>
      <rect x="3" y="163" width="122" height="90" rx="5" fill="#315f55"/>
      <text x="64" y="188" text-anchor="middle" ${font} font-size="21" fill="#fff1d1">아로마 휴식</text>
      <text x="64" y="215" text-anchor="middle" ${font} font-size="18" fill="#f0dea0">예약 상담</text>
      <text x="64" y="240" text-anchor="middle" ${font} font-size="17" fill="#fff1d1">편히 쉬어가세요</text>
      <rect x="131" y="163" width="122" height="90" rx="5" fill="#66506d"/>
      <text x="192" y="188" text-anchor="middle" ${font} font-size="21" fill="#fff1d1">향기 시향</text>
      <text x="192" y="215" text-anchor="middle" ${font} font-size="18" fill="#f0dea0">조향 상담</text>
      <text x="192" y="240" text-anchor="middle" ${font} font-size="17" fill="#fff1d1">선물 포장</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 5, seed: 263 }),
    brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 263 }),
    woodTexture('oak', { size: 128, marks: false, seed: 263 }),
  ]);
}
