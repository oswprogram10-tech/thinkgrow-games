import { drawing, woodTexture } from '../../style.mjs';

// The same four images are embedded in every variant; all small signs use atlas cells.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['헬리포트 여객동', '수상비행기 터미널'].map((name, i) => `<g transform="translate(0 ${i * 128})">
        <rect width="512" height="128" rx="5" fill="${i ? '#224e62' : '#285c47'}"/>
        <rect x="5" y="5" width="502" height="118" rx="4" fill="none" stroke="#dfc38b" stroke-width="3"/>
        ${i ? '<path d="M21 68H87L75 78H34ZM52 28V65M28 42L78 54M38 35L70 71M22 94Q32 85 43 94T65 94T87 94" fill="none" stroke="#fff0ce" stroke-width="5" stroke-linecap="round"/>' : '<path d="M25 67Q25 44 51 44H65L78 64H28M24 39H83M53 28V45M77 57L91 45V64H78M33 78H77M41 68V78M68 68V78" fill="none" stroke="#fff0ce" stroke-width="5" stroke-linejoin="round"/>'}
        <text x="296" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i ? 41 : 46}" fill="#fff4d8">${name}</text>
        <text x="296" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#e4c88f">${i ? '하늘과 물길이 만나는 곳' : '우리 동네 하늘길'}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['10-8A', '10-8B', '10-9A', '10-9B'].map((s, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
        <rect x="3" y="2" width="122" height="28" rx="3" fill="${i < 2 ? '#285c47' : '#224e62'}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff2d5">${s}</text>
      </g>`).join('')}
      ${['운항 안내', '탑승 수속'].map((name, i) => `<g transform="translate(${i * 128} 64)">
        <rect x="3" y="2" width="122" height="60" rx="3" fill="${i ? '#224e62' : '#285c47'}"/>
        <text x="64" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff2d5">${name}</text>
        <text x="64" y="49" text-anchor="middle" font-family="sans-serif" font-size="17" fill="#e4c88f">${i ? '09:00 — 18:00' : '09:00 · 09:30'}</text>
      </g>`).join('')}
      <text x="128" y="150" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#285c47">관계자 출입구</text>
      <rect x="3" y="163" width="122" height="29" rx="3" fill="#285c47"/>
      <text x="64" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2d5">출입구 →</text>
      <rect x="131" y="163" width="122" height="29" rx="3" fill="#224e62"/>
      <text x="192" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">안전한 여행</text>
      <text x="64" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#285c47">종이</text>
      <text x="192" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#224e62">재활용</text>
      <rect x="3" y="227" width="250" height="27" rx="3" fill="#a96743"/>
      <text x="128" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">구명조끼 · 안전 장비</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <rect x="4" y="4" width="248" height="136" rx="4" fill="none" stroke="#325e55" stroke-width="4"/>
      <text x="128" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="23" fill="#224e62">동네 하늘길 안내</text>
      <path d="M10 101Q46 62 81 92T160 80T246 91" fill="none" stroke="#a8cfcd" stroke-width="24"/>
      <path d="M29 87Q113 30 222 77" fill="none" stroke="#b77843" stroke-width="3" stroke-dasharray="5 4"/>
      ${[[29, 87], [126, 59], [222, 77]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#fff4d8" stroke="#285c47" stroke-width="3"/>`).join('')}
      <text x="41" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#224e62">마을공원</text>
      <text x="128" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#224e62">강변마을</text>
      <text x="217" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#224e62">작은섬</text>
      <rect x="3" y="147" width="122" height="61" rx="3" fill="#224e62"/>
      <text x="64" y="173" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff2d5">탑승권</text>
      <text x="64" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#dfc38b">카드 결제</text>
      <rect x="131" y="147" width="122" height="61" rx="3" fill="#285c47"/>
      <text x="192" y="173" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff2d5">여행 안내</text>
      <text x="192" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#dfc38b">무료 지도</text>
      <text x="128" y="239" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#285c47">즐거운 하늘 여행</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 308, marks: false }),
  ]);
}
