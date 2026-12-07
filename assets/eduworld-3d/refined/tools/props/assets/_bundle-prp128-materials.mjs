import { PALETTE, paintTexture, woodTexture, drawing } from '../../style.mjs';
import { srgb } from './_bundle-prp128-source.mjs';

export const M = { top: 0, frame: 1, accent: 2, wood: 3, rubber: 4, metal: 5, ink: 6, print: 7, paper: 8, blush: 9, sky: 10, edge: 11 };
const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const rgb = c => `rgb(${c.join(',')})`;

export async function materialsFor(source) {
  const frame = rgb(srgb(source.colors.frame)), ivory = rgb(srgb(source.colors.top));
  const tiles = [];
  const text = (label, size = 18, y = 72, fill = '#56616b') => `<text x="64" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}">${label}</text>`;
  const tile = (i, background, body) => tiles.push(`<g transform="translate(${i % 4 * 128},${Math.floor(i / 4) * 128})"><rect width="128" height="128" fill="${background}"/>${body}</g>`);
  tile(0, ivory, '<rect x="8" y="32" width="112" height="64" rx="8" fill="#eee7d5" stroke="#a7a79a"/>' + text('도서관 비품', 18, 60) + text('함께 써요', 15, 82));
  tile(1, frame, '<rect x="10" y="9" width="108" height="110" rx="9" fill="#eee7d5"/>' + text('상판 잠금', 18, 42) + '<path d="M30 73H98M30 73L44 59M30 73L44 87M98 73L84 59M98 73L84 87" fill="none" stroke="#687a7d" stroke-width="5"/>' + text('LOCK', 14, 108));
  tile(2, ivory, '<rect x="7" y="34" width="114" height="60" rx="9" fill="#e4eddf"/>' + text('읽고 제자리에', 15, 70));
  tile(3, frame, '<rect x="5" y="26" width="118" height="76" rx="8" fill="#f0dfb5"/>' + text('천천히 접어요', 16, 60) + text('손 조심', 18, 85));
  tile(4, frame, '<circle cx="64" cy="64" r="45" fill="#a5afb0"/><circle cx="62" cy="61" r="34" fill="#d7ddda"/><path d="M46 64H80M63 47V81" stroke="#7d898b" stroke-width="7" stroke-linecap="round"/>');
  tile(5, frame, '<rect x="8" y="8" width="112" height="112" rx="16" fill="#aebdbd"/><circle cx="64" cy="64" r="29" fill="#d2d9d7"/><path d="M46 64H82" stroke="#6f7d80" stroke-width="6"/>');
  tile(6, frame, '<rect x="11" y="10" width="106" height="108" rx="8" fill="none" stroke="#82989b" stroke-width="2"/><path d="M24 91H104M24 99H104" stroke="#aebebc" stroke-width="2"/>');
  tile(7, ivory, '<rect x="10" y="40" width="108" height="48" rx="8" fill="#ebead9"/>' + text('01 · 함께 읽기', 13, 69));
  tile(8, rgb(PALETTE.blush), '<rect x="10" y="9" width="108" height="110" rx="4" fill="none" stroke="#f2dfd7" stroke-width="3"/>' + text('우리 동네', 20, 41) + text('도서관', 23, 68) + '<path d="M35 100V80H60V102H86V80" fill="none" stroke="#fff3db" stroke-width="4"/>');
  tile(9, rgb(PALETTE.ivory), Array.from({ length: 20 }, (_, i) => `<path d="M0 ${5 + i * 6}H128" stroke="#d1c9b6" stroke-width="1"/>`).join(''));
  tile(10, rgb(PALETTE.sky), '<path d="M12 15V112M20 15V112" stroke="#d9eaf0" stroke-width="2"/>' + text('그림책', 23, 55) + text('이야기', 18, 82));
  tile(11, ivory, '<path d="M18 79Q48 71 65 76M70 31L102 28M36 98L51 96" fill="none" stroke="#cdc6b4" stroke-width="1.5"/>');
  tile(12, frame, '<path d="M29 18V110M40 18V110M51 18V110M62 18V110M73 18V110M84 18V110M95 18V110" stroke="#60767b" stroke-width="3"/>');
  tile(13, ivory, '<rect x="12" y="13" width="104" height="102" rx="6" fill="none" stroke="#c5bca8" stroke-width="2"/>' + text('관리 034', 18, 58) + text('2026', 16, 82));
  tile(14, rgb(PALETTE.sage), text('함께 읽는 책', 16, 69));
  tile(15, ivory, '<path d="M35 92V39Q49 31 64 39Q79 31 93 39V92Q78 84 64 92Q50 84 35 92ZM64 40V92" fill="none" stroke="#839b97" stroke-width="4"/>');
  const textures = [
    await paintTexture([255, 255, 255], { seed: 128, size: 128, chips: 1 }),
    await paintTexture([255, 255, 255], { seed: 129, size: 128, chips: 1 }),
    await woodTexture({ base: srgb(source.colors.wood || [0.63076, 0.45641, 0.27468, 1]), grain: 0.035 }, { seed: 128, size: 128, marks: true }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${tiles.join('')}</svg>`, 512, 512),
  ];
  const materials = [
    { name: 'Original ivory laminate', color: source.colors.top, texture: 0 },
    { name: 'Original blue grey frame', color: source.colors.frame, texture: 1 },
    { name: 'Original release tab colour', color: source.colors.accent || source.colors.frame, texture: 1 },
    { name: 'Original warm tan shelf wood', texture: 2 },
    { name: 'Graphite rubber glides', color: linear(PALETTE.charcoal) },
    { name: 'Brushed steel fixings', color: linear(PALETTE.steel) },
    { name: 'Small joint shadow', color: linear(PALETTE.navy) },
    { name: 'Shared Korean print and hardware atlas', texture: 3 },
    { name: 'Book paper', color: linear(PALETTE.ivory) },
    { name: 'Book blush cloth', color: linear(PALETTE.blush) },
    { name: 'Book sky cloth', color: linear(PALETTE.sky) },
    { name: 'Ivory laminate edge band', color: source.colors.top.map((v, i) => i === 3 ? v : v * 0.97), texture: 0 },
  ];
  return { materials, textures };
}
