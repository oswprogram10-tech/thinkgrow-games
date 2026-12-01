// Accessibility/care transport, prp187. Each variant was measured and colour-sampled
// from its own original GLB, including COLOR_0 (the original material factors are white).
// Keep the wagon pull handle at -z and the stroller push handle at +z.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, fabricTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import sharp from 'sharp';

const ORIGINALS = {
  'v96-child-passenger-wagon-001-v1': { type: 'wagon', variant: 1, paint: [0.450785786, 0.597201765, 0.644479692], wood: [0.603827357, 0.450785786, 0.287440836], length: 1.30, wheelZ: [0.6509, -0.2259] },
  'v96-child-passenger-wagon-003-v1': { type: 'wagon', variant: 3, paint: [0.686685324, 0.502886474, 0.577580452], wood: [0.603827357, 0.450785786, 0.287440836], length: 1.46, wheelZ: [0.6621, -0.3171] },
  'v96-child-passenger-wagon-002-v1': { type: 'wagon', variant: 2, paint: [0.545724452, 0.617206573, 0.396755219], wood: [0.603827357, 0.450785786, 0.287440836], length: 1.38, wheelZ: [0.6565, -0.2715] },
  'v96-baby-stroller-001-v1': { type: 'stroller', variant: 1, paint: [0.450785786, 0.597201765, 0.644479692], seatWidth: 0.48, canopyWidth: 0.58, canopyFront: -0.1715 },
  'v96-baby-stroller-003-v1': { type: 'stroller', variant: 3, paint: [0.686685324, 0.502886474, 0.577580452], seatWidth: 0.71, canopyWidth: 0.80, canopyFront: -0.2615 },
  'v96-baby-stroller-002-v1': { type: 'stroller', variant: 2, paint: [0.545724452, 0.617206573, 0.396755219], wood: [0.603827357, 0.450785786, 0.287440836], canopyWidth: 0.58, canopyFront: -0.2165 },
};
// All six originals independently contain these same four colours, on the same parts.
const RUBBER_RGB = [0.124771819, 0.165132195, 0.194617838];
const FRAME_RGB = [0.116970666, 0.184474990, 0.226965874];
const IVORY_RGB = [0.854992628, 0.806952238, 0.686685324];
const TUBE_RGB = [0.332451522, 0.407240212, 0.439657182];
const M = { paint: 0, cloth: 1, ivory: 2, lining: 3, frame: 4, tube: 5, rubber: 6, wood: 7, stitch: 8, web: 9, label: 10, bolt: 11, ivoryStitch: 12, mesh: 13 };
const LOW = { seg: 1, res: 4, uv: 0.4 };
const srgb = v => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
const linear = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const tint = (rgb, white = PALETTE.white, gain = 1) => [...rgb.map((v, i) => Math.min(1, v * gain / linear(white[i] / 255))), 1];
const flat = (rgb, gain = 1) => [...rgb.map(v => v * gain), 1];

function soft(m, x, y, z, w, h, d, radius = 0.009) {
  return roundedBox(m, x, y, z, w, h, d, radius, (m === M.cloth || m === M.lining) ? { ...LOW, uv: 0.16 } : LOW);
}
function rod(m, a, b, radius = 0.012, seg = 8) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d);
  const p = cylinder(m, 0, 0, 0, radius, length, { seg, res: 5 });
  return transform(p, { rotX: Math.asin(d[2] / length) * 180 / Math.PI, rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
}
function bolt(x, y, z, axis = 'x', radius = 0.009) {
  const p = cylinder(M.bolt, x, y, z, radius, 0.0054, { axis, seg: 8, res: 5 });
  if (axis === 'x') decal(M.frame, x + Math.sign(x) * 0.0029, y, z, radius * 1.1, 0.0018, x < 0 ? '-x' : '+x');
  return p;
}
function patch(key, x, y, z, w, h, facing = '+z', mat = M.label) {
  const regions = { wagon: [0, 0, 256, 96], stroll: [256, 0, 256, 96], lock: [0, 96, 128, 64], brake: [128, 96, 128, 64], cot: [256, 96, 256, 64], seam: [0, 160, 256, 32], mesh: [256, 160, 256, 96], care: [0, 192, 256, 64] };
  const [u, v, dw, dh] = regions[key];
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * dh) / 256 : (u + n * dw) / 512);
  return p;
}

