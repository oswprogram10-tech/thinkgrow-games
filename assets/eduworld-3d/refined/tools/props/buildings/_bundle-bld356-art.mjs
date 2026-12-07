import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= makeTextures();
}
async function makeTextures() {
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const text = (x, y, size, fill, value) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${fill}">${value}</text>`;
  let signs = '';
  for (let i = 0; i < 4; i++) {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 128;
    const bg = ['#245b4b', '#284f72', '#75503d', '#75503d'][i];
    const title = i < 2 ? '청소년도서관' : '그림책도서관';
    signs += `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${bg}"/><rect x="5" y="5" width="246" height="118" rx="6" fill="none" stroke="#e7d4a1" stroke-width="3"/>
      <path d="M97 20Q111 14 126 23V49Q111 40 97 44ZM130 23Q145 14 159 20V44Q145 40 130 49Z" fill="#fff2ce"/><path d="M128 23V51" stroke="#d7bc80" stroke-width="3"/>
      ${text(128, 86, 30, '#fff3d0', title)}${text(128, 109, 11, '#e7d5aa', i < 2 ? '책과 함께 자라는 우리 동네' : '작은 책 속의 커다란 세상')}</g>`;
  }
  const signsTexture = await drawing(svg(512, 256, signs), 512, 256);
  let labels = '<rect width="256" height="256" fill="#f5e9cf"/>';
  for (const [x, y, number, bg] of [[0, 0, '14-1', '#245b4b'], [128, 0, '14-2', '#284f72'], [0, 32, '15-2', '#75503d']]) {
    labels += `<rect x="${x}" y="${y}" width="128" height="32" fill="${bg}"/>${text(x+64, y+25, 25, '#fff2ca', number)}`;
  }
  labels += `<rect y="64" width="256" height="32" fill="#f6e9cb"/>${text(128, 88, 23, '#275547', '열려 있어요')}`;
  labels += `<rect y="96" width="256" height="32" fill="#f5e4bc"/>${text(128, 120, 24, '#28594e', '도서 반납함')}`;
  labels += `<rect y="128" width="256" height="32" fill="#f5e9cf"/>${text(128, 152, 23, '#36586a', '직원 출입문')}`;
  for (let i = 0; i < 2; i++) labels += `<rect x="${i*128}" y="160" width="128" height="32" fill="${i ? '#558470' : '#3d6673'}"/>${text(i*128+64, 184, 22, '#fff0cb', i ? '재활용' : '일반')}`;
  labels += `<rect y="192" width="128" height="64" fill="#284f72"/>${text(64, 219, 20, '#fff0cd', '독서 모임')}${text(64, 244, 14, '#e6d2a5', '매주 토요일')}`;
  labels += `<rect x="128" y="192" width="128" height="64" fill="#75503d"/>${text(192, 219, 18, '#fff0cd', '그림책 시간')}${text(192, 244, 15, '#e6d2a5', '11:00 · 15:00')}`;
  const labelsTexture = await drawing(svg(256, 256, labels), 256, 256);
  const artwork = await drawing(svg(256, 256, `
    <rect width="128" height="160" fill="#fff0cf"/><rect x="7" y="7" width="114" height="21" rx="3" fill="#2b5d6c"/>
    ${text(64, 23, 15, '#fff2d2', '책과 만나는 시간')}
    <circle cx="64" cy="69" r="31" fill="#9cbec5"/><circle cx="80" cy="53" r="10" fill="#f3d17a"/>
    <path d="M35 78L55 75 64 80 73 75 93 78V96L73 92 64 98 55 92 35 96Z" fill="#fff5d9" stroke="#366675" stroke-width="2"/>
    ${text(64, 119, 17, '#28576b', '청소년 독서회')}${text(64, 140, 11, '#775b3e', '함께 읽고 자라요')}${text(64, 153, 10, '#775b3e', '10:00 - 19:00')}
    <rect x="128" width="128" height="160" fill="#fff0cf"/><rect x="135" y="7" width="114" height="21" rx="3" fill="#8d5f43"/>
    ${text(192, 23, 15, '#fff2d2', '오늘의 그림책')}
    <rect x="135" y="34" width="114" height="68" rx="4" fill="#abd0ce"/><path d="M135 93Q166 61 196 84T249 83V102H135Z" fill="#88a977"/>
    <ellipse cx="193" cy="80" rx="15" ry="20" fill="#fff5dd"/><ellipse cx="186" cy="52" rx="5" ry="15" fill="#fff5dd"/><ellipse cx="199" cy="51" rx="5" ry="16" fill="#fff5dd"/>
    <circle cx="188" cy="74" r="2" fill="#665240"/><circle cx="199" cy="74" r="2" fill="#665240"/><path d="M190 82Q194 87 198 82" stroke="#ae795a" stroke-width="2" fill="none"/>
    ${text(192, 119, 17, '#80543b', '그림책 시간')}${text(192, 140, 11, '#775b3e', '이야기 숲으로 가요')}${text(192, 153, 10, '#775b3e', '11:00 · 15:00')}
    <rect y="160" width="64" height="96" fill="#315c7b"/><circle cx="32" cy="194" r="18" fill="#eacb80"/><path d="M32 172L36 185 49 185 39 193 43 206 32 198 21 206 25 193 15 185 28 185Z" fill="#fff2ca"/>${text(32, 240, 12, '#fff2cd', '별을 읽다')}
    <rect x="64" y="160" width="64" height="96" fill="#608872"/><path d="M96 175L77 201H88L76 217H116L104 201H115Z" fill="#d2d8a2"/><path d="M96 211V225" stroke="#e6ca91" stroke-width="4"/>${text(96, 240, 12, '#fff2cd', '나의 세계')}
    <rect x="128" y="160" width="64" height="96" fill="#cf9774"/><ellipse cx="160" cy="201" rx="14" ry="18" fill="#fff0cf"/><ellipse cx="154" cy="178" rx="5" ry="12" fill="#fff0cf"/><ellipse cx="166" cy="178" rx="5" ry="12" fill="#fff0cf"/><circle cx="155" cy="198" r="2" fill="#775239"/><circle cx="165" cy="198" r="2" fill="#775239"/>${text(160, 240, 12, '#fff2cd', '숲속 친구')}
    <rect x="192" y="160" width="64" height="96" fill="#696a99"/><circle cx="225" cy="192" r="18" fill="#f1d796"/><circle cx="234" cy="186" r="16" fill="#696a99"/><path d="M198 219Q225 201 250 219" stroke="#c4cba1" stroke-width="3" fill="none"/>${text(224, 240, 12, '#fff2cd', '달빛 산책')}
  `), 256, 256);
  return [signsTexture, labelsTexture, artwork,
    await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(P.sand, { size: 128, rows: 7, mortar: P.cream, seed: 356 })];
}
