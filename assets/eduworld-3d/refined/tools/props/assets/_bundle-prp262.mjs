// Care and rest furniture bundle: original silhouettes and colour assignments, with soft edges and small use details.
import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, fabricTexture, labelTexture } from '../../style.mjs';

const C = {
  wood: [161, 116, 70],
  ivory: [206, 194, 166],
  mint: [101, 147, 128],
  sage: [134, 156, 100],
  lilac: [130, 128, 168],
  blush: [173, 125, 136],
  pillowBlue: [118, 151, 163],
  pillowWood: [171, 139, 88],
  rail: [93, 116, 122],
};
const M = { wood: 0, cloth: 1, ivory: 2, pillow: 3, metal: 4, rubber: 5, label: 6 };

const round = (mat, x, y, z, w, h, d, r = 0.02, opts = {}) =>
  roundedBox(mat, x, y, z, w, h, d, r, { ...opts, seg: opts.seg ?? 2, res: Math.max(0.9, opts.res ?? 0.2) });
const detail = (mat, x, y, z, w, h, d, r = 0.004) =>
  roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 0.8 });

function screwsZ(x, y, z, count = 2, span = 0.10) {
  for (let i = 0; i < count; i++) {
    const xx = count === 1 ? x : x - span / 2 + span * i / (count - 1);
    cylinder(M.metal, xx, y, z, 0.009, 0.006, { axis: 'z', seg: 8, res: 1 });
  }
}

function legs(W, D, { top = 0.24, insetX = 0.085, insetZ = 0.075, wood = M.wood } = {}) {
  const lx = W / 2 - insetX, lz = D / 2 - insetZ;
  for (const x of [-lx, lx]) for (const z of [-lz, lz]) {
    box(M.rubber, x, 0.014, z, 0.068, 0.028, 0.068);
    round(wood, x, (top + 0.028) / 2, z, 0.055, top - 0.028, 0.055, 0.012, { res: 0.3 });
  }
}

function textile({ clothTone, pillowTone, railTone, labelText }) {
  return Promise.all([
    // Neutral fine grain leaves the original RGB timber pigment unchanged.
    woodTexture({ base: [255, 255, 255], grain: 0.025 }, { size: 128, seed: 262, marks: false }),
    fabricTexture([255, 255, 255], { size: 128, seed: 263 }),
    labelTexture([{ text: labelText, size: 38, color: '#665344' }], {
      width: 180, height: 88, paper: '#fff9e9', border: '#c9ad82', radius: 10, out: [128, 64],
    }),
  ]).then((textures) => ({
    textures,
    materials: [
      { name: 'Original warm tan wood with fine grain', texture: 0, color: [...C.wood.map(v => v / 255), 1] },
      { name: 'Original coloured woven upholstery', texture: 1, color: [...clothTone.map(v => v / 255), 1] },
      { name: 'Original ivory upholstery', texture: 1, color: [...C.ivory.map(v => v / 255), 1] },
      { name: 'Original pillow colour', texture: 1, color: [...pillowTone.map(v => v / 255), 1] },
      { name: 'Brushed furniture hardware', color: [...railTone.map(v => v / 255), 1] },
      { name: 'Soft charcoal foot glides', color: [...PALETTE.charcoal.map(v => v / 255), 1] },
      { name: 'Printed Korean care label', texture: 2 },
    ],
  }));
}

function frontLabel(x, y, z, w = 0.24) {
  decal(M.label, x, y, z, w * 1.2, 0.09, '+z');
}

function matchPartBounds(part, min, max) {
  const source = part.box, center = [0, 1, 2].map(axis => (source.min[axis] + source.max[axis]) / 2);
  const scale = [0, 1, 2].map(axis => (max[axis] - min[axis]) / (source.max[axis] - source.min[axis]));
  const target = [0, 1, 2].map(axis => (min[axis] + max[axis]) / 2);
  for (let i = 0; i < part.positions.length; i += 3) {
    for (let axis = 0; axis < 3; axis++) part.positions[i + axis] = target[axis] + (part.positions[i + axis] - center[axis]) * scale[axis];
    const normal = [part.normals[i], part.normals[i + 1], part.normals[i + 2]].map((value, axis) => value / scale[axis]);
    const length = Math.hypot(...normal) || 1;
    for (let axis = 0; axis < 3; axis++) part.normals[i + axis] = normal[axis] / length;
  }
  part.box = { min, max };
}