function wheels({ wheelX, wheelY, wheelZ, radius, width, spokes }) {
  for (const side of [-1, 1]) for (const z of wheelZ) {
    const x = side * wheelX;
    // Original tyre radius/width/centres and original ground clearance, not a scaled body.
    const tyre = cylinder(M.rubber, x, wheelY, z, radius, width, { axis: 'x', seg: 16, bevel: 0.009, res: 5, uv: 0.14 });
    for (let i = 1; i < tyre.positions.length; i += 3) tyre.positions[i] = wheelY + (tyre.positions[i] - wheelY) * wheelY / radius;
    tyre.box.min[1] = 0; tyre.box.max[1] = 2 * wheelY;
    const outer = wheelX + width / 2;
    cylinder(M.ivory, side * (outer + 0.007), wheelY, z, radius * 0.64, 0.020, { axis: 'x', seg: 12, res: 5 });
    cylinder(M.frame, side * (outer + 0.020), wheelY, z, radius * 0.45, 0.010, { axis: 'x', seg: 12, res: 5 });
    // Preserve each original's three-, four-, or five-spoke wheel hubs.
    for (let i = 0; i < spokes; i++) {
      const angle = i * Math.PI * 2 / spokes;
      const spoke = box(M.ivory, side * (outer + 0.027), wheelY + Math.cos(angle) * radius * 0.22, z + Math.sin(angle) * radius * 0.22, 0.012, radius * 0.53, 0.014);
      transform(spoke, { rotX: angle * 180 / Math.PI, about: [side * (outer + 0.027), wheelY + Math.cos(angle) * radius * 0.22, z + Math.sin(angle) * radius * 0.22] });
    }
    cylinder(M.tube, side * (wheelX + 0.091), wheelY, z, radius * 0.20, 0.018, { axis: 'x', seg: 10, res: 5 });
    bolt(side * (wheelX + 0.097), wheelY, z, 'x', radius * 0.075);
    // Shallow tread marks sit on the upper tyre: small, softly used, never jagged.
    for (const angle of [-0.8, 0, 0.8]) {
      const p = box(M.web, x, wheelY + Math.cos(angle) * wheelY * 0.994, z + Math.sin(angle) * radius * 0.994, width * 0.65, 0.003, 0.011);
      transform(p, { rotX: angle * 180 / Math.PI, about: [x, wheelY + Math.cos(angle) * wheelY * 0.994, z + Math.sin(angle) * radius * 0.994] });
    }
  }
  for (const z of wheelZ) rod(M.frame, [-wheelX, wheelY, z], [wheelX, wheelY, z], 0.023, 8);
}

