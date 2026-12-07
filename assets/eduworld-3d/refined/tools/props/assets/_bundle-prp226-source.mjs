// Bundle-local decoding and measurements. Each figure is always read from its
// own original GLB, including material factors and vertex colours.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const RUN = `${ROOT}/oc/runs/prp226`;
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';

export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function readGlb(path) {
  const buffer = readFileSync(path);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw Error(`Not GLB: ${path}`);
  let json, bin;
  for (let at = 12; at < buffer.length;) {
    const length = buffer.readUInt32LE(at), type = buffer.readUInt32LE(at + 4);
    at += 8;
    if (type === 0x4e4f534a) json = JSON.parse(buffer.subarray(at, at + length).toString());
    if (type === 0x004e4942) bin = buffer.subarray(at, at + length);
    at += length;
  }
  const accessor = id => {
    const a = json.accessors[id], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [bytes, reader, divisor] = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] }[a.componentType];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * bytes;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => bin[reader](start + i * stride + k * bytes) / (a.normalized ? divisor : 1)));
  };
  return { buffer, json, accessor };
}

const key = values => values.map(v => v.toFixed(6)).join(',');

export function loadOriginal(short) {
  const { json, accessor } = readGlb(`${ROOT}/refine/orig-bld/${short}.glb`);
  const components = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = primitive.attributes.COLOR_0 === undefined ? P.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const factor = json.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = P.map((_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    for (let i = 0; i < P.length; i++) {
      const k = key(P[i]) + '/' + key(C[i]);
      if (seen.has(k)) join(i, seen.get(k)); else seen.set(k, i);
    }
    for (let i = 0; i < I.length; i += 3) { join(I[i], I[i + 1]); join(I[i], I[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < I.length; i += 3) {
      const k = root(I[i]);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(...I.slice(i, i + 3));
    }
    for (const ids of groups.values()) {
      const remap = new Map(), positions = [], normals = [], indices = [];
      for (const id of ids) {
        const k = key([...P[id], ...N[id]]);
        if (!remap.has(k)) { remap.set(k, positions.length / 3); positions.push(...P[id]); normals.push(...N[id]); }
        indices.push(remap.get(k));
      }
      components.push({ id: components.length, material: primitive.material, color: C[ids[0]].slice(0, 3).map((v, k) => v * factor[k]), positions, normals, indices, ...bounds(positions) });
    }
  }
  const nodes = Object.fromEntries(json.nodes.filter(n => n.name && n.translation).map(n => [n.name, n.translation]));
  return { components, nodes, json, ...bounds(components.flatMap(c => c.positions)) };
}

// Project onto the actual front/back source surface, including tapered clothes.
export function surfaceZ(component, x, y, back = false) {
  let best = back ? Infinity : -Infinity;
  for (let i = 0; i < component.indices.length; i += 3) {
    const [a, b, c] = component.indices.slice(i, i + 3).map(j => component.positions.slice(j * 3, j * 3 + 3));
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-11) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const z = u * a[2] + v * b[2] + (1 - u - v) * c[2];
    best = back ? Math.min(best, z) : Math.max(best, z);
  }
  return Number.isFinite(best) ? best : back ? component.min[2] : component.max[2];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows()) {
    const source = loadOriginal(row.short);
    console.log(`\n${row.short}: original ${source.size.map(v => v.toFixed(5)).join(' x ')}; ${source.components.length} components`);
    console.log('MATERIALS', JSON.stringify(source.json.materials));
    console.log('NODES', JSON.stringify(source.nodes));
    for (const c of source.components) console.log(`${String(c.id).padStart(2)} ${String(c.positions.length / 3).padStart(4)}p ${String(c.indices.length / 3).padStart(3)}t c=${c.center.map(v => v.toFixed(4)).join(',')} s=${c.size.map(v => v.toFixed(4)).join(',')} rgb=${c.color.map(v => v.toFixed(4)).join(',')}`);
  }
}
