import { readFileSync } from 'node:fs';
import { roundedBox, allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const dot = (a, b) => a.reduce((sum, v, k) => sum + v * b[k], 0);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const unit = (a) => a.map(v => v / Math.hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const srgb = (color) => color.slice(0, 3).map(v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
export const linear = (color) => [...color.map(v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), 1];

// The originals use white material factors and put their individual colours in COLOR_0.
// Read every asset independently, including the rotated wings and all three easel legs.
export function readOriginal(short) {
  const data = readFileSync(ORIGINALS + short + '.glb');
  const length = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + length)), bin = 28 + length;
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { VEC3: 3, VEC4: 4 }[a.type];
    if (a.componentType !== 5126) throw Error('Unexpected original component type');
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      data.readFloatLE(bin + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * 4) + k * 4)));
  }
  const primitives = json.meshes[0].primitives.map(p => {
    const positions = accessor(p.attributes.POSITION), factor = json.materials[p.material].pbrMetallicRoughness.baseColorFactor;
    const colors = accessor(p.attributes.COLOR_0).map(c => c.map((v, k) => v * factor[k]));
    return { positions, colors };
  });
  const cuboid = (primitive, start) => {
    const p = primitive.positions.slice(start, start + 36);
    const axes = [unit(sub(p[1], p[0])), unit(sub(p[2], p[1]))];
    axes.push(unit(cross(axes[0], axes[1])));
    const ends = axes.map(axis => {
      const values = p.map(v => dot(v, axis));
      return [Math.min(...values), Math.max(...values)];
    });
    const center = [0, 1, 2].map(k => ends.reduce((v, e, j) => v + axes[j][k] * (e[0] + e[1]) / 2, 0));
    return { center, axes, size: ends.map(e => e[1] - e[0]), color: primitive.colors[start], original: p };
  };
  const body = Array.from({ length: primitives[0].positions.length / 36 }, (_, i) => cuboid(primitives[0], i * 36));
  const legs = short.includes('-006-') ? Array.from({ length: 3 }, (_, i) => cuboid(primitives[1], i * 36)) : [];
  return { body, legs, primitives };
}

function bounds(part) {
  part.box = {
    min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
}

export function point(source, x, y, z) {
  return [0, 1, 2].map(k => source.center[k] + source.axes[0][k] * x + source.axes[1][k] * y + source.axes[2][k] * z);
}

export function orient(part, source) {
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    const q = point(source, ...p);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = q[k];
      part.normals[i + k] = source.axes.reduce((sum, a, j) => sum + a[k] * n[j], 0);
    }
  }
  bounds(part);
  return part;
}

export function originalBox(material, source, radius = 0.005, seg = 1) {
  return orient(roundedBox(material, 0, 0, 0, ...source.size, radius, { seg, res: 10, uv: 0.75 }), source);
}

// Bounds include real vertices, rather than a tolerance in the runner's size check.
export function fitCatalog(row) {
  const parts = allParts();
  // Ink and paper labels are real output geometry too. Remove decal's padded helper
  // bounds so the printed size and the actual GLB both use precisely the same extent.
  for (const p of parts) {
    bounds(p);
    if (p.decal) delete p.decal;
  }
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], factor = target.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = p.normals.slice(i, i + 3).map((v, k) => v / factor[k]);
      const magnitude = Math.hypot(...normal);
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - min[k]) * factor[k] - (k === 1 ? 0 : target[k] / 2);
        p.normals[i + k] = normal[k] / magnitude;
      }
    }
    bounds(p);
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
}
