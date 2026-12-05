import { PALETTE, drawing, woodTexture, brickTexture } from '../../style.mjs';

export const MAIN = {
  department: [0, 0, 512, 128],
  mallA: [0, 128, 512, 128],
  mallB: [0, 256, 512, 128],
};
export const LABELS = {
  addressDepartment: [0, 0, 84, 40], addressA: [86, 0, 84, 40], addressB: [172, 0, 84, 40],
  open: [0, 42, 256, 38], service: [0, 82, 256, 34], welcome: [0, 118, 256, 30],
  department: [0, 150, 84, 64], mallA: [86, 150, 84, 64], mallB: [172, 150, 84, 64],
  paper: [0, 216, 84, 40], recycle: [86, 216, 84, 40], roof: [172, 216, 84, 40],
};

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384">
      ${[
        ['백화점', '패션 · 생활 · 선물', '#235b4b'],
        ['종합쇼핑몰', '쇼핑 · 문화 · 식당', '#296c70'],
        ['종합쇼핑몰', '가족과 함께하는 즐거운 하루', '#344c78'],
      ].map(([name, subtitle, color], i) => `<g transform="translate(0 ${i * 128})">
        <rect width="512" height="128" fill="${color}"/>
        <rect x="7" y="7" width="498" height="114" rx="7" fill="none" stroke="#e7c781" stroke-width="3"/>
        <path d="M29 46H82L87 97H24Z M41 47V37C41 17 69 17 69 37V47" fill="none" stroke="#fff0ca" stroke-width="6" stroke-linejoin="round"/>
        <text x="300" y="67" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="58" font-weight="bold" fill="#fff1cb">${name}</text>
        <text x="300" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#f1d69c">${subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 384),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f6e7c4"/>
      ${['18-1', '18-2', '18-3'].map((t, i) => `<g transform="translate(${i * 86} 0)"><rect width="84" height="40" rx="5" fill="#285b55"/><text x="42" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff1cd">${t}</text></g>`).join('')}
      <rect y="42" width="256" height="38" rx="4" fill="#285b55"/>
      <text x="128" y="69" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff1cd">영업중 10:00–21:00</text>
      <text x="128" y="107" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#285b55">직원 출입구</text>
      <text x="128" y="141" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#285b55">어서 오세요</text>
      ${[
        ['쇼핑 안내', '패션·잡화', '생활·선물', '#235b4b'],
        ['쇼핑 안내', '문화·식당', '패션·생활', '#296c70'],
        ['층별 안내', '2F 키즈', '1F 쇼핑', '#344c78'],
      ].map(([title, l1, l2, color], i) => `<g transform="translate(${i * 86} 150)"><rect width="84" height="64" rx="3" fill="${color}"/><text x="42" y="18" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#f3d59c">${title}</text><text x="42" y="38" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff1cd">${l1}</text><text x="42" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff1cd">${l2}</text></g>`).join('')}
      ${['종이', '재활용', '옥상'].map((t, i) => `<g transform="translate(${i * 86} 216)"><rect width="84" height="40" rx="3" fill="#285b55"/><text x="42" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff1cd">${t}</text></g>`).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 255 }),
    brickTexture(PALETTE.sand, { size: 128, rows: 5, mortar: [187, 166, 129], seed: 255 }),
  ]);
}
