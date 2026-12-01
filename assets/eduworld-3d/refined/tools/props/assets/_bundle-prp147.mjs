// Tractor-semitrailers and refrigerated trucks, retaining the original cab-forward +z layout.
// Variant paint is read from the original's per-model vertex colours: blue, green, and rose.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, drawing } from '../../style.mjs';

const M = { body: 0, roof: 1, rubber: 2, metal: 3, glass: 4, trim: 5, lamp: 6, red: 7, print: 8 };
const RGBA = c => [...c.map(v => v / 255), 1];
// Original COLOR_0 values are linear; texture images are sRGB encoded.
const linearToSrgb = color => color.map(v => {
  const c = v / 255;
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
});
const ORIGINAL_PAINT_LINEAR = {
  '001': [115, 152, 164], // original blue body panels and cab
  '002': [139, 157, 101], // original sage body panels and cab
  '003': [175, 128, 147], // original rose body panels and cab
};
const ORIGINAL_CREAM = [218, 206, 175];
const STEEL = [85, 104, 112];
const GLASS = [142, 198, 210];
const RUBBER = [30, 47, 58];

function rounded(mat, x, y, z, w, h, d, r = 0.025, options = {}) {
  // Thin seams, latches, and trim strips are inexpensive, crisp plates; reserve bevelled grids for large forms.
  if (Math.min(w, h, d) < 0.12) return box(mat, x, y, z, w, h, d, { uv: options.uv ?? 0.8 });
  return roundedBox(mat, x, y, z, w, h, d, r, { ...options, seg: 1, res: Math.max(0.65, options.res ?? 0.65), uv: options.uv ?? 0.8 });
}
function slab(mat, x, y, z, w, h, d) { return box(mat, x, y, z, w, h, d, { uv: 0.7 }); }
function cyl(mat, x, y, z, radius, length, axis = 'y', options = {}) {
  return cylinder(mat, x, y, z, radius, length, { ...options, axis, seg: Math.min(8, options.seg ?? 8), res: Math.max(0.25, options.res ?? 0.25) });
}
function link(mat, a, b, radius = 0.015, seg = 8) {
  const v = b.map((n, i) => n - a[i]), length = Math.hypot(...v);
  if (length < 0.001) return;
  const part = cyl(mat, 0, 0, 0, radius, length, 'y', { seg, res: 0.12 });
  transform(part, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + b[i]) / 2),
  });
  return part;
}

