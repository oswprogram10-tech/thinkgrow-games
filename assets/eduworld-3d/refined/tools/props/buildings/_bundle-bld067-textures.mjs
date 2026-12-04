import { PALETTE, WOODS, drawing, woodTexture, roofTexture } from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
const p = Object.fromEntries(Object.entries(PALETTE).map(([k, c]) => [k, rgb(c)]));
const wood = rgb(WOODS.walnut.base);
const text = (x, y, value, size, color = p.ivory) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${color}">${value}</text>`;

export const LABELS = {
  shoe: [0, 0, 512, 64], clock: [0, 64, 512, 64],
  shoeService: [0, 128, 256, 32], clockService: [256, 128, 256, 32],
  open: [0, 160, 128, 32], shoeNumber: [128, 160, 128, 32],
  clockNumber: [256, 160, 128, 32], workshop: [384, 160, 128, 32],
  shoeBoard: [0, 192, 256, 64], clockBoard: [256, 192, 256, 64],
};

function signAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${p.ivory}"/>
    <rect x="5" y="5" width="502" height="54" rx="4" fill="none" stroke="${p.teal}" stroke-width="3"/>
    <rect x="5" y="69" width="502" height="54" rx="4" fill="none" stroke="${p.navy}" stroke-width="3"/>
    <text x="264" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="56" letter-spacing="16" fill="${p.charcoal}">구두수선집</text>
    <text x="264" y="115" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="56" letter-spacing="16" fill="${p.navy}">시계수리점</text>
    ${shoe(24, 39, .82)}${shoe(450, 39, .82, p.navy)}
    ${clock(36, 96, 17, 10)}${clock(476, 96, 17, 2)}
    ${text(128, 151, '굽 교체 · 가죽 수선', 21, p.charcoal)}
    ${text(384, 151, '배터리 교체 · 정밀 수리', 19, p.navy)}
    <rect y="160" width="128" height="32" fill="${p.clay}"/>
    <rect x="128" y="160" width="128" height="32" fill="${p.teal}"/>
    <rect x="256" y="160" width="128" height="32" fill="${p.navy}"/>
    ${text(64, 184, '영업중', 23)}
    ${text(192, 184, '13-4', 24)}
    ${text(320, 184, '13-5', 24)}
    ${text(448, 183, '작업실', 22, p.charcoal)}
    <rect y="192" width="256" height="64" fill="${p.teal}"/>
    <rect x="256" y="192" width="256" height="64" fill="${p.navy}"/>
    ${text(128, 220, '수선 · 상담', 25)}
    ${text(128, 244, '오래 신는 즐거움', 18)}
    ${text(384, 220, '시간을 고치는 집', 23)}
    ${text(384, 244, '손목시계 · 벽시계', 18)}
  </svg>`, 512, 256);
}

function shoe(x, y, scale = 1, color = wood) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M0 1 L0 -15 Q7 -19 13 -15 L20 -6 L37 -3 Q43 -1 43 5 L0 5Z" fill="${color}"/>
    <path d="M0 5H43V9H0Z" fill="${p.sand}"/>
    <path d="M13 -13L19 -7M16 -14L22 -8" stroke="${p.brass}" stroke-width="2"/>
  </g>`;
}

function clock(x, y, radius, hour) {
  const a = hour * Math.PI / 6;
  return `<g><circle cx="${x}" cy="${y}" r="${radius + 3}" fill="${p.navy}"/>
    <circle cx="${x}" cy="${y}" r="${radius}" fill="${p.ivory}"/>
    ${Array.from({ length: 12 }, (_, i) => {
      const a = i * Math.PI / 6;
      return `<path d="M${x + Math.sin(a) * radius * .77} ${y - Math.cos(a) * radius * .77}L${x + Math.sin(a) * radius * .9} ${y - Math.cos(a) * radius * .9}" stroke="${p.charcoal}" stroke-width="1.7"/>`;
    }).join('')}
    <path d="M${x} ${y - radius * .7}V${y}L${x + Math.sin(a) * radius * .48} ${y - Math.cos(a) * radius * .48}" fill="none" stroke="${p.navy}" stroke-width="2.5"/>
    <circle cx="${x}" cy="${y}" r="2" fill="${p.clay}"/>
  </g>`;
}

function windowAtlas() {
  // The unmarked glass uses the original opaque jade tint. Merchandise is drawn
  // inside the panes, so its flat surface stays clean in the game's loader.
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="rgb(159,207,197)"/>
    <path d="M5 0H19V59L10 62H5ZM237 0H251V62H246L237 59Z" fill="${p.ivory}"/>
    <rect x="5" y="91" width="246" height="8" fill="${p.sand}"/>
    <rect x="5" y="119" width="246" height="9" fill="${p.cream}"/>
    ${shoe(17, 81, .95)}${shoe(76, 81, .95, p.navy)}${shoe(139, 81, .95, p.clay)}${shoe(199, 81, .95)}
    <rect x="26" y="105" width="33" height="14" fill="${p.peach}"/>
    <rect x="77" y="105" width="33" height="14" fill="${p.butter}"/>
    <rect x="147" y="105" width="33" height="14" fill="${p.sand}"/>
    <rect x="198" y="105" width="33" height="14" fill="${p.peach}"/>
    ${clock(43, 168, 22, 10)}${clock(128, 166, 25, 2)}${clock(213, 168, 22, 8)}
    <rect x="5" y="228" width="246" height="9" fill="${p.sand}"/>
    ${[30, 78, 126, 174, 222].map((x, i) => `<rect x="${x - 3}" y="208" width="6" height="25" rx="2" fill="${i % 2 ? p.clay : wood}"/><circle cx="${x}" cy="220" r="8" fill="${p.brass}"/><circle cx="${x}" cy="220" r="5" fill="${p.ivory}"/>`).join('')}
    <rect y="248" width="256" height="8" fill="${p.cream}"/>
  </svg>`, 256, 256);
}

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    signAtlas(), windowAtlas(),
    woodTexture('oak', { size: 128, marks: false }),
    roofTexture(PALETTE.navy, { size: 256, rows: 5 }),
  ]);
}
