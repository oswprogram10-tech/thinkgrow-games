import sharp from 'sharp';
import { PALETTE, brickTexture, drawing, roofTexture, woodTexture } from '../../style.mjs';

export const SIGN_REGIONS = {
  artA: [0, 0, 256, 112], artB: [256, 0, 256, 112],
  musicA: [0, 112, 256, 112], musicB: [256, 112, 256, 112],
};
export const LABEL_REGIONS = {
  open: [0, 0, 128, 32], numberA: [128, 0, 64, 32], numberB: [192, 0, 64, 32],
  artMenu: [0, 32, 128, 96], musicMenu: [128, 32, 128, 96],
  delivery: [0, 128, 128, 32], academy: [128, 128, 128, 32],
  recycle: [0, 160, 64, 48], paper: [64, 160, 64, 48],
  artPoster: [128, 160, 128, 96],
};

const font = 'WenQuanYi Zen Hei, sans-serif';
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
const text = (x, y, value, size, fill, extra = '') =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${value}</text>`;

function sign(x, y, name, sub, bg, music) {
  const [brand, kind] = name.split(' ');
  const icon = music
    ? '<path d="M27 64V32L55 26V58M27 33L55 27" fill="none" stroke="#f4e6be" stroke-width="5"/><ellipse cx="20" cy="66" rx="9" ry="7" fill="#f4e6be"/><ellipse cx="48" cy="60" rx="9" ry="7" fill="#f4e6be"/>'
    : '<path d="M14 36L32 40L50 36V69L32 73L14 69Z" fill="#f4e6be"/><path d="M32 41V69" stroke="#a38d61" stroke-width="2"/><path d="M49 17L54 19L42 46L37 44Z" fill="#eab18b"/><path d="M37 43L42 46L35 54Z" fill="#e1b06a"/>';
  return `<g transform="translate(${x} ${y})"><rect width="256" height="112" fill="${bg}"/><rect x="5" y="5" width="246" height="102" rx="3" fill="none" stroke="#d9bd84" stroke-width="2"/>${icon}${text(153, 28, brand, 17, '#f4dfb5')}${text(153, 69, kind, 38, '#fff0cb', 'font-weight="bold"')}${text(150, 94, sub, 12, '#f4dfb5')}<path d="M75 77H234" stroke="#dfc58d" stroke-width="1"/></g>`;
}

async function slateCourses() {
  const t = await roofTexture(PALETTE.white, { size: 256, rows: 7, seed: 200 });
  // The slate colour comes from the material. Keep the shared shingle recipe's
  // pattern faint enough to preserve the original uninterrupted roof silhouette.
  return { ...t, data: await sharp(t.data).linear(0.28, 255 * 0.72).jpeg({ quality: 88 }).toBuffer() };
}

function labels() {
  let body = '<rect width="256" height="256" fill="#f4e5c4"/>';
  body += '<rect width="128" height="32" rx="3" fill="#436b5f"/>' + text(64, 23, '영업중 · OPEN', 18, '#fff0cb');
  body += '<rect x="128" width="64" height="32" fill="#3e5f75"/>' + text(160, 24, '11-5', 20, '#fff0cb');
  body += '<rect x="192" width="64" height="32" fill="#864e40"/>' + text(224, 24, '11-6', 20, '#fff0cb');
  for (const [x, title, lines, bg] of [
    [0, '오늘의 화방', ['수채화 · 스케치북', '붓 · 물감 · 종이', '그림 그리는 하루'], '#436b5f'],
    [128, '소리 가득한 날', ['기타 · 피아노', '악기 수리 · 조율', '함께 연주해요'], '#3e5f75'],
  ]) {
    body += `<rect x="${x + 3}" y="35" width="122" height="90" rx="2" fill="${bg}"/>`;
    body += text(x + 64, 56, title, 16, '#ffe8b5');
    lines.forEach((line, i) => { body += text(x + 64, 78 + i * 17, line, 11, '#fff0d6'); });
  }
  body += '<rect y="128" width="128" height="32" fill="#436b5f"/>' + text(64, 150, '물품 출입구', 17, '#fff0cb');
  body += '<rect x="128" y="128" width="128" height="32" fill="#3e5f75"/>' + text(192, 150, '2층 음악교실', 16, '#fff0cb');
  body += '<rect y="160" width="64" height="48" fill="#436b5f"/>' + text(32, 180, '재활용', 12, '#fff0cb') + text(32, 199, '♻', 19, '#fff0cb');
  body += '<rect x="64" y="160" width="64" height="48" fill="#864e40"/>' + text(96, 180, '종이', 14, '#fff0cb') + text(96, 198, 'PAPER', 9, '#fff0cb');
  body += '<rect x="131" y="163" width="122" height="90" fill="#fff0cf" stroke="#b98158" stroke-width="3"/>';
  body += text(192, 183, '우리 동네 화실', 16, '#436b5f');
  body += '<path d="M143 230L166 205L184 220L208 196L242 230Z" fill="#94b68f"/><circle cx="226" cy="199" r="8" fill="#e9b65d"/>';
  body += text(192, 247, '2층 · 그림 수업', 11, '#864e40');
  return drawing(svg(256, 256, body), 256, 256);
}

function displays() {
  const artLeft = '<rect x="8" y="21" width="31" height="43" fill="#bf8960"/><rect x="12" y="25" width="23" height="35" fill="#f6dfaa"/><path d="M14 55L24 39L33 55Z" fill="#8bb28f"/><circle cx="30" cy="32" r="4" fill="#e9b85e"/><rect x="50" y="70" width="12" height="38" fill="#efd6ac"/><rect x="66" y="64" width="13" height="44" fill="#b6d7d0"/><rect x="83" y="73" width="12" height="35" fill="#d6b8c8"/><rect x="99" y="60" width="12" height="48" fill="#f3e5c9"/><path d="M7 110H122M7 116H122" stroke="#b48b61" stroke-width="5"/><path d="M49 78H62M65 72H79M82 81H95M98 68H111" stroke="#e7a67b" stroke-width="3"/>';
  const artRight = '<rect x="12" y="19" width="47" height="53" fill="#ba855e"/><rect x="17" y="24" width="37" height="43" fill="#f5e7c6"/><path d="M19 61L31 43L38 53L49 35L52 61Z" fill="#99b4b0"/><rect x="72" y="28" width="37" height="45" fill="#c49b6b"/><rect x="77" y="33" width="27" height="35" fill="#e6c8b5"/><path d="M83 57C82 45 98 45 98 57Z" fill="#9ab77e"/><rect x="17" y="94" width="93" height="12" fill="#f3e4c7"/><rect x="23" y="83" width="17" height="19" rx="3" fill="#db9c82"/><rect x="47" y="81" width="17" height="21" rx="3" fill="#c3b2d5"/><rect x="71" y="85" width="17" height="17" rx="3" fill="#efcd72"/><path d="M10 110H118" stroke="#b48b61" stroke-width="5"/>';
  const guitar = '<path d="M46 68C34 59 27 72 30 81C15 89 21 111 41 111C61 111 68 94 53 82C60 72 56 62 46 68Z" fill="#dbb57e" stroke="#a77950" stroke-width="2"/><rect x="39" y="25" width="7" height="57" fill="#976f53"/><rect x="37" y="18" width="11" height="15" rx="2" fill="#bf976b"/><circle cx="42" cy="87" r="7" fill="#665747"/><path d="M41 24V102M44 24V102" stroke="#f4ddb0" stroke-width="1"/><path d="M35 103H49" stroke="#795e45" stroke-width="3"/>';
  const violin = '<g transform="translate(64 17) scale(.68)"><path d="M32 59C17 50 16 63 23 70C9 83 18 103 33 100C49 104 58 83 42 70C50 60 46 49 35 59Z" fill="#bd8055" stroke="#956544" stroke-width="2"/><rect x="29" y="18" width="6" height="66" fill="#755840"/><path d="M26 39H39M24 31H40" stroke="#755840" stroke-width="3"/><path d="M31 30V94M34 30V94" stroke="#f4ddbd"/><path d="M23 88H42" stroke="#efd7b5" stroke-width="2"/></g>';
  const musicLeft = guitar + violin + '<path d="M9 116H118" stroke="#ae895f" stroke-width="5"/>';
  let keys = '<rect x="10" y="79" width="108" height="33" rx="3" fill="#645e58"/><rect x="15" y="84" width="98" height="22" fill="#fff0ce"/>';
  for (let i = 1; i < 12; i++) keys += `<path d="M${15 + i * 8} 85V105" stroke="#9b9582"/>`;
  for (const i of [0, 1, 3, 4, 5, 7, 8, 10]) keys += `<rect x="${20 + i * 8}" y="84" width="5" height="13" fill="#655a4d"/>`;
  const musicRight = keys + '<path d="M23 53H94L107 42V66L94 56H49C32 56 32 39 48 39H67" fill="none" stroke="#c6a269" stroke-width="7"/><path d="M56 34V47M68 34V47M80 34V47" stroke="#a58354" stroke-width="3"/>';
  return drawing(svg(256, 256, '<rect width="256" height="256" fill="#9fcfc5"/>'
    + `<g>${artLeft}</g><g transform="translate(128 0)">${artRight}</g>`
    + `<g transform="translate(0 128)">${musicLeft}</g><g transform="translate(128 128)">${musicRight}</g>`), 256, 256);
}

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(svg(512, 224,
      sign(0, 0, '그림숲 화방', '미술재료 · 종이 · 액자', '#436b5f', false)
      + sign(256, 0, '색연필 화방', '미술재료 · 2층 화실', '#864e40', false)
      + sign(0, 112, '소리샘 악기점', '기타 · 피아노 · 조율', '#3e5f75', true)
      + sign(256, 112, '온음 악기점', '악기 수리 · 음악교실', '#436b5f', true)), 512, 224),
    labels(),
    woodTexture('oak', { size: 256, marks: false, seed: 200 }),
    slateCourses(),
    displays(),
    brickTexture(PALETTE.sand, { size: 128, rows: 8, mortar: PALETTE.cream, seed: 200 }),
  ]);
  return cached;
}
