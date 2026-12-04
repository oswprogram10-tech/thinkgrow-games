import { PALETTE, WOODS, drawing, woodTexture, roofTexture } from '../../style.mjs';

// Identical atlases and surface recipes are used by all four members of the bundle.
export const REGIONS = {
  ecoA: [0, 0, 256, 128], ecoB: [256, 0, 256, 128],
  wetA: [0, 128, 256, 128], wetB: [256, 128, 256, 128],
  map: [0, 0, 128, 128], information: [128, 0, 128, 128],
  open: [0, 128, 64, 32], addressA: [64, 128, 64, 32],
  addressB: [128, 128, 64, 32], recycle: [192, 128, 64, 32],
  ecoDisplay: [0, 160, 128, 96], wetDisplay: [128, 160, 128, 96],
};

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const font = 'font-family="WenQuanYi Zen Hei"';

function sign(x, y, wet, B) {
  const bg = wet ? (B ? '#304d69' : '#31636d') : (B ? '#83533b' : '#386657');
  const icon = wet
    ? `<path d="M20 85Q38 70 66 84M20 97Q38 82 66 96" fill="none" stroke="${C.sky}" stroke-width="4"/><path d="M42 81V31M34 78V45M51 81V39" stroke="${C.sage}" stroke-width="3"/><path d="M42 30L46 43M34 43L29 55M51 36L56 49" stroke="${C.butter}" stroke-width="5"/><path d="M24 36Q30 28 38 34L34 38Z" fill="${C.ivory}"/>`
    : `<path d="M23 75Q14 29 65 24Q70 67 23 75Z" fill="${C.sage}"/><path d="M21 84L56 36M35 65L31 47M41 56L59 54" fill="none" stroke="${C.ivory}" stroke-width="3"/>`;
  return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${bg}"/><rect x="4" y="4" width="248" height="120" rx="6" fill="none" stroke="${C.brass}" stroke-width="2"/>${icon}<text x="159" y="57" text-anchor="middle" ${font} font-size="${wet ? 23 : 26}" fill="${C.ivory}">${wet ? '습지방문자센터' : '생태탐방센터'}</text><path d="M83 71H241" stroke="${C.brass}" stroke-width="1"/><text x="159" y="94" text-anchor="middle" ${font} font-size="12" fill="${C.butter}">${wet ? (B ? '물새 관찰 · 습지 배움터' : '갈대숲 · 생명 이야기') : (B ? '숲 해설 · 자연 배움터' : '숲길 안내 · 자연 관찰')}</text></g>`;
}

function smallLabel(x, text, bg) {
  return `<rect x="${x + 1}" y="129" width="62" height="30" rx="3" fill="${bg}"/><text x="${x + 32}" y="151" text-anchor="middle" ${font} font-size="${text === '분리수거' ? 12 : 16}" fill="${C.ivory}">${text}</text>`;
}

let cached;
export function bundleTextures() {
  return cached ??= makeTextures();
}

async function makeTextures() {
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${sign(0, 0, false, false)}${sign(256, 0, false, true)}${sign(0, 128, true, false)}${sign(256, 128, true, true)}</svg>`, 512, 256);
  const details = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.cream}"/>
    <rect x="3" y="3" width="122" height="122" rx="4" fill="${C.mint}"/>
    <text x="64" y="20" text-anchor="middle" ${font} font-size="13" fill="#315951">생태 탐방길</text>
    <path d="M22 109C20 73 85 105 89 74S45 58 53 29" fill="none" stroke="${C.ivory}" stroke-width="12"/>
    <path d="M21 111C22 73 85 105 89 74S45 58 53 29" fill="none" stroke="${C.brass}" stroke-width="2" stroke-dasharray="4 3"/>
    <path d="M11 60Q29 42 35 67Q22 78 11 60M80 40Q94 21 110 39Q101 52 80 40M89 105Q103 87 116 102Q110 116 89 105" fill="${C.sage}"/>
    <circle cx="28" cy="101" r="5" fill="#9b5e48"/><text x="35" y="118" ${font} font-size="8" fill="#315951">현위치</text>
    <rect x="131" y="3" width="122" height="122" rx="4" fill="${C.ivory}"/>
    <text x="192" y="25" text-anchor="middle" ${font} font-size="16" fill="#315951">탐방 안내</text>
    <path d="M142 35H242" stroke="${C.brass}" stroke-width="2"/>
    <text x="192" y="52" text-anchor="middle" ${font} font-size="11" fill="#445568">09:00 - 18:00</text>
    <text x="192" y="72" text-anchor="middle" ${font} font-size="11" fill="#445568">해설 · 관찰 · 체험</text>
    <path d="M145 85H239M145 95H224M145 105H235" stroke="${C.sage}" stroke-width="3"/>
    ${smallLabel(0, '운영중', '#386657')}${smallLabel(64, '17-2', '#31636d')}${smallLabel(128, '17-3', '#83533b')}${smallLabel(192, '분리수거', '#536949')}
    <g transform="translate(0 160)"><rect width="128" height="96" fill="#9fcfc1"/>
      <path d="M7 6V89M121 6V89" stroke="${C.ivory}" stroke-width="8"/>
      <path d="M13 66H115M13 90H115" stroke="${hex(WOODS.oak.base)}" stroke-width="5"/>
      <rect x="20" y="24" width="31" height="35" fill="${C.cream}"/><path d="M35 53V32M35 42Q19 35 23 29Q36 29 35 42M35 45Q50 39 46 33Q35 34 35 45" fill="none" stroke="#47785c" stroke-width="3"/>
      <rect x="61" y="31" width="13" height="31" fill="${C.clay}"/><rect x="77" y="26" width="10" height="36" fill="${C.navy}"/><rect x="90" y="34" width="12" height="28" fill="${C.butter}"/>
      <rect x="20" y="74" width="46" height="12" fill="${C.sky}"/><rect x="76" y="73" width="22" height="13" fill="${C.sage}"/>
    </g>
    <g transform="translate(128 160)"><rect width="128" height="96" fill="#9fcfc1"/>
      <path d="M7 5V90M121 5V90" stroke="${C.ivory}" stroke-width="8"/>
      <path d="M12 86H116" stroke="${hex(WOODS.oak.base)}" stroke-width="5"/>
      <rect x="18" y="20" width="52" height="55" fill="${C.cream}"/><path d="M26 64Q42 53 63 64M28 71Q45 59 64 70" fill="none" stroke="${C.teal}" stroke-width="3"/>
      <path d="M44 60V39Q44 33 53 32M44 46Q29 42 31 50L44 53M43 52L60 53" fill="${C.ivory}" stroke="#536a70" stroke-width="2"/>
      <rect x="84" y="62" width="22" height="22" fill="${C.clay}"/><path d="M93 64V24M100 64V35M87 64V34" stroke="#527957" stroke-width="3"/><path d="M92 25L96 34M86 33L82 42M100 32L104 43" stroke="${C.butter}" stroke-width="4"/>
    </g>
  </svg>`, 256, 256);
  const roofColor = mix(PALETTE.charcoal, PALETTE.teal, .35).map(v => v * 1.1);
  return [signs, details, await woodTexture('oak', { size: 128, marks: false }),
    await roofTexture(roofColor, { size: 128, rows: 6, seed: 204 })];
}
