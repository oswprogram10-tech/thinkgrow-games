import { PALETTE, brickTexture, woodTexture, drawing } from '../../style.mjs';

// Exactly the same four images are used by both buildings.
export async function artwork() {
  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#386b69"/>
    <rect width="512" height="128" rx="8" fill="#386b69"/>
    <rect x="7" y="7" width="498" height="114" rx="4" fill="none" stroke="#efdea6" stroke-width="3"/>
    <g fill="#f5e6bb"><path d="M26 82V43h8v29a10 10 0 1 0 5 9V53l23-6v24a10 10 0 1 0 5 9V31l-33 9v35a10 10 0 1 0-8 7Z"/></g>
    <text x="287" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="39" font-weight="bold" fill="#fff6dc">야외공연장 무대동</text>
    <text x="287" y="98" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#efdea6">동네 문화마당 · 함께 만드는 무대</text>
    <rect x="4" y="132" width="184" height="120" rx="4" fill="none" stroke="#efdea6" stroke-width="3"/>
    <text x="96" y="177" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" font-weight="bold" fill="#fff6dc">야외공연장</text>
    <text x="96" y="224" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="37" font-weight="bold" fill="#fff6dc">무대동</text>
  </svg>`;
  const details = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#fff4d9"/>
    <rect x="3" y="3" width="122" height="186" rx="4" fill="#d58269"/>
    <text x="64" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff9e7">우리동네</text>
    <text x="64" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" font-weight="bold" fill="#fff9e7">작은 음악회</text>
    <path d="M17 150Q34 114 64 131T111 111V173H17Z" fill="#f2d48b"/>
    <path d="M52 113V79l27-5v30M52 83l27-5" fill="none" stroke="#fff9e7" stroke-width="5"/>
    <ellipse cx="44" cy="114" rx="9" ry="6" fill="#fff9e7"/><ellipse cx="71" cy="105" rx="9" ry="6" fill="#fff9e7"/>
    <text x="64" y="169" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#655044">토요일 오후 3시</text>
    <rect x="131" y="3" width="122" height="186" rx="4" fill="#597e87"/>
    <text x="192" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff3d5">공연 안내</text>
    <path d="M141 48h102M141 77h102M141 106h102M141 135h102" stroke="#a6c4bf" stroke-width="2"/>
    <g font-family="WenQuanYi Zen Hei" font-size="12" fill="#fff3d5" text-anchor="middle">
      <text x="192" y="68">음악 · 연극 · 춤</text><text x="192" y="98">우리들의 무대</text>
      <text x="192" y="127">모두 함께 즐겨요</text><text x="192" y="157">문화마당 안내소</text>
    </g>
    <rect x="3" y="195" width="122" height="58" rx="4" fill="#386b69"/>
    <text x="64" y="219" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff3d5">문화길</text>
    <text x="64" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff3d5">20-12</text>
    <rect x="131" y="195" width="122" height="26" rx="3" fill="#f3dda3"/>
    <text x="192" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#386b69">공연 준비중</text>
    <rect x="131" y="227" width="58" height="26" rx="2" fill="#386b69"/>
    <text x="160" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#fff3d5">관계자</text>
    <rect x="195" y="227" width="58" height="26" rx="2" fill="#597e87"/>
    <text x="224" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#fff3d5">분리수거</text>
  </svg>`;
  return [
    await brickTexture(PALETTE.sand, { size: 128, rows: 8, mortar: PALETTE.cream, seed: 143 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 143 }),
    await drawing(sign, 512, 256),
    await drawing(details, 256, 256),
  ];
}
