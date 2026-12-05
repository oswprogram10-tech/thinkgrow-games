import { drawing, woodTexture, roofTexture } from '../../style.mjs';

// Every GLB embeds the same five small textures; only atlas coordinates vary.
export const SIGNS = {
  thaiA: [0, 0, 256, 128], thaiB: [256, 0, 256, 128],
  vietA: [0, 128, 256, 128], vietB: [256, 128, 256, 128],
};
export const LABELS = {
  open: [0, 0, 128, 48], numberA: [128, 0, 64, 48], numberB: [192, 0, 64, 48],
  hours: [0, 48, 128, 48], rear: [128, 48, 128, 48],
  thaiMenu: [0, 96, 128, 128], vietMenu: [128, 96, 128, 128],
  recycle: [0, 224, 64, 32], kitchen: [64, 224, 64, 32], roof: [128, 224, 128, 32],
};
export const DISPLAYS = {
  thai: [0, 0, 128, 128], viet: [128, 0, 128, 128],
  curtain: [0, 128, 128, 128], dining: [128, 128, 128, 128],
};

const font = 'font-family="WenQuanYi Zen Hei, sans-serif"';
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;

function shopSign(x, y, thai, big) {
  const bg = thai ? (big ? '#6d4332' : '#275b4e') : (big ? '#234e5a' : '#306858');
  const name = thai ? '태국요리점' : '베트남요리점';
  const sub = thai ? (big ? '팟타이 · 똠얌꿍' : '향긋한 태국의 맛') : (big ? '쌀국수 · 반미' : '따뜻한 쌀국수');
  return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${bg}"/>
    <rect x="5" y="5" width="246" height="118" rx="4" fill="none" stroke="#ceb070" stroke-width="2"/>
    <path d="M17 51H54V78Q35 89 17 78Z" fill="#f2ead6"/><path d="M54 56H62V71H54" fill="none" stroke="#f2ead6" stroke-width="4"/>
    <path d="M24 42V32M35 42V28M46 42V33" stroke="#f0dea0" stroke-width="3"/>
    <text x="153" y="67" text-anchor="middle" ${font} font-weight="bold" font-size="${thai ? 32 : 29}" fill="#f8f4e8">${name}</text>
    <path d="M77 80H233" stroke="#ceb070" stroke-width="1.5"/>
    <text x="152" y="103" text-anchor="middle" ${font} font-size="15" fill="#f0dea0">${sub}</text></g>`;
}

function menu(x, thai) {
  return `<g transform="translate(${x} 96)"><rect width="128" height="128" fill="${thai ? '#31554a' : '#2a5560'}"/>
    <rect x="4" y="4" width="120" height="120" rx="3" fill="none" stroke="#ceb070" stroke-width="2"/>
    <text x="64" y="24" text-anchor="middle" ${font} font-size="17" fill="#f2ead6">오늘의 메뉴</text>
    <ellipse cx="64" cy="47" rx="27" ry="8" fill="#f0dea0"/><path d="M37 47Q42 70 64 70Q86 70 91 47" fill="#f2ead6"/>
    <path d="M48 42Q56 34 61 43T80 40" fill="none" stroke="${thai ? '#c57546' : '#6a9857'}" stroke-width="5"/>
    <path d="M80 30L91 56M86 29L97 55" stroke="#ceb070" stroke-width="2"/>
    <text x="64" y="90" text-anchor="middle" ${font} font-size="15" fill="#f2ead6">${thai ? '팟타이 8,000' : '쌀국수 8,000'}</text>
    <text x="64" y="111" text-anchor="middle" ${font} font-size="13" fill="#f0dea0">${thai ? '똠얌꿍 · 카레' : '반미 · 월남쌈'}</text></g>`;
}

function display(x, y, kind) {
  const bg = '#9fcfc5';
  let contents;
  if (kind === 'curtain') contents = `<path d="M4 0H25L20 102L4 117ZM124 0H103L108 102L124 117Z" fill="#f2ead6"/>
    <path d="M12 0L10 106M21 0L16 104M116 0L118 106M107 0L112 104" stroke="#d8c99e" stroke-width="2"/>
    <rect x="47" y="102" width="34" height="9" fill="#b78b58"/><path d="M64 102V78M64 92L51 84M64 86L77 74" stroke="#507747" stroke-width="4"/>`;
  else if (kind === 'dining') contents = `<path d="M14 0H29L24 74H14ZM114 0H99L104 74H114Z" fill="#f2ead6"/>
    <path d="M64 0V30" stroke="#6e7869" stroke-width="2"/><path d="M46 44L54 30H74L82 44Z" fill="#efcf83"/>
    <rect x="26" y="95" width="76" height="6" fill="#ae8051"/><path d="M36 101V124M92 101V124" stroke="#8e7659" stroke-width="4"/>
    <ellipse cx="45" cy="92" rx="11" ry="3" fill="#f8f4e8"/><ellipse cx="83" cy="92" rx="11" ry="3" fill="#f8f4e8"/>
    <rect x="60" y="76" width="8" height="17" fill="#b97b4c"/><path d="M64 76V62M64 70L56 64M64 67L71 60" stroke="#50804d" stroke-width="3"/>`;
  else contents = `<path d="M9 0H22L18 76H9ZM119 0H106L110 76H119Z" fill="#eee3bf"/>
    <rect x="9" y="102" width="110" height="7" fill="#ae8051"/>
    <path d="M24 85H65Q62 101 44 101Q28 101 24 85Z" fill="#f2ead6"/><ellipse cx="44" cy="85" rx="20" ry="5" fill="#e3bf73"/>
    <path d="M29 83Q37 74 42 83T59 81" fill="none" stroke="${kind === 'thai' ? '#b7653d' : '#689651'}" stroke-width="3"/>
    <path d="M33 78L56 90M51 74L39 91" stroke="#f2ead6" stroke-width="2"/>
    <path d="M68 97H100L96 88H72Z" fill="#f2ead6"/><ellipse cx="83" cy="87" rx="14" ry="5" fill="${kind === 'thai' ? '#c68e4e' : '#e5c884'}"/>
    <rect x="90" y="58" width="13" height="22" rx="2" fill="#b17b45"/><rect x="94" y="51" width="5" height="8" fill="#f2ead6"/>
    <path d="M19 48H108" stroke="#dbd6b4" stroke-width="3"/>
    <path d="M35 45V31M30 31H40M68 45V33M62 33H74" stroke="#f2ead6" stroke-width="4"/>
    <path d="M80 76L85 63L90 76" fill="none" stroke="${kind === 'thai' ? '#b94f35' : '#457b48'}" stroke-width="4"/>`;
  return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="${bg}"/>${contents}</g>`;
}

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const signs = shopSign(0, 0, true, false) + shopSign(256, 0, true, true)
    + shopSign(0, 128, false, false) + shopSign(256, 128, false, true);
  const labels = `<rect width="256" height="256" fill="#f2ead6"/>
    <rect width="128" height="48" rx="5" fill="#275b4e"/><text x="64" y="33" text-anchor="middle" ${font} font-size="27" fill="#f8f4e8">영업중</text>
    <rect x="128" width="128" height="48" fill="#285361"/><text x="160" y="31" text-anchor="middle" ${font} font-size="19" fill="#f2ead6">18-1</text><text x="224" y="31" text-anchor="middle" ${font} font-size="19" fill="#f2ead6">18-2</text>
    <text x="64" y="68" text-anchor="middle" ${font} font-size="15" fill="#31554a">매일 11:00–21:00</text><text x="64" y="87" text-anchor="middle" ${font} font-size="12" fill="#7b603e">포장 가능합니다</text>
    <rect x="128" y="48" width="128" height="48" fill="#285361"/><text x="192" y="78" text-anchor="middle" ${font} font-size="21" fill="#f2ead6">주방 · 배달</text>
    ${menu(0, true)}${menu(128, false)}
    <rect y="224" width="64" height="32" fill="#31554a"/><text x="32" y="246" text-anchor="middle" ${font} font-size="15" fill="#f2ead6">분리수거</text>
    <text x="96" y="246" text-anchor="middle" ${font} font-size="15" fill="#31554a">신선한 맛</text>
    <rect x="128" y="224" width="128" height="32" fill="#285361"/><text x="192" y="246" text-anchor="middle" ${font} font-size="15" fill="#f2ead6">옥상 출입</text>`;
  const displays = display(0, 0, 'thai') + display(128, 0, 'viet')
    + display(0, 128, 'curtain') + display(128, 128, 'dining');
  cached = await Promise.all([
    drawing(svg(512, 256, signs), 512, 256),
    drawing(svg(256, 256, labels), 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
    roofTexture([109, 128, 134], { size: 256, rows: 10, seed: 218 }),
    drawing(svg(256, 256, displays), 256, 256),
  ]);
  return cached;
}