function wagon(row, cfg) {
  const { d: D, h: H } = row, L = cfg.length, cy = 0.16573774507091;
  const z1 = D / 2, z0 = z1 - L, zc = (z0 + z1) / 2, floor = 0.36573774507091;
  wheels({ wheelX: 0.395, wheelY: cy, wheelZ: cfg.wheelZ, radius: 0.17, width: 0.13, spokes: cfg.variant + 2 });
  soft(M.frame, 0, cy + 0.034, zc, 0.5846, 0.12, cfg.variant === 1 ? 1.1782 : cfg.variant === 2 ? 1.247 : 1.3158, 0.014);
  for (const x of [-0.27, 0.27]) soft(M.frame, x, 0.302, zc, 0.043, 0.148, L - 0.14, 0.008);
  soft(M.wood, 0, floor + 0.025, zc, 0.79, 0.05, L, 0.012);
  // Four painted walls, the original open top, and the original ivory benches.
  for (const side of [-1, 1]) soft(M.paint, side * 0.379, floor + 0.18, zc, 0.032, 0.36, L, 0.012);
  for (const z of [z0 + 0.016, z1 - 0.0175]) soft(M.paint, 0, floor + 0.18, z, 0.79, 0.36, 0.032, 0.012);
  for (const side of [-1, 1]) {
    // Folded top hem and subtle sewn edge on the same coloured side wall.
    box(M.stitch, side * 0.396, floor + 0.317, zc, 0.002, 0.003, L - 0.09);
    for (const z of [z0 + 0.075, z1 - 0.075]) bolt(side * 0.398, floor + 0.070, z);
  }
  const benchZ = [z1 - 0.26 - (cfg.variant - 1) * 0.04, z1 - 1.04 - (cfg.variant - 1) * 0.04];
  for (const z of benchZ) {
    soft(M.lining, 0, floor + 0.060, z, 0.65, 0.10, 0.30, 0.026);
    for (const x of [-0.15, 0.15]) box(M.web, x, floor + 0.111, z, 0.025, 0.005, 0.247);
    soft(M.tube, 0, floor + 0.114, z + 0.015, 0.052, 0.016, 0.040, 0.005);
    for (const x of [-0.275, 0.275]) box(M.ivoryStitch, x, floor + 0.111, z, 0.003, 0.001, 0.23);
  }
  // The ivory reinforcing strips stay on the handle end, with the original count.
  for (let i = 0; i < cfg.variant; i++) soft(M.ivory, 0.237 - i * 0.237, floor + 0.18, z0 - 0.004, 0.030, 0.288, 0.012, 0.004);
  const gripY = cfg.variant === 1 ? H - 0.025 : 0.87573774507091;
  rod(M.tube, [0, 0.315, z0 - 0.02], [0, gripY, -D / 2 + 0.025], 0.025);
  cylinder(M.frame, 0, gripY, -D / 2 + 0.025, 0.025, 0.40, { axis: 'x', seg: 12, res: 5 });
  for (const x of [-0.13, 0.13]) cylinder(M.web, x, gripY, -D / 2 + 0.025, 0.025, 0.075, { axis: 'x', seg: 10, res: 5 });
  cylinder(M.tube, 0, 0.334, z0 - 0.009, 0.052, 0.065, { axis: 'x', seg: 10, res: 5 });
  patch('wagon', 0, floor + 0.211, z1 - 0.0003, 0.286, 0.107);
  patch('lock', -0.245, floor + 0.21, z0 - 0.011, 0.096, 0.049, '-z');
  soft(M.cloth, 0.402, floor + 0.16, zc, 0.014, 0.14, 0.29, 0.006);
  patch('care', 0.4095, floor + 0.16, zc, 0.235, 0.059, '+x');
  decal(M.stitch, 0.4096, floor + 0.216, zc, 0.25, 0.003, '+x');
  // Rear parking pedal, with the label beside it rather than on a floating sign.
  soft(M.frame, 0, 0.275, cfg.wheelZ[0] + 0.024, 0.22, 0.025, 0.07, 0.008);
  patch('brake', 0, 0.289, cfg.wheelZ[0] + 0.024, 0.15, 0.05, 'up');
  if (cfg.variant !== 1) {
    for (const x of [-0.34, 0.34]) for (const z of [zc - 0.55, zc + 0.55]) {
      rod(M.tube, [x, floor + 0.31, z], [x, H - 0.048, z], 0.017);
      soft(M.frame, x, floor + 0.323, z, 0.043, 0.047, 0.045, 0.006);
    }
    soft(M.cloth, 0, H - 0.0275, zc, 0.86, 0.055, 1.33, 0.022);
    for (const x of [-0.4302, 0.4302]) decal(M.stitch, x, H - 0.032, zc, 1.24, 0.003, x < 0 ? '-x' : '+x');
    for (const z of [zc - 0.6652, zc + 0.6652]) decal(M.stitch, 0, H - 0.032, z, 0.78, 0.003, z < zc ? '-z' : '+z');
  }
}

