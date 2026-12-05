import { drawing, labelTexture, roofTexture, woodTexture } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#315f55"/>
      <rect x="7" y="7" width="498" height="114" rx="8" fill="none" stroke="#f3dfad" stroke-width="4"/>
      <circle cx="57" cy="64" r="27" fill="#f3dfad"/><path d="M42 75Q57 45 72 75" fill="none" stroke="#315f55" stroke-width="5"/>
      <text x="303" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="47" fill="#fff8df">가족상담센터</text>
      <text x="303" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#d9efe4">마음이 쉬어가는 곳</text>
      <rect y="128" width="512" height="128" fill="#c66d4e"/>
      <rect x="7" y="135" width="498" height="114" rx="8" fill="none" stroke="#fff0ca" stroke-width="4"/>
      <circle cx="57" cy="193" r="28" fill="#fff0ca"/><circle cx="49" cy="190" r="4" fill="#c66d4e"/><circle cx="65" cy="190" r="4" fill="#c66d4e"/><path d="M43 203Q57 216 71 203" fill="none" stroke="#c66d4e" stroke-width="4"/>
      <text x="310" y="206" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="43" fill="#fff8df">지역 아동센터</text>
      <text x="310" y="232" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0ca">함께 배우고 함께 놀아요</text>
    </svg>`, 512, 256),
    labelTexture([{ text: '영업중', size: 34 }, { text: '안내 · 02-1234', size: 22 }], { width: 320, height: 140, paper: '#fff5d8', border: '#4b756d', out: [256, 112] }),
    roofTexture([82, 104, 112], { size: 256, rows: 7, seed: 267 }),
    woodTexture('oak', { size: 128, marks: false, seed: 267 }),
  ]);
}
