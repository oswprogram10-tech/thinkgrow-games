import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei, sans-serif"';
const text = (x, y, value, size = 18, color = '#fff9e5', anchor = 'middle') =>
  `<text x="${x}" y="${y}" ${font} font-size="${size}" fill="${color}" text-anchor="${anchor}">${value}</text>`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

let cached;
export function bundleTextures() {
  return cached ||= Promise.all([
    drawing(svg(512, 192, [
      ['지상 지하철역사', 'SUBWAY STATION', '#205b50', '1'],
      ['고가 도시철도역사', 'URBAN RAIL STATION', '#243e60', '2'],
      ['고가 도시철도역사', 'URBAN RAIL · TRANSFER', '#216d67', '2'],
    ].map(([name, english, color, line], i) => {
      const y = i * 64;
      return rect(0, y, 512, 64, color) + rect(3, y + 3, 506, 58, 'none', 'stroke="#e4d4a3" stroke-width="2"') +
        circle(37, y + 32, 20, '#f6e7bf') + text(37, y + 41, line, 26, color) +
        text(277, y + 30, name, 26) + text(277, y + 51, english, 12, '#e3dbb4');
    }).join('')), 512, 192),
    drawing(svg(256, 256, [
      [['지하철', 'SUBWAY'], ['도시철도', 'METRO']],
      [['출입구 1', 'ENTRANCE'], ['환승 안내', 'TRANSFER']],
      [['승차권', 'TICKETS'], ['고객 안내', 'INFORMATION']],
      [['역무실', 'STAFF'], ['시설 관리', 'SERVICE']],
      [['일반 쓰레기', 'WASTE'], ['재활용', 'RECYCLE']],
      [['101', '지하철역'], ['201', '도시철도역']],
      [['202', '환승역'], ['열차 안내', 'RAIL GUIDE']],
      [['안전한 계단', 'WATCH YOUR STEP'], ['비상구', 'EMERGENCY EXIT']],
    ].map((row, r) => row.map(([ko, en], c) => {
      const x = c * 128, y = r * 32;
      return rect(x, y, 128, 32, r === 5 || r === 6 && c === 0 ? '#f7eccb' : '#23584f') +
        text(x + 64, y + 18, ko, r === 5 || r === 6 && c === 0 ? 19 : 15, r === 5 || r === 6 && c === 0 ? '#244e46' : '#fff6db') +
        text(x + 64, y + 28, en, 6, r === 5 || r === 6 && c === 0 ? '#244e46' : '#d7e5d3');
    }).join('')).join('')), 256, 256),
    drawing(svg(256, 256,
      rect(0, 0, 256, 256, '#f6efd9') +
      rect(4, 4, 120, 24, '#275b52') + text(64, 21, '도시철도 노선도', 12) +
      '<path d="M18 108 L18 65 L54 65 L54 43 L107 43 M39 116 L39 91 L105 91 L105 54" fill="none" stroke="#286f67" stroke-width="5"/>' +
      '<path d="M18 83 L80 83 L80 119" fill="none" stroke="#b17e35" stroke-width="4"/>' +
      [18, 39, 58, 80, 105].map((x, i) => circle(x, i % 2 ? 91 : 83, i === 1 ? 5 : 3, '#fff9dd', 'stroke="#255b50" stroke-width="1.5"')).join('') +
      text(64, 137, '출발 시각 안내', 11, '#28554d') +
      [0, 1, 2, 3].map(i => rect(8, 147 + 23 * i, 112, 19, i % 2 ? '#e1e4cd' : '#fff9e6') +
        text(16, 161 + 23 * i, `0${6 + i}:1${i}`, 11, '#28554d', 'start') + text(90, 161 + 23 * i, i % 2 ? '환승' : '시청', 11, '#28554d')).join('') +
      rect(132, 4, 120, 121, '#264a54') + text(192, 21, '승차권 발매', 14) +
      rect(140, 29, 104, 50, '#a3d1c7') + text(192, 47, '도착역 선택', 11, '#244d49') +
      [0, 1, 2].map(i => rect(145 + i * 32, 56, 26, 15, ['#e9db9b', '#f0e8d5', '#daab82'][i])).join('') +
      rect(142, 87, 100, 20, '#f3e8bf') + text(192, 102, '교통카드', 11, '#24544c') +
      rect(132, 133, 120, 119, '#eadbb4') + text(192, 152, '우리 동네 철도', 12, '#2c5c51') +
      '<path d="M141 223 Q164 167 184 207 T242 179" fill="none" stroke="#45876f" stroke-width="8"/>' +
      rect(167, 168, 55, 33, '#e9f2dc', 'rx="5" stroke="#2c6558" stroke-width="3"') +
      rect(174, 175, 17, 11, '#66a79b') + rect(197, 175, 17, 11, '#66a79b') +
      circle(179, 201, 4, '#304b47') + circle(210, 201, 4, '#304b47') + text(192, 244, '함께 타요, 도시철도', 9, '#2c5c51')
    ), 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 373 }),
  ]);
}
