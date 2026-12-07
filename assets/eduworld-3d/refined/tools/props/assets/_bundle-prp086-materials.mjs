import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import sharp from 'sharp';

// Independently sampled from each source GLB's COLOR_0. Their material factors
// are white, so these are the actual linear colours, not sRGB paint samples.
export const ORIGINALS = {
  'interior-200-pantry-cabinet-001-v1': {
    doors: 2, levels: 4, handleOffset: .147, handleHeight: .148,
    wood: [.6307571530, .4564110339, .2746773064],
    ivory: [.8387989998, .7835378051, .6653872728],
    door: [.4735314846, .5972017646, .6375968456],
    handle: [.3613067865, .4620769918, .4851499498],
  },
  'interior-200-pantry-cabinet-003-v1': {
    doors: 4, levels: 6, handleOffset: .0742, handleHeight: .1105,
    wood: [.6307571530, .4564110339, .2746773064],
    ivory: [.8387989998, .7835378051, .6653872728],
    door: [.6724431515, .5028864741, .5711248517],
    handle: [.3613067865, .4620769918, .4851499498],
  },
  'interior-200-pantry-cabinet-002-v1': {
    doors: 3, levels: 5, handleOffset: .09184, handleHeight: .148,
    wood: [.6307571530, .4564110339, .2746773064],
    ivory: [.8387989998, .7835378051, .6653872728],
    door: [.5332763791, .5972017646, .3915724754],
    handle: [.3613067865, .4620769918, .4851499498],
  },
};

export const M = {
  WOOD: 0, IVORY: 1, DOOR: 2, HANDLE: 3, METAL: 4,
  SHADOW: 5, GROOVE: 6, RUBBER: 7, PRINT: 8, HIGHLIGHT: 9, ETCH: 10,
};
export const PRINTS = {
  title: [0, 0, 256, 64], care: [256, 0, 256, 64],
  grain: [0, 64, 128, 64], snacks: [128, 64, 128, 64],
  dishes: [256, 64, 128, 64], tea: [384, 64, 128, 64],
  n1: [0, 128, 64, 64], n2: [64, 128, 64, 64],
  n3: [128, 128, 64, 64], n4: [192, 128, 64, 64],
  inventory: [256, 128, 256, 64], dry: [0, 192, 256, 64],
  close: [256, 192, 256, 64],
};

const rgb = c => `rgb(${c.map(Math.round).join(',')})`;
const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const neutral = Array(3).fill(PALETTE.white[0]);
const reference = linear(neutral[0] / 255);
const factor = c => [...c.map(v => v / reference), 1];
const plain = c => [...c.map(v => v / 255), 1];

async function atlas() {
  const paper = rgb(PALETTE.ivory), ink = rgb(PALETTE.navy);
  const border = rgb(PALETTE.brass), blue = rgb(PALETTE.sky);
  const label = (x, y, w, text, size = 31) =>
    `<rect x="${x + 3}" y="${y + 5}" width="${w - 6}" height="54" rx="9" fill="${paper}" stroke="${border}" stroke-width="2"/><text x="${x + w / 2}" y="${y + 42}" fill="${ink}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle">${text}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${paper}"/>
    ${label(0, 0, 256, '우리 팬트리', 36)}${label(256, 0, 256, '사용 후 제자리에', 24)}
    ${['곡물', '간식', '식기', '차'].map((s, i) => label(i * 128, 64, 128, s)).join('')}
    ${[1, 2, 3, 4].map((n, i) => `<rect x="${i * 64 + 7}" y="135" width="50" height="50" rx="12" fill="${blue}"/><text x="${i * 64 + 32}" y="173" font-family="sans-serif" font-size="31" font-weight="bold" text-anchor="middle" fill="${ink}">${n}</text>`).join('')}
    ${label(256, 128, 256, '팬트리 · 144', 27)}
    ${label(0, 192, 256, '물기는 닦아 주세요', 23)}${label(256, 192, 256, '살며시 닫아요', 27)}
  </svg>`, 512, 256);
}

let shared;
async function soften(recipe, amount) {
  const texture = await recipe;
  return { mime: 'image/jpeg', data: await sharp(texture.data)
    .linear(amount, neutral[0] * (1 - amount)).jpeg({ quality: 88 }).toBuffer() };
}

export async function materialsFor(row) {
  const original = ORIGINALS[row.short];
  if (!original) throw new Error(`Unknown prp086 model: ${row.short}`);
  // All variants reuse the same four texture payloads. Exact source colours
  // are applied as factors after the loader decodes these neutral sRGB maps.
  shared ??= Promise.all([
    soften(woodTexture({ base: neutral, grain: WOODS.oak.grain * .6 }, { size: 256, seed: 8601, marks: false }), .50),
    soften(paintTexture(neutral, { size: 128, seed: 8602, chips: 1 }), .22),
    metalTexture(neutral, { size: 128, seed: 8603 }),
    atlas(),
  ]);
  const textures = await shared;
  return {
    original, textures,
    materials: [
      { name: 'Source warm tan wood casing and dividers', color: factor(original.wood), texture: 0 },
      { name: 'Source ivory horizontal shelves and edge bands', color: factor(original.ivory), texture: 1 },
      { name: 'Source variant door colour, matte painted finish', color: factor(original.door), texture: 1 },
      { name: 'Source blue-grey door pulls and hinge leaves', color: factor(original.handle), texture: 2 },
      { name: 'Brushed steel screw heads and hinge pins', color: factor(PALETTE.steel.map(linearByte)), texture: 2 },
      { name: 'Recessed wood join and fastener slots', color: [...original.wood.map(v => v * .66), 1] },
      { name: 'Shallow routed detail, original door hue', color: [...original.door.map(v => v * .82), 1] },
      { name: 'Small charcoal floor protectors', color: plain(PALETTE.charcoal) },
      { name: 'Shared Korean pantry category and care labels', texture: 3 },
      { name: 'Routed edge highlight, original door hue', color: [...original.door.map(v => Math.min(1, v * 1.025)), 1] },
      { name: 'Food storage engraving, original door hue', color: [...original.door.map(v => v * .70), 1] },
    ],
  };
}

const linearByte = v => linear(v / 255);
