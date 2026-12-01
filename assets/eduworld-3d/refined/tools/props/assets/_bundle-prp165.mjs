import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { originalColors } from './_bundle-prp165-source.mjs';

const M = { BODY: 0, STEEL: 1, RUBBER: 2, IVORY: 3, GLASS: 4, INK: 5, BUCKET: 6, LABEL: 7, CHROME: 8 };
const soft = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.45 });
const round = (m, x, y, z, w, h, d, r = 0.012) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 8, uv: 0.45 });
const small = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.4 });
const cyl = (m, x, y, z, radius, length, axis = 'y', seg = 8, bevel = 0) =>
  cylinder(m, x, y, z, radius, length, { axis, seg, bevel, res: 0.4, uv: 0.3 });

function beam(m, a, b, width, depth = width) {
  const d = b.map((v, k) => v - a[k]);
  const length = Math.hypot(...d);
  const part = width >= 0.09 && depth >= 0.08
    ? roundedBox(m, 0, 0, 0, width, length, depth, Math.min(width, depth) * 0.22, { seg: 1, res: 8, uv: 0.4 })
    : box(m, 0, 0, 0, width, length, depth, { uv: 0.4 });
  transform(part, {
    rotX: Math.atan2(d[2], d[1]) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], Math.hypot(d[1], d[2])) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
  return part;
}

function rod(m, a, b, radius = 0.018, seg = 8) {
  const d = b.map((v, k) => v - a[k]);
  const part = cyl(m, 0, 0, 0, radius, Math.hypot(...d), 'y', seg);
  transform(part, {
    rotX: Math.atan2(d[2], d[1]) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], Math.hypot(d[1], d[2])) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
  return part;
}

