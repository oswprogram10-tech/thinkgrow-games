// Read-only GLB audit for the ten nat106 assets. Run with --original for source data.
import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const runDir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat106';
export const refineDir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
export const outputDir = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = readFileSync(join(runDir, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function readGlb(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not GLB: ${file}`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
  return { bytes, json, binary: bytes.subarray(28 + jsonLength) };
}

async function audit(original) {
  const results = [], textureSets = new Set();
  for (const row of rows) {
    const file = original ? join(refineDir, 'orig-bld', row.short + '.glb') : join(outputDir, basename(row.path));
    const { json: g, binary } = readGlb(file);
    const positionIds = [...new Set(g.meshes.flatMap(mesh => mesh.primitives.map(p => p.attributes.POSITION)))];
    const points = positionIds.reduce((sum, id) => sum + g.accessors[id].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const id of positionIds) {
      const a = g.accessors[id], v = g.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = binary.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    let geometryValid = true;
    for (const mesh of g.meshes) for (const p of mesh.primitives) {
      const positions = g.accessors[p.attributes.POSITION];
      for (const attribute of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) {
        if (p.attributes[attribute] !== undefined && g.accessors[p.attributes[attribute]].count !== positions.count) geometryValid = false;
      }
      const indices = g.accessors[p.indices], view = g.bufferViews[indices.bufferView];
      for (let i = 0; i < indices.count; i++) {
        const offset = (view.byteOffset || 0) + (indices.byteOffset || 0) + i * (indices.componentType === 5125 ? 4 : 2);
        const value = indices.componentType === 5125 ? binary.readUInt32LE(offset) : binary.readUInt16LE(offset);
        if (value >= positions.count) geometryValid = false;
      }
    }
    const textures = [], textureHashes = [];
    for (const image of g.images || []) {
      const v = g.bufferViews[image.bufferView];
      const imageBytes = binary.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const metadata = await sharp(imageBytes).metadata();
      textures.push({ width: metadata.width, height: metadata.height, alpha: metadata.hasAlpha });
      textureHashes.push(createHash('sha256').update(imageBytes).digest('hex'));
    }
    textureSets.add(textureHashes.join(':'));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [row.w, row.d, row.h];
    const sizeError = Math.max(...dimensions.map((value, k) => Math.abs(value - expected[k])));
    const centerError = Math.max(Math.abs(min[0] + max[0]) / 2, Math.abs(min[2] + max[2]) / 2, Math.abs(min[1]));
    const kb = statSync(file).size / 1024;
    const opaque = g.materials.every(m => (!m.alphaMode || m.alphaMode === 'OPAQUE') && (m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) === 1);
    const entryExact = original || readFileSync(new URL(row.short + '.mjs', import.meta.url), 'utf8') === "export { default } from './_family-nat106.mjs';\n";
    const passed = points <= 6000 && kb <= 300 && sizeError < 0.00001 && centerError < 0.00001 && textures.length <= 4 && textures.every(t => t.width >= 128 && t.width <= 256 && t.height >= 128 && t.height <= 256 && !t.alpha) && opaque && geometryValid && entryExact;
    const result = { short: row.short, KB: +kb.toFixed(2), points, dimensions: dimensions.map(v => +v.toFixed(6)), floor: +min[1].toFixed(7), sizeError, centerError, textures, opaque, geometryValid, entryExact, passed };
    if (original) result.materials = g.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor }));
    results.push(result);
    console.log(JSON.stringify(result));
  }
  console.log(JSON.stringify({ summary: true, models: results.length, KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], sharedFamilyTextureSet: textureSets.size === 1, allPassed: results.every(r => r.passed) && textureSets.size === 1 }));
  if (!original && !results.every(r => r.passed)) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await audit(process.argv.includes('--original'));
