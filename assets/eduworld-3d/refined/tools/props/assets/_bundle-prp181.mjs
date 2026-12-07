// prp181: compact parcel and food-service vans. The cab is at -z, tail doors at +z,
// and the food-service serving hatch stays on the source's +x side.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

const M = { body: 0, cream: 1, rubber: 2, frame: 3, glass: 4, red: 5, amber: 6, wood: 7, label: 8, dark: 9 };

// These are the source COLOR_0 colours sampled from the six originals.  They are
// intentionally kept as source values; the paint textures below convert them to
// the same display space as the game's textured materials.
const SOURCE = {
  blue: [115, 152, 164],
  pink: [175, 128, 147],
  sage: [139, 157, 101],
  cream: [218, 206, 175],
  frame: [85, 104, 112],
  glass: [142, 198, 210],
  rubber: [30, 47, 58],
  red: [168, 88, 81],
  amber: [255, 222, 139],
  wood: [154, 115, 73],
};

const rgba = c => [...c.map(v => v / 255), 1];
const linearToSrgb = color => color.map(v => {
  const c = v / 255;
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
});

let atlas;
async function labelAtlas() {
  if (atlas) return atlas;
  const ivory = `rgb(${P.ivory.join(',')})`, navy = `rgb(${P.navy.join(',')})`, teal = `rgb(${P.teal.join(',')})`;
  const cells = [
    ['택배', '안전 배송', navy], ['오늘도 배달', '천천히 · 정확히', navy],
    ['이동 식당', '따뜻한 한 끼', navy], ['맛있는 트럭', '주문 · 준비 · 출발', navy],
    ['점검 완료', '출발 전 확인해요', navy], ['신선하게', '깨끗하게 담아요', teal],
    ['안전 운행', '모서리 조심', navy], ['EDU VAN', '우리 동네 친구', navy],
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${ivory}"/>` +
    cells.map(([a, b, c], i) => {
      const x = (i % 2) * 256, y = Math.floor(i / 2) * 128;
      return `<g transform="translate(${x},${y})"><rect x="8" y="8" width="240" height="112" rx="16" fill="${ivory}" stroke="${c}" stroke-width="8"/><rect x="20" y="20" width="10" height="88" rx="5" fill="${c}"/><text x="136" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="32" font-weight="bold" fill="${navy}">${a}</text><text x="136" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="16" fill="${navy}">${b}</text></g>`;
    }).join('') + '</svg>';
  atlas = await drawing(svg, 512, 512);
  return atlas;
}

function rb(mat, x, y, z, w, h, d, r = .018, options = {}) {
  if (Math.min(w, h, d) < .15) return box(mat, x, y, z, w, h, d, { uv: options.uv ?? .6 });
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: Math.min(options.seg ?? 1, 2), res: Math.max(options.res ?? .22, .42), uv: options.uv ?? .75 });
}
function cyl(mat, x, y, z, radius, length, axis = 'y', options = {}) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg: options.seg ?? 10, res: options.res ?? .12, bevel: options.bevel ?? 0 });
}
function link(mat, a, b, radius = .012, seg = 8) {
  const v = b.map((n, i) => n - a[i]), length = Math.hypot(...v);
  if (length < .001) return;
  const p = cyl(mat, 0, 0, 0, radius, length, 'y', { seg });
  return transform(p, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + b[i]) / 2),
  });
}
function stamp(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.label, x, y, z, w, h, facing), col = cell % 2, row = Math.floor(cell / 2);
  p.uvs = p.uvs.map((v, i) => i % 2 ? (row + v) / 4 : (col + v) / 2);
  return p;
}
function bolt(mat, x, y, z, facing = 'up', size = .028) {
  if (facing === 'up') return cyl(mat, x, y, z, size / 2, .008, 'y', { seg: 8, res: .04 });
  if (facing === '+z' || facing === '-z') return cyl(mat, x, y, z, size / 2, .008, 'z', { seg: 8, res: .04 });
  return cyl(mat, x, y, z, size / 2, .008, 'x', { seg: 8, res: .04 });
}

