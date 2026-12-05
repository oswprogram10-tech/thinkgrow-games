import { PALETTE as P, drawing, roofTexture, woodTexture, brickTexture } from '../../style.mjs';

// The same five images are embedded, byte for byte, in all four galleries.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['공예미술관', '흙 · 나무 · 손으로 빚는 일상', '#315e54'],
        ['공예미술관', '공예의 새로운 모양', '#304d69'],
        ['어린이미술관', '작은 손으로 그리는 큰 세상', '#875345'],
        ['어린이미술관', '함께 만드는 상상 놀이터', '#665184'],
      ].map(([name, sub, color], i) => {
        const x = i % 2 * 256, y = Math.floor(i / 2) * 128;
        return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${color}"/>
          <rect x="5" y="5" width="246" height="118" rx="5" fill="none" stroke="#e5c486" stroke-width="2"/>
          <path d="M106 49L127 16L147 49Z" fill="#f2ead6"/><circle cx="144" cy="23" r="8" fill="#d5ad58"/>
          <text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i < 2 ? 38 : 34}" fill="#fff3d9">${name}</text>
          <text x="128" y="114" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#e9d7b0">${sub}</text></g>`;
      }).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['12-1', '12-2', '13-1', '13-2'].map((text, i) => {
        const x = i % 2 * 128, y = Math.floor(i / 2) * 32;
        return `<rect x="${x + 2}" y="${y + 2}" width="124" height="28" rx="3" fill="${['#315e54', '#304d69', '#875345', '#665184'][i]}"/>
          <text x="${x + 64}" y="${y + 25}" text-anchor="middle" font-family="sans-serif" font-size="25" fill="#fff3d9">${text}</text>`;
      }).join('')}
      <rect x="2" y="66" width="124" height="28" rx="3" fill="#315e54"/>
      <text x="64" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d9">관람중</text>
      <text x="192" y="87" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#304d69">10:00–18:00</text>
      <text x="64" y="120" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#315e54">관리실</text>
      <text x="192" y="120" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#304d69">재활용</text>
      <g transform="translate(0 128)"><rect x="3" y="2" width="122" height="91" rx="3" fill="#315e54"/>
        <path d="M41 36Q34 51 46 61L82 61Q94 51 87 36L76 36L76 25L52 25L52 36Z" fill="#e5c486"/>
        <text x="64" y="83" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff3d9">오늘의 공예</text></g>
      <g transform="translate(128 128)"><rect x="3" y="2" width="122" height="91" rx="3" fill="#665184"/>
        <circle cx="44" cy="29" r="13" fill="#f0dea0"/><path d="M18 65L45 38L68 63L91 29L113 65Z" fill="#b2decd"/>
        <text x="64" y="83" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff3d9">상상 놀이터</text></g>
      <text x="64" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315e54">전시 안내</text>
      <text x="192" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#665184">함께 그려요</text>
    </svg>`, 256, 256),
    // Lift the recipe's white carrier so the slate factor keeps the original
    // roof colour. Only the fine shingle joints remain visible at street scale.
    roofTexture(P.white.map(c => c * 1.28), { size: 128, rows: 6, seed: 301 }),
    woodTexture('oak', { size: 128, marks: false, seed: 301 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 301 }),
  ]);
}
