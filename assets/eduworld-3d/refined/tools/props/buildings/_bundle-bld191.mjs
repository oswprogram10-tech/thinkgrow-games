import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE, labelTexture } from '../../style.mjs';

const rgb = (c) => c.map((v) => {
  const srgb = v / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
});
const floorBox = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const softBox = (m, x, y, z, w, h, d, r = 0.02) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 0.5 });

function polygon(material, points, lift = 0, reverse = false) {
  let pts = points.map(([x, y, z]) => [x, y + lift, z]);
  const cross = (a, b, c) => [
    (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
    (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
  ];
  let n = cross(pts[0], pts[1], pts[2]);
  const length = Math.hypot(...n) || 1;
  n = n.map((v) => v / length);
  if (reverse) { pts = [...pts].reverse(); n = n.map((v) => -v); }
  const indices = [];
  for (let i = 1; i < pts.length - 1; i++) indices.push(0, i, i + 1);
  if (!reverse && n[1] < 0 || reverse && n[1] > 0) {
    for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
    n = n.map((v) => -v);
  }
  const positions = pts.flat(), normals = pts.flatMap(() => n), uvs = pts.flatMap(([x, y, z]) => [x, z + y]);
  const min = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
  allParts().push({ material, positions, normals, uvs, indices, box: { min, max } });
}

function roofHip(M, w, d, centerZ, ridge, eaveY, ridgeY) {
  const x = w / 2, z = d / 2, rx = ridge / 2;
  const back = [[-x, eaveY, -z], [-rx, ridgeY, 0], [rx, ridgeY, 0], [x, eaveY, -z]];
  const front = [[-x, eaveY, z], [x, eaveY, z], [rx, ridgeY, 0], [-rx, ridgeY, 0]];
  const left = [[-x, eaveY, -z], [-x, eaveY, z], [-rx, ridgeY, 0]];
  const right = [[x, eaveY, -z], [rx, ridgeY, 0], [x, eaveY, z]];
  for (const face of [front, back, left, right]) {
    const placed = face.map(([px, py, pz]) => [px, py, pz + centerZ]);
    polygon(M.ROOF, placed);
    polygon(M.ROOF, placed, -0.075, true);
  }
}

function joinWallParts(M, start) {
  // One plaster shell avoids independent occlusion stripes along the window cuts.
  const parts = allParts(), walls = parts.slice(start).filter((part) => part.material === M.WALL);
  const joined = { material: M.WALL, positions: [], normals: [], uvs: [], indices: [] };
  for (const wall of walls) {
    const offset = joined.positions.length / 3;
    joined.positions.push(...wall.positions);
    joined.normals.push(...wall.normals);
    joined.uvs.push(...wall.uvs);
    joined.indices.push(...wall.indices.map((index) => index + offset));
  }
  joined.box = {
    min: [0, 1, 2].map((axis) => Math.min(...walls.map((part) => part.box.min[axis]))),
    max: [0, 1, 2].map((axis) => Math.max(...walls.map((part) => part.box.max[axis]))),
  };
  for (let i = parts.length - 1; i >= start; i--) if (parts[i].material === M.WALL) parts.splice(i, 1);
  parts.push(joined);
}

function segmentedWall({ M, axis, lo, hi, plane, thickness, yMax, openings, material }) {
  const cuts = [lo, hi];
  for (const o of openings) cuts.push(o.u - o.width / 2, o.u + o.width / 2);
  const us = [...new Set(cuts.map((v) => Math.max(lo, Math.min(hi, v)).toFixed(5)))].map(Number).sort((a, b) => a - b);
  const ys = [...new Set([0, yMax, ...openings.flatMap((o) => [o.y0, o.y1])]
    .map((v) => Math.max(0, Math.min(yMax, v)).toFixed(5)))].map(Number).sort((a, b) => a - b);
  const solid = us.slice(0, -1).map((u0, i) => ys.slice(0, -1).map((y0, j) => {
    const u = (u0 + us[i + 1]) / 2, y = (y0 + ys[j + 1]) / 2;
    return !openings.some((o) => u > o.u - o.width / 2 + 1e-5 && u < o.u + o.width / 2 - 1e-5 && y > o.y0 && y < o.y1);
  }));
  const part = { material, positions: [], normals: [], uvs: [], indices: [] };
  const t0 = plane - thickness / 2, t1 = plane + thickness / 2;
  const quad = (corners) => {
    let pts = corners.map(([u, y, t]) => axis === 'x' ? [u, y, t] : [t, y, u]);
    if (axis === 'z') pts.reverse();
    const [a, b, c] = pts;
    const ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const length = Math.hypot(...n);
    if (length < 1e-9) return;
    n = n.map((v) => v / length);
    const base = part.positions.length / 3;
    part.positions.push(...pts.flat());
    part.normals.push(...pts.flatMap(() => n));
    part.uvs.push(...pts.flatMap(([x, y, z]) => [axis === 'x' ? x : z, y]));
    part.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  // A continuous grid, with returns only at true openings, keeps the plaster flat and cheap.
  for (let i = 0; i < us.length - 1; i++) {
    const u0 = us[i], u1 = us[i + 1];
    for (let j = 0; j < ys.length - 1; j++) {
      if (!solid[i][j]) continue;
      const y0 = ys[j], y1 = ys[j + 1];
      quad([[u0, y0, t1], [u1, y0, t1], [u1, y1, t1], [u0, y1, t1]]);
      quad([[u1, y0, t0], [u0, y0, t0], [u0, y1, t0], [u1, y1, t0]]);
      if (!solid[i - 1]?.[j]) quad([[u0, y0, t0], [u0, y0, t1], [u0, y1, t1], [u0, y1, t0]]);
      if (!solid[i + 1]?.[j]) quad([[u1, y0, t1], [u1, y0, t0], [u1, y1, t0], [u1, y1, t1]]);
      if (!solid[i]?.[j - 1]) quad([[u0, y0, t0], [u1, y0, t0], [u1, y0, t1], [u0, y0, t1]]);
      if (!solid[i]?.[j + 1]) quad([[u0, y1, t1], [u1, y1, t1], [u1, y1, t0], [u0, y1, t0]]);
    }
  }
  part.box = axis === 'x' ? { min: [lo, 0, t0], max: [hi, yMax, t1] } : { min: [t0, 0, lo], max: [t1, yMax, hi] };
  allParts().push(part);
  void M;
}

function wallWindow(M, { axis, face, plane, u, y, w, h, trim }) {
  const n = face === '+z' ? [0, 1] : face === '-z' ? [0, -1] : face === '+x' ? [1, 0] : [-1, 0];
  const frameOffset = 0.025;
  const side = (depth) => plane + n[0] * depth;
  const boxH = (mat, uc, yc, dep, wu, hh, thick) => {
    if (axis === 'x') floorBox(mat, uc, yc, plane + n[1] * dep, wu, hh, thick);
    else floorBox(mat, side(dep), yc, uc, thick, hh, wu);
  };
  // The solid pane sits inside a true wall opening; its frame stands just proud of the plaster.
  boxH(M.GLASS, u, y, -0.025, w - 0.10, h - 0.10, 0.025);
  const f = 0.055, frameDepth = 0.07;
  boxH(M.TRIM, u - w / 2 + f / 2, y, frameOffset, f, h + 0.02, frameDepth);
  boxH(M.TRIM, u + w / 2 - f / 2, y, frameOffset, f, h + 0.02, frameDepth);
  boxH(M.TRIM, u, y - h / 2 + f / 2, frameOffset, w, f, frameDepth);
  boxH(M.TRIM, u, y + h / 2 - f / 2, frameOffset, w, f, frameDepth);
  // Four clear panes, with a slim centre muntin and a generous exterior sill.
  boxH(M.TRIM, u, y, frameOffset + 0.008, 0.027, h - 0.04, 0.05);
  boxH(M.TRIM, u, y, frameOffset + 0.008, w - 0.04, 0.027, 0.05);
  boxH(M.TRIM, u, y - h / 2 - 0.025, 0.030, w + 0.09, 0.070, 0.190);
  // A dark, warm shadow line beneath the sill gives the frame depth at street scale.
  boxH(M.WOOD, u, y - h / 2 - 0.066, 0.025, w + 0.04, 0.015, 0.170);
  void trim;
}

function addFrontWindow(M, plane, x, y, w, h) {
  wallWindow(M, { axis: 'x', face: '+z', plane, u: x, y, w, h });
}
function addBackWindow(M, plane, x, y, w, h) {
  wallWindow(M, { axis: 'x', face: '-z', plane, u: x, y, w, h });
}
function addSideWindow(M, plane, sign, z, y, w, h) {
  wallWindow(M, { axis: 'z', face: sign > 0 ? '+x' : '-x', plane, u: z, y, w, h });
}

function makeDoor(M, row, front, canopyFront, mats) {
  const { x: ex, z: ez } = row.entrance;
  const width = 0.92, clearWidth = 1.04, openingH = 2.12, leafH = 1.97, leafY = 1.125, depth = Math.max(0.06, front - ez);
  // Inset reveal returns connect the outer wall opening to the catalog entrance coordinate.
  for (const s of [-1, 1]) {
    floorBox(M.TRIM, ex + s * clearWidth / 2, openingH / 2, ez + depth / 2, 0.07, openingH, depth);
    floorBox(M.TRIM, ex + s * (clearWidth / 2 + 0.035), openingH / 2, front + 0.032, 0.055, openingH, 0.075);
  }
  floorBox(M.TRIM, ex, openingH + 0.025, front + 0.032, clearWidth + 0.10, 0.075, 0.075);
  softBox(M.DOOR, ex, leafY, ez, width, leafH, 0.065, 0.018);
  // Recessed dark panels and a pair of narrow stiles keep the entrance legible, not a flat wall patch.
  for (const s of [-1, 1]) floorBox(M.DOOR_INSET, ex + s * 0.205, leafY + 0.12, ez + 0.039, 0.31, 1.43, 0.014);
  floorBox(M.DOOR_INSET, ex, leafY + 0.82, ez + 0.042, width - 0.10, 0.035, 0.014);
  for (const x of [-0.27, 0, 0.27]) floorBox(M.BRASS, ex + x, leafY, ez + 0.051, 0.012, 1.55, 0.014);
  floorBox(M.BRASS, ex + 0.30, leafY + 0.02, ez + 0.048, 0.035, 0.12, 0.016);
  cylinder(M.BRASS, ex + 0.29, leafY + 0.01, ez + 0.059, 0.025, 0.018, { axis: 'z', seg: 8, res: 0.2 });

  // Two shallow landing steps, tucked under the original canopy footprint.
  const stepFront = Math.min(canopyFront - 0.04, ez + 0.70);
  floorBox(M.STONE, ex, 0.045, ez + 0.25, 1.22, 0.09, Math.max(0.32, stepFront - ez + 0.05));
  floorBox(M.TRIM, ex, 0.105, ez + 0.12, 1.02, 0.12, 0.30);

  // Light, number plate, and a compact wall-mounted letter box beside the recessed door.
  floorBox(M.METAL, ex - 0.72, 1.90, front + 0.0175, 0.10, 0.18, 0.035);
  floorBox(M.LAMP, ex - 0.72, 1.90, front + 0.085, 0.14, 0.22, 0.10);
  floorBox(M.BRASS, ex - 0.72, 2.0225, front + 0.09, 0.19, 0.045, 0.13);
  floorBox(M.MAIL, ex + 0.76, 0.91, front + 0.075, 0.35, 0.47, 0.15);
  floorBox(M.METAL, ex + 0.76, 1.02, front + 0.145, 0.19, 0.025, 0.014);
  floorBox(M.TRIM, ex + 0.62, 1.83, front + 0.050, 0.34, 0.19, 0.100);
  mats.numberDecal(ex + 0.62, 1.83, front + 0.105, 0.30, 0.15);
}

function addCanopy(M, row, front, canopyFront, mats, look) {
  const ez = row.entrance.z, ex = row.entrance.x;
  const canopyBack = ez - 0.14, d = canopyFront - canopyBack, centerZ = (canopyFront + canopyBack) / 2;
  const width = look.expanded ? 3.266 : 2.916;
  softBox(M.AWNING, ex, 2.165, centerZ, width, 0.13, d, 0.018);
  floorBox(M.AWNING, ex, 2.135, canopyFront - 0.025, width - 0.02, 0.060, 0.050);
  // A few narrow tonal ribs on the canopy top preserve its broad original silhouette.
  for (let i = -2; i <= 2; i++) floorBox(M.AWNING_LIGHT, ex + i * 0.46, 2.232, centerZ + 0.05, 0.020, 0.008, Math.max(0.16, d - 0.16));
  // Two compact wall brackets; they meet the fascia and remain under its lower face.
  for (const s of [-1, 1]) {
    floorBox(M.BRASS, ex + s * 1.30, 2.075, front + 0.06, 0.11, 0.10, 0.22);
    floorBox(M.BRASS, ex + s * 1.30, 2.015, front + 0.13, 0.11, 0.11, 0.20);
  }
  const boardY = 2.46;
  softBox(M.SIGN_BACK, ex, boardY, front + 0.055, 1.80, 0.46, 0.11, 0.020);
  mats.signDecal(ex, boardY, front + 0.116, 1.72, 0.39);
}

function addAC(M, x, front, y) {
  softBox(M.AC, x, y, front + 0.10, 0.56, 0.42, 0.20, 0.035);
  floorBox(M.METAL, x, y + 0.01, front + 0.207, 0.42, 0.24, 0.015);
  for (let i = -2; i <= 2; i++) floorBox(M.AC_DARK, x + i * 0.067, y + 0.01, front + 0.219, 0.018, 0.23, 0.014);
  floorBox(M.METAL, x, y + 0.22, front + 0.19, 0.45, 0.045, 0.035);
  for (const s of [-1, 1]) {
    floorBox(M.METAL, x + s * 0.19, y - 0.17, front + 0.02, 0.045, 0.20, 0.04);
    floorBox(M.METAL, x + s * 0.19, y - 0.225, front + 0.115, 0.045, 0.035, 0.23);
  }
}

function addDrainpipes(M, width, front, wallH) {
  for (const s of [-1, 1]) {
    const x = s * (width / 2 - 0.17);
    floorBox(M.METAL, x, wallH / 2, front + 0.025, 0.052, wallH - 0.04, 0.055);
    floorBox(M.BRASS, x, 0.14, front + 0.045, 0.075, 0.035, 0.075);
    floorBox(M.METAL, x, 0.035, front + 0.060, 0.075, 0.070, 0.110);
    floorBox(M.METAL, x - s * 0.025, wallH - 0.015, front - 0.015, 0.10, 0.045, 0.11);
  }
}

function addFrontFurniture(M, row, front, bounds, look) {
  const { x: ex, z: ez } = row.entrance;
  const edge = bounds.front;
  // Slatted timber bench to the left, its front edge staying inside the original roof footprint.
  const bx = ex - 1.94, bz = Math.min(edge - 0.18, ez + 0.57);
  for (const s of [-1, 1]) {
    floorBox(M.METAL, bx + s * 0.31, 0.22, bz, 0.055, 0.44, 0.26);
    floorBox(M.WOOD, bx + s * 0.31, 0.68, bz - 0.125, 0.050, 0.52, 0.055);
  }
  for (let i = 0; i < 3; i++) floorBox(M.WOOD, bx, 0.67 + i * 0.11, bz - 0.125, 0.86, 0.055, 0.045);
  for (let i = -1; i <= 1; i++) floorBox(M.WOOD, bx, 0.465, bz + i * 0.095, 0.86, 0.055, 0.075);

  // Painted planters and rounded low foliage on either side of the entry.
  for (const s of [-1, 1]) {
    const px = ex + (s < 0 ? -2.36 : 2.30), pz = ez + 0.26;
    cylinder(M.POT, px, 0.14, pz, 0.15, 0.28, { seg: 10, res: 0.3 });
    cylinder(M.STONE, px, 0.275, pz, 0.13, 0.02, { seg: 10, res: 0.3 });
    softBox(M.LEAF, px, 0.45, pz, 0.29, 0.36, 0.26, 0.075);
    softBox(M.LEAF_LIGHT, px - 0.065, 0.56, pz + 0.035, 0.16, 0.17, 0.17, 0.045);
  }
  // A small service bin beside the mailbox; the body sits flat on the ground.
  floorBox(M.MAIL, ex - 1.22, 0.30, ez + 0.30, 0.34, 0.60, 0.32);
  floorBox(M.METAL, ex - 1.22, 0.615, ez + 0.30, 0.36, 0.035, 0.34);
  floorBox(M.BRASS, ex - 1.22, 0.65, ez + 0.30, 0.14, 0.04, 0.05);
  void front; void look;
}

function addLifebuoy(M, x, y, front) {
  const z = front + 0.047, outer = 0.20, inner = 0.13, half = 0.0275;
  const point = (radius, angle, dz) => [x + radius * Math.cos(angle), y + radius * Math.sin(angle), z + dz];
  const add = (material, corners) => {
    const [a, b, c] = corners, ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const length = Math.hypot(...n), normal = n.map((v) => v / length);
    allParts().push({ material, positions: corners.flat(), normals: corners.flatMap(() => normal), uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3],
      box: { min: [0, 1, 2].map((k) => Math.min(...corners.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...corners.map((p) => p[k]))) } });
  };
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6, material = i % 3 === 0 ? M.TRIM : M.BUOY;
    const oa = point(outer, a, half), ob = point(outer, b, half), ia = point(inner, a, half), ib = point(inner, b, half);
    const oab = point(outer, a, -half), obb = point(outer, b, -half), iab = point(inner, a, -half), ibb = point(inner, b, -half);
    add(material, [oa, ob, ib, ia]);
    add(material, [oab, iab, ibb, obb]);
    add(material, [oa, oab, obb, ob]);
    add(material, [ia, ib, ibb, iab]);
  }
  floorBox(M.METAL, x, y + 0.16, front + 0.0125, 0.08, 0.13, 0.025);
  floorBox(M.BRASS, x, y + 0.19, front + 0.039, 0.045, 0.035, 0.055);
}

function addServiceNotice(M, front, expanded) {
  const x = expanded ? 2.35 : 2.10, y = expanded ? 1.62 : 1.28;
  floorBox(M.SIGN_BACK, x, y, front + 0.018, 0.45, 0.25, 0.036);
  decal(M.NOTICE, x, y, front + 0.040, 0.41, 0.21, '+z');
  if (expanded) addLifebuoy(M, x, 1.18, front);
}

function addWindows(M, cfg) {
  const { width, back, front, bodyH, rows, wallT = 0.18, windowW = 0.76, windowH = 0.72 } = cfg;
  const start = allParts().length;
  const frontX = cfg.frontX ?? 1.62, sideZ = cfg.sideZ ?? [-1.27, 0.17];
  const frontWindows = [];
  for (const y of rows) for (const x of [-frontX, frontX]) frontWindows.push({ u: x, width: windowW, y0: y - windowH / 2, y1: y + windowH / 2 });
  const door = cfg.row.entrance;
  frontWindows.push({ u: door.x, width: 1.04, y0: 0, y1: 2.12 });
  segmentedWall({ M, axis: 'x', lo: -width / 2, hi: width / 2, plane: front - wallT / 2, thickness: wallT, yMax: bodyH, openings: frontWindows, material: M.WALL });

  const sideWindows = [];
  for (const y of rows) for (const z of sideZ) sideWindows.push({ u: z, width: 0.70, y0: y - windowH / 2, y1: y + windowH / 2 });
  for (const sign of [-1, 1]) segmentedWall({ M, axis: 'z', lo: back + wallT, hi: front - wallT, plane: sign * (width / 2 - wallT / 2), thickness: wallT, yMax: bodyH, openings: sideWindows, material: M.WALL });

  const backWindows = [];
  const backX = frontX * 0.893, backY = 1.22, backH = 0.78;
  for (const x of [-backX, backX]) backWindows.push({ u: x, width: 0.73, y0: backY - backH / 2, y1: backY + backH / 2 });
  segmentedWall({ M, axis: 'x', lo: -width / 2, hi: width / 2, plane: back + wallT / 2, thickness: wallT, yMax: bodyH, openings: backWindows, material: M.WALL });
  joinWallParts(M, start);

  for (const y of rows) for (const x of [-frontX, frontX]) {
    addFrontWindow(M, front, x, y, windowW, windowH);
  }
  for (const x of [-backX, backX]) addBackWindow(M, back, x, backY, 0.73, backH);
  for (const y of rows) for (const z of sideZ) {
    addSideWindow(M, -width / 2, -1, z, y, 0.70, windowH);
    addSideWindow(M, width / 2, 1, z, y, 0.70, windowH);
  }
}

function buildA(row, mats, look) {
  const width = row.w - 0.25, wallT = 0.18, back = -row.d / 2 + 0.125, front = row.entrance.z + 0.06, bodyH = 2.98;
  const roofW = row.w, roofD = 3.77, roofZ = -0.375, roofEdgeY = 2.98;
  addWindows(mats.M, { row, width, back, front, bodyH, rows: [1.145, 2.545], wallT, windowW: 0.77, windowH: 0.83, frontX: 1.3608, sideZ: [-1.2579, 0.5079] });
  // A restrained masonry plinth, not a surrounding paved base.
  floorBox(mats.M.STONE, 0, 0.09, (back + front) / 2, width + 0.04, 0.18, (front - back) - 0.02);
  makeDoor(mats.M, row, front, row.d / 2, mats);
  addCanopy(mats.M, row, front, row.d / 2, mats, look);
  addDrainpipes(mats.M, width, front, bodyH);
  addAC(mats.M, 2.05, front, 2.35);
  addServiceNotice(mats.M, front, false);
  addFrontFurniture(mats.M, row, front, { front: row.d / 2 }, look);

  // Original low hipped slate roof: four pitched faces and a narrow dark eave edge.
  roofHip(mats.M, roofW - 0.10, roofD - 0.10, roofZ, 2.63, roofEdgeY, row.h);
  floorBox(mats.M.ROOF_EDGE, 0, 2.98, roofZ - roofD / 2 + 0.05, roofW - 0.10, 0.12, 0.10);
  floorBox(mats.M.ROOF_EDGE, 0, 2.98, roofZ + roofD / 2 - 0.05, roofW - 0.10, 0.12, 0.10);
  floorBox(mats.M.ROOF_EDGE, -roofW / 2 + 0.05, 2.98, roofZ, 0.10, 0.12, roofD - 0.10);
  floorBox(mats.M.ROOF_EDGE, roofW / 2 - 0.05, 2.98, roofZ, 0.10, 0.12, roofD - 0.10);
  // A short roof vent on the back slope, with a shallow cowl rather than a tall chimney.
  floorBox(mats.M.ROOF_EDGE, -1.42, 3.34, -1.28, 0.42, 0.12, 0.30);
  floorBox(mats.M.METAL, -1.42, 3.43, -1.28, 0.32, 0.10, 0.22);
  for (let i = -1; i <= 1; i++) floorBox(mats.M.AC_DARK, -1.42 + i * 0.085, 3.43, -1.16, 0.025, 0.075, 0.015);
}

function buildB(row, mats, look) {
  const width = row.w - 0.25, wallT = 0.18, back = -row.d / 2 + 0.125, front = row.entrance.z + 0.06, bodyH = 4.48;
  const roofW = width, roofD = front - back, roofZ = (back + front) / 2, roofFront = row.d / 2;
  addWindows(mats.M, { row, width, back, front, bodyH, rows: [1.1533, 2.5867, 4.0200], wallT, windowW: 0.78, windowH: 0.83, frontX: 1.5241, sideZ: [-1.1961, 0.4461] });
  floorBox(mats.M.STONE, 0, 0.09, roofZ, width - 0.04, 0.18, roofD - 0.02);
  makeDoor(mats.M, row, front, roofFront, mats);
  addCanopy(mats.M, row, front, roofFront, mats, look);
  addDrainpipes(mats.M, width, front, bodyH);
  addAC(mats.M, 2.30, front, 3.52);
  addServiceNotice(mats.M, front, true);
  addFrontFurniture(mats.M, row, front, { front: roofFront }, look);

  // Preserve the high, straight rooftop parapet and the compact raised rooftop service box.
  const deckY = 4.545, parapetTop = 4.76, xEdge = roofW / 2, zEdge = roofD / 2, rimT = 0.10;
  floorBox(mats.M.ROOF, 0, deckY, roofZ, roofW - 0.02, 0.13, roofD - 0.02);
  const parapetH = parapetTop - bodyH;
  const parapetY = (parapetTop + bodyH) / 2;
  floorBox(mats.M.TRIM, 0, parapetY, roofZ - zEdge + rimT / 2, roofW, parapetH, rimT);
  floorBox(mats.M.TRIM, 0, parapetY, roofZ + zEdge - rimT / 2, roofW, parapetH, rimT);
  floorBox(mats.M.TRIM, -xEdge + rimT / 2, parapetY, roofZ, rimT, parapetH, roofD - 2 * rimT);
  floorBox(mats.M.TRIM, xEdge - rimT / 2, parapetY, roofZ, rimT, parapetH, roofD - 2 * rimT);
  // The original raised service cabinet remains at its full height in the back-right corner.
  floorBox(mats.M.METAL, 1.633, 4.65, -0.9832, 0.78, 0.10, 0.49);
  softBox(mats.M.TRIM, 1.633, 4.95, -0.9832, 0.90, 0.50, 0.585, 0.025);
  floorBox(mats.M.METAL, 1.633, 4.96, -0.682, 0.74, 0.37, 0.030);
  for (let i = 0; i < 4; i++) floorBox(mats.M.AC_DARK, 1.633, 4.80 + i * 0.1067, -0.660, 0.72, 0.040, 0.020);
  void look;
}

export default async function make(row, variant) {
  const isB = variant === 'b';
  const look = isB ? {
    wall: PALETTE.peach, trim: PALETTE.ivory, canopy: [141, 172, 119], canopyLight: [160, 186, 136], door: [56, 74, 100],
    sign: [65, 108, 92], stone: [204, 169, 142], expanded: true,
  } : {
    wall: PALETTE.cream, trim: PALETTE.ivory, canopy: [157, 175, 125], canopyLight: [205, 214, 164], door: [42, 94, 92],
    sign: [65, 108, 92], stone: [210, 199, 175], expanded: false,
  };
  const M = {
    WALL: 0, TRIM: 1, ROOF: 2, AWNING: 3, GLASS: 4, DOOR: 5, DOOR_INSET: 6, WOOD: 7,
    METAL: 8, LEAF: 9, LEAF_LIGHT: 10, BRASS: 11, LAMP: 12, STONE: 13, SIGN: 14, PLATE: 15,
    MAIL: 16, AC: 17, AC_DARK: 18, AWNING_LIGHT: 19, ROOF_EDGE: 20, POT: 21, SIGN_BACK: 22, BUOY: 23, NOTICE: 24,
  };
  const materials = [
    { name: 'Warm plaster', color: rgb(look.wall) },
    { name: 'Ivory painted frames and sills', color: rgb(look.trim) },
    { name: 'Deep slate roof', color: rgb([98, 117, 124]) },
    { name: 'Entry canopy', color: rgb(look.canopy) },
    { name: 'Flat sea-glass panes', color: rgb([159, 207, 197]) },
    { name: 'Saturated entrance door', color: rgb(look.door) },
    { name: 'Door recessed panels', color: rgb(isB ? [52, 58, 70] : [29, 72, 71]) },
    { name: 'Oiled wood bench', color: rgb(isB ? [154, 104, 75] : [164, 126, 83]) },
    { name: 'Painted steel and rainwater goods', color: rgb([104, 116, 116]) },
    { name: 'Garden foliage', color: rgb([104, 151, 93]) },
    { name: 'Light foliage', color: rgb([150, 179, 105]) },
    { name: 'Warm brass', color: rgb([193, 153, 82]) },
    { name: 'Door light', color: rgb([245, 215, 148]) },
    { name: 'Foundation stone', color: rgb(look.stone) },
    { name: 'Sign lettering', texture: 0 },
    { name: 'House-number lettering', texture: 1 },
    { name: 'Letter box and street bin', color: rgb(isB ? [146, 108, 96] : [101, 135, 128]) },
    { name: 'Outdoor condenser', color: rgb(isB ? [201, 173, 145] : [198, 208, 187]) },
    { name: 'Vent and grille shadow', color: rgb([74, 82, 82]) },
    { name: 'Canopy highlight', color: rgb(look.canopyLight) },
    { name: 'Roof edge and parapet coping', color: rgb(isB ? [83, 94, 95] : [79, 97, 101]) },
    { name: 'Painted flower pot', color: rgb(isB ? [188, 133, 109] : [150, 173, 130]) },
    { name: 'Green signboard backing', color: rgb(look.sign) },
    { name: 'Coast safety lifebuoy', color: rgb(PALETTE.clay) },
    { name: 'Shared coastal management notice', texture: 2 },
  ];
  const textures = [
    await labelTexture([
      { text: '등대 관리동', size: 49, color: '#fff8e7' },
      { text: '당직실 · 해안길 12-3', size: 22, color: '#e8d9b5' },
    ], { width: 420, height: 112, paper: '#416c5c', border: '#d0d9b7', radius: 8, out: [256, 64] }),
    await labelTexture([{ text: '12-3', size: 43, color: '#41665e' }], { width: 180, height: 90, paper: '#f6edda', border: '#a9c1a6', radius: 8, out: [96, 48] }),
    await labelTexture([
      { text: '해안 안전', size: 29, color: '#41665e' },
      { text: '관리 안내', size: 20, color: '#73614e' },
    ], { width: 160, height: 80, paper: '#f6edda', border: '#a9c1a6', radius: 4, out: [128, 64] }),
  ];
  const mats = {
    M,
    signDecal: (x, y, z, w, h) => decal(M.SIGN, x, y, z, w, h, '+z'),
    numberDecal: (x, y, z, w, h) => decal(M.PLATE, x, y, z, w, h, '+z'),
  };
  if (isB) buildB(row, mats, look); else buildA(row, mats, look);
  return { materials, textures, bake: { strength: 0.15 } };
}
