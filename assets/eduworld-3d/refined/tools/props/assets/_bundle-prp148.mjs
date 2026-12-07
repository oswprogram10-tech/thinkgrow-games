import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { original, colourKey, bounds } from './_bundle-prp148-source.mjs';
import { materialsFor, TILES } from './_bundle-prp148-materials.mjs';

const rb = (m, x, y, z, w, h, d, r = 0.009, seg = 1) => roundedBox(m, x, y, z, w, h, d, r, { seg, res: 10, uv: 0.5 });
const bx = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const cy = (m, x, y, z, r, len, axis = 'y', seg = 12, bevel = 0) => cylinder(m, x, y, z, r, len, { axis, seg, bevel, res: 10 });

function stamp(m, tile, x, y, z, w, h, face) {
  const p = decal(m, x, y, z, w, h, face), [u, v, a, b] = TILES[tile];
  p.uvs = p.uvs.map((value, i) => ((i % 2 ? v : u) + value * (i % 2 ? b : a)) / 512);
  return p;
}

function bar(m, a, b, width = 0.012, depth = width) {
  const delta = b.map((v, k) => v - a[k]), len = Math.hypot(...delta);
  const p = bx(m, 0, 0, 0, width, depth, len);
  transform(p, { rotX: -Math.asin(delta[1] / len) * 180 / Math.PI });
  return transform(p, { rotY: Math.atan2(delta[0], delta[2]) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
}

function cabShell(M, originalPart) {
  const { min, max, center, size, points } = originalPart;
  const p = rb(M.body, ...center, ...size, 0.026, 2);
  const low = points.filter(v => Math.abs(v[1] - min[1]) < 1e-5), high = points.filter(v => Math.abs(v[1] - max[1]) < 1e-5);
  const front0 = Math.min(...low.map(v => v[2])), back0 = Math.max(...low.map(v => v[2]));
  const front1 = Math.min(...high.map(v => v[2])), back1 = Math.max(...high.map(v => v[2]));
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - min[1]) / size[1], q = (p.positions[i + 2] - min[2]) / size[2];
    const front = front0 + t * (front1 - front0), back = back0 + t * (back1 - back0);
    const scale = (back - front) / size[2], dzdy = (front1 - front0 + q * (back1 - back0 - front1 + front0)) / size[1];
    p.positions[i + 2] = front + q * (back - front);
    const normal = [p.normals[i], p.normals[i + 1] - dzdy * p.normals[i + 2] / scale, p.normals[i + 2] / scale];
    const n = Math.hypot(...normal); normal.forEach((v, k) => { p.normals[i + k] = v / n; });
  }
  const b = bounds(Array.from({ length: p.positions.length / 3 }, (_, i) => p.positions.slice(i * 3, i * 3 + 3)));
  p.box = { min: b.min, max: b.max };
  // Use the top of the cab as a conservative occlusion proxy after fitting.
  // A full AABB falsely shades the glass floating just outside its sloping face.
  p.taperedCab = true;
}

function glazing(M, source) {
  for (const window of source.windows) {
    const p = decal(M.glass, 0, 0, 0, 1, 1, '+z');
    p.positions = window.points.flat(); p.normals = window.points.flatMap(() => window.normal);
    const b = bounds(window.points); p.box = { min: b.min, max: b.max };
  }
}

