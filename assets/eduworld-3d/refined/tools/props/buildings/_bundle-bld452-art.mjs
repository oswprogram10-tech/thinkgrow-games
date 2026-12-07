import { drawing, woodTexture } from '../../style.mjs';

export const NAME_RECTS = [[0, 0, 256, 44], [0, 44, 256, 44], [0, 88, 256, 44]];
export const NUMBER_RECTS = [[0, 140, 80, 42], [84, 140, 80, 42], [168, 140, 80, 42]];
export const MAIL_RECT = [0, 190, 120, 30];
export const BIN_RECT = [128, 190, 128, 30];

let cached;
export function bundleTextures() {
  return cached ??= (async () => {
    const names = ['한 지붕 트룰로', '두 지붕 트룰로', '여러 지붕 트룰로'];
    const colors = ['#245b46', '#22565a', '#666432'];
    const sign = names.map((name, i) => `<g transform="translate(0 ${i * 44})">
      <rect width="256" height="44" fill="${colors[i]}"/>
      <rect x="4" y="4" width="248" height="36" rx="4" fill="none" stroke="#e7cb8b" stroke-width="1.4"/>
      <text x="128" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff1cf">${name}</text>
      <circle cx="13" cy="22" r="2" fill="#e7cb8b"/><circle cx="243" cy="22" r="2" fill="#e7cb8b"/>
    </g>`).join('');
    const numbers = [1, 2, 3].map((n, i) => `<g transform="translate(${i * 84} 140)">
      <rect width="80" height="42" rx="4" fill="${colors[i]}"/>
      <rect x="3" y="3" width="74" height="36" rx="3" fill="none" stroke="#e7cb8b"/>
      <text x="40" y="30" text-anchor="middle" font-family="sans-serif" font-size="25" fill="#fff1cf">16-${n}</text>
    </g>`).join('');
    const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>${sign}${numbers}
      <rect x="0" y="190" width="120" height="30" rx="3" fill="#245b46"/>
      <text x="60" y="212" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff1cf">우편함</text>
      <rect x="128" y="190" width="128" height="30" rx="3" fill="#e8dec2"/>
      <text x="192" y="212" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#3b6556">분리수거</text>
    </svg>`;
    return [await drawing(atlas, 256, 256), await woodTexture('oak', { size: 128, seed: 452, marks: false })];
  })();
}
