import { drawing } from '../../style.mjs';

const text = (x, y, size, value, fill = '#fff3d5', weight = 700) =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="${weight}" text-anchor="middle" fill="${fill}">${value}</text>`;

let shared;
export function bundleTextures() {
  shared ??= makeTextures();
  return shared;
}

async function makeTextures() {
  const geology = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="128"><rect width="320" height="128" fill="#28584d"/><rect x="5" y="5" width="310" height="118" rx="5" fill="none" stroke="#e5bd6c" stroke-width="4"/><circle cx="55" cy="63" r="31" fill="none" stroke="#edce83" stroke-width="4"/><path d="M55 35c-22 0-24 32-5 36 17 4 23-18 10-23-9-3-13 8-6 12m3 29c18-2 29-18 27-35" fill="none" stroke="#edce83" stroke-width="4" stroke-linecap="round"/>${text(202, 57, 35, '지질박물관')}${text(202, 91, 14, 'GEOLOGY  ·  지층과 화석', '#e6d7ad', 500)}</svg>`, 320, 128);
  const mineral = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="128"><rect width="320" height="128" fill="#344b68"/><rect x="5" y="5" width="310" height="118" rx="5" fill="none" stroke="#e8cf8b" stroke-width="4"/><path d="M27 86 39 42 55 21 70 47 83 85Z M52 86 65 54 78 36 91 59 99 86Z" fill="#a9d1d6" stroke="#e8e1c8" stroke-width="3"/><path d="m39 42 17 5 14 0M55 21l1 26 14 0m-5 7 13 1 9 4" fill="none" stroke="#eff3df" stroke-width="2"/>${text(207, 57, 35, '광물박물관')}${text(207, 91, 14, 'MINERALS  ·  빛나는 결정', '#d9deeb', 500)}</svg>`, 320, 128);
  const labels = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="#f5e9ce"/><rect x="4" y="4" width="120" height="56" rx="4" fill="#356753"/><text x="64" y="41" font-family="WenQuanYi Zen Hei" font-size="25" font-weight="700" text-anchor="middle" fill="#fff3d5">관람중</text><rect x="132" y="4" width="120" height="56" rx="4" fill="#e7d5a6"/><text x="192" y="25" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle" fill="#534b37">동네길</text><text x="192" y="49" font-family="WenQuanYi Zen Hei" font-size="21" font-weight="700" text-anchor="middle" fill="#534b37">12-3</text><rect x="4" y="68" width="120" height="56" rx="4" fill="#3b5268"/><text x="64" y="104" font-family="WenQuanYi Zen Hei" font-size="23" font-weight="700" text-anchor="middle" fill="#fff3d5">전시실</text><rect x="132" y="68" width="120" height="56" rx="4" fill="#d8c49c"/><text x="192" y="103" font-family="WenQuanYi Zen Hei" font-size="21" font-weight="700" text-anchor="middle" fill="#514933">안내</text></svg>`, 256, 128);
  return Promise.all([geology, mineral, labels]);
}
