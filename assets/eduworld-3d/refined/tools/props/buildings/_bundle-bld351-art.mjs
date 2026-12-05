import { drawing, woodTexture } from '../../style.mjs';

// The same three images are reused by every member of the bundle.
let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['보험 상담점', '안심 생활 · 보장 상담', '#285c4d'],
        ['보험 상담점', '연금 · 가족 보장 상담', '#234c59'],
        ['증권 영업점', '우리 동네 자산 상담', '#264e68'],
        ['증권 영업점', '투자 · 연금 상담', '#243d61'],
      ].map(([title, subtitle, bg], i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="5" fill="${bg}"/>
        <rect x="3" y="3" width="506" height="58" rx="4" fill="none" stroke="#ddc88e" stroke-width="2"/>
        <path d="M22 26 L48 12 L74 26 Z M25 49 H71 M30 30 V46 M48 30 V46 M66 30 V46" fill="#fff0c9" stroke="#fff0c9" stroke-width="4"/>
        <text x="296" y="33" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="32" fill="#fff4d4">${title}</text>
        <text x="296" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#e4ddbc">${subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5e9cc"/>
      ${['14-4', '14-6', '14-5', '14-7'].map((n, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
        <rect x="2" y="2" width="124" height="28" rx="4" fill="#254f58"/>
        <text x="64" y="24" font-size="24" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff3d2">${n}</text>
      </g>`).join('')}
      <rect y="64" width="256" height="28" fill="#315c4a"/>
      <text x="128" y="84" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff1ce">영업중 · 어서 오세요</text>
      <text x="128" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#31544f">직원 출입구</text>
      ${[
        ['보장 상담', '가족 · 건강 · 연금', '#315d4b'],
        ['자산 상담', '투자 · 저축 · 연금', '#294b65'],
      ].map(([title, line, ink], i) => `<g transform="translate(${i * 128} 120)">
        <rect x="4" y="3" width="120" height="69" rx="3" fill="#fff4dc" stroke="${ink}" stroke-width="3"/>
        <text x="64" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${ink}">${title}</text>
        <text x="64" y="49" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="${ink}">${line}</text>
        <text x="64" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="${ink}">09:00 — 16:00</text>
      </g>`).join('')}
      <rect y="196" width="128" height="28" fill="#284c66"/><rect x="128" y="196" width="128" height="28" fill="#4c6c44"/>
      <text x="64" y="217" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff1d1">일반 쓰레기</text>
      <text x="192" y="217" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff1d1">분리 수거</text>
      <rect y="226" width="256" height="30" fill="#f4e4c2"/>
      <text x="128" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#30564f">편안하게 상담하세요</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 351 }),
  ]);
  return cached;
}
