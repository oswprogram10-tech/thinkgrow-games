// The same five small texture images are reused by all four buildings.
import { PALETTE, drawing, woodTexture, brickTexture, concreteTexture } from '../../style.mjs';

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const names = ['철도 승무원 승무동', '철도 승무원 승무동', '철도 보선장비고', '철도 보선장비고'];
  const subtitles = ['승무 준비 · 휴게실  /  08-1', '운행 지원 · 승무실  /  08-2', '선로 점검 · 장비 정비  /  09-1', '보선 작업 · 장비 관리  /  09-2'];
  const colors = ['#386c69', '#9c6552', '#386c69', '#9c6552'];
  const signs = names.map((name, i) => {
    const y = i * 64;
    return `<g transform="translate(0 ${y})"><rect width="512" height="64" fill="${colors[i]}"/>
      <rect x="3" y="3" width="506" height="58" rx="3" fill="none" stroke="#eee5c9" stroke-width="2"/>
      <g fill="none" stroke="#f4eed8" stroke-width="2.8"><rect x="18" y="13" width="30" height="31" rx="5"/>
      <path d="M23 19h20v12H23z M25 46l-5 7m22-7 5 7 M23 38h3m14 0h3"/></g>
      <text x="282" y="31" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#fff6db">${name}</text>
      <text x="282" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#f2e4bd">${subtitles[i]}</text></g>`;
  }).join('');
  const entries = [
    ['08-1', '승무동'], ['08-2', '승무동'], ['09-1', '장비고'], ['09-2', '장비고'],
    ['승무원', '전용'], ['운행', '준비실'], ['보선', '사무실'], ['안전', '제일'],
    ['01', '점검선'], ['02', '정비선'], ['03', '보관선'], ['비상구', 'EXIT'],
    ['분리', '수거'], ['공구', '보관'], ['점검', '기록'], ['휴게실', '승무지원'],
  ];
  const labels = entries.map(([a, b], i) => {
    const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
    return `<g transform="translate(${x} ${y})"><rect x="1" y="1" width="62" height="62" rx="4" fill="${i >= 8 && i <= 10 ? '#3d6a67' : '#f5eed9'}"/>
      <rect x="4" y="4" width="56" height="56" rx="2" fill="none" stroke="#ab9072" stroke-width="2"/>
      <text x="32" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i < 4 || (i >= 8 && i <= 10) ? 24 : 18}" fill="${i >= 8 && i <= 10 ? '#fff1cf' : '#3b6562'}">${a}</text>
      <text x="32" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${i >= 8 && i <= 10 ? '#fff1cf' : '#77634f'}">${b}</text></g>`;
  }).join('');
  cached = [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels}</svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(PALETTE.clay, { size: 128, rows: 8, mortar: PALETTE.sand }),
    await concreteTexture(PALETTE.sand, { size: 128, joint: 0 }),
  ];
  return cached;
}
