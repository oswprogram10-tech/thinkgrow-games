import { PALETTE, WOODS, fabricTexture, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

export const linear = c => c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; });
export const hexLinear = c => '#' + c.map(v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)).toString(16).padStart(2, '0')).join('');
export const BASES = [linear(PALETTE.white), linear(PALETTE.white), linear(PALETTE.white), linear(WOODS.oak.base)];
export const TILES = {
  guard: [2, 2, 124, 92], rail: [130, 2, 124, 92], school: [258, 2, 124, 92], hat: [386, 2, 124, 92],
  backGuard: [2, 98, 252, 60], backRail: [258, 98, 252, 60], backSchool: [2, 162, 252, 60],
  flag: [258, 162, 252, 60], sign: [2, 226, 252, 60], radio: [258, 226, 124, 92],
  checked: [386, 226, 124, 92], schoolCard: [2, 290, 124, 156],
  pouch: [130, 322, 124, 60], sleeve: [258, 322, 124, 60], helmet: [386, 322, 124, 92],
};

async function atlas(ivory) {
  const paper = hexLinear(ivory), ink = hexLinear(linear(PALETTE.navy));
  const edge = hexLinear(linear(PALETTE.teal)), screen = hexLinear(linear(PALETTE.sky)), white = `rgb(${PALETTE.white.join(',')})`;
  const tile = (x, y, w, h, content, bg = paper) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="${bg}"/>${content}</g>`;
  const badge = (title, number) => `<rect x="6" y="6" width="116" height="84" rx="9" fill="none" stroke="${edge}" stroke-width="3"/><path d="M17 16h17v17H17z" fill="${edge}"/><path d="m20 24 4 5 8-10" stroke="${paper}" stroke-width="3" fill="none"/><text x="80" y="29" text-anchor="middle" font-size="14" fill="${ink}">안전팀 ${number}</text><text x="64" y="72" text-anchor="middle" font-size="44" font-weight="bold" fill="${ink}">${title}</text><path d="M20 81h88" stroke="${edge}" stroke-width="2"/>`;
  const back = title => `<rect x="5" y="5" width="246" height="54" rx="8" fill="none" stroke="${edge}" stroke-width="3"/><text x="128" y="44" text-anchor="middle" font-size="38" font-weight="bold" fill="${ink}">${title}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei">
    ${tile(0, 0, 128, 96, badge('경비', '01'))}
    ${tile(128, 0, 128, 96, badge('철도', '02'))}
    ${tile(256, 0, 128, 96, badge('학교', '03'))}
    ${tile(384, 0, 128, 96, `<path d="M64 10 97 21v25c-2 17-18 28-33 36-15-8-31-19-33-36V21z" fill="none" stroke="${edge}" stroke-width="5"/><path d="m46 44 12 13 25-29" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`)}
    ${tile(0, 96, 256, 64, back('시설 경비'))}
    ${tile(256, 96, 256, 64, back('철도 안전'))}
    ${tile(0, 160, 256, 64, back('학교 안전'))}
    ${tile(256, 160, 256, 64, `<path d="m17 31 10 10 19-23" stroke="#777777" fill="none" stroke-width="6"/><text x="151" y="44" font-size="38" text-anchor="middle" fill="#777777" font-weight="bold">안전 확인</text>`, white)}
    ${tile(0, 224, 256, 64, `<text x="128" y="46" font-size="45" text-anchor="middle" fill="${ink}" font-weight="bold">천천히</text>`)}
    ${tile(256, 224, 128, 96, `<rect x="5" y="7" width="118" height="82" rx="7" fill="none" stroke="${ink}" stroke-width="3"/><path d="M86 23v8m9-15v15m9-22v22" stroke="${ink}" stroke-width="5"/><rect x="15" y="16" width="27" height="10" rx="2" stroke="${ink}" stroke-width="2" fill="none"/><path d="M18 19h18" stroke="${ink}" stroke-width="3"/><text x="49" y="62" text-anchor="middle" font-size="47" font-weight="bold" fill="${ink}">02</text><text x="64" y="80" text-anchor="middle" font-size="13" fill="${ink}">안전 통신</text><path d="M53 10 78 10 44 85 25 85z" fill="${paper}" opacity=".16"/>`, screen)}
    ${tile(384, 224, 128, 96, `<path d="m20 28 10 10 20-24" stroke="${edge}" fill="none" stroke-width="6"/><text x="64" y="72" text-anchor="middle" font-size="31" fill="${ink}">점검 완료</text>`)}
    ${tile(0, 288, 128, 160, `<rect x="6" y="6" width="116" height="148" rx="9" stroke="${edge}" stroke-width="3" fill="none"/><rect x="19" y="17" width="90" height="28" rx="5" fill="${edge}"/><text x="64" y="37" font-size="17" text-anchor="middle" fill="${paper}">안전 도우미</text><circle cx="64" cy="70" r="15" fill="${edge}"/><path d="M40 106a24 23 0 0 1 48 0" fill="${edge}"/><text x="64" y="134" font-size="24" text-anchor="middle" fill="${ink}">학교 안전</text>`)}
    ${tile(128, 320, 128, 64, `<rect x="7" y="7" width="114" height="50" rx="5" stroke="#9a9a9a" stroke-width="2" fill="none"/><text x="64" y="44" font-size="33" text-anchor="middle" fill="#777777">안전</text>`, white)}
    ${tile(256, 320, 128, 64, `<text x="64" y="43" font-size="38" font-weight="bold" text-anchor="middle" fill="#777777">안전</text>`, white)}
    ${tile(384, 320, 128, 96, `<path d="M64 9 99 23v27c-3 17-19 28-35 35-16-7-32-18-35-35V23z" fill="none" stroke="${edge}" stroke-width="4"/><text x="64" y="56" text-anchor="middle" font-size="29" font-weight="bold" fill="${ink}">안전</text>`)}
  </g></svg>`;
  return drawing(svg, 512, 512);
}

export async function bundleTextures(ivory) {
  // The same recipes / seeds and one print atlas are reused by every variant.
  return Promise.all([
    fabricTexture(PALETTE.white, { seed: 200, size: 128 }),
    paintTexture(PALETTE.white, { seed: 201, size: 96, chips: 1 }),
    metalTexture(PALETTE.white, { seed: 202, size: 96 }),
    woodTexture('oak', { seed: 203, size: 128, marks: false }),
    atlas(ivory),
  ]);
}
