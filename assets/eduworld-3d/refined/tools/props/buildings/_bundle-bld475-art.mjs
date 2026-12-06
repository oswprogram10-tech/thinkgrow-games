import { drawing, woodTexture } from '../../style.mjs';

const text = (x, y, value, size, color = '#fff4d8') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}">${value}</text>`
    .replace('font-size=', `fill="${color}" font-size=`);

function plaque(x, y, w, h, value, size, bg = '#527e87', fg = '#fff4d8') {
  return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="${bg}"/>` +
    `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="2" fill="none" stroke="${fg}" stroke-width="1"/>` +
    text(w / 2, h / 2 + size * .35, value, size, fg) + '</g>';
}

function shopScene(kind) {
  let out = '<rect width="128" height="128" fill="#9fcfc5"/>';
  // The pane remains flat jade glass; small displays occupy its lower third.
  out += '<path d="M7 8v105M121 8v105" stroke="#e7e4c9" stroke-width="4"/>';
  if (kind === 0 || kind === 3) {
    const colors = ['#d58d75', '#efd38c', '#9cabbc', '#e4b7bf', '#779888', '#e8d6ad'];
    for (let i = 0; i < 10; i++) {
      const h = 16 + (i % 3) * 5, x = 14 + i * 10;
      out += `<rect x="${x}" y="${103 - h}" width="8" height="${h}" rx="1" fill="${colors[i % 6]}"/>` +
        `<path d="M${x + 2} ${99 - h}h4" stroke="#fff0cb" stroke-width="1.3"/>`;
    }
    out += '<rect x="10" y="104" width="108" height="4" fill="#b58e60"/>';
  } else if (kind === 1) {
    for (let i = 0; i < 4; i++) {
      const x = 18 + i * 25;
      out += `<rect x="${x}" y="82" width="18" height="22" rx="2" fill="${i % 2 ? '#f0d998' : '#ddafa4'}"/>` +
        `<path d="M${x + 3} 91h12M${x + 3} 96h9" stroke="#fff0d3" stroke-width="2"/>`;
    }
    out += '<rect x="12" y="105" width="104" height="4" fill="#b58e60"/>';
  } else {
    out += '<rect x="19" y="78" width="20" height="27" rx="3" fill="#cc967c"/>';
    for (let i = 0; i < 5; i++) out += `<path d="M${23 + i * 3} 79v-${12 + i % 2 * 6}" stroke="${i % 2 ? '#d6ac68' : '#7b9598'}" stroke-width="2.5"/>`;
    out += '<path d="M66 103l15-36 17 36z" fill="#dbc19b"/><path d="M70 96l11-25 12 25z" fill="#efe4c8"/>' +
      '<rect x="11" y="105" width="106" height="4" fill="#b58e60"/>';
  }
  return out;
}

function roomScene(kind) {
  let out = '<rect width="128" height="128" fill="#9fcfc5"/>';
  out += '<path d="M9 5h12v108H9zM107 5h12v108h-12z" fill="#efe4c8"/>' +
    '<path d="M14 7v103M113 7v103" stroke="#dbcba9" stroke-width="2"/>';
  if (kind % 2) {
    out += '<rect x="34" y="91" width="58" height="5" fill="#b58e60"/>';
    const colors = ['#dbb78a', '#b6b9cf', '#ce998a', '#d2dbb3'];
    for (let i = 0; i < 5; i++) out += `<rect x="${39 + i * 9}" y="${73 - i % 2 * 6}" width="7" height="18" fill="${colors[i % 4]}"/>`;
  } else {
    out += '<path d="M75 110h20l-3-15H78z" fill="#cc967c"/>' +
      '<path d="M85 96V77" stroke="#799966" stroke-width="3"/>' +
      '<ellipse cx="78" cy="82" rx="8" ry="4" fill="#799d79" transform="rotate(28 78 82)"/>' +
      '<ellipse cx="90" cy="76" rx="8" ry="4" fill="#87a87b" transform="rotate(-35 90 76)"/>';
  }
  return out;
}

const grid = fn => Array.from({ length: 4 }, (_, i) =>
  `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})">${fn(i)}</g>`).join('');

export async function bundleTextures() {
  const signs = plaque(0, 0, 256, 40, '소형 상가주택', 25) +
    plaque(0, 48, 128, 24, '동네 서점', 16) + plaque(128, 48, 128, 24, '책 · 문구', 16) +
    plaque(0, 80, 128, 24, '작은 공방', 16) + plaque(128, 80, 128, 24, '상가 · 주거', 15) +
    plaque(0, 112, 96, 32, '영업중', 18, '#fff1d2', '#547b69') +
    plaque(100, 112, 72, 32, '23-3', 18, '#527e87') +
    plaque(176, 112, 80, 32, '우편', 17, '#c58a72') +
    '<g transform="translate(0 152)"><rect width="112" height="104" fill="#395f59"/>' +
    '<rect x="4" y="4" width="104" height="96" rx="2" fill="none" stroke="#e8d7af"/>' +
    text(56, 27, '오늘의 책', 19) + text(56, 47, '그림책 · 동화', 12) +
    '<path d="M27 58q14-5 28 1v23q-14-6-28-1zM57 59q14-6 28-1v23q-14-5-28 1z" fill="#e6d3ad"/>' +
    text(56, 96, '잠깐, 읽고 가요', 10) + '</g>' +
    plaque(120, 152, 64, 32, '재활용', 13, '#739481') +
    plaque(188, 152, 64, 32, '일반', 15, '#73808a') +
    '<g transform="translate(120 192)"><rect width="132" height="64" fill="#eee0c2"/>' +
    text(66, 27, '동네 책방', 20, '#547768') + text(66, 49, '읽고 쓰고 만드는 곳', 11, '#7b735c') + '</g>';
  const svg = content => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${content}</svg>`;
  return [
    await drawing(svg(signs), 256, 256),
    await drawing(svg(grid(shopScene)), 256, 256),
    await drawing(svg(grid(roomScene)), 256, 256),
    await woodTexture('oak', { size: 128, seed: 475, marks: false }),
  ];
}
