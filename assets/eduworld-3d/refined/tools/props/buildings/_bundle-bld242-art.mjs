import { drawing, woodTexture, brickTexture, PALETTE } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs><style>text{font-family:'WenQuanYi Zen Hei';text-anchor:middle}</style></defs>
      ${['교상역사', '교상역사', '선하역사', '선하역사'].map((name, i) => `<g transform="translate(0 ${64 * i})">
        <rect width="256" height="64" fill="${i % 2 ? '#183f59' : '#225c48'}"/>
        <rect x="3" y="3" width="250" height="58" rx="3" fill="none" stroke="#e9c67b" stroke-width="2"/>
        <path d="M17 21h16v19H17zm4-5h8m-10 29 3-5m9 5-3-5" stroke="#fff0cc" stroke-width="2" fill="none"/>
        <text x="141" y="33" font-size="27" fill="#fff4d6">${name}</text>
        <text x="141" y="51" font-size="9" letter-spacing="2" fill="#efcc83">${i < 2 ? 'BRIDGE' : 'UNDERPASS'} STATION · ${i % 2 ? '02' : '01'}</text>
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs><style>text{font-family:'WenQuanYi Zen Hei'}</style></defs>
      <rect width="256" height="256" fill="#f8e7ba"/>
      <rect x="2" y="2" width="124" height="124" fill="#f9efd6" stroke="#205447" stroke-width="3"/>
      <rect x="3" y="3" width="122" height="23" fill="#205447"/>
      <text x="64" y="19" text-anchor="middle" font-size="15" fill="#fff2cd">운행 안내</text>
      <g fill="#274c4a" font-size="11"><text x="12" y="45">첫차 05:30</text><text x="12" y="63">막차 23:40</text><text x="12" y="84">승강장 1 · 2</text><text x="12" y="108">안전한 여행</text></g>
      <rect x="130" y="2" width="124" height="124" fill="#faf1d9" stroke="#31596c" stroke-width="3"/>
      <text x="192" y="21" font-size="16" fill="#24434b" text-anchor="middle">노선 안내</text>
      <path d="M143 43h20v26h32v28h44M147 105V85h47l42-43" stroke="#648b49" stroke-width="6" fill="none"/>
      <path d="M147 105V85h47l42-43" stroke="#ce884b" stroke-width="3" fill="none"/>
      <g fill="#faf2d6" stroke="#244b4a" stroke-width="2"><circle cx="162" cy="44" r="4"/><circle cx="175" cy="69" r="4"/><circle cx="195" cy="86" r="5"/><circle cx="219" cy="97" r="4"/><circle cx="222" cy="56" r="4"/></g>
      <text x="138" y="118" font-size="9" fill="#26494b">동네 순환선</text>
      <rect x="0" y="128" width="64" height="64" fill="#214c51"/>
      <rect x="3" y="131" width="58" height="58" fill="none" stroke="#f2d28e"/>
      <text x="32" y="153" text-anchor="middle" font-size="10" fill="#f9e8ba">역사길</text>
      <text x="32" y="176" text-anchor="middle" font-size="21" fill="#fff4d9">12-3</text>
      <rect x="64" y="128" width="64" height="64" fill="#f1ddb1"/>
      <circle cx="96" cy="160" r="30" fill="#fff0cf" stroke="#234c50" stroke-width="3"/>
      ${Array.from({length: 12}, (_, i) => `<path d="M96 134v${i % 3 ? 3 : 6}" transform="rotate(${i * 30} 96 160)" stroke="#234c50" stroke-width="1.5"/>`).join('')}
      <path d="M96 143v17l12 6" fill="none" stroke="#234c50" stroke-width="3" stroke-linecap="round"/>
      <circle cx="96" cy="160" r="2.5" fill="#b67839"/>
      ${[['종합 안내',128], ['직원 출입구',160], ['매표소',192], ['대합실',224]].map(([t,y]) => `<rect x="128" y="${y}" width="128" height="32" fill="#244f4b"/><text x="192" y="${y + 22}" text-anchor="middle" font-size="18" fill="#fff0c9">${t}</text>`).join('')}
      <rect x="0" y="192" width="64" height="32" fill="#24495f"/><text x="32" y="215" text-anchor="middle" font-size="21" fill="#f9e7bc">12-5</text>
      <rect x="64" y="192" width="64" height="32" fill="#b47539"/><text x="96" y="213" text-anchor="middle" font-size="14" fill="#fff0cc">출입구</text>
      <rect x="0" y="224" width="128" height="32" fill="#f7e4b3"/>
      <path d="M12 240h15m-6-6 6 6-6 6" fill="none" stroke="#23564b" stroke-width="3"/>
      <text x="36" y="246" font-size="17" fill="#23564b">타는 곳</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 242, marks: false }),
    brickTexture(PALETTE.sand, { size: 128, seed: 242, rows: 7, mortar: [214, 194, 147] }),
  ]);
}
