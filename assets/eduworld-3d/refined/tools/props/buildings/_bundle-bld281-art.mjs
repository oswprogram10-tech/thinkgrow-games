import { PALETTE as P, drawing, woodTexture, roofTexture } from '../../style.mjs';

// Every building embeds the same five images; the model selects atlas cells only.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['도선장 대합실', '섬마을 선착장 대합동'].map((name, i) => `<g transform="translate(0 ${i * 128})">
        <rect width="512" height="128" rx="5" fill="${i ? '#294c66' : '#285f50'}"/>
        <rect x="5" y="5" width="502" height="118" rx="4" fill="none" stroke="#dfc38b" stroke-width="3"/>
        <path d="M22 65H88L77 84H34ZM36 61V40H72V61M48 40V26M22 98Q33 88 44 98T66 98T88 98" fill="none" stroke="#fff0ce" stroke-width="6" stroke-linejoin="round"/>
        <text x="294" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i ? 37 : 47}" fill="#fff4d8">${name}</text>
        <text x="293" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#e4c88f">${i ? '섬과 뭍을 잇는 배 · 대합동' : '나룻배 타는 곳 · 대합실'}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['12-4A', '12-4B', '12-5A', '12-5B'].map((s, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
        <rect x="3" y="2" width="122" height="28" rx="3" fill="${i < 2 ? '#285f50' : '#294c66'}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff2d5">${s}</text>
      </g>`).join('')}
      <rect x="3" y="66" width="122" height="60" rx="3" fill="#285f50"/>
      <text x="64" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d5">운항 안내</text>
      <text x="64" y="109" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#fff2d5">09:00 · 09:30</text>
      <path d="M16 117H110" stroke="#e1c88c" stroke-width="2"/>
      <rect x="131" y="66" width="122" height="60" rx="3" fill="#294c66"/>
      <text x="192" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d5">승선권 · 안내</text>
      <text x="192" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e1c88c">교통카드 이용</text>
      <text x="128" y="150" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#285f50">관계자 출입구</text>
      <rect x="3" y="163" width="122" height="29" rx="3" fill="#285f50"/>
      <text x="64" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">승선 입구 →</text>
      <rect x="131" y="163" width="122" height="29" rx="3" fill="#294c66"/>
      <text x="192" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d5">안전한 물길</text>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#285f50">종이</text>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#294c66">재활용</text>
      <rect x="3" y="227" width="250" height="27" rx="3" fill="#b26b40"/>
      <text x="128" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d5">구명환 · 비상시 사용</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 281, marks: false }),
    roofTexture(P.white, { size: 256, rows: 5, seed: 281 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <rect x="4" y="4" width="248" height="136" rx="4" fill="none" stroke="#325e55" stroke-width="4"/>
      <text x="128" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="23" fill="#294c66">우리 동네 물길</text>
      <path d="M12 94Q53 42 104 83T244 66" fill="none" stroke="#aecfce" stroke-width="22"/>
      <path d="M22 94Q65 48 111 84T232 72" fill="none" stroke="#356f86" stroke-width="3" stroke-dasharray="5 4"/>
      ${[[35, 84], [126, 88], [221, 79]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#f6edce" stroke="#b77a3d" stroke-width="4"/>`).join('')}
      <text x="42" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#294c66">마을나루</text>
      <text x="128" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#294c66">강변공원</text>
      <text x="215" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#294c66">건너마을</text>
      <rect x="3" y="147" width="122" height="61" rx="3" fill="#294c66"/>
      <text x="64" y="173" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff2d5">승선권</text>
      <text x="64" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#dfc38b">카드 결제</text>
      <rect x="131" y="147" width="122" height="61" rx="3" fill="#285f50"/>
      <text x="192" y="173" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff2d5">물길 지도</text>
      <text x="192" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#dfc38b">무료 안내</text>
      <text x="128" y="239" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#285f50">나루에서 만나요</text>
    </svg>`, 256, 256),
  ]);
}
