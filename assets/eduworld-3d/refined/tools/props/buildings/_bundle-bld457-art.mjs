import { drawing, woodTexture } from '../../style.mjs';

export const RECTS = {
  names: [[0, 0, 256, 44], [0, 44, 256, 44], [0, 88, 256, 44]],
  numbers: [[0, 132, 84, 30], [84, 132, 84, 30], [168, 132, 84, 30]],
  mail: [0, 164, 84, 28], recycling: [84, 164, 84, 28], entry: [168, 164, 84, 28],
  notice: [0, 194, 128, 62], towers: [[128, 194, 64, 62], [192, 194, 64, 62]],
};

let cache;
export async function bundleTextures() {
  if (cache) return cache;
  const titles = ['공통 포디움', '공유 저층 연결부', '스카이브리지'];
  const accents = ['#27584c', '#345b7a', '#8a4933'];
  let art = '<rect width="256" height="256" fill="#f2e8cc"/>';
  for (let i = 0; i < 3; i++) {
    const y = i * 44;
    art += `<rect y="${y}" width="256" height="44" fill="${accents[i]}"/><rect x="3" y="${y + 3}" width="250" height="38" rx="3" fill="none" stroke="#e1c58d" stroke-width="1.5"/><text x="128" y="${y + 20}" text-anchor="middle" font-size="17" fill="#fff3d7">연결된 복수 타워 주거</text><text x="128" y="${y + 35}" text-anchor="middle" font-size="13" fill="#f0d9a8">${titles[i]}</text>`;
    art += `<rect x="${i * 84}" y="132" width="84" height="30" fill="${accents[i]}"/><text x="${i * 84 + 42}" y="154" text-anchor="middle" font-size="22" fill="#fff3d7">22-${i + 1}</text>`;
  }
  for (const [x, text] of [[0, '우편함'], [84, '분리수거'], [168, '공동현관']]) {
    art += `<text x="${x + 42}" y="184" text-anchor="middle" font-size="17" fill="#315d50">${text}</text>`;
  }
  art += '<rect x="4" y="198" width="120" height="54" rx="3" fill="#e9d9b5" stroke="#8b7354"/><text x="64" y="215" text-anchor="middle" font-size="14" fill="#38574c">우리 동네 소식</text><rect x="13" y="224" width="26" height="20" fill="#faf3dd"/><rect x="46" y="224" width="26" height="20" fill="#c4dccc"/><rect x="79" y="224" width="30" height="20" fill="#e5b8a2"/>';
  for (let i = 0; i < 2; i++) {
    art += `<rect x="${128 + i * 64}" y="194" width="64" height="62" fill="#315d50"/><text x="${160 + i * 64}" y="222" text-anchor="middle" font-size="24" fill="#fff0cb">${101 + i}</text><text x="${160 + i * 64}" y="245" text-anchor="middle" font-size="17" fill="#fff0cb">동</text>`;
  }
  cache = [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${art}</g></svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false, seed: 457 }),
  ];
  return cache;
}
