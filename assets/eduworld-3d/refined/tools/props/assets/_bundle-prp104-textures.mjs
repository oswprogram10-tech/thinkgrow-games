import { PALETTE, paintTexture, woodTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

let cache;
export async function sharedTextures(profile) {
  if (cache) return cache;
  // Neutral microstructure modulates each original's own linear vertex colour,
  // retained as its material factor. It never substitutes a sibling's palette.
  const neutral = [255, 255, 255];
  const labels = ['탐구상', '협동상', '독서상'], words = ['호기심을 따라', '함께라서 더 멀리', '책과 함께 자라요'];
  let atlas = '';
  for (let c = 0; c < 3; c++) {
    const x = c * 170.6667;
    atlas += `<g transform="translate(${x},0)"><text x="85.3" y="24" text-anchor="middle" font-size="12" fill="#9c865c">${labels[c]}</text><text x="85.3" y="151" text-anchor="middle" font-size="9" letter-spacing="1" fill="#a18e67">한 걸음 더</text>`;
    if (c === 0) {
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, x0 = 85.3 + Math.cos(a) * 65, y0 = 85.3 + Math.sin(a) * 65, x1 = 85.3 + Math.cos(a) * (i % 4 ? 61 : 58), y1 = 85.3 + Math.sin(a) * (i % 4 ? 61 : 58); atlas += `<path d="M${x0},${y0}L${x1},${y1}" stroke="#a99770" stroke-width="1"/>`; }
    }
    atlas += `</g><g transform="translate(${x},170.6667)"><circle cx="85.3" cy="85.3" r="73" fill="none" stroke="#eee5d1" stroke-width="1"/><text x="85.3" y="105" text-anchor="middle" font-size="12" fill="#8f7b55">${words[c]}</text><text x="85.3" y="125" text-anchor="middle" font-size="8" letter-spacing="2" fill="#9d8c6b">우리의 성장</text><path d="M43 94Q22 61 47 43M128 94Q149 61 124 43" fill="none" stroke="#b7a47d" stroke-width="1.4"/>`;
    for (let i = 0; i < 5; i++) atlas += `<ellipse cx="${37 - Math.sin(i) * 3}" cy="${52 + i * 8}" rx="3.4" ry="1.6" transform="rotate(32 37 ${52 + i * 8})" fill="#c0b08d"/><ellipse cx="${134 + Math.sin(i) * 3}" cy="${52 + i * 8}" rx="3.4" ry="1.6" transform="rotate(-32 134 ${52 + i * 8})" fill="#c0b08d"/>`;
    atlas += `</g>`;
  }
  const labelSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="white"/><g font-family="WenQuanYi Zen Hei">${atlas}</g></svg>`;
  let contours = '';
  for (let j = 1; j <= 6; j++) {
    let d = '';
    for (let i = 0; i < profile.length; i++) { const [x, y] = profile[i]; d += `${i ? 'L' : 'M'}${(x + 7) / 14 * 512},${256 - (y * (.11 + .115 * j) - .04) / 4.0693 * 256}`; }
    contours += `<path d="${d}"/>`;
  }
  const contourSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="white"/><g fill="none" stroke="#e4ecee" stroke-width="1.1" stroke-linejoin="round">${contours}</g><g fill="#edf0f0">${Array.from({ length: 80 }, (_, i) => `<ellipse cx="${(i * 71.29) % 512}" cy="${70 + (i * 41.83) % 180}" rx="${.3 + i % 3 * .25}" ry=".5"/>`).join('')}</g></svg>`;
  cache = [
    await paintTexture(neutral, { seed: 104, size: 128, chips: 1 }),
    await woodTexture({ base: neutral, grain: .035 }, { seed: 104, size: 128, marks: false }),
    await fabricTexture(neutral, { seed: 104, size: 128 }),
    await metalTexture(neutral, { seed: 104, size: 128 }),
    await drawing(labelSvg, 512, 512),
    await drawing(contourSvg, 512, 256),
  ];
  return cache;
}
