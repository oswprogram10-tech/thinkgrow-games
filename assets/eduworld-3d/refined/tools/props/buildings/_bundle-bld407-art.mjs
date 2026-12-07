import { drawing } from '../../style.mjs';

let cached;
export function bundleArt() {
  return cached ??= makeAtlas();
}

async function makeAtlas() {
  const names = ['돔 거주 주택', '차양 격자 주택', '깊은 벽체 창 주택', '오아시스 회랑 주택'];
  const text = (x, y, words, size, fill = '#fff0c8') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}">${words}</text>`;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#355647"/>';
  names.forEach((name, i) => {
    const y = i * 40;
    svg += `<rect x="3" y="${y + 3}" width="250" height="34" rx="3" fill="#244a3d" stroke="#dcb97b" stroke-width="2"/>`;
    svg += text(128, y + 28, name, i > 1 ? 22 : 24);
  });
  for (let i = 0; i < 4; i++) {
    svg += `<rect x="${i * 64 + 2}" y="162" width="60" height="28" rx="3" fill="#234c3d" stroke="#dfc080" stroke-width="2"/>`;
    svg += text(i * 64 + 32, 183, `12-${5 + i}`, 21);
  }
  svg += '<rect x="0" y="192" width="64" height="64" fill="#cbc6ac"/><circle cx="32" cy="224" r="27" fill="#444b44"/>';
  for (let i = 0; i < 6; i++) svg += `<path d="M32 224 Q9 216 22 202 Q37 204 32 224" fill="#949d8c" transform="rotate(${i * 60} 32 224)"/>`;
  svg += '<circle cx="32" cy="224" r="5" fill="#c7c4ae"/><g stroke="#a1a897" stroke-width="2">';
  for (let i = 0; i < 5; i++) svg += `<path d="M9 ${208 + i * 8} H55"/>`;
  svg += '</g><rect x="128" y="192" width="128" height="32" fill="#355647"/>' + text(192, 216, '우편', 23);
  svg += '<rect x="128" y="224" width="128" height="32" fill="#355647"/>' + text(192, 248, '분리수거', 21);
  return drawing(svg + '</svg>', 256, 256);
}
