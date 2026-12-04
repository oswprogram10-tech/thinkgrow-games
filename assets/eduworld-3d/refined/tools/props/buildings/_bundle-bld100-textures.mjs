import { drawing, woodTexture, brickTexture, PALETTE } from '../../style.mjs';

// Both sign atlases and the two surface textures are identical across all four models.
export async function bundleTextures() {
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f8f4e8"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="0" y="0" width="512" height="80" fill="#356f70"/>
      <text x="256" y="43" font-size="38" fill="#fff7da">레슬링 훈련장</text>
      <text x="256" y="66" font-size="15" fill="#e9eed5">기초 체력 · 함께하는 스포츠</text>
      <rect x="0" y="80" width="512" height="80" fill="#66517b"/>
      <text x="256" y="124" font-size="39" fill="#fff3dc">댄스스튜디오</text>
      <text x="256" y="147" font-size="15" fill="#f4e1ee">발레 · 리듬 · 우리 동네 댄스</text>
      <rect x="0" y="160" width="128" height="48" fill="#356f70"/>
      <text x="64" y="192" font-size="26" fill="#fff7da">영업중</text>
      <rect x="128" y="160" width="128" height="48" fill="#ede1c1"/>
      <text x="192" y="192" font-size="25" fill="#514b50">12-3</text>
      <rect x="256" y="160" width="128" height="48" fill="#ede1c1"/>
      <text x="320" y="192" font-size="25" fill="#514b50">12-5</text>
      <rect x="384" y="160" width="128" height="48" fill="#66517b"/>
      <text x="448" y="192" font-size="23" fill="#fff3dc">출입문</text>
      <text x="128" y="229" font-size="18" fill="#356f70">레슬링 교실</text>
      <text x="128" y="248" font-size="15" fill="#665f63">09:00 ~ 21:00</text>
      <text x="384" y="229" font-size="18" fill="#66517b">오늘도 춤추자</text>
      <text x="384" y="248" font-size="15" fill="#665f63">10:00 ~ 22:00</text>
    </g>
  </svg>`, 512, 256);
  const notices = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" fill="#f8f4e8"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="5" y="5" width="118" height="29" rx="3" fill="#356f70"/>
      <text x="64" y="26" font-size="18" fill="#fff7da">레슬링 교실</text>
      <g fill="none" stroke="#799a9c" stroke-width="3">
        <circle cx="56" cy="57" r="12"/><circle cx="73" cy="57" r="12"/>
      </g>
      <text x="64" y="88" font-size="13" fill="#356f70">기초반 · 청소년반</text>
      <text x="64" y="106" font-size="12" fill="#665f63">09:00 ~ 21:00</text>
      <text x="64" y="121" font-size="10" fill="#665f63">운동화 · 물병 준비</text>
      <rect x="133" y="5" width="118" height="29" rx="3" fill="#66517b"/>
      <text x="192" y="26" font-size="18" fill="#fff3dc">댄스 시간표</text>
      <g stroke="#a38cac" stroke-width="3" fill="none" stroke-linecap="round">
        <circle cx="195" cy="46" r="4" fill="#a38cac"/>
        <path d="M193 52l-6 14m-13-13l29 7m-16 6l-12 9m12-9l15 9"/>
      </g>
      <text x="192" y="88" font-size="13" fill="#66517b">발레 · 리듬 댄스</text>
      <text x="192" y="106" font-size="12" fill="#665f63">10:00 ~ 22:00</text>
      <text x="192" y="121" font-size="10" fill="#665f63">오늘도 함께 춤추자</text>
    </g>
  </svg>`, 256, 128);
  return [atlas, await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(PALETTE.clay, { size: 128, rows: 7, mortar: PALETTE.cream }), notices];
}