function sofa(row, twoSeat = true) {
  const { w: W, d: D, h: H } = row;
  const footX = W / 2 - 0.085, footZ = D / 2 - 0.08;
  for (const x of [-footX, footX]) for (const z of [-footZ, footZ]) {
    box(M.rubber, x, 0.012, z, 0.054, 0.024, 0.054);
    round(M.wood, x, 0.10, z, 0.05, 0.20, 0.05, 0.009);
  }
  round(M.wood, 0, 0.32, 0, W - 0.03, 0.26, D - 0.02, 0.022, { res: 0.5 });

  const armW = 0.13, armX = W / 2 - armW / 2;
  for (const sx of [-1, 1]) {
    round(M.ivory, sx * armX, 0.58, 0, armW, 0.38, D, 0.025, { res: 0.45 });
    detail(M.ivory, sx * armX, 0.779, 0, armW - 0.025, 0.012, D - 0.10, 0.005);
    screwsZ(sx * (W / 2 - 0.065), 0.34, D / 2 - 0.003, 2, 0.06);
  }

  const backW = W - 0.03, backZ = -0.28;
  round(M.cloth, 0, 0.72, backZ, backW, 0.55, 0.14, 0.025, { res: 0.42 });
  const n = twoSeat ? 2 : 1, cushionW = twoSeat ? 0.705 : W - 0.24;
  for (let i = 0; i < n; i++) {
    const x = twoSeat ? (i === 0 ? -0.375 : 0.375) : 0;
    round(M.cloth, x, 0.47, 0.02, cushionW, 0.13, 0.62, 0.022, { res: 0.42 });
    // Front piping and a short top stitch line make each cushion read as sewn fabric.
    detail(M.ivory, x, 0.537, 0.315, cushionW - 0.10, 0.006, 0.008, 0.003);
    detail(M.ivory, x, 0.538, 0.02, 0.006, 0.005, 0.38, 0.002);
    for (const px of [x - cushionW * 0.28, x + cushionW * 0.28]) {
      cylinder(M.ivory, px, 0.539, -0.10, 0.008, 0.003, { axis: 'y', seg: 6, res: 1 });
    }
    const bx = twoSeat ? x : 0;
    detail(M.ivory, bx, 0.449, -0.202, cushionW - 0.06, 0.006, 0.008, 0.003);
    for (const by of [0.63, 0.79]) cylinder(M.ivory, bx, by, -0.202, 0.008, 0.003, { axis: 'z', seg: 6, res: 1 });
  }
  frontLabel(0, 0.30, D / 2 - 0.009, 0.25);
}

function daybed(row) {
  const { w: W, d: D, h: H } = row;
  const footX = W / 2 - 0.085, footZ = D / 2 - 0.08;
  for (const x of [-footX, footX]) for (const z of [-footZ, footZ]) {
    box(M.rubber, x, 0.012, z, 0.054, 0.024, 0.054);
    round(M.wood, x, 0.10, z, 0.05, 0.20, 0.05, 0.009);
  }
  round(M.wood, 0, 0.32, 0, W - 0.03, 0.26, D - 0.02, 0.022, { res: 0.5 });
  round(M.cloth, 0, 0.72, -0.28, W - 0.03, 0.55, 0.14, 0.025, { res: 0.42 });
  // Preserve the source's two flat, separate seat cushions and the narrow gap between them.
  for (const [x, side] of [[-0.43745, -1], [0.43745, 1]]) {
    round(M.cloth, x, 0.47, 0.02, 0.8225, 0.13, 0.62, 0.022, { res: 0.42 });
    detail(M.ivory, x, 0.537, 0.326, 0.70, 0.006, 0.008, 0.003);
    detail(M.ivory, x + side * 0.33, 0.538, 0.02, 0.006, 0.005, 0.38, 0.002);
    for (const px of [x - 0.23, x + 0.23]) cylinder(M.ivory, px, 0.539, -0.08, 0.008, 0.003, { axis: 'y', seg: 6, res: 1 });
  }
  const armX = W / 2 - 0.065;
  for (const sx of [-1, 1]) {
    round(M.ivory, sx * armX, 0.58, 0, 0.13, 0.38, D, 0.025, { res: 0.45 });
    detail(M.ivory, sx * armX, 0.779, 0, 0.10, 0.012, D - 0.10, 0.005);
    screwsZ(sx * (W / 2 - 0.065), 0.34, D / 2 - 0.003, 2, 0.06);
  }
  // Quiet stitch channels and tuft points on the original sitter-facing back.
  for (const x of [-0.55, 0, 0.55]) {
    detail(M.ivory, x, 0.72, -0.207, 0.006, 0.33, 0.008, 0.003);
    for (const y of [0.64, 0.78]) cylinder(M.ivory, x, y, -0.206, 0.008, 0.003, { axis: 'z', seg: 6, res: 1 });
  }
  frontLabel(0, 0.30, D / 2 - 0.009, 0.25);
}

