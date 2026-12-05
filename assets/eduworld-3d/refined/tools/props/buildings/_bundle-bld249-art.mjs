import { drawing, woodTexture, tileTexture, PALETTE } from '../../style.mjs';

const names = ['항만 위험물 긴급 격리장', '항만 방사선 검색 포털', '항만 잠수 지원동', '선원 복지 회관'];
const subtitles = ['위험물 격리 · 긴급 세척', '방사선 검색 · 항만 안전', '잠수 장비 · 안전 지원', '함께 쉬는 바다의 이웃'];
const accents = ['#95631d', '#345f88', '#206e7b', '#3c7752'];

export async function bundleTextures() {
  const signs = names.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${accents[i]}"/><rect x="5" y="5" width="502" height="54" rx="3" fill="none" stroke="#eed499" stroke-width="2"/><text x="256" y="32" text-anchor="middle" font-size="30" font-weight="bold" fill="#fff4d5">${name}</text><text x="256" y="52" text-anchor="middle" font-size="13" fill="#eaf0cf">${subtitles[i]}</text></g>`).join('');
  const labels = ['해안 157', '해안 158', '해안 159', '해안 160', '일반', '재활용', '위험물', '세안', '안전점검', '검색중', '잠수장비', '쉼터', '접수', '비상구', '산소', '공지사항'];
  const cells = labels.map((text, i) => {
    const hazard = i === 6 || i === 9;
    const icon = i === 6 ? '<path d="M32 9L47 29H17Z" fill="#dca530" stroke="#725221" stroke-width="2"/><path d="M32 14v7m0 3v2" stroke="#574425" stroke-width="3"/>' : i === 9 ? '<circle cx="32" cy="20" r="13" fill="#e1bd46"/><g fill="#51445d"><circle cx="32" cy="20" r="3"/><path d="M28 15L24 8A14 14 0 0 1 40 8L36 15ZM37 22L45 22A14 14 0 0 1 37 34L33 26ZM28 25L24 32A14 14 0 0 1 19 20L27 20Z"/></g>' : '';
    return `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})"><rect width="64" height="64" fill="${i < 4 ? '#20585f' : '#fff0c6'}"/><rect x="3" y="3" width="58" height="58" rx="3" fill="none" stroke="${i < 4 ? '#efd394' : '#367576'}" stroke-width="2"/>${icon}<text x="32" y="${hazard ? 49 : 37}" text-anchor="middle" font-size="${text.length > 4 ? 12 : 15}" font-weight="bold" fill="${i < 4 ? '#fff0c6' : '#235c65'}">${text}</text>${hazard ? '' : '<path d="M18 48h28" stroke="#ae8b45" stroke-width="2"/>'}</g>`;
  }).join('');
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${signs}</g></svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${cells}</g></svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(PALETTE.sand, { size: 128, count: 4, grout: [207, 192, 161] }),
  ];
}
