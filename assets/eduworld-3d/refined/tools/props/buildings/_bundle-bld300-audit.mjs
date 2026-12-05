import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const refined = fileURLToPath(new URL('../../../', import.meta.url));
const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld300/list.tsv';
const rows = readFileSync(list, 'utf8').trim().split('\n').map(line => line.split('\t'));
let sharedTextures;
for (const [id, short, library, name, width, depth, height] of rows) {
  const bytes = readFileSync(resolve(refined, basename(library)));
  const jsonLength = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binary = bytes.subarray(28 + jsonLength), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let points = 0;
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION], view = gltf.bufferViews[accessor.bufferView];
    points += accessor.count;
    for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
      const value = binary.readFloatLE((view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  const target = [+width, +height, +depth], size = max.map((v, k) => v - min[k]);
  const hashes = (gltf.images || []).map(image => {
    const view = gltf.bufferViews[image.bufferView];
    return createHash('sha256').update(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex');
  });
  const ok = bytes.length <= 450 * 1024 && points <= 10000 && hashes.length <= 6 &&
    size.every((v, k) => Math.abs(v - target[k]) < 1e-5) && Math.abs(min[1]) < 1e-5 &&
    Math.abs(min[0] + max[0]) < 1e-5 && Math.abs(min[2] + max[2]) < 1e-5 &&
    (!sharedTextures || hashes.every((hash, i) => hash === sharedTextures[i]));
  sharedTextures ??= hashes;
  const manifest = JSON.parse(readFileSync(resolve(refined, 'manifest', `building-${short}.json`), 'utf8'));
  if (!manifest[id] || manifest[id].file !== basename(library)) throw Error(`Invalid manifest: ${short}`);
  console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${hashes.length} shared textures; ${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}; floor ${min[1].toFixed(4)}; ${ok ? 'PASS' : 'FAIL'} (${name})`);
  if (!ok) process.exitCode = 1;
}
