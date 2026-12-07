import { drawing, woodTexture } from '../../style.mjs';

let cached;
const text = (x, y, value, size, color = '#fff7dc', extra = '') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}" ${extra}>${value}</text>`;
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${body}</svg>`;

// These four small atlases are identical in every GLB in the bundle.
export async function bundleTextures() {
  if (cached) return cached;
  const names = [
    ['졸음쉼터 편의동', '잠깐 쉬어 가세요 · 휴게실', '#254e3e'],
    ['졸음쉼터 편의동', '안전한 여행 · 작은 쉼표', '#253e5c'],
    ['요금소 영업동', '통행료 안내 · 고객 상담', '#315d50'],
    ['요금소 영업동', '하이패스 · 이용 안내', '#263d5b'],
  ];
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${names.map(([name, sub, color], i) => {
    const y = i * 64;
    const px = 256 + i % 2 * 128, py = Math.floor(i / 2) * 128;
    return `<rect y="${y}" width="256" height="64" fill="${color}"/><rect x="4" y="${y + 4}" width="248" height="56" rx="4" fill="none" stroke="#d8bf83" stroke-width="2"/>` +
      text(128, y + 32, name, 26, '#fff5d7', 'text-anchor="middle"') +
      text(128, y + 53, sub, 11, '#e6dfbc', 'text-anchor="middle"') +
      `<rect x="${px}" y="${py}" width="128" height="128" fill="${color}"/><rect x="${px + 4}" y="${py + 4}" width="120" height="120" rx="4" fill="none" stroke="#d8bf83" stroke-width="2"/>` +
      text(px + 64, py + 33, i < 2 ? '졸음쉼터' : '요금소', 21, '#fff5d7', 'text-anchor="middle"') +
      text(px + 64, py + 76, i < 2 ? '편의동' : '영업동', 24, '#fff5d7', 'text-anchor="middle"') +
      text(px + 64, py + 106, i < 2 ? '쉬어 가세요' : '통행료 안내', 12, '#e6dfbc', 'text-anchor="middle"');
  }).join('')}</svg>`, 512, 256);
  const labels = await drawing(svg(
    `<rect width="256" height="256" fill="#f5e9ce"/>` +
    [['쉼터 07-2', '쉼터 07-8'], ['영업 03-1', '영업 03-8'], ['휴게실', '화장실 →'], ['일반 쓰레기', '재활용'], ['직원 전용', '하이패스'], ['이용 안내', '도움 요청'], ['영업중', '안전 운전'], ['환영합니다', '통행료 안내']].map((row, i) =>
      row.map((v, k) => `<rect x="${k * 128 + 2}" y="${i * 32 + 2}" width="124" height="28" rx="3" fill="${i === 2 || i === 6 ? '#345b4b' : '#f5e9ce'}" stroke="#b49a66"/>` +
        text(k * 128 + 64, i * 32 + 22, v, i === 3 ? 14 : 17, i === 2 || i === 6 ? '#fff4d5' : '#344c45', 'text-anchor="middle"')).join('')).join('')
  ), 256, 256);
  const notices = await drawing(svg(
    `<rect width="256" height="256" fill="#f8edce"/>` +
    `<rect x="5" y="5" width="118" height="150" rx="5" fill="#fff6df" stroke="#bca46c" stroke-width="3"/>` +
    text(64, 26, '안전 쉼터', 16, '#375b4b', 'text-anchor="middle"') +
    `<path d="M23 53H103M23 70H103M23 87H83M23 128H103" stroke="#b7b9a1" stroke-width="5"/>` +
    `<path d="M36 112C36 96 53 96 53 112S70 128 70 112S88 96 88 112" fill="none" stroke="#709d8a" stroke-width="5"/>` +
    text(64, 146, '졸리면 쉬어가요', 11, '#55695b', 'text-anchor="middle"') +
    `<rect x="133" y="5" width="118" height="150" rx="5" fill="#f8f1da" stroke="#779d90" stroke-width="3"/>` +
    text(192, 26, '통행료 안내', 15, '#345a4d', 'text-anchor="middle"') +
    text(144, 48, '승용차', 12, '#596e61') + text(144, 70, '소형차', 12, '#596e61') + text(144, 92, '화물차', 12, '#596e61') +
    `<path d="M201 44H238M201 66H238M201 88H238" stroke="#b6a575" stroke-width="4"/>` +
    `<rect x="145" y="109" width="94" height="30" rx="4" fill="#537b70"/>` + text(192, 130, '하이패스', 13, '#fff5d5', 'text-anchor="middle"') +
    `<rect y="160" width="256" height="96" fill="#374f48"/>` +
    text(64, 182, '따뜻한 커피', 14, '#fff2d0', 'text-anchor="middle"') +
    `<path d="M37 202H79V230H37ZM79 206H89Q100 217 89 224H79M32 236H88" fill="#eee2bf" stroke="#eee2bf" stroke-width="3"/>` +
    `<path d="M47 195Q39 186 47 180M61 195Q53 186 61 180" stroke="#bdc6ad" fill="none" stroke-width="3"/>` +
    text(192, 182, '도로 정보', 14, '#fff2d0', 'text-anchor="middle"') +
    `<path d="M152 244L174 194H209L231 244Z" fill="#8cae9c"/><path d="M191 200V211M191 219V234" stroke="#f7eac6" stroke-width="5"/>`
  ), 256, 256);
  cached = [signs, labels, notices, await woodTexture('oak', { size: 128, marks: false, seed: 320 })];
  return cached;
}
