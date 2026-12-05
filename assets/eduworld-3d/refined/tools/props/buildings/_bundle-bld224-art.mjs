import { drawing } from '../../style.mjs';

const text = (x, y, size, value, fill = '#fff3d5', weight = 700) =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="${weight}" text-anchor="middle" fill="${fill}">${value}</text>`;

let shared;
export function bundleTextures() {
  shared ??= makeTextures();
  return shared;
}

async function makeTextures() {
  const geology = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="384" height="96"><rect width="384" height="96" fill="#28584d"/><rect x="4" y="4" width="376" height="88" rx="5" fill="none" stroke="#e5bd6c" stroke-width="3"/><circle cx="51" cy="48" r="29" fill="none" stroke="#edce83" stroke-width="3.5"/><path d="M51 23c-20 0-22 29-5 33 15 3 20-17 9-21-8-3-12 7-5 11m3 25c16-2 26-16 24-32" fill="none" stroke="#edce83" stroke-width="3.5" stroke-linecap="round"/>${text(256, 43, 34, '지질박물관')}${text(256, 70, 13, 'GEOLOGY  ·  지층과 화석', '#e6d7ad', 500)}</svg>`, 384, 96);
  const mineral = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="384" height="96"><rect width="384" height="96" fill="#344b68"/><rect x="4" y="4" width="376" height="88" rx="5" fill="none" stroke="#e8cf8b" stroke-width="3"/><path d="M22 69 34 34 49 16 64 37 77 69Z M48 69 60 44 73 29 87 48 95 69Z" fill="#a9d1d6" stroke="#e8e1c8" stroke-width="2.5"/><path d="m34 34 15 4 15 0M49 16v22l15 0m-4 6 13 1 14 4" fill="none" stroke="#eff3df" stroke-width="1.7"/>${text(257, 43, 34, '광물박물관')}${text(257, 70, 13, 'MINERALS  ·  빛나는 결정', '#d9deeb', 500)}</svg>`, 384, 96);
  const labels = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="#f5e9ce"/><rect x="4" y="4" width="120" height="56" rx="4" fill="#356753"/><text x="64" y="41" font-family="WenQuanYi Zen Hei" font-size="25" font-weight="700" text-anchor="middle" fill="#fff3d5">관람중</text><rect x="132" y="4" width="120" height="56" rx="4" fill="#e7d5a6"/><text x="192" y="25" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle" fill="#534b37">동네길</text><text x="192" y="49" font-family="WenQuanYi Zen Hei" font-size="21" font-weight="700" text-anchor="middle" fill="#534b37">12-3</text><rect x="4" y="68" width="120" height="56" rx="4" fill="#3b5268"/><text x="64" y="104" font-family="WenQuanYi Zen Hei" font-size="23" font-weight="700" text-anchor="middle" fill="#fff3d5">전시실</text><rect x="132" y="68" width="120" height="56" rx="4" fill="#d8c49c"/><text x="192" y="103" font-family="WenQuanYi Zen Hei" font-size="21" font-weight="700" text-anchor="middle" fill="#514933">안내</text></svg>`, 256, 128);
  return Promise.all([geology, mineral, labels]);
}
