// Bundle-specific inspection: decode original components and audit the built GLBs.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export function readGlb(file) {
  const bytes = readFileSync(file), len = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + len)), bin = bytes.subarray(28 + len);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const cols = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const get = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: cols }, (_, k) => {
      const n = bin[get]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || size * cols) + k * size);
      return a.normalized ? n / (a.componentType === 5121 ? 255 : 65535) : n;
    }));
  }
  return { bytes, json, bin, accessor };
}

export function components(short) {
  const { json, accessor } = readGlb(ORIGINALS + short + '.glb'), result = [];
  for (const prim of json.meshes[0].primitives) {
    const P = accessor(prim.attributes.POSITION), C = accessor(prim.attributes.COLOR_0);
    const N = accessor(prim.attributes.NORMAL), I = prim.indices === undefined ? P.map((_, i) => i) : accessor(prim.indices).flat();
    const parent = P.map((_, i) => i), root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const join = (a, b) => { parent[root(a)] = root(b); }, seen = new Map();
    for (let i = 0; i < P.length; i++) {
      const key = [...P[i], ...C[i]].map(v => v.toFixed(5)).join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < I.length; i += 3) { join(I[i], I[i + 1]); join(I[i], I[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < P.length; i++) { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); }
    for (const indices of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...indices.map(i => P[i][k]))), max = [0, 1, 2].map(k => Math.max(...indices.map(i => P[i][k])));
      result.push({ material: prim.material, color: C[indices[0]], min, max, positions: indices.map(i => P[i]), normals: indices.map(i => N[i]) });
    }
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--final')) {
    const expected = [[11.83, 6.24, 3.41], [7.58, 6.94, 3.54], [12, 4.34, 3.05], [6.6371, 6.84, 4.3383]];
    let sharedImages;
    for (let n = 11; n <= 14; n++) {
      const file = fileURLToPath(new URL(`../../../ew3d-fac-mf-0${n}-v1.glb`, import.meta.url));
      const { json, bin, accessor } = readGlb(file), positions = json.accessors.filter(a => a.type === 'VEC3' && a.min && a.max);
      const points = json.meshes.flatMap(m => m.primitives).reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
      const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
      const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
      let reversedTriangles = 0;
      for (const p of json.meshes[0].primitives) {
        const P = accessor(p.attributes.POSITION), N = accessor(p.attributes.NORMAL), I = accessor(p.indices).flat();
        for (let k = 0; k < I.length; k += 3) {
          const [i, j, l] = I.slice(k, k + 3), u = P[j].map((v, d) => v - P[i][d]), v = P[l].map((x, d) => x - P[i][d]);
          const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
          if (cross.reduce((sum, x, d) => sum + x * (N[i][d] + N[j][d] + N[l][d]), 0) < -1e-8) reversedTriangles++;
        }
      }
      const imageHashes = [], imageSizes = [];
      for (const img of json.images) {
        const v = json.bufferViews[img.bufferView], data = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength), info = await sharp(data).metadata();
        imageHashes.push(createHash('sha256').update(data).digest('hex'));
        imageSizes.push([info.width, info.height]);
      }
      sharedImages ??= imageHashes;
      const sharedTextures = JSON.stringify(sharedImages) === JSON.stringify(imageHashes);
      console.log(JSON.stringify({ short: `fac-mf-0${n}-v1`, kb: +(statSync(file).size / 1024).toFixed(2), points, textures: json.textures?.length || 0, min, max, size, imageSizes, sharedTextures, reversedTriangles }));
      if (points > 10000 || statSync(file).size > 450 * 1024 || (json.textures?.length || 0) > 6) process.exitCode = 1;
      if (size.some((v, k) => Math.abs(v - expected[n - 11][k]) > 1e-6) || min[1] !== 0 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) process.exitCode = 1;
      if (reversedTriangles || !sharedTextures || imageSizes.some(([w, h], i) => w > (i === 0 ? 512 : 256) || h > 256)) process.exitCode = 1;
    }
  } else {
    for (let n = 11; n <= 14; n++) {
      console.log(`MODEL ${n}`);
      components(`fac-mf-0${n}-v1`).forEach((c, i) => console.log(i, c.positions.length, c.material, c.color.map(v => +v.toFixed(3)), 'min', c.min.map(v => +v.toFixed(5)), 'max', c.max.map(v => +v.toFixed(5))));
    }
  }
}
