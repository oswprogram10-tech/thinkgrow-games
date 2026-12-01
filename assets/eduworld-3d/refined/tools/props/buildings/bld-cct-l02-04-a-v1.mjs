import { museum } from './_museum.mjs';
import { box, cylinder, decal } from './_gH.mjs';
// 민속박물관: warm clay-tile hip roof, jangseung totem poles by the portico, banners with pottery and a hanbok.
export default (row) => museum(row, {
  wall: [244, 226, 196], roof: [200, 138, 112], seed: 24, signBg: '#9a6b52', accent: 'clay', shutter: 'wood', title: '민속박물관', subtitle: '우리 옛 생활 이야기',
  banners: [['#e8c775', `<ellipse cx="40" cy="90" rx="22" ry="30" fill="#9a6b52"/><rect x="30" y="52" width="20" height="12" fill="#9a6b52"/><rect x="24" y="110" width="32" height="6" fill="#fffaf0" opacity="0.7"/>${'' }<text x="40" y="150" font-family="WenQuanYi Zen Hei" font-size="16" fill="#5d5144" text-anchor="middle">옹기</text>`],
            ['#e2a8b0', `<polygon points="40,40 62,100 18,100" fill="#8cc3b4"/><rect x="34" y="28" width="12" height="14" rx="6" fill="#f2d0b8"/><rect x="20" y="100" width="40" height="40" fill="#e58f88"/><text x="40" y="162" font-family="WenQuanYi Zen Hei" font-size="16" fill="#5d5144" text-anchor="middle">한복</text>`]],
  poster: `<rect x="20" y="20" width="110" height="60" rx="4" fill="#e8d5a8"/><circle cx="75" cy="50" r="18" fill="#c0605a"/><path d="M57 50 a18 18 0 0 1 36 0 a9 9 0 0 1 -18 0 a9 9 0 0 0 -18 0z" fill="#5f8fb4"/><text x="75" y="108" font-family="WenQuanYi Zen Hei" font-size="16" fill="#5d5144" text-anchor="middle">태극 문양 전시</text>`,
  extra(G, M, B, at, H, ex) {
    // jangseung (village guardian posts) at the front corners
    for (const s of [-1, 1]) { const x = s * (B.xr - 0.1), z = B.zf + 0.2; cylinder(M.wood, x, 0.1 + 0.55, z, 0.09, 1.1, { seg: 8, res: 9 });
      box(M.wood, x, 0.1 + 1.0, z, 0.2, 0.28, 0.2); box(M.white, x, 0.1 + 1.0, z + 0.101, 0.14, 0.05, 0.01); box(M.ink, x - 0.04, 0.1 + 1.03, z + 0.106, 0.03, 0.03, 0.01); box(M.ink, x + 0.04, 0.1 + 1.03, z + 0.106, 0.03, 0.03, 0.01); box(M.red, x, 0.1 + 0.96, z + 0.106, 0.06, 0.02, 0.01);
      box(M.clay, x, 0.1 + 1.19, z, 0.26, 0.07, 0.26); }
    // large jar (hangari) row beside the wall
    for (const [x, r] of [[-1.9, 0.18], [1.9, 0.2]]) { cylinder(M.clay, x, 0.1 + r * 1.2, B.zf + 0.2, r, r * 2.4, { seg: 9, res: 9, bevel: r * 0.6 }); cylinder(M.sand, x, 0.1 + r * 2.5, B.zf + 0.2, r * 0.6, 0.05, { seg: 9, res: 9 }); }
  },
});
