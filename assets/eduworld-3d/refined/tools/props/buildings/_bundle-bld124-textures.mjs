import { PALETTE, drawing, woodTexture, brickTexture, roofTexture } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const font = 'WenQuanYi Zen Hei, sans-serif';

function bird(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-32 8 Q-35-20-13-26 Q5-33 21-16 L36-12 24-4 Q22 25-6 27 Q-28 24-32 8Z" fill="${C.ivory}"/><path d="M-23 3 Q-5-12 11 5 Q1 22-17 17Z" fill="${C.butter}"/><circle cx="15" cy="-13" r="3" fill="${C.charcoal}"/><path d="M-7 23-12 34M3 24 7 33" stroke="${C.brass}" stroke-width="4"/></g>`;
}
function paw(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${C.ivory}"><ellipse cx="-31" cy="-12" rx="10" ry="14" transform="rotate(-25 -31 -12)"/><ellipse cx="-12" cy="-29" rx="10" ry="14" transform="rotate(-8 -12 -29)"/><ellipse cx="12" cy="-29" rx="10" ry="14" transform="rotate(8 12 -29)"/><ellipse cx="31" cy="-12" rx="10" ry="14" transform="rotate(25 31 -12)"/><path d="M-30 24Q-33 9-16 1Q-3-21 12-1Q34 7 31 24Q26 39 0 30Q-24 40-30 24Z"/></g>`;
}
function flower(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 15V39M0 31Q-25 15-22 33Q-8 43 0 34" stroke="${C.sage}" fill="${C.sage}" stroke-width="4"/><g fill="${C.ivory}"><ellipse cy="-17" rx="11" ry="16"/><ellipse cx="-17" cy="-4" rx="16" ry="11"/><ellipse cx="17" cy="-4" rx="16" ry="11"/><ellipse cx="-10" cy="15" rx="11" ry="15"/><ellipse cx="11" cy="15" rx="11" ry="15"/></g><circle r="10" fill="${C.butter}"/></g>`;
}
function butterfly(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-2 0C-48-48-52 15-7 10C-38 38-4 45 0 11C3 45 39 35 9 10C52 13 47-46 3 0Z" fill="${C.butter}"/><path d="M0-9V22M0-7-8-17M0-7 8-17" stroke="${C.charcoal}" stroke-width="4" fill="none"/><circle cx="-23" cy="-4" r="6" fill="${C.clay}"/><circle cx="24" cy="-4" r="6" fill="${C.clay}"/></g>`;
}

export async function bundleTextures() {
  const titles = [
    ['야생동물 구조교육관', '구조 · 돌봄 · 생태교육', C.teal, paw],
    ['야생동물 구조교육관', '야생동물과 함께하는 동네', C.clay, paw],
    ['생물다양성 전시관', '숲과 습지의 작은 친구들', C.navy, flower],
    ['생물다양성', '전시관 · 우리 동네 생태탐험', C.teal, flower],
  ];
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512">${titles.map(([title, sub, color, icon], i) => `<g transform="translate(0 ${i * 128})"><rect width="1024" height="128" fill="${color}"/><rect x="6" y="6" width="1012" height="116" rx="9" fill="none" stroke="${C.ivory}" stroke-width="3"/>${icon(i === 3 ? 145 : 70, 60, i === 3 ? 1.25 : 1.05)}<text x="${i === 3 ? 610 : 560}" y="${i === 3 ? 72 : 60}" text-anchor="middle" fill="${C.ivory}" font-family="${font}" font-size="${i === 3 ? 76 : 49}" font-weight="bold">${title}</text><text x="${i === 3 ? 610 : 560}" y="108" text-anchor="middle" fill="${C.ivory}" font-family="${font}" font-size="${i === 3 ? 30 : 27}">${sub}</text></g>`).join('')}</svg>`;
  const cells = [
    ['18-10', '구조교육관'], ['18-12', '생태교실'], ['18-11', '생물다양성'], ['18-13', '생태탐험'],
    ['관람 안내', '09:00–18:00'], ['어서오세요', '개관중'], ['직원 출입', '관계자 전용'], ['분리수거', '깨끗한 동네'],
    ['야생동물', '구조와 돌봄'], ['생태 탐험', '동네의 새'], ['우리의 숲', '함께 지켜요'], ['곤충 관찰', '생물다양성'],
    ['구조 상자', '조용히 해요'], ['교육 자료', '동네 생태'], ['물 주기', '작은 정원'], ['기증 안내', '배움 나눔'],
  ];
  const info = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells.map(([a, b], i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    const picture = i === 8 || i === 9 ? bird(64, 48, .72) : i === 10 ? flower(64, 43, .65) : i === 11 ? butterfly(64, 45, .63) : '';
    const bg = i < 4 ? C.navy : i >= 8 && i < 12 ? C.teal : C.ivory;
    const ink = i < 4 || i >= 8 && i < 12 ? C.ivory : C.navy;
    return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="${bg}"/><rect x="4" y="4" width="120" height="120" rx="6" fill="none" stroke="${C.brass}" stroke-width="3"/>${picture}<text x="64" y="${picture ? 94 : 56}" text-anchor="middle" font-family="${font}" font-size="${i < 4 ? 30 : 22}" fill="${ink}" font-weight="bold">${a}</text><text x="64" y="${picture ? 116 : 91}" text-anchor="middle" font-family="${font}" font-size="18" fill="${ink}">${b}</text></g>`;
  }).join('')}</svg>`;
  return [
    await drawing(signs, 512, 256),
    await drawing(info, 256, 256),
    await woodTexture('oak', { size: 128, marks: false, seed: 124 }),
    await brickTexture(PALETTE.sand, { size: 256, rows: 10, seed: 124 }),
    await roofTexture(PALETTE.steel, { size: 256, rows: 6, seed: 124 }),
  ];
}
