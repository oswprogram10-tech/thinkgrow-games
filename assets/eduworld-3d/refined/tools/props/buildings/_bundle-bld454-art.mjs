import { drawing, woodTexture } from '../../style.mjs';

// One identical atlas and one identical wood texture are shared by all three homes.
let cached;
export async function bundleTextures() {
  if (!cached) cached = Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#234e45"/>
      <g fill="none" stroke="#c9ab69" stroke-width="2">
        <rect x="4" y="4" width="248" height="40" rx="5"/>
        <rect x="4" y="52" width="248" height="40" rx="5"/>
        <rect x="4" y="100" width="248" height="40" rx="5"/>
      </g>
      <g fill="#fff0cb" font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <text x="128" y="33" font-size="25">좌우 대칭 주택</text>
        <text x="128" y="81" font-size="25">엇갈린 두 세대</text>
        <text x="128" y="129" font-size="25">중앙 연결 주택</text>
      </g>
      <path d="M0 144H256V224H0Z" fill="#f6eacb"/>
      <g fill="#214d44" font-family="WenQuanYi Zen Hei" font-size="24" text-anchor="middle">
        <text x="42" y="172">24-1</text><text x="127" y="172">24-2</text><text x="213" y="172">24-3</text>
        <text x="42" y="211">101</text><text x="127" y="211">102</text><text x="213" y="211">우편</text>
      </g>
      <g fill="#fff0cb" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle">
        <text x="64" y="247">재활용</text><text x="192" y="247">일반</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 454, size: 128, marks: false }),
  ]);
  return cached;
}
