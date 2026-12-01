// Read-only geometry audit and sequential comparison renderer for bundle prp043.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${ROOT}/oc/runs/prp043`;
const REF = resolve(import.meta.dirname, '../../..');
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const original = process.argv.includes('--original');
if (process.argv.includes('--render')) {
  const args = [`${ROOT}/refine/ev.cjs`, `${RUN}/cmp.png`];
  for (const r of rows) {
    args.push(`${r.name} 원본@2.9@0.7=orig-bld/${r.short}.glb`);
    args.push(`${r.name} 개선@2.9@0.7=${REF}/${basename(r.path)}`);
  }
  const result = spawnSync(process.execPath, args, { cwd: `${ROOT}/refine`, stdio: 'inherit' });
  process.exit(result.status ?? 1);
}

let invalid = false;
for (const r of rows) {
  const path = original ? `${ROOT}/refine/orig-bld/${r.short}.glb` : `${REF}/${basename(r.path)}`;
  const data = readFileSync(path);
  const jsonLength = data.readUInt32LE(12);
  const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const bin = data.subarray(20 + jsonLength + 8);
  const positionIds = new Set(gltf.meshes.flatMap(mesh => mesh.primitives.map(p => p.attributes.POSITION)));
  const points = [...positionIds].reduce((n, a) => n + gltf.accessors[a].count, 0);
  const mins = [Infinity, Infinity, Infinity], maxs = mins.map(() => -Infinity);
  let finite = true;
  for (const a of positionIds) {
    const ac = gltf.accessors[a], view = gltf.bufferViews[ac.bufferView];
    if (ac.componentType !== 5126) throw new Error('Expected float POSITION data');
    const stride = view.byteStride ?? 12, start = (view.byteOffset ?? 0) + (ac.byteOffset ?? 0);
    for (let i = 0; i < ac.count; i++) for (let k = 0; k < 3; k++) {
      const value = bin.readFloatLE(start + i * stride + k * 4);
      finite &&= Number.isFinite(value);
      mins[k] = Math.min(mins[k], value);
      maxs[k] = Math.max(maxs[k], value);
    }
  }
  const got = [maxs[0] - mins[0], maxs[2] - mins[2], maxs[1] - mins[1]];
  const centered = Math.abs(mins[0] + maxs[0]) < 1e-6 && Math.abs(mins[2] + maxs[2]) < 1e-6;
  const exact = got.every((v, k) => Math.abs(v - [r.w, r.d, r.h][k]) < 1e-6) && Math.abs(mins[1]) < 1e-6;
  const textureCount = gltf.textures?.length ?? 0;
  const imageBuffers = (gltf.images ?? []).map(image => {
    const view = gltf.bufferViews[image.bufferView];
    return bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  });
  const textureSizes = [];
  for (const data of imageBuffers) {
    const { width, height } = await sharp(data).metadata();
    textureSizes.push([width, height]);
  }
  const opaque = gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
  const texturesFit = textureSizes.every(([w, h]) => w <= 512 && h <= 512);
  const bytes = statSync(path).size;
  const ok = original || (points <= 6000 && bytes <= 300000 && textureCount <= 6 && exact && centered && finite && opaque && texturesFit);
  invalid ||= !ok;
  console.log(JSON.stringify({ short: r.short, bytes, KB: +(bytes / 1024).toFixed(2), points, textures: textureCount,
    size: got.map(v => +v.toFixed(7)), min: mins, max: maxs, exact, centered, finite, opaque, textureSizes, ok,
    sizeLine: `${got.map(v => v.toFixed(3)).join(' x ')} (catalog ${r.w} x ${r.d} x ${r.h}), floor at ${mins[1].toFixed(3)}`,
    textureHashes: imageBuffers.map(data => createHash('sha256').update(data).digest('hex').slice(0, 12)) }));
  if (original) {
    console.log(JSON.stringify({ nodes: gltf.nodes, materials: gltf.materials,
      meshes: gltf.meshes.map(mesh => ({ name: mesh.name, primitives: mesh.primitives.map(p => ({ material: p.material,
        count: gltf.accessors[p.attributes.POSITION].count, min: gltf.accessors[p.attributes.POSITION].min,
        max: gltf.accessors[p.attributes.POSITION].max })) })) }));
    if (r.short.includes('podium')) {
      const a = gltf.accessors[[...positionIds][0]], view = gltf.bufferViews[a.bufferView];
      const stride = view.byteStride ?? 12, start = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
      const points = Array.from({ length: a.count }, (_, i) => [0, 1, 2].map(k => bin.readFloatLE(start + i * stride + k * 4)));
      console.log(JSON.stringify({ short: r.short,
        yLevels: [...new Set(points.map(p => +p[1].toFixed(5)))].sort((a, b) => a - b),
        zLevels: [...new Set(points.map(p => +p[2].toFixed(5)))].sort((a, b) => a - b),
        topYZ: [...new Set(points.filter(p => p[1] > 1).map(p => `${p[1].toFixed(5)},${p[2].toFixed(5)}`))] }));
    }
  }
}
process.exit(invalid ? 1 : 0);
