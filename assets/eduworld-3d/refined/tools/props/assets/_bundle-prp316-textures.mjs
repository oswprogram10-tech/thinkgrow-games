import { paintTexture, metalTexture, drawing, PALETTE } from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
const ink = rgb(PALETTE.charcoal), faint = rgb(PALETTE.warmGrey);
const text = (s, x, y, size = 23, fill = ink, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;
let cache;

// Identical texture payloads are shared by all three variants. White backgrounds
// are multiplied by that original's ivory or paint, never by a sibling's colour.
export function sharedTextures() {
  return cache ??= (async () => {
    const tiles = [];
    const tile = (index, body) => tiles.push(`<g transform="translate(${(index % 4) * 128} ${Math.floor(index / 4) * 128})">${body}</g>`);
    const names = [['태양', 'SUN'], ['지구', 'EARTH'], ['달', 'MOON']];
    names.forEach(([ko, en], i) => tile(i,
      `<rect x="3" y="7" width="122" height="114" rx="14" fill="white" stroke="${faint}" stroke-width="2"/>` +
      text(ko, 64, 65, 37) + text(en, 64, 97, 17, faint, 'letter-spacing="2"'),
    ));
    tile(3, `<circle cx="64" cy="64" r="46" fill="white" stroke="${faint}" stroke-width="7"/><path d="M37 64h54M64 37v54" stroke="${ink}" stroke-width="9" stroke-linecap="round"/>`);
    tile(4, text('일식', 64, 57, 35) + text('태양 · 달 · 지구', 64, 92, 15));
    tile(5, text('월식', 64, 57, 35) + text('태양 · 지구 · 달', 64, 92, 15));
    tile(6, text('달의 궤도', 64, 55, 26) + text('기울기 관찰', 64, 89, 19));
    tile(7, text('과학 교구', 64, 43, 24) + text('천체 관찰', 64, 75, 20) + text('EDU • 316', 64, 103, 15, faint));
    tile(8, text('고정', 64, 55, 26) + text('잠금 링', 64, 87, 20, faint));
    tile(9, `<path d="M11 70h106" stroke="${faint}" stroke-width="2"/>` + Array.from({ length: 15 }, (_, i) => `<path d="M${15 + i * 7} 70v${i % 7 === 0 ? -20 : -10}" stroke="${faint}" stroke-width="2"/>`).join(''));
    tile(10, text('조심히 다뤄요', 64, 59, 20) + text('사용 후 제자리에', 64, 89, 15, faint));
    tile(11, `<path d="M14 61h99M21 75h85" stroke="${faint}" stroke-width="2"/>` + text('316', 64, 43, 18, faint));
    tile(12, text('01', 64, 70, 38));
    tile(13, text('02', 64, 70, 38));
    tile(14, text('03', 64, 70, 38));
    tile(15, text('관찰해요', 64, 66, 23) + text('SCIENCE', 64, 94, 14, faint));
    const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="white"/>${tiles.join('')}</svg>`;
    const titles = [
      ['일식 · 월식 정렬 모형', '일식  |  태양 · 달 · 지구'],
      ['일식 · 월식 정렬 모형', '월식  |  태양 · 지구 · 달'],
      ['일식 · 월식 정렬 모형', '달의 궤도와 기울기'],
      ['천체 관찰 교구', '과학실  •  사용 후 제자리에'],
    ];
    const titleSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="white"/>` +
      titles.map(([title, sub], i) => `<g transform="translate(0 ${i * 64})"><rect x="2" y="3" width="508" height="58" rx="10" fill="white" stroke="${faint}" stroke-width="2"/>${text(title, 256, 31, 29, ink, 'font-weight="600"')}${text(sub, 256, 53, 15, faint)}</g>`).join('') + '</svg>';
    return [
      await paintTexture([255, 255, 255], { seed: 316, size: 128, chips: 1 }),
      await metalTexture([255, 255, 255], { seed: 316, size: 128 }),
      await drawing(atlas, 512, 512),
      await drawing(titleSvg, 512, 256),
    ];
  })();
}

export function atlasUV(part, tile) {
  const x = tile % 4, y = Math.floor(tile / 4);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (x * 128 + 1 + part.uvs[i] * 126) / 512;
    part.uvs[i + 1] = (y * 128 + 1 + part.uvs[i + 1] * 126) / 512;
  }
  return part;
}

export function titleUV(part, row) {
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (1 + part.uvs[i] * 510) / 512;
    part.uvs[i + 1] = (row * 64 + 1 + part.uvs[i + 1] * 62) / 256;
  }
  return part;
}
