// Bundle-only workflow: child builds and renders always run sequentially.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = path.resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = path.join(SCRATCH, 'oc/runs/prp135');
const VIEWER = path.join(SCRATCH, 'refine');
const rows = fs.readFileSync(path.join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});

function load(file) {
  const data = fs.readFileSync(file), length = data.readUInt32LE(12);
  const json = JSON.parse(data.toString('utf8', 20, 20 + length));
  const binary = data.subarray(28 + length);
  const accessor = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const value = binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * size) + k * size);
      return a.normalized ? value / ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : value;
    }));
  };
  return { data, json, binary, accessor };
}

async function audit() {
  const hashes = new Set();
  for (const row of rows) {
    const file = path.join(REFINED, path.basename(row.library)), model = load(file), { json, binary, accessor } = model;
    const primitives = json.meshes.flatMap((m) => m.primitives);
    const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const p of primitives) {
      const pos = accessor(p.attributes.POSITION), normals = accessor(p.attributes.NORMAL), indices = accessor(p.indices).flat();
      for (const point of pos) for (let k = 0; k < 3; k++) { assert(Number.isFinite(point[k])); lo[k] = Math.min(lo[k], point[k]); hi[k] = Math.max(hi[k], point[k]); }
      for (const normal of normals) assert(Math.abs(Math.hypot(...normal) - 1) < 0.0001, 'invalid normal');
      for (const index of indices) assert(index >= 0 && index < pos.length, 'invalid index');
    }
    assert(points <= 6000, row.short + ': point budget');
    assert(model.data.length <= 300000, row.short + ': byte budget');
    assert((json.textures || []).length <= 6, row.short + ': texture budget');
    [row.w, row.h, row.d].forEach((v, k) => assert(Math.abs(hi[k] - lo[k] - v) < 0.000002, row.short + ': exact dimensions'));
    assert(Math.abs(lo[1]) < 0.000002, row.short + ': floor');
    assert(Math.abs(lo[0] + hi[0]) < 0.000002 && Math.abs(lo[2] + hi[2]) < 0.000002, row.short + ': centered');
    let finish;
    for (let i = 0; i < json.images.length; i++) {
      const image = json.images[i], view = json.bufferViews[image.bufferView], bytes = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      hashes.add(createHash('sha256').update(bytes).digest('hex'));
      const metadata = await sharp(bytes).metadata();
      assert(metadata.width <= 512 && metadata.height <= 512, 'texture dimensions');
      if (i === 0) finish = await sharp(bytes).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    }
    const original = load(path.join(VIEWER, 'orig-bld', row.short + '.glb'));
    const sourcePrimitive = original.json.meshes[0].primitives[0];
    const originalColors = [...new Map(original.accessor(sourcePrimitive.attributes.COLOR_0).map((c) => [c.join(','), c])).values()];
    const materialFactor = original.json.materials[sourcePrimitive.material].pbrMetallicRoughness.baseColorFactor;
    const mean = [0, 0, 0];
    for (let i = 0; i < finish.data.length; i += finish.info.channels) for (let k = 0; k < 3; k++) {
      const s = finish.data[i + k] / 255;
      mean[k] += (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) / (finish.info.width * finish.info.height);
    }
    for (let part = 0; part < 2; part++) {
      const refined = json.materials[part].pbrMetallicRoughness.baseColorFactor;
      for (let k = 0; k < 3; k++) assert(Math.abs(mean[k] * refined[k] - originalColors[part][k] * materialFactor[k]) < 0.014, row.short + ': source main colour');
    }
    console.log(`${row.short}: ${(model.data.length / 1024).toFixed(1)} KB (${model.data.length} bytes), ${points} points, ${json.textures.length} textures; ${row.w} x ${row.d} x ${row.h}, floor ${lo[1].toFixed(3)}, centered; colours match`);
  }
  assert(hashes.size === 3, 'all six models must reuse the same three images');
  console.log('PASS: all six models satisfy every limit; exactly three shared image payloads.');
}

const command = process.argv[2];
if (command === 'build') {
  for (const row of rows) execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
} else if (command === 'render' || command === 'render-both') {
  const pairs = rows.flatMap((r) => [
    `${r.name} 원본@4.2@0.33=orig-bld/${r.short}.glb`,
    `${r.name} 개선@4.2@0.33=${path.join(REFINED, path.basename(r.library))}`,
  ]);
  const env = { ...process.env };
  if (command === 'render') env.VIEWS = JSON.stringify([['앞', 0.55]]);
  else delete env.VIEWS;
  execFileSync(process.execPath, ['ev.cjs', path.join(RUN, 'cmp.png'), ...pairs], { cwd: VIEWER, stdio: 'inherit', env });
} else if (command === 'audit') await audit();
else throw Error('usage: node _bundle-prp135-review.mjs build|render|render-both|audit');
