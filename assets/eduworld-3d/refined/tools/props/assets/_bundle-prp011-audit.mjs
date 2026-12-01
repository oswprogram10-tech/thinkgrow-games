import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, join } from 'node:path';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = readFileSync(join(scratch, 'oc/runs/prp011/list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t');
  return { id, short, file, name, w: +w, d: +d, h: +h };
});

export function glb(file) {
  const bytes = readFileSync(file);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + length));
  const binary = bytes.subarray(28 + length);
  return { bytes, json, binary };
}

function verifyMesh(json, binary) {
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    const position = json.accessors[p.attributes.POSITION];
    for (const index of Object.values(p.attributes)) {
      const accessor = json.accessors[index];
      if (accessor.count !== position.count) return false;
      if (accessor.componentType !== 5126) continue;
      const view = json.bufferViews[accessor.bufferView];
      const width = { VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
      for (let i = 0; i < accessor.count * width; i++) {
        if (!Number.isFinite(binary.readFloatLE((view.byteOffset || 0) + (accessor.byteOffset || 0) + i * 4))) return false;
      }
    }
    const indices = json.accessors[p.indices], view = json.bufferViews[indices.bufferView];
    const stride = indices.componentType === 5125 ? 4 : 2;
    if (indices.count % 3) return false;
    for (let i = 0; i < indices.count; i++) {
      const offset = (view.byteOffset || 0) + (indices.byteOffset || 0) + i * stride;
      const index = stride === 4 ? binary.readUInt32LE(offset) : binary.readUInt16LE(offset);
      if (index >= position.count) return false;
    }
  }
  return json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
}

if (process.argv.includes('--originals')) {
  for (const row of rows) {
    const { json, binary } = glb(join(scratch, 'refine/orig-bld', row.short + '.glb'));
    console.log('\n' + row.short + ' ' + row.name);
    console.log('materials', json.materials?.map(m => [m.name, m.pbrMetallicRoughness?.baseColorFactor]));
    for (const node of json.nodes) {
      if (node.mesh === undefined) continue;
      for (const p of json.meshes[node.mesh].primitives) {
        const a = json.accessors[p.attributes.POSITION];
        console.log(JSON.stringify({ name: node.name, translation: node.translation, rotation: node.rotation, scale: node.scale, matrix: node.matrix, material: p.material, min: a.min, max: a.max, points: a.count }));
        const view = json.bufferViews[a.bufferView];
        const coords = Array.from({ length: a.count * 3 }, (_, i) => binary.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * 4));
        for (let start = 0; start < a.count; start += 36) {
          const group = coords.slice(start * 3, (start + 36) * 3);
          const min = [0, 1, 2].map(k => Math.min(...group.filter((_, i) => i % 3 === k)));
          const max = [0, 1, 2].map(k => Math.max(...group.filter((_, i) => i % 3 === k)));
          console.log('part', start / 36, 'center', min.map((v, k) => +((v + max[k]) / 2).toFixed(3)), 'size x/y/z', min.map((v, k) => +(max[k] - v).toFixed(3)));
        }
      }
    }
  }
} else {
  let invalid = false;
  const hashes = new Map();
  for (const row of rows) {
    const file = join(root, basename(row.file));
    const { json, binary } = glb(file);
    const accessors = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = accessors.reduce((s, a) => s + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const size = statSync(file).size;
    const imageHashes = (json.images || []).map(image => {
      const view = json.bufferViews[image.bufferView];
      const data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const hash = createHash('sha256').update(data).digest('hex').slice(0, 12);
      hashes.set(hash, (hashes.get(hash) || 0) + 1);
      return hash;
    });
    let validTextures = true;
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const meta = await sharp(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
      validTextures &&= meta.width <= 512 && meta.height <= 512;
    }
    const ok = points <= 10000 && size <= 450 * 1024 && imageHashes.length <= 6 &&
      dims.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 0.00001) &&
      Math.abs(min[1]) < 0.000001 && Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001 &&
      validTextures && verifyMesh(json, binary);
    invalid ||= !ok;
    console.log(`${row.short}: ${(size / 1024).toFixed(1)} KB; ${points} points; ${imageHashes.length} textures; ${dims.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}; ${ok ? 'PASS' : 'FAIL'}`);
  }
  console.log('Shared texture instances:', Object.fromEntries(hashes));
  if (invalid) process.exitCode = 1;
}
