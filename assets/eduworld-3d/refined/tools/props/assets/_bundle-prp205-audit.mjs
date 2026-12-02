// Read-only validation for this bundle, including source-part bounds and exact colours.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { reset, allParts } from '../../kit.mjs';
import make from './_bundle-prp205.mjs';
import { ROOT, loadOriginal, loadGlb, components, bounds } from './_bundle-prp205-original.mjs';

const rows = readFileSync(`${ROOT}/oc/runs/prp205/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const imageHashes = [];
for (const row of rows) {
  const original = loadOriginal(row.short), cs = components(original);
  const output = loadGlb(new URL(`../../../ew3d-${row.short}.glb`, import.meta.url));
  const positionAccessors = [...new Set(output.json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
  const points = positionAccessors.reduce((sum, i) => sum + output.json.accessors[i].count, 0);
  const textures = output.json.textures?.length || 0;
  const sourceColors = new Set(cs.map(c => c.color.join(',')));
  const outColors = new Set(output.json.materials.map(m => m.pbrMetallicRoughness.baseColorFactor.slice(0, 3).map(v => Math.round(v * 255)).join(',')));
  const missingColors = [...sourceColors].filter(c => !outColors.has(c));
  reset(); const made = await make(row);
  const scales = [row.w / original.size[0], row.h / original.size[1], row.d / original.size[2]];
  let partError = 0, colorError = 0, zeroNormals = 0;
  const partIds = new Set();
  for (const p of allParts()) {
    for (let i = 0; i < p.normals.length; i += 3) if (Math.hypot(...p.normals.slice(i, i + 3)) < .1) zeroNormals++;
    if (p.sourcePart === undefined) continue;
    partIds.add(p.sourcePart); const c = cs[p.sourcePart], b = bounds(p.positions), m = made.materials[p.material];
    for (let k = 0; k < 3; k++) {
      const expectedCenter = (c.center[k] - (k === 1 ? original.min[k] : original.center[k])) * scales[k], expectedSize = c.size[k] * scales[k];
      partError = Math.max(partError, Math.abs(b.center[k] - expectedCenter), Math.abs(b.size[k] - expectedSize));
      colorError = Math.max(colorError, Math.abs(m.color[k] * 255 - c.color[k]));
    }
  }
  imageHashes.push(made.textures.map(t => createHash('sha256').update(t.data).digest('hex')));
  const dimensionalError = Math.max(Math.abs(output.size[0] - row.w), Math.abs(output.size[1] - row.h), Math.abs(output.size[2] - row.d));
  const centered = Math.max(Math.abs(output.center[0]), Math.abs(output.center[2])) < 1e-6;
  const primitivePoints = output.json.meshes.flatMap(m => m.primitives).reduce((sum, p) => sum + output.json.accessors[p.attributes.POSITION].count, 0);
  const passed = points <= 6000 && primitivePoints <= 6000 && output.bytes <= 300000 && textures <= 6 && dimensionalError < 1e-6 && centered &&
    Math.abs(output.min[1]) < 1e-7 && partError < 1e-6 && partIds.size === cs.length && colorError < 1e-5 && !missingColors.length && !zeroNormals;
  console.log(JSON.stringify({ short: row.short, passed, bytes: output.bytes, KB: +(output.bytes / 1024).toFixed(2), points, primitivePoints, textures,
    size: [output.size[0], output.size[2], output.size[1]].map(v => +v.toFixed(7)), floor: output.min[1], centered,
    sourceParts: cs.length, preservedParts: partIds.size, maximumPartBoundsError: partError, maximumSourceColorError: colorError, missingColors, zeroNormals,
    ...(process.argv.includes('--normals') ? { materials: original.json.materials, normals: cs.filter(c => [0, 1, 13, 37, 40].includes(c.id)).map(c => ({ id: c.id,
      sampleSourceNormals: c.vertices.slice(0, 3).map(i => c.primitive.normals.slice(i * 3, i * 3 + 3)),
      sampleRefinedNormals: allParts().find(p => p.sourcePart === c.id)?.normals.slice(0, 9) })) } : {}) }));
  if (!passed) process.exitCode = 1;
}
const shared = imageHashes.every(h => h.every((v, i) => v === imageHashes[0][i]));
console.log(JSON.stringify({ allFourTexturesSharedAcrossSixModels: shared }));
if (!shared) process.exitCode = 1;
