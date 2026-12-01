import { PALETTE, paintTexture, metalTexture, concreteTexture, woodTexture, drawing } from '../../style.mjs';

export const M = {
  teal: 0, mint: 1, cream: 2, butter: 3, navy: 4, rubber: 5, peach: 6,
  steel: 7, ground: 8, wood: 9, print: 10, sky: 11, clay: 12, white: 13, brass: 14,
};
const hex = (name) => '#' + PALETTE[name].map((c) => c.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.keys(PALETTE).map((name) => [name, hex(name)]));
const text = (s, x, y, size = 16, color = 'navy', weight = 'normal') =>
  `<text x="${x}" y="${y}" fill="${C[color]}" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="middle">${s}</text>`;
const line = (x1, y1, x2, y2, color = 'navy', width = 2) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${C[color]}" stroke-width="${width}" stroke-linecap="round"/>`;
const rect = (x, y, w, h, color, radius = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${C[color]}"/>`;
const circle = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C[color]}"/>`;

async function printAtlas() {
  const tiles = [];
  const label = (title, small, color = 'teal') =>
    rect(0, 0, 128, 64, 'ivory') + rect(4, 4, 120, 56, color, 6) + rect(7, 7, 114, 50, 'ivory', 4) +
    text(title, 64, 30, 20, 'navy', 'bold') + text(small, 64, 49, 11, color);
  tiles[0] = label('삭도 지주', '점검 · 01');
  tiles[1] = label('수소 충전', 'H₂ · 준비 완료');
  for (let i = 0; i < 3; i++) tiles[2 + i] = rect(0, 0, 128, 64, 'ivory') +
    rect(0, 0, 128, 7, 'teal') + text(`H₂ 0${i + 1}`, 64, 36, 29, 'teal', 'bold') + text('수소 · 밸브 확인', 64, 55, 11);
  tiles[5] = label('액체 하역', '밸브 확인 · 02');
  tiles[6] = label('항공 통신', '연결 양호 · 03');
  tiles[7] = label('차량 적재', '천천히 · 5 km/h');
  tiles[8] = label('레일 용접', '작업 준비 · 04');
  tiles[9] = rect(0, 0, 128, 64, 'butter') + `<path d="M21 8L40 43H2Z" fill="${C.navy}"/>` +
    text('!', 21, 38, 24, 'butter', 'bold') + text('안전 점검', 82, 29, 16, 'navy', 'bold') + text('발밑 조심', 82, 48, 12);
  tiles[10] = rect(0, 0, 128, 64, 'ivory') + circle(34, 32, 27, 'steel') + circle(34, 32, 23, 'ivory') +
    Array.from({ length: 9 }, (_, i) => {
      const a = (i * 27 - 198) * Math.PI / 180;
      return line(34 + Math.cos(a) * 17, 32 + Math.sin(a) * 17, 34 + Math.cos(a) * 21, 32 + Math.sin(a) * 21, 'navy', 1.5);
    }).join('') + line(34, 32, 46, 17, 'clay', 3) + circle(34, 32, 3, 'navy') + text('압력', 94, 26, 14) + text('정상', 94, 46, 15, 'teal');
  tiles[11] = rect(0, 0, 128, 64, 'navy') + rect(7, 7, 114, 36, 'charcoal', 4) +
    text('024.8', 61, 34, 27, 'mint') + text('kg', 110, 33, 9, 'mint') + text('공급 준비', 45, 56, 11, 'ivory') + circle(108, 53, 4, 'mint');
  tiles[12] = rect(0, 0, 128, 64, 'navy') + Array.from({ length: 5 }, (_, i) => rect(11 + i * 12, 42 - i * 6, 8, 10 + i * 6, 'mint', 1)).join('') +
    text('VHF', 98, 24, 17, 'ivory', 'bold') + text('연결', 97, 46, 13, 'mint') + line(8, 56, 119, 56, 'steel', 1);
  tiles[13] = rect(0, 0, 128, 64, 'cream') + rect(8, 7, 112, 22, 'navy', 3) + text('운전 준비', 64, 23, 13, 'mint') +
    [24, 64, 104].map((x, i) => circle(x, 43, 8, ['teal', 'butter', 'clay'][i]) + text(['시작', '확인', '정지'][i], x, 59, 8)).join('');
  tiles[14] = rect(0, 0, 128, 64, 'cream') + Array.from({ length: 6 }, (_, i) => rect(11, 6 + i * 9, 106, 4, 'navy', 2)).join('');
  tiles[15] = rect(0, 0, 128, 64, 'teal') +
    Array.from({ length: 12 }, (_, i) => line(5 + i * 11, 0, 5 + i * 11, 64, 'steel', 2)).join('') +
    Array.from({ length: 6 }, (_, i) => line(0, 5 + i * 11, 128, 5 + i * 11, 'steel', 2)).join('');
  tiles[16] = rect(0, 0, 128, 64, 'butter') + Array.from({ length: 7 }, (_, i) =>
    `<path d="M${i * 32 - 64} 64L${i * 32} 0H${i * 32 + 14}L${i * 32 - 50} 64Z" fill="${C.charcoal}"/>`).join('');
  tiles[17] = rect(0, 0, 128, 64, 'steel') + Array.from({ length: 5 }, (_, y) => Array.from({ length: 7 }, (_, x) => {
    const xx = x * 21 + (y % 2) * 10;
    return `<path d="M${xx} ${y * 14 + 1}l${y % 2 ? -8 : 8} 5" stroke="${C.warmGrey}" stroke-width="2" stroke-linecap="round"/>`;
  }).join('')).join('');
  tiles[18] = label('용접봉', 'ROD · 01', 'brass');
  tiles[19] = label('공구', 'TOOL · 02', 'brass');
  tiles[20] = label('보호구', 'CARE · 03', 'brass');
  tiles[21] = rect(0, 0, 128, 64, 'clay') + text('정지', 64, 29, 23, 'ivory', 'bold') + text('STOP', 64, 51, 17, 'ivory');
  tiles[22] = label('점검', '정상 · 2026', 'navy');
  tiles[23] = rect(0, 0, 128, 64, 'sand') + text('↑ ↑', 34, 35, 27, 'navy', 'bold') +
    text('보관함', 91, 28, 15) + text('01 · 재사용', 91, 49, 11);
  tiles[24] = label('밸브 잠금', '사용 후 확인', 'teal');
  tiles[25] = rect(0, 0, 128, 64, 'ivory') + text('통신 장치', 64, 19, 14) +
    line(12, 28, 116, 28, 'teal', 2) + text('VHF 118.0', 64, 43, 15) + text('전원 · 접지 확인', 64, 57, 10);
  tiles[26] = rect(0, 0, 128, 64, 'cream') + [4, 44, 84, 124].map((x) => line(x, 0, x, 64, 'sand', 2) + line(x + 2, 0, x + 2, 64, 'ivory', 1)).join('');
  tiles[27] = rect(0, 0, 128, 64, 'teal') + `<path d="M8 26H52V9L78 32L52 55V38H8Z" fill="${C.ivory}"/>` + text('진입', 103, 38, 18, 'ivory', 'bold');
  tiles[28] = label('용접 위치', '맞춤 · 고정', 'clay');
  tiles[29] = rect(0, 0, 128, 64, 'navy') + Array.from({ length: 5 }, (_, y) => Array.from({ length: 12 }, (_, x) => circle(6 + x * 11, 7 + y * 12, 2, 'steel')).join('')).join('');
  tiles[30] = rect(0, 0, 128, 64, 'butter') + text('H₂', 29, 43, 33, 'teal', 'bold') + text('화기 주의', 88, 28, 15) + text('환기 확인', 88, 49, 12);
  tiles[31] = rect(0, 0, 128, 64, 'ivory') + Array.from({ length: 28 }, (_, i) => rect(7 + i * 4, 7, i % 3 ? 2 : 3, 27, 'navy')).join('') +
    text('TG · 021 · 점검 완료', 64, 53, 11);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">` + tiles.map((tile, i) =>
    `<svg x="${i % 4 * 128}" y="${Math.floor(i / 4) * 64}" width="128" height="64" viewBox="0 0 128 64">${tile}</svg>`).join('') + '</svg>';
  return drawing(svg, 512, 512);
}

