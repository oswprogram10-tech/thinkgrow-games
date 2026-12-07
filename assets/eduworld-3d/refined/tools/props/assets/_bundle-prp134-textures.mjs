import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

// The originals store their colours in linear vertex COLOR_0, rather than in
// baseColorFactor. Neutral material textures keep those exact source factors.
export const SOURCE = {
  '001': { wood: [161, 116, 70], ivory: [214, 200, 170], frame: [92, 118, 124], glass: [136, 183, 190] },
  '002': { wood: [161, 116, 70], ivory: [214, 200, 170], frame: [92, 118, 124], glass: [136, 183, 190] },
  '003': { wood: [161, 116, 70], ivory: [214, 200, 170], frame: [92, 118, 124], glass: [136, 183, 190] },
};

const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const display = (c) => c.map((v) => 255 * (v / 255 <= 0.0031308 ? v / 255 * 12.92 : 1.055 * (v / 255) ** (1 / 2.4) - 0.055));
const p = Object.fromEntries(Object.entries(PALETTE).map(([k, c]) => [k, hex(c)]));
const ink = p.charcoal;
const text = (x, y, value, size = 10, color = ink, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${color}">${value}</text>`;

function specimen(n) {
  const shadow = '<ellipse cx="64" cy="76" rx="29" ry="4" fill="#756750" opacity=".13"/>';
  const leaf = (x, y, angle, color = p.sage) => `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M0 18 Q-24 -3 0 -29 Q23 -5 0 18Z" fill="${color}" stroke="${p.teal}" stroke-width="1.2"/><path d="M0 21V-24M0 -10L-9 -16M0 -1L11 -10M0 8L-10 0" fill="none" stroke="${p.teal}" stroke-width="1"/></g>`;
  switch (n) {
    case 0: return shadow + `<g stroke="${p.clay}" stroke-width="1.2"><path d="M63 46C31 12 26 37 38 53C21 66 44 83 62 56" fill="${p.butter}"/><path d="M66 46C97 12 105 38 91 53C108 66 84 84 66 56" fill="${p.peach}"/></g><g fill="${p.clay}"><ellipse cx="45" cy="42" rx="5" ry="8"/><ellipse cx="84" cy="42" rx="5" ry="8"/><circle cx="45" cy="63" r="3"/><circle cx="84" cy="63" r="3"/></g><path d="M64 35V70M64 37L57 28M64 37L71 28" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="64" cy="50" r="1.5" fill="${p.steel}"/>`;
    case 1: return shadow + leaf(57, 56, -22) + leaf(79, 58, 23, p.mint);
    case 2: return shadow + `<g stroke="${p.navy}" stroke-width="1"><path d="M36 73L42 37L54 27L61 42L59 74Z" fill="${p.sky}"/><path d="M58 74L62 26L73 17L83 34L79 74Z" fill="${p.lilac}"/><path d="M78 74L84 47L96 38L103 50L98 74Z" fill="${p.mint}"/><path d="M42 37L48 49L54 27M62 26L70 43L73 17M70 43L68 73M84 47L91 57L96 38" fill="none" opacity=".65"/></g>`;
    case 3: return shadow + `<path d="M34 69C23 46 45 22 72 28C103 34 107 64 82 76L45 78Z" fill="${p.peach}" stroke="${p.clay}" stroke-width="1.4"/><path d="M48 68C38 55 47 36 66 38C87 40 91 64 73 68C60 71 53 57 62 51C70 47 78 57 70 60" fill="none" stroke="${p.clay}" stroke-width="3"/><path d="M37 67L45 78M39 48L32 46M53 33L50 28M80 33L84 29M96 49L101 47" stroke="${p.clay}" stroke-width="1"/>`;
    case 4: return shadow + `<g fill="${p.clay}" stroke="${p.sand}" stroke-width="1.5"><path d="M31 68L37 49L53 43L67 53L61 75L43 78Z"/><path d="M62 74L65 50L80 37L97 48L103 70L89 78Z" fill="${p.warmGrey}"/><path d="M40 62L53 54L61 61M69 59L82 49L94 57" fill="none"/></g><g fill="${p.ivory}" opacity=".7"><circle cx="45" cy="67" r="2"/><circle cx="83" cy="64" r="2"/><circle cx="93" cy="70" r="1.5"/></g>`;
    case 5: return shadow + `<g stroke="${p.teal}" stroke-width="1.3" fill="${p.sky}"><rect x="34" y="34" width="25" height="43" rx="5"/><rect x="72" y="43" width="23" height="34" rx="4"/></g><g fill="${p.sand}"><path d="M36 62H57V73H36Z"/><path d="M74 63H93V73H74Z"/></g><g fill="${p.clay}">${[40, 47, 53, 77, 85, 90].map((x, i) => `<ellipse cx="${x}" cy="${65 + i % 3 * 3}" rx="2" ry="3"/>`).join('')}</g><g fill="${p.steel}" stroke="${p.navy}" stroke-width=".7"><rect x="32" y="29" width="29" height="9" rx="2"/><rect x="70" y="38" width="27" height="9" rx="2"/></g><g fill="${p.ivory}"><rect x="39" y="48" width="15" height="10" rx="1"/><rect x="76" y="51" width="15" height="10" rx="1"/></g><path d="M39 40V46M77 48V50" stroke="${p.white}" stroke-width="2"/>`;
    case 6: return shadow + `<path d="M64 77V24" stroke="${p.teal}" stroke-width="2"/>${Array.from({ length: 5 }, (_, i) => `<path d="M63 ${32 + i * 9}Q${35 - i} ${19 + i * 10} ${39 - i} ${29 + i * 9}Q45 ${39 + i * 8} 63 ${36 + i * 9}M65 ${35 + i * 9}Q${91 + i} ${20 + i * 10} ${88 + i} ${32 + i * 9}Q81 ${42 + i * 8} 65 ${39 + i * 9}" fill="${p.sage}" stroke="${p.teal}" stroke-width=".8"/>`).join('')}`;
    case 7: return shadow + `<path d="M51 77Q32 58 47 39L65 21L84 43Q97 64 77 78Z" fill="${p.clay}" stroke="${p.charcoal}" stroke-width="1"/>${Array.from({ length: 5 }, (_, i) => `<path d="M${45 + i % 2 * 5} ${42 + i * 7}q9 10 18 0q8 10 17 0" fill="none" stroke="${p.sand}" stroke-width="2"/>`).join('')}<path d="M66 21L69 16" stroke="${ink}" stroke-width="2"/>`;
    case 8: return shadow + `<path d="M57 78L68 39M65 62L49 53M63 68L77 61" fill="none" stroke="${p.teal}" stroke-width="1.5"/>${leaf(49, 56, -45)}<g transform="translate(70 35)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-9" rx="6" ry="11" transform="rotate(${a})" fill="${p.blush}" stroke="${p.clay}" stroke-width=".7"/>`).join('')}<circle r="5" fill="${p.butter}" stroke="${p.brass}"/></g>`;
    case 9: return shadow + `<path d="M36 72Q26 51 43 36Q61 21 86 35Q103 47 95 68Q86 83 61 78Z" fill="${p.sand}" stroke="${p.clay}" stroke-width="1"/><path d="M48 66C34 50 53 31 71 38C91 45 83 69 66 67C52 65 51 46 65 47C75 48 76 59 67 59" fill="none" stroke="${p.clay}" stroke-width="4"/><path d="M43 57L36 58M49 41L45 35M63 36L64 30M78 40L82 35M85 53L92 52M79 66L84 73M62 68L59 76" stroke="${p.clay}" stroke-width="1"/>`;
    case 10: return shadow + `<g fill="${p.brass}" stroke="${p.clay}" stroke-width="1">${[[41, 55, -20], [66, 44, 20], [84, 62, 45]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="10" ry="17"/><path d="M0 -14V14" fill="none"/></g>`).join('')}</g>`;
    case 11: return shadow + `<path d="M41 50L47 34L75 28L91 43L88 69L63 78L39 65Z" fill="${p.charcoal}" stroke="${p.warmGrey}" stroke-width="1.5"/><path d="M47 35L58 51L76 29M58 51L41 64M58 51L63 77M58 51L89 44" fill="none" stroke="${p.steel}" stroke-width="1.5"/>`;
    case 12: return shadow + `<path d="M35 65L44 39L62 32L84 39L96 66L84 77H48Z" fill="${p.ivory}" stroke="${p.sand}" stroke-width="1.3"/><path d="M43 52L89 51M39 60L94 60M44 69L90 68" stroke="${p.clay}" stroke-width="4"/><path d="M48 42L83 42" stroke="${p.brass}" stroke-width="4"/>`;
    case 13: return shadow + `<g stroke="${p.teal}" stroke-width="1.2"><path d="M43 72V51L48 44V33H64V44L69 51V72Q55 81 43 72Z" fill="${p.sky}"/><path d="M74 74V42H91V74Q82 78 74 74Z" fill="${p.mint}"/><path d="M46 62H66M77 61H88M77 52H88M77 68H88" stroke="${p.navy}"/></g><rect x="47" y="30" width="18" height="5" rx="1" fill="${p.steel}"/><path d="M48 48V57M78 45V52" stroke="${p.ivory}" stroke-width="2"/>`;
    case 14: return shadow + `<g fill="${p.peach}" stroke="${p.clay}" stroke-width="1.4"><path d="M35 65Q33 42 64 29Q94 43 95 65L69 77H59Z"/><path d="M64 31V75M64 31L44 66M64 31L53 73M64 31L75 73M64 31L86 66" fill="none"/></g>`;
    default: return shadow + `<g fill="${p.sage}" stroke="${p.teal}" stroke-width="1.1"><ellipse cx="49" cy="54" rx="13" ry="21" transform="rotate(-23 49 54)"/><ellipse cx="79" cy="54" rx="13" ry="21" transform="rotate(23 79 54)"/></g><path d="M64 35V76M58 40L49 27M70 40L79 27M58 58L39 68M70 58L89 68" fill="none" stroke="${p.charcoal}" stroke-width="2"/><circle cx="64" cy="34" r="5" fill="${p.charcoal}"/>`;
  }
}

const names = ['나비', '나뭇잎', '수정', '고둥', '돌', '씨앗', '고사리', '솔방울', '꽃', '화석', '열매', '흑요석', '퇴적암', '관찰병', '조개', '곤충'];

async function exhibitAtlas(source) {
  const wood = hex(display(source.wood)), ivory = hex(display(source.ivory)), glass = hex(display(source.glass));
  const tiles = names.map((name, n) => {
    const x = n % 4 * 128, y = Math.floor(n / 4) * 128;
    return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="${wood}"/><rect width="128" height="128" fill="url(#shade)"/><path d="M0 0L12 11V113L0 128ZM128 0L116 11V113L128 128Z" fill="${wood}" opacity=".7"/><path d="M0 128L12 111H116L128 128Z" fill="${ivory}"/><path d="M12 111H116" stroke="#8c7960" opacity=".25"/><ellipse cx="65" cy="108" rx="43" ry="4" fill="#695b49" opacity=".15"/><rect x="20" y="13" width="91" height="88" rx="2" fill="#655946" opacity=".15"/><rect x="18" y="11" width="91" height="88" rx="2" fill="${p.ivory}" stroke="${p.sand}" stroke-width="1"/>${text(25, 23, String(n + 1).padStart(2, '0'), 7, p.navy, 'start')}<path d="M91 20h10M96 16v8" stroke="${p.steel}" stroke-width=".8"/>${specimen(n)}${text(64, 92, name, 10)}<g stroke="${p.warmGrey}" stroke-width=".6"><path d="M40 82H88"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${40 + i * 6} 82v${i % 2 ? 2 : 3}"/>`).join('')}</g><path d="M7 7L32 0H47L7 45Z" fill="${glass}" opacity=".13"/><path d="M106 128L128 92V107L115 128Z" fill="${p.ivory}" opacity=".14"/><path d="M116 17L101 47" stroke="${glass}" stroke-width="5" opacity=".42"/><path d="M114 19L103 40" stroke="#fffdf5" stroke-width="1.5" opacity=".78"/><rect x="4" y="4" width="120" height="120" rx="2" fill="none" stroke="${glass}" stroke-width="1" opacity=".38"/></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#554b3e" stop-opacity=".24"/><stop offset=".5" stop-color="#554b3e" stop-opacity=".04"/><stop offset="1" stop-color="#554b3e" stop-opacity=".12"/></linearGradient></defs>${tiles}</svg>`, 512, 512);
}

async function labelAtlas(source) {
  const frame = hex(display(source.frame));
  const labels = ['표본 수납장', '자연 관찰', '표본 모음', '과학 교실', '곤충 · 식물', '암석 · 광물', '씨앗 · 열매', '조개 · 화석', '식물 표본', '광물 표본', '곤충 표본', '관찰 도구', '01 · 관찰', '02 · 수집', '03 · 분류', '04 · 기록', '조심히 열어요', '관찰 후 제자리에', '표본 보관 · 건조', 'SCIENCE · 100', '01', '02', '03', '04', '차곡차곡 모아요', '수집 · 관찰 · 기록', '점검 2026.03', '천천히 살펴요'];
  let tiles = labels.map((label, i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 32;
    return `<g transform="translate(${x} ${y})"><rect width="128" height="32" fill="${p.ivory}"/><rect x="3" y="3" width="122" height="26" rx="3" fill="none" stroke="${frame}" stroke-width="1.5"/><rect x="7" y="7" width="3" height="18" rx="1" fill="${[p.sage, p.sky, p.butter, p.peach][i % 4]}"/>${text(67, 21, label, label.length > 11 ? 10 : 12, p.charcoal)}</g>`;
  }).join('');
  tiles += `<g transform="translate(0 224)"><rect width="128" height="32" fill="${frame}"/><circle cx="64" cy="16" r="11" fill="${p.steel}" stroke="${p.navy}" stroke-width="1.3"/><path d="M57 16H71M64 9V23" stroke="${p.charcoal}" stroke-width="2"/></g>`;
  tiles += `<g transform="translate(128 224)"><rect width="128" height="32" fill="${p.ivory}"/><circle cx="64" cy="16" r="11" fill="${p.steel}" stroke="${p.navy}"/><path d="M56 16H72" stroke="${p.charcoal}" stroke-width="2"/></g>`;
  tiles += `<g transform="translate(256 224)"><rect width="128" height="32" fill="${frame}"/><path d="M47 11H81M47 16H81M47 21H81" stroke="${p.charcoal}" stroke-width="2" stroke-linecap="round"/></g>`;
  tiles += `<g transform="translate(384 224)"><rect width="128" height="32" fill="${p.ivory}"/>${text(64, 21, '표본 100', 13, p.navy)}</g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${tiles}</svg>`, 512, 256);
}

let cached;
export function sharedTextures(source) {
  // All three source palettes were checked independently and match. Seeds and
  // atlases stay identical, so the embedded images can be cached across variants.
  return cached ??= Promise.all([
    woodTexture({ ...WOODS.oak, base: [255, 255, 255] }, { seed: 134, size: 128, marks: true }),
    paintTexture([255, 255, 255], { seed: 134, size: 128, chips: 0.999, under: [248, 248, 248] }),
    metalTexture([255, 255, 255], { seed: 134, size: 64 }),
    exhibitAtlas(source),
    labelAtlas(source),
  ]);
}
