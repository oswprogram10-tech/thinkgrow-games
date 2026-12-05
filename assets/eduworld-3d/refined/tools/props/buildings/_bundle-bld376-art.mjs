import { drawing, woodTexture } from '../../style.mjs';

const text = (x, y, size, fill, value, extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;

// Every model embeds the same three small atlases, including the unused variant labels.
export async function bundleTextures() {
  let names = '';
  const variants = [
    ['경전철역사', 'LIGHT RAIL · 03', '#245851', '#f7e3ae'],
    ['모노레일역사', 'MONORAIL · 01', '#276461', '#f7ead0'],
    ['모노레일역사', 'MONORAIL · 02', '#294764', '#f8dfac'],
  ];
  for (let i = 0; i < variants.length; i++) {
    const [name, sub, bg, fg] = variants[i], y = i * 80;
    names += `<rect x="0" y="${y}" width="512" height="80" fill="${bg}"/><rect x="5" y="${y + 5}" width="502" height="70" rx="4" fill="none" stroke="${fg}" stroke-width="2"/>`;
    names += text(256, y + 47, 39, fg, name, 'text-anchor="middle"');
    names += text(256, y + 68, 14, fg, sub, 'text-anchor="middle" letter-spacing="1"');
  }
  const info = [
    '<rect width="256" height="256" fill="#f7ecd0"/>',
    '<rect x="0" y="0" width="128" height="32" fill="#285b54"/>', text(64, 23, 19, '#fff3ca', '타는 곳 1 →', 'text-anchor="middle"'),
    '<rect x="128" y="0" width="128" height="32" fill="#294f68"/>', text(192, 23, 19, '#fff3ca', '← 나가는 곳', 'text-anchor="middle"'),
    '<rect x="0" y="32" width="256" height="32" fill="#265b55"/>', text(128, 55, 20, '#fff1cd', '역무실 · 출입문', 'text-anchor="middle"'),
    '<rect x="0" y="64" width="128" height="32" fill="#294f68"/>', text(64, 87, 21, '#fff1cd', '37-6', 'text-anchor="middle"'),
    '<rect x="128" y="64" width="128" height="32" fill="#e3cfaa"/>', text(192, 87, 18, '#35544e', '분리수거', 'text-anchor="middle"'),
    '<rect x="0" y="96" width="128" height="32" fill="#e8ce98"/>', text(64, 119, 18, '#304b46', '교통카드', 'text-anchor="middle"'),
    '<rect x="128" y="96" width="128" height="32" fill="#f4e6c4"/>', text(192, 119, 18, '#304b46', '안내 · 매표', 'text-anchor="middle"'),
    '<rect x="0" y="128" width="128" height="128" fill="#f8edcf"/><rect x="4" y="132" width="120" height="25" fill="#2a615b"/>',
    text(64, 151, 15, '#fff1c7', '열차 시간표', 'text-anchor="middle"'),
    ...['06:00  시청행', '06:08  중앙행', '06:16  공원행', '06:24  시청행', '06:32  중앙행'].map((s, i) => text(11, 175 + i * 16, 11, '#31504d', s)),
    '<rect x="128" y="128" width="128" height="128" fill="#e7eddf"/><rect x="132" y="132" width="120" height="25" fill="#294f68"/>',
    text(192, 151, 15, '#fff1c7', '우리 동네 노선', 'text-anchor="middle"'),
    '<path d="M144 227V194H170V177H203V207H241" fill="none" stroke="#b37735" stroke-width="5"/><path d="M145 239H224V168" fill="none" stroke="#518e79" stroke-width="5"/>',
    ...[[144, 227], [144, 194], [170, 194], [170, 177], [203, 177], [203, 207], [224, 207], [241, 207], [224, 168]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff4d9" stroke="#355c56" stroke-width="1.5"/>`),
  ].join('');
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${names}</svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${info}</svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false, seed: 376 }),
  ];
}
