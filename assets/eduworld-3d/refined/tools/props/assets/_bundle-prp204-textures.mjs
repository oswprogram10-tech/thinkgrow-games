// The same five small textures are reused byte-for-byte by all six figures.
import { PALETTE, WOODS, fabricTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${body}</svg>`;
const at = (index, body) => `<g transform="translate(${index % 4 * 128} ${Math.floor(index / 4) * 128})">${body}</g>`;
const text = (value, y, size = 22, color = '#586c7a') => `<text x="64" y="${y}" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="${size}" fill="${color}">${value}</text>`;
const leaf = `<path d="M64 46V23M64 35Q40 36 42 17Q62 14 64 35M65 31Q65 10 86 13Q85 31 65 31" fill="#9bbc96" stroke="#83aa8b" stroke-width="3"/>`;
const wheat = `<path d="M64 47V12M64 25L50 17M64 34L49 26M64 25L78 17M64 34L79 26" fill="none" stroke="#bca272" stroke-width="5" stroke-linecap="round"/>`;

function labels() {
  const names = ['시설재배', '정원관리', '축산관리', '모종', '상추', '정원 도구', '사료', '물주기', '안전 작업', '새싹', '급이 도구', '관리 기록', '01', '02', '03', '04'];
  return drawing(svg(names.map((name, i) => at(i,
    `<rect width="128" height="128" fill="#eee7d8"/><rect x="5" y="6" width="118" height="116" rx="8" fill="none" stroke="#c6bda8" stroke-width="2"/>` +
    (i === 2 || i === 6 || i === 10 ? wheat : leaf) + text(name, 78, name.length > 4 ? 18 : 23) + text(i < 3 ? '함께 가꿔요' : '매일 살펴요', 106, 13, '#8a8e7c'))).join('')), 512, 512);
}

function seams() {
  const dash = `fill="none" stroke="#d8d8d8" stroke-width="1.4" stroke-dasharray="2.5 3"`;
  const tiles = [
    `<path d="M8 3V120H120V3M14 6V114H114V6" ${dash}/><path d="M22 104Q64 112 106 104" fill="none" stroke="#ededed" stroke-width="3"/>`,
    `<path d="M5 10H123V105Q64 122 5 105ZM10 15H118V101Q64 116 10 101Z" ${dash}/><path d="M7 10H121" stroke="#bcbcbc" stroke-width="4"/>`,
    `<path d="M64 2V127M58 2V127" ${dash}/><path d="M3 9L35 2L58 29L64 9L70 29L93 2L125 9" fill="none" stroke="#cccccc" stroke-width="2"/>`,
    `<path d="M4 20Q64 38 124 20M4 24Q64 42 124 24M64 38V124" ${dash}/>`,
    `<path d="M6 4H122V119H6ZM11 9H117V114H11ZM7 29Q64 48 121 29" ${dash}/><path d="M8 31Q64 51 120 31" fill="none" stroke="#b5b5b5" stroke-width="2"/>`,
    `<path d="M7 3V123H121V3M13 3V117H115V3" ${dash}/><path d="M64 5V125" fill="none" stroke="#dedede" stroke-width="2"/>`,
    `<path d="M10 108Q64 83 118 108M10 114Q64 89 118 114" ${dash}/><path d="M10 12Q64 35 118 12" fill="none" stroke="#dddddd" stroke-width="2"/>`,
    `<path d="M5 109Q64 82 123 109M5 113Q64 86 123 113M35 2Q25 48 10 107M93 2Q103 48 118 107" ${dash}/>`,
    `<path d="M12 16H116M12 112H116M30 22V108M64 22V108M98 22V108" fill="none" stroke="#e1e1e1" stroke-width="2"/>`,
    `<path d="M64 7V121M64 50L26 30M64 67L27 50M64 83L27 70M64 50L102 30M64 67L101 50M64 83L101 70" fill="none" stroke="#dddddd" stroke-width="3"/>`,
    `<path d="M35 5V122M92 5V122" ${dash}/><path d="M43 10V118M84 10V118" stroke="#efefef" stroke-width="3"/>`,
    `<path d="M12 5V123M18 5V123" ${dash}/><path d="M5 21H123M5 25H123M5 105H123M5 109H123" ${dash}/>`,
    `<path d="M10 30H118M10 35H118M10 88H118M10 93H118" ${dash}/>`,
    `<path d="M10 8V120M118 8V120M10 14H118M10 114H118" ${dash}/>`,
    `<path d="M12 100L114 19M22 108L121 30M9 29L49 5" fill="none" stroke="#eeeeee" stroke-width="2"/>`,
    `<path d="M15 5V122M112 5V122M15 98H112" ${dash}/>`
  ];
  return drawing(svg(`<rect width="512" height="512" fill="#fff"/>` + tiles.map((s, i) => at(i, s)).join('')), 512, 512);
}

let cached;
export async function textures() {
  // Neutral texture colour is multiplied by each original's exact linear colour.
  cached ??= Promise.all([
    fabricTexture([255, 255, 255], { size: 128, seed: 204 }),
    woodTexture({ base: [255, 255, 255], grain: WOODS.oak.grain }, { size: 128, marks: false, seed: 204 }),
    metalTexture([255, 255, 255], { size: 64, seed: 204 }), labels(), seams()
  ]);
  return cached;
}

export const linear = rgb => rgb.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
export const accents = { soil: linear(WOODS.walnut.base), brass: linear(PALETTE.brass), graphite: linear(PALETTE.charcoal) };
