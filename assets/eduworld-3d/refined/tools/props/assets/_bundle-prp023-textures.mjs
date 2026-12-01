import { PALETTE, paintTexture, metalTexture, woodTexture, concreteTexture, drawing } from '../../style.mjs';

export const MAT = {
  ground: 0, teal: 1, cream: 2, steel: 3, wood: 4, print: 5,
  rubber: 6, navy: 7, brass: 8, butter: 9, mint: 10, sky: 11, clay: 12,
};

const hex = (color) => '#' + color.map((n) => n.toString(16).padStart(2, '0')).join('');
// Solid palette colors enter glTF in linear space; this keeps brass and rubber from washing out.
const rgba = (color) => [...color.map((n) => {
  const s = n / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];

// The same six images, seeds, and atlas are reused by every prop in this railway bundle.
async function labels() {
  const P = Object.fromEntries(Object.entries(PALETTE).map(([k, c]) => [k, hex(c)]));
  const cards = [
    ['장력 조정', 'T-01 · 가선 설비', 'teal'],
    ['건널목 감지', 'OD-01 · 감지 정상', 'teal'],
    ['융설 제어', 'SN-01 · 동절기 점검', 'butter'],
    ['낙석 감지', 'RF-02 · 감지 정상', 'teal'],
    ['철도 시설', '관계자 외 출입금지', 'butter'],
    ['분기기 전동기', 'PM-01 · 구동 장치', 'teal'],
    ['점검 완료', '2026. 11 · 시설관리', 'mint'],
    ['고전압 주의', '가선 설비 · T-01', 'butter'],
  ];
  const cells = cards.map(([title, detail, color], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 128;
    return `<g transform="translate(${x} ${y})">
      <rect width="256" height="128" fill="${P.cream}"/>
      <rect x="5" y="5" width="246" height="118" rx="10" fill="${P.ivory}" stroke="${P[color]}" stroke-width="5"/>
      <path d="M18 21H238" stroke="${P[color]}" stroke-width="9"/>
      <text x="128" y="65" font-family="WenQuanYi Zen Hei" font-size="${title.length > 5 ? 29 : 34}" font-weight="bold" text-anchor="middle" fill="${P.navy}">${title}</text>
      <text x="128" y="100" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="${P.navy}">${detail}</text>
      <circle cx="15" cy="113" r="3" fill="${P.steel}"/><circle cx="241" cy="113" r="3" fill="${P.steel}"/>
    </g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells}</svg>`, 512, 512);
}

export async function surfaces() {
  return {
    materials: [
      { name: 'Warm sand concrete', texture: 0 },
      { name: 'Railway teal enamel', texture: 1, color: [...PALETTE.navy.map((n) => n / 255), 1] },
      { name: 'Cream equipment enamel', texture: 2 },
      { name: 'Brushed zinc fittings', texture: 3 },
      { name: 'Oak railway sleepers', texture: 4, color: [...PALETTE.brass.map((n) => n / 255), 1] },
      { name: 'Korean equipment plates', texture: 5 },
      { name: 'Rubber seals and optical recesses', color: rgba(PALETTE.charcoal) },
      { name: 'Navy seams and clamps', color: rgba(PALETTE.navy) },
      { name: 'Brass heaters and fasteners', color: rgba(PALETTE.brass) },
      { name: 'Butter safety reflectors', color: rgba(PALETTE.butter) },
      { name: 'Mint status indicators', color: rgba(PALETTE.mint) },
      { name: 'Opaque blue optical lenses', color: rgba(PALETTE.sky) },
      { name: 'Clay cable boots', color: rgba(PALETTE.clay) },
    ],
    textures: [
      await concreteTexture(PALETTE.sand, { seed: 2301, size: 128 }),
      await paintTexture(PALETTE.teal, { seed: 2302, size: 128, chips: 0.987, under: PALETTE.steel }),
      await paintTexture(PALETTE.cream, { seed: 2303, size: 128, chips: 0.994, under: PALETTE.steel }),
      await metalTexture(PALETTE.steel, { seed: 2304, size: 128 }),
      await woodTexture('oak', { seed: 2305, size: 128 }),
      await labels(),
    ],
  };
}
