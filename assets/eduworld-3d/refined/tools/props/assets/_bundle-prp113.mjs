// prp113: six catalog chairs. Profiles and *linear* colours were read separately
// from each original GLB (COLOR_0, since its material factors are all white).
// The neutral, reusable finish textures modulate these original colours only.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

const PROFILES = {
  'interior-200-work-stool-001-v1': {
    kind: 'swivel', seat: [0.473531, 0.597202, 0.637597], frame: [0.361307, 0.462077, 0.485150],
    wheel: [0.223228, 0.313989, 0.327778], seatBox: [-0.0175, 0.43629, 0, 0.42, 0.064, 0.4],
    buttons: [-0.0175, 0.0425], buttonZ: 0.2075, buttonW: 0.025, number: 1,
  },
  'interior-200-work-stool-003-v1': {
    kind: 'sled', seat: [0.672443, 0.502886, 0.571125], frame: [0.361307, 0.462077, 0.485150],
    seatBox: [0, 0.43514, -0.00364, 0.4452, 0.064, 0.388],
    buttons: [-0.0636, 0, 0.0636, 0.1272], buttonZ: 0.19764, buttonW: 0.0265, number: 3,
  },
  'interior-200-work-stool-002-v1': {
    kind: 'timber', seat: [0.533276, 0.597202, 0.391572], frame: [0.361307, 0.462077, 0.485150],
    wood: [0.630757, 0.456411, 0.274677], seatBox: [0, 0.448, -0.00394, 0.4032, 0.064, 0.42],
    buttons: [-0.0288, 0.0288, 0.0864], buttonZ: 0.21394, buttonW: 0.024, number: 2,
  },
  'interior-200-folding-chair-001-v1': {
    kind: 'fold', back: 'panel', seat: [0.473531, 0.597202, 0.637597], frame: [0.361307, 0.462077, 0.485150],
    wood: [0.630757, 0.456411, 0.274677], seatBox: [0, 0.38085, 0, 0.46, 0.064, 0.46],
    postX: 0.1748, postZ: -0.1794, postW: 0.035, postD: 0.045,
    backBox: [0, 0.63385, -0.1794, 0.4416, 0.221, 0.045],
    legX: 0.161, footZ: 0.23, topZ: 0.138, tube: 0.035, number: 1,
  },
  'interior-200-folding-chair-003-v1': {
    kind: 'fold', back: 'vertical', seat: [0.672443, 0.502886, 0.571125], frame: [0.361307, 0.462077, 0.485150],
    wood: [0.630757, 0.456411, 0.274677], seatBox: [0, 0.38085, 0, 0.5406, 0.064, 0.4462],
    postX: 0.20543, postZ: -0.17402, postW: 0.0371, postD: 0.04365,
    backBox: [0, 0.62705, -0.17402, 0.38924, 0.221, 0.0388],
    legX: 0.18921, footZ: 0.2231, topZ: 0.13386, tube: 0.0371, number: 3,
  },
  'interior-200-folding-chair-002-v1': {
    kind: 'fold', back: 'horizontal', seat: [0.533276, 0.597202, 0.391572], frame: [0.361307, 0.462077, 0.485150],
    wood: [0.630757, 0.456411, 0.274677], seatBox: [0, 0.38085, 0, 0.4656, 0.064, 0.483],
    postX: 0.17693, postZ: -0.188375, postW: 0.0336, postD: 0.04725,
    backBox: [0, 0.61175, -0.18837, 0.44698, 0.1802, 0.042],
    legX: 0.16296, footZ: 0.2415, topZ: 0.1449, tube: 0.0336, number: 2,
  },
};

