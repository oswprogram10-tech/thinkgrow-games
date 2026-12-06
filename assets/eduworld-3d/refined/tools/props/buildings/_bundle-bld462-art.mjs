import { drawing, woodTexture } from '../../style.mjs';

// All three houses share these three small images, including the wood finish.
let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f2e6c6"/>
      ${[
        ['4세대형', '#265a50'], ['모퉁이형', '#2b5269'],
      ].map(([line, ink], i) => `<g transform="translate(${i * 256} 0)">
        <rect x="2" y="2" width="252" height="124" rx="5" fill="${ink}"/>
        <rect x="7" y="7" width="242" height="114" rx="3" fill="none" stroke="#e5cd91" stroke-width="2"/>
        <text x="128" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="35" font-weight="bold" fill="#fff1cf">저층 소규모</text>
        <text x="128" y="82" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="35" font-weight="bold" fill="#fff1cf">다세대 주택</text>
        <text x="128" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#e7d4a7">${line}</text>
      </g>`).join('')}
      <g transform="translate(0 128)">
        <rect x="2" y="2" width="508" height="124" rx="5" fill="#36594c"/>
        <rect x="7" y="7" width="498" height="114" rx="3" fill="none" stroke="#e5cd91" stroke-width="2"/>
        <path d="M23 49 L45 29 L67 49 M29 47 V90 H61 V47 M41 90 V68 H51 V90" fill="none" stroke="#f5e9c9" stroke-width="4"/>
        <text x="287" y="60" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="40" font-weight="bold" fill="#fff1cf">저층 소규모 다세대</text>
        <text x="287" y="100" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#e7d4a7">작은 공용 홀 · 이웃 쉼터</text>
      </g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f4e9ce"/>
      ${['30-2', '30-3', '30-4'].map((n, i) => `<g transform="translate(${i * 84} 0)">
        <rect x="2" y="2" width="80" height="30" rx="3" fill="#315c57"/>
        <text x="42" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff1cb">${n}</text>
      </g>`).join('')}
      ${['101', '102', '201', '202'].map((n, i) => `<g transform="translate(${i * 64} 36)">
        <rect x="1" y="1" width="62" height="26" rx="2" fill="#f7edcf"/>
        <text x="32" y="21" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#35564d">${n}</text>
      </g>`).join('')}
      <rect y="68" width="256" height="28" fill="#315c50"/>
      <text x="128" y="89" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff1cd">함께 사는 우리 집</text>
      <rect y="100" width="128" height="32" fill="#375c6b"/>
      <rect x="128" y="100" width="128" height="32" fill="#59774c"/>
      <text x="64" y="124" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0cb">일반 쓰레기</text>
      <text x="192" y="124" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0cb">분리 수거</text>
      <rect x="4" y="140" width="248" height="72" fill="#fff1d3" stroke="#426957" stroke-width="3"/>
      <text x="128" y="166" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#355a4c">이웃 소식</text>
      <text x="128" y="186" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#697761">매주 토요일 화분 가꾸기</text>
      <text x="128" y="203" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#697761">함께 쓰는 공간을 아껴요</text>
      <text x="128" y="242" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#375b51">공동 현관</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 462 }),
  ]);
  return cached;
}
