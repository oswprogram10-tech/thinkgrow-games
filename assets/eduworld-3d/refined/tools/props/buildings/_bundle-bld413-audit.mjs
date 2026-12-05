import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const R = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/bld413`;
export const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function glb(path) {
  const data = readFileSync(path), n = data.readUInt32LE(12);
  const json = JSON.parse(data.toString('utf8', 20, 20 + n));
  const bin = data.subarray(28 + n);
  return { data, json, bin };
}

export function accessor(g, index) {
  const a = g.json.accessors[index], v = g.json.bufferViews[a.bufferView];
  const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const get = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, j) =>
    g.bin[get]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || count * bytes) + j * bytes)));
}

function original(row) {
  const g = glb(`${scratch}/refine/orig-bld/${row.short}.glb`);
  console.log(`\n${row.short}: ${g.json.nodes.length} nodes, ${g.json.meshes.length} meshes`);
  console.log('MATERIALS', JSON.stringify(g.json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode }))));
  for (const [i, node] of g.json.nodes.entries()) {
    if (node.mesh === undefined) continue;
    console.log(JSON.stringify({ i, ...node, primitives: g.json.meshes[node.mesh].primitives.map(p => {
      const a = g.json.accessors[p.attributes.POSITION];
      return { material: p.material, count: a.count, min: a.min, max: a.max };
    }) }));
  }
  if (!process.argv.includes('--parts')) return;
  for (const p of g.json.meshes[0].primitives) {
    const positions = accessor(g, p.attributes.POSITION);
    const colors = accessor(g, p.attributes.COLOR_0);
    const indices = p.indices === undefined ? positions.map((_, i) => i) : accessor(g, p.indices).flat();
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const triangle = indices.slice(i, i + 3), key = colors[triangle[0]].map(v => +v.toFixed(4)).join(',');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(triangle);
    }
    for (const [color, tris] of groups) {
      const components = [];
      for (const tri of tris) {
        const verts = tri.map(i => positions[i].map(v => +v.toFixed(5)).join(','));
        const touch = components.filter(c => verts.some(v => c.keys.has(v)));
        let c = touch[0];
        if (!c) { c = { keys: new Set(), indices: [] }; components.push(c); }
        for (const other of touch.slice(1)) {
          other.keys.forEach(v => c.keys.add(v)); c.indices.push(...other.indices);
          components.splice(components.indexOf(other), 1);
        }
        verts.forEach(v => c.keys.add(v)); c.indices.push(...tri);
      }
      console.log('COLOR', color, 'PARTS', JSON.stringify(components.map(c => {
        const vertices = [...c.keys].map(v => v.split(',').map(Number));
        const min = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k])));
        const max = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
        return { min, max, ...(vertices.length !== 8 ? { vertices } : {}) };
      })));
    }
  }
}

function final(row) {
  const g = glb(`${R}/${row.path.split('/').at(-1)}`);
  const ps = g.json.meshes.flatMap(m => m.primitives);
  const points = ps.reduce((sum, p) => sum + g.json.accessors[p.attributes.POSITION].count, 0);
  const vertices = ps.flatMap(p => accessor(g, p.attributes.POSITION));
  const lo = [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k])));
  const hi = [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k])));
  const size = [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]];
  const expected = [row.w, row.d, row.h];
  const manifest = JSON.parse(readFileSync(`${R}/manifest/building-${row.short}.json`, 'utf8'));
  const textures = (g.json.images || []).map(image => {
    const view = g.json.bufferViews[image.bufferView];
    const data = g.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), sha256: createHash('sha256').update(data).digest('hex') };
  });
  const normalsOK = ps.every(p => accessor(g, p.attributes.NORMAL).every(n => Math.abs(Math.hypot(...n) - 1) < .0001));
  const ok = points <= 10000 && g.data.length <= 450 * 1024 && (g.json.images?.length || 0) <= 6
    && size.every((v, i) => Math.abs(v - expected[i]) < 0.00002) && Math.abs(lo[1]) < 0.00001
    && Math.abs(lo[0] + hi[0]) < 0.00002 && Math.abs(lo[2] + hi[2]) < 0.00002
    && vertices.every(p => p.every(Number.isFinite)) && normalsOK
    && textures.every(t => t.width <= 512 && t.height <= 256)
    && manifest[row.id]?.file === row.path.split('/').at(-1);
  console.log(JSON.stringify({ short: row.short, KB: +(g.data.length / 1024).toFixed(1), points,
    textures, normalsOK, min: lo, max: hi, size, expected, ok }));
  if (!ok) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  if (mode === 'original') rows.forEach(original);
  else if (mode === 'final') rows.forEach(final);
  else if (mode === 'render') {
    const args = rows.flatMap(r => [`${r.name} 원본@10@1.65=orig-bld/${r.short}.glb`, `${r.name} 개선@10@1.65=${R}/${r.path.split('/').at(-1)}`]);
    const result = spawnSync(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...args], { cwd: `${scratch}/refine`, stdio: 'inherit' });
    process.exitCode = result.status ?? 1;
  } else throw new Error('Use original, final or render');
}
