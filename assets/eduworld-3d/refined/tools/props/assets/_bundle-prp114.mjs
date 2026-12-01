// Original arm-chair and rocking-chair layouts, refined with upholstery, joinery, and visible hardware.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { fabricTexture, woodTexture, drawing } from '../../style.mjs';

const ORIGINAL = {
  blue: [121, 152, 163],
  pink: [171, 128, 146],
  sage: [136, 152, 100],
  frame: [92, 118, 124],
  ivory: [214, 200, 170],
  wood: [161, 116, 70],
};
const rgba = (c) => [...c.map((v) => v / 255), 1];
const darkThread = (c) => rgba(c.map((v) => Math.round(v * 0.76)));
// The originals store these sRGB-looking values in linear vertex colours; textures are sampled as sRGB.
const textureRGB = (c) => c.map((v) => {
  const linear = v / 255;
  const srgb = linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055;
  return Math.round(srgb * 255);
});

const rb = (m, x, y, z, w, h, d, r = 0.008, options = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 1.4, uv: 0.55, ...options });

function beam(mat, a, b, radius = 0.014, seg = 8) {
  const v = b.map((n, i) => n - a[i]);
  const len = Math.hypot(...v);
  const p = cylinder(mat, 0, 0, 0, radius, len, { axis: 'y', seg, res: 1.2 });
  return transform(p, {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + b[i]) / 2),
  });
}

function screw(mat, x, y, z, axis = 'z', radius = 0.008) {
  return cylinder(mat, x, y, z, radius, 0.006, { axis, seg: 8, res: 1 });
}

function sewCushion(M, row, seat, back) {
  const seatTop = seat.y + seat.h / 2;
  const seatFront = seat.z + seat.d / 2;
  // Four inset stitch runs and the soft front piping on the seat.
  decal(M.thread, 0, seatTop + 0.0005, seat.z + seat.d * 0.23, seat.w * 0.78, 0.0022, 'up');
  for (const sx of [-1, 1]) {
    decal(M.thread, sx * seat.w * 0.39, seatTop + 0.0005, seat.z, 0.0022, seat.d * 0.63, 'up');
    screw(M.frame, sx * seat.w * 0.39, seat.y - seat.h * 0.18, seatFront + 0.002, 'z', 0.007);
  }
  const faceZ = back.z + back.d / 2 + 0.001;
  const seamY = back.y - back.h * 0.23;
  decal(M.thread, 0, seamY, faceZ, back.w * 0.70, 0.002, '+z');
  // A small Korean maker's tag is mounted on the front apron, below the cushion edge.
  decal(M.label, 0, seat.y - seat.h * 0.46, seatFront - seat.d * 0.09, Math.min(0.115, row.w * 0.21), 0.030, '+z');
}

function seatAssembly(M, row, config) {
  const { w: W, d: D, h: H } = row;
  const seat = {
    w: W * 0.79,
    h: H * 0.088,
    d: D * 0.70,
    y: H * 0.44,
    z: D * 0.015,
  };
  const top = seat.y + seat.h / 2;
  const bottom = seat.y - seat.h / 2;
  const back = {
    w: W * 0.78,
    h: H * 0.36,
    d: D * 0.09,
    y: H * 0.78,
    z: -D * 0.365,
  };

  rb(M.fabric, 0, seat.y, seat.z, seat.w, seat.h, seat.d, Math.min(0.024, seat.h * 0.29), { seg: 2, res: 0.8 });
  rb(M.frame, 0, bottom - H * 0.026, seat.z - D * 0.015, seat.w * 0.93, H * 0.042, seat.d * 0.92, 0.010);

  if (config.back === 'solid') {
    rb(M.fabric, 0, back.y, back.z, back.w, back.h, back.d, Math.min(0.020, back.d * 0.30), { seg: 2, res: 0.8 });
  } else if (config.back === 'vertical-slats') {
    const slatW = W * 0.078;
    for (const sx of [-1, 0, 1]) {
      rb(M.fabric, sx * W * 0.17, back.y, back.z, slatW, back.h, back.d, 0.010, { seg: 1, res: 1.4 });
      decal(M.thread, sx * W * 0.17, back.y, back.z + back.d / 2 + 0.001, slatW * 0.63, 0.002, '+z');
    }
  } else if (config.back === 'horizontal-slats') {
    const barW = W * 0.70;
    for (const y of [H * 0.69, H * 0.82]) {
      rb(M.fabric, 0, y, back.z, barW, H * 0.065, back.d, 0.009, { seg: 1, res: 1.4 });
      decal(M.thread, 0, y, back.z + back.d / 2 + 0.001, barW * 0.78, 0.002, '+z');
    }
  }

  // Narrow apron and a second under-seat rail keep the upholstered top visually supported.
  rb(M.frame, 0, bottom - H * 0.048, seat.z + seat.d * 0.39, seat.w * 0.84, H * 0.036, D * 0.035, 0.006);
  rb(M.frame, 0, bottom - H * 0.048, seat.z - seat.d * 0.39, seat.w * 0.84, H * 0.036, D * 0.035, 0.006);

  sewCushion(M, row, seat, back);
  return { seat, back, top, bottom };
}

