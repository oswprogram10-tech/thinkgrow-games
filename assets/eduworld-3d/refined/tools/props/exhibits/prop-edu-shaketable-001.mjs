// Earthquake shake table (내진 구조 흔들림 시험대): a sky-blue table, a platform that slides along x on two linear
// rails and is pushed by a crank motor (back) against two pairs of springs, and TWIN three-storey models on it: the
// left one has no braces (가새 없음), the right one is identical but with X braces (가새 있음) on every face of every
// storey. Control box with a 진도 dial, a knob and a start button; a cm ruler beside each platform end; a sensor.
// Front +z. Strings/rods/springs are left out of the shade occluders.
import { roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../../style.mjs';
import { sphere, tube, flat, spring, atlas } from './_sci.mjs';

export default async function make({ w: W, d: D, h: H }) {
  const WOOD = 0, FRAME = 1, MINT = 2, ROOF = 3, STEEL = 4, TITLE = 5, PANEL = 6, PRINTS = 7, RUBBER = 8, BRACE = 9, WEIGHT = 10, LED = 11, CABLE = 12, BRASS = 13;
  const yt = 0.44, yp = 0.525; // table top, platform top
  const lx = W / 2 - 0.065, lz = D / 2 - 0.065;
  // table: rubber feet, sky legs, apron, low stretchers, birch top, brass screws
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(RUBBER, sx * lx, 0.011, sz * lz, 0.03, 0.022, { seg: 10, bevel: 0.004, res: 1 });
    roundedBox(FRAME, sx * lx, (0.022 + yt - 0.04) / 2, sz * lz, 0.05, yt - 0.04 - 0.022, 0.05, 0.01, { seg: 1, res: 0.4, uv: 0.3 });
  }
  const ay = yt - 0.04 - 0.06;
  roundedBox(FRAME, 0, ay, D / 2 - 0.06, 2 * lx, 0.12, 0.03, 0.008, { seg: 1, res: 0.5, uv: 0.3 });
  roundedBox(FRAME, 0, ay, -D / 2 + 0.06, 2 * lx, 0.12, 0.03, 0.008, { seg: 1, res: 0.5, uv: 0.3 });
  for (const sx of [-1, 1]) {
    roundedBox(FRAME, sx * lx, ay, 0, 0.03, 0.12, 2 * lz, 0.008, { seg: 1, res: 0.5, uv: 0.3 });
    roundedBox(FRAME, sx * lx, 0.15, 0, 0.026, 0.03, 2 * lz, 0.007, { seg: 1, res: 0.5, uv: 0.3 });
  }
  roundedBox(FRAME, 0, 0.15, 0, 2 * lx, 0.03, 0.026, 0.007, { seg: 1, res: 0.5, uv: 0.3 });
  roundedBox(WOOD, 0, yt - 0.02, 0, W, 0.04, D, 0.012, { seg: 3, res: 0.3, uv: 1.2 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(BRASS, sx * (W / 2 - 0.04), yt + 0.0015, sz * (D / 2 - 0.04), 0.007, 0.003, { seg: 8, res: 1 });
  decal(TITLE, 0, ay, D / 2 - 0.06 + 0.0155, 0.56, 0.095, '+z');
  // rails, bearing blocks, the sliding platform
  for (const sz of [-1, 1]) {
    cylinder(STEEL, 0, 0.455, sz * 0.2, 0.01, 1.0, { axis: 'x', seg: 10, res: 1 });
    for (const sx of [-1, 1]) {
      roundedBox(STEEL, sx * 0.5, 0.455, sz * 0.2, 0.03, 0.03, 0.04, 0.008, { seg: 1, res: 1 });
      roundedBox(STEEL, sx * 0.19, 0.4785, sz * 0.2, 0.075, 0.03, 0.04, 0.008, { seg: 1, res: 0.5 });
    }
  }
  roundedBox(MINT, 0, yp - 0.015, 0, 0.78, 0.03, 0.56, 0.01, { seg: 2, res: 0.2, uv: 0.5 });
  // end posts and springs (two per end), spring brackets on the platform
  for (const sx of [-1, 1]) {
    roundedBox(STEEL, sx * 0.545, yt + 0.06, 0, 0.03, 0.12, 0.44, 0.008, { seg: 1, res: 0.3 });
    for (const sz of [-1, 1]) {
      roundedBox(STEEL, sx * 0.4, yp - 0.014, sz * 0.12, 0.024, 0.02, 0.03, 0.006, { seg: 1, res: 1 });
      spring(STEEL, [sx * 0.53, yp - 0.014, sz * 0.12], [sx * 0.39, yp - 0.014, sz * 0.12], 0.02, 0.0034, 7);
      cylinder(BRASS, sx * (0.545 - 0.0165), yp - 0.014, sz * 0.12, 0.0075, 0.003, { axis: 'x', seg: 8, res: 1 });
    }
  }
  // crank motor at the back: motor box, a flywheel with a pin, a rod to a bracket on the platform
  const mz = -D / 2 + 0.05;
  roundedBox(FRAME, 0.15, yt + 0.06, mz - 0.02, 0.16, 0.12, 0.05, 0.012, { seg: 2, res: 0.3, uv: 0.3 });
  cylinder(STEEL, 0.15, yt + 0.06, mz + 0.012, 0.05, 0.012, { axis: 'z', seg: 18, bevel: 0.003, res: 1 });
  cylinder(BRASS, 0.15, yt + 0.06, mz + 0.019, 0.012, 0.006, { axis: 'z', seg: 10, res: 1 });
  cylinder(BRASS, 0.105, yt + 0.06, mz + 0.022, 0.007, 0.016, { axis: 'z', seg: 8, res: 1 });
  roundedBox(STEEL, -0.15, yt + 0.06, -0.32, 0.04, 0.026, 0.09, 0.006, { seg: 1, res: 1 });
  flat(tube(STEEL, [[0.105, yt + 0.06, mz + 0.025], [-0.15, yt + 0.06, mz + 0.025]], 0.0065, { seg: 6 }));
  // control box (front right): dial, knob, start button; a cable to the sensor on the platform
  const cx = 0.4, cz = D / 2 - 0.085;
  roundedBox(FRAME, cx, yt + 0.05, cz, 0.3, 0.1, 0.09, 0.012, { seg: 2, res: 0.3, uv: 0.3 });
  decal(PANEL, cx, yt + 0.05, cz + 0.0455, 0.28, 0.085, '+z');
  cylinder(MINT, cx + 0.05, yt + 0.058, cz + 0.045 + 0.01, 0.017, 0.02, { axis: 'z', seg: 14, bevel: 0.004, res: 1 });
  cylinder(BRACE, cx + 0.105, yt + 0.058, cz + 0.045 + 0.007, 0.016, 0.014, { axis: 'z', seg: 14, bevel: 0.004, res: 1 });
  roundedBox(STEEL, 0.34, yp + 0.0125, 0.235, 0.05, 0.025, 0.04, 0.006, { seg: 1, res: 1 });
  sphere(LED, 0.355, yp + 0.0275, 0.235, 0.005, 0.005, 0.005, { seg: 6, rings: 4 });
  flat(tube(CABLE, [[0.34, yt + 0.1, cz - 0.03], [0.34, yp + 0.05, 0.285], [0.34, yp + 0.045, 0.255], [0.34, yp + 0.026, 0.236]], 0.0035, { seg: 5 }));
  // prints on the deck: a shaking-direction arrow and a cm ruler by each platform end
  decal(PRINTS, -0.12, yt + 0.0012, D / 2 - 0.045, 0.5, 0.0625, 'up'); atlas(parts(), 0, 110 / 256, 400 / 512, 160 / 256);
  for (const sx of [-1, 1]) { decal(PRINTS, sx * 0.39, yt + 0.0012, 0.305, 0.2, 0.025, 'up'); atlas(parts(), 0, 170 / 256, 200 / 512, 195 / 256); }
  // the twin towers: three storeys, mint columns, birch floors, a peach roof; the right one braced
  const tw = 0.3, col = 0.016, off = tw / 2 - col / 2 - 0.004, s = (H - yp - 0.012) / 3, th = 0.014;
  for (const [tx, braced] of [[-0.2, false], [0.2, true]]) {
    roundedBox(WOOD, tx, yp + 0.006, 0, tw, 0.012, tw, 0.004, { seg: 1, res: 0.3, uv: 0.5 });
    for (let k = 1; k <= 3; k++) {
      const yk = yp + 0.012 + k * s - th / 2;
      roundedBox(k === 3 ? ROOF : WOOD, tx, yk, 0, tw + (k === 3 ? 0.012 : 0), th, tw + (k === 3 ? 0.012 : 0), 0.004, { seg: 1, res: 0.3, uv: 0.5 });
      if (k < 3) roundedBox(WEIGHT, tx, yk + th / 2 + 0.016, 0, 0.07, 0.032, 0.07, 0.006, { seg: 1, res: 1 });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) roundedBox(MINT, tx + sx * off, yp + 0.012 + (3 * s - th) / 2, sz * off, col, 3 * s - th, col, 0.004, { seg: 1, res: 0.6, uv: 0.3 });
    if (braced) for (let k = 0; k < 3; k++) {
      const y0 = yp + 0.012 + k * s + (k ? th / 2 : 0), y1 = yp + 0.012 + (k + 1) * s - th - 0.002;
      for (const sz of [-1, 1]) for (const dir of [-1, 1]) flat(tube(BRACE, [[tx - off, dir > 0 ? y0 + 0.004 : y1, sz * (off + col / 2 + 0.002)], [tx + off, dir > 0 ? y1 : y0 + 0.004, sz * (off + col / 2 + 0.002)]], 0.0042, { seg: 5, caps: false }));
      for (const sx of [-1, 1]) for (const dir of [-1, 1]) flat(tube(BRACE, [[sx * (off + col / 2 + 0.002) + tx, dir > 0 ? y0 + 0.004 : y1, -off], [sx * (off + col / 2 + 0.002) + tx, dir > 0 ? y1 : y0 + 0.004, off]], 0.0042, { seg: 5, caps: false }));
    }
    const card = roundedBox(WOOD, tx, yp + 0.043, 0.215, 0.2, 0.08, 0.012, 0.005, { seg: 1, res: 1, uv: 0.4 });
    decal(PRINTS, tx, yp + 0.043, 0.215 + 0.0066, 0.19, 0.07, '+z'); atlas(parts(), braced ? 0.5 : 0, 0, braced ? 1 : 0.5, 100 / 256);
    void card;
  }
  const dial = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="110"><rect width="360" height="110" rx="12" fill="#fff6e4"/>
    <path d="M30 88 A64 64 0 0 1 158 88" stroke="#cfd6cf" stroke-width="16" fill="none"/>
    <path d="M30 88 A64 64 0 0 1 62 33" stroke="#8fc9a6" stroke-width="16" fill="none"/><path d="M62 33 A64 64 0 0 1 126 33" stroke="#f0d36a" stroke-width="16" fill="none"/><path d="M126 33 A64 64 0 0 1 158 88" stroke="#e58a7c" stroke-width="16" fill="none"/>
    <g font-family="WenQuanYi Zen Hei" font-size="15" fill="#5d5144" text-anchor="middle"><text x="30" y="106">1</text><text x="62" y="26">2</text><text x="94" y="14">3</text><text x="126" y="26">4</text><text x="158" y="106">5</text><text x="94" y="106" font-size="19">진도</text></g>
    <line x1="94" y1="88" x2="118" y2="44" stroke="#4a4036" stroke-width="4" stroke-linecap="round"/><circle cx="94" cy="88" r="6" fill="#4a4036"/>
    <g font-family="WenQuanYi Zen Hei" font-size="20" fill="#5d5144" text-anchor="middle"><text x="248" y="96">세기</text><text x="322" y="96">시작</text></g></svg>`;
  const prints = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect x="0" y="0" width="256" height="100" rx="10" fill="#fff4f0"/><rect x="4" y="4" width="248" height="92" rx="8" fill="none" stroke="#e58a7c" stroke-width="5"/>
    <text x="128" y="52" font-family="WenQuanYi Zen Hei" font-size="38" text-anchor="middle" fill="#b8574a">가새 없음</text><text x="128" y="84" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="#b8574a">✕ 많이 흔들려요</text>
    <rect x="256" y="0" width="256" height="100" rx="10" fill="#f0faf3"/><rect x="260" y="4" width="248" height="92" rx="8" fill="none" stroke="#6fb88a" stroke-width="5"/>
    <text x="384" y="52" font-family="WenQuanYi Zen Hei" font-size="38" text-anchor="middle" fill="#3f8a5f">가새 있음</text><text x="384" y="84" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="#3f8a5f">○ 덜 흔들려요</text>
    <rect x="0" y="110" width="400" height="50" rx="10" fill="#fff6e4"/><path d="M20 135 H76 M20 135 l14 -12 M20 135 l14 12 M380 135 H324 M380 135 l-14 -12 M380 135 l-14 12" stroke="#e0a63a" stroke-width="6" fill="none" stroke-linecap="round"/>
    <text x="200" y="145" font-family="WenQuanYi Zen Hei" font-size="26" text-anchor="middle" fill="#6b5d4c">흔들리는 방향</text>
    <rect x="0" y="170" width="200" height="25" fill="#fff6e4"/><g stroke="#7a6f62">${Array.from({ length: 21 }, (_, i) => `<line x1="${5 + i * 9.5}" y1="${i % 5 ? 14 : 5}" x2="${5 + i * 9.5}" y2="25" transform="translate(0 170)" stroke-width="${i % 5 ? 1.5 : 2.5}"/>`).join('')}</g>
  </svg>`;
  return {
    materials: [
      { name: 'Wood', texture: 0 }, { name: 'Frame', texture: 1 }, { name: 'Mint', texture: 2 }, { name: 'Roof', texture: 3 }, { name: 'Steel', texture: 4 }, { name: 'Title', texture: 5 }, { name: 'Panel', texture: 6 }, { name: 'Prints', texture: 7 },
      { name: 'Rubber', color: [0.09, 0.09, 0.09, 1] }, { name: 'Brace', color: [0.6, 0.31, 0.2, 1] }, { name: 'Weight', color: [0.5, 0.45, 0.72, 1] }, { name: 'Led', color: [0.3, 0.85, 0.4, 1] }, { name: 'Cable', color: [0.1, 0.1, 0.12, 1] }, { name: 'Brass', color: [0.62, 0.43, 0.17, 1] },
    ],
    textures: [
      await woodTexture('birch', { size: 256 }), await paintTexture(PALETTE.sky), await paintTexture(PALETTE.mint), await paintTexture(PALETTE.peach), await metalTexture([200, 206, 212]),
      await labelTexture([{ text: '내진 구조 시험대', size: 38, color: '#4d6f8a' }, { text: '가새가 있으면 덜 흔들려요', size: 22 }], { width: 512, height: 87, out: [512, 87], border: '#a9cde0' }),
      await drawing(dial, 360, 110), await drawing(prints, 512, 256),
    ],
  };
}
import { allParts } from '../../kit.mjs';
const parts = () => allParts()[allParts().length - 1];
