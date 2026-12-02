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
  '<circle cx="64" cy="32" r="24" fill="#ddd" stroke="#777" stroke-width="3"/><path d="M51 32h26M64 19v26" stroke="#777" stroke-width="4"/>',
  '<rect x="4" y="4" width="120" height="56" rx="8" fill="none" stroke="#999" stroke-width="1.5"/>' + Array.from({ length: 8 }, (_, i) => `<rect x="${17 + i * 13}" y="20" width="5" height="24" rx="2.5" fill="#888"/>`).join(''),
  pair('손으로 만져 보세요', '0 · 1'),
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
  ]);
}

export function atlasUV(part, cell) {
  const x = cell % 4, y = Math.floor(cell / 4);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (x + 0.015 + part.uvs[i] * 0.97) / 4;
    part.uvs[i + 1] = (y + 0.025 + part.uvs[i + 1] * 0.95) / 8;
  }
  return part;
}
