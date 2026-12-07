import { drawing, woodTexture } from '../../style.mjs';

let textures;
export function bundleTextures() {
  textures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2e8cf"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect x="2" y="2" width="252" height="44" rx="4" fill="#285e51"/>
        <text x="128" y="31" font-size="27" fill="#fff1ce">계단 옥상 주택</text>
        <rect x="2" y="50" width="252" height="44" rx="4" fill="#985c37"/>
        <text x="128" y="79" font-size="27" fill="#fff1ce">흙둑 단열 주택</text>
        <rect x="2" y="102" width="120" height="42" rx="5" fill="#285e51"/>
        <text x="62" y="132" font-size="27" fill="#fff1ce">12-9</text>
        <rect x="130" y="102" width="124" height="42" rx="5" fill="#985c37"/>
        <text x="192" y="132" font-size="27" fill="#fff1ce">12-10</text>
        <text x="64" y="175" font-size="19" fill="#285e51">우편함</text>
        <text x="191" y="175" font-size="19" fill="#285e51">분리수거</text>
        <g fill="#43574b" font-size="16">
          <text x="64" y="216">절전 · 실외기</text>
          <text x="192" y="216">옥상 물탱크</text>
        </g>
        <path d="M14 237h100m28 0h100" stroke="#b68f53" stroke-width="2"/>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 408, marks: false }),
  ]);
  return textures;
}
