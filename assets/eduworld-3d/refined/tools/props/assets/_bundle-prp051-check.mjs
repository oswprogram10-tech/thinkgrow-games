// Artifact measurements, not implementation-mirroring tests. Read only; never touches another bundle.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp051';
const ROOT = new URL('../../../', import.meta.url);
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
if (process.argv.includes('--build')) for (const row of rows) {
  const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: new URL('../../', import.meta.url), stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
if (process.argv.includes('--geometry')) {
  const { reset, allParts, sizeCheck } = await import('../../kit.mjs');
  const { default: make } = await import('./_bundle-prp051.mjs');
  for (const row of rows) {
    reset(); const result = await make(row), points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
    console.log(`${row.short}: ${points} points; ${result.textures.length} textures; ${sizeCheck(row).line}`);
    if (points > 6000) process.exitCode = 1;
  }
} else {
  let referenceTextures;
  for (const row of rows) {
    const b = readFileSync(new URL(basename(row.path), ROOT)), len = b.readUInt32LE(12);
    const j = JSON.parse(b.subarray(20, 20 + len)), bin = b.subarray(28 + len);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let points = 0;
    for (const mesh of j.meshes) for (const p of mesh.primitives) {
      const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12;
      points += a.count;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const n = bin.readFloatLE(start + i * stride + k * 4); min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
    }
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], targets = [row.w, row.d, row.h];
    const signatures = [];
    const images = await Promise.all((j.images || []).map(async (im, i) => { const v = j.bufferViews[im.bufferView], bytes = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength); signatures[i] = createHash('sha256').update(bytes).digest('hex'); const m = await sharp(bytes).metadata(); if (m.width > 512 || m.height > 512) throw new Error('Oversized texture'); return `${m.width}x${m.height}`; }));
    referenceTextures ??= JSON.stringify(signatures);
    const reused = referenceTextures === JSON.stringify(signatures);
    const manifest = JSON.parse(readFileSync(new URL(`manifest/asset-${row.short}.json`, ROOT), 'utf8'));
    const entry = manifest[row.id], manifestOk = entry?.file === basename(row.path) && entry?.path === row.path;
    const centred = Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001;
    const ok = points <= 6000 && b.length <= 300000 && images.length <= 6 && dims.every((n, i) => Math.abs(n - targets[i]) < 0.000001) && Math.abs(min[1]) < 0.000001 && centred && reused && manifestOk;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${row.short}: ${(b.length / 1024).toFixed(1)} KB (${b.length} bytes); ${points} points; ${dims.map(n => n.toFixed(4)).join(' x ')}; floor ${min[1].toFixed(6)}; centred ${centred}; textures ${images.length} (${images.join(', ')}); shared ${reused}; manifest ${manifestOk}`);
    if (!ok) process.exitCode = 1;
  }
}
