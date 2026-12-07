import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

export const M = { TOP: 0, FRAME: 1, RUBBER: 2, METAL: 3, EDGE: 4, ART: 5, BLUSH: 6, SKY: 7, SAGE: 8, PAPER: 9, PENCIL: 10, TIP: 11, LEAD: 12, ERASER: 13 };

// Read independently from each original GLB's material and COLOR_0 accessors. All six
// happen to use the same values; keeping the per-model record prevents variant guessing.
export const SOURCE = {
  'interior-200-l-desk-001-v1': [[0.838798999786377, 0.7835378050804138, 0.6653872728347778], [0.3613067865371704, 0.46207699179649353, 0.48514994978904724]],
  'interior-200-l-desk-002-v1': [[0.838798999786377, 0.7835378050804138, 0.6653872728347778], [0.3613067865371704, 0.46207699179649353, 0.48514994978904724]],
  'interior-200-l-desk-003-v1': [[0.838798999786377, 0.7835378050804138, 0.6653872728347778], [0.3613067865371704, 0.46207699179649353, 0.48514994978904724]],
  'interior-200-u-desk-001-v1': [[0.838798999786377, 0.7835378050804138, 0.6653872728347778], [0.3613067865371704, 0.46207699179649353, 0.48514994978904724]],
  'interior-200-u-desk-002-v1': [[0.838798999786377, 0.7835378050804138, 0.6653872728347778], [0.3613067865371704, 0.46207699179649353, 0.48514994978904724]],
  'interior-200-u-desk-003-v1': [[0.838798999786377, 0.7835378050804138, 0.6653872728347778], [0.3613067865371704, 0.46207699179649353, 0.48514994978904724]],
};

const linear = (c) => c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
const neutral = linear(PALETTE.white);
const tint = (c, brightness = 1) => [...c.map((v, k) => v / neutral[k] * brightness), 1];
const flat = (c) => [...linear(c), 1];
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');

