// Shared textures: every model embeds the same six small images.
import { PALETTE as P, woodTexture, tileTexture, brickTexture, drawing } from '../../style.mjs';

const css = c => `rgb(${c.join(',')})`;
const text = (x, y, size, label, color = P.navy) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${css(color)}">${label}</text>`;

export async function workshopTextures() {
  const signs = [
    ['염색체험관', '천연의 색으로 물들이는 하루', P.navy],
    ['염색체험관', '천연 염색 · 색과 무늬 교실', P.teal],
    ['한지공예관', '우리 종이로 만드는 작은 예술', P.clay],
    ['한지공예관', '한지 뜨기 · 종이 공예 교실', P.navy],
  ];
  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">` +
    signs.map(([title, sub, color], i) => {
      const y = i * 64;
      return `<g transform="translate(0,${y})"><rect width="256" height="64" fill="${css(color)}"/>` +
        `<rect x="4" y="4" width="248" height="56" rx="4" fill="none" stroke="${css(P.ivory)}" stroke-width="2"/>` +
        `<g stroke="${css(P.ivory)}" stroke-width="6" stroke-linecap="round"><path d="M26 18L53 45M53 18L26 45"/></g>` +
        `<path d="M22 18L31 11L38 20L29 28ZM45 13L56 22L48 31L39 22Z" fill="${css(P.butter)}"/>` +
        text(153, 35, 31, title, P.ivory) + text(153, 53, 8.8, sub, P.ivory) + '</g>';
    }).join('') + '</svg>';
  const labels = [
    ['영업중', '어서오세요'], ['체험 안내', '함께 만들어요'], ['12-6', '염색체험관'], ['12-7', '염색체험관'],
    ['14-2', '한지공예관'], ['14-3', '한지공예관'], ['분리수거', '깨끗한 동네'], ['천연 염색', '쪽 · 치자 · 꼭두서니'],
    ['한지 교실', '닥나무로 만든 종이'], ['01', '체험 작업대'], ['02', '건조 · 마무리'], ['물감 · 도구', '함께 정리해요'],
    ['체험 예약', '10:00 - 18:00'], ['손 씻는 곳', '깨끗하게 사용해요'], ['종이 보관', '차곡차곡 한 장씩'], ['도구 반납', '다음 친구를 위해'],
  ];
  const labelsSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">` +
    labels.map(([a, b], i) => {
      const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
      return `<g transform="translate(${x},${y})"><rect width="64" height="64" fill="${css(P.ivory)}"/>` +
        `<rect x="3" y="3" width="58" height="58" rx="4" fill="none" stroke="${css(P.teal)}" stroke-width="2"/>` +
        text(32, 30, a.length <= 2 ? 27 : a.length <= 4 ? 15 : 12, a) + text(32, 47, 6.6, b) + '</g>';
    }).join('') + '</svg>';
  // The upper four cells are dyed cloth; the lower four are hanji decorations.
  const craftSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">` +
    [P.navy, P.teal, P.clay, P.blush].map((c, i) => {
      const x = i * 64;
      return `<g transform="translate(${x},0)"><rect width="64" height="128" fill="${css(c)}"/>` +
        `<path d="M3 9H61M3 119H61" fill="none" stroke="${css(P.cream)}" stroke-width="2"/>` +
        [28, 64, 100].map(y => `<path d="M32 ${y - 12}L44 ${y}L32 ${y + 12}L20 ${y}Z" fill="none" stroke="${css(P.ivory)}" stroke-width="3"/><circle cx="32" cy="${y}" r="3" fill="${css(P.butter)}"/>`).join('') + '</g>';
    }).join('') +
    [P.cream, P.peach, P.sky, P.lilac].map((c, i) => {
      const x = i * 64;
      return `<g transform="translate(${x},128)"><rect width="64" height="128" fill="${css(c)}"/>` +
        `<rect x="5" y="5" width="54" height="118" fill="none" stroke="${css(P.brass)}" stroke-width="2"/>` +
        [28, 64, 100].map(y => `<g transform="translate(32,${y})"><path d="M0 -12L6 -5L13 0L6 5L0 12L-6 5L-13 0L-6 -5Z" fill="${css(i % 2 ? P.teal : P.clay)}"/><circle r="4" fill="${css(P.butter)}"/></g>`).join('') + '</g>';
    }).join('') + '</svg>';
  return [
    await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(P.sand, { size: 128, count: 4, grout: P.cream }),
    await drawing(sign, 256, 256),
    await drawing(labelsSvg, 256, 256),
    await drawing(craftSvg, 256, 256),
    await brickTexture(P.clay, { size: 128, rows: 8, mortar: P.cream }),
  ];
}