function wheels(M, s) {
  const radius = 0.2632305362890924;
  for (const z of [-1.024 * s, 1.024 * s]) {
    cy(M.chassis, 0, radius, z, 0.035, 1.196, 'x', 8);
    for (const side of [-1, 1]) {
      cy(M.tyre, side * 0.575, radius, z, radius, 0.13, 'x', 16, 0.012);
      cy(M.ivory, side * 0.648, radius, z, 0.162, 0.018, 'x', 16);
      const p = stamp(M.ink, 'hub', side * 0.658, radius, z, 0.315, 0.315, side > 0 ? '+x' : '-x');
      // A circular decal keeps the original ivory hub's edge visible.
      const P = [side * 0.658, radius, z], U = [(TILES.hub[0] + 96) / 512, (TILES.hub[1] + 96) / 512], I = [];
      for (let j = 0; j <= 16; j++) {
        const a = j / 16 * 2 * Math.PI;
        P.push(side * 0.658, radius + Math.sin(a) * 0.152, z + Math.cos(a) * 0.152);
        U.push((96 + Math.cos(a) * 92 * -side) / 512, (320 - Math.sin(a) * 92) / 512);
        if (j < 16) I.push(...(side > 0 ? [0, j + 2, j + 1] : [0, j + 1, j + 2]));
      }
      p.positions = P; p.normals = Array.from({ length: P.length / 3 }, () => [side, 0, 0]).flat(); p.uvs = U; p.indices = I;
      cy(M.steel, side * 0.666, radius, z, 0.048, 0.018, 'x', 10);
      rb(M.tyre, side * 0.54, 0.21, z + 0.29, 0.18, 0.23, 0.022, 0.006);
    }
  }
}

function cabDetails(M, source, tier) {
  const { s, cab } = source, bottom = cab.min[1], top = cab.max[1];
  const height = top - bottom;
  const frontZ = y => -1.5808 * s + 0.19 * s * ((y - bottom) / height) - 0.006;
  for (const side of [-1, 1]) {
    bar(M.dark, [side * 0.28, 0.805, frontZ(0.805) - 0.005], [side * 0.12, 0.91, frontZ(0.91) - 0.005], 0.012);
    bar(M.dark, [side * 0.526, 0.7887305, -1.4108 * s], [side * 0.636, 0.7887305, -1.4108 * s], 0.024);
    stamp(M.ink, 'step', side * 0.536, 0.454, -0.82 * s, 0.068, 0.22, 'up');
    rb(M.steel, side * 0.54, 0.434, -0.82 * s, 0.09, 0.035, 0.24, 0.007);
    // Door perimeter and two hinges, all below the original side glazing.
    for (const z of [-1.47 * s, -0.755 * s]) bx(M.steel, side * 0.576, 0.574, z, 0.003, 0.22, 0.005);
    bx(M.steel, side * 0.576, 0.468, -1.11 * s, 0.004, 0.005, 0.705 * s);
    for (const y of [0.51, 0.68]) bx(M.steel, side * 0.580, y, -1.45 * s, 0.013, 0.028, 0.034);
    const z = -1.046272 * s;
    rb(M.handle, side * 0.53525, 0.61873, z, 0.022, 0.025, 0.13, 0.005);
    // A small reflective mirror face stays inside the original painted housing.
    decal(M.glass, side * 0.64325, 0.80873, -1.4108 * s + 0.0505, 0.075, 0.048, '+z');
    stamp(M.ink, source.dump ? 'dump' : 'delivery', side * 0.576, 0.578, -1.22 * s, 0.285, 0.105, side > 0 ? '+x' : '-x');
  }
  stamp(M.ink, 'grille', 0, 0.627, -1.6001 * s, 0.49, 0.105, '-z');
  for (const end of [-1, 1]) {
    const face = end > 0 ? '+z' : '-z', z = end * (1.6 * s + 0.025);
    rb(M.steel, 0, 0.3967305, z, 1.035, 0.08, 0.07, 0.014);
    stamp(M.ink, `plate${tier + 1}`, 0, 0.397, end * (1.6 * s + 0.061), 0.28, 0.067, face);
    for (const side of [-1, 1]) {
      rb(M.steel, side * 0.368, 0.5467305, end * (1.6 * s + 0.043), 0.188, 0.107, 0.029, 0.013);
      rb(end > 0 ? M.tail : M.head, side * 0.368, 0.5467305, end * (1.6 * s + 0.055), 0.17, 0.09, 0.025, 0.012);
      for (const dx of [-0.038, 0.038]) decal(end > 0 ? M.tail : M.handle, side * 0.368 + dx, 0.547, end * (1.6 * s + 0.0677), 0.003, 0.068, face);
    }
  }
}

