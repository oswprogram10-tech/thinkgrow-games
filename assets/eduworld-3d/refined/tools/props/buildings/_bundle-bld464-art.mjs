import { drawing, woodTexture } from '../../style.mjs';

export const NAME_RECTS = [[0, 0, 256, 48], [0, 48, 256, 48], [0, 96, 256, 48]];
export const NUMBER_RECTS = [[0, 148, 80, 36], [84, 148, 80, 36], [168, 148, 80, 36]];
export const FAN_RECT = [184, 188, 64, 64];
export const MAIL_RECT = [0, 192, 80, 24];
export const BIN_RECT = [88, 192, 80, 24];

let cached;
export function bundleTextures() {
  return cached ??= (async () => {
    const variants = ['ㄷ자 마당', '폐쇄형 중정', '열린 앞마당'];
    const colors = ['#30574c', '#334d64', '#5b6536'];
    const signs = variants.map((text, i) => `<g transform="translate(0 ${i * 48})">
      <rect width="256" height="48" fill="${colors[i]}"/>
      <rect x="3" y="3" width="250" height="42" rx="3" fill="none" stroke="#e9d8a9" stroke-width="2"/>
      <text x="128" y="23" font-size="20" fill="#fff0cc" text-anchor="middle">중정형 단독주택</text>
      <text x="128" y="40" font-size="12" fill="#f7e5c1" text-anchor="middle">${text}</text>
    </g>`).join('');
    const numbers = [0, 1, 2].map(i => `<g transform="translate(${i * 84} 148)">
      <rect width="80" height="36" rx="3" fill="${colors[i]}"/>
      <rect x="2" y="2" width="76" height="32" rx="3" fill="none" stroke="#eadbbb"/>
      <text x="40" y="26" font-size="25" fill="#fff4d9" text-anchor="middle">12-${i + 1}</text>
    </g>`).join('');
    const fan = Array.from({ length: 10 }, (_, i) => {
      const a = i * Math.PI / 5;
      return `<path d="M216 220 L${216 + Math.cos(a) * 25} ${220 + Math.sin(a) * 25}" stroke="#929992" stroke-width="1.7"/>`;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#e9e3cf"/>
      <g font-family="WenQuanYi Zen Hei">${signs}${numbers}
      <rect x="0" y="192" width="80" height="24" fill="#e4cfa4"/>
      <text x="40" y="209" font-size="16" fill="#43584c" text-anchor="middle">우편함</text>
      <rect x="88" y="192" width="80" height="24" fill="#476150"/>
      <text x="128" y="209" font-size="14" fill="#fff0d3" text-anchor="middle">분리수거</text></g>
      <rect x="184" y="188" width="64" height="64" fill="#b7bdb5"/>
      <circle cx="216" cy="220" r="26" fill="#646e68"/>
      <path d="M216 220 Q199 195 210 198 Q224 195 216 220 Q245 209 237 225 Q230 236 216 220 Q211 248 201 237 Q193 225 216 220" fill="#a8b2a7"/>
      ${fan}<circle cx="216" cy="220" r="4" fill="#c3c6b8"/>
      <circle cx="216" cy="220" r="22" fill="none" stroke="#929992" stroke-width="1.4"/>
    </svg>`;
    return [await drawing(svg, 256, 256), await woodTexture('oak', { size: 128, seed: 464, marks: false })];
  })();
}
