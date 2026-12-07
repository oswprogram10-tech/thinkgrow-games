import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// The same four images are embedded in every member of the bundle.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['산지 과일', '선별판매장', '오늘 따온 싱싱함', '#315f48', false],
        ['정미소', '소매동', '우리 고장 햅쌀', '#45624e', true],
        ['산지 과일', '선별판매장', '산지 직송 · 제철 과일', '#345d60', false],
        ['정미소', '소매동', '갓 도정한 쌀 · 잡곡', '#374c62', true],
      ].map(([a, b, sub, bg, rice], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#dcc086" stroke-width="2"/>
        ${rice
          ? '<path d="M23 85Q48 58 43 28M38 53L24 42M42 43L52 33M32 68L19 58M38 60L51 49M25 80L14 72" fill="none" stroke="#f2dca0" stroke-width="4" stroke-linecap="round"/><ellipse cx="24" cy="43" rx="5" ry="9" transform="rotate(-42 24 43)" fill="#f2dca0"/><ellipse cx="50" cy="34" rx="5" ry="9" transform="rotate(39 50 34)" fill="#f2dca0"/><ellipse cx="20" cy="58" rx="5" ry="9" transform="rotate(-42 20 58)" fill="#f2dca0"/><ellipse cx="49" cy="51" rx="5" ry="9" transform="rotate(39 49 51)" fill="#f2dca0"/>'
          : '<path d="M35 46C10 29 6 62 20 80Q34 94 41 84Q51 91 59 75C74 45 52 31 39 45Z" fill="#e3ae76"/><path d="M37 47L40 29" stroke="#f3ddab" stroke-width="4"/><path d="M42 31Q50 17 63 26Q58 38 42 35Z" fill="#a6c691"/>'}
        <text x="156" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${rice ? 31 : 27}" fill="#fff3d7">${a}</text>
        <text x="156" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${rice ? 31 : 28}" fill="#fff3d7">${b}</text>
        <path d="M74 89H239" stroke="#dcc086" stroke-width="1.5"/>
        <text x="128" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#f2dca0">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['22-8A', '22-8B', '22-9A', '22-9B'].map((text, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="4" fill="${i % 2 ? '#345d60' : '#315f48'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff3d7">${text}</text></g>`).join('')}
      <rect x="2" y="66" width="252" height="31" rx="3" fill="#315f48"/>
      <text x="128" y="89" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d7">영업중 09–18시</text>
      <text x="128" y="121" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#345d60">직원 출입구</text>
      <rect x="2" y="131" width="124" height="58" rx="4" fill="#315f48"/>
      <text x="64" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff3d7">제철 과일</text>
      <text x="64" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#f2dca0">사과 · 배 · 감귤</text>
      <rect x="130" y="131" width="124" height="58" rx="4" fill="#374c62"/>
      <text x="192" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff3d7">오늘 도정</text>
      <text x="192" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#f2dca0">백미 · 현미 · 잡곡</text>
      <text x="64" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#315f48">종이</text>
      <text x="192" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#345d60">재활용</text>
      <text x="64" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="20" fill="#315f48">산지 직송</text>
      <text x="192" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="20" fill="#374c62">햅쌀 10 kg</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 333 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 333 }),
  ]);
}