function boxDetails(M, source, tier) {
  const cargo = source.solids.find(p => p.size[1] > 1 && p.center[2] > 0), { center, size, max, min } = cargo;
  const rear = max[2], y0 = min[1], y1 = max[1];
  // The existing coloured rear doors keep their seam and twin locking bars.
  rb(M.steel, 0, (y0 + y1) / 2, rear + 0.012, 0.018, size[1] * 0.9, 0.016, 0.004);
  for (const side of [-1, 1]) {
    cy(M.steel, side * 0.253, (y0 + y1) / 2 + 0.01, rear + 0.026, 0.012, size[1] - 0.26, 'y', 8);
    rb(M.steel, side * 0.253, y0 + 0.30, rear + 0.041, 0.145, 0.023, 0.024, 0.005);
    for (const y of [y0 + 0.18, y1 - 0.18]) {
      rb(M.steel, side * 0.528, y, rear + 0.017, 0.067, 0.035, 0.026, 0.005);
      stamp(M.ink, 'bolt', side * 0.528, y, rear + 0.031, 0.018, 0.018, '+z');
    }
    for (const y of [y0 + 0.18, y0 + 0.67, y1 - 0.18]) rb(M.steel, side * 0.253, y, rear + 0.025, 0.055, 0.025, 0.028, 0.004);
  }
  stamp(M.ink, 'safety', 0, y1 - 0.15, rear + 0.022, 0.45, 0.112, '+z');
  for (const side of [-1, 1]) {
    const face = side > 0 ? '+x' : '-x', x = side * (size[0] / 2 + 0.001);
    const ribs = source.solids.filter(p => p.size[0] < 0.03 && p.center[0] * side > 0.57);
    for (const rib of ribs) for (const y of [rib.min[1] + 0.05, rib.max[1] - 0.05]) stamp(M.ink, 'bolt', side * (Math.abs(rib.center[0]) + 0.012), y, rib.center[2], 0.018, 0.018, face);
    stamp(M.ink, 'delivery', x, y0 + size[1] * 0.60, center[2], 0.55, 0.172, face);
    for (const z of [min[2] + 0.20, max[2] - 0.20]) {
      rb(M.head, side * 0.597, y0 + 0.06, z, 0.012, 0.027, 0.075, 0.005);
    }
    bx(M.steel, side * 0.578, y0 + 0.09, center[2], 0.004, 0.006, size[2] - 0.10);
  }
}

function dumpDetails(M, source, tier) {
  const floor = source.solids.find(p => colourKey(p.colour) === colourKey(source.colours.wood));
  const rearWall = source.solids.find(p => p.size[0] > 1 && p.size[1] > 0.5 && p.size[2] < 0.04 && p.center[2] > 0);
  const sideWall = source.solids.find(p => p.size[0] < 0.04 && p.size[2] > 1.5);
  const rear = rearWall.max[2], top = sideWall.max[1], low = floor.max[1];
  // Warm original floor, with board joints and small metal fixing heads.
  for (const x of [-0.36, -0.12, 0.12, 0.36]) bx(M.woodSeam, x, low + 0.001, floor.center[2], 0.003, 0.002, floor.size[2] - 0.07);
  for (const x of [-0.46, -0.23, 0, 0.23, 0.46]) for (const z of [floor.min[2] + 0.10, floor.max[2] - 0.10]) stamp(M.ink, 'floorbolt', x, low + 0.0025, z, 0.026, 0.026, 'up');
  for (const side of [-1, 1]) {
    const face = side > 0 ? '+x' : '-x';
    rb(M.body, side * 0.559, top - 0.012, floor.center[2], 0.042, 0.025, floor.size[2], 0.009);
    for (const rib of source.solids.filter(p => p.size[0] < 0.03 && p.center[0] * side > 0.58)) {
      for (const y of [rib.min[1] + 0.05, rib.max[1] - 0.05]) stamp(M.ink, 'bolt', side * (Math.abs(rib.center[0]) + 0.013), y, rib.center[2], 0.021, 0.021, face);
    }
    stamp(M.ink, 'dump', side * 0.576, top - 0.13, floor.center[2], 0.34, 0.105, face);
    for (const z of [floor.min[2] + 0.16, floor.max[2] - 0.17]) stamp(M.ink, 'tie', side * 0.576, low + 0.14, z, 0.10, 0.066, face);
    rb(M.steel, side * 0.445, low + 0.01, rear + 0.012, 0.15, 0.04, 0.04, 0.007);
    cy(M.steel, side * 0.445, low + 0.015, rear + 0.028, 0.027, 0.17, 'x', 8);
    stamp(M.ink, 'latch', side * 0.43, top - 0.115, rear + 0.0015, 0.11, 0.075, '+z');
  }
  stamp(M.ink, 'caution', 0, top - 0.15, rear + 0.0015, 0.39, 0.1625, '+z');
  for (const x of [-0.31, 0.31]) bx(M.chassis, x, 0.404, floor.center[2], 0.07, 0.07, floor.size[2] - 0.1);
  // A visible telescopic ram under the empty bed identifies this as a dump truck.
  bar(M.steel, [0.23, 0.34, floor.min[2] + 0.18], [0.23, 0.451, floor.min[2] + 0.50], 0.055);
}

