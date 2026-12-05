import { drawing, woodTexture } from '../../style.mjs';

// All four venues use these same three images, with atlas coordinates on each label.
let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs><g id="key"><circle cx="-8" cy="0" r="8" fill="none" stroke="#aa7530" stroke-width="4"/><path d="M0 0h20v6m-7-6v6" fill="none" stroke="#aa7530" stroke-width="4"/></g>
      <g id="golf"><path d="M-12 16h28M-2 15v-34l19 7-19 7" fill="none" stroke="#356853" stroke-width="3"/><circle cx="12" cy="13" r="5" fill="#fff2ca"/></g></defs>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect width="256" height="64" fill="#224e46"/><rect x="3" y="3" width="250" height="58" rx="3" fill="none" stroke="#d8b873" stroke-width="2"/><circle cx="34" cy="32" r="22" fill="#f1ddb0"/><use href="#key" x="34" y="32"/><text x="157" y="29" font-size="28" fill="#fff0c9">방탈출</text><text x="157" y="51" font-size="18" fill="#f2d18d">체험관 · 열쇠의 방</text>
      <rect y="64" width="256" height="64" fill="#273d60"/><rect x="3" y="67" width="250" height="58" rx="3" fill="none" stroke="#ddb779" stroke-width="2"/><circle cx="34" cy="96" r="22" fill="#efdaac"/><use href="#key" x="34" y="96"/><text x="157" y="93" font-size="28" fill="#fff0c9">방탈출</text><text x="157" y="115" font-size="18" fill="#f2d18d">체험관 · 비밀의 방</text>
      <rect y="128" width="256" height="64" fill="#285f36"/><rect x="3" y="131" width="250" height="58" rx="3" fill="none" stroke="#edcf75" stroke-width="2"/><circle cx="34" cy="160" r="22" fill="#dfd59d"/><use href="#golf" x="34" y="160"/><text x="157" y="157" font-size="26" fill="#fff0c9">미니골프</text><text x="157" y="179" font-size="18" fill="#f6de91">실내 미니골프장</text>
      <rect y="192" width="256" height="64" fill="#1c5861"/><rect x="3" y="195" width="250" height="58" rx="3" fill="none" stroke="#edcf75" stroke-width="2"/><circle cx="34" cy="224" r="22" fill="#e8d7a0"/><use href="#golf" x="34" y="224"/><text x="157" y="221" font-size="26" fill="#fff0c9">미니골프</text><text x="157" y="243" font-size="18" fill="#f6de91">실내 미니골프장</text>
      </g></svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect width="256" height="256" fill="#f0ddb1"/>
      <g fill="#284e49"><rect x="2" y="2" width="60" height="28" rx="3"/><rect x="66" y="2" width="60" height="28" rx="3"/><rect x="130" y="2" width="60" height="28" rx="3"/><rect x="194" y="2" width="60" height="28" rx="3"/></g>
      <g fill="#fff1c9" font-size="17"><text x="32" y="22">16-10</text><text x="96" y="22">16-12</text><text x="160" y="22">16-11</text><text x="224" y="22">16-13</text></g>
      <rect y="32" width="128" height="32" fill="#ad713c"/><text x="64" y="54" fill="#fff2c9" font-size="20">영업중</text>
      <rect x="128" y="32" width="128" height="32" fill="#2d574d"/><text x="192" y="54" fill="#ffedc6" font-size="18">관계자 출입문</text>
      <rect y="64" width="128" height="32" fill="#d7b76b"/><text x="64" y="86" fill="#294b43" font-size="17">재활용</text><rect x="128" y="64" width="128" height="32" fill="#335b50"/><text x="192" y="86" fill="#f2deb3" font-size="17">일반쓰레기</text>
      <rect y="96" width="128" height="128" fill="#234b45"/><rect x="5" y="101" width="118" height="118" fill="none" stroke="#d9bb77" stroke-width="3"/><text x="64" y="124" fill="#f9df9b" font-size="18">오늘의 미션</text><path d="M20 142h25v16h24v-16h38v47H85v-17H65v26H34v-15H20z" fill="none" stroke="#d6c997" stroke-width="4"/><text x="64" y="213" fill="#fff0cb" font-size="13">두뇌를 깨우는 60분</text>
      <rect x="128" y="96" width="128" height="128" fill="#235b46"/><rect x="133" y="101" width="118" height="118" fill="none" stroke="#dec878" stroke-width="3"/><text x="192" y="124" fill="#f9df9b" font-size="18">오늘도 홀인원!</text><path d="M150 188q-12-39 17-43h43q25 0 25 20v28h-30v-21h-30v27z" fill="#8dba70"/><circle cx="220" cy="184" r="6" fill="#173b32"/><path d="M221 178v-34l15 7-15 5" stroke="#fff1c2" stroke-width="2" fill="#e9ac57"/><text x="192" y="213" fill="#fff0cb" font-size="13">친구와 함께 즐겨요</text>
      <text x="64" y="246" fill="#304e45" font-size="15">11:00 – 21:00</text><text x="192" y="246" fill="#304e45" font-size="15">안전하게 즐겨요</text>
      </g></svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 238 }),
  ]);
}