function sectional(row) {
  // Match the two independent source frames and retain the separate right return.
  round(M.wood, -0.29, 0.32, -0.2825, 1.75, 0.26, 0.70, 0.018, { res: 0.5 });
  round(M.wood, 0.83, 0.32, 0.0175, 0.65, 0.26, 1.25, 0.018, { res: 0.5 });
  for (const [x, z, w, d] of [
    [-1.095, -0.5625, 0.05, 0.05], [-1.095, -0.0025, 0.05, 0.05],
    [0.515, -0.5625, 0.05, 0.05], [0.515, -0.0025, 0.05, 0.05],
    [0.93, -0.4525, 0.10, 0.10], [0.93, 0.4975, 0.10, 0.10],
  ]) {
    box(M.rubber, x, 0.012, z, w + 0.006, 0.024, d + 0.006);
    round(M.wood, x, 0.10, z, w, 0.20, d, 0.009, { res: 0.5 });
  }

  const seats = [
    { x: -0.72745, z: -0.2625, w: 0.8225, d: 0.62 },
    { x: 0.1475, z: -0.2625, w: 0.8225, d: 0.62 },
    { x: 0.83, z: 0.0175, w: 0.62, d: 1.20 },
  ];
  for (const seat of seats) {
    round(M.cloth, seat.x, 0.47, seat.z, seat.w, 0.13, seat.d, 0.022, { seg: seat.d > 1 ? 1 : 2, res: 0.42 });
    detail(M.ivory, seat.x, 0.537, seat.z + seat.d / 2 - 0.04, seat.w - 0.10, 0.006, 0.008, 0.003);
    detail(M.ivory, seat.x, 0.538, seat.z, 0.006, 0.005, seat.d * 0.72, 0.002);
    for (const dx of [-0.28, 0.28]) cylinder(M.ivory, seat.x + seat.w * dx, 0.539, seat.z, 0.0075, 0.003, { axis: 'y', seg: 6, res: 1 });
  }

  // These two backs match the source: the long run behind its two seats, and
  // the perpendicular back on the return's outer right side.
  round(M.cloth, -0.29, 0.72, -0.5625, 1.75, 0.55, 0.14, 0.025, { res: 0.42 });
  round(M.cloth, 1.11, 0.72, 0.0175, 0.14, 0.55, 1.25, 0.025, { res: 0.42 });

  // The source's cream arms sit at the left end and inside corner of the L.
  round(M.ivory, -1.115, 0.58, -0.2825, 0.13, 0.38, 0.72, 0.022, { res: 0.42 });
  round(M.ivory, 0.535, 0.58, -0.2825, 0.13, 0.38, 0.72, 0.022, { res: 0.42 });

  for (const x of [-0.78, -0.29, 0.20]) {
    detail(M.ivory, x, 0.72, -0.488, 0.006, 0.36, 0.008, 0.003);
    for (const y of [0.65, 0.77, 0.89]) cylinder(M.ivory, x, y, -0.487, 0.0075, 0.003, { axis: 'z', seg: 6, res: 1 });
  }
  for (const z of [-0.39, 0.0175, 0.425]) {
    detail(M.ivory, 1.038, 0.72, z, 0.008, 0.36, 0.006, 0.003);
    for (const y of [0.65, 0.77, 0.89]) cylinder(M.ivory, 1.037, y, z, 0.0075, 0.003, { axis: 'x', seg: 6, res: 1 });
  }

  frontLabel(-0.29, 0.30, 0.0705, 0.25);
  for (const x of [-0.96, -0.68, 0.15, 0.42]) cylinder(M.metal, x, 0.30, 0.069, 0.0045, 0.003, { axis: 'z', seg: 6, res: 1 });
  for (const x of [0.70, 0.96]) cylinder(M.metal, x, 0.30, 0.641, 0.0045, 0.003, { axis: 'z', seg: 6, res: 1 });
  for (const z of [-0.40, 0.0175, 0.40]) cylinder(M.metal, 1.157, 0.30, z, 0.0045, 0.003, { axis: 'x', seg: 6, res: 1 });
  cylinder(M.metal, -1.167, 0.30, -0.2825, 0.0045, 0.003, { axis: 'x', seg: 6, res: 1 });
}

