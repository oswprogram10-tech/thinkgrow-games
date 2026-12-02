import { PALETTE, WOODS, fabricTexture, woodTexture, drawing } from '../../style.mjs';

const svg = (body, w = 512, h = 512) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
const font = 'font-family="WenQuanYi Zen Hei,sans-serif"';
const border = (x, y, w, h, stroke = '#b4b4b4', dash = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="none" stroke="${stroke}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
const text = (s, x, y, size, color = '#646464') => `<text x="${x}" y="${y}" ${font} text-anchor="middle" font-size="${size}" fill="${color}">${s}</text>`;

export const REGIONS = {
  jacket: [0, 0, 0.5, 0.5], pocket: [0.5, 0, 0.25, 0.25], cuff: [0.75, 0, 0.25, 0.25],
  pack: [0, 0.5, 0.5, 0.5], shoe: [0.5, 0.5, 0.25, 0.25], back: [0.5, 0.75, 0.25, 0.25], scale: [0.75, 0.5, 0.25, 0.5], band: [0.5, 0.25, 0.5, 0.25],
};

let cached;
export default async function sharedTextures() {
  if (!cached) cached = Promise.all([
    // Neutral white modulation preserves each original's exact RGB on clothing.
    fabricTexture(PALETTE.white.map(() => 255), { size: 128, seed: 226 }),
    drawing(svg('<rect width="512" height="512" fill="white"/>' +
      border(7, 7, 242, 242, '#b4b4b4', '3 4') +
      '<path d="M23 12V243M230 12V243" stroke="#d1d1d1" stroke-width="1.5"/>' +
      '<path d="M43 31h170v61H43Zm0 110h170v91H43Z" fill="none" stroke="#aaa" stroke-width="2" stroke-dasharray="3 4"/>' +
      '<path d="M43 39h170M43 149h170M55 33v12m146-12v12M55 143v12m146-12v12" stroke="#b5b5b5" stroke-width="2"/>' +
      // Upper-right pocket and cuff tiles.
      '<path d="M264 16h111M267 20v91h105V20M272 23v83h95V23M264 25h111" fill="none" stroke="#aaa" stroke-width="2" stroke-dasharray="3 3"/>' +
      '<path d="M389 41h115M389 72h115M389 78h115" stroke="#bbb" stroke-width="2" stroke-dasharray="4 4"/>' +
      '<circle cx="443" cy="57" r="6" fill="none" stroke="#888" stroke-width="2"/>' +
      // Hatband strip, upper middle right.
      '<path d="M261 147h244M261 229h244" stroke="#b3b3b3" stroke-width="2" stroke-dasharray="4 5"/>' +
      '<path d="M261 156h244M261 220h244" stroke="#e0e0e0" stroke-width="2"/>' +
      // Ivory canvas backpack with stitched zip flap, bartacks and pull.
      border(8, 264, 240, 240, '#b8b8b8', '4 4') + border(14, 271, 228, 227, '#d4d4d4') +
      '<path d="M24 328h207M24 336h207M33 345v126h191V345M39 349v116h179V349" fill="none" stroke="#a9a9a9" stroke-width="2" stroke-dasharray="3 3"/>' +
      '<path d="M24 332h207" stroke="#939393" stroke-width="3"/>' +
      '<path d="M214 332v23h9v-23" fill="none" stroke="#888" stroke-width="3"/>' +
      '<path d="M28 282h31m-15-6v12m154-6h31m-15-6v12" stroke="#a4a4a4" stroke-width="3"/>' +
      // Dark shoe stitching and soft laces are tinted by original shoe colour.
      '<path d="M264 372q55 14 111 0M266 294q55-19 105 0v63q-53 20-105 0Z" fill="none" stroke="#c0c0c0" stroke-width="2" stroke-dasharray="3 3"/>' +
      '<path d="M290 308l60 11m-60 0 60-11m-60 20 60 11m-60 0 60-11" stroke="#ededed" stroke-width="3" stroke-linecap="round"/>' +
      // Back yoke, center seam and double hem; no pockets on the back of a shirt.
      '<path d="M263 414q56 28 112 0M319 429v65M264 494h110M264 500h110" fill="none" stroke="#bcbcbc" stroke-width="1.5" stroke-dasharray="3 4"/>' +
      // Millimetre/centimetre survey scale within the existing coloured sections.
      Array.from({ length: 25 }, (_, i) => `<path d="M390 ${261 + i * 10}h${i % 5 ? 30 : 59}" stroke="#5c5c5c" stroke-width="${i % 5 ? 2 : 3}"/>`).join('') +
      [1, 2, 3, 4].map((n, i) => text(String(n * 5), 479, 304 + i * 50, 20)).join('')
    ), 512, 512),
    drawing(svg('<rect width="512" height="256" fill="white"/>' +
      ['생태 조사', '천문 관측', '측량 지도', '현장 기록'].map((title, i) => {
        const y = i * 64;
        return `<g transform="translate(0 ${y})">${border(5, 4, 502, 56, '#b7b7b7')}${text(title, 256, 42, 38)}</g>`;
      }).join(''), 512, 256), 512, 256),
    drawing(svg('<rect width="512" height="512" fill="white"/>' +
      border(10, 10, 492, 492, '#bdbdbd') + text('별자리 관측 기록', 256, 62, 34) +
      '<path d="M28 86h456M28 420h456M28 466h456" stroke="#aaa" stroke-width="2"/>' +
      Array.from({ length: 7 }, (_, i) => `<path d="M${53 + i * 66} 105v295M35 ${122 + i * 44}h442" stroke="#e4e4e4" stroke-width="1.3"/>`).join('') +
      '<path d="M58 313 135 182 222 235 300 151 384 219 457 135M135 182l21 171 66-118M300 151l12 179 72-111" fill="none" stroke="#b9b9b9" stroke-width="2" stroke-dasharray="5 5"/>' +
      [[58,313],[135,182],[222,235],[300,151],[384,219],[457,135],[156,353],[312,330]].map(([x,y],i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 4 : 6}" fill="#757575"/><circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#b7b7b7" stroke-width="1.5"/>`).join('') +
      text('북', 465, 114, 24) + '<path d="M466 154v-22m-5 6 5-6 5 6" fill="none" stroke="#999" stroke-width="2"/>' +
      text('맑음 · 20:30', 256, 449, 25) + text('관측 번호 01 · 별을 찾아요', 256, 490, 23)
    ), 512, 512),
    drawing(svg('<rect width="256" height="256" fill="white"/>' +
      '<path d="M0 198h256M0 225h256" stroke="#b8b8b8" stroke-width="2" stroke-dasharray="4 5"/>' +
      [32,96,160,224].map(x => `<path d="M${x} 194q-9-65 0-181" fill="none" stroke="#c6c6c6" stroke-width="1.8" stroke-dasharray="4 4"/>`).join('') +
      '<path d="M0 203h256M0 230h256" stroke="#e0e0e0" stroke-width="2"/>', 256, 256), 256, 256),
    woodTexture({ ...WOODS.oak, base: [255, 255, 255] }, { size: 128, seed: 226, marks: false }),
  ]);
  return cached;
}