function bounds(part) {
  part.box = {
    min: [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
}

async function detailAtlas(variant) {
  const number = variant === 1 ? '03' : variant === 2 ? '02' : '01';
  const spokes = Array.from({ length: 6 }, (_, i) => {
    const a = i * Math.PI / 3;
    const x = 384 + Math.cos(a) * 39, y = 188 + Math.sin(a) * 39;
    return `<path d="M384 188L${x.toFixed(1)} ${y.toFixed(1)}" stroke="#34434a" stroke-width="8" stroke-linecap="round"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#e6dfca"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#34434a">
      <rect x="5" y="5" width="246" height="116" rx="12" fill="#f5efd9" stroke="#697e83" stroke-width="6"/>
      <text x="128" y="54" font-size="34">안전 작업</text><text x="128" y="94" font-size="25">저속 · 주의</text>
      <rect x="261" y="5" width="246" height="116" rx="12" fill="#f5efd9" stroke="#697e83" stroke-width="6"/>
      <text x="384" y="54" font-size="34">굴착기</text><text x="384" y="94" font-size="25">장비 ${number}</text>
      <rect x="5" y="133" width="246" height="116" rx="12" fill="#f4e1a8" stroke="#34434a" stroke-width="5"/>
      <path d="M12 238L74 134M65 248L128 134M121 248L185 134M178 248L242 143" stroke="#34434a" stroke-width="19"/>
      <rect x="261" y="133" width="246" height="116" rx="12" fill="#f5efd9" stroke="#697e83" stroke-width="6"/>
      <circle cx="384" cy="188" r="51" fill="#eee9d7" stroke="#697e83" stroke-width="6"/>
      <circle cx="384" cy="188" r="43" fill="none" stroke="#34434a" stroke-width="3"/>
      ${spokes}<circle cx="384" cy="188" r="12" fill="#697e83" stroke="#34434a" stroke-width="4"/>
      <text x="384" y="246" font-size="17">허브 점검</text>
    </g></svg>`;
  return drawing(svg, 512, 256);
}

function applyAtlasCell(part, index) {
  const x = index % 2 ? 0.5 : 0;
  const y = index > 1 ? 0.5 : 0;
  part.uvs = part.uvs.map((v, i) => i % 2 ? y + v * 0.5 : x + v * 0.5);
  return part;
}

function applyHubAtlasCell(part) {
  // A square crop inside the lower-right atlas panel keeps the printed wheel cap circular.
  part.uvs = part.uvs.map((v, i) => i % 2 ? 0.5 + v * 0.5 : 0.625 + v * 0.25);
  return part;
}

function plate(x, y, z, w, h, side, cell = 0) {
  const part = decal(M.LABEL, x, y, z, w, h, side);
  return applyAtlasCell(part, cell);
}

function bolt(x, y, z, side, size = 0.018) {
  small(M.IVORY, side * x, y, z, 0.012, size * 1.7, size * 1.7);
  if (size >= 0.017) small(M.INK, side * (x + 0.007), y, z, 0.004, size * 0.85, size * 0.18);
}

function addTrackUndercarriage(W, D, stage) {
  const railLength = Math.min(1.72 + stage * 0.07, D * 0.64);
  const halfLength = railLength / 2;
  const sideX = W / 2 - 0.08;
  for (const side of [-1, 1]) {
    round(M.RUBBER, side * sideX, 0.255, 0, 0.16, 0.45, railLength, 0.045);
    // Repeated raised cleats make each continuous track legible at game-camera distance.
    for (let i = 0; i < 3; i++) {
      const z = -halfLength + 0.12 + i * (railLength - 0.24) / 2;
      small(M.INK, side * (W / 2 - 0.015), 0.255, z, 0.014, 0.065, 0.075);
    }
    const rollers = 5;
    for (let i = 0; i < rollers; i++) {
      const z = -halfLength + 0.20 + i * (railLength - 0.40) / (rollers - 1);
      const radius = i === 0 || i === rollers - 1 ? 0.17 : 0.125;
      cyl(M.INK, side * (W / 2 - 0.045), radius, z, radius, 0.09, 'x', 6);
      if (i === 0 || i === 2 || i === rollers - 1) cyl(M.STEEL, side * (W / 2 - 0.009), radius, z, radius * 0.48, 0.016, 'x', 6);
      if (i === 0 || i === rollers - 1) cyl(M.IVORY, side * (W / 2 - 0.006), radius, z, 0.018, 0.008, 'x', 6);
    }
    // A fine side seam and small fasteners follow the original track guards.
    beam(M.STEEL, [side * (W / 2 - 0.006), 0.32, -halfLength + 0.14], [side * (W / 2 - 0.006), 0.32, halfLength - 0.14], 0.012, 0.018);
    for (const z of [-halfLength + 0.12, halfLength - 0.12]) bolt(W / 2 - 0.006, 0.255, z, side, 0.014);
  }
}

function addWheels(W, D) {
  const cx = W / 2 - 0.105;
  const wheelZ = Math.min(0.58, D * 0.22);
  for (const side of [-1, 1]) for (const z of [-wheelZ, wheelZ]) {
    const x = side * cx;
    cyl(M.RUBBER, x, 0.225, z, 0.225, 0.21, 'x', 10, 0.012);
    cyl(M.IVORY, side * (W / 2 - 0.012), 0.225, z, 0.112, 0.024, 'x', 8, 0.005);
    applyHubAtlasCell(decal(M.LABEL, side * (W / 2 - 0.0005), 0.225, z, 0.205, 0.205, side > 0 ? '+x' : '-x'));
    for (let i = 0; i < 2; i++) {
      const a = Math.PI * i;
      cyl(M.INK, side * (W / 2 - 0.005), 0.225 + Math.sin(a) * 0.078, z + Math.cos(a) * 0.078, 0.009, 0.010, 'x', 6);
    }
    // Short moulded tread bars on the exposed tire shoulders.
    for (let i = 0; i < 1; i++) {
      const a = i * Math.PI;
      const p = small(M.INK, side * (W / 2 - 0.025), 0.225 + Math.sin(a) * 0.218, z + Math.cos(a) * 0.218, 0.012, 0.028, 0.07);
      transform(p, { rotX: a * 180 / Math.PI, about: [side * (W / 2 - 0.025), 0.225 + Math.sin(a) * 0.218, z + Math.cos(a) * 0.218] });
    }
  }
}

function addCab(W, D, name) {
  const width = Math.min(0.68, W * 0.55), depth = 0.68, z = 0.38;
  round(M.BODY, 0, 1.13, z, width, 0.68, depth, 0.045);
  soft(M.BODY, 0, 1.50, z, width + 0.035, 0.075, depth + 0.045);
  // Broad opaque windshield and narrower side panes retain the source's blue glass colour.
  soft(M.INK, 0, 1.205, z + depth / 2 + 0.003, width * 0.82, 0.49, 0.018);
  round(M.GLASS, 0, 1.205, z + depth / 2 + 0.014, width * 0.75, 0.43, 0.008, 0.008);
  for (const side of [-1, 1]) {
    round(M.INK, side * (width / 2 + 0.006), 1.19, z, 0.018, 0.49, depth * 0.66, 0.009);
    round(M.GLASS, side * (width / 2 + 0.017), 1.19, z - 0.035, 0.008, 0.41, depth * 0.52, 0.004);
    // Hinged cab door, grab handle and three non-slip access steps.
    beam(M.STEEL, [side * (width / 2 + 0.023), 0.91, z - 0.24], [side * (width / 2 + 0.023), 1.42, z - 0.24], 0.009, 0.012);
    soft(M.IVORY, side * (width / 2 + 0.03), 1.13, z + 0.14, 0.018, 0.045, 0.075, 0.008);
    for (let i = 0; i < 3; i++) {
      soft(M.STEEL, side * (width / 2 + 0.06), 0.55 - i * 0.12, z + 0.15, 0.11, 0.025, 0.20, 0.009);
      small(M.INK, side * (width / 2 + 0.061), 0.564 - i * 0.12, z + 0.15, 0.075, 0.003, 0.012);
    }
    bolt(width / 2 + 0.03, 1.39, z - 0.25, side, 0.012);
  }
  // Wiper, operator seat and a low dashboard visible through the opaque glass.
  beam(M.INK, [-0.19, 1.04, z + depth / 2 + 0.021], [0.16, 1.12, z + depth / 2 + 0.021], 0.009, 0.01);
  soft(M.INK, 0, 0.96, z + 0.08, 0.29, 0.12, 0.25, 0.025);
  soft(M.STEEL, 0.19, 1.02, z + 0.12, 0.08, 0.12, 0.10, 0.02);
  const nameX = 0.03;
  plate(sideSign(nameX), 1.45, z + depth / 2 + 0.002, 0.28, 0.045, '+z', 1);
  return { z, width, depth };
}

function sideSign(value) { return value; }

function addUpperHouse(W, D, tracked, colors, variant) {
  const deckZ = 0.02;
  // Structural crossmember ties the track frames or axles into the rotating upper house.
  round(M.STEEL, 0, 0.50, 0, W - 0.28, 0.22, 1.05, 0.045);
  cyl(M.STEEL, 0, 0.67, deckZ, tracked ? 0.45 : 0.42, 0.16, 'y', 12, 0.018);
  round(M.BODY, 0, 0.82, deckZ, 0.76, 0.28, 0.96, 0.065);
  // The counterweight is behind the cab; its curved cap and rear service grille remain body-coloured.
  const rearZ = D / 2 - 0.26;
  round(M.BODY, 0, 1.02, rearZ, 0.78, 0.48, 0.50, 0.075);
  soft(M.STEEL, 0, 1.275, rearZ, 0.57, 0.035, 0.34, 0.012);
  for (let i = 0; i < 2; i++) {
    const x = -0.05 + i * 0.10;
    soft(M.INK, x, 1.25, rearZ + 0.178, 0.018, 0.11, 0.008, 0.006);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) bolt(0.38, 0.95 + i * 0.13, rearZ - 0.13, side, 0.016);
    // Small opaque work lamps stay in the source's ivory/steel range.
    soft(M.IVORY, side * 0.27, 1.17, D / 2 - 0.012, 0.11, 0.065, 0.018, 0.016);
  }
  // A low, rounded access cover beside the revolving cab.
  soft(M.BODY, -0.31, 0.96, -0.34, 0.18, 0.23, 0.36);
  soft(M.STEEL, -0.31, 0.96, -0.155, 0.105, 0.035, 0.009, 0.009);
  for (const side of [-1, 1]) {
    beam(M.STEEL, [side * 0.25, 0.90, -0.55], [side * 0.25, 1.18, -0.55], 0.018, 0.025);
    bolt(0.25, 0.90, -0.55, side, 0.012);
  }
  plate(0, 1.12, rearZ + 0.253, 0.32, 0.12, '+z', 3);
  if (variant === 2) {
    // The extended-frame version gets the visible extra pair of reinforcing ties.
    for (const side of [-1, 1]) beam(M.STEEL, [side * 0.34, 0.73, -0.43], [side * 0.34, 1.10, -0.20], 0.035, 0.045);
  }
}

function addBoom(W, D, H, stage, variant) {
  const xSpan = Math.min(0.16, W * 0.14);
  const foot = [0, 1.12, 0.31];
  const crown = [0, H - 0.11, -0.43];
  const bucketBack = -D / 2 + (variant === 1 ? 0.42 : 0.40);
  const wrist = [0, 0.66, bucketBack + 0.22];

  // Paired cast boom cheeks, retaining the original triangular, two-link excavator silhouette.
  for (const side of [-1, 1]) {
    beam(M.BODY, [side * xSpan, foot[1], foot[2]], [side * xSpan, crown[1], crown[2]], 0.16, 0.12);
    beam(M.BODY, [side * xSpan, crown[1], crown[2]], [side * xSpan, wrist[1], wrist[2]], 0.13, 0.105);
    beam(M.STEEL, [side * (xSpan + 0.008), 1.28, 0.11], [side * (xSpan + 0.008), H - 0.34, -0.31], 0.035, 0.045);
    for (const [p, r] of [[foot, 0.06], [crown, 0.064], [wrist, 0.047]]) {
      cyl(M.STEEL, side * (xSpan + 0.022), p[1], p[2], r, 0.026, 'x', 8);
      cyl(M.IVORY, side * (xSpan + 0.038), p[1], p[2], r * 0.28, 0.008, 'x', 6);
    }
  }
  // Hydraulic barrels and bright piston rods run on the near side, with two routing hoses.
  const cylinderA = [0.205, 0.91, 0.19], cylinderB = [0.205, H - 0.40, -0.27];
  rod(M.INK, cylinderA, cylinderB, 0.045, 8);
  rod(M.CHROME, [0.205, H - 0.45, -0.22], [0.205, H - 0.18, -0.39], 0.018, 8);
  const cylinderC = [0.225, H - 0.25, -0.48], cylinderD = [0.225, 0.75, wrist[2] + 0.28];
  rod(M.INK, cylinderC, cylinderD, 0.032, 8);
  rod(M.CHROME, [0.225, H - 0.36, -0.43], [0.225, 0.92, wrist[2] + 0.22], 0.014, 8);
  beam(M.RUBBER, [0.248, 1.00, 0.02], [0.248, 1.46, -0.16], 0.010, 0.012);
  beam(M.RUBBER, [0.25, H - 0.38, -0.46], [0.25, 1.0, wrist[2] + 0.20], 0.009, 0.012);

  if (variant === 1) {
    // Multi-stage transport boom: an obvious telescoping sleeve, locking pins and a second ram.
    beam(M.BODY, [0, H - 0.26, -0.49], [0, H - 0.48, -0.62], 0.105, 0.11);
    small(M.IVORY, 0.11, H - 0.37, -0.555, 0.012, 0.035, 0.035);
  }
  if (variant === 2) {
    // The strengthened frame adds a diagonal brace and a protective pin plate on both cheeks.
    for (const side of [-1, 1]) {
      beam(M.STEEL, [side * 0.21, 1.08, 0.27], [side * 0.21, H - 0.17, -0.36], 0.032, 0.052);
      soft(M.IVORY, side * 0.22, 1.12, 0.23, 0.09, 0.07, 0.035, 0.012);
    }
  }
  cyl(M.STEEL, 0, H - 0.055, crown[2], 0.055, W * 0.22, 'x', 10, 0.008);

  // Open-front bucket: a curved-looking cheek profile, reinforced lip, cutting edge and five teeth.
  const bw = variant === 1 ? 0.61 : variant === 2 ? 0.54 : 0.48;
  const by = 0.51;
  const bz = -D / 2 + 0.20;
  const sideT = 0.035;
  round(M.BUCKET, 0, by - 0.10, bz + 0.03, bw * 0.88, 0.045, 0.30, 0.012);
  round(M.BODY, 0, by + 0.01, bz + 0.14, bw * 0.90, 0.22, 0.055, 0.014);
  for (const side of [-1, 1]) {
    beam(M.BODY, [side * bw / 2, by - 0.12, bz - 0.10], [side * bw / 2, by + 0.12, bz + 0.16], sideT, 0.33);
    soft(M.STEEL, side * (bw / 2 - 0.006), by - 0.09, bz + 0.03, 0.014, 0.045, 0.25, 0.008);
    cyl(M.STEEL, side * (bw / 2 + 0.006), by + 0.12, bz + 0.15, 0.038, 0.018, 'x', 8);
    cyl(M.IVORY, side * (bw / 2 + 0.018), by + 0.12, bz + 0.15, 0.013, 0.008, 'x', 6);
  }
  soft(M.STEEL, 0, by - 0.055, bz - 0.115, bw * 0.94, 0.055, 0.034, 0.012);
  const teeth = variant === 1 ? 5 : 4;
  for (let i = 0; i < teeth; i++) {
    const x = -bw * 0.37 + i * (bw * 0.74) / (teeth - 1);
    beam(M.IVORY, [x, by - 0.07, bz - 0.11], [x, by - 0.15, -D / 2], 0.045, 0.045);
  }
  // Short bucket edge wear bars and a protected pin connection.
  for (const x of [-bw * 0.27, bw * 0.27]) soft(M.INK, x, by - 0.105, bz + 0.04, 0.012, 0.012, 0.17, 0.004);
  for (const side of [-1, 1]) bolt(bw / 2 + 0.025, by + 0.08, bz + 0.14, side, 0.013);
  beam(M.BODY, [0, by + 0.16, bz + 0.17], [0, by + 0.16, bz + 0.05], 0.055, 0.06);
}

function addSmallDetails(W, D, H, tracked, variant) {
  // Rearward Korean service plate, front warning marks, reflectors and panel seams.
  plate(0, 1.04, D / 2 - 0.014, 0.30, 0.13, '+z', 0);
  for (const side of [-1, 1]) {
    beam(M.INK, [side * 0.38, 0.82, D / 2 - 0.48], [side * 0.38, 1.17, D / 2 - 0.48], 0.009, 0.01);
    for (let i = 0; i < 3; i++) bolt(0.375, 0.89 + i * 0.10, D / 2 - 0.48, side, 0.012);
    soft(M.IVORY, side * 0.30, 0.76, -0.49, 0.09, 0.055, 0.035, 0.01);
  }
  // Fine inspection marks on the machine deck and a raised collar around the slew bearing.
  for (let i = 0; i < 2; i++) {
    const z = -0.26 + i * 0.13;
    soft(M.STEEL, -0.30, 0.988, z, 0.09, 0.025, 0.018, 0.005);
  }
  for (const side of [-1, 1]) {
    beam(M.IVORY, [side * 0.40, 0.72, -0.38], [side * 0.40, 0.72, 0.35], 0.014, 0.018);
    if (tracked && variant === 2) bolt(W / 2 - 0.01, 0.40, side * 0.01, side, 0.018);
  }
}

function fit(row) {
  const parts = allParts();
  const structural = parts.filter((p) => !p.decal);
  const min = [0, 1, 2].map((k) => Math.min(...structural.map((p) => Math.min(...p.positions.filter((_, i) => i % 3 === k)))));
  const max = [0, 1, 2].map((k) => Math.max(...structural.map((p) => Math.max(...p.positions.filter((_, i) => i % 3 === k)))));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  if (scale.some((v) => !Number.isFinite(v) || v < 0.82 || v > 1.22)) throw new Error(`${row.short}: unexpected source-faithful fit ${scale}`);
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i] = (part.positions[i] - min[0]) * scale[0] - row.w / 2;
      part.positions[i + 1] = (part.positions[i + 1] - min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - min[2]) * scale[2] - row.d / 2;
      const normal = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]);
      const length = Math.hypot(...normal) || 1;
      normal.forEach((v, k) => { part.normals[i + k] = v / length; });
    }
    bounds(part);
  }
}

