import { drawing } from '../../style.mjs';

export async function houseSigns(suspended) {
  const title = suspended ? '현수 플랫폼 주택' : '수목 플랫폼 주택';
  const subtitle = suspended ? '바람길 전망집' : '나무 위 쉼터';
  const sign = suspended ? '#435a6a' : '#45684c';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128" viewBox="0 0 256 128">
    <rect x="4" y="4" width="248" height="76" rx="7" fill="${sign}" stroke="#ead9ad" stroke-width="4"/>
    <text x="128" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" font-weight="bold" fill="#fff5d9">${title}</text>
    <text x="128" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#e8d59e">${subtitle}</text>
    <rect x="14" y="89" width="102" height="31" rx="4" fill="#f1e7ca" stroke="#72563a" stroke-width="3"/>
    <text x="65" y="111" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" font-weight="bold" fill="#4b4439">12-3</text>
    <rect x="130" y="92" width="108" height="25" rx="3" fill="#f1e7ca" stroke="#72563a" stroke-width="2"/>
    <text x="184" y="110" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#4b4439">동네 쉼터</text>
  </svg>`;
  return [await drawing(svg, 256, 128)];
}
