// Small closed meshes for this pine family. No alpha cards or hidden size markers.
import { allParts } from '../../kit.mjs';

export const add = (a, b) => a.map((v, k) => v + b[k]);
export const mul = (a, s) => a.map((v) => v * s);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
export const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// All five species use the same opaque 256px atlases, one padded strip per species.
export const atlas = (strip, u, v) => [0.025 + u * 0.95, (strip + 0.07 + v * 0.86) / 5];

export function cloud(material, center, radius, { strip = 0, segments = 12, rings = 6, phase = 0, lobes = 3, ripple = 0.06, yaw = 0, tilt = 0, cone = false } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  const turn = ([x, y, z]) => {
    const xx = x * Math.cos(yaw) - z * Math.sin(yaw), zz = x * Math.sin(yaw) + z * Math.cos(yaw);
    return [xx * Math.cos(tilt) - y * Math.sin(tilt), xx * Math.sin(tilt) + y * Math.cos(tilt), zz];
  };
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings, s = Math.sin(phi), c = Math.cos(phi);
    for (let i = 0; i <= segments; i++) {
      const a = Math.PI * 2 * i / segments;
      const scallop = 1 + ripple * Math.sin(a * lobes + phase) * s * s;
      const taper = cone ? 0.82 + 0.18 * Math.sin(phi * 0.7) : 1;
      const v = [Math.cos(a) * s, c, Math.sin(a) * s];
      const p = turn(v.map((q, k) => q * radius[k] * (k === 1 ? 1 : scallop * taper)));
      const n = unit(turn(v.map((q, k) => q / radius[k])));
      positions.push(...add(center, p)); normals.push(...n);
      uvs.push(...(cone ? [i / segments, j / rings] : atlas(strip, i / segments, j / rings)));
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + 1, c = b + segments + 1, d = a + segments + 1;
    if (j > 0) indices.push(a, b, c);
    if (j < rings - 1) indices.push(a, c, d);
  }
  return mesh(material, positions, normals, uvs, indices);
}

export function branch(material, path, radii, strip, { segments = 7, phase = 0 } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const side = unit(cross(Math.abs(tangent[1]) < 0.94 ? [0, 1, 0] : [0, 0, 1], tangent));
    const front = cross(tangent, side);
    for (let i = 0; i <= segments; i++) {
      const a = i * Math.PI * 2 / segments + phase;
      const n = add(mul(side, Math.cos(a)), mul(front, Math.sin(a)));
      positions.push(...add(path[j], mul(n, radii[j]))); normals.push(...n);
      uvs.push(...atlas(strip, i / segments, j / (path.length - 1)));
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + 1, c = b + segments + 1, d = a + segments + 1;
    indices.push(a, b, c, a, c, d);
  }
  // Caps share the end-ring vertices; the small tips always finish inside foliage.
  for (let i = 1; i < segments - 1; i++) {
    indices.push(0, i + 1, i);
    const end = (path.length - 1) * (segments + 1);
    indices.push(end, end + i, end + i + 1);
  }
  return mesh(material, positions, normals, uvs, indices);
}

// Six vertices form a solid, gently bent needle. The fascicle count is botanical.
export function needle(material, base, tip, width, strip) {
  const axis = unit(sub(tip, base));
  const side = unit(cross(Math.abs(axis[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0], axis));
  const front = cross(axis, side), mid = mix(base, tip, 0.46);
  const ring = [side, front, mul(side, -1), mul(front, -1)];
  const positions = [...base], normals = [...mul(axis, -1)], uvs = [...atlas(strip, 0.5, 0.9)], indices = [];
  ring.forEach((v, i) => {
    positions.push(...add(mid, mul(v, width * (i % 2 ? 0.45 : 1)))); normals.push(...v);
    uvs.push(...atlas(strip, 0.35 + i * 0.1, 0.5));
  });
  positions.push(...tip); normals.push(...axis); uvs.push(...atlas(strip, 0.5, 0.1));
  for (let i = 0; i < 4; i++) {
    const a = i + 1, b = (i + 1) % 4 + 1;
    indices.push(0, b, a, 5, a, b);
  }
  return mesh(material, positions, normals, uvs, indices);
}

export function fitToCatalog(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = unit([0, 1, 2].map((k) => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
        p.normals[i + k] = normal[k];
      }
    }
    p.box = bounds(p.positions);
  }
  const count = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) throw new Error(`${row.short}: ${count} points exceeds the 6000-point family budget`);
}
