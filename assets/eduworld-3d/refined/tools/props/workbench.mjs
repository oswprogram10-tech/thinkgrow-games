// Woodworking bench with a vice (바이스 목공 작업대): a thick laminated top (four strips) with a row of dog holes, a front vice on the
// right (steel jaw, wooden face, guide rods, screw with a T-handle) holding a plank with pencil marks, a low tool well at the back
// with chisels, hammer, pencil, tape measure, saw and a glue bottle, wood shavings, a bench stop, a name plate, and storage below.
// Front is +z (where the vice and the user are); the tool well is at the back.
// Variants: 0 beech legs with aprons, a drawer and a toolbox on a low shelf; 1 sage slab sides with a shelf of paint tins and a
// sandpaper roll; 2 lilac steel tubes with a plank shelf, clamps and a mallet.
import { roundedBox, cylinder, decal, transform, allParts } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1];
const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
const bx = (m, X, Y, Z, r = 0.006, o = {}) => { const [x0, x1] = [...X].sort((a, b) => a - b), [y0, y1] = [...Y].sort((a, b) => a - b), [z0, z1] = [...Z].sort((a, b) => a - b); return roundedBox(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, { seg: 1, res: 1, ...o }); };
const boundsOf = (P) => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); } for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; } return { min, max }; };
const push = (material, positions, normals, uvs, indices, decalLike = false) => { const part = { material, positions, normals, uvs, indices, box: boundsOf(positions) }; if (decalLike) part.decal = true; allParts().push(part); return part; };
/** A flat two-sided polygon (outline in x, z), centred (cx, cy, cz), lying flat; fan from its first point's centroid. */
function flat(material, outline, cx, cy, cz) {
  const n = outline.length, P = [], N = [], U = [], I = [], area = outline.reduce((s, [x, z], i) => s + x * outline[(i + 1) % n][1] - outline[(i + 1) % n][0] * z, 0);
  for (const side of [1, -1]) { const base = P.length / 3; P.push(cx, cy, cz); N.push(0, side, 0); U.push(0.5, 0.5); for (const [x, z] of outline) { P.push(cx + x, cy, cz + z); N.push(0, side, 0); U.push(0.5, 0.5); } for (let i = 0; i < n; i++) { const a = base + 1 + i, b = base + 1 + ((i + 1) % n); I.push(...((side > 0) === (area < 0) ? [base, a, b] : [base, b, a])); } }
  return push(material, P, N, U, I, true);
}
const sawOutline = (len, w) => { const pts = [[-len / 2, -w / 2], [len / 2, -w / 4], [len / 2, w / 2]]; const n = 14; for (let i = n; i >= 0; i--) pts.push([-len / 2 + (len * i) / n, w / 2 + (i % 2 ? 0.006 : 0) - w * 0.0 * 0]); return [[-len / 2, -w / 2], [len / 2, -w / 3], ...Array.from({ length: n + 1 }, (_, i) => [len / 2 - (len * i) / n, w / 2 + (i % 2 ? 0.007 : 0)])]; };

const LOOKS = [
  { wood: 'birch', top2: 'oak', frame: null, accent: PALETTE.peach, tool: PALETTE.sky },
  { wood: 'oak', top2: 'pine', frame: PALETTE.sage, accent: PALETTE.butter, tool: PALETTE.blush },
  { wood: 'pine', top2: 'birch', frame: PALETTE.lilac, accent: PALETTE.mint, tool: PALETTE.butter },
];

