// Sink lab bench (싱크 실험대): an epoxy-topped steel-frame bench with a real recessed sink bowl (strainer, overflow), a tall swan-neck
// lab tap and three bench valves (water, gas, air), a P-trap and supply hoses under the sink, a raised back rim, a drying peg
// rack with upside-down tubes, and lab things on top (graduated beakers with coloured liquid, Erlenmeyer flasks, a test-tube
// rack, wash bottle, petri dishes, notebook and pencil, goggles, Bunsen burner, soap) plus a name plate and bins/shelf below.
// Front is +z (the student side), the tap, rim and rack are at the back.
// Variants: 0 sky legs with aprons and a stretcher, mint top; 1 sage slab sides with a bin shelf, ivory top; 2 lilac tube frame
// with side stretchers, butter top.
import { roundedBox, cylinder, decal, transform, allParts } from '../kit.mjs';
import { PALETTE, paintTexture, metalTexture, labelTexture, drawing } from '../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1];
const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
const bx = (m, X, Y, Z, r = 0.006, o = {}) => { const [x0, x1] = [...X].sort((a, b) => a - b), [y0, y1] = [...Y].sort((a, b) => a - b), [z0, z1] = [...Z].sort((a, b) => a - b); return roundedBox(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, { seg: 1, res: 1, ...o }); };
const boundsOf = (P) => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); } for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; } return { min, max }; };
const push = (material, positions, normals, uvs, indices) => { const part = { material, positions, normals, uvs, indices, box: boundsOf(positions) }; allParts().push(part); return part; };
function quad(material, p, n) {
  const part = { material, positions: p.flat(), normals: [...n, ...n, ...n, ...n], uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3] };
  const a = p[1].map((v, k) => v - p[0][k]), b = p[2].map((v, k) => v - p[0][k]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0) part.indices = [0, 2, 1, 0, 3, 2];
  part.box = boundsOf(part.positions); allParts().push(part); return part;
}
/** A surface of revolution about y; prof [r, y, smooth?] bottom to top (tops go outer to centre). */
function lathe(material, prof, cx, cy, cz, { seg = 16, turns = 1, vScale = 1 } = {}) {
  const P = [], N = [], U = [], I = [], nseg = prof.length - 1, norm = (i) => { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1; return [(y1 - y0) / l, -(r1 - r0) / l]; };
  const y0 = prof[0][1], span = prof[nseg][1] - y0 || 1, mix = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  for (let i = 0; i < nseg; i++) {
    const n = norm(i), np = i > 0 ? norm(i - 1) : n, nn = i < nseg - 1 ? norm(i + 1) : n, nA = prof[i][2] ? mix(np, n) : n, nB = prof[i + 1][2] ? mix(n, nn) : n;
    for (const [pt, nr] of [[prof[i], nA], [prof[i + 1], nB]]) for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); P.push(cx + pt[0] * c, cy + pt[1], cz + pt[0] * sn); N.push(nr[0] * c, nr[1], nr[0] * sn); U.push((s / seg) * turns, ((pt[1] - y0) / span) * vScale); }
    const base = i * 2 * (seg + 1);
    for (let s = 0; s < seg; s++) { const k = base + s, q = [k, k + 1, k + seg + 2, k + seg + 1]; I.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  }
  return push(material, P, N, U, I);
}

const LOOKS = [
  { frame: PALETTE.sky, top: PALETTE.mint, accent: PALETTE.butter, soap: PALETTE.blush },
  { frame: PALETTE.sage, top: PALETTE.ivory, accent: PALETTE.lilac, soap: PALETTE.mint },
  { frame: PALETTE.lilac, top: PALETTE.butter, accent: PALETTE.peach, soap: PALETTE.sky },
];

