import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp120';
export const REVIEW = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function readGlb(path) {
  const data = readFileSync(path), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString('utf8'));
  const bin = data.subarray(28 + length);
  return { data, json, bin };
}

export const readOriginal = (row) => readGlb(join(REVIEW, 'orig-bld', row.short + '.glb'));
export const sourceColours = (row) => readOriginal(row).json.materials.map((m) => ({
  name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1],
}));

export function readAccessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [bytes, method, divisor] = {
    5126: [4, 'readFloatLE', 1], 5123: [2, 'readUInt16LE', 65535], 5121: [1, 'readUInt8', 255],
    5125: [4, 'readUInt32LE', 4294967295],
  }[a.componentType];
  const offset = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || bytes * components;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) =>
    glb.bin[method](offset + i * stride + k * bytes) / (a.normalized ? divisor : 1)));
}

export function colourGroups(row) {
  const glb = readOriginal(row), groups = new Map();
  for (const mesh of glb.json.meshes) for (const p of mesh.primitives) {
    const positions = readAccessor(glb, p.attributes.POSITION);
    const colors = p.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1, 1]) : readAccessor(glb, p.attributes.COLOR_0);
    const factor = glb.json.materials[p.material].pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    colors.forEach((c, i) => {
      const rgb = c.slice(0, 3).map((v, k) => v * factor[k]), key = rgb.map((v) => v.toFixed(5)).join(',');
      if (!groups.has(key)) groups.set(key, { color: [...rgb, 1], count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
      const g = groups.get(key); g.count++;
      positions[i].forEach((v, k) => { g.min[k] = Math.min(g.min[k], v); g.max[k] = Math.max(g.max[k], v); });
    });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

function components(row) {
  const glb = readOriginal(row);
  console.log('\n' + row.short);
  for (const mesh of glb.json.meshes) for (const p of mesh.primitives) {
    const pos = readAccessor(glb, p.attributes.POSITION), col = readAccessor(glb, p.attributes.COLOR_0);
    const ids = p.indices === undefined ? pos.map((_, i) => i) : readAccessor(glb, p.indices).flat();
    const parents = pos.map((_, i) => i), keys = new Map();
    const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const union = (a, b) => { parents[root(a)] = root(b); };
    pos.forEach((v, i) => {
      const key = v.map((x) => x.toFixed(5)).join(',') + '/' + col[i].join(',');
      if (keys.has(key)) union(i, keys.get(key)); else keys.set(key, i);
    });
    for (let i = 0; i < ids.length; i += 3) { union(ids[i], ids[i + 1]); union(ids[i], ids[i + 2]); }
    const groups = new Map();
    pos.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(v); });
    for (const vs of groups.values()) {
      const min = [0, 1, 2].map((k) => Math.min(...vs.map((v) => v[k]))), max = [0, 1, 2].map((k) => Math.max(...vs.map((v) => v[k])));
      console.log(glb.json.materials[p.material].name, vs.length, min.map((v) => +v.toFixed(5)), max.map((v) => +v.toFixed(5)));
      if (row.short === 'theme-culturalreplica-002' && vs.length === 48) console.log('blade', [...new Set(vs.map((v) => v.map((n) => +n.toFixed(5)).join(',')))]);
    }
  }
}

function inspectOriginal(row) {
  const { json, data } = readOriginal(row);
  console.log('\n' + row.short + ' ' + row.name + ` (${data.length} bytes)`);
  console.log('materials', JSON.stringify(sourceColours(row)));
  console.log('nodes', JSON.stringify(json.nodes));
  console.log('vertex colours', JSON.stringify(colourGroups(row)));
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    const a = json.accessors[p.attributes.POSITION];
    console.log('part', json.materials[p.material]?.name, 'points', a.count, 'min', a.min, 'max', a.max);
  }
}

function audit(row) {
  const { json, data } = readGlb(join(REFINED, basename(row.path)));
  const accessors = json.meshes.flatMap((m) => m.primitives.map((p) => json.accessors[p.attributes.POSITION]));
  const points = accessors.reduce((n, a) => n + a.count, 0);
  const min = [0, 1, 2].map((k) => Math.min(...accessors.map((a) => a.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...accessors.map((a) => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const target = [row.w, row.d, row.h];
  const exact = size.every((s, k) => Math.abs(s - target[k]) < 1e-6);
  const centered = Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
  const textures = json.textures?.length || 0;
  const ok = points <= 6000 && data.length <= 300000 && textures <= 6 && exact && centered && Math.abs(min[1]) < 1e-7;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${row.short}: ${(data.length / 1024).toFixed(1)} KB (${data.length} bytes), ${points} points, ${textures} textures; ` +
    `${size.map((s) => s.toFixed(4)).join(' x ')} (catalog ${target.join(' x ')}), floor at ${min[1].toFixed(6)}, centred ${centered}`);
  return ok;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--audit')) {
    const checks = rows.map(audit);
    if (checks.some((ok) => !ok)) process.exitCode = 1;
  } else if (process.argv.includes('--components')) rows.forEach(components);
  else rows.forEach(inspectOriginal);
}
