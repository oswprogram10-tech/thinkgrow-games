import { PALETTE, drawing, paintTexture } from '../../style.mjs';

// One identical service/hardware atlas, one neutral paint and one neutral glass texture
// are shared by all six vehicles. Every original main colour remains a material factor.
export async function bundleTextures() {
  const p = PALETTE;
  const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const ivory = '#eee8d8', ink = hex(p.navy), teal = hex(p.teal), steel = hex(p.steel);
  const text = (s, y, size = 25, color = ink) => `<text x="64" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${color}">${s}</text>`;
  const cells = [];
  function cell(i, content, bg = ivory) {
    cells.push(`<g transform="translate(${i % 4 * 128},${Math.floor(i / 4) * 128})"><rect width="128" height="128" fill="${bg}"/>${content}</g>`);
  }
  cell(0, text('119', 58, 52, teal) + text('구급 출동', 96, 23));
  cell(1, text('119', 58, 52, teal) + text('산악 구조', 96, 23));
  cell(2, text('응급 장비', 53, 25) + text('환자 이송', 91, 22, teal));
  cell(3, text('구조 장비', 53, 25) + text('안전 우선', 91, 22, teal));
  cell(4, '<rect x="9" y="36" width="110" height="56" rx="8" fill="none" stroke="' + ink + '" stroke-width="3"/>' + text('구조 119', 73, 20));
  cell(5, '<rect x="16" y="35" width="96" height="58" rx="5" fill="' + steel + '"/><rect x="24" y="45" width="80" height="37" rx="4" fill="' + ink + '"/><rect x="44" y="54" width="40" height="17" rx="5" fill="' + ivory + '"/><circle cx="102" cy="102" r="5" fill="' + ink + '"/>');
  cell(6, Array.from({ length: 6 }, (_, i) => `<path d="M15 ${22 + i * 17}H113" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`).join(''), steel);
  cell(7, '<rect x="12" y="12" width="104" height="104" rx="17" fill="none" stroke="' + steel + '" stroke-width="6"/><path d="M38 64H90M64 38V90" stroke="' + teal + '" stroke-width="14" stroke-linecap="round"/>');
  cell(8, '<path d="M0 96L96 0H124L0 124ZM36 128L128 36V57L57 128Z" fill="' + ivory + '"/>', '#c4d4d8');
  cell(9, '<path d="M14 100L54 27L75 65L91 45L116 100Z" fill="none" stroke="' + teal + '" stroke-width="6" stroke-linejoin="round"/>' + text('산악 구조', 120, 16));
  cell(10, text('구급함', 52, 29) + text('응급 처치', 91, 20, teal));
  cell(11, text('장비 01', 53, 26) + text('점검 완료', 91, 20, teal));
  cell(12, '<rect x="6" y="6" width="116" height="116" rx="8" fill="none" stroke="' + ink + '" stroke-width="3"/>' + Array.from({ length: 5 }, (_, i) => `<path d="M12 ${25 + i * 20}H116" stroke="${steel}" stroke-width="2"/>`).join('') + '<rect x="44" y="85" width="40" height="12" rx="4" fill="' + ink + '"/>');
  cell(13, Array.from({ length: 8 }, (_, i) => `<path d="M${9 + i * 15} 26L${3 + i * 15} 64L${9 + i * 15} 102" fill="none" stroke="#b7b7b7" stroke-width="4" stroke-linecap="round"/>`).join(''), '#ffffff');
  cell(14, Array.from({ length: 7 }, (_, i) => `<path d="M${17 + i * 15} 14V114" stroke="#e3e3e3" stroke-width="3"/>`).join('') + '<path d="M12 26H116" stroke="#f1f1f1" stroke-width="4"/>', '#ffffff');
  cell(15, text('산소', 57, 28, teal) + text('O₂', 99, 31));
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells.join('')}</svg>`, 512, 512);
  const surface = await paintTexture(p.white, { size: 128, seed: 177, chips: 1 });
  const glass = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fafafa"/><path d="M-25 128L68 0H94L1 128ZM45 128L138 0H151L58 128Z" fill="#ffffff"/></svg>', 128, 128);
  return [surface, atlas, glass];
}

export function atlasUV(part, tile, inset = 3) {
  const x = tile % 4 * 128 + inset, y = Math.floor(tile / 4) * 128 + inset;
  const width = 128 - 2 * inset;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (x + part.uvs[i] * width) / 512;
    part.uvs[i + 1] = (y + part.uvs[i + 1] * width) / 512;
  }
  return part;
}
