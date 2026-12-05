import { PALETTE as P, drawing, woodTexture, concreteTexture } from '../../style.mjs';

// The same four embedded images are reused by every model in this bundle.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['기계식 주차타워', '기계식 주차타워', '지하주차장 출입동', '지하주차장 출입동'].map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="4" fill="${i % 2 ? '#284966' : '#285e4e'}"/>
        <rect x="3" y="3" width="506" height="58" rx="3" fill="none" stroke="#e4c58f" stroke-width="2"/>
        <text x="39" y="47" font-family="sans-serif" font-weight="bold" font-size="48" text-anchor="middle" fill="#fff1d2">P</text>
        <path d="M74 12V52" stroke="#e4c58f" stroke-width="2"/>
        <text x="288" y="35" font-family="WenQuanYi Zen Hei" font-size="34" font-weight="bold" text-anchor="middle" fill="#fff5dd">${name}</text>
        <text x="288" y="55" font-family="WenQuanYi Zen Hei" font-size="15" text-anchor="middle" fill="#e4c58f">${i < 2 ? '안전한 자동주차' : '우리 동네 안심주차'} · ${i % 2 ? 'B동 · 카드 정산' : 'A동 · 24시간'}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${[0, 1].map(i => `<g transform="translate(${i * 64} 0)"><rect x="2" y="2" width="60" height="60" rx="3" fill="${i ? '#284966' : '#285e4e'}"/><text x="32" y="49" text-anchor="middle" font-family="sans-serif" font-size="51" font-weight="bold" fill="#fff2d6">P</text></g>`).join('')}
      <rect x="129" y="1" width="126" height="30" rx="3" fill="#ba783d"/>
      <text x="192" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff2d6">천천히</text>
      <rect x="129" y="33" width="126" height="30" rx="3" fill="#285e4e"/>
      <text x="192" y="55" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2d6">입구 ↓</text>
      ${['12-2A', '12-2B', '12-3A', '12-3B'].map((s, i) => `<g transform="translate(${i % 2 * 128} ${64 + Math.floor(i / 2) * 24})"><rect x="2" y="1" width="124" height="22" rx="3" fill="${i % 2 ? '#284966' : '#285e4e'}"/><text x="64" y="19" text-anchor="middle" font-family="sans-serif" font-size="19" font-weight="bold" fill="#fff2d6">${s}</text></g>`).join('')}
      ${[0, 1].map(i => `<g transform="translate(${i * 128} 112)">
        <rect x="2" y="2" width="124" height="76" rx="4" fill="#fff3d8" stroke="${i ? '#284966' : '#285e4e'}" stroke-width="3"/>
        <rect x="5" y="5" width="118" height="25" fill="${i ? '#284966' : '#285e4e'}"/>
        <text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff3d8">${i ? '무인정산' : '주차안내'}</text>
        <text x="64" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#284966">${i ? '카드 전용' : '24시간 운영'}</text>
        <text x="64" y="70" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#285e4e">${i ? '출차 전 정산' : '안전 확인'}</text>
      </g>`).join('')}
      <text x="64" y="210" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#284966">관계자 출입</text>
      <text x="160" y="210" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#285e4e">종이</text>
      <text x="224" y="210" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#284966">재활용</text>
      <rect x="2" y="218" width="124" height="36" rx="3" fill="#183c3d"/>
      <text x="64" y="244" text-anchor="middle" font-family="monospace" font-size="24" fill="#b7dfad">P 12</text>
      <text x="192" y="234" text-anchor="middle" font-family="sans-serif" font-size="17" font-weight="bold" fill="#284966">CCTV</text>
      <text x="192" y="252" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#285e4e">안전 주차</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 295, marks: false }),
    concreteTexture(P.sand, { size: 128, seed: 295 }),
  ]);
}