async function artwork() {
  const p = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
  const text = (s, y, size = 17, color = p.navy) => `<text x="64" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${color}">${s}</text>`;
  const tiles = [
    `<rect width="128" height="128" fill="${p.ivory}"/><rect x="4" y="6" width="120" height="116" rx="9" fill="none" stroke="${p.teal}" stroke-width="5"/><g transform="translate(0,64) scale(1,3.6)"><text x="64" y="7" font-family="WenQuanYi Zen Hei" font-size="23" font-weight="bold" text-anchor="middle" fill="${p.navy}">배움 자리</text></g>`,
    `<rect width="128" height="128" fill="${p.ivory}"/><rect x="4" y="6" width="120" height="116" rx="9" fill="none" stroke="${p.teal}" stroke-width="5"/><g transform="translate(0,64) scale(1,3.6)"><text x="64" y="7" font-family="WenQuanYi Zen Hei" font-size="20" font-weight="bold" text-anchor="middle" fill="${p.navy}">함께 배워요</text></g>`,
    `<rect width="128" height="128" fill="${p.ivory}"/><path d="M17 20v88M111 20v88" stroke="${p.sand}" stroke-width="3"/>${text('배움 노트', 48, 21)}<path d="M46 70h18v22H46zM64 70h18v22H64z" fill="none" stroke="${p.teal}" stroke-width="3"/>${text('이름 __________', 113, 11)}`,
    `<rect width="128" height="128" fill="${p.ivory}"/>${text('오늘의 생각', 21, 17)}<path d="M15 34h98M15 52h98M15 70h98M15 88h72M15 106h83" stroke="${p.sky}" stroke-width="2"/><path d="M17 113l4 4 8-10" fill="none" stroke="${p.teal}" stroke-width="3"/>`,
    `<rect width="128" height="128" fill="${p.butter}"/><path d="M8 15h112M8 110h112" stroke="${p.brass}" stroke-width="2"/>${Array.from({ length: 21 }, (_, i) => `<path d="M${10 + i * 5.4} 16v${i % 5 ? 23 : 42}" stroke="${p.navy}" stroke-width="2"/>`).join('')}${text('0     5     10     15     20', 86, 12)}`,
    `<rect width="128" height="128" fill="${p.steel}"/><circle cx="64" cy="64" r="53" fill="${p.steel}" stroke="${p.warmGrey}" stroke-width="6"/><path d="M38 64h52M64 38v52" stroke="${p.charcoal}" stroke-width="9" stroke-linecap="round"/>`,
    `<rect width="128" height="128" fill="${p.charcoal}"/><circle cx="64" cy="64" r="54" fill="${p.navy}" stroke="${p.steel}" stroke-width="8"/><path d="M18 72h62V55h30" fill="none" stroke="${p.charcoal}" stroke-width="12"/><path d="M28 38h40" stroke="${p.sky}" stroke-width="4"/>`,
    `<rect width="128" height="128" fill="${p.ivory}"/><rect x="5" y="14" width="118" height="100" rx="7" fill="none" stroke="${p.navy}" stroke-width="3"/>${text('학교 비품', 44, 18)}${text('책상 01', 70, 22)}<path d="M19 83h90M19 90h90M19 97h90" stroke="${p.warmGrey}" stroke-width="2"/>`,
    `<rect width="128" height="128" fill="#a2b5b9"/>${[27, 48, 69, 90].map((y) => `<rect x="8" y="${y}" width="112" height="8" rx="4" fill="${p.navy}"/>`).join('')}`,
    `<rect width="128" height="128" fill="${p.ivory}"/>${text('선 정리', 57, 24)}<path d="M18 80h27q15 0 15-17t15-17h28" fill="none" stroke="${p.teal}" stroke-width="7"/>`,
    `<rect width="128" height="128" fill="${p.ivory}"/>${text('학교 가구', 58, 23)}${text('안전하게 사용해요', 84, 13)}`,
    `<rect width="128" height="128" fill="${p.ivory}"/>${Array.from({ length: 10 }, (_, i) => `<path d="M8 ${10 + i * 12}h112" stroke="${p.sand}" stroke-width="2"/>`).join('')}`,
    `<rect width="128" height="128" fill="${p.ivory}"/>${Array.from({ length: 20 }, (_, i) => `<path d="M0 ${i * 6 + 2}h128" stroke="${p.sand}" stroke-width="1"/>`).join('')}`,
    `<rect width="128" height="128" fill="${p.ivory}"/><path d="M64 103V32M64 65Q20 25 25 58q7 23 39 23M64 57q42-38 39-6-5 22-39 25" fill="${p.sage}" stroke="${p.teal}" stroke-width="3"/>${text('한 걸음씩', 121, 13)}`,
    `<rect width="128" height="128" fill="${p.ivory}"/>${text('01', 83, 64)}`,
    `<rect width="128" height="128" fill="${p.ivory}"/>${text('조립 확인', 48, 18)}<circle cx="64" cy="84" r="24" fill="none" stroke="${p.teal}" stroke-width="4"/><path d="M50 83l10 12 20-26" fill="none" stroke="${p.teal}" stroke-width="6"/>`,
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${tiles.map((s, i) => `<g transform="translate(${i % 4 * 128},${Math.floor(i / 4) * 128})">${s}</g>`).join('')}</svg>`, 512, 512);
}

let textureJob;
export async function makeMaterials(short) {
  const [top, frame] = SOURCE[short] || [];
  if (!top || !frame) throw Error('prp135: missing original colour record for ' + short);
  // The same neutral finish map is reused for ivory laminate, painted supports, and stationery.
  // Dividing by its linear neutral colour keeps every original main hue intact.
  textureJob ||= Promise.all([
    paintTexture(PALETTE.white, { size: 128, seed: 135, chips: 1 }),
    metalTexture(PALETTE.steel, { size: 128, seed: 135 }),
    artwork(),
  ]);
  return {
    materials: [
      { name: 'Source ivory laminate', texture: 0, color: tint(top) },
      { name: 'Source blue-grey powder coating', texture: 0, color: tint(frame) },
      { name: 'Charcoal rubber feet', color: flat(PALETTE.charcoal) },
      { name: 'Brushed steel fittings', texture: 1 },
      { name: 'Matching ivory edge band seam', texture: 0, color: tint(top, 0.91) },
      { name: 'Shared Korean print and hardware atlas', texture: 2 },
      { name: 'Blush exercise book', texture: 0, color: tint(linear(PALETTE.blush)) },
      { name: 'Sky exercise book', texture: 0, color: tint(linear(PALETTE.sky)) },
      { name: 'Sage exercise book', texture: 0, color: tint(linear(PALETTE.sage)) },
      { name: 'Ivory paper', texture: 0, color: tint(linear(PALETTE.ivory)) },
      { name: 'Butter pencil barrel', texture: 0, color: tint(linear(PALETTE.butter)) },
      { name: 'Pencil tip wood', color: flat(PALETTE.sand) },
      { name: 'Graphite', color: flat(PALETTE.charcoal).map((v, i) => i < 3 ? v * 0.5 : v) },
      { name: 'Blush eraser', texture: 0, color: tint(linear(PALETTE.blush)) },
    ],
    textures: await textureJob,
  };
}
