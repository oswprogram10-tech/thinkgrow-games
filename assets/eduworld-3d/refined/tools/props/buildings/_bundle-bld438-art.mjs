import { drawing, woodTexture } from '../../style.mjs';

const INK = ['#225e65', '#334e78', '#97553e', '#3b664c'];
const SUB = ['긴 일자형 · 101동', '짧은 고층동 · 102동', '발코니 강조 · 104동', '층별 후퇴 · 105동'];
let cached;

// The same three small images are reused by every apartment in the bundle.
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${INK.map((c, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="256" height="64" fill="${c}"/>
        <path d="M7 7H249V57H7Z" fill="none" stroke="#e9d8ae" stroke-width="2"/>
        <text x="128" y="31" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="25" fill="#fff1cd">판상형 아파트</text>
        <text x="128" y="50" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="12" fill="#f2e7ca">${SUB[i]}</text>
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#eee3ca"/>
      ${[101, 102, 104, 105].map((n, i) => `<g transform="translate(${i * 64} 0)">
        <rect x="2" y="2" width="60" height="60" rx="3" fill="${INK[i]}"/>
        <text x="32" y="19" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#f7eccd">푸른마을</text>
        <text x="32" y="42" text-anchor="middle" font-family="sans-serif" font-size="25" font-weight="bold" fill="#fff2cd">${n}</text>
        <text x="32" y="55" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#fff2cd">동</text>
        <rect x="1" y="66" width="62" height="28" fill="${INK[i]}"/>
        <text x="32" y="86" text-anchor="middle" font-family="sans-serif" font-size="17" fill="#fff1cd">12-${i + 1}</text>
      </g>`).join('')}
      ${['우편함', '분리수거', '입구', '주민안내'].map((t, i) => `<g transform="translate(${i * 64} 96)">
        <rect x="1" y="1" width="62" height="30" fill="#e9dec6"/>
        <text x="32" y="21" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#244f51">${t}</text>
      </g>`).join('')}
      <g transform="translate(0 128)">
        <rect width="128" height="128" fill="#b5b8af"/>
        <circle cx="64" cy="64" r="53" fill="#666f6c"/>
        ${[0, 90, 180, 270].map(a => `<path transform="rotate(${a} 64 64)" d="M64 64C39 60 24 40 42 23C59 15 72 35 64 64Z" fill="#a4ada6"/>`).join('')}
        ${[15, 24, 34, 43, 52].map(r => `<circle cx="64" cy="64" r="${r}" fill="none" stroke="#d8d8ca" stroke-width="2"/>`).join('')}
        <path d="M9 64H119M64 9V119M26 26L102 102M26 102L102 26" stroke="#d8d8ca" stroke-width="2"/>
        <circle cx="64" cy="64" r="8" fill="#d5d5c9"/>
      </g>
      <g transform="translate(128 128)">
        <rect width="128" height="128" fill="#b9bdb4"/>
        ${Array.from({ length: 10 }, (_, i) => `<path d="M12 ${13 + i * 10}H116" stroke="#737f78" stroke-width="4"/>`).join('')}
        <path d="M12 118H48" stroke="#39656a" stroke-width="5"/>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 438, marks: false }),
  ]);
}