export default async function make({ w: W, d: D, h: H, variant }) {
  const v = variant % 3, look = LOOKS[v];
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: rgb(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  const TOP = tex('Epoxy', await paintTexture(look.top, { seed: 91 + v, chips: 2, size: 256 }));
  const FRAME = tex('Frame', await paintTexture(look.frame, { seed: 95 + v, chips: 0.95, size: 256 }));
  const STEEL = tex('Steel', await metalTexture(PALETTE.steel));
  const PLATE = tex('NamePlate', await labelTexture([{ text: '실험 후 손 씻기', size: 34, color: '#4f7f78' }, { text: `${['1', '2', '3'][v]}모둠 실험대`, size: 26, color: '#8b7d70' }], { width: 330, height: 110, border: '#7fb0a8', out: [256, 86] }));
  // graduated beaker marks, drawn once
  let g = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="128"><rect width="64" height="128" fill="#e4eef2"/>`;
  for (let i = 0; i < 8; i++) g += `<line x1="${i % 2 ? 40 : 28}" y1="${20 + i * 12}" x2="52" y2="${20 + i * 12}" stroke="#7d8e98" stroke-width="2.5"/>`;
  g += `<rect x="6" y="14" width="10" height="100" fill="#f7fbfc"/>`;
  const GRAD = tex('Graduation', await drawing(g + '</svg>', 64, 128));
  let nb = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="96"><rect width="128" height="96" fill="#fffdf6"/><rect width="14" height="96" fill="${hex(look.accent)}"/>`;
  for (let i = 0; i < 6; i++) nb += `<line x1="26" y1="${22 + i * 13}" x2="116" y2="${22 + i * 13}" stroke="#b9c8d0" stroke-width="2"/>`;
  nb += `<text x="70" y="16" font-family="WenQuanYi Zen Hei" font-size="13" fill="#5d5144" text-anchor="middle">실험 기록</text><path d="M30 50q10-14 20 0t20 0t20 0" fill="none" stroke="#e08a8a" stroke-width="2.5"/></svg>`;
  const NOTE = tex('Notebook', await drawing(nb, 128, 96));
  const DARKSTEEL = col('DarkSteel', PALETTE.steel, 0.68), WHITE = col('White', PALETTE.white), CREAM = col('Cream', PALETTE.cream), DARK = col('Dark', [84, 78, 74]), RUBBER = col('Rubber', [80, 80, 82]);
  const GLASS = col('Glass', [226, 238, 244]), GLASS2 = col('GlassRim', [200, 216, 226]), WOOD = col('Wood', PALETTE.sand, 0.95), PVC = col('Pipe', PALETTE.white, 0.97);
  const BLUE = col('WaterBlue', PALETTE.sky, 0.95), YELLOW = col('GasYellow', PALETTE.butter, 0.97), RED = col('Red', [226, 130, 124]), GREY = col('GreyValve', PALETTE.warmGrey, 0.95);
  const LIQ = [col('LiqMint', PALETTE.mint, 0.95), col('LiqBlush', PALETTE.blush, 0.97), col('LiqSky', PALETTE.sky, 0.95), col('LiqButter', PALETTE.butter, 0.97), col('LiqLilac', PALETTE.lilac, 0.95)];
  const ACC = col('Accent', look.accent), SOAP = col('Soap', look.soap), SOAP2 = col('SoapCap', look.soap, 0.8);

  const zb = -D / 2, zf = D / 2, hx = W / 2, CT = 0.82, topT = 0.04, ty0 = CT - topT;
  const bw = 0.5, bd = 0.38, hb = zb + 0.13, hf = hb + bd, hx0 = -bw / 2, hx1 = bw / 2, bt = CT - 0.2, zc = (hb + hf) / 2;
  // ---- bench top: four pieces around the bowl, raised back rim, front lip
  const to = { seg: 1, res: 0.25, uv: 0.8 }, cr = 0.006;
  bx(TOP, [-hx, hx], [ty0, CT], [zb, hb], cr, to); bx(TOP, [-hx, hx], [ty0, CT], [hf, zf], cr, to);
  bx(TOP, [-hx, hx0], [ty0, CT], [hb, hf], cr, to); bx(TOP, [hx1, hx], [ty0, CT], [hb, hf], cr, to);
  bx(TOP, [-hx, hx], [CT, CT + 0.05], [zb, zb + 0.016], 0.006, { ...to, uv: 0.4 }); // back rim
  for (const s of [-1, 1]) bx(TOP, [s * hx, s * (hx - 0.014)], [CT, CT + 0.028], [zb, zf], 0.006, { ...to, uv: 0.4 }); // side rims (a spill lip)
  for (const [X, Z] of [[[hx0 - 0.012, hx1 + 0.012], [hb - 0.012, hb + 0.002]], [[hx0 - 0.012, hx1 + 0.012], [hf - 0.002, hf + 0.012]], [[hx0 - 0.012, hx0 + 0.002], [hb, hf]], [[hx1 - 0.002, hx1 + 0.012], [hb, hf]]]) bx(STEEL, X, [CT - 0.004, CT + 0.006], Z, 0.003, { uv: 0.3 });
  quad(STEEL, [[hx0, CT, hb], [hx1, CT, hb], [hx1, bt, hb], [hx0, bt, hb]], [0, 0, 1]); quad(STEEL, [[hx0, CT, hf], [hx1, CT, hf], [hx1, bt, hf], [hx0, bt, hf]], [0, 0, -1]);
  quad(STEEL, [[hx0, CT, hb], [hx0, CT, hf], [hx0, bt, hf], [hx0, bt, hb]], [1, 0, 0]); quad(STEEL, [[hx1, CT, hb], [hx1, CT, hf], [hx1, bt, hf], [hx1, bt, hb]], [-1, 0, 0]);
  quad(DARKSTEEL, [[hx0, bt, hb], [hx1, bt, hb], [hx1, bt, hf], [hx0, bt, hf]], [0, 1, 0]);
  cylinder(DARKSTEEL, 0, bt + 0.003, zc, 0.04, 0.006, { seg: 14, res: 1 }); cylinder(STEEL, 0, bt + 0.007, zc, 0.027, 0.004, { seg: 12, res: 1 });
  for (const [dx, dz] of [[0, 0], [0.012, 0], [-0.012, 0], [0, 0.012], [0, -0.012]]) cylinder(DARK, dx, bt + 0.0095, zc + dz, 0.0035, 0.002, { seg: 5, res: 1 });
  bx(DARK, [-0.03, 0.03], [CT - 0.07, CT - 0.062], [hb + 0.001, hb + 0.004], 0.002);
  // ---- under the sink: tailpiece, trap and two hoses (visible between the frame)
  cylinder(PVC, 0, bt - 0.04, zc, 0.02, 0.08, { seg: 10, res: 1 }); cylinder(STEEL, 0, bt - 0.002, zc, 0.03, 0.01, { seg: 10, res: 1 });
  cylinder(PVC, 0, 0.5, zc, 0.02, 0.1, { seg: 10, res: 1 }); cylinder(PVC, 0, 0.43, zc, 0.024, 0.03, { axis: 'x', seg: 10, res: 1 });
  cylinder(PVC, 0.05, 0.43, zc, 0.02, 0.1, { axis: 'x', seg: 10, res: 1 }); cylinder(PVC, 0.1, 0.5, zc, 0.02, 0.14, { seg: 10, res: 1 });
  cylinder(PVC, 0.1, 0.56, (zc + zb + 0.08) / 2, 0.02, zc - zb - 0.08, { axis: 'z', seg: 10, res: 1 });
  for (const [x, y, z] of [[0, 0.56, zc], [0.1, 0.56, zc]]) cylinder(PVC, x, y, z, 0.026, 0.014, { seg: 10, res: 1 }); // union nuts
  for (const [s, c] of [[-1, BLUE], [1, RED]]) { cylinder(c, s * 0.12, 0.64, zb + 0.07, 0.007, 0.2, { seg: 6, res: 1 }); bx(STEEL, [s * 0.12 - 0.012, s * 0.12 + 0.012], [0.53, 0.56], [zb + 0.058, zb + 0.082], 0.004); }
  // ---- swan-neck lab tap behind the bowl, valves on the rim
  const tz = hb - 0.07, top = H - 0.026;
  cylinder(STEEL, 0, CT + 0.01, tz, 0.032, 0.02, { seg: 12, bevel: 0.004, res: 1 }); cylinder(STEEL, 0, (CT + top) / 2, tz, 0.0125, top - CT - 0.01, { seg: 10, res: 1 });
  cylinder(STEEL, 0, top, tz, 0.0135, 0.028, { axis: 'x', seg: 8, res: 1 }); cylinder(STEEL, 0, top, tz + 0.1, 0.0115, 0.2, { axis: 'z', seg: 10, res: 1 });
  cylinder(STEEL, 0, top - 0.035, tz + 0.2, 0.0115, 0.07, { seg: 10, res: 1 });
  for (let i = 0; i < 3; i++) cylinder(DARKSTEEL, 0, top - 0.075 - i * 0.008, tz + 0.2, 0.014 - i * 0.002, 0.008, { seg: 8, res: 1 }); // hose barb rings
  for (const s of [-1, 1]) { cylinder(s < 0 ? BLUE : RED, s * 0.07, CT + 0.07, tz, 0.0125, 0.02, { seg: 8, res: 1 }); cylinder(STEEL, s * 0.07, CT + 0.04, tz, 0.009, 0.06, { seg: 8, res: 1 }); bx(s < 0 ? BLUE : RED, [s * 0.07 - 0.03, s * 0.07 + 0.03], [CT + 0.075, CT + 0.087], [tz - 0.008, tz + 0.008], 0.004); }
  const valveX = hx - 0.9 * 0.0 - 0.24 - (v === 1 ? 0.0 : 0);
  [[GREY, 0], [YELLOW, 1], [BLUE, 2]].forEach(([c, i]) => { const x = -hx + 0.2 + i * 0.1, z = zb + 0.05; cylinder(STEEL, x, CT + 0.045, z, 0.014, 0.09, { seg: 8, res: 1 }); cylinder(c, x, CT + 0.062, z + 0.002, 0.018, 0.018, { seg: 10, bevel: 0.004, res: 1 }); bx(c, [x - 0.03, x + 0.03], [CT + 0.098, CT + 0.108], [z - 0.007, z + 0.007], 0.004); cylinder(STEEL, x, CT + 0.0, z + 0.03, 0.009, 0.04, { axis: 'z', seg: 6, res: 1 }); });
  // ---- frame
  const fo = { uv: 0.4, res: 0.3 };
  if (v === 0) {
    const lx = hx - 0.07, lz = D / 2 - 0.06, t = 0.045;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { bx(FRAME, [sx * lx - t / 2, sx * lx + t / 2], [0.02, ty0], [sz * lz - t / 2, sz * lz + t / 2], 0.008, fo); cylinder(RUBBER, sx * lx, 0.01, sz * lz, 0.03, 0.02, { seg: 10, bevel: 0.004, res: 1 }); }
    for (const sz of [-1, 1]) bx(FRAME, [-lx, lx], [ty0 - 0.07, ty0], [sz * lz - 0.012, sz * lz + 0.012], 0.005, fo);
    for (const sx of [-1, 1]) bx(FRAME, [sx * lx - 0.012, sx * lx + 0.012], [ty0 - 0.07, ty0], [-lz, lz], 0.005, fo);
    bx(FRAME, [-lx, lx], [0.2, 0.235], [-lz - 0.012, -lz + 0.012], 0.005, fo);
    for (const sx of [-1, 1]) bx(FRAME, [sx * lx - 0.012, sx * lx + 0.012], [0.2, 0.235], [-lz, lz], 0.005, fo);
    // a plastic bin and a stack of trays under the left end
    const bnx = -hx + 0.42, bin = col('Bin', PALETTE.mint, 0.97);
    roundedBox(bin, bnx, 0.19, 0.02, 0.3, 0.3, 0.26, 0.02, { seg: 1, res: 0.2 }); bx(DARK, [bnx - 0.1, bnx + 0.1], [0.3, 0.33], [0.145, 0.15], 0.003); roundedBox(col('BinLid', PALETTE.mint, 0.85), bnx, 0.345, 0.02, 0.32, 0.02, 0.28, 0.008, { seg: 1, res: 0.2 });
  } else if (v === 1) {
    // slab sides, a back beam, a mid shelf with labelled bins
    for (const sx of [-1, 1]) roundedBox(FRAME, sx * (hx - 0.1), (0.03 + ty0) / 2, 0, 0.03, ty0 - 0.03, D - 0.1, 0.008, { seg: 1, res: 0.25, uv: 0.5 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(RUBBER, sx * (hx - 0.1), 0.015, sz * (D / 2 - 0.12), 0.026, 0.03, { seg: 10, bevel: 0.004, res: 1 });
    bx(FRAME, [-hx + 0.1, hx - 0.1], [ty0 - 0.11, ty0], [zb + 0.035, zb + 0.06], 0.005, fo);
    bx(FRAME, [-hx + 0.1, hx - 0.1], [0.28, 0.3], [zb + 0.07, zf - 0.07], 0.006, { uv: 0.5, res: 0.3 }); // shelf
    const LBL = [await labelTexture([{ text: '비커', size: 44, color: '#5d5144' }], { width: 150, height: 90, border: '#a9c0d0', out: [64, 40] }), await labelTexture([{ text: '시약', size: 44, color: '#5d5144' }], { width: 150, height: 90, border: '#e0a0aa', out: [64, 40] })].map((t, i) => tex('BinLabel' + i, t));
    for (let i = 0; i < 4; i++) { const x = [-0.7, -0.4, 0.4, 0.7][i], bc = [PALETTE.sky, PALETTE.blush, PALETTE.butter, PALETTE.mint][i]; roundedBox(col('Bin' + i, bc, 0.97), x, 0.4, 0.0, 0.3, 0.2, 0.34, 0.018, { seg: 1, res: 0.3 }); decal(LBL[i % 2], x, 0.405, 0.1712, 0.12, 0.062, '+z'); bx(DARK, [x - 0.07, x + 0.07], [0.465, 0.49], [0.164, 0.172], 0.004); }
  } else {
    // tube frame, side stretchers, foot bar
    const lx = hx - 0.07, lz = D / 2 - 0.07;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cylinder(FRAME, sx * lx, (0.02 + ty0) / 2, sz * lz, 0.024, ty0 - 0.02, { seg: 10, res: 1 }); cylinder(RUBBER, sx * lx, 0.01, sz * lz, 0.03, 0.02, { seg: 10, bevel: 0.004, res: 1 }); cylinder(STEEL, sx * lx, 0.2, sz * lz, 0.03, 0.02, { seg: 10, res: 1 }); }
    for (const sx of [-1, 1]) cylinder(FRAME, sx * lx, 0.2, 0, 0.015, 2 * lz, { axis: 'z', seg: 8, res: 2 });
    cylinder(FRAME, 0, 0.2, -lz, 0.015, 2 * lx, { axis: 'x', seg: 8, res: 2 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const d = cylinder(FRAME, sx * lx, ty0 - 0.1, sz * lz - sz * 0.0, 0.012, 0.28, { seg: 8, res: 1 }); transform(d, { rotX: sz * 0, rotZ: 0 }); }
    for (const sz of [-1, 1]) bx(FRAME, [-lx, lx], [ty0 - 0.06, ty0], [sz * lz - 0.012, sz * lz + 0.012], 0.005, fo);
    for (const sx of [-1, 1]) bx(FRAME, [sx * lx - 0.012, sx * lx + 0.012], [ty0 - 0.06, ty0], [-lz, lz], 0.005, fo);
    // a bucket and a waste bin under the right end
    const bk = col('Bucket', PALETTE.peach, 0.97), bkx = hx - 0.42;
    cylinder(bk, bkx, 0.14, 0.04, 0.12, 0.26, { seg: 14, bevel: 0.01, res: 1 }); cylinder(WHITE, bkx, 0.27, 0.04, 0.125, 0.014, { seg: 14, bevel: 0.004, res: 1 });
    cylinder(STEEL, bkx, 0.29, 0.04, 0.005, 0.24, { axis: 'x', seg: 6, res: 1 });
  }
  decal(PLATE, 0, ty0 - 0.035, zf + 0.0012, 0.22, 0.067, '+z'); // name plate on the front apron
  bx(FRAME, [-0.15, 0.15], [ty0 - 0.07, ty0], [zf - 0.025, zf], 0.004, fo); // front plate for the label
  // ---- things on the bench
  const beaker = (x, z, r, h, liq, lvl) => {
    cylinder(LIQ[liq], x, CT + h * lvl / 2, z, r, h * lvl, { seg: 12, res: 1 });
    cylinder(GLASS, x, CT + h * lvl + h * (1 - lvl) / 2, z, r, h * (1 - lvl), { seg: 12, res: 1 });
    cylinder(GLASS2, x, CT + h, z, r + 0.004, 0.008, { seg: 12, res: 1 });
    decal(GRAD, x + r * 0.0, CT + h * 0.55, z + r * 0.9 + 0.001, r * 0.8, h * 0.7, '+z');
  };
  const flask = (x, z, s, liq) => {
    lathe(LIQ[liq], [[0, 0], [0.05 * s, 0, 0], [0.058 * s, 0.01 * s, 1], [0.05 * s, 0.06 * s, 1], [0.03 * s, 0.09 * s, 1], [0.0, 0.09 * s, 0]], x, CT, z, { seg: 12 });
    lathe(GLASS, [[0.03 * s, 0.09 * s, 0], [0.0165 * s, 0.14 * s, 1], [0.0165 * s, 0.17 * s, 1], [0.0195 * s, 0.172 * s, 0]], x, CT, z, { seg: 12 });
    lathe(GLASS2, [[0.0195 * s, 0.172 * s, 0], [0.0195 * s, 0.18 * s, 1], [0.0165 * s, 0.18 * s, 0]], x, CT, z, { seg: 12 });
  };
  const tube = (x, y, z, liq) => { cylinder(LIQ[liq], x, y + 0.04, z, 0.0105, 0.08, { seg: 8, bevel: 0.007, res: 1 }); cylinder(GLASS, x, y + 0.115, z, 0.0105, 0.07, { seg: 8, res: 1 }); cylinder(GLASS2, x, y + 0.152, z, 0.013, 0.006, { seg: 8, res: 1 }); };
  const rack = (cx, cz, n, liqs) => {
    const rw = n * 0.034 + 0.03;
    bx(WOOD, [cx - rw / 2, cx + rw / 2], [CT + 0.04, CT + 0.052], [cz - 0.03, cz + 0.03], 0.004, { uv: 0.4 });
    bx(WOOD, [cx - rw / 2, cx + rw / 2], [CT + 0.092, CT + 0.104], [cz - 0.03, cz + 0.03], 0.004, { uv: 0.4 });
    for (const s of [-1, 1]) bx(WOOD, [cx + s * (rw / 2 - 0.006) - 0.006, cx + s * (rw / 2 - 0.006) + 0.006], [CT, CT + 0.104], [cz - 0.03, cz + 0.03], 0.004, { uv: 0.4 });
    for (let i = 0; i < n; i++) tube(cx - rw / 2 + 0.032 + i * 0.034, CT + 0.045, cz, liqs[i % liqs.length]);
  };
  const dishes = (x, z) => { for (let i = 0; i < 4; i++) cylinder(i % 2 ? GLASS : GLASS2, x, CT + 0.005 + i * 0.011, z, 0.045, 0.01, { seg: 14, bevel: 0.002, res: 1 }); cylinder(LIQ[4], x, CT + 0.0505, z, 0.036, 0.004, { seg: 12, res: 1 }); };
  const note = (x, z, rot) => { const n = bx(NOTE, [x - 0.1, x + 0.1], [CT, CT + 0.014], [z - 0.075, z + 0.075], 0.004, { uv: 0.2 }); decal(NOTE, x, CT + 0.0145, z, 0.19, 0.14, 'up'); if (rot) transform(n, { rotY: rot, about: [x, CT, z] }); };
  const pencil = (x, z, ry) => { const p = cylinder(ACC, x, CT + 0.005, z, 0.004, 0.15, { axis: 'x', seg: 6, res: 1 }); transform(p, { rotY: ry, about: [x, CT, z] }); const tp = cylinder(WOOD, x + 0.0, CT + 0.005, z, 0.004, 0.02, { axis: 'x', seg: 6, res: 1 }); transform(tp, { move: [0.085, 0, 0] }); transform(tp, { rotY: ry, about: [x, CT, z] }); };
  const wash = (x, z) => { cylinder(WHITE, x, CT + 0.08, z, 0.04, 0.16, { seg: 12, bevel: 0.015, res: 1 }); cylinder(BLUE, x, CT + 0.17, z, 0.017, 0.03, { seg: 8, res: 1 }); const n = cylinder(BLUE, x, CT + 0.2, z + 0.03, 0.006, 0.07, { axis: 'z', seg: 6, res: 1 }); decal(PLATE, x, CT + 0.08, z + 0.0405, 0.05, 0.016, '+z'); };
  const goggles = (x, z) => { for (const s of [-1, 1]) cylinder(GLASS, x + s * 0.03, CT + 0.022, z, 0.026, 0.044, { axis: 'z', seg: 10, bevel: 0.005, res: 1 }); bx(YELLOW, [x - 0.07, x + 0.07], [CT + 0.015, CT + 0.026], [z - 0.022, z - 0.016], 0.004); cylinder(ACC, x, CT + 0.022, z - 0.035, 0.05, 0.012, { axis: 'z', seg: 12, res: 1 }); };
  const burner = (x, z) => { cylinder(DARKSTEEL, x, CT + 0.008, z, 0.045, 0.016, { seg: 12, bevel: 0.004, res: 1 }); cylinder(STEEL, x, CT + 0.07, z, 0.0095, 0.12, { seg: 8, res: 1 }); cylinder(YELLOW, x, CT + 0.04, z, 0.014, 0.02, { seg: 8, res: 1 }); cylinder(DARKSTEEL, x + 0.03, CT + 0.03, z, 0.006, 0.04, { axis: 'x', seg: 6, res: 1 }); };
  const soap = (x, z) => { cylinder(SOAP, x, CT + 0.05, z, 0.03, 0.1, { seg: 12, bevel: 0.008, res: 1 }); cylinder(SOAP2, x, CT + 0.11, z, 0.011, 0.03, { seg: 8, res: 1 }); cylinder(SOAP2, x, CT + 0.128, z + 0.012, 0.006, 0.03, { axis: 'z', seg: 6, res: 1 }); };
  // drying peg rack on the back rim, to the right of the tap
  const dx = v === 1 ? hx * 0.5 : hx * 0.55, dz0 = zb + 0.05;
  bx(WOOD, [dx - 0.25, dx + 0.25], [CT + 0.1, CT + 0.2], [dz0 - 0.006, dz0 + 0.006], 0.004, { uv: 0.4 });
  for (const s of [-1, 1]) bx(WOOD, [dx + s * 0.25 - 0.01, dx + s * 0.25 + 0.01], [CT, CT + 0.2], [dz0 - 0.015, dz0 + 0.015], 0.004, { uv: 0.4 });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
    const x = dx - 0.18 + i * 0.12, y = CT + 0.12 + r * 0.07, pg = cylinder(WOOD, x, y, dz0 + 0.026, 0.005, 0.052, { axis: 'z', seg: 6, res: 1 });
    transform(pg, { rotX: -22, about: [x, y, dz0 + 0.0] });
    if ((i + r) % 2 === 0) { const t = cylinder(i % 2 ? GLASS : GLASS2, x, y - 0.02, dz0 + 0.05, 0.0125, 0.09, { axis: 'z', seg: 8, res: 1 }); transform(t, { rotX: -22, about: [x, y, dz0 + 0.0] }); }
  }
  const L = -hx + 0.35, R = hx - 0.35, fz = zf - 0.2;
  if (v === 0) { beaker(L - 0.12, fz - 0.02, 0.036, 0.1, 0, 0.6); beaker(L, fz, 0.045, 0.13, 2, 0.7); beaker(L + 0.12, fz - 0.03, 0.03, 0.08, 1, 0.5); rack(L + 0.38, fz - 0.08, 5, [0, 1, 3, 2, 4]); burner(R - 0.1, fz - 0.05); wash(R + 0.12, fz - 0.14); soap(0.42, hb - 0.02); note(R - 0.35, fz + 0.02, 12); pencil(R - 0.4, fz + 0.12, -20); }
  else if (v === 1) { flask(L - 0.1, fz - 0.05, 1, 0); flask(L + 0.05, fz, 1.2, 3); flask(L + 0.2, fz - 0.06, 0.8, 1); dishes(L + 0.43, fz - 0.02); beaker(R + 0.1, fz - 0.1, 0.04, 0.11, 2, 0.5); note(R - 0.2, fz + 0.04, -10); pencil(R - 0.24, fz + 0.14, 25); goggles(R - 0.42, fz - 0.05); soap(-0.42, hb - 0.02); }
  else { beaker(L - 0.05, fz, 0.04, 0.12, 4, 0.65); beaker(L + 0.08, fz - 0.05, 0.03, 0.09, 3, 0.7); flask(L + 0.22, fz - 0.03, 1, 2); rack(R - 0.02, fz - 0.08, 6, [1, 0, 4, 2, 3, 0]); wash(R - 0.3, fz - 0.12); burner(R + 0.2, fz - 0.14); note(L + 0.45, fz + 0.04, 8); pencil(L + 0.4, fz + 0.14, -15); dishes(-0.42, hb - 0.0); soap(0.42, hb - 0.02); }
  return { materials, textures, bake: { strength: 0.5 } };
}
