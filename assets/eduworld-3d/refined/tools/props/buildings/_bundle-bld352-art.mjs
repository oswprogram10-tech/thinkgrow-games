import { drawing } from '../../style.mjs';

let shared;

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['환전소', '외화 환전 · 송금', '#326c54', '#f5df9b'],
        ['환전소', '안전한 환전 · 송금', '#315a70', '#f3d495'],
        ['행복 부동산', '매매 · 전세 · 월세', '#8b4935', '#f5df9b'],
        ['우리 동네 부동산', '매물 상담 · 02-123-4567', '#365c70', '#f3d495'],
      ].map(([title, sub, bg, accent], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect x="2" y="2" width="252" height="124" rx="5" fill="${bg}"/>
        <rect x="7" y="7" width="242" height="114" rx="3" fill="none" stroke="${accent}" stroke-width="3"/>
        <path d="M18 82L40 43L62 82Z" fill="#f5ead1"/><circle cx="42" cy="43" r="8" fill="${accent}"/>
        <text x="157" y="58" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" fill="#fff5dc">${title}</text>
        <path d="M74 72H239" stroke="${accent}" stroke-width="2"/>
        <text x="157" y="98" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff0cb">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
      ${[
        ['12-4', '영업중', '#326c54'], ['12-5', '환전 · 송금', '#315a70'],
        ['12-6', '영업중', '#8b4935'], ['12-7', '매물 상담', '#365c70'],
      ].map(([num, text, color], i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 64})">
        <rect x="2" y="2" width="124" height="60" rx="5" fill="#fff5dc" stroke="${color}" stroke-width="4"/>
        <text x="64" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" font-weight="bold" fill="${color}">${num}</text>
        <text x="64" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#554b3e">${text}</text>
      </g>`).join('')}
    </svg>`, 256, 128),
  ]);
}
