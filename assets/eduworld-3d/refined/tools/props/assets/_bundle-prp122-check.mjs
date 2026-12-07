// Read-only checks for this bundle's exact bounds, original colours and hard limits.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { basename, resolve } from 'node:path';
import { SOURCE } from './_bundle-prp122-materials.mjs';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp122';
export const REFINE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export const ROWS = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function glb(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType], fn = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const n = binary[fn]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || size * width) + k * size);
      return n / (a.normalized ? size === 1 ? 255 : 65535 : 1);
    }));
  }
  return { bytes, json, binary, accessor };
}

export function check() {
  const textureUsers = new Map();
  for (const row of ROWS) {
    const out = glb(resolve(ROOT, basename(row.path))), original = glb(`${REFINE}/orig-bld/${row.short}.glb`);
    const { json } = out, indices = new Set(json.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
    const points = [...indices].reduce((n, i) => n + json.accessors[i].count, 0);
    const positions = [...indices].flatMap((i) => out.accessor(i));
    const min = [0, 1, 2].map((k) => Math.min(...positions.map((p) => p[k]))), max = [0, 1, 2].map((k) => Math.max(...positions.map((p) => p[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], goal = [row.w, row.d, row.h];
    const textures = json.textures?.length || 0;
    if (points > 6000 || out.bytes.length > 300000 || textures > 6) throw Error(`${row.short} budget failure: ${points} points, ${out.bytes.length} bytes, ${textures} textures`);
    if (size.some((n, k) => Math.abs(n - goal[k]) > 0.000001) || Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw Error(`${row.short} bounds failure`);
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      const pos = out.accessor(p.attributes.POSITION), normals = out.accessor(p.attributes.NORMAL), uv = out.accessor(p.attributes.TEXCOORD_0), vertexColors = out.accessor(p.attributes.COLOR_0);
      if (pos.length !== normals.length || pos.length !== uv.length || pos.length !== vertexColors.length || [...pos, ...normals, ...uv, ...vertexColors].some((v) => v.some((n) => !Number.isFinite(n)))) throw Error(`${row.short} invalid vertex attributes`);
      if (out.accessor(p.indices).some(([n]) => n < 0 || n >= pos.length)) throw Error(`${row.short} invalid triangle indices`);
    }
    const manifest = JSON.parse(readFileSync(`${ROOT}/manifest/asset-${row.short}.json`, 'utf8'))[row.id];
    if (manifest?.file !== basename(row.path) || manifest?.path !== row.path || !manifest?.refines) throw Error(`${row.short} manifest mismatch`);
    if (json.materials.some((m) => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`${row.short} transparency unsupported`);
    const colors = original.json.meshes.flatMap((m) => m.primitives.flatMap((p) => original.accessor(p.attributes.COLOR_0).map((c) => c.slice(0, 3).map((v, k) => v * (original.json.materials[p.material].pbrMetallicRoughness.baseColorFactor[k] ?? 1)))));
    for (const [part, rgb] of Object.entries(SOURCE[row.short])) {
      const material = json.materials.find((m) => m.name === part), actual = material?.pbrMetallicRoughness.baseColorFactor;
      if (!actual || actual.some((v, k) => k < 3 && Math.abs(v - rgb[k]) > 1e-7) || !colors.some((c) => c.every((v, k) => Math.abs(v - rgb[k]) < 1e-6))) throw Error(`${row.short}/${part}: original colour mismatch`);
    }
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView], data = out.binary.subarray(view.byteOffset, view.byteOffset + view.byteLength), hash = createHash('sha256').update(data).digest('hex');
      if (!textureUsers.has(hash)) textureUsers.set(hash, []);
      textureUsers.get(hash).push(row.short);
    }
    console.log(`${row.short}: ${(out.bytes.length / 1024).toFixed(1)} KB (${out.bytes.length} bytes); ${points} points; ${textures} textures; ${size.map((n) => n.toFixed(4)).join(' x ')} (catalog ${goal.join(' x ')}), floor at ${min[1].toFixed(4)}; original colours PASS`);
  }
  console.log(`Texture reuse: ${[...textureUsers.values()].filter((v) => v.length > 1).length} shared images; all budgets and exact centred bounds PASS.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) check();