const M = { SEAT: 0, FRAME: 1, WOOD: 2, EDGE: 3, RUBBER: 4, METAL: 5, INK: 6, LABEL: 7, LIGHT: 8 };
const small = { seg: 1, res: 1, uv: 0.3 };
const linear = (c) => c.map(v => { const n = v / 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; });
const rgba = (c, f = 1) => [...c.map(v => Math.min(1, v * f)), 1];
const rb = (m, x, y, z, w, h, d, r = 0.003, o = small) => roundedBox(m, x, y, z, w, h, d, r, o);
const cy = (m, x, y, z, r, l, axis = 'y', seg = 10, bevel = 0) => cylinder(m, x, y, z, r, l, { axis, seg, bevel, res: 1, uv: 0.2 });

function uprightWood(x, y, z, w, h, d) {
  const p = rb(M.WOOD, x, y, z, w, h, d, 0.004, { ...small, uv: 0.6 });
  // woodTexture's grain runs along u: the long grain follows each real upright,
  // with the small horizontal end faces mapped separately as end grain.
  for (let i = 0; i < p.positions.length / 3; i++) {
    const [px, py, pz] = p.positions.slice(i * 3, i * 3 + 3);
    const [nx, ny] = p.normals.slice(i * 3, i * 3 + 2);
    p.uvs[i * 2] = (Math.abs(ny) > 0.7 ? px : py) / 0.6;
    p.uvs[i * 2 + 1] = (Math.abs(ny) > 0.7 || Math.abs(nx) > 0.7 ? pz : px) / 0.6;
  }
  return p;
}

// Put a rectangular tube or round tube exactly between two end centres.
function beam(m, a, b, w, d = w, round = false) {
  const v = b.map((x, k) => x - a[k]), l = Math.hypot(...v);
  const part = round ? cy(m, 0, 0, 0, w / 2, l, 'y', 10) : rb(m, 0, 0, 0, w, l, d, Math.min(w, d) * 0.18);
  transform(part, { rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
    move: a.map((x, k) => (x + b[k]) / 2) });
  return part;
}

// One opaque 512px atlas, reused byte-for-byte across all six models.
async function labelAtlas() {
  const text = (x, y, s, t, fill = '#56585c') => `<text x="${x}" y="${y}" font-family="sans-serif" font-size="${s}" font-weight="600" text-anchor="middle" fill="${fill}">${t}</text>`;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f8f4e8"/>';
  for (const [x, title, sub] of [[0, '작업실', '함께 써요'], [256, '강당 의자', '사용 후 제자리']]) {
    svg += `<rect x="${x + 5}" y="5" width="246" height="102" rx="12" fill="#f8f4e8" stroke="#a2b5b9" stroke-width="5"/>`;
    svg += text(x + 128, 51, 36, title) + text(x + 128, 86, 24, sub);
  }
  svg += '<rect x="5" y="133" width="246" height="86" rx="10" fill="#f0dea0" stroke="#b0aaa2" stroke-width="4"/><path d="M29 194L51 151L73 194Z" fill="none" stroke="#56585c" stroke-width="4"/>';
  svg += text(51, 186, 25, '!') + text(155, 190, 35, '손 조심');
  svg += '<rect x="261" y="133" width="118" height="54" rx="9" fill="#f8f4e8" stroke="#a2b5b9" stroke-width="4"/>' + text(320, 171, 30, '잠금');
  for (let i = 0; i < 6; i++) svg += `<rect x="${i * 80 + 2}" y="258" width="76" height="60" rx="9" fill="#f8f4e8" stroke="#a2b5b9" stroke-width="3"/>` + text(i * 80 + 40, 302, 39, `0${i + 1}`);
  svg += '<rect x="0" y="384" width="512" height="64" fill="#eeeeee"/><path d="M0 416H512" fill="none" stroke="#ffffff" stroke-width="6" stroke-dasharray="9 10"/>';
  return drawing(svg + '</svg>', 512, 512);
}

function sticker(tile, x, y, z, w, h, facing = '+z') {
  const part = decal(M.LABEL, x, y, z, w, h, facing);
  const [tx, ty, tw, th] = tile;
  part.uvs = [tx / 512, (ty + th) / 512, (tx + tw) / 512, (ty + th) / 512,
    (tx + tw) / 512, ty / 512, tx / 512, ty / 512];
  return part;
}

