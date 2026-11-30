// 구름 종류 회전 전시판: a mint base and two side panels hold a sky-painted board (altitude bands drawn on it) with three
// birch shelves, one per layer: 상층 (권운, 권적운, 권층운), 중층 (고적운, 고층운, 난층운), 하층 (층운, 적운, 적란운).
// Each cloud stands on a pastel pedestal with its Korean name on the shelf lip; a hand crank on the apron says it turns.
import { roundedBox, cylinder, decal, transform, box, allParts } from '../../kit.mjs';
import { PALETTE as P, paintTexture, woodTexture, labelTexture, drawing } from '../../style.mjs';

const c = (a, k = 1) => [...a.map((v) => (v / 255) * k), 1];
const grp = (fn, opt) => { const n = allParts().length; fn(); for (const p of allParts().slice(n)) transform(p, opt); };
const FONT = 'font-family="WenQuanYi Zen Hei"';
// board geometry (metres)
const BOARD_TOP = 1.25, BOARD_BOT = 0.4, BH = BOARD_TOP - BOARD_BOT, PXM = 500 / BH;

const skySvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="500"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8dbbe3"/><stop offset="0.5" stop-color="#b9dbef"/><stop offset="1" stop-color="#e6f2f8"/></linearGradient></defs>
<rect width="512" height="500" fill="url(#g)"/>
<path d="M0 470 Q70 430 150 458 T300 452 T512 440 L512 500 L0 500Z" fill="#b7d3a4"/><path d="M0 488 Q100 462 200 482 T380 478 T512 470 L512 500 L0 500Z" fill="#9fc58f"/>
<path d="M348 470 L412 398 L440 430 L470 396 L512 452 L512 470Z" fill="#a9b5c4"/><path d="M412 398 L425 412 L414 408 L405 415Z" fill="#fff"/><path d="M470 396 L481 410 L472 406 L463 413Z" fill="#fff"/>
<g stroke="#ffffff" stroke-width="2" stroke-dasharray="8 7" opacity="0.7"><line x1="0" y1="${(BOARD_TOP - 1.0) * PXM}" x2="512" y2="${(BOARD_TOP - 1.0) * PXM}"/><line x1="0" y1="${(BOARD_TOP - 0.7) * PXM}" x2="512" y2="${(BOARD_TOP - 0.7) * PXM}"/></g>
<g ${FONT} fill="#35628f"><text x="14" y="32" font-size="23">상층운 · 6km 위</text><text x="14" y="197" font-size="23">중층운 · 2~6km</text><text x="14" y="373" font-size="23">하층운 · 2km 아래</text></g>
<g fill="#fff"><path d="M396 66 l34 -6 l22 -8 l-18 14 l-4 14 l-6 -12 l-22 -4z"/><path d="M432 60 l18 -22 l6 4 l-10 20z"/></g>
<g stroke="#fff" stroke-width="2" opacity="0.8"><line x1="404" y1="78" x2="360" y2="82"/><line x1="410" y1="84" x2="372" y2="92"/></g>
<g fill="#7ea66f"><rect x="40" y="446" width="5" height="22"/><circle cx="42" cy="440" r="13"/></g></svg>`;

const stripSvg = (names) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="64"><rect width="512" height="64" fill="#fffaf0"/><rect x="2" y="2" width="508" height="60" rx="8" fill="none" stroke="#e2d6bd" stroke-width="3"/>
${names.map(([n, s], i) => `<text x="${99 + i * 157}" y="30" ${FONT} font-size="${n.length > 3 ? 23 : 27}" fill="#4f4438" text-anchor="middle">${n}</text><text x="${99 + i * 157}" y="54" ${FONT} font-size="16" fill="#8a7a66" text-anchor="middle">${s}</text>`).join('')}
${[0, 1].map((i) => `<line x1="${177 + i * 157}" y1="10" x2="${177 + i * 157}" y2="54" stroke="#e2d6bd" stroke-width="2"/>`).join('')}</svg>`;

