import { PALETTE, WOODS, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

// Recorded independently from each original's COLOR_0, multiplied by its white baseColorFactor.
// These are linear material factors: keeping the texture neutral preserves the original hue and value.
export const ORIGINALS = {
  'interior-200-serving-cart-001-v1': {
    shelves: 2,
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    rail: [0.47353148460388184, 0.5972017645835876, 0.637596845626831, 1],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1],
    rubber: [0.22322796285152435, 0.31398871541023254, 0.3277781009674072, 1],
  },
  'interior-200-serving-cart-003-v1': {
    shelves: 4,
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    rail: [0.672443151473999, 0.5028864741325378, 0.5711248517036438, 1],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1],
    rubber: [0.22322796285152435, 0.31398871541023254, 0.3277781009674072, 1],
  },
  'interior-200-serving-cart-002-v1': {
    shelves: 3,
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
    rail: [0.533276379108429, 0.5972017645835876, 0.3915724754333496, 1],
    frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1],
    rubber: [0.22322796285152435, 0.31398871541023254, 0.3277781009674072, 1],
  },
  'interior-200-pickup-shelf-001-v1': {
    columns: 2,
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
  },
  'interior-200-pickup-shelf-003-v1': {
    columns: 4,
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
  },
  'interior-200-pickup-shelf-002-v1': {
    columns: 3,
    wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1],
    ivory: [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1],
  },
};

export const M = {
  IVORY: 0, WOOD: 1, RAIL: 2, FRAME: 3, RUBBER: 4, STEEL: 5,
  CERAMIC: 6, PAPER: 7, KRAFT: 8, CLOTH: 9, COFFEE: 10, PRINT: 11,
  MINT: 12, BLUSH: 13, BRASS: 14,
};

const factor = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
export const PRINT_RECTS = [];
for (let i = 0; i < 8; i++) PRINT_RECTS.push([(i % 2) * 256, Math.floor(i / 2) * 64, 256, 64]);
for (let i = 0; i < 16; i++) PRINT_RECTS.push([(i % 8) * 64, 256 + Math.floor(i / 8) * 64, 64, 64]);
for (let i = 0; i < 8; i++) PRINT_RECTS.push([(i % 4) * 128, 384 + Math.floor(i / 4) * 64, 128, 64]);

async function printedAtlas() {
  const paper = hex(PALETTE.ivory), ink = hex(PALETTE.charcoal), edge = hex(PALETTE.sand);
  const labels = ['서빙 준비', '컵 · 접시', '세척 완료', '맛있게 드세요', '셀프 픽업', '주문번호 확인', '가져가세요', '포장 완료'];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/>`;
  PRINT_RECTS.forEach(([x, y, w, h], i) => {
    const text = i < 8 ? labels[i] : i < 24 ? String(i - 7).padStart(2, '0') : ['콩콩 카페', '포장 완료', '오늘도 고마워요', '뜨거워요', '수저 · 냅킨', '점검 완료', '식기 전용', 'TAKE OUT'][i - 24];
    svg += `<rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="7" fill="${paper}" stroke="${edge}" stroke-width="2"/>`;
    if (i >= 8 && i < 24) {
      svg += `<text x="${x + w / 2}" y="${y + 42}" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="36" fill="${ink}">${text}</text>`;
    } else {
      svg += `<text x="${x + w / 2}" y="${y + 39}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i < 8 ? 27 : 16}" fill="${ink}">${text}</text>`;
      if (i < 8) svg += `<path d="M${x + 20} ${y + 49}h${w - 40}" stroke="${edge}" stroke-width="2"/>`;
    }
  });
  return drawing(svg + '</svg>', 512, 512);
}

let sharedTextures;
export async function materialsFor(look) {
  sharedTextures ??= Promise.all([
    woodTexture({ base: [255, 255, 255], grain: WOODS.oak.grain * 0.45 }, { size: 256, seed: 78, marks: false }),
    paintTexture([255, 255, 255], { size: 128, seed: 78, chips: 1 }),
    metalTexture([255, 255, 255], { size: 128, seed: 78 }),
    fabricTexture([255, 255, 255], { size: 128, seed: 78 }),
    printedAtlas(),
  ]);
  const materials = [
    { name: 'Original ivory horizontal shelves', texture: 1, color: look.ivory },
    { name: 'Original warm tan wood vertical panels', texture: 0, color: look.wood || factor(WOODS.oak.base) },
    { name: 'Original variant colour front and rear rails', texture: 1, color: look.rail || factor(PALETTE.sage) },
    { name: 'Original blue grey tubular frame', texture: 2, color: look.frame || factor(PALETTE.teal) },
    { name: 'Original dark caster rubber', color: look.rubber || factor(PALETTE.charcoal) },
    { name: 'Brushed steel fasteners', texture: 2, color: factor(PALETTE.steel) },
    { name: 'Ivory glazed crockery', texture: 1, color: factor(PALETTE.ivory) },
    { name: 'Ivory paper and cup lids', texture: 1, color: factor(PALETTE.ivory) },
    { name: 'Warm kraft takeaway bags', texture: 1, color: factor(PALETTE.sand) },
    { name: 'Woven cream tea towels', texture: 3, color: factor(PALETTE.cream) },
    { name: 'Coffee and engraved slots', color: factor(WOODS.walnut.base.map((v) => Math.round(v * 0.62))) },
    { name: 'Shared Korean service and order atlas', texture: 4 },
    { name: 'Mint drink sleeves', texture: 1, color: factor(PALETTE.mint) },
    { name: 'Blush drink sleeves', texture: 1, color: factor(PALETTE.blush) },
    { name: 'Small brass label clips', texture: 2, color: factor(PALETTE.brass) },
  ];
  return { materials, textures: await sharedTextures };
}
