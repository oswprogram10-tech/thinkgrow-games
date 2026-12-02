// Source-faithful care and rest furniture. The original COLOR_0 pigments are
// copied per asset; the shared geometry adds attached upholstery and hardware
// details while preserving each catalog footprint and front (+z).
import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const ORIGINAL = {
  'interior-plus-carefurniture-006-v1': { wood: [161, 116, 70], cover: [101, 147, 128], ivory: [206, 194, 166] },
  'interior-plus-carefurniture-005-v1': { wood: [161, 116, 70], cover: [130, 128, 168] },
  'interior-plus-carefurniture-002-v1': { wood: [161, 116, 70], cover: [134, 156, 100], ivory: [206, 194, 166] },
  'interior-plus-carefurniture-001-v1': { wood: [161, 116, 70], ivory: [206, 194, 166], accent: [118, 151, 163] },
  'interior-plus-carefurniture-004-v1': { wood: [161, 116, 70], ivory: [206, 194, 166], accent: [171, 139, 88], rail: [93, 116, 122] },
  'interior-plus-carefurniture-003-v1': { wood: [161, 116, 70], cover: [173, 125, 136], ivory: [206, 194, 166] },
};

const M = { wood: 0, cover: 1, ivory: 2, accent: 3, steel: 4, hardware: 5, rubber: 6, stitch: 7, inlay: 8, paper: 9, print: 10 };
const byteColor = (rgb) => [...rgb.map((c) => c / 255), 1];
const shade = (rgb, k) => rgb.map((c) => Math.max(0, Math.min(255, Math.round(c * k))));
const SIMPLE = { seg: 1, res: 1, uv: 0.5 };
const rb = (mat, x, y, z, w, h, d, r = 0.008, opts = SIMPLE) => roundedBox(mat, x, y, z, w, h, d, r, opts);
const slab = (mat, x, y, z, w, h, d) => box(mat, x, y, z, w, h, d, { res: 0 });
const cyl = (mat, x, y, z, radius, length, axis = 'y', seg = 8) => cylinder(mat, x, y, z, radius, length, { axis, seg, res: 1 });

