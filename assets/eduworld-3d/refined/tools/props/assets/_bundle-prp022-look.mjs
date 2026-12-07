// Six shared, opaque textures for the transport maintenance bundle.
import { PALETTE, paintTexture, concreteTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

export const M = {
  ground: 0, teal: 1, ivory: 2, steel: 3, wood: 4, print: 5, rubber: 6,
  mint: 7, butter: 8, brass: 9, cream: 10, sky: 11, clay: 12, navy: 13, white: 14, sand: 15,
};
export const CELLS = {
  power: [0, 0, 256, 64], flood: [256, 0, 256, 64], vent: [0, 64, 256, 64],
  turn: [256, 64, 256, 64], wheel: [0, 128, 256, 64], axle: [256, 128, 256, 64],
  safety: [0, 192, 256, 64], checked: [256, 192, 256, 64],
  screen: [0, 256, 256, 128], gauge: [256, 256, 128, 128], grille: [384, 256, 128, 128],
  carton: [0, 384, 256, 64], service: [256, 384, 256, 64],
  numbers: [0, 448, 256, 64], ruler: [256, 448, 64, 64], stripes: [320, 448, 192, 64],
};
const hex = key => '#' + PALETTE[key].map(v => v.toString(16).padStart(2, '0')).join('');
const rgb = key => [...PALETTE[key].map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const paint = (name, key) => ({ name, texture: 1, color: rgb(key) });
export const materials = [
  { name: 'Warm aggregate foundation', texture: 2 },
  { name: 'Deep teal powder coat', texture: 0, color: [...PALETTE.navy.map(v => v / 255), 1] },
  paint('Ivory enamel', 'ivory'),
  { name: 'Brushed steel', texture: 3, color: rgb('steel') },
  { name: 'Oak sleepers', texture: 4, color: [...PALETTE.brass.map(v => v / 255), 1] },
  { name: 'Korean equipment plates and instruments', texture: 5 },
  { name: 'Rubber seals', color: rgb('charcoal') },
  paint('Mint sample vessels', 'mint'), paint('Butter safety paint', 'butter'),
  { name: 'Warm brass fittings', texture: 3, color: rgb('brass') },
  paint('Cream panels', 'cream'), paint('Blue lenses', 'sky'), paint('Terracotta cartons', 'clay'),
  paint('Navy recesses', 'navy'), paint('White markings', 'white'), paint('Sand cartons', 'sand'),
];

async function atlas() {
  const c = Object.fromEntries(Object.keys(PALETTE).map(k => [k, hex(k)]));
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${c.ivory}"/><g font-family="sans-serif" text-anchor="middle">`;
  const plate = (key, title, subtitle, fill = 'ivory', ink = 'navy') => {
    const [x, y, w, h] = CELLS[key];
    s += `<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" fill="${c[fill]}"/><rect x="4" y="4" width="248" height="56" rx="7" fill="none" stroke="${c[ink]}" stroke-width="2"/><text x="128" y="32" font-size="24" font-weight="bold" fill="${c[ink]}">${title}</text><text x="128" y="51" font-size="12" letter-spacing="2" fill="${c[ink]}">${subtitle}</text><circle cx="11" cy="11" r="2" fill="${c[ink]}"/><circle cx="245" cy="53" r="2" fill="${c[ink]}"/></g>`;
  };
  plate('power', '접근등 전원', 'ALS · 01');
  plate('flood', '침수 차단', 'FLOOD · 02');
  plate('vent', '저소음 환기', 'VENT · 03');
  plate('turn', '차량 전환', 'TURN · 04');
  plate('wheel', '차륜 전삭', 'WHEEL · 05');
  plate('axle', '차축 검사', 'AXLE · 06');
  plate('safety', '안전 거리', 'KEEP CLEAR', 'butter');
  plate('checked', '점검 완료', 'CHECKED · 2026', 'mint');
  plate('carton', '검사 장비', 'NDT · HANDLE WITH CARE', 'cream');
  plate('service', '정기 점검', 'SERVICE · 01', 'sky');
  s += `<g transform="translate(0,256)"><rect width="256" height="128" fill="${c.navy}"/><path d="M12 24H244M12 48H244M12 72H244M12 96H244M32 18V106M72 18V106M112 18V106M152 18V106M192 18V106M232 18V106" stroke="${c.teal}" stroke-width="1"/><path d="M10 82H45L55 75L64 85L74 32L84 86L96 71L110 82H142L155 54L166 82H244" fill="none" stroke="${c.mint}" stroke-width="3"/><text x="48" y="16" font-size="12" fill="${c.ivory}">검사 정상</text><text x="206" y="119" font-size="12" fill="${c.butter}">0.02 mm</text><rect x="12" y="111" width="90" height="5" rx="2" fill="${c.mint}"/></g>`;
  s += `<g transform="translate(256,256)"><rect width="128" height="128" fill="${c.cream}"/><circle cx="64" cy="64" r="53" fill="${c.ivory}" stroke="${c.steel}" stroke-width="7"/><path d="M26 79A42 42 0 1 1 102 79" fill="none" stroke="${c.navy}" stroke-width="3"/><path d="M30 38L37 43M64 20V29M98 38L91 43M22 62H30M106 62H98" stroke="${c.navy}" stroke-width="3"/><path d="M64 67L89 39" stroke="${c.clay}" stroke-width="5"/><circle cx="64" cy="67" r="6" fill="${c.navy}"/><text x="64" y="97" font-size="15" fill="${c.navy}">정상</text></g>`;
  s += `<g transform="translate(384,256)"><rect width="128" height="128" fill="${c.navy}"/>`;
  for (let i = 8; i < 128; i += 16) s += `<path d="M${i} 0V128M0 ${i}H128" stroke="${c.charcoal}" stroke-width="0.8"/>`;
  s += '</g>';
  for (let i = 0; i < 4; i++) s += `<g transform="translate(${i * 64},448)"><rect width="64" height="64" fill="${c.ivory}"/><rect x="4" y="4" width="56" height="56" rx="8" fill="none" stroke="${c.teal}" stroke-width="2"/><text x="32" y="43" font-size="31" fill="${c.navy}">0${i + 1}</text></g>`;
  s += `<g transform="translate(256,448)"><rect width="64" height="64" fill="${c.ivory}"/><path d="M25 4V60M25 8H53M25 20H42M25 32H53M25 44H42M25 56H53" stroke="${c.navy}" stroke-width="3"/></g>`;
  s += `<g transform="translate(320,448)"><rect width="192" height="64" fill="${c.butter}"/>`;
  for (let i = -64; i < 224; i += 40) s += `<path d="M${i} 64L${i + 42} 0H${i + 61}L${i + 19} 64Z" fill="${c.navy}"/>`;
  s += '</g></g></svg>';
  return drawing(s, 512, 512);
}

let cached;
export function sharedTextures() {
  return cached ??= Promise.all([
    paintTexture(PALETTE.teal, { size: 128, seed: 2201, chips: 0.992, under: PALETTE.cream }),
    paintTexture(PALETTE.white, { size: 128, seed: 2202, chips: 0.997, under: PALETTE.sand }),
    concreteTexture(PALETTE.sand, { size: 128, seed: 2203 }),
    metalTexture(PALETTE.white, { size: 128, seed: 2204 }),
    woodTexture('oak', { size: 128, seed: 2205, marks: false }),
    atlas(),
  ]);
}
