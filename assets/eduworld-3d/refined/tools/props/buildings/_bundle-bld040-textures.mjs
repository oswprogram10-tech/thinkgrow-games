import { drawing, woodTexture } from '../../style.mjs';

export const NAMES = [
  '수출 목재포장 제작소',
  '산업용 세척 공장',
  '산업 세탁 공장',
  '의약품 원료 합성 공장',
];

const COLORS = ['#397d89', '#347b91', '#b86653', '#766dac'];
const SUBTITLES = ['목재 · 포장 · 출하', '세척 · 순환 · 품질관리', '세탁 · 건조 · 다림질', '합성 · 정제 · 안전관리'];
const ICONS = [
  '<path d="M23 18 32 13l9 5v12l-9 5-9-5Z M23 18l9 5 9-5M32 23v12" fill="none" stroke="#fff8e7" stroke-width="2" stroke-linejoin="round"/>',
  '<path d="M32 13c-4 8-11 14-11 21a11 11 0 0 0 22 0c0-7-7-13-11-21Z" fill="none" stroke="#fff8e7" stroke-width="2.5"/><path d="M26 34q0 5 5 6" fill="none" stroke="#f0dea0" stroke-width="2"/>',
  '<path d="M21 18h22v26H21zM25 13v8m14-8v8M25 27h4m5 0h4m-13 6h4m5 0h4" fill="none" stroke="#fff8e7" stroke-width="2" stroke-linecap="round"/>',
  '<path d="M29 13h6m-4 0v10L20 40q-2 4 3 4h18q5 0 3-4L33 23V13M25 35h18" fill="none" stroke="#fff8e7" stroke-width="2" stroke-linejoin="round"/>',
];

let shared;
export async function bundleTextures() {
  shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei, sans-serif">${NAMES.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${COLORS[i]}"/><path d="M5 5h502v54H5z" fill="none" stroke="#fff4dc" stroke-width="2"/><rect x="11" y="12" width="40" height="40" rx="8" fill="#f2dea8"/>${ICONS[i]}<text x="282" y="37" fill="#fffaf0" font-size="37" font-weight="bold" text-anchor="middle">${name}</text><text x="282" y="55" fill="#f5df9f" font-size="10" text-anchor="middle">${SUBTITLES[i]}</text></g>`).join('')}</svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei, sans-serif">${[
      '안전제일', '가동중', '원료', '출하', '12-95', '12-96', '12-97', '12-98',
      '세척중', '세탁중', '보호구', '품질검사', '재활용', '주의', '작업중', '완료',
    ].map((text, i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})"><rect x="2" y="2" width="60" height="60" rx="6" fill="${i % 4 === 0 ? '#f2dea8' : '#fffaf0'}" stroke="${COLORS[Math.floor(i / 4)]}" stroke-width="2"/><path d="M9 12h46M9 52h46" stroke="#b2d7cf" stroke-width="2"/><text x="32" y="37" fill="#405862" font-size="${text.length > 3 ? 13 : 16}" font-weight="bold" text-anchor="middle">${text}</text></g>`).join('')}</svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 440, marks: false }),
  ]);
  return shared;
}
