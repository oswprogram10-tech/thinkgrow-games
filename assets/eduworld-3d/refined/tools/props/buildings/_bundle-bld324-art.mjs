import { drawing, woodTexture, PALETTE } from '../../style.mjs';

export const LABELS = {
  nameA: [0, 0, 256, 80], nameB: [256, 0, 256, 80],
  addressA: [0, 84, 80, 36], addressB: [84, 84, 80, 36],
  hours: [168, 84, 160, 48], bin: [336, 84, 80, 48], duty: [420, 84, 88, 40],
  map: [0, 140, 176, 112], safety: [184, 140, 152, 52], service: [344, 140, 164, 52],
};

let cached;
export function bundleTextures() {
  return cached ??= (async () => {
    const text = (x, y, size, s, color = '#fff4d3') =>
      `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle" font-family="WenQuanYi Zen Hei">${s}</text>`;
    const names = [0, 256].map((x, i) => `<g transform="translate(${x},0)">
      <rect width="256" height="80" fill="${i ? '#244958' : '#265b4d'}"/>
      <rect x="4" y="4" width="248" height="72" rx="3" fill="none" stroke="#d8bc72" stroke-width="2"/>
      <path d="M18 21 L36 21 L36 40 Q27 49 18 40Z" fill="#e0bf6b"/>
      <path d="M22 31 L26 36 L33 26" fill="none" stroke="#325d58" stroke-width="3"/>
      ${text(148, 37, 30, '도로 순찰대')}${text(128, 66, 17, '운영동 · 우리 동네 안전지킴이')}
      </g>`).join('');
    const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f5ecd3"/>${names}
      <rect x="0" y="84" width="80" height="36" rx="3" fill="#285f55"/>
      ${text(40, 109, 23, '24-1')}
      <rect x="84" y="84" width="80" height="36" rx="3" fill="#294b65"/>
      ${text(124, 109, 23, '24-2')}
      <rect x="168" y="84" width="160" height="48" fill="#f5ecd3"/>
      ${text(248, 104, 17, '안전한 우리 동네', '#355c53')}${text(248, 124, 13, '24시간 순찰 · 민원 안내', '#43675d')}
      <rect x="336" y="84" width="80" height="48" fill="#477965"/>
      <path d="M369 90 L378 90 L383 99 M386 103 L382 112 L373 112 M369 111 L363 103 L367 95" fill="none" stroke="#fff1ce" stroke-width="3"/>
      ${text(376, 126, 12, '분리배출')}
      <rect x="420" y="84" width="88" height="40" rx="3" fill="#eee6c9"/>
      ${text(464, 110, 20, '근무중', '#2e6657')}
      <rect x="0" y="140" width="176" height="112" fill="#eee7cf"/>
      ${text(88, 159, 15, '우리 동네 순찰안내', '#365851')}
      <path d="M8 175 H168 M8 202 H168 M8 231 H168 M36 168 V246 M88 168 V246 M137 168 V246" stroke="#fff9e7" stroke-width="10"/>
      <path d="M14 232 H86 V176 H154" fill="none" stroke="#c89950" stroke-width="4" stroke-dasharray="7 3"/>
      <path d="M111 171 Q124 178 117 190 T128 211 T116 242" fill="none" stroke="#8cb9b8" stroke-width="9"/>
      <rect x="43" y="180" width="29" height="14" rx="3" fill="#a0b979"/>
      <rect x="143" y="211" width="19" height="14" fill="#b6a68b"/>
      <circle cx="86" cy="203" r="8" fill="#3e7474"/><circle cx="86" cy="203" r="3" fill="#fff2cd"/>
      <rect x="184" y="140" width="152" height="52" fill="#f5ecd3"/>
      ${text(260, 164, 20, '교통 안전', '#315e55')}${text(260, 184, 12, '출동 통로를 비워 주세요', '#48675b')}
      <rect x="344" y="140" width="164" height="52" fill="#355665"/>
      ${text(426, 164, 19, '관계자 출입')}${text(426, 184, 12, '순찰 장비 보관실')}
      </svg>`;

    // Tinted office silhouettes occupy only the bottom of an otherwise flat jade pane.
    const glass = '#9fcdc5';
    const offices = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
      <rect width="256" height="128" fill="${glass}"/>
      <path d="M8 0 H18 V128 H8Z M110 0 H120 V128 H110Z M136 0 H146 V128 H136Z M238 0 H248 V128 H238Z" fill="#cbdbbf"/>
      <path d="M20 100 H107 V105 H20Z M148 101 H234 V106 H148Z" fill="#81aaa0"/>
      <rect x="40" y="69" width="39" height="27" rx="2" fill="#739f99"/>
      <rect x="44" y="73" width="31" height="19" fill="#91bcb4"/>
      <path d="M57 96 H62 V101 H52 V99 H57Z" fill="#70958e"/>
      <rect x="87" y="83" width="12" height="18" fill="#b8c5a6"/>
      <path d="M90 82 V73 M95 83 V75" stroke="#709b8a" stroke-width="3"/>
      <rect x="157" y="73" width="12" height="28" fill="#8cad9d"/>
      <rect x="171" y="78" width="12" height="23" fill="#acbda0"/>
      <rect x="185" y="70" width="12" height="31" fill="#789e9c"/>
      <path d="M160 79 H166 M174 84 H180 M188 77 H194" stroke="#c4d4bc" stroke-width="3"/>
      <path d="M212 95 V70 M211 83 Q193 79 205 73 Q212 76 211 83 M213 78 Q226 63 227 76 Q222 83 213 78" fill="#78a38d" stroke="#78a38d" stroke-width="2"/>
      <path d="M204 90 H222 L220 102 H207Z" fill="#a2b5a1"/>
      </svg>`;
    return [await drawing(labels, 512, 256), await drawing(offices, 256, 128),
      await woodTexture({ base: PALETTE.clay, grain: 0.035 }, { size: 128, seed: 324, marks: false })];
  })();
}
