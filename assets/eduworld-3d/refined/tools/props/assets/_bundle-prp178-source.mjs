// Every build reads THIS variant's original, including COLOR_0: its material factors are all white.
// Geometry is measured before rounding, so the original ends, windows, entry and equipment stay put.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SNAPSHOTS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function readGlb(file) {
  const data = readFileSync(file), jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const bin = data.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const channels = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: channels }, (_, k) => {
      const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || bytes * channels) + k * bytes;
      const value = bin[read](offset);
      return a.normalized ? value / { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType] : value;
    }));
  }
  return { json, data, accessor };
}

export function original(row) {
  const snapshot = SNAPSHOTS + row.short + '.glb';
  const library = fileURLToPath(new URL('../../../../../../server-games/tg-eduworld-3d/public/' + row.path, import.meta.url));
  const glb = readGlb(existsSync(snapshot) ? snapshot : library);
  const components = [];
  for (const primitive of glb.json.meshes[0].primitives) {
    const positions = glb.accessor(primitive.attributes.POSITION);
    const factor = glb.json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    const colors = primitive.attributes.COLOR_0 !== undefined
      ? glb.accessor(primitive.attributes.COLOR_0).map(c => c.map((x, k) => x * factor[k]))
      : positions.map(() => factor);
    const indices = primitive.indices === undefined
      ? positions.map((_, i) => i) : glb.accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i), vertices = new Map();
    const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map(x => x.toFixed(5)).join(',') + '/' + colors[i].join(',');
      if (vertices.has(key)) parent[find(i)] = find(vertices.get(key));
      else vertices.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) {
      parent[find(indices[i + 1])] = find(indices[i]);
      parent[find(indices[i + 2])] = find(indices[i]);
    }
    const groups = new Map();
    for (let i = 0; i < positions.length; i++) {
      const root = find(i);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(i);
    }
    for (const group of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...group.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...group.map(i => positions[i][k])));
      components.push({ material: primitive.material, count: group.length, color: [...colors[group[0]].slice(0, 3), 1],
        center: min.map((x, k) => (x + max[k]) / 2), size: min.map((x, k) => max[k] - x), min, max });
    }
  }
  const bus = row.short.includes('mobile-clinic-bus');
  const body = components.find(p => p.material === 0 && p.count === 36 && p.size[0] > 1 && p.size[1] > 1);
  const ivory = components.find(p => p.material === 0 && p.count === 36 && p.size[0] > 1 && p.size[1] < 0.1);
  const frame = components.find(p => p.material === 0 && p.count === 36 && Math.abs(p.size[1] - 0.12) < 0.001);
  const metal = components.find(p => p.material === 1 && p.count === 120);
  const rubber = components.find(p => p.material === 0 && p.count === 168);
  const emblem = components.find(p => p.material === 2 && p.count === 36 && Math.abs(p.size[1] - 0.25) < 0.001);
  const glass = components.find(p => p.material === 2 && p.count === 36 && (bus ? p.size[0] > 1 : p.size[1] > 0.2 && p.size[2] > 0.3));
  const sideGlass = bus ? components.find(p => p.material === 2 && p.count === 36 && Math.abs(p.size[1] - 0.48) < 0.001) : glass;
  const wheels = glb.json.nodes.filter(n => n.extras?.kind === 'static-wheel-reference').map(n => n.translation);
  const wheelRadius = rubber.size[2] / 2;
  const variant = Number(row.short.match(/-(\d{3})-v1$/)[1]);
  if (![body, ivory, frame, metal, rubber, emblem, glass, sideGlass].every(Boolean)) throw Error('Unrecognized original: ' + row.short);
  return { bus, variant, components, wheels, wheelRadius, body,
    colors: Object.fromEntries(Object.entries({ body, ivory, frame, metal, rubber, emblem, glass, sideGlass }).map(([k, p]) => [k, p.color])) };
}
