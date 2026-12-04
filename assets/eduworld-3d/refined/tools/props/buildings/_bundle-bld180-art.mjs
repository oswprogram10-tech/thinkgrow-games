// The same five small textures are embedded in every model in this bundle.
import { drawing, woodTexture } from '../../style.mjs';

const text = (x, y, size, value, color = '#fff2cf', anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}">${value}</text>`;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${body}</svg>`;
let shared;

function sign(grocery, y) {
  const cup = '<path d="M21 49h38l-4 30H26zM58 52h10v17H57" fill="#fff2cf"/><path d="M31 39V29m14 10V25" stroke="#fff2cf" stroke-width="4" stroke-linecap="round"/>';
  return `<g transform="translate(0 ${y})"><rect width="256" height="128" fill="${grocery ? '#39724e' : '#356950'}"/>
    <rect x="5" y="5" width="246" height="118" rx="4" fill="none" stroke="#e8c681" stroke-width="2"/>
    ${cup}${text(163, 47, grocery ? 36 : 33, grocery ? '식료품' : '동네')}
    ${text(163, 86, grocery ? 34 : 39, grocery ? '전문점' : '편의점')}
    ${text(128, 111, 12, grocery ? '신선한 제철 먹거리' : '24시 · 간편식 · 생활용품')}</g>`;
}

function display(grocery, right, x, y) {
  let goods = '';
  for (let level = 0; level < 2; level++) {
    const sy = 79 + level * 38;
    goods += `<rect x="9" y="${sy}" width="110" height="3" fill="#8cae9f"/>`;
    for (let i = 0; i < 4; i++) {
      const gx = 15 + i * 26, height = 15 + (i + level + Number(right)) % 3 * 5;
      const colors = grocery ? ['#c7b774', '#b78d77', '#90ae80', '#d1b27c'] : ['#e0cc9e', '#b89282', '#88b5a8', '#d3ba78'];
      goods += `<g opacity="0.83"><rect x="${gx}" y="${sy - height}" width="16" height="${height}" rx="${grocery ? 5 : 1}" fill="${colors[(i + level) % 4]}"/>
        <rect x="${gx + 2}" y="${sy - height + 6}" width="12" height="5" fill="#e5deba"/>
        <rect x="${gx + 3}" y="${sy - height - 2}" width="10" height="3" fill="#a2b69a"/></g>`;
    }
  }
  return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="#9fcfc5"/>
    <rect x="6" y="7" width="3" height="113" fill="#b5d7cc"/><rect x="119" y="7" width="3" height="113" fill="#b5d7cc"/>${goods}</g>`;
}

export function bundleTextures() {
  shared ??= Promise.all([
    drawing(svg(sign(false, 0) + sign(true, 128)), 256, 256),
    drawing(svg(`<rect width="256" height="256" fill="#f7e7bd"/>
      <rect x="2" y="2" width="124" height="60" rx="5" fill="#356950"/>${text(64, 41, 25, '영업중')}
      ${text(160, 22, 17, '12-3', '#356950')}${text(224, 22, 17, '12-4', '#356950')}
      ${text(160, 54, 17, '14-1', '#356950')}${text(224, 54, 17, '14-2', '#356950')}
      <rect x="5" y="71" width="118" height="50" rx="4" fill="none" stroke="#b99759" stroke-width="2"/>
      ${text(64, 93, 17, '우리 동네', '#68512f')}${text(64, 113, 14, '정성 가득', '#68512f')}
      <rect x="131" y="67" width="58" height="26" rx="3" fill="#356950"/>${text(160, 85, 15, '1,500')}
      <rect x="131" y="99" width="58" height="26" rx="3" fill="#356950"/>${text(160, 118, 16, '음료')}
      <path d="M211 80l12-8 13 8m-13-8v18m-17 9l6 13h15m-15 0l5-8m19-11l4 15-15 4m15-4l-9-5" stroke="#356950" stroke-width="3" fill="none"/>
      ${text(224, 124, 10, '분리배출', '#356950')}
      <rect x="3" y="131" width="122" height="122" fill="#356950"/>
      ${text(64, 156, 21, '24시 편의점')}${text(64, 182, 16, '따뜻한 커피')}${text(64, 207, 16, '간편식 · 음료')}${text(64, 231, 15, '생활용품')}${text(64, 247, 10, '매일 만나는 우리 가게')}
      <rect x="131" y="131" width="122" height="122" fill="#68512f"/>
      ${text(192, 156, 19, '제철 식료품')}${text(192, 182, 16, '쌀 · 잡곡')}${text(192, 207, 16, '과일 · 채소')}${text(192, 231, 15, '산지직송')}${text(192, 247, 10, '신선한 먹거리 한가득')}`), 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 180 }),
    drawing(svg(display(false, false, 0, 0) + display(false, true, 128, 0)
      + display(true, false, 0, 128) + display(true, true, 128, 128)), 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
      <rect width="128" height="128" fill="#9fcfc5"/>
      <path d="M0 0h10l-2 128H0zM118 0h10v128h-8z" fill="#dfdfbf" opacity="0.72"/>
      <path d="M4 0v128M124 0v128" stroke="#c5d5ba" stroke-width="2"/>
      </svg>`, 128, 128),
  ]);
  return shared;
}
