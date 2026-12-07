import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, REFINED, readGlb, original, bounds } from './_bundle-prp352-source.mjs';

const rows = readFileSync(`${ROOT}/oc/runs/prp352/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t'); return { id, short, file, name, w: +w, d: +d, h: +h };
});
let sharedAtlas;
for (const row of rows) {
  const file = `${REFINED}/${basename(row.file)}`, glb = readGlb(file), { json, accessor, bytes } = glb;
  const source = original(row.short), primitives = json.meshes.flatMap(m => m.primitives);
  const positions = primitives.flatMap(p => accessor(p.attributes.POSITION)), extent = bounds(positions);
  const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
  const errors = [], textures = json.textures?.length || 0;
  const scale = [row.w / source.bounds.size[0], row.h / source.bounds.size[1], row.d / source.bounds.size[2]];
  const expected = [row.w, row.h, row.d];
  if (points > 6000) errors.push(`points ${points} > 6000`);
  if (bytes.length > 300000) errors.push(`bytes ${bytes.length} > 300000`);
  if (textures > 6) errors.push(`textures ${textures} > 6`);
  if (Math.abs(extent.min[1]) > 1e-7) errors.push(`floor ${extent.min[1]}`);
  for (let k = 0; k < 3; k++) if (Math.abs(extent.size[k] - expected[k]) > 2e-7) errors.push(`axis ${k} size ${extent.size[k]} != ${expected[k]}`);
  if (Math.abs(extent.center[0]) > 1e-7 || Math.abs(extent.center[2]) > 1e-7) errors.push('not centred');
  // Verify that every original component's own palette value is retained.
  for (const p of source.parts) {
    const pbr = source.json.materials[p.material].pbrMetallicRoughness;
    const metal = pbr.metallicFactor || 0, factor = pbr.baseColorFactor || [1, 1, 1, 1];
    const color = p.color.map((v, k) => v * factor[k] * (metal > 0.3 ? 1 - metal : 1));
    if (!json.materials.some(m => color.every((v, k) => Math.abs(v - m.pbrMetallicRoughness.baseColorFactor[k]) < 1e-7))) errors.push(`missing original colour for part ${p.index}`);
  }
  // All lesson bars and solar strips must preserve every authored point, including thickness.
  const exactIndices = row.short.endsWith('002') ? source.parts.slice(15).map(p => p.index) : [3, 5, 10, 11, 12, 13, 14, 15, 16, 17];
  const quantize = p => p.map(v => Math.round(v * 1e6)).join(',');
  let preserved = 0;
  for (const index of exactIndices) {
    const p = source.parts[index], pbr = source.json.materials[p.material].pbrMetallicRoughness;
    const factor = pbr.baseColorFactor || [1, 1, 1, 1], metal = pbr.metallicFactor || 0;
    const color = p.color.map((v, k) => v * factor[k] * (metal > 0.3 ? 1 - metal : 1));
    const candidates = primitives.filter(primitive => color.every((v, k) => Math.abs(v - json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor[k]) < 1e-7)).flatMap(primitive => accessor(primitive.attributes.POSITION));
    for (let i = 0; i < p.positions.length; i += 3) {
      const expectedPoint = [0, 1, 2].map(k => (p.positions[i + k] - (k === 1 ? source.bounds.min[1] : source.bounds.center[k])) * scale[k]);
      let found = false;
      for (let j = 0; j < candidates.length; j += 3) if ([0, 1, 2].every(k => Math.abs(candidates[j + k] - expectedPoint[k]) < 1e-7)) { found = true; break; }
      if (!found) { errors.push(`changed original geometry in part ${index}, point ${quantize(expectedPoint)}`); break; }
    }
    preserved++;
  }
  const labels = json.materials.find(m => m.name === 'Shared Korean instrument labels');
  if (!labels?.pbrMetallicRoughness?.baseColorTexture) errors.push('missing native label texture');
  const imageDimensions = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView], start = 28 + bytes.readUInt32LE(12) + (view.byteOffset || 0), data = bytes.subarray(start, start + view.byteLength);
    const dimensions = [data.readUInt32BE(16), data.readUInt32BE(20)]; imageDimensions.push(dimensions);
    if (dimensions.some(v => v > 512)) errors.push('oversized texture');
    const hash = createHash('sha256').update(data).digest('hex');
    if (sharedAtlas && hash !== sharedAtlas) errors.push('label atlas is not shared across variants');
    sharedAtlas = hash;
  }
  const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/asset-${row.short}.json`, 'utf8'))[row.id];
  if (manifest?.file !== basename(file) || manifest?.path !== row.file || !manifest?.refines) errors.push('incorrect build manifest');
  const result = { short: row.short, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textures, imageDimensions, size: extent.size.map(v => +v.toFixed(7)), sizeOrder: 'w,h,d', floor: extent.min[1], centerXZ: [extent.center[0], extent.center[2]], exactSourceComponents: preserved, errors };
  console.log(JSON.stringify(result, null, 2));
  if (errors.length) process.exitCode = 1;
}
