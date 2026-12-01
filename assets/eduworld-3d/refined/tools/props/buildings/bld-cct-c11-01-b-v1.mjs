import { shopB } from './_mineB.mjs';
import { PALETTE as P } from '../../style.mjs';
import { col } from './_mine.mjs';
const bk = (x, w, h, c) => `<rect x="${x}" y="${100 - h}" width="${w}" height="${h}" fill="${c}" stroke="#fff8" stroke-width="1.5"/><rect x="${x + 2}" y="${100 - h + 6}" width="${w - 4}" height="3" fill="#fff9"/>`;
const rowB = (y, cs) => { let x = 8, s = ''; cs.forEach((c, i) => { const w = 10 + (i * 5) % 9, h = 20 + (i * 7) % 14; s += bk(x, w, h, c).replace(/y="(\d+)"/g, (m, v) => `y="${+v - (100 - y)}"`); x += w + 2; }); return s; };
const cols = ['#e8a0a0', '#9ec3d4', '#f0dc9a', '#b6d3a4', '#c9b6e0', '#f2b4c4', '#a9cbd6', '#e6c49a'];
const L = rowB(100, cols) + `<rect x="6" y="62" width="116" height="4" fill="#d9b98a"/>` + rowB(58, cols.slice().reverse());
const R = rowB(100, cols.slice(3).concat(cols.slice(0, 3))) + `<rect x="6" y="62" width="116" height="4" fill="#d9b98a"/><rect x="20" y="18" width="88" height="30" fill="#fffaf0" stroke="#d9a090" stroke-width="3"/><text x="64" y="40" font-family="WenQuanYi Zen Hei" font-size="18" fill="#7a6552" text-anchor="middle">신간 도착</text>`;
export default (row) => shopB(row, {
  name: '서점', sub: '도서 · 문구 · 중고서적', seed: 98, wall: [242, 234, 218], roof: [160, 168, 184], door: [150, 190, 206], signBg: [88, 128, 150], canopy: [120, 150, 178], trim: P.ivory, stall: P.sky, shutter: P.sky, curtain: P.sky,
  icon: '<path d="M4 20 Q28 8 52 20 V84 Q28 72 4 84Z" fill="#fffaf0"/><path d="M28 14 V78" stroke="#88a0b0" stroke-width="3"/>', plate: '11-1', board: ['이달의 책', '신간 입고'], hours: '10:00~21:00', note: '일요일 휴무', goodsL: L, goodsR: R, posterText: '베스트셀러',
  extra: (c) => {
    const { box, cylinder, M } = c, z = c.zf + 0.4, spine = ['#e8a0a0', '#9ec3d4', '#f0dc9a', '#b6d3a4', '#c9b6e0', '#f2b4c4'].map((h, i) => col(c, 'book' + i, [[232, 160, 160], [158, 195, 212], [240, 220, 154], [182, 211, 164], [201, 182, 224], [242, 180, 196]][i]));
    // rolling outdoor book cart with tilted trays and wheels, left
    const x0 = c.ex - 1.7; box(M.wood, x0, 0.5, z, 0.9, 0.04, 0.4); box(M.wood, x0, 0.9, z - 0.05, 0.9, 0.04, 0.3); for (const s of [-1, 1]) box(M.wood, x0 + s * 0.44, 0.6, z, 0.04, 1.0, 0.4);
    box(M.wood, x0, 1.12, z - 0.17, 0.9, 0.4, 0.03); for (const s of [-1, 1]) cylinder(M.dark, x0 + s * 0.4, 0.07, z + 0.12, 0.07, 0.04, { axis: 'z', seg: 8, res: 5 });
    for (let i = 0; i < 9; i++) { box(spine[i % 6], x0 - 0.36 + i * 0.09, 0.62, z, 0.07, 0.2 + (i % 3) * 0.02, 0.22); box(spine[(i + 2) % 6], x0 - 0.36 + i * 0.09, 1.03, z - 0.05, 0.07, 0.2, 0.18); }
    // bench with a stack of books on the right, reading lamp post
    const x1 = c.ex + 1.85; box(M.wood, x1, 0.42, z, 0.9, 0.05, 0.32); for (const s of [-1, 1]) box(M.dark, x1 + s * 0.38, 0.2, z, 0.05, 0.4, 0.28); for (let i = 0; i < 3; i++) box(spine[i + 2], x1 - 0.2, 0.47 + i * 0.05, z, 0.28 - i * 0.03, 0.05, 0.2);
    // hanging blade sign shaped like an open book, left of the sign
    box(M.metal, c.xl + 0.32, 3.6, c.zf + 0.15, 0.03, 0.03, 0.3); box(col(c, 'bookB', [88, 128, 150]), c.xl + 0.32, 3.38, c.zf + 0.3, 0.04, 0.34, 0.34); box(M.trim, c.xl + 0.32, 3.38, c.zf + 0.3, 0.05, 0.06, 0.26);
    // little potted trees by the door
    for (const s of [-1, 1]) { cylinder(M.pot, c.ex + s * 0.75, 0.15, c.zf + 0.2, 0.13, 0.3, { seg: 8, res: 5 }); box(M.leaf, c.ex + s * 0.75, 0.55, c.zf + 0.2, 0.26, 0.4, 0.26); box(M.leaf2, c.ex + s * 0.75, 0.62, c.zf + 0.2, 0.2, 0.3, 0.2); }
  } });
