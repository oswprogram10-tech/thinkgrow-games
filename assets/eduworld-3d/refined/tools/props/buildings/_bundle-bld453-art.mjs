import { drawing, woodTexture } from '../../style.mjs';

// Every entry uses the same two 256 px images, including the three name strips.
let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect x="2" y="2" width="252" height="44" rx="3" fill="#234e48"/>
        <text x="128" y="31" font-size="23" fill="#fff1cd">좁은 상가형 마치야</text>
        <rect x="2" y="50" width="252" height="44" rx="3" fill="#683e37"/>
        <text x="128" y="79" font-size="25" fill="#fff1cd">모퉁이 마치야</text>
        <rect x="2" y="98" width="252" height="44" rx="3" fill="#52613c"/>
        <text x="128" y="127" font-size="24" fill="#fff1cd">작은 중정 마치야</text>
        <g fill="#f7edcf" font-size="23">
          <rect x="2" y="146" width="80" height="34" rx="3" fill="#234e48"/><text x="42" y="171">12-1</text>
          <rect x="88" y="146" width="80" height="34" rx="3" fill="#683e37"/><text x="128" y="171">12-2</text>
          <rect x="174" y="146" width="80" height="34" rx="3" fill="#52613c"/><text x="214" y="171">12-3</text>
        </g>
        <text x="64" y="207" font-size="21" fill="#31564c">분리수거</text>
        <text x="192" y="207" font-size="21" fill="#31564c">일반쓰레기</text>
        <text x="64" y="243" font-size="21" fill="#684735">어서오세요</text>
        <text x="192" y="243" font-size="21" fill="#684735">중정 쉼터</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 256, seed: 453, marks: false }),
  ]);
}
