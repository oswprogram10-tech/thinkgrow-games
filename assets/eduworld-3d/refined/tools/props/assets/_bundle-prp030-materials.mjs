// One set of six small, deterministic textures is reused by the whole marine bundle.
import { PALETTE as P, concreteTexture, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

export const M = { deck: 0, cream: 1, teal: 2, steel: 3, wood: 4, print: 5, navy: 6, rubber: 7, butter: 8, peach: 9, mint: 10, seam: 11, rope: 12 };
export const ATLAS = {
  lock: [0, 0, 256, 64], dolphin: [256, 0, 256, 64], depot: [0, 64, 256, 64],
  bin: [256, 64, 256, 64], tide: [0, 128, 256, 64], tower: [256, 128, 256, 64],
  control: [0, 192, 128, 64], dial: [128, 192, 64, 64], crate: [192, 192, 128, 64],
  rescue: [320, 192, 64, 64], bolt: [448, 192, 64, 64],
  grate: [0, 256, 128, 128], grip: [128, 256, 128, 128], solar: [256, 256, 128, 128],
  water: [384, 256, 128, 128], hazard: [0, 384, 256, 32], arrow: [0, 416, 128, 96],
  check: [128, 416, 128, 96], window: [256, 384, 128, 128], rope: [384, 384, 128, 128],
  n0: [384, 192, 64, 13], n1: [384, 205, 64, 13], n2: [384, 218, 64, 13],
  n3: [384, 231, 64, 13], n4: [384, 244, 64, 12],
};
const hex = a => '#' + a.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, a]) => [k, hex(a)]));
const linear = a => [...a.map(v => (v / 255) ** 2.2), 1];
const rect = (x, y, w, h, fill, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const text = (x, y, s, value, fill = C.navy) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${fill}">${value}</text>`;

function atlasSvg() {
  let s = rect(0, 0, 512, 512, C.ivory);
  const signs = [
    ['lock', '갑문 · 01', '작동 전 수위 확인'], ['dolphin', '계류 돌핀', '밧줄을 단단히'],
    ['depot', '부표 정비', '도구는 제자리에'], ['bin', '바다를 깨끗이', '수면 쓰레기 수거'],
    ['tide', '조위 관측', '바닷물 높이 기록'], ['tower', '생존 수영', '선생님과 함께'],
  ];
  for (const [key, title, sub] of signs) {
    const [x, y, w, h] = ATLAS[key];
    s += rect(x, y, w, h, C.ivory) + rect(x + 3, y + 3, w - 6, h - 6, C.teal, 5)
      + rect(x + 7, y + 7, w - 14, h - 14, C.ivory, 3)
      + text(x + w / 2, y + 29, 23, title) + text(x + w / 2, y + 50, 14, sub, C.teal);
  }
  s += rect(0, 192, 128, 64, C.navy, 3) + rect(6, 198, 70, 33, C.mint, 3)
    + text(41, 221, 21, '0.85', C.navy) + text(42, 248, 10, '수위 m', C.ivory);
  for (let i = 0; i < 3; i++) s += `<circle cx="${90 + i * 13}" cy="210" r="4" fill="${[C.mint, C.butter, C.peach][i]}"/>`;
  s += rect(85, 231, 33, 16, C.ivory, 2) + text(102, 243, 9, '정지');
  s += rect(128, 192, 64, 64, C.ivory) + `<circle cx="160" cy="224" r="26" fill="${C.cream}" stroke="${C.navy}" stroke-width="3"/>`;
  for (let i = 0; i < 9; i++) {
    const a = (i * 30 + 150) * Math.PI / 180;
    s += `<path d="M ${160 + Math.cos(a) * 20} ${224 + Math.sin(a) * 20} l ${Math.cos(a) * 4} ${Math.sin(a) * 4}" stroke="${C.navy}" stroke-width="2"/>`;
  }
  s += `<path d="M160 224l13 -15" stroke="${C.clay}" stroke-width="3"/><circle cx="160" cy="224" r="3" fill="${C.navy}"/>`;
  s += rect(192, 192, 128, 64, C.butter) + rect(197, 197, 118, 54, C.cream, 3)
    + text(256, 220, 16, '부표 부품') + text(256, 242, 12, '점검 완료  ✓');
  s += rect(320, 192, 64, 64, C.teal) + `<circle cx="352" cy="224" r="22" fill="${C.ivory}"/><circle cx="352" cy="224" r="12" fill="${C.teal}"/>`;
  for (const [i, v] of ['0.0', '0.5', '1.0', '1.5', '2.0'].entries()) s += rect(384, 192 + i * 13, 64, 13, C.ivory) + text(416, 203 + i * 13, 12, v);
  s += rect(448, 192, 64, 64, C.teal) + `<circle cx="480" cy="224" r="18" fill="${C.steel}" stroke="${C.navy}" stroke-width="3"/><path d="M469 224h22M480 213v22" stroke="${C.navy}" stroke-width="3"/>`;
  s += rect(0, 256, 128, 128, C.navy);
  for (let i = 0; i < 9; i++) s += rect(i * 16 + 2, 258, 3, 124, C.steel) + rect(2, 258 + i * 16, 124, 3, C.teal);
  s += rect(128, 256, 128, 128, C.teal);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 7; x++) s += `<path d="M${136 + x * 17} ${265 + y * 16}l5 4 -5 4 -5 -4z" fill="${C.navy}"/>`;
  s += rect(256, 256, 128, 128, C.navy, 4);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) s += rect(261 + x * 30, 261 + y * 24, 27, 21, C.teal, 2) + rect(264 + x * 30, 264 + y * 24, 21, 1, C.sky);
  s += rect(384, 256, 128, 128, C.mint);
  for (let y = 0; y < 5; y++) s += `<path d="M388 ${270 + y * 23}q15 -5 30 0t30 0t30 0t30 0" fill="none" stroke="${C.teal}" stroke-width="2"/>`;
  s += rect(0, 384, 256, 32, C.butter);
  for (let x = 0; x < 256; x += 32) s += `<path d="M${x} 384h14l-18 32h-14z" fill="${C.navy}"/>`;
  s += rect(0, 416, 128, 96, C.teal) + `<path d="M50 493v-37H29l35 -28 35 28H78v37z" fill="${C.ivory}"/>`;
  s += rect(128, 416, 128, 96, C.ivory) + text(192, 436, 15, '안전 점검');
  for (const [i, t] of ['손잡이', '발판', '구명환'].entries()) s += text(192, 458 + i * 19, 13, '✓ ' + t, C.teal);
  s += rect(256, 384, 128, 128, C.sky) + rect(260, 443, 120, 65, C.teal);
  for (let y = 0; y < 10; y++) s += rect(264, 390 + y * 12, y % 2 ? 14 : 24, 2, C.ivory);
  s += `<path d="M294 390l28 0 -29 116h-14z" fill="${C.mint}"/><circle cx="338" cy="441" r="13" fill="${C.butter}"/>`;
  s += rect(384, 384, 128, 128, C.teal);
  for (let r = 43; r > 10; r -= 7) s += `<circle cx="448" cy="448" r="${r}" fill="none" stroke="${C.sand}" stroke-width="4"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${s}</svg>`;
}

