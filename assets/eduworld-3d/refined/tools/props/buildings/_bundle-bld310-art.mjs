import { drawing, woodTexture } from '../../style.mjs';

const font = 'WenQuanYi Zen Hei';
const text = (x, y, label, size = 12, color = '#fff7dc', anchor = 'start') =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${label}</text>`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${body}</svg>`;

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const names = ['공항철도 도심터미널', '공항철도 도심터미널', '항만·철도 환승센터', '항만·철도 환승센터'];
  const colors = ['#195248', '#15385e', '#1b5d60', '#74452e'];
  const nameArt = names.map((name, i) => {
    const y = i * 64;
    const icon = i < 2
      ? `<path d="M19 ${y + 22}h28v20H19z M23 ${y + 18}h20 M25 ${y + 24}v9h16v-9 M24 ${y + 47}l5-6m8 0 5 6" fill="none" stroke="#ffedbe" stroke-width="3"/><circle cx="26" cy="${y + 38}" r="2" fill="#ffedbe"/><circle cx="40" cy="${y + 38}" r="2" fill="#ffedbe"/>`
      : `<path d="M15 ${y + 35}h34l-6 10H23z M25 ${y + 22}h16v13H25z M31 ${y + 17}h5v5 M15 ${y + 48}q8-5 16 0t18 0" fill="none" stroke="#ffedbe" stroke-width="3"/>`;
    return rect(0, y, 512, 64, colors[i]) + rect(5, y + 5, 502, 54, 'none', 'rx="3" stroke="#dfc88f" stroke-width="2"') + icon +
      text(278, y + 32, name, 28, '#fff5d7', 'middle') + text(278, y + 51, i < 2 ? 'AIRPORT RAIL · CITY TERMINAL' : 'PORT + RAIL · TRANSFER', 11, '#cddfc8', 'middle');
  }).join('');
  let labels = rect(0, 0, 256, 256, '#f5e8c8');
  for (let i = 0; i < 4; i++) labels += rect(i * 64, 0, 64, 32, colors[i]) + text(i * 64 + 32, 23, ['16-2', '16-2B', '16-3', '16-3B'][i], 16, '#fff4d7', 'middle');
  labels += rect(0, 32, 128, 40, '#f3e7c8') + text(64, 57, '직원 출입구', 18, '#224b49', 'middle');
  labels += rect(128, 32, 128, 40, '#204b43') + text(192, 57, '자동문  ↔', 19, '#fff2cf', 'middle');
  labels += rect(0, 72, 128, 40, '#f3e7c8') + text(64, 99, '승차권', 23, '#234c48', 'middle');
  labels += rect(128, 72, 128, 40, '#f3e7c8') + text(192, 99, '환승 안내', 21, '#234c48', 'middle');
  labels += rect(0, 112, 128, 40, '#194f45') + text(64, 138, '종이 · 캔', 21, '#fff1cf', 'middle');
  labels += rect(128, 112, 128, 40, '#244761') + text(192, 138, '일반 쓰레기', 18, '#fff1cf', 'middle');
  labels += rect(0, 152, 256, 40, '#194f45') + text(128, 180, '출발  →  공항철도', 25, '#fff3d0', 'middle');
  labels += rect(0, 192, 256, 40, '#1c5559') + text(128, 220, '철도  ↔  여객선', 25, '#fff3d0', 'middle');
  labels += rect(0, 232, 256, 24, '#efd49a') + text(128, 250, '안전한 여행, 편리한 환승', 15, '#244b48', 'middle');
  let routes = rect(0, 0, 256, 256, '#f7eed7');
  routes += rect(0, 0, 128, 160, '#f7eed7') + rect(0, 0, 128, 28, '#285952') + text(64, 19, '환승 노선도', 16, '#fff1cf', 'middle');
  routes += `<path d="M24 46v89h77 M24 72h63l17-20" fill="none" stroke="#5e9588" stroke-width="6"/><path d="M49 44v91" stroke="#d19758" stroke-width="5"/>`;
  for (const [x, y, label] of [[24, 52, '도심'], [24, 100, '철도'], [49, 135, '항만'], [101, 135, '공항']]) {
    routes += `<circle cx="${x}" cy="${y}" r="5" fill="#fff9e9" stroke="#285952" stroke-width="2"/>` + text(x + 8, y - 7, label, 10, '#264d48');
  }
  routes += rect(128, 0, 128, 160, '#173b49') + text(192, 20, '출발 안내', 17, '#f7e8be', 'middle');
  for (let i = 0; i < 4; i++) routes += rect(135, 30 + i * 27, 114, 24, i % 2 ? '#274b58' : '#214552') + text(141, 46 + i * 27, ['공항행', '도심행', '항만행', '철도행'][i], 13, '#f7e8be') + text(242, 46 + i * 27, ['08:10', '08:25', '08:40', '08:55'][i], 12, '#c4dfca', 'end');
  routes += text(192, 153, '정상 운행', 12, '#c4dfca', 'middle');
  routes += rect(0, 160, 128, 96, '#1d4a57') + text(64, 182, '승차권 발매', 17, '#f8edce', 'middle') + rect(10, 192, 108, 22, '#e5d6ad') + text(64, 208, '공항 / 도심', 13, '#1d4a57', 'middle') + rect(10, 222, 108, 22, '#a6c3b1') + text(64, 238, '교통카드 충전', 12, '#1d4a57', 'middle');
  routes += rect(128, 160, 128, 96, '#f4e9cf') + text(192, 182, '여행 안내', 18, '#24534e', 'middle') + `<path d="M144 234l17-29 18 14 20-24 39 39z" fill="#96bbaa"/><circle cx="225" cy="201" r="10" fill="#dfb36a"/>` + text(192, 250, '우리 동네에서 출발해요', 9, '#24534e', 'middle');
  cached = await Promise.all([
    drawing(svg(nameArt), 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels}</svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${routes}</svg>`, 256, 256),
    woodTexture('oak', { size: 256, marks: false, seed: 310 }),
  ]);
  return cached;
}
