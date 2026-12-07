import { PALETTE, drawing, woodTexture } from '../../style.mjs';

const hex = name => '#' + PALETTE[name].map(v => v.toString(16).padStart(2, '0')).join('');
const names = ['부르즈 할리파', '상하이 타워', '타이베이 101', '롯데월드타워'];
const english = ['BURJ KHALIFA', 'SHANGHAI TOWER', 'TAIPEI 101', 'LOTTE WORLD TOWER'];
const accents = ['butter', 'mint', 'brass', 'lilac'];
let cached;
export async function makeTextures() {
  if (cached) return cached;
  const signs = names.map((name, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="512" height="64" fill="${hex('ivory')}"/>
    <rect x="3" y="3" width="506" height="58" rx="8" fill="none" stroke="${hex(accents[i])}" stroke-width="6"/>
    <circle cx="29" cy="31" r="17" fill="${hex('teal')}"/>
    <path d="M22 40V26h5V17h4v11h5v12" fill="none" stroke="${hex('ivory')}" stroke-width="3"/>
    <text x="276" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" font-weight="bold" fill="${hex('navy')}">${name}</text>
    <text x="276" y="51" text-anchor="middle" font-family="sans-serif" font-size="12" letter-spacing="2" fill="${hex('charcoal')}">${english[i]} · 전망대</text>
  </g>`).join('');
  const labels = ['60-1', '60-2', '60-3', '60-4', '안내', '관람 시간', '재활용', '일반 쓰레기', '전망대 ↑', '환영합니다', '직원 전용', '소화전', '101', '우편', '영업중', '금연'];
  const info = labels.map((text, i) => {
    const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
    return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="60" height="60" rx="6" fill="${hex(i < 4 ? 'navy' : 'ivory')}" stroke="${hex('teal')}" stroke-width="3"/>
      <text x="32" y="${text.length > 4 ? 29 : 38}" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="${i < 4 ? 23 : text.length > 4 ? 11 : 15}" fill="${hex(i < 4 ? 'ivory' : 'navy')}">${text}</text>
      ${i === 5 ? '<text x="32" y="45" font-size="10" text-anchor="middle" fill="#5c708c">10:00–20:00</text>' : ''}
      ${i === 6 ? `<path d="M24 49l8-12 8 12z" fill="none" stroke="${hex('teal')}" stroke-width="2"/>` : ''}
    </g>`;
  }).join('');
  const awnings = accents.map((accent, row) => Array.from({ length: 10 }, (_, i) => `<rect x="${i * 25.6}" y="${row * 64}" width="25.6" height="64" fill="${hex(i % 2 ? accent : 'ivory')}"/>`).join('')).join('');
  cached = await Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${info}</svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 60, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${awnings}</svg>`, 256, 256),
  ]);
  return cached;
}
