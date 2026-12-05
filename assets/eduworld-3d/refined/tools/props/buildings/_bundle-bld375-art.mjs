import { drawing, woodTexture } from '../../style.mjs';

const font = 'WenQuanYi Zen Hei';
const text = (x, y, label, size = 15, color = '#fff3cf', anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${label}</text>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
const tram = (x, y, color = '#f8e5a8') => `<g transform="translate(${x},${y})" stroke="${color}" stroke-width="3" fill="none"><path d="M-9 -17H9L6 -23H-6Z M0 -23V-28 M-10 -28H10"/><rect x="-15" y="-16" width="30" height="29" rx="5"/><path d="M-10 -9H10V2H-10Z M-11 18L-6 12 M11 18L6 12"/><circle cx="-8" cy="8" r="1"/><circle cx="8" cy="8" r="1"/></g>`;

export const LABELS = {
  numberA: [0, 0, 128, 32], numberB: [128, 0, 128, 32],
  stationA: [0, 32, 128, 32], stationB: [128, 32, 128, 32],
  board: [0, 64, 128, 32], exit: [128, 64, 128, 32],
  service: [0, 96, 256, 32], tickets: [0, 128, 128, 32], info: [128, 128, 128, 32],
  recycle: [0, 160, 128, 32], bin: [128, 160, 128, 32],
  stop: [0, 192, 256, 32], station: [0, 224, 256, 32],
};

export async function bundleTextures() {
  let names = '';
  const colors = ['#255e4d', '#254762', '#255e4d', '#254762'];
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 128, station = i > 1;
    names += `<g transform="translate(${x},${y})"><rect width="256" height="128" fill="${colors[i]}"/><rect x="5" y="5" width="246" height="118" rx="4" fill="none" stroke="#d7b96d" stroke-width="2"/>`;
    names += tram(34, 57) + text(149, 43, station ? '트램 환승역사' : '트램 정류장', station ? 23 : 25);
    names += text(149, 76, station ? '동네선 · 환승 안내' : '구조물 · 동네선', 16);
    names += `<path d="M21 93H235" stroke="#c5d9b2"/>` + text(128, 115, `${station ? 'T06' : 'T05'} · ${i % 2 ? '확장형' : '기본형'}  |  TRAM`, 14) + '</g>';
  }
  let labels = '<rect width="256" height="256" fill="#25584c"/>';
  const rows = [['05-1', '05-2'], ['06-1', '06-2'], ['승차 · 1번', '하차 · 2번'], ['관계자 출입문'],
    ['승차권', '이용 안내'], ['재활용', '일반 쓰레기'], ['트램 정류장'], ['트램 환승역사']];
  for (let y = 0; y < rows.length; y++) {
    const cells = rows[y];
    for (let x = 0; x < cells.length; x++) {
      const w = 256 / cells.length;
      labels += `<rect x="${x * w + 3}" y="${y * 32 + 3}" width="${w - 6}" height="26" rx="3" fill="none" stroke="#d6bd7f"/>`;
      labels += text(x * w + w / 2, y * 32 + 23, cells[x], y < 2 ? 23 : 17);
    }
  }
  let routes = '<rect width="256" height="256" fill="#fff0cf"/>';
  routes += '<rect x="0" y="0" width="128" height="25" fill="#2a6558"/>' + text(64, 18, '동네선 노선도', 13);
  routes += '<path d="M20 100V49Q20 40 30 40H63Q75 40 75 52V91H108" stroke="#408879" stroke-width="7" fill="none"/>';
  for (const [x, y, name] of [[20, 58, '학교'], [20, 87, '공원'], [75, 60, '시장'], [75, 89, '환승']]) {
    routes += `<circle cx="${x}" cy="${y}" r="5" fill="#fff2cc" stroke="#b77c34" stroke-width="2"/>`;
    routes += text(x + (x > 40 ? 11 : 9), y - 10, name, 9, '#31564b', 'start');
  }
  routes += text(64, 118, '현재 위치 ●', 10, '#a35b3d');
  routes += '<g transform="translate(128,0)"><rect width="128" height="25" fill="#304f6a"/>' + text(64, 18, '트램 시간표', 13);
  routes += text(64, 44, '첫차 06:00', 11, '#304f6a') + text(64, 61, '막차 23:00', 11, '#304f6a');
  for (let i = 0; i < 3; i++) routes += `<path d="M12 ${73 + i * 15}H116" stroke="#d5c6a8"/>` + text(64, 84 + i * 15, `${8 + i}분 간격 운행`, 10, '#315c56');
  routes += '</g><g transform="translate(0,128)"><rect x="1" y="1" width="126" height="126" rx="5" fill="#254a5d"/>';
  routes += text(64, 23, '승차권 구입', 14) + tram(64, 60, '#b9dcd1');
  routes += '<rect x="13" y="91" width="102" height="23" rx="5" fill="#97c7b1"/>' + text(64, 107, '교통카드 · 승차권', 10, '#1d524d') + '</g>';
  routes += '<g transform="translate(128,128)"><rect x="9" y="8" width="110" height="112" rx="5" fill="#e7e1b7"/>';
  routes += text(64, 31, '함께 타는 트램', 13, '#315e52') + text(64, 56, '안전선 안쪽에서', 11, '#315e52') + text(64, 73, '기다려 주세요', 11, '#315e52');
  routes += '<path d="M25 96H103" stroke="#b89044" stroke-width="5" stroke-dasharray="9 4"/>' + '</g>';
  return [await drawing(svg(512, 256, names), 512, 256), await drawing(svg(256, 256, labels), 256, 256),
    await drawing(svg(256, 256, routes), 256, 256), await woodTexture('oak', { size: 128, marks: false })];
}
