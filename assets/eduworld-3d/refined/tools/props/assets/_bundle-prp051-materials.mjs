import { PALETTE as P, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { decal } from '../../kit.mjs';

export const M = { wood: 0, paint: 1, frame: 2, metal: 3, paper: 4, ink: 5, cream: 6, coral: 7, blue: 8, green: 9, rubber: 10, print: 11 };
export const ATLAS = {
  book: [0, 288, 256, 160], catalogue: [256, 288, 256, 48], quiet: [256, 336, 256, 48],
  seats: [[256, 384, 128, 32], [256, 416, 128, 32], [256, 448, 128, 32]],
  cover: [384, 384, 128, 128], plate: [0, 448, 32, 32], screw: [32, 448, 32, 32], lock: [0, 480, 32, 32],
  service: [64, 448, 128, 64], note: [192, 448, 64, 64],
};
export function print(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = rect, u0 = (sx + 0.65) / 512, v0 = (sy + 0.65) / 512;
  const u1 = (sx + sw - 0.65) / 512, v1 = (sy + sh - 0.65) / 512;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}
export const cardRect = (n) => [(n % 4) * 128, Math.floor(n / 4) * 48, 128, 48];
const rgb = (c) => `rgb(${c.join(',')})`;
const col = (name) => rgb(P[name]);
const factor = (name) => [...P[name].map((c) => c / 255), 1];
// GLTF factors are linear; convert the palette ratio so pale pink/sage stay colourful in the game renderer.
const tint = (name) => [...P[name].map((c, i) => Math.pow(c / P.white[i], name === 'sage' ? 2.7 : 2.2)), 1];

async function atlas() {
  const titles = ['그림책', '동화', '과학', '자연', '우리말', '이야기', '우주', '동물', '문학', '시', '식물', '지구', '역사', '인물', '예술', '음악', '문화', '여행', '만들기', '체육', '참고', '사전', '새 책', '추천 책'];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${col('ivory')}"/><g font-family="WenQuanYi Zen Hei" fill="${col('navy')}">`;
  for (let n = 0; n < 24; n++) {
    const x = (n % 4) * 128, y = Math.floor(n / 4) * 48;
    s += `<g transform="translate(${x},${y})"><rect x="1" y="1" width="126" height="46" rx="6" fill="${col('brass')}"/><rect x="5" y="5" width="118" height="38" rx="3" fill="${col('ivory')}"/><path d="M10 8H118" stroke="${col('sand')}" stroke-width="1"/><text x="64" y="23" text-anchor="middle" font-size="17">${titles[n]}</text><text x="64" y="37" text-anchor="middle" font-size="10">${String(n * 40).padStart(3, '0')} – ${String(n * 40 + 39).padStart(3, '0')}</text><circle cx="3" cy="24" r="1.3" fill="${col('navy')}"/><circle cx="125" cy="24" r="1.3" fill="${col('navy')}"/></g>`;
  }
  // Two illustrated pages; the same atlas is embedded unchanged in every prop.
  s += `<g transform="translate(0,288)"><rect width="256" height="160" fill="${col('ivory')}"/><path d="M4 5H121V155H4ZM135 5H252V155H135Z" fill="${col('cream')}"/><path d="M127 2V158M131 2V158" stroke="${col('sand')}" stroke-width="2"/><text x="62" y="24" text-anchor="middle" font-size="15">숲속의 하루</text><circle cx="89" cy="48" r="11" fill="${col('butter')}"/><path d="M14 105Q46 65 80 96T117 91V117H14Z" fill="${col('sage')}"/><path d="M49 109V58M86 112V76" stroke="${rgb(WOODS.oak.base)}" stroke-width="5"/><circle cx="49" cy="59" r="22" fill="${col('mint')}"/><circle cx="86" cy="75" r="15" fill="${col('teal')}"/><text x="17" y="138" font-size="10">나무와 함께 자라요.</text><text x="193" y="29" font-size="15" text-anchor="middle">함께 읽어요</text>`;
  for (let i = 0; i < 7; i++) s += `<path d="M147 ${48 + i * 12}H${i === 6 ? 215 : 240}" stroke="${col(i % 3 === 0 ? 'navy' : 'warmGrey')}" stroke-width="2"/>`;
  s += `<text x="193" y="148" font-size="9" text-anchor="middle">12</text></g>`;
  const sign = (x, y, w, h, text, sub, colour = 'teal') => `<g transform="translate(${x},${y})"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="5" fill="${col('ivory')}" stroke="${col(colour)}" stroke-width="2"/><text x="${w / 2}" y="${sub ? 24 : h / 2 + 7}" text-anchor="middle" font-size="${sub ? 20 : 21}" fill="${col(colour)}">${text}</text>${sub ? `<text x="${w / 2}" y="39" text-anchor="middle" font-size="10">${sub}</text>` : ''}</g>`;
  s += sign(256, 288, 256, 48, '도서 카드 목록', '분류 번호로 책을 찾아요');
  s += sign(256, 336, 256, 48, '조용히 읽어요', '책과 함께하는 시간');
  for (let i = 0; i < 3; i++) s += sign(256, 384 + i * 32, 128, 32, `독서석 0${i + 1}`, null, ['teal', 'clay', 'navy'][i]);
  s += `<g transform="translate(384,384)"><rect width="128" height="128" fill="${col('peach')}"/><rect x="8" y="8" width="112" height="112" rx="6" fill="none" stroke="${col('ivory')}" stroke-width="3"/><text x="64" y="31" text-anchor="middle" font-size="16">작은 숲</text><path d="M64 104V64" stroke="${rgb(WOODS.oak.base)}" stroke-width="5"/><circle cx="64" cy="66" r="27" fill="${col('sage')}"/><circle cx="80" cy="57" r="17" fill="${col('mint')}"/><text x="64" y="116" text-anchor="middle" font-size="8">우리 도서관</text></g>`;
  for (let i = 0; i < 2; i++) s += `<g transform="translate(${i * 32},448)"><rect width="32" height="32" fill="${col('brass')}"/><circle cx="16" cy="16" r="11" fill="${col('steel')}" stroke="${col('sand')}" stroke-width="2"/><path d="M10 16H22${i ? 'M16 10V22' : ''}" stroke="${col('navy')}" stroke-width="2"/></g>`;
  s += `<g transform="translate(0,480)"><rect width="32" height="32" fill="${col('brass')}"/><circle cx="16" cy="13" r="4" fill="${col('navy')}"/><path d="M14 14H18L19 25H13Z" fill="${col('navy')}"/></g>`;
  s += sign(64, 448, 128, 64, '도서관 비품', '관리 번호 051');
  s += `<g transform="translate(192,448)"><rect width="64" height="64" fill="${col('butter')}"/><path d="M8 12H56M8 19H47M8 26H54" stroke="${col('clay')}" stroke-width="2"/><text x="32" y="49" text-anchor="middle" font-size="12">책갈피</text></g></g></svg>`;
  return drawing(s, 512, 512);
}

export async function materialsFor(variant) {
  const paint = ['teal', 'sage', 'blush'][variant - 1];
  return {
    materials: [
      { name: 'Warm oak grain and edge banding', texture: 0 },
      { name: `${paint} matte laminate`, texture: 1, color: tint(paint) },
      { name: 'Teal powder coated frame', texture: 1, color: tint('teal') },
      { name: 'Satin brass fittings', texture: 2 },
      { name: 'Warm paper', color: factor('ivory') },
      { name: 'Ink and recesses', color: factor('navy') },
      { name: 'Ivory edging', color: factor('cream') },
      { name: 'Peach book binding', texture: 1, color: tint('peach') },
      { name: 'Sky book binding', texture: 1, color: tint('sky') },
      { name: 'Sage book binding', texture: 1, color: tint('sage') },
      { name: 'Rubber glides', color: factor('charcoal') },
      { name: 'Shared library print atlas', texture: 3 },
    ],
    textures: [
      await woodTexture('oak', { size: 256, seed: 51 }),
      await paintTexture(P.white, { size: 128, seed: 51, chips: 0.997, under: P.cream }),
      await metalTexture(P.brass, { size: 128, seed: 51 }),
      await atlas(),
    ],
    bake: { strength: 0.36, far: 0.23 },
  };
}
