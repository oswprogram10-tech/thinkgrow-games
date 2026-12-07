import { drawing, brickTexture, woodTexture, PALETTE as P } from '../../style.mjs';

const text = (s, x, y, size, color = '#fff3d7') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}">${s}</text>`;
let shared;

// Four shared images: the large shop-name atlas, small labels, brick skirt, and oak slats.
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#294e43"/>
      ${[
        ['아웃렛센터', '의류 · 신발 · 생활잡화', '#294e43'],
        ['아웃렛센터', '패션 · 리빙 / 2층 쇼룸', '#283d59'],
        ['대형 할인마트', '신선식품 · 생활용품', '#315b46'],
      ].map(([name, line, bg], i) => `<g transform="translate(0,${i * 84})">
        <rect width="512" height="84" fill="${bg}"/>
        <rect x="4" y="4" width="504" height="76" rx="5" fill="none" stroke="#ddbb75" stroke-width="2"/>
        ${i === 2 ? '<path d="M22 31 H65 L59 59 H28 Z" fill="none" stroke="#fff3d7" stroke-width="5"/><path d="M30 30 L38 17 M57 30 L49 17 M36 39 V52 M49 39 V52" fill="none" stroke="#fff3d7" stroke-width="4"/>' : '<path d="M21 25 L36 16 L43 21 L50 16 L65 25 L59 37 L53 33 L53 59 L33 59 L33 33 L27 37 Z" fill="#fff3d7"/>'}
        ${text(name, 286, 47, name.length > 7 ? 43 : 46)}
        ${text(line, 286, 70, 17, '#e7c992')}
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff1d5"/>
      ${['18-31', '18-32', '18-42'].map((s, i) => `<rect x="${i * 84 + 2}" y="2" width="80" height="36" rx="4" fill="#283d59"/>${text(s, i * 84 + 42, 28, 22)}`).join('')}
      <rect y="42" width="128" height="38" fill="#315b46"/>${text('영업중', 64, 69, 25)}
      <rect x="128" y="42" width="128" height="38" fill="#315b46"/>${text('직원 출입구', 192, 67, 19)}
      <rect y="84" width="128" height="70" fill="#a34e3e"/>${text('시즌 특가', 64, 112, 22)}${text('30–50%', 64, 144, 29)}
      <rect x="128" y="84" width="128" height="70" fill="#d9b05a"/>${text('오늘의 특가', 192, 112, 21, '#344b3b')}${text('1 + 1', 192, 144, 31, '#8c3d30')}
      ${text('10:00–21:00', 64, 178, 21, '#294e43')}${text('택배 · 하역', 192, 178, 19, '#294e43')}
      <rect y="188" width="128" height="32" fill="#283d59"/>${text('카트 반납', 64, 211, 21)}
      <rect x="128" y="188" width="128" height="32" fill="#315b46"/>${text('신선식품', 192, 211, 21)}
      ${text('종이', 43, 246, 20, '#294e43')}${text('플라스틱', 128, 246, 18, '#294e43')}${text('비상구', 214, 246, 19, '#294e43')}
    </svg>`, 256, 256),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 256 }),
    woodTexture('oak', { size: 128, marks: false, seed: 256 }),
  ]);
}
