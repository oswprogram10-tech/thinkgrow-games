import { drawing, woodTexture, PALETTE as P } from '../../style.mjs';

const NAMES = ['소형 사합원', '사각 중정 사합원', '두 마당 사합원', '도시형 좁은 사합원'];
const ACCENTS = ['#753527', '#205957', '#304c72', '#526127'];
const font = 'WenQuanYi Zen Hei';

export async function siheyuanTextures() {
  const names = NAMES.map((name, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="256" height="64" fill="${ACCENTS[i]}"/>
    <rect x="4" y="4" width="248" height="56" rx="3" fill="none" stroke="#d8b77d" stroke-width="2"/>
    <text x="128" y="31" text-anchor="middle" font-family="${font}" font-size="${i === 3 ? 21 : 24}" fill="#fff0c5">${name}</text>
    <text x="128" y="50" text-anchor="middle" font-family="${font}" font-size="10" fill="#edd49b">四合院 · 마당이 있는 집</text>
  </g>`).join('');
  const addresses = ['12-1', '12-2', '12-3', '12-4'].map((name, i) => `<g transform="translate(0 ${i * 32})">
    <rect width="256" height="32" fill="${ACCENTS[i]}"/>
    <rect x="4" y="3" width="248" height="26" rx="3" fill="none" stroke="#e7d3a8"/>
    <text x="128" y="23" text-anchor="middle" font-family="${font}" font-size="20" fill="#fff0c5">마당길 ${name}</text>
  </g>`).join('');
  const labels = `${addresses}<rect y="128" width="256" height="128" fill="#f2ead6"/>
    <rect x="2" y="130" width="124" height="28" rx="3" fill="#47664d"/>
    <rect x="130" y="130" width="124" height="28" rx="3" fill="#3d5269"/>
    <g font-family="${font}" text-anchor="middle" font-size="16" fill="#fff4d6">
    <text x="64" y="150">재활용</text><text x="192" y="150">일반쓰레기</text></g>
    <g font-family="${font}" text-anchor="middle" fill="#584638">
    <text x="64" y="183" font-size="18">우편함</text><text x="192" y="183" font-size="15">이웃과 함께</text>
    <text x="128" y="217" font-size="16">마당을 가꾸는 집</text></g>
    <path d="M23 242h210M38 235v14M218 235v14" fill="none" stroke="#ac8253" stroke-width="2"/>`;
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${names}</svg>`, 256, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels}</svg>`, 256, 256),
    await woodTexture({ base: P.sand.map((v, k) => v * [0.78, 0.67, 0.53][k]), grain: .035 }, { size: 128, marks: false, seed: 436 }),
  ];
}
