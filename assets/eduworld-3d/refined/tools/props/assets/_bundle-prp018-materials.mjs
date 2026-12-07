import { PALETTE as P, paintTexture, concreteTexture, metalTexture, drawing } from '../../style.mjs';

export const M = { paving: 0, teal: 1, cream: 2, metal: 3, print: 4, navy: 5, mint: 6, butter: 7, rubber: 8, ivory: 9, clay: 10, sky: 11, brass: 12, sand: 13 };
export const tiles = {
  store: [0, 0, 256, 64], water: [256, 0, 256, 64], cable: [0, 64, 256, 64], tow: [256, 64, 256, 64],
  lift: [0, 128, 256, 64], lane: [256, 128, 256, 64], screen: [0, 192, 128, 128], gauge: [128, 192, 128, 128],
  arrow: [256, 192, 128, 128], keys: [384, 192, 128, 128], hazard: [0, 320, 256, 64], flow: [256, 320, 256, 64],
  checked: [0, 384, 128, 64], locked: [128, 384, 128, 64], keepout: [256, 384, 128, 64], safety: [384, 384, 128, 64],
  one: [0, 448, 128, 64], two: [128, 448, 128, 64], hydraulic: [256, 448, 128, 64], earth: [384, 448, 128, 64],
};
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const text = (x, y, value, size = 24, fill = C.navy, anchor = 'middle') => `<text x="${x}" y="${y}" font-family="Noto Sans CJK KR,NanumGothic,WenQuanYi Zen Hei,sans-serif" font-size="${size}" font-weight="700" text-anchor="${anchor}" fill="${fill}">${value}</text>`;
function atlasSvg() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`;
  const titles = [['store', '격리 보관', 'AIRPORT · 502'], ['water', '세척수 회수', 'RECOVERY · 506'], ['cable', '케이블 점검', 'BRIDGE · 375'], ['tow', '긴급 견인', '24H · 376'], ['lift', '대차 교환', 'BOGIE · 352'], ['lane', '가변 차로', 'LANE CONTROL · 511']];
  for (const [key, title, sub] of titles) {
    const [x, y, w, h] = tiles[key];
    s += `<g transform="translate(${x},${y})"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="9" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/><rect x="9" y="10" width="6" height="44" rx="3" fill="${C.butter}"/>${text(133, 32, title, 27)}${text(133, 51, sub, 10, C.teal)}</g>`;
  }
  s += `<g transform="translate(0,192)"><rect width="128" height="128" rx="9" fill="${C.navy}"/><rect x="7" y="7" width="114" height="114" rx="5" fill="${C.sky}"/><path d="M8 43H121M8 83H121M38 8V120M85 8V120" stroke="${C.ivory}" stroke-width="7"/><path d="M17 105L51 73L75 73L104 32" stroke="${C.teal}" stroke-width="6" fill="none"/><circle cx="104" cy="32" r="8" fill="${C.clay}"/>${text(32, 24, '24H', 13)}<rect x="12" y="109" width="103" height="8" rx="3" fill="${C.mint}"/></g>`;
  s += `<g transform="translate(128,192)"><rect width="128" height="128" fill="${C.cream}"/><circle cx="64" cy="64" r="52" fill="${C.ivory}" stroke="${C.navy}" stroke-width="6"/><path d="M25 70A40 40 0 0 1 96 40" fill="none" stroke="${C.teal}" stroke-width="9"/>`;
  for (let i = 0; i < 9; i++) { const a = (210 + i * 30) * Math.PI / 180; s += `<path d="M${64 + Math.cos(a) * 39} ${64 + Math.sin(a) * 39}L${64 + Math.cos(a) * 46} ${64 + Math.sin(a) * 46}" stroke="${C.navy}" stroke-width="3"/>`; }
  s += `<path d="M64 67L83 39" stroke="${C.clay}" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="67" r="6" fill="${C.navy}"/>${text(64, 94, 'MPa', 12)}</g>`;
  s += `<g transform="translate(256,192)"><rect width="128" height="128" fill="${C.navy}"/><path d="M27 83L64 46L101 83M64 46V109" stroke="${C.ivory}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`;
  s += `<g transform="translate(384,192)"><rect width="128" height="128" rx="10" fill="${C.metal || C.steel}"/>`;
  for (let y = 15; y < 91; y += 19) for (let x = 9; x < 122; x += 16) s += `<rect x="${x}" y="${y}" width="11" height="12" rx="2" fill="${C.navy}"/>`;
  s += `<rect x="30" y="101" width="68" height="13" rx="3" fill="${C.navy}"/></g>`;
  s += `<g transform="translate(0,320)"><rect width="256" height="64" fill="${C.butter}"/>`;
  for (let x = -64; x < 300; x += 46) s += `<path d="M${x} 0h23l64 64h-23z" fill="${C.navy}"/>`;
  s += `</g><g transform="translate(256,320)"><rect width="256" height="64" fill="${C.teal}"/><path d="M25 32H222M208 19L222 32L208 45" fill="none" stroke="${C.ivory}" stroke-width="7" stroke-linejoin="round"/>${text(100, 23, '회수', 17, C.ivory)}</g>`;
  for (const [key, label, sub] of [['checked', '점검 완료', 'SERVICE OK'], ['locked', '잠금 확인', 'LOCK'], ['keepout', '진입 금지', 'STAFF ONLY'], ['safety', '안전 제일', 'SAFETY'], ['one', '01', '점검'], ['two', '02', '대기'], ['hydraulic', '유압', 'HYDRAULIC'], ['earth', '접지', 'EARTH']]) {
    const [x, y] = tiles[key];
    s += `<g transform="translate(${x},${y})"><rect x="3" y="3" width="122" height="58" rx="7" fill="${C.cream}" stroke="${C.teal}" stroke-width="3"/>${text(64, 31, label, key === 'one' || key === 'two' ? 28 : 22)}${text(64, 49, sub, 10, C.teal)}</g>`;
  }
  return s + '</svg>';
}

let cached;
export async function surfaces() {
  cached ??= Promise.all([
    concreteTexture(P.sand, { size: 128, seed: 1818, joint: 0 }),
    paintTexture(P.white, { size: 128, seed: 1820, chips: 0.996, under: P.cream }),
    paintTexture(P.cream, { size: 128, seed: 1822, chips: 0.997, under: P.sand }),
    metalTexture(P.steel, { size: 128, seed: 1824 }),
    drawing(atlasSvg(), 512, 512),
    paintTexture(P.navy, { size: 128, seed: 1826, chips: 0.998, under: P.steel }),
  ]);
  // glTF factors are linear: keep the palette's intended saturation under the game's sRGB output.
  const color = key => [...P[key].map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
  return { materials: [
    { name: 'Warm aggregate paving', texture: 0 }, { name: 'Teal powder coat', texture: 1, color: color('teal') },
    { name: 'Cream enamel', texture: 2 }, { name: 'Brushed fittings', texture: 3 }, { name: 'Shared Korean equipment atlas', texture: 4 },
    { name: 'Navy painted steel', texture: 5 }, { name: 'Mint powder coat', texture: 1, color: color('mint') },
    { name: 'Butter safety enamel', texture: 1, color: color('butter') }, { name: 'Rubber seals', color: color('charcoal') },
    { name: 'Ivory reflective paint', texture: 1, color: color('ivory') }, { name: 'Clay switch caps', texture: 1, color: color('clay') },
    { name: 'Sky instrument face', texture: 1, color: color('sky') }, { name: 'Brass couplings', texture: 3, color: color('brass') },
    { name: 'Sand edge repairs', texture: 1, color: color('sand') },
  ], textures: await cached };
}
