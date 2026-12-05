import { drawing, woodTexture } from '../../style.mjs';

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g font-family="WenQuanYi Zen Hei, sans-serif">${body}</g></svg>`;
const text = (x, y, value, size = 16, color = '#fff7dd', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="bold" fill="${color}">${value}</text>`;
let cache;

export function bundleTextures() {
  return cache ??= Promise.all([
    drawing(svg(512, 256, [0, 1, 2, 3].map(i => {
      const x = i % 2 * 256, y = Math.floor(i / 2) * 128, B = i % 2;
      return `<g transform="translate(${x},${y})"><rect width="256" height="128" fill="${B ? '#283e65' : '#285d4e'}"/><rect x="7" y="7" width="242" height="114" rx="5" fill="none" stroke="#f2db9d" stroke-width="2"/><path d="M110 33 L125 12 L140 33Z" fill="#f9e8b7"/><circle cx="140" cy="17" r="6" fill="#dfae52"/>${text(128, 73, i < 2 ? '청소년문화의집' : '청소년수련관', 27)}${text(128, 102, i < 2 ? (B ? '음악 · 미디어 · 함께하는 꿈' : '미술 · 독서 · 함께하는 꿈') : (B ? '로봇 · 탐구 · 함께 성장해요' : '체육 · 배움 · 함께 성장해요'), 12, B ? '#c7d1f2' : '#cce9c5')}</g>`;
    }).join('')), 512, 256),
    drawing(svg(256, 256,
      '<rect width="256" height="256" fill="#faf0d2"/>' +
      ['19-1', '19-2', '21-1', '21-2'].map((n, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 36})"><rect x="3" y="3" width="122" height="30" rx="4" fill="${i % 2 ? '#2b4166' : '#285d4e'}"/>${text(64, 26, n, 24)}</g>`).join('') +
      `<rect y="72" width="256" height="32" fill="#f3e7bf"/>${text(128, 95, '어서오세요 · OPEN', 22, '#285d4e')}` +
      `<rect y="104" width="256" height="32" fill="#285d4e"/>${text(128, 127, '관계자 출입문', 23)}` +
      `<rect y="136" width="128" height="32" fill="#285d4e"/><rect x="128" y="136" width="128" height="32" fill="#2b4166"/>${text(64, 159, '재활용', 22)}${text(192, 159, '일반쓰레기', 20)}` +
      `<rect y="168" width="256" height="40" fill="#e7d3a0"/>${text(128, 196, '우리 동네 청소년 공간', 23, '#285d4e')}` +
      `<rect y="208" width="256" height="48" fill="#faf0d2"/>${text(128, 228, '화–일 09:00–20:00', 18, '#294f48')}${text(128, 248, '함께해요!  누구나 환영', 17, '#294f48')}`), 256, 256),
    drawing(svg(256, 256, [0, 1, 2, 3].map(i => {
      const x = i % 2 * 128, y = Math.floor(i / 2) * 128;
      const titles = ['우리들의 미술실', '동아리 음악회', '신나는 체육교실', '꿈꾸는 로봇교실'];
      const colors = ['#e8b599', '#b9bddf', '#bed8ae', '#aecddb'];
      const icon = i === 0 ? '<path d="M39 73 L54 43 L71 72 L85 51 L98 79Z" fill="#2e6953"/><circle cx="86" cy="43" r="8" fill="#cf7e44"/>' : i === 1 ? '<path d="M55 74V38L84 32V67" fill="none" stroke="#314867" stroke-width="6"/><ellipse cx="47" cy="75" rx="11" ry="7" fill="#314867"/><ellipse cx="77" cy="68" rx="11" ry="7" fill="#314867"/>' : i === 2 ? '<circle cx="64" cy="57" r="26" fill="#f5dc9a" stroke="#507856" stroke-width="3"/><path d="M38 57H90 M64 31Q46 57 64 83 M64 31Q82 57 64 83" stroke="#507856" stroke-width="3" fill="none"/>' : '<rect x="39" y="38" width="50" height="42" rx="6" fill="#314867"/><circle cx="52" cy="53" r="5" fill="#f5dc9a"/><circle cx="76" cy="53" r="5" fill="#f5dc9a"/><path d="M54 68H74 M64 38V29" stroke="#f5dc9a" stroke-width="4"/>';
      return `<g transform="translate(${x},${y})"><rect width="128" height="128" fill="${colors[i]}"/><rect x="5" y="5" width="118" height="118" fill="none" stroke="#fff0cf" stroke-width="3"/>${text(64, 22, titles[i], 14, '#293f51')}${icon}${text(64, 103, i % 2 ? '토요일 14:00' : '함께 만들어요', 13, '#293f51')}${text(64, 118, '참가 신청 · 안내 데스크', 9, '#293f51')}</g>`;
    }).join('')), 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
  ]);
}
