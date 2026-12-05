import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld245';
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = new URL('../../../', import.meta.url);
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
const round = a => a.map(v => +v.toFixed(5));
const bounds = p => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
};
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
});
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}
function parse(file) {
  const data = readFileSync(file), len = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + len).toString()), bin = data.subarray(28 + len);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [size, method] = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
    const out = [], start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || width * size;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) out.push(bin[method](start + i * stride + k * size));
    return out;
  }
  const parts = [];
  function visit(index, parent) {
    const n = json.nodes[index], m = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const p of json.meshes[n.mesh].primitives) {
      const input = accessor(p.attributes.POSITION), positions = [];
      for (let i = 0; i < input.length; i += 3) for (let k = 0; k < 3; k++) {
        positions.push(m[k] * input[i] + m[k + 4] * input[i + 1] + m[k + 8] * input[i + 2] + m[k + 12]);
      }
      parts.push({ name: n.name, material: p.material, positions,
        colors: p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0),
        colorSize: p.attributes.COLOR_0 === undefined ? 0 : { VEC3: 3, VEC4: 4 }[json.accessors[p.attributes.COLOR_0].type] });
    }
    for (const c of n.children || []) visit(c, m);
  }
  for (const n of json.scenes[json.scene || 0].nodes) visit(n, identity);
  return { data, json, bin, parts, box: bounds(parts.flatMap(p => p.positions)) };
}

for (const row of rows.filter(r => !process.argv[3] || r.short.includes(process.argv[3]))) {
  const original = process.argv[2] === '--original';
  const parsed = parse(original ? `${ORIGINALS}/${row.short}.glb` : new URL(row.path.split('/').pop(), REFINED));
  const { json, data, box } = parsed;
  const points = json.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0), 0);
  const dimensions = [box.max[0] - box.min[0], box.max[2] - box.min[2], box.max[1] - box.min[1]];
  console.log(JSON.stringify({ short: row.short, KB: +(data.length / 1024).toFixed(2), points, textures: json.textures?.length || 0,
    dimensions: round(dimensions), min: round(box.min), max: round(box.max), catalog: [row.w, row.d, row.h], entrance: row.entrance }));
  if (original) {
    console.log('materials', JSON.stringify(json.materials.map((m, index) => ({ index, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode }))));
    for (const [i, p] of parsed.parts.entries()) {
      console.log('primitive', i, p.name, 'material', p.material, 'points', p.positions.length / 3);
      for (let j = 0; j < p.positions.length; j += 108) {
        const b = bounds(p.positions.slice(j, j + 108));
        console.log(JSON.stringify({ chunk: j / 108, min: round(b.min), max: round(b.max),
          color: p.colors ? round(p.colors.slice(j / 3 * p.colorSize, j / 3 * p.colorSize + p.colorSize)) : undefined }));
      }
    }
  } else {
    if (points > 10000 || data.length > 450 * 1024 || (json.textures?.length || 0) > 6) throw Error(`${row.short}: budget exceeded`);
    if (dimensions.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 0.0001)
      || Math.abs(box.min[1]) > 0.00001 || Math.abs(box.min[0] + box.max[0]) > 0.0001
      || Math.abs(box.min[2] + box.max[2]) > 0.0001) throw Error(`${row.short}: exact bounds failed`);
    if (parsed.parts.some(p => p.positions.some(v => !Number.isFinite(v)))) throw Error(`${row.short}: non-finite geometry`);
    const manifest = JSON.parse(readFileSync(new URL(`manifest/building-${row.short}.json`, REFINED), 'utf8'))[row.id];
    if (manifest?.file !== row.path.split('/').pop() || manifest.path !== row.path) throw Error(`${row.short}: manifest mismatch`);
    console.log('textures', JSON.stringify((json.images || []).map((image, i) => {
      const view = json.bufferViews[image.bufferView];
      const bytes = parsed.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
      if (width > (i === 0 ? 512 : 256) || height > 256) throw Error(`${row.short}: texture dimensions exceeded`);
      return { width, height, hash: createHash('sha256').update(bytes).digest('hex').slice(0, 16) };
    })));
    console.log(`${dimensions.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${box.min[1].toFixed(3)}`);
  }
}
