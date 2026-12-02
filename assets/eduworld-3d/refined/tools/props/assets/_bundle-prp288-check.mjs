import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { source, colorKey } from './_bundle-prp288-source.mjs';

const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp288/list.tsv';
let referenceTextures;
for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
  const [id, short, library, name, w, d, h] = line.split('\t');
  const file = fileURLToPath(new URL('../../../' + library.split('/').pop(), import.meta.url));
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength)), binary = bytes.subarray(28 + jsonLength);
  const primitives = gltf.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
  const min = [0, 1, 2].map(k => Math.min(...primitives.map(p => gltf.accessors[p.attributes.POSITION].min[k])));
  const max = [0, 1, 2].map(k => Math.max(...primitives.map(p => gltf.accessors[p.attributes.POSITION].max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], catalog = [w, d, h].map(Number);
  const dimensions = size.every((v, i) => Math.abs(v - catalog[i]) < 0.000002);
  const centered = Math.abs(min[0] + max[0]) < 0.000002 && Math.abs(min[2] + max[2]) < 0.000002 && Math.abs(min[1]) < 0.000002;
  const textureHashes = gltf.images.map(image => {
    const view = gltf.bufferViews[image.bufferView];
    return createHash('sha256').update(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex');
  });
  referenceTextures ??= textureHashes;
  const reused = textureHashes.every((hash, i) => hash === referenceTextures[i]);
  const materials = new Set(gltf.materials.map(m => colorKey(m.pbrMetallicRoughness.baseColorFactor)));
  const original = source(short);
  const solidColours = original.solids.every(p => {
    const attenuation = p.metallic > 0.3 ? 1 - p.metallic : 1;
    return materials.has(colorKey(p.color.map(v => v * attenuation)));
  });
  const bandColours = original.bands.colors.every(color => materials.has(colorKey(color)));
  const withinBudget = points <= 6000 && bytes.length <= 300000 && (gltf.textures?.length || 0) <= 6;
  const finite = gltf.accessors.every(a => a.count > 0) && gltf.materials.every(m => m.pbrMetallicRoughness.baseColorFactor.every(v => Number.isFinite(v) && v >= 0 && v <= 1));
  const pass = dimensions && centered && reused && solidColours && bandColours && withinBudget && finite;
  console.log(JSON.stringify({ id, name, KB: +(bytes.length / 1024).toFixed(2), bytes: bytes.length, points, textures: gltf.textures.length,
    size: size.map(v => +v.toFixed(6)).join(' x '), catalog: catalog.join(' x '), floor: min[1], centered, originalColours: solidColours && bandColours, sharedTextures: reused, pass }));
  if (!pass) process.exitCode = 1;
}