// Joining equivalent rounded-edge vertices keeps the small details inexpensive.
// The paint and metal images are tileable neutral microtextures, so a shared UV
// at the bevel seam has no visible discontinuity. Printed faces stay separate.
function compactAndFit(row) {
  const parts = allParts();
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  // Printed lens ribs and plates participate in the catalog envelope too.
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    if (!p.decal) {
      const map = new Map(), positions = [], normals = [], uvs = [], remap = [];
      for (let i = 0; i < p.positions.length / 3; i++) {
        const P = p.positions.slice(i * 3, i * 3 + 3), N = p.normals.slice(i * 3, i * 3 + 3);
        const key = [...P, ...N].map(v => Math.round(v * 1e7)).join(',');
        if (!map.has(key)) { map.set(key, positions.length / 3); positions.push(...P); normals.push(...N); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2)); }
        remap.push(map.get(key));
      }
      p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = p.indices.map(i => remap[i]);
    }
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...n);
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k];
        p.normals[i + k] = n[k] / len;
      }
    }
    const b = bounds(Array.from({ length: p.positions.length / 3 }, (_, i) => p.positions.slice(i * 3, i * 3 + 3)));
    p.box = { min: b.min, max: b.max };
    if (p.taperedCab) {
      const topPoints = Array.from({ length: p.positions.length / 3 }, (_, i) => p.positions.slice(i * 3, i * 3 + 3)).filter(v => v[1] > b.max[1] - 0.035);
      p.box.min[2] = Math.min(...topPoints.map(v => v[2])) + 0.018;
      p.box.max[2] = Math.max(...topPoints.map(v => v[2])) - 0.018;
    }
  }
  const count = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`prp148: ${row.short} exceeds 6000 points: ${count}`);
}

export default async function make(row) {
  const source = original(row.short), { materials, textures, M, byColour } = await materialsFor(source);
  const tier = Number(row.short.match(/-(\d{3})-v1$/)[1]) - 1;
  for (const p of source.solids) {
    if (p.upperCab) { cabShell(M, p); continue; }
    const m = byColour.get(colourKey(p.colour));
    if (m === undefined) throw Error(`Unmapped source part ${p.sourceIndex}`);
    const major = p.sourceIndex === 708 || p.size[1] > 1;
    const center = p.center.slice(), size = p.size.slice();
    if (!source.dump && m === M.body && p.center[2] > 0 && p.size[1] > 1) {
      // Original box and ivory roof had exactly coplanar upper faces. Keep the
      // same roof location and colour, with the painted wall ending beneath it.
      size[1] -= 0.030; center[1] -= 0.015;
    }
    rb(m, ...center, ...size, Math.min(major ? 0.025 : 0.009, Math.min(...size) * 0.24), major ? 2 : 1);
  }
  wheels(M, source.s);
  glazing(M, source);
  cabDetails(M, source, tier);
  if (source.dump) dumpDetails(M, source, tier); else boxDetails(M, source, tier);
  compactAndFit(row);
  return { materials, textures, bake: { strength: 0.22, far: 0.19 } };
}
