import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make from './_bundle-prp226.mjs';
import { rows, readGlb, loadOriginal, bounds, REFINED } from './_bundle-prp226-source.mjs';

const tools = fileURLToPath(new URL('../..', import.meta.url));
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 12);
const assert = (condition, message) => { if (!condition) throw Error(message); };

if (process.argv.includes('--build')) {
  for (const row of rows()) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status) process.exit(result.status);
  }
} else {
  let sharedHashes;
  for (const row of rows()) {
    const file = `${REFINED}/${row.path.split('/').pop()}`, { buffer, json, accessor } = readGlb(file);
    const primitives = json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
    const positionIds = [...new Set(primitives.map(p => p.attributes.POSITION))];
    const b = bounds(positionIds.flatMap(id => accessor(id).flat()));
    const textures = json.textures?.length || 0;
    assert(buffer.length <= 300000, `${row.short}: ${buffer.length} bytes > 300 KB`);
    assert(points <= 6000, `${row.short}: ${points} points > 6000`);
    assert(textures <= 6, `${row.short}: ${textures} textures > 6`);
    for (const [k, target] of [row.w, row.h, row.d].entries()) {
      assert(Math.abs(b.size[k] - target) < 0.000001, `${row.short}: incorrect GLB dimension ${k}`);
    }
    assert(Math.abs(b.min[1]) < 1e-7 && Math.abs(b.center[0]) < 1e-7 && Math.abs(b.center[2]) < 1e-7, `${row.short}: incorrect floor/centering`);
    const originals = loadOriginal(row.short);
    for (const c of originals.components) assert(json.materials.some(m => c.color.every((v, k) => Math.abs(v - m.pbrMetallicRoughness.baseColorFactor[k]) < 1e-9)), `${row.short}: missing original colour ${c.id}`);
    reset();
    const built = await make(row), line = sizeCheck(row).line;
    const core = allParts().filter(p => p.sourceId !== undefined);
    assert(core.length === originals.components.length, `${row.short}: lost original parts`);
    for (const p of core) {
      const color = built.materials[p.material].color;
      assert(originals.components[p.sourceId].color.every((v, k) => v === color[k]), `${row.short}: moved source colour on part ${p.sourceId}`);
    }
    const hashes = built.textures.map(t => hash(t.data));
    if (!sharedHashes) sharedHashes = hashes;
    assert(hashes.every((h, i) => sharedHashes[i] === h), `${row.short}: textures not shared`);
    for (const t of built.textures) {
      const image = await sharp(t.data).metadata();
      assert(image.width <= 512 && image.height <= 512, 'Texture exceeds 512 pixels');
    }
    assert(points === allParts().reduce((n, p) => n + p.positions.length / 3, 0), `${row.short}: stale built GLB`);
    console.log(`FINAL ${row.short} | ${(buffer.length / 1024).toFixed(1)} KB (${buffer.length} bytes) | ${points} points | ${textures} textures | ${line}`);
    console.log(`EXACT ${row.short} | ${b.size[0].toFixed(7)} x ${b.size[2].toFixed(7)} x ${b.size[1].toFixed(7)} | source parts ${core.length}/${originals.components.length} | original colours on original parts verified`);
  }
  console.log(`SHARED TEXTURES ${sharedHashes.join(', ')}`);
}
