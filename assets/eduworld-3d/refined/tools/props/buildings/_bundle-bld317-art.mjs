import { PALETTE as P, WOODS, drawing, woodTexture, brickTexture } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const ink = hex(WOODS.walnut.base.map(v => v * .54));
const green = hex(P.teal.map((v, i) => v * [ .42, .55, .46 ][i]));
const blue = hex(P.navy.map(v => v * .62));
const font = 'font-family="WenQuanYi Zen Hei"';
const text = (x, y, size, words, color = C.cream, more = '') =>
  `<text x="${x}" y="${y}" ${font} font-size="${size}" fill="${color}" ${more}>${words}</text>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;

function flower(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 5V33M0 22Q-19 8-19 19Q-14 30 0 28M0 17Q18 3 18 15Q16 23 0 24" fill="${C.sage}" stroke="${green}" stroke-width="2"/>` +
    [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-10" rx="8" ry="11" fill="${C.cream}" transform="rotate(${a})"/>`).join('') +
    `<circle r="7" fill="${C.brass}"/></g>`;
}
function paw(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${C.cream}"><ellipse cy="7" rx="14" ry="12"/><ellipse cx="-18" cy="-8" rx="6" ry="8" transform="rotate(-22 -18 -8)"/><ellipse cx="-7" cy="-18" rx="6" ry="8"/><ellipse cx="8" cy="-18" rx="6" ry="8"/><ellipse cx="20" cy="-7" rx="6" ry="8" transform="rotate(22 20 -7)"/></g>`;
}

function signs() {
  return svg(512, 256, [0, 1, 2, 3].map(i => {
    const pet = i > 1, B = i % 2, x = B * 256, y = pet ? 128 : 0;
    const bg = pet ? (B ? blue : hex(P.teal.map(v => v * .5))) : (B ? hex(P.sage.map((v, k) => v * [.32, .42, .28][k])) : green);
    return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${bg}"/><rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="${C.brass}" stroke-width="2"/>` +
      (pet ? paw(38, 55, 1.3) : flower(38, 45, 1.5)) +
      text(160, 62, pet ? 24 : 32, pet ? '반려동물용품점' : '정원자재점', C.cream, 'text-anchor="middle" font-weight="bold"') +
      text(160, 91, 16, pet ? (B ? '사료 · 장난감 · 산책용품' : '우리 동네 반려친구') : (B ? '모종 · 화분 · 정원도구' : '초록을 가꾸는 동네 가게'), C.sand, 'text-anchor="middle"') + '</g>';
  }).join(''));
}

function labels() {
  return svg(256, 256, `<rect width="256" height="256" fill="${C.cream}"/>` +
    ['12-6A', '12-6B', '12-7A', '12-7B'].map((t, i) => {
      const x = i % 2 * 128, y = Math.floor(i / 2) * 32;
      return `<rect x="${x + 2}" y="${y + 2}" width="124" height="28" rx="3" fill="${i < 2 ? green : blue}"/>` + text(x + 64, y + 24, 23, t, C.cream, 'text-anchor="middle"');
    }).join('') +
    `<rect x="2" y="66" width="252" height="30" rx="3" fill="${green}"/>` + text(128, 89, 22, '영업중  10–19시', C.cream, 'text-anchor="middle"') +
    text(128, 122, 22, '직원 출입구', ink, 'text-anchor="middle"') +
    `<rect x="2" y="130" width="124" height="62" rx="3" fill="${green}"/>` + text(64, 155, 22, '모종 · 흙', C.cream, 'text-anchor="middle"') + text(64, 181, 18, '정원도구 있어요', C.sand, 'text-anchor="middle"') +
    `<rect x="130" y="130" width="124" height="62" rx="3" fill="${blue}"/>` + text(192, 155, 22, '반려친구', C.cream, 'text-anchor="middle"') + text(192, 181, 18, '산책용품 · 간식', C.sand, 'text-anchor="middle"') +
    `<rect x="2" y="196" width="124" height="26" rx="3" fill="${green}"/><rect x="130" y="196" width="124" height="26" rx="3" fill="${blue}"/>` +
    text(64, 216, 19, '종이', C.cream, 'text-anchor="middle"') + text(192, 216, 19, '재활용', C.cream, 'text-anchor="middle"') +
    text(64, 249, 20, '씨앗 · 모종', green, 'text-anchor="middle"') + text(192, 249, 20, '산책 환영', blue, 'text-anchor="middle"'));
}

function scenes() {
  return svg(256, 256, [0, 1, 2, 3].map(i => {
    const x = i % 2 * 128, y = Math.floor(i / 2) * 128;
    let items = '';
    if (i < 2) {
      for (let j = 0; j < 3; j++) {
        const xx = 11 + j * 38;
        items += `<path d="M${xx + 3} 53H${xx + 25}L${xx + 22} 73H${xx + 6}Z" fill="${C.clay}"/><path d="M${xx + 14} 55V31M${xx + 14} 45Q${xx - 2} 28 ${xx + 14} 33M${xx + 14} 40Q${xx + 30} 23 ${xx + 14} 29" fill="${green}" stroke="${green}" stroke-width="3"/>`;
        items += i === 0 ? `<rect x="${xx + 3}" y="90" width="23" height="25" rx="2" fill="${[C.butter,C.peach,C.sage][j]}"/><path d="M${xx + 10} 111V96M${xx + 10} 101L${xx + 18} 96" stroke="${green}" stroke-width="2"/>` :
          `<path d="M${xx + 12} 91V110M${xx + 7} 91Q${xx + 12} 84 ${xx + 17} 91Z" fill="${C.steel}" stroke="${ink}" stroke-width="2"/>`;
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const xx = 10 + j * 39;
        items += `<rect x="${xx}" y="39" width="28" height="34" rx="4" fill="${[C.peach,C.butter,C.lilac][j]}"/><path d="M${xx + 3} 41H${xx + 25}" stroke="${ink}" stroke-width="2"/>` + paw(xx + 14, 56, .27);
        items += i === 2 ? `<ellipse cx="${xx + 14}" cy="108" rx="13" ry="7" fill="${j % 2 ? C.lilac : C.peach}"/><ellipse cx="${xx + 14}" cy="105" rx="10" ry="3" fill="${blue}"/>` :
          `<circle cx="${xx + 14}" cy="104" r="10" fill="${j % 2 ? C.butter : C.peach}"/><path d="M${xx + 6} 98L${xx + 22} 110M${xx + 7} 111L${xx + 21} 97" stroke="${C.cream}" stroke-width="2"/>`;
      }
    }
    return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="#9ac9bd"/><path d="M0 77H128M0 119H128" stroke="${C.sand}" stroke-width="5"/>${items}<path d="M5 8H123" stroke="${C.cream}" stroke-width="2" opacity=".65"/></g>`;
  }).join(''));
}

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(signs(), 512, 256), drawing(labels(), 256, 256), drawing(scenes(), 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 317 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 317 }),
  ]);
}
