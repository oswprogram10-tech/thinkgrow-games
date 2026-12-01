// Double bed (더블 침대): a wooden bed with a headboard at the back (-z), mattress with piping and a label tag, a quilted
// duvet with a folded cuff, two pillows, a folded throw at the foot, rubber glides, brass bolts, small things on the headboard.
// Variants: 0 slatted birch bed with sky bedding (clock and books), 1 walnut platform bed with two drawers and a padded
// tufted headboard (blush bedding, lamp and plant), 2 pine bed braced with steel pipes and a centre leg (sage bedding, teddy bear).
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE, woodTexture, fabricTexture, labelTexture, drawing } from '../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1]; // linear, like the textures decode
const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
const bx = (m, X, Y, Z, r = 0.006, o = {}) => { const [x0, x1] = [...X].sort((a, b) => a - b), [y0, y1] = [...Y].sort((a, b) => a - b), [z0, z1] = [...Z].sort((a, b) => a - b); return roundedBox(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, { seg: 1, res: 1, ...o }); };
const FONT = 'WenQuanYi Zen Hei';

const LOOKS = [
  { wood: 'birch', bed: PALETTE.sky, accent: PALETTE.butter, case: PALETTE.white, tag: '꿈나라', tagBorder: '#9cc0d6' },
  { wood: 'walnut', bed: PALETTE.blush, accent: PALETTE.mint, case: PALETTE.ivory, tag: '포근포근', tagBorder: '#e0a0aa' },
  { wood: 'pine', bed: PALETTE.sage, accent: PALETTE.peach, case: PALETTE.white, tag: '쿨쿨', tagBorder: '#a9c090' },
];

