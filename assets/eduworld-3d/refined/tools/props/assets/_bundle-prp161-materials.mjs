import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { M } from './_bundle-prp161-geometry.mjs';

const srgb = c => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const linearHex = c => hex(c.map(v => srgb(v) * 255));
const whiteLinear = Math.pow((246 / 255 + 0.055) / 1.055, 2.4);
let shared;

async function textures(palette) {
  if (shared) return shared;
  const ivory = linearHex(palette.ivory), metal = linearHex(palette.metal), tyre = linearHex(palette.tyre), dark = linearHex(palette.dark);
  const butter = hex(PALETTE.butter), charcoal = hex(PALETTE.charcoal), paper = hex(PALETTE.ivory), blush = hex(PALETTE.blush);
  const text = (x, y, t, size = 17, fill = charcoal) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${fill}">${t}</text>`;
  const cells = [];
  const cell = (i, bg, content) => cells.push(`<g transform="translate(${i % 4 * 128} ${Math.floor(i / 4) * 128})"><rect width="128" height="128" fill="${bg}"/>${content}</g>`);
  cell(0, paper, `<rect x="3" y="41" width="122" height="46" rx="4" fill="none" stroke="${metal}" stroke-width="2"/>${text(64, 62, '안전 운반', 20)}${text(64, 80, '작업 중 · 접근 주의', 11)}`);
  cell(1, paper, `<rect x="3" y="41" width="122" height="46" rx="4" fill="none" stroke="${metal}" stroke-width="2"/>${text(64, 62, '천천히 이동', 18)}${text(64, 80, '손 끼임 주의', 12)}`);
  cell(2, butter, Array.from({ length: 8 }, (_, i) => `<path d="M${i * 32 - 128} 128l128 -128h14l-128 128z" fill="${charcoal}"/>`).join(''));
  cell(3, tyre, Array.from({ length: 8 }, (_, i) => `<path d="M0 ${i * 18}l45 13m83 -13l-45 13" fill="none" stroke="${dark}" stroke-width="5"/>`).join(''));
  cell(4, metal, Array.from({ length: 7 }, (_, i) => `<rect x="15" y="${12 + i * 16}" width="98" height="5" rx="2" fill="${dark}"/><path d="M17 ${18 + i * 16}h94" stroke="${ivory}" opacity=".28"/>`).join(''));
  cell(5, paper, `${text(64, 25, '장비 관리', 17)}${text(64, 65, 'C · 01', 31)}<path d="M16 80h96" stroke="${metal}"/>${text(64, 109, '점검 완료 ✓', 17)}`);
  cell(6, ivory, `<circle cx="64" cy="64" r="60" fill="none" stroke="${metal}" stroke-width="2"/><circle cx="64" cy="64" r="17" fill="${metal}"/>${Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3, x = 64 + Math.cos(a) * 37, y = 64 + Math.sin(a) * 37; return `<circle cx="${x}" cy="${y}" r="5.5" fill="${dark}"/><path d="M${x - 2} ${y - 1}h4" stroke="${ivory}"/>`; }).join('')}`);
  // Original window colour is identical in the three independently read files.
  const glass = linearHex(palette.glass || [0.5583403707, 0.7758222222, 0.8227857351]);
  cell(7, glass, `<path d="M-18 128L86 -8M26 138L132 -8" stroke="${paper}" stroke-width="10" opacity=".19"/><path d="M5 5v116h117" stroke="${metal}" stroke-width="2" opacity=".3"/>`);
  cell(8, paper, `<path d="M56 108V38H35L64 9l29 29H72v70z" fill="${metal}"/>${text(64, 125, '이동 방향', 12)}`);
  cell(9, metal, Array.from({ length: 6 }, (_, y) => Array.from({ length: 6 }, (_, x) => `<path d="M${x * 24 - 10} ${y * 24 + 8}l9 -7m3 13l9 -7" stroke="${ivory}" opacity=".36" stroke-width="2.5"/>`).join('')).join(''));
  cell(10, butter, `<path d="M64 10L120 108H8z" fill="none" stroke="${charcoal}" stroke-width="7"/>${text(64, 86, '!', 68)}${text(64, 126, '발 끼임 주의', 13)}`);
  cell(11, ivory, `${text(64, 25, '작동 레버', 18)}${text(64, 57, '↑ 올림', 19)}${text(64, 87, '━ 중립', 19)}${text(64, 118, '↓ 내림', 19)}`);
  cell(12, paper, `${text(64, 29, '사용 전 점검', 19)}${text(64, 61, '✓ 바퀴', 20)}${text(64, 91, '✓ 유압', 20)}${text(64, 120, '✓ 손잡이', 19)}`);
  cell(13, paper, `<rect x="4" y="4" width="120" height="120" rx="5" fill="none" stroke="${metal}" stroke-width="3"/>${text(64, 31, '안전 운반', 21)}${text(64, 68, '천천히', 25)}${text(64, 106, '함께 확인해요', 16)}`);
  cell(14, ivory, `<path d="M0 12h128M0 116h128" stroke="${metal}" stroke-width="4"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${i * 21 + 3} 20v88" stroke="${metal}" stroke-width="2" opacity=".48"/>`).join('')}`);
  cell(15, ivory, `<circle cx="64" cy="64" r="53" fill="${paper}" stroke="${metal}" stroke-width="7"/><path d="M28 80A40 40 0 0 1 101 45" fill="none" stroke="${metal}" stroke-width="6"/><path d="M64 67l24 -35" stroke="${blush}" stroke-width="5"/><circle cx="64" cy="67" r="6" fill="${charcoal}"/>${text(64, 104, '유압', 15)}`);
  shared = [
    await paintTexture(PALETTE.white, { size: 128, seed: 161, chips: 1 }),
    await metalTexture(PALETTE.white, { size: 128, seed: 161 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells.join('')}</svg>`, 512, 512),
  ];
  return shared;
}

export async function materials(palette) {
  const result = [];
  for (const name of Object.keys(M).filter(n => n !== 'print')) {
    const color = palette[name] || palette.ivory;
    result[M[name]] = { name: `prp161-original-${name}`, color: [...color.map(v => v / whiteLinear), 1], texture: name === 'metal' ? 1 : 0 };
  }
  result[M.glass] = { name: 'prp161-original-glass-with-reflections', texture: 2 };
  result[M.print] = { name: 'prp161-shared-Korean-safety-and-detail-atlas', texture: 2 };
  return { materials: result, textures: await textures(palette) };
}
