import { PALETTE as P, drawing, brickTexture, woodTexture } from '../../style.mjs';

// These four images are identical across both businesses and both variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['관상어 전문점', '열대어 · 수초 · 작은 물속 정원', '#285f52'],
        ['수족관용품점', '어항 · 여과기 · 사료', '#2c5960'],
        ['관상어 전문점', '금붕어 · 수질 상담 · 건강한 물생활', '#355e41'],
        ['수족관용품점', '조명 · 수초용품 · 맞춤 상담', '#275951'],
      ].map(([name, sub, color], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${color}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#ceb070" stroke-width="2"/>
        <path d="M15 48Q27 30 40 48Q27 66 15 48L10 38V58Z" fill="#f2ead6"/>
        <circle cx="33" cy="45" r="2" fill="${color}"/>
        <text x="145" y="59" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" font-weight="bold" fill="#fff3d2">${name}</text>
        <path d="M19 76H237" stroke="#ceb070" stroke-width="1.5"/>
        <text x="128" y="102" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#f0dea0">${sub}</text>
        <path d="M25 112Q36 107 47 112T69 112T91 112T113 112T135 112T157 112T179 112T201 112T223 112" stroke="#a7c8b0" stroke-width="1.5" fill="none"/>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['12-81', '12-82', '12-91', '12-92'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${i < 2 ? '#285f52' : '#2c5960'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff3d2">${t}</text></g>`).join('')}
      <rect x="2" y="67" width="252" height="31" rx="3" fill="#285f52"/>
      <text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d2">영업중 10–19시</text>
      <text x="128" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#285f52">직원 출입구</text>
      <rect x="2" y="132" width="124" height="58" rx="3" fill="#285f52"/>
      <text x="64" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff3d2">건강한 물생활</text>
      <text x="64" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#f0dea0">열대어 · 수초</text>
      <rect x="130" y="132" width="124" height="58" rx="3" fill="#2c5960"/>
      <text x="192" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff3d2">수족관 상담</text>
      <text x="192" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#f0dea0">여과기 · 조명</text>
      <text x="64" y="213" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#285f52">종이</text>
      <text x="192" y="213" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#285f52">재활용</text>
      <text x="64" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#285f52">물갈이 상담</text>
      <text x="192" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#2c5960">사료 · 수질관리</text>
    </svg>`, 256, 256),
    brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 318 }),
    woodTexture('oak', { size: 128, marks: false, seed: 318 }),
  ]);
}
