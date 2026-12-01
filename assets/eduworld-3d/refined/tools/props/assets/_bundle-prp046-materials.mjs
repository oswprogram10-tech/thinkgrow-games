import { decal } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';

export const M = {
  wood: 0, edge: 1, accent: 2, tube: 3, rubber: 4, steel: 5, ivory: 6,
  teal: 7, blush: 8, butter: 9, sky: 10, lilac: 11, paper: 12,
  print: 13, fabric: 14, leaf: 15, navy: 16, clay: 17,
};
export const A = {
  spines: Array.from({ length: 6 }, (_, i) => [i * 32, 0, 32, 160]),
  labels: Array.from({ length: 4 }, (_, i) => [192, i * 48, 160, 48]),
  screw: [352, 0, 32, 32], pages: [384, 0, 128, 32],
  basket: [352, 32, 160, 96], cart: [352, 128, 160, 64],
  library: [192, 192, 160, 96], vents: [0, 192, 192, 64],
  projector: [0, 256, 192, 96], remote: [352, 192, 64, 128],
  ports: [416, 192, 96, 96], power: [192, 288, 128, 64], lens: [416, 288, 64, 64], latch: [480, 288, 32, 64],
  notes: [0, 352, 192, 160], case: [192, 352, 160, 96],
  mat: [352, 352, 160, 160], controls: [192, 448, 160, 64],
};
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const text = (x, y, s, size = 20, color = P.navy) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" fill="${hex(color)}">${s}</text>`;
const rect = (x, y, w, h, color, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${hex(color)}"/>`;

function atlas() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${rect(0, 0, 512, 512, P.ivory)}`;
  const colors = [P.teal, P.blush, P.butter, P.sky, P.lilac, P.clay];
  ['동화', '과학', '우리', '자연', '미술', '여행'].forEach((title, i) => {
    const x = i * 32;
    s += rect(x, 0, 32, 160, colors[i]) + rect(x + 3, 10, 26, 3, P.ivory) + rect(x + 3, 145, 26, 3, P.ivory);
    s += rect(x + 5, 42, 22, 65, P.ivory, 3);
    [...title].forEach((letter, j) => { s += text(x + 16, 65 + j * 24, letter, 19); });
    s += text(x + 16, 133, String(i + 1).padStart(2, '0'), 13, P.navy);
  });
  ['이야기', '탐구 책', '차곡차곡', '함께 읽어요'].forEach((title, i) => {
    const y = i * 48;
    s += rect(192, y, 160, 48, P.teal, 7) + rect(196, y + 4, 152, 40, P.ivory, 5) + text(272, y + 32, title, 24);
  });
  s += rect(352, 0, 32, 32, P.sand) + `<circle cx="368" cy="16" r="11" fill="${hex(P.brass)}"/><path d="M361 16h14m-7-7v14" stroke="${hex(P.navy)}" stroke-width="2"/>`;
  s += rect(384, 0, 128, 32, P.ivory);
  for (let y = 3; y < 32; y += 4) s += `<path d="M384 ${y}h128" stroke="${hex(P.sand)}" stroke-width="1"/>`;
  s += rect(352, 32, 160, 96, P.sand);
  for (let y = 35; y < 128; y += 7) s += `<path d="M352 ${y}h160" stroke="${hex(P.cream)}" stroke-width="3"/>`;
  for (let x = 355; x < 512; x += 10) s += `<path d="M${x} 32v96" stroke="${hex(P.clay)}" stroke-width="1"/>`;
  s += rect(390, 60, 84, 40, P.ivory, 6) + text(432, 87, '준비물', 23);
  s += rect(352, 128, 160, 64, P.teal, 7) + text(432, 156, '영상 수업', 25, P.ivory) + text(432, 181, 'AV · 01', 19, P.ivory);
  s += rect(192, 192, 160, 96, P.butter, 8) + text(272, 222, '작은 도서관', 24) + text(272, 252, '읽고 제자리에', 20) + text(272, 275, '우리 함께 읽어요', 16);
  s += rect(0, 192, 192, 64, P.navy, 4);
  for (let y = 202; y < 250; y += 8) s += `<path d="M10 ${y}h172" stroke="${hex(P.charcoal)}" stroke-width="4" stroke-linecap="round"/><path d="M10 ${y - 2}h172" stroke="${hex(P.steel)}" stroke-width="1"/>`;
  s += rect(0, 256, 192, 96, P.ivory, 8) + text(96, 284, '함께 보는 교실', 22) + text(96, 310, '학교 공용 · 01', 16);
  s += `<path d="M20 330h152" stroke="${hex(P.teal)}" stroke-width="4"/>`;
  s += rect(352, 192, 64, 128, P.charcoal, 9) + `<circle cx="384" cy="208" r="7" fill="${hex(P.blush)}"/><circle cx="384" cy="247" r="19" fill="${hex(P.steel)}"/><circle cx="384" cy="247" r="9" fill="${hex(P.navy)}"/>`;
  for (const x of [371, 397]) for (const y of [282, 300]) s += rect(x - 6, y - 3, 12, 6, P.ivory, 2);
  s += rect(416, 192, 96, 96, P.charcoal, 4) + text(464, 214, 'HDMI · 전원', 12, P.ivory);
  s += rect(425, 229, 33, 17, P.navy, 3) + rect(469, 229, 31, 20, P.ivory, 3) + rect(432, 259, 58, 14, P.navy, 2);
  for (let x = 438; x < 488; x += 8) s += rect(x, 262, 2, 8, P.steel);
  s += rect(192, 288, 128, 64, P.ivory, 6) + text(256, 309, '전원', 17);
  for (const x of [216, 253, 290]) s += `<circle cx="${x}" cy="331" r="13" fill="${hex(P.sand)}"/><path d="M${x - 4} 327v8m8-8v8" stroke="${hex(P.charcoal)}" stroke-width="3"/>`;
  s += rect(416, 288, 64, 64, P.navy) + `<circle cx="448" cy="320" r="28" fill="${hex(P.teal)}"/><circle cx="448" cy="320" r="22" fill="${hex(P.sky)}"/><circle cx="452" cy="323" r="14" fill="${hex(P.navy)}"/><path d="M432 319l19-17m-17 28l25-23" stroke="${hex(P.ivory)}" stroke-width="4" stroke-linecap="round"/>`;
  s += rect(480, 288, 32, 64, P.sand) + rect(488, 293, 16, 53, P.steel, 4) + rect(491, 312, 10, 23, P.navy, 2) + rect(493, 316, 6, 12, P.steel, 1);
  s += rect(0, 352, 192, 160, P.ivory) + rect(9, 360, 174, 5, P.teal) + text(96, 390, '영상 수업 준비', 24);
  ['1  케이블 확인', '2  함께 보기', '3  전원 끄기'].forEach((line, i) => { s += text(96, 425 + i * 31, line, 20); });
  s += rect(192, 352, 160, 96, P.sky, 8) + rect(211, 370, 122, 56, P.ivory, 5) + text(272, 406, '영상 자료', 27);
  s += rect(352, 352, 160, 160, P.teal, 12);
  for (let x = 362; x < 505; x += 12) for (let y = 362; y < 505; y += 12) s += `<circle cx="${x}" cy="${y}" r="1" fill="${hex(P.mint)}"/>`;
  s += `<rect x="361" y="361" width="142" height="142" rx="9" fill="none" stroke="${hex(P.mint)}" stroke-width="2" stroke-dasharray="5 4"/>`;
  s += rect(401, 389, 61, 40, P.ivory, 6) + `<circle cx="446" cy="410" r="11" fill="${hex(P.navy)}"/>` + text(432, 463, 'AV', 24, P.ivory);
  s += rect(192, 448, 160, 64, P.ivory, 5);
  for (const x of [213, 248, 283, 324]) s += `<circle cx="${x}" cy="477" r="10" fill="${hex(x === 324 ? P.teal : P.steel)}"/>`;
  s += text(270, 503, '초점 · 화면 · 전원', 14);
  return s + '</svg>';
}

export function print(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, a, b] = tile;
  p.uvs = p.uvs.map((n, i) => ((i % 2 ? v + n * b : u + n * a) + (n ? -.5 : .5)) / 512);
  return p;
}
export function screw(x, y, z, facing = '+z', size = .012) {
  return print(A.screw, x, y, z, size, size, facing);
}
export function mapTop(part, tile, cx, cz, w, d) {
  const [u, v, a, b] = tile;
  for (let i = 0; i < part.positions.length / 3; i++) {
    part.uvs[i * 2] = (u + .5 + (part.positions[i * 3] - cx + w / 2) / w * (a - 1)) / 512;
    part.uvs[i * 2 + 1] = (v + .5 + (part.positions[i * 3 + 2] - cz + d / 2) / d * (b - 1)) / 512;
  }
}

export async function makeMaterials(variant) {
  const linear = v => v / 255 <= .04045 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4;
  const tint = c => [...c.map(linear), 1];
  const paint = (name, c) => ({ name, texture: 2, color: tint(c) });
  const accent = [P.teal, P.sage, P.blush][variant - 1];
  return {
    materials: [
      { name: 'Warm oak uprights', texture: 0 }, { name: 'Birch shelves and edge band', texture: 1 },
      paint('Variant powder coat', accent), paint('Teal tubular frame', P.teal),
      { name: 'Rubber tyres and cables', color: tint(P.charcoal) }, { name: 'Brushed hardware', texture: 3 },
      paint('Ivory appliance casing', P.ivory), paint('Teal book cover', P.teal),
      paint('Blush book cover', P.blush), paint('Butter book cover', P.butter),
      paint('Sky book cover', P.sky), paint('Lilac book cover', P.lilac),
      { name: 'Cream paper edges', color: tint(P.ivory) }, { name: 'Korean labels and equipment print', texture: 4 },
      { name: 'Woven storage lining', texture: 5 }, paint('Leaves', P.sage),
      paint('Navy lens and vents', P.navy), paint('Clay pot', P.clay),
    ],
    // Identical bytes in every variant, including the cross-family oak/birch maps and print atlas.
    textures: [await woodTexture('oak', { size: 128, seed: 46 }),
      await woodTexture('birch', { size: 128, seed: 46 }),
      await paintTexture(P.white, { size: 96, seed: 46, chips: .997, under: P.cream }),
      await metalTexture(P.steel, { size: 64, seed: 46 }), await drawing(atlas(), 512, 512),
      await fabricTexture(P.sand, { size: 64, seed: 46 })],
    bake: { strength: .43, far: .21 },
  };
}
