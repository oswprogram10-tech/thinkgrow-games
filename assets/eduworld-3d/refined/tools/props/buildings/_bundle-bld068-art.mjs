import { PALETTE as P, drawing, brickTexture, roofTexture, woodTexture } from '../../style.mjs';

const rgb = c => `rgb(${c.join(',')})`;
const ink = rgb(P.charcoal), paper = rgb(P.ivory), teal = rgb(P.teal), navy = rgb(P.navy);
const text = (x, y, size, value, color = ink, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" font-weight="600" text-anchor="${anchor}" fill="${color}">${value}</text>`;

// These five images are identical for every member of this bundle.
export async function textures() {
  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${paper}"/>
    <rect x="4" y="4" width="248" height="88" rx="8" fill="${paper}" stroke="${teal}" stroke-width="4"/>
    <rect x="18" y="23" width="30" height="48" rx="5" fill="${navy}"/>
    <rect x="22" y="29" width="22" height="31" rx="2" fill="${rgb(P.sky)}"/>
    <circle cx="33" cy="65" r="2.5" fill="${paper}"/>
    ${text(151, 41, 30, '휴대전화')}${text(151, 76, 28, '수리점', teal)}
    <rect x="4" y="100" width="248" height="88" rx="8" fill="${paper}" stroke="${navy}" stroke-width="4"/>
    <rect x="17" y="117" width="35" height="49" rx="4" fill="${navy}"/>
    <circle cx="34.5" cy="144" r="12" fill="${rgb(P.sky)}" stroke="${paper}" stroke-width="3"/>
    <circle cx="24" cy="124" r="2" fill="${paper}"/>
    ${text(153, 138, 29, '가전수리점')}${text(153, 167, 15, '다시 쓰는 우리 동네', navy)}
    ${['13-06', '13-07', '영업중', '수리접수', '액정·배터리', '가전·점검', '2F 작업실', '분리수거'].map((s, i) => {
      const x = i % 4 * 64, y = 192 + Math.floor(i / 4) * 32;
      return `<rect x="${x + 1}" y="${y + 1}" width="62" height="30" rx="4" fill="${i === 2 ? teal : paper}" stroke="${navy}" stroke-width="1.5"/>`
        + text(x + 32, y + 21, i > 3 ? 10 : 13, s, i === 2 ? paper : ink);
    }).join('')}
  </svg>`;

  // Flat seafoam matches the source's opaque panes. Only the lower display area
  // carries illustrations; the remainder of each original glass pane stays flat.
  const glass = 'rgb(159,207,197)';
  const phone = (x, y, c, w = 15, h = 42) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${navy}"/>
    <rect x="${x + 3}" y="${y + 5}" width="${w - 6}" height="${h - 12}" rx="1" fill="${rgb(c)}"/>
    <circle cx="${x + w / 2}" cy="${y + h - 4}" r="1.5" fill="${paper}"/>`;
  const washer = (x, y, c) => `<rect x="${x}" y="${y}" width="31" height="43" rx="3" fill="${rgb(c)}" stroke="${navy}" stroke-width="1.5"/>
    <rect x="${x + 3}" y="${y + 4}" width="25" height="6" fill="${paper}"/>
    <ellipse cx="${x + 15.5}" cy="${y + 26}" rx="11" ry="13" fill="${navy}"/>
    <ellipse cx="${x + 15.5}" cy="${y + 26}" rx="7.5" ry="9" fill="${rgb(P.sky)}"/>
    <path d="M ${x + 10} ${y + 28} q 5 -7 11 0" fill="none" stroke="${paper}" stroke-width="2"/>`;
  const displays = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${glass}"/>
    <g>${phone(17, 9, P.sky)}${phone(54, 4, P.peach, 16, 47)}${phone(92, 9, P.butter)}
    <rect x="5" y="52" width="118" height="5" rx="2" fill="${paper}"/>
    <rect x="5" y="58" width="118" height="6" fill="${teal}"/></g>
    <g transform="translate(128 0)">
    ${[17, 43, 69, 95].map((x, i) => `<rect x="${x}" y="5" width="13" height="23" rx="3" fill="${rgb([P.peach, P.butter, P.lilac, P.sky][i])}" stroke="${navy}" stroke-width="1.5"/>`).join('')}
    <rect x="8" y="30" width="112" height="4" fill="${paper}"/>
    ${phone(17, 36, P.mint, 13, 25)}${phone(51, 36, P.lilac, 13, 25)}
    <ellipse cx="96" cy="46" rx="9" ry="12" stroke="${paper}" stroke-width="3" fill="none"/>
    <rect x="5" y="61" width="118" height="3" fill="${teal}"/></g>
    <g transform="translate(0 64)">${washer(17, 10, P.ivory)}${washer(79, 10, P.butter)}
    <rect x="5" y="56" width="118" height="7" fill="${teal}"/></g>
    <g transform="translate(128 64)">
    <rect x="16" y="24" width="29" height="31" rx="7" fill="${paper}" stroke="${navy}" stroke-width="1.5"/>
    <path d="M21 27v-7h19v7" fill="none" stroke="${navy}" stroke-width="3"/>
    <rect x="22" y="39" width="18" height="10" rx="3" fill="${rgb(P.peach)}"/>
    <path d="M89 38v16M78 56h22" stroke="${navy}" stroke-width="3"/>
    <ellipse cx="89" cy="22" rx="16" ry="20" fill="${paper}" stroke="${navy}" stroke-width="1.5"/>
    <path d="M89 4v36M75 22h28M79 10l20 24M79 34l20-24" stroke="${teal}" stroke-width="1.5"/>
    <circle cx="89" cy="22" r="3" fill="${navy}"/>
    <rect x="5" y="59" width="118" height="4" fill="${teal}"/></g>
  </svg>`;
  return [
    await brickTexture(P.clay, { size: 256, rows: 9, mortar: P.cream }),
    await roofTexture(P.navy, { size: 256, rows: 7 }),
    await woodTexture('oak', { size: 128, marks: false }),
    await drawing(sign, 256, 256),
    await drawing(displays, 256, 256),
  ];
}

export const CELLS = {
  phone: [0, 0, 256, 96], appliance: [0, 96, 256, 96],
  phoneNumber: [0, 192, 64, 32], applianceNumber: [64, 192, 64, 32],
  open: [128, 192, 64, 32], reception: [192, 192, 64, 32],
  phoneService: [0, 224, 64, 32], applianceService: [64, 224, 64, 32],
  workshop: [128, 224, 64, 32], recycle: [192, 224, 64, 32],
};
