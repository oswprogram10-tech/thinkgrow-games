import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const text = (s, x, y, size = 15, fill = C.teal, weight = 600) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${s}</text>`;
const cross = (x, y, size, fill = C.teal) =>
  `<path d="M${x - size / 6} ${y - size / 2}h${size / 3}v${size / 3}h${size / 3}v${size / 3}h-${size / 3}v${size / 3}h-${size / 3}v-${size / 3}h-${size / 3}v-${size / 3}h${size / 3}Z" fill="${fill}"/>`;
const screws = (fill = C.steel) => [12, 116].flatMap(x => [12, 116].map(y => `<circle cx="${x}" cy="${y}" r="3" fill="${fill}"/><path d="M${x - 1.6} ${y}h3.2" stroke="${C.charcoal}" stroke-width=".8"/>`)).join('');
const label = (heading, sub, symbol = true) => `<rect width="128" height="128" rx="9" fill="${C.ivory}"/><rect x="4" y="4" width="120" height="120" rx="7" stroke="${C.teal}" stroke-width="2" fill="none"/>${symbol ? cross(64, 31, 29) : ''}${text(heading, 64, symbol ? 76 : 51, 21)}${text(sub, 64, symbol ? 105 : 85, 11, C.navy)}`;
// Precompensate for a wide physical badge: the four Korean glyphs remain upright after UV mapping.
const wideLabel = heading => `<rect width="128" height="128" rx="10" fill="${C.ivory}"/><rect x="3" y="5" width="122" height="118" rx="8" fill="none" stroke="${C.teal}" stroke-width="2"/><g transform="translate(64 0) scale(.285 1)"><text x="0" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="86" font-weight="600" fill="${C.teal}">${heading}</text></g>`;

let cached;
export async function sharedTextures() {
  if (cached) return cached;
  const tiles = [];
  // These two tiles are neutral. Each pane multiplies them by its own original GLB colour.
  tiles[0] = '<rect width="128" height="128" fill="#fcfcfc"/><path d="M4 7h120v32L4 81Z" fill="#ffffff"/><path d="M55 0h12L5 128H0Z" fill="#ffffff"/><path d="M0 122h128v6H0Z" fill="#e7e7e7"/><rect x="2" y="2" width="124" height="124" rx="5" fill="none" stroke="#e7e7e7" stroke-width="3"/>';
  tiles[1] = '<rect width="128" height="128" fill="#fdfdfd"/><path d="M83 0h16L14 128H0Z" fill="#ffffff"/><path d="M0 106h128v22H0Z" fill="#eeeeee"/><path d="M0 7h128v6H0Z" fill="#f2f2f2"/><rect x="2" y="2" width="124" height="124" rx="6" fill="none" stroke="#e3e3e3" stroke-width="3"/>';
  tiles[2] = wideLabel('이동 진료');
  tiles[3] = wideLabel('야전 진료');
  tiles[4] = `<rect width="128" height="128" rx="7" fill="${C.ivory}"/><path d="M20 18h88v38H20Z" fill="${C.butter}"/><path d="m42 42 13-15 13 15m-13-15v23" fill="none" stroke="${C.charcoal}" stroke-width="4"/>${text('발 조심', 64, 88, 22, C.charcoal)}${text('천천히 올라요', 64, 112, 11, C.navy)}`;
  tiles[5] = `<rect width="128" height="128" rx="8" fill="${C.ivory}"/>${screws()}<circle cx="43" cy="46" r="17" fill="${C.warmGrey}"/><circle cx="85" cy="46" r="17" fill="${C.warmGrey}"/><path d="M38 40v8m10-8v8m32-8v8m10-8v8" stroke="${C.charcoal}" stroke-width="4"/>${text('외부 전원', 64, 89, 18)}${text('220 V', 64, 112, 13, C.navy)}`;
  tiles[6] = label('구급 장비', '사용 후 제자리에');
  tiles[7] = `<rect width="128" height="128" rx="7" fill="${C.ivory}"/><rect x="5" y="5" width="118" height="118" rx="5" fill="none" stroke="${C.navy}" stroke-width="2"/>${text('의료 지원', 64, 45, 18, C.navy)}${text('1204', 64, 93, 38, C.charcoal)}`;
  tiles[8] = `<rect width="128" height="128" rx="6" fill="${C.steel}"/>${Array.from({ length: 7 }, (_, i) => `<rect x="14" y="${18 + i * 14}" width="100" height="6" rx="3" fill="${C.charcoal}"/><path d="M18 ${25 + i * 14}h92" stroke="${C.white}" stroke-width="1.4"/>`).join('')}${screws()}`;
  const hub = count => `<rect width="64" height="64" fill="${C.navy}"/><circle cx="32" cy="32" r="30" fill="${C.ivory}"/><circle cx="32" cy="32" r="24" fill="${C.navy}"/>${Array.from({ length: count }, (_, i) => { const a = i * Math.PI * 2 / count, x = 32 + Math.sin(a) * 18, y = 32 + Math.cos(a) * 18; return `<circle cx="${x}" cy="${y}" r="5" fill="${C.charcoal}"/><circle cx="${32 + Math.sin(a) * 12}" cy="${32 + Math.cos(a) * 12}" r="2" fill="${C.steel}"/>`; }).join('')}<circle cx="32" cy="32" r="7" fill="${C.steel}"/><circle cx="30.5" cy="30.5" r="3.5" fill="${C.white}"/>`;
  tiles[9] = [3, 4, 5, 6].map((n, i) => `<g transform="translate(${i % 2 * 64} ${Math.floor(i / 2) * 64})">${hub(n)}</g>`).join('');
  tiles[10] = wideLabel('안전 운행');
  tiles[11] = `<rect width="128" height="128" rx="6" fill="${C.ivory}"/>${text('MED · 01', 64, 42, 21, C.navy)}<path d="M18 58h92" stroke="${C.teal}" stroke-width="2"/>${text('정기 점검', 64, 83, 17)}${text('2026. 12', 64, 109, 15, C.navy)}`;
  tiles[12] = `<rect width="128" height="128" rx="9" fill="${C.steel}"/><circle cx="64" cy="64" r="47" fill="${C.charcoal}"/>${Array.from({ length: 9 }, (_, i) => `<path transform="rotate(${i * 40} 64 64)" d="M62 56Q43 35 66 21Q87 18 71 57Z" fill="${C.warmGrey}"/>`).join('')}<circle cx="64" cy="64" r="9" fill="${C.steel}"/>${[24, 35, 46, 57, 68, 79, 90, 101].map(x => `<path d="M${x} 19V109" stroke="${C.charcoal}" stroke-width="1.5" opacity=".65"/>`).join('')}${screws()}`;
  tiles[13] = `<rect width="128" height="128" fill="${C.ivory}"/>${Array.from({ length: 6 }, (_, i) => `<path d="m${i * 38 - 64} 128 64-128h16l-64 128Z" fill="${C.blush}"/>`).join('')}`;
  tiles[14] = `<rect width="128" height="128" rx="8" fill="${C.ivory}"/>${screws()}<path d="M64 18C61 30 43 43 43 57a21 21 0 0 0 42 0C85 43 67 30 64 18Z" fill="${C.sky}"/>${text('급수 · 보관', 64, 108, 17, C.navy)}`;
  tiles[15] = label('응급 처치', '깨끗하게 보관해요');
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><clipPath id="cell"><rect width="128" height="128"/></clipPath></defs>${tiles.map((s, i) => `<g transform="translate(${i % 4 * 128} ${Math.floor(i / 4) * 128})" clip-path="url(#cell)">${s}</g>`).join('')}</svg>`;
  cached = [await paintTexture([255, 255, 255], { size: 128, seed: 178, chips: 1 }),
    await metalTexture([255, 255, 255], { size: 128, seed: 179 }), await drawing(atlas, 512, 512)];
  return cached;
}
