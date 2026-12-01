// Six source-matched L/U desks: retain each original top, support positions, panels and rails.
import { allParts, box, roundedBox, cylinder, transform } from '../../kit.mjs';
import { footprint, desktop, printed, disc, fitEnvelope } from './_bundle-prp135-geometry.mjs';
import { M, makeMaterials } from './_bundle-prp135-materials.mjs';

const small = { seg: 1, res: 2, uv: 0.4 };
const frameOpt = { seg: 1, res: 0.4, uv: 0.4 };
const soft = (m, x, y, z, w, h, d, r = 0.004, opt = small) => roundedBox(m, x, y, z, w, h, d, r, opt);
const screw = (x, y, z, facing = '+z') => disc(M.ART, 5, x, y, z, 0.007, facing, 8);

function legs(W, D, underside, kind, variant) {
  const sw = W / (kind === 'L' ? 1.8 : 2.1), sd = D / (kind === 'L' ? 1.25 : 1.3);
  const reinforced = variant === 2;
  const x = W / 2 - (reinforced ? 0.08 * sw : 0.07), z = D / 2 - (reinforced ? 0.08 * sd : 0.07);
  const tw = reinforced ? 0.045 * sw : 0.045, td = reinforced ? 0.045 * sd : 0.045;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    soft(M.FRAME, sx * x, (underside + 0.018) / 2, sz * z, tw, underside - 0.018, td, 0.005, frameOpt);
    soft(M.RUBBER, sx * x, 0.009, sz * z, tw + 0.004, 0.018, td + 0.004, 0.004);
    soft(M.METAL, sx * x, underside - 0.011, sz * z, tw + 0.025, 0.015, td + 0.02, 0.003);
    screw(sx * x, underside - 0.050, sz * z + td / 2 + 0.0003);
  }
  // Slim mounting rails connect the original corner legs, including the exposed left L return.
  for (const sx of [-1, 1]) soft(M.FRAME, sx * x, underside - 0.019, 0, tw * 0.72, 0.026, 2 * z, 0.004, frameOpt);
  if (reinforced) {
    for (const sx of [-1, 1]) soft(M.FRAME, sx * x, 0.13, 0, tw, 0.035, D - 0.10 * sd, 0.005, frameOpt);
    soft(M.FRAME, 0, 0.4624, -D * 0.33, 2 * x, 0.055, 0.04 * sd, 0.006, frameOpt);
    for (const sx of [-1, 1]) {
      screw(sx * x, 0.13, z + td / 2 + 0.0003);
      screw(sx * (x - 0.045), 0.4624, -D * 0.33 + 0.02 * sd + 0.0003);
    }
  }
  return { x, z };
}

function panels(W, D, underside, kind) {
  const sw = W / (kind === 'L' ? 1.8 : 2.1), sd = D / (kind === 'L' ? 1.25 : 1.3);
  const x = W / 2 - 0.09 * sw, t = 0.055 * sw, depth = D - 0.08 * sd;
  for (const sx of [-1, 1]) {
    soft(M.FRAME, sx * x, (underside + 0.015) / 2, 0, t, underside - 0.015, depth, 0.008, { seg: 2, res: 0.5, uv: 0.5 });
    soft(M.RUBBER, sx * x, 0.0075, 0, t - 0.005, 0.015, depth - 0.035, 0.004);
    const facing = sx > 0 ? '+x' : '-x', face = sx * (x + t / 2 + 0.0002);
    for (const zz of [-depth / 2 + 0.045, depth / 2 - 0.045]) for (const yy of [0.065, underside - 0.065]) screw(face, yy, zz, facing);
    printed(M.ART, 8, face, 0.19, -depth * 0.20, 0.27, 0.045, facing);
    printed(M.ART, 7, face, 0.41, 0.05, 0.11, 0.075, facing);
  }
  soft(M.FRAME, 0, 0.4624, -D * 0.38, W - 0.16 * sw, 0.065, 0.04 * sd, 0.006, frameOpt);
  for (const sx of [-1, 1]) screw(sx * (x - 0.05), 0.4624, -D * 0.38 + 0.02 * sd + 0.0003);
  return { x, z: depth / 2 - 0.035 };
}

function underDesk(W, D, underside, kind) {
  const width = W * 0.40, z = -D * 0.46, y = underside - 0.072;
  soft(M.FRAME, 0, y, z, width, 0.012, 0.085, 0.004);
  for (const sx of [-1, 1]) box(M.FRAME, sx * (width / 2 - 0.018), (y + underside) / 2, z, 0.016, underside - y, 0.04);
  soft(M.FRAME, 0, y + 0.016, z + 0.035, width, 0.03, 0.012, 0.004);
  printed(M.ART, 9, width * 0.28, y + 0.015, z + 0.0412, 0.075, 0.022, '+z');
  // A small bag hook on the inside of the right return stays clear of the approach.
  const hookX = kind === 'L' ? W * 0.34 : W * 0.375, hookZ = D * 0.21;
  soft(M.METAL, hookX, underside - 0.008, hookZ, 0.05, 0.012, 0.032, 0.003);
  soft(M.METAL, hookX, underside - 0.03, hookZ + 0.006, 0.014, 0.045, 0.016, 0.004);
  soft(M.METAL, hookX, underside - 0.051, hookZ + 0.017, 0.014, 0.016, 0.035, 0.004);

  // A shallow two-compartment pencil drawer below the back run, opening toward +z.
  const dw = Math.min(0.48, W * 0.27), dd = Math.min(0.25, D * 0.22), dh = 0.075;
  const dx = 0, dy = underside - dh / 2, dz = -D / 2 + dd / 2 + 0.10;
  soft(M.FRAME, dx, dy, dz, dw, dh, dd, 0.009, { seg: 2, res: 0.4, uv: 0.45 });
  for (const offset of [-0.017, 0.017]) {
    soft(M.FRAME, dx, dy + offset, dz + dd / 2 + 0.001, dw * 0.94, 0.028, 0.012, 0.005, small);
    cylinder(M.METAL, dx, dy + offset, dz + dd / 2 + 0.011, 0.009, 0.016, { axis: 'z', seg: 8, bevel: 0.002, res: 0.08 });
    soft(M.METAL, dx, dy + offset, dz + dd / 2 + 0.022, 0.072, 0.009, 0.008, 0.003);
    for (const sx of [-1, 1]) screw(sx * dw * 0.40, dy + offset, dz + dd / 2 + 0.008);
  }
  printed(M.ART, 10, dx + dw * 0.30, dy + 0.017, dz + dd / 2 + 0.008, Math.min(0.11, dw * 0.25), 0.018, '+z');
}