function chaise(row) {
  // The original recliner has an offset leg pattern, a long flat pad, and a
  // steep head panel. Keep each source part's centre and extent.
  for (const x of [-0.31, 0.31]) for (const z of [-0.1605, 0.6995]) {
    box(M.rubber, x, 0.012, z, 0.054, 0.024, 0.054);
    round(M.wood, x, 0.17, z, 0.05, 0.34, 0.05, 0.009, { res: 0.5 });
  }
  round(M.wood, 0, 0.32, 0.2695, 0.76, 0.065, 1.10, 0.012, { res: 0.5 });
  round(M.cloth, 0, 0.42, 0.2695, 0.76, 0.18, 1.10, 0.022, { res: 0.5 });
  detail(M.ivory, 0, 0.512, 0.68, 0.64, 0.006, 0.008, 0.003);
  for (const z of [-0.04, 0.26, 0.56]) detail(M.ivory, 0, 0.512, z, 0.64, 0.005, 0.007, 0.0025);

  const backAngle = 43;
  const backCenter = [0, 0.66, -0.48055];
  const back = round(M.cloth, ...backCenter, 0.76, 0.0373, 0.892, 0.008, { res: 0.5 });
  transform(back, { rotX: backAngle, about: backCenter });
  matchPartBounds(back, [-0.38, 0.3422, -0.8195], [0.38, 0.9778, -0.1416]);
  const backSeam = detail(M.ivory, 0, 0.66, -0.48055, 0.62, 0.005, 0.008, 0.0025);
  transform(backSeam, { rotX: backAngle, about: backCenter });

  // Two angled timber stays match the source supports and meet the back panel.
  for (const sx of [-1, 1]) {
    const braceCenter = [sx * 0.30, 0.575, -0.445];
    const brace = round(M.wood, ...braceCenter, 0.045, 0.04, 0.70, 0.008, { seg: 1, res: 0.9 });
    transform(brace, { rotX: 40, about: braceCenter });
    cylinder(M.metal, sx * 0.352, 0.46, -0.18, 0.026, 0.024, { axis: 'x', seg: 10, res: 1 });
    cylinder(M.wood, sx * 0.365, 0.46, -0.18, 0.009, 0.006, { axis: 'x', seg: 8, res: 1 });
  }

  // The front card and welt finish the open foot end without changing the outline.
  frontLabel(0, 0.32, 0.820, 0.22);
  screwsZ(0, 0.32, 0.8165, 3, 0.28);
}

