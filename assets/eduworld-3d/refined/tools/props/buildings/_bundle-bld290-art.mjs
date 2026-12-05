import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// All four buildings embed the same five texture images and select atlas cells.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['라디오방송국', '라디오방송국', '음악녹음 스튜디오', '음악녹음 스튜디오'].map((name, i) => `<g transform="translate(${i % 2 * 256} ${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" rx="4" fill="${['#254f45', '#293e66', '#593852', '#244d61'][i]}"/>
        <rect x="4" y="4" width="248" height="120" rx="3" fill="none" stroke="#dec18b" stroke-width="3"/>
        <text x="128" y="54" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i < 2 ? 34 : 26}" fill="#fff0cf">${name}</text>
        <text x="128" y="98" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#e5c98d">${['동네의 목소리 · FM 89.1', '열린 방송 · FM 93.5', '목소리와 음악을 담다', '녹음 · 연습 · 함께 만드는 음악'][i]}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['8-2A', '8-2B', '8-3A', '8-3B'].map((name, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${i < 2 ? '#254f45' : '#593852'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="24" fill="#fff0cf">${name}</text></g>`).join('')}
      <rect x="3" y="67" width="122" height="91" rx="3" fill="#254f45"/>
      <text x="64" y="89" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0cf">오늘의 방송</text>
      <text x="64" y="114" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff0cf">09:00 동네소식</text>
      <text x="64" y="137" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e5c98d">14:00 음악산책</text>
      <rect x="131" y="67" width="122" height="91" rx="3" fill="#593852"/>
      <text x="192" y="89" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0cf">녹음 안내</text>
      <text x="192" y="114" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff0cf">보컬 · 연습 · 합주</text>
      <text x="192" y="137" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e5c98d">10:00 - 20:00</text>
      <rect x="3" y="163" width="122" height="28" rx="3" fill="#a64f3e"/><text x="64" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0cf">방송중</text>
      <rect x="131" y="163" width="122" height="28" rx="3" fill="#a64f3e"/><text x="192" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff0cf">녹음중</text>
      <text x="128" y="213" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#254f45">관계자 출입구</text>
      <text x="64" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#254f45">종이</text>
      <text x="192" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#244d61">재활용</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[0, 1, 2, 3].map(i => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})">
        <rect width="128" height="128" fill="#9fcfc5"/>
        <path d="M9 0V106M119 0V106" stroke="${i < 2 ? '#ddc693' : '#c6afcd'}" stroke-width="8"/>
        <path d="M15 99H113" stroke="#95633e" stroke-width="7"/>
        ${i === 0 ? `<rect x="21" y="47" width="54" height="38" rx="3" fill="#344350"/><rect x="25" y="51" width="46" height="28" fill="#72aeb6"/><path d="M28 66H33L36 57L40 72L44 61L49 67L54 55L58 70L63 62H68" fill="none" stroke="#e4e6bd" stroke-width="2"/><path d="M48 85V94M36 95H60" stroke="#344350" stroke-width="4"/><rect x="83" y="61" width="17" height="20" rx="6" fill="#e6d6aa"/><path d="M80 72Q80 91 103 84M92 84V96" fill="none" stroke="#344350" stroke-width="3"/>` : ''}
        ${i === 1 ? `<rect x="19" y="72" width="89" height="22" rx="2" fill="#425258"/>${Array.from({ length: 9 }, (_, j) => `<path d="M${25 + j * 9} 77V88" stroke="#e4c891" stroke-width="2"/>`).join('')}<rect x="27" y="26" width="15" height="31" rx="7" fill="#d7c394"/><path d="M23 42Q23 63 46 51M35 57V69M27 70H42" fill="none" stroke="#344350" stroke-width="3"/><rect x="63" y="30" width="32" height="29" rx="2" fill="#344350"/><path d="M68 44H72L75 37L79 51L83 40L88 46" fill="none" stroke="#badbd5" stroke-width="2"/>` : ''}
        ${i === 2 ? `<rect x="20" y="74" width="88" height="21" rx="2" fill="#433b49"/>${Array.from({ length: 12 }, (_, j) => `<rect x="${24 + j * 6.6}" y="77" width="5.6" height="14" fill="#f0e4c9"/>${j % 4 !== 0 ? `<rect x="${27 + j * 6.6}" y="77" width="2.8" height="8" fill="#433b49"/>` : ''}`).join('')}<rect x="25" y="34" width="23" height="29" rx="2" fill="#433b49"/><circle cx="36.5" cy="49" r="8" fill="#a5c6c5"/><rect x="69" y="30" width="22" height="33" rx="2" fill="#433b49"/><circle cx="80" cy="46" r="8" fill="#cbb0cd"/>` : ''}
        ${i === 3 ? `<path d="M46 33L42 66Q26 66 29 84Q32 97 48 91Q65 96 66 81Q68 68 51 65L55 34Z" fill="#c58e54" stroke="#594549" stroke-width="2"/><circle cx="47" cy="78" r="5" fill="#594549"/><path d="M48 36V88M52 36L49 88" stroke="#f2dfae" stroke-width="1"/><rect x="79" y="47" width="14" height="25" rx="6" fill="#d7c394"/><path d="M75 59Q75 79 98 69M86 75V96" fill="none" stroke="#433b49" stroke-width="3"/>` : ''}
        <path d="M21 113H107" stroke="#b0c9b6" stroke-width="2"/>
      </g>`).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 290, size: 128, marks: false }),
    brickTexture(P.sand, { size: 128, rows: 6, seed: 290, mortar: P.cream }),
  ]);
}
