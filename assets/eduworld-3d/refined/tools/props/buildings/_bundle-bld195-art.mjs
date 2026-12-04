import { PALETTE, drawing, roofTexture, woodTexture } from '../../style.mjs';

const font = 'WenQuanYi Zen Hei, sans-serif';
const signs = [
  ['청소용품점', '우리 동네 생활 · 위생용품', '#28584e'],
  ['청소용품점', '깨끗한 하루 · 생활용품', '#344a64'],
  ['도자기·그릇가게', '손으로 빚은 일상의 그릇', '#855544'],
  ['도자기·그릇가게', '따뜻한 식탁 · 우리 그릇', '#366457'],
];
const labels = [
  ['영업중   09:00 — 19:00', '#f2ead6', '#28584e'],
  ['12-8', '#344a64', '#f2ead6'],
  ['12-9', '#855544', '#f2ead6'],
  ['생활 · 위생    정리용품', '#f0dea0', '#344a64'],
  ['도자기 · 그릇    생활자기', '#f2c4aa', '#855544'],
  ['분리수거', '#b2decd', '#28584e'],
  ['창고 · 배달', '#f2ead6', '#344a64'],
  ['손빚은 그릇', '#f2ead6', '#855544'],
];

let cached;
export async function bundleTextures() {
  cached ??= Promise.all([
    roofTexture(PALETTE.white, { size: 256, rows: 6, seed: 195 }),
    woodTexture('oak', { size: 128, seed: 195, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${signs.map(([name, sub, bg], i) =>
      `<g transform="translate(0 ${i * 64})"><rect width="256" height="64" fill="${bg}"/><rect x="3" y="3" width="250" height="58" rx="3" fill="none" stroke="#ceb070" stroke-width="2"/><text x="128" y="32" font-family="${font}" font-size="${i < 2 ? 31 : 25}" text-anchor="middle" fill="#f8f4e8">${name}</text><text x="128" y="51" font-family="${font}" font-size="11" text-anchor="middle" fill="#f0dea0">${sub}</text></g>`
    ).join('')}</svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels.map(([text, bg, fg], i) =>
      `<g transform="translate(0 ${i * 32})"><rect width="256" height="32" fill="${bg}"/><rect x="3" y="3" width="250" height="26" rx="2" fill="none" stroke="${fg}" stroke-width="1"/><text x="128" y="23" font-family="${font}" font-size="${i === 1 || i === 2 ? 24 : 19}" text-anchor="middle" fill="${fg}">${text}</text></g>`
    ).join('')}</svg>`, 256, 256),
  ]);
  return cached;
}
