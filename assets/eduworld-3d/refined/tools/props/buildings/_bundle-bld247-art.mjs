import { drawing, tileTexture, woodTexture, PALETTE as P } from '../../style.mjs';

// Both atlases are shared by all four facilities. Glazing and broad walls have no texture.
let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <defs><style>text{font-family:'WenQuanYi Zen Hei';font-weight:bold}</style></defs>
      ${[
        ['양식 사료 급이 플랫폼', '#205566', '01'],
        ['활어 출하 집하장', '#215c68', '02'],
        ['선박 폐유 수용소', '#6d512b', '03'],
        ['선박 오수 수용소', '#245c56', '04'],
      ].map(([name, color, n], i) => `<g transform="translate(0,${i * 64})">
        <rect width="512" height="64" rx="5" fill="${color}"/>
        <rect x="4" y="4" width="504" height="56" rx="4" fill="none" stroke="#e8cf95" stroke-width="2"/>
        <circle cx="32" cy="32" r="20" fill="#f5dfac"/>
        <text x="32" y="39" font-size="20" text-anchor="middle" fill="${color}">${n}</text>
        <text x="281" y="43" font-size="31" text-anchor="middle" fill="#fff5d6">${name}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs><style>text{font-family:'WenQuanYi Zen Hei';font-weight:bold}</style></defs>
      <rect width="256" height="256" fill="#fff1d0"/>
      ${['항만 149', '항만 150', '항만 151', '항만 152'].map((s, i) => `<g transform="translate(${i * 64},0)"><rect x="1" y="1" width="62" height="31" rx="3" fill="#215565"/><text x="32" y="22" text-anchor="middle" font-size="11" fill="#fff1ce">${s}</text></g>`).join('')}
      <rect y="34" width="128" height="30" fill="#dfbd76"/><text x="64" y="54" text-anchor="middle" font-size="15" fill="#315a57">관리실 · 출입</text>
      <rect x="128" y="34" width="128" height="30" fill="#d6e9cb"/><text x="192" y="54" text-anchor="middle" font-size="15" fill="#315a57">안전 제일</text>
      <rect y="66" width="128" height="32" fill="#e7b24f"/><path d="M8 91 L20 70 L32 91 Z" fill="#5b4a2a"/><text x="21" y="87" text-anchor="middle" font-size="14" fill="#ffe5a4">!</text><text x="80" y="87" text-anchor="middle" font-size="16" fill="#564524">폐유 전용</text>
      <rect x="128" y="66" width="128" height="32" fill="#70bbb0"/><path d="M139 91 Q147 83 155 91 T171 91" fill="none" stroke="#fff3cf" stroke-width="3"/><text x="212" y="87" text-anchor="middle" font-size="15" fill="#204d4b">오수 처리</text>
      <rect y="100" width="128" height="28" fill="#eee0b9"/><text x="64" y="120" text-anchor="middle" font-size="14" fill="#496b66">사료 · 건조 보관</text>
      <rect x="128" y="100" width="128" height="28" fill="#eee0b9"/><path d="M137 114 L145 108 L160 108 L167 114 L160 120 L145 120 Z M137 114 L132 108 L132 120 Z" fill="#427f87"/><text x="211" y="120" text-anchor="middle" font-size="14" fill="#496b66">활어 출하</text>
      <rect y="130" width="128" height="66" fill="#204e59"/><text x="10" y="147" font-size="11" fill="#b8e2c7">수위 · 압력</text><path d="M10 181 L24 181 L34 163 L46 177 L63 158 L78 167 L93 156 L116 156" fill="none" stroke="#9ad3b3" stroke-width="3"/><path d="M10 186 H118 M10 153 V186" fill="none" stroke="#70a6a0"/>
      <rect x="130" y="130" width="126" height="66" fill="#e7cb86"/><text x="193" y="153" text-anchor="middle" font-size="15" fill="#3b625b">점검 완료</text><text x="193" y="177" text-anchor="middle" font-size="13" fill="#3b625b">연결구 · 밸브</text>
      <rect y="198" width="128" height="30" fill="#245362"/><text x="64" y="219" text-anchor="middle" font-size="17" fill="#d4edce">080.0 kg</text>
      <rect x="128" y="198" width="128" height="30" fill="#fff1d0"/><text x="192" y="219" text-anchor="middle" font-size="14" fill="#46695f">분리 수거</text>
      <rect y="230" width="128" height="26" fill="#fff1d0"/><text x="64" y="248" text-anchor="middle" font-size="13" fill="#46695f">급이 · 자동 제어</text>
      <rect x="128" y="230" width="128" height="26" fill="#fff1d0"/><text x="192" y="248" text-anchor="middle" font-size="13" fill="#46695f">운영 안내</text>
    </svg>`, 256, 256),
    tileTexture(P.sand, { count: 4, grout: [199, 183, 143], seed: 247, size: 128 }),
    woodTexture('oak', { seed: 247, size: 128, marks: false }),
  ]);
}
