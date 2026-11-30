// Linked waiting seats (대기용 연결 의자): a row of seats bolted to one steel beam, with leg stations and rubber feet, padded armrests between
// the seats (posts, bolts), back supports, seat numbers (1, 2, 3 ...) and a name plate on the beam, bumper dots, and a thing left on a seat.
// Sitters face +z, the backs are at -z. Seat count follows the catalog size.
// Variants: 0 three moulded sky seats with tilted curved backs (a school bag on seat 3); 1 five blush padded seats with three wooden
// slats each on sage sled legs (a picture book); 2 four oak plank seats with two back rails on lilac flat-bar legs (a folded jacket).
import { roundedBox, cylinder, decal, transform, allParts } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, fabricTexture, metalTexture, labelTexture, drawing } from '../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1];
const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
const bx = (m, X, Y, Z, r = 0.006, o = {}) => { const [x0, x1] = [...X].sort((a, b) => a - b), [y0, y1] = [...Y].sort((a, b) => a - b), [z0, z1] = [...Z].sort((a, b) => a - b); return roundedBox(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, { seg: 1, res: 1, ...o }); };
const boundsOf = (P) => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); } for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; } return { min, max }; };
/** A flat quad p0..p3 with its own uv rectangle (an atlas cell); facing n (counter-clockwise seen from n). Excluded from the shade boxes. */
function cell(material, p, n, [u0, u1]) {
  const part = { material, positions: p.flat(), normals: [...n, ...n, ...n, ...n], uvs: [u0, 1, u1, 1, u1, 0, u0, 0], indices: [0, 1, 2, 0, 2, 3], decal: true };
  const a = p[1].map((v, k) => v - p[0][k]), b = p[2].map((v, k) => v - p[0][k]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0) part.indices = [0, 2, 1, 0, 3, 2];
  part.box = boundsOf(part.positions); allParts().push(part); return part;
}

const LOOKS = [
  { seat: PALETTE.sky, frame: PALETTE.steel, arm: PALETTE.warmGrey, accent: PALETTE.butter },
  { seat: PALETTE.blush, frame: PALETTE.sage, arm: PALETTE.sand, accent: PALETTE.mint },
  { seat: PALETTE.sand, frame: PALETTE.lilac, arm: PALETTE.cream, accent: PALETTE.peach },
];

