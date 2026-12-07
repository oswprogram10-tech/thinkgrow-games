import { drawing, woodTexture } from '../../style.mjs';

// Every house uses the same small sign atlas and the same bench/mailbox timber.
export async function bundleTextures() {
  const subtitles = ['두 현관 연결 날개', '상하 분리 생활부', '공용 중심 홀'];
  const titles = subtitles.map((subtitle, i) => {
    const y = i * 56;
    return `<rect x="1" y="${y + 1}" width="254" height="54" rx="4" fill="#234e4b"/>` +
      `<rect x="4" y="${y + 4}" width="248" height="48" rx="3" fill="none" stroke="#d8bc76" stroke-width="2"/>` +
      `<text x="128" y="${y + 25}" text-anchor="middle" font-size="21" fill="#fff1cd">다세대 가족 단독주택</text>` +
      `<text x="128" y="${y + 45}" text-anchor="middle" font-size="16" fill="#e2d7b4">${subtitle}</text>`;
  }).join('');
  const numbers = [1, 2, 3].map((n, i) => `<rect x="${i * 84}" y="168" width="84" height="36" rx="4" fill="#234e4b"/>` +
    `<text x="${i * 84 + 42}" y="194" text-anchor="middle" font-size="25" fill="#fff1cd">12-${n}</text>`).join('');
  const labels = `<rect y="206" width="256" height="50" fill="#f2ead6"/>` +
    `<text x="43" y="227" text-anchor="middle" font-size="18" fill="#254b45">우편함</text>` +
    `<text x="128" y="227" text-anchor="middle" font-size="18" fill="#254b45">분리배출</text>` +
    `<text x="214" y="227" text-anchor="middle" font-size="18" fill="#254b45">사랑채</text>` +
    `<text x="43" y="250" text-anchor="middle" font-size="18" fill="#254b45">1층</text>` +
    `<text x="128" y="250" text-anchor="middle" font-size="18" fill="#254b45">2층</text>` +
    `<text x="214" y="250" text-anchor="middle" font-size="18" fill="#254b45">가족 현관</text>`;
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei, sans-serif">${titles}${numbers}${labels}</g></svg>`, 256, 256),
    await woodTexture('oak', { size: 128, seed: 447, marks: false }),
  ];
}