function armrests(M, row, seatInfo) {
  const { w: W, d: D, h: H } = row;
  const y = H * 0.70;
  const barW = W * 0.105;
  const barD = D * 0.89;
  for (const sx of [-1, 1]) {
    const x = sx * W * 0.447;
    rb(M.ivory, x, y, 0, barW, H * 0.062, barD, 0.014, { seg: 2, res: 0.9 });
    for (const zSide of [-1, 1]) {
      const z = zSide * D * 0.275;
      beam(M.frame,
        [sx * W * 0.405, seatInfo.top - H * 0.018, z + D * 0.018],
        [x, y - H * 0.037, z],
        W * 0.030, 8);
    }
    // A pair of flush fastener caps on the arm's front end.
    screw(M.frame, x, y, D * 0.445, 'z', 0.009);
  }
}

function armChairFrame(M, row, seatInfo, variant) {
  const { w: W, d: D, h: H } = row;
  const sxList = [-1, 1];
  const frontZ = D * 0.285;
  const rearZ = -D * 0.285;
  const legTop = seatInfo.bottom - H * 0.035;

  if (variant === 3) {
    // The original's broad side cheeks and rear bridge remain the defining module construction.
    for (const sx of sxList) {
      rb(M.frame, sx * W * 0.365, legTop / 2, -D * 0.012, W * 0.105, legTop, D * 0.69, 0.014, { seg: 2, res: 0.9 });
      for (const z of [-D * 0.31, D * 0.30]) screw(M.frame, sx * W * 0.365, legTop * 0.50, z, 'x', 0.008);
    }
    rb(M.frame, 0, H * 0.15, -D * 0.31, W * 0.66, H * 0.055, D * 0.055, 0.008);
  } else if (variant === 2) {
    // Slender tubular frame and crossed side braces match the reinforced split-frame original.
    for (const sx of sxList) {
      const x = sx * W * 0.37;
      beam(M.frame, [x, 0.018, frontZ], [x, legTop, frontZ], W * 0.027, 8);
      beam(M.frame, [x, 0.018, rearZ], [x, H * 0.84, rearZ - D * 0.035], W * 0.027, 8);
      beam(M.frame, [x, H * 0.11, frontZ], [x, legTop, rearZ], W * 0.022, 8);
      beam(M.frame, [x, H * 0.36, frontZ], [x, H * 0.14, rearZ], W * 0.016, 8);
      cylinder(M.frame, x, 0.020, frontZ, W * 0.045, 0.040, { seg: 8, res: 1 });
      cylinder(M.frame, x, 0.020, rearZ, W * 0.045, 0.040, { seg: 8, res: 1 });
    }
    beam(M.frame, [-W * 0.37, legTop, 0], [W * 0.37, legTop, 0], W * 0.025, 8);
    beam(M.frame, [-W * 0.35, H * 0.38, rearZ], [W * 0.35, H * 0.38, rearZ], W * 0.019, 8);
  } else {
    // Four squared legs, a rear pair rising into the back, and visible under-seat stretchers.
    for (const sx of sxList) {
      rb(M.frame, sx * W * 0.355, legTop / 2, frontZ, W * 0.073, legTop, D * 0.078, 0.011);
      beam(M.frame, [sx * W * 0.355, 0.022, rearZ], [sx * W * 0.355, H * 0.87, rearZ - D * 0.06], W * 0.038, 8);
      cylinder(M.frame, sx * W * 0.355, 0.022, frontZ, W * 0.052, 0.044, { seg: 8, res: 1 });
      cylinder(M.frame, sx * W * 0.355, 0.022, rearZ, W * 0.052, 0.044, { seg: 8, res: 1 });
      beam(M.frame, [sx * W * 0.355, legTop * 0.76, frontZ], [sx * W * 0.355, legTop * 0.76, rearZ], W * 0.025, 8);
    }
    beam(M.frame, [-W * 0.355, legTop * 0.66, frontZ], [W * 0.355, legTop * 0.66, frontZ], W * 0.021, 8);
  }

  // Backrest mount posts, short shoulder straps, and four visible attachment buttons.
  for (const sx of sxList) {
    beam(M.frame,
      [sx * W * 0.34, seatInfo.top - H * 0.018, -D * 0.25],
      [sx * W * 0.34, H * 0.93, -D * 0.37],
      W * 0.026, 8);
    screw(M.frame, sx * W * 0.27, H * 0.64, -D * 0.305, 'z', 0.008);
  }
  armrests(M, row, seatInfo);
}

