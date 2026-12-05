import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld371';
export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h, entrance] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  });
}
export function readGlb(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  return { json: JSON.parse(bytes.toString('utf8', 20, 20 + length)), bin: bytes.subarray(28 + length) };
}
function attribute(glb, index) {
  const a = glb.json.accessors[index], v = glb.json.bufferViews[a.bufferView];
  const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const get = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const divisor = a.normalized ? { 5121: 255, 5123: 65535 }[a.componentType] || 1 : 1;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) => glb.bin[get]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || bytes * count) + k * bytes) / divisor));
}
function components(glb, p) {
  const pos = attribute(glb, p.attributes.POSITION), color = p.attributes.COLOR_0 === undefined ? pos.map(() => [1, 1, 1]) : attribute(glb, p.attributes.COLOR_0);
  const indices = p.indices === undefined ? pos.map((_, i) => i) : attribute(glb, p.indices).flat();
  const groups = [], seen = new Map(), parents = [];
  const root = n => parents[n] === n ? n : (parents[n] = root(parents[n]));
  for (let i = 0; i < indices.length; i += 3) {
    const n = i / 3; parents[n] = n;
    for (const idx of indices.slice(i, i + 3)) {
      const key = [...pos[idx], ...color[idx]].map(v => v.toFixed(4)).join(',');
      if (seen.has(key)) parents[root(n)] = root(seen.get(key));
      else seen.set(key, n);
    }
  }
  const byRoot = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const r = root(i / 3);
    if (!byRoot.has(r)) byRoot.set(r, []);
    byRoot.get(r).push(...indices.slice(i, i + 3));
  }
  for (const ids of byRoot.values()) groups.push({
    count: ids.length, color: color[ids[0]].map(v => +v.toFixed(3)),
    min: [0, 1, 2].map(k => +Math.min(...ids.map(i => pos[i][k])).toFixed(4)),
    max: [0, 1, 2].map(k => +Math.max(...ids.map(i => pos[i][k])).toFixed(4)),
  });
  return groups;
}
function inspect(row, profileOnly = false) {
  const glb = readGlb(`${SOURCE}/orig-bld/${row.short}.glb`), { json: j } = glb;
  const round = a => a.map(n => +n.toFixed(4));
  console.log(`\n${row.short} ${row.w} x ${row.d} x ${row.h}`);
  if (!profileOnly) console.log('materials', JSON.stringify(j.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode }))));
  for (const [i, node] of j.nodes.entries()) {
    if (node.mesh === undefined) { console.log('group', i, JSON.stringify(node)); continue; }
    if (!profileOnly) console.log('node', i, node.name, JSON.stringify({ t: node.translation, s: node.scale, r: node.rotation, matrix: node.matrix }));
    for (const p of j.meshes[node.mesh].primitives) {
      const a = j.accessors[p.attributes.POSITION];
      if (!profileOnly) console.log(JSON.stringify({ mat: p.material, count: a.count, min: round(a.min), max: round(a.max) }));
      if (!profileOnly) console.log(JSON.stringify(components(glb, p)));
      if (p.material === 1 && row.short.includes('-b-')) {
        const points = attribute(glb, p.attributes.POSITION), colors = attribute(glb, p.attributes.COLOR_0);
        const profile = points.filter((v, i) => v[1] >= 3 && v[1] < 4.15 && Math.abs(v[0] - (-row.w / 2 + 0.4)) < 0.001 && colors[i][0] < 0.13);
        console.log('B roof left profile', JSON.stringify([...new Map(profile.map(v => [round(v).join(','), round(v)])).values()].sort((a, b) => a[2] - b[2] || a[1] - b[1])));
      }
    }
  }
}
async function audit(row) {
  const path = `${REFINED}/${basename(row.path)}`, glb = readGlb(path), { json: j } = glb;
  const primitives = j.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
  const positions = primitives.flatMap(p => attribute(glb, p.attributes.POSITION));
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], kb = statSync(path).size / 1024;
  const sharp = (await import('sharp')).default;
  const textureSizes = [];
  for (const image of j.images || []) {
    const v = j.bufferViews[image.bufferView], metadata = await sharp(glb.bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)).metadata();
    textureSizes.push([metadata.width, metadata.height]);
  }
  const textureOK = textureSizes.every(([w, h], i) => w <= (i === 0 ? 512 : 256) && h <= 256);
  const finite = positions.every(p => p.every(Number.isFinite));
  const ok = finite && textureOK && points <= 10000 && kb <= 450 && (j.textures?.length || 0) <= 6 && size.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 0.0001) && Math.abs(min[1]) < 0.0001 && Math.abs(min[0] + max[0]) < 0.0001 && Math.abs(min[2] + max[2]) < 0.0001;
  console.log(JSON.stringify({ short: row.short, kb: +kb.toFixed(2), points, textures: j.textures?.length || 0, textureSizes, min, max, size, ok }));
  if (!ok) process.exitCode = 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2] || 'audit';
  if (mode === 'inspect') rows().forEach(row => inspect(row));
  else if (mode === 'profile') rows().filter(row => row.short.includes('-b-')).forEach(row => inspect(row, true));
  else if (mode === 'render') {
    const { spawnSync } = await import('node:child_process');
    const args = rows().flatMap(row => [
      `${row.name} 원본@18.8@2.38=orig-bld/${row.short}.glb`,
      `${row.name} 개선@18.8@2.38=${REFINED}/${basename(row.path)}`,
    ]);
    const result = spawnSync(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...args], { cwd: SOURCE, stdio: 'inherit' });
    process.exitCode = result.status ?? 1;
  } else for (const row of rows()) await audit(row);
}
