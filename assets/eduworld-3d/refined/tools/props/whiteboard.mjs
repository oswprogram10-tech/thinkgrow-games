// Whiteboard (벽걸이 화이트보드): a white glossy face with faint marker ghosts and a drawn lesson (goals, a water-cycle
// diagram), a rounded aluminium frame with corner caps and screws, a marker tray with four markers and a magnetic eraser,
// round magnets holding a notice and a small schedule, a nameplate, wall stand-offs. Faces +z (tray side).
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../style.mjs';

const INK = { blue: '#5b86b5', red: '#cc6b66', green: '#6fa17a', black: '#555a60' };
const t = (x, y, s, text, c = INK.black, rot = 0, anchor = 'start') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${c}" text-anchor="${anchor}" transform="rotate(${rot} ${x} ${y})">${text}</text>`;
function face() {
  const ghosts = Array.from({ length: 8 }, (_, i) => `<path d="M${20 + ((i * 131) % 420)} ${30 + ((i * 71) % 230)} q 70 ${i % 2 ? 16 : -14} 130 ${(i % 3) * 5}" stroke="#a9b0b4" stroke-opacity="0.16" stroke-width="${16 + (i % 3) * 8}" fill="none" stroke-linecap="round"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f6f8f7"/></linearGradient></defs><rect width="512" height="300" fill="url(#g)"/>${ghosts}` +
    t(30, 52, 34, '이번 주 목표', INK.blue) + `<path d="M30 64 q 100 8 210 -2" stroke="${INK.blue}" stroke-width="3" fill="none"/>` +
    [['책 5쪽 읽기', INK.black], ['발표 준비하기', INK.red], ['교실 정리 정돈', INK.green]].map(([s, c], i) => `<circle cx="40" cy="${106 + i * 40}" r="6" fill="${c}"/>` + t(58, 114 + i * 40, 25, s, c)).join('') +
    `<g fill="none" stroke-width="4" stroke-linecap="round"><path d="M300 210 q 25 -30 50 0 t 50 0 t 50 0" stroke="${INK.blue}"/><circle cx="400" cy="78" r="20" stroke="${INK.red}"/><path d="M330 150 q 40 -26 80 -8 q 24 4 20 24 q -50 12 -100 -16z" stroke="${INK.black}" stroke-width="3"/>${[0, 1, 2].map((i) => `<path d="M${352 + i * 24} 176 l-6 18" stroke="${INK.blue}" stroke-width="3"/>`).join('')}<path d="M300 252 l24 -18 l-4 18z M470 120 l0 40" stroke="${INK.green}" stroke-width="3"/></g>` +
    t(400, 120, 18, '구름', INK.black, 0, 'middle') + t(440, 270, 20, '비', INK.blue, 0, 'middle') + t(300, 280, 20, '물의 순환', INK.green) + `</svg>`;
}

export default async function make({ w: W, d: D, h: H }) {
  const s1 = { res: 1, seg: 1 }, FR = 0, FACE = 1, STEEL = 2, PLATE = 3, MB = 4, MR = 5, MG = 6, MK = 7, CAP = 8, FELT = 9, PAPER = 10, MAG = 11, RUBBER = 12, NOTE = 13, NOTE2 = 14;
  const ft = 0.04, fb = 0.05, fs = 0.032, zb = -D / 2 + 0.04, zc = zb + ft / 2, zf = zb + ft, o = { uv: 0.3, res: 0.3, seg: 2 };
  roundedBox(FR, 0, H - fs / 2, zc, W, fs, ft, 0.013, o); roundedBox(FR, 0, fb / 2, zc, W, fb, ft, 0.013, o);
  for (const sx of [-1, 1]) roundedBox(FR, sx * (W / 2 - fs / 2), (H + fb - fs) / 2, zc, fs, H - fb - fs + 0.02, ft, 0.013, o);
  const fw = W - 2 * fs + 0.006, fh = H - fb - fs + 0.006, fy = (H + fb - fs) / 2, pz = zc - 0.002, pd = ft - 0.014;
  roundedBox(FR, 0, fy, zb + 0.003, fw, fh, 0.006, 0.002, o); // plain back
  roundedBox(15, 0, fy, pz, fw, fh, pd, 0.002, { res: 0.5, seg: 1 });
  const dz = pz + pd / 2 + 0.0008; decal(FACE, 0, fy, dz, fw - 0.004, fh - 0.004, '+z');
  // tray with markers
  const trayD = D / 2 - zf + 0.004, trayZ = zf - 0.004 + trayD / 2, trayW = W * 0.62, ty = 0.0305;
  roundedBox(FR, 0, 0.017, trayZ, trayW, 0.02, trayD, 0.007, o); roundedBox(FR, 0, 0.03, D / 2 - 0.006, trayW, 0.018, 0.012, 0.005, o);
  for (const sx of [-1, 1]) roundedBox(CAP, sx * (trayW / 2 + 0.0), 0.023, trayZ, 0.02, 0.034, trayD, 0.008, o);
  [[MB, 0], [MR, 1], [MG, 2], [MK, 3]].forEach(([m, i]) => {
    const x = -W * 0.2 + i * 0.075, z = trayZ + (i % 2 ? 0.012 : -0.008), a = i * 11 - 14;
    const b = cylinder(CAP, x, 0.04, z, 0.0095, 0.1, { axis: 'x', seg: 10, res: 1 }), cp = cylinder(m, x + 0.04, 0.04, z, 0.0105, 0.038, { axis: 'x', seg: 10, bevel: 0.003, res: 1 }), tip = cylinder(m, x - 0.052, 0.04, z, 0.0055, 0.012, { axis: 'x', seg: 8, res: 1 });
    for (const p of [b, cp, tip]) transform(p, { rotY: a, about: [x, 0.04, z] });
  });
  roundedBox(MK, W * 0.26, 0.048, trayZ, 0.12, 0.034, 0.045, 0.008, s1); roundedBox(FELT, W * 0.26, 0.026, trayZ, 0.115, 0.01, 0.042, 0.004, s1); // magnetic eraser
  // corner caps, screw heads, nameplate, magnets, notice
  for (const sx of [-1, 1]) for (const y of [fb / 2, H - fs / 2]) { roundedBox(CAP, sx * (W / 2 - 0.022), y, zf + 0.0005, 0.04, 0.04, 0.004, 0.012, s1); cylinder(STEEL, sx * (W / 2 - 0.022), y, zf + 0.004, 0.0045, 0.003, { axis: 'z', seg: 8, res: 1 }); }
  roundedBox(STEEL, -W * 0.38, H - fs / 2, zf + 0.001, 0.2, 0.022, 0.003, 0.001, s1); decal(PLATE, -W * 0.38, H - fs / 2, zf + 0.0035, 0.19, 0.0185, '+z');
  const nx = W * 0.3, ny = H * 0.62;
  { const n = roundedBox(NOTE, nx, ny, dz + 0.001, 0.14, 0.1, 0.0015, 0.0005, s1); transform(n, { rotZ: 4, about: [nx, ny, 0] }); const n2 = roundedBox(NOTE2, nx - 0.15, ny - 0.14, dz + 0.001, 0.08, 0.08, 0.0015, 0.0005, s1); transform(n2, { rotZ: -7, about: [nx - 0.15, ny - 0.14, 0] }); }
  for (const [x, y, m] of [[nx - 0.055, ny + 0.042], [nx + 0.055, ny + 0.038], [nx - 0.15, ny - 0.1]]) cylinder(MAG, x, y, dz + 0.0035, 0.013, 0.006, { axis: 'z', seg: 12, bevel: 0.002, res: 1 });
  for (const sx of [-1, 1]) for (const y of [0.16, H - 0.12]) roundedBox(RUBBER, sx * (W / 2 - 0.14), y, -D / 2 + 0.02, 0.06, 0.1, 0.04, 0.008, s1);
  roundedBox(FR, 0, H * 0.5, -D / 2 + 0.034, W - 0.3, 0.04, 0.012, 0.004, s1);
  return {
    bake: { strength: 0.3, far: 0.2 },
    materials: [{ name: 'Frame', texture: 0 }, { name: 'Face', texture: 1 }, { name: 'Steel', color: [0.74, 0.75, 0.77, 1] }, { name: 'Plate', texture: 2 }, { name: 'MarkerBlue', color: [0.36, 0.52, 0.72, 1] }, { name: 'MarkerRed', color: [0.82, 0.42, 0.4, 1] }, { name: 'MarkerGreen', color: [0.44, 0.63, 0.48, 1] },
      { name: 'MarkerBlack', color: [0.35, 0.36, 0.38, 1] }, { name: 'Cap', color: [0.93, 0.93, 0.9, 1] }, { name: 'Felt', color: [0.5, 0.46, 0.42, 1] }, { name: 'Paper', color: [0.97, 0.94, 0.84, 1] }, { name: 'Magnet', color: [0.9, 0.55, 0.52, 1] }, { name: 'Rubber', color: [0.34, 0.33, 0.32, 1] },
      { name: 'Note', color: [0.97, 0.9, 0.62, 1] }, { name: 'Note2', color: [0.78, 0.88, 0.96, 1] }, { name: 'Panel', color: [0.95, 0.96, 0.94, 1] }],
    textures: [await metalTexture(PALETTE.steel.map((v) => v * 1.0)), await drawing(face(), 512, 300), await labelTexture([{ text: '3학년 2반 화이트보드', size: 34 }], { width: 320, height: 60, border: '', paper: '#e6e6e0', out: [192, 36] })],
  };
}
