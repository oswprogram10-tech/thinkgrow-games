// Pinboard (자석 게시판): a cork and felt notice board in a wooden frame with a plaque, pinned notices (a school notice, lunch
// menu, calendar, reading certificate, a child's drawing, duty roster, class photo) tilted and overlapping, push pins and round
// magnets, a yarn line with mini photos, a ledge with a pin box, a sticky-note pad and a pen, steel corner brackets, wall stand-offs.
// Faces +z. Variants: 0 birch frame, one cork panel; 1 oak frame, three modules (cork, sky felt, cork), yarn line; 2 walnut frame,
// two panels (cork and a white magnetic panel with magnets).
import { roundedBox, cylinder, decal, transform, texture, noise, fbm } from '../kit.mjs';
import { PALETTE, woodTexture, fabricTexture, labelTexture, drawing } from '../style.mjs';

const LOOKS = [{ wood: 'birch', panels: ['cork'], plate: '알림판' }, { wood: 'oak', panels: ['cork', 'felt', 'cork'], plate: '우리 반 게시판', yarn: true }, { wood: 'walnut', panels: ['cork', 'white'], plate: '자석 게시판' }];
const t = (x, y, s, text, c = '#5d5144', anchor = 'middle', rot = 0) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${c}" text-anchor="${anchor}" transform="rotate(${rot} ${x} ${y})">${text}</text>`;
function atlas() { // 4 x 2 tiles of 128 x 160
  const tiles = [
    (x, y) => `<rect x="${x}" y="${y}" width="128" height="160" fill="#fff6e8"/><rect x="${x}" y="${y}" width="128" height="30" fill="#f2b6bf"/>${t(x + 64, y + 22, 20, '알림', '#fff')}${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${x + 14}" y="${y + 46 + i * 17}" width="${100 - (i % 3) * 14}" height="5" rx="2.5" fill="#a89a86"/>`).join('')}`,
    (x, y) => `<rect x="${x}" y="${y}" width="128" height="160" fill="#eef6e6"/><rect x="${x}" y="${y}" width="128" height="30" fill="#a9cba0"/>${t(x + 64, y + 22, 18, '이번 주 급식', '#fff')}${['월 비빔밥', '화 불고기', '수 카레', '목 국수', '금 볶음밥'].map((s, i) => t(x + 18, y + 54 + i * 23, 15, s, '#5d5144', 'start')).join('')}`,
    (x, y) => `<rect x="${x}" y="${y}" width="128" height="160" fill="#fff"/><rect x="${x}" y="${y}" width="128" height="28" fill="#b0d0e0"/>${t(x + 64, y + 21, 18, '5월', '#fff')}${Array.from({ length: 30 }, (_, i) => `<rect x="${x + 8 + (i % 6) * 18}" y="${y + 36 + Math.floor(i / 6) * 24}" width="16" height="20" fill="${i === 13 ? '#f2b6bf' : '#f3efe4'}"/>`).join('')}`,
    (x, y) => `<rect x="${x}" y="${y}" width="128" height="160" fill="#fdf3cf"/><rect x="${x + 6}" y="${y + 6}" width="116" height="148" fill="none" stroke="#d9a84a" stroke-width="4"/>${t(x + 64, y + 44, 22, '독서왕', '#b9783a')}<path d="M${x + 64} ${y + 62} l9 20 l22 2 l-17 14 l6 22 l-20 -12 l-20 12 l6 -22 l-17 -14 l22 -2z" fill="#f2c94f"/>${t(x + 64, y + 140, 14, '참 잘했어요', '#c0605a')}`,
    (x, y) => `<rect x="${x}" y="${y}" width="128" height="160" fill="#fffdf4"/><rect x="${x}" y="${y + 100}" width="128" height="60" fill="#bfe0b0"/><circle cx="${x + 96}" cy="${y + 34}" r="15" fill="#f6d96a"/><rect x="${x + 22}" y="${y + 72}" width="54" height="46" fill="#f2b6a0"/><path d="M${x + 16} ${y + 72} l33 -30 l33 30z" fill="#c9705a"/><rect x="${x + 42}" y="${y + 92}" width="14" height="26" fill="#8a6a4a"/>`,
    (x, y) => `<rect x="${x}" y="${y}" width="128" height="160" fill="#e9e0f4"/>${t(x + 64, y + 40, 22, '청소 당번', '#6e5a8a')}${[['월', '민준'], ['화', '서연'], ['수', '지호'], ['목', '하은']].map(([d, n], i) => t(x + 20, y + 74 + i * 22, 15, d + '  ' + n, '#5d5144', 'start')).join('')}`,
    (x, y) => `<rect x="${x}" y="${y}" width="128" height="160" fill="#ffffff"/><rect x="${x + 8}" y="${y + 8}" width="112" height="112" fill="#cfe3ee"/>${[0, 1, 2, 3].map((i) => `<circle cx="${x + 28 + i * 24}" cy="${y + 74}" r="10" fill="#f2cdb4"/><rect x="${x + 18 + i * 24}" y="${y + 86}" width="20" height="26" rx="6" fill="${['#f2b6bf', '#b6d6c2', '#f3df9c', '#c9bde4'][i]}"/>`).join('')}${t(x + 64, y + 146, 14, '우리 반 소풍', '#5d5144')}`,
    (x, y) => `<rect x="${x}" y="${y}" width="128" height="160" fill="#fff1e6"/>${t(x + 64, y + 56, 28, '분실물', '#c0605a')}${t(x + 64, y + 96, 15, '주인을 찾아요', '#5d5144')}${t(x + 64, y + 124, 15, '교무실 앞', '#5d5144')}`,
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="320">${tiles.map((f, i) => f((i % 4) * 128, Math.floor(i / 4) * 160)).join('')}</svg>`, 512, 320);
}
const tileRect = (i) => [(i % 4) / 4, Math.floor(i / 4) / 2, 0.25, 0.5];
function tileDecal(mat, cx, cy, cz, w, h, [tx, ty, tw, th]) { const p = decal(mat, cx, cy, cz, w, h, '+z'); p.uvs = [tx, ty + th, tx + tw, ty + th, tx + tw, ty, tx, ty]; return p; }
function cork() { return texture(256, (u, v) => { const n = fbm(u, v, 10, 7), sp = noise(u, v, 64, 3) > 0.8 ? -26 : 0, sp2 = noise(u, v, 40, 9) > 0.86 ? 16 : 0; const k = 1.0 + n * 0.2; return [196 * k + sp + sp2, 156 * k + sp * 0.8 + sp2, 112 * k + sp * 0.6 + sp2]; }); }

