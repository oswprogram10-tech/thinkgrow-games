import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp095';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));

export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}

export function readGlb(path) {
  const buffer = readFileSync(path);
  const length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length).toString());
  const bin = buffer.subarray(28 + length);
  return { json, bin, bytes: buffer.length };
}

export function accessorValues(json, bin, index) {
  const a = json.accessors[index], view = json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  const [bytes, method, norm] = types[a.componentType], stride = view.byteStride || bytes * width;
  const start = (view.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
    bin[method](start + i * stride + k * bytes) / (a.normalized ? norm : 1)));
}

const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
});
const point = (m, p) => [0, 1, 2].map(k => m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + m[k + 12]);

function nodeMatrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1,
  ];
}

export function sourceParts(short) {
  const { json, bin } = readGlb(`${ORIGINALS}/${short}.glb`), parts = [];
  function visit(index, parent = identity) {
    const node = json.nodes[index], matrix = multiply(parent, nodeMatrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const accessor = json.accessors[primitive.attributes.POSITION], view = json.bufferViews[accessor.bufferView];
      const offset = (view.byteOffset || 0) + (accessor.byteOffset || 0), stride = view.byteStride || 12;
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], colors = new Map(), runs = [];
      const rawColors = primitive.attributes.COLOR_0 === undefined ? [] : accessorValues(json, bin, primitive.attributes.COLOR_0);
      for (let i = 0; i < accessor.count; i++) {
        const p = point(matrix, [0, 1, 2].map(k => bin.readFloatLE(offset + i * stride + k * 4)));
        p.forEach((v, k) => { min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v); });
        const rgb = (rawColors[i] || [1, 1, 1]).slice(0, 3), key = rgb.map(v => +v.toFixed(5)).join(',');
        if (!colors.has(key)) colors.set(key, { rgb, count: 0, min: [...p], max: [...p] });
        const color = colors.get(key); color.count++;
        p.forEach((v, k) => { color.min[k] = Math.min(color.min[k], v); color.max[k] = Math.max(color.max[k], v); });
        if (runs.at(-1)?.key !== key) runs.push({ key, rgb, count: 0, min: [...p], max: [...p], vertices: [] });
        const run = runs.at(-1); run.count++; run.vertices.push(p);
        p.forEach((v, k) => { run.min[k] = Math.min(run.min[k], v); run.max[k] = Math.max(run.max[k], v); });
      }
      parts.push({ name: node.name || json.meshes[node.mesh].name, material: primitive.material,
        min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v), count: accessor.count, colors: [...colors.values()], runs });
    }
    for (const child of node.children || []) visit(child, matrix);
  }
  for (const index of json.scenes[json.scene || 0].nodes) visit(index);
  return { json, parts };
}

export function sourceElements(short) {
  const { json, parts } = sourceParts(short), elements = [];
  const packing = short.includes('packing-station');
  for (const part of parts) part.runs.forEach((run, ri) => {
    const chunk = !packing ? run.count : part.material === 1 ? 72 : [84, 36, 36, 84, 36][ri];
    for (let first = 0; first < run.count; first += chunk) {
      const vertices = run.vertices.slice(first, first + chunk);
      const min = [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k])));
      const factor = json.materials[part.material].pbrMetallicRoughness.baseColorFactor;
      elements.push({ material: part.material, run: ri, rgb: run.rgb.map((v, k) => v * factor[k]), min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v), count: vertices.length });
    }
  });
  return elements;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows()) {
    const { json, parts } = sourceParts(row.short);
    console.log(`\n${row.short} ${row.name} ${row.w} x ${row.d} x ${row.h}`);
    json.materials.forEach((m, i) => console.log('material', i, m.name, JSON.stringify(m.pbrMetallicRoughness)));
    for (const p of parts) {
      console.log(p.name, `m${p.material}`, 'center', p.center.map(v => +v.toFixed(5)), 'size', p.size.map(v => +v.toFixed(5)));
      for (const c of p.colors) console.log('  color', c.rgb.map(v => +v.toFixed(6)), 'sRGB', c.rgb.map(v => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055))), 'vertices', c.count,
        'min', c.min.map(v => +v.toFixed(5)), 'max', c.max.map(v => +v.toFixed(5)));
      for (const r of p.runs) console.log('  run', r.count, 'rgb', r.rgb.map(v => +v.toFixed(4)), 'min', r.min.map(v => +v.toFixed(5)), 'max', r.max.map(v => +v.toFixed(5)));
    }
    if (row.short.includes('packing-station')) for (const [i, e] of sourceElements(row.short).entries()) console.log('element', i, `m${e.material}/r${e.run}`,
      'center', e.center.map(v => +v.toFixed(5)), 'size', e.size.map(v => +v.toFixed(5)));
  }
}
