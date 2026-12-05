import { PALETTE, drawing, roofTexture, woodTexture } from '../../style.mjs';

// Every restaurant uses the same five embedded images; signs and window scenes
// select their own atlas cell. Only the large signboard atlas exceeds 256 px.
export const SIGN = {
  frenchA: [0, 0, 256, 128], frenchB: [256, 0, 256, 128],
  indianA: [0, 128, 256, 128], indianB: [256, 128, 256, 128],
};
export const LABEL = {
  open: [0, 0, 96, 48], hours: [96, 0, 96, 48], service: [192, 0, 64, 48],
  frenchA: [0, 48, 64, 48], frenchB: [64, 48, 64, 48],
  indianA: [128, 48, 64, 48], indianB: [192, 48, 64, 48],
  recycle: [0, 96, 64, 32], reserve: [64, 96, 64, 32],
  bread: [128, 96, 64, 32], spice: [192, 96, 64, 32],
  frenchMenu: [0, 128, 128, 128], indianMenu: [128, 128, 128, 128],
};
export const DISPLAY = {
  frenchA: [0, 0, 128, 128], frenchB: [128, 0, 128, 128],
  indianA: [0, 128, 128, 128], indianB: [128, 128, 128, 128],
};

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
const text = (x, y, size, value, fill = '#f2ead6') =>
  `<text x="${x}" y="${y}" ${font} font-size="${size}" fill="${fill}">${value}</text>`;