function wheel(x, y, z, side, radius = .18) {
  cyl(M.rubber, x, y, z, radius, .145, 'x', { seg: 8, res: .08, bevel: .012 });
  const face = x + side * .078;
  cyl(M.frame, face, y, z, radius * .60, .018, 'x', { seg: 8, res: .08, bevel: .004 });
  cyl(M.cream, face + side * .012, y, z, radius * .31, .014, 'x', { seg: 8, res: .06 });
  cyl(M.dark, face + side * .021, y, z, .028, .017, 'x', { seg: 8, res: .05 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 4;
    link(M.frame, [face + side * .025, y, z], [face + side * .025, y + Math.cos(a) * radius * .46, z + Math.sin(a) * radius * .46], .008, 6);
  }
  bolt(M.frame, face + side * .035, y, z, 'x', .026);
}

function wheelPair(x, y, z, radius = .18) {
  wheel(x, y, z, x < 0 ? -1 : 1, radius);
}

function roofRack(row, cfg, top) {
  const { x, bodyW, cargoStart, cargoEnd } = cfg;
  if (cfg.variant === '001') {
    // The low delivery roof box and its two retaining rails are the basic source detail.
    rb(M.cream, x, top + .055, cargoStart + .30, .60, .10, .32, .018, { res: .10 });
    for (const sx of [-1, 1]) rb(M.frame, x + sx * .31, top + .12, cargoStart + .30, .035, .035, .40, .007, { res: .06 });
    for (const sx of [-1, 1]) bolt(M.frame, x + sx * .28, top + .125, cargoStart + .14, 'up', .032);
  } else if (cfg.variant === '003') {
    // Three visible cross-bars reproduce the multi-tier roof equipment silhouette.
    for (const z of [cargoStart + .18, cargoStart + .42, cargoStart + .66]) {
      rb(M.frame, x, top + .055, z, bodyW * .78, .07, .07, .012, { res: .06 });
      for (const sx of [-1, 1]) bolt(M.frame, x + sx * bodyW * .31, top + .096, z, 'up', .026);
    }
    rb(M.cream, x, top + .015, cargoStart + .42, bodyW * .86, .026, .82, .008, { res: .12 });
  } else {
    // Reinforced extension: side rails and short cross-members, kept low like the original.
    for (const sx of [-1, 1]) rb(M.frame, x + sx * bodyW * .38, top + .065, (cargoStart + cargoEnd) / 2, .045, .09, cargoEnd - cargoStart - .14, .012, { res: .16 });
    for (const z of [cargoStart + .12, cargoEnd - .12]) {
      rb(M.cream, x, top + .13, z, bodyW * .86, .07, .07, .012, { res: .06 });
      for (const sx of [-1, 1]) bolt(M.frame, x + sx * bodyW * .33, top + .17, z, 'up', .026);
    }
  }
}

function cabAndCargo(row, cfg) {
  const { x, bodyW, D, front, cabBack, cargoStart, cargoEnd, bodyBottom, bodyTop, cabTop } = cfg;
  const cargoDepth = cargoEnd - cargoStart;
  const cabDepth = cabBack - front;
  // Narrow chassis rails sit between the axles, leaving the tyres and clearance exposed.
  rb(M.rubber, x, .105, 0, bodyW * .62, .11, D - .42, .018, { seg: 1, res: .30 });
  rb(M.frame, x, .245, 0, bodyW * .78, .07, D - .35, .014, { res: .24 });
  // The -z driver cab is a separate, lower volume; the cargo box begins behind its roof step.
  rb(M.body, x, (bodyBottom + bodyTop) / 2, (cargoStart + cargoEnd) / 2, bodyW, bodyTop - bodyBottom, cargoDepth, .045, { seg: 1, res: .26, uv: .9 });
  rb(M.body, x, (bodyBottom + cabTop) / 2, (front + cabBack) / 2, bodyW, cabTop - bodyBottom, cabDepth, .055, { seg: 1, res: .25, uv: .9 });
  const roofMat = cfg.variant === '003' ? M.body : M.cream;
  rb(roofMat, x, bodyTop + .027, (cargoStart + cargoEnd) / 2, bodyW + .045, .055, cargoDepth + .04, .018, { seg: 1, res: .24 });
  rb(M.body, x, cabTop + .025, (front + cabBack) / 2 + .02, bodyW + .035, .05, cabDepth - .02, .018, { seg: 1, res: .20 });

  // Driver end at -z: broad raked windshield, mirrors, grille and headlamps stay on this end.
  const windshieldY = (cabTop + bodyBottom) / 2 + .055, windshieldZ = front - .014;
  const windFrame = rb(M.frame, x, windshieldY, windshieldZ, bodyW * .76, cabTop - bodyBottom - .10, .04, .025, { res: .13 });
  transform(windFrame, { rotX: 9, about: [x, windshieldY, windshieldZ] });
  const glass = rb(M.glass, x, windshieldY, windshieldZ - .024, bodyW * .66, cabTop - bodyBottom - .19, .018, .012, { res: .12 });
  transform(glass, { rotX: 9, about: [x, windshieldY, windshieldZ] });
  rb(M.rubber, x, .52, front - .065, bodyW * .82, .23, .045, .018, { res: .12 });
  rb(M.frame, x, .60, front - .095, bodyW * .46, .10, .018, .006, { res: .08 });
  for (let i = 0; i < 4; i++) rb(M.frame, x, .55 + i * .035, front - .108, bodyW * .34, .012, .012, .003, { res: .05 });
  for (const side of [-1, 1]) {
    rb(M.amber, x + side * bodyW * .34, .61, front - .11, .16, .10, .034, .018, { res: .08 });
    rb(M.cream, x + side * bodyW * .34, .40, front - .112, .15, .045, .03, .010, { res: .06 });
    link(M.frame, [x + side * bodyW * .45, cabTop - .04, front - .10], [x + side * bodyW * .57, cabTop + .08, front - .23], .012, 7);
    rb(M.frame, x + side * bodyW * .60, cabTop + .09, front - .24, .055, .16, .105, .014, { res: .08 });
    rb(M.glass, x + side * bodyW * .63, cabTop + .09, front - .30, .008, .10, .062, .006, { res: .05 });
    // Small opaque blue side window and rubber surround establish the distinct cab side glazing.
    const sx = x + side * (bodyW / 2 + .013), windowZ = front + cabDepth * .58;
    rb(M.frame, sx, windshieldY, windowZ, .025, .34, .39, .012, { res: .09 });
    rb(M.glass, sx + side * .016, windshieldY, windowZ, .012, .29, .34, .009, { res: .08 });
  }

  // Side cargo seams and sliding-door handles on both sides.
  for (const side of [-1, 1]) {
    const sx = x + side * (bodyW / 2 + .012);
    rb(M.frame, sx, 1.02, cabBack - .30, .018, .68, .018, .005, { res: .10 });
    rb(M.frame, sx + side * .009, .98, cabBack - .08, .025, .025, .13, .008, { res: .06 });
    // Low step below the cab door, with two dark anti-slip marks.
    const stepX = x + side * (bodyW / 2 + .07), stepZ = cabBack - .18;
    rb(M.frame, stepX, .345, stepZ, .18, .06, .28, .012, { res: .08 });
    decal(M.dark, stepX - .04, .376, stepZ, .012, .20, 'up');
    decal(M.dark, stepX + .04, .376, stepZ, .012, .20, 'up');
    for (const z of [cargoStart + .28, cargoStart + .74, cargoEnd - .25]) {
      rb(M.frame, sx, 1.02, z, .018, .98, .012, .005, { res: .12 });
    }
  }

  // Rear cargo doors at +z: vertical splits, locking bars, hinges, Korean label and tail hardware.
  const rear = cargoEnd + .012;
  rb(M.frame, x, 1.02, rear, bodyW * .94, 1.04, .026, .02, { res: .25 });
  rb(M.body, x - bodyW * .235, 1.02, rear + .016, bodyW * .46, .94, .02, .014, { res: .18 });
  rb(M.body, x + bodyW * .235, 1.02, rear + .016, bodyW * .46, .94, .02, .014, { res: .18 });
  for (const side of [-1, 1]) {
    rb(M.frame, x + side * bodyW * .33, 1.02, rear + .032, .022, .88, .025, .008, { res: .12 });
    for (const y of [.64, 1.02, 1.40]) bolt(M.frame, x + side * bodyW * .33, y, rear + .052, '+z', .034);
    for (const y of [.70, 1.36]) rb(M.frame, x + side * bodyW * .49, y, rear + .032, .032, .12, .018, .006, { res: .07 });
  }
  stamp(cfg.food ? 2 : 0, x, 1.50, rear + .050, .31, .14, '+z');
  rb(M.frame, x, .33, rear + .10, bodyW + .12, .095, .12, .018, { res: .12 });
  for (const side of [-1, 1]) {
    rb(M.red, x + side * bodyW * .37, .42, rear + .16, .15, .09, .026, .018, { res: .08 });
    rb(M.amber, x + side * bodyW * .18, .42, rear + .16, .10, .055, .026, .012, { res: .06 });
  }

  // Original axle placement and visible clearance: tyre bottoms touch y=0.
  const frontAxle = front + .55, rearAxle = cargoEnd - .42;
  for (const side of [-1, 1]) {
    wheel(x + side * (bodyW / 2 + .035), .18, frontAxle, side, .18);
    wheel(x + side * (bodyW / 2 + .035), .18, rearAxle, side, .18);
  }

  roofRack(row, cfg, bodyTop);
  for (const side of [-1, 1]) bolt(M.frame, x + side * bodyW * .30, bodyTop + .065, cargoEnd - .16, 'up', .028);
}

function parcelDetails(row, cfg) {
  const { x, bodyW, cargoStart, cargoEnd, bodyTop } = cfg;
  const sideZ = cargoStart + (cargoEnd - cargoStart) * .48;
  // Ivory side placard remains on the parcel van's original side surface.
  rb(M.cream, x + bodyW / 2 + .025, 1.03, sideZ, .028, .21, .40, .012, { res: .08 });
  stamp(1, x + bodyW / 2 + .044, 1.03, sideZ, .31, .13, '+x');
  rb(M.cream, x - bodyW / 2 - .025, 1.03, sideZ, .028, .21, .40, .012, { res: .08 });
  stamp(1, x - bodyW / 2 - .044, 1.03, sideZ, .31, .13, '-x');
  // Parcel tie points and two little cargo straps are visible when the rear is viewed closely.
  for (const sx of [-1, 1]) for (const z of [cargoStart + .20, cargoEnd - .18]) {
    bolt(M.cream, x + sx * (bodyW / 2 + .042), .76, z, sx > 0 ? '+x' : '-x', .032);
    link(M.frame, [x + sx * (bodyW / 2 + .046), .78, z - .05], [x + sx * (bodyW / 2 + .046), 1.26, z - .05], .006, 5);
  }
  stamp(4, x, bodyTop + .061, cargoStart + .08, .30, .12, 'up');
}

function foodDetails(row, cfg) {
  const { x, bodyW, cargoStart, cargoEnd, bodyTop } = cfg;
  // The source's large serving opening is on the left/negative-x side, under its raised awning.
  const sx = x - bodyW / 2 - .018;
  const z = cargoStart + (cargoEnd - cargoStart) * .48;
  const winD = Math.min(1.42, cargoEnd - cargoStart - .22), side = -1;
  const trimX = sx + side * .021;
  rb(M.dark, sx, 1.055, z, .028, .62, winD, .012, { res: .13 });
  rb(M.cream, trimX, 1.38, z, .045, .065, winD + .08, .014, { res: .09 });
  rb(M.cream, trimX, .73, z, .045, .065, winD + .08, .014, { res: .09 });
  for (const zz of [z - winD / 2, z + winD / 2]) rb(M.cream, trimX, 1.055, zz, .045, .65, .065, .014, { res: .09 });
  // Full-length warm wood counter, with a narrow front edge and visible end-grain caps.
  rb(M.wood, sx - .105, .675, z, .25, .09, winD + .12, .018, { res: .09, uv: .55 });
  rb(M.cream, sx - .30, .67, z, .035, .09, winD + .08, .009, { res: .08 });
  // Lifted awning is longer and projects out from the wall at a gentle downward angle.
  const awningX = sx - .19, awningY = 1.47;
  const awning = rb(M.cream, awningX, awningY, z, .40, .065, winD + .18, .018, { res: .10 });
  transform(awning, { rotZ: 10, about: [awningX, awningY, z] });
  for (const zz of [z - winD / 2 + .08, z + winD / 2 - .08]) {
    link(M.frame, [sx - .025, 1.37, zz], [sx - .36, 1.20, zz], .013, 7);
    bolt(M.frame, sx - .025, 1.36, zz, '-x', .026);
  }
  stamp(2, sx - .235, 1.515, z, .50, .17, '-x');
  // A slim menu plate, order bell, sauce cups and two little takeaway bowls sit at the counter.
  rb(M.frame, sx - .08, 1.02, z - winD * .48, .04, .22, .16, .01, { res: .06 });
  stamp(3, sx - .11, 1.02, z - winD * .48, .20, .15, '-x');
  for (const zz of [z - winD * .27, z + winD * .27]) {
    cyl(M.cream, sx - .22, .745, zz, .045, .055, 'y', { seg: 10, res: .05 });
    cyl(M.red, sx - .22, .78, zz, .026, .014, 'y', { seg: 8, res: .04 });
  }
  cyl(M.amber, sx - .23, .755, z, .035, .05, 'y', { seg: 10, res: .05 });
  for (const zz of [z - .08, z + .08]) {
    cyl(M.wood, sx - .20, .745, zz, .055, .045, 'y', { seg: 10, res: .05 });
    cyl(M.cream, sx - .20, .77, zz, .045, .012, 'y', { seg: 10, res: .04 });
  }
  // A little roof vent is shared by all food variants, then roofRack adds each source variant's equipment.
  rb(M.frame, x, bodyTop + .075, cargoEnd - .28, .30, .07, .18, .012, { res: .08 });
  for (let i = 0; i < 3; i++) rb(M.cream, x, bodyTop + .118, cargoEnd - .33 + i * .05, .24, .014, .012, .003, { res: .04 });
}

function fitCatalog(row) {
  const parts = allParts().filter(p => !p.decal);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; lo[k] = Math.min(lo[k], p.positions[i]); hi[k] = Math.max(hi[k], p.positions[i]);
  }
  const scale = [row.w, row.h, row.d].map((n, k) => n / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const p of allParts()) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] + offset[k]) * scale[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
        p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]);
      const len = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / len;
    }
  }
}

