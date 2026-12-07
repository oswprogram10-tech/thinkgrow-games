import sharp from 'sharp';
import { PALETTE as P, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

export const M = { WOOD: 0, IVORY: 1, FRAME: 2, ACCENT: 3, INK: 4, METAL: 5, PAPER: 6,
  SKY: 7, BLUSH: 8, SAGE: 9, BUTTER: 10, PEACH: 11, KRAFT: 12, PRINT: 13,
  WOODSEAM: 14, IVORYSEAM: 15, FRAMESEAM: 16, RUBBER: 17, TEAL: 18 };

export const A = {
  shop: [0, 0, 512, 64],
  price0: [0, 64, 128, 48], price1: [128, 64, 128, 48], price2: [256, 64, 128, 48], fresh: [384, 64, 128, 48],
  category0: [0, 112, 128, 48], category1: [128, 112, 128, 48], category2: [256, 112, 128, 48], category3: [384, 112, 128, 48],
  product0: [0, 160, 128, 64], product1: [128, 160, 128, 64], product2: [256, 160, 128, 64], product3: [384, 160, 128, 64],
  station: [0, 224, 320, 64], wrap: [320, 224, 192, 64],
  drawer0: [0, 288, 128, 48], drawer1: [128, 288, 128, 48], drawer2: [256, 288, 128, 48], drawer3: [384, 288, 128, 48],
  mat: [0, 336, 320, 176], ruler: [0, 336, 320, 32], shipping: [320, 336, 192, 80], thanks: [320, 416, 192, 48], service: [320, 464, 192, 48],
};

const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const linear = value => { const v = value / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
const palette = name => [...P[name].map(linear), 1];
const shade = (rgb, factor) => [...rgb.map(v => v * factor), 1];

function artwork() {
  const ivory = hex(P.ivory), navy = hex(P.navy), steel = hex(P.steel), teal = hex(P.teal), cream = hex(P.cream);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${ivory}"/>`;
  const text = (x, y, value, size, color = navy, anchor = 'middle') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="${anchor}" fill="${color}">${value}</text>`;
  const label = (rect, value, size, border = steel) => {
    const [x, y, w, h] = rect;
    svg += `<rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="5" fill="${ivory}" stroke="${border}" stroke-width="2"/>`;
    svg += text(x + w / 2, y + h / 2 + size * .35, value, size);
  };
  svg += `<rect x="4" y="4" width="504" height="56" rx="8" fill="${cream}" stroke="${teal}" stroke-width="2"/>`;
  svg += text(256, 47, '우리 동네 상점', 42);
  ['1,000원', '2,000원', '3,000원', '새 상품'].forEach((value, i) => label([i * 128, 64, 128, 48], value, i === 3 ? 27 : 24, teal));
  ['문구 소품', '작은 선물', '생활 소품', '추천 상품'].forEach((value, i) => label([i * 128, 112, 128, 48], value, 24));
  const colours = [P.sky, P.blush, P.sage, P.butter];
  ['색연필', '메모', '지우개', '노트'].forEach((value, i) => {
    const x = i * 128, color = hex(colours[i]);
    svg += `<rect x="${x+1}" y="161" width="126" height="62" rx="5" fill="${color}"/><rect x="${x+8}" y="169" width="112" height="41" rx="3" fill="${ivory}"/>`;
    svg += text(x + 64, 196, value, 22);
    svg += `<g fill="${navy}" opacity=".55">${Array.from({ length: 11 }, (_, n) => `<rect x="${x+21+n*8}" y="214" width="${n%3===0?3:1}" height="6"/>`).join('')}</g>`;
  });
  label(A.station, '포장 작업대', 35, teal); label(A.wrap, '포장지 · 리본', 25, teal);
  ['포장지', '리본', '봉투', '도구'].forEach((value, i) => label([i * 128, 288, 128, 48], value, 28));
  svg += `<rect x="1" y="337" width="318" height="174" rx="7" fill="${teal}"/><g fill="none" stroke="${ivory}" stroke-width=".65" opacity=".55">`;
  for (let x = 14; x < 320; x += 16) svg += `<path d="M${x} 346 V501"/>`;
  for (let y = 349; y < 512; y += 16) svg += `<path d="M10 ${y} H309"/>`;
  svg += `<rect x="9" y="345" width="302" height="158" rx="3"/></g>`;
  for (let i = 0; i <= 30; i++) svg += `<path d="M${10+i*10} 341 V${i%5===0?351:346}" stroke="${ivory}" stroke-width="1"/>`;
  for (let i = 0; i <= 6; i++) svg += text(13 + i * 49, 362, String(i * 5), 7, ivory);
  svg += text(20, 491, 'cm', 9, ivory, 'start');
  svg += `<rect x="322" y="338" width="188" height="76" rx="5" fill="${ivory}" stroke="${steel}" stroke-width="2"/>`;
  svg += text(332, 357, '받는 사람', 15, navy, 'start');
  svg += `<g stroke="${steel}" stroke-width="1"><path d="M333 370 H498 M333 380 H470"/></g>`;
  svg += `<g fill="${navy}">${Array.from({ length: 42 }, (_, i) => `<rect x="${333 + i * 3.8}" y="389" width="${i%4===0?2.6:1.2}" height="16"/>`).join('')}</g>`;
  label(A.thanks, '고맙습니다', 22, hex(P.blush));
  label(A.service, '우리상점 · 관리 01', 15);
  return svg + '</svg>';
}

// All six GLBs embed the same five small, deterministic texture images.
let shared;
async function sharedTextures() {
  if (!shared) shared = Promise.all([
    woodTexture({ ...WOODS.oak, grain: WOODS.oak.grain * .52 }, { seed: 950, size: 128, marks: true }),
    paintTexture(P.ivory, { seed: 951, size: 128, chips: 1 }),
    paintTexture(P.white, { seed: 952, size: 128, chips: 1 }),
    metalTexture(P.steel, { seed: 953, size: 128 }),
    drawing(artwork(), 512, 512),
  ]);
  return shared;
}

export async function materialsFor(elements, packing) {
  // Sample each model's own colour groups, including the white material factor.
  const find = (material, run) => elements.find(e => e.material === material && e.run === run)?.rgb;
  const wood = find(0, packing ? 2 : 0), ivory = find(0, packing ? 0 : 1);
  const frame = packing ? find(0, 1) : P.teal.map(linear);
  const accent = packing ? find(0, 4) : P.sky.map(linear);
  const textures = await sharedTextures();
  const means = await Promise.all(textures.slice(0, 4).map(async t =>
    (await sharp(t.data).stats()).channels.slice(0, 3).map(c => linear(c.mean))));
  const tint = (rgb, index) => [...rgb.map((v, k) => v / means[index][k]), 1];
  const painted = (name, colour) => ({ name, texture: 2, color: tint(P[colour].map(linear), 2) });
  const materials = [
    { name: 'Original warm tan wood, fine grain', texture: 0, color: tint(wood, 0) },
    { name: 'Original ivory laminate, matte rounded edges', texture: 1, color: tint(ivory, 1) },
    { name: 'Original blue-grey frame and handles', texture: 2, color: tint(frame, 2) },
    { name: 'This original variant drawer-front colour', texture: 2, color: tint(accent, 2) },
    { name: 'Recessed screw slots and printing', color: palette('charcoal') },
    { name: 'Small satin steel fasteners', texture: 3 },
    { name: 'Warm paper and tape core', color: palette('ivory') },
    painted('Sky stationery packaging', 'sky'), painted('Blush stationery packaging', 'blush'),
    painted('Sage stationery packaging', 'sage'), painted('Butter stationery packaging', 'butter'),
    painted('Peach ribbon and packaging', 'peach'),
    { name: 'Kraft wrapping paper', texture: 0, color: tint(P.sand.map(linear), 0) },
    { name: 'Shared Korean shop labels, packaging, and cutting-grid atlas', texture: 4 },
    { name: 'Fine wood joinery recess', color: shade(wood, .68) },
    { name: 'Fine ivory edge-band seam', color: shade(ivory, .79) },
    { name: 'Frame weld and tube-cap seams', color: shade(frame, .7) },
    { name: 'Soft rubber floor pads', color: shade(P.charcoal.map(linear), .65) },
    painted('Teal work accessories', 'teal'),
  ];
  return { materials, textures };
}
