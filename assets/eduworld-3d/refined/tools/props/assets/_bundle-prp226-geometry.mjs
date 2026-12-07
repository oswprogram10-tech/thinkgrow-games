import { allParts, roundedBox, decal, cylinder } from '../../kit.mjs';
import { bounds, surfaceZ } from './_bundle-prp226-source.mjs';

const key = a => a.map(v => v.toFixed(6)).join(',');
const norm = a => { const length = Math.hypot(...a) || 1; return a.map(v => v / length); };
export const OPT = { seg: 1, res: 10, uv: 0.16 };

export function sourcePart(source, material) {
  const axisBox = source.indices.length === 36 && source.positions.every((v, i) => Math.min(Math.abs(v - source.min[i % 3]), Math.abs(v - source.max[i % 3])) < 1e-5);
  if (axisBox && Math.min(...source.size) > 0.006) {
    const p = roundedBox(material, ...source.center, ...source.size, Math.min(0.004, Math.min(...source.size) * 0.20), OPT);
    p.sourceId = source.id;
    return p;
  }
  // Smooth the already rounded source shapes at their existing vertices. Core
  // positions and part bounds are untouched; duplicate flat-normal points weld.
  const neighbours = new Map();
  for (let i = 0; i < source.positions.length; i += 3) {
    const k = key(source.positions.slice(i, i + 3)), n = source.normals.slice(i, i + 3);
    if (!neighbours.has(k)) neighbours.set(k, new Map());
    neighbours.get(k).set(key(n), n);
  }
  const positions = [], normals = [], indices = [], uvs = [], map = new Map();
  for (const id of source.indices) {
    const p = source.positions.slice(id * 3, id * 3 + 3), oldNormal = source.normals.slice(id * 3, id * 3 + 3);
    const near = [...neighbours.get(key(p)).values()].filter(n => n.reduce((sum, v, k) => sum + v * oldNormal[k], 0) > 0.50);
    const n = norm([0, 1, 2].map(k => near.reduce((sum, q) => sum + q[k], 0))), k = key([...p, ...n]);
    if (!map.has(k)) {
      map.set(k, positions.length / 3); positions.push(...p); normals.push(...n);
      uvs.push((p[0] + p[2] * 0.37) / 0.16, p[1] / 0.16);
    }
    indices.push(map.get(k));
  }
  const part = { material, positions, normals, uvs, indices, box: { min: [...source.min], max: [...source.max] }, sourceId: source.id };
  allParts().push(part);
  return part;
}

export function atlas(material, x, y, z, w, h, region, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, uw, vh] = region;
  p.uvs = p.uvs.map((n, i) => i % 2 ? v + n * vh : u + n * uw);
  return p;
}

export function surfaceDecal(material, source, x, y, w, h, region, back = false) {
  // A tiny subdivided conforming decal avoids floating on tapered garments.
  const start = allParts().length;
  const n = 3, positions = [], normals = [], uvs = [], indices = [];
  const [u, v, uw, vh] = region;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const px = x + (i / n - 0.5) * w, py = y + (j / n - 0.5) * h;
    positions.push(px, py, surfaceZ(source, px, py, back) + (back ? -0.0007 : 0.0007));
    normals.push(0, 0, back ? -1 : 1);
    uvs.push(u + (back ? 1 - i / n : i / n) * uw, v + (1 - j / n) * vh);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * (n + 1) + i;
    indices.push(...(back ? [k, k + n + 2, k + 1, k, k + n + 1, k + n + 2] : [k, k + 1, k + n + 2, k, k + n + 2, k + n + 1]));
  }
  const b = bounds(positions), p = { material, positions, normals, uvs, indices, box: { min: b.min, max: b.max }, decal: true };
  allParts().push(p);
  if (allParts().length !== start + 1) throw Error('Unexpected decal allocation');
  return p;
}

export function snap(material, source, x, y, radius = 0.004, back = false) {
  const z = surfaceZ(source, x, y, back) + (back ? -0.001 : 0.001);
  return cylinder(material, x, y, z, radius, 0.002, { axis: 'z', seg: 8, res: 10 });
}

export function cylindricalUV(part, source) {
  part.uvs = [];
  for (let i = 0; i < part.positions.length; i += 3) {
    const x = (part.positions[i] - source.center[0]) / source.size[0], z = (part.positions[i + 2] - source.center[2]) / source.size[2];
    part.uvs.push(Math.atan2(z, x) / (2 * Math.PI) + 0.5, 1 - (part.positions[i + 1] - source.min[1]) / source.size[1]);
  }
}

export function finish(row, original) {
  // All original part positions share one very small catalog rounding change.
  // Decorations are included, so the actual GLB bounds are exact as well.
  const physical = bounds(allParts().filter(p => !p.decal).flatMap(p => p.positions));
  // Surface ink cannot enlarge a prop. Clip only the submillimetre print bias
  // at the global physical extrema, leaving genuine geometry to define size.
  for (const part of allParts().filter(p => p.decal)) for (let i = 0; i < part.positions.length; i++) {
    const k = i % 3;
    part.positions[i] = Math.max(physical.min[k], Math.min(physical.max[k], part.positions[i]));
  }
  const whole = bounds(allParts().flatMap(p => p.positions)), target = [row.w, row.h, row.d];
  const scale = target.map((v, k) => v / whole.size[k]), origin = [whole.center[0], whole.min[1], whole.center[2]];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
      const n = norm([0, 1, 2].map(k => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    const b = bounds(part.positions); part.box = { min: b.min, max: b.max };
    // Remove duplicates introduced by rounded-box face seams.
    const P = [], N = [], U = [], remap = [], seen = new Map();
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2), k = key([...p, ...n, ...uv]);
      if (!seen.has(k)) { seen.set(k, P.length / 3); P.push(...p); N.push(...n); U.push(...uv); }
      remap.push(seen.get(k));
    }
    part.positions = P; part.normals = N; part.uvs = U; part.indices = part.indices.map(i => remap[i]);
  }
  // Compare EVERY rebuilt core part with its own source part, in catalog space.
  const sourceScale = target.map((v, k) => v / original.size[k]);
  let maxSizeError = 0, maxCenterError = 0;
  for (const part of allParts().filter(p => p.sourceId !== undefined)) {
    const source = original.components[part.sourceId], b = bounds(part.positions);
    for (let k = 0; k < 3; k++) {
      maxSizeError = Math.max(maxSizeError, Math.abs(b.size[k] / (source.size[k] * sourceScale[k]) - 1));
      const ideal = (source.center[k] - (k === 1 ? original.min[k] : original.center[k])) * sourceScale[k];
      maxCenterError = Math.max(maxCenterError, Math.abs(b.center[k] - ideal));
    }
  }
  if (maxSizeError > 0.03 || maxCenterError > 0.006) throw Error(`Source proportions changed: ${maxSizeError}, ${maxCenterError}`);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds hard budget`);
  console.log(`prp226: ${original.components.length} measured source parts; ${points} points; max part-size error ${(maxSizeError * 100).toFixed(3)}%; max center error ${(maxCenterError * 1000).toFixed(3)}mm`);
  return { points, maxSizeError, maxCenterError };
}
