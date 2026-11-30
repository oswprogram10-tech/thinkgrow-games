import { museum } from './_museum.mjs';
import { box, cylinder, transform } from './_gH.mjs';
// 공룡박물관: mint render, sage roof, a friendly long-necked dinosaur statue and eggs at the front, dino banners.
const dino = (c) => `<ellipse cx="40" cy="120" rx="26" ry="16" fill="${c}"/><rect x="58" y="60" width="10" height="60" rx="5" fill="${c}" transform="rotate(12 63 90)"/><ellipse cx="70" cy="56" rx="10" ry="7" fill="${c}"/><polygon points="14,118 0,140 22,132" fill="${c}"/><rect x="26" y="130" width="8" height="24" fill="${c}"/><rect x="50" y="130" width="8" height="24" fill="${c}"/>`;
export default (row) => museum(row, {
  wall: [226, 238, 214], roof: [208, 230, 202], seed: 34, signBg: '#5f8f6a', accent: 'sage', shutter: 'sage', title: '공룡박물관', subtitle: '큰 공룡 친구들',
  banners: [['#cfe6c4', dino('#6aa07a') + `<text x="40" y="184" font-family="WenQuanYi Zen Hei" font-size="15" fill="#4a6a52" text-anchor="middle">브라키오</text>`],
            ['#f4dca0', `<polygon points="40,30 60,70 54,110 70,150 40,134 10,150 26,110 20,70" fill="#c9a86a"/><circle cx="34" cy="64" r="3" fill="#5d5144"/><circle cx="46" cy="64" r="3" fill="#5d5144"/><text x="40" y="184" font-family="WenQuanYi Zen Hei" font-size="15" fill="#5d5144" text-anchor="middle">화석 발굴</text>`]],
  poster: `<rect x="14" y="14" width="122" height="62" rx="4" fill="#cfe6c4"/><g transform="translate(30,2) scale(0.9)">${dino('#6aa07a')}</g><text x="75" y="106" font-family="WenQuanYi Zen Hei" font-size="16" fill="#4a6a52" text-anchor="middle">공룡 발자국 찾기</text>`,
  extra(G, M, B, at, H, ex) {
    const z = B.zf + 0.2, x0 = -3.35, c = 'leaf';
    // statue: body, four legs, neck, head, tail, on a base
    box(M.sand, x0, 0.14, z, 1.35, 0.08, 0.36);
    box(M[c], x0, 0.1 + 0.42, z, 0.8, 0.28, 0.26); for (const dx of [-0.28, 0.28]) for (const dz of [-0.07, 0.07]) box(M[c], x0 + dx, 0.1 + 0.15, z + dz, 0.1, 0.24, 0.1);
    const neck = box(M[c], x0 + 0.5, 0.1 + 0.8, z, 0.12, 0.7, 0.14); transform(neck, { rotZ: -18, about: [x0 + 0.5, 0.1 + 0.5, z] });
    box(M[c], x0 + 0.66, 0.1 + 1.17, z, 0.22, 0.12, 0.14); box(M.ink, x0 + 0.72, 0.1 + 1.2, z + 0.075, 0.025, 0.025, 0.01);
    const tail = box(M[c], x0 - 0.62, 0.1 + 0.42, z, 0.55, 0.1, 0.12); transform(tail, { rotZ: 14, about: [x0 - 0.4, 0.1 + 0.45, z] });
    box(M.leaf2, x0 + 0.0, 0.1 + 0.57, z, 0.5, 0.03, 0.2);
    // eggs beside the entrance
    for (const [x, r] of [[1.45, 0.14], [1.7, 0.11], [-1.5, 0.13]]) cylinder(M.cream, ex + x, 0.1 + r * 1.2, B.zf + 0.28, r, r * 2.4, { seg: 8, res: 9, bevel: r * 0.7 });
    // a sign plate in the gravel (footprint stones)
    for (const [x, zz] of [[3.4, 0.14], [3.7, 0.3]]) box(M.sand, x, 0.12, B.zf + zz, 0.2, 0.04, 0.12);
    for (const [x, y] of [[3.0, 0.0]]) void x, void y;
  },
});
