import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const rows = readFileSync(`${ROOT}/oc/runs/bld353/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function inspect(file, detail = false) {
  const data = readFileSync(file), json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
  const bin = 28 + data.readUInt32LE(12);
  function attribute(index, size) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], bytes = { 5121: 1, 5123: 2, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: size }, (_, k) => {
      const offset = bin + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || size * bytes) + k * bytes;
      const value = a.componentType === 5126 ? data.readFloatLE(offset) : a.componentType === 5123 ? data.readUInt16LE(offset) : data.readUInt8(offset);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  }
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  });
  const matrix = node => {
    if (node.matrix) return node.matrix;
    const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
    return [(1 - 2*y*y - 2*z*z)*s[0], (2*x*y + 2*z*w)*s[0], (2*x*z - 2*y*w)*s[0], 0,
      (2*x*y - 2*z*w)*s[1], (1 - 2*x*x - 2*z*z)*s[1], (2*y*z + 2*x*w)*s[1], 0,
      (2*x*z + 2*y*w)*s[2], (2*y*z - 2*x*w)*s[2], (1 - 2*x*x - 2*y*y)*s[2], 0, ...t, 1];
  };
  const parts = [];
  function walk(index, parent) {
    const node = json.nodes[index], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const a = json.accessors[primitive.attributes.POSITION];
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [0, 1, 2].map(k => i & (1 << k) ? a.max[k] : a.min[k]));
      const positions = corners.map(p => [0, 1, 2].map(k => m[12+k] + p.reduce((sum, v, j) => sum + m[j*4+k]*v, 0)));
      const colorRuns = [];
      if (detail && primitive.attributes.COLOR_0 !== undefined) {
        const position = attribute(primitive.attributes.POSITION, 3), colors = attribute(primitive.attributes.COLOR_0, json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3);
        if (process.argv.includes('--pieces') && primitive.material === 0) {
          for (let start = 0; start < position.length; start += 36) {
            const points = position.slice(start, start+36), min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
            if (max[1]-min[1] > 1.2 || max[0]-min[0] > 2) console.log('masonry', { start, min: min.map(v => +v.toFixed(4)), max: max.map(v => +v.toFixed(4)) });
          }
        }
        for (let i = 0; i < position.length; i++) {
          const color = colors[i].map(v => +v.toFixed(5));
          let run = colorRuns.at(-1);
          if (!run || JSON.stringify(run.color) !== JSON.stringify(color)) colorRuns.push(run = { color, n: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
          run.n++;
          for (let k = 0; k < 3; k++) { run.min[k] = Math.min(run.min[k], position[i][k]); run.max[k] = Math.max(run.max[k], position[i][k]); }
        }
        for (const run of colorRuns) for (const key of ['min', 'max']) run[key] = run[key].map(v => +v.toFixed(4));
      }
      parts.push({ name: node.name || json.meshes[node.mesh].name, material: primitive.material, ...(detail ? { colorRuns } : {}),
        min: [0, 1, 2].map(k => Math.min(...positions.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...positions.map(p => p[k]))) });
    }
    for (const child of node.children || []) walk(child, m);
  }
  for (const node of json.scenes[json.scene || 0].nodes) walk(node, identity);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.max[k])));
  const positionAccessors = new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
  return { kb: data.length / 1024, points: [...positionAccessors].reduce((sum, i) => sum + json.accessors[i].count, 0),
    textures: json.textures?.length || 0, min, max, size: [max[0]-min[0], max[2]-min[2], max[1]-min[1]], materials: json.materials, parts };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const final = process.argv.includes('--final');
  for (const row of rows) {
    if (process.argv.includes('--first') && row !== rows[0]) continue;
    const file = final ? `/home/user/thinkgrow-games/assets/eduworld-3d/refined/${row.path.split('/').pop()}` : `${ROOT}/refine/orig-bld/${row.short}.glb`;
    const result = inspect(file, process.argv.includes('--detail'));
    if (final) {
      for (const [i, value] of result.size.entries()) if (Math.abs(value - [row.w, row.d, row.h][i]) > 1e-5) throw Error(`${row.short} size mismatch`);
      if (result.kb > 450 || result.points > 10000 || result.textures > 6 || Math.abs(result.min[1]) > 1e-6) throw Error(`${row.short} budget or floor mismatch`);
      console.log(JSON.stringify({ short: row.short, kb: +result.kb.toFixed(2), points: result.points, textures: result.textures,
        size: result.size.map(v => +v.toFixed(5)), min: result.min, max: result.max }));
    } else {
      console.log(row.short, JSON.stringify({ ...result, parts: result.parts.map(p => ({ ...p, min: p.min.map(v => +v.toFixed(4)), max: p.max.map(v => +v.toFixed(4)) })) }));
    }
  }
}
