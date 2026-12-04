import { PALETTE, drawing, woodTexture, concreteTexture } from '../../style.mjs';

export const NAMES = ['산업용 금형 제작소', '산업용 3D프린팅 센터', '비파괴검사 시험동', '산업 교정 시험소'];
export const ACCENTS = [PALETTE.teal, PALETTE.clay, PALETTE.sky, PALETTE.lilac];
const COLORS = ['#477d86', '#a76c51', '#537c9c', '#78739b'];
let shared;

export async function bundleTextures() {
  shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${NAMES.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${COLORS[i]}"/><rect x="5" y="5" width="502" height="54" rx="5" fill="none" stroke="#f8f4e8" stroke-width="2"/><text x="256" y="34" fill="#fffaf0" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" text-anchor="middle">${name}</text><text x="256" y="53" fill="#f0dea0" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle">${['정밀 가공 · 금형 설계', '적층 제조 · 시제품 제작', '초음파 검사 · 품질 관리', '정밀 측정 · 기기 교정'][i]}</text></g>`).join('')}</svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${['안전제일', '가동중', '91-1', '92-1', '93-1', '94-1', '정밀가공', '출력중', '검사실', '교정실', '소화기', '정리정돈', '재활용', '출하검사', '정밀기기', '영업중'].map((text, i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})"><rect x="1" y="1" width="62" height="62" rx="5" fill="${i === 0 || i === 14 ? '#f0dea0' : '#f8f4e8'}" stroke="#78969a" stroke-width="2"/><path d="M11 15h42M11 49h42" stroke="#b2decd" stroke-width="3"/><text x="32" y="37" fill="#465b66" font-family="WenQuanYi Zen Hei" font-size="${text.length > 3 ? 12 : 15}" font-weight="bold" text-anchor="middle">${text}</text></g>`).join('')}</svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 390, marks: false }),
    concreteTexture(PALETTE.sand, { size: 128, seed: 391, joint: 1 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f8f4e8"/>${[0, 1, 2, 3].map(i => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})"><rect x="3" y="3" width="122" height="122" rx="7" fill="#5c708c"/><rect x="10" y="12" width="108" height="79" rx="3" fill="#b2decd"/><path d="M18 72h93M18 53h93M18 34h93M35 20v62M60 20v62M85 20v62" stroke="#78b2b0" stroke-width="1"/><path d="${['M18 70L36 70L45 27L53 70L74 70L85 40L91 70L110 70', 'M24 66L60 30L98 50L63 83Z M24 66V34L60 13L98 32V50M60 30V13', 'M18 70Q35 17 50 61T80 41T110 68', 'M24 68H103M36 32H92M67 23V77'][i]}" fill="none" stroke="#465b66" stroke-width="3"/><text x="64" y="108" text-anchor="middle" fill="#fffaf0" font-family="WenQuanYi Zen Hei" font-size="11">${['CNC 01', '3D PRINT', 'UT SCAN', '0.001 mm'][i]}</text></g>`).join('')}</svg>`, 256, 256),
  ]);
  return shared;
}
