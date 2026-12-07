// The lesson is source geometry: retain every orbital and every particle.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

export const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/prop-edu-atomicmodel-001.glb';
const key = p => p.map(v => v.toFixed(6)).join(',');
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

export function readOriginal() {
  const bytes = readFileSync(ORIGINAL), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [size, method, divisor] = {
      5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535],
      5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1],
    }[a.componentType];
    const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      binary[method](offset + i * (view.byteStride || width * size) + k * size) / (a.normalized ? divisor : 1)));
  }
  const components = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL), colors = accessor(primitive.attributes.COLOR_0);
    const indices = accessor(primitive.indices).flat(), parent = positions.map((_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    positions.forEach((p, i) => { const k = key(p); if (seen.has(k)) join(i, seen.get(k)); else seen.set(k, i); });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    positions.forEach((_, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
    for (const ids of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
      const local = new Map(ids.map((v, i) => [v, i]));
      const component = {
        material: primitive.material,
        sourceMaterial: json.materials[primitive.material],
        positions: ids.map(i => positions[i]), normals: ids.map(i => normals[i]), colors: ids.map(i => colors[i]),
        indices: indices.filter(i => local.has(i)).map(i => local.get(i)),
        min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
      };
      components.push(component);
    }
  }
  return { components, materials: json.materials };
}

export function sourceColor(component, metallicScale = true) {
  const counts = new Map();
  component.colors.forEach(c => { const k = key(c); const item = counts.get(k) || { c, count: 0 }; item.count++; counts.set(k, item); });
  const vertex = [...counts.values()].sort((a, b) => b.count - a.count)[0].c;
  const pbr = component.sourceMaterial.pbrMetallicRoughness;
  const scale = metallicScale ? 1 - (pbr.metallicFactor || 0) : 1;
  return vertex.map((v, k) => k === 3 ? v : v * (pbr.baseColorFactor?.[k] ?? 1) * scale);
}

// Welding and smooth normals keep the exact source surface under the vertex budget.
export function preservePart(component, material, scale, sphere = false) {
  const lookup = new Map(), positions = [], normals = [], indices = [], sums = [], oldToNew = [];
  component.positions.forEach((p, i) => {
    const k = key(p);
    let id = lookup.get(k);
    if (id === undefined) {
      id = positions.length / 3; lookup.set(k, id); positions.push(...p.map((v, a) => v * scale[a])); sums.push([0, 0, 0]);
    }
    oldToNew[i] = id;
    for (let a = 0; a < 3; a++) sums[id][a] += component.normals[i][a];
  });
  for (let i = 0; i < positions.length / 3; i++) {
    const n = sphere ? positions.slice(i * 3, i * 3 + 3).map((v, a) => v - component.center[a] * scale[a]) : sums[i];
    normals.push(...unit(n.map((v, a) => v / scale[a])));
  }
  indices.push(...component.indices.map(i => oldToNew[i]));
  const min = component.min.map((v, a) => v * scale[a]), max = component.max.map((v, a) => v * scale[a]);
  const part = { material, positions, normals, indices, uvs: Array(positions.length / 3 * 2).fill(0), box: { min, max } };
  allParts().push(part);
  return part;
}

// A turned fitting with tiny eased edges; profile entries are [radius, height].
// An array of materials assigns the original face colours to individual bands.
export function lathe(material, profile, segments = 32, cx = 0, cz = 0) {
  const positions = [], normals = [], uvs = [], indices = [], groups = new Map();
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], before = profile[Math.max(0, j - 1)], after = profile[Math.min(profile.length - 1, j + 1)];
    const [nr, ny] = unit([after[1] - before[1], before[0] - after[0]]);
    for (let i = 0; i <= segments; i++) {
      const a = i * Math.PI * 2 / segments, c = Math.cos(a), s = Math.sin(a);
      positions.push(cx + r * c, y, cz + r * s); normals.push(nr * c, ny, nr * s); uvs.push(i / segments, j / (profile.length - 1));
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    const triangles = [a, b, a + 1, a + 1, b, b + 1];
    if (Array.isArray(material)) {
      const m = material[j];
      if (!groups.has(m)) groups.set(m, []);
      groups.get(m).push(...triangles);
    } else indices.push(...triangles);
  }
  if (Array.isArray(material)) {
    return [...groups].map(([m, sourceIndices]) => {
      const remap = new Map(), p = [], n = [], u = [], idx = [];
      for (const old of sourceIndices) {
        if (!remap.has(old)) {
          remap.set(old, p.length / 3); p.push(...positions.slice(old * 3, old * 3 + 3));
          n.push(...normals.slice(old * 3, old * 3 + 3)); u.push(...uvs.slice(old * 2, old * 2 + 2));
        }
        idx.push(remap.get(old));
      }
      const min = [0, 1, 2].map(a => Math.min(...p.filter((_, i) => i % 3 === a)));
      const max = [0, 1, 2].map(a => Math.max(...p.filter((_, i) => i % 3 === a)));
      const part = { material: m, positions: p, normals: n, uvs: u, indices: idx, box: { min, max } };
      allParts().push(part); return part;
    });
  }
  const min = [0, 1, 2].map(a => Math.min(...positions.filter((_, i) => i % 3 === a)));
  const max = [0, 1, 2].map(a => Math.max(...positions.filter((_, i) => i % 3 === a)));
  const part = { material, positions, normals, indices, uvs, box: { min, max } };
  allParts().push(part); return part;
}
