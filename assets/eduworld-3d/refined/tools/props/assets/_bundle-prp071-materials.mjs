// Each finish was sampled independently from its own original GLB. The source
// materials have white factors; COLOR_0 holds the two actual linear colours.
import { PALETTE, WOODS, woodTexture, paintTexture, fabricTexture, drawing } from '../../style.mjs';

export const SOURCES = {
  'interior-200-cube-shelf-001-v1': {
    wood: [0.63076, 0.45641, 0.27468], ivory: [0.83880, 0.78354, 0.66539], rows: 3, number: 1,
  },
  'interior-200-cube-shelf-003-v1': {
    wood: [0.63076, 0.45641, 0.27468], ivory: [0.83880, 0.78354, 0.66539], rows: 5, number: 3,
  },
  'interior-200-cube-shelf-002-v1': {
    wood: [0.63076, 0.45641, 0.27468], ivory: [0.83880, 0.78354, 0.66539], rows: 4, number: 2,
  },
};

export const M = {
  WOOD: 0, IVORY: 1, PRINT: 2, PAPER: 3, STEEL: 4, INK: 5,
  FABRIC: 6, FABRIC2: 7, LEAF: 8, LEAF2: 9, POT: 10, FIRST_BOOK: 11,
};
export const BOOK_COLOURS = ['sky', 'blush', 'sage', 'butter', 'peach', 'navy', 'mint', 'lilac'];
const linear = c => c.map(v => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});
const srgb = c => c.map(v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
const rgb = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
const white = linear(PALETTE.white), fabric = linear(PALETTE.ivory);
const tint = (name, colour, texture = 3, base = white) => ({
  name, texture, color: [...linear(colour).map((v, k) => v / base[k]), 1],
});

async function printAtlas() {
  const titles = ['동화 숲', '마음 여행', '자연 친구', '작은 발견', '그림 놀이', '별과 우주', '함께 읽기', '상상 나라'];
  const ink = rgb(PALETTE.navy), paper = rgb(PALETTE.ivory);
  let svg = '';
  titles.forEach((title, i) => {
    const colour = rgb(PALETTE[BOOK_COLOURS[i]]), text = i === 5 ? paper : ink;
    svg += `<g transform="translate(${i * 64},0)"><rect width="64" height="256" fill="${colour}"/>` +
      `<path d="M6 0V256M58 0V256" fill="none" stroke="${text}" stroke-opacity=".22" stroke-width="2"/>` +
      `<path d="M10 15H54M10 22H54M10 236H54" stroke="${text}" stroke-opacity=".7" stroke-width="2"/>` +
      `<circle cx="32" cy="44" r="9" fill="none" stroke="${text}" stroke-width="2"/>` +
      `<path d="M27 44H37M32 39V49" stroke="${text}" stroke-width="2"/>`;
    [...title.replaceAll(' ', '')].forEach((ch, j) => {
      svg += `<text x="32" y="${77 + j * 25}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="22" fill="${text}">${ch}</text>`;
    });
    svg += `<rect x="12" y="201" width="40" height="28" rx="3" fill="${paper}"/>` +
      `<text x="32" y="218" text-anchor="middle" font-family="sans-serif" font-size="12" fill="${ink}">${i + 1}0${i + 2}</text>` +
      `<path d="M18 224H46" stroke="${ink}" stroke-width="1"/></g>`;
  });
  const tags = ['동화', '그림책', '자연', '미술', '만들기', '함께 읽기', '우리 책장', '차곡차곡',
    '도서실 01', '도서실 02', '도서실 03', '제자리에', '보관함', '새 책', '생각 쑥쑥', 'TG 도서실'];
  tags.forEach((text, i) => {
    const x = (i % 4) * 128, y = 256 + Math.floor(i / 4) * 64;
    const accent = rgb(PALETTE[BOOK_COLOURS[i % 8]]);
    svg += `<g transform="translate(${x},${y})"><rect width="128" height="64" fill="${paper}"/>` +
      `<rect x="4" y="5" width="120" height="54" rx="7" fill="none" stroke="${accent}" stroke-width="3"/>` +
      `<rect x="9" y="12" width="5" height="40" rx="2" fill="${accent}"/>` +
      `<text x="70" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${text.length > 4 ? 21 : 25}" fill="${ink}">${text}</text></g>`;
  });
  // Two unused label cells form a face-out picture-book cover in the same atlas.
  svg += `<g transform="translate(384,384)"><rect width="128" height="128" fill="${rgb(PALETTE.navy)}"/>` +
    `<rect x="5" y="5" width="118" height="118" rx="8" fill="none" stroke="${rgb(PALETTE.sky)}" stroke-width="2"/>` +
    `<circle cx="68" cy="72" r="24" fill="${rgb(PALETTE.butter)}"/>` +
    `<ellipse cx="68" cy="72" rx="43" ry="10" transform="rotate(-22 68 72)" fill="none" stroke="${rgb(PALETTE.peach)}" stroke-width="5"/>` +
    `<path d="M22 46V56M17 51H27M102 32V42M97 37H107M97 92V100M93 96H101" stroke="${paper}" stroke-width="2"/>` +
    `<circle cx="31" cy="89" r="3" fill="${rgb(PALETTE.mint)}"/>` +
    `<text x="64" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="19" fill="${paper}">별과 우주</text>` +
    `<text x="64" y="115" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="11" fill="${paper}">함께 읽어요</text></g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${svg}</svg>`, 512, 512);
}

let commonTextures;
async function accessories() {
  commonTextures ??= Promise.all([
    printAtlas(),
    paintTexture(PALETTE.white, { size: 64, seed: 71, chips: 1 }),
    fabricTexture(PALETTE.ivory, { size: 128, seed: 71 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(PALETTE.ivory)}"/><path d="${Array.from({ length: 28 }, (_, i) => `M0 ${i * 4.5 + 2}H128`).join(' ')}" stroke="${rgb(PALETTE.sand)}" stroke-width=".65"/></svg>`, 128, 128),
  ]);
  return commonTextures;
}

export async function makeMaterials(source) {
  const [atlas, neutral, woven, pages] = await accessories();
  const textures = [
    await woodTexture({ base: srgb(source.wood), grain: WOODS.oak.grain * 0.42 }, { size: 256, seed: 71, marks: true }),
    await paintTexture(srgb(source.ivory), { size: 128, seed: 71, chips: 1 }),
    atlas, neutral, woven, pages,
  ];
  return {
    textures,
    materials: [
      { name: 'Original warm tan wood: sides, dividers and closed back', texture: 0 },
      { name: 'Original ivory: every horizontal shelf and its edge', texture: 1 },
      { name: 'Shared Korean book spines and library labels', texture: 2 },
      { name: 'Fine cream paper edges', texture: 5 },
      tint('Matte steel bookends and flush screw heads', PALETTE.steel),
      tint('Recessed pulls and screw slots', PALETTE.charcoal),
      tint('Woven sky-blue storage box', PALETTE.sky, 4, fabric),
      tint('Woven blush storage box', PALETTE.blush, 4, fabric),
      tint('Sage plant leaves', PALETTE.sage),
      tint('Mint plant leaves', PALETTE.mint),
      tint('Peach ceramic planter', PALETTE.peach),
      ...BOOK_COLOURS.map(k => tint(`Cloth book binding: ${k}`, PALETTE[k])),
    ],
  };
}