function hood(row, cfg) {
  const H = row.h, W = cfg.canopyWidth, z0 = cfg.canopyFront, z1 = 0.1785;
  // Original open-ended gabled hood, with a softened ridge and fabric valances.
  const xs = [-0.5, -0.46, -0.32, 0, 0.32, 0.46, 0.5];
  const drops = [0.11, 0.080, 0.042, 0, 0.042, 0.080, 0.11];
  const p = { material: M.lining, positions: [], normals: [], uvs: [], indices: [] };
  for (let side = 0; side < 2; side++) for (let i = 0; i < xs.length - 1; i++) {
    const a = [xs[i] * W, H - drops[i] - side * 0.009], b = [xs[i + 1] * W, H - drops[i + 1] - side * 0.009];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), sign = side ? -1 : 1;
    const n = [-dy / len * sign, dx / len * sign, 0], base = p.positions.length / 3;
    p.positions.push(a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], z1, a[0], a[1], z1);
    for (let j = 0; j < 4; j++) p.normals.push(...n);
    p.uvs.push(0, 0, 0.2, 0, 0.2, 1, 0, 1);
    p.indices.push(...(side ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2]));
  }
  p.box = { min: [-W / 2, H - 0.119, z0], max: [W / 2, H, z1] };
  allParts().push(p);
  for (const side of [-1, 1]) {
    soft(M.lining, side * (W / 2 - 0.008), H - 0.20, (z0 + z1) / 2, 0.016, 0.18, z1 - z0, 0.007);
    box(M.ivory, side * (W / 2 + 0.0002), H - 0.276, (z0 + z1) / 2, 0.001, 0.005, z1 - z0 - 0.025);
    cylinder(M.tube, side * (W / 2 - 0.003), H - 0.255, z1 - 0.025, 0.018, 0.012, { axis: 'x', seg: 8, res: 5 });
  }
  // Sewn binding follows both open ends without raising the catalog height.
  for (const z of [z0 - 0.0008, z1 + 0.0008]) for (let i = 0; i < xs.length - 1; i++) {
    rod(M.ivoryStitch, [xs[i] * W, H - drops[i] - 0.004, z], [xs[i + 1] * W, H - drops[i + 1] - 0.004, z], 0.0025, 6);
  }
}

