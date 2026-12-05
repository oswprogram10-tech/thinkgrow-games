import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// The same four images are embedded by both institutions and both variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['운전면허시험장 본관', '자동차 운전교육센터'].map((name, i) => `<g transform="translate(0 ${i * 128})">
        <rect width="512" height="128" fill="${i ? '#265865' : '#315f55'}"/>
        <rect x="4" y="4" width="504" height="120" rx="6" fill="none" stroke="#dfc38c" stroke-width="3"/>
        <circle cx="42" cy="48" r="25" fill="none" stroke="#fff2d5" stroke-width="5"/>
        <circle cx="42" cy="48" r="6" fill="#fff2d5"/>
        <path d="M20 41L42 48L64 41M42 48V72" fill="none" stroke="#fff2d5" stroke-width="5"/>
        <text x="288" y="59" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="43" fill="#fff4dc">${name}</text>
        <text x="256" y="106" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#eadbb7">${i ? '기초부터 차근차근 · 안전운전' : '응시 접수 · 면허 상담'}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['16-6A', '16-6B', '16-7A', '16-7B'].map((text, i) => `<rect x="${i % 2 * 128 + 2}" y="${Math.floor(i / 2) * 32 + 2}" width="124" height="28" rx="3" fill="${i % 2 ? '#344f69' : '#315f55'}"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 32 + 24}" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="24" fill="#fff2d5">${text}</text>`).join('')}
      <rect x="2" y="66" width="252" height="28" rx="3" fill="#315f55"/>
      <text x="128" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2d5">업무중 09:00–18:00</text>
      <text x="128" y="120" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#344f69">직원 출입구</text>
      <rect x="2" y="130" width="124" height="92" rx="4" fill="#315f55"/>
      <text x="64" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff2d5">응시 안내</text>
      <path d="M17 170H112M17 177H90" stroke="#dfc38c" stroke-width="3"/>
      <text x="64" y="199" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff2d5">신분증 · 사진</text>
      <text x="64" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#dfc38c">접수 → 안내창구</text>
      <rect x="130" y="130" width="124" height="92" rx="4" fill="#265865"/>
      <text x="192" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff2d5">교육 안내</text>
      <path d="M145 170H210M145 177H195" stroke="#dfc38c" stroke-width="3"/>
      <path d="M229 162L241 182H217Z" fill="#ce9678" stroke="#fff2d5" stroke-width="2"/>
      <path d="M229 168V175M229 178V179" stroke="#315f55" stroke-width="2"/>
      <text x="192" y="199" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff2d5">학과 · 기능 · 도로</text>
      <text x="192" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#dfc38c">안전띠 먼저!</text>
      <rect x="2" y="226" width="124" height="28" rx="3" fill="#315f55"/>
      <rect x="130" y="226" width="124" height="28" rx="3" fill="#344f69"/>
      <text x="64" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">종이</text>
      <text x="192" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">재활용</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 312 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 312 }),
  ]);
}
