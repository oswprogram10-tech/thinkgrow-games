// Chalkboard (벽걸이 칠판): a wooden-framed slate-green board with chalk writing drawn on it, soft eraser ghosts, a chalk tray
// with chalk sticks (white, pink, yellow, blue) and a felt eraser, screw heads and steel corner brackets, a nameplate on the
// top bar, magnets holding a notice, wall stand-offs behind. Faces +z (the tray side); the wall is at -z.
// Variants: 0 oak frame, lesson of the day; 1 walnut frame, class timetable; 2 birch frame, maths problems.
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE, woodTexture, labelTexture, drawing } from '../style.mjs';

const LOOKS = [{ wood: 'oak', plate: ['3학년 2반', '칠판'] }, { wood: 'walnut', plate: ['5학년 1반', '시간표'] }, { wood: 'birch', plate: ['4학년 3반', '수학'] }];
const CH = '#f2f0e6', PK = '#f2b6bf', YL = '#f3df9c', BL = '#b6d6ea';
const BOARD = PALETTE.teal.map((v) => Math.round(v * 0.74));
const smudge = (n) => Array.from({ length: n }, (_, i) => `<path d="M${30 + ((i * 97) % 400)} ${40 + ((i * 53) % 220)} q 60 ${i % 2 ? 14 : -12} 120 ${i % 3 * 6}" stroke="#fff" stroke-opacity="0.07" stroke-width="${22 + (i % 3) * 8}" fill="none" stroke-linecap="round"/>`).join('');
const t = (x, y, s, text, c = CH, rot = 0, anchor = 'start') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${c}" text-anchor="${anchor}" transform="rotate(${rot} ${x} ${y})">${text}</text>`;
function lesson(v) {
  const bg = `<rect width="512" height="300" fill="rgb(${BOARD})"/>${smudge(9)}`;
  if (v === 0) return bg + t(26, 52, 34, '5월 14일 수요일', YL) + `<path d="M26 64 q 90 8 200 -2" stroke="${YL}" stroke-width="3" fill="none"/>` + t(26, 112, 28, '오늘의 공부') +
    [['1교시', '국어', CH], ['2교시', '수학', PK], ['3교시', '과학', CH], ['4교시', '음악', BL]].map(([a, b, c], i) => t(40, 160 + i * 40, 25, a + '  ' + b, c)).join('') +
    `<circle cx="420" cy="80" r="22" fill="none" stroke="${YL}" stroke-width="4"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<line x1="${420 + Math.cos(i * 0.785) * 30}" y1="${80 + Math.sin(i * 0.785) * 30}" x2="${420 + Math.cos(i * 0.785) * 42}" y2="${80 + Math.sin(i * 0.785) * 42}" stroke="${YL}" stroke-width="4"/>`).join('')}` +
    `<g stroke="${PK}" stroke-width="4" fill="none"><circle cx="400" cy="240" r="9"/>${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${400 + Math.cos(i * 1.256) * 17}" cy="${240 + Math.sin(i * 1.256) * 17}" rx="8" ry="8"/>`).join('')}<path d="M400 258 v32" stroke="${CH}"/></g>` + t(300, 180, 22, '숙제: 책 읽기', BL, -3);
  if (v === 1) {
    const days = ['월', '화', '수', '목', '금'], rows = [['국', '수', '국', '과', '수'], ['수', '영', '음', '수', '국'], ['사', '체', '미', '국', '체'], ['과', '체', '미', '도', '창']];
    return bg + t(256, 44, 32, '우리 반 시간표', YL, 0, 'middle') + `<g stroke="${CH}" stroke-width="2.5" fill="none"><rect x="40" y="62" width="432" height="218" rx="6"/>${[1, 2, 3, 4].map((i) => `<line x1="${40 + i * 72}" y1="62" x2="${40 + i * 72}" y2="280"/>`).join('')}${[0, 1, 2, 3].map((i) => `<line x1="40" y1="${106 + i * 43}" x2="472" y2="${106 + i * 43}"/>`).join('')}<line x1="112" y1="62" x2="112" y2="280"/></g>` +
      days.map((d, i) => t(148 + i * 72, 94, 24, d, i === 2 ? PK : BL, 0, 'middle')).join('') + rows.map((r, j) => t(76, 138 + j * 43, 22, j + 1 + '', YL, 0, 'middle') + r.map((c, i) => t(148 + i * 72, 138 + j * 43, 24, c, CH, (i + j) % 3 - 1, 'middle')).join('')).join('');
  }
  return bg + t(256, 48, 32, '오늘의 문제', YL, 0, 'middle') + t(40, 110, 36, '12 + 8 = 20', CH, -2) + t(40, 166, 36, '3 × 4 = ?', PK, 1) + t(40, 222, 36, '15 − 6 = 9', CH, -1) + `<path d="M300 100 l10 14 l22 -30" stroke="${BL}" stroke-width="6" fill="none"/>` +
    `<g stroke="${CH}" stroke-width="3" fill="none"><rect x="350" y="140" width="110" height="90"/><line x1="405" y1="140" x2="405" y2="230"/></g>` + t(377, 195, 28, '1', BL, 0, 'middle') + t(433, 195, 28, '2', BL, 0, 'middle') + t(256, 270, 22, '정답은 손을 들고 말해요', YL, 0, 'middle');
}