export default async function make({ w: W, d: D, h: H, variant }) {
  const v = variant % 3, look = LOOKS[v], N = [3, 5, 4][v];
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: rgb(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  const SEAT = v === 0 ? tex('Seat', await paintTexture(look.seat, { seed: 121, chips: 0.95, size: 256 })) : v === 1 ? tex('Seat', await fabricTexture(look.seat, { seed: 123 })) : tex('Seat', await woodTexture('oak', { size: 256, seed: 125 }));
  const FRAME = v === 0 ? tex('Frame', await metalTexture(PALETTE.steel)) : tex('Frame', await paintTexture(look.frame, { seed: 127 + v, chips: 0.94, size: 256 }));
  const BACK = v === 1 ? tex('Slats', await woodTexture('birch', { size: 256, seed: 131 })) : v === 2 ? SEAT : tex('Back', await paintTexture(PALETTE.sky, { seed: 133, chips: 0.95, size: 256 }));
  const STEEL = tex('Steel', await metalTexture(PALETTE.steel));
  let a = `<svg xmlns="http://www.w3.org/2000/svg" width="${64 * N}" height="64">`;
  for (let i = 0; i < N; i++) a += `<rect x="${i * 64 + 3}" y="3" width="58" height="58" rx="12" fill="${hex(PALETTE.cream)}" stroke="${hex(look.accent, 0.8)}" stroke-width="4"/><text x="${i * 64 + 32}" y="45" font-family="WenQuanYi Zen Hei" font-size="38" fill="#6a5b48" text-anchor="middle">${i + 1}</text>`;
  const NUM = tex('Numbers', await drawing(a + '</svg>', 64 * N, 64));
  const PLATE = tex('Plate', await labelTexture([{ text: '대기석', size: 50, color: '#4f7f78' }, { text: '순서대로 앉아요', size: 22, color: '#8b7d70' }], { width: 300, height: 112, border: '#7fb0a8', out: [256, 96] }));
  const ARM = col('ArmPad', look.arm), DARKSTEEL = col('DarkSteel', PALETTE.steel, 0.66), BRASS = col('Brass', PALETTE.brass), DARK = col('Dark', [84, 78, 74]), RUBBER = col('Rubber', [80, 80, 82]), WHITE = col('White', PALETTE.white), CREAM = col('Cream', PALETTE.cream);
  const ACC = col('Accent', look.accent), PEACH = col('Peach', PALETTE.peach, 0.97), CLAY = col('Clay', PALETTE.clay, 0.95), NAVY = col('Navy', PALETTE.navy, 1.05), SAGE = col('Sage', PALETTE.sage, 0.92), BLUE = col('Blue', PALETTE.sky, 0.95);

  const zb = -D / 2, zf = D / 2, hx = W / 2, pitch = W / N, sw = pitch - 0.03, SY = 0.43;
  const sz0 = zb + 0.08, sz1 = zf, szc = (sz0 + sz1) / 2, bz = zb + 0.035, bmz = zb + 0.13, beamY = 0.27;
  const xc = (i) => -hx + pitch * (i + 0.5);
  // ---- the beam, its name plate, and leg stations
  bx(FRAME, [-hx + 0.04, hx - 0.04], [beamY - 0.035, beamY + 0.035], [bmz - 0.03, bmz + 0.03], 0.01, { uv: 0.4, res: 0.4 });
  bx(WHITE, [-0.13, 0.13], [beamY - 0.026, beamY + 0.026], [bmz + 0.0295, bmz + 0.032], 0.003);
  decal(PLATE, 0, beamY, bmz + 0.0328, 0.25, 0.047, '+z');
  const stations = N <= 3 ? [-hx + 0.12, hx - 0.12] : N === 4 ? [-hx + 0.12, 0, hx - 0.12] : [-hx + 0.12, -hx / 3, hx / 3, hx - 0.12];
  for (const x of stations) {
    for (const z of [zf - 0.06, zb + 0.06]) {
      if (v === 0) cylinder(FRAME, x, (0.02 + beamY) / 2, z, 0.0155, beamY - 0.02, { seg: 10, res: 1 });
      else if (v === 2) bx(FRAME, [x - 0.02, x + 0.02], [0.02, beamY], [z - 0.008, z + 0.008], 0.003, { uv: 0.4, res: 0.3 });
      if (v !== 1) { cylinder(RUBBER, x, 0.01, z, v === 0 ? 0.022 : 0.026, 0.02, { seg: 10, bevel: 0.004, res: 1 }); bx(DARKSTEEL, [x - 0.03, x + 0.03], [beamY - 0.04, beamY - 0.03], [z - 0.03, z + 0.03], 0.004); }
    }
    if (v === 1) { // sled leg: two posts joined by a floor tube, welded to the beam
      for (const z of [zf - 0.06, zb + 0.06]) cylinder(FRAME, x, (0.035 + beamY) / 2, z, 0.0145, beamY - 0.035, { seg: 10, res: 1 });
      cylinder(FRAME, x, 0.03, szc, 0.0145, zf - zb - 0.12, { axis: 'z', seg: 10, res: 1 }); for (const z of [zf - 0.06, zb + 0.06]) cylinder(FRAME, x, 0.03, z, 0.0185, 0.03, { seg: 10, bevel: 0.004, res: 1 });
      for (const z of [zf - 0.06, zb + 0.06]) cylinder(RUBBER, x, 0.008, z, 0.022, 0.016, { seg: 10, bevel: 0.003, res: 1 });
    } else cylinder(DARKSTEEL, x, 0.2, zf - 0.06, 0.0, 0.0, { seg: 3, caps: false, res: 1 });
    if (v === 0) cylinder(FRAME, x, 0.1, szc, 0.012, zf - zb - 0.12, { axis: 'z', seg: 8, res: 2 });
    if (v === 2) bx(FRAME, [x - 0.02, x + 0.02], [0.08, 0.1], [zb + 0.06, zf - 0.06], 0.004, { uv: 0.4, res: 0.3 });
    bx(WHITE, [x - 0.03, x + 0.03], [beamY - 0.002, beamY + 0.002], [zf - 0.12, zf - 0.07], 0.001); // (tiny trim)
  }
  // ---- seats, backs, numbers
  const seatT = v === 1 ? 0.07 : v === 2 ? 0.032 : 0.045;
  for (let i = 0; i < N; i++) {
    const x = xc(i);
    if (v === 0) {
      roundedBox(SEAT, x, SY - seatT / 2, szc, sw, seatT, sz1 - sz0, 0.02, { seg: 2, res: 0.2, uv: 0.7 });
      bx(DARKSTEEL, [x - 0.1, x + 0.1], [SY - seatT - 0.012, SY - seatT], [szc - 0.12, szc + 0.12], 0.004); // mounting plate under the seat
      roundedBox(BACK, x, 0.6, bz + 0.0, sw - 0.02, 0.28, 0.03, 0.012, { seg: 2, res: 0.2, uv: 0.7 });
      bx(DARK, [x - 0.06, x + 0.06], [0.705, 0.717], [bz + 0.0145, bz + 0.0165], 0.005); // a hand-hold slot
      for (const dx of [-0.06, 0, 0.06]) cylinder(DARK, x + dx, 0.655, bz + 0.0155, 0.009, 0.002, { axis: 'z', seg: 8, res: 1 }); // vent holes
    } else if (v === 1) {
      roundedBox(SEAT, x, SY - seatT / 2, szc, sw, seatT, sz1 - sz0, 0.028, { seg: 2, res: 0.2, uv: 0.5 });
      bx(BACK, [x - sw / 2, x + sw / 2], [SY - seatT - 0.02, SY - seatT], [sz0 + 0.02, sz1 - 0.02], 0.006, { uv: 0.4, res: 0.3 }); // wooden base board
      cylinder(WHITE, x, SY - 0.0, sz1 - 0.012, 0.0065, sw - 0.06, { axis: 'x', seg: 6, caps: false, res: 2 }); for (const sx of [-1, 1]) cylinder(WHITE, x + sx * (sw / 2 - 0.012), SY - 0.0, szc, 0.0065, sz1 - sz0 - 0.04, { axis: 'z', seg: 6, caps: false, res: 2 }); // contrast piping
      for (let k = 0; k < 3; k++) roundedBox(BACK, x - sw / 2 + sw * (k + 0.5) / 3, 0.57, bz, sw / 3 * 0.8, 0.3, 0.022, 0.008, { seg: 1, res: 0.3, uv: 0.5 });
    } else {
      for (let k = 0; k < 3; k++) roundedBox(SEAT, x, SY - seatT / 2, sz0 + 0.02 + (sz1 - sz0 - 0.04) * (k + 0.5) / 3 - 0.0, sw, seatT, (sz1 - sz0 - 0.04) / 3 - 0.012, 0.008, { seg: 1, res: 0.3, uv: 0.8 });
      bx(FRAME, [x - sw / 2 + 0.02, x - sw / 2 + 0.04], [SY - seatT - 0.025, SY - seatT], [sz0, sz1], 0.004, { uv: 0.4, res: 0.3 }); bx(FRAME, [x + sw / 2 - 0.04, x + sw / 2 - 0.02], [SY - seatT - 0.025, SY - seatT], [sz0, sz1], 0.004, { uv: 0.4, res: 0.3 });
      for (const y of [0.54, 0.65]) { roundedBox(BACK, x, y, bz, sw, 0.09, 0.025, 0.01, { seg: 1, res: 0.3, uv: 0.8 }); for (const s of [-1, 1]) cylinder(BRASS, x + s * (sw / 2 - 0.03), y, bz + 0.0135, 0.005, 0.003, { axis: 'z', seg: 6, res: 1 }); }
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) cylinder(BRASS, x + s * (sw / 2 - 0.03), SY + 0.0005, sz0 + 0.02 + (sz1 - sz0 - 0.04) * (k + 0.5) / 3, 0.005, 0.003, { seg: 6, res: 1 }); // plank screws
    }
    // back posts from the beam up to the back
    const bt = v === 0 ? 0.6 + 0.14 : v === 1 ? 0.57 + 0.15 : 0.65 + 0.045;
    for (const s of [-1, 1]) { cylinder(v === 1 ? FRAME : STEEL, x + s * (sw / 2 - 0.045), (beamY + bt - 0.02) / 2, bz - 0.0, 0.011, bt - 0.02 - beamY, { seg: 8, res: 1 }); bx(v === 1 ? FRAME : STEEL, [x + s * (sw / 2 - 0.045) - 0.009, x + s * (sw / 2 - 0.045) + 0.009], [beamY - 0.012, beamY + 0.012], [bz, bmz], 0.004); cylinder(BRASS, x + s * (sw / 2 - 0.045), v === 0 ? 0.6 + 0.02 : 0.58, bz + (v === 0 ? 0.016 : 0.012), 0.007, 0.006, { axis: 'z', seg: 8, bevel: 0.0015, res: 1 }); }
    if (v === 0) { const arc = bx(ARM, [x - sw / 2 + 0.01, x + sw / 2 - 0.01], [0.745, 0.7515], [bz - 0.014, bz + 0.0], 0.003); }
    // rubber bumper dots at the front edge of the seat, seat number on the back
    for (const s of [-1, 1]) cylinder(RUBBER, x + s * (sw / 2 - 0.05), SY - seatT - 0.004, zf - 0.04, 0.012, 0.008, { seg: 8, res: 1 });
    const cx = x, cy = v === 0 ? 0.57 : v === 1 ? 0.62 : 0.65, hz = bz + (v === 0 ? 0.0155 : v === 1 ? 0.0115 : 0.0135);
    if (v === 1) cell(NUM, [[cx - 0.025, cy - 0.025 - 0.0, hz + 0.0005], [cx + 0.025, cy - 0.025, hz + 0.0005], [cx + 0.025, cy + 0.025, hz + 0.0005], [cx - 0.025, cy + 0.025, hz + 0.0005]], [0, 0, 1], [i / N, (i + 1) / N]);
    else cell(NUM, [[cx - 0.025, cy - 0.025, hz], [cx + 0.025, cy - 0.025, hz], [cx + 0.025, cy + 0.025, hz], [cx - 0.025, cy + 0.025, hz]], [0, 0, 1], [i / N, (i + 1) / N]);
  }
  // ---- armrests with posts and bolts at every divider
  for (let k = 0; k <= N; k++) {
    const x = Math.min(hx - 0.03, Math.max(-hx + 0.03, -hx + pitch * k)), az = szc - 0.02;
    bx(ARM, [x - 0.026, x + 0.026], [0.6, 0.64], [az - 0.17, az + 0.15], 0.016, { uv: 0.4, res: 0.3 });
    cylinder(v === 1 ? FRAME : STEEL, x, (beamY + 0.6) / 2, az + 0.06, 0.0115, 0.6 - beamY, { seg: 8, res: 1 });
    bx(DARKSTEEL, [x - 0.025, x + 0.025], [0.585, 0.6], [az + 0.04, az + 0.08], 0.004);
    for (const z of [az - 0.1, az + 0.08]) cylinder(BRASS, x, 0.6405, z, 0.0055, 0.003, { seg: 6, res: 1 });
    cylinder(DARKSTEEL, x, beamY + 0.01, az + 0.06, 0.02, 0.014, { seg: 8, res: 1 });
  }
  // ---- something left on a seat
  const ix = xc(v === 0 ? 2 : v === 1 ? 1 : 3);
  if (v === 0) { // school bag leaning on the back
    const bgz = szc - 0.02;
    roundedBox(PEACH, ix, SY + 0.14, bgz, 0.26, 0.28, 0.12, 0.04, { seg: 2, res: 0.2 }); roundedBox(CLAY, ix, SY + 0.07, bgz + 0.07, 0.2, 0.12, 0.03, 0.012, { seg: 1, res: 0.3 });
    bx(DARK, [ix - 0.05, ix + 0.05], [SY + 0.255, SY + 0.265], [bgz + 0.058, bgz + 0.062], 0.002); cylinder(BRASS, ix, SY + 0.24, bgz + 0.063, 0.008, 0.004, { axis: 'z', seg: 8, res: 1 });
    for (const s of [-1, 1]) bx(CLAY, [ix + s * 0.08 - 0.012, ix + s * 0.08 + 0.012], [SY + 0.04, SY + 0.26], [bgz - 0.063, bgz - 0.058], 0.003); // straps on the back side
    bx(WHITE, [ix + 0.06, ix + 0.1], [SY + 0.2, SY + 0.236], [bgz + 0.058, bgz + 0.0605], 0.002); // name tag
  } else if (v === 1) { // a picture book, closed, with a bookmark
    const bk = roundedBox(ACC, ix, SY + 0.0125, szc + 0.02, 0.17, 0.025, 0.22, 0.004, { seg: 1, res: 0.3 }); transform(bk, { rotY: -12, about: [ix, SY, szc] });
    const pg = bx(CREAM, [ix - 0.082, ix + 0.082], [SY + 0.003, SY + 0.022], [szc + 0.02 - 0.106, szc + 0.02 + 0.112], 0.001); transform(pg, { rotY: -12, about: [ix, SY, szc] });
    const bm = bx(PEACH, [ix + 0.03, ix + 0.042], [SY + 0.026, SY + 0.0265], [szc + 0.02 + 0.09, szc + 0.02 + 0.15], 0.0005); transform(bm, { rotY: -12, about: [ix, SY, szc] });
  } else { // a folded jacket with a pocket and a zip
    roundedBox(NAVY, ix, SY + 0.04, szc, 0.3, 0.08, 0.3, 0.03, { seg: 2, res: 0.2 }); roundedBox(BLUE, ix, SY + 0.083, szc, 0.28, 0.02, 0.26, 0.008, { seg: 1, res: 0.3 }); bx(WHITE, [ix - 0.08, ix + 0.0], [SY + 0.07, SY + 0.0705], [szc + 0.15, szc + 0.152], 0.0005);
    cylinder(STEEL, ix - 0.04, SY + 0.04, szc + 0.152, 0.006, 0.003, { axis: 'z', seg: 6, res: 1 });
  }
  return { materials, textures, bake: { strength: 0.5 } };
}