const svg = (body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;

function signPanel(key, name, subtitle, bg) {
  const [x, y] = SIGN[key];
  // The originals' steaming cup emblem remains beside the restaurant's subtitle.
  return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${bg}"/>
    <rect x="5" y="5" width="246" height="118" rx="3" fill="none" stroke="#ceb070" stroke-width="2"/>
    <g font-weight="bold">${text(128, 56, 31, name)}</g>
    <path d="M22 85h27l-3 20H25Z M48 89h8v11h-9" fill="#f2ead6"/>
    <path d="M29 79v-8m10 8V68" stroke="#f2ead6" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M68 73h165" stroke="#ceb070" stroke-width="1"/>
    ${text(150, 100, 12, subtitle, '#f0dea0')}</g>`;
}

function labelPanel(key, lines, bg = '#f2ead6', ink = '#3c5a50') {
  const [x, y, w, h] = LABEL[key];
  return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="${bg}"/>
    <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="2" fill="none" stroke="${ink}" stroke-width="1"/>
    ${lines.map((s, i) => text(w / 2, h * (i + 1) / (lines.length + 1) + (lines.length > 1 ? 4 : 7),
      lines.length > 1 ? 12 : (w < 70 ? 18 : 24), s, ink)).join('')}</g>`;
}

function menu(key, indian) {
  const [x, y] = LABEL[key], bg = indian ? '#6d4937' : '#355c52';
  return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="${bg}"/>
    <rect x="4" y="4" width="120" height="120" rx="2" fill="none" stroke="#ceb070" stroke-width="2"/>
    ${text(64, 25, 18, '오늘의 요리')}${text(64, 53, 14, indian ? '커리 · 난' : '수프 · 키슈')}
    ${text(64, 78, 14, indian ? '탄두리 · 라씨' : '빵 · 비스트로')}
    <path d="M19 93h90" stroke="#ceb070"/>
    ${text(64, 113, 11, indian ? '향긋한 한 끼' : '따뜻한 프랑스 식탁')}</g>`;
}

function windowScene(key, indian, upper) {
  const [x, y] = DISPLAY[key], accent = indian ? '#ba8855' : '#d1b18c';
  const curtains = upper ? '#e6d4ad' : '#f2e4be';
  // Flat original jade is the entire background. The quiet interior is drawn
  // behind it, without reflected streaks, noise, transparency, or extra panes.
  let scene = `<rect width="128" height="128" fill="#9fcfc5"/>
    <path d="M2 2h13l-3 91H2m124-89h-13l3 91h10" fill="${curtains}"/>
    <path d="M7 8v74m114-74v74" stroke="#d5caa7" stroke-width="2"/>
    <path d="M33 1v21m62-21v21" stroke="#617f70" stroke-width="2"/>
    <path d="M25 29l8-10 8 10zm62 0 8-10 8 10z" fill="#f0dea0"/>
    <rect x="15" y="105" width="98" height="5" fill="${accent}"/>
    <path d="M27 109v19m74-19v19" stroke="#8c795c" stroke-width="4"/>`;
  if (indian) {
    for (let i = 0; i < 3; i++) {
      const xx = 23 + i * 31;
      scene += `<path d="M${xx} 86h23v10q-11 12-23 0z" fill="${i === 1 ? '#c29c54' : '#d6bb78'}"/>
        <ellipse cx="${xx + 11.5}" cy="86" rx="11.5" ry="3" fill="${['#ca9b56', '#a8b974', '#ceaa69'][i]}"/>
        <path d="M${xx + 7} 80q-4-5 0-10m7 10q-4-5 0-10" fill="none" stroke="#dce4c5" stroke-width="1.5"/>`;
    }
    scene += '<rect x="21" y="44" width="19" height="20" rx="2" fill="#c7a86c"/><rect x="19" y="40" width="23" height="5" fill="#637c62"/><rect x="47" y="48" width="15" height="16" rx="2" fill="#c29b6f"/><rect x="45" y="44" width="19" height="5" fill="#637c62"/><rect x="72" y="45" width="32" height="19" fill="#e6d5aa"/><path d="M77 50h22m-22 5h16" stroke="#a58b5e" stroke-width="2"/><rect x="18" y="64" width="91" height="4" fill="#b3966b"/>';
  } else {
    scene += '<path d="M22 99V79h7v20m4 0V74h7v25m5 0V82h7v17" fill="#587f68"/><path d="M24 79v-8m11 3V65m12 17v-8" stroke="#587f68" stroke-width="4"/><path d="M22 89h7m4-4h7m5 7h7" stroke="#e7dbb2" stroke-width="4"/><ellipse cx="84" cy="99" rx="21" ry="4" fill="#eee3c5"/><path d="M67 95l22-15q9-4 12 4L79 99Z" fill="#d5b078"/><path d="M79 88l4 4m3-8 4 4m3-8 4 4" stroke="#f0d7a1" stroke-width="2"/><rect x="24" y="43" width="31" height="18" fill="#e6d5aa"/><path d="M29 49h21m-21 6h15" stroke="#a38b67" stroke-width="2"/><rect x="73" y="47" width="28" height="14" fill="#c1b999"/><path d="M87 47V37m0 6-7-5m7 0 7-5" stroke="#6e966d" stroke-width="3"/>';
  }
  return `<g transform="translate(${x} ${y})">${scene}</g>`;
}

let shared;
export function bundleTextures() {
  shared ??= makeTextures();
  return shared;
}

async function makeTextures() {
  const signs = signPanel('frenchA', '프랑스요리점', '골목의 작은 비스트로', '#356454') +
    signPanel('frenchB', '프랑스요리점', '프랑스 가정식 · 예약', '#3b526e') +
    signPanel('indianA', '인도요리점', '커리 · 난 · 향신료', '#466548') +
    signPanel('indianB', '인도요리점', '탄두리 · 커리 · 라씨', '#784a36');
  const labels = labelPanel('open', ['영업중'], '#356454', '#f2ead6') +
    labelPanel('hours', ['점심 · 저녁', '11:30 — 21:00']) +
    labelPanel('service', ['주방', '출입문']) +
    ['21-4', '21-6', '23-1', '23-3'].map((value, i) =>
      labelPanel(['frenchA', 'frenchB', 'indianA', 'indianB'][i], [value], '#3b526e', '#f2ead6')).join('') +
    labelPanel('recycle', ['분리수거']) + labelPanel('reserve', ['예약석']) +
    labelPanel('bread', ['오늘의 빵']) + labelPanel('spice', ['향신료']) +
    menu('frenchMenu', false) + menu('indianMenu', true);
  const displays = windowScene('frenchA', false, false) + windowScene('frenchB', false, true) +
    windowScene('indianA', true, false) + windowScene('indianB', true, true);
  // Compensate for the recipe's dark shingle edges while retaining original slate.
  const slate = PALETTE.navy.map((v, i) => v * [1.174, 1.143, .971][i]);
  return [
    await drawing(svg(signs, 512, 256), 512, 256),
    await drawing(svg(labels, 256, 256), 256, 256),
    await woodTexture('oak', { size: 128, seed: 217, marks: false }),
    await roofTexture(slate, { size: 128, rows: 5, seed: 217 }),
    await drawing(svg(displays, 256, 256), 256, 256),
  ];
}
