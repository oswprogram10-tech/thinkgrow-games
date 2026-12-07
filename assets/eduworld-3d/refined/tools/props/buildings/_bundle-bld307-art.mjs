import { drawing, woodTexture } from '../../style.mjs';

export const NAMES = ['공항 위성탑승동', '공항 위성탑승동', '공항 환승터미널', '공항 환승터미널'];
export const INKS = ['#285f58', '#354c78', '#9d593e', '#285d70'];
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${NAMES.map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="3" fill="${INKS[i]}"/>
        <rect x="3" y="3" width="506" height="58" rx="2" fill="none" stroke="#dfbd79" stroke-width="2"/>
        <path d="M20 36L67 30L47 10L39 12L47 29L28 27L20 18L15 20L20 32L17 39Z" fill="#fff3d5"/>
        <text x="276" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" fill="#fff4da">${name}</text>
        <text x="278" y="54" text-anchor="middle" font-family="sans-serif" font-size="13" letter-spacing="2" fill="#e8cc91">${i < 2 ? 'SATELLITE CONCOURSE' : 'TRANSFER TERMINAL'} · ${i % 2 ? 'B' : 'A'}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['10-6A', '10-6B', '10-7A', '10-7B'].map((s, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="2" fill="${INKS[i]}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff4da">${s}</text></g>`).join('')}
      <rect x="2" y="66" width="124" height="60" fill="#285f58"/>
      <text x="64" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4da">탑승 안내</text><text x="64" y="116" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#dfbd79">GATES 01–04</text>
      <rect x="130" y="66" width="124" height="60" fill="#285d70"/>
      <text x="192" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff4da">환승 안내</text><text x="192" y="116" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#dfbd79">A → B · 5 MIN</text>
      <rect x="2" y="130" width="252" height="28" fill="#285f58"/><text x="128" y="152" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff4da">관계자 출입구</text>
      <text x="64" y="182" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#285f58">탑승 입구 →</text><text x="192" y="182" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#285d70">환승 입구 →</text>
      <text x="64" y="213" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#285f58">종이</text><text x="192" y="213" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#285d70">재활용</text>
      <rect x="2" y="226" width="124" height="28" fill="#9d593e"/><text x="64" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4da">수하물 보관</text>
      <rect x="130" y="226" width="124" height="28" fill="#354c78"/><text x="192" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4da">도움 안내</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <rect x="3" y="3" width="250" height="122" rx="3" fill="#193b48"/>
      <text x="128" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff1ce">출발 · DEPARTURES</text>
      ${['09:10　제주　01', '09:35　부산　02', '10:00　서울　03'].map((s, i) => `<text x="16" y="53" transform="translate(0 ${i * 29})" font-family="WenQuanYi Zen Hei" font-size="19" fill="${i === 0 ? '#e5c773' : '#dbede5'}">${s}</text>`).join('')}
      <rect x="3" y="131" width="250" height="122" rx="3" fill="#fff2d6" stroke="#285d70" stroke-width="4"/>
      <text x="128" y="156" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#285d70">환승 · CONNECTIONS</text>
      <path d="M33 197H223M128 197V231" fill="none" stroke="#51868d" stroke-width="9"/>
      ${[33, 128, 223].map((x, i) => `<circle cx="${x}" cy="197" r="12" fill="#e5c773" stroke="#285d70" stroke-width="3"/><text x="${x}" y="181" text-anchor="middle" font-family="sans-serif" font-size="17" fill="#285d70">${['A', '환승', 'B'][i]}</text>`).join('')}
      <text x="75" y="240" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#285d70">도보 5분</text><text x="183" y="240" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#285d70">셔틀 →</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 307, marks: false }),
  ]);
}
