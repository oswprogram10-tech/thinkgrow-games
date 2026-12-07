import { drawing, woodTexture } from '../../style.mjs';

export const SIGNS = [[0, 0, 256, 52], [0, 52, 256, 52], [0, 104, 256, 52]];
export const NUMBERS = [[0, 160, 80, 32], [84, 160, 80, 32], [168, 160, 80, 32]];
export const RESIDENTS = [0, 198, 128, 28];
export const RECYCLE = [128, 198, 128, 28];
export const POST = [0, 230, 80, 24];
export const SERVICE = [84, 230, 168, 24];

export async function bundleTextures() {
  const names = ['공장창 로프트', '톱니지붕 로프트', '보존벽 로프트'];
  const colors = ['#244b42', '#254a59', '#2d3e56'];
  const labels = names.map((name, i) => `<g transform="translate(0 ${i * 52})">
    <rect width="256" height="52" fill="${colors[i]}"/>
    <rect x="3" y="3" width="250" height="46" rx="3" fill="none" stroke="#d7b76c" stroke-width="2"/>
    <text x="128" y="28" fill="#fff1cd" font-size="25" text-anchor="middle">${name}</text>
    <text x="128" y="43" fill="#d5e0cb" font-size="11" text-anchor="middle">창고 전환 주거 · 0${i + 1}</text></g>`).join('');
  const numbers = [21, 23, 25].map((n, i) => `<g transform="translate(${i * 84} 160)">
    <rect width="80" height="32" rx="3" fill="${colors[i]}"/>
    <rect x="2" y="2" width="76" height="28" rx="2" fill="none" stroke="#e9d8a8"/>
    <text x="40" y="24" font-size="25" text-anchor="middle" fill="#fff1cd">${n}-3</text></g>`).join('');
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif">${labels}${numbers}
    <rect x="0" y="198" width="128" height="28" fill="#f0e2bc"/>
    <text x="64" y="218" font-size="18" fill="#31544c" text-anchor="middle">입주민 전용</text>
    <rect x="128" y="198" width="128" height="28" fill="#d7e3c2"/>
    <text x="192" y="218" font-size="18" fill="#31544c" text-anchor="middle">분리수거</text>
    <text x="40" y="248" font-size="17" fill="#4d574b" text-anchor="middle">우편함</text>
    <text x="168" y="248" font-size="17" fill="#31544c" text-anchor="middle">관리실 · 출입문</text>
    </g></svg>`;
  return [await drawing(atlas, 256, 256), await woodTexture('oak', { size: 128, marks: false })];
}
