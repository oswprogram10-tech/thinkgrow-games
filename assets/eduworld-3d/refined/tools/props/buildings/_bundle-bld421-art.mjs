import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function textures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f5e5c4"/>
      ${[
        ['작은 생활단위', '#265e50'], ['공동 허브', '#88442d'], ['계단실 중심형', '#254d68'],
      ].map(([subtitle, bg], i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="4" fill="${bg}"/>
        <rect x="3" y="3" width="506" height="58" rx="3" fill="none" stroke="#e7c281" stroke-width="2"/>
        <path d="M16 26 L42 15 L68 26 L42 38 Z M25 32 V43 Q42 55 59 43 V32 M67 27 V46" fill="none" stroke="#ffeac0" stroke-width="3" stroke-linejoin="round"/>
        <text x="289" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="25" fill="#fff2cd">아파트형 학생 기숙사</text>
        <text x="289" y="53" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f2d89d">${subtitle}</text>
      </g>`).join('')}
      ${['공유 서가 · 함께 배우는 집', '공동 주방 · 학생 라운지', '조용한 배움 · 편안한 쉼'].map((t, i) => `<g transform="translate(0 ${192 + i * 21})">
        <rect width="512" height="21" fill="#f4dfb4"/>
        <text x="256" y="17" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#315d56">${t}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f8eaca"/>
      ${['29-1', '29-2', '29-3'].map((n, i) => `<g transform="translate(0 ${i * 28})">
        <rect x="2" y="1" width="252" height="26" rx="3" fill="#2e5960"/>
        <text x="128" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" font-weight="bold" fill="#fff0c8">${n}</text>
      </g>`).join('')}
      ${['분리수거', '일반쓰레기'].map((t, i) => `<g transform="translate(${i * 128} 84)">
        <rect width="128" height="28" fill="${i ? '#37586e' : '#3f674b'}"/>
        <text x="64" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0d0">${t}</text>
      </g>`).join('')}
      <rect y="112" width="256" height="80" fill="#fff0d1"/>
      <text x="128" y="136" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="23" fill="#315b57">우리집 생활 안내</text>
      <text x="128" y="160" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#4f5c46">22시 이후 조용히</text>
      <text x="128" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#4f5c46">공용 공간은 함께</text>
      <rect y="192" width="256" height="24" fill="#315e57"/>
      <text x="128" y="211" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0c9">학생 공동 출입구</text>
      <text x="64" y="237" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315b57">공유 서가</text>
      <text x="192" y="237" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315b57">자전거</text>
      <text x="128" y="254" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#315b57">우편함 · 택배 안내</text>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 421, size: 128, marks: false }),
  ]);
  return cached;
}
