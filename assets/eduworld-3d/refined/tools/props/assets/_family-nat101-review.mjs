// Scoped build/review utility; never writes another asset family or changes shared tools.
import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const OUT = join(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(SCRATCH, 'oc/runs/nat101');
const REF = join(SCRATCH, 'refine');
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const action = process.argv[2] || 'check';
if (action === 'build') {
  const indices = process.argv[3]?.split(',').map(Number);
  for (const [i, row] of rows.entries()) {
    if (indices && !indices.includes(i)) continue;
    execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
  }
} else if (action === 'render') {
  const indices = process.argv[3] ? process.argv[3].split(',').map(Number) : [0, 3, 4, 7, 8, 1];
  const args = [join(REF, 'ev.cjs'), join(RUN, 'cmp.png')];
  for (const i of indices) {
    const row = rows[i], distance = row.h * 2.55, target = row.h * 0.46;
    args.push(`${row.name} 원본@${distance}@${target}=${join(REF, 'orig-bld', row.short + '.glb')}`);
    args.push(`${row.name} 개선@${distance}@${target}=${join(OUT, basename(row.path))}`);
  }
  const view = process.argv[4] === 'back' ? ['뒤', Math.PI + 0.7] : ['앞', 0.55];
  execFileSync(process.execPath, args, { cwd: REF, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([view]) } });
  console.log(join(RUN, 'cmp.png'));
} else if (action === 'check') {
  const results = [], textureHashes = new Set();
  for (const row of rows) {
    const path = join(OUT, basename(row.path)), data = readFileSync(path);
    const jsonLength = data.readUInt32LE(12), json = JSON.parse(data.toString('utf8', 20, 20 + jsonLength));
    const bin = data.subarray(20 + jsonLength + 8);
    const primitives = json.meshes.flatMap((m) => m.primitives);
    const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let normalError = 0;
    for (const p of primitives) {
      const a = json.accessors[p.attributes.POSITION];
      const v = json.bufferViews[a.bufferView], offset = (v.byteOffset || 0) + (a.byteOffset || 0);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE(offset + i * (v.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw new Error(`Non-finite vertex in ${row.short}`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
      const n = json.accessors[p.attributes.NORMAL], nv = json.bufferViews[n.bufferView], no = (nv.byteOffset || 0) + (n.byteOffset || 0);
      for (let i = 0; i < n.count; i++) normalError = Math.max(normalError, Math.abs(1 - Math.hypot(...[0, 1, 2].map((k) => bin.readFloatLE(no + i * (nv.byteStride || 12) + k * 4)))));
    }
    for (const image of json.images || []) {
      const v = json.bufferViews[image.bufferView], b = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const hash = createHash('sha256').update(b).digest('hex');
      if (!textureHashes.has(hash)) {
        const meta = await sharp(b).metadata();
        if (meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256 || meta.hasAlpha) throw new Error(`Texture size or alpha failure for ${row.short}`);
      }
      textureHashes.add(hash);
    }
    const error = Math.max(...[row.w, row.h, row.d].map((n, k) => Math.abs(max[k] - min[k] - n)), Math.abs(min[1]), Math.abs(max[0] + min[0]), Math.abs(max[2] + min[2]));
    const images = json.images?.length || 0, kb = statSync(path).size / 1024;
    const opaque = json.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const stub = readFileSync(join(dirname(fileURLToPath(import.meta.url)), row.short + '.mjs'), 'utf8');
    const manifest = JSON.parse(readFileSync(join(OUT, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (points > 6000 || data.length > 300000 || images > 4 || error > 0.00001 || normalError > 0.00001 || !opaque || manifest[row.id]?.file !== basename(row.path) || stub !== "export { default } from './_family-nat101.mjs';\n") throw new Error(`Budget, bounds, opacity, manifest, normals, or re-export failure for ${row.short}`);
    const report = { short: row.short, kb: +kb.toFixed(1), bytes: data.length, points, textures: images, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map((n) => +n.toFixed(4)), floor: min[1] };
    results.push(report); console.log(JSON.stringify(report));
  }
  if (textureHashes.size !== 3) throw new Error(`Expected three identical shared textures; found ${textureHashes.size}`);
  console.log(JSON.stringify({ models: results.length, kbRange: [Math.min(...results.map((r) => r.kb)), Math.max(...results.map((r) => r.kb))], pointRange: [Math.min(...results.map((r) => r.points)), Math.max(...results.map((r) => r.points))], sharedTextures: textureHashes.size, allChecksPassed: true }));
} else throw new Error(`Unknown review action: ${action}`);
