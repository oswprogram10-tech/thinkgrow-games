import { drawing, woodTexture } from '../../style.mjs';

// Both houses share this small atlas and the same restrained timber grain.
let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5e8c9"/>
      <rect x="0" y="0" width="256" height="64" rx="5" fill="#20584f"/>
      <rect x="4" y="4" width="248" height="56" rx="4" fill="none" stroke="#d8b878" stroke-width="2"/>
      <rect x="0" y="64" width="256" height="64" rx="5" fill="#974b32"/>
      <rect x="4" y="68" width="248" height="56" rx="4" fill="none" stroke="#efc995" stroke-width="2"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff0cd">
        <text x="128" y="29" font-size="23">미우스 골목주택</text>
        <text x="128" y="50" font-size="14">차고 결합 · 12-2</text>
        <text x="128" y="93" font-size="23">미우스 안뜰주택</text>
        <text x="128" y="114" font-size="14">작은 안뜰 · 12-3</text>
      </g>
      <rect x="0" y="128" width="128" height="48" rx="5" fill="#20584f"/>
      <rect x="128" y="128" width="128" height="48" rx="5" fill="#974b32"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff0cd" font-size="30">
        <text x="64" y="162">12-2</text><text x="192" y="162">12-3</text>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#3e5c50">
        <text x="64" y="198" font-size="18">우편함</text><text x="192" y="198" font-size="18">분리수거</text>
        <text x="64" y="229" font-size="16">우리 집</text><text x="192" y="229" font-size="16">작은 정원</text>
      </g>
      <path d="M49 242h30l-15-10z M55 242v10h18v-10" fill="#397566"/>
      <path d="M186 251v-10m0 3c-16-14-16-1 0 3m0-6c16-14 17-1 0 3" fill="#657d41" stroke="#657d41" stroke-width="2"/>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 471 }),
  ]);
  return cached;
}
