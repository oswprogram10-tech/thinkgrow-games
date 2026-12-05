import { PALETTE as P, drawing, woodTexture, roofTexture } from '../../style.mjs';
import sharp from 'sharp';

// Every gallery embeds the same five images; variants select regions of the atlases.
let shared;
const font = 'font-family="WenQuanYi Zen Hei, sans-serif"';
const colors = ['#28584c', '#64425b', '#285e68', '#8a4934'];

function signs() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    ${colors.map((color, i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
      <rect width="256" height="128" fill="${color}"/>
      <rect x="5" y="5" width="246" height="118" rx="3" fill="none" stroke="#d5b274" stroke-width="2"/>
      <path d="M112 42L128 13L144 42Z" fill="#f4e9ca"/>
      <circle cx="139" cy="22" r="7" fill="#ce9c3b"/>
      <text x="128" y="82" text-anchor="middle" ${font} font-weight="bold" font-size="37" fill="#fff1cf">${i < 2 ? '현대미술관' : '디자인미술관'}</text>
      <text x="128" y="110" text-anchor="middle" ${font} font-size="17" fill="#ebd6a3">${['우리 동네의 새로운 시선', '빛과 색 · 기획전시', '일상을 만드는 상상', '형태와 쓰임 · 특별전'][i]}</text>
    </g>`).join('')}
  </svg>`;
}

function labels() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/>
    ${['5-2A', '5-2B', '5-3A', '5-3B'].map((text, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 28})"><rect x="2" y="2" width="124" height="24" rx="3" fill="${colors[i]}"/><text x="64" y="21" text-anchor="middle" ${font} font-size="21" fill="#fff2d5">${text}</text></g>`).join('')}
    <rect x="2" y="58" width="252" height="26" fill="#28584c"/>
    <text x="128" y="78" text-anchor="middle" ${font} font-size="19" fill="#fff2d5">관람중 10:00–18:00</text>
    <text x="128" y="106" text-anchor="middle" ${font} font-size="20" fill="#28584c">직원 출입구</text>
    <text x="128" y="134" text-anchor="middle" ${font} font-size="20" fill="#28584c">안내 · 매주 월요일 휴관</text>
    ${['오늘의 전시', '디자인 산책'].map((text, i) => `<g transform="translate(${i * 128},140)"><rect x="3" y="3" width="122" height="60" fill="${i ? '#8a4934' : '#64425b'}"/><text x="64" y="28" text-anchor="middle" ${font} font-size="19" fill="#fff2d5">${text}</text><text x="64" y="51" text-anchor="middle" ${font} font-size="16" fill="#f0d8a2">무료 관람 →</text></g>`).join('')}
    <text x="64" y="225" text-anchor="middle" ${font} font-size="19" fill="#28584c">종이</text>
    <text x="192" y="225" text-anchor="middle" ${font} font-size="19" fill="#28584c">재활용</text>
    <text x="128" y="250" text-anchor="middle" ${font} font-size="16" fill="#28584c">작품 · 새로운 시선</text>
  </svg>`;
}

function art() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f0e4c7"/>
    <g><rect x="8" y="8" width="112" height="112" fill="#d3936b"/><circle cx="46" cy="45" r="24" fill="#eed88f"/><path d="M8 91Q38 40 75 82T120 72V120H8Z" fill="#326f6d"/><path d="M8 106Q52 77 79 106T120 102" fill="none" stroke="#f0e4c7" stroke-width="5"/></g>
    <g transform="translate(128)"><rect x="8" y="8" width="112" height="112" fill="#394f73"/><circle cx="70" cy="48" r="30" fill="#dbc1cf"/><circle cx="81" cy="40" r="27" fill="#394f73"/><path d="M12 96L40 59L74 103L96 73L120 115H12Z" fill="#d8ad68"/></g>
    <g transform="translate(0 128)"><rect x="8" y="8" width="112" height="112" fill="#debd6e"/><path d="M20 102V28H60V66H100V102Z" fill="#327777"/><rect x="69" y="18" width="35" height="35" fill="#b9604d"/><circle cx="44" cy="87" r="15" fill="#f0e4c7"/></g>
    <g transform="translate(128 128)"><rect x="8" y="8" width="112" height="112" fill="#d0d9c6"/><path d="M23 88V37Q23 22 40 22H76V68H94V88ZM34 88V109M81 88V109" fill="none" stroke="#9c543c" stroke-width="10"/><path d="M28 47H73" stroke="#e9ce8b" stroke-width="6"/></g>
  </svg>`;
}

async function softRoof() {
  const source = await roofTexture(P.white, { size: 128, rows: 4, seed: 300 });
  // Keep the slate material's original colour; only soften the tile recipe's contrast.
  return { ...source, data: await sharp(source.data).linear(.32, 255 * .68).jpeg({ quality: 86 }).toBuffer() };
}

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(signs(), 512, 256),
    drawing(labels(), 256, 256),
    drawing(art(), 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 300 }),
    softRoof(),
  ]);
}