function screw(x, y, z, facing = '+z', radius = 0.0044, material = M.METAL) {
  const axis = facing.includes('x') ? 'x' : facing === 'up' ? 'y' : 'z';
  const sign = facing.startsWith('-') ? -1 : 1;
  cy(material, x, y, z, radius, 0.0018, axis, 8);
  const q = [x, y, z], k = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  q[k] += sign * 0.00105;
  decal(M.INK, ...q, radius * 1.2, 0.0008, facing);
}

function seat(profile) {
  const [x, y, z, w, h, d] = profile.seatBox, bottom = y - h / 2, top = y + h / 2;
  // Same thick, coloured slab as the source: a soft rolled edge and a fine
  // same-hue mould joint. It is not a new cushion or a different-coloured cover.
  rb(M.SEAT, x, y, z, w, h, d, 0.012, { seg: 2, res: 0.16, uv: 0.38 });
  rb(M.EDGE, x, bottom + 0.012, z, w - 0.002, 0.004, d - 0.002, 0.0018, { seg: 2, res: 1, uv: 0.38 });
  // A fine raised mould joint follows the flat wall, clear of rounded corners.
  // It is physical geometry, so the printed build size includes the seam.
  for (const sign of [-1, 1]) {
    rb(M.EDGE, x, bottom + 0.017, z + sign * (d / 2 - 0.0002), w - 0.040, 0.0014, 0.0007, 0.0002);
    rb(M.EDGE, x + sign * (w / 2 - 0.0002), bottom + 0.017, z, 0.0007, 0.0014, d - 0.040, 0.0002);
  }
  // Tiny edge rubs, all still the source seat hue.
  for (const s of [-1, 1]) {
    decal(M.LIGHT, x + s * (w / 2 - 0.045), y - 0.004, z + d / 2 + 0.0002, 0.017, 0.0015, '+z');
    decal(M.LIGHT, x + s * (w / 2 - 0.048), y - 0.007, z + d / 2 + 0.0002, 0.009, 0.001, '+z');
  }
  return { x, y, z, w, h, d, bottom, top };
}

function stoolButtons(p, s) {
  for (const x of p.buttons) {
    // Keep every original front square, its location and its grey-blue colour.
    rb(M.FRAME, x, s.y + 0.012, p.buttonZ - 0.0055, p.buttonW, 0.025, 0.011, 0.0025);
    screw(x, s.y + 0.012, p.buttonZ + 0.0002, '+z', 0.0033, M.FRAME);
  }
  sticker([0, 0, 256, 112], s.x - s.w * 0.31, s.y + 0.003, s.z + s.d / 2 + 0.0005, 0.072, 0.0315);
  // A low-key equipment number on the back, rather than occupying the seat.
  rb(M.FRAME, s.x + s.w * 0.31, s.y + 0.005, s.z - s.d / 2 - 0.0001, 0.027, 0.022, 0.0008, 0.0002);
  sticker([(p.number - 1) * 80, 256, 80, 64], s.x + s.w * 0.31, s.y + 0.005, s.z - s.d / 2 - 0.00055, 0.024, 0.0192, '-z');
}

