import { drawing, PALETTE, WOODS, woodTexture } from '../../style.mjs';

const hex = (color) => '#' + color.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const text = (value, x, y, size, color = C.navy) => `<text x="${x}" y="${y}" fill="${color}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle">${value}</text>`;
const svg = (body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

let cached;
export function makeTextures() {
  return cached ??= (async () => {
    const names = ['더 샤드', '거킨', '리든홀 빌딩', '홍콩 중국은행 타워'];
    const accents = [C.sky, C.mint, C.butter, C.peach];
    const signs = names.map((name, i) => `<g transform="translate(0 ${i * 64})">
      <rect width="512" height="64" fill="${C.navy}"/>
      <rect x="4" y="4" width="504" height="56" rx="5" fill="none" stroke="${accents[i]}" stroke-width="2"/>
      <path d="M22 48V23l9-11 9 11v25M26 40h10M31 19v27" stroke="${accents[i]}" stroke-width="3" fill="none"/>
      ${text(name, 276, 43, i === 3 ? 33 : 37, C.ivory)}</g>`).join('');

    const cells = [
      ['62-09', '샤드 길'], ['62-10', '거킨 길'], ['62-11', '리든홀 길'], ['62-12', '은행 길'],
      ['안내', '방문 접수'], ['전망대', '10:00–20:00'], ['재활용', '분리 수거'], ['로비', '어서오세요'],
      ['설비실', '직원 출입'], ['층별 안내', '↑ 전망대'], ['우편', 'POST'], ['냉방', '실외기'],
      ['소화전', 'FIRE'], ['자전거', '주차 안내'], ['자동문', '미세요'], ['점검', '환기 설비'],
    ];
    const labels = cells.map(([a, b], i) => {
      const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
      return `<g transform="translate(${x} ${y})"><rect width="64" height="64" fill="${C.ivory}"/>
        <rect x="2" y="2" width="60" height="60" rx="5" stroke="${C.teal}" fill="none" stroke-width="2"/>
        ${text(a, 32, 29, i < 4 ? 17 : 13)}${text(b, 32, 47, 9)}</g>`;
    }).join('');

    return [await drawing(svg(signs, 512, 256), 512, 256),
      await drawing(svg(labels, 256, 256), 256, 256),
      await woodTexture({ ...WOODS.oak, grain: .025 }, { size: 128, seed: 62, marks: false })];
  })();
}
