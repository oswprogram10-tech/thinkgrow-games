import { drawing, woodTexture } from '../../style.mjs';

export const RECTS = {
  names: [[0, 0, 256, 48], [0, 48, 256, 48], [0, 96, 256, 48]],
  numbers: [[0, 144, 85, 40], [85, 144, 85, 40], [170, 144, 86, 40]],
  mail: [0, 184, 128, 32], recycle: [128, 184, 128, 32],
  welcome: [0, 216, 256, 40],
};

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#163c35"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff1c6">
        <g font-size="27">
          <text x="128" y="33">긴 단층 빌라</text>
          <text x="128" y="81">중앙 홀형 빌라</text>
          <text x="128" y="129">분절된 2층 날개</text>
        </g>
        <g font-size="25"><text x="42" y="173">12-1</text><text x="127" y="173">12-2</text><text x="213" y="173">12-3</text></g>
        <g font-size="19"><text x="64" y="207">우편함</text><text x="192" y="207">분리배출</text></g>
        <text x="128" y="244" font-size="22">반가운 우리 집</text>
      </g>
      <g stroke="#d9b776" fill="none" stroke-width="2">
        <rect x="4" y="4" width="248" height="40" rx="3"/>
        <rect x="4" y="52" width="248" height="40" rx="3"/>
        <rect x="4" y="100" width="248" height="40" rx="3"/>
      </g>
    </svg>`, 256, 256),
    woodTexture('pine', { size: 256, marks: false }),
  ]);
}
