// The two shop signs/displays share the same address, service, timber and slate textures.
import { drawing, roofTexture, woodTexture } from '../../style.mjs';

const svg = (body, w = 256, h = 256) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const text = (x, y, value, size, fill = '#fff2cd', extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${value}</text>`;

async function shopSign(type) {
  const organic = type === 'organic';
  const cup = '<path d="M45 84h42l-4 35H51Z" fill="#fff2cd"/><path d="M87 89h9v18H85" fill="none" stroke="#fff2cd" stroke-width="4"/><path d="M55 68v9m15-13v12" stroke="#fff2cd" stroke-width="4" stroke-linecap="round"/>';
  const emblem = organic
    ? '<path d="M64 102q-14-15 4-16 12 4-4 16m4-9 9-10" fill="#9bbf70" stroke="#9bbf70" stroke-width="2"/>'
    : '<circle cx="68" cy="100" r="10" fill="none" stroke="#64897d" stroke-width="2"/><path d="M58 100h20m-10-10q-8 10 0 20m0-20q8 10 0 20" fill="none" stroke="#64897d" stroke-width="1.4"/>';
  return drawing(svg(
    '<rect width="320" height="144" fill="#64897d"/><rect x="5" y="5" width="310" height="134" rx="3" fill="none" stroke="#c6d3a8" stroke-width="3"/>' +
    text(160, 49, organic ? '유기농 식품점' : '수입식품점', organic ? 40 : 43) + cup + emblem +
    text(193, 103, organic ? '신선한 동네 먹거리' : '세계과자 · 커피', 20), 320, 144), 256, 128);
}

async function serviceAtlas() {
  let grille = '<rect x="128" y="128" width="128" height="128" fill="#d8ddd4"/><circle cx="192" cy="192" r="48" fill="#889997"/><circle cx="192" cy="192" r="41" fill="#aebbb2"/>';
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    grille += `<path d="M${192 + 10 * Math.cos(a)} ${192 + 10 * Math.sin(a)}L${192 + 40 * Math.cos(a + .3)} ${192 + 40 * Math.sin(a + .3)}" stroke="#6c7e7d" stroke-width="4"/>`;
  }
  grille += '<circle cx="192" cy="192" r="8" fill="#d8ddd4"/><path d="M135 148h114m-114 88h114" stroke="#bac4b9" stroke-width="3"/>';
  return drawing(svg(
    '<rect width="256" height="256" fill="#fff1d3"/>' +
    '<rect x="3" y="3" width="122" height="58" rx="5" fill="#426c60"/>' + text(64, 44, '12-3', 39) +
    '<rect x="131" y="3" width="122" height="58" rx="4" fill="#fff1d3" stroke="#64897d" stroke-width="3"/>' + text(192, 44, '영업중', 31, '#315d4a') +
    '<rect x="2" y="66" width="60" height="60" rx="3" fill="#64897d"/>' + text(32, 99, '♻', 36) + text(32, 119, '분리배출', 10) +
    '<rect x="67" y="67" width="120" height="58" fill="#fff1d3" stroke="#9f8150" stroke-width="2"/>' + text(127, 92, '동네 장터', 20, '#3f684f') + text(127, 116, '오늘도 신선하게', 13, '#6c593b') +
    '<rect x="3" y="132" width="120" height="120" rx="3" fill="#fff1d3" stroke="#64897d" stroke-width="4"/>' + text(63, 158, '동네 식품', 22, '#3f684f') + text(63, 185, '매일 영업', 18, '#6c593b') + text(63, 209, '09:00–21:00', 15, '#315d4a') + text(63, 236, '어서 오세요', 16, '#6c593b') + grille), 256, 256);
}

async function shopDisplay(type) {
  // A continuous flat aqua pane, with a small product display visible behind its lower portion.
  // The background is the sRGB equivalent of the original's opaque [88,159,142] glass.
  let body = '<rect width="256" height="256" fill="#9fcec5"/>';
  for (const y of [184, 232]) {
    body += `<rect x="11" y="${y}" width="234" height="5" fill="#ae996c"/>`;
    for (let i = 0; i < 6; i++) {
      const x = 29 + i * 39;
      if (type === 'organic') {
        const c = ['#77a050', '#d7ad50', '#cb7954', '#77a050', '#d7ad50', '#7ea85c'][(i + (y === 184 ? 0 : 2)) % 6];
        body += `<rect x="${x - 15}" y="${y - 16}" width="30" height="15" rx="2" fill="#bea475"/><circle cx="${x - 7}" cy="${y - 19}" r="8" fill="${c}"/><circle cx="${x + 7}" cy="${y - 19}" r="8" fill="${c}"/><path d="M${x - 4} ${y - 25}q5-9 12-5" fill="none" stroke="#668a47" stroke-width="3"/>`;
      } else {
        const c = ['#d5a86e', '#759aad', '#bf8476', '#92ab7e', '#c8b68b', '#688797'][i];
        body += `<rect x="${x - 12}" y="${y - 35 - i % 2 * 6}" width="24" height="${34 + i % 2 * 6}" rx="2" fill="${c}"/><rect x="${x - 9}" y="${y - 24}" width="18" height="13" fill="#eee4c5"/><path d="M${x - 6} ${y - 20}h12m-12 4h9" stroke="#8f9a86" stroke-width="2"/>`;
      }
    }
  }
  return drawing(svg(body), 256, 256);
}

export async function shopTextures(type) {
  return [
    await shopSign(type),
    await serviceAtlas(),
    await shopDisplay(type),
    await woodTexture('oak', { size: 128, marks: false }),
    await roofTexture([106, 128, 136], { size: 256, rows: 6 }),
  ];
}
