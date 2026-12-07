// Bundle-only readback: hard file budgets, source colours and lesson geometry.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import make from './_bundle-prp306.mjs';
import { original, glb } from './_bundle-prp306-source.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';

const dimensions = p => {
  const min = [0, 1, 2].map(k => Math.min(...p.map(v => v[k])));
  const max = [0, 1, 2].map(k => Math.max(...p.map(v => v[k])));
  return { min, max, size: min.map((v, k) => max[k] - v), center: min.map((v, k) => (v + max[k]) / 2) };
};
const triples = p => Array.from({ length: p.length / 3 }, (_, i) => p.slice(i * 3, i * 3 + 3));
const key = p => p.map(v => v.toFixed(6)).join(',');
const textureSets = [];
for (const n of ['001', '002', '003']) {
  const short = `prop-edu-circulation-${n}`, h = n === '001' ? 1.0474 : n === '002' ? 1.045 : 0.8247;
  const row = { short, w: 1, d: 0.65, h }, source = original(short), sy = h / source.bounds.size[1];
  reset();
  const { materials } = await make(row), generated = allParts(), errors = [];
  let maxBoundError = 0, copiedLessonParts = 0;
  for (const c of source.components) {
    const parts = generated.filter(p => p.sourcePartId === c.id);
    if (!parts.length) { errors.push(`missing source part ${c.id}`); continue; }
    const b = dimensions(parts.flatMap(p => triples(p.positions)));
    for (let k = 0; k < 3; k++) {
      const factor = k === 1 ? sy : 1;
      const deviation = Math.max(Math.abs(b.size[k] - c.size[k] * factor), Math.abs(b.center[k] - c.center[k] * factor)) / (c.size[k] * factor);
      maxBoundError = Math.max(maxBoundError, deviation);
      if (deviation > 0.030001) errors.push(`source part ${c.id} bounds axis ${k}`);
    }
    const actual = materials[parts[0].material].color;
    const metal = c.metallic > 0.3 ? 1 - c.metallic : 1;
    if (!actual || c.color.slice(0, 3).some((v, k) => Math.abs(v * metal - actual[k]) > 1e-7)) errors.push(`source colour ${c.id}`);
  }
  const lesson = n === '001' ? [15, 16, 17, 18, 19, 20] : n === '002' ? [19, 20, 23, 24] : [17, 18, 21, 24];
  for (const id of lesson) {
    const c = source.components[id], parts = generated.filter(p => p.sourcePartId === id);
    const vertices = new Set(parts.flatMap(p => triples(p.positions)).map(key));
    if (c.positions.some(p => !vertices.has(key([p[0], p[1] * sy, p[2]])))) errors.push(`lesson path changed ${id}`);
    else copiedLessonParts++;
  }
  const path = new URL(`../../../ew3d-${short}-v1.glb`, import.meta.url), result = glb(path), { json, accessor } = result;
  const points = json.meshes.flatMap(m => m.primitives).reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0);
  const b = dimensions(json.meshes.flatMap(m => m.primitives).flatMap(p => accessor(p.attributes.POSITION)));
  if (points > 6000) errors.push('point budget');
  if (result.bytes > 300000) errors.push('300 KB decimal byte budget');
  if ((json.textures?.length || 0) > 6) errors.push('texture budget');
  if (b.size.some((v, k) => Math.abs(v - [row.w, row.h, row.d][k]) > 1e-6)) errors.push('catalog dimensions');
  if (Math.abs(b.min[1]) > 1e-7 || Math.abs(b.center[0]) > 1e-7 || Math.abs(b.center[2]) > 1e-7) errors.push('floor or centering');
  const file = readFileSync(path), jsonLength = file.readUInt32LE(12), bin = file.subarray(28 + jsonLength);
  const textures = json.images.map(image => {
    const view = json.bufferViews[image.bufferView], bytes = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const size = image.mimeType === 'image/png' ? [bytes.readUInt32BE(16), bytes.readUInt32BE(20)] : [];
    if (size.some(v => v > 512)) errors.push('texture dimension');
    return { size, hash: createHash('sha256').update(bytes).digest('hex') };
  });
  textureSets.push(textures.map(t => t.hash));
  console.log(JSON.stringify({ model: n, bytes: result.bytes, KB: +(result.bytes / 1024).toFixed(2), points,
    textures: textures.map(t => t.size), sizeLine: sizeCheck(row).line, maxSourceBoundDeviationPercent: +(maxBoundError * 100).toFixed(4),
    exactOriginalLessonPaths: copiedLessonParts, verifiedSourceParts: source.components.length, errors }));
  if (errors.length) process.exitCode = 1;
}
if (textureSets.some(set => set.some((hash, i) => hash !== textureSets[0][i]))) {
  console.error('Bundle texture bytes differ.'); process.exitCode = 1;
} else console.log('All four embedded textures are identical and reused across the three variants.');
