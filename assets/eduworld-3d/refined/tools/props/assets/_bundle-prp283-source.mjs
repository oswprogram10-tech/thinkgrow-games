import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

// These exports have one mesh, with the actual paint colours in COLOR_0 rather
// than baseColorFactor. Recover each connected solid before refining its shape.
export function originalParts(row) {
  const bytes = readFileSync(`${ORIGINALS}${row.short}.glb`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = 28 + jsonLength;
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const width = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const offset = binary + (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) => {
      const at = offset + i * (view.byteStride || components * width) + k * width;
      let v = a.componentType === 5126 ? bytes.readFloatLE(at)
        : a.componentType === 5121 ? bytes.readUInt8(at)
          : a.componentType === 5123 ? bytes.readUInt16LE(at) : bytes.readUInt32LE(at);
      if (a.normalized) v /= a.componentType === 5121 ? 255 : 65535;
      return v;
    }));
  }
  const groups = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i), seen = new Map();
    const find = i => parents[i] === i ? i : (parents[i] = find(parents[i]));
    const join = (a, b) => { parents[find(a)] = find(b); };
    positions.forEach((p, i) => {
      const key = p.map(v => v.toFixed(5)).join(',') + '/' + colors[i].join(',');
      if (seen.has(key)) join(i, seen.get(key));
      else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) {
      join(indices[i], indices[i + 1]);
      join(indices[i], indices[i + 2]);
    }
    const connected = new Map();
    positions.forEach((p, i) => {
      const root = find(i);
      if (!connected.has(root)) connected.set(root, []);
      connected.get(root).push(i);
    });
    for (const ids of connected.values()) {
      const material = json.materials[primitive.material];
      const pbr = material.pbrMetallicRoughness;
      groups.push({
        kind: primitive.material,
        color: colors[ids[0]].slice(0, 3).map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1)),
        metallic: pbr.metallicFactor ?? 0,
        min: [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k]))),
        max: [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k]))),
      });
    }
  }
  const min = [0, 1, 2].map(k => Math.min(...groups.map(g => g.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...groups.map(g => g.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  for (const g of groups) {
    for (let k = 0; k < 3; k++) {
      const origin = k === 1 ? min[k] : (min[k] + max[k]) / 2;
      g.min[k] = (g.min[k] - origin) * scale[k];
      g.max[k] = (g.max[k] - origin) * scale[k];
    }
    g.size = g.min.map((v, k) => g.max[k] - v);
    g.center = g.min.map((v, k) => (g.max[k] + v) / 2);
  }
  return {
    paint: groups.filter(g => g.kind === 0),
    metal: groups.filter(g => g.kind === 1),
    detail: groups.filter(g => g.kind === 2),
  };
}