function swivel(p, s) {
  const cx = -0.0175;
  cy(M.FRAME, cx, 0.207, 0, 0.032, 0.23, 'y', 14, 0.002);
  cy(M.FRAME, cx, 0.35, 0, 0.023, 0.112, 'y', 14, 0.001);
  cy(M.FRAME, cx, 0.303, 0, 0.033, 0.009, 'y', 14);
  cy(M.FRAME, cx, 0.394, 0, 0.060, 0.019, 'y', 14, 0.002);
  cy(M.FRAME, cx, 0.106, 0, 0.044, 0.035, 'y', 14, 0.002);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, ex = cx + 0.231 * Math.cos(a), ez = 0.231 * Math.sin(a);
    beam(M.FRAME, [cx, 0.116, 0], [ex, 0.070, ez], 0.027, 0.024);
    cy(M.FRAME, ex, 0.067, ez, 0.007, 0.054, 'y', 8);
    // Split castor treads, a fork, axle and hub; wheels retain source colour.
    for (const side of [-1, 1]) {
      cy(M.RUBBER, ex + side * 0.0085, 0.035, ez, 0.035, 0.011, 'x', 12, 0.0014);
      cy(M.FRAME, ex + side * 0.0142, 0.035, ez, 0.012, 0.0015, 'x', 10);
    }
    rb(M.FRAME, ex, 0.061, ez, 0.027, 0.014, 0.031, 0.004);
    screw(ex + 0.0156, 0.035, ez, '+x', 0.004, M.FRAME);
  }
  // The adjustment paddle lives underneath, clear of the original front tabs.
  beam(M.FRAME, [cx + 0.03, 0.385, 0.012], [cx + 0.130, 0.378, 0.030], 0.008);
  rb(M.RUBBER, cx + 0.143, 0.378, 0.030, 0.047, 0.013, 0.025, 0.006);
  for (const x of [-0.04, 0.04]) screw(cx + x, 0.391, 0.047, 'up', 0.004);
}

function sled(p, s) {
  const xs = [-0.160272, 0.160272];
  for (const x of xs) {
    beam(M.FRAME, [x, 0.022, -0.155], [x, 0.407, -0.120], 0.0434, 0.0434, true);
    beam(M.FRAME, [x, 0.022, 0.147], [x, 0.407, 0.1128], 0.0434, 0.0434, true);
    beam(M.FRAME, [x, 0.022, -0.155], [x, 0.022, 0.147], 0.0434, 0.0434, true);
    beam(M.FRAME, [x, 0.397, -0.12], [x, 0.397, 0.1128], 0.021, 0.026);
    for (const z of [-0.133, 0.126]) {
      rb(M.RUBBER, x, 0.006, z, 0.042, 0.012, 0.042, 0.004);
      cy(M.FRAME, x, 0.031, z, 0.023, 0.010, 'z', 10);
    }
    rb(M.RUBBER, x, 0.386, 0.038, 0.047, 0.012, 0.035, 0.004);
    screw(x, 0.393, 0.039, 'up', 0.0045);
  }
  beam(M.FRAME, [-0.16, 0.367, -0.116], [0.16, 0.367, -0.116], 0.015);
}

function timber(p, s) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.1344, z = sz < 0 ? -0.14044 : 0.132565;
    uprightWood(x, 0.210, z, 0.0432, 0.412, 0.04725);
    rb(M.RUBBER, x, 0.003, z, 0.037, 0.006, 0.041, 0.002);
    const face = sx < 0 ? '-x' : '+x';
    cy(M.WOOD, x + sx * 0.022, 0.370, z, 0.006, 0.0015, 'x', 8);
    // A smaller, same-timber dowel inside the join, rather than metal hardware.
    decal(M.INK, x + sx * 0.0229, 0.370, z, 0.0013, 0.005, face);
  }
  for (const z of [-0.14044, 0.132565]) rb(M.WOOD, 0, 0.387, z, 0.228, 0.044, 0.024, 0.003, { ...small, uv: 0.6 });
  for (const x of [-0.1344, 0.1344]) rb(M.WOOD, x, 0.387, -0.00394, 0.024, 0.044, 0.234, 0.003, { ...small, uv: 0.6 });
  for (const sx of [-1, 1]) rb(M.RUBBER, sx * 0.12, 0.414, -0.004, 0.040, 0.004, 0.052, 0.001);
}