export default async function make({ w: W, d: D, h: H, variant }) {
  const look = LOOKS[variant % LOOKS.length], s1 = { res: 1, seg: 1 };
  const WOOD = 0, FACE = 1, WRITING = 2, STEEL = 3, WHITE = 4, PINK = 5, YELLOW = 6, BLUE = 7, FELT = 8, PLATE = 9, RUBBER = 10, PAPER = 11, MAG = 12;
  const ft = 0.045, fb = 0.06, fs = 0.04, zb = -D / 2 + 0.04, zc = zb + ft / 2, zf = zb + ft; // frame back, centre, front
  const o = { uv: 0.5, res: 0.3, seg: 2 };
  roundedBox(WOOD, 0, H - fs / 2, zc, W, fs, ft, 0.012, o); roundedBox(WOOD, 0, fb / 2, zc, W, fb, ft, 0.012, o);
  for (const sx of [-1, 1]) roundedBox(WOOD, sx * (W / 2 - fs / 2), (H + fb - fs) / 2, zc, fs, H - fb - fs + 0.02, ft, 0.012, o);
  const fw = W - 2 * fs + 0.006, fh = H - fb - fs + 0.006, fy = (H + fb - fs) / 2;
  roundedBox(WOOD, 0, fy, zb + 0.003, fw, fh, 0.006, 0.002, o); // plain back
  roundedBox(FACE, 0, fy, zc - 0.002, fw, fh, ft - 0.016, 0.002, { res: 0.5, seg: 1 });
  const dz = zc - 0.002 + (ft - 0.016) / 2 + 0.0008;
  decal(WRITING, 0, fy, dz, fw - 0.006, fh - 0.006, '+z');
  // tray: a long ledge on the front of the bottom bar with a raised front lip, end caps, chalk and an eraser
  const trayD = D / 2 - zf + 0.006, trayZ = zf - 0.006 + trayD / 2, trayW = W - 0.16;
  roundedBox(WOOD, 0, 0.018, trayZ, trayW, 0.022, trayD, 0.006, o); roundedBox(WOOD, 0, 0.034, D / 2 - 0.007, trayW, 0.022, 0.014, 0.005, o);
  for (const sx of [-1, 1]) roundedBox(WOOD, sx * (trayW / 2 - 0.006), 0.032, trayZ, 0.014, 0.024, trayD, 0.005, o);
  const ty = 0.03 + 0.0055, chalk = (m, x, z, len, rot) => { const c = cylinder(m, x, ty, z, 0.0055, len, { axis: 'x', seg: 8, res: 1 }); transform(c, { rotY: rot, about: [x, ty, z] }); };
  const cx0 = -W * 0.18; chalk(WHITE, cx0, trayZ - 0.006, 0.075, 8); chalk(PINK, cx0 + 0.02, trayZ + 0.01, 0.06, -15); chalk(YELLOW, cx0 + 0.07, trayZ - 0.01, 0.07, 3); chalk(WHITE, cx0 + 0.09, trayZ + 0.01, 0.045, -30); chalk(BLUE, cx0 + 0.14, trayZ, 0.07, 20);
  roundedBox(WOOD, W * 0.2, 0.03 + 0.021, trayZ, 0.13, 0.034, 0.05, 0.006, s1); roundedBox(FELT, W * 0.2, 0.03 + 0.0045, trayZ, 0.124, 0.009, 0.046, 0.003, s1); // eraser: wooden back on a felt pad
  roundedBox(WOOD, W * 0.2, 0.03 + 0.04, trayZ, 0.03, 0.01, 0.03, 0.004, s1);
  // corner brackets, screw heads, nameplate, magnets, notice, wall stand-offs
  for (const sx of [-1, 1]) for (const [y, sy] of [[fb / 2, 1], [H - fs / 2, -1]]) {
    roundedBox(STEEL, sx * (W / 2 - 0.03), y + sy * 0.0, zf + 0.001, 0.05, 0.032, 0.004, 0.0015, s1);
    for (const k of [-1, 1]) cylinder(STEEL, sx * (W / 2 - 0.03) + k * 0.016, y, zf + 0.004, 0.0045, 0.003, { axis: 'z', seg: 8, res: 1 });
  }
  roundedBox(STEEL, 0, H - fs / 2, zf + 0.001, 0.2, 0.026, 0.003, 0.0012, s1); decal(PLATE, 0, H - fs / 2, zf + 0.0035, 0.19, 0.0215, '+z');
  for (const [x, y] of [[0.78 * W / 2, 0.76 * H], [0.78 * W / 2 + 0.05, 0.76 * H - 0.12]]) cylinder(MAG, x, y, dz + 0.004, 0.014, 0.006, { axis: 'z', seg: 12, bevel: 0.002, res: 1 });
  { const n = roundedBox(PAPER, 0.78 * W / 2 + 0.025, 0.76 * H - 0.06, dz + 0.0012, 0.09, 0.11, 0.0015, 0.0005, s1); transform(n, { rotZ: -5, about: [0.78 * W / 2 + 0.025, 0.76 * H - 0.06, 0] }); }
  for (const sx of [-1, 1]) for (const y of [0.18, H - 0.14]) roundedBox(RUBBER, sx * (W / 2 - 0.14), y, -D / 2 + 0.02, 0.06, 0.1, 0.04, 0.008, s1);
  roundedBox(WOOD, 0, H * 0.5, -D / 2 + 0.034, W - 0.3, 0.05, 0.012, 0.004, s1).box; // hanging rail behind
  return {
    materials: [{ name: 'Frame', texture: 0 }, { name: 'Face', color: BOARD.map((v) => v / 255 * 0.98).concat(1) }, { name: 'Writing', texture: 1 }, { name: 'Steel', color: [0.74, 0.75, 0.77, 1] }, { name: 'Chalk', color: [0.95, 0.94, 0.9, 1] },
      { name: 'ChalkPink', color: [0.95, 0.72, 0.76, 1] }, { name: 'ChalkYellow', color: [0.95, 0.88, 0.62, 1] }, { name: 'ChalkBlue', color: [0.72, 0.84, 0.92, 1] }, { name: 'Felt', color: [0.45, 0.42, 0.4, 1] }, { name: 'Plate', texture: 2 },
      { name: 'Rubber', color: [0.34, 0.33, 0.32, 1] }, { name: 'Notice', color: [0.97, 0.94, 0.84, 1] }, { name: 'Magnet', color: [0.9, 0.55, 0.52, 1] }],
    textures: [await woodTexture(look.wood, { size: 256 }), await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="300">${lesson(variant % 3).replace(/^<rect[^>]*>/, (m) => m)}</svg>`, 512, 300), await labelTexture([{ text: look.plate[0] + ' ' + look.plate[1], size: 40 }], { width: 320, height: 60, border: '', paper: '#d9c892', out: [192, 36] })],
  };
}