export async function marineMaterials() {
  const textures = [
    await concreteTexture(P.sand, { size: 128, seed: 301 }),
    await paintTexture(P.cream, { size: 128, seed: 302, chips: 0.997, under: P.sand }),
    await paintTexture(P.teal, { size: 128, seed: 303, chips: 0.997, under: P.steel }),
    await metalTexture(P.steel, { size: 128, seed: 304 }),
    await woodTexture('oak', { size: 128, seed: 305, marks: false }),
    await drawing(atlasSvg(), 512, 512),
  ];
  return {
    textures,
    materials: [
      { name: 'Warm dock concrete', texture: 0 }, { name: 'Cream marine enamel', texture: 1 },
      { name: 'Deep teal enamel', texture: 2, color: [...P.sky.map(v => v / 255), 1] },
      { name: 'Brushed fasteners', texture: 3 }, { name: 'Golden oak supply crates', texture: 4, color: [...P.butter.map(v => v / 255), 1] },
      { name: 'Shared marine signs and surfaces', texture: 5 },
      { name: 'Dark teal fittings', texture: 2, color: [...P.navy.map(v => v / 255), 1] },
      { name: 'Rubber bumpers', color: linear(P.charcoal) },
      { name: 'Safety butter enamel', color: linear(P.butter) },
      { name: 'Peach rescue markings', color: linear(P.peach) },
      { name: 'Mint small parts', color: linear(P.mint) },
      { name: 'Concrete joint', color: linear(P.sand.map((v, i) => (v + P.clay[i]) / 2)) },
      { name: 'Natural mooring rope', color: linear(P.sand) },
    ],
  };
}
