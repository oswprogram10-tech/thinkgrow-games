import sharp from 'sharp';
import { PALETTE, brickTexture, drawing, roofTexture, woodTexture } from '../../style.mjs';

export const SIGNS = {
  recordA: [0, 0, 256, 112], recordB: [256, 0, 256, 112],
  toyA: [0, 112, 256, 112], toyB: [256, 112, 256, 112],
};
export const LABELS = {
  open: [0, 0, 128, 32], numberA: [128, 0, 64, 32], numberB: [192, 0, 64, 32],
  recordMenu: [0, 32, 128, 96], toyMenu: [128, 32, 128, 96],
  delivery: [0, 128, 128, 32], upstairs: [128, 128, 128, 32],
  recycle: [0, 160, 64, 48], paper: [64, 160, 64, 48],
  records: [128, 160, 128, 32], toys: [128, 192, 128, 32],
  poster: [0, 208, 128, 48], hours: [128, 224, 128, 32],
};
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
const text = (x, y, value, size, fill = '#ffefc7') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}">${value}</text>`.replace('font-size=', `fill="${fill}" font-size=`);

function sign(x, y, title, sub, color, record) {
  const icon = record
    ? '<circle cx="29" cy="51" r="19" fill="#e5c48c"/><circle cx="29" cy="51" r="14" fill="#374c57"/><circle cx="29" cy="51" r="5" fill="#e4a477"/><circle cx="29" cy="51" r="1.5" fill="#fff0c9"/><path d="M42 28V15L53 12V25" fill="none" stroke="#ffe6b5" stroke-width="3"/>'
    : '<rect x="10" y="42" width="19" height="22" rx="2" fill="#e9c779"/><rect x="31" y="42" width="19" height="22" rx="2" fill="#a8c5b0"/><rect x="21" y="19" width="19" height="21" rx="2" fill="#e5ac98"/><path d="M17 53H22M38 48V59M34 54H44" stroke="#586d67" stroke-width="2"/>';
  return `<g transform="translate(${x} ${y})"><rect width="256" height="112" fill="${color}"/><rect x="5" y="5" width="246" height="102" rx="3" fill="none" stroke="#dfbf84" stroke-width="2"/>${icon}${text(154, 24, record ? '우리 동네 레코드' : '놀이가 자라는 곳', 12)}${text(154, 66, title, record ? 38 : 33)}<path d="M65 77H239" stroke="#d5b684"/>${text(151, 97, sub, 12)}</g>`;
}

function labels() {
  let body = '<rect width="256" height="256" fill="#f1dfb8"/>';
  body += '<rect width="128" height="32" fill="#365e56"/>' + text(64, 23, '영업중 · OPEN', 18);
  body += '<rect x="128" width="64" height="32" fill="#365e56"/>' + text(160, 24, '11-7', 20);
  body += '<rect x="192" width="64" height="32" fill="#70546e"/>' + text(224, 24, '11-8', 20);
  for (const [x, title, lines, color] of [
    [0, '오늘의 음반', ['새 음반 · 중고 LP', '재즈 · 가요 · 클래식', '한 곡 쉬어 가요'], '#36566c'],
    [128, '오늘도 놀자!', ['블록 · 인형 · 기차', '상상 가득 장난감', '함께 놀면 즐거워요'], '#70546e'],
  ]) {
    body += `<rect x="${x + 3}" y="35" width="122" height="90" fill="${color}"/>` + text(x + 64, 58, title, 17);
    lines.forEach((line, i) => { body += text(x + 64, 79 + i * 17, line, 11); });
  }
  body += '<rect y="128" width="128" height="32" fill="#365e56"/>' + text(64, 150, '물품 출입구', 17);
  body += '<rect x="128" y="128" width="128" height="32" fill="#70546e"/>' + text(192, 150, '2층 · 작은 쉼터', 15);
  body += '<rect y="160" width="64" height="48" fill="#365e56"/>' + text(32, 182, '재활용', 12) + text(32, 199, 'RECYCLE', 9);
  body += '<rect x="64" y="160" width="64" height="48" fill="#86533f"/>' + text(96, 182, '종이', 14) + text(96, 199, 'PAPER', 9);
  body += '<rect x="128" y="160" width="128" height="32" fill="#36566c"/>' + text(192, 182, '새로 온 음반', 17);
  body += '<rect x="128" y="192" width="128" height="32" fill="#70546e"/>' + text(192, 214, '반가운 장난감', 16);
  body += '<rect y="208" width="128" height="48" fill="#e6bc78"/>' + text(64, 229, '동네 작은 음악회', 14, '#36566c') + text(64, 247, '토요일 오후 3시', 12, '#70546e');
  body += '<rect x="128" y="224" width="128" height="32" fill="#f1dfb8"/>' + text(192, 245, '10:00 — 20:00', 16, '#36566c');
  return drawing(svg(256, 256, body), 256, 256);
}

