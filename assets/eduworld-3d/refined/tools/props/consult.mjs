// Consultation desk with a privacy screen (가림판 상담 데스크): a desk with an edge-banded top, a cable grommet, a lockable drawer or a
// modesty panel, under it a frame (legs, slab sides or tubes); at the back a frosted screen in a painted frame on two feet with a
// pass-through gap at the bottom and clip-on name tabs at the top; on the desk a table-tent sign, a service bell or ticket
// dispenser, tissues, sanitiser, a pen cup, a notepad and pen. Front (the visitor) is +z, the screen at the back.
// Variants: 0 sky frame, birch top, legs + a drawer unit (bell, tent sign, pen cup, notepad); 1 blush frame, oak top, slab sides with a
// modesty panel (ticket dispenser, tissues, sanitiser); 2 sage frame, pine top, tube frame with a paper shelf (pen cup, bell, form board).
import { roundedBox, cylinder, decal, transform, allParts } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1];
const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
const bx = (m, X, Y, Z, r = 0.006, o = {}) => { const [x0, x1] = [...X].sort((a, b) => a - b), [y0, y1] = [...Y].sort((a, b) => a - b), [z0, z1] = [...Z].sort((a, b) => a - b); return roundedBox(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, { seg: 1, res: 1, ...o }); };


const boundsOf = (P) => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); } for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; } return { min, max }; };
/** A decal split into nx x ny cells, so the baked shade is sampled across it (a 4-corner decal takes its shade from its corners only). */
function grid(material, cx, cy, cz, w, h, facing, nx, ny) {
  const F = { '+z': { r: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] }, '-z': { r: [-1, 0, 0], u: [0, 1, 0], n: [0, 0, -1] } }[facing], P = [], N = [], U = [], I = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = (i / nx - 0.5) * w, b = (j / ny - 0.5) * h; P.push(...[0, 1, 2].map((k) => [cx, cy, cz][k] + F.r[k] * a + F.u[k] * b)); N.push(...F.n); U.push(i / nx, 1 - j / ny); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; I.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, decal: true }; part.box = boundsOf(P); allParts().push(part); return part;
}

const LOOKS = [
  { wood: 'birch', frame: PALETTE.sky, accent: PALETTE.butter, glass: [214, 230, 238], tabs: ['상담 1', '상담 2'] },
  { wood: 'oak', frame: PALETTE.blush, accent: PALETTE.mint, glass: [232, 222, 230], tabs: ['접수', '상담', '문의'] },
  { wood: 'pine', frame: PALETTE.sage, accent: PALETTE.peach, glass: [218, 234, 226], tabs: ['순서 대기', '상담 중'] },
];

