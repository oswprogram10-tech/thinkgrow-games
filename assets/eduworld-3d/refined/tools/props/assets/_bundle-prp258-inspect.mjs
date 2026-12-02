import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/a160-tree-squirrel-001-v1.glb';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-a160-tree-squirrel-001-v1.glb';

export function openGlb(file) {
  const data = readFileSync(file);
  let json, binary;
  for (let offset = 12; offset < data.length;) {
    const length = data.readUInt32LE(offset), kind = data.readUInt32LE(offset + 4);
    offset += 8;
    if (kind === 0x4e4f534a) json = JSON.parse(data.toString('utf8', offset, offset + length));
    if (kind === 0x004e4942) binary = data.subarray(offset, offset + length);
    offset += length;
  }
  const access = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const reader = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const divisor = a.normalized ? { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType] : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      binary[reader]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || bytes * width) + k * bytes) / divisor));
  };
  return { data, json, access };
}

export function bounds(points) {
  const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
  return { min, max, center: min.map((x, k) => (x + max[k]) / 2), size: min.map((x, k) => max[k] - x) };
}

export function components(positions, indices) {
  const parent = new Map(), key = p => p.map(x => Math.round(x * 1e6)).join(',');
  const root = id => {
    if (!parent.has(id)) parent.set(id, id);
    if (parent.get(id) !== id) parent.set(id, root(parent.get(id)));
    return parent.get(id);
  };
  for (let i = 0; i < indices.length; i += 3) {
    const keys = indices.slice(i, i + 3).map(n => key(positions[n]));
    const r = root(keys[0]);
    for (const k of keys.slice(1)) parent.set(root(k), r);
  }
  const groups = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), r = root(key(positions[ids[0]]));
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(...ids);
  }
  return [...groups.values()].map(ids => ({ ids: [...new Set(ids)], indices: ids }));
}

function inspect(file, full) {
  const { data, json, access } = openGlb(file), points = [];
  const report = { file, KB: data.length / 1024, bytes: data.length, points: 0, textures: json.textures?.length || 0, materials: json.materials };
  report.parts = [];
  for (const mesh of json.meshes || []) for (const primitive of mesh.primitives) {
    const p = access(primitive.attributes.POSITION), colors = primitive.attributes.COLOR_0 === undefined ? null : access(primitive.attributes.COLOR_0);
    const ids = primitive.indices === undefined ? p.map((_, i) => i) : access(primitive.indices).map(a => a[0]);
    points.push(...p); report.points += p.length;
    if (full) for (const [index, component] of components(p, ids).entries()) {
      const colorCounts = new Map();
      for (const id of component.ids) {
        const color = colors?.[id].map(x => Math.round(x * 255)).join(',') || 'material';
        colorCounts.set(color, (colorCounts.get(color) || 0) + 1);
      }
      report.parts.push({ mesh: mesh.name, component: index, points: component.ids.length,
        weldedPoints: new Set(component.ids.map(id => p[id].map(x => Math.round(x * 1e6)).join(','))).size,
        ...bounds(component.ids.map(id => p[id])), colors: [...colorCounts].sort((a, b) => b[1] - a[1]).slice(0, 5) });
    }
  }
  report.bounds = bounds(points);
  if (full) report.nodes = json.nodes;
  else delete report.parts;
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const full = process.argv.includes('--original');
  const report = inspect(full ? ORIGINAL : REFINED, full);
  console.log(JSON.stringify(report, (_, value) => typeof value === 'number' ? Math.round(value * 1e6) / 1e6 : value, 2));
  if (!full && (report.bytes > 300000 || report.points > 6000 || report.textures > 6)) process.exitCode = 1;
}
