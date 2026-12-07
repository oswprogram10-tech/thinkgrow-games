import { PALETTE, drawing, tileTexture, woodTexture } from '../../style.mjs';

// Every factory embeds the same four images. The only 512 px image is the shared Korean sign drawing.
const names = ['반도체 웨이퍼 팹', '반도체 패키징 공장', '디스플레이 패널 공장', '인쇄회로기판 공장'];
const subtitles = ['01  ·  WAFER / CLEAN ROOM', '02  ·  PACKAGING / SHIPPING', '03  ·  DISPLAY / INSPECTION', '04  ·  PCB / PRODUCTION'];
const colors = ['#78b2b0', '#f2c4aa', '#b0d0e0', '#f0dea0'];
const wrap = (body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

export async function bundleTextures() {
  const signs = names.map((name, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="512" height="64" fill="#f8f4e8"/><rect x="4" y="4" width="504" height="56" rx="5" fill="#394e60"/>
    <rect x="10" y="10" width="8" height="44" rx="3" fill="${colors[i]}"/>
    <text x="265" y="34" fill="#fff9e8" font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle" font-size="29" font-weight="bold">${name}</text>
    <text x="265" y="52" fill="${colors[i]}" font-family="sans-serif" text-anchor="middle" font-size="11" letter-spacing="2">${subtitles[i]}</text></g>`).join('');
  const cell = (i, body, bg = '#f8f4e8') => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})"><rect width="64" height="64" fill="${bg}"/>${body}</g>`;
  const text = (value, y = 38, size = 21, color = '#394e60') => `<text x="32" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" fill="${color}">${value}</text>`;
  const art = [
    ...[41, 42, 43, 44].map(n => `<rect x="4" y="4" width="56" height="56" rx="7" fill="#394e60"/>${text(n + '-1', 39, 21, '#fff9e8')}`),
    `<path d="M31 6L59 53H5Z" fill="#f0dea0" stroke="#394e60" stroke-width="3"/>${text('!', 43, 29)}`,
    `<rect x="5" y="6" width="54" height="52" rx="4" fill="#78b2b0"/>${text('청정', 29, 18, '#fff9e8')}${text('구역', 49, 18, '#fff9e8')}`,
    `<rect x="4" y="5" width="56" height="54" rx="4" fill="#394e60"/><path d="M11 41L20 27 30 33 41 15 53 21" fill="none" stroke="#b2decd" stroke-width="3"/><path d="M11 49H54M11 54H38" stroke="#b0d0e0" stroke-width="2"/>`,
    `<rect x="4" y="4" width="56" height="56" fill="#fff" stroke="#b0d0e0" stroke-width="3"/><path d="M11 17H53M11 24H39M11 31H53M11 38H48" stroke="#394e60" stroke-width="2"/><path d="M12 44v13m4-13v13m3-13v13m6-13v13m3-13v13m6-13v13m4-13v13m5-13v13m4-13v13" stroke="#394e60"/>`,
    `<rect x="10" y="10" width="44" height="44" rx="6" fill="#394e60"/><rect x="20" y="20" width="24" height="24" fill="#b2decd"/><path d="M7 18H2M7 27H2M7 36H2M7 45H2M57 18H62M57 27H62M57 36H62M57 45H62M18 7V2M27 7V2M36 7V2M45 7V2M18 57V62M27 57V62M36 57V62M45 57V62" stroke="#ceb070" stroke-width="3"/>`,
    `<rect x="5" y="5" width="54" height="54" rx="4" fill="#78b2b0"/>${text('분리', 28, 17, '#fff9e8')}${text('수거', 49, 17, '#fff9e8')}`,
    `<rect x="4" y="4" width="56" height="56" rx="6" fill="#f2c4aa"/>${text('안전', 29, 18)}${text('제일', 50, 18)}`,
    `<rect x="4" y="4" width="56" height="56" rx="4" fill="#78b2b0"/>${text('검사', 29, 18, '#fff9e8')}${text('완료', 50, 18, '#fff9e8')}`,
    `<rect x="5" y="8" width="54" height="47" fill="#f0dea0"/><path d="M14 18H50M14 25H43M14 32H50M14 39H35M14 46H45" stroke="#394e60" stroke-width="2"/>`,
    `<rect x="4" y="4" width="56" height="56" rx="4" fill="#394e60"/>${text('출입', 29, 18, '#f8f4e8')}${text('안내', 50, 18, '#f8f4e8')}`,
    `<rect x="4" y="4" width="56" height="56" fill="#f8f4e8"/>${text('가동중', 38, 16, '#527f73')}`,
    `<rect x="4" y="4" width="56" height="56" fill="#b2decd"/><path d="M12 14H51V48H12ZM22 14V25H40V38H51M12 35H29V48" fill="none" stroke="#ceb070" stroke-width="3"/><g fill="#f8f4e8"><circle cx="22" cy="25" r="3"/><circle cx="40" cy="38" r="3"/><circle cx="29" cy="35" r="3"/></g>`,
  ].map((body, i) => cell(i, body)).join('');
  return [
    await drawing(wrap(signs, 512, 256), 512, 256),
    await drawing(wrap(art, 256, 256), 256, 256),
    await tileTexture(PALETTE.ivory, { size: 128, count: 6, grout: PALETTE.steel, seed: 29 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 29 }),
  ];
}
