import { PALETTE as P, drawing, roofTexture, woodTexture, tileTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
const rgb = c => `rgb(${c.map(Math.round).join(',')})`;
const svg = (body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
const cream = rgb(P.cream), brass = rgb(P.brass);

export const LABELS = {
  address02A: [0, 0, 128, 40], address02B: [128, 0, 128, 40],
  address03A: [0, 40, 128, 40], address03B: [128, 40, 128, 40],
  open: [0, 80, 128, 40], hours: [128, 80, 128, 40],
  clothes: [0, 120, 128, 64], appliances: [128, 120, 128, 64],
  rear: [0, 184, 128, 40], recycling: [128, 184, 128, 40],
  return: [0, 224, 128, 32], care: [128, 224, 128, 32],
};

function small(key, lines, bg = cream, ink = '#315e54') {
  const [x, y, w, h] = LABELS[key];
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}"/>` +
    `<rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="3" fill="none" stroke="${ink}" stroke-width="1.5"/>` +
    lines.map((text, i) => `<text x="${x + w / 2}" y="${y + h * (i + 1) / (lines.length + 1) + 5}" ${font} font-size="${lines.length > 1 ? 17 : 23}" fill="${ink}">${text}</text>`).join('');
}

function sign(i, title, subtitle, color, clothes) {
  const x = i % 2 * 256, y = Math.floor(i / 2) * 128;
  const icon = clothes
    ? `<path d="M${x + 40} ${y + 43}q0 -11 9 -11t9 9q0 7 -9 10v6l-24 17h48l-24 -17" fill="none" stroke="${cream}" stroke-width="4" stroke-linejoin="round"/>`
    : `<rect x="${x + 25}" y="${y + 34}" width="46" height="56" rx="5" fill="${cream}"/><circle cx="${x + 48}" cy="${y + 66}" r="14" fill="${color}"/><circle cx="${x + 48}" cy="${y + 66}" r="10" fill="${rgb(P.sky)}"/><path d="M${x + 31} ${y + 43}h14m7 0h10" stroke="${color}" stroke-width="4"/>`;
  return `<rect x="${x}" y="${y}" width="256" height="128" fill="${color}"/>` +
    `<rect x="${x + 5}" y="${y + 5}" width="246" height="118" rx="5" fill="none" stroke="${brass}" stroke-width="2.5"/>${icon}` +
    `<text x="${x + 164}" y="${y + 65}" ${font} font-weight="bold" font-size="33" fill="${cream}">${title}</text>` +
    `<text x="${x + 164}" y="${y + 94}" ${font} font-size="12" fill="${cream}">${subtitle}</text>`;
}

function clothesWindow(x, y, alternate) {
  let body = `<rect x="${x}" y="${y}" width="128" height="128" fill="#9fcfc5"/>`;
  body += `<path d="M${x + 10} ${y + 21}h108" stroke="#93784f" stroke-width="3"/><path d="M${x + 12} ${y + 107}h104" stroke="#deccad" stroke-width="5"/>`;
  const colors = alternate ? [P.lilac, P.sky, P.blush] : [P.blush, P.butter, P.peach];
  for (let i = 0; i < 3; i++) {
    const cx = x + 28 + i * 36, c = rgb(colors[i]);
    body += `<path d="M${cx} ${y + 21}v7m-11 9l11 -9 11 9" fill="none" stroke="#6d7061" stroke-width="1.8"/>`;
    if (alternate && i !== 1) {
      body += `<path d="M${cx - 7} ${y + 34}h14l6 18 -5 9 11 37h-38l11 -37 -5 -9z" fill="${c}"/><path d="M${cx - 9} ${y + 59}h18" stroke="${brass}" stroke-width="3"/>`;
    } else {
      body += `<path d="M${cx - 7} ${y + 35}h14l12 10 -7 11 -5 -5v43h-28v-43l-5 5 -7 -11z" fill="${c}"/><path d="M${cx} ${y + 39}v50m-8 -47l8 9 8 -9" fill="none" stroke="${cream}" stroke-width="2"/>`;
    }
    body += `<rect x="${cx - 3}" y="${y + 81}" width="7" height="11" rx="1" fill="${cream}"/>`;
  }
  return body;
}

function applianceWindow(x, y, alternate) {
  const a = rgb(alternate ? P.sky : P.cream), b = rgb(alternate ? P.lilac : P.mint);
  return `<rect x="${x}" y="${y}" width="128" height="128" fill="#9fcfc5"/>` +
    `<rect x="${x + 11}" y="${y + 27}" width="43" height="79" rx="3" fill="${a}"/><path d="M${x + 13} ${y + 57}h39m-7 -20v12m0 16v19" stroke="#7e9189" stroke-width="2"/>` +
    `<rect x="${x + 64}" y="${y + 55}" width="53" height="51" rx="3" fill="${b}"/><circle cx="${x + 90}" cy="${y + 84}" r="16" fill="#6e9395"/><circle cx="${x + 90}" cy="${y + 84}" r="11" fill="#b0d0e0"/><path d="M${x + 69} ${y + 62}h14m17 0h10" stroke="#526c73" stroke-width="3"/>` +
    `<rect x="${x + 10}" y="${y + 107}" width="109" height="5" fill="#deccad"/>` +
    `<rect x="${x + 70}" y="${y + 31}" width="34" height="19" rx="3" fill="${rgb(P.butter)}"/><rect x="${x + 74}" y="${y + 35}" width="22" height="11" fill="#5e7e83"/><circle cx="${x + 100}" cy="${y + 40}" r="2" fill="#586c70"/>`;
}

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(svg(
      sign(0, '의상대여점', '한복 · 정장 · 소중한 하루', '#315f55', true) +
      sign(1, '의상대여점', '예약 · 피팅 · 행사 의상', '#4e4770', true) +
      sign(2, '가전대여점', '생활 가전 · 편리한 대여', '#35576c', false) +
      sign(3, '가전대여점', '설치 · 점검 · 안심 대여', '#356768', false), 512, 256), 512, 256),
    drawing(svg(
      small('address02A', ['23-2'], '#315f55', cream) + small('address02B', ['23-2B'], '#4e4770', cream) +
      small('address03A', ['23-3'], '#35576c', cream) + small('address03B', ['23-3B'], '#356768', cream) +
      small('open', ['영업중'], '#315f55', cream) + small('hours', ['10:00–19:00']) +
      small('clothes', ['오늘의 의상', '한복 · 정장']) + small('appliances', ['생활 가전', '대여 · 상담']) +
      small('rear', ['직원 출입구']) + small('recycling', ['분리수거']) +
      small('return', ['반납 · 접수']) + small('care', ['설치 · 점검']), 256, 256), 256, 256),
    roofTexture(P.white, { size: 128, rows: 7, seed: 270 }),
    woodTexture('oak', { size: 128, marks: false, seed: 270 }),
    drawing(svg(clothesWindow(0, 0, false) + clothesWindow(128, 0, true) +
      applianceWindow(0, 128, false) + applianceWindow(128, 128, true), 256, 256), 256, 256),
    tileTexture(P.cream, { size: 128, count: 4, grout: P.sand, seed: 270 }),
  ]);
}
