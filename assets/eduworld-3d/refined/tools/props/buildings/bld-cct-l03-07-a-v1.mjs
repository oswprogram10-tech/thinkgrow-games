import { museum } from './_museum.mjs';
import { box, cylinder, transform } from './_gH.mjs';
// 기상과학관: pale sky render, blue roof, weather vane and anemometer on the ridge, a Stevenson screen, rain gauge, big thermometer.
export default (row) => museum(row, {
  wall: [226, 233, 244], roof: [198, 216, 240], seed: 44, signBg: '#5f84a8', accent: 'sky', shutter: 'mint', title: '기상과학관', subtitle: '구름 · 바람 · 날씨',
  banners: [['#cfe2f3', `<circle cx="40" cy="70" r="22" fill="#f3d36a"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="38" y="30" width="4" height="10" fill="#f3d36a" transform="rotate(${a} 40 70)"/>`).join('')}<text x="40" y="150" font-family="WenQuanYi Zen Hei" font-size="16" fill="#46607a" text-anchor="middle">맑음</text>`],
            ['#d7d9ea', `<ellipse cx="38" cy="66" rx="26" ry="14" fill="#fff"/><ellipse cx="52" cy="58" rx="14" ry="12" fill="#fff"/>${[0, 1, 2].map((i) => `<rect x="${24 + i * 14}" y="92" width="4" height="18" rx="2" fill="#7fa3c9"/>`).join('')}<text x="40" y="150" font-family="WenQuanYi Zen Hei" font-size="16" fill="#46607a" text-anchor="middle">비</text>`]],
  poster: `<rect x="14" y="14" width="122" height="62" rx="4" fill="#cfe2f3"/><ellipse cx="60" cy="50" rx="30" ry="16" fill="#fff"/><circle cx="104" cy="32" r="14" fill="#f3d36a"/><text x="75" y="106" font-family="WenQuanYi Zen Hei" font-size="16" fill="#46607a" text-anchor="middle">오늘의 날씨 체험</text>`,
  extra(G, M, B, at, H, ex) {
    // weather vane + anemometer on the ridge (ridge y = H)
    cylinder(M.steel, 0, H - 0.02, 0, 0.02, 0.3, { seg: 6, res: 9 }); box(M.red, 0.0, H + 0.1, 0, 0.34, 0.06, 0.02); box(M.red, 0.19, H + 0.1, 0, 0.1, 0.12, 0.02); box(M.steel, 0, H + 0.04, 0, 0.3, 0.015, 0.015); box(M.steel, 0, H + 0.04, 0, 0.015, 0.015, 0.3);
    for (const [x, z] of [[0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]]) cylinder(M.white, x, H + 0.04, z, 0.035, 0.05, { seg: 6, res: 9 });
    // Stevenson screen on legs, rain gauge
    const x0 = -3.35, z = B.zf + 0.2;
    for (const [dx, dz] of [[-0.22, -0.12], [0.22, -0.12], [-0.22, 0.12], [0.22, 0.12]]) box(M.steel, x0 + dx, 0.1 + 0.28, z + dz, 0.04, 0.56, 0.04);
    box(M.white, x0, 0.1 + 0.72, z, 0.56, 0.32, 0.34); box(M.trim, x0, 0.1 + 0.9, z, 0.62, 0.05, 0.4);
    for (let k = 0; k < 4; k++) box(M.steel, x0, 0.1 + 0.6 + k * 0.07, z + 0.176, 0.5, 0.02, 0.01);
    cylinder(M.steel, x0 + 0.75, 0.1 + 0.22, z, 0.07, 0.44, { seg: 8, res: 9 }); cylinder(M.sky, x0 + 0.75, 0.1 + 0.46, z, 0.09, 0.05, { seg: 8, res: 9 });
    // big thermometer on the wall
    box(M.white, -3.65, 1.6, B.zf + 0.02, 0.16, 1.5, 0.04); box(M.red, -3.65, 1.4, B.zf + 0.045, 0.06, 1.05, 0.01); cylinder(M.red, -3.65, 0.8, B.zf + 0.05, 0.09, 0.03, { axis: 'z', seg: 8, res: 9 });
    for (let k = 0; k < 6; k++) box(M.dark, -3.52, 1.0 + k * 0.2, B.zf + 0.045, 0.06, 0.012, 0.01);
    // solar panel on the front slope's lower side? a satellite dish by the back wall
    cylinder(M.white, B.xr - 0.6, 2.4, B.zb + 0.25, 0.3, 0.06, { axis: 'z', seg: 10, res: 9, bevel: 0.02 }); box(M.steel, B.xr - 0.6, 2.2, B.zb + 0.1, 0.04, 0.4, 0.04);
  },
});
