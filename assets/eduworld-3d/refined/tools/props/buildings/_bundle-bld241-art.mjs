import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

export const REGIONS = {
  timetable: [0, 0, 128, 128], route: [128, 0, 128, 128],
  number05A: [0, 128, 64, 40], number05B: [64, 128, 64, 40],
  number06A: [128, 128, 64, 40], number06B: [192, 128, 64, 40],
  ticket: [0, 168, 64, 40], staff: [64, 168, 64, 40],
  waiting: [128, 168, 64, 40], entrance: [192, 168, 64, 40],
  train: [0, 208, 128, 48], open: [128, 208, 64, 48], recycle: [192, 208, 64, 48],
};

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const names = ['철도 종착역사', '철도 종착역사', '선상역사', '선상역사'];
  const subs = ['TERMINAL STATION · 01', 'TERMINAL STATION · 02', 'OVERBRIDGE STATION · 01', 'OVERBRIDGE STATION · 02'];
  const signs = names.map((name, i) => {
    const y = i * 64, bg = i % 2 ? '#20544b' : '#234b36';
    return `<g transform="translate(0 ${y})"><rect width="512" height="64" fill="${bg}"/>
      <rect x="3" y="3" width="506" height="58" rx="3" fill="none" stroke="#e9ca7d" stroke-width="2"/>
      <text x="256" y="40" font-size="37" font-weight="bold" fill="#fff1cc" text-anchor="middle">${name}</text>
      <text x="256" y="56" font-size="10" letter-spacing="2" fill="#e5d09d" text-anchor="middle">${subs[i]}</text></g>`;
  }).join('');
  const cell = (x, y, w, h, text, size = 15, bg = '#f7e6bb', fg = '#214c3e') =>
    `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="${bg}"/>
      <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="2" fill="none" stroke="#bd985e"/>
      <text x="${w / 2}" y="${h / 2 + size * .34}" text-anchor="middle" font-size="${size}" font-weight="bold" fill="${fg}">${text}</text></g>`;
  const art = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei, sans-serif">
    <rect width="256" height="256" fill="#f8edce"/>
    <rect x="3" y="3" width="122" height="122" rx="4" fill="#ffefc6" stroke="#245645" stroke-width="3"/>
    <rect x="5" y="5" width="118" height="25" fill="#245645"/>
    <text x="64" y="23" fill="#fff3d1" text-anchor="middle" font-size="17" font-weight="bold">열차 시간표</text>
    <text x="14" y="47" font-size="12" fill="#766040">출발　　도착</text>
    <path d="M12 53H116 M12 75H116 M12 97H116 M12 118H116" stroke="#b8b591"/>
    <g font-size="13" fill="#254f41"><text x="14" y="69">09:10　푸른역</text><text x="14" y="91">10:30　마을역</text><text x="14" y="113">12:00　숲길역</text></g>
    <rect x="131" y="3" width="122" height="122" rx="4" fill="#f5e4bd" stroke="#245645" stroke-width="3"/>
    <rect x="133" y="5" width="118" height="25" fill="#245645"/>
    <text x="192" y="23" fill="#fff3d1" text-anchor="middle" font-size="17" font-weight="bold">우리 동네 노선</text>
    <path d="M147 105V70L174 49H237" fill="none" stroke="#c2793d" stroke-width="5"/>
    <g fill="#fff2c9" stroke="#245645" stroke-width="3"><circle cx="147" cy="105" r="6"/><circle cx="147" cy="76" r="6"/><circle cx="174" cy="49" r="6"/><circle cx="211" cy="49" r="6"/></g>
    <g fill="#244d3e" font-size="11"><text x="159" y="110">마을역</text><text x="159" y="81">숲길역</text><text x="172" y="68">푸른역</text><text x="210" y="68">종착역</text></g>
    ${['05-1', '05-2', '06-1', '06-2'].map((t, i) => cell(i * 64, 128, 64, 40, t, 23, '#204d40', '#ffecc0')).join('')}
    ${['매표소', '직원 출입', '대합실', '출입구'].map((t, i) => cell(i * 64, 168, 64, 40, t, i === 1 ? 12 : 16)).join('')}
    <rect x="0" y="208" width="128" height="48" fill="#204d40"/>
    <rect x="46" y="215" width="36" height="27" rx="5" fill="#f5e6bd"/><rect x="52" y="220" width="24" height="10" rx="1" fill="#55917b"/>
    <circle cx="53" cy="237" r="3" fill="#244f40"/><circle cx="75" cy="237" r="3" fill="#244f40"/>
    <path d="M52 244L48 249 M76 244L80 249 M47 250H81" stroke="#f5e6bd" stroke-width="2"/>
    ${cell(128, 208, 64, 48, '운행중', 16, '#e8d093')}${cell(192, 208, 64, 48, '재활용', 15, '#dce2b6')}
    </g></svg>`;
  // A nearly uniform slate finish keeps the original dark blue-grey roof colour.
  // Fine joints remain visible close up without turning the whole roof into blocks.
  const slateJoints = Array.from({ length: 8 }, (_, row) => {
    const y = row * 16, offset = row % 2 ? 8 : 0;
    return `<path d="M0 ${y}H128"/>` + Array.from({ length: 9 }, (_, i) =>
      `<path d="M${i * 16 + offset} ${y}v16"/>`).join('');
  }).join('');
  cached = await Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei, sans-serif">${signs}</g></svg>`, 512, 256),
    drawing(art, 256, 256),
    woodTexture('oak', { size: 128, seed: 241, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#f9faf7"/><g fill="none" stroke="#e9ede9" stroke-width=".7">${slateJoints}</g></svg>`, 128, 128),
    brickTexture(P.sand, { size: 128, rows: 7, mortar: P.cream, seed: 241 }),
  ]);
  return cached;
}