function stationery(W, D, H, top, kind, variant) {
  const cover = [M.BLUSH, M.SKY, M.SAGE][variant], x = kind === 'L' ? W * 0.33 : W * 0.375;
  const z = D * 0.15, bw = 0.245, bd = 0.185;
  soft(cover, x, top + 0.001, z, bw, 0.002, bd, 0.004);
  box(M.PAPER, x + 0.002, top + 0.0052, z, bw - 0.009, 0.0064, bd - 0.008);
  soft(cover, x, top + 0.0092, z, bw, 0.0016, bd, 0.0006);
  box(cover, x - bw / 2 + 0.009, top + 0.005, z, 0.016, 0.01, bd - 0.004);
  printed(M.ART, 2, x + 0.01, top + 0.0102, z, 0.17, 0.15);
  printed(M.ART, 12, x + 0.002, top + 0.0052, z + (bd - 0.008) / 2 + 0.0001, bw - 0.015, 0.006, '+z');
  // An elastic closure and a slim page ribbon give the closed exercise book a real binding.
  box(M.FRAME, x + bw * 0.414, top + 0.0105, z, 0.009, 0.0006, bd - 0.004);
  soft(M.ERASER, x - bw * 0.14, top + 0.0015, z + bd / 2 + 0.008, 0.012, 0.001, 0.019, 0.0004);

  const paperX = -W * 0.09, paperZ = -D * 0.29;
  const page = box(M.PAPER, paperX, top + 0.0005, paperZ, 0.235, 0.001, 0.16);
  const pagePrint = printed(M.ART, 3, paperX, top + 0.0011, paperZ, 0.22, 0.149);
  for (const p of [page, pagePrint]) transform(p, { rotY: -7, about: [paperX, top, paperZ] });
  const rulerX = -W * 0.29, rulerZ = -D * 0.21;
  soft(M.PENCIL, rulerX, top + 0.001, rulerZ, 0.245, 0.002, 0.025, 0.0006);
  printed(M.ART, 4, rulerX, top + 0.0021, rulerZ, 0.24, 0.023);
  // A softly routed pencil channel stays on the ivory surface and uses its matching edge tone.
  soft(M.EDGE, -W * 0.29, top + 0.00025, -D * 0.16, 0.22, 0.0005, 0.012, 0.0002);

  // Exactly 12 mm high: the highest pencil ring fixes the total catalog height at H.
  const pz = D * 0.32, py = top + 0.006;
  cylinder(M.PENCIL, x - 0.008, py, pz, 0.006, 0.153, { axis: 'x', seg: 8, res: 1 });
  cylinder(M.TIP, x - 0.093, py, pz, 0.0043, 0.017, { axis: 'x', seg: 8, res: 1 });
  cylinder(M.LEAD, x - 0.104, py, pz, 0.0022, 0.006, { axis: 'x', seg: 8, res: 1 });
  cylinder(M.METAL, x + 0.074, py, pz, 0.006, 0.012, { axis: 'x', seg: 8, res: 1 });
  cylinder(M.ERASER, x + 0.088, py, pz, 0.006, 0.016, { axis: 'x', seg: 8, res: 1 });
  for (const sx of [-1, 1]) {
    cylinder(M.METAL, sx * W * 0.32, top + 0.00065, -D * 0.42, 0.0295, 0.0013, { seg: 12, res: 1 });
    disc(M.ART, 6, sx * W * 0.32, top + 0.0014, -D * 0.42, 0.028);
  }
  if (variant === 2) {
    const joinZ = kind === 'L' ? -D * 0.05 + 0.028 : -D * 0.10 + 0.028;
    const centers = kind === 'L' ? [W * 0.30] : [-W * 0.375, W * 0.375];
    const length = kind === 'L' ? W * 0.40 - 0.045 : W * 0.25 - 0.045;
    for (const joinX of centers) box(M.EDGE, joinX, top + 0.00015, joinZ, length, 0.0003, 0.0011);
  }
  printed(M.ART, kind === 'L' ? 0 : 1, x, top - 0.027, D / 2 + 0.0001, 0.17, 0.039, '+z');
}

export default async function make(row) {
  const { w: W, d: D, h: H, short } = row;
  const kind = short.includes('-l-desk-') ? 'L' : 'U';
  const variant = short.includes('-003-') ? 1 : short.includes('-002-') ? 2 : 0;
  const top = H - 0.012, underside = top - 0.06;
  desktop(M.TOP, M.EDGE, footprint(W, D, kind), top);
  if (variant === 1) panels(W, D, underside, kind);
  else legs(W, D, underside, kind, variant);
  underDesk(W, D, underside, kind);
  stationery(W, D, H, top, kind, variant);
  fitEnvelope(W, D, H);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp135: ${short} exceeds the 6000 point budget (${points})`);
  return { ...await makeMaterials(short), bake: { strength: 0.32, far: 0.16 } };
}
