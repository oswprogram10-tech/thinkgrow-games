import { PALETTE as P, roofTexture, woodTexture, brickTexture, drawing } from '../../style.mjs';

export const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
export const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
export const linear = c => [...c.map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];

const text = (x, y, content, size, color = P.charcoal) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${hex(color)}">${content}</text>`;
export const CELLS = {
  local: [0, 0, 512, 64], modern: [0, 64, 512, 64],
  localNumber: [0, 128, 128, 64], modernNumber: [128, 128, 128, 64],
  hours: [256, 128, 128, 64], welcome: [384, 128, 128, 64],
  exit: [0, 192, 128, 64], recycling: [128, 192, 128, 64],
  archive: [256, 192, 128, 64], tickets: [384, 192, 128, 64],
};

let cached;
export function sharedTextures() {
  return cached ??= makeTextures();
}
async function makeTextures() {
  const sign = (y, title, color) => `<rect x="0" y="${y}" width="512" height="64" fill="${hex(color)}"/><rect x="5" y="${y + 5}" width="502" height="54" rx="4" fill="none" stroke="${hex(P.ivory)}" stroke-width="2"/>${text(256, y + 49, title, 48, P.ivory)}`;
  const small = (x, y, title, subtitle = '', color = P.teal) => `<rect x="${x}" y="${y}" width="128" height="64" fill="${hex(P.ivory)}"/><rect x="${x + 4}" y="${y + 4}" width="120" height="56" rx="4" fill="none" stroke="${hex(color)}" stroke-width="3"/>${text(x + 64, y + (subtitle ? 27 : 42), title, subtitle ? 20 : 29, color)}${subtitle ? text(x + 64, y + 49, subtitle, 15) : ''}`;
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    ${sign(0, '향토사박물관', mix(P.teal, P.charcoal, 0.2))}
    ${sign(64, '근현대사박물관', P.navy)}
    ${small(0, 128, '12-5')}${small(128, 128, '12-6', '', P.navy)}
    ${small(256, 128, '관람 안내', '09:00 - 18:00')}${small(384, 128, '무료 관람', '어린이 환영', P.clay)}
    ${small(0, 192, '비상구')}${small(128, 192, '분리수거', '', P.navy)}
    ${small(256, 192, '자료실', '기록을 모아요', P.clay)}${small(384, 192, '안내', '어서 오세요')}
  </svg>`;
  const poster = (x, title, base, picture, footer) => `<g transform="translate(${x},0)"><rect width="64" height="128" fill="${hex(base)}"/><rect x="4" y="5" width="56" height="118" rx="2" fill="none" stroke="${hex(P.ivory)}" stroke-width="2"/>${text(32, 24, title, 12)}${picture}${text(32, 110, footer, 10)}</g>`;
  const village = `<circle cx="45" cy="43" r="10" fill="${hex(P.butter)}"/><path d="M8 78L23 52L38 78M28 78L45 46L59 78" fill="${hex(P.sage)}"/><rect x="16" y="73" width="34" height="18" fill="${hex(P.cream)}"/><path d="M10 76L33 61L56 76Z" fill="${hex(P.navy)}"/><path d="M10 78H56M18 73H49" stroke="${hex(P.charcoal)}" stroke-width="2"/><rect x="28" y="78" width="8" height="13" fill="${hex(P.clay)}"/>`;
  const pottery = `<rect x="10" y="86" width="44" height="6" fill="${hex(P.navy)}"/><path d="M21 48H43L40 60Q54 85 37 86H27Q10 85 24 60Z" fill="${hex(P.clay)}"/><path d="M22 50H42M20 72H44M21 77H43" stroke="${hex(P.cream)}" stroke-width="2"/><rect x="13" y="93" width="38" height="3" fill="${hex(P.sand)}"/>`;
  const tram = `<path d="M5 88H60M12 95L54 85" stroke="${hex(P.charcoal)}" stroke-width="2"/><rect x="10" y="53" width="45" height="32" rx="4" fill="${hex(P.clay)}"/><rect x="14" y="57" width="9" height="14" fill="${hex(P.sky)}"/><rect x="27" y="57" width="9" height="14" fill="${hex(P.sky)}"/><rect x="40" y="57" width="10" height="14" fill="${hex(P.sky)}"/><path d="M21 52L30 42L43 52M7 39H58" fill="none" stroke="${hex(P.charcoal)}" stroke-width="2"/><circle cx="20" cy="84" r="4" fill="${hex(P.charcoal)}"/><circle cx="46" cy="84" r="4" fill="${hex(P.charcoal)}"/>`;
  const camera = `<rect x="10" y="58" width="45" height="28" rx="4" fill="${hex(P.navy)}"/><path d="M20 58L25 51H42L47 58" fill="${hex(P.charcoal)}"/><circle cx="34" cy="72" r="11" fill="${hex(P.ivory)}"/><circle cx="34" cy="72" r="7" fill="${hex(P.teal)}"/><rect x="13" y="62" width="7" height="4" fill="${hex(P.butter)}"/><path d="M13 45L21 34L28 45M39 42L47 31L55 42" fill="none" stroke="${hex(P.clay)}" stroke-width="2"/>`;
  const artifacts = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${hex(P.ivory)}"/>
    ${poster(0, '우리 고장', P.peach, village, '마을의 어제')}
    ${poster(64, '생활 유물', P.butter, pottery, '옛 물건 이야기')}
    ${poster(128, '근대의 거리', P.mint, tram, '도시의 발자취')}
    ${poster(192, '기억의 시간', P.sky, camera, '사진 속 동네')}
    <rect x="4" y="136" width="248" height="112" rx="3" fill="${hex(P.cream)}"/>
    ${text(128, 159, '동네의 시간을 걷다', 20, P.navy)}
    <path d="M18 204H238" stroke="${hex(P.teal)}" stroke-width="5"/>
    ${[30, 94, 158, 222].map((x, i) => `<circle cx="${x}" cy="204" r="7" fill="${hex([P.clay, P.teal, P.navy, P.brass][i])}"/>${text(x, 186, ['1900', '1950', '2000', '오늘'][i], 12)}<rect x="${x - 16}" y="219" width="32" height="4" fill="${hex(P.sand)}"/>`).join('')}
  </svg>`;
  // The same six images, in the same order, are embedded by every variant.
  return [
    await roofTexture(mix(P.navy, P.teal, 0.32), { size: 128, rows: 8, seed: 110 }),
    await roofTexture(P.clay, { size: 128, rows: 8, seed: 110 }),
    await woodTexture('oak', { size: 128, seed: 110, marks: false }),
    await brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 110 }),
    await drawing(signs, 512, 256),
    await drawing(artifacts, 256, 256),
  ];
}
