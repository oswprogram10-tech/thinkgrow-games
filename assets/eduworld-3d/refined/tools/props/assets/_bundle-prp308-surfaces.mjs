import { texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, concreteTexture, drawing } from '../../style.mjs';

const hex = (rgb) => '#' + rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
const ink = hex(PALETTE.charcoal), paper = hex(PALETTE.ivory), rule = hex(PALETTE.brass);
const LABELS = [
  ['암석 · 광물 표본', 'ROCK &amp; MINERAL COLLECTION'],
  ['01  석영', 'QUARTZ · 육각 기둥'],
  ['02  자수정', 'AMETHYST · 보랏빛 결정'],
  ['03  황철석', 'PYRITE · 정육면체 결정'],
  ['01  화성암', 'IGNEOUS ROCK'],
  ['02  퇴적암', 'SEDIMENTARY ROCK'],
  ['03  변성암', 'METAMORPHIC ROCK'],
  ['모양과 빛깔을 살펴봐요', '과학 관찰 · 표본'],
  ['과학 교구실', 'RM–308 · 표본 관리'],
  ['표본을 소중히 다뤄요', '관찰 뒤에는 제자리에'],
  ['암석 관찰', '모양 · 무늬 · 빛깔'],
  ['광물 관찰', '결정의 모양을 비교해요'],
  ['01', '관찰 표본'], ['02', '관찰 표본'], ['03', '관찰 표본'],
  ['표본 진열대', 'SCIENCE COLLECTION'],
];

export async function surfaces() {
  const cards = LABELS.map(([title, subtitle], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x},${y})"><rect width="256" height="64" fill="${paper}"/>
      <rect x="4" y="4" width="248" height="56" rx="5" fill="none" stroke="${rule}" stroke-width="1.4"/>
      <circle cx="10" cy="32" r="1.7" fill="${rule}"/><circle cx="246" cy="32" r="1.7" fill="${rule}"/>
      <text x="128" y="29" font-size="${title.length > 15 ? 17 : 22}" font-weight="bold" text-anchor="middle" fill="${ink}">${title}</text>
      <text x="128" y="49" font-size="10.5" letter-spacing=".5" text-anchor="middle" fill="${ink}">${subtitle}</text></g>`;
  }).join('');
  // The neutral recipes modulate each original's linear vertex colours. Using a
  // pale wood recipe directly would replace the warm original with ivory.
  return [
    await woodTexture({ base: [255, 255, 255], grain: WOODS.oak.grain }, { size: 128, seed: 308, marks: false }),
    await paintTexture([255, 255, 255], { size: 128, seed: 308, chips: 1 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei, sans-serif">${cards}</g></svg>`, 512, 512),
    await texture(128, (u, v) => {
      const hairline = Math.pow(.5 + .5 * Math.sin(u * Math.PI * 36 + fbm(u, v, 4, 308) * 1.5), 18);
      const k = 1 - hairline * .025 - noise(u, v, 32, 308) * .006;
      return [255 * k, 255 * k, 255 * k];
    }),
    await concreteTexture([255, 255, 255], { size: 128, seed: 308 }),
    await metalTexture([255, 255, 255], { size: 128, seed: 308 }),
  ];
}

export function cardUV(part, index) {
  const x = index % 2, y = Math.floor(index / 2);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (x + .018 + part.uvs[i] * .964) / 2;
    part.uvs[i + 1] = (y + .035 + part.uvs[i + 1] * .93) / 8;
  }
  return part;
}