export default async function make({ w: W, d: D, h: H, variant }) {
  const look = LOOKS[variant % LOOKS.length], s1 = { res: 1, seg: 1 };
  const WOOD = 0, CORK = 1, FELT = 2, WHITE = 3, ATLAS = 4, STEEL = 5, PLATE = 6, PR = 7, PB = 8, PY = 9, PG = 10, MAG = 11, YARN = 12, RUBBER = 13, BOX = 14, PEN = 15, NOTE = 16, WOOD2 = 17;
  const ft = 0.045, fb = 0.06, fs = 0.042, zb = -D / 2 + 0.04, zc = zb + ft / 2, zf = zb + ft, o = { uv: 0.5, res: 0.3, seg: 2 };
  roundedBox(WOOD, 0, H - fs / 2, zc, W, fs, ft, 0.012, o); roundedBox(WOOD, 0, fb / 2, zc, W, fb, ft, 0.012, o);
  for (const sx of [-1, 1]) roundedBox(WOOD, sx * (W / 2 - fs / 2), (H + fb - fs) / 2, zc, fs, H - fb - fs + 0.02, ft, 0.012, o);
  const iw = W - 2 * fs, ih = H - fb - fs, iy = (H + fb - fs) / 2, n = look.panels.length, divW = 0.03, pw = (iw - (n - 1) * divW) / n, pz = zc - 0.002, pd = ft - 0.016, dz = pz + pd / 2;
  roundedBox(WOOD, 0, iy, zb + 0.003, iw + 0.004, ih + 0.004, 0.006, 0.002, o); // plain back
  const pins = [PR, PB, PY, PG]; let pinIdx = variant, layer = 0;
  look.panels.forEach((kind, pi) => {
    const px = -iw / 2 + pw / 2 + pi * (pw + divW), mat = kind === 'cork' ? CORK : kind === 'felt' ? FELT : WHITE;
    roundedBox(mat, px, iy, pz, pw + 0.004, ih + 0.004, pd, 0.002, { uv: 0.5, res: 0.5, seg: 1 });
    if (pi) roundedBox(WOOD, px - pw / 2 - divW / 2, iy, zc, divW, ih + 0.01, ft - 0.004, 0.008, o);
    // notices: two rows of tilted sheets, each held by a pin (or a magnet on the white panel)
    const cols = Math.max(1, Math.round(pw / 0.32)), cw = pw / cols;
    for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) {
      const idx = (pi * 3 + r * 2 + c * 5 + variant * 3) % 8, w = Math.min(0.2, cw - 0.06), h = w * 1.25, cx = px - pw / 2 + cw * (c + 0.5) + ((r + c) % 2 ? 0.012 : -0.012), cy = iy + ih / 2 - h / 2 - 0.05 - r * (h + 0.08) + (r ? 0.02 : 0), ang = ((r * 5 + c * 3 + variant * 2) % 7 - 3) * 1.8;
      const s = tileDecal(ATLAS, cx, cy, dz + 0.001 + (layer++ % 3) * 0.0004, w, h, tileRect(idx)); transform(s, { rotZ: ang, about: [cx, cy, 0] });
      const pm = kind === 'white' ? MAG : pins[pinIdx++ % 4], top = [cx - Math.sin((ang * Math.PI) / 180) * (h / 2 - 0.016), cy + Math.cos((ang * Math.PI) / 180) * (h / 2 - 0.016)];
      cylinder(pm, top[0], top[1], dz + 0.006, kind === 'white' ? 0.014 : 0.0075, kind === 'white' ? 0.007 : 0.008, { axis: 'z', seg: 10, bevel: 0.0018, res: 1 });
      if (kind !== 'white') cylinder(STEEL, top[0], top[1], dz + 0.0015, 0.0018, 0.003, { axis: 'z', seg: 6, res: 1 });
    }
    if (look.yarn && kind === 'felt') { // a yarn line with three mini photos on clothes pegs
      const yy = iy - ih * 0.3; cylinder(YARN, px, yy, dz + 0.004, 0.0025, pw - 0.06, { axis: 'x', seg: 6, res: 1 });
      for (const sx of [-1, 0, 1]) { tileDecal(ATLAS, px + sx * pw * 0.28, yy - 0.05, dz + 0.0025, 0.07, 0.09, tileRect(sx + 5)); roundedBox(WOOD2, px + sx * pw * 0.28, yy, dz + 0.007, 0.008, 0.026, 0.006, 0.002, s1); }
    }
  });
  // plaque on the top bar, corner brackets and screws
  roundedBox(STEEL, 0, H - fs / 2, zf + 0.001, 0.26, 0.028, 0.003, 0.0012, s1); decal(PLATE, 0, H - fs / 2, zf + 0.0035, 0.25, 0.0231, '+z');
  for (const sx of [-1, 1]) for (const y of [fb / 2, H - fs / 2]) { roundedBox(STEEL, sx * (W / 2 - 0.03), y + (y > H / 2 ? -0.0 : 0), zf + 0.001, 0.05, 0.03, 0.004, 0.0015, s1); for (const k of [-1, 1]) cylinder(STEEL, sx * (W / 2 - 0.03) + k * 0.016, y, zf + 0.004, 0.0045, 0.003, { axis: 'z', seg: 8, res: 1 }); }
  // ledge with a pin box, a sticky-note pad and a pen
  const trayD = D / 2 - zf + 0.006, trayZ = zf - 0.006 + trayD / 2, trayW = W - 0.2;
  roundedBox(WOOD, 0, 0.018, trayZ, trayW, 0.022, trayD, 0.006, o); roundedBox(WOOD, 0, 0.034, D / 2 - 0.007, trayW, 0.02, 0.014, 0.005, o);
  const ty = 0.029;
  roundedBox(BOX, -W * 0.25, ty + 0.011, trayZ, 0.07, 0.022, 0.045, 0.004, s1); for (let i = 0; i < 3; i++) cylinder([PR, PB, PY][i], -W * 0.25 + (i - 1) * 0.018, ty + 0.024, trayZ, 0.006, 0.006, { axis: 'y', seg: 8, bevel: 0.002, res: 1 });
  roundedBox(NOTE, W * 0.05, ty + 0.007, trayZ, 0.06, 0.014, 0.06, 0.002, s1);
  const pen = cylinder(PEN, W * 0.22, ty + 0.0055, trayZ + 0.002, 0.0055, 0.13, { axis: 'x', seg: 8, res: 1 }); transform(pen, { rotY: 12, about: [W * 0.22, ty, trayZ] });
  for (const [i, x] of [[0, W * 0.32], [1, W * 0.35]]) cylinder(MAG, x, ty + 0.005, trayZ + 0.01 - i * 0.02, 0.012, 0.01, { seg: 12, bevel: 0.002, res: 1 });
  for (const sx of [-1, 1]) for (const y of [0.17, H - 0.13]) roundedBox(RUBBER, sx * (W / 2 - 0.14), y, -D / 2 + 0.02, 0.06, 0.1, 0.04, 0.008, s1);
  roundedBox(WOOD, 0, H * 0.5, -D / 2 + 0.034, W - 0.3, 0.05, 0.012, 0.004, s1);
  const felt = await fabricTexture(PALETTE.sky, { seed: 52 });
  return {
    materials: [{ name: 'Frame', texture: 0 }, { name: 'Cork', texture: 1 }, { name: 'Felt', texture: 2 }, { name: 'White', color: [0.95, 0.95, 0.92, 1] }, { name: 'Notices', texture: 3 }, { name: 'Steel', color: [0.74, 0.75, 0.77, 1] }, { name: 'Plate', texture: 4 },
      { name: 'PinRed', color: [0.88, 0.46, 0.44, 1] }, { name: 'PinBlue', color: [0.46, 0.62, 0.84, 1] }, { name: 'PinYellow', color: [0.94, 0.82, 0.42, 1] }, { name: 'PinGreen', color: [0.5, 0.72, 0.5, 1] }, { name: 'Magnet', color: [0.9, 0.55, 0.52, 1] },
      { name: 'Yarn', color: [0.9, 0.5, 0.5, 1] }, { name: 'Rubber', color: [0.34, 0.33, 0.32, 1] }, { name: 'Box', color: [0.92, 0.88, 0.8, 1] }, { name: 'Pen', color: [0.46, 0.62, 0.84, 1] }, { name: 'Note', color: [0.97, 0.9, 0.62, 1] }, { name: 'Wood2', color: [0.86, 0.72, 0.5, 1] }],
    textures: [await woodTexture(look.wood, { size: 256 }), await cork(), felt, await atlas(), await labelTexture([{ text: look.plate, size: 40 }], { width: 360, height: 60, border: '', paper: '#e8dcc0', out: [208, 40] })],
  };
}
