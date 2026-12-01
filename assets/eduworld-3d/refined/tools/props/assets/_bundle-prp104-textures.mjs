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
    atlas += `<g transform="translate(${x},0)"><text x="85.3" y="19" text-anchor="middle" font-size="10" fill="#9c865c">${labels[c]}</text><text x="85.3" y="153" text-anchor="middle" font-size="8" letter-spacing="1" fill="#a18e67">한 걸음 더</text>`;
    if (c === 0) {
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, x0 = 85.3 + Math.cos(a) * 65, y0 = 85.3 + Math.sin(a) * 65, x1 = 85.3 + Math.cos(a) * (i % 4 ? 61 : 58), y1 = 85.3 + Math.sin(a) * (i % 4 ? 61 : 58); atlas += `<path d="M${x0},${y0}L${x1},${y1}" stroke="#a99770" stroke-width="1"/>`; }
    }
    atlas += `</g><g transform="translate(${x},170.6667)"><circle cx="85.3" cy="85.3" r="73" fill="none" stroke="#eee5d1" stroke-width="1"/><text x="85.3" y="105" text-anchor="middle" font-size="12" fill="#8f7b55">${words[c]}</text><text x="85.3" y="125" text-anchor="middle" font-size="8" letter-spacing="2" fill="#9d8c6b">우리의 성장</text><path d="M43 94Q22 61 47 43M128 94Q149 61 124 43" fill="none" stroke="#b7a47d" stroke-width="1.4"/>`;
    for (let i = 0; i < 5; i++) atlas += `<ellipse cx="${37 - Math.sin(i) * 3}" cy="${52 + i * 8}" rx="3.4" ry="1.6" transform="rotate(32 37 ${52 + i * 8})" fill="#c0b08d"/><ellipse cx="${134 + Math.sin(i) * 3}" cy="${52 + i * 8}" rx="3.4" ry="1.6" transform="rotate(-32 134 ${52 + i * 8})" fill="#c0b08d"/>`;
    atlas += `</g>`;
  }
  // Shared neutral botanical prints occupy the atlas's otherwise unused row.
  // Original green material factors supply every leaf and needle's actual hue.
  let needles = '', leaves = '', grass = '';
  for (let i = 0; i < 24; i++) {
    const x = 7 + (i * 29) % 158, y = 7 + (i * 43) % 155;
    needles += `<path d="M${x - 4} ${y + 7}L${x} ${y - 7}L${x + 4} ${y + 7}M${x} ${y - 7}V${y + 9}"/>`;
    leaves += `<path d="M${x - 5} ${y + 3}Q${x - 7} ${y - 6} ${x + 5} ${y - 4}Q${x + 7} ${y + 5} ${x - 5} ${y + 3}M${x - 4} ${y + 2}L${x + 4} ${y - 3}"/>`;
    grass += `<path d="M${x} ${y + 4}l-3 -6m3 6v-9m0 9l4 -5"/>`;
  }
  atlas += `<g transform="translate(0,341.3333)" fill="none" stroke="#e4ece6" stroke-width=".85" stroke-linecap="round">${needles}</g><g transform="translate(170.6667,341.3333)" fill="none" stroke="#e6eee5" stroke-width=".9">${leaves}</g><g transform="translate(341.3333,341.3333)" fill="none" stroke="#e7eee2" stroke-width=".9">${grass}</g>`;
  const labelSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="white"/><g font-family="WenQuanYi Zen Hei">${atlas}</g></svg>`;
  let contours = '';
  for (let j = 1; j <= 6; j++) {
    let d = '';
    for (let i = 0; i < profile.length; i++) { const [x, y] = profile[i]; d += `${i ? 'L' : 'M'}${(x + 7) / 14 * 512},${256 - (y * (.11 + .115 * j) - .04) / 4.0693 * 256}`; }
    contours += `<path d="${d}" stroke-width="${j % 3 === 0 ? 1.05 : .75}"/>`;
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
