import {
  PALETTE as P, WOODS, woodTexture, paintTexture, metalTexture, fabricTexture, drawing,
} from '../../style.mjs';

export const M = { wood: 0, paint: 1, edge: 2, accent: 3, metal: 4, fabric: 5, rubber: 6, print: 7 };
export const LOOKS = [
  { wood: 'birch', paint: P.sky, accent: P.teal, fabric: P.sand },
  { wood: 'oak', paint: P.sage, accent: P.teal, fabric: P.cream },
  { wood: 'pine', paint: P.lilac, accent: P.navy, fabric: P.blush },
];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgba = (c) => [...c.map((v) => v / 255), 1];

// One small, opaque print sheet provides all category cards, hardware marks, and care labels.
// The same cells and UVs are used by both furniture families and all three variants.
export const CELLS = {
  supplies: [0, 0, 256, 64], ready: [256, 0, 256, 64],
  play: [0, 64, 256, 64], tidy: [256, 64, 256, 64],
  blocks: [0, 128, 256, 64], puzzle: [256, 128, 256, 64],
  art: [0, 192, 256, 64], games: [256, 192, 256, 64],
  n1: [0, 256, 64, 64], n2: [64, 256, 64, 64], n3: [128, 256, 64, 64],
  screw: [192, 256, 64, 64], key: [256, 256, 64, 64],
  care: [320, 256, 192, 64],
  vents: [0, 320, 256, 96], book: [256, 320, 128, 128],
  basket: [384, 320, 128, 128],
};

async function printSheet(look) {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const labels = [
    ['supplies', '교구 보관'], ['ready', '준비물'], ['play', '놀이 도구'], ['tidy', '정리함'],
    ['blocks', '블록'], ['puzzle', '퍼즐'], ['art', '미술'], ['games', '보드게임'],
  ];
  const cards = labels.map(([key, text], i) => {
    const [x, y, w, h] = CELLS[key];
    return `<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" fill="${c.ivory}"/>
      <rect x="5" y="5" width="246" height="54" rx="9" fill="none" stroke="${hex(look.accent)}" stroke-width="2"/>
      <circle cx="24" cy="32" r="7" fill="${[c.sky, c.sage, c.blush, c.butter][i % 4]}"/>
      <text x="141" y="43" text-anchor="middle" font-size="31" fill="${c.navy}">${text}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif">${cards}
    ${[1, 2, 3].map((n) => `<g transform="translate(${(n - 1) * 64},256)">
      <rect width="64" height="64" fill="${hex(look.accent)}"/>
      <text x="32" y="46" text-anchor="middle" font-size="39" fill="${c.ivory}">0${n}</text></g>`).join('')}
    <rect x="192" y="256" width="64" height="64" fill="${c.steel}"/>
    <circle cx="224" cy="288" r="21" fill="${c.steel}" stroke="${c.warmGrey}" stroke-width="4"/>
    <path d="M212 288h24m-12-12v24" stroke="${c.charcoal}" stroke-width="5"/>
    <rect x="256" y="256" width="64" height="64" fill="${c.steel}"/>
    <circle cx="288" cy="285" r="11" fill="${c.charcoal}"/>
    <path d="M284 288h8l4 15h-16z" fill="${c.charcoal}"/>
    <rect x="320" y="256" width="192" height="64" fill="${c.ivory}"/>
    <text x="416" y="281" font-size="19" text-anchor="middle" fill="${c.navy}">함께 쓰는 물건</text>
    <text x="416" y="305" font-size="18" text-anchor="middle" fill="${c.navy}">사용 후 제자리에</text>
    <rect x="0" y="320" width="256" height="96" fill="${hex(look.paint)}"/>
    ${[0, 1, 2].map((n) => `<rect x="24" y="${335 + n * 23}" width="208" height="11" rx="5" fill="${hex(look.accent)}"/>
      <path d="M31 ${348 + n * 23}h194" stroke="${c.ivory}" stroke-width="2"/>`).join('')}
    <rect x="256" y="320" width="128" height="128" fill="${hex(look.accent)}"/>
    <path d="M264 336h112m-112 88h112" stroke="${c.ivory}" stroke-width="3"/>
    <text x="320" y="383" text-anchor="middle" font-size="22" fill="${c.ivory}">놀이</text>
    <text x="320" y="410" text-anchor="middle" font-size="22" fill="${c.ivory}">기록</text>
    <rect x="384" y="320" width="128" height="128" fill="${hex(look.fabric)}"/>
    ${Array.from({ length: 11 }, (_, n) => `<path d="M388 ${326 + n * 11}h120m${n * 11} -2v124" stroke="${c.warmGrey}" stroke-width="1" opacity=".3"/>`).join('')}
    </g></svg>`, 512, 512);
}

export async function materialsFor(variant) {
  const look = LOOKS[variant];
  const textures = [
    await woodTexture(WOODS[look.wood], { size: 256, seed: 102, marks: true }),
    await paintTexture(look.paint, { size: 128, seed: 103, chips: 0.998, under: P.ivory }),
    await paintTexture(P.ivory, { size: 128, seed: 104, chips: 1 }),
    await paintTexture(look.accent, { size: 128, seed: 105, chips: 1 }),
    await metalTexture(P.steel, { size: 64, seed: 106 }),
    await fabricTexture(look.fabric, { size: 128, seed: 107 }),
    await printSheet(look),
  ];
  return {
    materials: [
      { name: 'Fine-grain rounded timber', texture: 0 },
      { name: 'Matte pastel panels', texture: 1 },
      { name: 'Ivory edge band and lining', texture: 2 },
      { name: 'Coated handle grips and trim', texture: 3 },
      { name: 'Brushed steel fittings', texture: 4 },
      { name: 'Woven storage baskets', texture: 5 },
      { name: 'Soft rubber pads', color: rgba(P.charcoal) },
      { name: 'Korean cards and hardware print', texture: 6 },
    ],
    textures,
  };
}