function line(mat, a, b, radius = 0.0022, seg = 6) {
  const delta = b.map((v, i) => v - a[i]);
  const length = Math.hypot(...delta);
  if (length < 0.001) return null;
  const part = cyl(mat, 0, 0, 0, radius, length, 'y', seg);
  transform(part, {
    rotX: Math.atan2(delta[2], Math.hypot(delta[0], delta[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI,
    move: a.map((v, i) => v + delta[i] / 2),
  });
  return part;
}

function faceBolt(x, y, z, radius = 0.005) {
  cyl(M.hardware, x, y, z, radius, 0.0035, 'z', 8);
  slab(M.rubber, x, y, z + 0.0019, radius * 1.12, 0.0015, 0.0008);
}

function sideBolt(x, y, z, side, radius = 0.005) {
  cyl(M.hardware, x, y, z, radius, 0.0035, 'x', 8);
  rb(M.rubber, x + side * 0.002, y, z, 0.001, 0.0014, radius * 1.1, 0.0004);
}

function careTag(x, y, z, w = 0.23, h = 0.082) {
  // Shallow card and its printed face sit flush on the +z-facing apron.
  rb(M.paper, x, y, z - 0.004, w + 0.018, h + 0.014, 0.008, 0.006);
  decal(M.print, x, y, z + 0.0003, w, h, '+z');
  for (const dx of [-1, 1]) faceBolt(x + dx * (w / 2 + 0.004), y, z - 0.001, 0.0028);
}

function softPillow(x, y, z, w, h, d, material = M.ivory, tilt = 0) {
  const center = [x, y, z];
  const pad = rb(material, x, y, z, w, h, d, Math.min(w, h, d) * 0.22, { seg: 2, res: 0.8, uv: 0.35 });
  if (tilt) transform(pad, { rotX: tilt, about: center });
  // A quiet inset seam and four small tack stitches make the cushion read as sewn fabric.
  const faceZ = z + d / 2 - 0.004;
  line(M.stitch, [x - w * 0.30, y - h * 0.25, faceZ], [x + w * 0.30, y - h * 0.25, faceZ], 0.0015);
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) cyl(M.stitch, x + dx * w * 0.34, y + dy * h * 0.32, faceZ, 0.003, 0.0015, 'z', 6);
  return pad;
}

function upholsterDetails(cx, yTop, cz, width, depth, split = false) {
  const zFront = cz + depth / 2 - 0.004;
  line(M.stitch, [cx - width * 0.42, yTop - 0.004, zFront], [cx + width * 0.42, yTop - 0.004, zFront], 0.0018);
  line(M.stitch, [cx - width * 0.42, yTop - 0.004, cz - depth / 2 + 0.015], [cx + width * 0.42, yTop - 0.004, cz - depth / 2 + 0.015], 0.0015);
  if (split) {
    line(M.stitch, [cx, yTop - 0.003, cz - depth * 0.34], [cx, yTop - 0.003, cz + depth * 0.34], 0.0017);
  }
  for (const dx of [-0.25, 0.25]) cyl(M.stitch, cx + width * dx, yTop - 0.002, cz, 0.005, 0.0015, 'y', 7);
}

function labelArt() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="140">
    <rect width="320" height="140" rx="18" fill="#fff4dd"/>
    <rect x="6" y="6" width="308" height="128" rx="14" fill="none" stroke="#a58a62" stroke-width="5"/>
    <path d="M28 96H292" stroke="#d4c09a" stroke-width="3"/>
    <text x="160" y="64" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="39" font-weight="bold" fill="#554b40">편히 쉬어요</text>
    <text x="160" y="121" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="20" fill="#71634f">돌봄 · 휴식</text>
  </svg>`, 256, 112);
}

function buildMaterials(source) {
  const cover = source.cover || source.accent || source.ivory;
  const accent = source.accent || source.ivory || source.cover || [206, 194, 166];
  return [
    { name: 'Original warm tan timber', color: byteColor(source.wood) },
    { name: 'Original upholstery pigment', color: byteColor(cover) },
    { name: 'Original warm ivory', color: byteColor(source.ivory || [206, 194, 166]) },
    { name: 'Original small pillow accent', color: byteColor(accent) },
    { name: 'Original care rail steel', color: byteColor(source.rail || [170, 180, 184]) },
    { name: 'Brushed furniture fasteners', color: [0.68, 0.68, 0.64, 1] },
    { name: 'Soft rubber feet and inset slots', color: [0.19, 0.17, 0.145, 1] },
    { name: 'Subtle same-hue upholstery stitching', color: byteColor(shade(cover, 0.86)) },
    { name: 'Timber grain lines and edge inlay', color: byteColor(shade(source.wood, 0.86)) },
    { name: 'Warm paper care-card backing', color: [0.91, 0.84, 0.69, 1] },
    { name: 'Shared Korean care label', texture: 0 },
  ];
}

function sofaAndDaybed(row) {
  const { w: W, d: D, h: H } = row;
  const armW = Math.min(0.17, W * 0.105);
  const armX = W / 2 - armW / 2;
  // A low timber plinth, exposed corner legs, and rounded apron faces.
  rb(M.wood, 0, 0.275, 0, W - 0.10, 0.31, D - 0.09, 0.018, { seg: 1, res: 0.8, uv: 0.8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(M.wood, sx * (W / 2 - 0.026), 0.105, sz * (D / 2 - 0.026), 0.052, 0.21, 0.052, 0.009);
    rb(M.rubber, sx * (W / 2 - 0.026), 0.012, sz * (D / 2 - 0.026), 0.055, 0.024, 0.055, 0.008);
  }
  rb(M.wood, 0, 0.294, D / 2 - 0.065, W - 0.08, 0.29, 0.11, 0.014);
  rb(M.wood, 0, 0.294, -D / 2 + 0.065, W - 0.08, 0.29, 0.11, 0.014);
  for (const sx of [-1, 1]) rb(M.wood, sx * (W / 2 - 0.065), 0.29, 0, 0.11, 0.28, D - 0.14, 0.015);
  // The original tall upholstered back remains behind the sitter (+z is the open/front side).
  const backD = 0.19;
  const backY = (0.405 + H) / 2;
  rb(M.cover, 0, backY, -D / 2 + backD / 2, W - 0.105, H - 0.405, backD, 0.035, { seg: 2, res: 0.8, uv: 0.45 });
  // Two distinct seat pads and the original ivory arm blocks.
  const seatW = (W - 2 * armW - 0.075) / 2;
  const seatD = D - 0.205;
  for (const sx of [-1, 1]) {
    const x = sx * (seatW / 2 + 0.0375);
    const seatY = 0.494;
    rb(M.cover, x, seatY, 0.045, seatW, 0.17, seatD, 0.035, { seg: 2, res: 0.8, uv: 0.4 });
    upholsterDetails(x, seatY + 0.085, 0.045, seatW, seatD, false);
    const backFace = -D / 2 + backD + 0.002;
    line(M.stitch, [x - seatW * 0.43, 0.72, backFace], [x + seatW * 0.43, 0.72, backFace], 0.0018);
    for (const dx of [-0.23, 0.23]) cyl(M.stitch, x + seatW * dx, 0.73, backFace, 0.006, 0.002, 'z', 7);
  }
  for (const sx of [-1, 1]) {
    rb(M.ivory, sx * armX, 0.58, 0, armW, 0.38, D - 0.02, 0.028, { seg: 2, res: 0.8, uv: 0.5 });
    for (const sz of [-1, 1]) faceBolt(sx * (W / 2 - 0.012), 0.47, sz * (D / 2 - 0.10), 0.0045);
    // Fine timber pin stripes stay within the original warm-wood apron.
    for (const yy of [0.20, 0.37]) line(M.inlay, [sx * (W / 2 - 0.13), yy, D / 2 - 0.009], [-sx * (W / 2 - 0.13), yy, D / 2 - 0.009], 0.0015);
  }
  // Quiet stitched quilting on the continuous back, aligned with the two seats.
  const stitchedBack = -D / 2 + backD + 0.004;
  for (const x of [-W * 0.31, 0, W * 0.31]) {
    line(M.stitch, [x, 0.64, stitchedBack], [x, H - 0.09, stitchedBack], 0.0017);
    for (const y of [0.67, 0.76, 0.85]) cyl(M.stitch, x, y, stitchedBack + 0.001, 0.0042, 0.0015, 'z', 6);
  }
  // A small loose ivory rest cushion, kept clear of the original arm and back silhouette.
  const pillowX = -W * 0.22;
  softPillow(pillowX, 0.66, -D / 2 + backD + 0.075, 0.24, 0.19, 0.105, M.ivory, -5);
  // A folded throw and a narrow woven fold at the open end.
  rb(M.ivory, W * 0.20, 0.593, D / 2 - 0.21, Math.min(0.38, W * 0.27), 0.035, 0.22, 0.014, { seg: 1, res: 0.8, uv: 0.3 });
  line(M.stitch, [W * 0.20 - 0.12, 0.612, D / 2 - 0.28], [W * 0.20 + 0.12, 0.612, D / 2 - 0.28], 0.0015);
  // Card, fixing screws, and paired seam marks on the front apron.
  careTag(0, 0.294, D / 2 - 0.004, 0.25, 0.078);
  for (const sx of [-1, 1]) for (const z of [-D / 2 + 0.11, D / 2 - 0.12]) {
    faceBolt(sx * (W / 2 - 0.10), 0.295, z, 0.004);
  }
  for (const x of [-W * 0.36, 0, W * 0.36]) line(M.inlay, [x, 0.17, D / 2 - 0.009], [x, 0.34, D / 2 - 0.009], 0.0013);
  // Guarantee exact catalog limits after adding details and keep the object centred.
}

function sectionalBench(row) {
  const { w: W, d: D, h: H } = row;
  const backD = 0.20;
  // The broad wood foundation and four short block feet match the original low L bench.
  rb(M.wood, 0, 0.265, 0, W - 0.10, 0.37, D - 0.085, 0.02, { seg: 1, res: 0.8, uv: 0.8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(M.wood, sx * (W / 2 - 0.028), 0.072, sz * (D / 2 - 0.028), 0.056, 0.144, 0.056, 0.008);
    rb(M.rubber, sx * (W / 2 - 0.028), 0.01, sz * (D / 2 - 0.028), 0.058, 0.02, 0.058, 0.006);
  }
  // Main run: two seat cushions beneath one long back. The short return makes the original right-hand L.
  for (const x of [-0.49, 0.49]) {
    rb(M.cover, x, 0.50, 0.035, 0.91, 0.17, D - 0.17, 0.034, { seg: 2, res: 0.8, uv: 0.42 });
    upholsterDetails(x - 0.08, 0.585, 0.035, 0.84, D - 0.17, true);
  }
  rb(M.cover, W / 2 - 0.12, 0.50, -0.13, 0.24, 0.17, 0.93, 0.032, { seg: 2, res: 0.8, uv: 0.4 });
  upholsterDetails(W / 2 - 0.12, 0.585, -0.13, 0.24, 0.93, false);
  rb(M.cover, 0, (0.405 + H) / 2, -D / 2 + backD / 2, W - 0.04, H - 0.405, backD, 0.035, { seg: 2, res: 0.8, uv: 0.42 });
  // Padded return on the right and the original cream end blocks at the exposed ends.
  rb(M.cover, W / 2 - 0.11, (0.405 + H) / 2, -0.13, 0.22, H - 0.405, 0.94, 0.034, { seg: 2, res: 0.8, uv: 0.42 });
  const backFace = -D / 2 + backD + 0.004;
  for (const x of [-0.78, -0.26, 0.26, 0.78]) {
    line(M.stitch, [x, 0.62, backFace], [x, H - 0.075, backFace], 0.0017);
    for (const y of [0.68, 0.77]) cyl(M.stitch, x, y, backFace + 0.001, 0.0038, 0.0014, 'z', 6);
  }
  rb(M.ivory, -W / 2 + 0.09, 0.58, -0.25, 0.18, 0.38, 0.39, 0.025, { seg: 2, res: 0.8, uv: 0.5 });
  rb(M.ivory, 0.51, 0.58, -0.36, 0.18, 0.38, 0.40, 0.025, { seg: 2, res: 0.8, uv: 0.5 });
  // Seat piping, a small pillow, corner bolts, and a shared Korean care badge.
  line(M.stitch, [-0.90, 0.587, D / 2 - 0.12], [0.28, 0.587, D / 2 - 0.12], 0.0017);
  line(M.stitch, [-W / 2 + 0.12, 0.59, -D / 2 + 0.23], [W / 2 - 0.22, 0.59, -D / 2 + 0.23], 0.0016);
  softPillow(-0.62, 0.68, -D / 2 + backD + 0.07, 0.23, 0.18, 0.10, M.ivory, -4);
  for (const x of [-W / 2 + 0.14, W / 2 - 0.14]) for (const y of [0.17, 0.36]) faceBolt(x, y, D / 2 - 0.015, 0.004);
  careTag(0.42, 0.29, D / 2 - 0.01, 0.24, 0.075);
  for (const x of [-0.97, -0.94, -0.91]) line(M.inlay, [x, 0.18, D / 2 - 0.01], [x, 0.34, D / 2 - 0.01], 0.0013);
}

function chaise(row) {
  const { w: W, d: D, h: H } = row;
  // Four low warm-wood feet, side rails, and a shallow support deck.
  for (const sx of [-1, 1]) for (const z of [-0.58, 0.55]) {
    rb(M.wood, sx * (W / 2 - 0.065), 0.13, z, 0.072, 0.26, 0.075, 0.01);
    rb(M.rubber, sx * (W / 2 - 0.065), 0.012, z, 0.075, 0.024, 0.078, 0.007);
  }
  rb(M.wood, 0, 0.31, 0.14, W - 0.07, 0.17, 1.20, 0.018, { seg: 1, res: 0.8, uv: 0.7 });
  for (const sx of [-1, 1]) rb(M.wood, sx * (W / 2 - 0.035), 0.29, 0.10, 0.07, 0.22, 1.32, 0.012);
  // Flat calf/seat area at the front and a reclined back section that rises toward -z.
  rb(M.cover, 0, 0.426, 0.296, W, 0.13, 1.046, 0.032, { seg: 2, res: 0.8, uv: 0.42 });
  const slopeCenter = [0, 0.65, -0.52];
  const backPad = rb(M.cover, ...slopeCenter, W, 0.70, 0.18, 0.034, { seg: 2, res: 0.8, uv: 0.42 });
  transform(backPad, { rotX: -40, about: slopeCenter });
  const woodBack = rb(M.wood, 0, 0.59, -0.56, W - 0.08, 0.50, 0.10, 0.012, { seg: 1, res: 0.8, uv: 0.6 });
  transform(woodBack, { rotX: -40, about: [0, 0.59, -0.56] });
  // Hinge plates and release pivots read clearly at both outer sides.
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - 0.018);
    rb(M.hardware, x, 0.48, -0.22, 0.018, 0.09, 0.18, 0.006);
    cyl(M.steel, x, 0.51, -0.22, 0.026, 0.036, 'x', 10);
    sideBolt(sx * (W / 2 - 0.01), 0.46, -0.22, sx, 0.006);
    line(M.inlay, [x, 0.34, 0.46], [x, 0.34, 0.67], 0.002);
  }
  // Upholstery welt and three restrained stitched channels on the resting surface.
  for (const sx of [-1, 1]) {
    line(M.stitch, [sx * (W / 2 - 0.018), 0.494, -0.18], [sx * (W / 2 - 0.018), 0.494, 0.79], 0.0018);
    line(M.stitch, [sx * (W / 2 - 0.018), 0.48, 0.60], [sx * (W / 2 - 0.018), 0.48, 0.79], 0.0014);
  }
  for (const z of [-0.06, 0.20, 0.44]) {
    line(M.stitch, [-W * 0.38, 0.495, z], [W * 0.38, 0.495, z], 0.0016);
  }
  const slopePoint = (x, y, z) => [x, slopeCenter[1] + y * Math.cos(-40 * Math.PI / 180) - z * Math.sin(-40 * Math.PI / 180),
    slopeCenter[2] + y * Math.sin(-40 * Math.PI / 180) + z * Math.cos(-40 * Math.PI / 180)];
  for (const z of [-0.19, 0, 0.19]) {
    line(M.stitch, slopePoint(-W * 0.38, 0.354, z), slopePoint(W * 0.38, 0.354, z), 0.0017);
  }
  // A wood-edge label, discreet bumpers, and fasteners finish the chaise frame.
  careTag(0, 0.31, D / 2 - 0.04, 0.23, 0.071);
  for (const sx of [-1, 1]) for (const z of [-0.66, 0.60]) faceBolt(sx * (W / 2 - 0.025), 0.32, z, 0.004);
}

function bed(row, care) {
  const { w: W, d: D, h: H } = row;
  const legX = W / 2 - 0.055;
  const endZ = D / 2 - 0.075;
  // Warm timber legs, side rails, cross slats, and two distinct end boards.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(M.wood, sx * legX, 0.20, sz * endZ, 0.075, 0.40, 0.085, 0.012);
    rb(M.rubber, sx * legX, 0.014, sz * endZ, 0.078, 0.028, 0.088, 0.008);
  }
  for (const sx of [-1, 1]) rb(M.wood, sx * (W / 2 - 0.044), 0.414, 0, 0.088, 0.14, D - 0.20, 0.014, { seg: 1, res: 0.8, uv: 0.7 });
  for (const z of [-0.61, -0.31, 0, 0.31, 0.61]) rb(M.wood, 0, 0.446, z, W - 0.13, 0.034, 0.075, 0.008);
  rb(M.wood, 0, 0.708, -D / 2 + 0.052, W, 0.534, 0.095, 0.018, { seg: 2, res: 0.8, uv: 0.65 });
  rb(M.wood, 0, 0.247, D / 2 - 0.052, W - 0.025, 0.34, 0.095, 0.016, { seg: 2, res: 0.8, uv: 0.65 });
  // Original warm-ivory mattress, cool-blue pillow (single bed), and a folded ivory coverlet.
  rb(M.ivory, 0, 0.54, 0, W - 0.06, 0.13, D - 0.10, 0.045, { seg: 2, res: 0.8, uv: 0.42 });
  rb(M.accent, 0, 0.64, -0.68, 0.60, 0.12, 0.35, 0.045, { seg: 2, res: 0.8, uv: 0.3 });
  // Piped mattress edge and two quilted channels stay inside its top face.
  const topY = 0.607;
  for (const x of [-W / 2 + 0.055, W / 2 - 0.055]) line(M.paper, [x, topY, -D / 2 + 0.12], [x, topY, D / 2 - 0.12], 0.0016);
  for (const z of [-D / 2 + 0.12, D / 2 - 0.12]) line(M.paper, [-W / 2 + 0.055, topY, z], [W / 2 - 0.055, topY, z], 0.0016);
  for (const x of [-0.16, 0.16]) line(M.paper, [x, topY + 0.001, -0.38], [x, topY + 0.001, 0.30], 0.0014);
  line(M.stitch, [-0.23, 0.704, -0.68], [0.23, 0.704, -0.68], 0.0015);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) cyl(M.stitch, dx * 0.24, 0.70, -0.68 + dz * 0.13, 0.003, 0.0015, 'y', 6);
  rb(M.ivory, 0, 0.621, 0.59, W - 0.13, 0.025, 0.34, 0.01, { seg: 1, res: 0.8, uv: 0.35 });
  for (const x of [-0.22, 0, 0.22]) line(M.paper, [x, 0.635, 0.45], [x, 0.635, 0.73], 0.0014);
  // Headboard inset bands, front-end name card, and matching side fasteners.
  for (const y of [0.65, 0.73]) line(M.inlay, [-W / 2 + 0.08, y, -D / 2 + 0.103], [W / 2 - 0.08, y, -D / 2 + 0.103], 0.0017);
  careTag(0, 0.255, D / 2 - 0.004, 0.27, 0.08);
  for (const sx of [-1, 1]) {
    for (const z of [-0.72, 0, 0.72]) sideBolt(sx * (W / 2 - 0.006), 0.414, z, sx, 0.004);
    for (const y of [0.12, 0.42, 0.82]) faceBolt(sx * (W / 2 - 0.085), y, -D / 2 + 0.10, 0.0036);
  }
  if (care) {
    // Keep the source rail on the same +x side, with its long top bar and three uprights.
    const railX = W / 2 - 0.016;
    cyl(M.steel, railX, 0.87, 0, 0.014, 1.50, 'z', 12);
    for (const z of [-0.70, 0, 0.70]) {
      cyl(M.steel, railX, 0.69, z, 0.012, 0.36, 'y', 10);
      rb(M.hardware, railX - 0.018, 0.535, z, 0.022, 0.05, 0.10, 0.006);
      sideBolt(railX - 0.005, 0.55, z, 1, 0.0045);
    }
    cyl(M.steel, railX, 0.535, 0, 0.009, 1.36, 'z', 8);
  }
}

function exactCatalogFit(row) {
  const parts = allParts().filter((p) => !p.decal);
  const min = [0, 1, 2].map((axis) => Math.min(...parts.map((p) => p.box.min[axis])));
  const max = [0, 1, 2].map((axis) => Math.max(...parts.map((p) => p.box.max[axis])));
  const scale = [row.w, row.h, row.d].map((wanted, axis) => wanted / (max[axis] - min[axis]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of allParts()) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]);
      const nl = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
        p.normals[i + k] = n[k] / nl;
        lo[k] = Math.min(lo[k], p.positions[i + k]);
        hi[k] = Math.max(hi[k], p.positions[i + k]);
      }
    }
    p.box = { min: lo, max: hi };
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds the 6000-point bundle limit`);
}

export default async function make(row) {
  const source = ORIGINAL[row.short];
  if (!source) throw new Error(`Unknown prp262 asset ${row.short}`);
  const materials = buildMaterials(source);
  if (row.short.endsWith('006-v1')) sectionalBench(row);
  else if (row.short.endsWith('005-v1')) chaise(row);
  else if (row.short.endsWith('001-v1')) bed(row, false);
  else if (row.short.endsWith('004-v1')) bed(row, true);
  else sofaAndDaybed(row);
  exactCatalogFit(row);
  const textures = [await labelArt()];
  return { materials, textures, bake: { rays: 32, far: 0.26, strength: 0.06 } };
}
