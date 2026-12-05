import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const sizes = [[4.6, 3.89, 2.46], [6.3, 5.3, 2.43], [4.6, 3.89, 4.42], [5.17, 4.125, 2.83]];
const round = v => +v.toFixed(4);
function glb(path) {
  const b = readFileSync(path), length = b.readUInt32LE(12);
  return { json: JSON.parse(b.subarray(20, 20 + length).toString()), bin: b.subarray(28 + length), bytes: b.length };
}
function accessor(g, index) {
  const a = g.json.accessors[index], v = g.json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const stride = v.byteStride || n * bytes, out = [];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * bytes;
    const value = a.componentType === 5126 ? g.bin.readFloatLE(offset) : a.componentType === 5121 ? g.bin.readUInt8(offset) : a.componentType === 5123 ? g.bin.readUInt16LE(offset) : g.bin.readUInt32LE(offset);
    out.push(a.normalized ? value / (2 ** (8 * bytes) - 1) : value);
  }
  return out;
}
function transform(p, n) {
  if (n.matrix) return [0, 1, 2].map(k => n.matrix[k] * p[0] + n.matrix[k + 4] * p[1] + n.matrix[k + 8] * p[2] + n.matrix[k + 12]);
  const s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0], [qx, qy, qz, qw] = n.rotation || [0, 0, 0, 1];
  const [x, y, z] = p.map((v, k) => v * s[k]), tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  return [x + qw * tx + qy * tz - qz * ty + t[0], y + qw * ty + qz * tx - qx * tz + t[1], z + qw * tz + qx * ty - qy * tx + t[2]];
}
for (let kind = 1; kind <= 4; kind++) {
  const short = `bld-res-rural-dry-00${kind}-v1`, original = process.argv.includes('--source');
  const file = join(original ? source : refined, `${original ? '' : 'ew3d-'}${short}.glb`), g = glb(file);
  const all = [], parts = [];
  function visit(ni, ancestors = []) {
    const n = g.json.nodes[ni], chain = [n, ...ancestors];
    if (n.mesh !== undefined) for (const p of g.json.meshes[n.mesh].primitives) {
      const P = accessor(g, p.attributes.POSITION), points = [];
      for (let i = 0; i < P.length; i += 3) points.push(chain.reduce((v, node) => transform(v, node), P.slice(i, i + 3)));
      all.push(...points);
      const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
      parts.push({ name: n.name, material: p.material, min: min.map(round), max: max.map(round), center: min.map((v, k) => round((v + max[k]) / 2)), size: min.map((v, k) => round(max[k] - v)) });
      if (original && process.argv.includes('--pieces')) {
        const colors = accessor(g, p.attributes.COLOR_0), components = g.json.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
        const indices = accessor(g, p.indices), pieces = [];
        let start = 0, hi = -1;
        for (let i = 0; i < indices.length; i += 3) {
          const tri = indices.slice(i, i + 3), lo = Math.min(...tri);
          if (i > 0 && lo > hi) { pieces.push([start, hi + 1]); start = lo; }
          hi = Math.max(hi, ...tri);
        }
        pieces.push([start, hi + 1]);
        // The source emits faces sequentially; merge six consecutive rectangular faces sharing one colour.
        const runs = [];
        for (let i = 0; i < points.length; i++) {
          const c = colors.slice(i * components, i * components + 3).map(round), key = c.join(',');
          if (runs.at(-1)?.key === key) runs.at(-1).points.push(points[i]);
          else runs.push({ key, points: [points[i]] });
        }
        console.log(`PIECES ${kind} material ${p.material}`);
        for (const r of runs) {
          const min = [0, 1, 2].map(k => Math.min(...r.points.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...r.points.map(p => p[k])));
          console.log(JSON.stringify({ color: r.key, count: r.points.length, center: min.map((v, k) => round((v + max[k]) / 2)), size: min.map((v, k) => round(max[k] - v)) }));
          if (process.argv.includes('--boxes') && r.points.length % 36 === 0) for (let i = 0; i < r.points.length; i += 36) {
            const ps = r.points.slice(i, i + 36), a = [0, 1, 2].map(k => Math.min(...ps.map(p => p[k]))), b = [0, 1, 2].map(k => Math.max(...ps.map(p => p[k])));
            console.log('BOX', JSON.stringify({ c: a.map((v, k) => round((v + b[k]) / 2)), s: a.map((v, k) => round(b[k] - v)) }));
          }
        }
      }
    }
    for (const child of n.children || []) visit(child, chain);
  }
  for (const n of g.json.scenes[g.json.scene || 0].nodes) visit(n);
  const min = [0, 1, 2].map(k => Math.min(...all.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...all.map(p => p[k])));
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], catalog = sizes[kind - 1];
  const positionAccessors = new Set(g.json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
  const points = [...positionAccessors].reduce((s, a) => s + g.json.accessors[a].count, 0);
  console.log(JSON.stringify({ file: basename(file), KB: round(g.bytes / 1024), points, textures: g.json.textures?.length || 0, size: `${got.map(v => v.toFixed(3)).join(' x ')} (catalog ${catalog.join(' x ')}), floor at ${min[1].toFixed(3)}`, min: min.map(round), max: max.map(round) }));
  if (original) {
    console.log('MATERIALS', JSON.stringify(g.json.materials));
    for (const p of parts) console.log(JSON.stringify(p));
  } else {
    if (points > 10000 || g.bytes > 450 * 1024 || (g.json.textures?.length || 0) > 6) throw Error(`Budget exceeded: ${short}`);
    if (got.some((v, k) => Math.abs(v - catalog[k]) > 0.00001) || Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw Error(`Exact bounds failed: ${short}`);
  }
}
