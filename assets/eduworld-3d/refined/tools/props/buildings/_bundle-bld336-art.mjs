import { drawing, woodTexture } from '../../style.mjs';

// The four buildings embed the same four images and select their own atlas cells.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['#275d50', '#284b70', '#883f31', '#5b3f66'].map((color, i) => `<g transform="translate(${i % 2 * 256} ${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" rx="3" fill="${color}"/>
        <rect x="4" y="4" width="248" height="120" rx="2" fill="none" stroke="#dfbd7c" stroke-width="3"/>
        <text x="128" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="34" fill="#fff3d6">${i < 2 ? '수산물' : '축산물'}</text>
        <text x="128" y="84" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i < 2 ? 36 : 31}" fill="#fff3d6">${i < 2 ? '위판장' : '도매시장동'}</text>
        <text x="128" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e5c88e">${['당일 위판 · A동', '새벽 경매 · B동', '신선 유통 · A동', '냉장 도매 · B동'][i]}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['수산물 위판장', '축산물 도매시장동'].map((name, i) => `<g transform="translate(0 ${i * 32})">
        <rect x="1" y="1" width="254" height="30" fill="${i ? '#883f31' : '#275d50'}"/>
        <text x="128" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="24" fill="#fff3d6">${name}</text>
      </g>`).join('')}
      ${['19-4A', '19-4B', '19-5A', '19-5B'].map((name, i) => `<g transform="translate(${i % 2 * 128} ${64 + Math.floor(i / 2) * 32})">
        <rect x="2" y="2" width="124" height="28" rx="3" fill="${['#275d50', '#284b70', '#883f31', '#5b3f66'][i]}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff3d6">${name}</text>
      </g>`).join('')}
      <text x="128" y="152" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#284b70">관계자 출입구</text>
      ${[['출입구', '접수 · 경매'], ['재활용', '일반쓰레기'], ['영업중', '냉장 보관']].map((pair, r) => pair.map((text, c) => `<g transform="translate(${c * 128} ${160 + r * 32})">
        <rect x="2" y="2" width="124" height="28" rx="2" fill="${c ? '#883f31' : '#275d50'}"/>
        <text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d6">${text}</text>
      </g>`).join('')).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <rect x="3" y="3" width="122" height="122" rx="3" fill="#275d50"/>
      <rect x="131" y="3" width="122" height="122" rx="3" fill="#883f31"/>
      <text x="64" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" font-weight="bold" fill="#fff3d6">오늘의 위판</text>
      <text x="192" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" font-weight="bold" fill="#fff3d6">도매 안내</text>
      ${['06:00  입고', '07:00  경매', '당일 신선 유통'].map((text, i) => `<text x="64" y="${51 + i * 27}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff3d6">${text}</text>`).join('')}
      ${['07:00  입고', '08:00  판매', '냉장 0~4°C'].map((text, i) => `<text x="192" y="${51 + i * 27}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff3d6">${text}</text>`).join('')}
      <rect x="3" y="131" width="122" height="90" rx="3" fill="#8fbcc1"/>
      <path d="M21 170Q52 140 84 170Q52 201 21 170ZM84 170L108 151V189Z" fill="#e9e1ca" stroke="#37656a" stroke-width="3"/>
      <circle cx="34" cy="164" r="3" fill="#284b70"/>
      <path d="M51 153L60 143L68 155M48 185L59 197L68 185" fill="#567a87"/>
      <rect x="131" y="131" width="122" height="90" rx="3" fill="#dfbf9c"/>
      <path d="M160 158H217V190H160ZM159 162L147 149M164 155L163 145M210 156L218 147M215 185L219 204M166 186L162 204" fill="#fff0d5" stroke="#883f31" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="177" cy="168" r="6" fill="#883f31"/>
      <text x="128" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#275d50">당일 입고 · 냉장 유통</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 336, marks: false }),
  ]);
}