function stroller(row, cfg) {
  const wheelY = 0.11699134946181883, wheelX = row.w / 2 - 0.10, centerZ = -0.0715;
  wheels({ wheelX, wheelY, wheelZ: [0.2885, -0.4315], radius: 0.12, width: 0.13, spokes: cfg.variant + 2 });
  soft(M.frame, 0, 0.140991349, centerZ, cfg.variant === 3 ? 0.592 : 0.481, 0.12, 0.86, 0.018);
  for (const x of [-0.26, 0.26]) {
    rod(M.tube, [x, 0.220, -0.4315], [x, 0.986991349, 0.5285], 0.020);
    rod(M.tube, [x, 0.220, 0.2885], [x, 0.776991349, -0.2415], 0.0125);
    rod(M.tube, [x, 0.656991349, 0.1585], [x, 0.986991349, 0.5285], 0.020);
    cylinder(M.frame, x, 0.505, -0.04, 0.035, 0.029, { axis: 'x', seg: 10, res: 5 });
    bolt(Math.sign(x) * 0.279, 0.505, -0.04, 'x', 0.012);
  }
  cylinder(M.frame, 0, 0.986991349, 0.5285, 0.023, 0.52, { axis: 'x', seg: 12, res: 5 });
  // Open lower storage basket between the frame members.
  const bw = cfg.variant === 3 ? 0.40 : 0.34;
  box(M.web, 0, 0.253, centerZ, bw, 0.016, 0.41);
  for (const side of [-1, 1]) box(M.frame, side * (bw / 2 - 0.006), 0.294, centerZ, 0.012, 0.09, 0.41);
  for (const z of [centerZ - 0.20, centerZ + 0.20]) box(M.frame, 0, 0.294, z, bw, 0.09, 0.012);
  for (const side of [-1, 1]) patch('mesh', side * (bw / 2 + 0.0004), 0.294, centerZ, 0.368, 0.067, side < 0 ? '-x' : '+x', M.mesh);
  if (cfg.variant === 2) {
    // This original is a carrycot, not the seated body of the other two variants.
    const low = 0.426991349, z0 = -0.4665, z1 = 0.3235;
    soft(M.wood, 0, low + 0.025, centerZ, 0.53, 0.05, 0.79, 0.010);
    for (const side of [-1, 1]) soft(M.paint, side * 0.249, low + 0.14, centerZ, 0.032, 0.28, 0.79, 0.012);
    for (const z of [z0 + 0.016, z1 - 0.016]) soft(M.paint, 0, low + 0.14, z, 0.53, 0.28, 0.032, 0.012);
    for (const x of [0.159, 0]) soft(M.ivory, x, low + 0.14, z0 - 0.004, 0.030, 0.224, 0.012, 0.004);
    soft(M.lining, 0, 0.501, 0.18, 0.385, 0.047, 0.20, 0.017);
    for (const side of [-1, 1]) {
      box(M.stitch, side * 0.2655, low + 0.245, centerZ, 0.002, 0.003, 0.70);
      bolt(side * 0.269, low + 0.06, z0 + 0.05);
    }
    patch('cot', 0, low + 0.17, z1 + 0.001, 0.245, 0.061);
  } else {
    const W = cfg.seatWidth;
    soft(M.cloth, 0, 0.476991349, centerZ, W, 0.13, 0.55, 0.030);
    soft(M.cloth, 0, 0.676991349, 0.1685, W, 0.43, 0.065, 0.025);
    for (const x of [-W / 2 + 0.025, W / 2 - 0.025]) box(M.stitch, x, 0.543, centerZ, 0.003, 0.002, 0.46);
    // The padded back faces +z; the child looks -z, exactly like the originals.
    soft(M.cloth, 0, 0.668, 0.207, W - 0.10, 0.155, 0.016, 0.013);
    patch('stroll', 0, 0.669, 0.216, 0.242, 0.091);
    const seats = cfg.variant === 3 ? [-0.17, 0.17] : [0];
    for (const sx of seats) {
      for (const side of [-1, 1]) {
        const spread = cfg.variant === 3 ? 0.09 : 0.125;
        rod(M.web, [sx + side * spread, 0.806, 0.132], [sx + side * 0.027, 0.602, 0.123], 0.010, 6);
        box(M.web, sx + side * spread, 0.548, -0.075, 0.026, 0.009, 0.21);
      }
      soft(M.tube, sx, 0.602, 0.119, 0.059, 0.042, 0.020, 0.008);
    }
    for (const x of [-W / 2 + 0.065, W / 2 - 0.065]) decal(M.stitch, x, 0.669, 0.2165, 0.003, 0.12, '+z');
    rod(M.tube, [-W / 2, 0.655, -0.2315], [W / 2, 0.655, -0.2315], 0.016);
    if (cfg.variant === 3) rod(M.tube, [0, 0.540, -0.2515], [0, 0.684, 0.1285], 0.018);
  }
  hood(row, cfg);
  // Rear brake and small operational markings. All geometry stays in the catalog box.
  soft(M.frame, 0, 0.225, 0.291, 0.19, 0.024, 0.065, 0.007);
  patch('brake', 0, 0.238, 0.291, 0.14, 0.045, 'up');
  patch('lock', 0.281, 0.510, -0.040, 0.050, 0.028, '+x');
}

