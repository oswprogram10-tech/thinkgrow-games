import { drawing, woodTexture } from '../../style.mjs';

export const NAMES = [[0, 0, 256, 48], [0, 48, 256, 48], [0, 96, 256, 48]];
export const NUMBERS = [[0, 144, 84, 28], [84, 144, 84, 28], [168, 144, 84, 28]];
export const LABELS = { mail: [0, 176, 84, 28], recycle: [84, 176, 84, 28], court: [0, 210, 256, 42] };

let cache;
export async function bundleTextures() {
  if (cache) return cache;
  const names = ['원형 토루', '사각 토루', '장방형 토루'];
  const accents = ['#285241', '#31496b', '#7a422c'];
  let body = '';
  for (let i = 0; i < 3; i++) {
    const y = i * 48;
    body += `<rect x="0" y="${y}" width="256" height="48" fill="${accents[i]}"/>`;
    body += `<rect x="4" y="${y + 3}" width="248" height="42" rx="3" fill="none" stroke="#d8b777" stroke-width="2"/>`;
    body += `<text x="128" y="${y + 29}" text-anchor="middle" font-size="27" fill="#fff0cf">${names[i]}</text>`;
    body += `<text x="128" y="${y + 41}" text-anchor="middle" font-size="9" fill="#f3d79e">푸젠 · 함께 사는 마을</text>`;
    body += `<rect x="${i * 84}" y="144" width="84" height="28" fill="${accents[i]}"/><text x="${i * 84 + 42}" y="165" text-anchor="middle" font-size="20" fill="#fff0cf">45-${i + 1}</text>`;
  }
  body += '<rect y="176" width="256" height="80" fill="#f2e6c9"/>';
  body += '<text x="42" y="197" text-anchor="middle" font-size="19" fill="#38554b">우편함</text>';
  body += '<text x="126" y="197" text-anchor="middle" font-size="18" fill="#38554b">분리수거</text>';
  body += '<rect x="3" y="213" width="250" height="37" rx="3" fill="none" stroke="#a5814d" stroke-width="2"/>';
  body += '<text x="128" y="238" text-anchor="middle" font-size="22" fill="#564332">이웃과 함께 쓰는 마당</text>';
  cache = [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${body}</g></svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false, seed: 455 }),
  ];
  return cache;
}
