import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i % 4, col = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + row] * b[col * 4 + k], 0);
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    ...t, 1];
}
for (const file of process.argv.slice(2).filter((p) => !p.startsWith('--'))) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  const positionIds = [...new Set(json.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)))];
  function accessorValues(id) {
    const a = json.accessors[id], view = json.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], width = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) =>
      bin[method]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * count) + k * width)));
  }
  const points = positionIds.reduce((sum, id) => sum + json.accessors[id].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], parts = [];
  function visit(id, parent) {
    const node = json.nodes[id], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) {
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (const primitive of json.meshes[node.mesh].primitives) {
        const a = json.accessors[primitive.attributes.POSITION];
        for (let bit = 0; bit < 8; bit++) {
          const v = [0, 1, 2].map((k) => (bit & (1 << k)) ? a.max[k] : a.min[k]);
          const p = [0, 1, 2].map((k) => world[k] * v[0] + world[4 + k] * v[1] + world[8 + k] * v[2] + world[12 + k]);
          p.forEach((n, k) => { lo[k] = Math.min(lo[k], n); hi[k] = Math.max(hi[k], n); });
        }
      }
      lo.forEach((n, k) => { min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], hi[k]); });
      parts.push({ name: node.name || json.meshes[node.mesh].name, min: lo, max: hi });
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const root of json.scenes[json.scene || 0].nodes) visit(root, identity());
  const textures = [];
  for (const img of json.images || []) {
    const view = json.bufferViews[img.bufferView];
    const meta = await sharp(bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)).metadata();
    textures.push({ width: meta.width, height: meta.height, bytes: view.byteLength });
  }
  const geometryProblems = [];
  for (const [i, primitive] of json.meshes.flatMap((m) => m.primitives).entries()) {
    const vertices = accessorValues(primitive.attributes.POSITION), indices = accessorValues(primitive.indices).flat();
    if (vertices.some((p) => p.some((n) => !Number.isFinite(n)))) geometryProblems.push(`non-finite position in primitive ${i}`);
    if (indices.some((n) => !Number.isInteger(n) || n < 0 || n >= vertices.length)) geometryProblems.push(`invalid index in primitive ${i}`);
    if (indices.length % 3) geometryProblems.push(`incomplete triangle in primitive ${i}`);
    for (const id of Object.values(primitive.attributes)) {
      if (json.accessors[id].count !== vertices.length) geometryProblems.push(`attribute count mismatch in primitive ${i}`);
    }
  }
  const report = { file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
    textureCount: (json.textures || []).length, textures, bounds: { min, max },
    size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
    opaque: (json.materials || []).every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'),
    geometryProblems,
    ...(process.argv.includes('--parts') ? { parts, primitives: json.meshes.flatMap((m) => m.primitives.map((p) => ({
      material: json.materials?.[p.material]?.name || p.material,
      color: json.materials?.[p.material]?.pbrMetallicRoughness?.baseColorFactor,
      min: json.accessors[p.attributes.POSITION].min, max: json.accessors[p.attributes.POSITION].max,
      count: json.accessors[p.attributes.POSITION].count,
    }))) } : {}) };
  if (process.argv.includes('--colors')) {
    const groups = new Map();
    for (const p of json.meshes.flatMap((m) => m.primitives)) {
      const vertices = accessorValues(p.attributes.POSITION), colors = accessorValues(p.attributes.COLOR_0);
      vertices.forEach((v, i) => {
        const key = colors[i].map((n) => +n.toFixed(3)).join(',');
        if (!groups.has(key)) groups.set(key, { color: key, min: [...v], max: [...v], count: 0 });
        const group = groups.get(key); group.count++;
        v.forEach((n, k) => { group.min[k] = Math.min(group.min[k], n); group.max[k] = Math.max(group.max[k], n); });
      });
    }
    report.colorGroups = [...groups.values()];
  }
  if (process.argv.includes('--components')) {
    report.components = [];
    for (const p of json.meshes.flatMap((m) => m.primitives)) {
      const vertices = accessorValues(p.attributes.POSITION), colors = accessorValues(p.attributes.COLOR_0);
      const indices = accessorValues(p.indices).flat(), parent = vertices.map((_, i) => i), welded = new Map();
      function root(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
      function union(a, b) { parent[root(a)] = root(b); }
      vertices.forEach((v, i) => {
        const key = [...v, ...colors[i]].map((n) => +n.toFixed(4)).join(',');
        if (welded.has(key)) union(i, welded.get(key)); else welded.set(key, i);
      });
      for (let i = 0; i < indices.length; i += 3) { union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]); }
      const groups = new Map();
      vertices.forEach((v, i) => {
        const key = root(i);
        if (!groups.has(key)) groups.set(key, { color: colors[i].map((n) => +n.toFixed(3)), min: [...v], max: [...v], count: 0 });
        const g = groups.get(key); g.count++;
        v.forEach((n, k) => { g.min[k] = Math.min(g.min[k], n); g.max[k] = Math.max(g.max[k], n); });
      });
      report.components.push(...[...groups.values()].map((g) => ({ ...g,
        min: g.min.map((n) => +n.toFixed(3)), max: g.max.map((n) => +n.toFixed(3)) })));
    }
  }
  console.log(JSON.stringify(report, null, 2));
  if (!file.includes('orig-bld')) {
    const expected = [5.2, 5.9, 4.8];
    const dimensionsOk = expected.every((v, k) => Math.abs(max[k] - min[k] - v) < 0.001)
      && Math.abs(min[1]) < 0.001 && Math.abs(max[0] + min[0]) < 0.001 && Math.abs(max[2] + min[2]) < 0.001;
    const textureSizesOk = textures.every((t) => t.width <= 256 && t.height <= 256 || t.width === 512 && t.height === 128)
      && textures.filter((t) => t.width > 256 || t.height > 256).length <= 1;
    if (points > 10000 || bytes.length > 450 * 1024 || textures.length > 6 || !dimensionsOk || !textureSizesOk || geometryProblems.length) process.exitCode = 1;
  }
}
