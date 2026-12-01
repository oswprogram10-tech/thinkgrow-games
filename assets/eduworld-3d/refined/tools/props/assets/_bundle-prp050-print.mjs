import { PALETTE as P, drawing } from '../../style.mjs';

export const hex = c => '#' + c.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
export const PRINT = {
  newspaper: Array.from({ length: 4 }, (_, i) => [i * 128, 0, 128, 160]),
  cover: Array.from({ length: 8 }, (_, i) => [(i % 4) * 128, 160 + Math.floor(i / 4) * 144, 128, 144]),
  label: Array.from({ length: 8 }, (_, i) => [(i % 4) * 128, 448 + Math.floor(i / 4) * 32, 128, 32]),
};

function picture(i, x, y, w, h) {
  const bg = [C.sky, C.mint, C.navy, C.peach, C.butter, C.sage, C.lilac, C.teal][i % 8];
  const cx = x + w / 2, cy = y + h / 2;
  let art = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${bg}"/>`;
  if (i % 4 === 0) {
    art += `<circle cx="${x + w * .76}" cy="${y + h * .23}" r="${h * .12}" fill="${C.butter}"/>
      <path d="M${x + 4} ${y + h - 5}L${x + w * .3} ${y + h * .38}L${x + w * .52} ${y + h - 5}Z" fill="${C.teal}"/>
      <path d="M${x + w * .35} ${y + h - 5}L${x + w * .7} ${y + h * .24}L${x + w - 3} ${y + h - 5}Z" fill="${C.sage}"/>`;
  } else if (i % 4 === 1) {
    art += `<path d="M${cx} ${y + h - 4}V${y + 15}" stroke="${C.oak || C.clay}" stroke-width="4"/>
      <ellipse cx="${cx - 13}" cy="${cy - 7}" rx="17" ry="10" transform="rotate(28 ${cx - 13} ${cy - 7})" fill="${C.teal}"/>
      <ellipse cx="${cx + 13}" cy="${cy - 19}" rx="17" ry="11" transform="rotate(-28 ${cx + 13} ${cy - 19})" fill="${C.sage}"/>
      <circle cx="${x + 15}" cy="${y + 14}" r="5" fill="${C.butter}"/>`;
  } else if (i % 4 === 2) {
    art += `<circle cx="${cx}" cy="${cy}" r="${h * .29}" fill="${C.peach}"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${h * .43}" ry="${h * .11}" transform="rotate(-25 ${cx} ${cy})" fill="none" stroke="${C.butter}" stroke-width="4"/>
      <path d="M${x + 13} ${y + 13}h8m-4 -4v8M${x + w - 18} ${y + h - 15}h8m-4 -4v8" stroke="${C.ivory}" stroke-width="2"/>`;
  } else {
    art += `<path d="M${cx - 31} ${cy + 24}v-41q18 -9 31 2q13 -11 31 -2v41q-16 -8 -31 1q-16 -9 -31 -1" fill="${C.ivory}" stroke="${C.clay}" stroke-width="2"/>
      <path d="M${cx} ${cy - 15}v39" stroke="${C.brass}" stroke-width="2"/>
      <path d="M${cx - 24} ${cy - 8}h16m-16 7h16m15 -7h15m-15 7h15" stroke="${C.teal}" stroke-width="2"/>`;
  }
  return art;
}

export async function printAtlas() {
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/><g font-family="WenQuanYi Zen Hei">`;
  const mastheads = ['어린이 신문', '우리 동네', '도서관 소식', '함께 읽어요'];
  const heads = ['작은 씨앗의 큰 여행', '친구와 함께 만드는 하루', '책 속에서 만난 세상', '오늘은 어떤 일이?'];
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    svg += `<g transform="translate(${x} 0)"><rect x="1" y="1" width="126" height="158" fill="${i % 2 ? C.cream : C.ivory}"/>
      <text x="8" y="13" font-size="5.8" fill="${C.navy}">어린이와 함께 보는 세상 · 제 ${24 + i}호</text>
      <text x="64" y="33" font-size="17" font-weight="bold" text-anchor="middle" fill="${C.navy}">${mastheads[i]}</text>
      <path d="M8 39H120M8 42H120" stroke="${C.navy}" stroke-width="1"/>
      <text x="8" y="54" font-size="8.3" font-weight="bold" fill="${C.charcoal}">${heads[i]}</text>`;
    svg += picture(i, 8, 61, 70, 49);
    for (let line = 0; line < 12; line++) {
      const y = 64 + line * 3.8;
      svg += `<path d="M84 ${y}h${29 - line % 3 * 3}" stroke="${C.warmGrey}" stroke-width="1.1"/>`;
    }
    svg += `<text x="8" y="122" font-size="6.5" font-weight="bold" fill="${C.charcoal}">생각이 자라는 이야기</text>`;
    for (let col = 0; col < 3; col++) for (let line = 0; line < 6; line++) {
      svg += `<path d="M${8 + col * 38} ${128 + line * 3.6}h${32 - (line + col) % 3 * 3}" stroke="${C.warmGrey}" stroke-width="1"/>`;
    }
    svg += `<path d="M2 157H126" stroke="${C.sand}"/><text x="120" y="155" font-size="4" text-anchor="end" fill="${C.navy}">${i + 1}</text></g>`;
  }
  const titles = ['과학 탐험', '숲 친구', '우주 여행', '우리 미술', '어린이 역사', '동물 친구', '생각 쑥쑥', '바다 이야기'];
  const accents = [C.teal, C.sage, C.navy, C.clay, C.clay, C.teal, C.lilac, C.teal];
  for (let i = 0; i < 8; i++) {
    const [x, y] = PRINT.cover[i];
    svg += `<g transform="translate(${x} ${y})"><rect x="1" y="1" width="126" height="142" rx="3" fill="${accents[i]}"/>
      <path d="M6 3V141" stroke="${C.ivory}" stroke-opacity=".5" stroke-width="1"/>
      <rect x="11" y="8" width="105" height="37" rx="3" fill="${C.ivory}"/>
      <text x="64" y="20" font-size="5.8" text-anchor="middle" fill="${C.navy}">어린이 도서관 · ${String(i + 1).padStart(2, '0')}</text>
      <text x="64" y="37" font-size="15" font-weight="bold" text-anchor="middle" fill="${C.navy}">${titles[i]}</text>`;
    svg += picture(i, 13, 51, 103, 71);
    svg += `<text x="14" y="135" font-size="6" fill="${C.ivory}">발견하는 즐거움 · 함께 읽어요</text>
      <rect x="94" y="127" width="20" height="10" fill="${C.ivory}"/>`;
    for (let j = 0; j < 9; j++) svg += `<path d="M${96 + j * 1.8} 129v6" stroke="${C.navy}" stroke-width="${j % 3 ? .7 : 1.2}"/>`;
    svg += '</g>';
  }
  const labels = ['오늘의 신문', '읽고 제자리에', '잡지 이야기', '과학 · 자연', '문화 · 예술', '새로 왔어요', '도서관 01', '도서관 02'];
  for (let i = 0; i < 8; i++) {
    const [x, y] = PRINT.label[i];
    svg += `<g transform="translate(${x} ${y})"><rect x="1" y="1" width="126" height="30" rx="4" fill="${C.ivory}"/>
      <rect x="3" y="3" width="122" height="26" rx="3" fill="none" stroke="${C.teal}"/>
      <text x="64" y="21" font-size="14" text-anchor="middle" fill="${C.navy}">${labels[i]}</text></g>`;
  }
  return drawing(svg + '</g></svg>', 512, 512);
}
