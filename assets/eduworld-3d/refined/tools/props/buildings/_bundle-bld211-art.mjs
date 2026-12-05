import { drawing, woodTexture, concreteTexture, PALETTE } from '../../style.mjs';

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const rows = [
    ['전기차 충전라운지', '충전하는 동안, 잠깐 쉬어가세요', '#45652f', '#e7d79c', false],
    ['전기차 충전라운지', '급속 충전 · 커피 · 동네 쉼터', '#17644c', '#c4e6b7', false],
    ['자동차 정비공장', '경정비 · 타이어 · 엔진오일', '#28585d', '#ebce80', true],
    ['자동차 정비공장', '종합 정비 · 전기차 점검', '#1d596b', '#c5e0dc', true],
  ];
  const signs = rows.map(([name, sub, bg, accent, garage], i) => `<g transform="translate(0 ${i * 64})">
    <rect x="1" y="1" width="510" height="62" rx="6" fill="${bg}"/>
    <rect x="4" y="4" width="504" height="56" rx="4" fill="none" stroke="${accent}" stroke-width="2"/>
    ${garage ? `<path d="M22 14L37 29M37 14L22 29M25 35L40 50M40 35L25 50" stroke="${accent}" stroke-width="6" stroke-linecap="round"/><path d="M21 13L43 50M40 14L20 50" stroke="${accent}" stroke-width="5"/>`
      : `<rect x="15" y="10" width="35" height="45" rx="7" fill="none" stroke="${accent}" stroke-width="3"/><path d="M35 16L25 33H35L29 48L42 28H33Z" fill="${accent}"/>`}
    <text x="282" y="32" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="29" fill="#fff7df">${name}</text>
    <text x="282" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${accent}">${sub}</text>
  </g>`).join('');
  const names = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256);
  const labels = [
    ['영업중', '#30624c'], ['12-3', '#305c75'], ['충전중', '#25734d'], ['접수', '#9d623c'],
    ['01', '#2e6267'], ['02', '#2e6267'], ['03', '#2e6267'], ['안전제일', '#a16b20'],
    ['커피', '#78553a'], ['분리수거', '#4b7551'], ['직원출입', '#3e5b6b'], ['전기', '#a16b20'],
  ].map(([label, bg], i) => {
    const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
    return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="60" height="60" rx="5" fill="${bg}"/><rect x="5" y="5" width="54" height="54" rx="3" fill="none" stroke="#e9dcae" stroke-width="1.5"/><text x="32" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${label.length > 3 ? 13 : label.length > 2 ? 17 : 26}" fill="#fff4d9">${label}</text></g>`;
  }).join('');
  const controls = `<g transform="translate(0 192)"><rect width="128" height="64" fill="#183f45"/><rect x="7" y="7" width="75" height="40" rx="4" fill="#72b99f"/><path d="M15 36H68M15 28H57M15 20H45" stroke="#d5efd4" stroke-width="4"/><text x="46" y="59" text-anchor="middle" font-family="sans-serif" font-size="9" fill="#e6edc4">74% · 28 kW</text><circle cx="103" cy="21" r="7" fill="#d5c062"/><circle cx="103" cy="43" r="5" fill="#72b99f"/></g>
    <g transform="translate(128 192)"><rect width="64" height="64" fill="#f2ead6"/><path d="M35 5L15 34H30L24 59L49 25H35Z" fill="#43724e"/></g>
    <g transform="translate(192 192)"><rect width="64" height="64" fill="#e9d7ac"/><path d="M10 15H54M10 25H45M10 35H54M10 45H37M10 55H50" stroke="#7d6642" stroke-width="3"/></g>`;
  const small = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f2ead6"/>${labels}${controls}</svg>`, 256, 256);
  cached = [names, small, await woodTexture('oak', { size: 128, marks: false }),
    await concreteTexture(PALETTE.sand, { size: 128, joint: 0.5, seed: 211 })];
  return cached;
}
