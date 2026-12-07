// Read the bundle's own source meshes; lesson geometry remains authoritative.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const SHORTS = ['prop-edu-wavestation-003', 'prop-edu-wavestation-001', 'prop-edu-wavestation-002'];

export function readGlb(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binaryStart = 20 + jsonLength + 8;
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const width = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const offset = binaryStart + (view.byteOffset || 0) + (a.byteOffset || 0);
    const stride = view.byteStride || size * width;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: size }, (_, k) => {
      const v = bytes[read](offset + i * stride + k * width);
      return a.normalized ? v / ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : v;
    }));
  }
  return { json, bytes, accessor };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of positions) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function sourceGroups(short) {
  const glb = readGlb(ORIGINALS + short + '.glb'), groups = [];
  for (const mesh of glb.json.meshes) for (const primitive of mesh.primitives) {
    const p = glb.accessor(primitive.attributes.POSITION);
    const n = glb.accessor(primitive.attributes.NORMAL);
    const colors = glb.accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? p.map((_, i) => [i]) : glb.accessor(primitive.indices);
    const byColor = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const tri = indices.slice(i, i + 3).map(v => v[0]);
      const color = colors[tri[0]], key = color.map(v => v.toFixed(5)).join(',');
      if (!byColor.has(key)) byColor.set(key, { color, material: primitive.material, triangles: [] });
      byColor.get(key).triangles.push(tri);
    }
    for (const group of byColor.values()) {
      const welded = new Map(), positions = [], normals = [], faces = [];
      for (const tri of group.triangles) for (const index of tri) {
        const key = [...p[index], ...n[index]].map(v => v.toFixed(6)).join(',');
        if (!welded.has(key)) {
          welded.set(key, positions.length); positions.push(p[index]); normals.push(n[index]);
        }
        faces.push(welded.get(key));
      }
      groups.push({ color: group.color, material: group.material, positions, normals, indices: faces, ...bounds(positions) });
    }
  }
  return { ...glb, groups };
}

export function components(group) {
  const parents = group.positions.map((_, i) => i);
  const root = (i) => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
  const join = (a, b) => { parents[root(a)] = root(b); };
  const same = new Map();
  group.positions.forEach((p, i) => {
    const key = p.map(v => v.toFixed(5)).join(',');
    if (same.has(key)) join(i, same.get(key)); else same.set(key, i);
  });
  for (let i = 0; i < group.indices.length; i += 3) {
    join(group.indices[i], group.indices[i + 1]); join(group.indices[i], group.indices[i + 2]);
  }
  const byRoot = new Map();
  group.positions.forEach((p, i) => {
    const r = root(i); if (!byRoot.has(r)) byRoot.set(r, []); byRoot.get(r).push(p);
  });
  return [...byRoot.values()].map(p => ({ points: p.length, ...bounds(p) }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const short of SHORTS) {
    const { json, groups } = sourceGroups(short);
    console.log(JSON.stringify({ short, groups: groups.map((g, index) => ({
      index, material: json.materials[g.material].name, metallic: json.materials[g.material].pbrMetallicRoughness.metallicFactor,
      color: g.color, points: g.positions.length, bounds: { min: g.min, max: g.max }, components: components(g),
    })) }, (_, v) => typeof v === 'number' ? Math.round(v * 1000000) / 1000000 : v, 2));
  }
}
