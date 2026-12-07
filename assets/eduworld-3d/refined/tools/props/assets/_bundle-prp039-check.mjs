// Bundle-local inspection and strict delivery checks; never writes assets.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp039';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function inspect(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${file}`);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const positionIds = [...new Set(json.meshes.flatMap(mesh => mesh.primitives.map(p => p.attributes.POSITION)))];
  const positions = positionIds.map(i => json.accessors[i]);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  return { json, bytes, kb: statSync(file).size / 1024, points: positions.reduce((n, a) => n + a.count, 0), min, max };
}

if (process.argv.includes('--parts')) {
  for (const row of rows) {
    const { json, bytes } = inspect(resolve(`${run}/../../../refine/orig-bld/${row.short}.glb`));
    const binary = 28 + bytes.readUInt32LE(12);
    const parts = [];
    for (const primitive of json.meshes[0].primitives) {
      const pa = json.accessors[primitive.attributes.POSITION], pv = json.bufferViews[pa.bufferView];
      const ia = json.accessors[primitive.indices], iv = json.bufferViews[ia.bufferView];
      const ps = Array.from({ length: pa.count }, (_, i) => [0, 1, 2].map(k => bytes.readFloatLE(binary + pv.byteOffset + (pa.byteOffset || 0) + i * (pv.byteStride || 12) + k * 4)));
      const parent = ps.map((_, i) => i), seen = new Map();
      const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
      const join = (a, b) => { parent[root(a)] = root(b); };
      ps.forEach((p, i) => { const key = p.map(v => v.toFixed(5)).join(); if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i); });
      const indices = Array.from({ length: ia.count }, (_, i) => ia.componentType === 5125
        ? bytes.readUInt32LE(binary + iv.byteOffset + (ia.byteOffset || 0) + i * 4)
        : bytes.readUInt16LE(binary + iv.byteOffset + (ia.byteOffset || 0) + i * 2));
      for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
      const groups = new Map();
      ps.forEach((p, i) => { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(p); });
      for (const group of groups.values()) {
        const min = [0, 1, 2].map(k => Math.min(...group.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...group.map(p => p[k])));
        parts.push({ material: json.materials[primitive.material]?.name, center: min.map((v, k) => +((v + max[k]) / 2).toFixed(4)), size: min.map((v, k) => +(max[k] - v).toFixed(4)) });
      }
    }
    console.log(JSON.stringify({ name: row.name, parts }));
  }
} else if (process.argv.includes('--originals')) {
  for (const row of rows) {
    const original = `${run}/../../../refine/orig-bld/${row.short}.glb`;
    const { json, points, min, max } = inspect(resolve(original));
    console.log(JSON.stringify({ short: row.short, points, min, max, nodes: json.nodes,
      parts: json.meshes.flatMap(mesh => mesh.primitives.map(p => ({
        material: json.materials[p.material]?.name,
        color: json.materials[p.material]?.pbrMetallicRoughness?.baseColorFactor,
        min: json.accessors[p.attributes.POSITION].min,
        max: json.accessors[p.attributes.POSITION].max,
        points: json.accessors[p.attributes.POSITION].count,
      }))) }));
  }
} else {
  let failed = false;
  let firstTextureHashes;
  let textureSizes;
  for (const row of rows) {
    const { json, bytes, kb, points, min, max } = inspect(`${refined}/${basename(row.path)}`);
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const exact = dims.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 1e-6)
      && Math.abs(min[1]) < 1e-6 && Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
    const textures = json.textures?.length ?? 0;
    const binary = 28 + bytes.readUInt32LE(12);
    const images = (json.images || []).map(image => {
      const view = json.bufferViews[image.bufferView];
      return bytes.subarray(binary + view.byteOffset, binary + view.byteOffset + view.byteLength);
    });
    const hashes = images.map(image => createHash('sha256').update(image).digest('hex'));
    const sizes = await Promise.all(images.map(async image => {
      const { width, height } = await sharp(image).metadata();
      return [width, height];
    }));
    firstTextureHashes ??= hashes;
    textureSizes ??= sizes;
    const shared = hashes.length === firstTextureHashes.length && hashes.every((hash, i) => hash === firstTextureHashes[i]);
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const smallTextures = sizes.every(([w, h]) => w <= 512 && h <= 512);
    const okay = exact && points <= 6000 && kb <= 300 && textures <= 6 && shared && opaque && smallTextures;
    failed ||= !okay;
    console.log(`${okay ? 'PASS' : 'FAIL'} ${row.name} | ${kb.toFixed(1)} KB | ${points} points | ${textures} textures | ${dims.map(v => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(4)} | centred=${exact}`);
  }
  console.log(`Shared texture bytes verified across all six GLBs: ${textureSizes.map(([w, h]) => `${w}x${h}`).join(', ')}; all materials opaque.`);
  if (failed) process.exitCode = 1;
}
