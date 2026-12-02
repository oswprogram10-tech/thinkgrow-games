// The same six small images are reused by all four transit shelters. Main colours
// come from each original GLB; these material maps are deliberately neutral.
import { PALETTE, WOODS, paintTexture, woodTexture, brickTexture, roofTexture, drawing } from '../../style.mjs';
import sharp from 'sharp';

export const TILES = {
  route: [0, 0, 160, 256], eco: [160, 0, 160, 256], smart: [320, 0, 96, 256],
  service: [416, 0, 96, 128], timber: [416, 128, 96, 64],
  heritage: [0, 256, 256, 64], bus: [256, 256, 128, 64], pod: [384, 256, 128, 64],
  screw: [0, 320, 64, 64], access: [64, 320, 128, 64], safety: [192, 320, 192, 32],
  seat: [0, 384, 128, 64], leaf: [128, 384, 64, 64], rosette: [192, 384, 64, 64],
  vent: [256, 384, 128, 64], caution: [384, 384, 128, 64],
};

const ink = '#344d54', cream = '#fffaf0';
const text = (x, y, s, str, fill = ink, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" text-anchor="${anchor}" fill="${fill}">${str}</text>`;
const cell = (key, svg, bg = '#fff') => {
  const [x, y, w, h] = TILES[key];
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${svg}</svg>`;
};

async function atlas() {
  const route = `<rect x="5" y="5" width="150" height="246" rx="4" fill="none" stroke="#97b8bf" stroke-width="2"/>` +
    `<rect x="7" y="7" width="146" height="39" fill="#315e6e"/>${text(80, 33, 21, '노선 안내', '#fff')}` +
    text(80, 62, 12, '생각마을 · 도서관') +
    text(18, 101, 18, '101', ink, 'start') + text(143, 101, 11, '학교 앞', ink, 'end') +
    text(18, 153, 18, '203', ink, 'start') + text(143, 153, 11, '중앙 공원', ink, 'end') +
    text(18, 205, 18, '305', ink, 'start') + text(143, 205, 11, '마을 도서관', ink, 'end') +
    `<path d="M14 226H146" stroke="#b3c1c0"/>${text(80, 244, 11, '첫차 06:00 · 막차 22:00')}`;
  const eco = `<rect x="5" y="5" width="150" height="246" rx="5" fill="none" stroke="#8ab58b" stroke-width="2"/>` +
    `<rect x="7" y="7" width="146" height="39" fill="#518954"/>${text(80, 33, 21, '초록 쉼터', '#fff')}` +
    `<path d="M82 129C34 128 31 75 50 67C89 65 119 79 109 102C104 115 94 124 82 129Z" fill="#a4c88b"/>` +
    `<path d="M74 151C77 114 88 92 102 78M80 121L58 98M86 105L100 100" fill="none" stroke="#4b804e" stroke-width="3"/>` +
    text(80, 172, 16, '지붕 위 작은 정원') + text(80, 195, 12, '빗물을 모아 초록을 키워요') +
    `<path d="M23 211H137" stroke="#acc5a3"/>` + text(80, 231, 13, '함께 쉬어 가요') + text(80, 247, 9, '생각마을 · GREEN ROOF');
  const smart = text(48, 26, 16, '도착 안내') + text(48, 46, 10, '생각마을 정류장') +
    `<path d="M8 58H88" stroke="#72c0c8" stroke-width="2"/>` +
    text(10, 83, 16, '101', ink, 'start') + text(86, 104, 18, '3분', '#1d777f', 'end') +
    text(10, 133, 16, '203', ink, 'start') + text(86, 154, 18, '7분', '#1d777f', 'end') +
    `<path d="M8 168H88" stroke="#72c0c8"/>` + text(48, 190, 10, '잠시만 기다려요') +
    `<rect x="12" y="207" width="72" height="26" rx="5" fill="#376d78"/>${text(48, 225, 12, '음성 안내', '#fff')}` +
    text(48, 248, 8, 'SMART TRANSIT');
  const bus = `<rect x="24" y="10" width="80" height="43" rx="8" fill="#fff" stroke="${ink}" stroke-width="3"/>` +
    `<path d="M34 19H94V35H34Z" fill="#80bdc6"/><path d="M38 37H90" stroke="${ink}" stroke-width="2"/>` +
    `<circle cx="37" cy="47" r="4" fill="${ink}"/><circle cx="91" cy="47" r="4" fill="${ink}"/>`;
  const access = `<circle cx="21" cy="13" r="5" fill="${ink}"/><path d="M22 23V40H43L51 55M22 30H40M17 34A16 16 0 1 0 39 52" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>` + text(92, 29, 13, '배려') + text(92, 48, 13, '공간');
  const contents = [
    cell('route', route, cream), cell('eco', eco, cream), cell('smart', smart),
    cell('service', `<rect x="5" y="5" width="86" height="118" rx="5" fill="none" stroke="#b4bcbf"/>${text(48, 26, 13, '점검 안내')}${text(48, 46, 10, 'TG · 004')}${text(48, 63, 10, '문의 120')}<path d="M15 79H81M15 86H81M15 93H81M15 100H81M15 107H81" stroke="#627b82" stroke-width="3"/>`),
    cell('timber', text(48, 25, 13, '목재 쉼터') + text(48, 45, 10, '정기 점검 완료'), cream),
    cell('heritage', `<path d="M12 12H244V52H12Z" fill="none" stroke="#a49a72"/>${text(128, 40, 23, '생각마을 쉼터', '#e2c477')}`, '#243d32'),
    cell('bus', bus), cell('pod', text(64, 28, 17, '스마트 쉼터') + text(64, 49, 10, 'SMART TRANSIT')),
    cell('screw', `<circle cx="32" cy="32" r="20" fill="#c3c8c8"/><circle cx="32" cy="32" r="16" fill="#e4e7e7"/><path d="M23 32H41M32 23V41" stroke="#737e83" stroke-width="4"/>`),
    cell('access', access, cream),
    cell('safety', `<path d="M4 16H188" stroke="#fff" stroke-width="9"/><path d="M12 9V23M44 9V23M76 9V23M108 9V23M140 9V23M172 9V23" stroke="#c5d7da" stroke-width="3"/>`),
    cell('seat', text(64, 28, 16, '함께 앉아요') + text(64, 49, 10, '양보하면 더 따뜻해요'), cream),
    cell('leaf', `<path d="M32 48C9 49 7 23 15 14C36 10 50 17 49 29C49 39 41 46 32 48Z" fill="#d6e3cf"/><path d="M25 54L40 23M30 42L20 31M34 34L43 31" fill="none" stroke="#a0b594" stroke-width="3"/>`),
    cell('rosette', `<circle cx="32" cy="32" r="22" fill="none" stroke="#c8d0c9" stroke-width="3"/><path d="M32 12C23 30 12 32 32 32C32 32 34 43 32 52C43 34 52 32 32 32C32 32 30 21 32 12Z" fill="#c8d0c9"/><circle cx="32" cy="32" r="5" fill="#b2bdb4"/>`),
    cell('vent', `<rect x="2" y="2" width="124" height="60" rx="6" fill="none" stroke="#aeb7ba"/><path d="M15 15H113M15 26H113M15 37H113M15 48H113" stroke="#52666d" stroke-width="5"/>`),
    cell('caution', text(64, 26, 15, '안전한 기다림') + text(64, 48, 12, '한 걸음 뒤에서'), cream),
  ].join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fff"/>${contents}</svg>`, 512, 512);
}

async function softSlate() {
  const t = await roofTexture([255, 255, 255], { size: 128, rows: 10, seed: 274 });
  return { mime: 'image/jpeg', data: await sharp(t.data).linear(0.45, 255 * 0.55).jpeg({ quality: 86 }).toBuffer() };
}

export async function bundleTextures() {
  return [
    await paintTexture([255, 255, 255], { size: 128, seed: 274, chips: 1 }),
    await woodTexture({ ...WOODS.oak, base: [255, 255, 255], grain: 0.065 }, { size: 256, seed: 274, marks: false }),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fdfdfd"/><path d="M-36 128L49 0H66L-19 128ZM-8 128L77 0H81L-4 128Z" fill="#fff"/></svg>', 128, 128),
    await atlas(),
    await brickTexture([255, 255, 255], { size: 128, rows: 9, mortar: PALETTE.steel, seed: 274 }),
    await softSlate(),
  ];
}
