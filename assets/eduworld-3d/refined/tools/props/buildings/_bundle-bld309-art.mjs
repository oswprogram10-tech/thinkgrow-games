import { drawing, woodTexture } from '../../style.mjs';

// Both buildings embed exactly the same three images; small signs share one atlas.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
      ${['#245b50', '#25485e'].map((color, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="3" fill="${color}"/>
        <rect x="3" y="3" width="506" height="58" rx="2" fill="none" stroke="#e3c58d" stroke-width="2"/>
        <g fill="none" stroke="#fff2d1" stroke-width="3" stroke-linejoin="round">
          <rect x="24" y="21" width="36" height="30" rx="4"/>
          <path d="M34 20V13H50V20M33 25V47M51 25V47M31 52V56M53 52V56"/>
        </g>
        <text x="287" y="35" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" font-weight="bold" fill="#fff2d1">공항 수하물 처리동</text>
        <text x="287" y="55" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#e3c58d">${i ? '확장동 B · 안전한 여행의 시작' : '처리동 A · 소중한 짐을 안전하게'}</text>
      </g>`).join('')}
    </svg>`, 512, 128),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['01', '02', '03', '짐'].map((s, i) => `<g transform="translate(${i * 64} 0)">
        <rect x="2" y="2" width="60" height="60" rx="4" fill="#254e57"/>
        <text x="32" y="46" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="36" font-weight="bold" fill="#fff1cc">${s}</text>
      </g>`).join('')}
      ${['10-10A', '10-10B'].map((s, i) => `<g transform="translate(${i * 128} 64)">
        <rect x="2" y="2" width="124" height="28" rx="3" fill="${i ? '#25485e' : '#245b50'}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff2d1">${s}</text>
      </g>`).join('')}
      ${['직원 출입구', '관계자 출입구'].map((s, i) => `<g transform="translate(${i * 128} 96)">
        <rect x="2" y="2" width="124" height="28" rx="2" fill="#245b50"/>
        <text x="64" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d1">${s}</text>
      </g>`).join('')}
      <rect x="3" y="131" width="250" height="58" rx="3" fill="#f2dfad" stroke="#ae773e" stroke-width="3"/>
      <text x="128" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#25485e">수하물 전용 · 안전 제일</text>
      <text x="128" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#7f5837">작업 중에는 가까이 오지 마세요</text>
      ${['재활용', '일반 쓰레기'].map((s, i) => `<text x="${64 + i * 128}" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#245b50">${s}</text>`).join('')}
      <rect x="3" y="226" width="250" height="28" rx="3" fill="#25485e"/>
      <text x="128" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d1">수하물 확인 · 분류 · 운반</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 309, marks: false }),
  ]);
}
