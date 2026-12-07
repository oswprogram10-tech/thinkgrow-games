// Source inspection for the six safety / security character props only.
// The original material factors AND vertex colours stay authoritative per component.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp200/';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function readGlb(path) {
  const bytes = readFileSync(path), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const bin = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || size * width) + k * size;
      const value = bin[read](offset);
      return a.normalized ? value / (2 ** (size * 8) - 1) : value;
    }));
  }
  return { bytes, json, bin, accessor };
}

export function rows() {
  return readFileSync(`${RUN}list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}

export const colorKey = c => c.slice(0, 3).map(v => Math.round(v * 10000)).join('/');

export function readOriginal(short) {
  const { json, accessor, bytes } = readGlb(`${ORIGINALS}${short}.glb`), components = [];
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = primitive.attributes.NORMAL === undefined ? positions.map(() => [0, 0, 1]) : accessor(primitive.attributes.NORMAL);
    const factor = json.materials?.[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const vertexColors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const colors = vertexColors.map(c => c.slice(0, 3).map((v, k) => v * factor[k]));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i), seen = new Map();
    const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    const join = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = `${p.map(v => v.toFixed(5)).join(',')}:${colorKey(colors[i])}`;
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const r = root(indices[i]);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...indices.slice(i, i + 3));
    }
    for (const sourceIndices of groups.values()) {
      const ids = [...new Set(sourceIndices)];
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
      components.push({
        color: colors[ids[0]], positions, normals, sourceIndices, min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
        uniquePositions: new Set(ids.map(i => positions[i].map(v => v.toFixed(5)).join(','))).size,
      });
    }
  }
  return { components, nodes: json.nodes, materials: json.materials, bytes: bytes.length };
}

export function sourcePart(component, material, smoothing = 0.55) {
  const positions = [], normals = [], uvs = [], indices = [], vertices = new Map(), sums = [];
  for (const old of component.sourceIndices) {
    const p = component.positions[old], n = component.normals[old], key = p.map(v => v.toFixed(5)).join(',');
    const candidates = vertices.get(key) || [];
    let at = candidates.find(i => {
      const length = Math.hypot(...sums[i]) || 1;
      return n.reduce((s, v, k) => s + v * sums[i][k] / length, 0) > smoothing;
    });
    if (at === undefined) {
      at = positions.length / 3;
      positions.push(...p); normals.push(0, 0, 0);
      const normalAxis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
      uvs.push(p[normalAxis === 0 ? 2 : 0] / .18, p[normalAxis === 1 ? 2 : 1] / .18);
      sums.push([0, 0, 0]); candidates.push(at); vertices.set(key, candidates);
    }
    for (let k = 0; k < 3; k++) sums[at][k] += n[k];
    indices.push(at);
  }
  sums.forEach((n, i) => { const length = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) normals[i * 3 + k] = n[k] / length; });
  return { material, positions, normals, uvs, indices, box: { min: [...component.min], max: [...component.max] } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows()) {
    const original = readOriginal(row.short);
    console.log(`\n${row.short}: ${(original.bytes / 1024).toFixed(1)} KB; materials ${JSON.stringify(original.materials)}; nodes ${JSON.stringify(original.nodes)}`);
    for (const [i, c] of original.components.entries()) {
      console.log(`${i}: colour=${c.color.map(v => v.toFixed(5)).join(',')} center=${c.center.map(v => v.toFixed(4)).join(',')} size=${c.size.map(v => v.toFixed(4)).join(',')} points=${sourcePart(c, 0).positions.length / 3}`);
    }
  }
}
