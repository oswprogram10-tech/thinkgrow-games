import { drawing, woodTexture, concreteTexture, brickTexture, PALETTE } from '../../style.mjs';

// Identical atlases and surface recipes in every member of the bundle.
export async function bundleTextures() {
  const titles = [
    ['객차정비동', '차량 점검 · 안전 제일', '#416f70', 'A'],
    ['객차정비동', '차량 정비 · 종합 작업장', '#975948', 'B'],
    ['철도 차량세척동', '깨끗한 기차 · 물 절약', '#416f70', 'A'],
    ['철도 차량세척동', '차량 세척 · 순환수 사용', '#975948', 'B'],
  ];
  const rows = titles.map(([title, sub, color, variant], i) => {
    const y = i * 64;
    return `<g transform="translate(0 ${y})"><rect width="512" height="64" fill="${color}"/>
      <rect x="3" y="3" width="506" height="58" rx="5" fill="none" stroke="#f2ead6" stroke-width="2"/>
      <rect x="16" y="11" width="35" height="33" rx="8" fill="#f2ead6"/>
      <rect x="22" y="17" width="23" height="12" rx="2" fill="#78b2b0"/>
      <path d="M24 36h20M25 42l-5 8m21-8 6 8" stroke="${color}" stroke-width="3"/>
      <circle cx="25" cy="39" r="3" fill="${color}"/><circle cx="42" cy="39" r="3" fill="${color}"/>
      <text x="72" y="35" font-size="29" fill="#f8f4e8">${title}</text>
      <text x="74" y="53" font-size="12" fill="#f0dea0">${sub}</text>
      <text x="476" y="42" text-anchor="middle" font-size="30" fill="#f0dea0">${variant}</text></g>`;
  }).join('');
  const labels = ['01', '02', '03', '12-4', '12-5', '정비실', '관리실', '출입문', '', '', '안전 제일', '물 절약', '작업 중', '점검표', '비상구', '재활용'];
  const cells = labels.map((text, i) => {
    const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
    const large = i < 5;
    let content = `<rect width="64" height="64" rx="4" fill="${large ? '#416f70' : '#f2ead6'}"/>
      <rect x="3" y="3" width="58" height="58" rx="3" fill="none" stroke="${large ? '#f0dea0' : '#789593'}" stroke-width="2"/>
      <text x="32" y="${large ? 42 : 36}" text-anchor="middle" font-size="${i < 3 ? 32 : large ? 22 : 13}" fill="${large ? '#f8f4e8' : '#416f70'}">${text}</text>`;
    if (i === 8) content = `<rect width="64" height="64" fill="#f0dea0"/>${[-1, 0, 1, 2, 3, 4].map(n => `<path d="M${n * 24 - 18} 64l40-64h12l-40 64z" fill="#56585c"/>`).join('')}`;
    if (i === 9) content = `<rect width="64" height="64" fill="#b2decd"/>
      ${Array.from({ length: 5 }, (_, n) => `<path d="M8 ${12 + n * 10}h48" stroke="#78b2b0" stroke-width="1"/>`).join('')}
      <path d="M13 17v28m0-25 9-6m-9 20 9 6M34 16v30m-5-30h10m-10 30h10M49 16v31" stroke="#5c708c" stroke-width="4" fill="none"/>`;
    if (i === 13) content += '<path d="M12 44h40M12 50h40M12 56h28" stroke="#789593" stroke-width="2"/>';
    return `<g transform="translate(${x} ${y})">${content}</g>`;
  }).join('');
  const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${body}</g></svg>`;
  return [
    await drawing(svg(rows), 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${cells}</g></svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
    await concreteTexture(PALETTE.sand, { size: 128, joint: 0 }),
    await brickTexture(PALETTE.clay, { size: 128, rows: 6, mortar: PALETTE.cream }),
  ];
}