let shared;
export async function surfaces() {
  shared ??= (async () => {
    // One powder-coat texture is tinted with the shared palette for all painted parts.
    const textures = [
      await paintTexture(PALETTE.white, { size: 128, seed: 211, chips: 0.992, under: PALETTE.steel }),
      await metalTexture(PALETTE.steel, { size: 128, seed: 212 }),
      await concreteTexture(PALETTE.sand, { size: 128, seed: 213 }),
      await woodTexture('oak', { size: 128, seed: 214, marks: false }),
      await printAtlas(),
    ];
    // glTF factors are linear; converting the palette avoids washing teal into pale green.
    const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    const mix = (a, b, k) => PALETTE[a].map((v, i) => v * (1 - k) + PALETTE[b][i] * k);
    const paint = (name, color) => ({ name, texture: 0, color: [...(Array.isArray(color) ? color : PALETTE[color]).map((v) => linear(v / 255)), 1] });
    const materials = [
      paint('Teal powder coat', mix('teal', 'navy', 0.5)), paint('Mint vessel enamel', mix('teal', 'mint', 0.2)), paint('Cream enamel', 'cream'),
      paint('Butter safety paint', 'butter'), paint('Navy fittings', 'navy'), paint('Rubber seals and hose', 'charcoal'),
      paint('Peach valve handles', 'peach'), { name: 'Brushed steel', texture: 1 }, { name: 'Warm concrete', texture: 2 },
      { name: 'Oak sleepers and storage crates', texture: 3 }, { name: 'Korean labels and equipment markings', texture: 4 },
      paint('Sky instruments', 'sky'), paint('Clay warning controls', 'clay'), paint('Ivory trim', 'ivory'), paint('Brass hardware', 'brass'),
    ];
    return { materials, textures };
  })();
  return shared;
}
