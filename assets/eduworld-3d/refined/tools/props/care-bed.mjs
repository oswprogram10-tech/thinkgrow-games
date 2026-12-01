// Care bed (진료 침대, 보건실): a clinic bed on castors with a raised back section, a mint wipe-clean mattress, folding side
// rails, a teal headboard with a name sign and a footboard with a chart holder, a paper roll at the head, a crank,
// brake pedals, a nurse-call button, a folded blanket and a pillow. Head is at -z, the chart faces the foot (+z).
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE, paintTexture, fabricTexture, metalTexture, labelTexture, drawing } from '../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1]; // linear, like the textures decode
const bx = (m, X, Y, Z, r = 0.006, o = {}) => { const [x0, x1] = [...X].sort((a, b) => a - b), [y0, y1] = [...Y].sort((a, b) => a - b), [z0, z1] = [...Z].sort((a, b) => a - b); return roundedBox(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, { seg: 1, res: 1, ...o }); };

export default async function make({ w: W, d: D, h: H }) {
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: rgb(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  const FRAME = tex('FramePaint', await paintTexture(PALETTE.white, { seed: 41, under: [200, 204, 206] }));
  const VINYL = tex('Vinyl', await paintTexture(PALETTE.mint, { seed: 43, chips: 2 }));
  const BOARD = tex('Board', await paintTexture(PALETTE.teal, { seed: 45, chips: 0.95, under: [226, 232, 230] }));
  const METAL = tex('Steel', await metalTexture(PALETTE.steel));
  const SHEET = tex('Fabric', await fabricTexture(PALETTE.ivory, { seed: 47 }));
  const BLANKET = tex('Blanket', await fabricTexture(PALETTE.sky, { seed: 49 }));
  // the chart on the footboard: a clip, a title, lines and tick boxes
  const f = '#5d5144', chart = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="260"><rect width="200" height="260" fill="#c9a77c" rx="8"/><rect x="14" y="26" width="172" height="224" fill="#fffdf6"/>` +
    `<text x="100" y="58" font-family="WenQuanYi Zen Hei" font-size="22" fill="${f}" text-anchor="middle">진료 기록</text><path d="M100 70l-7-8a5 5 0 0 1 7-6 5 5 0 0 1 7 6z" fill="#e7a3a3" transform="translate(0 -52) translate(0 56)"/>` +
    [0, 1, 2, 3, 4].map((i) => `<rect x="28" y="${86 + i * 30}" width="14" height="14" rx="3" fill="none" stroke="#7fb0a8" stroke-width="3"/>${i < 3 ? `<path d="M31 ${93 + i * 30}l4 5 7-10" stroke="#e08a8a" stroke-width="3" fill="none"/>` : ''}<line x1="54" y1="${98 + i * 30}" x2="${170 - (i % 2) * 24}" y2="${98 + i * 30}" stroke="#b9b0a2" stroke-width="3"/>`).join('') +
    `<rect x="70" y="4" width="60" height="26" rx="6" fill="#9aa3a8"/><rect x="82" y="10" width="36" height="8" rx="3" fill="#c8ced1"/></svg>`;
  const CHART = tex('Chart', await drawing(chart, 200, 260));
  const SIGN = tex('Sign', await labelTexture([{ text: '보건실', size: 46, color: '#4f8680' }, { text: '진료 침대 1', size: 24, color: '#8b7d70' }], { width: 300, height: 124, border: '#7fb0a8', out: [256, 106] }));
  const RUBBER = col('Rubber', [74, 74, 76]), DARK = col('Dark', [84, 78, 74]), RED = col('Red', [222, 128, 122]), GREEN = col('Green', PALETTE.sage, 0.9);
  const WHITE = col('White', PALETTE.white), CREAM = col('Cream', PALETTE.cream), BUTTON = col('Button', PALETTE.blush, 0.95), BLUE = col('Blue', PALETTE.sky, 0.95);

  const zb = -D / 2, zf = D / 2, hx = W / 2, big = { seg: 2, res: 0.12 };
  // ---- castors with brakes, legs, low rails
  const cx = 0.3, cz = 0.74;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * cx, z = sz * cz;
    cylinder(RUBBER, x, 0.04, z, 0.04, 0.028, { axis: 'x', seg: 14, bevel: 0.006, res: 1 });
    cylinder(METAL, x, 0.04, z, 0.012, 0.04, { axis: 'x', seg: 8, res: 1 }); // hub
    for (const s of [-1, 1]) bx(METAL, [x + s * 0.019, x + s * 0.025], [0.02, 0.1], [z - 0.022, z + 0.022], 0.003);
    bx(METAL, [x - 0.027, x + 0.027], [0.095, 0.108], [z - 0.026, z + 0.026], 0.004);
    cylinder(METAL, x, 0.125, z, 0.013, 0.045, { seg: 8, res: 1 });
    if (sz > 0) { bx(sx > 0 ? RED : GREEN, [x - 0.022, x + 0.022], [0.088, 0.098], [z + 0.024, z + 0.07], 0.004); } // brake pedal
    cylinder(FRAME, x, 0.26, z, 0.021, 0.25, { seg: 10, res: 1 }); // leg tube
    bx(FRAME, [x - 0.03, x + 0.03], [0.14, 0.16], [z - 0.03, z + 0.03], 0.006);
  }
  for (const sx of [-1, 1]) cylinder(FRAME, sx * cx, 0.2, 0, 0.016, 2 * cz, { axis: 'z', seg: 8, res: 2 });
  for (const z of [-cz, cz, 0]) cylinder(FRAME, 0, 0.2, z, 0.016, 2 * cx, { axis: 'x', seg: 8, res: 2 });
  // ---- frame under the seat and leg sections
  roundedBox(FRAME, 0, 0.396, 0.29, 0.72, 0.052, 1.18, 0.016, { ...big, uv: 0.9 });
  for (const sx of [-1, 1]) bx(METAL, [sx * 0.357, sx * 0.372], [0.32, 0.4], [-0.28, 0.86], 0.005, { res: 0.4 });
  // ---- mattress: foot section and a raised back section
  const my = 0.43, mh = 0.085, ang = 17, hinge = [0, my, -0.3], mw = 0.7;
  roundedBox(VINYL, 0, my + mh / 2, 0.285, mw, mh, 1.16, 0.03, { seg: 3, res: 0.12, uv: 0.7 });
  const tilt = (p) => transform(p, { rotX: ang, about: hinge });
  tilt(roundedBox(VINYL, 0, my + mh / 2, -0.585, mw, mh, 0.56, 0.03, { seg: 3, res: 0.12, uv: 0.7 }));
  tilt(roundedBox(FRAME, 0, my - 0.016, -0.585, 0.66, 0.02, 0.56, 0.008, { ...big }));
  for (const sx of [-1, 1]) tilt(bx(METAL, [sx * 0.332, sx * 0.346], [my - 0.03, my - 0.004], [-0.86, -0.3], 0.004, { res: 0.4 }));
  for (const sx of [-1, 1]) { // gas struts holding the back up
    const s = cylinder(METAL, sx * 0.2, 0.33, -0.55, 0.011, 0.26, { seg: 8, res: 1 });
    transform(s, { rotX: -10, about: [sx * 0.2, 0.33, -0.55] });
    bx(FRAME, [sx * 0.2 - 0.03, sx * 0.2 + 0.03], [0.188, 0.2], [-0.5, -0.43], 0.004);
  }
  // hospital paper on the back section, a roll in brackets at the head
  tilt(bx(SHEET, [-0.3, 0.3], [my + mh, my + mh + 0.004], [-0.8, -0.3], 0.002, { res: 0.3 }));
  tilt(bx(SHEET, [-0.3, 0.3], [my + mh, my + mh + 0.004], [-0.8, -0.3], 0.002, { res: 0.3 }));
  for (const sx of [-1, 1]) bx(METAL, [sx * 0.36, sx * 0.322], [0.7, 0.72 + 0.03], [zb + 0.04, zb + 0.1], 0.004);
  cylinder(SHEET, 0, 0.735, zb + 0.075, 0.034, 0.62, { axis: 'x', seg: 14, res: 1 });
  cylinder(METAL, 0, 0.735, zb + 0.075, 0.009, 0.66, { axis: 'x', seg: 8, res: 1 });
  // pillow on the back section, folded blanket on the foot section
  const pil = roundedBox(SHEET, 0, my + mh + 0.035, -0.6, 0.46, 0.07, 0.26, 0.03, { seg: 2, res: 0.2, uv: 0.5 }); tilt(pil);
  roundedBox(BLANKET, 0, my + mh + 0.027, 0.55, 0.6, 0.05, 0.3, 0.02, { seg: 2, res: 0.2, uv: 0.5 });
  roundedBox(BLANKET, 0, my + mh + 0.07, 0.55, 0.58, 0.04, 0.28, 0.018, { seg: 2, res: 0.2, uv: 0.5 });
  bx(BLUE, [-0.292, -0.285], [my + mh + 0.05, my + mh + 0.09], [0.41, 0.69], 0.002); // a blue edge band on the fold
  // ---- headboard (teal) with a sign and push handles; footboard (teal) with a chart holder
  roundedBox(BOARD, 0, (0.3 + H) / 2, zb + 0.02, W, H - 0.3, 0.04, 0.016, { ...big, uv: 0.8 });
  for (const sx of [-1, 1]) bx(DARK, [sx * 0.26 - 0.07, sx * 0.26 + 0.07], [0.82, 0.836], [zb + 0.038, zb + 0.044], 0.006); // handle slots
  decal(SIGN, 0, 0.8, zb + 0.0412, 0.2, 0.083, '+z');
  roundedBox(BOARD, 0, 0.5, zf - 0.02, W, 0.34, 0.04, 0.016, { ...big, uv: 0.8 });
  bx(DARK, [-0.1, 0.1], [0.63, 0.645], [zf - 0.04, zf - 0.012], 0.006); // grab slot top
  decal(CHART, 0, 0.495, zf + 0.0012, 0.2, 0.26, '+z');
  bx(METAL, [-0.05, 0.05], [0.628, 0.64], [zf, zf + 0.006], 0.003);
  for (const s of [-1, 1]) bx(METAL, [s * 0.1 - 0.006, s * 0.1 + 0.006], [0.36, 0.47], [zf, zf + 0.004], 0.002); // hooks edge
  // ---- folding side rails, nurse-call button, latch
  for (const sx of [-1, 1]) {
    const x = sx * 0.378;
    for (const z of [-0.18, 0.12, 0.5]) { cylinder(FRAME, x, 0.585, z, 0.011, 0.34, { seg: 8, res: 1 }); }
    for (const y of [0.74, 0.62, 0.5]) cylinder(FRAME, x, y, 0.16, 0.011, 0.68 + 0.022, { axis: 'z', seg: 8, res: 2 });
    for (const z of [-0.18, 0.5]) cylinder(FRAME, x, 0.74, z, 0.015, 0.03, { seg: 8, bevel: 0.004, res: 1 });
    bx(METAL, [x - 0.012, x + 0.012], [0.41, 0.45], [0.09, 0.15], 0.004); // latch block on the frame
    bx(RED, [x - 0.008, x + 0.008], [0.425, 0.435], [0.1, 0.14], 0.003);
  }
  bx(WHITE, [0.372, 0.388], [0.66, 0.7], [0.4, 0.46], 0.005); // nurse call box on the right rail
  cylinder(BUTTON, 0.389, 0.68, 0.43, 0.012, 0.01, { axis: 'x', seg: 10, bevel: 0.003, res: 1 });
  bx(DARK, [0.386, 0.389], [0.66, 0.666], [0.4, 0.46], 0.001);
  // ---- crank handle for the leg section under the foot, with a folded grip
  cylinder(METAL, 0.2, 0.33, zf - 0.07, 0.007, 0.07, { axis: 'z', seg: 8, res: 1 });
  bx(METAL, [0.2 - 0.004, 0.2 + 0.004], [0.28, 0.335], [zf - 0.105, zf - 0.097], 0.003);
  cylinder(GREEN, 0.2, 0.28, zf - 0.075, 0.009, 0.04, { axis: 'z', seg: 8, bevel: 0.003, res: 1 });
  return { materials, textures };
}