function displays() {
  const sleeve = (x, y, color, motif = 0) => `<g transform="translate(${x} ${y})"><rect width="30" height="33" fill="${color}"/><rect x="3" y="3" width="24" height="24" fill="#f3dfb6"/>${motif % 2 ? '<path d="M4 24L12 8L19 18L24 9L27 24Z" fill="#719b91"/>' : '<circle cx="15" cy="15" r="10" fill="#3e5664"/><circle cx="15" cy="15" r="3" fill="#dfaa75"/>'}<path d="M5 30H24" stroke="#665b57"/></g>`;
  let left = sleeve(8, 13, '#d9a17f') + sleeve(50, 22, '#b5a6c9', 1) + sleeve(89, 12, '#7aa5a0');
  left += '<path d="M6 53H122M6 113H122" stroke="#a78358" stroke-width="5"/>' + sleeve(10, 76, '#7e9fb1', 1) + sleeve(50, 74, '#d7b568') + sleeve(88, 78, '#d09d9f', 1);
  let right = '<rect x="14" y="17" width="31" height="61" rx="2" fill="#4e6568"/><circle cx="30" cy="58" r="12" fill="#303e48"/><circle cx="30" cy="58" r="5" fill="#a5c8c1"/><circle cx="30" cy="30" r="6" fill="#e4cc9c"/><rect x="58" y="55" width="58" height="28" rx="2" fill="#b98d66"/><path d="M62 59H112V77H62Z" fill="#e7cc98"/><ellipse cx="84" cy="66" rx="17" ry="8" fill="#354954"/><ellipse cx="84" cy="65" rx="5" ry="2" fill="#d7ad73"/><path d="M108 60L101 70H96" fill="none" stroke="#5d6663" stroke-width="3"/><path d="M9 89H121" stroke="#a78358" stroke-width="5"/>';
  right += sleeve(20, 94, '#dfb47f') + sleeve(62, 94, '#9fa6c0', 1);
  const bear = '<circle cx="35" cy="27" r="9" fill="#c99669"/><circle cx="64" cy="27" r="9" fill="#c99669"/><ellipse cx="50" cy="70" rx="22" ry="28" fill="#d8ab78"/><circle cx="50" cy="41" r="23" fill="#d8ab78"/><ellipse cx="50" cy="50" rx="13" ry="10" fill="#efd4a2"/><circle cx="42" cy="39" r="2.5" fill="#48535a"/><circle cx="58" cy="39" r="2.5" fill="#48535a"/><path d="M47 47L53 47L50 51Z" fill="#48535a"/><ellipse cx="27" cy="72" rx="8" ry="15" fill="#c99669"/><ellipse cx="73" cy="72" rx="8" ry="15" fill="#c99669"/><ellipse cx="37" cy="96" rx="12" ry="9" fill="#c99669"/><ellipse cx="63" cy="96" rx="12" ry="9" fill="#c99669"/><path d="M39 62L50 66L61 62V73L50 68L39 73Z" fill="#a8798c"/>';
  let toysLeft = bear + '<rect x="85" y="63" width="29" height="23" rx="2" fill="#ddae78"/><rect x="90" y="42" width="20" height="19" rx="2" fill="#b4a5c7"/><path d="M88 75H110M100 46V57" stroke="#f4e1ba" stroke-width="3"/><path d="M8 111H121" stroke="#a78358" stroke-width="5"/>';
  let toysRight = '<path d="M10 108H119M11 58H119" stroke="#a78358" stroke-width="5"/><rect x="16" y="82" width="51" height="18" rx="3" fill="#c88972"/><rect x="20" y="67" width="23" height="24" fill="#83aca6"/><rect x="24" y="71" width="15" height="13" fill="#e9dcbb"/><rect x="47" y="74" width="14" height="10" fill="#d5b36a"/><circle cx="29" cy="101" r="8" fill="#4c5f67"/><circle cx="56" cy="101" r="8" fill="#4c5f67"/><rect x="79" y="84" width="31" height="16" rx="2" fill="#a69fc0"/><circle cx="85" cy="101" r="7" fill="#4c5f67"/><circle cx="105" cy="101" r="7" fill="#4c5f67"/><path d="M68 96H78" stroke="#d5b36a" stroke-width="3"/>';
  for (let i = 0; i < 3; i++) toysRight += `<rect x="${18 + i * 33}" y="${25 - i % 2 * 8}" width="25" height="27" rx="2" fill="${['#e4bc76', '#b5a5c6', '#ce9987'][i]}"/>` + text(30 + i * 33, 45 - i % 2 * 8, ['가', '나', '다'][i], 19, '#526a6a');
  return drawing(svg(256, 256, '<rect width="256" height="256" fill="#9fcfc5"/>'
    + `<g>${left}</g><g transform="translate(128 0)">${right}</g><g transform="translate(0 128)">${toysLeft}</g><g transform="translate(128 128)">${toysRight}</g>`), 256, 256);
}

let cached;
export function bundleTextures() {
  cached ??= (async () => {
    const slate = await roofTexture(PALETTE.white, { size: 256, rows: 7, seed: 201 });
    return [
      await drawing(svg(512, 224,
        sign(0, 0, '음반가게', 'LP · CD · 음악이 있는 하루', '#365e56', true)
        + sign(256, 0, '음반가게', '새 음반 · 중고 LP · 감상실', '#36566c', true)
        + sign(0, 112, '장난감가게', '블록 · 인형 · 작은 상상', '#4c7967', false)
        + sign(256, 112, '장난감가게', '기차 · 인형 · 우리 동네 놀이터', '#70546e', false)), 512, 224),
      await labels(),
      await woodTexture('oak', { size: 128, marks: false, seed: 201 }),
      { ...slate, data: await sharp(slate.data).linear(0.24, 255 * 0.76).jpeg({ quality: 88 }).toBuffer() },
      await displays(),
      await brickTexture(PALETTE.sand, { size: 128, rows: 8, mortar: PALETTE.cream, seed: 201 }),
    ];
  })();
  return cached;
}
