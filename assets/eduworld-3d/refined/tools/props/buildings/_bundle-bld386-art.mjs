import { drawing } from '../../style.mjs';

const designs = [
  { bg: '#274a3e', edge: '#d9c38b', title: '시네마테크', sub: '독립영화 · 필름 아카이브' },
  { bg: '#26384a', edge: '#df9d73', title: '시네마테크', sub: '다시 만나는 명작관' },
  { bg: '#554128', edge: '#efd293', title: '대형화면 특별관', sub: '선명한 몰입 · 4K 상영' },
  { bg: '#542f3b', edge: '#efbd80', title: '대형화면 특별관', sub: '프리미엄 스크린 · 상영중' },
];

export async function cinemaTextures() {
  const signs = designs.map((s, i) => {
    const y = i * 128;
    return `<g transform="translate(0 ${y})"><rect x="4" y="31" width="504" height="66" rx="7" fill="${s.bg}" stroke="${s.edge}" stroke-width="5"/><path d="M18 38v52M494 38v52" stroke="${s.edge}" stroke-width="3"/><text x="256" y="70" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="30" font-weight="bold" fill="#fff4d8">${s.title}</text><text x="256" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="12" letter-spacing="2" fill="${s.edge}">${s.sub}</text></g>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fff"/>${signs}</svg>`;
  return [await drawing(svg, 512, 512)];
}
