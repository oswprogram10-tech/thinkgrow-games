import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect x="2" y="2" width="252" height="48" rx="3" fill="#234e48"/>
        <text x="128" y="23" font-size="21" fill="#fff1cd">소형 주택</text>
        <text x="128" y="43" font-size="18" fill="#fff1cd">작은 단층</text>
        <rect x="2" y="54" width="252" height="48" rx="3" fill="#684337"/>
        <text x="128" y="75" font-size="21" fill="#fff1cd">소형 주택</text>
        <text x="128" y="95" font-size="18" fill="#fff1cd">다락형</text>
        <rect x="2" y="106" width="252" height="48" rx="3" fill="#345b64"/>
        <text x="128" y="127" font-size="21" fill="#fff1cd">소형 주택</text>
        <text x="128" y="147" font-size="17" fill="#fff1cd">접힌 몸체와 외부공간</text>
        <g fill="#fff1cd" font-size="23">
          <rect x="2" y="158" width="80" height="32" rx="3" fill="#234e48"/><text x="42" y="182">12-1</text>
          <rect x="88" y="158" width="80" height="32" rx="3" fill="#684337"/><text x="128" y="182">12-2</text>
          <rect x="174" y="158" width="80" height="32" rx="3" fill="#345b64"/><text x="214" y="182">12-3</text>
        </g>
        <rect x="2" y="194" width="124" height="28" rx="2" fill="#365c46"/>
        <rect x="130" y="194" width="124" height="28" rx="2" fill="#536979"/>
        <text x="64" y="215" font-size="18" fill="#fff1cd">재활용</text>
        <text x="192" y="215" font-size="18" fill="#fff1cd">일반</text>
        <text x="64" y="247" font-size="20" fill="#34564d">우편함</text>
        <text x="192" y="247" font-size="20" fill="#684337">작은 정원</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 456, size: 256, marks: false }),
  ]);
}