export default async function make(row) {
  const colors = originalColors(row.short);
  const variant = row.short.includes('-003-') ? 1 : row.short.includes('-002-') ? 2 : 0;
  const tracked = row.short.includes('tracked-excavator');
  const materials = [
    { name: 'Original colour on the cab, house, boom and bucket cheeks', color: [...colors.body, 1] },
    { name: 'Original blue-grey frame steel', color: [...colors.steel, 1] },
    { name: 'Original dark track and tire rubber', color: [...colors.track, 1] },
    { name: 'Original warm ivory hubs and fittings', color: [...colors.ivory, 1] },
    { name: 'Original opaque blue cab glass', color: [...colors.glass, 1] },
    { name: 'Original dark seals and bucket detail', color: [...colors.ink, 1] },
    { name: 'Original steel-toned bucket interior', color: [...colors.steel, 1] },
    { name: 'Korean safety, inspection and equipment labels', texture: 0 },
    { name: 'Original source ivory cylinder rods', color: [...colors.cream, 1] },
  ];

  if (tracked) addTrackUndercarriage(row.w, row.d, variant);
  else addWheels(row.w, row.d);
  addUpperHouse(row.w, row.d, tracked, colors, variant);
  addCab(row.w, row.d, row.name);
  addBoom(row.w, row.d, row.h, variant, variant);
  addSmallDetails(row.w, row.d, row.h, tracked, variant);
  fit(row);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds the 6000-point bundle limit`);
  return { materials, textures: [await detailAtlas(variant)], bake: { strength: 0.24, far: 0.16, rays: 32 } };
}