function config(row) {
  const food = row.short.includes('food-service-van');
  const variant = row.short.match(/-(001|002|003)-v1$/)?.[1];
  const D = row.d;
  const x = food ? -.16 : 0;
  const bodyW = food ? 1.50 : 1.22;
  const front = -D / 2 + .07, cabBack = front + .92;
  const cargoStart = cabBack - .045, cargoEnd = D / 2 - .065;
  return { food, variant, D, x, bodyW, front, cabBack, cargoStart, cargoEnd, bodyBottom: .39, bodyTop: 1.46, cabTop: 1.17 };
}

export default async function make(row) {
  const cfg = config(row);
  cabAndCargo(row, cfg);
  if (cfg.food) foodDetails(row, cfg); else parcelDetails(row, cfg);
  fitCatalog(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) {
    const byMaterial = new Map();
    for (const p of allParts()) byMaterial.set(p.material, (byMaterial.get(p.material) || 0) + p.positions.length / 3);
    const largest = allParts().map((p, i) => ({ i, mat: p.material, n: p.positions.length / 3 })).sort((a, b) => b.n - a.n).slice(0, 18);
    throw new Error(`${row.short}: ${points} position points exceeds 6000; by material ${JSON.stringify([...byMaterial])}; largest ${JSON.stringify(largest)}`);
  }
  // Each entry is sampled from that exact source GLB's body COLOR_0 values.
  const bodyByOriginal = {
    'v96-parcel-van-001-v1': SOURCE.blue,
    'v96-parcel-van-003-v1': SOURCE.pink,
    'v96-parcel-van-002-v1': SOURCE.sage,
    'v96-food-service-van-001-v1': SOURCE.blue,
    'v96-food-service-van-003-v1': SOURCE.pink,
    'v96-food-service-van-002-v1': SOURCE.sage,
  };
  const paintKey = bodyByOriginal[row.short];
  if (!paintKey) throw new Error(`No source body colour recorded for ${row.short}`);
  const textures = [
    await paintTexture(linearToSrgb(paintKey), { size: 128, seed: 181 + Number(cfg.variant), chips: 1, under: linearToSrgb(paintKey) }),
    await paintTexture(linearToSrgb(SOURCE.cream), { size: 128, seed: 185, chips: 1, under: linearToSrgb(SOURCE.cream) }),
    await metalTexture(linearToSrgb(SOURCE.frame), { size: 128, seed: 186 }),
    await labelAtlas(),
    await woodTexture({ base: linearToSrgb(SOURCE.wood), grain: .045 }, { size: 128, seed: 187, marks: false }),
  ];
  return {
    materials: [
      { name: `Original ${cfg.variant} body paint`, texture: 0 },
      { name: 'Original warm ivory roof and trim', texture: 1 },
      { name: 'Original charcoal tyres and seals', color: rgba(SOURCE.rubber) },
      { name: 'Original cool blue-grey frame metal', texture: 2 },
      { name: 'Original opaque pale blue windows', color: rgba(SOURCE.glass) },
      { name: 'Original muted red tail lamps', color: rgba(SOURCE.red) },
      { name: 'Original warm amber headlamps', color: rgba(SOURCE.amber) },
      { name: 'Original warm tan service counter', texture: 4 },
      { name: 'Korean delivery and food labels', texture: 3 },
      { name: 'Original deep blue-grey recesses', color: [0.1169706658, 0.1844749898, 0.2269658744, 1] },
    ],
    textures,
    bake: { rays: 36, far: .18, strength: .25 },
  };
}
