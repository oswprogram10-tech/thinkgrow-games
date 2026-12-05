import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

// Both building types and their A/B variants share these five images.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#315f55"/>
      <rect x="5" y="5" width="502" height="118" rx="5" fill="none" stroke="#dec18b" stroke-width="3"/>
      <g fill="none" stroke="#fff2d5" stroke-width="7" stroke-linecap="round">
        <path d="M27 92L66 36M29 29L23 43L37 54L49 47M58 83L73 95"/>
        <circle cx="67" cy="100" r="10"/>
      </g>
      <text x="296" y="55" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="48" fill="#fff2d5">공유 이동수단</text>
      <text x="296" y="102" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="37" fill="#fff2d5">정비동 · 점검과 수리</text>
      <rect y="128" width="512" height="128" fill="#304f68"/>
      <rect x="5" y="133" width="502" height="118" rx="5" fill="none" stroke="#dec18b" stroke-width="3"/>
      <g fill="none" stroke="#fff2d5" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="27" cy="220" r="10"/><circle cx="75" cy="220" r="10"/>
        <path d="M27 210H65L60 162H46M59 162H72M65 208L75 220"/>
        <path d="M32 158L20 181H35L27 198" stroke="#dec18b"/>
      </g>
      <text x="296" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="48" fill="#fff2d5">전동킥보드</text>
      <text x="296" y="230" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="37" fill="#fff2d5">관리센터 · 안전점검</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['09-6A', '09-6B', '09-7A', '09-7B'].map((s, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 32 + 2}" width="122" height="28" rx="3" fill="${i < 2 ? '#315f55' : '#304f68'}"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 32 + 24}" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff2d5">${s}</text>`).join('')}
      <rect x="3" y="66" width="250" height="32" rx="4" fill="#315f55"/>
      <text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff2d5">운영중 09–18시</text>
      <text x="128" y="122" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#304f68">직원 출입구</text>
      <rect x="2" y="130" width="124" height="60" rx="4" fill="#315f55"/>
      <text x="64" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2d5">정비 접수</text>
      <text x="64" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e4d3a6">자전거 · 이동수단</text>
      <rect x="130" y="130" width="124" height="60" rx="4" fill="#304f68"/>
      <text x="192" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2d5">안전 점검</text>
      <text x="192" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e4d3a6">브레이크 · 배터리</text>
      <rect x="2" y="194" width="124" height="28" rx="3" fill="#315f55"/>
      <rect x="130" y="194" width="124" height="28" rx="3" fill="#304f68"/>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff2d5">재활용</text>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff2d5">폐배터리</text>
      <text x="64" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#315f55">공기 주입</text>
      <text x="192" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#304f68">충전 · 반납</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#9fcfc5"/>
      <g stroke-linejoin="round" stroke-linecap="round">
        <g transform="translate(0 0)">
          <path d="M9 103H119M18 105V119M109 105V119" fill="none" stroke="#a78351" stroke-width="5"/>
          <g fill="none" stroke="#4c626a" stroke-width="4"><circle cx="32" cy="85" r="15"/><circle cx="95" cy="85" r="15"/>
            <path d="M32 85L49 53L65 85H32L78 55L95 85M45 52H58M77 55L75 46H85" stroke="#397c70"/>
          </g>
          <path d="M15 25H113" stroke="#cfb57f" stroke-width="4"/>
          <path d="M31 27V43M53 27V39M75 27V43M98 27V38" stroke="#536c70" stroke-width="4"/>
          <rect x="89" y="94" width="23" height="9" rx="2" fill="#d59576"/>
        </g>
        <g transform="translate(128 0)">
          <path d="M10 106H118M19 109V120M109 109V120" fill="none" stroke="#a78351" stroke-width="5"/>
          <rect x="17" y="79" width="34" height="25" rx="3" fill="#426977"/>
          <path d="M23 78V70H44V78" fill="none" stroke="#426977" stroke-width="4"/>
          <rect x="65" y="67" width="39" height="37" rx="2" fill="#e9d6a5"/>
          <circle cx="84" cy="85" r="12" fill="none" stroke="#536c70" stroke-width="4"/>
          <path d="M20 34Q20 14 37 14Q54 14 54 34Z" fill="#d59576"/>
          <path d="M75 23H106M75 32H106M75 41H99" stroke="#536c70" stroke-width="4"/>
        </g>
        <g transform="translate(0 128)">
          <path d="M8 107H120M20 110V120M108 110V120" fill="none" stroke="#a78351" stroke-width="5"/>
          <g fill="none" stroke="#456676" stroke-width="4">
            <circle cx="26" cy="96" r="8"/><circle cx="70" cy="96" r="8"/>
            <path d="M26 88H64L59 36H48M56 36H72M64 88L70 96"/>
          </g>
          <path d="M87 30L77 51H88L81 70" fill="none" stroke="#e2c277" stroke-width="5"/>
          <rect x="93" y="77" width="20" height="29" rx="2" fill="#d59576"/>
          <path d="M98 83H108M103 78V88" stroke="#f2ead6" stroke-width="3"/>
        </g>
        <g transform="translate(128 128)">
          <path d="M8 64H120M8 107H120" stroke="#a78351" stroke-width="5"/>
          ${[18, 52, 86].map((x, i) => `<rect x="${x}" y="80" width="24" height="25" rx="2" fill="${['#426977', '#d59576', '#6a8e70'][i]}"/><rect x="${x + 8}" y="75" width="8" height="6" fill="#536c70"/><path d="M${x + 6} 91H${x + 18}M${x + 12} 85V97" stroke="#f2ead6" stroke-width="2"/><path d="M${x - 1} 49Q${x - 1} 25 ${x + 12} 25Q${x + 25} 25 ${x + 25} 49Z" fill="${['#d59576', '#426977', '#dec18b'][i]}"/>`).join('')}
        </g>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 379, marks: false }),
    brickTexture(P.sand, { size: 128, seed: 379, rows: 5, mortar: P.cream }),
  ]);
}