function foldingLegs(p, s) {
  const topY = 0.3528535, bottomY = 0.0128535;
  for (const side of [-1, 1]) {
    const x = side * p.legX;
    for (const sign of [-1, 1]) {
      // Both of the source's crossing diagonals are retained on each side.
      const a = [x + side * sign * 0.006, bottomY, sign * p.footZ];
      const b = [x + side * sign * 0.006, topY, -sign * p.topZ];
      const v = b.map((q, k) => q - a[k]), len = Math.hypot(...v), t = 0.033 / len;
      const cut = a.map((q, k) => q + v[k] * t);
      beam(M.FRAME, cut, b, p.tube, p.tube);
      beam(M.RUBBER, a, cut, p.tube + 0.001, p.tube);
    }
    const py = bottomY + (topY - bottomY) * p.footZ / (p.footZ + p.topZ);
    cy(M.FRAME, x + side * (p.tube / 2 + 0.009), py, 0, 0.019, 0.006, 'x', 12);
    screw(x + side * (p.tube / 2 + 0.013), py, 0, side < 0 ? '-x' : '+x', 0.0085);
    // Real locking link, pivot heads and guarded thumb tab, visible at the side.
    beam(M.FRAME, [x + side * 0.021, 0.322, -0.109], [x + side * 0.021, 0.322, 0.109], 0.012, 0.014);
    for (const z of [-0.103, 0.103]) screw(x + side * 0.030, 0.322, z, side < 0 ? '-x' : '+x', 0.0045);
    rb(M.FRAME, x + side * 0.022, 0.331, 0.025, 0.016, 0.031, 0.040, 0.004);
    sticker([256, 128, 128, 64], x + side * 0.031, 0.332, 0.025, 0.032, 0.016, side < 0 ? '-x' : '+x');
  }
  for (const z of [-p.topZ, p.topZ]) beam(M.FRAME, [-p.legX, 0.345, z], [p.legX, 0.345, z], 0.018);
  sticker([0, 128, 256, 96], 0.100, 0.344, p.topZ + 0.010, 0.064, 0.024);
}

function backPanel(x, y, z, w, h, d, curve = 0.008) {
  const part = rb(M.SEAT, x, y, z, w, h, d, Math.min(0.008, w / 8), { seg: 2, res: 0.13, uv: 0.38 });
  // A small ergonomic bow; endpoints and the original panel/slat layout remain.
  for (let i = 0; i < part.positions.length; i += 3) {
    const u = (part.positions[i] - x) / (w / 2);
    part.positions[i + 2] -= curve * (1 - u * u);
    const slope = 2 * curve * u / (w / 2), nx = part.normals[i], nz = part.normals[i + 2];
    const n = [nx - slope * nz, part.normals[i + 1], nz], l = Math.hypot(...n);
    for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / l;
  }
  return part;
}

