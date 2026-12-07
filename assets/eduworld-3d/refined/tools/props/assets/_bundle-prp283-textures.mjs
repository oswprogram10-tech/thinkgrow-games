import { PALETTE, drawing, paintTexture, metalTexture } from '../../style.mjs';

// The same three small images are embedded in every mailbox. White atlas
// backgrounds take the exact original paint colour from their material factor.
export async function mailboxTextures() {
  const ink = '#30435a', faint = '#b9bfc5';
  const text = (s, x, y, size, fill = ink, extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${s}</text>`;
  const cells = [
    text('가람 01', 64, 78, 27),
    text('우 편', 64, 55, 30) + text('POST', 64, 88, 19, ink, 'letter-spacing="4"'),
    text('택배 보관함', 64, 52, 21) + text('소중한 물건을 안전하게', 64, 81, 10),
    text('수거 16:00', 64, 51, 22) + text('편지를 기다려요', 64, 80, 15),
    ...Array.from({ length: 6 }, (_, i) => text(String(i + 1).padStart(2, '0'), 64, 65, 42) + text('보관함', 64, 93, 13)),
    '<circle cx="64" cy="64" r="44" fill="#b9bdc0"/><path d="M43 64H85 M64 43V85" stroke="#3b4750" stroke-width="10"/>',
    text('우리 동네 우편', 64, 53, 18) + text('POST SERVICE', 64, 81, 12),
    text('우편물 투입구', 64, 52, 19) + '<path d="M50 75H78L64 90Z" fill="#30435a"/>',
    text('나래 02', 64, 78, 27),
    '<circle cx="64" cy="64" r="41" fill="#f0f1f2" stroke="#8c959a" stroke-width="5"/><path d="M60 41H68V88H60Z" fill="#30435a"/>',
    `<rect x="6" y="20" width="116" height="88" rx="7" fill="none" stroke="${faint}" stroke-width="3"/>` + text('점검 완료', 64, 58, 20) + text('2026 · 우편', 64, 86, 14),
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="white"/>` +
    cells.map((s, i) => `<g transform="translate(${(i % 4) * 128} ${Math.floor(i / 4) * 128})">${s}</g>`).join('') + '</svg>';
  return [
    await paintTexture([255, 255, 255], { seed: 283, size: 128, chips: 1 }),
    await metalTexture(PALETTE.white, { seed: 283, size: 128 }),
    await drawing(svg, 512, 512),
  ];
}
