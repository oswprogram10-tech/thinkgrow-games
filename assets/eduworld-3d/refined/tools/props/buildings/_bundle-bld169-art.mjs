import { PALETTE as P, roofTexture, woodTexture, brickTexture, drawing } from '../../style.mjs';

export const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
export const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
export const linear = c => [...c.map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const text = (x, y, value, size, color = P.charcoal) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${hex(color)}">${value}</text>`;

export const CELLS = {
  ship: [80, 0, 352, 64], communication: [80, 64, 352, 64],
  shipNumber: [0, 128, 128, 64], communicationNumber: [128, 128, 128, 64],
  hours: [256, 128, 128, 64], welcome: [384, 128, 128, 64],
  exit: [0, 192, 128, 64], recycling: [128, 192, 128, 64],
  tickets: [256, 192, 128, 64], archive: [384, 192, 128, 64],
};

let cached;
export function sharedTextures() { return cached ??= makeTextures(); }

async function makeTextures() {
  const title = (y, value, color) => `<rect y="${y}" width="512" height="64" fill="${hex(color)}"/><rect x="5" y="${y + 5}" width="502" height="54" rx="4" fill="none" stroke="${hex(P.cream)}" stroke-width="2"/>${text(256, y + 51, value, 56, P.ivory)}`;
  const small = (x, y, value, sub = '', color = P.navy) => `<rect x="${x}" y="${y}" width="128" height="64" fill="${hex(P.cream)}"/><rect x="${x + 4}" y="${y + 4}" width="120" height="56" rx="3" fill="none" stroke="${hex(color)}" stroke-width="3"/>${text(x + 64, y + (sub ? 29 : 43), value, sub ? 22 : 29, color)}${sub ? text(x + 64, y + 50, sub, 15) : ''}`;
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    ${title(0, '선박박물관', P.navy)}${title(64, '통신박물관', mix(P.teal, P.charcoal, 0.23))}
    ${small(0, 128, '24-4')}${small(128, 128, '24-5', '', P.teal)}
    ${small(256, 128, '관람 안내', '09:00 - 18:00')}${small(384, 128, '무료 관람', '어린이 환영', P.clay)}
    ${small(0, 192, '비상구')}${small(128, 192, '분리수거', '', P.teal)}
    ${small(256, 192, '안내', '어서 오세요')}${small(384, 192, '자료실', '기록을 모아요', P.clay)}
  </svg>`;
  const poster = (x, name, color, picture, footer) => `<g transform="translate(${x},0)"><rect width="64" height="128" fill="${hex(color)}"/><rect x="4" y="5" width="56" height="118" rx="2" fill="none" stroke="${hex(P.ivory)}" stroke-width="2"/>${text(32, 24, name, 12)}${picture}${text(32, 112, footer, 10)}</g>`;
  const boat = `<path d="M8 76H57L48 91H21Z" fill="${hex(P.navy)}"/><path d="M31 36V76M10 96Q18 90 26 96T43 96T59 96" fill="none" stroke="${hex(P.teal)}" stroke-width="2"/><path d="M29 42L12 70H29ZM34 45V70H54Z" fill="${hex(P.ivory)}"/><path d="M31 34L43 38L31 42Z" fill="${hex(P.clay)}"/>`;
  const anchor = `<circle cx="32" cy="44" r="6" fill="none" stroke="${hex(P.navy)}" stroke-width="4"/><path d="M32 50V91M21 62H43M12 75Q13 91 32 94Q51 91 52 75M8 79L12 71L20 77M44 77L52 71L56 79" fill="none" stroke="${hex(P.navy)}" stroke-width="4"/>`;
  const telephone = `<path d="M17 58Q32 49 48 58L44 67Q32 62 21 67Z" fill="${hex(P.navy)}"/><path d="M21 69H44L52 90H12Z" fill="${hex(P.clay)}"/><circle cx="32" cy="78" r="9" fill="${hex(P.cream)}"/><circle cx="32" cy="78" r="5" fill="${hex(P.navy)}"/><path d="M17 60Q8 64 12 73" fill="none" stroke="${hex(P.charcoal)}" stroke-width="2"/>`;
  const radio = `<rect x="9" y="57" width="47" height="35" rx="4" fill="${hex(P.navy)}"/><path d="M15 55L45 35" stroke="${hex(P.charcoal)}" stroke-width="2"/><rect x="35" y="64" width="15" height="6" fill="${hex(P.butter)}"/><circle cx="23" cy="75" r="10" fill="${hex(P.cream)}"/><path d="M17 70H29M15 75H31M17 80H29" stroke="${hex(P.teal)}" stroke-width="2"/><circle cx="40" cy="81" r="4" fill="${hex(P.brass)}"/><circle cx="50" cy="81" r="3" fill="${hex(P.brass)}"/>`;
  const art = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${hex(P.cream)}"/>
    ${poster(0, '바다로 가요', P.sky, boat, '배의 이야기')}
    ${poster(64, '항해의 역사', P.butter, anchor, '닻과 나침반')}
    ${poster(128, '여보세요', P.peach, telephone, '마음을 잇다')}
    ${poster(192, '전파 이야기', P.mint, radio, '소리를 전해요')}
    <g transform="translate(0,132)"><rect x="3" y="3" width="122" height="118" rx="4" fill="${hex(P.sky)}"/>${text(64, 26, '바다의 길', 18, P.navy)}
    <path d="M12 92Q37 42 66 72T116 48M12 103Q37 53 66 83T116 59" fill="none" stroke="${hex(P.ivory)}" stroke-width="2"/>
    <circle cx="42" cy="68" r="7" fill="${hex(P.clay)}"/><circle cx="99" cy="68" r="7" fill="${hex(P.navy)}"/>${text(64, 113, '함께 떠나는 항해', 10)}</g>
    <g transform="translate(128,132)"><rect x="3" y="3" width="122" height="118" rx="4" fill="${hex(P.peach)}"/>${text(64, 26, '마음을 잇다', 17, P.navy)}
    <path d="M14 72H114" stroke="${hex(P.teal)}" stroke-width="4"/>
    ${[22, 64, 106].map((x, i) => `<circle cx="${x}" cy="72" r="7" fill="${hex([P.clay, P.navy, P.teal][i])}"/>${text(x, 53, ['전화', '라디오', '통신'][i], 12)}<rect x="${x - 10}" y="87" width="20" height="3" fill="${hex(P.ivory)}"/>`).join('')}
    ${text(64, 113, '소식이 오가는 동네', 10)}</g>
  </svg>`;
  // Every model embeds the same five images. Only material tints differ.
  return [
    await roofTexture(mix(P.navy, P.teal, 0.28), { size: 128, rows: 7, seed: 169 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 169 }),
    await brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 169 }),
    await drawing(signs, 512, 256),
    await drawing(art, 256, 256),
  ];
}
