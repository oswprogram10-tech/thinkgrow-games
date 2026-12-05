import { drawing, woodTexture } from '../../style.mjs';

export const NAME_RECTS = [[0, 0, 256, 64], [0, 64, 256, 64], [0, 128, 256, 64]];
export const LABEL_RECTS = {
  numbers: [[0, 0, 80, 36], [80, 0, 80, 36], [160, 0, 80, 36]],
  mail: [0, 40, 80, 36], recycling: [80, 40, 88, 36], waste: [168, 40, 88, 36],
  welcome: [0, 80, 128, 36], bamboo: [128, 80, 128, 36], ac: [0, 120, 128, 48],
};

let cached;
export function bundleTextures() {
  return cached ??= (async () => {
    const titles = ['기본 바하이 쿠보', '베란다 바하이 쿠보', '높은 기둥 바하이 쿠보'];
    const inks = ['#245b46', '#254d72', '#813c31'];
    const text = (x, y, value, size, fill = '#fff2cd') =>
      `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}">${value}</text>`;
    const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">` +
      `<rect width="256" height="256" fill="#cfad70"/>` + titles.map((title, i) => {
        const y = i * 64;
        return `<rect x="1" y="${y + 1}" width="254" height="62" rx="4" fill="${inks[i]}"/>` +
          `<rect x="5" y="${y + 5}" width="246" height="54" rx="2" fill="none" stroke="#e9c37a" stroke-width="2"/>` +
          text(128, y + 31, title, i === 2 ? 19 : 21) +
          text(128, y + 49, 'BAHAY KUBO · 필리핀의 집', 10);
      }).join('') +
      `<path d="M0 213h256M0 237h256" stroke="#866034" stroke-width="3"/>` +
      Array.from({ length: 16 }, (_, i) => `<path d="M${i * 18 - 24} 194l60 60m-12-60l-60 60" stroke="#dbc28b" stroke-width="2"/>`).join('') + '</svg>';
    let labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e9d4a3"/>`;
    for (let i = 0; i < 3; i++) {
      labels += `<rect x="${i * 80 + 2}" y="2" width="76" height="32" rx="3" fill="${inks[i]}"/>` + text(i * 80 + 40, 25, `45-${i + 1}`, 22);
    }
    labels += text(40, 65, '우편', 20, '#524329') + text(124, 65, '분리수거', 16, '#315345') + text(212, 65, '일반', 18, '#594333') +
      text(64, 104, '환영합니다', 17, '#315345') + text(192, 104, '대나무 살림집', 16, '#594333') +
      `<rect x="4" y="124" width="120" height="40" rx="3" fill="#eee5c8" stroke="#847a61"/>` +
      text(64, 143, '바람 · ECO', 14, '#45544b') + text(64, 157, 'OUTDOOR UNIT', 7, '#45544b') + '</svg>';
    return Promise.all([
      drawing(signs, 256, 256), drawing(labels, 256, 256),
      woodTexture('pine', { size: 128, marks: false, seed: 445 }),
    ]);
  })();
}