function bed(row, safetyRail = false) {
  const { w: W, d: D, h: H } = row;
  const boardD = 0.08, headZ = -D / 2 + boardD / 2, footZ = D / 2 - boardD / 2;
  const headH = 0.56, headY = H - headH / 2;
  const footH = 0.29, footY = 0.32;
  legs(W, D, { top: 0.47, insetX: 0.045, insetZ: 0.045 });
  // Side rails, end boards, and three slats support the mattress while leaving the legs visible.
  for (const sx of [-1, 1]) round(M.wood, sx * (W / 2 - 0.035), 0.39, 0, 0.055, 0.17, D - 0.16, 0.014, { res: 0.16 });
  round(M.wood, 0, headY, headZ, W, headH, boardD, 0.025, { res: 0.12 });
  round(M.wood, 0, footY, footZ, W, footH, boardD, 0.02, { res: 0.14 });
  detail(M.wood, 0, headY + 0.08, headZ + boardD / 2 + 0.003, W - 0.12, 0.018, 0.008, 0.004);
  for (const z of [-0.32, 0.12, 0.55]) round(M.wood, 0, 0.45, z, W - 0.08, 0.035, 0.045, 0.01, { res: 0.35 });

  round(M.ivory, 0, 0.54, 0, W - 0.05, 0.13, D - 0.10, 0.035, { res: 0.14 });
  // Original one-piece pillow stays at the head end with its model-specific colour.
  round(M.pillow, 0, 0.665, -0.68, 0.60, 0.12, 0.35, 0.045, { res: 0.13 });
  detail(M.ivory, 0, 0.728, -0.68, 0.48, 0.006, 0.008, 0.003);
  // A folded top sheet at the foot, with two tidy hem lines in the same ivory family.
  round(M.ivory, 0, 0.613, 0.54, W - 0.13, 0.025, 0.42, 0.018, { res: 0.2 });
  detail(M.ivory, 0, 0.628, 0.40, W - 0.20, 0.005, 0.008, 0.002);
  detail(M.ivory, 0, 0.628, 0.47, W - 0.20, 0.005, 0.008, 0.002);

  // Headboard identity and front-facing Korean room label.
  frontLabel(0, 0.84, headZ + boardD / 2 + 0.006, 0.29);
  for (const sx of [-1, 1]) {
    for (const z of [headZ + 0.015, footZ - 0.015]) {
      cylinder(M.metal, sx * (W / 2 - 0.03), 0.39, z, 0.009, 0.006, { axis: 'x', seg: 8, res: 1 });
    }
  }
  if (safetyRail) {
    // The original right-hand guard rail stays on +x; its top and posts remain inside the source silhouette.
    const x = W / 2 - 0.03, railY = 0.867;
    cylinder(M.metal, x, railY, 0, 0.018, 1.50, { axis: 'z', seg: 12, res: 0.1 });
    for (const z of [-0.72, 0, 0.72]) {
      cylinder(M.metal, x, 0.69, z, 0.016, 0.34, { axis: 'y', seg: 10, res: 0.08 });
      cylinder(M.metal, x, 0.52, z, 0.025, 0.04, { axis: 'y', seg: 10, res: 0.08 });
    }
    for (const z of [-0.66, 0.66]) cylinder(M.metal, x, railY, z, 0.024, 0.04, { axis: 'y', seg: 10, res: 0.08 });
  }
}

export default async function make(row) {
  const short = row.short;
  const isChaise = short.endsWith('005-v1');
  const isDaybed = short.endsWith('002-v1');
  const isPlainBed = short.endsWith('001-v1');
  const isCareBed = short.endsWith('004-v1');
  const isSofa = short.endsWith('003-v1');
  const clothTone = isChaise ? C.lilac : isDaybed ? C.sage : isSofa ? C.blush : C.mint;
  const pillowTone = isPlainBed ? C.pillowBlue : C.pillowWood;
  const labelText = isChaise ? '편안한 쉼' : isDaybed ? '휴식 자리' : isPlainBed ? '안심 침상' : isCareBed ? '돌봄 침상' : isSofa ? '함께 쉬어요' : 'ㄱ자 휴식';
  const palette = await textile({ clothTone, pillowTone, railTone: isCareBed ? C.rail : PALETTE.steel, labelText });

  if (short.endsWith('006-v1')) sectional(row);
  else if (isChaise) chaise(row);
  else if (isDaybed) daybed(row);
  else if (isPlainBed || isCareBed) bed(row, isCareBed);
  else if (isSofa) sofa(row, true);
  else throw new Error(`Unsupported prp262 model: ${short}`);

  // The original GLBs are bright flat-colour furniture; light contact shading keeps nested cushions bright.
  return { ...palette, bake: { strength: 0.12, far: 0.18, rays: 32 } };
}
