// Final artifact audit for this bundle only; reads GLBs without writing files.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { loadOriginal, colourKey } from './_bundle-prp243-geometry.mjs';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp243/';
const output = new URL('../../../', import.meta.url);
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map(line => line.split('\t'));
for (const [id, short, library, name, w, d, h] of rows) {
  const bytes = readFileSync(new URL(basename(library), output));
  const jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const bin = bytes.subarray(28 + jsonLength);
  const positions = json.meshes.flatMap(mesh => mesh.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const points = positions.reduce((sum, a) => sum + a.count, 0), textures = json.textures?.length || 0;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const a of positions) {
    const view = json.bufferViews[a.bufferView];
    if (a.componentType !== 5126) throw Error('Unexpected position format');
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const v = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      if (!Number.isFinite(v)) throw Error('Invalid vertex coordinate');
      min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
    }
  }
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const wanted = [w, d, h].map(Number);
  const maxDimensionError = Math.max(...got.map((v, i) => Math.abs(v - wanted[i])));
  const centreError = Math.max(Math.abs(min[1]), Math.abs(max[0] + min[0]), Math.abs(max[2] + min[2]));
  const original = loadOriginal(short);
  const sourceColours = new Set([...original.components, ...original.eyes].flatMap(p => p.colours.map(colourKey)));
  const refinedColours = new Set(json.materials.map(m => colourKey(m.pbrMetallicRoughness.baseColorFactor)));
  const missingColours = [...sourceColours].filter(c => !refinedColours.has(c));
  const valid = bytes.length <= 450 * 1024 && points <= 10000 && textures <= 6 && maxDimensionError < 1e-5 && centreError < 1e-5 && !missingColours.length;
  console.log(JSON.stringify({ id, name, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textures,
    size: `${got.map(v => v.toFixed(3)).join(' x ')} (catalog ${w} x ${d} x ${h}), floor at ${min[1].toFixed(3)}`,
    maxDimensionError, centreError, originalColoursRetained: `${sourceColours.size - missingColours.length}/${sourceColours.size}`, result: valid ? 'PASS' : 'FAIL' }));
  if (!valid) process.exitCode = 1;
}
