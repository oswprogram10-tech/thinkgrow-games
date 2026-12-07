import { drawing, woodTexture, PALETTE as P } from '../../style.mjs';

// The same two small textures are used by every member of the bundle.
export async function bundleTextures() {
  const font = 'WenQuanYi Zen Hei';
  const rgb = (c) => `rgb(${c.join(',')})`;
  const names = ['태권도장', '유도장'];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${rgb(P.ivory)}"/>`;
  names.forEach((name, i) => {
    const y = i * 64;
    svg += `<rect x="2" y="${y + 2}" width="252" height="60" rx="5" fill="${rgb(P.ivory)}" stroke="${rgb(P.teal)}" stroke-width="2"/><text x="128" y="${y + 44}" text-anchor="middle" font-family="${font}" font-weight="bold" font-size="45" fill="${rgb(P.navy)}">${name}</text>`;
  });
  [['예의 · 자신감', '어린이 태권도', '15:00 / 17:00'], ['예절 · 함께 성장', '어린이 유도', '16:00 / 18:00']].forEach((lines, i) => {
    const x = i * 128;
    svg += `<rect x="${x + 3}" y="131" width="122" height="58" rx="4" fill="${rgb(i ? P.mint : P.butter)}"/>`;
    lines.forEach((line, j) => { svg += `<text x="${x + 64}" y="${147 + j * 18}" text-anchor="middle" font-family="${font}" font-size="${j === 1 ? 17 : 13}" fill="${rgb(P.navy)}">${line}</text>`; });
  });
  ['12-6', '12-6B', '12-7', '12-7B'].forEach((number, i) => {
    const x = i * 64;
    svg += `<rect x="${x + 1}" y="193" width="62" height="30" rx="3" fill="${rgb(P.navy)}"/><text x="${x + 32}" y="215" text-anchor="middle" font-family="${font}" font-size="20" fill="${rgb(P.ivory)}">${number}</text>`;
  });
  ['영업중', '도장 출입문'].forEach((text, i) => {
    svg += `<rect x="${i * 128 + 2}" y="226" width="124" height="28" rx="3" fill="${rgb(P.teal)}"/><text x="${i * 128 + 64}" y="247" text-anchor="middle" font-family="${font}" font-size="21" fill="${rgb(P.ivory)}">${text}</text>`;
  });
  svg += '</svg>';
  return [await drawing(svg, 256, 256), await woodTexture('oak', { size: 128, marks: false })];
}
