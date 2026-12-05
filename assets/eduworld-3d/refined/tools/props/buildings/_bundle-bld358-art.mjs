import { PALETTE, drawing, woodTexture } from '../../style.mjs';

// All four buildings embed the same images; the only 512 px image is the main sign atlas.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['전문자료', '도서관', 'REFERENCE LIBRARY', '#285b50'],
        ['디지털', '자료관', 'DIGITAL LIBRARY', '#284f69'],
        ['전문자료', '도서관', '기록 · 연구 · 열람', '#36593e'],
        ['디지털', '자료관', '검색 · 영상 · 배움', '#48436d'],
      ].map(([first, second, sub, color], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${color}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#ceb070" stroke-width="2"/>
        <path d="M17 41Q35 34 52 46Q69 34 87 41V83Q70 77 52 89Q34 77 17 83Z" fill="#f2ead6"/>
        <path d="M52 47V85" stroke="${color}" stroke-width="3"/>
        <path d="M24 49Q36 45 45 51M24 58Q36 54 45 60M60 51Q70 45 80 49M60 60Q70 54 80 58" fill="none" stroke="#ccb080" stroke-width="2"/>
        ${i % 2 ? '<rect x="59" y="70" width="32" height="23" rx="3" fill="#91c8bf" stroke="#f2ead6" stroke-width="3"/><path d="M68 96H83M76 93V96" stroke="#f2ead6" stroke-width="3"/>' : ''}
        <text x="167" y="46" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" font-weight="bold" fill="#fff4d9">${first}</text>
        <text x="167" y="82" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" fill="#fff4d9">${second}</text>
        <text x="128" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#edd391">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['08-11', '08-12', '09-11', '09-12'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="4" fill="${i > 1 ? '#284f69' : '#285b50'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="25" font-weight="bold" fill="#fff4d9">${t}</text></g>`).join('')}
      <rect x="2" y="66" width="252" height="29" rx="3" fill="#285b50"/>
      <text x="128" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff4d9">열람중 · 09:00–18:00</text>
      <text x="128" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#285b50">직원 출입구</text>
      <g transform="translate(0,128)"><rect x="2" y="2" width="124" height="62" rx="4" fill="#fff6e3"/><text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#285b50">도서 반납</text><text x="64" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#655d4b">24시간 이용</text></g>
      <g transform="translate(128,128)"><rect x="2" y="2" width="124" height="62" rx="4" fill="#fff6e3"/><text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#284f69">자료 반납</text><text x="64" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#655d4b">책 · 영상 자료</text></g>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#285b50">종이</text>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#284f69">재활용</text>
      <g transform="translate(0,224)"><rect x="2" y="2" width="124" height="29" fill="#ebd4a5"/><text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#285b50">기록과 책</text></g>
      <g transform="translate(128,224)"><rect x="2" y="2" width="124" height="29" fill="#d4e5e5"/><text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#284f69">디지털 배움</text></g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 358 }),
  ]);
}

export const furnishingColors = [PALETTE.clay, PALETTE.mint, PALETTE.lilac, PALETTE.sky, PALETTE.butter];