export default async function make({ w: W, d: D, h: H, variant }) {
  const v = variant % 3, look = LOOKS[v];
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: rgb(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  const WOOD = tex('Wood', await woodTexture(look.wood, { size: v === 0 ? 384 : 256 }));
  const MATT = tex('Mattress', await fabricTexture(PALETTE.cream, { seed: 5 }));
  const DUVET = tex('Duvet', await fabricTexture(look.bed, { seed: 11 }));
  const CASE = tex('Pillowcase', await fabricTexture(look.case, { seed: 17 }));
  // a quilted top: stitched grid with little cross stitches
  const qw = W - 0.14, ql = (D - 0.095) * 0.72 - 0.30, nx = Math.max(3, Math.round(qw / 0.2)), ny = Math.max(3, Math.round(ql / 0.2));
  const PW = 512, PH = Math.min(512, Math.round(512 * ql / qw)), line = hex(look.bed, 0.8);
  let q = `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}"><rect width="${PW}" height="${PH}" fill="${hex(look.bed, 1.03)}"/>`;
  for (let i = 1; i < nx; i++) q += `<line x1="${(PW * i) / nx}" y1="0" x2="${(PW * i) / nx}" y2="${PH}" stroke="${line}" stroke-width="1.6" stroke-dasharray="6 5"/>`;
  for (let j = 1; j < ny; j++) q += `<line x1="0" y1="${(PH * j) / ny}" x2="${PW}" y2="${(PH * j) / ny}" stroke="${line}" stroke-width="1.6" stroke-dasharray="6 5"/>`;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const cx = PW * (i + 0.5) / nx, cy = PH * (j + 0.5) / ny; q += `<path d="M${cx - 4} ${cy - 4}L${cx + 4} ${cy + 4}M${cx + 4} ${cy - 4}L${cx - 4} ${cy + 4}" stroke="${line}" stroke-width="1.5"/>`; }
  const QUILT = tex('Quilt', await drawing(q + '</svg>', PW, PH));
  // folded throw: a soft stripe in the accent colour
  let st = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${hex(look.accent, 1.03)}"/>`;
  for (let i = 0; i < 8; i++) st += `<rect x="${i * 16 + 3}" y="0" width="${i % 2 ? 3 : 6}" height="128" fill="${hex(look.accent, i % 2 ? 0.93 : 0.97)}"/>`;
  const THROW = tex('Throw', await drawing(st + '</svg>', 128, 128));
  const TAG = tex('Tag', await labelTexture([{ text: look.tag, size: 34, color: '#6b5b4b' }], { width: 300, height: 64, border: look.tagBorder, radius: 12, out: [200, 44] }));
  const RUBBER = col('Rubber', [86, 84, 82]), BRASS = col('Brass', PALETTE.brass), STEEL = col('Steel', PALETTE.steel, 0.98);
  const DARK = col('Dark', [78, 70, 66]), WHITE = col('White', PALETTE.white), CREAM = col('Cream', PALETTE.cream);
  const accent = col('Accent', look.accent), accent2 = col('AccentDeep', look.accent, 0.82), bedc = col('BedColor', look.bed, 0.9);

  const zb = -D / 2, zf = D / 2, hx = W / 2, hbD = 0.07, mz0 = zb + hbD + 0.005, mz1 = zf - 0.02;
  const mw = W - 0.085, mh0 = 0.44, mh1 = 0.64;
  // what stands on top of the headboard decides where it ends
  const itemH = v === 0 ? 0.085 : v === 1 ? 0.1 : 0, capTop = H - itemH, capH = 0.05;
  const big = { seg: 3, res: 0.14 }, mid = { seg: 2, res: 0.25 }, tiny = { seg: 1, res: 1 };

  // ---- mattress, piping, label
  roundedBox(MATT, 0, (mh0 + mh1) / 2, (mz0 + mz1) / 2, mw, mh1 - mh0, mz1 - mz0, 0.05, { ...big, uv: 0.8 });
  for (const y of [0.475, 0.605]) {
    for (const sz of [-1, 1]) cylinder(MATT, 0, y, sz > 0 ? mz1 : mz0, 0.007, mw - 0.1, { axis: 'x', seg: 6, caps: false, res: 2 });
    for (const sx of [-1, 1]) cylinder(MATT, sx * mw / 2, y, (mz0 + mz1) / 2, 0.007, mz1 - mz0 - 0.1, { axis: 'z', seg: 6, caps: false, res: 2 });
  }
  decal(TAG, mw / 2 + 0.0012, 0.495, mz1 - 0.3, 0.2, 0.044, '+x');

  // ---- duvet with side flaps, a folded cuff, quilting
  const Ld = (mz1 - mz0) * 0.72, zdf = mz1 + 0.012, zdb = zdf - Ld, dw = W - 0.07;
  roundedBox(DUVET, 0, 0.652, (zdf + zdb) / 2, dw, 0.05, Ld, 0.022, { ...mid, uv: 0.7 });
  for (const sx of [-1, 1]) roundedBox(DUVET, sx * (dw / 2 - 0.011), 0.6, (zdf + zdb) / 2 - 0.012, 0.022, 0.11, Ld - 0.024, 0.01, { ...tiny, res: 0.5, uv: 0.7 });
  roundedBox(DUVET, 0, 0.6, zdf - 0.011, dw, 0.11, 0.022, 0.01, { ...tiny, res: 0.5, uv: 0.7 });
  roundedBox(CASE, 0, 0.671, zdb + 0.115, dw - 0.016, 0.07, 0.23, 0.032, { ...mid, uv: 0.7 });
  decal(QUILT, 0, 0.6775, (zdb + 0.23 + zdf - 0.03) / 2, qw, ql, 'up');

  // ---- pillows (leaning back against the headboard) and a folded throw at the foot
  const pz = mz0 + 0.24, px = W * 0.2, pwid = W * 0.18 + 0.2 > 0.56 ? 0.5 : 0.48;
  for (const s of [-1, 1]) {
    const p = roundedBox(CASE, s * px, 0.7, pz, pwid, 0.12, 0.36, 0.055, { seg: 3, res: 0.2, uv: 0.7 });
    transform(p, { rotX: -8, about: [s * px, 0.64, pz] });
  }
  if (v === 1) { // a small round-cornered cushion in front
    const c = roundedBox(accent, 0, 0.695, pz + 0.22, 0.3, 0.26, 0.09, 0.04, { seg: 2, res: 0.2 });
    transform(c, { rotX: -48, about: [0, 0.65, pz + 0.22] });
  }
  roundedBox(THROW, (v === 2 ? -1 : 0) * 0.1, 0.7, zdf - 0.2, W - 0.5 - (v === 2 ? 0.2 : 0), 0.05, 0.34, 0.02, { ...mid, uv: 0.4 });
  roundedBox(THROW, (v === 2 ? -1 : 0) * 0.1, 0.742, zdf - 0.2, W - 0.52 - (v === 2 ? 0.2 : 0), 0.04, 0.3, 0.018, { ...mid, uv: 0.4 });

  // ---- frame, headboard, glides (per variant)
  const rubber = (x, z, wd = 0.05) => cylinder(RUBBER, x, 0.007, z, wd / 2, 0.014, { seg: 10, bevel: 0.004, res: 1 });
  const cap = (x0, x1, zc, top = capTop) => roundedBox(WOOD, (x0 + x1) / 2, top - capH / 2, zc, x1 - x0, capH, hbD + 0.03, 0.02, { ...mid, uv: 1 });
  const bolt = (x, y, z) => cylinder(BRASS, x, y, z, 0.009, 0.006, { axis: 'x', seg: 8, res: 1 });
  if (v === 0) {
    // slatted headboard between two posts; low foot posts; legs with glides
    const pw = 0.06;
    for (const sx of [-1, 1]) {
      bx(WOOD, [sx * (hx - pw / 2) - pw / 2, sx * (hx - pw / 2) + pw / 2], [0.014, capTop], [zb, zb + hbD], 0.012, { uv: 1, res: 0.2 });
      bx(WOOD, [sx * (hx - pw / 2) - pw / 2, sx * (hx - pw / 2) + pw / 2], [0.014, 0.6], [zf - hbD + 0.01, zf], 0.012, { uv: 1, res: 0.2 });
      rubber(sx * (hx - pw / 2), zb + hbD / 2); rubber(sx * (hx - pw / 2), zf - hbD / 2 + 0.005);
      for (const y of [0.34, 0.425]) { bolt(sx * hx, y, zb + hbD / 2); bolt(sx * hx, y, zf - hbD / 2 + 0.005); }
      // side rails with a lip
      bx(WOOD, [sx * (hx - 0.04), sx * hx], [0.3, 0.46], [zb + 0.02, zf - 0.01], 0.012, { uv: 1, res: 0.3 });
    }
    cap(-hx, hx, zb + hbD / 2);
    const n = 11, inner = W - 2 * pw - 0.02, sw = inner / n * 0.72;
    for (let i = 0; i < n; i++) bx(WOOD, [-inner / 2 + (inner * (i + 0.5)) / n - sw / 2, -inner / 2 + (inner * (i + 0.5)) / n + sw / 2], [0.44, capTop - capH + 0.004], [zb + 0.012, zb + hbD - 0.012], 0.01, { uv: 0.6 });
    bx(WOOD, [-hx + pw, hx - pw], [0.46, 0.53], [zb + 0.01, zb + hbD - 0.01], 0.012, { uv: 1, res: 0.3 });
    bx(WOOD, [-hx + pw, hx - pw], [0.3, 0.46], [zf - 0.045, zf - 0.005], 0.012, { uv: 1, res: 0.3 }); // foot board
    // alarm clock and two books on top of the headboard
    const ty = capTop, cx = -W * 0.3, cz = zb + hbD / 2;
    cylinder(accent2, cx, ty + 0.037, cz, 0.037, 0.04, { axis: 'z', seg: 14, bevel: 0.008, res: 1 });
    cylinder(WHITE, cx, ty + 0.037, cz + 0.0205, 0.029, 0.004, { axis: 'z', seg: 14, res: 1 });
    bx(DARK, [cx - 0.0035, cx + 0.0035], [ty + 0.037, ty + 0.062], [cz + 0.0225, cz + 0.0245], 0.001, tiny);
    bx(DARK, [cx, cx + 0.02], [ty + 0.0345, ty + 0.0395], [cz + 0.0225, cz + 0.0245], 0.001, tiny);
    for (const s of [-0.025, 0.025]) cylinder(STEEL, cx + s, ty + 0.082, cz, 0.009, 0.01, { axis: 'z', seg: 8, res: 1 });
    bx(accent2, [W * 0.18, W * 0.18 + 0.16], [ty, ty + 0.026], [cz - 0.045, cz + 0.045], 0.004, tiny);
    bx(CASE, [W * 0.18 + 0.006, W * 0.18 + 0.158], [ty + 0.004, ty + 0.022], [cz - 0.04, cz + 0.046], 0.002, tiny);
    bx(bedc, [W * 0.19, W * 0.19 + 0.13], [ty + 0.026, ty + 0.05], [cz - 0.04, cz + 0.04], 0.004, tiny);
    bx(CASE, [W * 0.19 + 0.005, W * 0.19 + 0.128], [ty + 0.03, ty + 0.046], [cz - 0.035, cz + 0.042], 0.002, tiny);
    bx(CREAM, [W * 0.205, W * 0.205 + 0.11], [ty + 0.05, ty + 0.0585], [cz - 0.03, cz + 0.03], 0.003, tiny);
  } else if (v === 1) {
    // platform with a toe-kick, drawers on the foot side, a padded headboard
    const body0 = zb + hbD, top = 0.44;
    bx(DARK, [-hx + 0.04, hx - 0.04], [0.0, 0.08], [body0 + 0.02, zf - 0.04], 0.01, tiny); // recessed toe-kick shade
    roundedBox(WOOD, 0, 0.255, (body0 + zf) / 2 - 0.02, W - 0.03, 0.33, zf - body0 - 0.04, 0.02, { ...mid, uv: 1 });
    roundedBox(WOOD, 0, 0.42, (body0 + zf) / 2, W, 0.04, zf - body0, 0.02, { ...mid, uv: 1 });
    const dw = (W - 0.12) / 2, fz = zf - 0.04 + 0.002;
    for (const s of [-1, 1]) {
      roundedBox(WOOD, s * (dw / 2 + 0.01), 0.245, fz + 0.01, dw - 0.01, 0.27, 0.022, 0.008, { ...mid, uv: 0.9 });
      bx(DARK, [s * (dw / 2 + 0.01) - 0.07, s * (dw / 2 + 0.01) + 0.07], [0.335, 0.349], [fz + 0.0215, fz + 0.0235], 0.006, tiny);
      cylinder(BRASS, s * (dw / 2 + 0.01), 0.282, fz + 0.0255, 0.012, 0.008, { axis: 'z', seg: 10, bevel: 0.002, res: 1 });
    }
    // padded headboard in a walnut frame, tufted with buttons
    const hbTop = capTop - capH;
    roundedBox(MATT, 0, (0.2 + hbTop) / 2, zb + hbD / 2, W - 0.1, hbTop - 0.2, hbD - 0.01, 0.03, { ...mid, uv: 0.8 });
    for (const sx of [-1, 1]) bx(WOOD, [sx * (hx - 0.025) - 0.025, sx * (hx - 0.025) + 0.025], [0.014, capTop], [zb, zb + hbD], 0.01, { uv: 1, res: 0.25 });
    cap(-hx, hx, zb + hbD / 2);
    bx(WOOD, [-hx, hx], [0.2, 0.26], [zb, zb + hbD], 0.012, { uv: 1, res: 0.3 });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
      const x = -((W - 0.28) / 2) + ((W - 0.28) * i) / 6 + (r ? (W - 0.28) / 12 : 0); if (r && i === 6) continue;
      cylinder(CASE, x, r ? 0.77 : 0.72, zb + hbD - 0.003, 0.012, 0.012, { axis: 'z', seg: 8, bevel: 0.003, res: 1 });
    }
    for (const sx of [-1, 1]) { rubber(sx * (hx - 0.025), zb + 0.03, 0.04); rubber(sx * (hx - 0.025), zf - 0.04, 0.04); }
    // lamp (with a shade) and a little plant on the headboard
    const ty = capTop, cz = zb + hbD / 2, lx = -W * 0.3;
    cylinder(accent2, lx, ty + 0.007, cz, 0.032, 0.014, { seg: 12, bevel: 0.005, res: 1 });
    cylinder(BRASS, lx, ty + 0.04, cz, 0.006, 0.06, { seg: 6, res: 1 });
    cylinder(CREAM, lx, ty + 0.077, cz, 0.04, 0.046, { seg: 14, bevel: 0.01, res: 1 });
    cylinder(accent, W * 0.26, ty + 0.021, cz, 0.026, 0.042, { seg: 10, bevel: 0.005, res: 1 });
    cylinder(DARK, W * 0.26, ty + 0.043, cz, 0.022, 0.004, { seg: 10, res: 1 });
    for (const [dx, dz, rz, h] of [[-0.012, 0, 16, 0.05], [0.012, 0.004, -16, 0.045], [0, -0.012, 4, 0.055]]) {
      const lf = bx(col('Leaf' + dx, PALETTE.sage, 0.85), [W * 0.26 + dx - 0.008, W * 0.26 + dx + 0.008], [ty + 0.043, ty + 0.043 + h], [cz + dz - 0.004, cz + dz + 0.004], 0.003, tiny);
      transform(lf, { rotZ: rz, about: [W * 0.26 + dx, ty + 0.043, cz + dz] });
    }
  } else {
    // pine bed braced with steel pipes, a centre leg, horizontal plank headboard
    const pw = 0.055;
    for (const sx of [-1, 1]) {
      const xc = sx * (hx - pw / 2), xr = [xc - pw / 2, xc + pw / 2];
      bx(WOOD, xr, [0.014, H], [zb, zb + hbD], 0.016, { uv: 1, res: 0.2 });
      bx(WOOD, xr, [0.014, 0.58], [zf - hbD + 0.01, zf], 0.016, { uv: 1, res: 0.2 });
      rubber(xc, zb + hbD / 2); rubber(xc, zf - hbD / 2 + 0.005);
      bx(WOOD, [sx * (hx - 0.045), sx * hx], [0.32, 0.46], [zb + 0.02, zf - 0.01], 0.012, { uv: 1, res: 0.3 });
      cylinder(STEEL, xc, 0.17, (zb + zf) / 2, 0.012, zf - zb - hbD - 0.02, { axis: 'z', seg: 8, res: 2 });
      for (const z of [zb + hbD / 2, zf - hbD / 2 + 0.005]) { bx(STEEL, [xc - 0.032, xc + 0.032], [0.15, 0.19], [z - 0.032, z + 0.032], 0.01, tiny); bolt(sx * hx, 0.4, z); }
    }
    for (const z of [zb + hbD / 2, zf - hbD / 2 + 0.005]) cylinder(STEEL, 0, 0.17, z, 0.012, W - 0.11 - 0.02, { axis: 'x', seg: 8, res: 2 });
    // centre beam and leg
    bx(WOOD, [-0.03, 0.03], [0.38, 0.44], [zb + hbD, zf - 0.04], 0.008, { uv: 1, res: 0.3 });
    bx(WOOD, [-0.03, 0.03], [0.014, 0.38], [-0.04, 0.02], 0.01, { uv: 1, res: 0.2 }); rubber(-0.01, -0.01, 0.06);
    // three planks on the headboard, the top one capped
    const hbTop = H, plank = (hbTop - 0.46) / 3;
    for (let i = 0; i < 3; i++) roundedBox(WOOD, 0, 0.46 + plank * (i + 0.5), zb + hbD / 2, W - 2 * pw - 0.004, plank - 0.012, hbD - 0.016, 0.012, { seg: 2, res: 0.3, uv: 1.1 });
    cap(-hx, hx, zb + hbD / 2, H);
    // teddy bear sitting on the bed
    const tx = W * 0.24, tz = mz0 + 0.62, ty = 0.64, bear = col('Bear', PALETTE.sand, 0.98), muzzle = col('Muzzle', PALETTE.cream);
    roundedBox(bear, tx, ty + 0.075, tz, 0.13, 0.13, 0.1, 0.05, { seg: 2, res: 1 });
    roundedBox(bear, tx, ty + 0.19, tz + 0.005, 0.1, 0.09, 0.09, 0.04, { seg: 2, res: 1 });
    for (const s of [-1, 1]) {
      roundedBox(bear, tx + s * 0.04, ty + 0.238, tz - 0.005, 0.036, 0.036, 0.024, 0.017, { seg: 1, res: 1 });
      roundedBox(muzzle, tx + s * 0.04, ty + 0.238, tz + 0.008, 0.02, 0.02, 0.006, 0.009, { seg: 1, res: 1 });
      const arm = roundedBox(bear, tx + s * 0.082, ty + 0.1, tz + 0.012, 0.04, 0.085, 0.045, 0.019, { seg: 1, res: 1 });
      transform(arm, { rotZ: s * -14, about: [tx + s * 0.075, ty + 0.14, tz] });
      roundedBox(bear, tx + s * 0.035, ty + 0.022, tz + 0.045, 0.05, 0.044, 0.075, 0.02, { seg: 1, res: 1 });
      cylinder(DARK, tx + s * 0.022, ty + 0.205, tz + 0.05, 0.0065, 0.004, { axis: 'z', seg: 8, res: 1 });
      roundedBox(muzzle, tx + s * 0.035, ty + 0.022, tz + 0.083, 0.03, 0.03, 0.006, 0.012, { seg: 1, res: 1 });
    }
    roundedBox(muzzle, tx, ty + 0.178, tz + 0.052, 0.05, 0.036, 0.03, 0.015, { seg: 1, res: 1 });
    roundedBox(DARK, tx, ty + 0.19, tz + 0.068, 0.02, 0.012, 0.01, 0.005, { seg: 1, res: 1 });
    // a bow tie
    roundedBox(accent2, tx, ty + 0.143, tz + 0.052, 0.045, 0.018, 0.012, 0.006, { seg: 1, res: 1 });
  }
  return { materials, textures };
}
