import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';

// Each source GLB was checked individually. Its PBR factors are white; these
// are the actual COLOR_0 multipliers on its wood, ivory slabs and steel braces.
// Keep them as linear material factors. Neutral texture recipes add grain
// without applying a second colour conversion or changing the source hue.
export const SOURCE = {
  'kitchen-rack-001': { wood: [0.630757153, 0.456411034, 0.274677306, 1], ivory: [0.838799, 0.783537805, 0.665387273, 1] },
  'kitchen-rack-003': { wood: [0.630757153, 0.456411034, 0.274677306, 1], ivory: [0.838799, 0.783537805, 0.665387273, 1] },
  'kitchen-rack-002': { wood: [0.630757153, 0.456411034, 0.274677306, 1], ivory: [0.838799, 0.783537805, 0.665387273, 1] },
  'folding-kitchen-leaf-001': { wood: [0.630757153, 0.456411034, 0.274677306, 1], ivory: [0.838799, 0.783537805, 0.665387273, 1], steel: [0.361306787, 0.462076992, 0.48514995, 1] },
  'folding-kitchen-leaf-003': { wood: [0.630757153, 0.456411034, 0.274677306, 1], ivory: [0.838799, 0.783537805, 0.665387273, 1], steel: [0.361306787, 0.462076992, 0.48514995, 1] },
  'folding-kitchen-leaf-002': { wood: [0.630757153, 0.456411034, 0.274677306, 1], ivory: [0.838799, 0.783537805, 0.665387273, 1], steel: [0.361306787, 0.462076992, 0.48514995, 1] },
};

export const M = { WOOD: 0, IVORY: 1, FRAME: 2, METAL: 3, RUBBER: 4, MINT: 5, SKY: 6, BUTTER: 7, PEACH: 8, SAGE: 9, CERAMIC: 10, INK: 11, ATLAS: 12, CLOTH: 13, LID: 14, EDGE: 15 };
export const PRINT = { DISHES: 0, CUPS: 1, PREP: 2, TIDY: 3, RICE: 4, BARLEY: 5, SALT: 6, TEA: 7, LEAF: 8, FOLD: 9, RELEASE: 10, RACK: 11, WOOD_SCREW: 12, IVORY_SCREW: 13, METAL_SCREW: 14, HANDLE: 15, TOWEL: 16, BASKET: 17, SCALE: 18, CARE: 19, CUP_MARK: 20, PLATE_MARK: 21, UNIT_1: 22, UNIT_2: 23, UNIT_3: 24, SEAM: 25, STOP: 26, GRAIN: 27 };

const hex = c => '#' + c.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, c]) => [k, hex(c)]));

