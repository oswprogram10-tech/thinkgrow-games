import { drawing, woodTexture } from '../../style.mjs';

// All four buildings share these three small images, including the atlas layout.
let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[
        ['지하철 출입구', '건물 · 1번 출구', '#235a48', '#b2d58b'],
        ['지하철 출입구', '건물 · 2번 출구', '#204d62', '#e1bc70'],
        ['도시철도', '환승통로 출입동', '#255b50', '#e3a15b'],
        ['도시철도', '환승통로 출입동', '#214c62', '#90cfd0'],
      ].map(([title, sub, ink, accent], i) => `<g transform="translate(0 ${i * 64})">
        <rect width="256" height="64" fill="${ink}"/>
        <rect x="2" y="2" width="252" height="60" rx="3" fill="none" stroke="#eadbbb" stroke-width="2"/>
        <rect x="10" y="9" width="38" height="38" rx="5" fill="#fff1cd"/>
        <rect x="15" y="15" width="28" height="15" rx="2" fill="${accent}"/>
        <path d="M19 33H39 M19 42L13 53 M39 42L45 53 M16 50H42" stroke="#fff1cd" stroke-width="3"/>
        <circle cx="19" cy="40" r="3" fill="${ink}"/><circle cx="39" cy="40" r="3" fill="${ink}"/>
        <text x="153" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="22" fill="#fff2d0">${title}</text>
        <text x="153" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff2d0">${sub}</text>
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f4e9ce"/>
      ${['04-31', '04-32', '04-41', '04-42'].map((text, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 28})">
        <rect x="1" y="1" width="126" height="26" rx="3" fill="#255450"/>
        <text x="64" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0c9">${text}</text>
      </g>`).join('')}
      <rect y="56" width="128" height="28" fill="#386f51"/><rect x="128" y="56" width="128" height="28" fill="#285365"/>
      <text x="64" y="77" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2ce">1번 출구</text>
      <text x="192" y="77" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2ce">2번 출구</text>
      <rect y="84" width="256" height="28" fill="#f2dfac"/>
      <text x="128" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#28574b">안전하게 이용하세요</text>
      ${['노선 안내', '환승 안내'].map((title, i) => `<g transform="translate(${i * 128} 112)">
        <rect x="3" y="2" width="122" height="85" rx="3" fill="#fff3db" stroke="#355c53" stroke-width="3"/>
        <text x="64" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#31544c">${title}</text>
        <path d="M18 39H56L74 57H111 M18 68H66L86 38H112" fill="none" stroke="#398970" stroke-width="5"/>
        <path d="M18 68H66L86 38H112" fill="none" stroke="#d99745" stroke-width="4"/>
        <g fill="#fff3db" stroke="#31544c" stroke-width="2"><circle cx="30" cy="39" r="4"/><circle cx="56" cy="39" r="4"/><circle cx="83" cy="57" r="4"/><circle cx="40" cy="68" r="4"/><circle cx="86" cy="38" r="4"/></g>
        <text x="64" y="81" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#31544c">첫차 05:30 · 막차 24:00</text>
      </g>`).join('')}
      <rect y="202" width="128" height="26" fill="#345b67"/><rect x="128" y="202" width="128" height="26" fill="#4a744e"/>
      <text x="64" y="221" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff2ce">일반 쓰레기</text>
      <text x="192" y="221" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff2ce">분리 수거</text>
      <rect y="230" width="256" height="26" fill="#25534a"/>
      <text x="128" y="249" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff0ce">관계자 외 출입금지</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 374 }),
  ]);
  return cached;
}
