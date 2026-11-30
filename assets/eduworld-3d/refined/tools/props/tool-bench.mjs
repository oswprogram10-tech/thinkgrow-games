// Tool-wall bench (공구 벽 결합 작업대): a work bench with a perforated tool wall (pegboard in a wooden frame, a painted outline behind
// every tool) at the back. On the wall: hooks with a hammer, a hand saw, pliers, four spanners, a screwdriver rack, a level, a tape
// measure, a clamp, gloves, a safety sign and a power strip; on the ledge: labelled part bins and tins; on the bench: goggles, a
// pencil, wood blocks, screws and shavings; below: a frame (legs, slab sides or tubes) with a shelf. Front is +z, the wall at the back.
// Variants: 0 mint legs + oak top + sky wall; 1 blush slab sides + birch top + butter wall; 2 sky tube frame + pine top + mint wall.
import { roundedBox, cylinder, decal, transform, allParts } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1];
const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
const bx = (m, X, Y, Z, r = 0.006, o = {}) => { const [x0, x1] = [...X].sort((a, b) => a - b), [y0, y1] = [...Y].sort((a, b) => a - b), [z0, z1] = [...Z].sort((a, b) => a - b); return roundedBox(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, { seg: 1, res: 1, ...o }); };
const boundsOf = (P) => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); } for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; } return { min, max }; };
const push = (material, positions, normals, uvs, indices, decalLike = false) => { const part = { material, positions, normals, uvs, indices, box: boundsOf(positions) }; if (decalLike) part.decal = true; allParts().push(part); return part; };

/** A decal split into nx x ny cells, so the baked shade is sampled across it (a 4-corner decal takes its shade from its corners only). */
function grid(material, cx, cy, cz, w, h, facing, nx, ny) {
  const F = { '+z': { r: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] }, '-z': { r: [-1, 0, 0], u: [0, 1, 0], n: [0, 0, -1] } }[facing], P = [], N = [], U = [], I = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = (i / nx - 0.5) * w, b = (j / ny - 0.5) * h; P.push(...[0, 1, 2].map((k) => [cx, cy, cz][k] + F.r[k] * a + F.u[k] * b)); N.push(...F.n); U.push(i / nx, 1 - j / ny); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; I.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, decal: true }; part.box = boundsOf(P); allParts().push(part); return part;
}
/** A flat two-sided polygon standing in the x-y plane (outline [x, y]), centred (cx, cy, cz); faces +z on its first side. */
function flatV(material, outline, cx, cy, cz) {
  const n = outline.length, P = [], N = [], U = [], I = [], area = outline.reduce((s, [x, y], i) => s + x * outline[(i + 1) % n][1] - outline[(i + 1) % n][0] * y, 0);
  for (const side of [1, -1]) { const base = P.length / 3; P.push(cx, cy, cz); N.push(0, 0, side); U.push(0.5, 0.5); for (const [x, y] of outline) { P.push(cx + x, cy + y, cz); N.push(0, 0, side); U.push(0.5, 0.5); } for (let i = 0; i < n; i++) { const a = base + 1 + i, b = base + 1 + ((i + 1) % n); I.push(...((side > 0) === (area > 0) ? [base, a, b] : [base, b, a])); } }
  return push(material, P, N, U, I, true);
}
/** A flat two-sided polygon lying on a surface (outline in x, z). */
function flatH(material, outline, cx, cy, cz) {
  const n = outline.length, P = [], N = [], U = [], I = [], area = outline.reduce((s, [x, z], i) => s + x * outline[(i + 1) % n][1] - outline[(i + 1) % n][0] * z, 0);
  for (const side of [1, -1]) { const base = P.length / 3; P.push(cx, cy, cz); N.push(0, side, 0); U.push(0.5, 0.5); for (const [x, z] of outline) { P.push(cx + x, cy, cz + z); N.push(0, side, 0); U.push(0.5, 0.5); } for (let i = 0; i < n; i++) { const a = base + 1 + i, b = base + 1 + ((i + 1) % n); I.push(...((side > 0) === (area < 0) ? [base, a, b] : [base, b, a])); } }
  return push(material, P, N, U, I, true);
}
const sawOutline = (len, w) => [[-len / 2, w / 2], [len / 2, w * 0.2], [len / 2, -w / 2], ...Array.from({ length: 13 }, (_, i) => [len / 2 - (len * (i + 1)) / 13, -w / 2 - (i % 2 ? 0.007 : 0)]), [-len / 2, -w / 2]];

