import { PALETTE, woodTexture, paintTexture, drawing } from '../../style.mjs';

export async function makeTextures() {
  const text = (x, y, value, size = 25, fill = '#475c4c') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" font-weight="600" fill="${fill}">${value}</text>`;
  const panel = (x, y, w, h) => `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="7" fill="#f8f4e8" stroke="#c3bc9f" stroke-width="1.5"/>`;
  let labels = '<rect width="512" height="512" fill="#f8f4e8"/>';
  for (const [i, title, subtitle] of [
    [0, '숲속 먹이그물', '햇빛  →  소나무  →  토끼  →  여우'],
    [1, '연못 먹이그물', '햇빛  →  수초  →  작은 물고기  →  큰 물고기'],
    [2, '연못 생태계 관찰', '물고기와 거북이 함께 사는 작은 연못'],
  ]) labels += panel(0, i * 64, 512, 64) + text(256, i * 64 + 29, title, 28) + text(256, i * 64 + 51, subtitle, 17, '#7a7454');
  const chips = [
    ['생산자', '1차 소비자', '2차 소비자', '태양 에너지'],
    ['토끼', '여우', '작은 물고기', '큰 물고기'],
    ['수초', '거북', '소나무', '햇빛'],
    ['생태 관찰 01', '생태 관찰 02', '생태 관찰 03', '자연을 살펴요'],
  ];
  chips.forEach((row, r) => row.forEach((value, col) => {
    const x = col * 128, y = (r + 3) * 64;
    labels += panel(x, y, 128, 64) + text(x + 64, y + 40, value, value.length > 6 ? 19 : 25, '#344738');
  }));
  labels += panel(0, 448, 512, 64) + text(256, 467, '관찰 눈금 · cm', 17);
  for (let i = 0; i <= 20; i++) {
    const x = 18 + i * 23.8;
    labels += `<path d="M${x} 475v${i % 5 === 0 ? 15 : 7}" stroke="#778068" stroke-width="1.5"/>`;
    if (i % 5 === 0) labels += text(x, 505, `${i}`, 14);
  }

  let water = '<rect width="256" height="256" fill="#fff"/>';
  for (const [x, y, rx, ry] of [[48, 62, 22, 8], [194, 178, 25, 8], [161, 39, 13, 5], [76, 204, 17, 6], [128, 128, 26, 8]]) {
    water += `<path d="M${x - rx} ${y}a${rx} ${ry} 0 0 0 ${rx * 2} 0" fill="none" stroke="#d4eeeb" stroke-width="2"/>`;
    water += `<path d="M${x - rx * .6} ${y + 5}a${rx * .6} ${ry * .6} 0 0 0 ${rx * 1.2} 0" fill="none" stroke="#e7f6f4" stroke-width="1"/>`;
  }
  let detail = '<rect width="512" height="512" fill="#fff"/>';
  for (let y = 10; y < 250; y += 18) for (let x = 10; x < 510; x += 28) {
    const at = x + ((y / 18 | 0) % 2) * 12;
    detail += `<path d="M${at - 5} ${y - 4}l5 5 5-5m-5 5v5" stroke="#dce7db" stroke-width="1" fill="none"/>`;
  }
  // Shell: a central scute, six surrounding scutes, and a narrow rim.
  detail += '<g transform="translate(128 384)" fill="none" stroke="#a6c39f" stroke-width="3"><ellipse rx="117" ry="108"/><path d="M-30-38L27-40 51-1 24 39-28 38-51-1Z"/>';
  for (const [x, y] of [[-30, -38], [27, -40], [51, -1], [24, 39], [-28, 38], [-51, -1]]) detail += `<path d="M${x} ${y}L${x * 2.3} ${y * 2.3}"/>`;
  detail += '</g>';
  // Fish scales occupy a different atlas cell from the shell and pine needles.
  for (let y = 263; y < 380; y += 15) for (let x = 260; x < 510; x += 24) detail += `<path d="M${x} ${y}q12 12 24 0" stroke="#d2e3e9" stroke-width="1.4" fill="none"/>`;
  detail += '<g stroke="#d0dfc9" stroke-width="2" fill="none"><path d="M263 507L503 390"/>';
  for (let i = 0; i < 7; i++) { const x = 285 + i * 30, y = 495 - i * 15; detail += `<path d="M${x} ${y}l-8-25m8 25l22 5"/>`; }
  detail += '</g>';
  return [
    await paintTexture([255, 255, 255], { size: 128, seed: 294, chips: 1 }),
    await woodTexture({ base: [255, 255, 255], grain: 0.027 }, { size: 128, marks: false, seed: 294 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${labels}</svg>`, 512, 512),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${water}</svg>`, 256, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${detail}</svg>`, 512, 512),
  ];
}

export const linearPalette = name => [...PALETTE[name].map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
