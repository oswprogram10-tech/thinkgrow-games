import { drawing, woodTexture } from '../../style.mjs';

export const RECTS = {
  names: [[0, 0, 256, 56], [0, 56, 256, 56], [0, 112, 256, 56]],
  numbers: [[0, 168, 84, 28], [84, 168, 84, 28], [168, 168, 88, 28]],
  mail: [0, 196, 84, 24], recycling: [84, 196, 84, 24], entry: [168, 196, 88, 24],
  notice: [0, 220, 128, 36], units: [[128, 220, 42, 36], [170, 220, 42, 36], [212, 220, 44, 36]],
};

let cache;
export async function bundleTextures() {
  if (cache) return cache;
  const subtitles = ['수평 반복', '엇갈린 적층', '모듈 날개와 공용부'];
  const accents = ['#285b49', '#315776', '#8a4934'];
  let art = '<rect width="256" height="256" fill="#f2e8cc"/>';
  for (let i = 0; i < 3; i++) {
    const y = i * 56;
    art += `<rect y="${y}" width="256" height="56" fill="${accents[i]}"/><rect x="3" y="${y + 3}" width="250" height="50" rx="3" fill="none" stroke="#e1c58d" stroke-width="1.5"/><text x="128" y="${y + 21}" text-anchor="middle" font-size="13" fill="#fff1d2">외형에 모듈이 드러나는 주거</text><text x="128" y="${y + 44}" text-anchor="middle" font-size="20" fill="#fff1d2">${subtitles[i]}</text>`;
    art += `<rect x="${i * 84}" y="168" width="84" height="28" fill="${accents[i]}"/><text x="${i * 84 + 42}" y="189" text-anchor="middle" font-size="21" fill="#fff1d2">39-${i + 1}</text>`;
  }
  for (const [x, text] of [[0, '우편함'], [84, '분리수거'], [168, '공동현관']]) {
    art += `<text x="${x + 42}" y="213" text-anchor="middle" font-size="16" fill="#315d50">${text}</text>`;
  }
  art += '<rect x="3" y="223" width="122" height="30" rx="2" fill="#e9d9b5" stroke="#8b7354"/><text x="64" y="237" text-anchor="middle" font-size="12" fill="#38574c">우리 동네 소식</text><path d="M13 245h23m10 0h27m10 0h29" stroke="#9a7c58" stroke-width="3"/>';
  for (let i = 0; i < 3; i++) {
    art += `<rect x="${128 + i * 42}" y="220" width="${i === 2 ? 44 : 42}" height="36" fill="${accents[i]}"/><text x="${149 + i * 42}" y="245" text-anchor="middle" font-size="22" fill="#fff1d2">${String(i + 1).padStart(2, '0')}</text>`;
  }
  cache = [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${art}</g></svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false, seed: 459 }),
  ];
  return cache;
}
