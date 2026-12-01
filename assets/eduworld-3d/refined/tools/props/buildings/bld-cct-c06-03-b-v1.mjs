import { shopB } from './_mineB.mjs';
import { PALETTE as P } from '../../style.mjs';
import { col } from './_mine.mjs';
const leg = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.3}" ry="${r}" fill="#d98c4a"/><ellipse cx="${x - 3}" cy="${y - 3}" rx="${r}" ry="${r * 0.6}" fill="#f0b46a" opacity=".8"/>`;
const L = `<rect x="8" y="84" width="112" height="8" fill="#c9a97a"/>` + [26, 60, 94].map((x) => leg(x, 70, 14)).join('') + `<text x="64" y="40" font-family="WenQuanYi Zen Hei" font-size="20" fill="#c0615b" text-anchor="middle">바삭 후라이드</text>`;
const R = `<rect x="14" y="40" width="46" height="56" rx="4" fill="#f4e6c8" stroke="#c0615b" stroke-width="3"/><text x="37" y="64" font-family="WenQuanYi Zen Hei" font-size="16" fill="#c0615b" text-anchor="middle">치킨</text><text x="37" y="84" font-family="WenQuanYi Zen Hei" font-size="12" fill="#6a5b4b" text-anchor="middle">18,000원</text>` + leg(88, 62, 11) + leg(88, 86, 11) + `<text x="88" y="38" font-family="WenQuanYi Zen Hei" font-size="14" fill="#c0615b" text-anchor="middle">양념반</text>`;
export default (row) => shopB(row, {
  name: '치킨', sub: '후라이드 · 양념 · 생맥주 · 배달', seed: 96, wall: [248, 232, 204], roof: [176, 158, 150], door: [240, 190, 150], signBg: [224, 130, 90], canopy: [214, 118, 92], trim: P.ivory, stall: P.butter, shutter: P.butter, curtain: P.peach,
  icon: '<ellipse cx="34" cy="38" rx="26" ry="22" fill="#fff3d6"/><rect x="28" y="52" width="10" height="36" fill="#fff3d6"/><circle cx="26" cy="92" r="7" fill="#fff3d6"/><circle cx="40" cy="92" r="7" fill="#fff3d6"/>', plate: '6-3', board: ['오늘의 치킨', '2마리 세트'], hours: '15:00~02:00', note: '배달 환영', goodsL: L, goodsR: R, posterText: '생맥주',
  extra: (c) => {
    const { box, cylinder, M } = c, z = c.zf + 0.42, x0 = c.ex - 1.7, red = col(c, 'lantern', [222, 108, 100]), glow = col(c, 'scooter', [236, 186, 120]), dk = M.dark;
    // delivery scooter parked along the front, left
    for (const sx of [-1, 1]) { cylinder(dk, x0 + sx * 0.5, 0.2, z, 0.2, 0.08, { axis: 'z', seg: 10, res: 5 }); cylinder(M.metal, x0 + sx * 0.5, 0.2, z, 0.07, 0.09, { axis: 'z', seg: 8, res: 5 }); }
    box(glow, x0 + 0.05, 0.38, z, 0.7, 0.14, 0.2); box(glow, x0 - 0.42, 0.55, z, 0.16, 0.5, 0.2); box(dk, x0 + 0.12, 0.54, z, 0.5, 0.08, 0.22); box(M.metal, x0 - 0.45, 0.88, z, 0.04, 0.04, 0.34);
    box(red, x0 + 0.48, 0.75, z, 0.44, 0.4, 0.36); box(M.trim, x0 + 0.48, 0.97, z, 0.46, 0.04, 0.38);
    // red lanterns hung under the canopy beside the door
    for (const x of [c.ex - 0.85, c.ex + 0.95, c.ex + 2.0]) { box(M.metal, x, 2.5, c.zf + 0.4, 0.015, 0.2, 0.015); cylinder(red, x, 2.28, c.zf + 0.4, 0.12, 0.2, { seg: 8, res: 5 }); box(M.lamp, x, 2.4, c.zf + 0.4, 0.1, 0.02, 0.1); box(M.lamp, x, 2.16, c.zf + 0.4, 0.1, 0.02, 0.1); }
    // beer-keg and stool outside on the right
    cylinder(M.metal, c.ex + 1.65, 0.3, c.zf + 0.4, 0.17, 0.5, { seg: 10, res: 5 }); cylinder(red, c.ex + 1.65, 0.3, c.zf + 0.4, 0.175, 0.1, { seg: 10, res: 5 });
    box(M.wood, c.ex + 2.1, 0.3, c.zf + 0.4, 0.34, 0.04, 0.34); for (const s of [-1, 1]) for (const t of [-1, 1]) box(M.dark, c.ex + 2.1 + s * 0.13, 0.14, c.zf + 0.4 + t * 0.13, 0.03, 0.28, 0.03);
  } });
