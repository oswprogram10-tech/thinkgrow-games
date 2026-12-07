import { drawing, woodTexture } from '../../style.mjs';

// Every bale embeds the same two small images, including all three names.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2dfad"/>
      <g fill="#254d41" stroke="#d6af62" stroke-width="2">
        <rect x="2" y="2" width="252" height="38" rx="3"/>
        <rect x="2" y="44" width="252" height="38" rx="3"/>
        <rect x="2" y="86" width="252" height="38" rx="3"/>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff0c5">
        <text x="128" y="29" font-size="25">기본 바레</text>
        <text x="128" y="71" font-size="25">높은 바레</text>
        <text x="128" y="112" font-size="21">생활·저장 결합 바레</text>
      </g>
      <g fill="#365f55"><rect x="0" y="128" width="80" height="30"/>
        <rect x="84" y="128" width="80" height="30"/>
        <rect x="168" y="128" width="80" height="30"/></g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff0c5" font-size="22">
        <text x="40" y="151">14-1</text><text x="124" y="151">14-2</text>
        <text x="208" y="151">14-3</text>
      </g>
      <rect x="1" y="163" width="254" height="56" fill="#e7c98d" stroke="#865b34" stroke-width="2"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#654025">
        <text x="128" y="187" font-size="21">이푸가오 바레</text>
        <text x="128" y="209" font-size="15">필리핀 산지의 집</text>
        <text x="64" y="244" font-size="19">분리수거</text>
        <text x="193" y="244" font-size="19">곡물 보관</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 444, marks: false }),
  ]);
}