export default async function make({ w: W, d: D, h: H, variant }) {
  const v = variant % 3, look = LOOKS[v];
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: rgb(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  const TOPA = tex('TopA', await woodTexture(look.wood, { size: 384, seed: 3 + v }));
  const TOPB = tex('TopB', await woodTexture(look.top2, { size: 256, seed: 12 + v }));
  const FRAME = look.frame ? tex('Frame', await paintTexture(look.frame, { seed: 101 + v, chips: 0.94, size: 256 })) : tex('Legs', await woodTexture('oak', { size: 256, seed: 22 }));
  const STEEL = tex('Steel', await metalTexture(PALETTE.steel));
  const PLATE = tex('Plate', await labelTexture([{ text: '목공 작업대', size: 44, color: '#8a5f45' }, { text: '톱·망치 조심!', size: 24, color: '#8b7d70' }], { width: 300, height: 112, border: '#d6a98a', out: [256, 96] }));
  // pencil marks on the plank held in the vice: a cut line, ticks and a tiny arrow
  const marks = tex('Marks', await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="96"><rect width="256" height="96" fill="${hex([232, 208, 164])}"/>` + [0, 1, 2, 3].map((i) => `<path d="M0 ${12 + i * 24}q60 ${i % 2 ? 4 : -4} 128 0t128 0" stroke="${hex([200, 170, 124])}" stroke-width="2" fill="none"/>`).join('') + `<line x1="150" y1="0" x2="150" y2="96" stroke="#6e6a66" stroke-width="2.5" stroke-dasharray="8 4"/>` + [0, 1, 2, 3, 4].map((i) => `<line x1="${30 + i * 18}" y1="78" x2="${30 + i * 18}" y2="${i % 2 ? 90 : 84}" stroke="#6e6a66" stroke-width="2"/>`).join('') + `<text x="190" y="52" font-family="WenQuanYi Zen Hei" font-size="18" fill="#a15a55">여기!</text></svg>`, 256, 96));
  const DARKSTEEL = col('DarkSteel', PALETTE.steel, 0.66), BRASS = col('Brass', PALETTE.brass), DARK = col('Dark', [84, 78, 74]), RUBBER = col('Rubber', [80, 80, 82]), WHITE = col('White', PALETTE.white), CREAM = col('Cream', PALETTE.cream);
  const HANDLE = col('Handle', PALETTE.sand, 0.9), TOOLC = col('ToolColor', look.tool), ACC = col('Accent', look.accent), RED = col('Red', [226, 130, 124]), SHAV = col('Shaving', [238, 220, 184]), SHAV2 = col('Shaving2', [226, 200, 160]);
  const YEL = col('GlueCap', PALETTE.peach, 0.95), GLUE = col('Glue', PALETTE.butter, 0.97), SAGE = col('Sage', PALETTE.sage, 0.9);

  const zb = -D / 2, zf = D / 2, hx = W / 2, zt = zf - 0.09, CT = 0.82, ty0 = CT - 0.06, wellD = 0.17;
  // ---- laminated top: four strips plus a lower tool well at the back
  const to = { seg: 1, res: 0.3, uv: 0.9 }, strips = 3, sd = (zt - (zb + wellD)) / strips;
  for (let i = 0; i < strips; i++) bx(i % 2 ? TOPB : TOPA, [-hx, hx], [ty0, CT], [zb + wellD + sd * i + 0.0015, zb + wellD + sd * (i + 1) - 0.0015], 0.006, to);
  bx(TOPB, [-hx, hx], [ty0, CT - 0.035], [zb, zb + wellD], 0.006, to); // the well floor
  bx(TOPA, [-hx, hx], [CT - 0.035, CT + 0.012], [zb, zb + 0.016], 0.006, { ...to, uv: 0.4 }); // back lip
  for (const s of [-1, 1]) bx(TOPA, [s * hx, s * (hx - 0.016)], [CT - 0.035, CT + 0.012], [zb, zb + wellD], 0.006, { ...to, uv: 0.4 });
  // dog holes along the front strip, a bench stop on the left
  for (let i = 0; i < 7; i++) { const x = -hx + 0.28 + i * 0.17; if (Math.abs(x - (hx - 0.38)) < 0.2) continue; cylinder(BRASS, x, CT + 0.0006, zt - 0.075, 0.0135, 0.0012, { seg: 12, res: 1 }); cylinder(DARK, x, CT + 0.0016, zt - 0.075, 0.0098, 0.0012, { seg: 10, res: 1 }); }
  bx(DARKSTEEL, [-hx + 0.08, -hx + 0.14], [CT - 0.0, CT + 0.014], [zt - 0.15, zt - 0.1], 0.004); // bench stop plate
  cylinder(BRASS, -hx + 0.11, CT + 0.016, zt - 0.125, 0.012, 0.004, { seg: 10, res: 1 });
  // ---- front vice on the right: jaw, wood face, guide rods, screw, T-handle
  const vx = hx - 0.38, vw = 0.24;
  bx(DARKSTEEL, [vx - vw / 2, vx + vw / 2], [CT - 0.13, CT + 0.03], [zt, zt + 0.04], 0.008); // moving jaw
  bx(WOOD(), [vx - vw / 2 + 0.01, vx + vw / 2 - 0.01], [CT - 0.12, CT + 0.026], [zt - 0.004, zt + 0.0], 0.004, { uv: 0.4 });
  function WOOD() { return HANDLE; }
  bx(DARKSTEEL, [vx - vw / 2 - 0.02, vx + vw / 2 + 0.02], [CT - 0.14, CT - 0.12], [zt - 0.12, zt - 0.02], 0.005); // fixed block under the top
  for (const s of [-1, 1]) cylinder(STEEL, vx + s * 0.085, CT - 0.075, zt - 0.06, 0.009, 0.14, { axis: 'z', seg: 8, res: 1 });
  cylinder(STEEL, vx, CT - 0.075, zt + 0.0, 0.012, 0.2, { axis: 'z', seg: 8, res: 1 }); // screw
  for (let i = 0; i < 4; i++) cylinder(DARKSTEEL, vx, CT - 0.075, zt - 0.05 + i * 0.03, 0.0145, 0.006, { axis: 'z', seg: 8, res: 1 }); // thread rings
  cylinder(DARKSTEEL, vx, CT - 0.075, zt + 0.058, 0.024, 0.016, { axis: 'z', seg: 10, bevel: 0.004, res: 1 });
  cylinder(STEEL, vx, CT - 0.075, zt + 0.074, 0.0085, 0.22, { axis: 'x', seg: 8, res: 1 }); // T-handle bar
  for (const s of [-1, 1]) cylinder(DARKSTEEL, vx + s * 0.11, CT - 0.075, zt + 0.074, 0.0145, 0.02, { axis: 'x', seg: 8, bevel: 0.004, res: 1 });
  // a plank held in the vice, standing up over the front edge, with pencil marks on its face
  bx(TOPA, [vx - 0.1, vx + 0.1], [CT - 0.1, CT + 0.03], [zt + 0.0, zt - 0.02 + 0.0], 0.002, { uv: 0.3 });
  const plank = roundedBox(TOPB, vx, CT + 0.005, zt - 0.2, 0.2, 0.034, 0.46, 0.004, { seg: 1, res: 0.3, uv: 0.5 }); transform(plank, { rotY: -4, about: [vx, CT, zt - 0.2] });
  const pm = decal(marks, vx, CT + 0.0225, zt - 0.2, 0.2, 0.46, 'up'); transform(pm, { rotY: -4, about: [vx, CT, zt - 0.2] });
  // ---- name plate on the front apron
  bx(FRAME_FRONT(), [-0.17, 0.17], [ty0 - 0.1, ty0 - 0.0], [zt - 0.04, zt - 0.02], 0.004, { uv: 0.4 });
  function FRAME_FRONT() { return FRAME; }
  decal(PLATE, 0, ty0 - 0.05, zt - 0.0188, 0.25, 0.094, '+z');
  // ---- the tool well: chisels, hammer, pencil, tape measure, saw, glue
  const wz = zb + wellD / 2 + 0.01, wy = CT - 0.035;
  for (let i = 0; i < 4; i++) { const x = -hx + 0.35 + i * 0.045, c = [TOOLC, ACC, TOOLC, ACC][i]; cylinder(c, x, wy + 0.011, wz - 0.045, 0.011, 0.09, { axis: 'z', seg: 8, bevel: 0.004, res: 1 }); bx(STEEL, [x - 0.0075, x + 0.0075], [wy, wy + 0.0075], [wz + 0.0, wz + 0.09], 0.001); bx(STEEL, [x - 0.0045, x + 0.0045], [wy, wy + 0.0075], [wz + 0.09, wz + 0.11], 0.001); }
  const hmx = -hx + 0.66;
  cylinder(HANDLE, hmx, wy + 0.011, wz, 0.011, 0.26, { axis: 'x', seg: 8, res: 1 }); bx(DARKSTEEL, [hmx + 0.13, hmx + 0.19], [wy, wy + 0.05], [wz - 0.0175, wz + 0.0175], 0.004); bx(DARKSTEEL, [hmx + 0.19, hmx + 0.23], [wy + 0.005, wy + 0.04], [wz - 0.01, wz + 0.01], 0.003);
  cylinder(ACC, hmx - 0.125, wy + 0.011, wz, 0.0125, 0.03, { axis: 'x', seg: 8, bevel: 0.004, res: 1 });
  const pn = cylinder(ACC, -hx + 1.0, wy + 0.0055, wz + 0.03, 0.0055, 0.17, { axis: 'x', seg: 6, res: 1 }); transform(pn, { rotY: -14, about: [-hx + 1.0, wy, wz + 0.03] }); const pt = cylinder(HANDLE, -hx + 1.0 + 0.1, wy + 0.0055, wz + 0.03, 0.0045, 0.025, { axis: 'x', seg: 6, res: 1 }); transform(pt, { rotY: -14, about: [-hx + 1.0, wy, wz + 0.03] });
  const tx = -hx + 1.2; cylinder(YEL, tx, wy + 0.0175, wz, 0.045, 0.035, { seg: 14, bevel: 0.006, res: 1 }); cylinder(STEEL, tx + 0.045, wy + 0.012, wz + 0.002, 0.0035, 0.02, { axis: 'z', seg: 6, res: 1 }); bx(STEEL, [tx + 0.04, tx + 0.07], [wy, wy + 0.004], [wz, wz + 0.016], 0.001);
  cylinder(WHITE, tx, wy + 0.036, wz, 0.012, 0.004, { seg: 8, res: 1 });
  // saw lying on the main top at the left, glue bottle near the vice
  const sw = flat(STEEL, sawOutline(0.4, 0.09), -hx + 0.42, CT + 0.002, zt - 0.22); transform(sw, { rotY: 8, about: [-hx + 0.42, CT, zt - 0.22] });
  const sh = bx(HANDLE, [-hx + 0.42 + 0.2, -hx + 0.42 + 0.31], [CT, CT + 0.026], [zt - 0.24, zt - 0.2], 0.01); transform(sh, { rotY: 8, about: [-hx + 0.42, CT, zt - 0.22] });
  cylinder(GLUE, -hx + 0.95, CT + 0.028, zt - 0.2, 0.024, 0.056, { seg: 10, bevel: 0.008, res: 1 }); cylinder(YEL, -hx + 0.95, CT + 0.062, zt - 0.2, 0.01, 0.014, { seg: 8, res: 1 }); decal(PLATE, -hx + 0.95, CT + 0.03, zt - 0.2 + 0.0245, 0.034, 0.03, '+z');
  // shavings and a little sawdust
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 12; i++) { const x = vx - 0.34 + rnd() * 0.5, z = zt - 0.08 - rnd() * 0.3, s = flat(i % 3 ? SHAV : SHAV2, [[-0.035, 0], [-0.01, 0.01], [0.03, 0.008], [0.04, -0.002], [0.01, -0.01]], x, CT + 0.001 + rnd() * 0.002, z); transform(s, { rotY: rnd() * 360, about: [x, CT, z] }); }
  // ---- legs and storage per variant
  const lo = { uv: 0.5, res: 0.3 };
  if (v === 0) {
    const lx = hx - 0.1, lz = (zt - zb) / 2 - 0.08, lc = (zt + zb) / 2, t = 0.085;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { bx(FRAME, [sx * lx - t / 2, sx * lx + t / 2], [0.012, ty0], [lc + sz * lz - t / 2, lc + sz * lz + t / 2], 0.012, lo); cylinder(RUBBER, sx * lx, 0.006, lc + sz * lz, 0.034, 0.012, { seg: 10, bevel: 0.003, res: 1 }); }
    for (const sz of [-1, 1]) bx(FRAME, [-lx, lx], [ty0 - 0.1, ty0], [lc + sz * lz - 0.02, lc + sz * lz + 0.02], 0.006, lo);
    for (const sx of [-1, 1]) bx(FRAME, [sx * lx - 0.02, sx * lx + 0.02], [ty0 - 0.1, ty0], [lc - lz, lc + lz], 0.006, lo);
    for (const sx of [-1, 1]) bx(FRAME, [sx * lx - 0.02, sx * lx + 0.02], [0.22, 0.28], [lc - lz, lc + lz], 0.006, lo);
    for (const sz of [-1, 1]) bx(FRAME, [-lx, lx], [0.22, 0.28], [lc + sz * lz - 0.02, lc + sz * lz + 0.02], 0.006, lo);
    // a drawer under the top (front), a toolbox and planks on a low shelf
    const dx = -hx + 0.7; bx(TOPB, [dx - 0.28, dx + 0.28], [ty0 - 0.2, ty0 - 0.015], [lc + lz - 0.02, lc + lz + 0.02], 0.008, lo);
    bx(TOPB, [dx - 0.25, dx + 0.25], [ty0 - 0.185, ty0 - 0.03], [lc + lz + 0.016, lc + lz + 0.021], 0.003, lo);
    cylinder(BRASS, dx, ty0 - 0.11, lc + lz + 0.04, 0.008, 0.03, { axis: 'z', seg: 8, res: 1 }); cylinder(BRASS, dx, ty0 - 0.11, lc + lz + 0.058, 0.02, 0.01, { axis: 'z', seg: 10, bevel: 0.003, res: 1 });
    bx(TOPB, [-lx + 0.02, lx - 0.02], [0.28, 0.3], [lc - lz, lc + lz], 0.005, lo);
    const tbx = -hx + 0.55; roundedBox(TOOLC, tbx, 0.4, lc, 0.42, 0.2, 0.2, 0.02, { seg: 1, res: 0.3 }); bx(STEEL, [tbx - 0.1, tbx + 0.1], [0.5, 0.52], [lc - 0.012, lc + 0.012], 0.004); bx(DARKSTEEL, [tbx - 0.208, tbx - 0.2], [0.41, 0.45], [lc - 0.02, lc + 0.02], 0.002); decal(PLATE, tbx, 0.4, lc + lz * 0 + 0.1012, 0.14, 0.052, '+z');
    for (let i = 0; i < 3; i++) roundedBox(i % 2 ? TOPA : TOPB, hx - 0.6, 0.322 + i * 0.044, lc, 0.7 - i * 0.04, 0.04, 0.16, 0.006, { seg: 1, res: 0.3, uv: 0.4 });
  } else if (v === 1) {
    const sc = (zt + zb) / 2, sdp = zt - zb - 0.06;
    for (const sx of [-1, 1]) { roundedBox(FRAME, sx * (hx - 0.12), (0.02 + ty0) / 2, sc, 0.04, ty0 - 0.02, sdp, 0.01, { seg: 1, res: 0.25, uv: 0.5 }); for (const sz of [-1, 1]) cylinder(RUBBER, sx * (hx - 0.12), 0.01, sc + sz * (sdp / 2 - 0.06), 0.028, 0.02, { seg: 10, bevel: 0.003, res: 1 }); }
    bx(FRAME, [-hx + 0.12, hx - 0.12], [ty0 - 0.14, ty0], [zb + 0.05, zb + 0.08], 0.005, lo);
    bx(FRAME, [-hx + 0.1, hx - 0.1], [0.3, 0.322], [zb + 0.1, zt - 0.1], 0.006, { uv: 0.5, res: 0.3 }); // shelf
    const l1 = tex('Tin1', await labelTexture([{ text: '흰색', size: 52, color: '#5d5144' }], { width: 150, height: 100, border: '#a9c0d0', out: [64, 44] })), l2 = tex('Tin2', await labelTexture([{ text: '니스', size: 52, color: '#5d5144' }], { width: 150, height: 100, border: '#d6a98a', out: [64, 44] }));
    for (let i = 0; i < 4; i++) { const x = -hx + 0.38 + i * 0.12, tm = col('Tin' + i, [PALETTE.sky, PALETTE.blush, PALETTE.butter, PALETTE.mint][i], 0.97); cylinder(STEEL, x, 0.375, sc - 0.06, 0.05, 0.1, { seg: 12, bevel: 0.004, res: 1 }); cylinder(tm, x, 0.43, sc - 0.06, 0.047, 0.012, { seg: 12, bevel: 0.003, res: 1 }); decal(i % 2 ? l2 : l1, x, 0.372, sc - 0.06 + 0.0505, 0.05, 0.032, '+z'); }
    for (let i = 0; i < 3; i++) cylinder(i % 2 ? SHAV2 : SHAV, hx - 0.55, 0.37 + i * 0.0, sc - 0.12 + i * 0.1, 0.045, 0.1, { axis: 'x', seg: 12, bevel: 0.005, res: 1 }); // sandpaper rolls on their side
    roundedBox(TOOLC, hx - 0.28, 0.4, sc, 0.32, 0.18, 0.28, 0.02, { seg: 1, res: 0.3 }); bx(STEEL, [hx - 0.38, hx - 0.18], [0.49, 0.51], [sc - 0.012, sc + 0.012], 0.004);
    for (const s of [-1, 1]) bx(DARKSTEEL, [hx - 0.28 + s * 0.12 - 0.012, hx - 0.28 + s * 0.12 + 0.012], [0.38, 0.42], [sc + 0.14, sc + 0.148], 0.002);
  } else {
    const lx = hx - 0.1, lz = (zt - zb) / 2 - 0.07, lc = (zt + zb) / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cylinder(FRAME, sx * lx, (0.02 + ty0) / 2, lc + sz * lz, 0.026, ty0 - 0.02, { seg: 10, res: 1 }); cylinder(RUBBER, sx * lx, 0.01, lc + sz * lz, 0.034, 0.02, { seg: 10, bevel: 0.004, res: 1 }); cylinder(STEEL, sx * lx, 0.22, lc + sz * lz, 0.032, 0.02, { seg: 10, res: 1 }); }
    for (const sx of [-1, 1]) cylinder(FRAME, sx * lx, 0.22, lc, 0.016, 2 * lz, { axis: 'z', seg: 8, res: 2 });
    for (const sz of [-1, 1]) cylinder(FRAME, 0, 0.22, lc + sz * lz, 0.016, 2 * lx, { axis: 'x', seg: 8, res: 2 });
    for (const sz of [-1, 1]) bx(FRAME, [-lx, lx], [ty0 - 0.06, ty0], [lc + sz * lz - 0.014, lc + sz * lz + 0.014], 0.005, lo);
    for (const sx of [-1, 1]) bx(FRAME, [sx * lx - 0.014, sx * lx + 0.014], [ty0 - 0.06, ty0], [lc - lz, lc + lz], 0.005, lo);
    for (let i = 0; i < 6; i++) bx(i % 2 ? TOPB : TOPA, [-lx + 0.02 + i * ((2 * lx - 0.04) / 6) + 0.003, -lx + 0.02 + (i + 1) * ((2 * lx - 0.04) / 6) - 0.003], [0.232, 0.256], [lc - lz, lc + lz], 0.004, lo); // plank shelf
    // two F-clamps, a mallet, a bundle of offcuts on the shelf
    const cx0 = -hx + 0.5;
    for (let i = 0; i < 2; i++) { const z = lc - 0.08 + i * 0.16; bx(STEEL, [cx0 - 0.2, cx0 + 0.2], [0.256, 0.272], [z - 0.008, z + 0.008], 0.003); bx(TOOLC, [cx0 - 0.2, cx0 - 0.185], [0.256, 0.34], [z - 0.014, z + 0.014], 0.004); bx(ACC, [cx0 + 0.1, cx0 + 0.115], [0.256, 0.33], [z - 0.014, z + 0.014], 0.004); cylinder(HANDLE, cx0 + 0.19, 0.264, z, 0.007, 0.04, { axis: 'z', seg: 6, res: 1 }); }
    const mx = hx - 0.6; cylinder(HANDLE, mx, 0.272, lc, 0.011, 0.3, { axis: 'x', seg: 8, res: 1 }); bx(TOPA, [mx + 0.12, mx + 0.24], [0.256, 0.33], [lc - 0.04, lc + 0.04], 0.014, lo);
    for (let i = 0; i < 4; i++) bx(i % 2 ? TOPB : TOPA, [hx - 0.55 - 0.1 + i * 0.012, hx - 0.55 + 0.1], [0.256 + i * 0.03 + 0.032, 0.256 + i * 0.03 + 0.058], [lc + lz * 0.35 - 0.04, lc + lz * 0.35 + 0.04], 0.003, lo);
  }
  return { materials, textures, bake: { strength: 0.5 } };
}