function labelAtlas(paint, refrigerated) {
  const paintCss = `rgb(${paint.join(',')})`;
  const job = refrigerated ? '냉장 운송' : '화물 운송';
  const sub = refrigerated ? '신선하게 · 안전하게' : '안전하게 · 천천히';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fffaf0"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
      <g><rect x="8" y="8" width="240" height="112" rx="17" fill="#fffaf0" stroke="${paintCss}" stroke-width="9"/><rect x="19" y="19" width="11" height="90" rx="5" fill="${paintCss}"/><text x="134" y="61" font-size="35" font-weight="bold" fill="#364956">${job}</text><text x="134" y="92" font-size="17" fill="#5b6b70">${sub}</text></g>
      <g><rect x="264" y="8" width="240" height="112" rx="17" fill="#edf6f3" stroke="#6a9b9a" stroke-width="8"/><path d="M290 39h40M310 19v40M290 19l40 40M330 19l-40 40" stroke="#6a9b9a" stroke-width="5"/><text x="414" y="55" font-size="24" font-weight="bold" fill="#364956">${refrigerated ? '온도 확인' : '적재 완료'}</text><text x="414" y="84" font-size="16" fill="#5b6b70">운행 전 점검</text></g>
      <g><rect x="8" y="136" width="240" height="112" rx="17" fill="#fff5df" stroke="#c69a55" stroke-width="8"/><path d="M55 157l35 67H20z" fill="#f1c962" stroke="#5b5141" stroke-width="5"/><path d="M55 176v22M55 207v3" stroke="#5b5141" stroke-width="6" stroke-linecap="round"/><text x="158" y="184" font-size="26" font-weight="bold" fill="#4b5352">주의</text><text x="158" y="214" font-size="15" fill="#5b6b70">모서리 조심</text></g>
      <g><rect x="264" y="136" width="240" height="112" rx="17" fill="#f4eee2" stroke="#bdc2c0" stroke-width="8"/><text x="384" y="171" font-size="16" fill="#43545d">EDU LOGISTICS</text><path d="M298 185v37M307 185v37M315 185v37M326 185v37M342 185v37M351 185v37M361 185v37M378 185v37M391 185v37M405 185v37M413 185v37M429 185v37M441 185v37M455 185v37M466 185v37" stroke="#43545d" stroke-width="4"/><text x="384" y="239" font-size="13" fill="#43545d">안전 배송 · 01</text></g>
      <g fill="#d9e7e7" stroke="#6f939b" stroke-width="4"><circle cx="48" cy="302" r="27"/><circle cx="116" cy="302" r="27"/><circle cx="184" cy="302" r="27"/></g>
      <g fill="${paintCss}"><rect x="25" y="350" width="205" height="82" rx="14"/><rect x="275" y="350" width="205" height="82" rx="14"/></g>
      <g fill="#fffaf0"><text x="128" y="389" font-size="22" font-weight="bold">${refrigerated ? '저온 유지' : '튼튼한 적재'}</text><text x="128" y="415" font-size="14">운송 중 흔들림 주의</text><text x="378" y="389" font-size="22" font-weight="bold">안전 점검</text><text x="378" y="415" font-size="14">출발 전 확인해요</text></g>
      <g fill="#6d7b7d"><circle cx="48" cy="476" r="9"/><circle cx="116" cy="476" r="9"/><circle cx="184" cy="476" r="9"/><circle cx="328" cy="476" r="9"/><circle cx="396" cy="476" r="9"/><circle cx="464" cy="476" r="9"/></g>
    </g></svg>`;
  return drawing(svg, 512, 512);
}

function stamp(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const cells = {
    job: [0, 0, 256, 128], check: [256, 0, 256, 128], warn: [0, 128, 256, 128],
    serial: [256, 128, 256, 128], keep: [0, 256, 256, 192], safety: [256, 256, 256, 192],
  };
  const [x0, y0, sw, sh] = cells[key];
  p.uvs = p.uvs.map((v, i) => (i % 2 ? (y0 + v * (sh - 1)) / 512 : (x0 + v * (sw - 1)) / 512));
  return p;
}

function wheelPair(z, y = 0.235) {
  for (const side of [-1, 1]) {
    cyl(M.rubber, side * 0.586, y, z, 0.218, 0.172, 'x', { seg: 14, res: 0.10, bevel: 0.014 });
    cyl(M.metal, side * 0.680, y, z, 0.131, 0.025, 'x', { seg: 14, res: 0.10, bevel: 0.009 });
    cyl(M.trim, side * 0.696, y, z, 0.084, 0.012, 'x', { seg: 12, res: 0.10 });
    cyl(M.metal, side * 0.704, y, z, 0.034, 0.012, 'x', { seg: 10, res: 0.10 });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, wy = y + Math.cos(a) * 0.098, wz = z + Math.sin(a) * 0.098;
      cyl(M.trim, side * 0.705, wy, wz, 0.012, 0.009, 'x', { seg: 6, res: 0.10 });
    }
    rounded(M.rubber, side * 0.596, 0.462, z - 0.20, 0.150, 0.20, 0.028, 0.012, { res: 0.10 });
  }
}

function bodyRails(centerZ, length, width, bottom, top, detailed = true) {
  for (const side of [-1, 1]) {
    const x = side * (width / 2 + 0.010);
    rounded(M.metal, x, bottom + 0.045, centerZ, 0.026, 0.060, length - 0.05, 0.010, { res: 0.20 });
    rounded(M.trim, x, top - 0.038, centerZ, 0.022, 0.045, length - 0.06, 0.009, { res: 0.20 });
    for (let i = 0; i < 5; i++) {
      const z = centerZ - length * 0.40 + i * length * 0.20;
      rounded(M.trim, side * (width / 2 + 0.009), (bottom + top) / 2, z, 0.020, top - bottom - 0.12, 0.026, 0.008, { res: 0.18 });
      if (detailed && i % 2 === 0) {
        cyl(M.metal, side * (width / 2 + 0.025), bottom + 0.16, z, 0.018, 0.012, 'x', { seg: 8, res: 0.10 });
        cyl(M.metal, side * (width / 2 + 0.025), top - 0.16, z, 0.018, 0.012, 'x', { seg: 8, res: 0.10 });
      }
    }
    stamp('job', side * (width / 2 + 0.015), (bottom + top) / 2 + 0.02, centerZ, Math.min(0.88, length * 0.27), 0.28, side > 0 ? '+x' : '-x');
    stamp('check', side * (width / 2 + 0.015), top - 0.19, centerZ - length * 0.27, 0.42, 0.20, side > 0 ? '+x' : '-x');
  }
}

function axleFrame(z0, z1, width = 0.88) {
  const mid = (z0 + z1) / 2, len = z1 - z0;
  rounded(M.rubber, -width / 2, 0.365, mid, 0.11, 0.16, len, 0.018, { res: 0.35 });
  rounded(M.rubber, width / 2, 0.365, mid, 0.11, 0.16, len, 0.018, { res: 0.35 });
  for (const z of [z0 + 0.12, mid, z1 - 0.12]) rounded(M.metal, 0, 0.365, z, width + 0.05, 0.075, 0.075, 0.012, { res: 0.20 });
}

function truckCab(row, semitrailer) {
  const front = row.d / 2 - 0.035;
  const cabDepth = semitrailer ? 1.40 : 1.34;
  const rear = front - cabDepth;
  const centerZ = (front + rear) / 2;
  const cabW = 1.13, cabBottom = 0.43, cabTop = 1.70;
  rounded(M.body, 0, 1.045, centerZ, cabW, 1.22, cabDepth, 0.085, { seg: 2, res: 0.30, uv: 0.85 });
  // Ivory roof cap and a short painted hood keep the original cab silhouette clear.
  rounded(M.body, 0, 1.678, centerZ - 0.02, cabW * 0.88, 0.045, cabDepth * 0.88, 0.018, { res: 0.25 });
  rounded(M.body, 0, 0.736, front - 0.25, 1.08, 0.43, 0.48, 0.060, { res: 0.24 });
  const faceZ = front + 0.003;
  stamp('job', 0, 1.02, faceZ, 0.42, 0.18, '+z');
  stamp('serial', 0, 0.665, faceZ, 0.34, 0.15, '+z');
  // Broad opaque windshield, framed in the original body colour.
  rounded(M.trim, 0, 1.377, front - 0.020, 0.91, 0.56, 0.030, 0.028, { res: 0.16 });
  rounded(M.glass, 0, 1.378, front + 0.001, 0.83, 0.47, 0.014, 0.030, { res: 0.14 });
  for (const side of [-1, 1]) {
    const sx = side * (cabW / 2 + 0.004);
    stamp('keep', sx, 1.39, centerZ - 0.10, 0.58, 0.48, side > 0 ? '+x' : '-x');
    rounded(M.trim, sx + side * 0.006, 0.735, centerZ - 0.07, 0.026, 0.028, 0.105, 0.010, { res: 0.10 });
    // Mirror stalk and softly boxed mirror at the cab's leading corners.
    link(M.metal, [side * 0.52, 1.29, front - 0.24], [side * 0.654, 1.48, front - 0.15], 0.014, 8);
    rounded(M.metal, side * 0.668, 1.49, front - 0.15, 0.052, 0.19, 0.13, 0.018, { res: 0.11 });
    rounded(M.glass, side * 0.697, 1.49, front - 0.15, 0.008, 0.12, 0.075, 0.010, { res: 0.08 });
  }
  // Friendly, readable grille, bumper, and paired lamps.
  rounded(M.rubber, 0, 0.776, front + 0.010, 0.51, 0.28, 0.030, 0.025, { res: 0.12 });
  for (let i = 0; i < 5; i++) rounded(M.metal, 0, 0.682 + i * 0.047, front + 0.030, 0.43, 0.012, 0.012, 0.005, { res: 0.08 });
  for (const side of [-1, 1]) {
    rounded(M.lamp, side * 0.44, 0.842, front + 0.025, 0.17, 0.12, 0.032, 0.025, { res: 0.10 });
    rounded(M.trim, side * 0.44, 0.627, front + 0.028, 0.10, 0.05, 0.03, 0.012, { res: 0.08 });
  }
  rounded(M.metal, 0, 0.478, front + 0.11, 1.18, 0.09, 0.12, 0.025, { res: 0.14 });
  for (const side of [-1, 1]) {
    rounded(M.roof, side * 0.44, 0.481, front + 0.174, 0.18, 0.040, 0.012, 0.008, { res: 0.08 });
    cyl(M.lamp, side * 0.44, 0.481, front + 0.186, 0.026, 0.012, 'z', { seg: 8, res: 0.08 });
  }
  // Door seam and two small grab points on each cab side.
  for (const side of [-1, 1]) {
    const x = side * (cabW / 2 + 0.009);
    rounded(M.trim, x, 0.99, centerZ - 0.28, 0.017, 0.71, 0.014, 0.006, { res: 0.14 });
    rounded(M.metal, x + side * 0.008, 0.96, centerZ - 0.05, 0.022, 0.028, 0.13, 0.009, { res: 0.08 });
    for (const y of [0.60, 1.55]) cyl(M.metal, x + side * 0.012, y, centerZ - 0.50, 0.018, 0.012, 'x', { seg: 8, res: 0.08 });
  }
  wheelPair(centerZ - 0.43, 0.225);
  return { front, rear, centerZ, cabW, cabBottom, cabTop };
}

function rearEquipment(centerZ, top, variant, semitrailer) {
  const equipmentZ = semitrailer ? centerZ - 0.58 : centerZ - 0.42;
  const deckY = top + 0.032;
  if (variant === '001') {
    // Basic equipment: low cream service housings and a pair of capped conduits.
    rounded(M.roof, -0.31, deckY + 0.055, equipmentZ, 0.40, 0.11, 0.46, 0.035, { res: 0.14 });
    rounded(M.roof, 0.28, deckY + 0.080, equipmentZ - 0.13, 0.46, 0.16, 0.42, 0.035, { res: 0.14 });
    for (const x of [-0.28, 0.28]) cyl(M.metal, x, deckY + 0.16, equipmentZ + 0.20, 0.052, 0.09, 'y', { seg: 10, res: 0.08 });
  } else if (variant === '003') {
    // Multi-tier carrier: three compact stacked bins, restrained to the original roof palette.
    for (const x of [-0.31, 0.31]) {
      rounded(M.body, x, deckY + 0.085, equipmentZ, 0.43, 0.16, 0.52, 0.035, { res: 0.16 });
      rounded(M.roof, x, deckY + 0.185, equipmentZ, 0.38, 0.045, 0.46, 0.014, { res: 0.14 });
      rounded(M.body, x, deckY + 0.260, equipmentZ - 0.02, 0.34, 0.12, 0.36, 0.026, { res: 0.13 });
      for (const z of [equipmentZ - 0.17, equipmentZ + 0.17]) rounded(M.trim, x, deckY + 0.15, z, 0.39, 0.018, 0.018, 0.006, { res: 0.09 });
    }
  } else {
    // Reinforced extension: painted cross-members and cream corner rails, without changing the box colour.
    for (const x of [-0.50, 0.50]) {
      rounded(M.body, x, top + 0.105, centerZ, 0.055, 0.15, semitrailer ? 2.55 : 1.72, 0.018, { res: 0.22 });
      rounded(M.roof, x, top + 0.215, centerZ, 0.052, 0.045, semitrailer ? 2.50 : 1.67, 0.016, { res: 0.22 });
      for (const z of [centerZ - (semitrailer ? 1.23 : 0.80), centerZ + (semitrailer ? 1.23 : 0.80)]) {
        rounded(M.roof, x, top + 0.14, z, 0.075, 0.25, 0.075, 0.022, { res: 0.10 });
      }
    }
    for (const z of [centerZ - (semitrailer ? 1.22 : 0.80), centerZ + (semitrailer ? 1.22 : 0.80)]) {
      rounded(M.body, 0, top + 0.105, z, 1.02, 0.045, 0.055, 0.014, { res: 0.18 });
    }
  }
}

function semitrailer(row, variant) {
  const width = 1.23, length = row.d * 0.60, centerZ = 0.72 - length / 2;
  const bottom = 0.48, height = 1.22, top = bottom + height;
  const backZ = centerZ - length / 2;
  axleFrame(backZ - 0.02, 2.77, 0.90);
  rounded(M.rubber, 0, 0.44, centerZ, 1.20, 0.095, length + 0.05, 0.020, { seg: 2, res: 0.44, uv: 1.0 });
  rounded(M.body, 0, bottom + height / 2, centerZ, width, height, length, 0.048, { seg: 2, res: 0.35, uv: 0.85 });
  rounded(M.roof, 0, top + 0.024, centerZ, width + 0.045, 0.048, length + 0.06, 0.018, { res: 0.32, uv: 0.9 });
  bodyRails(centerZ, length, width, bottom, top, true);
  // Rear double doors, continuous locking bars, hinge leaves, and a reflective underride bumper.
  const rear = backZ - 0.008;
  rounded(M.trim, 0, 1.095, rear, 1.18, 1.11, 0.025, 0.024, { res: 0.28 });
  rounded(M.body, -0.292, 1.095, rear - 0.018, 0.574, 1.04, 0.018, 0.018, { res: 0.24 });
  rounded(M.body, 0.292, 1.095, rear - 0.018, 0.574, 1.04, 0.018, 0.018, { res: 0.24 });
  for (const x of [-0.40, 0.40]) {
    rounded(M.metal, x, 1.10, rear - 0.037, 0.026, 0.91, 0.018, 0.010, { res: 0.16 });
    for (const y of [0.68, 1.05, 1.48]) rounded(M.metal, x, y, rear - 0.049, 0.105, 0.055, 0.025, 0.012, { res: 0.08 });
  }
  rounded(M.trim, 0, 0.34, rear - 0.11, 1.26, 0.095, 0.10, 0.022, { res: 0.14 });
  for (const x of [-0.49, 0.49]) {
    rounded(M.red, x, 0.43, rear - 0.174, 0.14, 0.09, 0.016, 0.018, { res: 0.08 });
    rounded(M.metal, x, 0.24, rear - 0.09, 0.20, 0.19, 0.025, 0.012, { res: 0.10 });
  }
  stamp('serial', 0, 1.49, rear - 0.032, 0.37, 0.15, '-z');
  // Landing legs and their hand cranks under the trailer nose.
  for (const x of [-0.43, 0.43]) {
    rounded(M.metal, x, 0.38, centerZ + length * 0.39, 0.075, 0.36, 0.075, 0.018, { res: 0.12 });
    rounded(M.trim, x, 0.20, centerZ + length * 0.39, 0.21, 0.045, 0.18, 0.010, { res: 0.10 });
    link(M.metal, [x, 0.48, centerZ + length * 0.39], [x + 0.10, 0.58, centerZ + length * 0.39 + 0.10], 0.012, 8);
  }
  const wheels = [-length * 0.27, -length * 0.40];
  for (const z of wheels) wheelPair(centerZ + z, 0.235);
  // Side-mounted placards and rear warning strips sit over the same original body surfaces.
  stamp('warn', 0, 0.46, rear - 0.13, 0.32, 0.18, '-z');
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = backZ + 0.20 + i * 0.13;
      rounded(M.roof, side * 0.625, 0.48, z, 0.025, 0.035, 0.075, 0.008, { res: 0.08 });
    }
    rounded(M.roof, side * 0.626, 0.36, centerZ, 0.024, 0.12, length * 0.70, 0.009, { res: 0.28 });
  }
  rearEquipment(centerZ, top + 0.048, variant, true);
  return { centerZ, length, bottom, top, width, backZ };
}

function refrigeratedBox(row, variant) {
  const width = 1.24, length = row.d * 0.64, centerZ = 0.55 - length / 2;
  const bottom = 0.46, height = 1.15, top = bottom + height;
  const backZ = centerZ - length / 2;
  axleFrame(backZ - 0.02, row.d / 2 - 0.18, 0.88);
  rounded(M.rubber, 0, 0.428, centerZ, 1.20, 0.09, length + 0.04, 0.019, { seg: 2, res: 0.40, uv: 0.9 });
  rounded(M.body, 0, bottom + height / 2, centerZ, width, height, length, 0.055, { seg: 2, res: 0.30, uv: 0.85 });
  rounded(M.roof, 0, top + 0.022, centerZ, width + 0.035, 0.047, length + 0.05, 0.018, { res: 0.30, uv: 0.9 });
  bodyRails(centerZ, length, width, bottom, top, true);
  // Cold-unit casing on the forward roof edge, with a slatted condenser face and service marks.
  const unitZ = centerZ + length * 0.48 - 0.22;
  rounded(M.roof, 0, top + 0.101, unitZ, 0.76, 0.15, 0.37, 0.035, { res: 0.13 });
  rounded(M.metal, 0, top + 0.10, unitZ + 0.191, 0.57, 0.095, 0.022, 0.019, { res: 0.10 });
  for (let i = 0; i < 5; i++) rounded(M.trim, 0, top + 0.068 + i * 0.016, unitZ + 0.207, 0.49, 0.007, 0.012, 0.003, { res: 0.06 });
  for (const x of [-0.27, 0.27]) cyl(M.metal, x, top + 0.18, unitZ + 0.20, 0.020, 0.012, 'z', { seg: 8, res: 0.07 });
  stamp('check', 0, top + 0.116, unitZ + 0.205, 0.25, 0.09, '+z');
  // Flush double rear doors, locking bars, hinge plates, lamp clusters, and bumper.
  const rear = backZ - 0.008;
  rounded(M.trim, 0, 1.035, rear, 1.18, 1.04, 0.025, 0.022, { res: 0.25 });
  rounded(M.body, -0.29, 1.035, rear - 0.018, 0.57, 0.97, 0.018, 0.018, { res: 0.22 });
  rounded(M.body, 0.29, 1.035, rear - 0.018, 0.57, 0.97, 0.018, 0.018, { res: 0.22 });
  for (const x of [-0.40, 0.40]) {
    rounded(M.metal, x, 1.04, rear - 0.038, 0.026, 0.82, 0.018, 0.010, { res: 0.14 });
    for (const y of [0.68, 1.02, 1.37]) rounded(M.metal, x, y, rear - 0.049, 0.10, 0.052, 0.024, 0.012, { res: 0.08 });
  }
  rounded(M.metal, 0, 0.31, rear - 0.11, 1.25, 0.09, 0.10, 0.022, { res: 0.14 });
  for (const x of [-0.49, 0.49]) {
    rounded(M.red, x, 0.42, rear - 0.174, 0.14, 0.09, 0.016, 0.018, { res: 0.08 });
    rounded(M.trim, x, 0.21, rear - 0.09, 0.19, 0.17, 0.024, 0.012, { res: 0.10 });
  }
  stamp('serial', 0, 1.42, rear - 0.033, 0.38, 0.15, '-z');
  stamp('warn', 0, 0.47, rear - 0.13, 0.31, 0.18, '-z');
  // Reflective cold-chain tape, drain details, and side latches.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = backZ + 0.20 + i * 0.12;
      rounded(i % 2 ? M.lamp : M.roof, side * 0.628, 0.50, z, 0.016, 0.06, 0.07, 0.009, { res: 0.07 });
    }
    for (const z of [centerZ - length * 0.26, centerZ + length * 0.25]) {
      rounded(M.metal, side * 0.634, 0.96, z, 0.020, 0.16, 0.055, 0.008, { res: 0.08 });
      cyl(M.metal, side * 0.648, 0.96, z, 0.019, 0.012, 'x', { seg: 8, res: 0.07 });
    }
    rounded(M.roof, side * 0.628, 0.37, centerZ, 0.022, 0.10, length * 0.70, 0.008, { res: 0.25 });
  }
  rearEquipment(centerZ, top + 0.046, variant, false);
  return { centerZ, length, bottom, top, width, backZ };
}

function fitCatalog(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) if (!part.decal) for (let i = 0; i < part.positions.length; i++) {
    const k = i % 3; lo[k] = Math.min(lo[k], part.positions[i]); hi[k] = Math.max(hi[k], part.positions[i]);
  }
  const scale = [row.w, row.h, row.d].map((n, k) => n / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const part of parts) {
    part.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] + offset[k]) * scale[k];
        part.box.min[k] = Math.min(part.box.min[k], part.positions[i + k]);
        part.box.max[k] = Math.max(part.box.max[k], part.positions[i + k]);
      }
      const normal = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]);
      const n = Math.hypot(...normal) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] = normal[k] / n;
    }
  }
}

export default async function make(row) {
  const modelVariant = row.short.match(/-(001|002|003)-v1$/)?.[1] || '001';
  const paint = linearToSrgb(ORIGINAL_PAINT_LINEAR[modelVariant]);
  const semitrailer = row.short.includes('tractor-semitrailer');
  if (!semitrailer && !row.short.includes('refrigerated-truck')) throw new Error(`Not part of truck bundle prp147: ${row.short}`);
  const details = semitrailer ? semitrailerModel(row, modelVariant) : refrigeratedTruck(row, modelVariant);
  // Keep the catalog's original vehicle layout: rear doors face the +z display side, cab faces -z.
  for (const part of allParts()) transform(part, { rotY: 180 });
  fitCatalog(row);
  return {
    materials: [
      { name: `Original ${modelVariant} body paint`, texture: 0 },
      { name: 'Original warm ivory roof and refrigeration casing', texture: 1 },
      { name: 'Dark charcoal tyres and seals', color: RGBA(RUBBER) },
      { name: 'Brushed cool steel hardware', texture: 2 },
      { name: 'Opaque pale blue cab glass', color: RGBA(GLASS) },
      { name: 'Original cool chassis and hub details', color: RGBA([30, 47, 58]) },
      { name: 'Original amber signal lamps', color: RGBA([255, 222, 139]) },
      { name: 'Original muted red rear lamps', color: RGBA([168, 88, 81]) },
      { name: 'Shared Korean safety and shipping labels', texture: 3 },
    ],
    textures: [
      await paintTexture(paint, { size: 128, seed: 147 + Number(modelVariant), chips: 1, under: paint }),
      await paintTexture(linearToSrgb(ORIGINAL_CREAM), { size: 128, seed: 151, chips: 1, under: linearToSrgb(ORIGINAL_CREAM) }),
      await metalTexture(linearToSrgb(STEEL), { size: 128, seed: 153 }),
      await labelAtlas(paint, !semitrailer),
    ],
  };
}

function semitrailerModel(row, variant) {
  const cab = truckCab(row, true);
  const trailer = semitrailer(row, variant);
  // Fifth-wheel plate and short air / electrical lines bridge the original tractor-trailer gap.
  rounded(M.metal, 0, 0.54, 0.79, 0.72, 0.085, 0.32, 0.025, { res: 0.18 });
  rounded(M.rubber, 0, 0.49, 0.83, 0.44, 0.06, 0.18, 0.018, { res: 0.12 });
  for (const side of [-1, 1]) {
    link(M.rubber, [side * 0.30, 0.53, 0.68], [side * 0.30, 0.43, 0.54], 0.012, 8);
    // A small number plate and rivet pair on the cab's rear flank.
    rounded(M.roof, side * 0.579, 0.92, cab.rear + 0.20, 0.018, 0.12, 0.26, 0.009, { res: 0.10 });
    cyl(M.metal, side * 0.594, 0.92, cab.rear + 0.20, 0.014, 0.010, 'x', { seg: 8, res: 0.07 });
  }
  return { cab, trailer };
}

function refrigeratedTruck(row, variant) {
  const cab = truckCab(row, false);
  const cargo = refrigeratedBox(row, variant);
  // Chilled cargo has a small temperature readout at the unit and two protected service ports.
  rounded(M.trim, 0, cargo.top + 0.158, cargo.centerZ + cargo.length * 0.48 + 0.012, 0.16, 0.08, 0.012, 0.010, { res: 0.08 });
  stamp('keep', 0, cargo.top + 0.158, cargo.centerZ + cargo.length * 0.48 + 0.020, 0.14, 0.065, '+z');
  for (const side of [-1, 1]) {
    cyl(M.metal, side * 0.62, 0.80, cargo.centerZ + cargo.length * 0.43, 0.025, 0.03, 'x', { seg: 10, res: 0.08 });
    rounded(M.roof, side * 0.61, 0.77, cargo.centerZ + cargo.length * 0.43, 0.045, 0.09, 0.11, 0.014, { res: 0.08 });
  }
  // Door-side handrails and a compact lower step make cab access and servicing legible.
  for (const side of [-1, 1]) {
    link(M.metal, [side * 0.61, 0.53, cab.rear + 0.12], [side * 0.61, 0.91, cab.rear + 0.12], 0.012, 8);
    rounded(M.metal, side * 0.60, 0.35, cab.rear + 0.08, 0.25, 0.055, 0.28, 0.015, { res: 0.10 });
  }
  return { cab, cargo };
}
