import { drawing, woodTexture } from '../../style.mjs';

const NAMES = ['흰벽 파티오집', '공동 파티오 주택', '회랑형 코랄라', '도심 좁은 파티오집'];
const INK = ['#245958', '#81412f', '#38566e', '#526432'];

export async function patioTextures() {
  const text = (x, y, content, size, fill) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}">${content}</text>`;
  const names = NAMES.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="256" height="64" fill="${INK[i]}"/><rect x="4" y="4" width="248" height="56" rx="4" fill="#f4e8cf" stroke="#c59962" stroke-width="2"/>${text(128, 42, name, name.length > 8 ? 25 : 28, INK[i])}<path d="M12 16l6-6 6 6-6 6zM232 48l6-6 6 6-6 6z" fill="${INK[i]}"/></g>`).join('');
  const labels = Array.from({ length: 4 }, (_, i) => `<g transform="translate(0 ${i * 32})"><rect width="256" height="32" fill="${INK[i]}"/>${text(128, 24, `파티오길  ${12 + i}-3`, 23, '#f7ebd3')}</g>`).join('');
  const tiles = `<g transform="translate(0 128)"><rect width="256" height="128" fill="#e9dec5"/>${Array.from({ length: 8 }, (_, x) => Array.from({ length: 4 }, (_, y) => `<rect x="${x * 32 + 1}" y="${y * 32 + 1}" width="30" height="30" fill="${(x + y) % 2 ? '#f6ead0' : '#226b70'}"/><path d="M${x * 32 + 16} ${y * 32 + 5}l11 11-11 11-11-11z" fill="${(x + y) % 2 ? '#b96548' : '#e6c692'}"/>`).join('')).join('')}</g>`;
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${names}</svg>`, 256, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels}${tiles}</svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
  ];
}
