import { PALETTE as P, drawing, woodTexture, roofTexture } from '../../style.mjs';

export const REGIONS = {
  barberA: [0, 0, 256, 128], barberB: [256, 0, 256, 128],
  nailA: [0, 128, 256, 128], nailB: [256, 128, 256, 128],
  open: [0, 32, 128, 32], hours: [128, 32, 128, 32],
  rear: [0, 64, 128, 32], recycle: [128, 64, 128, 32],
  barberMenuA: [0, 96, 128, 80], barberMenuB: [128, 96, 128, 80],
  nailMenuA: [0, 176, 128, 80], nailMenuB: [128, 176, 128, 80],
};

const font = 'font-family="WenQuanYi Zen Hei"';
const scissors = '<g fill="none" stroke="#fff1cd" stroke-width="5" stroke-linecap="round"><circle cx="30" cy="74" r="9"/><circle cx="52" cy="74" r="9"/><path d="M34 66L59 27M48 66L25 27"/></g><circle cx="41" cy="55" r="3" fill="#d5b471"/>';
const flower = '<g fill="#fff1cd"><ellipse cx="41" cy="39" rx="9" ry="14"/><ellipse cx="41" cy="69" rx="9" ry="14"/><ellipse cx="26" cy="54" rx="14" ry="9"/><ellipse cx="56" cy="54" rx="14" ry="9"/></g><circle cx="41" cy="54" r="9" fill="#d5b471"/><path d="M41 83V100M41 94Q22 95 25 83Q37 83 41 94" fill="#a8be8c" stroke="#a8be8c" stroke-width="3"/>';

function shopSign(x, y, nail, B) {
  const bg = nail ? (B ? '#704b68' : '#39675d') : (B ? '#334e6b' : '#315f55');
  const sub = nail ? (B ? '젤 네일 · 예약 상담' : '손끝에 피는 꽃') : (B ? '커트 · 면도 · 두피 관리' : '정성껏 다듬어요');
  return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${bg}"/><rect x="5" y="5" width="246" height="118" rx="5" fill="none" stroke="#d5b471" stroke-width="2"/>${nail ? flower : scissors}<text x="162" y="65" text-anchor="middle" ${font} font-size="${nail ? 39 : 43}" font-weight="bold" fill="#fff4da">${nail ? '네일숍' : '이발소'}</text><path d="M83 80H237" stroke="#d5b471" stroke-width="1.5"/><text x="161" y="104" text-anchor="middle" ${font} font-size="${B ? 12 : 14}" fill="#f0dea0">${sub}</text></g>`;
}