function foldingBack(p, s) {
  for (const side of [-1, 1]) {
    const x = side * p.postX;
    uprightWood(x, (0.39585 + 0.70185) / 2, p.postZ, p.postW, 0.306, p.postD);
    // Stacking pads on the back of the wooden uprights.
    rb(M.RUBBER, x, 0.466, p.postZ - p.postD / 2 - 0.002, p.postW * 0.72, 0.032, 0.008, 0.003);
    screw(x, 0.446, p.postZ + p.postD / 2 + 0.0008, '+z', 0.0042);
  }
  const [x, y, z, w, h, d] = p.backBox;
  if (p.back === 'panel') {
    const panelZ = z + 0.006;
    backPanel(x, y, panelZ, w, h, d, 0.010);
    for (const sx of [-1, 1]) for (const yy of [y - h * 0.32, y + h * 0.28]) {
      const xx = sx * p.postX, offset = 0.010 * (1 - (xx / (w / 2)) ** 2);
      screw(xx, yy, panelZ + d / 2 - offset + 0.0009, '+z', 0.0044);
      screw(xx, yy, panelZ - d / 2 - offset - 0.0009, '-z', 0.0044);
    }
    sticker([256, 0, 256, 112], 0, y - h * 0.15, panelZ - d / 2 - 0.0107, 0.105, 0.046, '-z');
  } else if (p.back === 'vertical') {
    // The three original pink slats stay separate; slim rear ties support them.
    for (const yy of [0.548, 0.679]) rb(M.WOOD, 0, yy, z - d / 2 - 0.008, 2 * p.postX, 0.022, 0.018, 0.003, { ...small, uv: 0.6 });
    for (const xx of [-0.16218, 0, 0.16218]) {
      backPanel(xx, y, z, 0.06488, h, d, 0.002);
      for (const yy of [0.548, 0.679]) screw(xx, yy, z + d / 2 - 0.0012, '+z', 0.004);
    }
    sticker([256, 0, 256, 112], 0, 0.548, z - d / 2 - 0.0175, 0.080, 0.020, '-z');
  } else {
    for (const yy of [0.55565, 0.66785]) {
      backPanel(0, yy, z, w, 0.068, d, 0.008);
      for (const side of [-1, 1]) {
        const offset = 0.008 * (1 - (p.postX / (w / 2)) ** 2);
        screw(side * p.postX, yy, z + d / 2 - offset + 0.0009, '+z', 0.0045);
        screw(side * p.postX, yy, z - d / 2 - offset - 0.0009, '-z', 0.0045);
      }
    }
    sticker([256, 0, 256, 112], 0, 0.55565, z - d / 2 - 0.0086, 0.095, 0.031, '-z');
  }
  // A discrete serial tab on the front apron, not on the seating surface.
  sticker([(p.number - 1) * 80, 256, 80, 64], s.w * 0.35, s.y + 0.002, s.d / 2 + 0.0004, 0.026, 0.0208);
}

// Exact bounds include labels and screw heads, not just nominal box dimensions.
// This also centres the source's asymmetric five-star base, with its seat offset.
function fit(row) {
  const ps = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of ps) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const offset = [-row.w / 2, 0, -row.d / 2];
  for (const p of ps) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] + offset[k];
        p.normals[i + k] /= scale[k];
        lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
      }
      const len = Math.hypot(...p.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) p.normals[i + k] /= len;
    }
    p.box = { min: lo, max: hi };
  }
  const points = ps.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`prp113 geometry budget exceeded: ${points} points`);
}

export default async function make(row) {
  const p = PROFILES[row.short];
  if (!p) throw new Error(`Not a prp113 asset: ${row.short}`);
  const s = seat(p);
  if (p.kind === 'fold') { foldingLegs(p, s); foldingBack(p, s); }
  else {
    stoolButtons(p, s);
    if (p.kind === 'swivel') swivel(p, s);
    else if (p.kind === 'sled') sled(p, s);
    else timber(p, s);
  }
  fit(row);
  const white = [255, 255, 255];
  return {
    materials: [
      { name: 'Original coloured seat and back', color: rgba(p.seat), texture: 0 },
      { name: 'Original grey-blue frame and front tabs', color: rgba(p.frame), texture: 1 },
      { name: 'Original warm tan timber', color: rgba(p.wood || p.frame), texture: 2 },
      { name: 'Same-colour mould seam', color: rgba(p.seat, 0.90), texture: 0 },
      { name: 'Castor treads or small protective feet', color: rgba(p.wheel || linear(PALETTE.charcoal)), texture: 0 },
      { name: 'Recessed satin screw heads', color: rgba(linear(PALETTE.steel)), texture: 1 },
      { name: 'Screw slots and dowel joint', color: rgba(linear(PALETTE.charcoal)) },
      { name: 'Shared Korean safety and inventory labels', texture: 3 },
      { name: 'Subtle same-hue edge wear', color: rgba(p.seat, 1.035), texture: 0 },
    ],
    textures: [
      await paintTexture(white, { seed: 113, size: 128, chips: 1 }),
      await metalTexture(white, { seed: 114, size: 128 }),
      await woodTexture({ base: white, grain: WOODS.oak.grain }, { seed: 115, size: 256, marks: false }),
      await labelAtlas(),
    ],
    bake: { far: 0.13, strength: 0.40 },
  };
}
