import { cafe } from './_cafe.mjs';
import { box, cylinder, transform } from './_gH.mjs';
// 만화카페: peach render, teal sign band, comic-spine window shelves, a comic rack by the door, big manga poster.
const spines = (cols) => Array.from({ length: 18 }, (_, i) => `<rect x="${8 + i * 5.6}" y="${i % 5 === 0 ? 10 : 6}" width="5" height="${i % 5 === 0 ? 44 : 48}" fill="${cols[i % cols.length]}"/>`).join('');
const shelf = (cols) => `<rect width="110" height="130" fill="#e9d9c0"/>` + [0, 1, 2].map((r) => `<g transform="translate(0,${r * 42 + 4})"><rect x="4" y="46" width="102" height="5" fill="#b89570"/><g transform="translate(0,-4)">${spines(cols)}</g></g>`).join('');
const manga = (bg, a) => `<rect width="100" height="140" rx="4" fill="${bg}"/><circle cx="50" cy="52" r="24" fill="#fff2dc"/><circle cx="42" cy="48" r="3" fill="#5d5144"/><circle cx="58" cy="48" r="3" fill="#5d5144"/><path d="M40 60 q10 8 20 0" stroke="#c0605a" stroke-width="3" fill="none"/><path d="M26 40 q24 -40 48 0 q-24 -10 -48 0z" fill="${a}"/><rect x="8" y="100" width="84" height="28" rx="4" fill="rgba(255,250,240,0.9)"/><text x="50" y="120" font-family="WenQuanYi Zen Hei" font-size="16" fill="#5d5144" text-anchor="middle">신간 입고</text>`;
export default (row) => cafe(row, {
  wall: [248, 216, 192], roof: [150, 150, 158], seed: 55, signBg: '#5b9a98', accent: 'teal', awning: 'mint', sign: '만화카페', hours: '10:00 - 02:00', bike: 'sky',
  goods: [shelf(['#e29a92', '#8fc4b0', '#eed48f', '#9db8d6', '#c9b0e0']), shelf(['#9db8d6', '#f2b87a', '#e29a92', '#b5d6a0', '#eed48f'])],
  posters: [manga('#f2c9a0', '#6b5a7a'), manga('#cfe0f0', '#c0605a')],
  valance: ['#8fc4b0', '#e29a92'], menu: ['메뉴', '라면 3,500', '음료 2,000', '시간당 3,000', '만화 무제한'],
  blade: `<text x="50" y="60" font-family="WenQuanYi Zen Hei" font-size="44" fill="#fff6dc" text-anchor="middle">만</text><text x="50" y="92" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff6dc" text-anchor="middle">COMIC</text>`,
  extra(G, M, B, at, H, top, ex) {
    // comic rack beside the door: a frame with three rows of spines
    const x = ex + 1.15, z = B.zf + 0.15; box(M.wood, x, 0.1 + 0.55, z, 0.55, 1.1, 0.22, { uv: 0.4 });
    for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) box(M[['red', 'butter', 'sky', 'sage', 'lilac'][(r + k) % 5]], x - 0.2 + k * 0.1, 0.1 + 0.2 + r * 0.33, z + 0.06, 0.07, 0.24, 0.16);
    // a stack of comics and a neon-style open sign above the door light
    for (let i = 0; i < 4; i++) box(M[['peach', 'mint', 'blush', 'butter'][i]], -1.75 + (i % 2) * 0.02, 0.1 + 0.03 + i * 0.05, B.zf + 0.2, 0.3, 0.04, 0.22);
    G.vend('z+', 2.05, 'butter', null);
  },
});
