import { PALETTE, drawing, tileTexture, woodTexture } from '../../style.mjs';

const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const text = (x, y, value, size, fill = C.ivory, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${value}</text>`;

// Every building embeds exactly the same four small images. The 512px image
// carries the four large Korean nameboards, with reusable plates below them.
export async function bundleTextures() {
  const names = ['음압 격리병동', '감염병 선별검사동', '결핵 전문 진료동', '검체 채취 센터'];
  const accents = [C.mint, C.sky, C.sage, C.peach];
  let signs = '';
  names.forEach((name, i) => {
    const y = i * 36;
    signs += `<rect x="0" y="${y}" width="512" height="36" fill="${C.navy}"/><rect x="0" y="${y}" width="51" height="36" fill="${accents[i]}"/>`;
    signs += `<path d="M25 ${y + 8}v20M15 ${y + 18}h20" stroke="${C.navy}" stroke-width="6"/>`;
    signs += text(278, y + 28, name, 28);
  });
  const words = ['음압 · 출입안내', '선별 · 문진', '호흡기 진료', '검체 접수'];
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    signs += `<rect x="${x}" y="144" width="128" height="36" fill="${accents[i]}"/>${text(x + 64, 168, words[i], 16, C.navy)}`;
    signs += `<rect x="${x}" y="180" width="128" height="36" fill="${C.navy}"/>${text(x + 64, 205, `12-${i + 1}`, 25)}`;
    signs += `<rect x="${x}" y="216" width="128" height="40" fill="${C.ivory}"/>${text(x + 64, 242, ['접수 →', '손 소독', '검사실', '대기석'][i], 22, C.navy)}`;
  }
  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`;
  const equipmentSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.ivory}"/>
    <rect x="0" y="0" width="128" height="128" rx="8" fill="${C.navy}"/>
    ${text(64, 22, '환자 상태', 16)}
    <path d="M7 64h21l7-10 10 29 9-48 12 38 8-9h45" fill="none" stroke="${C.mint}" stroke-width="3"/>
    <rect x="11" y="99" width="35" height="6" fill="${C.sky}"/><rect x="56" y="99" width="57" height="6" fill="${C.mint}"/>
    <rect x="133" y="5" width="118" height="118" rx="7" fill="${C.mint}"/>
    ${text(192, 26, '손 씻기', 19, C.navy)}
    <path d="M166 63h48v10h-23v24h-16V73h-9z" fill="${C.ivory}"/>
    <path d="M177 46c-12 9-12 18 0 18s12-9 0-18M210 78c-8 9-8 16 0 16s8-7 0-16" fill="${C.teal}"/>
    <path d="M150 109h84" stroke="${C.navy}" stroke-width="3"/>
    <rect x="5" y="133" width="118" height="118" rx="7" fill="${C.sky}"/>
    ${text(64, 155, '호흡기 진료', 16, C.navy)}
    <path d="M64 166v28m-5-21c-15-9-24 8-24 24 0 12 9 23 23 12V180m12-7c15-9 24 8 24 24 0 12-9 23-23 12V180" fill="none" stroke="${C.ivory}" stroke-width="8" stroke-linecap="round"/>
    <path d="M20 237h88" stroke="${C.navy}" stroke-width="3"/>
    <rect x="133" y="133" width="118" height="118" rx="8" fill="${C.white}"/>
    <circle cx="192" cy="192" r="47" fill="${C.warmGrey}"/><circle cx="192" cy="192" r="41" fill="${C.steel}"/>
    <path d="M192 190c-31-32-37 8-9 12-33 30 10 36 14 8 31 30 35-13 9-16 31-31-9-34-14-4" fill="${C.navy}"/>
    <circle cx="192" cy="192" r="36" fill="none" stroke="${C.ivory}" stroke-width="3"/>
    <circle cx="192" cy="192" r="23" fill="none" stroke="${C.ivory}" stroke-width="2"/>
    <path d="M148 192h88m-44-44v88m-32-76 64 64m0-64-64 64" stroke="${C.ivory}" stroke-width="2"/>
  </svg>`;
  return [
    await drawing(signSvg, 512, 256),
    await drawing(equipmentSvg, 256, 256),
    await tileTexture(PALETTE.ivory, { size: 128, count: 4, grout: PALETTE.sand, seed: 52 }),
    await woodTexture('oak', { size: 128, seed: 52, marks: false }),
  ];
}
