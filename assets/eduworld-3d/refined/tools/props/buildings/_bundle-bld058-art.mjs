import { PALETTE, drawing, woodTexture, tileTexture, brickTexture } from '../../style.mjs';

export const TYPES = [255, 256, 257, 258];
export const NAMES = ['중앙멸균공급실', '병원 조제실', '의료세탁 지원동', '독립형 호스피스'];
export const hex = (name) => '#' + PALETTE[name].map((v) => v.toString(16).padStart(2, '0')).join('');
const accents = ['teal', 'sage', 'sky', 'peach'];

// Every building embeds the same six small textures, including both label atlases.
export async function makeTextures() {
  const subtitles = ['세척 · 포장 · 멸균 · 공급', '정확한 조제 · 따뜻한 복약 안내', '깨끗한 린넨 · 안전한 세탁', '편안한 하루 · 함께하는 돌봄'];
  const signs = NAMES.map((name, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="512" height="64" fill="${hex('ivory')}"/>
    <rect x="3" y="3" width="506" height="58" rx="6" fill="none" stroke="${hex(accents[i])}" stroke-width="4"/>
    <rect x="12" y="12" width="40" height="40" rx="10" fill="${hex(accents[i])}"/>
    <path d="M32 21v22m-11-11h22" stroke="${hex('ivory')}" stroke-width="7"/>
    <text x="282" y="34" font-size="33" text-anchor="middle" fill="${hex('navy')}" textLength="405" lengthAdjust="spacingAndGlyphs">${name}</text>
    <text x="282" y="52" font-size="12" text-anchor="middle" fill="${hex('navy')}">${subtitles[i]}</text>
  </g>`).join('');
  const cells = [
    ['25-5', '멸균공급', 'teal'], ['25-6', '병원조제', 'sage'], ['25-7', '의료세탁', 'navy'], ['25-8', '호스피스', 'clay'],
    ['손 소독', '함께 지켜요', 'mint'], ['업무 안내', '09:00–18:00', 'ivory'], ['분리수거', '깨끗한 동네', 'sage'], ['출입 안내', '관계자 전용', 'butter'],
    ['내복약', '01 · 처방 확인', 'mint'], ['외용약', '02 · 용법 확인', 'peach'], ['조제약', '03 · 정확하게', 'butter'], ['냉장약', '04 · 온도 확인', 'sky'],
    ['처방전', '05 · 복약 안내', 'lilac'], ['청결 구역', '포장 · 보관', 'mint'], ['오염 린넨', '분리 · 수거', 'peach'], ['면회 안내', '조용히 쉬어요', 'blush'],
  ].map(([top, bottom, color], i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">
    <rect width="64" height="64" fill="${hex(color)}"/><rect x="2" y="2" width="60" height="60" rx="5" fill="none" stroke="${hex('ivory')}" stroke-width="2"/>
    <text x="32" y="29" text-anchor="middle" font-size="${i < 4 ? 19 : 14}" fill="${hex(i < 4 ? 'ivory' : 'navy')}">${top}</text>
    <text x="32" y="47" text-anchor="middle" font-size="8" fill="${hex(i < 4 ? 'ivory' : 'navy')}">${bottom}</text>
  </g>`).join('');
  const equipment = [
    `<rect x="5" y="9" width="54" height="45" rx="5" fill="${hex('mint')}"/><path d="M16 31l9 9 23-22" stroke="${hex('teal')}" stroke-width="5" fill="none"/><text x="32" y="59" text-anchor="middle" font-size="9">멸균 완료</text>`,
    `<rect x="3" y="6" width="58" height="40" rx="4" fill="${hex('navy')}"/><text x="32" y="26" text-anchor="middle" font-size="17" fill="${hex('mint')}">134°C</text><text x="32" y="40" text-anchor="middle" font-size="9" fill="${hex('mint')}">STERILE</text><text x="32" y="58" text-anchor="middle" font-size="10">멸균 중</text>`,
    `<text x="32" y="15" text-anchor="middle" font-size="10">공급 기록</text><path d="M10 24h44M10 33h44M10 42h44M10 51h44M20 21v33M43 21v33" stroke="${hex('teal')}" stroke-width="2"/>`,
    `<rect x="19" y="14" width="26" height="39" rx="5" fill="${hex('mint')}"/><rect x="17" y="7" width="30" height="10" rx="2" fill="${hex('teal')}"/><text x="32" y="39" text-anchor="middle" font-size="19">Rx</text>`,
    `<path d="M15 23h34v31H15z" fill="${hex('peach')}"/><path d="M12 17h40v9H12z" fill="${hex('ivory')}"/><path d="M24 39h16m-8-8v16" stroke="${hex('clay')}" stroke-width="4"/>`,
    `<rect x="3" y="4" width="58" height="56" rx="3" fill="${hex('navy')}"/><path d="M7 36h10l4-9 5 18 7-30 6 22h18" stroke="${hex('mint')}" stroke-width="2" fill="none"/><text x="48" y="17" text-anchor="middle" font-size="10" fill="${hex('ivory')}">72</text>`,
    `<circle cx="46" cy="16" r="8" fill="${hex('butter')}"/><path d="M0 47L20 26l18 22 13-16 13 14v18H0z" fill="${hex('sage')}"/><path d="M0 52l28-11 20 9 16-4v18H0z" fill="${hex('mint')}"/><path d="M13 57q12-19 38-15" stroke="${hex('ivory')}" stroke-width="5" fill="none"/>`,
    `<circle cx="32" cy="32" r="27" fill="${hex('ivory')}" stroke="${hex('teal')}" stroke-width="4"/><path d="M32 12v4m20 16h-4M32 52v-4M12 32h4M32 18v15l12 6" stroke="${hex('navy')}" stroke-width="3" fill="none"/>`,
    `<rect x="3" y="5" width="58" height="36" rx="3" fill="${hex('navy')}"/><text x="32" y="27" text-anchor="middle" font-size="20" fill="${hex('mint')}">60°C</text><text x="32" y="56" text-anchor="middle" font-size="11">살균 세탁</text>`,
    `<rect x="3" y="5" width="58" height="36" rx="3" fill="${hex('navy')}"/><text x="32" y="27" text-anchor="middle" font-size="20" fill="${hex('sky')}">03:20</text><text x="32" y="56" text-anchor="middle" font-size="11">헹굼 완료</text>`,
    `<rect x="3" y="5" width="58" height="36" rx="3" fill="${hex('navy')}"/><text x="32" y="27" text-anchor="middle" font-size="20" fill="${hex('butter')}">45°C</text><text x="32" y="56" text-anchor="middle" font-size="11">저온 건조</text>`,
    `<text x="32" y="17" text-anchor="middle" font-size="11">복약 안내</text><path d="M12 27h39M12 36h31M12 45h37M12 54h24" stroke="${hex('teal')}" stroke-width="3"/>`,
    `<path d="M17 37c-15-23 6-32 15-12 9-20 30-11 15 12L32 51z" fill="${hex('blush')}"/><path d="M32 51v10M20 51q5 9 12 6m12-6q-5 9-12 6" stroke="${hex('sage')}" stroke-width="3" fill="none"/>`,
    `<text x="32" y="18" text-anchor="middle" font-size="11">포장 · 검수</text><path d="M10 24h44v30H10zM23 24v30M40 24v30M10 39h44" fill="none" stroke="${hex('teal')}" stroke-width="2"/>`,
    `<path d="M11 22h42v33H11z" fill="${hex('sky')}"/><path d="M18 22v-8h28v8M17 32h30M17 40h30M17 48h30" fill="none" stroke="${hex('ivory')}" stroke-width="3"/>`,
    `<path d="M12 35l20-20 20 20v22H12z" fill="${hex('butter')}"/><path d="M7 36l25-26 25 26" stroke="${hex('teal')}" stroke-width="5" fill="none"/><path d="M22 40q0-12 10-3 10-9 10 3L32 50z" fill="${hex('peach')}"/>`,
  ].map((picture, i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})"><rect width="64" height="64" fill="${hex('ivory')}"/>${picture}</g>`).join('');
  const svg = (body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g font-family="WenQuanYi Zen Hei" fill="${hex('navy')}">${body}</g></svg>`;
  return [
    await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(PALETTE.cream, { size: 128, count: 4, grout: PALETTE.sand }),
    await brickTexture(PALETTE.peach, { size: 128, rows: 8, mortar: PALETTE.cream }),
    await drawing(svg(signs, 512, 256), 512, 256),
    await drawing(svg(cells, 256, 256), 256, 256),
    await drawing(svg(equipment, 256, 256), 256, 256),
  ];
}
