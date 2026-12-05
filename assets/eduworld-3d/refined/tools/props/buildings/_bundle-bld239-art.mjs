import { drawing, woodTexture, brickTexture, PALETTE } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
      <rect width="512" height="128" rx="8" fill="#24483e"/>
      <rect x="5" y="5" width="502" height="118" rx="5" fill="none" stroke="#e5bc58" stroke-width="5"/>
      <g fill="#f7df87"><path d="M35 51h15V29h15v22h22v20H65v23H50V71H35z"/><path d="M425 51h15V29h15v22h22v20h-22v23h-15V71h-15z"/></g>
      <text x="0" y="100" transform="translate(256 0) scale(.34 1)" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="100" font-weight="bold" fill="#fff0bc">아케이드 게임장</text>
    </svg>`, 512, 128),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f0dfb0"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect width="128" height="40" fill="#28564a"/><rect x="128" width="128" height="40" fill="#253b65"/>
        <text x="64" y="29" font-size="24" fill="#fff0b0">16-12 가</text><text x="192" y="29" font-size="24" fill="#fff0b0">16-12 나</text>
        <rect y="40" width="128" height="40" fill="#f2d777"/><rect x="128" y="40" width="128" height="40" fill="#b8d3bd"/>
        <text x="64" y="68" font-size="24" fill="#234d43">영업중</text><text x="192" y="68" font-size="24" fill="#254a43">분리수거</text>
        <rect y="80" width="256" height="40" fill="#284d42"/>
        <text x="128" y="108" font-size="23" fill="#ffe29d">PLAY · 함께 놀아요</text>
        <rect y="120" width="128" height="72" fill="#263e62"/><rect x="128" y="120" width="128" height="72" fill="#be643c"/>
        <text x="64" y="146" font-size="20" fill="#f9dfa2">동전 교환</text><text x="192" y="146" font-size="20" fill="#fff0b3">NEW GAME</text>
        <text x="64" y="176" font-size="22" fill="#91d1be">500 원</text><text x="192" y="176" font-size="22" fill="#fff0b3">2 PLAYER</text>
        <rect y="192" width="256" height="64" fill="#274c42"/>
        <text x="128" y="217" font-size="20" fill="#f9dfa2">아케이드 게임장</text>
        <text x="128" y="245" font-size="22" fill="#f9dfa2">ARCADE · 16</text>
      </g>
    </svg>`, 256, 256),
    woodTexture({ base: PALETTE.clay.map((v, i) => i === 0 ? v : v * .85), grain: .035 }, { size: 128, marks: false }),
    brickTexture([190, 151, 88], { size: 128, rows: 6, mortar: [220, 197, 146], seed: 239 }),
  ]);
}