export default async function make({ w: W, d: D, h: H, variant }) {
  const v = variant % 3, look = LOOKS[v];
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: rgb(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  const zb = -D / 2, zf = D / 2, hx = W / 2, CT = 0.744, ty0 = CT - 0.04, sz = zb + 0.12, gapY = CT + 0.12, scrW = W - 0.12;
  const TOP = tex('Top', await woodTexture(look.wood, { size: 384, seed: 7 + v }));
  const FRAME = tex('Frame', await paintTexture(look.frame, { seed: 141 + v, chips: 0.94, size: 256 }));
  const STEEL = tex('Steel', await metalTexture(PALETTE.steel));
  const EDGE = tex('Edge', await woodTexture(look.wood === 'birch' ? 'oak' : 'walnut', { size: 128, seed: 19 + v, marks: false }));
  // frosted acrylic: a pale tint with a soft diagonal light streak and faint matte grain
  let sg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="${hex(look.glass)}"/><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
  sg += `<polygon points="30,128 70,128 190,0 150,0" fill="url(#g)"/><polygon points="95,128 112,128 232,0 215,0" fill="url(#g)" opacity="0.6"/>`;
  for (let i = 0; i < 80; i++) sg += `<circle cx="${(i * 97) % 256}" cy="${(i * 53) % 128}" r="1" fill="#fff" opacity="0.35"/>`;
  const GLASS = tex('Acrylic', await drawing(sg + '</svg>', 256, 128));
  const SIGN = tex('Sign', await labelTexture([{ text: '상담 안내', size: 50, color: '#4f7f78' }, { text: '번호표를 받아 주세요', size: 24, color: '#8b7d70' }], { width: 340, height: 130, border: '#7fb0a8', out: [256, 98] }));
  const TABS = look.tabs.map(() => null);
  for (let i = 0; i < look.tabs.length; i++) TABS[i] = tex('Tab' + i, await labelTexture([{ text: look.tabs[i], size: 40, color: '#5d5144' }], { width: 220, height: 90, border: hex(look.frame, 0.85), radius: 12, out: [128, 52] }));
  const DARKSTEEL = col('DarkSteel', PALETTE.steel, 0.66), BRASS = col('Brass', PALETTE.brass), DARK = col('Dark', [84, 78, 74]), RUBBER = col('Rubber', [80, 80, 82]), WHITE = col('White', PALETTE.white), CREAM = col('Cream', PALETTE.cream);
  const ACC = col('Accent', look.accent), ACC2 = col('Accent2', look.accent, 0.82), RED = col('Red', [226, 130, 124]), BLUE = col('Blue', PALETTE.sky, 0.95), LILAC = col('Lilac', PALETTE.lilac, 0.95), PAPER = col('Paper', [250, 247, 238]), PEN = col('PenBlue', PALETTE.navy, 1.1), SAGE = col('Sage', PALETTE.sage, 0.9);

  // ---- top with edge banding, cable grommet and cord
  const to = { seg: 1, res: 0.3, uv: 0.9 };
  bx(TOP, [-hx, hx], [ty0, CT], [zb, zf], 0.008, to);
  bx(EDGE, [-hx + 0.004, hx - 0.004], [ty0 + 0.006, CT - 0.006], [zf - 0.0, zf + 0.0015], 0.002, { uv: 0.3, res: 0.4 }); // front edge band
  const gx = hx - 0.16, gz = zb + 0.06;
  cylinder(DARKSTEEL, gx, CT + 0.0015, gz, 0.032, 0.003, { seg: 14, res: 1 }); cylinder(DARK, gx, CT + 0.0035, gz, 0.022, 0.002, { seg: 12, res: 1 });
  bx(WHITE, [gx - 0.012, gx + 0.03], [CT + 0.0, CT + 0.004], [gz - 0.008, gz + 0.008], 0.002); // (flat cord on the desk)
  // ---- screen: frame bars, frosted acrylic, two T feet, clip tabs
  const sx0 = -scrW / 2, sx1 = scrW / 2, fb = 0.028;
  bx(GLASS, [sx0 + fb, sx1 - fb], [gapY + 0.02, H - fb], [sz - 0.006, sz + 0.006], 0.002, { uv: 1 });
  grid(GLASS, 0, (gapY + 0.02 + H - fb) / 2, sz + 0.0075, scrW - 2 * fb, H - fb - gapY - 0.02, '+z', 12, 4);
  grid(GLASS, 0, (gapY + 0.02 + H - fb) / 2, sz - 0.0075, scrW - 2 * fb, H - fb - gapY - 0.02, '-z', 12, 4);
  for (const [X, Y] of [[[sx0, sx1], [H - fb, H]], [[sx0, sx1], [gapY, gapY + fb]], [[sx0, sx0 + fb], [gapY, H]], [[sx1 - fb, sx1], [gapY, H]]]) bx(FRAME, X, Y, [sz - 0.012, sz + 0.012], 0.01, { uv: 0.4, res: 0.4 });
  for (const s of [-1, 1]) { bx(FRAME, [s * (scrW / 2 - 0.06) - 0.04, s * (scrW / 2 - 0.06) + 0.04], [CT, CT + 0.03], [sz - 0.07, sz + 0.07], 0.008, { uv: 0.4 }); bx(FRAME, [s * (scrW / 2 - 0.06) - 0.014, s * (scrW / 2 - 0.06) + 0.014], [CT + 0.03, gapY + 0.03], [sz - 0.012, sz + 0.012], 0.006, { uv: 0.4 }); for (const dz of [-0.045, 0.045]) cylinder(BRASS, s * (scrW / 2 - 0.06) + 0.025, CT + 0.0335, sz + dz, 0.006, 0.0035, { seg: 6, res: 1 }); }
  // a pass-through shelf lip at the gap
  bx(FRAME, [-0.35, 0.35], [CT, CT + 0.012], [sz - 0.07, sz + 0.07], 0.004, { uv: 0.4 }); decal(SIGN, 0, (gapY + H) / 2 + 0.05, sz + 0.0135, 0.26, 0.099, '+z');
  for (let i = 0; i < look.tabs.length; i++) { // clip-on name tabs hanging on the top bar
    const n = look.tabs.length, x = (-0.3 + (0.6 * (i + 0.5)) / n) * (n === 3 ? 1.1 : 1);
    bx(DARKSTEEL, [x - 0.07, x + 0.07], [H - 0.002, H + 0.008], [sz - 0.004, sz + 0.004], 0.002); // spring clip
    bx(CREAM, [x - 0.06, x + 0.06], [H - 0.075, H - 0.028], [sz + 0.0125, sz + 0.0145], 0.004); decal(TABS[i], x, H - 0.0515, sz + 0.0152, 0.116, 0.046, '+z');
    bx(DARKSTEEL, [x - 0.0045, x + 0.0045], [H - 0.03, H - 0.026], [sz + 0.0125, sz + 0.0165], 0.001);
  }
  // ---- on the desk (visitor side)
  const fz = zf - 0.13, L = -hx + 0.28, R = hx - 0.3, tent = () => { // table tent: two leaning cards
    for (const s of [-1, 1]) { const c = bx(CREAM, [-0.1, 0.1], [0.0, 0.12], [-0.004, 0.004], 0.004); transform(c, { rotX: s * 12, about: [0, 0, 0], move: [0, 0, 0] }); }
  };
  const note = (x, z, ry) => { const n = bx(PAPER, [x - 0.07, x + 0.07], [CT, CT + 0.012], [z - 0.1, z + 0.1], 0.002); bx(ACC, [x - 0.07, x + 0.07], [CT + 0.012, CT + 0.016], [z - 0.1, z - 0.095], 0.001); transform(n, { rotY: ry, about: [x, CT, z] }); const p = cylinder(PEN, x + 0.12, CT + 0.005, z, 0.0045, 0.14, { axis: 'z', seg: 6, res: 1 }); transform(p, { rotY: ry + 8, about: [x, CT, z] }); };
  const cup = (x, z) => { cylinder(ACC2, x, CT + 0.045, z, 0.04, 0.09, { seg: 12, bevel: 0.006, res: 1 }); for (const [dx, dz, rz, c] of [[-0.012, 0, 10, RED], [0.012, 0.006, -8, PEN], [0, -0.012, 4, SAGE]]) { const p = cylinder(c, x + dx, CT + 0.12, z + dz, 0.004, 0.11, { seg: 6, res: 1 }); transform(p, { rotZ: rz, about: [x + dx, CT + 0.07, z + dz] }); } };
  const bell = (x, z) => { cylinder(DARKSTEEL, x, CT + 0.008, z, 0.05, 0.016, { seg: 14, bevel: 0.004, res: 1 }); cylinder(BRASS, x, CT + 0.03, z, 0.04, 0.03, { seg: 14, bevel: 0.01, res: 1 }); cylinder(BRASS, x, CT + 0.052, z, 0.008, 0.012, { seg: 8, bevel: 0.003, res: 1 }); };
  const tissue = (x, z) => { roundedBox(BLUE, x, CT + 0.05, z, 0.24, 0.1, 0.12, 0.02, { seg: 1, res: 0.3 }); bx(DARK, [x - 0.07, x + 0.07], [CT + 0.099, CT + 0.101], [z - 0.012, z + 0.012], 0.001); const t = bx(WHITE, [x - 0.05, x + 0.05], [CT + 0.098, CT + 0.14], [z - 0.002, z + 0.002], 0.001); transform(t, { rotZ: 6, about: [x, CT + 0.098, z] }); };
  const sanit = (x, z) => { cylinder(WHITE, x, CT + 0.07, z, 0.035, 0.14, { seg: 12, bevel: 0.01, res: 1 }); cylinder(ACC2, x, CT + 0.15, z, 0.012, 0.03, { seg: 8, res: 1 }); cylinder(ACC2, x, CT + 0.167, z + 0.012, 0.006, 0.03, { axis: 'z', seg: 6, res: 1 }); decal(SIGN, x, CT + 0.07, z + 0.0355, 0.04, 0.03, '+z'); };
  const ticket = (x, z) => { roundedBox(ACC, x, CT + 0.07, z, 0.15, 0.14, 0.12, 0.015, { seg: 1, res: 0.3 }); bx(DARK, [x - 0.045, x + 0.045], [CT + 0.115, CT + 0.125], [z + 0.058, z + 0.062], 0.003); bx(PAPER, [x - 0.04, x + 0.04], [CT + 0.14, CT + 0.17], [z + 0.0, z + 0.004], 0.001); bx(PAPER, [x - 0.036, x + 0.036], [CT + 0.075, CT + 0.118], [z + 0.058, z + 0.0605], 0.001); cylinder(RED, x + 0.05, CT + 0.142, z + 0.02, 0.012, 0.006, { seg: 8, res: 1 }); };
  const board = (x, z, ry) => { const b = bx(WOODB(), [x - 0.12, x + 0.12], [CT, CT + 0.012], [z - 0.17, z + 0.17], 0.004, { uv: 0.4 }); bx(PAPER, [x - 0.1, x + 0.1], [CT + 0.012, CT + 0.014], [z - 0.14, z + 0.15], 0.001); bx(DARKSTEEL, [x - 0.04, x + 0.04], [CT + 0.012, CT + 0.022], [z - 0.17, z - 0.145], 0.003); transform(b, { rotY: ry, about: [x, CT, z] }); };
  function WOODB() { return EDGE; }
  // the table tent (a folded A-frame card with the sign)
  const tx = v === 1 ? -0.2 : 0.0, tzp = fz - 0.02;
  for (const s of [-1, 1]) { const c = bx(CREAM, [tx - 0.12, tx + 0.12], [CT + 0.0, CT + 0.13], [tzp - 0.003, tzp + 0.003], 0.003); transform(c, { rotX: s * 14, about: [tx, CT, tzp] }); }
  const tc = decal(SIGN, tx, CT + 0.065, tzp + 0.0057 + 0.0, 0.2, 0.0765, '+z'); transform(tc, { rotX: -14, about: [tx, CT, tzp] }); transform(tc, { move: [0, 0, 0.0] });
  if (v === 0) { bell(R, fz - 0.05); cup(L, fz - 0.1); note(-0.38, fz - 0.05, -8); }
  else if (v === 1) { ticket(0.28, fz - 0.07); tissue(R - 0.05, fz - 0.1); sanit(L + 0.05, fz - 0.1); }
  else { cup(L, fz - 0.08); bell(R - 0.15, fz - 0.05); board(-0.1, fz - 0.14, 6); tissue(R + 0.06, fz - 0.14); }
  // ---- frame under the desk
  const lo = { uv: 0.5, res: 0.3 };
  if (v === 0) {
    const lx = hx - 0.07, lz = D / 2 - 0.06, t = 0.045;
    for (const sx of [-1, 1]) for (const s2 of [-1, 1]) { bx(FRAME, [sx * lx - t / 2, sx * lx + t / 2], [0.02, ty0], [s2 * lz - t / 2, s2 * lz + t / 2], 0.008, lo); cylinder(RUBBER, sx * lx, 0.01, s2 * lz, 0.03, 0.02, { seg: 10, bevel: 0.004, res: 1 }); }
    for (const s2 of [-1, 1]) bx(FRAME, [-lx, lx], [ty0 - 0.07, ty0], [s2 * lz - 0.012, s2 * lz + 0.012], 0.005, lo);
    for (const sx of [-1, 1]) bx(FRAME, [sx * lx - 0.012, sx * lx + 0.012], [ty0 - 0.07, ty0], [-lz, lz], 0.005, lo);
    // drawer unit hanging under the right side: three drawers with a lock
    const ux = hx - 0.3, uw = 0.4, uz = (zb + zf) / 2;
    roundedBox(TOP, ux, ty0 - 0.2, uz, uw, 0.4 - 0.0, 0.5, 0.01, { seg: 1, res: 0.3, uv: 0.8 }); // (carcass block)
    const dz = uz + 0.25 + 0.0;
    for (let i = 0; i < 3; i++) { const y = ty0 - 0.375 + i * 0.13; roundedBox(FRAME, ux, y + 0.06, dz - 0.004, uw - 0.03, 0.118, 0.014, 0.006, { seg: 1, res: 0.3, uv: 0.5 }); bx(STEEL, [ux - 0.08, ux + 0.08], [y + 0.095, y + 0.108], [dz + 0.003, dz + 0.02], 0.005); }
    cylinder(BRASS, ux + 0.14, ty0 - 0.092, dz + 0.004, 0.009, 0.004, { axis: 'z', seg: 8, res: 1 }); bx(DARK, [ux + 0.1385, ux + 0.1415], [ty0 - 0.097, ty0 - 0.087], [dz + 0.006, dz + 0.007], 0.0005);
    bx(FRAME, [-lx, ux - uw / 2], [0.18, 0.2], [-lz, -lz + 0.04], 0.004, lo); // a low rail at the back
  } else if (v === 1) {
    const sd = D - 0.1;
    for (const sx of [-1, 1]) { roundedBox(FRAME, sx * (hx - 0.1), (0.02 + ty0) / 2, 0, 0.04, ty0 - 0.02, sd, 0.01, { seg: 1, res: 0.25, uv: 0.5 }); for (const s2 of [-1, 1]) cylinder(RUBBER, sx * (hx - 0.1), 0.01, s2 * (sd / 2 - 0.05), 0.026, 0.02, { seg: 10, bevel: 0.003, res: 1 }); }
    roundedBox(FRAME, 0, ty0 - 0.2, zf - 0.1, W - 0.2, 0.4, 0.02, 0.008, { seg: 1, res: 0.3, uv: 0.5 }); // modesty panel
    const LG = tex('Logo', await labelTexture([{ text: '도란도란 상담실', size: 40, color: '#8a4f5a' }], { width: 340, height: 80, border: '#e0a0aa', out: [256, 60] }));
    decal(LG, 0, ty0 - 0.2, zf - 0.0895, 0.4, 0.094, '+z');
    for (const s2 of [-1, 1]) for (const dxx of [-0.3, 0.3]) cylinder(BRASS, s2 * 0.0 + dxx * 1.4, ty0 - 0.34, zf - 0.088, 0.006, 0.003, { axis: 'z', seg: 6, res: 1 });
  } else {
    const lx = hx - 0.08, lz = D / 2 - 0.06;
    for (const sx of [-1, 1]) for (const s2 of [-1, 1]) { cylinder(FRAME, sx * lx, (0.02 + ty0) / 2, s2 * lz, 0.024, ty0 - 0.02, { seg: 10, res: 1 }); cylinder(RUBBER, sx * lx, 0.01, s2 * lz, 0.03, 0.02, { seg: 10, bevel: 0.004, res: 1 }); cylinder(STEEL, sx * lx, 0.22, s2 * lz, 0.03, 0.02, { seg: 10, res: 1 }); }
    for (const sx of [-1, 1]) cylinder(FRAME, sx * lx, 0.22, 0, 0.015, 2 * lz, { axis: 'z', seg: 8, res: 2 });
    cylinder(FRAME, 0, 0.22, -lz, 0.015, 2 * lx, { axis: 'x', seg: 8, res: 2 });
    for (const s2 of [-1, 1]) bx(FRAME, [-lx, lx], [ty0 - 0.06, ty0], [s2 * lz - 0.012, s2 * lz + 0.012], 0.005, lo); for (const sx of [-1, 1]) bx(FRAME, [sx * lx - 0.012, sx * lx + 0.012], [ty0 - 0.06, ty0], [-lz, lz], 0.005, lo);
    for (let i = 0; i < 5; i++) bx(i % 2 ? EDGE : TOP, [-lx + 0.02 + i * ((2 * lx - 0.04) / 5) + 0.003, -lx + 0.02 + (i + 1) * ((2 * lx - 0.04) / 5) - 0.003], [0.242, 0.264], [-lz, lz], 0.004, lo);
    for (let i = 0; i < 3; i++) roundedBox(i === 0 ? ACC : i === 1 ? LILAC : BLUE, -0.3 + i * 0.0, 0.264 + 0.02 + i * 0.04, -0.02, 0.34 - i * 0.04, 0.036, 0.26, 0.008, { seg: 1, res: 0.3 }); // stacked paper trays
    cylinder(ACC2, 0.4, 0.38, 0.05, 0.09, 0.26, { seg: 14, bevel: 0.01, res: 1 }); cylinder(DARK, 0.4, 0.515, 0.05, 0.07, 0.004, { seg: 12, res: 1 }); // a waste basket
  }
  return { materials, textures, bake: { strength: 0.5 } };
}
