import { drawing, woodTexture } from '../../style.mjs';

// Identical images in every model: two signboards, event posters, small labels,
// and oak. Only the large nameboard atlas uses 512 pixels.
export default async function bundleArt() {
  const font = 'font-family="WenQuanYi Zen Hei, sans-serif"';
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="128" fill="#527e7a"/><rect y="128" width="512" height="128" fill="#5c708c"/>
    <rect x="4" y="4" width="504" height="120" rx="7" fill="none" stroke="#f0dea0" stroke-width="4"/>
    <rect x="4" y="132" width="504" height="120" rx="7" fill="none" stroke="#f0dea0" stroke-width="4"/>
    <text x="308" y="69" ${font} font-size="48" fill="#f8f4e8" text-anchor="middle">박람회 전시장</text>
    <text x="308" y="106" ${font} font-size="21" fill="#f0dea0" text-anchor="middle">발견 · 체험 · 우리 동네</text>
    <text x="308" y="197" ${font} font-size="54" fill="#f8f4e8" text-anchor="middle">국제회의장</text>
    <text x="308" y="234" ${font} font-size="21" fill="#f0dea0" text-anchor="middle">함께 나누는 세계 이야기</text>
  </svg>`;
  const posters = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f8f4e8"/>
    <rect x="4" y="4" width="120" height="28" fill="#78b2b0"/>
    <text x="64" y="24" ${font} font-size="16" fill="#f8f4e8" text-anchor="middle">동네 박람회</text>
    <circle cx="64" cy="95" r="47" fill="#f0dea0"/>
    <path d="M24 104 63 81 103 104 64 127Z" fill="#78b2b0"/>
    <path d="M24 104V67L63 45V81Z" fill="#ce9678"/><path d="M63 81V45L103 67V104Z" fill="#b0d0e0"/>
    <text x="64" y="157" ${font} font-size="18" fill="#5c708c" text-anchor="middle">새로운 발견</text>
    <text x="64" y="181" ${font} font-size="15" fill="#5c708c" text-anchor="middle">전시 · 체험</text>
    <path d="M16 200H112M16 208H98M16 216H105" stroke="#b0aaa2" stroke-width="3"/>
    <text x="64" y="244" ${font} font-size="14" fill="#527e7a" text-anchor="middle">10:00 ~ 18:00</text>
    <rect x="132" y="4" width="120" height="28" fill="#5c708c"/>
    <text x="192" y="24" ${font} font-size="16" fill="#f8f4e8" text-anchor="middle">세계 시민 회의</text>
    <circle cx="192" cy="92" r="45" fill="#b0d0e0" stroke="#5c708c" stroke-width="3"/>
    <ellipse cx="192" cy="92" rx="20" ry="45" fill="none" stroke="#f8f4e8" stroke-width="3"/>
    <path d="M147 92H237M153 70H231M153 114H231" stroke="#f8f4e8" stroke-width="3"/>
    <path d="M173 96 182 71 199 75 213 96 200 112 190 109 183 124 173 118Z" fill="#bacca8"/>
    <text x="192" y="157" ${font} font-size="18" fill="#5c708c" text-anchor="middle">함께 여는 미래</text>
    <text x="192" y="181" ${font} font-size="15" fill="#5c708c" text-anchor="middle">포럼 · 국제교류</text>
    <path d="M144 200H240M144 208H226M144 216H233" stroke="#b0aaa2" stroke-width="3"/>
    <text x="192" y="244" ${font} font-size="14" fill="#5c708c" text-anchor="middle">환영합니다</text>
  </svg>`;
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" fill="#f8f4e8"/>` +
    ['20-2A', '20-2B', '20-3A', '20-3B', '관람안내', '등록접수', '비상구', '분리수거'].map((s, i) => {
      const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
      return `<rect x="${x + 2}" y="${y + 2}" width="60" height="60" rx="5" fill="${i === 6 ? '#78b2b0' : '#f8f4e8'}" stroke="#5c708c" stroke-width="3"/>
        <text x="${x + 32}" y="${y + 39}" ${font} font-size="${i < 4 ? 17 : 14}" text-anchor="middle" fill="${i === 6 ? '#f8f4e8' : '#5c708c'}">${s}</text>`;
    }).join('') + '</svg>';
  return [await drawing(signs, 512, 256), await drawing(posters, 256, 256),
    await drawing(labels, 256, 128), await woodTexture('oak', { size: 128, marks: false, seed: 138 })];
}
