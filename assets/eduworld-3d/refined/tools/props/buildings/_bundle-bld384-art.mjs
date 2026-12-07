import { drawing, woodTexture } from '../../style.mjs';

let cache;
export async function bundleTextures() {
  if (cache) return cache;
  const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="128" fill="#155e4c"/>
    <rect y="128" width="256" height="128" fill="#204e73"/>
    ${[0, 128].map(y => `<g transform="translate(0 ${y})">
      <rect x="5" y="5" width="246" height="118" rx="5" fill="none" stroke="#e7d5a2" stroke-width="2"/>
      <text x="128" y="51" ${font} font-size="25" fill="#fff6d9">어린이 물놀이장</text>
      <text x="128" y="90" ${font} font-size="23" fill="#fff6d9">관리동 · 안전안내</text>
      <path d="M30 108q12 -8 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0" fill="none" stroke="#a7dacb" stroke-width="3"/>
    </g>`).join('')}</svg>`;
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f4ecd5"/>
    <rect width="128" height="32" fill="#175c4c"/><rect x="128" width="128" height="32" fill="#204e73"/>
    <text x="64" y="24" ${font} font-size="24" fill="#fff7d8">14-08</text>
    <text x="192" y="24" ${font} font-size="24" fill="#fff7d8">14-08B</text>
    <g transform="translate(0 32)"><rect width="128" height="96" fill="#eef5dd"/>
      <rect x="5" y="5" width="118" height="86" fill="none" stroke="#1c6858" stroke-width="3"/>
      <text x="64" y="28" ${font} font-size="21" fill="#155b4b">물놀이 안전</text>
      <text x="64" y="53" ${font} font-size="15" fill="#385d53">뛰지 않아요</text>
      <text x="64" y="76" ${font} font-size="15" fill="#385d53">함께 놀아요</text></g>
    <g transform="translate(128 32)"><rect width="128" height="96" fill="#e9f1f3"/>
      <rect x="5" y="5" width="118" height="86" fill="none" stroke="#285b7d" stroke-width="3"/>
      <text x="64" y="28" ${font} font-size="21" fill="#254f72">이용 안내</text>
      <text x="64" y="53" ${font} font-size="15" fill="#254f72">10:00~17:00</text>
      <text x="64" y="76" ${font} font-size="15" fill="#254f72">보호자 동반</text></g>
    <rect y="128" width="256" height="32" fill="#176455"/>
    <text x="128" y="151" ${font} font-size="22" fill="#fff6d8">안전요원 · 응급처치</text>
    <rect y="160" width="128" height="32" fill="#e1ede0"/>
    <rect x="128" y="160" width="128" height="32" fill="#dfe9ef"/>
    <text x="64" y="183" ${font} font-size="22" fill="#245e4c">일반 쓰레기</text>
    <text x="192" y="183" ${font} font-size="22" fill="#254f72">분리수거</text>
    <rect y="192" width="256" height="32" fill="#265b70"/>
    <text x="128" y="215" ${font} font-size="21" fill="#fff5d4">관리실 · 관계자 출입</text>
    <rect y="224" width="128" height="32" fill="#f3dba9"/>
    <text x="64" y="247" ${font} font-size="22" fill="#245c4e">안내 · OPEN</text>
    <text x="192" y="247" ${font} font-size="21" fill="#254f72">씻고 놀아요</text>
  </svg>`;
  cache = [await drawing(sign, 256, 256), await drawing(labels, 256, 256),
    await woodTexture('oak', { size: 128, marks: false })];
  return cache;
}
