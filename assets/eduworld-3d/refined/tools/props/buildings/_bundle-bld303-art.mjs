import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= createTextures();
}

async function createTextures() {
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const text = (x, y, value, size, fill = '#fff5d7', anchor = 'middle') => `<text x="${x}" y="${y}" fill="${fill}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="${anchor}">${value}</text>`;
  const palettes = ['#366c5c', '#73546f', '#305a7b', '#286f75'];
  const sign = await drawing(svg(512, 256, palettes.map((color, i) => {
    const y = i * 64;
    return `<rect x="0" y="${y}" width="512" height="64" fill="${color}"/><rect x="3" y="${y + 3}" width="506" height="58" rx="3" fill="none" stroke="#dcc594" stroke-width="2"/>` +
      `<path d="M18 ${y + 46} L36 ${y + 14} L54 ${y + 46} Z" fill="#f2ead6"/><circle cx="48" cy="${y + 18}" r="7" fill="#d3a13c"/>` +
      text(281, y + 36, i < 2 ? '대안예술공간' : '미디어아트 전시관', i < 2 ? 34 : 31) +
      text(281, y + 54, ['전시 · 작업실', '기획전시 · 창작실', '빛 · 소리 · 영상', '몰입형 전시 · 미디어랩'][i], 11);
  }).join('')), 512, 256);

  const labels = await drawing(svg(256, 256,
    `<rect width="256" height="256" fill="#f2ead6"/>` +
    ['08-1', '08-2', '09-1', '09-2'].map((value, i) => `<rect x="${i % 2 * 128}" y="${Math.floor(i / 2) * 32}" width="128" height="32" fill="${palettes[i]}"/>` + text(i % 2 * 128 + 64, Math.floor(i / 2) * 32 + 23, value, 22)).join('') +
    `<rect x="0" y="64" width="256" height="26" fill="#f0e7ce"/>` + text(128, 83, '전시중 · 어서 오세요', 16, '#315b53') +
    `<rect x="0" y="90" width="256" height="26" fill="#315b53"/>` + text(128, 109, '작품 반입 · 관계자 출입', 15) +
    `<rect x="0" y="116" width="128" height="76" fill="#ead9b4"/><rect x="128" y="116" width="128" height="76" fill="#d8e4da"/>` +
    text(64, 136, '오늘의 전시', 18, '#345b52') + text(64, 155, '동네의 색', 18, '#87526c') + text(64, 177, '10:00 — 18:00', 11, '#345b52') +
    text(192, 136, 'MEDIA ART', 15, '#305a7b') + text(192, 155, '빛의 정원', 18, '#305a7b') + text(192, 177, '10:00 — 18:00', 11, '#305a7b') +
    `<rect x="0" y="192" width="128" height="32" fill="#527458"/><rect x="128" y="192" width="128" height="32" fill="#3f6a7d"/>` +
    text(64, 214, '일반', 19) + text(192, 214, '재활용', 19) +
    text(128, 246, '관람 안내 · 무료 관람', 16, '#315b53')
  ), 256, 256);

  // The jade ground is the original opaque glass colour. Flat exhibition pictures
  // read as displays behind it, without reflection noise or replacing the pane.
  const rooms = await drawing(svg(256, 256,
    `<rect width="256" height="256" fill="#92c3ae"/>` +
    `<path d="M0 107 H128 M0 122 H128 M128 107 H256 M128 122 H256 M0 235 H128 M0 250 H128 M128 235 H256 M128 250 H256" stroke="#c7d6b8" stroke-width="3"/>` +
    `<path d="M14 108 L34 28 L57 108 M34 28 L32 108" stroke="#af804b" stroke-width="4" fill="none"/>` +
    `<rect x="14" y="31" width="42" height="53" fill="#eee2bd"/><rect x="18" y="35" width="34" height="45" fill="#c37d79"/><path d="M18 70 L33 49 L52 72" fill="#e5c27f"/><circle cx="43" cy="46" r="6" fill="#f5e0a3"/>` +
    `<rect x="81" y="82" width="24" height="25" fill="#e6dcc1"/><path d="M84 81 L93 56 L101 81 Z" fill="#597f79"/><circle cx="93" cy="52" r="8" fill="#bd87a5"/>` +
    `<rect x="71" y="20" width="36" height="31" fill="#f3e6c4"/><path d="M76 44 L85 27 L101 44" fill="#6c92a5"/>` +
    `<rect x="138" y="25" width="39" height="58" fill="#e9dbb8"/><path d="M143 76 V35 H172 V76 Z" fill="#8e809e"/><path d="M147 64 L157 40 L169 69" fill="#e4b77b"/>` +
    `<rect x="199" y="82" width="31" height="25" fill="#e7dfc5"/><path d="M201 81 L211 58 L224 79 L215 69" fill="none" stroke="#bf8a57" stroke-width="6"/>` +
    `<rect x="137" y="94" width="45" height="5" fill="#b88b5a"/><rect x="141" y="82" width="8" height="11" fill="#d8ad8a"/><rect x="152" y="77" width="8" height="16" fill="#c28b9a"/><rect x="165" y="84" width="10" height="9" fill="#d9c586"/>` +
    `<rect x="12" y="150" width="66" height="47" rx="2" fill="#29445a"/><rect x="16" y="154" width="58" height="38" fill="#6374a7"/><path d="M16 187 Q31 158 44 181 T74 162 V192 H16Z" fill="#8ecac4"/><circle cx="57" cy="164" r="6" fill="#edbd90"/>` +
    `<rect x="41" y="198" width="5" height="15" fill="#29445a"/><rect x="28" y="211" width="31" height="4" fill="#29445a"/>` +
    `<rect x="90" y="178" width="21" height="45" rx="2" fill="#3e5356"/><circle cx="100.5" cy="190" r="6" fill="#78989a"/><circle cx="100.5" cy="210" r="8" fill="#78989a"/>` +
    `<rect x="15" y="222" width="64" height="4" fill="#b68e61"/><rect x="25" y="207" width="12" height="14" fill="#d4ba84"/>` +
    `<rect x="142" y="149" width="97" height="50" fill="#314d62"/><rect x="147" y="154" width="87" height="40" fill="#4a648b"/>` +
    `<path d="M150 185 L165 160 L181 185 L197 161 L215 185 L231 165" stroke="#8ed0bd" stroke-width="4" fill="none"/><circle cx="221" cy="163" r="5" fill="#e1b18d"/>` +
    `<rect x="153" y="217" width="32" height="18" fill="#dfd2b1"/><path d="M157 215 L170 201 L180 215Z" fill="#b794ba"/><rect x="207" y="218" width="23" height="17" fill="#b88764"/><rect x="203" y="203" width="31" height="17" fill="#304754"/><circle cx="218" cy="211" r="7" fill="#a0bcc0"/>`
  ), 256, 256);
  return [sign, labels, rooms, await woodTexture('oak', { size: 128, marks: false, seed: 303 })];
}
