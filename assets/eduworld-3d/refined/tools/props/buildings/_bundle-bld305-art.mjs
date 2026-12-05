import { drawing, woodTexture } from '../../style.mjs';

// All four terminals use identical embedded images and select their own atlas cells.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['국제선 여객터미널', '국제선 여객터미널', '소형 지역공항 터미널', '소형 지역공항 터미널'].map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="3" fill="${['#275d50', '#284966', '#85533f', '#30646a'][i]}"/>
        <rect x="3" y="3" width="506" height="58" rx="2" fill="none" stroke="#e2c58e" stroke-width="2"/>
        <path d="M34 12L38 28L59 39V44L38 38L36 51H32L30 38L12 44V39L30 28L32 12Z" fill="#fff3d5"/>
        <text x="284" y="32" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i < 2 ? 32 : 29}" fill="#fff4db">${name}</text>
        <text x="284" y="53" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#e8cb94">${['출발과 만남이 있는 곳 · T1', '세계로 이어지는 길 · T2', '우리 마을에서 하늘로 · A', '가까운 하늘, 편안한 여행 · B'][i]}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['10-2A', '10-2B', '10-3A', '10-3B'].map((text, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
        <rect x="2" y="2" width="124" height="28" rx="3" fill="${i % 2 ? '#284966' : '#275d50'}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff3d5">${text}</text>
      </g>`).join('')}
      <rect x="2" y="66" width="124" height="28" fill="#275d50"/>
      <rect x="130" y="66" width="124" height="28" fill="#284966"/>
      <text x="64" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4db">출발 →</text>
      <text x="192" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4db">← 도착</text>
      <text x="128" y="118" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#284966">관계자 출입구</text>
      <rect x="2" y="130" width="252" height="28" rx="2" fill="#284966"/>
      <text x="128" y="151" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff4db">항공권 · 탑승 안내</text>
      <text x="64" y="182" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#275d50">종이</text>
      <text x="192" y="182" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#284966">재활용</text>
      <rect x="2" y="194" width="124" height="28" fill="#85533f"/>
      <rect x="130" y="194" width="124" height="28" fill="#30646a"/>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4db">환영합니다</text>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4db">수하물</text>
      <rect x="2" y="226" width="124" height="28" fill="#275d50"/>
      <rect x="130" y="226" width="124" height="28" fill="#284966"/>
      <text x="64" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4db">출입구</text>
      <text x="192" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4db">안내</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <rect x="3" y="3" width="250" height="122" rx="4" fill="#284966"/>
      <text x="128" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" font-weight="bold" fill="#fff4db">출발 · 도착 안내</text>
      <path d="M13 35H243" stroke="#dfbd77" stroke-width="2"/>
      ${['09:10   제주    탑승중', '10:25   부산    준비중', '11:40   서울    정시'].map((line, i) => `<text x="128" y="${58 + i * 25}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${i ? '#fff4db' : '#e5c572'}">${line}</text>`).join('')}
      <rect x="3" y="131" width="122" height="90" rx="3" fill="#c5d9ca"/>
      <text x="64" y="150" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#284966">청사 안내</text>
      <path d="M17 167H109V197H17Z" fill="#fff1cf" stroke="#467b76" stroke-width="3"/>
      <path d="M37 169V195M66 169V195M87 169V195" stroke="#85aea0" stroke-width="3"/>
      <path d="M64 213V185M57 193L64 184L71 193" fill="none" stroke="#aa6846" stroke-width="4"/>
      <rect x="131" y="131" width="122" height="90" rx="3" fill="#30646a"/>
      <text x="192" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff4db">탑승권 발급</text>
      <rect x="151" y="167" width="82" height="34" rx="3" fill="#fff1cf"/>
      <path d="M165 174V194M170 174V194M178 174V194M181 174V194M188 174V194M195 174V194M202 174V194M206 174V194M215 174V194" stroke="#284966" stroke-width="2"/>
      <text x="128" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#284966">즐거운 여행 되세요</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 305, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192">
      ${['국제선', '국제선', '소형 지역공항', '소형 지역공항'].map((name, i) => `<g transform="translate(${i % 2 * 256} ${Math.floor(i / 2) * 96})">
        <rect width="256" height="96" rx="3" fill="${['#275d50', '#284966', '#85533f', '#30646a'][i]}"/>
        <rect x="3" y="3" width="250" height="90" rx="2" fill="none" stroke="#e2c58e" stroke-width="2"/>
        <text x="128" y="33" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i < 2 ? 30 : 26}" fill="#fff4db">${name}</text>
        <text x="128" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="30" fill="#fff4db">${i < 2 ? '여객터미널' : '터미널'}</text>
        <text x="128" y="85" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#e8cb94">${['INTERNATIONAL · T1', 'INTERNATIONAL · T2', 'REGIONAL AIRPORT · A', 'REGIONAL AIRPORT · B'][i]}</text>
      </g>`).join('')}
    </svg>`, 512, 192),
  ]);
}
