import { cafe } from './_cafe.mjs';
import { box, cylinder, decal, transform } from './_gH.mjs';
// 보드게임카페: mint render, navy sign band with dice, game boxes on window shelves, giant dice by the door, chess-checker awning.
const boxes = (cols) => [0, 1, 2].map((r) => `<g transform="translate(0,${r * 42 + 4})"><rect x="4" y="38" width="102" height="5" fill="#b89570"/>${Array.from({ length: 4 }, (_, i) => `<rect x="${6 + i * 25}" y="${6 + (i + r) % 2 * 4}" width="22" height="${32 - (i + r) % 2 * 4}" rx="2" fill="${cols[(i + r) % cols.length]}"/><circle cx="${17 + i * 25}" cy="${22 + (i + r) % 2 * 2}" r="5" fill="#fffaf0"/>`).join('')}</g>`).join('');
const dice = `<rect x="14" y="14" width="72" height="72" rx="12" fill="#fff6e8"/>${[[34, 34], [66, 34], [50, 50], [34, 66], [66, 66]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#c0605a"/>`).join('')}`;
export default (row) => cafe(row, {
  wall: [200, 230, 214], roof: [150, 156, 166], seed: 66, signBg: '#5f6f96', accent: 'navy', awning: 'lilac', altValance: true, sign: '보드게임카페', hours: '12:00 - 24:00', bike: 'peach', door: 'navy',
  goods: [`<rect width="110" height="130" fill="#e9d9c0"/>` + boxes(['#e29a92', '#9db8d6', '#eed48f', '#b5d6a0']), `<rect width="110" height="130" fill="#e9d9c0"/>` + boxes(['#c9b0e0', '#f2b87a', '#8fc4b0', '#e29a92'])],
  posters: [`<rect width="100" height="140" rx="4" fill="#d7c6ea"/><g transform="translate(0,6)">${dice}</g><rect x="8" y="104" width="84" height="26" rx="4" fill="rgba(255,250,240,0.9)"/><text x="50" y="123" font-family="WenQuanYi Zen Hei" font-size="15" fill="#5d5144" text-anchor="middle">신작 보드게임</text>`,
            `<rect width="100" height="140" rx="4" fill="#f4dca0"/>${Array.from({ length: 16 }, (_, i) => `<rect x="${12 + (i % 4) * 19}" y="${14 + Math.floor(i / 4) * 19}" width="19" height="19" fill="${(i % 4 + Math.floor(i / 4)) % 2 ? '#5d5144' : '#fff6e8'}"/>`).join('')}<rect x="8" y="104" width="84" height="26" rx="4" fill="rgba(255,250,240,0.9)"/><text x="50" y="123" font-family="WenQuanYi Zen Hei" font-size="15" fill="#5d5144" text-anchor="middle">체스 · 장기</text>`],
  valance: ['#c9b0e0', '#7f93c0'], menu: ['메뉴', '아메리카노 3,000', '에이드 3,500', '게임 1인 2,000', '신작 대여'],
  blade: `<g transform="translate(14,14) scale(0.72)">${dice}</g><text x="50" y="90" font-family="WenQuanYi Zen Hei" font-size="14" fill="#fff6dc" text-anchor="middle">BOARD</text>`,
  extra(G, M, B, at, H, top, ex) {
    // giant dice, game pieces, a stack of boxes by the door
    const z = B.zf + 0.2;
    for (const [x, s, rot] of [[ex + 1.2, 0.34, 14], [ex + 1.62, 0.24, -10]]) { const d1 = box(M.white, x, 0.1 + s / 2, z, s, s, s, { uv: 0.4 }); transform(d1, { rotY: rot, about: [x, 0, z] });
      for (const [dx, dy] of s > 0.3 ? [[-1, -1], [0, 0], [1, 1]] : [[0, 0]]) { const dot = box(M.red, x + dx * s * 0.25, 0.1 + s / 2 + dy * s * 0.25, z + s / 2 + 0.003, 0.05, 0.05, 0.01); transform(dot, { rotY: rot, about: [x, 0, z] }); } }
    for (let i = 0; i < 3; i++) box(M[['peach', 'sky', 'butter'][i]], -1.8, 0.1 + 0.07 + i * 0.14, z, 0.42 - i * 0.04, 0.12, 0.3);
    // chess pieces on a stand
    box(M.wood, 1.95 + 0.9, 0.1 + 0.3, z, 0.5, 0.6, 0.3); for (let k = 0; k < 4; k++) cylinder(M[k % 2 ? 'ink' : 'cream'], 1.95 + 0.9 - 0.15 + k * 0.1, 0.1 + 0.68, z, 0.035, 0.16, { seg: 6, res: 9 });
    // little banners of cards on the sign band ends
    for (const s of [-1, 1]) box(M.white, ex + s * 2.1, top + 0.33, B.zf + 0.1, 0.18, 0.26, 0.02);
  },
});