function menu(x, y, title, first, second, bg) {
  return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="124" height="76" rx="4" fill="${bg}"/><text x="64" y="24" text-anchor="middle" ${font} font-size="19" fill="#fff2d6">${title}</text><path d="M12 32H116" stroke="#ceb070"/><text x="64" y="50" text-anchor="middle" ${font} font-size="14" fill="#fff2d6">${first}</text><text x="64" y="68" text-anchor="middle" ${font} font-size="13" fill="#fff2d6">${second}</text></g>`;
}

function bottles(x, y, colors, scale = 1) {
  return colors.map((color, i) => `<g transform="translate(${x + i * 19 * scale} ${y}) scale(${scale})"><rect x="0" y="0" width="12" height="19" rx="3" fill="${color}"/><rect x="3" y="-9" width="6" height="10" rx="1" fill="#45535a"/><rect x="3" y="7" width="6" height="5" fill="#f7ead0"/></g>`).join('');
}

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${shopSign(0, 0, false, false)}${shopSign(256, 0, false, true)}${shopSign(0, 128, true, false)}${shopSign(256, 128, true, true)}</svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f2ead6"/>
      ${['02-1', '02-2', '03-1', '03-2'].map((t, i) => `<rect x="${i * 64 + 2}" y="2" width="60" height="28" rx="3" fill="${i < 2 ? '#334e6b' : '#704b68'}"/><text x="${i * 64 + 32}" y="23" text-anchor="middle" ${font} font-size="20" fill="#fff2d6">${t}</text>`).join('')}
      <rect x="2" y="34" width="124" height="28" rx="3" fill="#315f55"/><text x="64" y="55" text-anchor="middle" ${font} font-size="20" fill="#fff2d6">영업중</text>
      <text x="192" y="55" text-anchor="middle" ${font} font-size="17" fill="#334e6b">10:00–19:00</text>
      <text x="64" y="86" text-anchor="middle" ${font} font-size="17" fill="#334e6b">직원 출입구</text><text x="192" y="86" text-anchor="middle" ${font} font-size="17" fill="#315f55">분리수거</text>
      ${menu(0, 96, '동네 이발소', '커트 · 면도', '어서 오세요', '#315f55')}${menu(128, 96, '이발소 안내', '커트 · 두피 관리', '예약 환영', '#334e6b')}
      ${menu(0, 176, '오늘의 네일', '케어 · 컬러', '예약 상담', '#39675d')}${menu(128, 176, '이달의 아트', '젤 네일 · 케어', '예약 환영', '#704b68')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 260, marks: false }),
    roofTexture(P.white, { size: 128, rows: 6, seed: 260 }),
    // Opaque original jade panes: restrained silhouettes suggest the rooms behind
    // the glass while the surrounding glazing remains one clean, flat colour.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#9fcfc5"/>
      <g transform="translate(0 0)"><rect x="12" y="13" width="41" height="59" rx="5" fill="#ead9b5"/><rect x="16" y="17" width="33" height="51" rx="4" fill="#b9d8d1"/><path d="M40 23L23 43" stroke="#e8eee1" stroke-width="3"/><rect x="73" y="72" width="29" height="26" rx="6" fill="#80644e"/><rect x="68" y="92" width="39" height="9" rx="3" fill="#475f58"/><path d="M87 101V114M75 115H100" stroke="#536367" stroke-width="4"/><rect x="8" y="79" width="48" height="6" fill="#bfa37a"/>${bottles(13, 61, ['#527a78', '#d2ab89'], .7)}</g>
      <g transform="translate(128 0)"><rect x="12" y="46" width="104" height="5" fill="#bd9b70"/><rect x="12" y="92" width="104" height="5" fill="#bd9b70"/>${bottles(19, 26, ['#527a78', '#e3b486', '#7796ad', '#d4a9af'], .9)}<rect x="20" y="75" width="38" height="14" rx="3" fill="#f0e2c2"/><rect x="22" y="68" width="34" height="8" rx="3" fill="#d6c6a9"/><rect x="80" y="64" width="19" height="26" rx="3" fill="#527a78"/><rect x="86" y="59" width="7" height="6" fill="#ead9b5"/></g>
      <g transform="translate(0 128)"><rect x="11" y="78" width="105" height="7" rx="2" fill="#bd9b70"/><path d="M20 85V117M107 85V117" stroke="#ead9b5" stroke-width="5"/><path d="M31 77V57L43 44" stroke="#536367" stroke-width="3"/><path d="M36 42Q45 33 54 42L55 49H36Z" fill="#f1dfba"/><rect x="70" y="62" width="31" height="15" rx="6" fill="#e2b4be"/><path d="M79 72Q85 63 91 72" fill="none" stroke="#fff1dc" stroke-width="3"/>${bottles(75, 36, ['#b7788f', '#a69abe'], .72)}</g>
      <g transform="translate(128 128)"><rect x="12" y="48" width="104" height="5" fill="#bd9b70"/><rect x="12" y="93" width="104" height="5" fill="#bd9b70"/>${bottles(18, 27, ['#b7788f', '#cba17a', '#a69abe', '#719c94', '#86a4bc'], .9)}${bottles(21, 72, ['#e0b0bb', '#8699b9', '#c9998a', '#b8bc8d'], 1)}</g>
    </svg>`, 256, 256),
    drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#f8edda"/><g stroke-width="18"><path d="M-64 0L64 128M0 0L128 128M64 0L192 128" stroke="#b74f45"/><path d="M-32 0L96 128M32 0L160 128M96 0L224 128" stroke="#426a85"/></g></svg>', 128, 128),
  ]);
}