function rockerFrame(M, row, seatInfo, variant) {
  const { w: W, d: D, h: H } = row;
  const xSide = W * 0.325;
  const rockerPath = [
    [-D * 0.48, H * 0.135],
    [-D * 0.36, H * 0.070],
    [-D * 0.17, H * 0.027],
    [D * 0.17, H * 0.027],
    [D * 0.36, H * 0.070],
    [D * 0.48, H * 0.135],
  ];
  for (const sx of [-1, 1]) {
    const x = sx * xSide;
    for (let i = 1; i < rockerPath.length; i++) {
      const [z0, y0] = rockerPath[i - 1], [z1, y1] = rockerPath[i];
      beam(M.wood, [x, y0, z0], [x, y1, z1], W * 0.040, 10);
    }
    // Warm wood uprights tie the runner to the seat and the backrest.
    for (const z of [-D * 0.28, D * 0.27]) {
      beam(M.wood, [x, H * 0.10, z], [x, seatInfo.bottom + H * 0.015, z - D * 0.025], W * 0.040, 8);
    }
    beam(M.wood, [x, seatInfo.bottom + H * 0.01, -D * 0.29], [x, H * 0.91, -D * 0.36], W * 0.037, 8);
    // Original cool-grey arm braces sit in front of the wood frame.
    beam(M.frame, [sx * W * 0.40, seatInfo.top - H * 0.015, D * 0.20], [sx * W * 0.44, H * 0.66, D * 0.27], W * 0.027, 8);
    beam(M.frame, [sx * W * 0.40, seatInfo.top - H * 0.015, -D * 0.16], [sx * W * 0.44, H * 0.66, -D * 0.20], W * 0.027, 8);
    // Soft contact shoes and small runner joinery caps.
    for (const z of [-D * 0.19, D * 0.19]) {
      cylinder(M.frame, x, H * 0.030, z, W * 0.052, H * 0.025, { seg: 8, res: 1 });
    }
  }
  beam(M.wood, [-xSide, seatInfo.bottom + H * 0.015, D * 0.25], [xSide, seatInfo.bottom + H * 0.015, D * 0.25], W * 0.032, 8);
  beam(M.wood, [-xSide, seatInfo.bottom + H * 0.015, -D * 0.26], [xSide, seatInfo.bottom + H * 0.015, -D * 0.26], W * 0.032, 8);
  armrests(M, row, seatInfo);
}

function fitCatalog(row) {
  const parts = allParts();
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const axis = i % 3;
    min[axis] = Math.min(min[axis], p.positions[i]);
    max[axis] = Math.max(max[axis], p.positions[i]);
  }
  const target = [row.w, row.h, row.d];
  const scale = target.map((v, axis) => v / (max[axis] - min[axis]));
  for (const p of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i++) {
      const axis = i % 3;
      const value = (p.positions[i] - min[axis]) * scale[axis] - (axis === 1 ? 0 : target[axis] / 2);
      p.positions[i] = value;
      lo[axis] = Math.min(lo[axis], value);
      hi[axis] = Math.max(hi[axis], value);
    }
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, axis) => v / scale[axis]);
      const length = Math.hypot(...n) || 1;
      for (let axis = 0; axis < 3; axis++) p.normals[i + axis] = n[axis] / length;
    }
    p.box = { min: lo, max: hi };
  }
}

const LABEL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="80"><rect x="2" y="2" width="252" height="76" rx="12" fill="rgb(214,200,170)" stroke="rgb(92,118,124)" stroke-width="6"/><text x="128" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="34" fill="rgb(92,118,124)">편히 쉬어요</text></svg>`;

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v\d+$/)?.[1] || 1);
  const rocking = row.short.includes('rocking-chair');
  const mainColor = variant === 1 ? ORIGINAL.blue : variant === 2 ? ORIGINAL.sage : ORIGINAL.pink;
  const M = { fabric: 0, frame: 1, ivory: 2, wood: rocking ? 3 : null, thread: rocking ? 4 : 3, label: rocking ? 5 : 4 };
  const labelIndex = rocking ? 2 : 1;
  const textures = [await fabricTexture(textureRGB(mainColor), { size: 128, seed: 114 + variant })];
  if (rocking) textures.push(await woodTexture({ base: textureRGB(ORIGINAL.wood), grain: 0.025 }, { size: 128, seed: 214, marks: false }));
  textures.push(await drawing(LABEL_SVG, 256, 80));

  const materials = [
    { name: 'Original-colour woven upholstery', texture: 0 },
    { name: 'Original blue-grey chair frame', color: rgba(ORIGINAL.frame) },
    { name: 'Original warm-ivory armrests', color: rgba(ORIGINAL.ivory) },
  ];
  if (rocking) materials.push({ name: 'Original warm-tan rocker wood', texture: 1 });
  materials.push({ name: 'Upholstery seam thread', color: darkThread(mainColor) });
  materials.push({ name: 'Korean furniture nameplate', texture: labelIndex });

  const back = rocking
    ? (variant === 3 ? 'vertical-slats' : variant === 2 ? 'horizontal-slats' : 'solid')
    : 'solid';
  const seatInfo = seatAssembly(M, row, { back });
  if (rocking) rockerFrame(M, row, seatInfo, variant);
  else armChairFrame(M, row, seatInfo, variant);
  fitCatalog(row);
  return { materials, textures, bake: { strength: 0.22 } };
}