async function atlas() {
  const tiles = [];
  const text = (id, word, border = C.sage, small = '') => {
    tiles[id] = `<rect x="2" y="3" width="124" height="58" rx="7" fill="${C.ivory}"/><rect x="5" y="6" width="118" height="52" rx="5" fill="none" stroke="${border}" stroke-width="3"/><text x="64" y="${small ? 31 : 42}" font-size="${word.length > 7 ? 19 : 27}" text-anchor="middle" fill="${C.charcoal}" font-family="WenQuanYi Zen Hei">${word}</text>${small ? `<text x="64" y="51" font-size="12" text-anchor="middle" fill="${C.navy}" font-family="WenQuanYi Zen Hei">${small}</text>` : ''}`;
  };
  text(PRINT.DISHES, '그릇', C.sky);
  text(PRINT.CUPS, '컵', C.peach);
  text(PRINT.PREP, '준비물', C.sage);
  text(PRINT.TIDY, '차곡차곡', C.butter);
  text(PRINT.RICE, '쌀', C.sage);
  text(PRINT.BARLEY, '보리', C.butter);
  text(PRINT.SALT, '소금', C.sky);
  text(PRINT.TEA, '차', C.peach);
  text(PRINT.LEAF, '준비대', C.sky, '사용 후 닦아요');
  text(PRINT.FOLD, '접이식', C.sage, '천천히 접어요');
  text(PRINT.RELEASE, '눌러요 ↓', C.butter);
  text(PRINT.RACK, '우리 주방', C.sage);
  for (const [id, bg] of [[PRINT.WOOD_SCREW, '#d0b48f'], [PRINT.IVORY_SCREW, '#ece5d5'], [PRINT.METAL_SCREW, '#a2b5b9']]) {
    tiles[id] = `<rect width="128" height="64" fill="${bg}"/><circle cx="64" cy="32" r="25" fill="${C.warmGrey}"/><circle cx="64" cy="30" r="20" fill="${C.steel}"/><path d="M53 30h22m-11-11v22" stroke="${C.charcoal}" stroke-width="4" stroke-linecap="round"/><path d="M51 16q13-8 24 0" fill="none" stroke="${C.white}" stroke-width="2"/>`;
  }
  tiles[PRINT.HANDLE] = `<rect width="128" height="64" fill="${C.sand}"/><rect x="20" y="18" width="88" height="30" rx="14" fill="${C.clay}"/><rect x="26" y="22" width="76" height="22" rx="10" fill="${C.charcoal}"/><path d="M34 41h60" stroke="${C.warmGrey}" stroke-width="3"/>`;
  tiles[PRINT.TOWEL] = `<rect width="128" height="64" fill="${C.ivory}"/><path d="M0 8h128M0 14h128M0 49h128M0 55h128" stroke="${C.sky}" stroke-width="3"/><path d="M4 0v64m120-64v64" stroke="${C.sage}" stroke-width="2" stroke-dasharray="2 3"/>`;
  tiles[PRINT.BASKET] = `<rect width="128" height="64" fill="${C.sand}"/><path d="${Array.from({ length: 11 }, (_, i) => `M${i * 13} 0v64`).join('')}" stroke="${C.cream}" stroke-width="4"/><path d="M0 13h128M0 26h128M0 39h128M0 52h128" stroke="${C.clay}" stroke-opacity=".3" stroke-width="3"/>`;
  tiles[PRINT.SCALE] = `<rect width="128" height="64" fill="#ece5d5"/><path d="M4 43h120${Array.from({ length: 13 }, (_, i) => `M${4 + i * 10} 43v-${i % 3 === 0 ? 22 : 10}`).join('')}" stroke="${C.navy}" stroke-width="1.5"/><text x="8" y="15" fill="${C.navy}" font-family="sans-serif" font-size="12">0       10       20       cm</text>`;
  text(PRINT.CARE, '정리해요', C.butter);
  tiles[PRINT.CUP_MARK] = `<rect width="128" height="64" fill="${C.ivory}"/><path d="M43 17h35v21q0 12-18 12T43 38zm35 3q24-1 17 17-5 8-17 2M37 53h47" fill="none" stroke="${C.sky}" stroke-width="5"/>`;
  tiles[PRINT.PLATE_MARK] = `<rect width="128" height="64" fill="${C.ivory}"/><ellipse cx="64" cy="32" rx="29" ry="24" fill="none" stroke="${C.sage}" stroke-width="4"/><ellipse cx="64" cy="32" rx="19" ry="15" fill="none" stroke="${C.sage}" stroke-width="2"/>`;
  text(PRINT.UNIT_1, '01', C.sky);
  text(PRINT.UNIT_2, '02', C.peach);
  text(PRINT.UNIT_3, '03', C.sage);
  tiles[PRINT.SEAM] = `<rect width="128" height="64" fill="${C.ivory}"/><path d="M0 20h128M0 44h128" stroke="${C.sky}" stroke-width="3" stroke-dasharray="3 4"/>`;
  text(PRINT.STOP, '고정', C.butter);
  tiles[PRINT.GRAIN] = `<rect width="128" height="64" fill="#d0b48f"/><path d="M0 12q30 5 64 0t64 0M0 31q30-5 64 0t64 0M0 52q30 5 64 0t64 0" stroke="${C.clay}" stroke-width="1" opacity=".18"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>${tiles.map((tile, i) => `<g transform="translate(${i % 4 * 128},${Math.floor(i / 4) * 64})">${tile}</g>`).join('')}</svg>`, 512, 512);
}

let shared;
export async function materialsFor(key) {
  const s = SOURCE[key];
  if (!s) throw Error('Unknown prp083 original: ' + key);
  shared ??= Promise.all([
    woodTexture({ ...WOODS.oak, base: [255, 255, 255], grain: WOODS.oak.grain * 0.55 }, { size: 256, seed: 83, marks: false }),
    paintTexture([255, 255, 255], { size: 128, seed: 83, chips: 1 }),
    metalTexture([255, 255, 255], { size: 128, seed: 83 }),
    atlas(),
    fabricTexture([255, 255, 255], { size: 128, seed: 83 }),
  ]);
  const color = c => [...c.map(v => v / 255), 1];
  return {
    materials: [
      { name: 'Original warm tan wood · fine oak grain', color: s.wood, texture: 0 },
      { name: 'Original ivory · matte laminate', color: s.ivory, texture: 1 },
      { name: 'Original blue grey folding steel', color: s.steel || color(PALETTE.steel), texture: 2 },
      { name: 'Brushed fittings', color: color(PALETTE.steel), texture: 2 },
      { name: 'Soft rubber pads', color: color(PALETTE.charcoal) },
      { name: 'Mint kitchenware', color: color(PALETTE.mint), texture: 1 },
      { name: 'Sky kitchenware', color: color(PALETTE.sky), texture: 1 },
      { name: 'Butter kitchenware', color: color(PALETTE.butter), texture: 1 },
      { name: 'Peach kitchenware', color: color(PALETTE.peach), texture: 1 },
      { name: 'Sage kitchenware', color: color(PALETTE.sage), texture: 1 },
      { name: 'Ivory ceramic', color: color(PALETTE.ivory), texture: 1 },
      { name: 'Recesses and engraved marks', color: color(PALETTE.navy) },
      { name: 'Shared Korean kitchen print atlas', texture: 3 },
      { name: 'Ivory woven tea towels', color: color(PALETTE.ivory), texture: 4 },
      { name: 'Warm wood canister lids', color: s.wood, texture: 0 },
      { name: 'Ivory edge lamination', color: s.ivory.map((v, i) => i < 3 ? v * 0.97 : v), texture: 1 },
    ],
    textures: await shared,
  };
}