async function sharedTextures(wood) {
  const dark = '#536c75', ivory = '#eee8d8';
  // Keep the style recipes, but make their variation fine enough for a small prop.
  const quiet = async (t, amount) => ({ ...t, data: await sharp(t.data).linear([amount, amount, amount], PALETTE.white.map(v => v * (1 - amount))).jpeg({ quality: 88 }).toBuffer(), mime: 'image/jpeg' });
  return [
    await quiet(await paintTexture(PALETTE.white, { size: 128, chips: 1, seed: 187 }), 0.32),
    await quiet(await fabricTexture(PALETTE.white, { size: 128, seed: 187 }), 0.35),
    await metalTexture(PALETTE.white, { size: 64, seed: 187 }),
    await woodTexture({ ...WOODS.oak, base: (wood || [0.603827357, 0.450785786, 0.287440836]).map(v => srgb(v) * 255) }, { size: 128, seed: 187, marks: false }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="${ivory}"/>
      <g fill="none" stroke="${dark}" stroke-width="2"><rect x="6" y="6" width="244" height="84" rx="14"/><rect x="262" y="6" width="244" height="84" rx="14"/></g>
      <g fill="${dark}" font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <text x="128" y="47" font-size="30">함께 타요</text><text x="128" y="75" font-size="16">안전띠를 매요 · 01</text>
        <text x="384" y="47" font-size="29">돌봄 산책</text><text x="384" y="75" font-size="17">천천히 함께 가요</text>
        <text x="64" y="122" font-size="16">고정 확인</text><text x="64" y="146" font-size="17">LOCK</text>
        <text x="192" y="122" font-size="17">주차</text><text x="192" y="146" font-size="16">BRAKE</text>
        <text x="384" y="135" font-size="27">편안한 산책</text>
        <text x="128" y="221" font-size="22">어린이와 함께</text><text x="128" y="247" font-size="16">손잡이를 꼭 잡아요</text>
      </g>
      <path d="M 8 176 H 248" stroke="${dark}" stroke-width="2" stroke-dasharray="4 5"/>
      <g fill="none" stroke="${dark}" stroke-width="1" opacity="0.35"><path d="M256 176H512M256 192H512M256 208H512M256 224H512M256 240H512"/><path d="M272 160V256M288 160V256M304 160V256M320 160V256M336 160V256M352 160V256M368 160V256M384 160V256M400 160V256M416 160V256M432 160V256M448 160V256M464 160V256M480 160V256M496 160V256"/></g>
    </svg>`, 512, 256),
  ];
}

export default async function make(row) {
  const cfg = ORIGINALS[row.short];
  if (!cfg) throw new Error(`prp187: unexpected asset ${row.short}`);
  if (cfg.type === 'wagon') wagon(row, cfg); else stroller(row, cfg);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`prp187 vertex budget exceeded: ${points}`);
  const textures = await sharedTextures(cfg.wood);
  return {
    materials: [
      { name: 'Original-colour body panels', texture: 0, color: tint(cfg.paint) },
      { name: 'Original-colour upholstery and canopy', texture: 1, color: tint(cfg.paint) },
      { name: 'Original ivory hardware', texture: 0, color: tint(IVORY_RGB) },
      { name: 'Original ivory fabric', texture: 1, color: tint(IVORY_RGB) },
      { name: 'Original blue-grey chassis and grips', texture: 0, color: tint(FRAME_RGB) },
      { name: 'Original brushed frame tubes', texture: 2, color: tint(TUBE_RGB) },
      { name: 'Original blue-grey tyres', texture: 0, color: tint(RUBBER_RGB) },
      { name: 'Original warm tan wood floor', texture: 3 },
      { name: 'Matching fine seams', color: flat(cfg.paint, 0.80) },
      { name: 'Woven safety straps and tread', texture: 1, color: tint(FRAME_RGB, PALETTE.white, 0.76) },
      { name: 'Shared Korean care labels', texture: 4 },
      { name: 'Recessed steel fasteners', texture: 2, color: tint(TUBE_RGB, PALETTE.white, 1.12) },
      { name: 'Ivory fabric binding and stitching', color: flat(IVORY_RGB, 0.82) },
      { name: 'Woven storage basket mesh', texture: 4, color: [...FRAME_RGB.map((v, i) => v / IVORY_RGB[i]), 1] },
    ],
    textures,
    bake: { rays: 32, far: 0.14, strength: 0.24 },
  };
}
