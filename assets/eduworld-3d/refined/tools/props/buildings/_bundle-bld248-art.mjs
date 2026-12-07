import { drawing, woodTexture, tileTexture, PALETTE } from '../../style.mjs';

const names = ['선박 고형폐기물 수용동', '선박 잔류화물 수용소', '항만 유출유 방제기지', '항만 소방정 지원기지'];
const sub = ['분리 · 보관 · 자원순환', '잔류화물 접수 · 안전보관', '해양환경 보호 · 방제장비', '항만 안전 · 소방정 지원'];
const accents = ['#205f66', '#345f84', '#247d76', '#a33d32'];
export async function bundleTextures() {
  const signs = names.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${accents[i]}"/><rect x="5" y="5" width="502" height="54" rx="3" fill="none" stroke="#f1dba2" stroke-width="2"/><text x="256" y="31" text-anchor="middle" font-size="29" font-weight="bold" fill="#fff6d7">${name}</text><text x="256" y="52" text-anchor="middle" font-size="13" fill="#e3f3dc">${sub[i]}</text></g>`).join('');
  const words = ['해안 153', '해안 154', '해안 155', '해안 156', '일반', '재활용', '유해물', '흡착포', '안전점검', '접수', '작업중', '소방장비', '출입구', '비상구', '보호구', '119'];
  const labels = words.map((text, i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})"><rect width="64" height="64" fill="${i < 4 ? '#245966' : '#fff0c6'}"/><rect x="3" y="3" width="58" height="58" rx="4" fill="none" stroke="${i < 4 ? '#ebd293' : '#327474'}" stroke-width="2"/><text x="32" y="${text.length > 4 ? 35 : 37}" text-anchor="middle" font-size="${text.length > 4 ? 12 : 15}" font-weight="bold" fill="${i < 4 ? '#fff0c6' : '#215d68'}">${text}</text><path d="M18 48h28" stroke="#b79756" stroke-width="2"/></g>`).join('');
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${signs}</g></svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${labels}</g></svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(PALETTE.sand, { size: 128, count: 4, grout: [178, 174, 148] }),
  ];
}