const LOOKS = [
  { wood: 'oak', frame: PALETTE.mint, board: PALETTE.sky, accent: PALETTE.peach, bin: [PALETTE.butter, PALETTE.blush, PALETTE.lilac] },
  { wood: 'birch', frame: PALETTE.blush, board: PALETTE.butter, accent: PALETTE.sky, bin: [PALETTE.mint, PALETTE.sky, PALETTE.peach] },
  { wood: 'pine', frame: PALETTE.sky, board: PALETTE.mint, accent: PALETTE.blush, bin: [PALETTE.lilac, PALETTE.butter, PALETTE.sage] },
];

export default async function make({ w: W, d: D, h: H, variant }) {
  const v = variant % 3, look = LOOKS[v];
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: rgb(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  const zb = -D / 2, zf = D / 2, hx = W / 2, CT = 0.82, ty0 = CT - 0.04, wz = zb + 0.2, zbf = wz + 0.015, boardY0 = CT + 0.075, boardH = H - boardY0, bw = W - 0.06, sc = W / 1.8;
  const TOP = tex('Top', await woodTexture(look.wood, { size: 256, seed: 5 + v }));
  const FRAME = tex('Frame', await paintTexture(look.frame, { seed: 111 + v, chips: 0.94, size: 256 }));
  const WOODW = tex('Wood', await woodTexture(v === 1 ? 'oak' : 'birch', { size: 192, seed: 14 + v }));
  const STEEL = tex('Steel', await metalTexture(PALETTE.steel));
  // pegboard: a field of holes and a painted outline behind each tool (positions computed below)
  const PX = 512, PY = Math.round((512 * boardH) / bw), ppm = PX / bw;
  const slots = {
    level: [-0.38, 1.385, 0.58, 0.07], tape: [0.12, 1.395, 0.12, 0.1], clamp: [0.45, 1.385, 0.32, 0.1], hammer: [-0.72, 1.28, 0.12, 0.3], saw: [-0.5, 1.28, 0.1, 0.32], pliers: [-0.27, 1.28, 0.08, 0.2],
    spanners: [0.02, 1.28, 0.3, 0.28], rack: [0.5, 1.28, 0.26, 0.2], gloves: [0.77, 1.28, 0.14, 0.15], goggles: [0.72, 1.39, 0.14, 0.07],
  };
  const flip = v === 1 ? -1 : 1;
  const at = (k) => { const [x, y, w, h] = slots[k]; return [x * sc * flip, y + (v === 2 ? -0.02 : 0), w, h]; };
  let pg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PY}"><rect width="${PX}" height="${PY}" fill="${hex(look.board, 1.02)}"/>`;
  for (let r = 0; r < Math.floor(boardH / 0.03); r++) for (let c = 0; c < Math.floor(bw / 0.03); c++) pg += `<circle cx="${(c + 0.5) * 0.03 * ppm}" cy="${(r + 0.5) * 0.03 * ppm}" r="1.7" fill="${hex(look.board, 0.78)}"/>`;
  const toPx = (x, y, w, h) => [(x + bw / 2) * ppm - (w * ppm) / 2, (H - y) * ppm - 4, w * ppm, h * ppm + 6];
  for (const k of Object.keys(slots)) { const [x, y, w, h] = at(k), [px, py, pw, ph] = toPx(x, y, w, h); pg += `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="8" fill="none" stroke="#fffdf4" stroke-width="2.5" stroke-dasharray="7 5" opacity="0.85"/>`; }
  const PEG = tex('PegPanel', await drawing(pg + '</svg>', PX, PY));
  const PLATE = tex('Plate', await labelTexture([{ text: '공구는 제자리에!', size: 38, color: '#6a5b48' }], { width: 340, height: 70, border: '#d6a98a', out: [256, 54] }));
  const SAFE = tex('Safety', await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="96"><rect width="128" height="96" rx="12" fill="${hex(PALETTE.butter)}"/><rect x="5" y="5" width="118" height="86" rx="9" fill="none" stroke="#c0605a" stroke-width="4"/><path d="M34 54a30 24 0 0 1 60 0z" fill="#e7a3a3" stroke="#8b4f4a" stroke-width="3"/><rect x="28" y="54" width="72" height="9" rx="4" fill="#e7a3a3" stroke="#8b4f4a" stroke-width="3"/><text x="64" y="84" font-family="WenQuanYi Zen Hei" font-size="16" fill="#8b4f4a" text-anchor="middle">안전모 착용</text></svg>`, 128, 96));
  const BINL = [await labelTexture([{ text: '못', size: 56, color: '#5d5144' }], { width: 130, height: 80, border: '#c9a77c', out: [64, 40] }), await labelTexture([{ text: '나사', size: 50, color: '#5d5144' }], { width: 130, height: 80, border: '#a9c0d0', out: [64, 40] }), await labelTexture([{ text: '볼트', size: 50, color: '#5d5144' }], { width: 130, height: 80, border: '#e0a0aa', out: [64, 40] })].map((t, i) => tex('BinLabel' + i, t));
  const DARKSTEEL = col('DarkSteel', PALETTE.steel, 0.66), BRASS = col('Brass', PALETTE.brass), DARK = col('Dark', [84, 78, 74]), RUBBER = col('Rubber', [80, 80, 82]), WHITE = col('White', PALETTE.white), CREAM = col('Cream', PALETTE.cream);
  const HANDLE = col('Handle', PALETTE.sand, 0.9), ACC = col('Accent', look.accent), ACC2 = col('Accent2', look.accent, 0.82), RED = col('Red', [226, 130, 124]), YEL = col('Yellow', PALETTE.butter, 0.98), BLUEH = col('BlueHandle', PALETTE.sky, 0.95), GLASS = col('Glass', [226, 238, 244]), SAGE = col('Sage', PALETTE.sage, 0.9), BLK = col('Black', [96, 92, 90]);
  const SHAV = col('Shaving', [238, 220, 184]), GLOVE = col('Glove', PALETTE.sand, 0.98), LILAC = col('Lilac', PALETTE.lilac, 0.95);
  const BINS = look.bin.map((c, i) => col('Bin' + i, c, 0.97));

  // ---- bench top (two strips) with a front lip, back posts for the wall
  const to = { seg: 1, res: 0.3, uv: 0.9 };
  bx(TOP, [-hx, hx], [ty0, CT], [zb, zb + (D / 2) - 0.0015], 0.006, to); bx(TOP, [-hx, hx], [ty0, CT], [zb + D / 2 + 0.0015, zf], 0.006, to);
  // ---- wall: wooden frame round a perforated panel, posts behind, a ledge in front
  const wy = boardY0 + boardH / 2;
  bx(WOODW, [-bw / 2, bw / 2], [boardY0, H], [wz - 0.012, wz + 0.012], 0.004, { uv: 0.5 });
  grid(PEG, 0, (boardY0 + H) / 2, wz + 0.0128, bw, boardH, '+z', 24, 6);
  const fw = 0.03;
  for (const [X, Y] of [[[-bw / 2 - 0.0, bw / 2 + 0.0], [H - fw, H]], [[-bw / 2, bw / 2], [boardY0, boardY0 + fw]], [[-bw / 2, -bw / 2 + fw], [boardY0, H]], [[bw / 2 - fw, bw / 2], [boardY0, H]]]) bx(WOODW, X, Y, [wz - 0.015, wz + 0.016], 0.005, { uv: 0.5, res: 0.4 });
  for (const s of [-1, 1]) bx(WOODW, [s * (hx - 0.02) - 0.02, s * (hx - 0.02) + 0.02], [CT, H - 0.01], [wz - 0.05, wz - 0.012], 0.006, { uv: 0.5, res: 0.4 }); // posts behind the board
  for (const y of [boardY0 + 0.12, H - 0.15]) bx(WOODW, [-bw / 2 + fw, bw / 2 - fw], [y - 0.025, y + 0.025], [wz - 0.04, wz - 0.012], 0.005, { uv: 0.5, res: 0.4 }); // cross braces on the back
  bx(WOODW, [-hx + 0.015, hx - 0.015], [boardY0 - 0.012, boardY0 + 0.0], [wz + 0.0, wz + 0.115], 0.006, { uv: 0.5, res: 0.4 }); // ledge
  bx(WOODW, [-hx + 0.015, hx - 0.015], [boardY0, boardY0 + 0.03], [wz + 0.108, wz + 0.118], 0.004, { uv: 0.5, res: 0.4 }); // front lip
  decal(PLATE, 0.2 * sc * flip, boardY0 + 0.012, wz + 0.1192, 0.3, 0.0234, '+z');
  decal(PLATE, 0, (boardY0 + H) / 2, wz - 0.0128 - 0.0006, 0.3, 0.056, '-z'); // a label on the back of the wall
  // ---- hooks and tools on the wall
  const zt = zbf + 0.03; // tool plane
  const hook = (x, y) => { cylinder(STEEL, x, y, zbf + 0.016, 0.0028, 0.032, { axis: 'z', seg: 5, caps: false, res: 1 }); cylinder(STEEL, x, y + 0.006, zbf + 0.031, 0.0028, 0.016, { seg: 5, caps: false, res: 1 }); };
  { // level
    const [x, y] = at('level'); const L = 0.55;
    hook(x - 0.2, y - 0.03); hook(x + 0.2, y - 0.03);
    bx(YEL, [x - L / 2, x + L / 2], [y - 0.06, y - 0.012], [zt - 0.01, zt + 0.012], 0.006); bx(DARK, [x - 0.03, x + 0.03], [y - 0.045, y - 0.027], [zt + 0.011, zt + 0.014], 0.003); cylinder(GLASS, x + 0.1, y - 0.036, zt + 0.0125, 0.012, 0.003, { axis: 'z', seg: 8, res: 1 }); cylinder(GLASS, x - 0.18, y - 0.036, zt + 0.0125, 0.012, 0.003, { axis: 'z', seg: 8, res: 1 });
    bx(DARKSTEEL, [x - L / 2 - 0.005, x - L / 2 + 0.012], [y - 0.06, y - 0.012], [zt - 0.011, zt + 0.013], 0.003); bx(DARKSTEEL, [x + L / 2 - 0.012, x + L / 2 + 0.005], [y - 0.06, y - 0.012], [zt - 0.011, zt + 0.013], 0.003);
  }
  { // tape measure
    const [x, y] = at('tape'); hook(x, y - 0.012);
    cylinder(YEL, x, y - 0.055, zt, 0.05, 0.04, { axis: 'z', seg: 14, bevel: 0.008, res: 1 }); cylinder(DARKSTEEL, x, y - 0.055, zt + 0.02, 0.018, 0.004, { axis: 'z', seg: 10, res: 1 }); bx(BLK, [x + 0.03, x + 0.07], [y - 0.1, y - 0.085], [zt - 0.012, zt + 0.014], 0.004); bx(STEEL, [x + 0.07, x + 0.11], [y - 0.1, y - 0.095], [zt - 0.005, zt + 0.005], 0.001);
  }
  { // F-clamp
    const [x, y] = at('clamp'); hook(x - 0.1, y - 0.02); hook(x + 0.1, y - 0.02);
    bx(STEEL, [x - 0.15, x + 0.15], [y - 0.045, y - 0.033], [zt - 0.007, zt + 0.007], 0.003); bx(ACC2, [x - 0.15, x - 0.135], [y - 0.1, y - 0.033], [zt - 0.012, zt + 0.012], 0.004); bx(ACC2, [x + 0.07, x + 0.085], [y - 0.09, y - 0.033], [zt - 0.012, zt + 0.012], 0.004); cylinder(HANDLE, x + 0.115, y - 0.078, zt, 0.008, 0.045, { axis: 'x', seg: 6, res: 1 }); cylinder(STEEL, x + 0.0775, y - 0.0845, zt, 0.0055, 0.01, { axis: 'x', seg: 6, res: 1 });
  }
  { // hammer: head up, claw side, wooden handle
    const [x, y] = at('hammer'); hook(x, y - 0.03);
    bx(DARKSTEEL, [x - 0.045, x + 0.04], [y - 0.05, y - 0.012], [zt - 0.013, zt + 0.013], 0.005); bx(DARKSTEEL, [x - 0.075, x - 0.045], [y - 0.045, y - 0.025], [zt - 0.006, zt + 0.006], 0.003); bx(STEEL, [x + 0.04, x + 0.052], [y - 0.05, y - 0.012], [zt - 0.012, zt + 0.012], 0.003);
    cylinder(HANDLE, x, y - 0.17, zt, 0.0115, 0.25, { seg: 8, res: 1 }); cylinder(ACC, x, y - 0.255, zt, 0.0135, 0.1, { seg: 8, bevel: 0.004, res: 1 });
  }
  { // hand saw: toothed blade and a wooden handle
    const [x, y] = at('saw'); hook(x - 0.04, y - 0.03);
    const sw = flatV(STEEL, sawOutline(0.25, 0.065), x, y - 0.18, zt); transform(sw, { rotZ: 90, about: [x, y - 0.18, zt] });
    const hnd = bx(HANDLE, [x - 0.05, x + 0.05], [y - 0.07, y + 0.0], [zt - 0.012, zt + 0.012], 0.012); bx(DARK, [x - 0.013, x + 0.013], [y - 0.05, y - 0.022], [zt - 0.013, zt + 0.013], 0.005);
    bx(BRASS, [x - 0.045, x - 0.03], [y - 0.082, y - 0.07], [zt - 0.012, zt + 0.014], 0.002);
  }
  { // pliers
    const [x, y] = at('pliers'); hook(x, y - 0.02);
    bx(DARKSTEEL, [x - 0.028, x + 0.028], [y - 0.075, y - 0.03], [zt - 0.011, zt + 0.011], 0.006); cylinder(BRASS, x, y - 0.075, zt + 0.012, 0.007, 0.004, { axis: 'z', seg: 8, res: 1 });
    for (const s of [-1, 1]) { const h = bx(ACC2, [x + s * 0.018 - 0.011, x + s * 0.018 + 0.011], [y - 0.2, y - 0.075], [zt - 0.011, zt + 0.011], 0.006); transform(h, { rotZ: s * 6, about: [x, y - 0.075, zt] }); }
  }
  { // four spanners of growing size, hung from one hook each
    const [x, y] = at('spanners');
    for (let i = 0; i < 4; i++) { const sx = x - 0.12 + i * 0.08, L = 0.12 + i * 0.045, r = 0.017 + i * 0.002; hook(sx, y - 0.022); bx(STEEL, [sx - 0.0085, sx + 0.0085], [y - 0.03 - L, y - 0.03], [zt - 0.005, zt + 0.005], 0.003); cylinder(STEEL, sx, y - 0.03, zt, r, 0.01, { axis: 'z', seg: 10, bevel: 0.002, res: 1 }); cylinder(DARK, sx, y - 0.03, zt + 0.006, r * 0.5, 0.0025, { axis: 'z', seg: 6, res: 1 }); cylinder(STEEL, sx, y - 0.03 - L, zt, r * 0.9, 0.01, { axis: 'z', seg: 10, bevel: 0.002, res: 1 }); }
  }
  { // screwdriver rack: a rail with five screwdrivers standing through it
    const [x, y] = at('rack'); hook(x - 0.1, y - 0.02); hook(x + 0.1, y - 0.02);
    bx(WOODW, [x - 0.13, x + 0.13], [y - 0.075, y - 0.045], [zt - 0.018, zt + 0.022], 0.005, { uv: 0.4 });
    for (let i = 0; i < 5; i++) { const sx = x - 0.1 + i * 0.05; cylinder(DARK, sx, y - 0.0449, zt + 0.0, 0.0065, 0.0012, { seg: 6, res: 1 }); cylinder([ACC, BLUEH, RED, YEL, SAGE][i], sx, y - 0.0, zt, 0.0125, 0.085, { seg: 8, bevel: 0.004, res: 1 }); cylinder(STEEL, sx, y - 0.11, zt, 0.0045, 0.12, { seg: 6, caps: false, res: 1 }); }
  }
  { // work gloves
    const [x, y] = at('gloves'); hook(x, y - 0.02);
    for (const s of [-1, 1]) { const g = roundedBox(GLOVE, x + s * 0.03, y - 0.1, zt, 0.05, 0.1, 0.02, 0.012, { seg: 1, res: 1 }); transform(g, { rotZ: s * 5, about: [x, y - 0.03, zt] }); const c = roundedBox(ACC, x + s * 0.029, y - 0.04, zt, 0.056, 0.03, 0.024, 0.01, { seg: 1, res: 1 }); transform(c, { rotZ: s * 5, about: [x, y - 0.03, zt] }); const th = roundedBox(GLOVE, x + s * 0.062, y - 0.095, zt, 0.022, 0.05, 0.018, 0.009, { seg: 1, res: 1 }); transform(th, { rotZ: s * -22, about: [x + s * 0.045, y - 0.07, zt] }); }
  }
  { // safety goggles hung from a hook
    const [x, y] = at('goggles'); hook(x, y - 0.02);
    for (const s of [-1, 1]) cylinder(GLASS, x + s * 0.03, y - 0.06, zt, 0.026, 0.02, { axis: 'z', seg: 10, bevel: 0.004, res: 1 }); bx(YEL, [x - 0.06, x + 0.06], [y - 0.062, y - 0.05], [zt - 0.01, zt + 0.0], 0.004);
  }
  decal(SAFE, (v === 1 ? -0.72 : 0.72) * sc + 0.0, H - 0.02 - 0.09 + 0.0, zbf + 0.0012 + 0.001, 0.2, 0.15, '+z'); // safety sign (corner)
  // power strip on the wall
  const psx = (v === 1 ? 0.3 : -0.78) * sc - 0.0, psy = H - 0.2;
  bx(WHITE, [psx - 0.09, psx + 0.09], [psy - 0.025, psy + 0.025], [zbf, zbf + 0.03], 0.008); for (const s of [-1, 1]) { bx(DARK, [psx + s * 0.04 - 0.012, psx + s * 0.04 + 0.012], [psy - 0.01, psy + 0.01], [zbf + 0.029, zbf + 0.032], 0.002); for (const t of [-1, 1]) cylinder(DARK, psx + s * 0.04 + t * 0.006, psy, zbf + 0.0305, 0.0022, 0.003, { axis: 'z', seg: 4, res: 1 }); }
  bx(RED, [psx + 0.065, psx + 0.085], [psy - 0.012, psy + 0.012], [zbf + 0.029, zbf + 0.034], 0.003);
  // ---- on the ledge: three labelled part bins and tins
  const lx = -0.62 * sc * flip;
  for (let i = 0; i < 3; i++) { const bxx = (v === 1 ? 0.2 : -0.5) * sc + i * 0.2; roundedBox(BINS[i], bxx, boardY0 + 0.036, wz + 0.065, 0.17, 0.06, 0.09, 0.012, { seg: 1, res: 0.3 }); bx(DARK, [bxx - 0.07, bxx + 0.07], [boardY0 + 0.066, boardY0 + 0.0675], [wz + 0.03, wz + 0.095], 0.001); decal(BINL[i], bxx, boardY0 + 0.034, wz + 0.1106, 0.1, 0.032, '+z'); if (i === 0) for (const [dx, dz] of [[-0.03, 0.0], [0.0, 0.01], [0.03, -0.005]]) cylinder(STEEL, bxx + dx, boardY0 + 0.07, wz + 0.065 + dz, 0.0028, 0.012, { seg: 5, res: 1 }); }
  for (let i = 0; i < 2; i++) { const tx = (v === 1 ? -0.55 : 0.62) * sc + i * 0.1; cylinder(STEEL, tx, boardY0 + 0.04, wz + 0.065, 0.04, 0.07, { seg: 12, bevel: 0.004, res: 1 }); cylinder([ACC, LILAC][i], tx, boardY0 + 0.078, wz + 0.065, 0.038, 0.008, { seg: 12, bevel: 0.002, res: 1 }); }
  // ---- on the bench top
  const bz = zf - 0.15, gx = (v === 1 ? 0.5 : -0.5) * sc;
  for (const s of [-1, 1]) cylinder(GLASS, gx + s * 0.03, CT + 0.026, bz, 0.026, 0.044, { axis: 'z', seg: 10, bevel: 0.005, res: 1 }); bx(YEL, [gx - 0.07, gx + 0.07], [CT + 0.015, CT + 0.026], [bz - 0.022, bz - 0.016], 0.004); cylinder(ACC, gx, CT + 0.022, bz - 0.036, 0.05, 0.012, { axis: 'z', seg: 12, res: 1 });
  const pc = cylinder(ACC2, (v === 1 ? -0.4 : 0.4) * sc, CT + 0.006, bz + 0.05, 0.0055, 0.17, { axis: 'x', seg: 6, caps: false, res: 1 }); transform(pc, { rotY: -16, about: [(v === 1 ? -0.4 : 0.4) * sc, CT, bz + 0.05] });
  for (let i = 0; i < 3; i++) { const wx = (v === 1 ? -0.1 : 0.1) * sc + i * 0.09; roundedBox(i % 2 ? TOP : WOODW, wx, CT + 0.022 + (i === 1 ? 0.0 : 0), bz - 0.05 + i * 0.02, 0.07, 0.044, 0.07, 0.006, { seg: 1, res: 0.3, uv: 0.2 }); }
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 6; i++) { const x = (v === 1 ? 0.0 : 0.3) * sc + rnd() * 0.3, z = bz + (rnd() - 0.5) * 0.3, sh = flatH(SHAV, [[-0.03, 0], [-0.008, 0.01], [0.025, 0.008], [0.035, -0.002], [0.008, -0.01]], x, CT + 0.0015, z); transform(sh, { rotY: rnd() * 360, about: [x, CT, z] }); }
  // ---- frame
  const lo = { uv: 0.5, res: 0.3 };
  if (v === 0) {
    const lx2 = hx - 0.08, lz = D / 2 - 0.07, t = 0.05;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { bx(FRAME, [sx * lx2 - t / 2, sx * lx2 + t / 2], [0.012, ty0], [sz * lz - t / 2, sz * lz + t / 2], 0.008, lo); cylinder(RUBBER, sx * lx2, 0.006, sz * lz, 0.03, 0.012, { seg: 10, bevel: 0.003, res: 1 }); }
    for (const sz of [-1, 1]) bx(FRAME, [-lx2, lx2], [ty0 - 0.07, ty0], [sz * lz - 0.012, sz * lz + 0.012], 0.005, lo);
    for (const sx of [-1, 1]) { bx(FRAME, [sx * lx2 - 0.012, sx * lx2 + 0.012], [ty0 - 0.07, ty0], [-lz, lz], 0.005, lo); bx(FRAME, [sx * lx2 - 0.012, sx * lx2 + 0.012], [0.2, 0.235], [-lz, lz], 0.005, lo); }
    bx(WOODW, [-lx2, lx2], [0.2, 0.22], [-lz, lz], 0.005, lo);
    roundedBox(BINS[0], -0.45, 0.3, 0, 0.36, 0.16, 0.28, 0.02, { seg: 1, res: 0.3 }); bx(STEEL, [-0.55, -0.35], [0.38, 0.4], [-0.012, 0.012], 0.004); roundedBox(BINS[2], 0.1, 0.285, 0, 0.3, 0.13, 0.25, 0.02, { seg: 1, res: 0.3 });
  } else if (v === 1) {
    const sd = D - 0.12;
    for (const sx of [-1, 1]) { roundedBox(FRAME, sx * (hx - 0.12), (0.02 + ty0) / 2, 0, 0.04, ty0 - 0.02, sd, 0.01, { seg: 1, res: 0.25, uv: 0.5 }); for (const sz of [-1, 1]) cylinder(RUBBER, sx * (hx - 0.12), 0.01, sz * (sd / 2 - 0.05), 0.026, 0.02, { seg: 10, bevel: 0.003, res: 1 }); }
    bx(FRAME, [-hx + 0.12, hx - 0.12], [ty0 - 0.14, ty0], [zb + 0.05, zb + 0.08], 0.005, lo);
    bx(WOODW, [-hx + 0.1, hx - 0.1], [0.3, 0.322], [zb + 0.1, zf - 0.1], 0.006, { uv: 0.5, res: 0.3 });
    for (let i = 0; i < 3; i++) roundedBox(BINS[i], -0.55 + i * 0.28, 0.4, 0, 0.24, 0.16, 0.3, 0.018, { seg: 1, res: 0.3 }); for (let i = 0; i < 2; i++) cylinder(STEEL, 0.5 + i * 0.16, 0.37, 0, 0.065, 0.1, { seg: 12, bevel: 0.004, res: 1 });
  } else {
    const lx2 = hx - 0.09, lz = D / 2 - 0.07;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cylinder(FRAME, sx * lx2, (0.02 + ty0) / 2, sz * lz, 0.024, ty0 - 0.02, { seg: 10, res: 1 }); cylinder(RUBBER, sx * lx2, 0.01, sz * lz, 0.03, 0.02, { seg: 10, bevel: 0.004, res: 1 }); cylinder(STEEL, sx * lx2, 0.2, sz * lz, 0.03, 0.02, { seg: 10, res: 1 }); }
    for (const sx of [-1, 1]) cylinder(FRAME, sx * lx2, 0.2, 0, 0.015, 2 * lz, { axis: 'z', seg: 8, res: 2 });
    cylinder(FRAME, 0, 0.2, -lz, 0.015, 2 * lx2, { axis: 'x', seg: 8, res: 2 });
    for (const sz of [-1, 1]) bx(FRAME, [-lx2, lx2], [ty0 - 0.06, ty0], [sz * lz - 0.012, sz * lz + 0.012], 0.005, lo); for (const sx of [-1, 1]) bx(FRAME, [sx * lx2 - 0.012, sx * lx2 + 0.012], [ty0 - 0.06, ty0], [-lz, lz], 0.005, lo);
    for (let i = 0; i < 6; i++) bx(i % 2 ? TOP : WOODW, [-lx2 + 0.02 + i * ((2 * lx2 - 0.04) / 6) + 0.003, -lx2 + 0.02 + (i + 1) * ((2 * lx2 - 0.04) / 6) - 0.003], [0.222, 0.246], [-lz, lz], 0.004, lo);
    for (let i = 0; i < 3; i++) roundedBox(BINS[i], -0.5 + i * 0.3, 0.3, 0.0, 0.26, 0.11, 0.24, 0.016, { seg: 1, res: 0.3 });
    for (let i = 0; i < 4; i++) cylinder(i % 2 ? ACC : LILAC, 0.45, 0.258 + i * 0.03, 0.0, 0.09 - i * 0.008, 0.026, { seg: 12, bevel: 0.004, res: 1 }); // stacked paint tins
  }
  return { materials, textures, bake: { strength: 0.5 } };
}
