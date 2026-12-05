import { drawing, metalTexture, woodTexture, PALETTE as P } from '../../style.mjs';

// All three museums use the same five small images. Only the main sign atlas exceeds 256 px.
let shared;
export function museumTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      ${[
        ['#285e4c', '지질박물관', '암석 · 지층 · 지구의 역사'],
        ['#24455c', '지질박물관', '화산 · 지진 · 지구 탐험'],
        ['#3c6141', '광물박물관', '반짝이는 돌의 비밀'],
        ['#5a4a6e', '광물박물관', '보석 · 결정 · 광석 이야기'],
      ].map(([bg, title, subtitle], i) => `<g transform="translate(0,${i * 128})">
        <rect width="512" height="128" fill="${bg}"/>
        <rect x="6" y="6" width="500" height="116" rx="5" fill="none" stroke="#dfb76e" stroke-width="3"/>
        <path d="M31 77L48 32L67 77Z" fill="#f2dfac"/><circle cx="62" cy="40" r="10" fill="#c99e48"/>
        <text x="287" y="64" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="58" font-weight="bold" fill="#fff0c9">${title}</text>
        <text x="287" y="102" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#f1d6a3">${subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f7e9bf"/>
      <rect x="2" y="2" width="252" height="50" rx="4" fill="#285e4c"/>
      <text x="128" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff1c9">관람 안내 09–18시</text>
      <text x="128" y="45" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff1c9">매주 월요일 휴관</text>
      ${['03-1', '03-2', '04-2'].map((t, i) => `<rect x="${i * 85 + 3}" y="59" width="79" height="39" rx="4" fill="${i === 1 ? '#24455c' : '#285e4c'}"/><text x="${i * 85 + 42}" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff1c9">${t}</text>`).join('')}
      <text x="128" y="129" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#285e4c">직원 출입구</text>
      <rect x="3" y="144" width="122" height="56" rx="4" fill="#24455c"/>
      <text x="64" y="167" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff1c9">오늘의 탐험</text>
      <text x="64" y="189" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff1c9">어린이 해설</text>
      <rect x="131" y="144" width="122" height="56" rx="4" fill="#3c6141"/>
      <text x="192" y="167" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff1c9">화석 발굴</text>
      <text x="192" y="189" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff1c9">체험 교실</text>
      <rect x="3" y="210" width="122" height="42" rx="3" fill="#24455c"/>
      <text x="64" y="239" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff1c9">재활용</text>
      <rect x="131" y="210" width="122" height="42" rx="3" fill="#285e4c"/>
      <text x="192" y="239" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff1c9">일반</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#efdca7"/>
      <rect x="0" width="80" height="160" fill="#32684c"/>
      <path d="M39 116Q6 58 49 21Q82 65 39 116M40 112L49 29M43 79L22 64M46 59L64 47M41 96L58 79" fill="none" stroke="#dce7a5" stroke-width="4"/>
      <text x="40" y="144" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff0c4">생명의 숲</text>
      <rect x="88" width="80" height="160" fill="#2d4d65"/>
      <circle cx="128" cy="68" r="31" fill="#d9b974"/>
      <path d="M142 85C109 101 95 60 120 47C140 35 155 68 136 76C124 83 116 65 127 60C133 57 137 66 131 69" fill="none" stroke="#795d35" stroke-width="4"/>
      ${Array.from({ length: 12 }, (_, i) => `<path d="M128 38L128 46" stroke="#795d35" stroke-width="2" transform="rotate(${i * 30} 128 68)"/>`).join('')}
      <text x="128" y="125" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff0c4">지구의 기록</text>
      <text x="128" y="144" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#fff0c4">화석 · 광물</text>
      <rect x="176" width="80" height="160" fill="#557245"/>
      <path d="M216 30L238 62L226 112L206 112L194 62Z" fill="#cdb8e8"/><path d="M216 30L216 112M194 62L238 62M206 112L216 62L226 112" fill="none" stroke="#7c64a3" stroke-width="2"/>
      <text x="216" y="144" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff0c4">광물 탐험</text>
      <rect x="4" y="170" width="120" height="82" rx="3" fill="#fff0ca" stroke="#b39562" stroke-width="2"/>
      <path d="M24 219L45 183L66 219Z" fill="#5a987f"/><path d="M55 220L77 190L101 220Z" fill="#be8759"/>
      <text x="64" y="241" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#315a4c">자연을 만나요</text>
      <rect x="132" y="170" width="120" height="82" rx="3" fill="#fff0ca" stroke="#b39562" stroke-width="2"/>
      <path d="M148 210Q163 191 184 207L192 182L206 182L208 191L200 193L196 219L182 220L179 229L173 229L174 218L160 214L152 227L146 225L153 211Z" fill="#628553"/>
      <text x="192" y="243" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#315a4c">화석 발굴 교실</text>
    </svg>`, 256, 256),
    metalTexture(P.white, { size: 128, seed: 224 }),
    woodTexture('oak', { size: 128, marks: false, seed: 224 }),
  ]);
}