export default async function make({ w: W, d: D, h: H }) {
  const materials = [], tx = [];
  const tex = (name, t) => { materials.push({ name, texture: tx.push(t) - 1 }); return materials.length - 1; };
  const col = (name, color) => { materials.push({ name, color }); return materials.length - 1; };
  const MINT = tex('Frame', paintTexture([186, 218, 240], { seed: 7 })), BIRCH = tex('Shelf', woodTexture('birch', { seed: 9 })), SKY = tex('Sky', drawing(skySvg(), 512, 500));
  const STRIP = [
    [['권운', '새털구름'], ['권적운', '비늘구름'], ['권층운', '햇무리구름']], [['고적운', '양떼구름'], ['고층운', '높층구름'], ['난층운', '비구름']], [['층운', '안개구름'], ['적운', '뭉게구름'], ['적란운', '소나기구름']],
  ].map((n, i) => tex('Strip' + i, drawing(stripSvg(n), 512, 64)));
  const TITLE = tex('Title', labelTexture([{ text: '구름 종류 회전 전시판', size: 40 }], { width: 480, height: 80, out: [480, 80], border: '#9ccbbd' }));
  const APRON = tex('Apron', labelTexture([{ text: '구름은 작은 물방울과', size: 25 }, { text: '얼음 알갱이로 이루어져 있어요', size: 25 }], { width: 400, height: 110, out: [400, 110], border: '#9ccbbd' }));
  const CW = col('Cloud', [0.97, 0.97, 0.985, 1]), CG = col('CloudGrey', c([196, 203, 214])), CD = col('CloudDark', c([128, 136, 150])), CV = col('Veil', c([226, 236, 244]));
  const RAIN = col('Rain', c([120, 164, 208])), SUN = col('Sun', c([246, 214, 120])), HALO = col('Halo', c([252, 240, 205])), BOLT = col('Bolt', c([246, 206, 96]));
  const PED = [c(P.lilac), c(P.peach), c(P.sage)].map((v, i) => col('Ped' + i, v));
  const STEEL = col('Steel', c(P.steel)), CHAR = col('Rubber', c(P.charcoal, 0.8)), CREAM = col('Cream', c(P.cream)), BOARDC = col('Board', c([150, 190, 222])), BUTTER = col('Butter', c(P.butter)), SKYC = col('SkyC', c(P.sky)), SAGE = col('Sage', c(P.sage, 0.95));
  // --- base, feet, side panels
  roundedBox(MINT, 0, 0.04, 0, W, 0.06, D, 0.02, { seg: 2, res: 0.5, uv: 0.5 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(CHAR, sx * (W / 2 - 0.05), 0.005, sz * (D / 2 - 0.05), 0.027, 0.01, { seg: 8, uv: 0.1, caps: false });
  const px = W / 2 - 0.0375;
  for (const sx of [-1, 1]) {
    roundedBox(MINT, sx * px, 0.7, 0, 0.045, 1.23, 0.44, 0.012, { seg: 1, res: 0.6, uv: 0.5 });
    for (const y of [0.18, 0.55, 0.95, 1.2]) cylinder(STEEL, sx * (px + 0.023), y, 0.17, 0.007, 0.004, { axis: 'x', seg: 6, uv: 0.1 });
  }
  const iw = 2 * px - 0.045;  // clear width between the panels
  // back sheet and side handle slots
  roundedBox(MINT, 0, 0.66, -0.233, iw + 0.02, 1.18, 0.02, 0.006, { seg: 1, res: 0.6, uv: 0.5 });
  for (const sx of [-1, 1]) roundedBox(CHAR, sx * (px + 0.0225), 1.0, 0.0, 0.006, 0.02, 0.14, 0.003, { seg: 1, res: 1 });
  // --- header with the title, back sky board, apron
  roundedBox(MINT, 0, 1.3, 0.2, W, 0.1, 0.08, 0.02, { seg: 2, res: 0.5, uv: 0.5 });
  roundedBox(MINT, 0, 1.3, -0.225, W, 0.1, 0.05, 0.015, { seg: 1, res: 0.5, uv: 0.5 });
  decal(TITLE, 0, 1.3, 0.2405, 0.62, 0.082, '+z');
  for (const sx of [-1, 1]) cylinder(STEEL, sx * 0.4, 1.3, 0.2405, 0.008, 0.004, { axis: 'z', seg: 8, uv: 0.1 });
  roundedBox(BOARDC, 0, (BOARD_TOP + BOARD_BOT) / 2, -0.2, iw, BH, 0.02, 0.004, { seg: 1, res: 0.5 });
  decal(SKY, 0, (BOARD_TOP + BOARD_BOT) / 2, -0.1895, iw - 0.004, BH, '+z');
  roundedBox(MINT, 0, 0.205, 0.0, iw, 0.27, 0.4, 0.012, { seg: 1, res: 0.5, uv: 0.5 });
  decal(APRON, -0.12, 0.205, 0.2015, 0.4, 0.11, '+z');
  // crank wheel on the apron (the board "turns"), a lock plate and a drawer-like seam
  const kx = 0.34, ky = 0.2;
  cylinder(SKYC, kx, ky, 0.21, 0.06, 0.018, { axis: 'z', seg: 18, bevel: 0.004, uv: 0.2 });
  cylinder(STEEL, kx, ky, 0.224, 0.018, 0.012, { axis: 'z', seg: 10, uv: 0.1 });
  for (let i = 0; i < 4; i++) grp(() => roundedBox(SKYC, 0, 0.032, 0, 0.012, 0.04, 0.008, 0.003, { seg: 1, res: 1 }), { rotZ: i * 90 + 45, move: [kx, ky, 0.22] });
  cylinder(BUTTER, kx + 0.036, ky + 0.036, 0.23, 0.009, 0.026, { axis: 'z', seg: 8, bevel: 0.002, uv: 0.1 });
  roundedBox(CREAM, kx, ky - 0.088, 0.2, 0.07, 0.018, 0.004, 0.002, { seg: 1, res: 1 });
  roundedBox(CHAR, 0, 0.1, 0.201, iw - 0.03, 0.003, 0.002, 0.001, { seg: 1, res: 1 });
  // --- shelves
  const SHELF = [0.4, 0.7, 1.0], XS = [-0.28, 0, 0.28];
  SHELF.forEach((ty, k) => {
    roundedBox(BIRCH, 0, ty - 0.015, 0.005, iw, 0.03, 0.39, 0.008, { seg: 1, res: 0.5, uv: 0.6 });
    roundedBox(BIRCH, 0, ty - 0.03, 0.19, iw, 0.06, 0.02, 0.006, { seg: 1, res: 0.3, uv: 0.6 });
    decal(STRIP[2 - k], 0, ty - 0.03, 0.2005, iw - 0.03, 0.05, '+z');
    for (const sx of [-1, 1]) roundedBox(MINT, sx * (iw / 2 - 0.012), ty - 0.065, -0.05, 0.02, 0.03, 0.2, 0.006, { seg: 1, res: 0.3 });
    XS.forEach((x) => cylinder(PED[k], x, ty + 0.007, 0.02, 0.088, 0.014, { seg: 16, uv: 0.2 }));
  });
  // cloud helpers: z = 0.02 is the pedestal centre
  const Z = 0.02;
  const puff = (m, x, y, z, rx, ry, rz, seg = 2) => roundedBox(m, x, y, z, 2 * rx, 2 * ry, 2 * rz, Math.min(rx, ry, rz), { seg: seg > 1 && rx > 0.045 ? 2 : 1, res: 1 });
  const rod = (m, x, y, z, h, t = 0.005) => box(m, x, y, z, t, h, t);
  // ===== top shelf (상층): 권운, 권적운, 권층운
  { const y0 = SHELF[2] + 0.014;
    // 권운: thin curved wisps (mare's tails) held by a stalk
    rod(STEEL, XS[0], y0 + 0.06, Z, 0.12, 0.004);
    [[0.12, -0.05, -8, 0.0], [0.15, 0.0, -4, 0.02], [0.135, 0.05, -10, -0.02], [0.105, 0.09, -6, 0.04], [0.165, -0.1, 4, 0.03]].forEach(([yy, zz, tilt, dx]) => {
      [[-0.06, 0], [0.0, 12], [0.055, 32]].forEach(([ox, rz], i) => grp(() => box(CW, 0, 0, 0, 0.07 - i * 0.008, 0.008, 0.018 - i * 0.003), { rotZ: rz + tilt, move: [XS[0] + dx + ox, y0 + yy + (i ? i * 0.012 : 0), Z + zz] }));
    });
    // 권적운: rows of little round clouds (mackerel sky)
    rod(STEEL, XS[1] - 0.06, y0 + 0.05, Z, 0.1, 0.004); rod(STEEL, XS[1] + 0.06, y0 + 0.05, Z, 0.1, 0.004);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) grp(() => box(CW, 0, 0, 0, 0.03, 0.02, 0.03), { rotY: 20 * (i + j), move: [XS[1] - 0.08 + i * 0.032 + (j % 2) * 0.014, y0 + 0.1 + (i % 2) * 0.004, Z - 0.05 + j * 0.05] });
    // 권층운: a thin veil with a sun and its halo behind (해무리)
    cylinder(HALO, XS[2], y0 + 0.16, -0.06, 0.07, 0.006, { axis: 'z', seg: 18, bevel: 0.002, uv: 0.2 }); cylinder(SUN, XS[2], y0 + 0.16, -0.0535, 0.032, 0.008, { axis: 'z', seg: 14, bevel: 0.002, uv: 0.2 });
    rod(STEEL, XS[2] - 0.07, y0 + 0.055, Z, 0.11); rod(STEEL, XS[2] + 0.07, y0 + 0.055, Z, 0.11);
    roundedBox(CV, XS[2], y0 + 0.113, Z + 0.005, 0.22, 0.012, 0.17, 0.005, { seg: 1, res: 1 }); roundedBox(CW, XS[2] + 0.02, y0 + 0.121, Z, 0.14, 0.008, 0.1, 0.003, { seg: 1, res: 1 });
  }
  // ===== middle shelf (중층): 고적운, 고층운, 난층운
  { const y0 = SHELF[1] + 0.014;
    rod(STEEL, XS[0], y0 + 0.05, Z, 0.1, 0.004);
    [[-0.07, -0.05], [0.0, -0.045], [0.07, -0.05], [-0.04, 0.03], [0.035, 0.03], [0.095, 0.03], [-0.095, 0.03]].forEach(([dx, dz], i) => { puff(i % 3 ? CW : CG, XS[0] + dx, y0 + 0.1 + (i % 2) * 0.006, Z + dz, 0.036, 0.021, 0.034, 2); });
    rod(STEEL, XS[1] - 0.06, y0 + 0.04, Z, 0.08); rod(STEEL, XS[1] + 0.06, y0 + 0.04, Z, 0.08);
    roundedBox(CG, XS[1], y0 + 0.098, Z, 0.23, 0.036, 0.17, 0.016, { seg: 2, res: 0.5 }); roundedBox(CW, XS[1] + 0.01, y0 + 0.125, Z - 0.005, 0.17, 0.026, 0.12, 0.012, { seg: 2, res: 0.5 });
    // 난층운: a dark thick layer with rain streaks (the streaks hold it up), a puddle on the pedestal
    cylinder(RAIN, XS[2], y0 + 0.002, Z, 0.07, 0.004, { seg: 14, uv: 0.2 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = 0.02 + (i % 3) * 0.03; rod(RAIN, XS[2] + Math.cos(a) * r, y0 + 0.05, Z + Math.sin(a) * r * 0.8, 0.1, 0.005); }
    roundedBox(CD, XS[2], y0 + 0.112, Z, 0.23, 0.05, 0.17, 0.02, { seg: 2, res: 0.5 }); puff(CD, XS[2] - 0.05, y0 + 0.15, Z - 0.01, 0.045, 0.03, 0.045); puff(CG, XS[2] + 0.04, y0 + 0.153, Z, 0.04, 0.03, 0.04);
  }
  // ===== bottom shelf (하층): 층운, 적운, 적란운
  { const y0 = SHELF[0] + 0.014;
    puff(SAGE, XS[0] - 0.045, y0 + 0.025, Z + 0.02, 0.05, 0.027, 0.06, 2); puff(SAGE, XS[0] + 0.05, y0 + 0.02, Z - 0.02, 0.045, 0.021, 0.05, 1);
    roundedBox(CG, XS[0], y0 + 0.07, Z, 0.23, 0.032, 0.16, 0.014, { seg: 2, res: 0.5 }); roundedBox(CW, XS[0] + 0.005, y0 + 0.09, Z, 0.19, 0.018, 0.13, 0.008, { seg: 1, res: 0.3 });
    rod(STEEL, XS[0] - 0.09, y0 + 0.035, Z + 0.04, 0.07); rod(STEEL, XS[0] + 0.09, y0 + 0.035, Z - 0.04, 0.07);
    // 적운: a puffy heap with a flat grey base
    roundedBox(CG, XS[1], y0 + 0.02, Z, 0.17, 0.03, 0.12, 0.012, { seg: 1, res: 0.3 });
    puff(CW, XS[1] - 0.04, y0 + 0.07, Z + 0.01, 0.05, 0.05, 0.05); puff(CW, XS[1] + 0.045, y0 + 0.065, Z - 0.005, 0.047, 0.045, 0.047);
    puff(CW, XS[1] + 0.0, y0 + 0.115, Z, 0.052, 0.05, 0.05); puff(CW, XS[1] - 0.035, y0 + 0.13, Z - 0.01, 0.035, 0.034, 0.035, 1); puff(CW, XS[1] + 0.03, y0 + 0.158, Z, 0.032, 0.03, 0.032, 1);
    // 적란운: a tall tower with a dark base and an anvil top, a lightning bolt
    roundedBox(CD, XS[2], y0 + 0.03, Z, 0.17, 0.03, 0.13, 0.013, { seg: 1, res: 0.3 });
    [[0.075, 0.055], [0.12, 0.05], [0.17, 0.047], [0.208, 0.042]].forEach(([yy, r], i) => puff(i ? CW : CG, XS[2], y0 + yy, Z, r, r * 0.95, r, 2));
    puff(CW, XS[2] - 0.048, y0 + 0.098, Z + 0.01, 0.036, 0.034, 0.036, 1); puff(CW, XS[2] + 0.05, y0 + 0.142, Z, 0.034, 0.032, 0.034, 1);
    roundedBox(CW, XS[2], y0 + 0.243, Z, 0.2, 0.026, 0.12, 0.011, { seg: 2, res: 0.5 }); roundedBox(CG, XS[2], y0 + 0.231, Z, 0.17, 0.012, 0.1, 0.005, { seg: 1, res: 0.3 });
    grp(() => { box(BOLT, 0, 0.0, 0, 0.012, 0.045, 0.008); }, { rotZ: -22, move: [XS[2] + 0.1, y0 + 0.055, Z + 0.03] });
    grp(() => { box(BOLT, 0, 0.0, 0, 0.012, 0.04, 0.008); }, { rotZ: 24, move: [XS[2] + 0.1, y0 + 0.02, Z + 0.03] });
  }
  return { materials, textures: await Promise.all(tx), bake: { strength: 0.4, far: 0.26 } };
}
