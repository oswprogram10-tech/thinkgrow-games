import { drawing, paintTexture, metalTexture, PALETTE } from '../../style.mjs';

const ink = `rgb(${PALETTE.charcoal.join(',')})`;
const text = (s, y, size = 23) => `<text x="64" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" fill="${ink}">${s}</text>`;
const pair = (a, b) => text(a, 29, 21) + text(b, 49, 10);
const art = [
  pair('이진수 전시', 'BINARY · 8 BIT'), pair('논리 회로', '입력에서 출력까지'),
  pair('이진 드럼', '돌려서 0 과 1'), pair('교구 관리', 'EDU · BINARY LOGIC'),
  ...['128', '64', '32', '16', '8', '4', '2', '1'].map((s) => text(s, 43, 34)),
  text('입력 A', 40, 24), text('입력 B', 40, 24), text('출력', 40, 25), text('AND', 40, 26),
  text('0', 44, 38), text('1', 44, 38), text('눌러 보세요', 39, 19), text('돌려 보세요', 39, 19),
  pair('안전하게 탐구해요', '교육용 교구'), pair('전원을 끄고 점검', '담당 선생님'),
  pair('전시 교구', 'BINARY LOGIC'), pair('교구 관리', '정기 점검'),
  ...['8', '4', '2', '1'].map((s) => text(s, 43, 34)),
  '<ellipse cx="64" cy="32" rx="46" ry="23" fill="#ddd" stroke="#777" stroke-width="2"/><path d="M39 32h50M64 20v24" stroke="#777" stroke-width="3"/>',
  '<rect x="4" y="4" width="120" height="56" rx="8" fill="none" stroke="#999" stroke-width="1.5"/>' + Array.from({ length: 8 }, (_, i) => `<rect x="${17 + i * 13}" y="20" width="5" height="24" rx="2.5" fill="#888"/>`).join(''),
  '<ellipse cx="64" cy="32" rx="54" ry="27" fill="none" stroke="#999" stroke-width="1"/>' + Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6;
    return `<path d="M${64 + Math.cos(a) * 41} ${32 + Math.sin(a) * 20.5}L${64 + Math.cos(a) * 49} ${32 + Math.sin(a) * 24.5}" stroke="#888" stroke-width="2"/>`;
  }).join(''),
  '<rect x="5" y="5" width="118" height="54" rx="5" fill="none" stroke="#aaa" stroke-width="1"/>' + text('점검 완료', 38, 20),
];

let cached;
export function sharedTextures() {
  // Neutral surface maps multiply the colour read from EACH original rather than
  // replacing its teal, green, blue, warm ivory or individual drum colours.
  return cached ??= Promise.all([
    paintTexture([255, 255, 255], { size: 128, seed: 314, chips: 1 }),
    metalTexture([255, 255, 255], { size: 128, seed: 314 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="white"/>${art.map((s, i) => `<g transform="translate(${(i % 4) * 128},${Math.floor(i / 4) * 64})">${s}</g>`).join('')}</svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="white"/>${[
      ['이진수 전시판', 'BINARY · 8 BIT'], ['논리 회로 탐구', 'BINARY LOGIC'],
      ['이진수 드럼', 'BINARY DRUM'], ['돌려 보세요', '0 과 1 을 찾아요'],
    ].map(([a, b], i) => `<g transform="translate(0,${i * 64})"><text x="184" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="35" fill="${ink}">${a}</text><path d="M359 17v31" stroke="#aaa"/><text x="432" y="38" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="14" fill="${ink}">${b}</text></g>`).join('')}</svg>`, 512, 256),
  ]);
}

export function titleUV(part, row) {
  for (let i = 1; i < part.uvs.length; i += 2) part.uvs[i] = (row + 0.02 + part.uvs[i] * 0.96) / 4;
  return part;
}

export function atlasUV(part, cell) {
  const x = cell % 4, y = Math.floor(cell / 4);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (x + 0.015 + part.uvs[i] * 0.97) / 4;
    part.uvs[i + 1] = (y + 0.025 + part.uvs[i + 1] * 0.95) / 8;
  }
  return part;
}
